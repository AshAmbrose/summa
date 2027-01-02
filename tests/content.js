// Gathers the chapter content the way the rules in rules.js expect it.
const { loadApp } = require('./load_app.js');

const app = loadApp('localhost'), T = app.__summaTest;
const copy = x => JSON.parse(JSON.stringify(x));
function content() {
  const isCh = u => /^c\d+[a-z]$/.test(u);
  return {
    items: copy(T.pool().filter(i => isCh(i.unit || '') && i.words)),
    units: copy(app.FWW_DATA.UNITS.filter(u => isCh(u.id))),
    lessons: copy(app.FWW_DATA.LESSONS),
    rules: new Set(T.pool().flatMap(i => [...(i.phrases || []).map(f => f.id), ...i.words.flatMap(w => w.parts.map(p => p.note && p.note.id))]).filter(Boolean)),
    verbTables: copy(T.tables().verbs),
    drills: new Set(T.tables().drills),
    accepts: (i, en) => T.checkTranslation(i, en).good
  };
}
module.exports = { content, T };
