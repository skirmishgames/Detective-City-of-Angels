// "Add your own pictures" for a published case. Pictures live in this browser only (IndexedDB).
import { LETTERS, cardName, migrate } from './model.js?v=202612312201';
import * as store from './store.js?v=202612312201';
import { loadLibrary, loadLibraryCase } from './library.js?v=202612312201';
import { renderCaseCard, renderMysteryFront, fontsReady } from './render.js?v=202612312201';
import { resetPlayCache } from './play.js?v=202612312201';

const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const FACE = { x: 0.5, y: 0.3, w: 0.4 };
const NOTE = 'Some pictures were added by the person who made this copy and are not Van Ryder Games artwork.';

// Every card that can hold a picture. Information cards use the note template.
export function slots(c) {
  return c.cards.filter(k => k.type !== 'info').map(k => ({
    id: k.id, kind: k.type, obj: k, open: k.type === 'victim' || !!k.faceUp,
    label: `Case card ${LETTERS[c.cards.indexOf(k)]}`, name: cardName(c, k),
  })).concat(c.mystery.map((m, i) => ({ id: m.id, kind: 'mystery', obj: m, open: false, label: `Mystery card ${i + 1}`, name: m.title })));
}

// Put the saved pictures on a case (a throwaway copy, never the stored case).
export async function applyPictures(c, slug) {
  const rec = await store.getPictures(slug);
  if (!rec || rec.off) return c;
  let n = 0;
  for (const s of slots(c)) {
    const p = rec.pics[s.id];
    if (!p) continue;
    n++;
    const im = { src: 'img:' + p.img, zoom: p.zoom || 1, x: p.x || 0, y: p.y || 0 };
    if (s.kind === 'suspect') {
      im.face = p.face || FACE;
      // The Search card strip is 560 x 300. Slide it so the face is in view.
      const range = 1 - (300 / 560) * ((p.w || 1) / (p.h || 1));
      const y = range > 0.02 ? Math.max(-1, Math.min(1, 1 - 2 * (im.face.y - 0.27) / range)) : 0;
      for (const q of c.search) if (q.kind === 'suspect' && q.suspect === s.id) q.image = { src: 'suspect', zoom: 1, x: 0, y: y || 0.001 };
    }
    s.obj.image = im;
  }
  if (n) c.artNote = [c.artNote, NOTE].filter(Boolean).join(' ');
  return c;
}
export async function pictureCount(slug) {
  const rec = await store.getPictures(slug);
  return { n: Object.keys(rec?.pics || {}).length, off: !!rec?.off };
}

// ---------- page ----------
let P = null; // { view, slug, entry, base, rec, names }
export async function picturesView(view, slug) {
  view.innerHTML = '<p class="progress">Opening the case ...</p>';
  const entry = (await loadLibrary()).find(x => x.slug === slug && x.data);
  if (!entry) { view.innerHTML = '<div class="panel empty">That case is not in the <a href="#/files">Case files</a>.</div>'; return; }
  const data = await loadLibraryCase(entry);
  const rec = await store.getPictures(slug) || { pics: {}, off: false };
  P = { view, slug, entry, base: migrate(JSON.parse(JSON.stringify(data.case))), rec, names: false };
  draw();
}
const saveRec = async () => { await store.putPictures(P.slug, P.rec); resetPlayCache(); };

