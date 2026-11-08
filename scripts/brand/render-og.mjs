// Renders the 1200x630 link-preview image (WhatsApp, LinkedIn, X, Google Discover) from
// the official logo, with the local Google Chrome in headless mode.
//   node scripts/brand/render-og.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const pub = join(root, 'frontend/public');
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const svg = readFileSync(join(pub, 'brand/logo.svg'), 'utf8');
const svgUri = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
const work = mkdtempSync(join(tmpdir(), 'bv-og-'));

const html = join(work, 'og.html');
const png = join(work, 'og.png');
writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;700;800&display=block" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1200px;height:630px;overflow:hidden}
body{background:#fff8f1;font-family:Outfit,sans-serif;color:#1c1917;position:relative;
  background-image:linear-gradient(#fed7aa55 1px,transparent 1px),linear-gradient(90deg,#fed7aa55 1px,transparent 1px);
  background-size:40px 40px}
.card{position:absolute;inset:56px 64px;display:flex;flex-direction:column;justify-content:space-between}
.brand{display:flex;align-items:center;gap:22px}
.brand span{font-weight:800;font-size:52px;letter-spacing:-0.02em}
h1{font-weight:800;font-size:68px;line-height:1.06;letter-spacing:-0.03em;max-width:980px}
h1 em{font-style:normal;color:#ea580c}
.foot{display:flex;justify-content:space-between;align-items:flex-end;font-weight:500;font-size:26px;color:#57534e}
.pill{background:#1c1917;color:#fff;border-radius:999px;padding:12px 24px;font-weight:700;font-size:24px}
</style></head><body><div class="card">
<div class="brand"><img src="${svgUri}" width="92" height="92"><span>Binary Vidya</span></div>
<h1>Weekend coding classes, then a <em>real</em> 2-month internship.</h1>
<div class="foot"><div>By engineers, for engineers · Founded by NITians</div><div class="pill">binaryvidya.com</div></div>
</div></body></html>`);
execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
  '--window-size=1200,630', '--virtual-time-budget=5000', `--screenshot=${png}`, `file://${html}`],
  { stdio: 'ignore', timeout: 60000 });
copyFileSync(png, join(pub, 'images/og-cover.png'));
rmSync(work, { recursive: true, force: true });
console.log('Wrote frontend/public/images/og-cover.png');
