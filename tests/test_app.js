const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');

function makeMockEl(id = '') {
  const listeners = {};
  const attrs = {};
  const el = {
    id,
    tagName: 'DIV',
    hidden: false,
    innerHTML: '',
    textContent: '',
    value: '',
    checked: false,
    disabled: false,
    dataset: {},
    style: { setProperty() {}, getPropertyValue() { return ''; } },
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    parentElement: { hidden: false, dataset: {} },
    children: [],
    isConnected: true,
    clientWidth: 400,
    scrollWidth: 400,
    offsetWidth: 100,
    offsetHeight: 40,
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    removeEventListener() {},
    setAttribute(k, v) { attrs[k] = v; },
    getAttribute(k) { return attrs[k] || ''; },
    removeAttribute(k) { delete attrs[k]; },
    querySelector() { return makeMockEl(); },
    querySelectorAll() { return []; },
    closest() { return null; },
    appendChild() {},
    prepend() {},
    insertAdjacentHTML() {},
    after() {},
    remove() {},
    focus() {},
    blur() {},
    scrollIntoView() {},
    getBoundingClientRect() { return { left: 0, right: 100, top: 0, bottom: 40, width: 100, height: 40 }; },
  };
  return el;
}

function loadApp(hostname = 'localhost', search = '') {
  const els = new Map();
  const getEl = id => {
    if (!els.has(id)) els.set(id, makeMockEl(id));
    return els.get(id);
  };
  const storage = new Map();
  const localStorage = {
    getItem: k => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: k => storage.delete(k),
  };
  const doc = {
    documentElement: { dataset: {}, style: { setProperty() {} }, scrollHeight: 800 },
    body: makeMockEl('body'),
    activeElement: null,
    scrollingElement: { scrollTop: 0 },
    getElementById: getEl,
    querySelector: () => makeMockEl(),
    querySelectorAll: () => [],
    createElement: () => makeMockEl(),
    createElementNS: () => makeMockEl(),
    addEventListener() {},
    fonts: null,
  };
  const ctx = {
    console,
    setTimeout: () => 0,
    clearTimeout() {},
    setInterval: () => 0,
    clearInterval() {},
    requestAnimationFrame: () => 0,
    TextEncoder,
    URL,
    Blob,
    ResizeObserver: class { observe() {} disconnect() {} },
    matchMedia: () => ({ matches: false }),
    localStorage,
    navigator: { userAgent: 'node-test' },
    location: { hostname, host: hostname, search, hash: '#practise', href: `https://${hostname}/${search}` },
    document: doc,
    scrollTo() {},
    innerWidth: 900,
    innerHeight: 800,
    addEventListener() {},
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const file of ['config.js', 'data.js', 'curriculum.js', 'chapters.js', 'bank.js', 'lemma_en.js', 'app.js']) {
    const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
    vm.runInContext(code, ctx, { filename: file });
  }
  return ctx;
}

const appCtx = loadApp('localhost');
const T = appCtx.__summaTest;

test('bank.js hydrates FWW_RULES into every note, phrase, and word rule', () => {
  const pool = T.pool();
  assert.ok(pool.length >= 880, `expected >= 880 sentences, got ${pool.length}`);
  for (const it of pool) {
    for (const w of it.words) {
      assert.equal(typeof w.rule, 'string');
      assert.ok(w.rule.length > 0, `empty word rule on ${it.fi} / ${w.text}`);
      for (const p of w.parts) {
        if (p.note) {
          assert.equal(typeof p.note.rule, 'string');
          assert.ok(p.note.rule.length > 0, `empty note rule on ${it.fi} / ${w.text}`);
        }
      }
    }
    for (const f of it.phrases || []) {
      assert.equal(typeof f.rule, 'string');
      assert.ok(f.rule.length > 0, `empty phrase rule on ${it.fi}`);
    }
  }
});

test('clean() sanitizes malicious part kinds and rejects empty/invalid analyses', () => {
  const cleaned = T.clean({
    fi: 'Talo.',
    en: 'House.',
    words: [{ text: 'Talo', gloss: 'house', lemma: 'talo', parts: [{ t: 'Talo', k: '"><img src=x onerror=alert(1)>' }] }],
  });
  assert.equal(cleaned.words[0].parts[0].k, 'plain');
  assert.throws(() => T.clean({ fi: 'Empty', words: [] }));
  assert.throws(() => T.clean(null));
});

