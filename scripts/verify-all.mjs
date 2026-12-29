import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { execSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);

function step(title) {
  console.log(`\n==> ${title}`);
}

function runSync(cmd) {
  execSync(cmd, { cwd: rootDir, stdio: 'inherit' });
}

function walkFiles(dir, predicate) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, predicate));
    else if (!predicate || predicate(full)) out.push(full);
  }
  return out;
}

function validateWxmlBalance(filePath, content) {
  // Strip WXML comments and quoted attribute strings so '>' inside {{ a > b }} doesn't confuse tag parser
  const stripped = content
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/"(?:[^"\\]|\\.)*"/g, '""')
    .replace(/'(?:[^'\\]|\\.)*'/g, "''");

  const stack = [];
  const voidTags = new Set(['input', 'image', 'import', 'include', 'wxs']);
  const tagRe = /<\/?([a-zA-Z][\w-]*)([^>]*?)\s*(\/?)>/g;
  let m;
  while ((m = tagRe.exec(stripped)) !== null) {
    const full = m[0];
    const tag = m[1];
    const selfClose = m[3] === '/';
    const isClose = full.startsWith('</');

    if (isClose) {
      if (stack.length === 0) {
        throw new Error(`${filePath}: unexpected closing tag </${tag}>`);
      }
      const top = stack.pop();
      if (top !== tag) {
        throw new Error(`${filePath}: mismatched closing tag </${tag}>, expected </${top}>`);
      }
    } else if (!selfClose && !voidTags.has(tag)) {
      stack.push(tag);
    }
  }
  if (stack.length > 0) {
    throw new Error(`${filePath}: unclosed WXML tag(s): ${stack.join(', ')}`);
  }
}

function validateMiniProgram() {
  const mpDir = path.join(rootDir, 'apps', 'mp-weixin');
  const appJson = JSON.parse(fs.readFileSync(path.join(mpDir, 'app.json'), 'utf8'));
  const themeJson = JSON.parse(fs.readFileSync(path.join(mpDir, 'theme.json'), 'utf8'));
  JSON.parse(fs.readFileSync(path.join(mpDir, 'project.config.json'), 'utf8'));
  JSON.parse(fs.readFileSync(path.join(mpDir, 'sitemap.json'), 'utf8'));

  if (!appJson.darkmode) throw new Error('mp-weixin/app.json must enable darkmode');
  if (!themeJson.light || !themeJson.dark) throw new Error('mp-weixin/theme.json missing light/dark sections');

  // Verify every page has .js, .json, .wxml, .wxss
  for (const page of appJson.pages) {
    for (const ext of ['.js', '.json', '.wxml', '.wxss']) {
      const fp = path.join(mpDir, `${page}${ext}`);
      if (!fs.existsSync(fp)) throw new Error(`Missing MP page file: ${path.relative(rootDir, fp)}`);
    }
    JSON.parse(fs.readFileSync(path.join(mpDir, `${page}.json`), 'utf8'));
  }

  // Verify TabBar icons exist and have valid PNG header (89 50 4E 47)
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
  for (const item of appJson.tabBar.list) {
    for (const key of ['iconPath', 'selectedIconPath']) {
      const iconRef = item[key];
      const candidates = iconRef.startsWith('@')
        ? [themeJson.light[iconRef.slice(1)], themeJson.dark[iconRef.slice(1)]]
        : [iconRef];
      for (const rel of candidates) {
        const fp = path.join(mpDir, rel);
        if (!fs.existsSync(fp)) throw new Error(`Missing MP icon: ${rel}`);
        const head = fs.readFileSync(fp).subarray(0, 4);
        if (!head.equals(pngMagic)) throw new Error(`Invalid PNG signature: ${rel}`);
      }
    }
  }

  // Syntax check every JS file & balance check every WXML file
  const jsFiles = walkFiles(mpDir, (f) => f.endsWith('.js'));
  for (const jsFile of jsFiles) {
    const code = fs.readFileSync(jsFile, 'utf8');
    new vm.Script(code, { filename: jsFile });
  }
  const wxmlFiles = walkFiles(mpDir, (f) => f.endsWith('.wxml'));
  for (const wxmlFile of wxmlFiles) {
    validateWxmlBalance(path.relative(rootDir, wxmlFile), fs.readFileSync(wxmlFile, 'utf8'));
  }

  // Runtime smoke check of bundled utils/core.js
  const mpCore = require(path.join(mpDir, 'utils', 'core.js'));
  const qr = mpCore.buildQrMatrix(mpCore.encodeLocationQr('loc_smoke_1'));
  if (!qr || qr.size < 21 || qr.rows.length !== qr.size) {
    throw new Error('mp-weixin/utils/core.js buildQrMatrix failed smoke check');
  }
  const dec = mpCore.decodeScanPayload('memorybox://loc/loc_smoke_1');
  if (dec.kind !== 'location' || dec.locationId !== 'loc_smoke_1') {
    throw new Error('mp-weixin/utils/core.js decodeScanPayload failed smoke check');
  }
  const parsed = mpCore.parseReceiptOrOrderText('【盒马】\n牛奶 1 x 19.90 19.90\n实付 ¥19.90', [], []);
  if (parsed.items.length !== 1 || parsed.totalAmount !== 19.9) {
    throw new Error('mp-weixin/utils/core.js parseReceiptOrOrderText failed smoke check');
  }

  // Package size check (< 2048 KB WeChat main package limit)
  const allFiles = walkFiles(mpDir, (f) => !f.endsWith('RELEASE.md'));
  const totalBytes = allFiles.reduce((sum, f) => sum + fs.statSync(f).size, 0);
  const totalKB = Math.round((totalBytes / 1024) * 10) / 10;
  if (totalKB >= 2048) {
    throw new Error(`mp-weixin package size ${totalKB} KB exceeds 2048 KB limit`);
  }
  console.log(
    `WeChat Mini Program PASSED! (${appJson.pages.length} pages, ${jsFiles.length} JS, ${wxmlFiles.length} WXML, core QR ${qr.size}x${qr.size}, bundle ${totalKB} KB / 2048 KB)`
  );
}

