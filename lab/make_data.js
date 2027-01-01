// Collects a chapter's checked sentences for the end-of-chapter games. Run: node lab/make_data.js 2
const { content, T } = require('../tests/content.js'), ch = +process.argv[2], fs = require('fs'), path = require('path');
const lc = s => s.toLowerCase(), forms = {}, you = new Set(); // you: both words for English "you", never offered against each other
T.pool().filter(i => /^c\d/.test(i.unit) && +i.unit[1] <= ch && i.words && i.checked !== false).forEach(i => i.words.forEach(w => { if (w.parts.some(p => p.note && p.note.id === 'spoken')) return; if (w.parts.some(p => p.note && p.note.id === 'verb-person' && /^you/i.test(p.note.sub))) you.add(lc(w.text)); (forms[lc(w.lemma)] = forms[lc(w.lemma)] || new Set()).add(lc(w.text)); }));
const SKIP = ch === 1 ? /^(ei|minä|sinä|hän|me|te|he|se|tämä|kello|Anna|anna)$/ : /^(olla|ei|minä|sinä|hän|me|te|he|se|tämä|tuo|kello|mikä|kuka|jo|oma|ilta|aamu|lauantai|talvi|Anna|anna|aika)$/;
const items = content().items.filter(i => i.unit.startsWith('c' + ch) && !i.id.includes('-pat-')).map(i => {
  const words = i.words.map(w => w.text), gaps = [];
  i.words.forEach((w, k) => { const f = [...(forms[lc(w.lemma)] || [])].filter(x => x !== lc(w.text) && !(you.has(x) && you.has(lc(w.text)))); if (f.length >= 2 && !SKIP.test(lc(w.lemma)) && !w.parts.some(p => p.note && p.note.id === 'spoken') && /^[a-zåäö]/i.test(w.text) && !(k === 0 && /^[A-ZÅÄÖ]/.test(w.lemma))) gaps.push([k, f.slice(0, 5), w.gloss]); });
  return { id: i.id, u: i.unit, fi: i.fi, en: i.en, alts: i.alts, w: words, gaps, ...(i.prompt ? { p: [i.prompt.fi, i.prompt.en] } : {}) };
});
fs.writeFileSync(path.join(__dirname, `chapter${ch}.js`), '// Made by make_data.js from the checked sentences in the bank\nwindow.CH' + ch + ' = ' + JSON.stringify(items).replace(/\},\{"id"/g, '},\n{"id"') + ';\n');
console.log(items.length, 'sentences;', items.filter(i => i.gaps.length).length, 'with a gap');
const u = {}; items.forEach(i => { u[i.u] = u[i.u] || [0, 0]; u[i.u][0]++; if (i.gaps.length) u[i.u][1]++; }); console.log(u);
