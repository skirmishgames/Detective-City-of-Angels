// The published case list and case data, fetched once.
let library = null;
export async function loadLibrary() {
  if (!library) library = fetch('cases/index.json', { cache: 'no-cache' }).then(r => r.json()).then(j => {
    const need = j.playtestsNeeded || 3;
    for (const x of j.cases) {
      if (Array.isArray(x.playtests)) x.status = x.playtests.length >= need ? 'playtested' : 'untested';
      x.need = need;
    }
    return j.cases;
  });
  return library;
}
const caseData = new Map();
export async function loadLibraryCase(entry) {
  if (!caseData.has(entry.slug)) caseData.set(entry.slug, fetch(entry.data, { cache: 'no-cache' }).then(r => r.json()));
  return caseData.get(entry.slug);
}