test('normProfile() clamps out-of-range numeric fields safely', () => {
  const p = T.normProfile({
    daily: { goal: 0 },
    tier: 99,
    path: { start: 999, chStart: -5, startUnit: 123 },
    english: 'fr',
  });
  assert.equal(p.daily.goal, 1);
  assert.equal(p.tier, 3);
  assert.ok(p.path.start < appCtx.FWW_DATA.UNITS.length);
  assert.equal(p.path.chStart, 1);
  assert.equal(p.path.startUnit, undefined);
  assert.equal(p.english, 'uk');
});

test('mergeProfiles() keeps max progress and honours newer resetAt', () => {
  const a = { at: 100, path: { steps: { c1a: 3 } }, days: { '2026-12-10': 1 } };
  const b = { at: 200, path: { steps: { c1a: 1, c1b: 2 } }, days: { '2026-12-10': 3 } };
  const m = T.merge(a, b);
  assert.equal(m.path.steps.c1a, 3);
  assert.equal(m.path.steps.c1b, 2);
  assert.equal(m.days['2026-12-10'], 3);

  const reset = T.merge(m, { at: 300, resetAt: 300, path: { steps: {} } });
  assert.deepEqual(reset.path.steps, {});
});

test('unitWordList() does not truncate untaught words and paginateWords() covers all words', () => {
  const c2b = T.unitWordList('c2b');
  assert.ok(c2b.length >= 14, `expected c2b to keep all >=14 untaught words, got ${c2b.length}`);
  const pages = T.paginateWords(c2b);
  assert.ok(pages.length >= 2);
  assert.ok(pages.every(pg => pg.length <= 7));
  assert.equal(pages.flat().length, c2b.length);

  const c1a = T.unitWordList('c1a');
  assert.ok(c1a.length >= 16, `expected c1a to keep all vocab + untaught words, got ${c1a.length}`);
});

test('chapter-based placement starts at first missed unit and marks earlier units out', () => {
  const ctx = loadApp('localhost');
  const t0 = ctx.__summaTest.newPlacement();
  ctx.__summaTest.plQuestion(t0);
  // Miss the very first unit (c1a)
  assert.equal(ctx.__summaTest.plAnswer(t0, false), false);
  ctx.__summaTest.plFinish(t0);
  assert.equal(ctx.__summaTest.prof().path.startUnit, 'c1a');
  assert.equal(ctx.__summaTest.unitState().filter(s => s.out).length, 0);

  // Pass 3 units (c1a, c1b, c1c), miss c1d
  const t1 = ctx.__summaTest.newPlacement();
  for (let i = 0; i < 3; i++) {
    ctx.__summaTest.plQuestion(t1);
    assert.equal(ctx.__summaTest.plAnswer(t1, true), true);
  }
  ctx.__summaTest.plQuestion(t1);
  assert.equal(ctx.__summaTest.plAnswer(t1, false), false);
  ctx.__summaTest.plFinish(t1);
  assert.equal(ctx.__summaTest.prof().path.startUnit, 'c1d');
  const st1 = ctx.__summaTest.unitState();
  assert.deepEqual(Array.from(st1.filter(s => s.out).map(s => s.u.id)), ['c1a', 'c1b', 'c1c']);
  const cur1 = st1.find(s => s.open && !s.done && !s.out);
  assert.equal(cur1.u.id, 'c1d');

  // Pass every chapter unit -> lands on g1 with all chapter units tested out
  const t2 = ctx.__summaTest.newPlacement();
  let more = true;
  while (more) {
    ctx.__summaTest.plQuestion(t2);
    more = ctx.__summaTest.plAnswer(t2, true);
  }
  ctx.__summaTest.plFinish(t2);
  assert.equal(ctx.__summaTest.prof().path.startUnit, 'g1');
  const st2 = ctx.__summaTest.unitState();
  const cur2 = st2.find(s => s.open && !s.done && !s.out);
  assert.equal(cur2.u.id, 'g1');
});

