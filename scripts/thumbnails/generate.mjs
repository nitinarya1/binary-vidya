// Renders the course / program thumbnails in scripts/thumbnails/subjects.mjs to
// 1280x720 JPEGs in frontend/public/thumbnails, using the local Google Chrome in
// headless mode. No AI image generation: everything is HTML, CSS and hand-drawn SVG.
//
//   node scripts/thumbnails/generate.mjs            # all
//   node scripts/thumbnails/generate.mjs course-dsa # one
//
// To use one on the site: Super Admin → edit the course/program → Thumbnail → paste
// the URL (for example /thumbnails/course-dsa.jpg) or upload the file.

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { subjects, highlight } from './subjects.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const outDir = join(root, 'frontend/public/thumbnails');
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const logo = 'data:image/png;base64,' + readFileSync(join(root, 'frontend/public/images/binary-vidya-icon-96.png')).toString('base64');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Small seeded random so every render of a thumbnail is identical.
function rng(seed) {
  let s = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const titleHtml = (lines) =>
  lines.map((l) => `<div>${esc(l).replace(/\*(.+?)\*/g, '<mark>$1</mark>')}</div>`).join('');

// ---------- hand-drawn sketches (SVG, drawn in the theme's ink colour) ----------
const sketches = {
  tree: () => {
    const nodes = { 8: [210, 60], 3: [110, 160], 10: [310, 160], 1: [60, 260], 6: [160, 260], 14: [360, 260], 4: [120, 350], 7: [200, 350] };
    const edges = [[8, 3], [8, 10], [3, 1], [3, 6], [10, 14], [6, 4], [6, 7]];
    return `<svg viewBox="0 0 420 400" width="420" height="400">
      ${edges.map(([a, b]) => `<line x1="${nodes[a][0]}" y1="${nodes[a][1]}" x2="${nodes[b][0]}" y2="${nodes[b][1]}" />`).join('')}
      ${Object.entries(nodes).map(([v, [x, y]]) => `<circle cx="${x}" cy="${y}" r="27" class="fill"/><text x="${x}" y="${y + 9}" text-anchor="middle">${v}</text>`).join('')}
      <path d="M262 52 q40 -8 60 20" class="accent"/><text x="330" y="70" class="hand accentText">root</text>
    </svg>`;
  },
  rag: () => `<svg viewBox="0 0 440 420" width="440" height="420">
      ${[['PDFs, docs', 20, 20], ['chunks', 20, 130], ['embeddings', 20, 240], ['vector DB', 240, 240], ['LLM', 240, 130], ['answer', 240, 20]]
        .map(([t, x, y]) => `<rect x="${x}" y="${y}" width="180" height="70" rx="8" class="fill"/><text x="${x + 90}" y="${y + 44}" text-anchor="middle" class="hand big">${t}</text>`).join('')}
      <path d="M110 92 v34 m-8 -10 l8 10 l8 -10" /><path d="M110 202 v34 m-8 -10 l8 10 l8 -10" />
      <path d="M202 275 h34 m-10 -8 l10 8 l-10 8" /><path d="M330 236 v-30 m-8 10 l8 -10 l8 10" /><path d="M330 126 v-30 m-8 10 l8 -10 l8 10" />
      <path d="M40 330 q120 80 260 -10" class="accent"/>
      <text x="70" y="400" class="hand accentText">question → top-4 chunks → prompt</text>
    </svg>`,
  regression: () => {
    const r = rng('regression');
    const pts = Array.from({ length: 22 }, (_, i) => {
      const x = 50 + i * 16 + r() * 8;
      const y = 330 - (x - 40) * 0.72 + (r() - 0.5) * 70;
      return [x, y];
    });
    return `<svg viewBox="0 0 440 400" width="440" height="400">
      <path d="M40 20 v340 h380" /><path d="M32 30 l8 -12 l8 12" /><path d="M408 352 l12 8 l-12 8" />
      ${pts.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" class="dot"/>`).join('')}
      <path d="M50 335 L405 70" class="accent thick"/>
      <text x="300" y="120" class="hand accentText" transform="rotate(-36 300 120)">y = wx + b</text>
      <text x="200" y="392" class="hand">hours studied</text>
      <text x="22" y="200" class="hand" transform="rotate(-90 22 200)">score</text>
    </svg>`;
  },
  wireframe: () => `<svg viewBox="0 0 440 420" width="440" height="420">
      <rect x="120" y="10" width="200" height="400" rx="26" class="fill"/>
      <path d="M195 30 h50" />
      <rect x="140" y="56" width="160" height="90" rx="6" /><path d="M140 56 L300 146 M300 56 L140 146" class="faint"/>
      <path d="M140 170 h120 M140 190 h150 M140 210 h90" />
      <rect x="140" y="240" width="72" height="62" rx="6"/><rect x="228" y="240" width="72" height="62" rx="6"/>
      <rect x="140" y="330" width="160" height="40" rx="20" class="accentFill"/>
      <text x="220" y="357" text-anchor="middle" class="hand">Book now</text>
      <path d="M318 350 q50 -10 70 -60" class="accent"/><text x="330" y="276" class="hand accentText">thumb zone!</text>
      <path d="M120 100 q-50 0 -70 40" class="accent"/><text x="2" y="170" class="hand accentText">hero image</text>
    </svg>`,
};

// ---------- cards ----------
function card(c) {
  if (c.kind === 'code' || c.kind === 'sql') {
    const result = c.result
      ? `<table class="result">${c.result.map((r, i) => `<tr>${r.map((v) => `<${i ? 'td' : 'th'}>${esc(v)}</${i ? 'td' : 'th'}>`).join('')}</tr>`).join('')}</table>`
      : '';
    return `<div class="window"><div class="bar"><i></i><i></i><i></i><span>${esc(c.file)}</span></div>
      <pre>${highlight(c.code, c.lang)}</pre>${result}</div>`;
  }
  if (c.kind === 'terminal') {
    return `<div class="window term"><div class="bar"><i></i><i></i><i></i><span>${esc(c.file)}</span></div>
      <pre>${c.lines.map(([p, t], i) => `<span class="${i === c.mark ? 'hit' : ''}">${p ? `<b>${p}</b>` : ''}${esc(t) || '&nbsp;'}</span>`).join('\n')}</pre></div>`;
  }
  if (c.kind === 'table') {
    return `<div class="sheet"><div class="tape"></div><h3>${esc(c.file)}</h3>
      <table>${c.rows.map((r, i) => `<tr class="${i === c.mark ? 'hit' : ''}"><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</table></div>`;
  }
  if (c.kind === 'sketch') return `<div class="sketch">${sketches[c.sketch]()}</div>`;
  return '';
}

function page(s) {
  const board = s.theme === 'board';
  const r = rng(s.slug);
  const tilt = ((r() - 0.5) * 3).toFixed(2);
  return `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@700;800;900&family=Caveat:wght@600;700&family=JetBrains+Mono:wght@400;600&display=block" rel="stylesheet">
<style>
:root{
  --bg:${board ? '#22281f' : '#fbf8f1'};
  --ink:${board ? '#f3efe4' : '#1c1917'};
  --muted:${board ? '#b9b6a8' : '#57534e'};
  --grid:${board ? 'rgba(255,255,255,.035)' : 'rgba(60,90,140,.09)'};
  --accent:${board ? '#ffb05c' : '#ea580c'};
  --mark:${board ? 'rgba(255,176,92,.38)' : 'rgba(255,196,0,.55)'};
}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1280px;height:720px;overflow:hidden}
body{background:var(--bg);color:var(--ink);font-family:Outfit,sans-serif;position:relative;
  background-image:linear-gradient(var(--grid) 1px,transparent 1px),linear-gradient(90deg,var(--grid) 1px,transparent 1px);
  background-size:32px 32px}
body::after{content:"";position:absolute;inset:0;pointer-events:none;filter:url(#grain);opacity:${board ? '.18' : '.10'};background:#888;mix-blend-mode:${board ? 'screen' : 'multiply'}}
${board ? 'body::before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 30% 40%,rgba(255,255,255,.05),transparent 60%),radial-gradient(ellipse at 80% 90%,rgba(255,255,255,.04),transparent 50%)}' : ''}
.left{position:absolute;left:70px;top:70px;width:640px}
.note{font-family:Caveat,cursive;font-size:40px;color:var(--accent);transform:rotate(-2deg);transform-origin:left;margin-bottom:14px}
h1{font-size:${s.title.length > 2 ? 84 : 100}px;font-weight:900;line-height:.98;letter-spacing:-2.5px}
mark{background:none;color:inherit;padding:0 6px;margin:0 -6px 0 0;position:relative;z-index:0;white-space:nowrap}
mark::before{content:"";position:absolute;left:-10px;right:-10px;top:52%;bottom:2%;background:var(--mark);z-index:-1;transform:rotate(-1.2deg) skewX(-8deg);border-radius:4px 14px 6px 12px}
.stack{max-width:600px;margin-top:30px;font-family:'JetBrains Mono',monospace;font-size:21px;color:var(--muted);line-height:1.5}
.brand{position:absolute;left:70px;bottom:52px;display:flex;align-items:center;gap:12px;font-weight:800;font-size:26px;letter-spacing:-.4px}
.brand img{width:40px;height:40px}
.right{position:absolute;right:56px;top:50%;transform:translateY(-50%) rotate(${tilt}deg);width:520px}
.window{background:${board ? '#15181a' : '#1e1e1e'};border-radius:10px;box-shadow:0 2px 0 rgba(0,0,0,.25),0 18px 40px rgba(0,0,0,${board ? '.45' : '.22'});overflow:hidden;border:1px solid rgba(255,255,255,.06)}
.bar{height:34px;background:#2b2b2b;display:flex;align-items:center;gap:7px;padding:0 12px}
.bar i{width:11px;height:11px;border-radius:50%;background:#555}
.bar span{margin-left:10px;color:#9a9a9a;font:500 14px 'JetBrains Mono',monospace}
pre{padding:18px 20px;font:400 17px/1.55 'JetBrains Mono',monospace;font-variant-ligatures:none;font-feature-settings:'liga' 0,'calt' 0;color:#d6d6d6;white-space:pre}
.k{color:#c792ea}.s{color:#c3e88d}.n{color:#f78c6c}.c{color:#7f848e;font-style:italic}
.term pre{color:#cfcfcf}.term b{color:#8bd36b;font-weight:600}.term .hit{background:rgba(255,90,90,.18);outline:2px solid #ff6b6b;outline-offset:1px;border-radius:2px}
.result{margin:0 20px 18px;border-collapse:collapse;font:400 16px 'JetBrains Mono',monospace;font-feature-settings:'liga' 0,'calt' 0;color:#ddd;width:calc(100% - 40px)}
.result th{color:#888;text-align:left;font-weight:400;border-bottom:1px solid #444;padding:4px 8px}
.result td{padding:4px 8px;border-bottom:1px dashed #333}
.result td:last-child,.result th:last-child{text-align:right}
.sheet{background:#fffdf6;color:#1c1917;padding:30px 34px 26px;box-shadow:0 18px 40px rgba(0,0,0,.18);position:relative;
  background-image:repeating-linear-gradient(transparent 0 37px,#cfe0f2 37px 38px);background-position:0 72px}
.sheet::before{content:"";position:absolute;left:60px;top:0;bottom:0;width:2px;background:#f2b8b8}
.tape{position:absolute;top:-16px;left:50%;width:120px;height:32px;margin-left:-60px;background:rgba(240,225,170,.75);transform:rotate(-3deg)}
.sheet h3{font:700 32px Caveat,cursive;margin:0 0 6px 46px}
.sheet table{width:100%;border-collapse:collapse;font:600 30px Caveat,cursive;margin-left:40px;width:calc(100% - 40px)}
.sheet td{height:38px}.sheet td:last-child{text-align:right;font-family:'JetBrains Mono',monospace;font-size:20px;font-weight:600}
.sheet tr.hit td{position:relative}.sheet tr.hit td:first-child{color:#c2410c}
.sheet tr.hit{outline:3px solid #ea580c;outline-offset:-2px;border-radius:40%}
.sketch svg{display:block;margin:auto;filter:url(#rough);overflow:visible}
.sketch line,.sketch path,.sketch rect,.sketch circle{stroke:var(--ink);stroke-width:3;fill:none;stroke-linecap:round;stroke-linejoin:round}
.sketch .fill{fill:${board ? 'rgba(255,255,255,.04)' : '#fffdf6'}}
.sketch .accentFill{fill:var(--mark)}
.sketch .faint{stroke-width:1.5;opacity:.45}
.sketch .dot{fill:var(--ink);stroke:none}
.sketch .accent{stroke:var(--accent);stroke-width:3;stroke-dasharray:none}
.sketch .thick{stroke-width:5}
.sketch text{fill:var(--ink);font:700 26px Outfit,sans-serif;stroke:none}
.sketch text.hand{font:700 28px Caveat,cursive}.sketch text.big{font-size:32px}
.sketch text.accentText{fill:var(--accent)}
.scribble{font-family:Caveat,cursive;font-size:36px;color:var(--accent);margin-top:22px;transform:rotate(-1.5deg);text-align:center}
</style></head><body>
<svg width="0" height="0" style="position:absolute">
  <filter id="rough"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="${Math.floor(r() * 99)}"/><feDisplacementMap in="SourceGraphic" scale="4"/></filter>
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
</svg>
<div class="left">
  <div class="note">${esc(s.note)}</div>
  <h1>${titleHtml(s.title)}</h1>
  <div class="stack">${esc(s.stack)}</div>
</div>
<div class="brand"><img src="${logo}" alt="">Binary Vidya</div>
<div class="right">${card(s.card)}${s.scribble ? `<div class="scribble">${esc(s.scribble.text)}</div>` : ''}</div>
<script>
document.fonts.ready.then(() => {
  const fit = (el, box, min) => {
    let size = parseFloat(getComputedStyle(el).fontSize);
    while (size > min && (el.scrollWidth > box || el.getBoundingClientRect().width > box)) {
      size -= 1; el.style.fontSize = size + 'px';
    }
  };
  const h1 = document.querySelector('h1');
  h1.style.width = 'max-content';
  fit(h1, 580, 56);
  document.querySelectorAll('pre').forEach((pre) => {
    pre.style.width = 'max-content';
    const max = pre.parentElement.clientWidth;
    fit(pre, max, 11);
    pre.style.width = '';
    const lines = pre.textContent.split(String.fromCharCode(10)).length;
    if (lines > 12) pre.style.lineHeight = '1.45';
  });
  document.body.dataset.ready = '1';
});
</script>
</body></html>`;
}

const only = process.argv.slice(2);
const list = only.length ? subjects.filter((s) => only.includes(s.slug)) : subjects;
if (!list.length) throw new Error(`No subject matches ${only.join(', ')}`);

mkdirSync(outDir, { recursive: true });
const work = mkdtempSync(join(tmpdir(), 'bv-thumbs-'));
try {
  for (const s of list) {
    const html = join(work, `${s.slug}.html`);
    const png = join(work, `${s.slug}.png`);
    writeFileSync(html, page(s));
    execFileSync(CHROME, [
      '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
      '--window-size=1280,720', '--virtual-time-budget=6000', `--screenshot=${png}`, `file://${html}`,
    ], { stdio: 'ignore', timeout: 60000 });
    const out = join(outDir, `${s.slug}.jpg`);
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '86', png, '--out', out], { stdio: 'ignore' });
    console.log(`✓ ${s.slug}.jpg  → use for ${s.target}`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
