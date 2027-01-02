// Every recurring problem found so far, written as a rule the tests can check.
// Each rule has: id, what (the rule in plain words), from (where we met it), check(ctx) -> list of problems,
// and plant(ctx), which breaks a copy of the content in exactly that way so test_content.js can prove the rule works.
//
// ctx = {items, units, lessons, rules, verbTables, drills, accepts(item, english), source(unit) -> bank/src text or ''}
// Chapter units only (c1a, c2b...). The older g and y units were written before these rules.

const lc = s => String(s || '').toLowerCase();
const words = s => lc(s).match(/[a-zåäö']+/g) || [];
const sub = p => lc(p.note && p.note.sub);
const id = p => (p.note && p.note.id) || '';
const has = (i, re) => i.words.some(w => re.test(lc(w.text)));
const NEG = /^(en|et|ei|emme|ette|eivät|eikä|enkö|etkö|eikö|emmekö|ettekö|eivätkö|älä|älkää)$/;
const OLLA = /^(on|ole|onko|oli|ovat|olisi|oo|onks)$/;
const isVerb = w => w.parts.some(p => /^(verb-person|past|conditional|passive|spoken)$/.test(id(p))) || OLLA.test(lc(w.text)) || NEG.test(lc(w.text)) || (w.pos || '') === 'verb'
  // syö, ui, imuroi: the he/she form of these verbs has no ending of its own
  || (/d[aä]$/.test(lc(w.lemma)) && lc(w.text) !== lc(w.lemma) && !w.parts.some(p => p.k === 'role'));
const at = (i, x) => `${i.id} "${i.fi}": ${x}`;
const first = (ctx, f) => { const i = ctx.items.find(f); if (!i) throw new Error('no sentence to plant this fault in'); return i; };
const note = (i, f) => { for (const w of i.words) for (const p of w.parts) if (p.note && f(p, w)) return {w, p}; return null; };
const STRONG = {kk: 'k', pp: 'p', tt: 't', nt: 'nn', lt: 'll', rt: 'rr', mp: 'mm', nk: 'ng', t: 'd', p: 'v', k: '–', rk: 'r', lk: 'l', ht: 'hd', ik: 'j', lke: 'lje'};

module.exports = [
  // ---- Finnish and punctuation ----
  {
    id: 'comma-between-clauses', from: 'Gemini, chapter 4; kielitoimistonohjepankki.fi "Pilkku päälauseiden välissä"',
    what: 'Two complete clauses joined by ja take a comma (Äiti on opettaja, ja isä on lääkäri). None when they share a subject (Syön ja juon).',
    check: ctx => ctx.items.flatMap(i => {
      const t = i.words.map(w => lc(w.text)), out = [];
      t.forEach((x, k) => {
        if (x !== 'ja' || !i.words.slice(0, k).some(isVerb)) return;
        const rest = i.words.slice(k + 1), v = rest.findIndex(isVerb); if (v < 1 || rest.slice(0, v).some(w => lc(w.text) === 'ja')) return;
        const own = rest.slice(0, v).some(w => /^(minä|sinä|hän|me|te|he|se|ne|tämä|tuo|(min|sin|hän|me|te|he)[uei]*ll[aä])$/.test(lc(w.text))
          || (/^(isä|äiti|lapset|lapsi|mummi|ukki)$/.test(lc(w.text))) || (/^[A-ZÅÄÖ]/.test(w.text) && !w.parts.some(p => p.k === 'role')) || w.parts.some(p => /^(possessive|plural)$/.test(id(p)) && !w.parts.some(q => p !== q && q.k === 'role'))
          || (/^(housut|huivi|nimi|pääkaupunki)$/.test(lc(w.lemma))));
        const comma = new RegExp(',\\s+ja\\s+' + lc(rest[0].text), 'i').test(i.fi);
        if (own && !comma) out.push(at(i, 'needs a comma before ja'));
      });
      return out;
    }),
    plant: ctx => { const i = first(ctx, x => /^Äiti on opettaja, ja isä/.test(x.fi)); i.fi = i.fi.replace(', ja', ' ja'); }
  },
  {
    id: 'comma-before-mutta-koska', from: 'Writing chapters 4 and 5',
    what: 'mutta, koska and että take a comma before them in the middle of a sentence.',
    check: ctx => ctx.items.filter(i => /[^,.!?–]\s(mutta|koska|että)\s/.test(i.fi)).map(i => at(i, 'needs a comma before mutta, koska or että')),
    plant: ctx => { const i = first(ctx, x => /, mutta /.test(x.fi)); i.fi = i.fi.replace(', mutta', ' mutta'); }
  },
  {
    id: 'no-repeat-sentences', from: 'Chapter 4 repeated older sentences',
    what: 'The same Finnish sentence is not used twice in the chapters.',
    check: ctx => { const seen = {}; return ctx.items.filter(i => { const k = words(i.fi).join(' '), d = seen[k]; seen[k] = seen[k] || i.id; return d; }).map(i => at(i, 'is already ' + seen[words(i.fi).join(' ')])); },
    plant: ctx => { ctx.items.push({...ctx.items[5], id: 'c9z1-1'}); }
  },
  {
    id: 'not-the-textbook', from: 'Our own sentences only, from chapter 5 on',
    what: "No sentence uses the textbook's characters.",
    check: ctx => ctx.items.filter(i => +i.unit[1] >= 5 && /\b(Lauri|Tuula|Kalle|Emma|Pedro|Hanna|Olga|Veijo|Julia|Alex|Mäkelä)/.test(i.fi)).map(i => at(i, "uses a textbook character's name")),
    plant: ctx => { const i = first(ctx, x => x.unit[1] === '5'); i.fi = i.fi.replace(/^/, 'Tuula '); }
  },
  {
    id: 'spoken-has-written-form', from: 'Chapter 5, Making plans',
    what: 'A sentence with spoken forms (mä, sulle, meen) also gives the written form.',
    check: ctx => ctx.items.filter(i => i.words.some(w => w.parts.some(p => id(p) === 'spoken')) && !i.spoken).map(i => at(i, 'has no written form (add a "~" line)')),
    plant: ctx => { first(ctx, x => x.spoken && x.words.some(w => w.parts.some(p => id(p) === 'spoken'))).spoken = ''; }
  },
  {
    id: 'grammar-already-taught', from: 'Chapter 5 drafts used plural partitives and -n objects too early',
    what: 'A chapter only uses grammar its learners have met. Edit FROM below when a chapter teaches something new.',
    // the first chapter that may use each form (order of Suomen mestari 1); set phrases are listed in allow
    FROM: {imperative: 6, past: 7, conditional: 99, participle: 99, comparative: 99, superlative: 99, passive: 99, 'plural partitive': 8, accusative: 9},
    allow: /^(ole|oli|mennään|mennäänkö|nähdään|lapsia|haluaisin|saunavuoron|puhtaita|saisinko|ottaisin|saisi)$/,
    check(ctx) {
      return ctx.items.flatMap(i => i.words.flatMap(w => {
        if (this.allow.test(lc(w.text))) return [];
        const ids = w.parts.map(id); if (ids.includes('plural') && ids.includes('partitive')) ids.push('plural partitive');
        return [...new Set(ids)].filter(x => this.FROM[x] > +i.unit[1]).map(x => at(i, `${w.text} is ${x}, which comes ${this.FROM[x] === 99 ? 'after this book' : 'in chapter ' + this.FROM[x]}`));
      }));
    },
    plant: ctx => { const {p} = note(ctx.items[30], () => true) || note(first(ctx, x => note(x, () => true)), () => true); p.note = {...p.note, id: 'conditional'}; }
  },
  // ---- Wrong answer options ----
  {
    id: 'two-different-wrong-options', from: 'Gemini, chapter 4: options that meant the same',
    what: 'Each sentence has two wrong options that differ from each other and from the right answer.',
    check: ctx => ctx.items.filter(i => { const a = [i.en, ...(i.alts || [])].map(x => words(x).join(' ')); return a.length !== 3 || new Set(a).size !== 3; }).map(i => at(i, 'needs two different wrong options')),
    plant: ctx => { const i = ctx.items[10]; i.alts = [i.alts[0], i.alts[0]]; }
  },
  {
    id: 'he-she-is-not-a-wrong-option', from: 'hän means he or she',
    what: 'A wrong option never differs only by he or she.',
    check: ctx => ctx.items.flatMap(i => { const n = x => words(x).map(t => ({she: 'he', her: 'his', him: 'his', hers: 'his', "she's": "he's"})[t] || t).join(' '); return (i.alts || []).filter(a => n(a) === n(i.en)).map(a => at(i, `"${a}" is also right`)); }),
    plant: ctx => { const i = first(ctx, x => /^She /.test(x.en)); i.alts = [i.en.replace(/^She/, 'He'), i.alts[1]]; }
  },
  {
    id: 'wrong-options-are-rejected', from: '308 wrong options were accepted as translations',
    what: 'Typing a wrong option in the translate exercise is marked wrong, and the right answer is marked right.',
    check: ctx => ctx.items.flatMap(i => [...(i.alts || []).filter(a => ctx.accepts(i, a)).map(a => at(i, `accepts the wrong option "${a}"`)), ...(ctx.accepts(i, i.en) ? [] : [at(i, 'rejects its own translation')])]),
    plant: ctx => { const i = ctx.items[20]; i.alts = [i.en, i.alts[1]]; }
  },
  // ---- Word breakdowns ----
  {
    id: 'same-word-same-split', from: 'Gemini: Meillä, Hänen, tarvitse and vaatteet split differently in different places',
    what: 'A word with the same dictionary form is split the same way everywhere in the chapters. (After en, et or ei the verb is shown whole.)',
    check: ctx => {
      const seen = {}, out = [];
      ctx.items.forEach(i => i.words.forEach((w, k) => {
        const neg = i.words.slice(Math.max(0, k - 3), k).some(x => NEG.test(lc(x.text)));
        const inf = w.parts.length === 1 && lc(w.text) === lc(w.lemma);
        const key = lc(w.text) + '|' + lc(w.lemma) + (neg ? '|neg' : inf ? '|dictionary form' : ''), split = w.parts.map(p => lc(p.t)).join('·');
        if (!seen[key]) seen[key] = {split, i}; else if (seen[key].split !== split) out.push(at(i, `${w.text} is ${split}, but ${seen[key].split} in ${seen[key].i.id}`));
      }));
      return out;
    },
    plant: ctx => { const all = {}; for (const i of ctx.items) for (const w of i.words) { const k = lc(w.text) + w.lemma; if (all[k] && w.parts.length > 1) { w.parts = [{t: w.text, k: 'plain'}]; return; } all[k] = 1; } }
  },
  {
    id: 'same-word-same-dictionary-form', from: 'Gemini: täytyy listed under itself; monelta under moni',
    what: 'The same word has one dictionary form, unless it is a true homograph listed here.',
    allow: {voi: 1, tuli: 1, kuusi: 1, on: 1, tee: 1, teetä: 1, ajan: 1, se: 1, maksaa: 1, aika: 1, kun: 1, kuulla: 1, vaan: 1},
    check(ctx) {
      const seen = {}, out = [];
      ctx.items.forEach(i => i.words.forEach(w => { const k = lc(w.text), l = lc(w.lemma); if (this.allow[k]) return; if (!seen[k]) seen[k] = {l, i}; else if (seen[k].l !== l) out.push(at(i, `${w.text} comes from "${w.lemma}", but from "${seen[k].l}" in ${seen[k].i.id}`)); }));
      return out;
    },
    plant: ctx => { const i = ctx.items.filter(x => x.words.some(w => lc(w.text) === 'täytyy')).pop(); i.words.find(w => lc(w.text) === 'täytyy').lemma = 'täytyy'; }
  },
  {
    id: 'gradation-direction', from: 'Gemini, chapters 1 to 4',
    what: 'Consonant changes are labelled the right way round: kk → k is softened, k → kk is strengthened.',
    check: ctx => ctx.items.flatMap(i => i.words.flatMap(w => w.parts.filter(p => id(p) === 'gradation' && /→/.test(p.note.label || '')).flatMap(p => {
      const [a, b] = lc(p.note.label).split('→').map(x => x.trim()), dir = STRONG[a] === b ? 'softened' : STRONG[b] === a ? 'strengthened' : '';
      return dir && /soft|strength/.test(sub(p)) && !sub(p).includes(dir) ? [at(i, `${w.text}: ${p.note.label} is ${dir}, not ${p.note.sub}`)] : [];
    }))),
    plant: ctx => { const {p} = note(first(ctx, x => note(x, q => id(q) === 'gradation' && lc(q.note.label) === 'kk → k')), q => id(q) === 'gradation' && lc(q.note.label) === 'kk → k'); p.note = {...p.note, sub: 'strengthened'}; }
  },
  {
    id: 'change-label-matches-piece', from: 'Breakdown slips in chapters 4 and 5',
    what: 'The right side of a change label is the piece you see (e → ee sits on "ee").',
    check: ctx => ctx.items.flatMap(i => i.words.flatMap(w => w.parts.filter(p => p.k === 'change' && /→/.test((p.note || {}).label || '')).filter(p => { const b = lc(p.note.label.split('→')[1]).trim(); return !(b.endsWith(lc(p.t)) || lc(p.t).endsWith(b) || lc(w.text).startsWith(b)); }).map(p => at(i, `${w.text}: piece "${p.t}" is labelled "${p.note.label}"`)))),
    plant: ctx => { const {p} = note(first(ctx, x => note(x, q => q.k === 'change' && /→/.test(q.note.label || ''))), q => q.k === 'change' && /→/.test(q.note.label || '')); p.note = {...p.note, label: 'a → xyz'}; }
  },
  {
    id: 'label-fits-sentence', from: 'Gemini, chapters 2 and 5: "(negative)" on aikaa, "(language)", "(after a number)"',
    what: 'An ending label is true in this sentence: (negative) needs a negative, (after a number…) needs a number, (greeting) a greeting, (must) a must-verb, (after) needs jälkeen. "(language)" is never used.',
    check: ctx => ctx.items.flatMap(i => i.words.flatMap(w => w.parts.filter(p => p.k === 'role').flatMap(p => {
      const s = sub(p), bad = x => [at(i, `${w.text}: "${p.note.sub}" ${x}`)];
      if (s === '(language)') return bad('should be (partitive object)');
      if (s.includes('negative') && !has(i, NEG)) return bad('but nothing here is negative');
      if (/^\(after a number/.test(s) && !i.words.some(x => /kaksi|kolme|neljä|viisi|kuusi|seitsemän|kahdeksan|yhdeksän|kymmen|sata|toista|monta|puoli/.test(lc(x.text)))) return bad('but there is no number');
      if (s.includes('greeting') && !/^(hyvää|kiitos)/i.test(i.fi) && !/hyvää (päivää|iltaa|yötä|huomenta|matkaa)|huomenta/i.test(i.fi)) return bad('but this is not a greeting');
      if (s === '(must)' && !has(i, /täyty|pitä|tarvitse|kannattaa/)) return bad('but there is no must-verb');
      if (s === '(after)' && !has(i, /^jälkeen$/)) return bad('but there is no jälkeen');
      return [];
    }))),
    plant: ctx => { const {p} = note(first(ctx, x => !has(x, NEG) && note(x, q => id(q) === 'partitive')), q => id(q) === 'partitive'); p.note = {...p.note, sub: '(negative)'}; }
  },
  {
    id: 'he-she-ending-label', from: 'Gemini, chapter 5: "-V" meant nothing to a learner',
    what: 'The he/she ending shows the letter you see (-e, -a), not the code -V.',
    check: ctx => ctx.items.flatMap(i => i.words.flatMap(w => w.parts.filter(p => (p.note || {}).label === '-V').map(() => at(i, `${w.text} shows "-V"`)))),
    plant: ctx => { const {p} = note(first(ctx, x => note(x, q => id(q) === 'verb-person')), q => id(q) === 'verb-person'); p.note = {...p.note, label: '-V'}; }
  },
  {
    id: 'long-e-in-one-piece', from: 'Gemini, chapter 5: vaatteet',
    what: 'Nouns in -e show the long ee as one piece (e → ee).',
    check: ctx => ctx.items.flatMap(i => i.words.flatMap(w => w.parts.filter((p, k) => lc((p.note || {}).label) === 'e → ee' && lc(p.t) === 'e').map(() => at(i, `${w.text} splits the long ee in two`)))),
    plant: ctx => { const {p} = note(first(ctx, x => note(x, q => lc(q.note.label) === 'e → ee')), q => lc(q.note.label) === 'e → ee'); p.t = 'e'; }
  },
  {
    id: 'phrase-covers-right-words', from: 'Gemini, chapter 5: a label sat on "mutta en"',
    what: '"Not" phrases cover en/et/ei and its verb, "have" phrases cover the owner and on, "must" phrases cover the must-verb.',
    check: ctx => ctx.items.flatMap(i => (i.phrases || []).flatMap(f => {
      const ws = i.words.slice(f.from, f.to + 1).map(w => lc(w.text)), bad = x => [at(i, `"${f.label}" covers "${ws.join(' ')}", ${x}`)];
      if (f.id === 'negative' && (!ws.some(x => NEG.test(x)) || NEG.test(ws[ws.length - 1]) || /^(mutta|ja|koska)$/.test(ws[0]))) return bad('not the negative and its verb');
      if (f.id === 'possession' && !(ws.some(x => /ll[aä](ni|si|mme|nne|nsa|nsä)?$/.test(x)) && ws.some(x => OLLA.test(x) || NEG.test(x)))) return bad('not the owner and on');
      if (f.id === 'necessive' && !ws.some(x => /täyty|pitä|tarvitse|kannat|pitäisi/.test(x))) return bad('not the must-verb');
      return [];
    })),
    plant: ctx => { const i = first(ctx, x => (x.phrases || []).some(f => f.id === 'negative' && f.from > 0)); const f = i.phrases.find(x => x.id === 'negative'); i.phrases = [{...f, from: f.from - 1, to: f.to - 1}]; }
  },
  // ---- Units, pictures, lessons and drills ----
  {
    id: 'unit-is-complete', from: 'Building chapters 1 to 5',
    what: 'Every chapter unit has at least 10 sentences and a known kind. Word units have pictures, scenarios have replies.',
    check: ctx => ctx.units.flatMap(u => {
      const its = ctx.items.filter(i => i.unit === u.id), out = [], bad = x => out.push(`${u.id} ${u.title}: ${x}`);
      if (its.length < 10) bad(`only ${its.length} sentences`);
      if (!['vocab', 'grammar', 'scenario'].includes(u.kind)) bad(`unknown kind "${u.kind}"`);
      if (u.kind === 'vocab' && !(u.vocab || []).length) bad('has no picture words');
      (u.vocab || []).forEach(v => { if (!v.pic || !v.en) bad(`"${v.fi}" has no picture or meaning`); });
      const pics = (u.vocab || []).map(v => v.fi); if (new Set(pics).size !== pics.length) bad('lists a word twice');
      if (u.kind === 'scenario' && its.filter(i => i.prompt).length < 3) bad('has fewer than 3 replies');
      return out;
    }).concat(ctx.items.filter(i => !ctx.units.some(u => u.id === i.unit)).map(i => at(i, `unit ${i.unit} isn't in chapters.js`))),
    plant: ctx => { ctx.units.find(u => u.kind === 'vocab').vocab[0].pic = ''; }
  },
  {
    id: 'grammar-unit-has-lesson', from: 'Chapters 4 and 5',
    what: 'From chapter 4 on, every grammar unit has a lesson page whose table rows match its headings, and its rule names exist.',
    check: ctx => ctx.units.filter(u => +u.id[1] >= 4).flatMap(u => {
      const l = ctx.lessons[u.id], out = [];
      if (u.kind === 'grammar' && !l) out.push(`${u.id} ${u.title}: no lesson page`);
      if (l && l.rows.some(r => r.length !== l.head.length)) out.push(`${u.id}: a lesson table row doesn't match the headings`);
      (u.rules || []).filter(r => !ctx.rules.has(r)).forEach(r => out.push(`${u.id}: unknown rule "${r}"`));
      return out;
    }),
    plant: ctx => { delete ctx.lessons.c5f; }
  },
  {
    id: 'verb-tables-match-sentences', from: 'Chapter 5 verb tables were typed by hand',
    what: 'Verbs a unit drills have a table with six forms, and the forms agree with the ones used in sentences.',
    check: ctx => {
      const out = [], P = {i: 0, you: 1, 'he/she/it': 2, 'he/she': 2, it: 2, we: 3, 'you all': 4, they: 5};
      ctx.units.forEach(u => { (u.drills || []).filter(d => !ctx.drills.has(d)).forEach(d => out.push(`${u.id}: unknown drill "${d}"`)); (u.verbs || []).filter(v => !ctx.verbTables[v]).forEach(v => out.push(`${u.id}: no table for ${v}`)); });
      for (const [v, f] of Object.entries(ctx.verbTables)) if (f.length !== 6 || new Set(f).size !== 6) out.push(`${v}: needs six different forms`);
      ctx.items.forEach(i => i.words.forEach(w => { const f = ctx.verbTables[lc(w.lemma)], last = w.parts[w.parts.length - 1]; if (!f || id(last) !== 'verb-person' || w.parts.some(p => /^(spoken|past|conditional)$/.test(id(p)))) return; const k = P[sub(last)]; if (k !== undefined && f[k] !== lc(w.text)) out.push(at(i, `${w.text}, but the ${w.lemma} table says ${f[k]}`)); }));
      return out;
    },
    plant: ctx => { ctx.verbTables.nukkua = ['nukkun', 'nukut', 'nukkuu', 'nukumme', 'nukutte', 'nukkuvat']; }
  }
];
