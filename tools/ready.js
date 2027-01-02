// Is this ready to go live? Catches slips that aren't in the sentences themselves. Run: node tools/ready.js
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const ROOT = path.resolve(__dirname, '..'), git = (...a) => execFileSync('git', a, {cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28});
const LIVE = process.argv[2] || 'origin/main', problems = [], notes = [];
const load = code => { const w = {}; new Function('window', code)(w); const m = new Map(); const v = o => { if (Array.isArray(o)) o.forEach(v); else if (o && typeof o === 'object') { if (o.words && o.id) m.set(o.id, o); Object.values(o).forEach(v); } }; v(w.FWW_BANK); return m; };
const code = fs.readFileSync(path.join(ROOT, 'bank.js'), 'utf8'), bank = load(code);

// 1. Every sentence has been checked, and not only by Claude
const open = [...bank.values()].filter(i => !i.checked).map(i => i.id);
if (open.length) problems.push(`${open.length} sentences haven't been checked by Gemini or Karoliina: ${open.slice(0, 8).join(', ')}${open.length > 8 ? '…' : ''}`);
const by = {}, dir = path.join(ROOT, 'bank/reviews');
fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort().forEach(f => { const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); (Array.isArray(d) ? d : d.reviews || []).filter(r => r.verdict === 'ok').forEach(r => { (by[r.id] = by[r.id] || []).push(/claude/i.test(f + (r.reviewer || ''))); }); });
const self = [...bank.keys()].filter(k => by[k] && by[k].every(Boolean));
if (self.length) problems.push(`${self.length} sentences were only approved by Claude: ${self.slice(0, 8).join(', ')}`);

// 2. bank.js was rebuilt after the last change to its sources
execFileSync('python3', ['bank/build.py'], {cwd: ROOT, stdio: 'ignore'});
if (fs.readFileSync(path.join(ROOT, 'bank.js'), 'utf8') !== code) problems.push('bank.js was out of date. It has just been rebuilt: run the tests again and commit it');

// 3. Changed scripts have a new ?v= number, so phones don't keep the old file
let liveHtml = ''; try { liveHtml = git('show', `${LIVE}:index.html`); } catch { notes.push(`can't see ${LIVE}, so version numbers weren't compared`); }
if (liveHtml) {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), ver = (h, f) => (h.match(new RegExp(f.replace('.', '\\.') + '\\?v=(\\w+)')) || [])[1];
  git('diff', '--name-only', LIVE, '--', '*.js').split('\n').filter(f => /^(ends\/)?[\w-]+\.js$/.test(f) && ver(html, f)).forEach(f => { if (ver(html, f) === ver(liveHtml, f)) problems.push(`${f} changed but still has ?v=${ver(html, f)} in index.html`); });
  // 4. Sentences that are already live and were edited: fine if meant, but worth a look
  const old = load(git('show', `${LIVE}:bank.js`)), key = i => JSON.stringify([i.fi, i.en, i.alts]);
  const edited = [...bank.values()].filter(i => old.has(i.id) && key(old.get(i.id)) !== key(i)), gone = [...old.keys()].filter(k => !bank.has(k));
  if (edited.length) notes.push(`${edited.length} live sentences were edited:\n${edited.slice(0, 20).map(i => `     ${i.id}  ${old.get(i.id).fi}  →  ${i.fi}`).join('\n')}`);
  if (gone.length) notes.push(`${gone.length} live sentences were removed: ${gone.slice(0, 10).join(', ')}`);
}

// 5. Textbook notes and private plans stay out of the public repo
const secret = git('ls-files', 'bank/data', 'reports', 'research_notes').trim();
if (secret) problems.push('private files are in the repo: ' + secret.split('\n').join(', '));

notes.forEach(n => console.log('  note  ' + n));
problems.forEach(p => console.log('  FIX   ' + p));
console.log(problems.length ? `\nNot ready: ${problems.length} to fix.` : '\nReady to publish.');
process.exit(problems.length ? 1 : 0);