test('targetsOf() never returns the mi piece of mitä/missä/mistä', () => {
  const pool = T.pool();
  const mita = pool.find(i => i.fi === 'Mitä kuuluu?');
  assert.ok(mita, 'expected Mitä kuuluu? in pool');
  const t1 = T.targetsOf(mita);
  assert.ok(!t1.some(x => x.w.text === 'Mitä' && x.p.t.toLowerCase() === 'mi'), 'mi in Mitä should be skipped');
  assert.ok(t1.some(x => x.w.text === 'Mitä' && x.p.t === 'tä'), 'case ending -tä should still be a target');

  const missa = pool.find(i => i.fi.includes('Missä Pedro asuu'));
  assert.ok(missa, 'expected Missä Pedro asuu sentence in pool');
  const t2 = T.targetsOf(missa);
  assert.ok(!t2.some(x => x.w.lemma === 'mikä' && x.p.t.toLowerCase() === 'mi'), 'mi in Missä/mitä should be skipped');
  assert.ok(t2.some(x => x.w.text === 'Missä' && x.p.t === 'ssä'), 'case ending -ssä should still be a target');
});

test('word format picker never repeats last format and respects unit capabilities', () => {
  const units = appCtx.FWW_DATA.UNITS;
  const c2a = units.find(u => u.id === 'c2a');
  const c1a = units.find(u => u.id === 'c1a');
  const c2b = units.find(u => u.id === 'c2b');
  const ws2a = T.unitWordList('c2a');
  const ws1a = T.unitWordList('c1a');
  const ws2b = T.unitWordList('c2b');

  // c2a has groups and pictures -> all 4 formats eligible
  const f2a = Array.from(T.wordFormats(c2a, ws2a));
  assert.deepEqual(f2a.sort(), ['match', 'picdrop', 'quiz', 'sort']);

  // c1a has pictures, no groups -> never offers sort
  const f1a = Array.from(T.wordFormats(c1a, ws1a));
  assert.ok(!f1a.includes('sort'));
  assert.ok(f1a.includes('picdrop'));

  // c2b has neither groups nor pictures -> never offers sort or picdrop
  const f2b = Array.from(T.wordFormats(c2b, ws2b));
  assert.deepEqual(f2b.sort(), ['match', 'quiz']);

  // Never repeats the last format when another fits
  for (const [u, ws, fmts] of [[c2a, ws2a, f2a], [c1a, ws1a, f1a], [c2b, ws2b, f2b]]) {
    for (const last of fmts) {
      for (let k = 0; k < 20; k++) {
        const next = T.pickWordFormat(u, ws, last);
        assert.notEqual(next, last, `repeated ${last} for ${u.id}`);
        assert.ok(fmts.includes(next));
      }
    }
  }
});

test('c2a vocab words all have groups and countries have language/nationality partners', () => {
  const c2a = appCtx.FWW_DATA.UNITS.find(u => u.id === 'c2a');
  assert.ok(c2a && c2a.groups);
  assert.deepEqual(Object.keys(c2a.groups).sort(), ['country', 'language', 'nationality']);
  for (const w of c2a.vocab) {
    assert.ok(typeof w.group === 'string' && w.group.length > 0, `missing group on c2a word ${w.fi}`);
  }
  const countries = c2a.vocab.filter(w => w.group === 'country');
  const langs = new Set(c2a.vocab.filter(w => w.group === 'language').map(w => w.fi));
  const nats = new Set(c2a.vocab.filter(w => w.group === 'nationality').map(w => w.fi));
  assert.ok(countries.length >= 10);
  for (const c of countries) {
    if (c.fi === 'Kanada') continue; // Canada has no separate "Canadian" language
    assert.ok(langs.has(c.fi.toLowerCase()), `country ${c.fi} missing language partner ${c.fi.toLowerCase()}`);
  }
  // Every nationality in c2a has a matching country in c2a
  assert.ok(nats.has('suomalainen') && nats.has('ruotsalainen') && nats.has('kanadalainen') && nats.has('englantilainen'));
});

