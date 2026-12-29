import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const entry = path.join(rootDir, 'packages', 'core', 'dist', 'index.js');
const outFile = path.join(rootDir, 'apps', 'mp-weixin', 'utils', 'core.js');

if (!fs.existsSync(entry)) {
  console.error('Missing packages/core/dist/index.js. Run `pnpm build:core` first.');
  process.exit(1);
}

fs.mkdirSync(path.dirname(outFile), { recursive: true });

const require = createRequire(import.meta.url);
let esbuild;
try {
  const pnpmDir = path.join(rootDir, 'node_modules', '.pnpm');
  const esbEntry = fs.existsSync(pnpmDir)
    ? fs.readdirSync(pnpmDir).find((n) => n.startsWith('esbuild@'))
    : undefined;
  if (esbEntry) {
    esbuild = require(path.join(pnpmDir, esbEntry, 'node_modules', 'esbuild'));
  } else {
    esbuild = require('esbuild');
  }
} catch {
  console.warn('esbuild not found; falling back to simple module concatenation for mp-weixin.');
  esbuild = null;
}

if (esbuild) {
  await esbuild.build({
    entryPoints: [entry],
    outfile: outFile,
    bundle: true,
    format: 'cjs',
    platform: 'browser',
    target: 'es2018',
    absWorkingDir: path.join(rootDir, 'packages', 'core'),
    banner: {
      js: '// Auto-generated from @memory-box/core via scripts/sync-mp-core.mjs. Do not edit directly.',
    },
    logLevel: 'silent',
  });
  console.log(`Synced core -> ${path.relative(rootDir, outFile)} (esbuild CJS)`);
} else {
  // Pure ESM->CJS fallback if esbuild is unavailable
  const distDir = path.join(rootDir, 'packages', 'core', 'dist');
  const order = ['types.js', 'locationTree.js', 'parsers.js', 'stats.js', 'aiVision.js', 'sampleData.js', 'backup.js'];
  const exportsList = new Set();
  const chunks = ['// Auto-generated from @memory-box/core (fallback bundler).'];
  for (const file of order) {
    let src = fs.readFileSync(path.join(distDir, file), 'utf8');
    src = src.replace(/^import\s+[\s\S]*?from\s+['"].*?['"];?\s*$/gm, '');
    src = src.replace(/^export\s+(async\s+)?(function|const|let|var|class)\s+([A-Za-z0-9_]+)/gm, (_, asyncKw = '', kw, name) => {
      exportsList.add(name);
      return `${asyncKw}${kw} ${name}`;
    });
    chunks.push(`// --- ${file} ---\n${src}`);
  }
  chunks.push(`module.exports = { ${Array.from(exportsList).join(', ')} };`);
  fs.writeFileSync(outFile, chunks.join('\n\n'), 'utf8');
  console.log(`Synced core -> ${path.relative(rootDir, outFile)} (fallback CJS)`);
}