function slotHTML(s) {
  const p = P.rec.pics[s.id];
  const show = s.open || P.names;
  const range = (k, label, min, max, step, val) => `<label class="f"><span>${label}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${val}" data-pk="${k}" data-id="${s.id}"></label>`;
  const f = p?.face || FACE;
  return `<article class="picslot" id="slot-${s.id}">
    <h3>${s.label}${show ? ` <span class="muted">${esc(s.name)}</span>` : ''}</h3>
    <div class="picprev" data-prev="${s.id}">${show || p ? '' : '<span class="muted small">Hidden. It has a spoiler.</span>'}</div>
    <div class="btns">
      <button class="btn small" data-pic-act="pick" data-id="${s.id}">${p ? 'Change' : 'Add picture'}</button>
      ${p ? `<button class="btn small ghost" data-pic-act="remove" data-id="${s.id}">Use kit art</button>` : ''}
    </div>
    <p class="hint">${s.kind === 'suspect' || s.kind === 'victim' ? 'Best size: square.' : s.kind === 'mystery' ? 'Best size: tall, 2:3. Keep the subject in the top third.' : 'Best size: tall, 2:3. Keep the object in the top half.'}</p>
    ${p ? `<details><summary>Adjust</summary>
      ${range('zoom', 'Zoom', 1, 3, 0.02, p.zoom || 1)}${range('x', 'Left / right', -1, 1, 0.02, p.x || 0)}${range('y', 'Up / down', -1, 1, 0.02, p.y || 0)}
      ${s.kind === 'suspect' ? `<p class="hint">Tap the middle of the face. Response cards and standees are cropped around it.</p>
        <div class="facepick" data-face="${s.id}"><img alt="Your picture"><i style="left:${f.x * 100}%;top:${f.y * 100}%"></i></div>
        ${range('w', 'Head size', 0.15, 0.9, 0.01, f.w)}` : ''}
    </details>` : ''}
  </article>`;
}
function draw() {
  const all = slots(P.base), n = all.filter(s => P.rec.pics[s.id]).length;
  P.view.innerHTML = `<p><a href="#/files">Back to the Case files</a></p>
  <h1>Your pictures: ${esc(P.entry.title)}</h1>
  <div class="panel">
    <p>Add your own pictures before you print or play. Cards without one keep the kit art.</p>
    <p><strong>Your pictures stay in this browser.</strong> They are never uploaded to this site. Clearing your browser data deletes them, so save a picture file as a backup.</p>
    <p>Use pictures you're allowed to use. If any are AI-generated, keep them for your own table: please don't share the PDF or the picture file.</p>
    <div class="btns">
      <button class="btn small" data-pic-act="load">Load a picture file</button>
      ${n ? '<button class="btn small ghost" data-pic-act="save">Save a picture file</button><button class="btn small ghost" data-pic-act="clear">Remove all</button>' : ''}
      ${P.names ? '' : '<button class="btn small ghost spoil" data-pic-act="names">Show every card (spoilers)</button>'}
    </div>
    ${n ? `<label class="picuse"><input type="checkbox" data-pic-use${P.rec.off ? '' : ' checked'}> Use my pictures when I print or play this case</label>` : ''}
    <p class="progress" id="picmsg" role="status">${n ? `${n} of ${all.length} cards have your picture.` : ''}</p>
    ${n ? `<div class="btns"><button class="btn small red" data-act="libpdf" data-slug="${P.slug}">Print set (PDF)</button><a class="btn small" href="#/play/lib/${P.slug}">Play</a></div><div class="progress" id="libprog-${P.slug}"></div>` : ''}
  </div>
  <div class="picgrid">${all.map(slotHTML).join('')}</div>`;
  for (const s of all) if (s.open || P.names || P.rec.pics[s.id]) preview(s.id);
  for (const el of P.view.querySelectorAll('[data-face] img')) store.imageURL(P.rec.pics[el.parentNode.dataset.face].img).then(u => { if (u) el.src = u; });
}
async function preview(id) {
  await fontsReady();
  const me = P, c = JSON.parse(JSON.stringify(P.base));
  const rec = P.rec.off ? { ...P.rec, off: false } : P.rec;
  const s = slots(c).find(x => x.id === id), p = rec.pics[id];
  if (p) s.obj.image = { src: 'img:' + p.img, zoom: p.zoom || 1, x: p.x || 0, y: p.y || 0 };
  // Keep a spoiler card's words hidden: show the picture only.
  const r = s.kind === 'mystery' ? await renderMysteryFront(c, s.obj) : await renderCaseCard(c, s.obj);
  if (P !== me) return;
  const box = P.view.querySelector(`[data-prev="${id}"]`);
  if (!box) return;
  r.canvas.removeAttribute('style');
  box.classList.toggle('covered', !(s.open || P.names));
  box.classList.toggle('mys', s.kind === 'mystery');
  box.replaceChildren(r.canvas);
}