test('checkTranslation treats contractions and full forms the same, enforces negation, and preserves possessives', () => {
  const pool = T.pool();
  const find = fi => pool.find(i => i.fi === fi);

  // c2c: "Et ole yksin." (and synthetic "Sinä et ole yksin." with explicit pronoun)
  const yksin = find('Et ole yksin.');
  assert.ok(yksin, 'expected Et ole yksin. in pool');
  for (const ans of ['You are not alone', "You're not alone", "You aren't alone", 'you\u2019re not alone']) {
    assert.equal(T.checkTranslation(yksin, ans).good, true, `expected "${ans}" to pass for Et ole yksin.`);
  }
  assert.equal(T.checkTranslation(yksin, 'You are alone').good, false, 'missing negation must fail');

  // Minulla on kylmä.
  const kylma = find('Minulla on kylmä.');
  assert.ok(kylma, 'expected Minulla on kylmä. in pool');
  assert.equal(T.checkTranslation(kylma, 'I am cold').good, true);
  assert.equal(T.checkTranslation(kylma, "I'm cold").good, true);

  // Etsin takkia.
  const takki = find('Etsin takkia.');
  assert.ok(takki, 'expected Etsin takkia. in pool');
  assert.equal(T.checkTranslation(takki, 'I am looking for a coat').good, true);
  assert.equal(T.checkTranslation(takki, "I'm looking for a coat").good, true);

  // Possessives aren't expanded to "is"
  assert.equal(T.expandContractions("Anna's book and Dad's car"), "anna's book and dad's car");
  const poss = pool.find(i => /'s\b/.test(i.en) && !/\b(he|she|it|that|there|what|who|where|let)'s\b/i.test(i.en));
  assert.ok(poss, 'expected a possessive sentence in pool');
  assert.equal(T.checkTranslation(poss, poss.en).good, true, `possessive sentence ${poss.fi} should pass with "${poss.en}"`);
});

test('every reference translation in the bank passes checkTranslation', () => {
  const pool = T.pool();
  const failed = [];
  for (const it of pool) {
    if (!it.words || !it.words.length || !it.en) continue;
    if (!T.checkTranslation(it, it.en).good) failed.push(`${it.fi} -> ${it.en}`);
  }
  assert.deepEqual(failed, [], `Reference translations failed checkTranslation: ${failed.slice(0, 10).join('; ')}`);
});

test('checkTranslation never accepts any sentence wrong option (it.alts)', () => {
  const pool = T.pool();
  const accepted = [];
  for (const it of pool) {
    for (const alt of (it.alts || [])) {
      const res = T.checkTranslation(it, alt);
      if (res.good) accepted.push(`${it.fi} accepted alt "${alt}"`);
      else assert.ok(res.rows.some(r => r.st === 'miss' || r.st === 'part'), `rejected alt "${alt}" for ${it.fi} had all-ok rows`);
    }
  }
  assert.deepEqual(accepted, [], `Wrong options accepted (${accepted.length}): ${accepted.slice(0, 10).join('; ')}`);
});

test('checkTranslation catches wrong person across pronouns, possessives, and verb endings', () => {
  const pool = T.pool();
  const find = fi => pool.find(i => i.fi === fi);

  const shouldFail = [
    ['Minulla on veli.', 'You have a brother'],
    ['Meillä on kissa ja koira.', 'They have a cat and a dog'],
    ['Veljeni on työtön.', 'Your brother is unemployed'],
    ['Hänen perheensä on pieni.', 'My family is small'],
    ['Hän on kahvilassa.', "You're at the café"],
    ['Aamulla olen väsynyt, mutta illalla olen pirteä.', "In the morning I'm lively, but in the evening I'm tired."],
    ['Kun sataa, minulla on saappaat jalassa ja sateenvarjo mukana.', 'When it rains I have an umbrella with me'],
    ['Hänellä on aina musta pipo päässä.', 'I always wear a black hat'],
    ['Te laulatte ja tanssitte hyvin.', 'You sing well but dance badly'],
  ];
  for (const [fi, ans] of shouldFail) {
    const it = find(fi);
    assert.ok(it, `expected "${fi}" in pool`);
    assert.equal(T.checkTranslation(it, ans).good, false, `expected "${ans}" to FAIL for "${fi}"`);
  }

  const shouldPass = [
    ['Kun sataa, minulla on saappaat jalassa ja sateenvarjo mukana.', 'When it rains I have boots on and an umbrella with me'],
    ['Hänellä on aina musta pipo päässä.', 'She always wears a black hat'],
    ['Minulla on veli.', "I've got a brother"],
    ['Hänen perheensä on pieni.', 'Her family is small'],
    ['Hän on kahvilassa.', "She's at the café"],
    ['Meitä on neljä.', 'There are four of us'],
    ['Minulla on kylmä.', "I'm cold"],
    ['Te laulatte ja tanssitte hyvin.', 'You sing and dance well'],
  ];
  for (const [fi, ans] of shouldPass) {
    const it = find(fi);
    assert.ok(it, `expected "${fi}" in pool`);
    assert.equal(T.checkTranslation(it, ans).good, true, `expected "${ans}" to PASS for "${fi}"`);
  }
});

