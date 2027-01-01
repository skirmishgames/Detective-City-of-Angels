// Printable PDFs (jsPDF). Cards print at actual size with crop marks on shared edges.
import {
  SIZES, renderCaseCard, renderCaseBack, renderMysteryFront, renderMysteryBack,
  renderSearchFront, renderSearchBack, renderResponseCard, renderBriefing, renderStandee, STANDEE, responseCards, fontsReady,
} from './render.js?v=202701012214';
import { renderChiselPages } from './chisel.js?v=202701012214';
import { LETTERS, suspects } from './model.js?v=202701012214';

const PAPER = { letter: [215.9, 279.4], a4: [210, 297] };

function newDoc(paper) {
  const { jsPDF } = window.jspdf;
  return new jsPDF({ unit: 'mm', format: PAPER[paper] || PAPER.letter, compress: true });
}
const jpg = cv => cv.toDataURL('image/jpeg', 0.9);

// Required on every printed page (Van Ryder Games).
export const LEGAL = 'Artwork \u00a9 Van Ryder Games, used with permission. All other uses are expressly prohibited. Case Builder is not affiliated with Van Ryder Games.';
// A case can add its own line, such as a credit for pictures that are not kit art.
export const legalFor = c => c?.artNote ? `${LEGAL} ${c.artNote}` : LEGAL;

// Card sheets: run the notice up the left margin, clear of the crop marks.
function legalSide(doc, pw, ph, text) {
  doc.setFont('helvetica', 'normal'); doc.setFontSize(5.5); doc.setTextColor(90);
  const w = doc.getTextWidth(text);
  doc.text(text, 4.5, ph / 2 + w / 2, { angle: 90 });
  doc.setTextColor(0);
}
// Full-page sheets: a thin strip along the bottom edge.
function legalBottom(doc, pw, ph, text) {
  doc.setFillColor(255, 255, 255);
  doc.rect(0, ph - 3.2, pw, 3.2, 'F');
  doc.setFont('helvetica', 'normal'); doc.setFontSize(5.5); doc.setTextColor(70);
  const w = doc.getTextWidth(text);
  if (w > pw - 8) doc.setFontSize(5.5 * (pw - 8) / w);
  doc.text(text, pw / 2, ph - 1.1, { align: 'center' });
  doc.setTextColor(0);
}

// items: [{ front: canvas, back: canvas|null }]
function addSheets(doc, items, size, opt, label, first) {
  const [pw, ph] = PAPER[opt.paper] || PAPER.letter;
  const margin = 7;
  const cw = size.mmW, ch = size.mmH;
  const cols = Math.max(1, Math.floor((pw - 2 * margin) / cw));
  const rows = Math.max(1, Math.floor((ph - 2 * margin) / ch));
  const per = cols * rows;
  const gx = (pw - cols * cw) / 2, gy = (ph - rows * ch) / 2;
  const hasBacks = opt.backs && items.some(i => i.back);
  let pageCount = 0;
  const addPage = () => { if (!first.done) { first.done = true; } else doc.addPage(); pageCount++; };
  for (let p = 0; p * per < items.length; p++) {
    const chunk = items.slice(p * per, p * per + per);
    const n = chunk.length, usedRows = Math.ceil(n / cols);
    addPage();
    chunk.forEach((it, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      doc.addImage(jpg(it.front), 'JPEG', gx + col * cw, gy + row * ch, cw, ch, undefined, 'FAST');
    });
    marks(doc, gx, gy, cw, ch, cols, usedRows, pw, ph, opt);
    tag(doc, `${label}: fronts, sheet ${p + 1}`, pw, ph);
    legalSide(doc, pw, ph, opt.legal);
    if (hasBacks) {
      addPage();
      chunk.forEach((it, i) => {
        if (!it.back) return;
        const col = cols - 1 - (i % cols), row = Math.floor(i / cols); // mirrored for long-edge duplex
        doc.addImage(jpg(it.back), 'JPEG', gx + col * cw, gy + row * ch, cw, ch, undefined, 'FAST');
      });
      marks(doc, gx, gy, cw, ch, cols, usedRows, pw, ph, opt);
      tag(doc, `${label}: backs, sheet ${p + 1} (print on the reverse, flip on long edge)`, pw, ph);
      legalSide(doc, pw, ph, opt.legal);
    }
  }
  return pageCount;
}
function marks(doc, gx, gy, cw, ch, cols, rows, pw, ph, opt) {
  if (opt.cropMarks === false) return;
  doc.setDrawColor(90); doc.setLineWidth(0.2);
  const x1 = gx + cols * cw, y1 = gy + rows * ch;
  const len = Math.min(5, gx - 1.5, gy - 1.5);
  if (len <= 0.5) return;
  for (let c = 0; c <= cols; c++) {
    const x = gx + c * cw;
    doc.line(x, gy - 1 - len, x, gy - 1);
    doc.line(x, y1 + 1, x, y1 + 1 + len);
  }
  for (let r = 0; r <= rows; r++) {
    const y = gy + r * ch;
    doc.line(gx - 1 - len, y, gx - 1, y);
    doc.line(x1 + 1, y, x1 + 1 + len, y);
  }
}
function tag(doc, text, pw, ph) {
  doc.setFontSize(6); doc.setTextColor(120);
  doc.text(text, pw / 2, ph - 2, { align: 'center' });
  doc.setTextColor(0);
}

