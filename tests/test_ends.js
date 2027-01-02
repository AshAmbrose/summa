// The end of a chapter: what opens when, whose progress stays open, and whether the pages can be played at all.
const { test } = require('node:test'), assert = require('node:assert/strict'), { loadApp } = require('./load_app.js');
const fresh = () => { const w = loadApp('localhost'); return [w, w.__summaTest]; };
const [W0, T0] = fresh(), units = W0.FWW_DATA.UNITS.filter(u => u.chapter), ids = c => units.filter(u => u.chapter === c).map(u => u.id);
const CH = Object.keys(W0.END_CHAPTERS).map(Number), lit = { course: { right: 14, n: 14 }, board: true, story: true };
const done = (...cs) => Object.fromEntries(cs.flatMap(ids).map(u => [u, 5])), plain = x => JSON.parse(JSON.stringify(x));
const open = (T, u) => T.unitState().find(s => s.u.id === u).open;

test('a new learner needs all three lanterns to open the next chapter', () => {
  const [, T] = fresh();
  T.setPath({ free: 1, steps: { ...done(1), [ids(1).at(-1)]: 4 } }); assert.equal(T.now().s.u.id, ids(1).at(-1), 'the last unit comes before the lanterns');
  T.setPath({ free: 1, steps: done(1) }); assert.equal(open(T, ids(2)[0]), false); assert.equal(T.now().end, 1);
  for (const k of Object.keys(lit)) { const two = { ...lit }; delete two[k]; T.setPath({ free: 1, steps: done(1), ends: { 1: two } }); assert.equal(open(T, ids(2)[0]), false, 'open without ' + k); }
  T.setPath({ free: 1, steps: done(1), ends: { 1: lit } }); assert.equal(open(T, ids(2)[0]), true); assert.equal(open(T, ids(2)[1]), false); assert.equal(T.now().s.u.id, ids(2)[0]);
});

test('chapters without a page yet open as before', () => {
  const [, T] = fresh(), c = Math.max(...CH) + 1; if (!ids(c + 1).length) return;
  T.setPath({ free: 1, steps: done(...Array.from({ length: c }, (_, i) => i + 1)), ends: Object.fromEntries(CH.map(n => [n, lit])) });
  assert.equal(open(T, ids(c + 1)[0]), true);
});

test('what was open before the lanterns arrived stays open', () => {
  const [, T] = fresh(), see = path => { T.setPath(plain(T.normProfile({ path }).path)); return T; };
  assert.equal(open(see({ steps: done(1) }), ids(2)[0]), true, 'chapter 1 finished');
  assert.equal(open(see({ steps: { [ids(3)[0]]: 2 } }), ids(3)[0]), true, 'chapter 3 started');
  see({ steps: done(1) }); assert.equal(T.now().s.u.id, ids(2)[0], 'the lanterns are not in the way');
  see({ steps: done(1) }); const p = plain(T.prof().path); p.steps = done(1, 2); see(p); assert.equal(open(T, ids(3)[0]), false, 'chapter 2 finished afterwards needs its lanterns');
  const q = see({ free: 1, steps: done(1) }); assert.equal(open(q, ids(2)[0]), false, 'a new learner is not let through by reloading');
});

test('a starting point from the quiz never ends up behind a lantern', () => {
  const [, T] = fresh(), at = { free: 1, chStart: 3, startUnit: ids(3)[0] };
  T.setPath({ ...at, steps: {} }); assert.equal(open(T, ids(3)[0]), true);
  T.setPath({ ...at, steps: done(1, 2) }); assert.equal(open(T, ids(3)[0]), true, 'going back to finish chapters 1 and 2 must not shut chapter 3');
});

test('lanterns from two devices are merged, and the better walk is kept', () => {
  const a = { at: 1, path: { free: 1, steps: {}, ends: { 1: { course: { right: 14, n: 14 }, board: true } } } }, b = { at: 2, path: { free: 1, steps: {}, ends: { 1: { course: { right: 12, n: 14 }, story: true }, 2: { board: true } } } };
  for (const m of [T0.merge(a, b), T0.merge(b, a)]) assert.deepEqual(plain(m.path.ends), { 1: { course: { right: 14, n: 14 }, board: true, story: true }, 2: { board: true } });
  assert.equal(T0.merge({ at: 2, path: { free: 1, steps: {} } }, { at: 1, path: { steps: done(1) } }).path.free, 2, 'an old backup brings its open chapters with it');
});

test('a unit with low scores counts as weaker', () => {
  const [, T] = fresh(), s = x => ({ 2: { best: x, r: 1, t: 1 }, 4: { best: x, r: 1, t: 1 } }), [a, b, c] = ids(1);
  T.setPath({ free: 1, steps: {}, scores: { [a]: s(1), [b]: s(.6) } });
  assert.ok(T.strength(b) < T.strength(c) && T.strength(c) < T.strength(a));
});

test('every page has all its parts', () => {
  for (const n of CH) {
    const E = T0.end(n), by = new Map(E.D.map(i => [i.id, i]));
    assert.deepEqual(E.U.map(u => u[0]), ids(n), `chapter ${n}: one stop for each unit`);
    for (const [u] of E.U) { const own = E.D.filter(i => i.u === u); assert.ok(own.length >= 4, u + ' has enough sentences'); assert.ok(own.every(i => i.alts.length >= 2), u + ' has wrong answers'); }
    for (const w of E.W) { const it = by.get(w[2]); assert.ok(it, `${n}: ${w[0]}, sentence ${w[2]} is gone`); assert.equal(it.w[w[3]].toLowerCase(), w[4].t.toLowerCase(), `${n}: ${w[0]}`); }
    assert.equal(new Set(E.W.map(w => w[4].t.toLowerCase())).size, E.W.length, `${n}: the same tile twice`); assert.equal(new Set(E.W.map(w => w[4].en)).size, E.W.length, `${n}: two tiles with the same English`);
    for (const r of E.R) { assert.equal(new Set([r[2], r[4], r[5]]).size, 3); assert.ok(E.D.some(i => i.fi === r[2]) || n === 2, `${n}: ${r[2]}`); }
    for (const sc of E.S) for (const q of sc.qs || [sc]) { assert.ok(q.why, q.q); if (q.build) assert.ok(q.extra.every(x => !q.build.includes(x)), q.q); else assert.ok(new Set(q.o).size === q.o.length && q.o.length === 3, q.q); }
  }
});