test('window.__summaTest is hidden in production hosts and shown on localhost or ?test=1', () => {
  const prod = loadApp('ashambrose.github.io', '');
  assert.equal(prod.__summaTest, undefined);
  const optIn = loadApp('ashambrose.github.io', '?test=1');
  assert.equal(typeof optIn.__summaTest, 'object');
});

test('everyday thanks and greetings count as the same phrase', () => {
  const find = fi => T.pool().find(i => i.fi === fi);
  const ok = (fi, ans, want) => { const it = find(fi); assert.ok(it, `expected ${fi} in pool`); assert.equal(T.checkTranslation(it, ans).good, want, `${fi} -> ${ans}`); };
  ok('Kiitos paljon, näkemiin!', 'Thanks very much, goodbye', true);
  ok('Kiitos paljon, näkemiin!', 'Many thanks, bye!', true);
  ok('Kiitos paljon, näkemiin!', 'Thanks a lot, goodbye', true);
  ok('Maksan kortilla, kiitos.', "I'll pay by card, thank you", true);
  ok('Näkemiin!', 'Bye!', true);
  ok('Pidän kahvista paljon.', 'I like coffee very much', true);
  ok('Kiitos paljon, näkemiin!', 'Sorry, goodbye', false);
  ok('Kiitos paljon, näkemiin!', 'Thank you very much, good morning', false);
  ok('Maksan kortilla, kiitos.', 'You pay by card, thank you', false);
});

test("an answer isn't asked for a literal meaning the app's own translation doesn't use", () => {
  const find = fi => T.pool().find(i => i.fi === fi);
  const ok = (fi, ans, want) => { const it = find(fi); assert.ok(it, `expected ${fi} in pool`); assert.equal(T.checkTranslation(it, ans).good, want, `${fi} -> ${ans}`); };
  const cold = 'Ulkona on kymmenen astetta pakkasta.', warm = 'Ulkona on kaksikymmentä astetta lämmintä.';
  for (const a of ['Outside it is ten degrees below freezing', "It's ten degrees below zero outside", "It's minus ten degrees outside", "Outside it's -10", "It's ten degrees of frost outside"]) ok(cold, a, true);
  for (const a of ["It's ten degrees outside", "It's minus twenty degrees outside", "It's plus ten degrees outside", "It's minus ten"]) ok(cold, a, false);
  for (const a of ["Outside it's 20 degrees", "It's plus twenty outside", "It's twenty degrees above zero outside"]) ok(warm, a, true);
  for (const a of ["It's minus 20 outside", "Outside it's twenty degrees below zero", "It's twelve degrees outside"]) ok(warm, a, false);
  ok('Minulla on koira.', "I don't have a dog at all", false);
  ok('Asun Kanadassa, mutta olen kotoisin Englannista.', "I live in Canada but I'm from England originally", true);
  ok('Asun Kanadassa, mutta olen kotoisin Englannista.', "I live in England but I'm originally from Canada", false);
});
test('a small addition to the reference passes, and the same addition to a wrong option fails', () => {
  const add = x => x.replace(/([.!?])*$/, ' indeed$1');
  const refs = [], alts = [];
  for (const it of T.pool()) {
    if (!it.words) continue;
    if (!T.checkTranslation(it, add(it.en)).good) refs.push(`${it.id}: ${it.en}`);
    for (const a of it.alts || []) if (T.checkTranslation(it, add(a)).good) alts.push(`${it.id}: ${a}`);
  }
  console.log(`small additions: ${refs.length} references rejected, ${alts.length} wrong options accepted`);
  assert.ok(refs.length === 0, refs.join('\n'));
  // baseline 41 on 2027-01-01 (this or that, they or she, tenses): lower this as the check improves
  assert.ok(alts.length <= 41, alts.slice(0, 41).join('\n'));
});

test('everyday wordings in tests/answers.json pass, and wrong answers fail', () => {
  const sets = JSON.parse(fs.readFileSync(path.join(__dirname, 'answers.json'), 'utf8'));
  const find = fi => { const it = T.pool().find(i => i.fi === fi); assert.ok(it, `expected ${fi} in pool`); return it; };
  const refused = sets.fair.filter(([fi, a]) => !T.checkTranslation(find(fi), a).good), passed = sets.wrong.filter(([fi, a]) => T.checkTranslation(find(fi), a).good);
  assert.deepEqual(refused, [], 'fair answers refused');
  assert.deepEqual(passed, [], 'wrong answers accepted');
});
