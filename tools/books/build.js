#!/usr/bin/env node
/*
 * Builds the downloadable editions for the G OffSec book library (books/).
 *   node tools/books/build.js            -> covers + PDFs + video slides
 * Then run tools/books/build.sh for EPUB (pandoc) and the video book (ffmpeg).
 * Source of truth: content/<id>/book.json + chapter HTML + audio.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(ROOT, 'books');
const AUTHOR = 'Goutham Kumar';
const meta = require('./meta.json');

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function coverSvg(b, m) {
  const words = b.title.split(' ');
  // break the title into lines of at most ~12 chars
  const lines = [];
  for (const w of words) {
    const last = lines[lines.length - 1];
    if (last && (last + ' ' + w).length <= 12) lines[lines.length - 1] = last + ' ' + w;
    else lines.push(w);
  }
  const fs1 = lines.some(l => l.length > 10) ? 150 : 176;
  const titleY = 1180 - (lines.length - 1) * fs1 * 0.55;
  const t = lines.map((l, i) => `<text x="140" y="${titleY + i * fs1 * 1.05}" font-size="${fs1}" font-weight="900" fill="#fff" letter-spacing="-4">${esc(l)}</text>`).join('');
  let grid = '';
  for (let x = 0; x <= 1600; x += 80) grid += `<line x1="${x}" y1="0" x2="${x}" y2="2400"/>`;
  for (let y = 0; y <= 2400; y += 80) grid += `<line x1="0" y1="${y}" x2="1600" y2="${y}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 2400" width="1600" height="2400" font-family="Inter, 'DejaVu Sans', sans-serif">
<defs>
 <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#070a10"/><stop offset="1" stop-color="${m.dark}"/></linearGradient>
 <radialGradient id="glow" cx=".78" cy=".22" r=".7"><stop offset="0" stop-color="${m.accent}" stop-opacity=".55"/><stop offset="1" stop-color="${m.accent}" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1600" height="2400" fill="url(#bg)"/>
<g stroke="${m.accent}" stroke-opacity=".07" stroke-width="2">${grid}</g>
<rect width="1600" height="2400" fill="url(#glow)"/>
<g transform="translate(1080 520)" fill="none" stroke="${m.accent}" stroke-width="10" stroke-linejoin="round" opacity=".9">
 <polygon points="300,0 150,260 -150,260 -300,0 -150,-260 150,-260"/>
 <polygon points="200,0 100,173 -100,173 -200,0 -100,-173 100,-173" opacity=".55"/>
 <polygon points="100,0 50,87 -50,87 -100,0 -50,-87 50,-87" opacity=".3"/>
</g>
<text x="1080" y="575" font-size="170" text-anchor="middle">${m.emoji}</text>
<rect x="140" y="220" width="${60 + m.category.length * 30}" height="72" rx="14" fill="${m.accent}"/>
<text x="170" y="270" font-size="40" font-weight="800" fill="#05070a" letter-spacing="6">${esc(m.category.toUpperCase())}</text>
<text x="140" y="${titleY - fs1 - 40}" font-size="44" font-family="'DejaVu Sans Mono', monospace" fill="${m.accent}">// G OffSec field manual</text>
${t}
<rect x="140" y="${titleY + lines.length * fs1 * 1.05 - 60}" width="260" height="14" fill="${m.accent}"/>
<text x="140" y="${titleY + lines.length * fs1 * 1.05 + 60}" font-size="54" fill="#cfd8e3" font-weight="500">${esc(m.tagline)}</text>
<text x="140" y="2180" font-size="64" font-weight="800" fill="#fff">${AUTHOR}</text>
<text x="140" y="2250" font-size="38" font-family="'DejaVu Sans Mono', monospace" fill="${m.accent}">${b.chapters.length} chapters · ebook · audiobook</text>
</svg>`;
}

const PRINT_CSS = `
@page { size: A4; margin: 20mm 18mm 22mm; }
@page :first { margin: 0; }
* { box-sizing: border-box; }
body { font-family: Inter, 'DejaVu Sans', sans-serif; font-size: 10.5pt; line-height: 1.55; color: #1b2330; margin: 0; }
.cover { width: 210mm; height: 297mm; page-break-after: always; overflow: hidden; }
.cover svg { width: 100%; height: 100%; display: block; }
.titlepage { page-break-after: always; padding-top: 70mm; }
.titlepage h1 { font-size: 34pt; margin: 0 0 6mm; letter-spacing: -1px; color: #0b0f16; }
.titlepage .tag { font-size: 14pt; color: #4a5566; }
.titlepage .by { margin-top: 20mm; font-size: 13pt; font-weight: 700; }
.titlepage .note { margin-top: 60mm; font-size: 9pt; color: #6b7685; }
.toc { page-break-after: always; }
.toc h2 { font-size: 20pt; border-bottom: 3px solid var(--acc); padding-bottom: 3mm; }
.toc ol { padding-left: 8mm; } .toc li { margin: 2.2mm 0; }
.toc a { color: #1b2330; text-decoration: none; }
.ch { page-break-before: always; }
.ch-kick { font-family: 'DejaVu Sans Mono', monospace; color: var(--acc-d); font-size: 9pt; letter-spacing: 1px; text-transform: uppercase; }
h1 { font-size: 21pt; line-height: 1.15; color: #0b0f16; margin: 2mm 0 5mm; letter-spacing: -.4px; page-break-after: avoid; }
h2 { font-size: 15pt; color: var(--acc-d); margin: 7mm 0 2mm; page-break-after: avoid; }
h3 { font-size: 12.5pt; margin: 5mm 0 2mm; page-break-after: avoid; }
h4 { font-size: 11pt; margin: 4mm 0 1mm; color: #4a5566; }
p { margin: 0 0 3mm; orphans: 3; widows: 3; }
strong { color: #0b0f16; }
a { color: var(--acc-d); }
code { font-family: 'DejaVu Sans Mono', monospace; font-size: .86em; background: #f0f3f7; padding: .5px 4px; border-radius: 3px; }
pre { background: #f4f6f9; border: 1px solid #dde3ea; border-radius: 6px; padding: 3mm; font-size: 8.5pt; white-space: pre-wrap; word-break: break-word; page-break-inside: avoid; }
pre code { background: none; padding: 0; }
table { width: 100%; border-collapse: collapse; margin: 3mm 0; font-size: 9pt; page-break-inside: auto; }
tr { page-break-inside: avoid; }
th { background: #eef1f5; text-align: left; } th, td { border: 1px solid #d5dce4; padding: 1.6mm 2.2mm; vertical-align: top; }
blockquote { border-left: 3px solid #e0a800; background: #fff8e1; margin: 3mm 0; padding: 2mm 4mm; }
.scn, .keytake, .defend { border-left: 3px solid var(--acc); background: #f5f7fa; padding: 2mm 4mm; margin: 3mm 0; page-break-inside: avoid; }
.lab { font-family: 'DejaVu Sans Mono', monospace; font-size: 8pt; font-weight: 700; letter-spacing: 1px; color: var(--acc-d); }
figure { margin: 4mm 0; text-align: center; page-break-inside: avoid; }
figcaption, .cap { font-size: 8.5pt; color: #6b7685; }
svg { max-width: 100%; height: auto; }
.svgwrap { border: 1px solid #dde3ea; border-radius: 6px; padding: 2mm; page-break-inside: avoid; }
.pn { color: #6b7685; font-style: italic; }
hr { border: 0; border-top: 1px dashed #c9d1da; margin: 5mm 0; }
img { max-width: 100%; }
`;

function printHtml(id, b, m) {
  const chapters = b.chapters.map((c, i) => {
    const html = fs.readFileSync(path.join(ROOT, 'content', id, c.file), 'utf8');
    return `<section class="ch" id="ch${i + 1}"><div class="ch-kick">Chapter ${i + 1} · ${esc(b.title)}</div>${html}</section>`;
  }).join('\n');
  const toc = b.chapters.map((c, i) => `<li><a href="#ch${i + 1}">${esc(c.title)}</a></li>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(b.title)} — ${AUTHOR}</title>
<style>:root{--acc:${m.accent};--acc-d:${m.print}}${PRINT_CSS}</style></head><body>
<div class="cover">${coverSvg(b, m)}</div>
<div class="titlepage"><h1>${esc(b.title)}</h1><div class="tag">${esc(m.tagline)}</div>
<div class="by">${AUTHOR}</div>
<div class="note">G OffSec field manual · ${b.chapters.length} chapters<br>Free to read and share for learning. © ${AUTHOR}.<br>Audiobook, EPUB and more formats: the G OffSec book library.</div></div>
<div class="toc"><h2>Contents</h2><ol>${toc}</ol></div>
${chapters}
</body></html>`;
}

function slideHtml(b, m, i, total, ch) {
  const author = m.author || AUTHOR;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:LatoW;font-weight:400;src:url('file://${ROOT}/books/fonts/lato-latin-400-normal.woff2')}
@font-face{font-family:LatoW;font-weight:900;src:url('file://${ROOT}/books/fonts/lato-latin-900-normal.woff2')}
html,body{margin:0;width:1920px;height:1080px;overflow:hidden;font-family:LatoW,Lato,Inter,'DejaVu Sans',sans-serif;background:#06101f;color:#fff}
.bg{position:absolute;inset:0;background:radial-gradient(1100px 700px at 85% 10%, ${m.accent}44, transparent 60%),linear-gradient(160deg,#06101f,${m.dark})}
.rule{width:220px;height:6px;background:#ff8a3d;margin-top:34px}
.grid{position:absolute;inset:0;background-image:linear-gradient(${m.accent}12 2px,transparent 2px),linear-gradient(90deg,${m.accent}12 2px,transparent 2px);background-size:60px 60px}
.wrap{position:absolute;left:140px;right:140px;top:150px;bottom:120px;display:flex;flex-direction:column}
.kick{font-family:'DejaVu Sans Mono',monospace;color:${m.accent};font-size:34px;letter-spacing:2px}
.num{font-size:200px;font-weight:900;color:${m.accent};line-height:1;margin-top:50px;letter-spacing:-6px}
.t{font-size:${ch.title.length > 48 ? 70 : 86}px;font-weight:900;line-height:1.06;letter-spacing:-2px;margin-top:24px;max-width:1500px}
.foot{margin-top:auto;display:flex;align-items:center;gap:30px;font-size:30px;color:#cfd8e3}
.bar{flex:1;height:10px;background:#ffffff1f;border-radius:6px;overflow:hidden}.bar i{display:block;height:100%;width:${(i / total) * 100}%;background:${m.accent}}
</style></head><body><div class="bg"></div><div class="grid"></div><div class="wrap">
<div class="kick" style="color:#ff8a3d">${esc((m.series || 'G OffSec').toUpperCase())}</div>
<div class="num">${String(i).padStart(2, '0')}</div>
<div class="t">${esc(ch.title)}</div><div class="rule"></div>
<div class="foot"><span>Chapter ${i} of ${total}</span><div class="bar"><i></i></div><span>${esc(b.title)}${m.subtitle ? ' · ' + esc(m.subtitle) : ''} · ${esc(author)}</span></div>
</div></body></html>`;
}

(async () => {
  const only = process.argv[2];
  const lib = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/library.json'), 'utf8'));
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const entry of lib) {
    const id = entry.id;
    if (only && only !== id) continue;
    const b = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', id, 'book.json'), 'utf8'));
    const m = meta[id];
    const dir = path.join(OUT, 'files', id);
    fs.mkdirSync(dir, { recursive: true });
    fs.mkdirSync(path.join(OUT, 'covers'), { recursive: true });
    const svg = coverSvg(b, m);
    fs.writeFileSync(path.join(OUT, 'covers', `${id}.svg`), svg);

    // cover PNG (for EPUB cover + video intro)
    const tmp = path.join(ROOT, 'tools/books/.tmp', id);
    fs.mkdirSync(tmp, { recursive: true });
    if (m.cover) {
      // real cover art: render it to cover.png at 600 px wide
      await page.setViewportSize({ width: 600, height: 848 });
      await page.goto('file://' + path.join(OUT, m.cover));
      await page.screenshot({ path: path.join(tmp, 'cover.png') });
    } else {
    await page.setViewportSize({ width: 800, height: 1200 });
    await page.setContent(`<html><body style="margin:0">${svg.replace('width="1600" height="2400"', 'width="800" height="1200"')}</body></html>`);
    await page.screenshot({ path: path.join(tmp, 'cover.png') });
    }

    // PDF (skipped when the author's original PDF is published instead)
    if (!m.pdf) {
    console.log(`[${id}] pdf`);
    await page.setContent(printHtml(id, b, m), { waitUntil: 'load' });
    await page.pdf({
      path: path.join(dir, `${m.slug}.pdf`), format: 'A4', printBackground: true,
      displayHeaderFooter: true, headerTemplate: '<span></span>',
      footerTemplate: `<div style="width:100%;font-size:8px;color:#8a94a3;padding:0 18mm;display:flex;justify-content:space-between;font-family:sans-serif"><span>${esc(b.title)} — ${AUTHOR}</span><span class="pageNumber"></span></div>`,
    });
    }

    // Video-book slides (featured books only)
    if (m.video) {
      console.log(`[${id}] slides`);
      await page.setViewportSize({ width: 1920, height: 1080 });
      for (let i = 0; i < b.chapters.length; i++) {
        const sf = path.join(tmp, 'slide.html');
        fs.writeFileSync(sf, slideHtml(b, m, i + 1, b.chapters.length, b.chapters[i]));
        await page.goto('file://' + sf);
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: path.join(tmp, `slide-${String(i + 1).padStart(3, '0')}.png`) });
      }
    }
  }
  await browser.close();
})();
