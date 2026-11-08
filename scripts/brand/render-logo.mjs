// Renders the official logo (frontend/public/brand/logo.svg, the "bv tick" tile) to
// every PNG / ICO the site uses, with the local Google Chrome in headless mode.
//   node scripts/brand/render-logo.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const pub = join(root, 'frontend/public');
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const svg = readFileSync(join(pub, 'brand/logo.svg'), 'utf8');
const svgUri = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
// Same glyph on a full-bleed square, for iOS which rounds the corners itself.
const squareUri = 'data:image/svg+xml;base64,' + Buffer.from(svg.replace('rx="24" ', '')).toString('base64');
const ORANGE = '#ea580c';
const work = mkdtempSync(join(tmpdir(), 'bv-logo-'));

function shoot(name, w, h, body) {
  const html = join(work, `${name}.html`);
  const png = join(work, `${name}.png`);
  writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@800&display=block" rel="stylesheet">
<style>*{margin:0;padding:0}html,body{width:${w}px;height:${h}px;overflow:hidden;background:transparent}
.word{font:800 ${Math.round(h * 0.84)}px/1 Outfit,sans-serif;color:${ORANGE};letter-spacing:-0.02em;white-space:nowrap;display:inline-block}</style>
</head><body>${body}</body></html>`);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--default-background-color=00000000', `--window-size=${w},${h}`, '--virtual-time-budget=5000',
    `--screenshot=${png}`, `file://${html}`], { stdio: 'ignore', timeout: 60000 });
  return png;
}
const resize = (src, size, out) => execFileSync('sips', ['-z', String(size), String(size), src, '--out', out], { stdio: 'ignore' });

// Icon tile (transparent corners), rendered once large and scaled down.
const tile = shoot('tile', 1024, 1024, `<img src="${svgUri}" width="1024" height="1024">`);
const icons = {
  'icons/bv-tile-48.png': 48, 'icons/bv-tile-96.png': 96, 'icons/bv-tile-144.png': 144,
  'icons/bv-tile-192.png': 192, 'icons/bv-tile-512.png': 512,
  'images/binary-vidya-icon.png': 512, 'images/binary-vidya-icon-48.png': 48,
  'images/binary-vidya-icon-96.png': 96, 'images/binary-vidya-icon-192.png': 192,
  'images/binary-vidya-logo.png': 512,
};
for (const [file, size] of Object.entries(icons)) resize(tile, size, join(pub, file));

const square = shoot('square', 1024, 1024, `<img src="${squareUri}" width="1024" height="1024">`);
resize(square, 180, join(pub, 'apple-touch-icon.png'));

// favicon.ico holding 16, 32 and 48 px PNGs (PNG-in-ICO, supported by every current browser).
const sizes = [16, 32, 48];
const pngs = sizes.map((s) => { const p = join(work, `fav-${s}.png`); resize(tile, s, p); return readFileSync(p); });
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, i) => {
  const e = 6 + 16 * i;
  header.writeUInt8(s, e); header.writeUInt8(s, e + 1); header.writeUInt8(0, e + 2); header.writeUInt8(0, e + 3);
  header.writeUInt16LE(1, e + 4); header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(pngs[i].length, e + 8); header.writeUInt32LE(offset, e + 12);
  offset += pngs[i].length;
});
writeFileSync(join(pub, 'favicon.ico'), Buffer.concat([header, ...pngs]));

// Flat wordmark, same size as before (640x121).
const word = shoot('word', 640, 121, `<div class="word" id="w">Binary Vidya</div>
<script>document.fonts.ready.then(()=>{const w=document.getElementById('w');let s=parseFloat(getComputedStyle(w).fontSize);
while(w.scrollWidth>636&&s>40){s--;w.style.fontSize=s+'px'}w.style.paddingTop=((121-w.offsetHeight)/2)+'px'})</script>`);
execFileSync('cp', [word, join(pub, 'images/binary-vidya-wordmark.png')]);

// Stacked lockup for the backend's email logo (1024x682): tile above wordmark.
const lockup = shoot('lockup', 1024, 682, `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:682px;gap:34px">
<img src="${svgUri}" width="340" height="340"><div class="word" style="font-size:150px">Binary Vidya</div></div>`);
execFileSync('cp', [lockup, join(root, 'backend/src/assets/binary-vidya-logo.png')]);

rmSync(work, { recursive: true, force: true });
console.log('Logo assets written.');
