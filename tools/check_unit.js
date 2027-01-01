// Runs the content rules on one unit only. Use through tools/check_unit.sh, which builds the bank first.
const { content, T } = require('../tests/content.js'), RULES = require('../tests/rules.js');
const [unit, want] = process.argv.slice(2), c = content(), mine = c.items.filter(i => i.unit === unit), out = [];
if (want && mine.length !== +want) out.push(`has ${mine.length} sentences, should have ${want}`);
for (const r of RULES) if (!['unit-is-complete', 'grammar-unit-has-lesson'].includes(r.id)) r.check(c).filter(x => x.startsWith(unit)).forEach(x => out.push(`${r.id}: ${x}`));
const words = s => s.toLowerCase().match(/[a-zåäö']+/g).join(' '), older = T.pool().filter(i => i.unit !== unit);
mine.forEach(i => { const d = older.find(o => words(o.fi) === words(i.fi)); if (d) out.push(`already in the app: ${i.id} "${i.fi}" = ${d.id || d.unit}`); });
mine.forEach(i => { const n = i.words.length; if (n > 10) out.push(`${i.id} is long (${n} words)`); i.words.forEach(w => { if (!w.gloss) out.push(`${i.id} ${w.text}: no meaning`); }); });
const neg = mine.filter(i => i.words.some(w => /^(en|et|ei|emme|ette|eivät|älä)$/i.test(w.text))).length, rep = mine.filter(i => i.prompt).length;
console.log(`${unit}: ${mine.length} sentences, ${neg} negative, ${rep} replies`);
console.log(out.length ? out.map(x => '  FIX ' + x).join('\n') : '  All checks pass.');
console.log('\nHow each word is explained (read this through: wrong old meanings creep in here):');
mine.forEach(i => console.log(`  ${i.fi}  |  ${i.words.map(w => `${w.text}=${w.gloss}`).join('; ')}`));
process.exit(out.length ? 1 : 0);
