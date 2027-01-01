// Checks the chapter content against every rule in rules.js. Run: node --test tests/test_content.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./load_app.js');
const RULES = require('./rules.js');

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
for (const r of RULES) {
  test(`${r.id}: ${r.what}`, () => {
    const found = r.check(content());
    assert.equal(found.length, 0, `${found.length} to fix (rule from: ${r.from})\n  ` + found.slice(0, 40).join('\n  '));
  });
  test(`${r.id} catches the problem when it is there`, () => {
    const c = content(), before = r.check(c).length; r.plant(c);
    assert.ok(r.check(c).length > before, 'the planted fault was not caught');
  });
}
