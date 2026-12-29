import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const errors = [];
const warnings = [];

// 1. Check DESIGN.md and SKILL.md presence
for (const rel of ['DESIGN.md', '.agents/skills/memory-box-design/SKILL.md']) {
  if (!fs.existsSync(path.join(rootDir, rel))) {
    errors.push(`Missing required design governance file: ${rel}`);
  }
}

// 2. Audit apps/web-app/src/index.css tokens, spacing grid, and radii
const cssPath = path.join(rootDir, 'apps', 'web-app', 'src', 'index.css');
const css = fs.readFileSync(cssPath, 'utf8');

for (const token of [
  '--space-1:',
  '--space-2:',
  '--space-3:',
  '--space-4:',
  '--radius-xs:',
  '--radius-sm:',
  '--radius-lg:',
  '--radius-xl:',
  '--radius-2xl:',
  '--radius-pill:',
  '--text-sm:',
  '--text-md:',
  '--hit-min:',
  '--hit-a11y:',
  '--bg:',
  '--surface:',
  '--primary:',
  '--ink:',
]) {
  if (!css.includes(token)) {
    errors.push(`index.css missing required design token: ${token}`);
  }
}

const allowedGapPx = new Set([0, 2, 4, 8, 12, 16, 20, 24, 32, 40]);
const allowedRadiusPx = new Set([0, 8, 12, 16, 20, 24, 999]);

const lines = css.split('\n');
lines.forEach((line, idx) => {
  const ln = idx + 1;
  // Ignore custom property definitions & comments
  if (/^\s*(--|\/\*|\*)/.test(line)) return;

  const gapMatch = line.match(/\bgap:\s*([^;]+);/);
  if (gapMatch) {
    const val = gapMatch[1].trim();
    const pxMatches = Array.from(val.matchAll(/(\d+(?:\.\d+)?)px/g));
    for (const m of pxMatches) {
      const n = Number(m[1]);
      if (!allowedGapPx.has(n)) {
        warnings.push(`index.css:${ln} off-grid gap "${n}px" (expected 0/2/4/8/12/16/20/24/32/40 or var(--space-*))`);
      }
    }
  }

  const radMatch = line.match(/\bborder-radius:\s*([^;]+);/);
  if (radMatch) {
    const val = radMatch[1].trim();
    const pxMatches = Array.from(val.matchAll(/(\d+(?:\.\d+)?)px/g));
    for (const m of pxMatches) {
      const n = Number(m[1]);
      if (!allowedRadiusPx.has(n)) {
        warnings.push(`index.css:${ln} off-scale border-radius "${n}px" (expected 0/8/12/16/20/24/999 or var(--radius-*))`);
      }
    }
  }
});

// 3. Scan TS/TSX for native dialogs and legacy warm colors
function walkFiles(dir, exts) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, exts));
    else if (exts.some((e) => entry.name.endsWith(e))) out.push(full);
  }
  return out;
}

const legacyHexRe = /#(c96a3b|a95328|f7f4ee|f6e7de|efe9de|e8e0d2|5c7f6b|e6efe9|f7eedb|7c5619|b04b4b)\b/gi;
const dialogRe = /\b(alert|confirm|prompt)\s*\(/g;

for (const file of walkFiles(path.join(rootDir, 'apps', 'web-app', 'src'), ['.ts', '.tsx', '.css'])) {
  const src = fs.readFileSync(file, 'utf8');
  const rel = path.relative(rootDir, file);
  const leg = src.match(legacyHexRe);
  if (leg) errors.push(`${rel} contains legacy warm hex: ${Array.from(new Set(leg)).join(', ')}`);
  if (!file.endsWith('.css')) {
    const dlg = src.match(dialogRe);
    if (dlg) errors.push(`${rel} uses forbidden native dialog API: ${Array.from(new Set(dlg)).join(', ')}`);
  }
}

// 4. Verify WeChat Mini Program parity colors (supports native darkmode theme.json)
const mpAppJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'apps', 'mp-weixin', 'app.json'), 'utf8'));
const mpThemePath = path.join(rootDir, 'apps', 'mp-weixin', 'theme.json');
if (mpAppJson.darkmode && fs.existsSync(mpThemePath)) {
  const mpTheme = JSON.parse(fs.readFileSync(mpThemePath, 'utf8'));
  if (!['#6C4BC0', '#7651C7'].includes((mpTheme.light?.tabSelectedColor || '').toUpperCase())) {
    errors.push(`mp-weixin theme.json light.tabSelectedColor mismatch (${mpTheme.light?.tabSelectedColor})`);
  }
  if ((mpTheme.dark?.bgColor || '').toUpperCase() !== '#131219') {
    errors.push(`mp-weixin theme.json dark.bgColor should be #131219 (got ${mpTheme.dark?.bgColor})`);
  }
} else if (!['#6C4BC0', '#7651C7'].includes((mpAppJson.tabBar?.selectedColor || '').toUpperCase())) {
  errors.push(`mp-weixin tabBar.selectedColor should be #7651C7 (got ${mpAppJson.tabBar?.selectedColor})`);
}

for (const file of walkFiles(path.join(rootDir, 'apps', 'mp-weixin', 'pages'), ['.js', '.wxml', '.wxss'])) {
  const src = fs.readFileSync(file, 'utf8');
  const leg = src.match(legacyHexRe);
  if (leg) errors.push(`${path.relative(rootDir, file)} contains legacy warm hex: ${Array.from(new Set(leg)).join(', ')}`);
}

// 4b. Verify HIG/M3 accessibility rules exist in index.css
if (!css.includes(':focus-visible')) {
  errors.push('index.css missing :focus-visible keyboard focus indicator');
}
if (!css.includes('prefers-reduced-motion')) {
  errors.push('index.css missing @media (prefers-reduced-motion: reduce) support');
}
if (!css.includes('@media (min-width: 600px)')) {
  errors.push('index.css missing M3 Medium breakpoint @media (min-width: 600px)');
}

// 4c. Verify MP WXSS 1px=2rpx parity touch target height (>= 88rpx for .btn / .search-box)
const mpWxss = fs.readFileSync(path.join(rootDir, 'apps', 'mp-weixin', 'app.wxss'), 'utf8');
if (!mpWxss.includes('height: 88rpx')) {
  warnings.push('apps/mp-weixin/app.wxss primary controls should use height: 88rpx (44px HIG minimum)');
}

// 5. Report
if (warnings.length > 0) {
  console.log(`Design warnings (${warnings.length}):`);
  for (const w of warnings) console.log(`  WARN  ${w}`);
}
if (errors.length > 0) {
  console.error(`Design audit FAILED (${errors.length} errors):`);
  for (const e of errors) console.error(`  ERROR ${e}`);
  process.exit(1);
}
console.log(`Design audit PASSED! (0 errors, ${warnings.length} warnings) — DESIGN.md tokens, 4px grid, radii, dialogs & MP parity verified.`);