async function caseItems(c, opt) {
  const out = [];
  for (let i = 0; i < c.cards.length; i++) {
    out.push({ front: (await renderCaseCard(c, c.cards[i])).canvas, back: (await renderCaseBack(LETTERS[i])).canvas });
    opt.progress?.(`Case card ${LETTERS[i]}`);
  }
  return out;
}
async function mysteryItems(c, opt) {
  const out = [];
  for (let i = 0; i < c.mystery.length; i++) {
    out.push({ front: (await renderMysteryFront(c, c.mystery[i])).canvas, back: (await renderMysteryBack(i + 1)).canvas });
    opt.progress?.(`Mystery card ${i + 1}`);
  }
  return out;
}
async function searchItems(c, opt) {
  const out = [];
  for (const s of c.search) {
    out.push({ front: (await renderSearchFront(c, s)).canvas, back: (await renderSearchBack(s.archive)).canvas });
    opt.progress?.('Search cards');
  }
  return out;
}
async function responseItems(c, opt) {
  const out = [];
  for (const rc of responseCards(c)) {
    out.push({ front: (await renderResponseCard(c, rc, 'front')).canvas, back: (await renderResponseCard(c, rc, 'back')).canvas });
    opt.progress?.(`Response card ${rc.num}`);
  }
  return out;
}
async function addBriefing(doc, c, opt, first) {
  const [pw, ph] = PAPER[opt.paper] || PAPER.letter;
  const { canvas } = await renderBriefing(c);
  if (first.done) doc.addPage(); else first.done = true;
  const s = Math.min(pw / SIZES.briefing.mmW, ph / SIZES.briefing.mmH);
  const w = SIZES.briefing.mmW * s, h = SIZES.briefing.mmH * s;
  doc.addImage(jpg(canvas), 'JPEG', (pw - w) / 2, (ph - h) / 2, w, h, undefined, 'FAST');
  legalBottom(doc, pw, ph, legalFor(c));
}

// Suspect standees: fold-over pairs, two to a row, those who start on the board first.
async function addStandees(doc, c, opt, first) {
  const sus = suspects(c).slice().sort((a, b) => Number(!!b.faceUp) - Number(!!a.faceUp));
  if (!sus.length) return;
  const [pw, ph] = PAPER[opt.paper] || PAPER.letter;
  const { mmW, mmH } = STANDEE;
  const gapX = 18, rowH = mmH + 14, top = 36, x0 = (pw - 2 * mmW - gapX) / 2;
  const per = 2 * Math.floor((ph - top - 12) / rowH);
  for (let i = 0; i < sus.length; i++) {
    const n = i % per;
    if (!n) {
      if (first.done) doc.addPage(); else first.done = true;
      legalSide(doc, pw, ph, opt.legal);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(30);
      doc.text('Suspect standees (Chisel only)', x0, 14);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
      doc.text(['Print at 100% on card stock. Cut out each pair as a block, fold on the dashed line with the pictures outside and glue.', 'When dry, cut around the arch. Slot the name strip into a standee base from the game.'], x0, 19.5);
    }
    const s = sus[i], x = x0 + (n % 2) * (mmW + gapX), y = top + Math.floor(n / 2) * rowH;
    doc.addImage(jpg((await renderStandee(c, s)).canvas), 'JPEG', x, y, mmW, mmH, undefined, 'FAST');
    doc.setDrawColor(90); doc.setLineWidth(0.2); doc.setLineDashPattern([1, 1], 0);
    doc.line(x + mmW / 2, y - 3, x + mmW / 2, y + mmH + 3);
    doc.setLineDashPattern([], 0);
    doc.setFontSize(7.5); doc.setTextColor(90);
    doc.text(s.faceUp ? 'Starts on the board' : 'Keep hidden until a card places them', x + mmW / 2, y + mmH + 6, { align: 'center' });
    doc.setTextColor(0);
    opt.progress?.(`Standee ${i + 1}`);
  }
}

export const PARTS = {
  briefing: { label: 'Detective briefing' },
  case: { label: 'Case cards', items: caseItems, size: 'case' },
  mystery: { label: 'Mystery cards', items: mysteryItems, size: 'case' },
  search: { label: 'Search cards', items: searchItems, size: 'search' },
  response: { label: 'Response cards', items: responseItems, size: 'response' },
  standee: { label: 'Standees' },
};

export async function buildPDF(c, parts, opt) {
  await fontsReady();
  opt = { ...opt, legal: legalFor(c) };
  const doc = newDoc(opt.paper);
  const first = { done: false };
  for (const key of parts) {
    const P = PARTS[key];
    if (key === 'briefing') { opt.progress?.('Briefing'); await addBriefing(doc, c, opt, first); continue; }
    if (key === 'standee') { await addStandees(doc, c, opt, first); continue; }
    const items = await P.items(c, opt);
    if (items.length) addSheets(doc, items, SIZES[P.size], opt, P.label, first);
  }
  if (!first.done) throw new Error('Nothing to print yet.');
  const slug = (c.title || 'case').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'case';
  const name = `${slug}-${parts.length === 1 ? parts[0] : 'print-set'}.pdf`;
  doc.save(name);
  return name;
}

// Chisel grid (landscape) and epilogue (portrait) in one file.
export async function buildChiselPDF(c, opt) {
  const { jsPDF } = window.jspdf;
  const size = PAPER[opt.paper] || PAPER.letter, text = legalFor(c);
  let doc = null;
  for (const p of await renderChiselPages(c, size)) {
    const o = p.land ? 'landscape' : 'portrait';
    if (doc) doc.addPage(size, o); else doc = new jsPDF({ unit: 'mm', format: size, orientation: o, compress: true });
    const [w, h] = p.land ? [size[1], size[0]] : size;
    doc.addImage(p.canvas.toDataURL('image/png'), 'PNG', 0, 0, w, h, undefined, 'FAST');
    legalBottom(doc, w, h, text);
  }
  const slug = (c.title || 'case').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'case';
  const name = `${slug}-chisel-pages.pdf`;
  doc.save(name);
  return name;
}
