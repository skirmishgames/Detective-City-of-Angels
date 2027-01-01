// The Chisel's pages: the question grid and the epilogue, drawn on canvas so any alphabet prints.
import { CARD_TYPES, suspects, cardName, letterOf, cellResponses, orderedCell, assignCodes, lookLine } from './model.js?v=202701012214';
import { fontsReady } from './render.js?v=202701012214';

const K = 220 / 25.4; // pixels per mm
const TYPE = '"Courier Prime", "Courier New", monospace', HEAD = 'Oswald, "Arial Narrow", sans-serif', TITLE = '"Special Elite", "Courier New", monospace';
const M = 10 * K, FOOT = 9 * K; // margin, and the strip kept clear for the notice

function page(wmm, hmm, land) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(wmm * K); canvas.height = Math.round(hmm * K);
  const x = canvas.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, canvas.width, canvas.height);
  x.textBaseline = 'alphabetic';
  return { canvas, x, land, w: canvas.width, bottom: canvas.height - FOOT };
}
// Break text into lines no wider than width. The first line can start further in.
function wrap(x, text, width, indent = 0) {
  const out = [];
  for (const par of String(text || '').split('\n')) {
    let line = '', room = width - (out.length ? 0 : indent);
    for (let word of par.split(/\s+/).filter(Boolean)) {
      const t = line ? line + ' ' + word : word;
      if (x.measureText(t).width <= room) { line = t; continue; }
      if (line || (indent && !out.length)) { out.push(line); room = width; }
      while (x.measureText(word).width > room && word.length > 1) {
        let n = word.length; while (n > 1 && x.measureText(word.slice(0, n)).width > room) n--;
        out.push(word.slice(0, n)); word = word.slice(n); room = width;
      }
      line = word;
    }
    out.push(line);
  }
  return out;
}

