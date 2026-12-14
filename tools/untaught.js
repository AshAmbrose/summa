// Lists words each chapter unit uses that aren't in its word list or an earlier unit.
// The app shows these automatically in the unit's word step ("Also in this unit" / "New words in this unit"); this report is for checking the lists.
// A word counts as taught once it's in a unit's word list (vocab) or has appeared in an earlier unit's sentences.
// Run: node tools/untaught.js   (from the repo root, after building bank.js)
global.window = {}; global.document = undefined;
require('../data.js'); require('../curriculum.js'); try { require('../chapters.js'); } catch (e) { console.error('chapters.js:', e.message); }
require('../bank.js');
const D = window.FWW_DATA, B = window.FWW_BANK;
const units = (D.UNITS || []).filter(u => u.chapter).sort((a, b) => (a.chapter - b.chapter) || a.id.localeCompare(b.id));
const seen = new Set(); let total = 0;
for (const u of units) {
  const vocab = new Set((u.vocab || []).map(v => v.fi.toLowerCase()));
  vocab.forEach(v => seen.add(v));
  const fresh = new Map();
  for (const it of B.filter(i => i.unit === u.id)) for (const w of it.words || []) {
    const l = (w.lemma || w.text).toLowerCase();
    if (/^[A-ZÄÖ]/.test(w.lemma || '') ) continue; // names
    if (!seen.has(l) && !vocab.has(l) && !fresh.has(l)) fresh.set(l, w.gloss);
  }
  for (const it of B.filter(i => i.unit === u.id)) for (const w of it.words || []) seen.add((w.lemma || w.text).toLowerCase());
  if (fresh.size) { total += fresh.size; console.log(`${u.id} (${u.kind}): ${[...fresh].map(([l, g]) => `${l} (${g})`).join(', ')}`); }
}
console.log(`${total} words are introduced outside the unit word lists (shown in each unit's word step).`);