function checkWebCodeHygiene() {
  const srcDir = path.join(rootDir, 'apps', 'web-app', 'src');
  const emojiAllowList = new Set(['LocIcon.tsx', 'store.tsx', 'LocationFormModal.tsx']);
  const emojiRe = /\p{Extended_Pictographic}/u;
  const files = walkFiles(srcDir, (f) => f.endsWith('.ts') || f.endsWith('.tsx'));
  const hits = [];

  for (const f of files) {
    const base = path.basename(f);
    if (emojiAllowList.has(base)) continue;
    const lines = fs.readFileSync(f, 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (emojiRe.test(line)) {
        hits.push(`${path.relative(rootDir, f)}:${i + 1} -> ${line.trim().slice(0, 80)}`);
      }
    });
  }
  if (hits.length > 0) {
    throw new Error(`Found cartoon emoji in Web App UI chrome:\n  ${hits.join('\n  ')}`);
  }
  console.log('Web App UI hygiene PASSED! (zero cartoon emojis in UI chrome)');
}

async function smokeTestPreviewServer() {
  const port = 4179;
  const baseUrl = `http://127.0.0.1:${port}`;
  const webDir = path.join(rootDir, 'apps', 'web-app');
  const viteBin = path.join(webDir, 'node_modules', 'vite', 'bin', 'vite.js');
  const proc = spawn(
    process.execPath,
    [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    {
      cwd: webDir,
      stdio: 'ignore',
      detached: true,
    }
  );
  proc.unref();

  try {
    // Wait until server responds
    let html = '';
    for (let attempt = 0; attempt < 30; attempt++) {
      try {
        const res = await fetch(`${baseUrl}/`);
        if (res.ok) {
          html = await res.text();
          break;
        }
      } catch {
        // retry
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    if (!html || !html.includes('<div id="root">')) {
      throw new Error('Vite preview failed to serve index.html with #root');
    }

    // Check linked CSS, JS, manifest, service worker, icon
    const assetPaths = ['/manifest.webmanifest', '/sw.js', '/icon.svg'];
    for (const m of html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)) {
      assetPaths.push(m[1].replace(/^\./, ''));
    }
    for (const p of assetPaths) {
      const res = await fetch(`${baseUrl}${p}`);
      if (!res.ok) throw new Error(`Preview asset ${p} returned HTTP ${res.status}`);
      const text = await res.text();
      if (!text.trim()) throw new Error(`Preview asset ${p} is empty`);
    }
    console.log(`Vite preview HTTP smoke check PASSED! (${assetPaths.length + 1} endpoints returned HTTP 200)`);
  } finally {
    try {
      process.kill(-proc.pid, 'SIGTERM');
    } catch {
      try { proc.kill('SIGTERM'); } catch {}
    }
    await new Promise((r) => setTimeout(r, 150));
    try {
      process.kill(-proc.pid, 'SIGKILL');
    } catch {
      try { proc.kill('SIGKILL'); } catch {}
    }
  }
}

async function main() {
  step('1/6 Design Token & HIG/M3 Audit');
  runSync('pnpm audit:design');

  step('2/6 Core Engine Unit Tests');
  runSync('pnpm test');

  step('3/6 Full Build (Core + MP CJS Sync + Web App Strict TS & Vite)');
  runSync('pnpm build');

  step('4/6 WeChat Mini Program Completeness, Syntax, WXML & Runtime Smoke Check');
  validateMiniProgram();

  step('5/6 Web App UI Hygiene Check');
  checkWebCodeHygiene();

  step('6/6 Vite Preview HTTP Smoke Check');
  await smokeTestPreviewServer();

  console.log('\nALL 6 VERIFICATION GATES PASSED!');
  process.exit(0);
}

main().catch((err) => {
  console.error('\nVERIFICATION FAILED:', err.message || err);
  process.exit(1);
});