export async function renderChiselPages(c, [pw, ph]) {
  await fontsReady();
  const pages = [];
  const title = (p, t) => { p.x.fillStyle = '#111'; p.x.font = `400 ${7 * K}px ${TITLE}`; p.x.fillText(t, M, M + 5.5 * K); };

  // ---- grid, landscape ----
  const { codes } = assignCodes(c), sus = suspects(c);
  const halves = [c.cards.slice(0, 6), c.cards.slice(6)].filter(h => h.length);
  const rowHead = 0.09;
  let size = 2.35 * K;
  const probe = page(ph, pw, true);
  const pad = 1 * K, tw = probe.w - 2 * M, rw = tw * rowHead, cw = (tw - rw) / 6;
  const cell = (s, k, fs) => {
    const x = probe.x, lh = fs * 1.24, items = [];
    let h = pad;
    for (const r of orderedCell(cellResponses(c, s.id, k.id))) {
      const lie = r.kind !== 'useful', code = codes.get(r.id) || '';
      x.font = `700 ${fs}px ${TYPE}`;
      const bw = x.measureText(code).width + 1.2 * K;
      const look = r.look ? wrap(x, lookLine(c, r.look), cw - 2 * pad) : [];
      x.font = `${lie ? 'italic ' : ''}400 ${fs}px ${TYPE}`;
      const lines = wrap(x, r.text, cw - 2 * pad, bw + 0.8 * K);
      items.push({ lie, code, bw, lines, look });
      h += (lines.length + look.length) * lh + 1 * K;
    }
    return { items, h };
  };
  const build = fs => halves.map(cols => sus.map(s => { const cells = cols.map(k => cell(s, k, fs)); return { s, cells, h: Math.max(8 * K, ...cells.map(q => q.h)) }; }));
  const headH = 8.4 * K, room = probe.bottom - M - headH - 10 * K;
  let data = build(size);
  while (size > 1.5 * K && data.some(h => h.some(r => r.h > room))) { size *= 0.94; data = build(size); }

  let p = page(ph, pw, true), y = M + 9 * K;
  title(p, `${c.title || 'Untitled case'}: Chisel grid`);
  pages.push(p);
  const x0 = M, colX = i => x0 + rw + i * cw;
  const box = (x, yy, w, h, fill) => { if (fill) { p.x.fillStyle = fill; p.x.fillRect(x, yy, w, h); } p.x.strokeStyle = '#777'; p.x.lineWidth = 1.5; p.x.strokeRect(x, yy, w, h); };
  const fitText = (t, x, yy, w, px, weight) => {
    let f = px; p.x.font = `${weight} ${f}px ${HEAD}`;
    while (p.x.measureText(t).width > w && f > px * 0.55) { f *= 0.95; p.x.font = `${weight} ${f}px ${HEAD}`; }
    p.x.fillText(t, x, yy);
  };
  const head = cols => {
    box(x0, y, rw, headH, '#eee');
    cols.forEach((k, i) => {
      box(colX(i), y, cw, headH, '#eee'); p.x.fillStyle = '#111'; p.x.textAlign = 'center';
      fitText(`(${letterOf(c, k.id)}) ${CARD_TYPES[k.type].label}`.toUpperCase(), colX(i) + cw / 2, y + 3.4 * K, cw - 2 * pad, 2.5 * K, 600);
      fitText(cardName(c, k).toUpperCase(), colX(i) + cw / 2, y + 6.9 * K, cw - 2 * pad, 2.7 * K, 600);
      p.x.textAlign = 'left';
    });
    y += headH;
  };
  halves.forEach((cols, hi) => {
    if (hi) { y += 4 * K; if (y + headH + (data[hi][0]?.h || 0) > p.bottom - 6 * K) { p = page(ph, pw, true); pages.push(p); y = M; } }
    head(cols);
    for (const r of data[hi]) {
      if (y + r.h > p.bottom - 6 * K) { p = page(ph, pw, true); pages.push(p); y = M; head(cols); }
      box(x0, y, rw, r.h, '#eee'); p.x.fillStyle = '#111'; p.x.font = `600 ${2.7 * K}px ${HEAD}`;
      wrap(p.x, cardName(c, r.s).toUpperCase(), rw - 2 * pad).forEach((l, i) => p.x.fillText(l, x0 + pad, y + 3.8 * K + i * 3.6 * K));
      r.cells.forEach((q, i) => {
        box(colX(i), y, cw, r.h);
        const lh = size * 1.24; let ty = y + pad + size * 0.86; const tx = colX(i) + pad;
        for (const it of q.items) {
          p.x.fillStyle = '#111'; p.x.fillRect(tx, ty - size * 0.84, it.bw, size * 1.06);
          p.x.fillStyle = '#fff'; p.x.font = `700 ${size}px ${TYPE}`; p.x.fillText(it.code, tx + 0.6 * K, ty);
          p.x.fillStyle = it.lie ? '#b3241f' : '#111'; p.x.font = `${it.lie ? 'italic ' : ''}400 ${size}px ${TYPE}`;
          it.lines.forEach((l, n) => { p.x.fillText(l, tx + (n ? 0 : it.bw + 0.8 * K), ty); ty += lh; });
          p.x.font = `700 ${size}px ${TYPE}`;
          it.look.forEach(l => { p.x.fillText(l, tx, ty); ty += lh; });
          ty += 1 * K;
        }
      });
      y += r.h;
    }
  });
  p.x.fillStyle = '#444'; p.x.font = `400 ${3 * K}px ${TYPE}`;
  p.x.fillText('Black: most useful response. Red italics: lie or misdirection.', x0, y + 4.6 * K);

  // ---- epilogue, portrait ----
  p = page(pw, ph, false); pages.push(p); y = M + 15 * K;
  title(p, `${c.title || 'Untitled case'}: epilogue`);
  const fs = 4 * K, lh = fs * 1.36, side = M + 5 * K;
  for (const par of String(c.epilogue || '').split(/\n+/).filter(t => t.trim())) {
    p.x.font = `400 ${fs}px ${TYPE}`; p.x.fillStyle = '#111';
    for (const l of wrap(p.x, par, p.w - 2 * side)) {
      if (y > p.bottom) { p = page(pw, ph, false); pages.push(p); y = M + 5 * K; p.x.font = `400 ${fs}px ${TYPE}`; p.x.fillStyle = '#111'; }
      p.x.fillText(l, side, y); y += lh;
    }
    y += lh * 0.55;
  }
  return pages;
}
