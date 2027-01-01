// Checks the chapter content against every rule in rules.js. Run: node --test tests/test_content.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { content } = require('./content.js');
const RULES = require('./rules.js');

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