async function toBlob(file) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * s); cv.height = Math.round(bmp.height * s);
  const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(bmp, 0, 0, cv.width, cv.height);
  return { blob: await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.92)), w: cv.width, h: cv.height };
}
const num = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
async function loadFile(file) {
  const d = JSON.parse(await file.text());
  if (d.app !== 'dcoa-pictures' || !d.pics) throw new Error('This is not a picture file.');
  if (d.slug !== P.slug) throw new Error(`This picture file is for another case: ${d.title || d.slug}.`);
  const ids = new Set(slots(P.base).map(s => s.id));
  const next = { pics: {}, off: false };
  for (const [id, p] of Object.entries(d.pics)) {
    if (!ids.has(id) || !/^data:image\/(png|jpeg|webp);base64,/.test(p.data || '')) continue;
    const { blob, w, h } = await toBlob(await (await fetch(p.data)).blob());
    next.pics[id] = { img: await store.putImage(blob), w, h, zoom: num(p.zoom, 1, 3, 1), x: num(p.x, -1, 1, 0), y: num(p.y, -1, 1, 0) };
    if (p.face) next.pics[id].face = { x: num(p.face.x, 0, 1, FACE.x), y: num(p.face.y, 0, 1, FACE.y), w: num(p.face.w, 0.15, 0.9, FACE.w) };
  }
  if (!Object.keys(next.pics).length) throw new Error('No pictures in this file match the case.');
  await drop(Object.keys(P.rec.pics));
  P.rec = next; await saveRec();
}
async function drop(ids) { await store.deleteImages(ids.map(id => P.rec.pics[id]?.img).filter(Boolean)); }

const picker = (accept, on) => {
  const i = Object.assign(document.createElement('input'), { type: 'file', accept, hidden: true });
  document.body.appendChild(i);
  i.addEventListener('change', async () => {
    const f = i.files[0]; i.value = '';
    if (!f || !P) return;
    try { await on(f); draw(); } catch (e) { say(e instanceof SyntaxError ? 'This is not a picture file.' : e.message || 'Could not read that file.'); }
  });
  return i;
};
let target = '';
const say = t => { const m = document.getElementById('picmsg'); if (m) m.textContent = t; };
const pickImage = picker('image/*', async f => {
  let b; try { b = await toBlob(f); } catch { throw new Error('Could not read that picture.'); }
  await drop([target]);
  P.rec.pics[target] = { img: await store.putImage(b.blob), w: b.w, h: b.h, zoom: 1, x: 0, y: 0 };
  await saveRec();
});
pickImage.id = 'pickOwnPicture';
const pickFile = picker('.json,application/json', loadFile);
pickFile.id = 'pickPictureFile';

const ACT = {
  pick(el) { target = el.dataset.id; pickImage.click(); },
  async remove(el) { await drop([el.dataset.id]); delete P.rec.pics[el.dataset.id]; await saveRec(); draw(); },
  load() { pickFile.click(); },
  async save() {
    const pics = {};
    for (const [id, p] of Object.entries(P.rec.pics)) { const { img, ...rest } = p; const data = await store.imageData(img); if (data) pics[id] = { ...rest, data }; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'dcoa-pictures', version: 1, slug: P.slug, title: P.entry.title, pics })], { type: 'application/json' }));
    a.download = `${P.slug}-pictures.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  },
  async clear() {
    if (!confirm('Remove all your pictures from this case? The cards go back to kit art.')) return;
    await drop(Object.keys(P.rec.pics)); P.rec = { pics: {}, off: false }; await saveRec(); draw();
  },
  names() { if (confirm('This shows every suspect and clue in the case. Continue?')) { P.names = true; draw(); } },
};
const inside = e => P && P.view.querySelector('.picgrid') && P.view.contains(e.target);
document.addEventListener('click', async e => {
  if (!inside(e)) return;
  const b = e.target.closest('[data-pic-act]');
  if (b) { e.preventDefault(); ACT[b.dataset.picAct]?.(b); return; }
  const f = e.target.closest('[data-face]');
  if (f) {
    const r = f.getBoundingClientRect(), p = P.rec.pics[f.dataset.face];
    p.face = { ...(p.face || FACE), x: num((e.clientX - r.left) / r.width, 0, 1, 0.5), y: num((e.clientY - r.top) / r.height, 0, 1, 0.3) };
    const dot = f.querySelector('i'); dot.style.left = p.face.x * 100 + '%'; dot.style.top = p.face.y * 100 + '%';
    await saveRec();
  }
});
document.addEventListener('change', async e => {
  if (!inside(e)) return;
  if (e.target.matches('[data-pic-use]')) { P.rec.off = !e.target.checked; await saveRec(); return; }
  const k = e.target.dataset.pk; if (!k) return;
  const p = P.rec.pics[e.target.dataset.id], v = Number(e.target.value);
  if (k === 'w') p.face = { ...(p.face || FACE), w: v }; else p[k] = v;
  await saveRec(); if (k !== 'w') preview(e.target.dataset.id);
});
