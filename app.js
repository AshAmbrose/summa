{
const {RULES, LAYERS, VOCAB, STARTERS, DIFF, UNITS, LESSONS} = window.FWW_DATA;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KINDS = ['stem','change','gram','role','tone','plain'];
const LEVELS = ['explain','label','faint','off'];
const LEVEL_NAMES = {explain:'Explain', label:'Label only', faint:'Faint', off:'Off'};
const keyOf = s => String(s).trim().toLowerCase().replace(/[^a-zåäö0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80) || 's';
const normS = s => String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const normW = s => String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const hexId = s => Array.from(new TextEncoder().encode(s)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 300);
const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clone = x => JSON.parse(JSON.stringify(x));

let profile = {vocab:{}, topics:{}, rules:{}, gloss:true, flags:[], tested:0, tier:1, path:{free:1}, daily:{}, days:{}, placed:null, english:'uk', at:0};
const UKUS = [[/\bflats\b/g,'apartments'],[/\bflat\b/g,'apartment'],[/\bMum\b/g,'Mom'],[/\bmum\b/g,'mom'],[/\bcentre\b/g,'center'],[/\bneighbour/g,'neighbor'],[/\btravelling\b/g,'traveling'],[/\bTravelling\b/g,'Traveling'],[/\bcolour/g,'color'],[/\bColour/g,'Color'],[/\bgrey\b/g,'gray'],[/\bthe cinema\b/g,'the movies'],[/\bcinema\b/g,'movie theater'],[/\bshops\b/g,'stores'],[/\bshop\b/g,'store'],[/\bthe bill\b/g,'the check'],[/\ba holiday\b/g,'vacation'],[/\bholiday\b/g,'vacation'],[/\brailway station\b/g,'train station'],[/\bat the weekend\b/g,'on the weekend'],[/\bfavourite/g,'favorite']];
const enV = s => (profile.english === 'us' && typeof s === 'string') ? UKUS.reduce((a, [r, t]) => a.replace(r, t), s) : s;
function localize(it){ it.en = enV(it.en); it.alts = (it.alts || []).map(enV); it.literal = enV(it.literal); it.words.forEach(w => { w.gloss = enV(w.gloss); w.rule = enV(w.rule); }); (it.misses || []).forEach(m => { m.title = enV(m.title); m.text = enV(m.text); }); (it.phrases || []).forEach(f => { f.label = enV(f.label); }); if (it.pick && it.pick.meanings) it.pick.meanings = it.pick.meanings.map(enV); return it; }
const VOCAB_EN = VOCAB.map(c => c.words.map(w => w.en));
function relocalizeVocab(){ VOCAB.forEach((c, i) => c.words.forEach((w, j) => { w.en = enV(VOCAB_EN[i][j]); })); }
let saved = [];
let store = null, sample = null, tts = null;
let forceExplain = false, downloads = null, navEpoch = 0;
const ruleLevel = id => forceExplain ? 'explain' : (profile.rules[id] || 'explain');

/* ---------- cleaning analyses from Claude ---------- */
const ruleText = r => typeof r === 'number' ? String((window.FWW_RULES || [])[r] || '') : String(r || '');
function autoWordRule(lemma, parts, surface){
  const noted = parts.filter(p => p.note).map(p => p.note);
  if (!noted.length) return lemma.toLowerCase() === surface.toLowerCase() ? 'A fixed word. Learn it whole.' : `From ${lemma}.`;
  return `From ${lemma}: ${noted.map(n => `${n.label} (${n.sub})`).join(', ')}.`;
}
function clean(a){
  if (!a || !Array.isArray(a.words) || !a.words.length) throw new Error('no words');
  a.words = a.words.map(w => {
    const text = String(w.text || '');
    let parts = (Array.isArray(w.parts) ? w.parts : []).map(p => {
      const k = KINDS.includes(p.k) ? p.k : 'plain';
      let note = null;
      if (p.note && p.note.label && !['stem','plain'].includes(k)) {
        note = {id: RULES[p.note.id] ? p.note.id : 'other', label: String(p.note.label).slice(0,14), sub: String(p.note.sub || '').slice(0,18), rule: ruleText(p.note.rule)};
      }
      return {t: String(p.t || ''), k, note};
    });
    let failed = false;
    const reslice = () => { let i = 0; parts.forEach(p => { const n = p.t.length; p.t = text.slice(i, i + n); i += n; }); };
    const joined = parts.map(p => p.t).join('');
    if (joined !== text) {
      if (joined.toLowerCase() === text.toLowerCase()) reslice();
      else {
        const strip = x => x.replace(/[\s·|+\-]/g, '');
        if (strip(joined).toLowerCase() === strip(text).toLowerCase() && strip(text) === text) { parts = parts.map(p => ({...p, t: strip(p.t)})).filter(p => p.t); reslice(); }
        else { parts = [{t:text, k:'plain', note:null}]; failed = true; }
      }
    }
    const lemma = String(w.lemma || '');
    return {text, gloss:String(w.gloss||''), lemma, pos:String(w.pos||''), rule: w.rule ? String(w.rule) : autoWordRule(lemma || text, parts, text), parts, failed, after: w.after ? String(w.after).slice(0, 2) : ''};
  }).filter(w => w.text);
  const n = a.words.length;
  a.fi = String(a.fi || a.words.map(w => w.text).join(' '));
  a.en = String(a.en || ''); a.literal = String(a.literal || ''); a.punct = String(a.punct || '').slice(0,3); a.topic = String(a.topic || '');
  a.phrases = (Array.isArray(a.phrases) ? a.phrases : []).map(f => ({from:+f.from, to:+f.to, id: RULES[f.id] ? f.id : 'other', label:String(f.label||'').slice(0,20), rule:ruleText(f.rule)}))
    .filter(f => Number.isInteger(f.from) && Number.isInteger(f.to) && f.from >= 0 && f.to < n && f.from <= f.to && f.label).slice(0,3);
  a.misses = (Array.isArray(a.misses) ? a.misses : []).slice(0,4).map(m => ({title:String(m.title||''), text:String(m.text||'')}));
  a.tags = (Array.isArray(a.tags) ? a.tags : []).map(String).filter(t => RULES[t]).slice(0,10);
  const pk = a.pick;
  if (pk && Number.isInteger(+pk.word) && a.words[+pk.word] && Array.isArray(pk.options) && pk.options.length >= 2 && pk.options[+pk.answer] &&
      String(pk.options[+pk.answer]).toLowerCase() === a.words[+pk.word].text.toLowerCase() && new Set(pk.options.map(o => String(o).toLowerCase())).size === pk.options.length) {
    a.pick = {word:+pk.word, options:pk.options.slice(0,4).map(String), answer:+pk.answer, meanings: Array.isArray(pk.meanings) && pk.meanings.length === pk.options.length ? pk.meanings.slice(0,4).map(String) : null};
    if (a.pick.answer >= a.pick.options.length) a.pick = null;
  } else a.pick = null;
  a.alts = (Array.isArray(a.alts) ? a.alts : []).map(String).filter(x => x && x.trim() !== a.en.trim()).slice(0, 2);
  const b = a.build;
  if (b && Number.isInteger(+b.word) && a.words[+b.word] && tilesOf(a.words[+b.word]).length >= 2) {
    a.build = {word:+b.word, extra:(Array.isArray(b.extra) ? b.extra : []).map(String).filter(Boolean).slice(0,3)};
  } else a.build = null;
  return a;
}
function tilesOf(w){
  const out = []; let buf = '';
  w.parts.forEach(p => { if (['stem','change','plain'].includes(p.k)) buf += p.t; else { if (buf) { out.push(buf); buf = ''; } out.push(p.t); } });
  if (buf) out.push(buf);
  return out;
}

/* ---------- word bank and sentence cache ---------- */
const BANK = new Map();   // normalised word form -> [{w, checked}]
const SENTS = new Map();  // normalised sentence -> analysis
let bankcol = null, sentcol = null;
function bankAdd(w, checked){
  if (w.failed || !w.lemma) return false;
  const k = normW(w.text), list = BANK.get(k) || [];
  const same = list.find(e => e.w.lemma.toLowerCase() === w.lemma.toLowerCase());
  if (same) { if (checked && !same.checked) { same.w = clone(w); same.checked = true; } return false; }
  list.push({w: clone(w), checked: !!checked}); BANK.set(k, list); return true;
}
function bankApply(a){
  a.words.forEach(w => {
    const list = BANK.get(normW(w.text)); if (!list || !list.length) return;
    const e = list.find(x => x.w.lemma.toLowerCase() === (w.lemma || '').toLowerCase()) || (list.length === 1 ? list[0] : list.find(x => x.checked));
    if (!e) return;
    const b = clone(e.w);
    let i = 0; b.parts.forEach(p => { const n = p.t.length; p.t = w.text.slice(i, i + n); i += n; });
    if (b.parts.map(p => p.t).join('') !== w.text) return;
    w.parts = b.parts; w.lemma = b.lemma; w.pos = b.pos; w.rule = b.rule; w.gloss = w.gloss || b.gloss; w.failed = false; w.fromBank = true;
  });
  return a;
}
function learn(a){
  const added = a.words.filter(w => !w.fromBank && bankAdd(w, false));
  SENTS.set(normS(a.fi), a);
  try {
    if (bankcol) added.forEach(w => { const k = normW(w.text); bankcol.doc(hexId(k)).set({k, entries: BANK.get(k).map(e => ({w: e.w, checked: e.checked}))}).catch(() => {}); });
    if (sentcol) sentcol.doc(hexId(normS(a.fi))).set({k: normS(a.fi), a, at: Date.now()}).catch(() => {});
  } catch (e) {}
}
STARTERS.forEach(s => s.words.forEach(w => bankAdd(w, true)));

/* ---------- speech ---------- */
let ttsDevice = false;
function deviceVoice(){
  const ss = window.speechSynthesis; if (!ss || typeof SpeechSynthesisUtterance === 'undefined') return Promise.resolve(null);
  const pick = () => (ss.getVoices() || []).find(v => /^fi(\b|[-_])/i.test(v.lang || ''));
  const make = v => v ? {device: true, speak(text, o){ return new Promise(res => { try { ss.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = (o && o.rate) || 1; u.onend = u.onerror = () => res(); ss.speak(u); } catch (e) { res(); } }); }} : null;
  const now = pick(); if (now) return Promise.resolve(make(now));
  return new Promise(res => { let done = false; const fin = () => { if (done) return; done = true; res(make(pick())); };
    try { ss.addEventListener('voiceschanged', fin, {once: true}); } catch (e) {} setTimeout(fin, 1500); });
}
function speak(text, rate){ if (tts) tts.speak(text, {language:'fi', rate: rate || 1}).catch(() => {}); }

/* ---------- breakdown component ---------- */
const registry = new Set();
const NS = 'http://www.w3.org/2000/svg';
function Breakdown(host){
  const uid = 'b' + Math.random().toString(36).slice(2,8);
  host.innerHTML = `<div class="bd"><div class="scroller"><div class="track"><svg class="ov" aria-hidden="true"></svg><div class="nrow nt"></div><div class="words"></div><div class="nrow np"></div></div></div><div class="scrollhint">Tap a note for its rule<span class="sh" hidden> · scroll sideways for more →</span></div><div class="det" hidden></div><div class="expl"></div></div>`;
  const q = s => host.querySelector(s);
  const track = q('.track'), svg = q('.ov'), top = q('.nrow.nt'), ph = q('.nrow.np'), words = q('.words'), det = q('.det'), expl = q('.expl'), scroller = q('.scroller'), hint = q('.scrollhint');
  let a = null, phs = [], opt = {};

  function render(x, o){
    if (x) a = x; if (o) opt = o; if (!a) return;
    const showGloss = opt.gloss === false ? false : profile.gloss;
    const tops = [], ex = [], cols = [];
    a.words.forEach((w, wi) => {
      const hasStem = w.parts.some(p => p.k === 'stem');
      const ps = w.parts.map((p, pi) => {
        let k = p.k, cls = '';
        if (p.note) {
          const lv = ruleLevel(p.note.id);
          if (lv === 'off') k = hasStem ? 'stem' : 'plain';
          else if (lv === 'faint') cls = ' faint';
          else { tops.push({wi, pi, k:p.k, lv, n:p.note}); if (lv === 'explain') ex.push({label:p.note.label, word:w.text, rule:p.note.rule}); }
        }
        return `<span class="k-${esc(k)}${cls}" id="${uid}-p${wi}-${pi}">${esc(p.t)}</span>`;
      }).join('');
      const punct = (w.after ? `<span class="punct">${esc(w.after)}</span>` : '') + ((wi === a.words.length - 1 && a.punct) ? `<span class="punct">${esc(a.punct)}</span>` : '');
      cols.push(`<div class="col" id="${uid}-w${wi}"><span class="wd">${ps}${punct}</span>${showGloss && w.gloss ? `<button class="gl" data-w="${wi}">${esc(w.gloss)}</button>` : ''}</div>`);
    });
    phs = (a.phrases || []).map((f, i) => ({i, f, lv: ruleLevel(f.id)})).filter(x => x.lv !== 'off');
    phs.forEach(x => { if (x.lv === 'explain') ex.push({label:x.f.label, word:'across words', rule:x.f.rule}); });
    words.innerHTML = cols.join('');
    top.innerHTML = tops.map(t => `<button class="note ${esc(t.k)}" data-w="${t.wi}" data-p="${t.pi}" data-k="${esc(t.k)}" data-t="${uid}-p${t.wi}-${t.pi}"><b>${esc(t.n.label)}</b>${t.lv === 'explain' && t.n.sub ? `<span>${esc(t.n.sub)}</span>` : ''}</button>`).join('');
    ph.innerHTML = phs.filter(x => x.lv !== 'faint').map(x => `<button class="note phrase" data-ph="${x.i}" data-k="phrase"><b>${esc(x.f.label)}</b>${x.lv === 'explain' ? '<span>across words</span>' : ''}</button>`).join('');
    det.hidden = true; det.innerHTML = '';
    expl.innerHTML = ex.length ? `<details><summary>All explanations (${ex.length})</summary><ul>${ex.map(e => `<li><b>${esc(e.label)}</b> <span class="small">· ${esc(e.word)}</span><br>${esc(e.rule)}</li>`).join('')}</ul></details>` : '';
    track.style.setProperty('--ws', 1); requestAnimationFrame(() => { draw(); for (let i = 0; i < 3 && fit(); i++) draw(); });
  }
  function fit(){
    const cur = +(track.style.getPropertyValue('--ws') || 1), need = scroller.scrollWidth, have = scroller.clientWidth;
    if (need <= have + 2) return false;
    const next = Math.max(.62, cur * have / need);
    if (Math.abs(next - cur) < .01) return false;
    track.style.setProperty('--ws', next.toFixed(3)); return true;
  }

  const rel = el => { const r = el.getBoundingClientRect(), t = track.getBoundingClientRect(); return {l:r.left - t.left, r:r.right - t.left, t:r.top - t.top, b:r.bottom - t.top, cx:r.left + r.width/2 - t.left}; };
  function bracket(f){
    let l = Infinity, r = -Infinity, b = 0;
    for (let i = f.from; i <= f.to; i++) { const c = document.getElementById(`${uid}-w${i}`); if (!c) continue; const x = rel(c); l = Math.min(l, x.l); r = Math.max(r, x.r); b = Math.max(b, x.b); }
    return {l, r, y: b + 4, mid: (l + r) / 2};
  }
  function place(row){
    const notes = [...row.children]; if (!notes.length) { row.style.minWidth = ''; return; }
    const items = notes.map(n => {
      let x;
      if (n.dataset.ph !== undefined) { const p = phs.find(z => z.i === +n.dataset.ph); x = p ? bracket(p.f).mid : 0; }
      else { const t = document.getElementById(n.dataset.t); x = t ? rel(t).cx : 0; }
      return {n, x, w: n.offsetWidth};
    }).sort((p, q2) => p.x - q2.x);
    let right = 0;
    items.forEach(it => { it.l = Math.max(it.x - it.w/2, right); right = it.l + it.w + 4; });
    const W = words.scrollWidth + 36, over = right - 4 - W;
    if (over > 0) { const s = Math.min(over, items[0].l); items.forEach(it => it.l -= s); }
    items.forEach(it => it.n.style.left = Math.max(0, it.l) + 'px');
    row.style.minWidth = Math.ceil(Math.max(...items.map(it => it.l + it.w))) + 'px';
  }
  function draw(){
    if (!host.isConnected) { cleanup(); return; }
    if (!a) return;
    svg.setAttribute('width', 0); svg.setAttribute('height', 0);
    place(top); place(ph);
    svg.setAttribute('width', track.scrollWidth); svg.setAttribute('height', track.offsetHeight); svg.innerHTML = '';
    const anyOn = host.querySelector('.note.on');
    const add = (d, cls, on, extra) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', cls + (extra ? ' ' + extra : '')); p.style.opacity = anyOn && !on ? .2 : .85; p.style.strokeWidth = on ? 2.2 : ''; svg.appendChild(p); };
    const dot = (x, y, cls, on) => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', on ? 3.4 : 2.4); c.setAttribute('class', cls); c.style.opacity = anyOn && !on ? .2 : .95; svg.appendChild(c); };
    top.querySelectorAll('.note').forEach(n => {
      const t = document.getElementById(n.dataset.t); if (!t) return;
      const nr = rel(n), tr = rel(t), on = n.classList.contains('on'), cls = 's-' + n.dataset.k;
      const x1 = nr.cx, y1 = nr.b, x2 = tr.cx, y2 = tr.t + 6, dy = (y2 - y1) * .55;
      add(`M${x1} ${y1} C${x1} ${y1+dy} ${x2} ${y2-dy} ${x2} ${y2}`, cls, on); dot(x2, y2, cls, on);
    });
    phs.forEach(x => {
      const b = bracket(x.f), n = ph.querySelector(`[data-ph="${x.i}"]`), on = !!(n && n.classList.contains('on'));
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', `M${b.l + 4} ${b.y - 6} L${b.l + 4} ${b.y} L${b.r - 4} ${b.y} L${b.r - 4} ${b.y - 6}`);
      p.setAttribute('class', 's-phrase brk'); p.style.opacity = x.lv === 'faint' ? .35 : (anyOn && !on ? .25 : .9); svg.appendChild(p);
      if (n) { const nr = rel(n), y1 = nr.t, dy = (y1 - b.y) * .5; add(`M${nr.cx} ${y1} C${nr.cx} ${y1 - dy} ${b.mid} ${b.y + dy} ${b.mid} ${b.y + 1}`, 's-phrase', on); }
    });
    hint.querySelector('.sh').hidden = !(scroller.scrollWidth > scroller.clientWidth + 4);
  }
  function seg(id){
    return `<div class="small" style="margin-top:8px">Show <b>${esc(RULES[id] ? RULES[id].name : id)}</b> as:</div><div class="seg" data-rule="${esc(id)}">${LEVELS.map(l => `<button data-lv="${l}" class="${ruleLevel(id) === l ? 'on' : ''}">${LEVEL_NAMES[l]}</button>`).join('')}</div>`;
  }
  host.addEventListener('click', e => {
    const sb = e.target.closest('.seg button');
    if (sb) { const id = sb.parentElement.dataset.rule; setRule(id, sb.dataset.lv); det.hidden = false; det.innerHTML = `<span class="done">✓ ${esc(RULES[id] ? RULES[id].name : id)} now shows as <b>${esc(LEVEL_NAMES[sb.dataset.lv])}</b> everywhere.</span> Change it any time in Rules.`; return; }
    let n = e.target.closest('.note'), g = e.target.closest('.gl');
    if (!n && !g) { const sp = e.target.closest('.wd span[id]'); if (sp) { n = top.querySelector(`[data-t="${sp.id}"]`); if (!n) { const col = sp.closest('.col'); if (col) g = {dataset: {w: col.id.split('-w').pop()}}; } } }
    if (!n && !g) return;
    const was = n && n.classList.contains('on');
    host.querySelectorAll('.note.on').forEach(x => x.classList.remove('on'));
    if (n && was) { det.hidden = true; draw(); return; }
    if (n) n.classList.add('on');
    det.hidden = false;
    if (n && n.dataset.ph !== undefined) { const f = a.phrases[+n.dataset.ph]; det.innerHTML = `<b>${esc(f.label)}</b><span class="tag">across words</span><br>${esc(f.rule)}${seg(f.id)}`; }
    else if (n) { const w = a.words[+n.dataset.w], p = w.parts[+n.dataset.p]; det.innerHTML = `<b>${esc(p.note.label)}</b><span class="tag">${esc(w.text)}</span><br>${esc(p.note.rule)}${seg(p.note.id)}`; }
    else { const w = a.words[+g.dataset.w]; det.innerHTML = `<b>${esc(w.text)}</b> = ${esc(w.gloss)}<span class="tag">${esc(w.pos)}</span><br>${w.lemma && w.lemma.toLowerCase() !== w.text.toLowerCase() ? 'From ' + esc(w.lemma) + '. ' : ''}${esc(w.rule)}`; }
    draw();
  });
  let lastW = 0;
  const ro = new ResizeObserver(() => requestAnimationFrame(() => { if (!host.isConnected) { cleanup(); return; } if (Math.abs(scroller.clientWidth - lastW) > 2) { lastW = scroller.clientWidth; track.style.setProperty('--ws', 1); draw(); for (let i = 0; i < 3 && fit(); i++) draw(); } else draw(); }));
  ro.observe(scroller);
  const api = {render, draw, host, destroy: cleanup};
  function cleanup(){ ro.disconnect(); registry.delete(api); }
  registry.add(api);
  return api;
}
function drawAll(){ registry.forEach(b => { if (!b.host.isConnected) b.destroy(); else b.draw(); }); }
function rerenderAll(){ registry.forEach(b => { if (!b.host.isConnected) b.destroy(); else b.render(); }); }
function setRule(id, lv){ if (lv === 'explain') delete profile.rules[id]; else profile.rules[id] = lv; saveProfile(); rerenderAll(); if (!$('v-rules').hidden) renderRules(); }

function transHTML(a){
  return `<div class="tr"><div class="ttabs" role="tablist"><button class="on" data-p="nat" role="tab">Natural</button>${a.literal ? '<button data-p="lit" role="tab">Word for word</button>' : ''}</div>
  <div class="tpane" data-p="nat"><div class="nat">${esc(a.en)}</div></div>
  <div class="tpane" data-p="lit" hidden><div class="lit">${esc(a.literal)}</div>${a.misses.length ? `<details class="more"><summary>What word for word misses (${a.misses.length})</summary><ul class="miss">${a.misses.map(m => `<li><b>${esc(m.title)}</b><span>${esc(m.text)}</span></li>`).join('')}</ul></details>` : ''}</div></div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('.ttabs button'); if (!b) return; const tr = b.closest('.tr'); tr.querySelectorAll('.ttabs button').forEach(x => x.classList.toggle('on', x === b)); tr.querySelectorAll('.tpane').forEach(p => { p.hidden = p.dataset.p !== b.dataset.p; }); });

/* ---------- Claude prompts ---------- */
const IDS = Object.keys(RULES).join(', ');
const SCHEMA = `Each analysis object has this shape:
{"fi": the sentence, "en": natural English translation, "literal": word-for-word gloss with hyphens (e.g. "leave-I tomorrow Italy-into"), "punct": trailing punctuation or "", "topic": one word,
 "words": [{"text": word exactly as written without punctuation, "gloss": 1-3 English words in context, "lemma": dictionary form, "pos": short tag such as "verb · present · I" or "noun · inessive", "rule": 1-2 plain sentences on how the word is built,
   "parts": [{"t": letters, "k": "stem"|"change"|"gram"|"role"|"tone"|"plain", "note": null or {"id": rule id, "label": max 10 characters such as "t → d" or "-ssa", "sub": max 12 characters such as "softened" or "in", "rule": 1-2 plain sentences with a short Finnish contrast example}}]}],
 "phrases": [{"from": first word index, "to": last word index, "id": rule id, "label": max 16 characters, "rule": 1-2 sentences}] for meaning spread across neighbouring words (minulla on = I have, number + partitive, minun täytyy = I must, existential "there is"); [] if none,
 "misses": 1-3 [{"title": short, "text": 1-2 sentences}] about meaning a word-for-word reading loses,
 "tags": rule ids used}
Layers for "k": stem = the word itself; change = letters that differ from the dictionary form because of a sound or stem rule (consonant gradation, stem vowel change, helper vowel); gram = bookkeeping endings: person, tense, mood, plural, possessive suffix, infinitive markers such as -ma-; role = case endings that show the word's job (in, into, from, at, of, partitive), including case endings on verb forms; tone = clitics -ko/-kö, -kin/-kaan, -han/-hän, -pa/-pä; plain = a fixed word left whole.
Rule ids (use only these): ${IDS}.
Rules: the parts of each word must join to exactly its "text". Give a note to every change, gram, role and tone part, never to stem or plain parts. Explain without jargon, or explain the term in the same breath. If unsure about a form, say so in its rule instead of guessing.`;

async function askJSON(prompt, tier){
  if (typeof sample.json === 'function') return await sample.json(prompt, {modelTier: tier});
  const r = await sample(prompt, {modelTier: tier}); const s = r.text;
  return JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1));
}
function errMsg(e){
  if (e && e.code === 'not_granted') { sample = null; return 'Claude is switched off for this page, so new sentences can\'t be made.'; }
  if (e && e.code === 'rate_limited') return 'Too many requests just now. Wait a minute and try again.';
  return 'That didn\'t work. Try again.';
}

/* ---------- practice: bank, lessons, path, exercises ---------- */
const TYPES = [['read','Read and choose'],['pick','Pick the ending'],['spot','Find and explain'],['build','Build the word'],['translate','Write it in English'],['reply','Reply'],['verb','Fill in the verb']];
const TYPE_NAME = Object.fromEntries(TYPES);
const LESSON_LEN = 8;
const BACKV = s => /[aou]/i.test(s);
function autoPick(it){
  if (it.pick) return;
  const ok1 = ['in', 'from', 'into / to'], ok2 = ['at / on', 'to / onto', 'from'];
  for (const wi of shuffle(it.words.map((_, i) => i))) {
    const w = it.words[wi], last = w.parts[w.parts.length - 1];
    if (!last || last.k !== 'role' || !last.note || w.parts.slice(0, -1).some(p => p.k !== 'stem')) continue;
    const id = last.note.id, stem = w.text.slice(0, w.text.length - last.t.length), b = BACKV(w.text), V = stem.slice(-1);
    if (!/^(in|to|into|from|at|on)\b/i.test(w.gloss)) continue;
    const noun = w.gloss.replace(/^(in|to|into|from|at|on)\s+/i, '');
    let opts = null, means = null;
    if (['inessive', 'elative', 'illative'].includes(id) && ok1.includes(last.note.sub) && /[aeiouyäö]/i.test(V) && stem.slice(-2, -1).toLowerCase() !== V.toLowerCase()) {
      opts = [stem + (b ? 'ssa' : 'ssä'), stem + V + 'n', stem + (b ? 'sta' : 'stä')]; means = [`in ${noun}`, `to ${noun}`, `from ${noun}`];
    } else if (['adessive', 'allative', 'ablative'].includes(id) && ok2.includes(last.note.sub)) {
      opts = [stem + (b ? 'lla' : 'llä'), stem + 'lle', stem + (b ? 'lta' : 'ltä')]; means = [`at / on ${noun}`, `to / onto ${noun}`, `from / off ${noun}`];
    }
    if (!opts) continue;
    const ans = opts.findIndex(o => o.toLowerCase() === w.text.toLowerCase());
    if (ans < 0) continue;
    it.pick = {word: wi, options: opts, answer: ans, meanings: means}; return;
  }
}
function autoBuild(it){
  if (it.build) return;
  const cands = it.words.map((w, i) => ({w, i, t: tilesOf(w)})).filter(x => x.t.length >= 2 && x.w.parts.some(p => p.k === 'role' || p.k === 'gram'));
  if (!cands.length) return;
  const c = cands[Math.floor(Math.random() * cands.length)], b = BACKV(c.w.text);
  const pool2 = (b ? ['ssa', 'sta', 'lla', 'lle', 'an', 'n', 't', 'mme', 'ko', 'ni'] : ['ssä', 'stä', 'llä', 'lle', 'än', 'n', 't', 'mme', 'kö', 'ni']).filter(x => !c.t.includes(x));
  it.build = {word: c.i, extra: shuffle(pool2).slice(0, 2)};
}
let pool = [];
function buildPool(){
  const raw = [...STARTERS, ...(window.FWW_BANK || [])];
  pool = raw.map(x => { try { return localize(clean(clone(x))); } catch (e) { return null; } }).filter(Boolean);
  pool.forEach(it => { autoPick(it); autoBuild(it); });
  relocalizeVocab();
}
buildPool();
function aboutText(){
  const B = window.FWW_BANK || [], n = B.length, un = B.filter(i => !i.checked).length, repo = (window.SUMMA_CONFIG || {}).repo;
  return `The ${n} sentences on the path were written with Claude and checked by Gemini, with a native speaker settling disagreements${un ? ` (${un} still waiting for that check)` : ''}. They follow the chapters of <i>Suomen mestari 1</i> but aren't copied from it. Spot something odd? Send it with Feedback.${repo ? ` The code is on <a href="${esc(repo)}" target="_blank" rel="noopener">GitHub</a>.` : ''}`;
}
let seen = (() => { try { return new Set(JSON.parse(localStorage.getItem('fww-seen') || '[]')); } catch (e) { return new Set(); } })(), generating = null, cur = null, L = null, mode = 'mixed';
/* "Fill in the verb": blank out a verb that's marked for person and offer other forms of the same verb from the bank */
let VFORMS = null;
// what kind of form a word is, apart from its person: plain present, past, question (-ko), conditional...
const pN = x => /^(he|she|it|one)\b/.test(x) ? '3sg' : x;
const vSig = w => (w.parts || []).map(p => p.note && p.note.id).filter(x => x && x !== 'stem-change' && x !== 'verb-person').sort().join(',');
const vPerson = w => { const vp = (w.parts || []).find(p => p.note && p.note.id === 'verb-person'); return vp ? (vp.note.sub || '?') : (w.lemma === 'olla' && /^on$/i.test(w.text) ? 'he/she/it' : ''); };
function verbForms(){
  if (VFORMS) return VFORMS; VFORMS = {};
  for (const i of (window.FWW_BANK || [])) for (const w of (i.words || [])) {
    const who = vPerson(w); if (!who || !w.lemma) continue;
    const m = VFORMS[w.lemma] = VFORMS[w.lemma] || {}, k = w.text.toLowerCase();
    if (!m[k]) m[k] = {who, sig: vSig(w)};
  }
  return VFORMS;
}
function verbGap(it){
  if (!it.words) return null;
  for (let wi = 0; wi < it.words.length; wi++) {
    const w = it.words[wi], who = vPerson(w); if (!who || !w.lemma) continue;
    const sig = vSig(w); if (/spoken/.test(sig) || it.words.some((x, j) => j !== wi && x.text.toLowerCase() === w.text.toLowerCase())) continue;
    const forms = verbForms()[w.lemma] || {}, k = w.text.toLowerCase();
    // only other persons of the same form, so every wrong option is clearly wrong
    const others = Object.keys(forms).filter(f => f !== k && forms[f].sig === sig && pN(forms[f].who) !== pN(who) && !it.words.some(x => x.text.toLowerCase() === f));
    if (others.length >= 2) return {word: wi, lemma: w.lemma, answer: w.text, who, others: others.map(f => ({f, who: forms[f].who}))};
  }
  return null;
}
const ok = (it, type) => (type === 'verb' ? !!verbGap(it) : false) || (type === 'reply' ? !!(it.prompt && replyOpts(it)) : false) || type === 'translate' || (type === 'read' && it.alts && it.alts.length >= 2) || (type === 'pick' && it.pick) || (type === 'build' && it.build) || (type === 'spot' && targetsOf(it).length >= 1);
function replyOpts(it){
  const others = pool.filter(x => x.prompt && x !== it && x.unit === it.unit && normS(x.fi) !== normS(it.fi) && normS(x.prompt.fi) !== normS(it.prompt.fi) && normS(plainEn(x.en)) !== normS(plainEn(it.en)));
  if (others.length < 2) return null;
  return others;
}
const spokenOK = (i, tg) => !i.spoken || profile.spoken !== false || !!(tg && tg.unit && (UNITS.find(u => u.id === tg.unit) || {}).rules?.includes('spoken'));
const targetsOf = it => { const t = []; it.words.forEach((w, wi) => w.parts.forEach((p, pi) => {
  if (!p.note || !['change','gram','role','tone'].includes(p.k)) return;
  if (p.note.id === 'stem-change' && w.lemma && (p.note.label || '').split('→')[0].trim().toLowerCase() === w.lemma.toLowerCase()) return;
  t.push({wi, pi, w, p});
})); return t; };
const topicWords = id => new Set(catOf(id).words.map(w => normW(w.fi)));
function matches(it, tg){
  if (!tg) return true;
  if (tg.unit) return it.unit === tg.unit;
  if (tg.rules) return (it.tags || []).some(t => tg.rules.includes(t));
  if (tg.topic) { if (tg.maxUnit !== undefined && it.unit && UIDX[it.unit] > tg.maxUnit) return false; if (it.topic === tg.topic) return true; if (tg.maxUnit !== undefined) return false; const tw = topicWords(tg.topic); return it.words.some(w => tw.has(normW(w.lemma)) || tw.has(normW(w.text))); }
  return true;
}
const userTier = () => profile.tier || 1;
const ORDER = ['greetings','numbers','people','food','colours','time','days','home','weather','travel','body','verbs'];
const BANK_TOPICS = ORDER.filter(id => pool.filter(i => i.topic === id).length >= 8);
const UIDX = Object.fromEntries(UNITS.map((u, i) => [u.id, i]));
const TU = (id, after) => ({id: 't-' + id, title: VOCAB.find(c => c.id === id).name, topic: id, maxUnit: after, intro: `A topic stop: everyday sentences about ${VOCAB.find(c => c.id === id).name.toLowerCase()}, using only grammar you've already met on the path.`});
const CH_UNITS = UNITS.filter(u => u.chapter && pool.some(i => i.unit === u.id)).sort((a, b) => (a.chapter - b.chapter) || a.id.localeCompare(b.id));
const LEGACY_Y1 = [UNITS[0], TU('home', 0), UNITS[1], TU('people', 1), UNITS[2], TU('travel', 2), UNITS[3], TU('food', 3), UNITS[4], UNITS[5], UNITS[6], UNITS[7], TU('weather', 7)].filter(u => u.topic || pool.some(i => i.unit === u.id));
const MERGED = [...CH_UNITS, ...LEGACY_Y1, ...UNITS.filter(u => (u.year || 1) > 1 && pool.some(i => i.unit === u.id))];
MERGED.forEach(u => { u.year = u.year || 1; });
const unitsFor = () => MERGED;
const P = () => { profile.path = profile.path || {}; profile.path.steps = profile.path.steps || {}; return profile.path; };
const stepsDone = id => (profile.path && profile.path.steps && profile.path.steps[id]) || 0;
const STEP_NAMES = {vocab: ['Meet the words', 'Practise the words', 'Guided lesson', 'Practice lesson', 'Checkpoint'], scenario: ['Set the scene', 'Key words', 'Guided lesson', 'Practice lesson', 'Chapter checkpoint']};
const stepN = (u, k) => (u && STEP_NAMES[u.kind] ? STEP_NAMES[u.kind][k] : USTEPS[k].n);
const USTEPS = [{k: 'learn', n: 'Learn the rule'}, {k: 'words', n: 'New words'}, {k: 'guided', n: 'Guided lesson'}, {k: 'practice', n: 'Practice lesson'}, {k: 'check', n: 'Checkpoint'}];
function unitState(us){
  const suId = profile.path && profile.path.startUnit, suIdx = suId ? us.findIndex(u => u.id === suId) : -1;
  const chs = (profile.path && profile.path.chStart) || 1, start = (profile.path && profile.path.start) || 0, sp = Math.max(0, us.findIndex(u => u.id === UNITS[start].id));
  // chapter units form their own chain; the older Year 1 units after them stay open as extra practice
  let prevDone = true, grp = null;
  return us.map((u, i) => {
    const g = u.chapter ? 'ch' : 'y'; if (grp && g !== grp) prevDone = true; grp = g;
    const d = stepsDone(u.id);
    const out = (suIdx >= 0 ? i < suIdx : (u.chapter ? u.chapter < chs : i < sp)) && d < USTEPS.length;
    // a new chapter also needs the lanterns of the one before
    const pu = us[i - 1], gate = prevDone && u.chapter && pu && pu.chapter && pu.chapter !== u.chapter && endShut(pu.chapter) ? pu.chapter : 0; if (gate) prevDone = false;
    const open = prevDone || out || d > 0;
    const st = {u, i, d, open, out, gate: open ? 0 : gate, done: d >= USTEPS.length};
    prevDone = st.done || out; return st;
  });
}

/* --- the end of a chapter: three lanterns, in ends/ --- */
const ENDS = {};
// the page for a chapter, or null if it doesn't have one yet
function endOf(no){
  if (!(window.END_CHAPTERS || {})[no]) return null; if (ENDS[no] && ENDS[no].pool === pool) return ENDS[no];
  window['CH' + no] = window.endData(pool, no); ENDS[no] = window.endOfChapter(no, endApi(no)); ENDS[no].pool = pool; return ENDS[no];
}
const endLit = no => ((profile.path && profile.path.ends) || {})[no] || {};
const endDone = no => { const e = endLit(no); return !!(e.course && e.board && e.story); };
// path.free: the last chapter that was already open when the lanterns arrived. It stays open, and so does anything before the starting point.
const endShut = no => { const p = profile.path || {}; return !!(window.END_CHAPTERS || {})[no] && !endDone(no) && no + 1 > Math.max(p.free || 1, p.chStart || 1); };
function freeUpTo(path){
  const steps = path.steps || {}, su = CH_UNITS.find(u => u.id === path.startUnit); let n = Math.max(1, path.chStart || 1, (su && su.chapter) || 1);
  const by = {}; CH_UNITS.forEach(u => (by[u.chapter] = by[u.chapter] || []).push(steps[u.id] || 0));
  Object.entries(by).forEach(([c, d]) => { if (d.some(x => x > 0)) n = Math.max(n, +c); if (d.every(x => x >= USTEPS.length)) n = Math.max(n, +c + 1); });
  return n;
}
// where you are on the path: a unit, or the end of a chapter
function nowAt(us){
  const cur = us.find(s => s.open && !s.done && !s.out), g = us.find(s => s.gate);
  return g && (!cur || cur.i > g.i) ? {end: g.gate} : {s: cur || us.find(s => s.open && !s.done)};
}
const SCORE_W = [0, 1, 1, 2, 3]; // the checkpoint says most about a unit, the new words least
function unitStrength(uid){
  let n = 0, t = 0; SCORE_W.forEach((w, k) => { const s = scoreOf(uid, k); if (w && s && s.t) { n += w; t += w * s.best; } });
  return n ? Math.max(0, Math.min(2, (t / n - .5) * 4)) : 1;
}
let endNow = null, endBack = false;
function endApi(no){
  return {esc, shuffle, hasVoice: () => canListen(), strength: unitStrength,
    get app(){ return endHost().shadowRoot.getElementById('app'); },
    say: (t, rate, tapped) => { if (tapped || !noListen()) speak(t, rate); },
    toTop: () => { endHost().scrollTop = 0; },
    lit: () => JSON.parse(JSON.stringify(endLit(no))),
    save: (st, done) => { const p = P(); p.ends = {...(p.ends || {}), [no]: JSON.parse(JSON.stringify(st))}; if (done) recordLesson(); else saveProfile(); },
    gate: () => { const u = CH_UNITS.find(x => x.chapter === no + 1); return u && {open: unitState(MERGED).find(s => s.u.id === u.id).open, title: ((window.FWW_DATA.CHAPTERS || {})[no + 1] || {}).fi || u.title}; },
    next: () => { closeEnd(); const u = CH_UNITS.find(x => x.chapter === no + 1), d = stepsDone(u.id); if (d) { ph = {view: 'path', unit: null}; renderPHome(); } else openStep(u.id, 0); },
    at: (screen, text) => { endNow = {no, screen, text}; }, close: () => { closeEnd(); ph = {view: 'path', unit: null}; renderPHome(); }};
}
// It fills the screen in its own shadow root, so neither side's styles reach the other
function endHost(){
  let h = $('endhost'); if (h) return h;
  h = document.createElement('div'); h.id = 'endhost'; h.setAttribute('role', 'region'); h.setAttribute('aria-label', 'End of chapter');
  h.attachShadow({mode: 'open'}).innerHTML = `<style>${window.END_CSS}</style><div id="app"></div>`; document.body.appendChild(h);
  document.documentElement.classList.add('ending'); document.querySelectorAll('header.top,.view').forEach(x => { x.inert = true; });
  try { history.pushState({end: 1}, ''); endBack = true; } catch (e) { endBack = false; }
  return h;
}
function closeEnd(popped){
  const h = $('endhost'); if (!h) return; h.remove(); endNow = null; navEpoch++;
  document.documentElement.classList.remove('ending'); document.querySelectorAll('header.top,.view').forEach(x => { x.inert = false; });
  if (endBack && !popped) try { history.back(); } catch (e) {} endBack = false;
}
function openEnd(no){ const E = endOf(no); if (!E) return; L = null; here = null; E.hub(); }
// the phone's back button goes to the lanterns first, then to the path
window.addEventListener('popstate', () => {
  if (!$('endhost')) return;
  if (endNow && endNow.screen !== 'hub') { try { history.pushState({end: 1}, ''); } catch (e) {} ENDS[endNow.no].hub(); return; }
  closeEnd(true); ph = {view: 'path', unit: null}; renderPHome();
});

/* --- daily goal and streak --- */
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dayOf = (off) => { const d = new Date(); d.setDate(d.getDate() - off); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const goal = () => (profile.daily && profile.daily.goal) || 1;
const doneToday = () => (profile.days && profile.days[today()]) || 0;
function streak(){ const ds = profile.days || {}; let n = 0, off = ds[today()] ? 0 : 1; while (ds[dayOf(off)]) { n++; off++; } return n; }
function recordLesson(){ profile.days = profile.days || {}; profile.days[today()] = doneToday() + 1; const keys = Object.keys(profile.days).sort(); if (keys.length > 120) keys.slice(0, keys.length - 120).forEach(k => delete profile.days[k]); saveProfile(); }
const FLAME = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#f08a24" d="M12 2c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.2 1.8 1 2.8 2 3 0-3-1-5.5 1-8.5z"/></svg>';
function goalBar(){
  const g = goal(), d = Math.min(doneToday(), g), s = streak();
  return `<div class="goalbar"><span class="streak">${FLAME}<b>${s}</b> day${s === 1 ? '' : 's'}</span><div class="gmid"><div class="small muted">Today: ${d} of ${g} lesson${g === 1 ? '' : 's'}${d >= g ? ' · goal reached' : ''}</div><div class="lbar"><i style="width:${d / g * 100}%"></i></div></div><button class="btn small" id="greview">Review</button><button class="btn small" id="gedit" aria-label="Daily goal">Goal</button></div>`;
}
function icsFor(time){
  const [h, m] = time.split(':').map(Number), d = new Date(); d.setHours(h, m, 0, 0); if (d < new Date()) d.setDate(d.getDate() + 1);
  const p = n => String(n).padStart(2, '0'), stamp = x => `${x.getFullYear()}${p(x.getMonth() + 1)}${p(x.getDate())}T${p(x.getHours())}${p(x.getMinutes())}00`;
  const e = new Date(d.getTime() + 15 * 60000), now = new Date();
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Summa//EN','BEGIN:VEVENT',`UID:fww-${Date.now()}@finnish-word-by-word`,`DTSTAMP:${now.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,`DTSTART:${stamp(d)}`,`DTEND:${stamp(e)}`,'RRULE:FREQ=DAILY','SUMMARY:Summa: Finnish practice','DESCRIPTION:Time for today\'s Finnish lesson.','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Finnish practice','TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
}
function goalEditor(host, after){
  const g = goal(), t = (profile.daily && profile.daily.time) || '19:00';
  host.innerHTML = `<div class="card1" style="text-align:left"><h2 class="sec" style="margin-top:0">Daily goal</h2><p class="muted">How many lessons a day? Each lesson is 8 short exercises, about 5 minutes.</p>
    <div class="goals">${[[1, 'Casual', 'about 5 min'], [2, 'Regular', 'about 10 min'], [3, 'Serious', 'about 15 min']].map(([n, l, s]) => `<button class="goal${g === n ? ' on' : ''}" data-g="${n}"><b>${l}</b><span>${n} lesson${n > 1 ? 's' : ''} · ${s}</span></button>`).join('')}</div>
    <h3 style="margin:18px 0 4px;font-size:16px">Reminder</h3><p class="small muted">The app can't send notifications itself, but it can add a repeating daily event to your calendar, which will remind you.</p>
    <div class="row" style="margin-top:6px"><label class="small" for="gtime">Time</label><input type="time" id="gtime" value="${esc(t)}" class="in1" style="width:auto;margin:0"><button class="btn" id="gics">Add to my calendar</button></div><div class="small" id="gmsg" style="min-height:20px;margin-top:6px"></div>
    <div class="row"><button class="btn pri" id="gdone">${after ? 'Continue' : 'Done'}</button></div></div>`;
  host.querySelector('.goals').onclick = e => { const b = e.target.closest('.goal'); if (!b) return; profile.daily = {...(profile.daily || {}), goal: +b.dataset.g}; saveProfile(); host.querySelectorAll('.goal').forEach(x => x.classList.toggle('on', x === b)); };
  $('gtime').onchange = () => { profile.daily = {...(profile.daily || {}), time: $('gtime').value}; saveProfile(); };
  $('gics').onclick = async () => {
    const time = $('gtime').value || '19:00'; profile.daily = {...(profile.daily || {}), time}; saveProfile();
    if (!downloads) { $('gmsg').textContent = 'Calendar files can\'t be saved from this view. Set a daily alarm on your phone instead.'; return; }
    try { await downloads.save({filename: 'finnish-practice-reminder.ics', data: icsFor(time)}); $('gmsg').textContent = 'Saved. Open the file to add the daily reminder to your calendar.'; }
    catch (e) { $('gmsg').textContent = 'The download was cancelled or blocked. You can try again.'; }
  };
  $('gdone').onclick = () => after ? after() : renderPHome();
}

/* --- home and path --- */
let ph = {view: 'path', unit: null};
function wireGoalBar(){
  if ($('gedit')) $('gedit').onclick = () => { ph.view = 'goal'; renderPHome(); };
  if ($('greview')) $('greview').onclick = () => startLesson({kind: 'today', title: 'Quick review', target: null});
}
function renderPHome(){ navEpoch++; drillNow = ''; if (ph && ph.view === 'path') here = null; try { const t = document.querySelector('header.top'); if (t) document.documentElement.style.setProperty('--toph', t.offsetHeight + 'px'); } catch (e) {}
  const v = $('phome');
  $('plesson').hidden = true; v.hidden = false;
  if (ph.view === 'goal') { goalEditor(v, () => { ph.view = 'path'; renderPHome(); }); return; }
  if (ph.view === 'learn') return renderLearn(v);
  if (ph.view === 'words') return renderUnitWords(v);
  if (ph.view === 'more') {
    v.innerHTML = `<p style="margin-top:0"><a href="#practise" id="pback" class="small">← Path</a></p><h2 class="sec" style="margin-top:0">More practice</h2><div class="pcards">
      <button class="pcard" id="ptoday"><b>Quick review</b><span>${LESSON_LEN} mixed exercises from what you've covered</span></button>
      <div class="pcard"><b>Focus on a topic</b><div class="tchips">${BANK_TOPICS.map(id => `<button class="chip" data-t="${id}">${esc(catOf(id).name)}</button>`).join('')}</div></div>
      <button class="pcard" id="pfree"><b>Free practice</b><span>Choose an exercise type, no end</span></button></div>`;
    $('pback').onclick = e => { e.preventDefault(); ph.view = 'path'; renderPHome(); };
    $('ptoday').onclick = () => startLesson({kind: 'today', title: 'Quick review', target: null});
    $('pfree').onclick = () => startLesson({kind: 'free', title: 'Free practice', target: null});
    v.querySelector('.tchips').onclick = e => { const b = e.target.closest('.chip'); if (b) startLesson({kind: 'topic', title: catOf(b.dataset.t).name, target: {topic: b.dataset.t}}); };
    return;
  }
  return renderPath(v);
}
const SEASONS = [
  {n: 'Spring', bg: '#E4EEDB', trail: '#D9CFB8', tree: 'birch', leaf: '#A9CF7A', flower: '#FFFFFF', print: 'bird'},
  {n: 'Summer', bg: '#D3E6CB', trail: '#D2C6A9', tree: 'mix', leaf: '#5E9B4E', flower: '#F3D35B', print: 'bare'},
  {n: 'Autumn', bg: '#F0E0C8', trail: '#CDB896', tree: 'ruska', leaf: '#E08A2E', flower: '#C8402E', print: 'boot'},
  {n: 'Winter', bg: '#EAF0F4', trail: '#FFFFFF', tree: 'snow', leaf: '#2F5D4A', flower: '#FFFFFF', print: 'ski'}
];
function rng(seed){ let a = seed >>> 0; return () => { a += 0x6D2B79F5; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function tree(kind, x, y, s, r, se){
  const trunk = `<rect x="${x - 2 * s}" y="${y - 4 * s}" width="${4 * s}" height="${16 * s}" rx="${1.5 * s}" fill="#7A5B43"/>`;
  if (kind === 'spruce') {
    const g = se.n === 'Winter' ? '#2F5D4A' : se.n === 'Autumn' ? '#3E5E3C' : '#2F6A45';
    let p = trunk;
    for (let i = 0; i < 3; i++) { const w = (18 - i * 4) * s, ty = y - (8 + i * 12) * s; p += `<path d="M${x - w} ${ty + 12 * s} L${x} ${ty - 10 * s} L${x + w} ${ty + 12 * s} Z" fill="${g}"/>`; if (se.n === 'Winter') p += `<path d="M${x - w * .55} ${ty + 2 * s} L${x} ${ty - 10 * s} L${x + w * .55} ${ty + 2 * s} Q${x} ${ty + 6 * s} ${x - w * .55} ${ty + 2 * s}Z" fill="#FFFFFF" opacity=".92"/>`; }
    return p;
  }
  // birch: white trunk with dark marks, round canopy (none in winter)
  let p = `<rect x="${x - 2.2 * s}" y="${y - 26 * s}" width="${4.4 * s}" height="${38 * s}" rx="${2 * s}" fill="#F4F1EA" stroke="#BDB6AA" stroke-width=".6"/>`;
  for (let i = 0; i < 4; i++) p += `<rect x="${x - 2.2 * s + (r() < .5 ? 0 : 2 * s)}" y="${y - (22 - i * 8) * s}" width="${2.2 * s}" height="${1.4 * s}" fill="#3A3A36"/>`;
  if (se.n !== 'Winter') {
    const c = se.n === 'Autumn' ? (r() < .5 ? '#E3A03A' : '#D9782C') : se.leaf;
    p += `<ellipse cx="${x}" cy="${y - 34 * s}" rx="${15 * s}" ry="${17 * s}" fill="${c}" opacity="${se.n === 'Spring' ? .8 : .95}"/>`;
    if (se.n === 'Spring') p += `<ellipse cx="${x - 6 * s}" cy="${y - 38 * s}" rx="${6 * s}" ry="${7 * s}" fill="#C7E3A3" opacity=".8"/>`;
  } else p += `<path d="M${x} ${y - 24 * s} l${-9 * s} ${-12 * s} M${x} ${y - 18 * s} l${10 * s} ${-12 * s}" stroke="#8C8478" stroke-width="${1.2 * s}" fill="none"/>`;
  return p;
}
function prints(kind, x1, y1, x2, y2, seasonCol){
  const ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI + 90, out = [];
  if (kind === 'ski') {
    const nx = -(y2 - y1), ny = x2 - x1, L = Math.hypot(nx, ny) || 1, ox = nx / L * 5, oy = ny / L * 5;
    const ax = x1 + (x2 - x1) * .3, ay = y1 + (y2 - y1) * .3, bx = x1 + (x2 - x1) * .7, by = y1 + (y2 - y1) * .7;
    return `<path d="M${ax + ox} ${ay + oy} L${bx + ox} ${by + oy} M${ax - ox} ${ay - oy} L${bx - ox} ${by - oy}" stroke="#9FB6C6" stroke-width="2" stroke-linecap="round" fill="none"/>`;
  }
  for (const t of [.38, .62]) {
    const px = x1 + (x2 - x1) * t, py = y1 + (y2 - y1) * t, side = t < .5 ? -5 : 5;
    let shape;
    if (kind === 'bird') shape = `<path d="M0 4 L0 -3 M0 4 L-3.5 -2 M0 4 L3.5 -2" stroke="#8A7E64" stroke-width="1.3" stroke-linecap="round" fill="none"/>`;
    else if (kind === 'bare') shape = `<ellipse cx="0" cy="1.5" rx="3" ry="5" fill="#B9A882"/><circle cx="-2.6" cy="-5" r="1.1" fill="#B9A882"/><circle cx="-.7" cy="-5.8" r="1.1" fill="#B9A882"/><circle cx="1.2" cy="-5.6" r="1" fill="#B9A882"/><circle cx="2.8" cy="-4.8" r=".9" fill="#B9A882"/>`;
    else shape = `<rect x="-3.2" y="-6" width="6.4" height="8" rx="3" fill="#9C8664"/><rect x="-2.8" y="3" width="5.6" height="4" rx="2" fill="#9C8664"/>`;
    out.push(`<g transform="translate(${px + side * Math.cos((ang) * Math.PI / 180)} ${py + side * Math.sin(ang * Math.PI / 180)}) rotate(${ang})">${shape}</g>`);
  }
  return out.join('');
}
const LM = {
  mokki: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-30" y="-20" width="56" height="34" fill="#A8322D"/><path d="M-36 -18 L-2 -44 L32 -18 Z" fill="#3A2F2A"/><rect x="-8" y="-6" width="12" height="20" fill="#FFF8EE"/><rect x="-25" y="-12" width="12" height="10" fill="#FFF8EE"/><rect x="11" y="-12" width="12" height="10" fill="#FFF8EE"/><rect x="12" y="-40" width="6" height="14" fill="#5A4639"/><circle cx="16" cy="-48" r="4" fill="#DDE3E6" opacity=".8"/><circle cx="20" cy="-56" r="5" fill="#DDE3E6" opacity=".6"/><line x1="44" y1="14" x2="44" y2="-56" stroke="#F4F1EA" stroke-width="2.4"/><path d="M45 -56 L74 -51 L45 -46 Z" fill="#FFFFFF"/><path d="M45 -52.6 L62 -51 L45 -49.4 Z" fill="#2B5FA8"/></g>`,
  sauna: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-24" y="-16" width="44" height="28" fill="#6B4A35"/><path d="M-29 -14 L-2 -34 L25 -14 Z" fill="#3A2F2A"/><rect x="-6" y="-4" width="10" height="16" fill="#3A2F2A"/><rect x="8" y="-10" width="8" height="7" fill="#F2C35A"/><rect x="10" y="-30" width="5" height="12" fill="#5A4639"/><circle cx="13" cy="-36" r="4" fill="#C9D1D4" opacity=".85"/><circle cx="17" cy="-44" r="5" fill="#C9D1D4" opacity=".6"/><rect x="-22" y="14" width="10" height="7" rx="1" fill="#8C6A4E"/><text x="-2" y="-22" text-anchor="middle" font-size="8" fill="#F4F1EA" font-family="sans-serif">SAUNA</text></g>`,
  lake: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="58" ry="24" fill="#6FA5C2"/><ellipse cx="-14" cy="-6" rx="22" ry="4" fill="#FFFFFF" opacity=".45"/><rect x="-6" y="-26" width="8" height="26" fill="#8C6A4E"/><rect x="-10" y="-26" width="16" height="3" fill="#6B4A35"/><path d="M18 6 Q30 14 44 6 L40 2 L22 2 Z" fill="#B0402E"/></g>`,
  cat: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-26" y="6" width="52" height="8" rx="2" fill="#8C6A4E"/><ellipse cx="0" cy="-4" rx="11" ry="12" fill="#E0923A"/><circle cx="0" cy="-20" r="8" fill="#E0923A"/><path d="M-7 -25 L-5 -33 L-1 -27 Z M7 -25 L5 -33 L1 -27 Z" fill="#E0923A"/><path d="M10 4 Q24 2 20 -12" stroke="#E0923A" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="-3" cy="-21" r="1.2" fill="#2A2420"/><circle cx="3" cy="-21" r="1.2" fill="#2A2420"/></g>`,
  dog: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M18 -26 L36 -40 L54 -26 L54 4 L18 4 Z" fill="#A8322D"/><rect x="29" y="-14" width="14" height="18" rx="7" fill="#3A2F2A"/><ellipse cx="-6" cy="-6" rx="16" ry="9" fill="#9B6B43"/><circle cx="-22" cy="-16" r="8" fill="#9B6B43"/><ellipse cx="-27" cy="-14" rx="3" ry="6" fill="#6B4A35"/><rect x="-18" y="0" width="4" height="10" fill="#9B6B43"/><rect x="4" y="0" width="4" height="10" fill="#9B6B43"/><path d="M9 -10 Q18 -20 14 -24" stroke="#9B6B43" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="-24" cy="-18" r="1.2" fill="#2A2420"/></g>`,
  bonfire: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 10 L14 0 M-14 0 L14 10" stroke="#6B4A35" stroke-width="4" stroke-linecap="round"/><path d="M-10 2 L0 -26 L10 2 Z" fill="#F08A24"/><path d="M-5 2 L1 -14 L6 2 Z" fill="#F7C548"/>${[-34, -22, 26, 38].map((px, i) => `<circle cx="${px}" cy="${-14 + (i % 2) * 3}" r="4" fill="#E9C9A6"/><rect x="${px - 4}" y="${-10 + (i % 2) * 3}" width="8" height="14" rx="3" fill="${['#2B5FA8', '#A8322D', '#3F7A3A', '#F2B705'][i]}"/>`).join('')}</g>`,
  train: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-60" y="8" width="120" height="3" fill="#6B6B66"/><rect x="-54" y="-16" width="48" height="22" rx="5" fill="#F4F4F0"/><rect x="-2" y="-16" width="48" height="22" rx="5" fill="#F4F4F0"/><rect x="-54" y="-2" width="100" height="5" fill="#3F8F4E"/>${[-48, -36, -24, 4, 16, 28].map(px => `<rect x="${px}" y="-12" width="8" height="7" rx="1.5" fill="#2F5E7A"/>`).join('')}<circle cx="-40" cy="8" r="3" fill="#333"/><circle cx="-16" cy="8" r="3" fill="#333"/><circle cx="12" cy="8" r="3" fill="#333"/><circle cx="36" cy="8" r="3" fill="#333"/></g>`,
  berries: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${[[-20, 0, 16], [4, -4, 18], [24, 2, 13]].map(([bx, by, r]) => `<ellipse cx="${bx}" cy="${by}" rx="${r}" ry="${r * .7}" fill="#4E7F3E"/>`).join('')}${[[-24, -2], [-16, 3], [-12, -5], [0, -8], [6, 0], [12, -6], [20, 4], [28, -1], [2, 4]].map(([bx, by]) => `<circle cx="${bx}" cy="${by}" r="2.6" fill="#3B4F9C"/>`).join('')}<path d="M-6 22 L18 22 L14 34 L-2 34 Z" fill="#B88A56"/><path d="M-6 22 Q6 8 18 22" stroke="#8C6A4E" stroke-width="2" fill="none"/><circle cx="2" cy="20" r="2.6" fill="#3B4F9C"/><circle cx="8" cy="19" r="2.6" fill="#3B4F9C"/><circle cx="13" cy="21" r="2.6" fill="#3B4F9C"/></g>`,
  mushrooms: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${[[-14, 0, 1], [0, 4, 1.25], [14, -2, .9]].map(([mx, my, k]) => `<path d="M${mx - 9 * k} ${my - 10 * k} Q${mx} ${my - 18 * k} ${mx + 9 * k} ${my - 10 * k} L${mx + 3 * k} ${my + 6 * k} L${mx - 3 * k} ${my + 6 * k} Z" fill="#EFA92B"/>`).join('')}${[[24, 8], [28, 4], [31, 9], [-26, 8], [-22, 11]].map(([bx, by]) => `<circle cx="${bx}" cy="${by}" r="2.4" fill="#C8302E"/>`).join('')}<path d="M20 12 Q28 0 34 12 M-30 13 Q-24 4 -18 13" stroke="#3F6B35" stroke-width="1.4" fill="none"/></g>`,
  moose: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-26" y="-18" width="44" height="22" rx="10" fill="#5A3E2B"/><path d="M-22 2 L-22 22 M-14 2 L-14 22 M8 2 L8 22 M14 2 L14 22" stroke="#4A3324" stroke-width="4" stroke-linecap="round"/><path d="M16 -14 L30 -26 L36 -18 L24 -8 Z" fill="#5A3E2B"/><path d="M28 -26 Q22 -40 14 -36 Q20 -32 26 -28 M32 -26 Q40 -40 48 -34 Q40 -32 34 -27" stroke="#C9A779" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="30" cy="-20" r="1.3" fill="#1A1A1A"/></g>`,
  owl: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-30 14 L34 8" stroke="#6B4A35" stroke-width="5" stroke-linecap="round"/><ellipse cx="0" cy="-4" rx="13" ry="17" fill="#8C6A4E"/><path d="M-11 -18 L-8 -26 L-3 -19 Z M11 -18 L8 -26 L3 -19 Z" fill="#8C6A4E"/><circle cx="-5" cy="-10" r="5" fill="#FFF8EE"/><circle cx="5" cy="-10" r="5" fill="#FFF8EE"/><circle cx="-5" cy="-10" r="2" fill="#1A1A1A"/><circle cx="5" cy="-10" r="2" fill="#1A1A1A"/><path d="M-2 -5 L0 -1 L2 -5 Z" fill="#E0A030"/><circle cx="26" cy="-30" r="11" fill="#FFFFFF" stroke="#C9D0DB"/><text x="26" y="-25" text-anchor="middle" font-size="15" font-weight="700" fill="#2F5E7A" font-family="sans-serif">?</text></g>`,
  skier: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-70 -70 Q-30 -90 10 -72 T 80 -76" stroke="#7FE0B0" stroke-width="10" fill="none" opacity=".45" stroke-linecap="round"/><path d="M-60 -56 Q-20 -76 20 -60 T 86 -62" stroke="#A98BE8" stroke-width="7" fill="none" opacity=".35" stroke-linecap="round"/><circle cx="0" cy="-26" r="5" fill="#E9C9A6"/><path d="M0 -20 L-4 -4 L-10 10 M-4 -4 L6 8" stroke="#A8322D" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M-1 -16 L12 -6 M-1 -16 L-14 -8" stroke="#2B5FA8" stroke-width="3" stroke-linecap="round"/><path d="M-26 12 L22 12" stroke="#2A3432" stroke-width="2.5" stroke-linecap="round"/><path d="M14 -6 L20 12 M-14 -8 L-18 12" stroke="#6B6B66" stroke-width="1.4"/></g>`,
  snowman: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="6" r="14" fill="#FFFFFF" stroke="#C9D3DA"/><circle cx="0" cy="-14" r="10" fill="#FFFFFF" stroke="#C9D3DA"/><rect x="-8" y="-30" width="16" height="6" fill="#2A3432"/><rect x="-11" y="-25" width="22" height="3" fill="#2A3432"/><path d="M0 -14 L9 -12 L0 -11 Z" fill="#E08A2E"/><circle cx="-3" cy="-17" r="1.3" fill="#2A3432"/><circle cx="3" cy="-17" r="1.3" fill="#2A3432"/><path d="M-10 -4 L-8 -3 L8 -3 L10 -4" stroke="#A8322D" stroke-width="3"/></g>`
};
const YEARS = {1: {place: 'The south coast', level: 'Beginner (A1)'}, 2: {place: 'Lakeland', level: 'Elementary (A2)'}, 3: {place: 'Lapland', level: 'Intermediate (B1)'}};
const LM_CYCLE = ['lake', 'sauna', 'berries', 'mushrooms', 'moose', 'owl', 'bonfire', 'mokki', 'cat', 'dog', 'train', 'skier', 'snowman'];
const UNIT_LM = {g1: 'mokki', 't-home': 'dog', g2: 'sauna', 't-people': 'bonfire', g3: 'lake', 't-travel': 'train', g4: 'cat', 't-food': 'berries', g5: 'mushrooms', g6: 'moose', g7: 'owl', g8: 'skier', 't-weather': 'snowman'};
const u_end = (us, i) => us[i].u.chapter && (us[i + 1] || {u: {}}).u.chapter !== us[i].u.chapter && endOf(us[i].u.chapter);
function renderPath(v){
  const us = unitState(unitsFor()), now = nowAt(us), curU = now.s;
  v.innerHTML = goalBar() + `<div class="forest" id="forest"></div>`;
  wireGoalBar();
  const f = $('forest'), W = Math.min(f.clientWidth || 360, 520), SIGN = 92, STEP = 86, TOP = 30;
  const nU = us.length, pts = [], signs = [];
  let y = TOP, k = 0;
  const inYear = {}, yearN = {}; us.forEach(s => { yearN[s.u.year] = (yearN[s.u.year] || 0) + 1; });
  const banners = [], ends = []; let lastKey = null;
  us.forEach((s, i) => {
    const yr = s.u.year || 1, iy = inYear[yr] = (inYear[yr] ?? -1) + 1, key = s.u.chapter ? 'c' + s.u.chapter : 'y' + yr;
    if (key !== lastKey) { banners.push({yr, ch: s.u.chapter, extra: !s.u.chapter && yr === 1 && us.some(x => x.u.chapter), y}); y += 96; lastKey = key; }
    const se = Math.min(3, Math.floor(iy * 4 / yearN[yr]));
    signs.push({s, y, se});
    y += SIGN;
    USTEPS.forEach((st, j) => { const x = W / 2 + W * .26 * Math.sin(k * .85 + .4); pts.push({x, y, s, j, se, st}); y += STEP; k++; });
    // the last unit of a chapter leads to its lanterns
    if (u_end(us, i)) { const h = W * 258 / 400; ends.push({no: s.u.chapter, y: y - 14, h, avail: us.filter(x => x.u.chapter === s.u.chapter).every(x => x.done || x.out) || (us[i + 1] || {}).open}); y += h + 30; }
  });
  const H = y + 30, r = rng(7 + nU);
  // season bands with soft transitions
  const stops = []; signs.forEach((g, i) => { const off = g.y / H; stops.push(`<stop offset="${Math.max(0, off).toFixed(4)}" stop-color="${SEASONS[g.se].bg}"/>`); const end = (i + 1 < signs.length ? signs[i + 1].y : H) / H; stops.push(`<stop offset="${(end - .015).toFixed(4)}" stop-color="${SEASONS[g.se].bg}"/>`); });
  let svg = `<defs><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">${stops.join('')}</linearGradient></defs><rect width="${W}" height="${H}" fill="url(#sea)" fill-opacity=".78" rx="22"/>`;
  // trail
  let d = `M${pts[0].x} ${pts[0].y - SIGN + 10}`; pts.forEach((p, i) => { const prev = i ? pts[i - 1] : {x: pts[0].x, y: pts[0].y - SIGN}; const my = (prev.y + p.y) / 2; d += ` C${prev.x} ${my} ${p.x} ${my} ${p.x} ${p.y}`; });
  svg += `<path d="${d}" fill="none" stroke="#000" stroke-opacity=".05" stroke-width="34" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#FFFFFF" stroke-opacity=".45" stroke-width="22" stroke-linecap="round"/>`;
  // scenery: trees, flowers, lake, snow
  signs.forEach((g, i) => {
    const se = SEASONS[g.se], y0 = g.y, y1 = i + 1 < signs.length ? signs[i + 1].y : H;
    const segPts = pts.filter(p => p.y >= y0 && p.y < y1);
    const lm = UNIT_LM[g.s.u.id] || LM_CYCLE[i % LM_CYCLE.length];
    if (lm && segPts[2]) { const lx = segPts[2].x > W / 2 ? W * .24 : W * .76; svg += LM[lm](lx, (segPts[1].y + segPts[3].y) / 2, Math.min(1.7, W / 250)); g.lmx = lx; g.lmy = (segPts[1].y + segPts[3].y) / 2; }
    for (let t = 0; t < 10; t++) {
      const yy = y0 + 40 + r() * (y1 - y0 - 60), near = segPts.reduce((a, p) => Math.abs(p.y - yy) < Math.abs(a.y - yy) ? p : a, segPts[0] || {x: W / 2, y: yy});
      let xx = r() < .5 ? 16 + r() * (W * .2) : W - 16 - r() * (W * .2);
      if (Math.abs(xx - near.x) < 70) xx = near.x < W / 2 ? W - 20 - r() * 30 : 20 + r() * 30;
      if (g.lmy !== undefined && Math.abs(yy - g.lmy) < 70 && Math.abs(xx - g.lmx) < 80) continue;
      const kind = se.n === 'Winter' ? (r() < .7 ? 'spruce' : 'birch') : se.n === 'Spring' ? (r() < .75 ? 'birch' : 'spruce') : (r() < .55 ? 'birch' : 'spruce');
      svg += tree(kind, xx, yy, 1.05 + r() * .7, r, se);
    }
    for (let t = 0; t < (se.n === 'Winter' ? 26 : 12); t++) {
      const fx = r() * W, fy = y0 + r() * (y1 - y0);
      if (se.n === 'Winter') svg += `<circle cx="${fx}" cy="${fy}" r="${1 + r() * 1.6}" fill="#FFFFFF" opacity=".95"/>`;
      else if (se.n === 'Autumn') svg += `<ellipse cx="${fx}" cy="${fy}" rx="3" ry="1.6" fill="${r() < .5 ? '#D9782C' : '#C8402E'}" transform="rotate(${r() * 180} ${fx} ${fy})" opacity=".8"/>`;
      else svg += `<g fill="${se.flower}" opacity=".9"><circle cx="${fx}" cy="${fy}" r="1.6"/><circle cx="${fx + 3}" cy="${fy + 1}" r="1.3"/><circle cx="${fx + 1}" cy="${fy - 2.5}" r="1.2"/></g>`;
    }
  });
  // footprints between stones
  for (let i = 0; i + 1 < pts.length; i++) svg += prints(SEASONS[pts[i].se].print, pts[i].x, pts[i].y + 20, pts[i + 1].x, pts[i + 1].y - 20);
  // stones and signs as accessible HTML on top
  const html = [];
  banners.forEach(b => { const Y = YEARS[b.yr] || {}, C = b.ch && (window.FWW_DATA.CHAPTERS || {})[b.ch];
    html.push(C ? `<div class="yearb" style="top:${b.y + 6}px"><b>Chapter ${b.ch}</b><span>${esc(C.fi)} · ${esc(C.en)}</span></div>`
      : b.extra ? `<div class="yearb" style="top:${b.y + 6}px"><b>Chapter ${Math.max(0, ...CH_UNITS.map(u => u.chapter || 0)) + 1} is coming soon</b><span>Until then: Year 1 extras, more practice</span></div>`
      : `<div class="yearb" style="top:${b.y + 6}px"><b>Year ${b.yr}</b><span>${esc(Y.place || '')} · ${esc(Y.level || '')}</span></div>`); });
  signs.forEach(g => {
    const s = g.s, sc = USTEPS.map((_, k) => scoreOf(s.u.id, k)).filter(x => x && x.t), avg = sc.length ? Math.round(sc.reduce((a, x) => a + x.best, 0) / sc.length * 100) : null;
    const status = s.done ? `Complete${avg !== null ? ` · ${avg}% average` : ''}` : s.out ? 'Tested out · open any time' : s.gate ? 'Locked · light the lanterns first' : !s.open ? 'Locked · finish the unit before' : s === curU ? `You're here · step ${s.d + 1} of ${USTEPS.length}` : `${s.d} of ${USTEPS.length} steps done`;
    html.push(`<div class="sign${s.open ? '' : ' locked'}" style="top:${g.y}px"><span class="sn">${s.done || s.out ? '✓' : s.i + 1}</span><span><b>${esc(s.u.title)}</b><small>${SEASONS[g.se].n} · ${status}</small></span></div>`);
  });
  pts.forEach(p => {
    const s = p.s, done = p.j < s.d || (s.out && !s.d), nowS = s === curU && p.j === s.d, avail = s.open && (p.j <= s.d || s.out || s.done);
    const right = (W - p.x) >= p.x;
    html.push(`<button class="stone${done ? ' done' : ''}${nowS ? ' now' : ''}${avail ? '' : ' locked'}" style="left:${p.x - 30}px;top:${p.y - 22}px" data-u="${s.u.id}" data-k="${p.j}" ${avail ? '' : 'disabled'} aria-label="${esc(s.u.title)}: ${esc(stepN(s.u, p.j))}${done ? ', done' : nowS ? ', start here' : ''}">${done ? '✓' : p.j + 1}</button>`);
    const sc = scoreOf(s.u.id, p.j), res = done && sc && sc.t ? `<em class="${sc.best >= .7 ? 'good' : 'meh'}">${sc.r}/${sc.t}</em>` : done && p.j <= 1 && !s.out ? '<em class="good">done</em>' : s.out && !done ? '' : '';
    html.push(`<span class="slabel${nowS ? ' now' : ''}${avail ? '' : ' locked'}" style="top:${p.y - 12}px;${right ? `left:${p.x + 36}px` : `right:${W - p.x + 36}px`}">${esc(stepN(s.u, p.j))}${nowS ? ' · start here' : ''}${res}</span>`);
  });
  ends.forEach(e => {
    const E = endOf(e.no), st = endLit(e.no), n = ['course', 'board', 'story'].filter(x => st[x]).length, nowE = now.end === e.no;
    html.push(`<button class="endc${st.course ? ' lit-c' : ''}${st.board ? ' lit-b' : ''}${st.story ? ' lit-s' : ''}${n === 3 ? ' all' : ''}${nowE ? ' now' : ''}${e.avail ? '' : ' locked'}" style="top:${e.y}px;height:${e.h}px" data-end="${e.no}" ${e.avail ? '' : 'disabled'}>${E.SCENE}<span><b>End of chapter ${e.no}</b><small>${E.card}</small><em>${!e.avail ? 'Finish the units first' : n === 3 ? 'All three lanterns are lit' : n ? `${n} of 3 lanterns lit` : nowE ? 'Light the lanterns · start here' : 'Light the lanterns'}</em></span></button>`);
  });
  f.style.height = H + 'px'; f.style.width = W + 'px';
  f.innerHTML = `<svg class="scene" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${svg}</svg>${html.join('')}`;
  f.onclick = e => { const c = e.target.closest('.endc'); if (c && !c.disabled) { openEnd(+c.dataset.end); return; } const b = e.target.closest('.stone'); if (!b || b.disabled) return; openStep(b.dataset.u, +b.dataset.k); };
  const el = f.querySelector('.stone.now,.endc.now'); if (el) setTimeout(() => el.scrollIntoView({block: 'center'}), 60);
}
const unitById = id => MERGED.find(x => x.id === id);
if (typeof location === 'undefined' || ['localhost', '127.0.0.1', ''].includes(location.hostname) || location.search.includes('test=1')) {
  window.__summaTest = {tables: () => ({verbs: VERB_TABLES, drills: Object.keys(DRILL_NAME)}), queue: () => L ? L.queue.map(i => (i.unit || "") + ":" + i.fi.slice(0, 22)) : [], markSeen: () => L.queue.forEach(i => seen.add(keyOf(i.fi))), openStep: (u, k) => openStep(u, k), pool: () => pool, ace: () => { if (!L) return; L.results = L.queue.slice(0, L.n).map(it => ({it, type: 'read', good: true})); L.i = L.n; nextInLesson(); }, prof: () => JSON.parse(JSON.stringify(profile)), merge: (a, b) => mergeProfiles(normProfile(a), normProfile(b)), normProfile: p => normProfile(p), clean, targetsOf, expandContractions, checkTranslation, unitState: () => unitState(MERGED), now: () => nowAt(unitState(MERGED)), setPath: p => { profile.path = p; }, strength: unitStrength, openEnd, end: no => { const E = endOf(no); return E && {W: E.C.WORDS, S: E.C.STORY, R: E.C.REPLY, D: E.DATA, U: E.C.UNITS}; }, unitWordList: id => unitWordList(unitById(id)), paginateWords, wordFormats, pickWordFormat, newPlacement, plQuestion, plAnswer, plFinish, vgap: fi => { const it = pool.find(x => x.fi === fi); return it ? verbGap(it) : null; }, newin: () => CH_UNITS.map(u => u.id + ': ' + newInUnit(u.id).map(x => x.fi + '=' + x.en).join('; ')), vcount: () => pool.filter(i => verbGap(i)).length, check: (fi, a) => { const it = pool.find(x => x.fi === fi); return it ? checkTranslation(it, a).good : null; }};
}
function saveScore(uid, k, right, total){ const p = P(); p.scores = p.scores || {}; p.scores[uid] = p.scores[uid] || {}; const old = p.scores[uid][k]; const pct = total ? right / total : 1; if (!old || pct >= old.best) p.scores[uid][k] = {best: pct, r: right, t: total, at: Date.now()}; else p.scores[uid][k] = {...old, at: Date.now()}; saveProfile(); }
const scoreOf = (uid, k) => profile.path && profile.path.scores && profile.path.scores[uid] && profile.path.scores[uid][k];
function finishStep(uid, k){ const p = P(); p.steps[uid] = Math.max(stepsDone(uid), k + 1); saveProfile(); }
let here = null;
function openStep(uid, k){
  here = {u: uid, k};
  const u = unitById(uid), st = USTEPS[k].k, target = u.topic ? {topic: u.topic, maxUnit: u.maxUnit} : {unit: u.id};
  if (st === 'learn') { ph = {view: 'learn', unit: uid}; renderPHome(); toTop(); return; }
  if (st === 'words') { ph = {view: 'words', unit: uid}; renderPHome(); toTop(); return; }
  const cfg = {guided: {n: 6, tiers: [1], explain: true, title: 'Guided practice'}, practice: {n: 8, tiers: [1, 2], title: 'Practice'}, check: {n: 8, tiers: [Math.min(2, userTier()), Math.max(2, userTier())], noHints: true, pass: .7, title: 'Checkpoint'}}[st];
  startLesson({kind: 'step', unit: uid, step: k, title: `${u.title}: ${cfg.title}`, target, n: cfg.n, tiers: cfg.tiers, explain: cfg.explain, noHints: cfg.noHints, pass: cfg.pass});
}
// Step 1 for vocabulary units (a picture grid of the words) and scenario units (the exchanges you'll practise)
function renderMeet(v, u){
  const scene = u.kind === 'scenario', pairs = scene ? pool.filter(i => i.unit === u.id && i.prompt) : [];
  const grid = scene ? `<div class="scene-list">${pairs.map(i => `<div class="sx"><div class="sq"><span class="fi" lang="fi">${esc(i.prompt.fi)}</span><small>${esc(i.prompt.en)}</small></div><div class="sa"><span class="fi" lang="fi">${esc(i.fi)}</span><small>${esc(i.en)}</small></div></div>`).join('')}</div>`
    : `<div class="pgrid">${u.vocab.map((w, k) => `<button class="pw" data-k="${k}"><span class="pp" aria-hidden="true">${esc(w.pic || '')}</span><b class="fi" lang="fi">${esc(w.fi)}</b><small>${esc(w.en)}</small></button>`).join('')}</div>`;
  v.innerHTML = `<p style="margin-top:0"><a href="#practise" id="pback" class="small">← Path</a></p><div class="card1 lesson" style="text-align:left"><div class="prog">Step 1 · ${esc(stepN(u, 0))}</div><h2 class="sec" style="margin-top:4px">${esc(u.title)}</h2>
    <p class="lead">${esc(u.intro)}</p>${tts ? `<p class="small muted" style="margin-top:0">Tap ${scene ? 'a line' : 'a word'} to hear it.</p>` : ''}${grid}${(() => { const xs = u.chapter ? newInUnit(u.id).filter(x => !(u.vocab || []).some(v => v.fi.toLowerCase() === x.fi)) : []; return xs.length ? `<h3 class="lh">Also in this unit</h3><div class="tchips">${xs.map(x => `<span class="tp"><b class="fi" lang="fi">${esc(x.fi)}</b>&nbsp;${esc(x.en)}</span>`).join('')}</div>` : ''; })()}
    <div class="row"><button class="btn pri" id="lok">Got it, next: ${esc(stepN(u, 1).toLowerCase())}</button></div></div>`;
  v.querySelectorAll('.pw').forEach(b => b.onclick = () => speak(u.vocab[+b.dataset.k].fi));
  v.querySelectorAll('.sx .fi').forEach(b => b.onclick = () => speak(b.textContent));
  $('pback').onclick = e => { e.preventDefault(); ph.view = 'path'; renderPHome(); };
  $('lok').onclick = () => { finishStep(u.id, 0); saveScore(u.id, 0, 0, 0); openStep(u.id, 1); };
}
function renderLearn(v){
  const uu = unitById(ph.unit);
  if (uu.kind === 'vocab' || uu.kind === 'scenario') return renderMeet(v, uu);
  const u = uu, L0 = LESSONS[u.id], cand = shuffle(pool.filter(i => matches(i, u.topic ? {topic: u.topic, maxUnit: u.maxUnit} : {unit: u.id}) && i.tier <= (u.topic ? 2 : 1)));
  // pick examples that actually use the key words, and list those words first
  const cw = u.topic ? catOf(u.topic).words : [], lem = it => new Set(it.words.flatMap(w => [(w.lemma || '').toLowerCase(), w.text.toLowerCase()]));
  const hits = it => { const L = lem(it); return cw.filter(w => L.has(w.fi.toLowerCase())).length; };
  const ex = cw.length ? cand.sort((a, b) => (hits(b) > 0) - (hits(a) > 0) || a.tier - b.tier || hits(b) - hits(a)).slice(0, 2) : cand.slice(0, 2);
  const used = new Set(ex.flatMap(it => [...lem(it)]));
  const words = cw.filter(w => used.has(w.fi.toLowerCase())).concat(cw.filter(w => !used.has(w.fi.toLowerCase()))).slice(0, 8);
  LAST_EX = ex;
  v.innerHTML = `<p style="margin-top:0"><a href="#practise" id="pback" class="small">← Path</a></p><div class="card1 lesson" style="text-align:left"><div class="prog">Step 1 · Learn the rule</div><h2 class="sec" style="margin-top:4px">${esc(u.title)}</h2>
    ${L0 ? `<p class="lead">${esc(enV(L0.what))}</p>
      <div class="ltable"><table><thead><tr>${L0.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${L0.rows.map(r => `<tr>${r.map((c, i) => `<td class="${i ? 'fi' : ''}">${esc(enV(c))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <h3 class="lh">How it works</h3><ul class="ticks">${L0.when.map(w => `<li>${esc(enV(w))}</li>`).join('')}</ul>
      <div class="trap"><b>Watch out</b><span>${esc(enV(L0.trap))}</span></div>`
    : `<p class="lead">${esc(u.intro)}</p><h3 class="lh">Key words</h3><div class="tchips">${words.map(w => `<span class="tp${used.has(w.fi.toLowerCase()) ? ' inex' : ''}"><b class="fi">${esc(w.fi)}</b>&nbsp;${esc(w.en)}</span>`).join('')}</div>`}
    ${(() => { const xs = u.chapter ? newInUnit(u.id) : []; return xs.length ? `<h3 class="lh">New words in this unit</h3><div class="tchips">${xs.map(x => `<span class="tp"><b class="fi" lang="fi">${esc(x.fi)}</b>&nbsp;${esc(x.en)}</span>`).join('')}</div>` : ''; })()}
    ${ex.length ? `<h3 class="lh">In real sentences</h3><p class="small muted" style="margin-top:0">Tap the pencil notes for each rule.</p>` : ''}${ex.map((_, i) => `<div id="lx${i}" style="margin:10px 0"></div>`).join('')}
    <div class="row"><button class="btn pri" id="lok">Got it, next: new words</button></div></div>`;
  forceExplain = true; ex.forEach((it, i) => { Breakdown($('lx' + i)).render(it); }); forceExplain = false;
  $('pback').onclick = e => { e.preventDefault(); ph.view = 'path'; renderPHome(); };
  $('lok').onclick = () => { finishStep(u.id, 0); saveScore(u.id, 0, 0, 0); openStep(u.id, 1); };
}
// sentence-initial capitals (Pidän) shouldn't carry into word lists; names (Helsingissä) keep theirs
function lowerUnlessName(w){ const l = w.lemma || w.text; return l[0] !== l[0].toLowerCase() ? w.text : w.text.toLowerCase(); }
// New words are taught in dictionary form (Kanada, not Kanadassa), with the sentence form shown underneath.
let LEMMA_EN = null, LAST_EX = [];
let LAST_TYPE = (() => { try { return JSON.parse(localStorage.getItem('fww-lasttype') || '{}'); } catch (e) { return {}; } })();
let LAST_WFORM = (() => { try { return JSON.parse(localStorage.getItem('fww-lastwform') || '{}'); } catch (e) { return {}; } })();
function lemmaEn(){
  if (LEMMA_EN) return LEMMA_EN; LEMMA_EN = {};
  pool.forEach(it => (it.words || []).forEach(w => { const l = (w.lemma || '').toLowerCase(); if (l && w.text === w.lemma && !LEMMA_EN[l] && w.gloss) LEMMA_EN[l] = w.gloss.replace(/^(a|an|the) /i, ''); }));
  return LEMMA_EN;
}
function rootGloss(w){
  const l = (w.lemma || w.text).toLowerCase();
  const raw = w.lemma || w.text;
  if (typeof LEMMA_EN_FIX !== 'undefined' && raw[0] === raw[0].toLowerCase() && LEMMA_EN_FIX[l]) return LEMMA_EN_FIX[l];
  const known = lemmaEn()[l]; if (known) return known;
  let g = (w.gloss || '').replace(/\s*\((from|to|of|in|on|at|some)\)/gi, '').trim();
  const verb = w.parts.some(p => p.note && p.note.id === 'verb-person');
  if (verb) { g = g.replace(/^(I|you|he\s*\/\s*she|he|she|it|we|they|you all)\s+(don't\s+|do not\s+)?/i, '').replace(/^(am|is|are)$/i, 'be'); g = g.replace(/^(\w+?)(e?s)\b/, (m, a, b) => /(ss|sh|ch|x|o)es$/.test(m) ? m.slice(0, -2) : /ies$/.test(m) ? m.slice(0, -3) + 'y' : /[^s]s$/.test(m) ? m.slice(0, -1) : m); return 'to ' + g; }
  g = g.replace(/^(in|into|to|from|out of|at|on|onto|off|of|by|with|some|for|as)\s+/i, '').replace(/^(the|a|an|my|your|our|their|his|her)\s+/i, '').replace(/'s\b/, '');
  return g || w.gloss;
}
// Words each chapter unit uses before any earlier unit has taught them (same rule as tools/untaught.js).
// They're added to that unit's word step, so nothing turns up in a sentence before you've met it.
let NEW_IN = null;
function newInUnit(id){
  if (!NEW_IN) { NEW_IN = {}; const seenL = new Set();
    for (const u of CH_UNITS) {
      (u.vocab || []).forEach(v => seenL.add(v.fi.toLowerCase()));
      const fresh = [];
      for (const it of pool.filter(i => i.unit === u.id)) for (const w of it.words || []) {
        const raw = w.lemma || w.text, l = raw.toLowerCase();
        if (raw[0] !== raw[0].toLowerCase() || seenL.has(l) || fresh.some(f => f.fi === l)) continue;
        fresh.push({fi: l, en: rootGloss(w), seen: lowerUnlessName(w), seenEn: w.gloss, lemma: l});
      }
      pool.filter(i => i.unit === u.id).forEach(it => (it.words || []).forEach(w => seenL.add((w.lemma || w.text).toLowerCase())));
      NEW_IN[u.id] = fresh;
    } }
  return NEW_IN[id] || [];
}
function unitWordList(u){
  if (u.chapter && !u.vocab) { const nw = newInUnit(u.id); if (nw.length) return nw; }
  if (u.vocab) { const vs = u.vocab.map(w => ({fi: w.fi, en: w.en, pic: w.pic, group: w.group, lemma: w.fi})), extra = u.chapter ? newInUnit(u.id).filter(x => !vs.some(v => v.fi.toLowerCase() === x.fi)) : []; return shuffle(vs.filter(w => (profile.vocab[w.fi] ?? 0) < 1)).concat(shuffle(vs.filter(w => (profile.vocab[w.fi] ?? 0) >= 1))).concat(extra); }
  if (u.topic) { const c = catOf(u.topic); return shuffle(c.words.filter(w => (profile.vocab[w.fi] ?? 0) < 2)).concat(shuffle(c.words)).filter((w, i, a) => a.findIndex(x => x.fi === w.fi) === i).slice(0, 5).map(w => ({fi: w.fi, en: w.en, lemma: w.fi})); }
  const ws = [];
  const exs = LAST_EX.filter(i => i.unit === u.id);
  exs.concat(shuffle(pool.filter(i => i.unit === u.id && i.tier <= 2 && !exs.includes(i)))).forEach(it => it.words.forEach(w => {
    if (!w.parts.some(p => p.note)) return;
    const lem = w.lemma || w.text, root = lem[0] !== lem[0].toLowerCase() ? lem : lem.toLowerCase();
    if (ws.some(x => x.fi.toLowerCase() === root.toLowerCase())) return;
    ws.push({fi: root, en: rootGloss(w), seen: lowerUnlessName(w), seenEn: w.gloss, lemma: root});
  }));
  return ws.slice(0, 5);  // words from the examples you just saw come first
}
function paginateWords(ws){
  if (ws.length <= 9) return [ws];
  const pages = Math.ceil(ws.length / 7), size = Math.ceil(ws.length / pages), out = [];
  for (let i = 0; i < ws.length; i += size) out.push(ws.slice(i, i + size));
  return out;
}
function wordFormats(u, ws){
  const fmts = ['quiz'];
  if (ws.length >= 2) fmts.push('match');
  if (u && u.groups) {
    const gs = Object.keys(u.groups);
    if (gs.length >= 2 && gs.filter(g => ws.some(w => w.group === g)).length >= 2) fmts.push('sort');
  }
  const picN = ws.filter(w => w.pic).length;
  if (picN >= 4 && picN * 2 > ws.length) fmts.push('picdrop');
  return fmts;
}
function pickWordFormat(u, ws, last){
  const avail = wordFormats(u, ws);
  const cands = avail.filter(f => f !== last);
  const pickFrom = cands.length ? cands : avail;
  return pickFrom[Math.floor(Math.random() * pickFrom.length)];
}
function chunksOf(arr, max){
  const out = [];
  for (let i = 0; i < arr.length; i += max) out.push(arr.slice(i, i + max));
  return out;
}
function renderUnitWords(v){
  const ep = navEpoch, u = unitById(ph.unit), ws = unitWordList(u);
  if (!ws.length) { finishStep(u.id, 1); ph = {view: 'path', unit: null}; renderPHome(); return; }
  const fmt = pickWordFormat(u, ws, LAST_WFORM[u.id]);
  LAST_WFORM[u.id] = fmt;
  try { localStorage.setItem('fww-lastwform', JSON.stringify(LAST_WFORM)); } catch (e) {}
  // Keep sortable words together when Sort is active so each round has clear group items
  const ordered = fmt === 'sort' && u.groups
    ? ws.filter(w => w.group && u.groups[w.group]).concat(ws.filter(w => !w.group || !u.groups[w.group]))
    : ws;
  const pages = paginateWords(ordered);
  let pi = 0, i = 0, phase = 'learn', score = 0, total = 0;
  const markKnown = w => { if (u.vocab) profile.vocab[w.fi] = Math.max(1, profile.vocab[w.fi] || 0); };
  const wireBack = () => { const pb = $('pback'); if (pb) pb.onclick = e => { e.preventDefault(); drillNow = ''; ph = {view: 'path', unit: null}; renderPHome(); }; };
  const nextPage = () => { pi++; if (pi < pages.length) { phase = 'learn'; i = 0; } else phase = 'done'; draw(); };

  const drawMatch = (words, partTag, onDone) => {
    const rounds = chunksOf(words, 5); let ri = 0;
    const runRound = () => {
      if (navEpoch !== ep) return;
      const rws = rounds[ri], rightOrder = shuffle(rws);
      const rTag = rounds.length > 1 ? ` · Round ${ri + 1} of ${rounds.length}` : '';
      let selL = null, selR = null, locked = false, matched = 0;
      const missed = new Set();
      v.innerHTML = `<p style="margin-top:0"><a href="#practise" id="pback" class="small">← Learning path</a></p><div class="card1"><div class="prog">Match the pairs${partTag}${rTag}</div><div class="small muted" style="margin-top:6px">Tap a Finnish word and its English meaning.</div>
        <div class="mpairs"><div class="mcol">${rws.map((w, k) => `<button class="mtile fi" data-side="l" data-k="${k}">${esc(w.fi)}</button>`).join('')}</div>
        <div class="mcol">${rightOrder.map((w, k) => `<button class="mtile" data-side="r" data-k="${k}">${esc(w.en)}</button>`).join('')}</div></div></div>`;
      wireBack();
      const checkPair = () => {
        if (selL === null || selR === null) return;
        const lw = rws[selL], rw = rightOrder[selR];
        const lb = v.querySelector(`[data-side="l"][data-k="${selL}"]`), rb = v.querySelector(`[data-side="r"][data-k="${selR}"]`);
        lb.classList.remove('on'); rb.classList.remove('on');
        if (lw.fi === rw.fi) {
          lb.classList.add('ok', 'done'); rb.classList.add('ok', 'done'); lb.disabled = true; rb.disabled = true;
          if (!missed.has(lw.fi)) { score++; markKnown(lw); }
          if (hearFirst()) speak(lw.fi);
          selL = null; selR = null; matched++;
          if (matched === rws.length) {
            total += rws.length;
            setTimeout(() => { if (navEpoch !== ep) return; ri++; ri < rounds.length ? runRound() : onDone(); }, 450);
          }
        } else {
          locked = true; missed.add(lw.fi); missed.add(rw.fi);
          lb.classList.add('bad'); rb.classList.add('bad');
          selL = null; selR = null;
          setTimeout(() => { if (navEpoch !== ep) return; lb.classList.remove('bad'); rb.classList.remove('bad'); locked = false; }, 450);
        }
      };
      v.querySelector('.mpairs').onclick = e => {
        if (locked) return;
        const b = e.target.closest('.mtile'); if (!b || b.disabled) return;
        const side = b.dataset.side, k = +b.dataset.k;
        v.querySelectorAll(`[data-side="${side}"].on`).forEach(x => x.classList.remove('on'));
        if (side === 'l') { selL = selL === k ? null : k; if (selL !== null) b.classList.add('on'); }
        else { selR = selR === k ? null : k; if (selR !== null) b.classList.add('on'); }
        checkPair();
      };
    };
    runRound();
  };

  const drawSort = (words, partTag, onDone) => {
    const gs = Object.entries(u.groups), rounds = chunksOf(words, 6); let ri = 0;
    const hintText = u.groupHint || 'Try another group.';
    const runRound = () => {
      if (navEpoch !== ep) return;
      const rws = shuffle(rounds[ri]);
      const rTag = rounds.length > 1 ? ` · Round ${ri + 1} of ${rounds.length}` : '';
      let sel = null, doneN = 0;
      const missed = new Set();
      v.innerHTML = `<p style="margin-top:0"><a href="#practise" id="pback" class="small">← Learning path</a></p><div class="card1"><div class="prog">Sort into groups${partTag}${rTag}</div><div class="small muted" style="margin-top:6px">Tap a word, then tap its group.</div>
        <div class="scols">${gs.map(([k, lbl]) => `<div class="scol" role="button" tabindex="0" data-g="${esc(k)}"><b>${esc(lbl)}</b><div class="sitems"></div></div>`).join('')}</div>
        <div class="shint" id="shint"></div>
        <div class="stray">${rws.map((w, k) => `<button class="stile fi" draggable="true" data-k="${k}">${esc(w.fi)}</button>`).join('')}</div></div>`;
      wireBack();
      const place = (k, g) => {
        const w = rws[k], tb = v.querySelector(`.stile[data-k="${k}"]`), col = v.querySelector(`.scol[data-g="${g}"]`);
        if (!tb || tb.hidden || !col) return;
        tb.classList.remove('on'); sel = null;
        if (w.group === g) {
          $('shint').textContent = '';
          tb.hidden = true;
          col.querySelector('.sitems').insertAdjacentHTML('beforeend', `<span class="spil">${esc(w.fi)}</span>`);
          if (!missed.has(w.fi)) { score++; markKnown(w); }
          if (hearFirst()) speak(w.fi);
          doneN++;
          if (doneN === rws.length) {
            total += rws.length;
            setTimeout(() => { if (navEpoch !== ep) return; ri++; ri < rounds.length ? runRound() : onDone(); }, 450);
          }
        } else {
          missed.add(w.fi);
          tb.classList.add('bad');
          $('shint').textContent = hintText;
          setTimeout(() => { if (navEpoch !== ep) return; tb.classList.remove('bad'); }, 450);
        }
      };
      v.querySelector('.stray').onclick = e => {
        const b = e.target.closest('.stile'); if (!b || b.hidden) return;
        const k = +b.dataset.k;
        v.querySelectorAll('.stile.on').forEach(x => x.classList.remove('on'));
        sel = sel === k ? null : k;
        if (sel !== null) b.classList.add('on');
      };
      v.querySelectorAll('.stile').forEach(b => {
        b.addEventListener('dragstart', e => { sel = +b.dataset.k; e.dataTransfer.setData('text/plain', b.dataset.k); });
      });
      v.querySelectorAll('.scol').forEach(col => {
        col.onclick = () => { if (sel !== null) place(sel, col.dataset.g); };
        col.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && sel !== null) { e.preventDefault(); place(sel, col.dataset.g); } };
        col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('over'); });
        col.addEventListener('dragleave', () => col.classList.remove('over'));
        col.addEventListener('drop', e => { e.preventDefault(); col.classList.remove('over'); const k = +(e.dataTransfer.getData('text/plain') || sel); if (Number.isInteger(k)) place(k, col.dataset.g); });
      });
    };
    runRound();
  };

  const drawPicDrop = (words, partTag, onDone) => {
    const size = words.length === 6 ? 6 : 5, rounds = chunksOf(words, size); let ri = 0;
    const runRound = () => {
      if (navEpoch !== ep) return;
      const rws = rounds[ri], tileOrder = shuffle(rws);
      const rTag = rounds.length > 1 ? ` · Round ${ri + 1} of ${rounds.length}` : '';
      let selW = null, selP = null, locked = false, doneN = 0;
      const missed = new Set();
      v.innerHTML = `<p style="margin-top:0"><a href="#practise" id="pback" class="small">← Learning path</a></p><div class="card1"><div class="prog">Match to the picture${partTag}${rTag}</div><div class="small muted" style="margin-top:6px">Tap a word, then tap its picture.</div>
        <div class="pdrop-grid">${rws.map((w, k) => `<button class="pdrop" data-p="${k}"><span class="pp" aria-hidden="true">${esc(w.pic)}</span><small>${esc(w.en)}</small></button>`).join('')}</div>
        <div class="stray">${tileOrder.map((w, k) => `<button class="stile fi" draggable="true" data-w="${k}">${esc(w.fi)}</button>`).join('')}</div></div>`;
      wireBack();
      const attempt = (wk, pk) => {
        const w = tileOrder[wk], pw = rws[pk];
        const wb = v.querySelector(`.stile[data-w="${wk}"]`), pb = v.querySelector(`.pdrop[data-p="${pk}"]`);
        if (!wb || wb.hidden || !pb || pb.disabled) return;
        wb.classList.remove('on'); pb.classList.remove('on');
        selW = null; selP = null;
        if (w.fi === pw.fi) {
          wb.hidden = true; pb.disabled = true; pb.classList.add('ok');
          pb.innerHTML = `<span class="pp" aria-hidden="true">${esc(pw.pic)}</span><span class="pm">${esc(pw.fi)}</span><small>${esc(pw.en)}</small>`;
          if (!missed.has(w.fi)) { score++; markKnown(w); }
          if (hearFirst()) speak(w.fi);
          doneN++;
          if (doneN === rws.length) {
            total += rws.length;
            setTimeout(() => { if (navEpoch !== ep) return; ri++; ri < rounds.length ? runRound() : onDone(); }, 450);
          }
        } else {
          locked = true; missed.add(w.fi); missed.add(pw.fi);
          wb.classList.add('bad'); pb.classList.add('bad');
          setTimeout(() => { if (navEpoch !== ep) return; wb.classList.remove('bad'); pb.classList.remove('bad'); locked = false; }, 450);
        }
      };
      v.querySelector('.stray').onclick = e => {
        if (locked) return;
        const b = e.target.closest('.stile'); if (!b || b.hidden) return;
        const k = +b.dataset.w;
        v.querySelectorAll('.stile.on').forEach(x => x.classList.remove('on'));
        selW = selW === k ? null : k;
        if (selW !== null) b.classList.add('on');
        if (selW !== null && selP !== null) attempt(selW, selP);
      };
      v.querySelector('.pdrop-grid').onclick = e => {
        if (locked) return;
        const b = e.target.closest('.pdrop'); if (!b || b.disabled) return;
        const k = +b.dataset.p;
        v.querySelectorAll('.pdrop.on').forEach(x => x.classList.remove('on'));
        selP = selP === k ? null : k;
        if (selP !== null) b.classList.add('on');
        if (selW !== null && selP !== null) attempt(selW, selP);
      };
      v.querySelectorAll('.stile').forEach(b => {
        b.addEventListener('dragstart', e => { selW = +b.dataset.w; e.dataTransfer.setData('text/plain', b.dataset.w); });
      });
      v.querySelectorAll('.pdrop').forEach(pb => {
        pb.addEventListener('dragover', e => { if (!pb.disabled) { e.preventDefault(); pb.classList.add('over'); } });
        pb.addEventListener('dragleave', () => pb.classList.remove('over'));
        pb.addEventListener('drop', e => { e.preventDefault(); pb.classList.remove('over'); const wk = +(e.dataTransfer.getData('text/plain') || selW); if (Number.isInteger(wk)) attempt(wk, +pb.dataset.p); });
      });
    };
    runRound();
  };

  const draw = () => {
    if (navEpoch !== ep) return;
    const page = pages[pi], partTag = pages.length > 1 ? ` · Part ${pi + 1} of ${pages.length}` : '';
    if (phase === 'learn') {
      drillNow = '';
      const w = page[i];
      v.innerHTML = `<p style="margin-top:0"><a href="#practise" id="pback" class="small">← Learning path</a></p><div class="card1"><div class="prog">Step 2 · ${esc(stepN(u, 1))}${partTag} · ${i + 1} of ${page.length}</div>${w.pic ? `<div class="wpic" aria-hidden="true">${esc(w.pic)}</div>` : ''}<div class="w">${esc(w.fi)}</div>
        <div class="en" style="margin-top:10px;font-size:20px;color:var(--ink)">${esc(w.en)}</div>${w.seen && w.seen.toLowerCase() !== w.fi.toLowerCase() ? `<div class="small muted" style="margin-top:8px">In this unit you'll see it as <b class="fi">${esc(w.seen)}</b> (${esc(w.seenEn)})</div>` : ''}<div class="row" style="justify-content:center">${tts ? '<button class="btn" id="wsay">▶ Listen</button>' : ''}<button class="btn pri" id="wnext">${i + 1 < page.length ? 'Next word' : 'Practise these'}</button></div></div>`;
      if ($('wsay')) $('wsay').onclick = () => speak(w.fi);
      $('wnext').onclick = () => { i++; if (i >= page.length) { phase = 'practice'; i = 0; } draw(); };
      wireBack();
    } else if (phase === 'practice') {
      let pageFmt = fmt, rws = page;
      if (pageFmt === 'sort') {
        const gw = page.filter(w => w.group && u.groups && u.groups[w.group]);
        if (gw.length >= 2) rws = gw; else pageFmt = 'match';
      } else if (pageFmt === 'picdrop') {
        const pw = page.filter(w => w.pic);
        if (pw.length >= 2) rws = pw; else pageFmt = 'match';
      }
      drillNow = 'words: ' + pageFmt;
      if (pageFmt === 'match') { drawMatch(rws, partTag, nextPage); return; }
      if (pageFmt === 'sort') { drawSort(rws, partTag, nextPage); return; }
      if (pageFmt === 'picdrop') { drawPicDrop(rws, partTag, nextPage); return; }
      // existing four-choice quiz
      if (i < rws.length) {
        const w = rws[i], byPic = !!(w.pic && i % 2), key = byPic ? 'fi' : 'en', ans = w[key];
        const dpool = rws.length >= 4 ? rws : ws;
        const others = shuffle(dpool.filter(x => x !== w && x[key] !== ans)).slice(0, 3).map(x => x[key]), opts = shuffle([ans, ...others]);
        v.innerHTML = `<p style="margin-top:0"><a href="#practise" id="pback" class="small">← Learning path</a></p><div class="card1"><div class="prog">Quick check${partTag} · ${i + 1} of ${rws.length}</div><div class="small muted" style="margin-top:8px">${byPic ? 'Which word is this?' : 'What does this mean?'}</div>${byPic ? `<div class="wpic" aria-hidden="true">${esc(w.pic)}</div><div class="small muted">${esc(w.en)}</div>` : `${w.pic ? `<div class="wpic sm" aria-hidden="true">${esc(w.pic)}</div>` : ''}<div class="w">${esc(w.fi)}</div>`}<div class="choices" style="margin-top:14px">${opts.map(o => `<button class="choice qopt${byPic ? ' fi' : ''}" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>`;
        wireBack();
        v.querySelector('.choices').onclick = e => { const b = e.target.closest('.choice'); if (!b || v.querySelector('.choice.ok')) return; const r = b.dataset.o === ans; total++; if (r) { score++; markKnown(w); } v.querySelectorAll('.choice').forEach(c => { if (c.dataset.o === ans) c.classList.add('ok'); else if (c === b) c.classList.add('no'); }); if (byPic && hearFirst()) speak(w.fi); setTimeout(() => { if (navEpoch !== ep) return; i++; if (i >= rws.length) nextPage(); else draw(); }, r ? 600 : 1300); };
      } else nextPage();
    } else {
      drillNow = '';
      const denom = total || ws.length;
      finishStep(u.id, 1); saveScore(u.id, 1, score, denom);
      v.innerHTML = `<div class="card1"><div class="prog">New words</div><div class="w">${score} / ${denom}</div><p class="muted">${score === denom ? 'All of them. Nice.' : 'You\'ll see these again in the practice that follows.'}</p><div class="row" style="justify-content:center"><button class="btn pri" id="wgo">Continue to guided practice</button><button class="btn" id="wpath">Back to the path</button></div></div>`;
      $('wgo').onclick = () => openStep(u.id, 2);
      $('wpath').onclick = () => { ph = {view: 'path', unit: null}; renderPHome(); };
    }
  };
  draw();
}

/* ---------- drills: short rounds that need no new sentences ---------- */
const NUM1 = ['nolla', 'yksi', 'kaksi', 'kolme', 'neljä', 'viisi', 'kuusi', 'seitsemän', 'kahdeksan', 'yhdeksän', 'kymmenen'];
function numFi(n){
  if (n <= 10) return NUM1[n];
  if (n < 20) return NUM1[n - 10] + 'toista';
  if (n < 100) { const t = Math.floor(n / 10), o = n % 10; return NUM1[t] + 'kymmentä' + (o ? NUM1[o] : ''); }
  if (n === 100) return 'sata';
  if (n < 200) return 'sata' + numFi(n - 100);
  if (n < 1000) { const h = Math.floor(n / 100), r = n % 100; return NUM1[h] + 'sataa' + (r ? numFi(r) : ''); }
  return String(n);
}
const HARM_WORDS = ['talo', 'kylä', 'koulu', 'päivä', 'ilta', 'yö', 'sauna', 'metsä', 'järvi', 'tie', 'kirja', 'kynä', 'pöytä', 'tuoli', 'auto', 'bussi', 'kahvila', 'ravintola', 'keittiö', 'olohuone', 'Helsinki', 'Espoo', 'Tampere', 'Turku', 'Jyväskylä', 'Lahti', 'Kemi', 'Hyvinkää', 'Oulu', 'Pori'];
const HARM_VERBS = ['asut', 'olet', 'puhut', 'menet', 'syöt', 'tiedät', 'haluat', 'tulet', 'nukut', 'käyt'];
const HARM_END = [['ssa', 'ssä', 'in'], ['sta', 'stä', 'from'], ['lla', 'llä', 'at / on'], ['lta', 'ltä', 'from (off)']];
const SOUND_PAIRS = [['tuli', 'fire', 'tuuli', 'wind'], ['sika', 'pig', 'siika', 'whitefish'], ['muta', 'mud', 'muuta', 'other'], ['vapa', 'fishing rod', 'vapaa', 'free'], ['mato', 'worm', 'matto', 'rug'], ['kuka', 'who', 'kukka', 'flower'], ['tuki', 'support', 'tukki', 'log'], ['kansa', 'people, nation', 'kanssa', 'with']];
const VERB_TABLES = {tavata: ['tapaan', 'tapaat', 'tapaa', 'tapaamme', 'tapaatte', 'tapaavat'], levätä: ['lepään', 'lepäät', 'lepää', 'lepäämme', 'lepäätte', 'lepäävät'], pakata: ['pakkaan', 'pakkaat', 'pakkaa', 'pakkaamme', 'pakkaatte', 'pakkaavat'],
  kuunnella: ['kuuntelen', 'kuuntelet', 'kuuntelee', 'kuuntelemme', 'kuuntelette', 'kuuntelevat'], ajatella: ['ajattelen', 'ajattelet', 'ajattelee', 'ajattelemme', 'ajattelette', 'ajattelevat'], jutella: ['juttelen', 'juttelet', 'juttelee', 'juttelemme', 'juttelette', 'juttelevat'],
  olla: ['olen', 'olet', 'on', 'olemme', 'olette', 'ovat'], asua: ['asun', 'asut', 'asuu', 'asumme', 'asutte', 'asuvat'], puhua: ['puhun', 'puhut', 'puhuu', 'puhumme', 'puhutte', 'puhuvat'], pitää: ['pidän', 'pidät', 'pitää', 'pidämme', 'pidätte', 'pitävät'], rakastaa: ['rakastan', 'rakastat', 'rakastaa', 'rakastamme', 'rakastatte', 'rakastavat'], etsiä: ['etsin', 'etsit', 'etsii', 'etsimme', 'etsitte', 'etsivät'],
  nukkua: ['nukun', 'nukut', 'nukkuu', 'nukumme', 'nukutte', 'nukkuvat'],
  lukea: ['luen', 'luet', 'lukee', 'luemme', 'luette', 'lukevat'],
  syödä: ['syön', 'syöt', 'syö', 'syömme', 'syötte', 'syövät'],
  uida: ['uin', 'uit', 'ui', 'uimme', 'uitte', 'uivat'],
  tehdä: ['teen', 'teet', 'tekee', 'teemme', 'teette', 'tekevät'],
  nähdä: ['näen', 'näet', 'näkee', 'näemme', 'näette', 'näkevät'],
  kävellä: ['kävelen', 'kävelet', 'kävelee', 'kävelemme', 'kävelette', 'kävelevät'],
  nousta: ['nousen', 'nouset', 'nousee', 'nousemme', 'nousette', 'nousevat'],
  siivota: ['siivoan', 'siivoat', 'siivoaa', 'siivoamme', 'siivoatte', 'siivoavat'],
  pelata: ['pelaan', 'pelaat', 'pelaa', 'pelaamme', 'pelaatte', 'pelaavat'],
  tarvita: ['tarvitsen', 'tarvitset', 'tarvitsee', 'tarvitsemme', 'tarvitsette', 'tarvitsevat'],
  valita: ['valitsen', 'valitset', 'valitsee', 'valitsemme', 'valitsette', 'valitsevat'],
  haluta: ['haluan', 'haluat', 'haluaa', 'haluamme', 'haluatte', 'haluavat'],
  voida: ['voin', 'voit', 'voi', 'voimme', 'voitte', 'voivat'],
  osata: ['osaan', 'osaat', 'osaa', 'osaamme', 'osaatte', 'osaavat'],
  tykätä: ['tykkään', 'tykkäät', 'tykkää', 'tykkäämme', 'tykkäätte', 'tykkäävät']};
const PERSONS = ['minä', 'sinä', 'hän', 'me', 'te', 'he'];
const DRILL_NAME = {numbers: 'Numbers', harmony: 'Which ending?', sounds: 'Long or short?', verbtable: 'Verb table', wordend: 'Word + ending'};
function drillItems(u, o){
  if (!o || o.kind !== 'step' || ![2, 3].includes(o.step) || !u || !u.drills) return [];
  return u.drills.map(d => ({drill: d, unit: u.id, fi: '§' + d, tags: [], words: [], en: ''}));
}
let drillNow = '';
function showDrill(it){
  const ep = navEpoch;
  drillNow = DRILL_NAME[it.drill] || it.drill;
  const ex = $('ex'); if ($('out')) $('out').innerHTML = '';
  const u = unitById(it.unit) || {}, N = it.drill === 'verbtable' ? 1 : 5;
  let q = 0, right = 0;
  const finish = () => {
    if (navEpoch !== ep) return;
    const good = right >= Math.ceil(N * .8);
    if (L) L.results.push({it, type: 'drill', good});
    if (!$('out')) ex.insertAdjacentHTML('beforeend', '<div id="out" style="margin-top:12px"></div>');
    const last = L && L.i + 1 >= L.n;
    $('out').innerHTML = `<div class="rhead"><div class="res ${good ? 'ok' : 'no'}">${esc(DRILL_NAME[it.drill])}: ${right} of ${N} right.</div><button class="btn pri" id="nx">${last ? 'See results' : 'Next →'}</button></div>`;
    $('nx').onclick = () => { if (L) L.i++; nextInLesson(); $('v-practise').scrollIntoView({behavior: 'smooth', block: 'start'}); };
    if (L) lessonHeader();
  };
  const head = `<div class="exhead"><h3>${esc(DRILL_NAME[it.drill])}</h3><span class="small muted">${it.drill === 'verbtable' ? '' : `${q + 1} of ${N}`}</span></div>`;
  const choose = (prompt, opts, ans, after, say) => {
    const one = opts.some(o => String(o).length > 12);
    ex.innerHTML = `<div class="exhead"><h3>${esc(DRILL_NAME[it.drill])}</h3><span class="small muted">${q + 1} of ${N}</span></div>${prompt}<div class="choices${one ? ' one' : ''}" style="margin-top:12px">${opts.map(o => `<button class="choice qopt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div><div id="dnote" class="small muted" style="margin-top:8px"></div>`;
    if (say) ex.querySelectorAll('[data-hear]').forEach(b => b.onclick = () => speak(say, +b.dataset.hear)); wireNoListen();
    ex.querySelector('.choices').onclick = e => { const b = e.target.closest('.choice'); if (!b || ex.querySelector('.choice.ok')) return; const r = b.dataset.o === ans; if (r) right++;
      ex.querySelectorAll('.choice').forEach(c => { if (c.dataset.o === ans) c.classList.add('ok'); else if (c === b) c.classList.add('no'); }); $('dnote').textContent = after || '';
      setTimeout(() => { if (navEpoch !== ep) return; q++; q < N ? round() : finish(); }, r ? 900 : 2200); };
  };
  const typeIn = (prompt, ans, after, say) => {
    ex.innerHTML = `<div class="exhead"><h3>${esc(DRILL_NAME[it.drill])}</h3><span class="small muted">${q + 1} of ${N}</span></div>${prompt}<div class="row" style="margin-top:10px"><input id="din" class="fi" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1;font-size:20px;padding:10px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink)"><button class="btn pri" id="dgo">Check</button></div><div id="dnote" class="small" style="margin-top:8px"></div>`;
    if (say) ex.querySelectorAll('[data-hear]').forEach(b => b.onclick = () => speak(say, +b.dataset.hear)); wireNoListen();
    const go = () => { const v = $('din').value.trim().toLowerCase().replace(/\s+/g, ''); if (!v) return; const r = v === String(ans).toLowerCase(); if (r) right++;
      $('din').disabled = true; $('dgo').disabled = true; $('dnote').innerHTML = r ? `<span style="color:var(--ok)">Right: ${esc(ans)}</span>` : `<span style="color:var(--bad)">It's ${esc(ans)}</span>${after ? ` · ${esc(after)}` : ''}`;
      setTimeout(() => { if (navEpoch !== ep) return; q++; q < N ? round() : finish(); }, r ? 900 : 2400); };
    $('dgo').onclick = go; $('din').onkeydown = e => { if (e.key === 'Enter') go(); };
  };
  const hearBtns = tts ? `<div class="row"><button class="btn pri" data-hear="1">🔊 Play</button><button class="btn" data-hear=".7">▶ Slowly</button><button class="btn" data-nolisten="1">Can't listen now</button></div>` : '';
  const wireNoListen = () => ex.querySelectorAll('[data-nolisten]').forEach(b => b.onclick = () => { setNoListen(true); round(); });
  function round(){
    if (it.drill === 'numbers') {
      const max = u.numMax || 20, n = Math.floor(Math.random() * (max + 1)), w = numFi(n), mode = canListen() ? q % 3 : (q % 2) + 1;
      if (mode === 0) typeIn(`<p class="ask"><b>Listen.</b> Press Play, then type the number in digits.</p>${hearBtns}`, String(n), w, w);
      else if (mode === 1) { const opts = shuffle([n, ...shuffle([...Array(max + 1).keys()].filter(x => x !== n)).slice(0, 3)]).map(numFi); choose(`<p class="ask">Which word is this number?</p><div class="w">${n}</div>`, opts, w, '', null); }
      else typeIn(`<p class="ask">Write this number in digits.</p><div class="w fi">${esc(w)}</div>`, String(n), '', null);
    } else if (it.drill === 'harmony') {
      if (q === N - 1) { const v = HARM_VERBS[Math.floor(Math.random() * HARM_VERBS.length)], a = BACKV(v) ? 'ko' : 'kö';
        choose(`<p class="ask">Make it a question: which ending?</p><div class="w fi">${esc(v)} + ?</div>`, ['ko', 'kö'], a, `${v}${a}: ${BACKV(v) ? 'the word has a, o or u, so -ko' : 'no a, o or u, so -kö'}.`); }
      else { const w = HARM_WORDS[Math.floor(Math.random() * HARM_WORDS.length)], e = HARM_END[Math.floor(Math.random() * HARM_END.length)], a = BACKV(w) ? e[0] : e[1];
        choose(`<p class="ask">Which ending means <b>${esc(e[2])}</b> for this word?</p><div class="w fi">${esc(w)} + ?</div>`, [e[0], e[1]], a, BACKV(w) ? `${w} has a, o or u, so it takes -${e[0]}.` : `${w} has no a, o or u, so it takes -${e[1]}.`); }
    } else if (it.drill === 'sounds') {
      const p = SOUND_PAIRS[Math.floor(Math.random() * SOUND_PAIRS.length)], k = Math.random() < .5 ? 0 : 2, ans = p[k];
      if (!canListen()) return choose(`<p class="ask">One letter or two: which word means <b>${esc(p[k + 1])}</b>?</p>`, [p[0], p[2]], ans, `${p[0]} = ${p[1]}, ${p[2]} = ${p[3]}.`);
      choose(`<p class="ask"><b>Listen.</b> Press Play: which word do you hear?</p>${hearBtns}`, [p[0], p[2]], ans, `${p[0]} = ${p[1]}, ${p[2]} = ${p[3]}.`, ans);
    } else if (it.drill === 'verbtable') {
      const verbs = Object.keys(VERB_TABLES).filter(v => !u.verbs || u.verbs.includes(v));
      if (!verbs.length) { right = N; return finish(); }
      const verb = verbs[Math.floor(Math.random() * verbs.length)], forms = VERB_TABLES[verb];
      ex.innerHTML = `${head}<p class="ask">Fill in every person of <b class="fi">${esc(verb)}</b>.</p><div class="vtab">${PERSONS.map((p, k) => `<label><span class="fi">${p}</span><input data-k="${k}" class="fi" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`).join('')}</div><div class="row"><button class="btn pri" id="dgo">Check</button></div>`;
      $('dgo').onclick = () => { let all = 0; ex.querySelectorAll('.vtab input').forEach(inp => { const k = +inp.dataset.k, r = inp.value.trim().toLowerCase() === forms[k]; if (r) all++; inp.disabled = true; inp.classList.add(r ? 'good' : 'bad'); if (!r) inp.insertAdjacentHTML('afterend', `<small class="fix">${esc(forms[k])}</small>`); });
        $('dgo').disabled = true; right = all === 6 ? 1 : 0; finish(); };
    } else if (it.drill === 'wordend') {
      const cand = []; pool.filter(i => i.unit === u.id).forEach(i => i.words.forEach(w => { const last = w.parts[w.parts.length - 1]; if (last && last.note && /inessive|elative|illative|adessive|ablative|allative|partitive|genitive/.test(last.note.id) && w.lemma && w.lemma !== w.text.toLowerCase()) cand.push({lemma: w.lemma, end: last.t, ans: w.text.toLowerCase(), gloss: w.gloss}); }));
      if (!cand.length) { right = N; return finish(); }
      const c = cand[Math.floor(Math.random() * cand.length)];
      typeIn(`<p class="ask">Put the word and ending together. Watch for k, p, t changes.</p><div class="w fi">${esc(c.lemma)} + ${esc(c.end)}</div><div class="small muted">${esc(c.gloss)}</div>`, c.ans, '', null);
    }
  }
  round();
}

/* --- lesson flow --- */
function coveredUnits(){ const us = unitState(MERGED); return us.filter(s => s.open).map(s => s.u.id); }
function UNIT_ORDER_IDX(id){ const i = MERGED.findIndex(u => u.id === id); return i < 0 ? 999 : i; }
function buildQueue(o){
  const n = o.n || LESSON_LEN, T = userTier();
  let base = pool.filter(i => matches(i, o.target) && spokenOK(i, o.target));
  if (o.kind === 'today') { const cu = coveredUnits().concat(profile.classCh ? MERGED.filter(u => u.chapter && u.chapter <= profile.classCh).map(u => u.id) : []); base = pool.filter(i => (!i.unit || cu.includes(i.unit)) && spokenOK(i)); }
  const tiers = o.tiers || [Math.max(1, T - 1), T];
  let fit = base.filter(i => !i.tier || tiers.includes(i.tier));
  if (fit.length < n) fit = base.filter(i => !i.tier || i.tier <= Math.max(...tiers) + 1);
  if (fit.length < n) fit = base;
  let fresh = fit.filter(i => !seen.has(keyOf(i.fi))), rest = fit.filter(i => seen.has(keyOf(i.fi)));
  // sentences from your last lesson go to the back of the queue, so the next lesson doesn't repeat them
  let lastL = new Set(); try { lastL = new Set(JSON.parse(localStorage.getItem('fww-lastlesson') || '[]')); } catch (e) {}
  rest = shuffle(rest).sort((a, b) => lastL.has(keyOf(a.fi)) - lastL.has(keyOf(b.fi)));
  // a thin unit you've already been through: mix in unseen sentences from units you've already opened (up to a third)
  if (o.target && o.target.unit && !o.noHints && fresh.length < n) {
    const cu = coveredUnits(), here = UNIT_ORDER_IDX(o.target.unit);
    const rev = shuffle(pool.filter(i => i.unit && i.unit !== o.target.unit && cu.includes(i.unit) && UNIT_ORDER_IDX(i.unit) < here && (!i.tier || i.tier <= Math.max(...tiers)) && !seen.has(keyOf(i.fi)) && spokenOK(i))).slice(0, Math.min(Math.ceil(n / 3), n - fresh.length));
    fresh = fresh.concat(rev);
  }
  const byFam = {}, genCap = Math.max(2, Math.floor(n * .4)); let genN = 0; const q = [];
  for (const it of [...shuffle(fresh), ...rest]) { const f = it.family || it.fi; if ((byFam[f] || 0) >= 2) continue; if (it.gen && genN >= genCap) continue; byFam[f] = (byFam[f] || 0) + 1; if (it.gen) genN++; q.push(it); if (q.length >= n) break; }
  for (const it of shuffle(fit)) { if (q.length >= n) break; if (!q.includes(it)) q.push(it); }
  return q;
}
function startLesson(o){
  navEpoch++;
  const free = o.kind === 'free';
  L = {...o, n: free ? Infinity : (o.n || LESSON_LEN), i: 0, results: [], typeCount: {}, queue: free ? [] : buildQueue(o)};
  const dr = free ? [] : drillItems(unitById(o.unit), o);
  if (!free) try { localStorage.setItem('fww-lastlesson', JSON.stringify(L.queue.map(i => keyOf(i.fi)))); } catch (e) {}
  // drills land at random places (never first), so lessons don't follow the same pattern every time
  dr.forEach(d => L.queue.splice(1 + Math.floor(Math.random() * L.queue.length), 0, d)); if (dr.length && L.n !== Infinity) L.n += dr.length;
  if (!free && !L.queue.length) { $('phome').innerHTML = `<div class="res info">There aren't enough sentences for this yet.</div>` ; return; }
  if (!free) L.n = Math.min(L.n, L.queue.length);
  $('phome').hidden = true; $('plesson').hidden = false;
  $('modes').hidden = !free;
  $('ltitle').textContent = L.title;
  nextInLesson();
  toTop();
}
function toTop(){
  const a = document.activeElement; if (a && a.blur && a !== document.body) a.blur();
  // Inside the claude.ai viewer the page can sit in a frame that the host page scrolls, where window.scrollTo does
  // nothing. scrollIntoView also scrolls the frames around us, so use both.
  const go = () => { window.scrollTo(0, 0); if (document.scrollingElement) document.scrollingElement.scrollTop = 0; const h = document.querySelector('header.top'); if (h) h.scrollIntoView({block: 'start'}); };
  go(); requestAnimationFrame(go); setTimeout(go, 300);
}
function lessonHeader(){
  const n = L.n === Infinity ? null : L.n;
  $('lcount').textContent = n ? `${Math.min(L.i + 1, n)} of ${n}` : `${L.results.filter(r => r.good).length} right`;
  $('lbar').style.width = n ? `${L.i / n * 100}%` : '0%';
}
function nextInLesson(){
  if (L.i >= L.n) return summary();
  lessonHeader();
  let it;
  if (L.kind !== 'free') { it = L.queue[L.i]; if (it && it.drill) return showDrill(it); }
  else {
    let cands = pool.filter(i => spokenOK(i) && !seen.has(keyOf(i.fi)) && (mode === 'mixed' || ok(i, mode)) && (!i.tier || i.tier <= userTier() + 1));
    if (cands.length <= 3 && sample) generate(null);
    if (!cands.length) { seen.clear(); cands = pool.filter(i => mode === 'mixed' || ok(i, mode)); }
    it = cands[Math.floor(Math.random() * cands.length)];
  }
  seen.delete(keyOf(it.fi)); seen.add(keyOf(it.fi));
  try { const a = [...seen].slice(-400); seen = new Set(a); localStorage.setItem('fww-seen', JSON.stringify(a)); } catch (e) {}
  let type = (L.kind === 'free' && mode !== 'mixed') ? mode : null;
  // redoing a lesson: give each sentence a different exercise from last time
  const lastT = LAST_TYPE[keyOf(it.fi)];
  if (!type) { const ts = TYPES.map(t => t[0]).filter(t => ok(it, t)); const rnd = Object.fromEntries(ts.map(t => [t, Math.random()])); ts.sort((a, b) => ((a === lastT) - (b === lastT)) || ((a === L.prevType) - (b === L.prevType)) || (L.typeCount[a] || 0) - (L.typeCount[b] || 0) || rnd[a] - rnd[b]); type = ts[0]; }
  L.prevType = type;
  L.typeCount[type] = (L.typeCount[type] || 0) + 1;
  LAST_TYPE[keyOf(it.fi)] = type; try { const ks = Object.keys(LAST_TYPE); if (ks.length > 600) ks.slice(0, ks.length - 600).forEach(k => delete LAST_TYPE[k]); localStorage.setItem('fww-lasttype', JSON.stringify(LAST_TYPE)); } catch (e) {}
  forceExplain = !!L.explain;
  show(it, type);
  forceExplain = false;
}
function summary(){
  const r = L.results, scored = r.filter(x => x.good !== null), right = scored.filter(x => x.good).length, pct = scored.length ? right / scored.length : 1;
  const tagN = t => RULES[t] ? RULES[t].name.replace(/ \(.*\)$/, '') : t;
  const met = [...new Set(r.flatMap(x => x.it.tags || []))];
  const freq = {}; r.filter(x => x.good === false).forEach(x => (x.it.tags || []).forEach(t => { freq[t] = (freq[t] || 0) + 1; }));
  const review = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
  const answered = r.length >= Math.min(L.n, 3); const before = doneToday(); if (answered) recordLesson(); const reached = before < goal() && doneToday() >= goal();
  let passMsg = '', passed = true;
  if (L.kind === 'step') {
    if (answered) saveScore(L.unit, L.step, right, scored.length);
    passed = answered && (!L.pass || pct >= L.pass);
    if (passed) { finishStep(L.unit, L.step); passMsg = L.step === USTEPS.length - 1 ? 'Checkpoint passed. Unit complete!' : 'Step complete.'; }
    else passMsg = `You need ${Math.round(L.pass * 100)}% to pass the checkpoint. Have another go.`;
  }
  $('lbar').style.width = '100%'; $('lcount').textContent = 'Done';
  const nextK = L.kind === 'step' && passed && L.step + 1 < USTEPS.length ? L.step + 1 : null;
  let nextU = null;
  if (L.kind === 'step' && passed && nextK === null) { const ix = MERGED.findIndex(u => u.id === L.unit); nextU = ix >= 0 ? MERGED[ix + 1] || null : null; }
  const toEnd = nextU ? unitState(MERGED).find(s => s.u.id === nextU.id).gate : 0;
  $('ex').innerHTML = `<h3>${esc(L.title)}: done</h3><div class="big" style="white-space:normal;font-size:clamp(28px,8vw,44px)">${right} / ${scored.length}</div>
    ${passMsg ? `<div class="res ${passed ? 'ok' : 'info'}">${esc(passMsg)}</div>` : ''}
    ${reached ? `<div class="res ok">${FLAME} Daily goal reached. ${streak()}-day streak!</div>` : `<p class="small muted">Today: ${Math.min(doneToday(), goal())} of ${goal()} lesson${goal() > 1 ? 's' : ''} · streak ${streak()} day${streak() === 1 ? '' : 's'}</p>`}
    ${review.length ? `<div class="lab" style="margin-top:12px">Worth another look</div><div class="tchips">${review.map(t => `<span class="tp" style="border-color:var(--chg)">${esc(tagN(t))}</span>`).join('')}</div>` : ''}
    ${met.length ? `<details class="more" style="margin-top:12px"><summary>Rules you met (${met.length})</summary><div class="tchips">${met.map(t => `<span class="tp">${esc(tagN(t))}</span>`).join('')}</div></details>` : ''}
    <div class="row">${nextK !== null ? `<button class="btn pri" id="lnext">Next: ${esc(stepN(unitById(L.unit), nextK))}</button>` : toEnd ? `<button class="btn pri" id="lend">Finish chapter ${toEnd}: light the lanterns</button>` : nextU ? `<button class="btn pri" id="lunit">Next unit: ${esc(nextU.title)}</button>` : (L.kind === 'step' && passed) ? '' : `<button class="btn pri" id="lagain">${L.kind === 'step' ? 'Try again' : 'Another lesson like this'}</button>`}<button class="btn" id="lhome">Back to the path</button></div>`;
  const was = {...L};
  if ($('lnext')) $('lnext').onclick = () => openStep(was.unit, nextK);
  if ($('lend')) $('lend').onclick = () => { L = null; ph = {view: 'path', unit: null}; renderPHome(); openEnd(toEnd); };
  if ($('lunit')) $('lunit').onclick = () => { L = null; openStep(nextU.id, 0); };
  if ($('lagain')) $('lagain').onclick = () => { if (was.kind === 'step') { if (passed) { L = null; ph = {view: 'path'}; renderPHome(); } else openStep(was.unit, was.step); } else startLesson({kind: was.kind, title: was.title, target: was.target}); };
  $('lhome').onclick = () => { L = null; ph = {view: 'path'}; renderPHome(); };
}

/* --- generation (free practice only) --- */
async function generate(target){
  if (generating || !sample) return;
  generating = target || {};
  $('genstat').textContent = 'Writing new sentences…';
  const conf = Object.entries(profile.vocab).filter(([, v]) => v === 2).map(([k]) => k);
  const known = conf.length ? `Build sentences mostly from words the learner knows well: ${conf.slice(0,120).join(', ')}.` : `Use only very common beginner words.`;
  const used = pool.map(p => p.fi).slice(-30).join(' | ');
  const prompt = `You write beginner Finnish practice for an English-speaking adult (CEFR A1-A2). Write 5 short, natural, everyday Finnish sentences (3 to 7 words each) and analyse each one.
${known} Mix cases, verb person endings, consonant gradation and a -ko question. Standard written Finnish. Don't repeat these: ${used}.

${SCHEMA}

Each item also has: "topic": one of ${ORDER.join(', ')}; "alts": 2 wrong English translations that look plausible but change the meaning of ONE ending or person.

Return ONLY JSON: {"items": [ ...5 objects... ]}`;
  try {
    const r = await askJSON(prompt, 'complex');
    const items = (r && Array.isArray(r.items) ? r.items : []).map(x => { try { return clean(x); } catch (e) { return null; } }).filter(Boolean)
      .filter(x => !pool.some(p => keyOf(p.fi) === keyOf(x.fi))).map(bankApply).filter(x => !x.words.some(w => w.failed));
    items.forEach(it => { autoPick(it); autoBuild(it); learn(it); });
    pool.push(...items);
    $('genstat').textContent = '';
  } catch (e) { $('genstat').textContent = errMsg(e); }
  generating = null;
}
/* --- exercises --- */
function sentencePlain(it, blankWord){
  return it.words.map((w, i) => (i === blankWord ? '<span class="blank">&nbsp;</span>' : `<span class="tw" data-w="${i}">${esc(w.text)}</span>`) + esc(w.after || '')).join(' ') + esc(it.punct);
}
// "Can't listen now": listening exercises switch off until tomorrow
const today0 = () => new Date().toDateString();
const noListen = () => { try { return localStorage.getItem('fww-nolisten') === today0(); } catch (e) { return false; } };
const setNoListen = on => { try { on ? localStorage.setItem('fww-nolisten', today0()) : localStorage.removeItem('fww-nolisten'); } catch (e) {} };
const canListen = () => !!tts && !noListen();
const hearFirst = () => $('hear').checked && canListen();
const STOP = new Set(['i','you','he','she','it','we','they','me','him','her','us','them','the','a','an','of','is','am','are','was','be','do','does','some','my','your','his','its','our','their','this','that','very','with','and','degree','degrees','any','will','shall']);
const DIR = {to:['to','into','for','towards'], into:['to','into','for'], in:['in','inside','at'], from:['from','out','off'], at:['at','on','in'], on:['on','at','onto'], onto:['on','onto','to'], off:['off','from'], out:['out','from']};
const NUM_ONES = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'], NUM_TENS = ['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
// "20" counts as "twenty", and "25" as "twenty five"
const numWords = t => { if (!/^\d{1,3}$/.test(t) || +t > 100) return [t]; const n = +t; return n === 100 ? ['hundred'] : n < 20 ? [NUM_ONES[n]] : [NUM_TENS[Math.floor(n / 10)], ...(n % 10 ? [NUM_ONES[n % 10]] : [])]; };
async function sendAuto(item){
  item.at = Date.now();
  try { const u = await claude.use('user'); if (u) { item.by = await u.id(); item.owner = !!(await u.isOwner()); } } catch (e) {}
  try { if (fbcol) { await fbcol.doc('fb-' + item.at + '-' + Math.random().toString(36).slice(2, 6)).set(item); return; } } catch (e) {}
  try { const q = JSON.parse(localStorage.getItem('fww-feedback') || '[]'); q.push(item); localStorage.setItem('fww-feedback', JSON.stringify(q)); } catch (e) {}
}
function withTimeout(pr, ms){ return Promise.race([pr, new Promise((_, rej) => setTimeout(() => rej({timeout: true}), ms))]); }
// words that mean the same in everyday English. Each line is a group; any of them counts for any other.
const SAME_WORDS = `all whole entire|flat apartment|film movie|shop store|holiday vacation|autumn fall|mum mom mother|dad father|grandma grandmother granny|grandpa grandfather grandad
big large|small little|child kid|children kids|car automobile|home house|buy purchase|often frequently|quick fast|begin start|also too|toilet bathroom loo|rubbish trash garbage|queue line|cinema movies|biscuit cookie|sweets candy|pavement sidewalk|weekend weekends
speak talk|class course|because since as|finish end stop|finishes ends stops|yes yeah yep yup|sorry excuse pardon|tv television telly|football soccer|bike bicycle|ill sick|trousers pants|jumper sweater pullover|hoover vacuum|beautiful pretty|expensive pricey dear
immediately straight|everyone everybody|someone somebody|nobody none|happy glad cheerful|quite pretty rather fairly|paper newspaper|centre center|colour color|grey gray|favourite favorite|theatre theater|noise sound|reply answer|clean tidy|talkative chatty|journey trip|town city|yard garden|email mail|study learn|maybe perhaps|nearly almost|film films|phone telephone|photo picture|tea teas|nice lovely pleasant|fix repair mend|leave depart|bother disturb annoy|until till|like enjoy|only just|make prepare|may can could|ring buzz|outdoors outside|indoors inside|shut closed|native mother first|tongue language|cabin cottage|thin slim slender|search look|bright light|lively energetic|great wonderful|big older elder|little younger|cool chilly|oatmeal porridge|normally usually|cycle bike|what which
sofa couch|lift elevator|wide broad|ring call phone|calling ringing phoning|book reserve|booking reservation|quiet peaceful calm|anyone anybody|visit go|pharmacy drugstore chemist|comfortable comfy|completely totally|look seem check|slot turn|close shut|fridge refrigerator|rug carpet|cupboard closet cabinet wardrobe|metro subway underground|plane airplane aeroplane|tram streetcar|colleague coworker|boss manager|contract agreement|shopping groceries|tasty delicious|salty salted|guests visitors|present gift`;
const SYN = {};
SAME_WORDS.split(/[|\n]/).forEach(g => { const ws = g.trim().split(' '); ws.forEach(a => { SYN[a] = [...new Set([...(SYN[a] || []), ...ws.filter(b => b !== a)])]; }); });
// these only work one way: "lovely" or "so" is fine where the Finnish says nice or really, but not the other way round
const ALSO = {very: ['really'], so: ['really'], good: ['nice', 'well', 'fine'], nothing: ['anything'], outside: ['yard'], when: ['what', 'time'], magazine: ['paper'], have: ['take', 'eat', 'drink'], having: ['taking', 'eating', 'drinking'], biking: ['cycling', 'cycle'], leaving: ['going'], heading: ['going', 'leaving', 'leave'], off: ['leave'], country: ['nationality'], blowing: ['windy'], beanie: ['hat'], nice: ['good'], works: ['suits'], work: ['suit'], fine: ['suits', 'well', 'good'], with: ['has', 'have'], a: ['one'], an: ['one'], really: ['lot'], place: ['flat', 'home'], great: ['nice', 'good'], get: ['buy'], go: ['leave', 'travel'], goes: ['leaves'], going: ['leaving', 'leave'], many: ['lot'], much: ['lot'], cook: ['make', 'food'], cooks: ['makes', 'food'], cooking: ['making', 'make', 'food'], lovely: ['beautiful'], tasty: ['good'], use: ['take'], leave: ['go'], travel: ['go'], travelling: ['going'], asleep: ['sleeping'], sleeping: ['asleep'], hurry: ['busy'], busy: ['hurry'], seeing: ['meeting'], see: ['meet'], drive: ['take'], visiting: ['going']};
const synsOf = t => {
  const b = t.replace(/'s$/, ''), out = [...(SYN[b] || []), ...(ALSO[b] || [])];
  // begins → begin → start, and talking → talk → speak
  for (const st of [b.replace(/(?:es|s)$/, ''), b.replace(/s$/, ''), b.replace(/ing$/, ''), b.replace(/ing$/, 'e'), b.replace(/(.)\1ing$/, '$1'), b.replace(/ed$/, '')]) if (st !== b && SYN[st]) out.push(...SYN[st]);
  return out;
};
const CONTRACTIONS = [
  [/\bi'm\b/g, 'i am'],
  [/\b(you|we|they)'re\b/g, '$1 are'],
  [/\b(he|she|it|that|there|what|who|where)'s\b/g, '$1 is'],
  [/\b(i|you|we|they)'ve\b/g, '$1 have'],
  [/\b(i|you|he|she|it|we|they)'ll\b/g, '$1 will'],
  [/\b(i|you|he|she|it|we|they)'d\b/g, '$1 would'],
  [/\bcan't\b/g, 'can not'],
  [/\bcannot\b/g, 'can not'],
  [/\bwon't\b/g, 'will not'],
  [/\b(is|are|was|were|do|does|did|have|has|had|could|should|would)n't\b/g, '$1 not']
];
function expandContractions(text){
  let s = String(text || '').toLowerCase().replace(/[\u2018\u2019]/g, "'");
  for (const [r, t] of CONTRACTIONS) s = s.replace(r, t);
  return s;
}
// everyday phrases that mean the same thing, so "thanks very much" counts for "thank you very much" and "bye" for "goodbye"
const HOURS = ['twelve','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
// 4:30, 4.30 and "four thirty" become "half past four"; 8:45 becomes "quarter to nine"
function clockWords(h, m){
  h = +h; m = +m; if (h > 12) h -= 12; if (h > 12 || m > 59) return null;
  const at = HOURS[h], next = HOURS[h === 12 ? 1 : h + 1], w = n => n === 15 ? 'quarter' : numWords(String(n)).join(' ');
  return m === 0 ? at : m === 30 ? `half past ${at}` : m < 30 ? `${w(m)} past ${at}` : `${w(60 - m)} to ${next}`;
}
const ORDINALS = ['', 'first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth','thirteenth','fourteenth','fifteenth','sixteenth','seventeenth','eighteenth','nineteenth','twentieth'];
const SAME_PHRASE = [
  // ordinals in figures, and dates in either order: "May 5th" and "5 May" are "the fifth of May"
  [/\b(\d{1,2})(?:st|nd|rd|th)\b/g, (all, n) => ORDINALS[+n] || all],
  [/\b(january|february|march|april|may|june|july|august|september|october|november|december) (?:the )?(\w+)(?=[.,?!]|$| and| but)/g, (all, m, d) => ORDINALS.includes(d) ? `the ${d} of ${m}` : ORDINALS[+d] ? `the ${ORDINALS[+d]} of ${m}` : all],
  [/\b(\d{1,2}) (?=(?:january|february|march|april|may|june|july|august|september|october|november|december)\b)/g, (all, n) => ORDINALS[+n] ? `the ${ORDINALS[+n]} of ` : all],
  [/\bwasher\b/g, 'washing machine'],
  [/\b(?:row ?house|townhouse)\b/g, 'terraced house'],
  [/\bapartment (?:building|block)\b/g, 'block of flats'],
  [/\blive in a (?:rented|rental) (?:flat|apartment|home|house|place)\b|\brent a (?:flat|home|place)\b/g, 'rent my home'],
  [/\b(?:on|by) (?:my|your|his|her|our|their) ?(?:own|self|selves)\b/g, 'alone'],
  [/\b(?:just )?(?:one|a) (?:moment|second|minute)\b(?=[.,!]|$)/g, 'just a moment'],
  [/\bacross (?:the street )?from\b/g, 'opposite'],
  [/\bbeside\b/g, 'next to'],
  [/\bin my opinion,?\b/g, 'i think'],
  [/\bin (?:total|all)\b/g, 'altogether'],
  [/\b(?:great|lovely) time\b/g, 'really nice time'],
  [/\b(am|is|are) out of (?=\w+(?:[.,!]|$))/g, 'have run out of '],
  [/\bas well\b(?! as)/g, 'too'],
  [/\b(?:policeman|policewoman|cop)\b/g, 'police officer'],
  [/\bwhat is your (?:job|profession)\b|\bwhat do you do for work\b/g, 'what do you do for a living'],
  [/\b(get|getting|gets) (?:my|your|his|her|the) (?:salary|pay|wages)\b/g, '$1 paid'],
  [/\b(?:opens only|only opens) at\b/g, 'does not open until'],
  [/\b(?:right|just|over) (here|there)\b/g, '$1'],
  [/\b(?:fly|flies|flying) to (\w+)/g, 'travelling to $1 by plane'],
  [/\bwould (?:love|be glad|be delighted) to\b/g, 'would be happy to'],
  [/\b(can )?not find\b/g, 'not find'],
  [/\b(\d{1,2})[:.](\d\d)\b(?!\s*(?:euro|€|cent|degree|km|kg))/g, (all, h, m) => clockWords(h, m) || all],
  [/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) (thirty|fifteen|forty[ -]five)\b(?= *(?:$|[.,?!]|in |at |on |today|tomorrow|and |but |because))/g, (all, h, m) => clockWords(HOURS.indexOf(h) || 12, {thirty: 30, fifteen: 15}[m] || 45)],
  [/\bhalf (?=(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b)/g, 'half past '],
  [/\b(?:fifteen|15)(?: minutes)? (past|to) (?=(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d))/g, 'quarter $1 '],
  [/\bicecream\b/g, 'ice cream'],
  [/\bgoodnight\b/g, 'good night'],
  [/€ ?(\d+)/g, '$1 euros'],
  [/\b(?:is|are) (?=(?:about |only |\w+[- ])?\w+ (?:euros?|cents?)\b)/g, 'costs '],
  [/\b(i am|he is|she is) (\d{2,3})\b(?! years)/g, '$1 $2 years old'],
  [/\b(?:have|has|had)(?: got)? no\b/g, 'does not have'],
  [/\banother\b/g, 'one more'],
  [/\byou all\b|\by'all\b/g, 'you'],
  [/\bthis evening\b|\btonight\b/g, 'in the evening'],
  [/\b(?:goes|go|going|went) off\b(?= at| in|[.?!]|$)/g, 'rings'],
  [/\bin the cent(?:re|er) of the (?=(?:market )?square\b)/g, 'in the middle of the '],
  [/\b(?:in )?downtown\b|\bin the cent(?:re|er)\b/g, 'in the city centre'],
  [/\b(?:town|city) (?:centre|center)\b/g, 'city centre'],
  [/\b(?:lounge|sitting room)\b/g, 'living room'],
  [/(?<!\b(?:go|goes|going|went) to )\bsleep(s|ing)? (?:in(?! (?:the|a|an|my|your|his|her|our|their|bed|hotels?)\b)|long|for a long time)/g, 'sleep$1 late'],
  [/\bgood (?=morning\b)/g, ''],
  [/\b(?:up|in the|down) (north|south|east|west)\b/g, 'in the $1'],
  [/\b(?:with|by|using) (?:a |my |the )?card\b|\bcard(?=,? (?:please|thanks))/g, 'by card'],
  [/\bout of work\b|\bjobless\b/g, 'unemployed'],
  [/\bgood[ -]looking\b/g, 'handsome'],
  [/\bknows? how to\b/g, 'can'],
  [/\b(?:would|'d) like to\b/g, 'want to'],
  [/\bneedn't\b|\bneed not\b/g, 'not obliged to'],
  [/\bin the (?=(?:bus|train|tram|metro|plane)\b)/g, 'on the '],
  [/\bby the time\b/g, 'when'],
  [/\bmake it(?= (?:today|tomorrow|on|this)\b)/g, 'come'],
  [/\b(?:go|goes|going) to (\w+) on foot\b/g, 'walk to $1'],
  [/\b(?:no need|not necessary) to\b/g, 'not obliged to'],
  [/\bcan (not )?(see|hear)\b/g, '$1$2'],
  [/\bsee(?:s|ing)? each other\b/g, 'meet'],
  [/\b(am|is|are|be|was|were)( i| you| he| she| we| they)? home\b/g, '$1$2 at home'],
  [/\b(?:take|takes|taking) (?:the|a) (bus|train|tram|metro)\b/g, 'go by $1'],
  [/\b(?:works?|suits?|is (?:good|fine|ok|okay)) (?:for |with |by )?(me|you|him|her|us|them)\b/g, 'suits for $1'],
  [/\b(?:good bye|bye[ -]bye|bye)\b/g, 'goodbye'],
  [/\b(?:hello|hey)\b/g, 'hi'],
  [/\bthank you\b/g, 'thanks'],
  [/\bvery much\b/g, 'a lot'],
  [/\b(?:lots|plenty) of\b/g, 'a lot of'],
  [/\ba bit\b(?: of)?/g, 'a little'],
  [/\b(not) (?:have|need) to\b/g, '$1 obliged to'],
  [/\b(?:have|has|need|needs) got to\b|\b(?:have|has|need|needs) to\b/g, 'must to'],
  [/\bmust\b(?! to)/g, 'must to'],
  [/\b(?:right|straight) away\b|\bat once\b/g, 'immediately'],
  [/\b(?:do|does|doing|wash|washes|washing) the (?:dishes|washing[ -]up)\b/g, 'wash up'],
  [/\bwashing up\b|\bwashes up\b/g, 'wash up'],
  [/\b(?:have|has|having|eat|eats|eating) (breakfast|lunch|dinner|supper)\b/g, 'eat $1'],
  [/\b(?:clean|cleans|cleaning|wash|washes|washing) (my|your|his|her|their|our) teeth\b/g, 'brush $1 teeth'],
  [/\b(get|gets|getting|arrive|arrives|arriving|come|comes|coming)(?: back)? home\b/g, 'come home'],
  [/\boff to\b/g, 'going to'],
  [/\bthanks so much\b|\bmany thanks\b/g, 'thanks a lot'],
  [/(^|\s)-(?=\d)/g, '$1minus '],
  [/\b(?:degrees )?below (?:zero|freezing)\b/g, 'minus'],
  [/\b(\d+|ten|twenty|thirty)(?: degrees)? below\b/g, '$1 minus'],
  [/(^|[,.!?]\s*|\bthanks )(?:and )?(?:you too|(?:the )?same to you)\b/g, '$1likewise']
];
function plainEn(text){
  let s = expandContractions(text);
  for (const [r, t] of SAME_PHRASE) s = s.replace(r, t);
  return s;
}
const NEG_FI = new Set(['ei', 'en', 'et', 'emme', 'ette', 'eivät']);
const NEG_EN = new Set(['not', 'no', 'never', 'nobody', 'nothing', 'neither', 'nor', 'none']);
const EN_PERSON = {i:1, me:1, my:1, mine:1, you:2, your:2, yours:2, he:3, him:3, his:3, she:3, her:3, hers:3, we:4, us:4, our:4, ours:4, they:6, them:6, their:6, theirs:6};
const FI_PRON_P = {minä:1, mä:1, sinä:2, sä:2, hän:3, me:4, te:2, he:6};
const PERSON_LABEL = {1:'I / my', 2:'you / your', 3:'he / she', 4:'we / our', 6:'they / their'};
const WEAR_LOC = new Set(['päässä', 'päällä', 'jalassa']);
function swapGenderEn(s){
  return s.replace(/\b(he|she|him|her|his|hers|himself|herself)\b/gi, m => ({he:'she', she:'he', him:'her', her:'him', his:'her', hers:'his', himself:'herself', herself:'himself'})[m.toLowerCase()] || m);
}
function personsInEn(str){
  const out = new Set();
  for (const t of (plainEn(str).match(/[a-z']+/g) || [])) { if (EN_PERSON[t]) out.add(EN_PERSON[t]); }
  return out;
}
// go, goes and going, or sit and sitting, count as the same word
const stemEn = x => x.length < 3 ? x : x.replace(/ing$/, m => x.length > 4 ? '' : m).replace(/([bdgmnprt])\1$/, '$1').replace(/(?:oes)$/, 'o').replace(/ies$/, 'y').replace(/(?<=[a-z]{2})(?:es|e|s)$/, '');
// compare one English text with the meaning of each Finnish word
function glossRows(it, mine){
  const mineExp = plainEn(mine);
  const toks0 = (mineExp.match(/[a-z0-9']+/g) || []).flatMap(numWords);
  const han = (it.words || []).some(w => (w.lemma || '').toLowerCase() === 'hän');
  const toks = [...toks0, ...toks0.flatMap(synsOf), ...(han ? toks0.flatMap(t => ({he: ['she'], she: ['he'], him: ['her'], her: ['him', 'his'], his: ['her']})[t] || []) : [])];
  const near = k => toks.some(t => t === k || stemEn(t) === stemEn(k) || (t.startsWith(k) && t.length <= k.length + 4) || (k.length > 3 && t.startsWith(k.slice(0, Math.max(3, k.length - 2)))) || (t.length > 3 && k.startsWith(t.slice(0, Math.max(3, t.length - 2)))));
  const isQ = /\?\s*$/.test(mine) || /^(may|shall|do|does|did|are|is|am|can|will|have|has|were|was|would|could|should)\b/i.test(mineExp.trim());
  const gov = (it.words || []).some(w => (w.parts || []).some(p => p.note && /^\(after /.test(p.note.sub || '')));
  const hasWearPhrase = (it.phrases || []).some(f => /\bwear/i.test(f.label || '')) || (it.words || []).some(w => /\bwear/i.test(w.gloss || ''));
  const mineWears = toks0.some(t => /^wear(s|ing)?$|^wore$/.test(t)) || (toks0.some(t => /^(have|has|had|got)$/.test(t)) && toks0.includes('on'));
  const units = [], inPh = new Set();
  (it.phrases || []).forEach(f => { for (let i = f.from; i <= f.to; i++) inPh.add(i); });
  (it.phrases || []).forEach(f => { const ws = it.words.slice(f.from, f.to + 1); units.push({text: ws.map(w => w.text).join(' '), gloss: f.label, parts: ws.flatMap(w => w.parts), ws}); });
  it.words.forEach((w, i) => { if (!inPh.has(i)) units.push(w); });
  const rows = units.map(w => {
    if (hasWearPhrase && mineWears && WEAR_LOC.has((w.text || '').toLowerCase())) return {w, st: 'skip'};
    // a gloss like "sorry / excuse me" offers alternatives: either one on its own is a full answer
    // a verb in its dictionary form: "to swim" is also right as "swim" or "swimming"
    const isInf = w.lemma && w.text && w.lemma.toLowerCase() === w.text.toLowerCase();
    const rawAlts = plainEn(w.gloss).split(/\s*\/\s*/).map(g => isInf ? g.replace(/^to (?=[a-z])/, '') : g);
    const alts = rawAlts.map(raw => {
      const req = (raw.replace(/\(.*?\)/g, ' ').match(/[a-z']+/g) || []);
      const all = (raw.match(/[a-z']+/g) || []);
      return {req, all};
    });
    const bestAlt = alts.reduce((best, a) => {
      const k = a.all.filter(x => !STOP.has(x) && !DIR[x]);
      let sc = 0;
      if (k.length) sc = k.filter(near).length / k.length;
      else {
        const chk = a.req.length ? a.req : a.all;
        if (chk.length && chk.every(x => DIR[x] ? DIR[x].some(d => toks.includes(d)) : toks.includes(x))) sc = 1;
      }
      return sc > best.sc ? {a, sc} : best;
    }, {a: alts[0], sc: -1});
    const gl = bestAlt.a.all;
    // a case ending that a verb demands (pidän + -sta) isn't a direction in English, so don't ask for "from"
    const dirs = gov ? [] : gl.filter(x => DIR[x]), keys = gl.filter(x => !STOP.has(x) && !DIR[x]);
    const q = w.parts.some(p => p.note && p.note.id === 'question-ko');
    if (!keys.length && !dirs.length && !q) return {w, st: 'skip'};
    const hit = keys.filter(near).length, dirOk = !dirs.length || dirs.some(d => DIR[d].some(x => toks.includes(x))), qOk = !q || isQ;
    let st = !keys.length ? 'ok' : hit === keys.length ? 'ok' : hit ? 'part' : 'miss', why = '';
    if (st === 'miss') why = `means "${w.gloss}"`;
    else if (!dirOk) { st = 'part'; why = `the ending means "${dirs[0]}"`; }
    else if (!qOk) { st = 'part'; why = 'the -ko ending makes it a question'; }
    else if (st === 'part') why = `means "${w.gloss}"`;
    return {w, st, why};
  });
  return {rows, toks0, near, han};
}
// words that carry no meaning of their own when comparing the app's translation with an answer
const LIGHT = new Set(['not','no','have','has','had','having','got','get','will','would','shall','did','been','being','so','really','there','here','as','if','that','than','then','too','just','for','by','about','one','ones','s']);
const contentWords = text => (plainEn(text).match(/[a-z0-9']+/g) || []).flatMap(numWords).filter(x => !STOP.has(x) && !DIR[x] && !LIGHT.has(x));
const nearWord = (a, b) => a === b || (Math.min(a.length, b.length) > 3 && (a.startsWith(b.slice(0, Math.max(3, b.length - 2))) || b.startsWith(a.slice(0, Math.max(3, a.length - 2)))));
// Some words have a literal meaning that the app's own translation doesn't use ("frost" for "minus ten").
// Then the answer doesn't need the literal meaning either, only the words the translation uses in its place.
function excuseLiteral(it, rows, near, mine){
  const {rows: ref, near: nearRef} = glossRows(it, it.en), bad = r => r.st === 'miss' || r.st === 'part';
  if (!rows.some((r, i) => bad(r) && ref[i] && bad(ref[i]))) return;
  const glossed = ref.flatMap(r => contentWords(r.w.gloss || ''));
  const used = contentWords(it.en), instead = [...new Set(used.filter(t => !glossed.some(g => nearWord(g, t))))];
  const lacking = instead.filter(t => !near(t)), literal = rows.filter((r, i) => !bad(r) && ref[i] && ref[i].st === 'miss').length;
  // a word found only in the wrong options changes the meaning
  const wrong = new Set((it.alts || []).flatMap(contentWords).filter(t => ![...used, ...glossed].some(g => nearWord(g, t))));
  const slip = contentWords(mine).find(t => wrong.has(t));
  rows.forEach((r, i) => {
    if (!bad(r) || !ref[i] || !bad(ref[i])) return;
    // the part of the meaning that the translation does use still has to be there
    const shared = contentWords(r.w.gloss || '').filter(nearRef), kept = /[\/,]/.test(r.w.gloss || '') ? !shared.length || shared.some(near) : shared.every(near);
    if (!kept) { if (ref[i].st === 'part') r.st = 'miss'; r.why = r.why || `means "${r.w.gloss}"`; }
    else if (slip) { r.st = 'miss'; r.why = `"${slip}" changes the meaning here`; }
    else if (lacking.length > literal) { r.st = 'miss'; r.why = `the English here needs "${lacking.join(' ')}"`; }
    else { r.st = 'ok'; r.why = ''; }
  });
}
// true when the answer follows a wrong option word for word, in the same order, and doesn't follow the real translation:
// "I live in England, but I'm from Canada" for "I live in Canada, but I'm from England"
function followsWrongOption(it, mine){
  const seq = text => (plainEn(text).match(/[a-z0-9']+/g) || []).flatMap(numWords).filter(x => x === 'and' || (x !== 'for' && !STOP.has(x)));
  const inside = (a, b) => { let i = 0; for (const t of b) if (i < a.length && a[i] === t) i++; return i === a.length; };
  const m = seq(mine), ref = seq(it.en);
  if (inside(ref, m)) return false;
  return (it.alts || []).some(a => { const s = seq(a); return s.length > 1 && !inside(s, ref) && inside(s, m); });
}
const NUMBER_WORDS = new Set([...NUM_ONES.slice(2), ...NUM_TENS.slice(2), 'hundred', 'thousand']);
// a number that isn't in the real translation: "three ice creams" for "two ice creams"
function wrongNumber(it, mine){
  const nums = t => (plainEn(t).match(/[a-z0-9']+/g) || []).flatMap(numWords).filter(x => NUMBER_WORDS.has(x));
  const ref = nums(it.en); return ref.length ? nums(mine).find(x => !ref.includes(x)) : undefined;
}
// halves that have been mixed up: "the evening is warm but the day is cool" for "the day is warm but the evening is cool"
function mixedHalves(it, mine){
  const halves = t => plainEn(t).split(/\bbut\b/).map(h => new Set(contentWords(h).map(stemEn)));
  const a = halves(it.en), b = halves(mine);
  if (a.length !== 2 || b.length !== 2) return false;
  const only = [[...a[0]].filter(x => !a[1].has(x)), [...a[1]].filter(x => !a[0].has(x))];
  return b.every(h => only[0].some(x => h.has(x)) && only[1].some(x => h.has(x)));
}
function checkTranslation(it, mine){
  const {rows, toks0, near, han} = glossRows(it, mine);
  excuseLiteral(it, rows, near, mine);
  // negation check: if the Finnish has a negative verb, the answer must include negation
  const negW = (it.words || []).find(w => NEG_FI.has(w.text.toLowerCase()));
  const hasNeg = toks0.some(t => NEG_EN.has(t));
  if (negW && !hasNeg) {
    const row = rows.find(r => r.w === negW || (r.w.text && r.w.text.toLowerCase().split(/\s+/).includes(negW.text.toLowerCase())));
    if (row) { row.st = 'miss'; row.why = `missing "not" or "no" (${negW.text})`; }
    else rows.push({w: negW, st: 'miss', why: `missing "not" or "no" (${negW.text})`});
  }
  // and the other way round: a "not" that is in neither the Finnish nor the translation
  const refNeg = (plainEn(it.en).match(/[a-z']+/g) || []).some(t => NEG_EN.has(t));
  if (hasNeg && !negW && !refNeg) {
    const vw = (it.words || []).find(w => (w.parts || []).some(p => p.note && p.note.id === 'verb-person')) || it.words[0];
    rows.push({w: vw, st: 'miss', why: 'there is no "not" in the Finnish'});
  }
  // person check: verb ending check first (for specific verb-ending message)
  let vp = null;
  for (const w of it.words) { const p = w.parts.find(p => p.note && p.note.id === 'verb-person'); if (p) { vp = {w, n: p.note, t: p.t}; break; } }
  if (vp) {
    const sub = (vp.n.sub || '').toLowerCase();
    const person = sub === 'i' ? 1 : sub === 'you all' ? 5 : sub === 'you' ? 2 : sub === 'we' ? 4 : sub === 'they' ? 6 : /\b(he|she|it|one)\b/.test(sub) ? 3 : 0;
    const acc = {1: ['i'], 2: ['you'], 5: ['you'], 4: ['we'], 6: ['they'], 3: han ? ['he', 'she', 'they'] : ['he', 'she', 'it', 'one']}[person];
    const PR = new Set(['i', 'you', 'he', 'she', 'it', 'we', 'they']), SKIP = new Set(['yes', 'no', 'do', 'does', 'did', 'are', 'is', 'am', 'were', 'was', 'have', 'has', 'can', 'will', 'would', 'where', 'what', 'when', 'how', 'why', 'who', 'not', 'don\'t', 'doesn\'t', 'so', 'and', 'but', 'well']);
    const base = toks0.map(t => t.replace(/'(m|re|s|ve|ll|d)$/, ''));
    const subjOf = ts => { for (const t of ts.slice(0, 6)) { if (PR.has(t)) return t; if (!SKIP.has(t)) break; } return null; };
    const subj = subjOf(base), refSubj = subjOf((plainEn(it.en).match(/[a-z0-9']+/g) || []).map(t => t.replace(/'(m|re|s|ve|ll|d)$/, '')));
    if (acc && subj && subj !== refSubj && !acc.includes(subj)) {
      const row = rows.find(r => r.w === vp.w || (r.w.parts && r.w.parts.includes(vp.w.parts.find(p => p.note === vp.n))));
      if (row) { row.st = 'miss'; row.why = `the ${vp.n.label === '-V' ? '-' + vp.t : vp.n.label} ending means ${person === 3 && han ? 'he or she' : vp.n.sub}`; }
    }
  }
  // full person check across pronouns, possessives, verb-person notes, and it.en
  const allowedP = new Set(), personSources = [];
  for (const w of (it.words || [])) {
    const lm = (w.lemma || '').toLowerCase();
    if (FI_PRON_P[lm]) { const p = FI_PRON_P[lm]; allowedP.add(p); if (p === 3) allowedP.add(6); personSources.push({w, p}); }
    for (const part of (w.parts || [])) {
      if (!part.note) continue;
      const id = part.note.id, sub = (part.note.sub || '').toLowerCase();
      if (id === 'verb-person') {
        const p = sub === 'i' ? 1 : (sub === 'you' || sub === 'you all') ? 2 : sub === 'we' ? 4 : sub === 'they' ? 6 : /\b(he|she)\b/.test(sub) ? 3 : 0;
        if (p) { allowedP.add(p); if (p === 3 && han) allowedP.add(6); personSources.push({w, p}); }
      } else if (id === 'possessive') {
        const p = sub === 'my' ? 1 : sub === 'your' ? 2 : sub === 'our' ? 4 : sub === 'their' ? 6 : /\b(his|her)\b/.test(sub) ? 3 : 0;
        if (p) { allowedP.add(p); if (p === 3) allowedP.add(6); personSources.push({w, p}); }
      }
    }
  }
  personsInEn(it.en).forEach(p => { allowedP.add(p); if (p === 3 && han) allowedP.add(6); });
  const mineP = personsInEn(mine);
  const badP = [...mineP].find(p => allowedP.size > 0 && !allowedP.has(p));
  if (badP) {
    const src = personSources[0];
    const row = src ? rows.find(r => r.w === src.w || (r.w.ws && r.w.ws.includes(src.w))) : null;
    const why = src ? `${src.w.text} means "${src.w.gloss}", not "${PERSON_LABEL[badP]}"` : `wrong person ("${PERSON_LABEL[badP]}")`;
    if (row) { row.st = 'miss'; row.why = why; }
    else rows.push({w: src ? src.w : {text: it.fi, gloss: it.en}, st: 'miss', why});
  }
  const norm = x => plainEn(x).replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const baseRefs = [it.en, ...String(it.en || '').split(/\s*\/\s*/)];
  const allRefs = han ? [...baseRefs, ...baseRefs.map(swapGenderEn)] : baseRefs;
  const refs = allRefs.map(norm).filter(Boolean), mineN = norm(mine);
  // an answer that matches the reference English (or gender-swapped reference for hän) is right, whatever the word-by-word check says
  if (mineN && refs.includes(mineN)) {
    const counted0 = rows.filter(r => r.st !== 'skip');
    rows.forEach(r => { if (r.st !== 'skip') { r.st = 'ok'; r.why = ''; } });
    return {rows, good: true, score: `${counted0.length} of ${counted0.length}`};
  }
  // never accept one of the sentence's own wrong options (it.alts)
  const altNorms = (it.alts || []).map(norm).filter(Boolean);
  const badNum = wrongNumber(it, mine);
  if (badNum) rows.push({w: {text: 'Number', gloss: it.en}, st: 'miss', why: `"${badNum}" isn't the number in the Finnish`});
  const obliged = x => /\bnot obliged to\b/.test(plainEn(x)), swapMust = obliged(it.en) && !obliged(mine) && /\bmust to\b|\bmust not\b/.test(plainEn(mine));
  if (mineN && (altNorms.includes(mineN) || followsWrongOption(it, mine) || mixedHalves(it, mine) || swapMust)) {
    if (!rows.some(r => r.st === 'miss' || r.st === 'part')) {
      rows.push({w: {text: 'Meaning', gloss: it.en}, st: 'miss', why: 'The words are close, but the meaning is different. Compare it with the translation.'});
    }
    const counted1 = rows.filter(r => r.st !== 'skip'), good1 = counted1.filter(r => r.st === 'ok').length;
    return {rows, good: false, score: `${good1} of ${counted1.length}`};
  }
  const counted = rows.filter(r => r.st !== 'skip'), good = counted.filter(r => r.st === 'ok').length;
  return {rows, good: counted.length ? good / counted.length >= .75 && !counted.some(r => r.st === 'miss') : true, score: `${good} of ${counted.length}`};
}

const ROLE_MEAN = {inessive: 'in', elative: 'from / out of', illative: 'into / to', adessive: 'at / on', allative: 'onto / to', ablative: 'off / from', partitive: 'some / of', genitive: "'s / of", accusative: 'the whole thing (object)', essive: 'as / on (a day)', translative: 'becoming / for', habitual: 'every (…)'};
const GRAM_MEAN = {plural: 'plural', past: 'past tense', conditional: 'would', infinitive: 'verb used as a noun', participle: 'has done', negative: 'not'};
const CHANGE_MEAN = {gradation: 'a consonant softened', 'stem-change': 'the stem changed', 'helper-vowel': 'a helper vowel was added', 'vowel-harmony': 'the vowel matched the word'};
const TONE_MEAN = {'question-ko': 'makes it a yes/no question', 'clitic-kin': 'also / even', 'clitic-han': 'softens it (you know)'};
function meaningOf(p){ const n = p.note, id = n.id;
  if (p.k === 'role') return ROLE_MEAN[id] || n.sub;
  if (p.k === 'change') return CHANGE_MEAN[id] || 'the stem changed';
  if (p.k === 'tone') return TONE_MEAN[id] || n.sub;
  if (id === 'verb-person') return ({'I': 'I', 'you': 'you', 'he/she/it': 'he / she', 'he/she': 'he / she', 'it': 'he / she', 'we': 'we', 'you all': 'you all', 'they': 'they'})[n.sub] || n.sub;
  if (id === 'possessive') return 'my / your / his: ' + n.sub;
  return GRAM_MEAN[id] || n.sub; }
const FAMILY = {role: Object.values(ROLE_MEAN), change: [...Object.values(CHANGE_MEAN), 'plural'], tone: [...Object.values(TONE_MEAN), 'plural'],
  gram: ['I', 'you', 'he / she', 'we', 'you all', 'they', 'plural', 'past tense', 'would', 'verb used as a noun', 'has done', 'my / your / his: my', 'my / your / his: your', 'my / your / his: his/her']};
function askBox(host, it){
  if (!host || !sample) { if (host) host.innerHTML = ''; return; }
  host.innerHTML = `<div class="askbox"><button class="btn" id="askopen">Ask about this sentence</button></div>`;
  host.querySelector('#askopen').onclick = () => {
    host.innerHTML = `<div class="askbox"><label class="small muted" for="askq">Your question</label><div class="row" style="margin-top:4px"><input id="askq" class="in1" style="flex:1;margin:0;font-size:16px" placeholder="Why does -ssa appear twice?"><button class="btn pri" id="askgo">Ask</button></div><div class="small" id="askerr" style="color:var(--bad);min-height:18px"></div><div id="askans"></div></div>`;
    const go = async () => {
      const q = $('askq').value.trim(); if (!q) { $('askerr').textContent = 'Type a question first.'; return; }
      $('askerr').textContent = ''; const box = document.createElement('div'); box.className = 'ans'; box.textContent = 'Thinking…'; $('askans').prepend(box);
      const parts = it.words.map(w => `${w.text} (${w.lemma}: ${w.parts.map(p => p.note ? `${p.t}=${p.note.label} ${p.note.sub}` : p.t).join(' + ')})`).join('; ');
      try { const r = await sample(`You are a patient Finnish teacher helping an English-speaking beginner. The sentence is "${it.fi}" meaning "${it.en}". Word breakdown: ${parts}. The learner asks: "${q}". Answer in 2 to 5 short, plain sentences, with a tiny Finnish example if it helps. No headings or lists. If the question isn't about this sentence or Finnish, gently steer back.`, {modelTier: 'default'});
        box.textContent = r.text; const sm = document.createElement('small'); sm.textContent = 'Answer from Claude. Usually right, but check anything surprising.'; box.appendChild(sm); }
      catch (e) { box.textContent = errMsg(e); }
    };
    $('askgo').onclick = go; $('askq').onkeydown = e => { if (e.key === 'Enter') go(); };
    $('askq').oninput = () => { $('askerr').textContent = ''; };
    $('askq').focus();
  };
}
function show(it, type){
  drillNow = '';
  cur = {it, type};
  const ex = $('ex'), blur = hearFirst() ? ' blur' : '';
  const head = `<div class="exhead"><h3>${TYPE_NAME[type]}${it.spoken ? ' <span class="spk" title="Spoken, everyday Finnish">Spoken</span>' : ''}</h3><span id="nxslot"></span></div>`;
  const listen = tts ? `<button class="btn" data-say="1">▶ Listen</button><button class="btn" data-say=".7">▶ Slowly</button>` : '';
  let body = '';
  if (type === 'read') {
    if (it.alts && it.alts.length >= 2) {
      const opts = shuffle([it.en, ...it.alts.slice(0, 2)]);
      body = `<p class="ask">Read it, then choose what it means.</p><div class="big${blur}" id="sent">${sentencePlain(it)}</div><div class="choices one">${opts.map(o => `<button class="choice qopt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div><div class="row">${listen}</div>`;
    } else body = `<p class="ask">Read it and work out what it means, then reveal.</p><div class="big${blur}" id="sent">${sentencePlain(it)}</div><div class="row">${listen}<button class="btn pri" id="reveal">Reveal</button></div>`;
  } else if (type === 'pick') {
    const opts = shuffle(it.pick.options.map((o, i) => ({o, i})));
    body = `<p class="ask">${esc(it.en)}</p><p class="small muted">Which form fills the gap?</p><div class="big${blur}" id="sent">${sentencePlain(it, it.pick.word)}</div><div class="choices">${opts.map(x => `<button class="choice" data-i="${x.i}">${esc(x.o)}<small class="mean" hidden>${esc(it.pick.meanings ? it.pick.meanings[x.i] : '')}</small></button>`).join('')}</div><div class="row">${listen}</div>`;
  } else if (type === 'verb') {
    const g = verbGap(it), cap = /^[A-ZÄÖ]/.test(g.answer), fix = f => cap ? f[0].toUpperCase() + f.slice(1) : f;
    const opts = shuffle([{f: g.answer, who: g.who, ok: 1}, ...shuffle(g.others).slice(0, 3).map(o => ({f: fix(o.f), who: o.who}))]);
    body = `<p class="ask">${esc(it.en)}</p><p class="small muted">Fill the gap with the right form of <b class="fi">${esc(g.lemma)}</b>.</p><div class="big${blur}" id="sent">${sentencePlain(it, g.word)}</div><div class="choices">${opts.map(x => `<button class="choice fi" lang="fi" data-o="${esc(x.f)}" data-ok="${x.ok ? 1 : ''}">${esc(x.f)}<small class="mean" hidden>${esc(x.who)}</small></button>`).join('')}</div><div class="row">${listen}</div>`;
  } else if (type === 'spot') {
    const T = targetsOf(it);
    const s = it.words.map((w, wi) => `<span class="sw" data-w="${wi}">${w.parts.map((p, pi) => [...p.t].map(ch => `<span class="lt" data-w="${wi}" data-p="${pi}">${esc(ch)}</span>`).join('')).join('')}</span>${esc(w.after || '')}`).join(' ') + esc(it.punct);
    body = `<p class="ask">Find the <b>${T.length}</b> piece${T.length === 1 ? ' that isn\'t' : 's that aren\'t'} the plain dictionary word: changed letters and endings. Tap one, then say what it does.</p>
      <div class="small muted" id="spc">Found 0 of ${T.length}</div><div class="big${blur}" id="sent">${s}</div><div id="match"></div><div class="small" id="sphint" style="min-height:20px;color:var(--chg)"></div><div class="row">${listen}<button class="btn" id="giveup">Show me</button></div>`;
  } else if (type === 'build') {
    const w = it.words[it.build.word], tiles = shuffle([...tilesOf(w), ...it.build.extra]);
    const vpn = w.parts.find(p => p.note && p.note.id === 'verb-person'), who = vpn ? ({'he/she/it': 'he / she', 'he/she': 'he / she', 'it': 'it'})[vpn.note.sub] || vpn.note.sub : '';
    const want = who && !new RegExp('^(' + who.split(/\s*\/\s*/).join('|') + ")\\b", 'i').test(w.gloss) ? `(${who}) ${w.gloss}` : w.gloss;
    body = `<p class="ask">Build the word meaning <b>${esc(want)}</b></p><p class="small muted">From <span class="fi">${esc(w.lemma)}</span> · ${esc(w.pos)}</p><div class="big${blur}" id="sent">${sentencePlain(it, it.build.word)}</div><div class="slots" id="slots" aria-label="Your word"></div><div class="tiles" id="tiles">${tiles.map((t, i) => `<button class="tile" data-i="${i}">${esc(t)}</button>`).join('')}</div><div class="row"><button class="btn" id="clear">Clear</button><button class="btn pri" id="check">Check</button>${listen}</div>`;
  } else if (type === 'reply') {
    const others = shuffle(replyOpts(it)).slice(0, 2), opts = shuffle([it, ...others]);
    body = `<p class="ask">Someone says this to you:</p><div class="bubble"><span class="fi" lang="fi">${esc(it.prompt.fi)}</span><small>${esc(enV(it.prompt.en))}</small></div><p class="ask">You want to say: <b>${esc(enV(it.en))}</b> Which reply is it?</p><div class="choices one">${opts.map(x => `<button class="choice qopt fi" lang="fi" data-o="${esc(x.fi)}">${esc(x.fi)}</button>`).join('')}</div><div class="row">${tts ? '<button class="btn" id="psay">▶ Listen</button>' : ''}</div><div id="sent" hidden></div>`;
  } else {
    body = `<p class="ask">Write what this means <b>in English</b>.</p><div class="big${blur}" id="sent">${sentencePlain(it)}</div>
      <label class="small muted" for="mine">Your translation</label><textarea class="in" id="mine" lang="en" placeholder="Type your English here…"></textarea><div class="err small" id="merr" style="color:var(--bad);min-height:18px"></div>
      <div class="row"><button class="btn pri" id="compare">Check</button>${listen}</div>
      ${L && L.noHints ? '' : `<div class="hints"><span class="small muted">Stuck?</span><button class="chip" id="h1">Hint 1: show the endings</button><button class="chip" id="h2">Hint 2: reveal a word</button><button class="chip" id="h3">Hint 3: show the answer</button></div>`}<div id="hintbox"></div>`;
  }
  ex.innerHTML = head + body + `<div id="out"></div>`;
  if (hearFirst()) speak(it.fi);
  const sent = $('sent');
  sent.addEventListener('click', e => { if (sent.classList.contains('blur')) { sent.classList.remove('blur'); e.stopPropagation(); } }, true);
  ex.querySelectorAll('[data-say]').forEach(b => b.onclick = () => speak(it.fi, +b.dataset.say));
  const done = (good, msg, extra) => { if (L) L.results.push({it, type, good}); result(it, good, msg, extra); };

  if (type === 'read') {
    if ($('reveal')) $('reveal').onclick = e => { e.target.remove(); sent.classList.remove('blur'); done(null, 'Here\'s how it fits together.'); };
    else ex.querySelector('.choices').addEventListener('click', e => {
      const b = e.target.closest('.choice'); if (!b || ex.querySelector('.choice.ok')) return;
      const right = b.dataset.o === it.en;
      ex.querySelectorAll('.choice').forEach(c => { if (c.dataset.o === it.en) c.classList.add('ok'); else if (c === b) c.classList.add('no'); });
      sent.classList.remove('blur');
      done(right, right ? 'Right.' : 'Not quite. Look at the endings in the breakdown below to see what changes the meaning.');
    });
  }
  if (type === 'reply') {
    if ($('psay')) $('psay').onclick = () => speak(it.prompt.fi);
    ex.querySelector('.choices').addEventListener('click', e => {
      const b = e.target.closest('.choice'); if (!b || ex.querySelector('.choice.ok')) return;
      const right = b.dataset.o === it.fi;
      ex.querySelectorAll('.choice').forEach(c => { if (c.dataset.o === it.fi) c.classList.add('ok'); else if (c === b) c.classList.add('no'); });
      done(right, right ? `Right. It means: ${enV(it.en)}` : `Not quite. The reply you wanted is: ${it.fi} (${enV(it.en)})`);
    });
  }
  if (type === 'verb') ex.querySelector('.choices').addEventListener('click', e => {
    const b = e.target.closest('.choice'); if (!b || ex.querySelector('.choice.ok')) return;
    const right = !!b.dataset.ok, g = verbGap(it);
    ex.querySelectorAll('.choice').forEach(c => { c.querySelector('.mean').hidden = false; if (c.dataset.ok) c.classList.add('ok'); else if (c === b) c.classList.add('no'); });
    sent.classList.remove('blur'); sent.innerHTML = sentencePlain(it);
    done(right, right ? `Right: ${g.answer}${g.who ? ` (${g.who})` : ''}.` : `Not quite. It's ${g.answer}${g.who ? ` (${g.who})` : ''}.`);
  });
  if (type === 'pick') ex.querySelector('.choices').addEventListener('click', e => {
    const b = e.target.closest('.choice'); if (!b || ex.querySelector('.choice.ok')) return;
    const right = +b.dataset.i === it.pick.answer;
    ex.querySelectorAll('.choice').forEach(c => { c.querySelector('.mean').hidden = !it.pick.meanings; if (+c.dataset.i === it.pick.answer) c.classList.add('ok'); else if (c === b) c.classList.add('no'); });
    sent.classList.remove('blur'); sent.innerHTML = sentencePlain(it);
    done(right, right ? 'Right.' : `Not quite. It's ${it.pick.options[it.pick.answer]}.`);
  });
  if (type === 'spot') {
    const T = targetsOf(it), found = new Set(); let matched = 0, wrong = 0, busy = false, fin = false;
    const key = (w, p) => `${w}-${p}`, isT = (w, p) => T.find(t => t.wi === w && t.pi === p);
    const mark = (t, cls) => sent.querySelectorAll(`.lt[data-w="${t.wi}"][data-p="${t.pi}"]`).forEach(l => { l.classList.remove('hit'); l.classList.add(cls); });
    const finish = (gaveUp) => {
      if (fin) return; fin = true; T.forEach(t => { if (!found.has(key(t.wi, t.pi))) mark(t, 'ok'); }); $('giveup').remove(); $('match').innerHTML = '';
      done(!gaveUp && matched === T.length, gaveUp ? 'Here they all are.' : `You found all ${T.length} and explained ${matched} correctly.`);
    };
    sent.addEventListener('click', e => {
      const l = e.target.closest('.lt'); if (!l || fin || busy || sent.classList.contains('blur')) return;
      const t = isT(+l.dataset.w, +l.dataset.p);
      if (!t || found.has(key(t.wi, t.pi))) {
        wrong++; l.classList.add('no'); setTimeout(() => l.classList.remove('no'), 600);
        $('sphint').textContent = 'That letter is part of the dictionary word.';
        if (wrong >= 3) { const left = T.filter(x => !found.has(key(x.wi, x.pi))); $('sphint').textContent = `Hint: look at ${[...new Set(left.map(x => x.w.text))].join(', ')}.`; }
        return;
      }
      busy = true; $('sphint').textContent = '';
      sent.querySelectorAll(`.lt[data-w="${t.wi}"][data-p="${t.pi}"]`).forEach(x => x.classList.add('hit'));
      const right = meaningOf(t.p), others = shuffle(FAMILY[t.p.k].filter(x => x !== right)).slice(0, 2);
      $('match').innerHTML = `<p class="small" style="margin:10px 0 6px">${t.p.k === 'change' ? 'What happened to' : 'What does'} <b class="fi">${esc(t.p.t)}</b> in <span class="fi">${esc(t.w.text)}</span>${t.p.k === 'change' ? '' : ' mean'}?</p><div class="choices">${shuffle([right, ...others]).map(o => `<button class="choice qopt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
      $('match').querySelector('.choices').onclick = ev => {
        const b = ev.target.closest('.choice'); if (!b || $('match').querySelector('.choice.ok')) return;
        const good = b.dataset.o === right; if (good) matched++;
        $('match').querySelectorAll('.choice').forEach(c => { if (c.dataset.o === right) c.classList.add('ok'); else if (c === b) c.classList.add('no'); });
        mark(t, good ? 'ok' : 'nok'); found.add(key(t.wi, t.pi)); $('spc').textContent = `Found ${found.size} of ${T.length}`;
        const ep = navEpoch;
        setTimeout(() => { if (navEpoch !== ep) return; busy = false; if (!fin) $('match').innerHTML = ''; if (found.size === T.length) finish(false); }, good ? 500 : 1300);
      };
    });
    $('giveup').onclick = () => finish(true);
  }
  if (type === 'build') {
    const w = it.words[it.build.word], picked = [];
    const paint = () => { $('slots').innerHTML = picked.map((p, i) => `<button class="tile" data-s="${i}">${esc(p.t)}</button>`).join(''); };
    $('tiles').addEventListener('click', e => { const t = e.target.closest('.tile'); if (!t || t.classList.contains('used')) return; t.classList.add('used'); picked.push({t: t.textContent, el: t}); paint(); });
    $('slots').addEventListener('click', e => { const t = e.target.closest('.tile'); if (!t) return; const [p] = picked.splice(+t.dataset.s, 1); p.el.classList.remove('used'); paint(); });
    $('clear').onclick = () => { picked.splice(0).forEach(p => p.el.classList.remove('used')); paint(); };
    $('check').onclick = () => {
      if (!picked.length) return;
      const ans = picked.map(p => p.t).join(''), right = ans.toLowerCase() === w.text.toLowerCase();
      $('check').disabled = true; $('clear').disabled = true; sent.classList.remove('blur'); sent.innerHTML = sentencePlain(it);
      done(right, right ? `Right: ${w.text}.` : `Not quite. You built ${ans}; it's ${tilesOf(w).join(' + ')} = ${w.text}.`);
    };
  }
  if (type === 'translate') {
    let hints = 0, reveal = false;
    const used = n => { hints = Math.max(hints, n); };
    if ($('h1')) $('h1').onclick = () => { used(1); $('h1').disabled = true; const d = document.createElement('div'); d.style.marginTop = '10px'; $('hintbox').prepend(d); Breakdown(d).render(it, {gloss: false}); };
    if ($('h2')) $('h2').onclick = () => { used(2); $('h2').disabled = true; reveal = true; sent.classList.add('tapwords'); const p = document.createElement('p'); p.className = 'small muted'; p.id = 'h2t'; p.textContent = 'Tap a word in the sentence to see its meaning.'; $('hintbox').appendChild(p); };
    sent.addEventListener('click', e => { const t = e.target.closest('.tw'); if (!t || !reveal) return; const w = it.words[+t.dataset.w]; const p = document.createElement('div'); p.className = 'small'; p.innerHTML = `<b class="fi">${esc(w.text)}</b> = ${esc(w.gloss)}`; $('hintbox').appendChild(p); t.classList.add('revealed'); });
    if ($('h3')) $('h3').onclick = () => { used(3); $('h3').disabled = true; const p = document.createElement('div'); p.className = 'res info'; p.textContent = it.en; $('hintbox').appendChild(p); };
    $('mine').addEventListener('input', () => { $('merr').textContent = ''; });
    $('compare').onclick = () => {
      let mine = $('mine').value.trim(); if (!mine) { $('merr').textContent = 'Write your translation first, or use a hint.'; $('mine').focus(); return; }
      // wrong language? Finnish copied from the sentence doesn't count against you: ask for English, or ignore the copied words
      const fiW = new Set(it.words.filter(w => (w.gloss || '').toLowerCase().indexOf(w.text.toLowerCase()) < 0).map(w => w.text.toLowerCase())), toks = mine.toLowerCase().match(/[a-zåäö']+/g) || [];
      const isFi = t => /[äöå]/.test(t) || (t.length > 2 && fiW.has(t)), fiN = toks.filter(isFi).length;
      if (toks.length && fiN / toks.length >= .5) { $('merr').textContent = 'That looks like Finnish. Write what it means in English, then press Check.'; $('mine').focus(); return; }
      if (fiN) mine = mine.split(/(\s+)/).filter(t => { const k = t.toLowerCase().replace(/[^a-zåäö']/g, ''); return !(k && isFi(k)); }).join('').replace(/\s+/g, ' ').trim();
      $('compare').disabled = true; sent.classList.remove('blur');
      const c = checkTranslation(it, mine); if (cur) cur.answer = mine;
      const icon = {ok: '✓', part: '~', miss: '✗'};
      const table = `<div class="wcheck">${c.rows.filter(r => r.st !== 'skip').map(r => `<div class="wc-r ${r.st}"><span class="wc-i">${icon[r.st]}</span><b class="fi">${esc(r.w.text)}</b><span class="muted small">${esc(r.why || r.w.gloss)}</span></div>`).join('')}</div>
        <p class="small muted">Checked by matching each word's meaning, so a good synonym can show as ~. ${hints ? `Hints used: ${hints}.` : ''}</p>`;
      done(hints >= 3 ? null : c.good, `${c.good ? 'Good translation.' : 'Close, but some words were missed.'} You got ${c.score} words.`, table);
      if (!c.good && hints < 3 && L) { const ov = document.createElement('div'); ov.className = 'row'; ov.innerHTML = `<button class="btn" id="imright">I think I'm right</button>`; $('out').querySelector('.res').after(ov);
        $('imright').onclick = () => { const last = L.results[L.results.length - 1]; if (last && last.it === it) last.good = true; const res = $('out').querySelector('.res'); res.className = 'res ok'; res.textContent = 'Counted as correct. Thanks, this helps improve the checker.'; ov.remove();
          const note = `I think my translation is right: "${mine}" (Summa expected "${it.en}")`;
          if (fbcol) sendAuto({kind: 'override', text: note, ctx: {exercise: 'translate', sentence: it.fi, view: 'practise', width: innerWidth}});
          else openFeedback('wrong', note); }; }
      if (sample) { const fb = document.createElement('div'); fb.className = 'row'; fb.innerHTML = `<button class="btn" id="fbb">Explain my mistakes</button>`; $('out').querySelector('.res').after(fb);
        $('fbb').onclick = async () => { const box = document.createElement('div'); box.className = 'fb'; fb.replaceWith(box);
          const ask = async () => { box.innerHTML = '<span class="spin" aria-hidden="true"></span> Claude is reading your translation… this takes a few seconds.'; box.setAttribute('aria-busy', 'true'); box.scrollIntoView({block: 'nearest', behavior: 'smooth'});
          try { const r = await withTimeout(sample(`A beginner learner of Finnish translated a sentence. Finnish: "${it.fi}". Reference translation: "${it.en}". Learner's translation: "${mine}". In 2 to 4 short, friendly sentences say what they understood correctly and gently correct any misunderstanding, especially of word endings. Plain text, no lists, no headings.`, {modelTier: 'quick'}), 20000); box.textContent = r.text; box.removeAttribute('aria-busy'); }
          catch (e) { box.innerHTML = `<span>${esc(e && e.timeout ? 'Claude is taking too long to answer.' : errMsg(e))}</span> <button class="btn" type="button">Try again</button>`; box.querySelector('button').onclick = ask; } };
          ask(); }; }
    };
  }
}

function result(it, good, msg, extra){
  const last = L && L.i + 1 >= L.n;
  $('out').innerHTML = `<div class="rhead"><div class="res ${good === null ? 'info' : good ? 'ok' : 'no'}">${esc(msg)}</div><button class="btn pri" id="nx">${last ? 'See results' : 'Next →'}</button></div>${extra || ''}
    ${it.spoken ? `<div class="spkline"><span class="spk">Spoken</span> In writing: <span class="fi" lang="fi">${esc(it.spoken)}</span></div>` : ''}<div id="rbd" style="margin-top:12px"></div>${transHTML(it)}
    <div class="row"><button class="btn" id="sv">${isSaved(it) ? 'Saved ✓' : 'Save sentence'}</button><button class="btn" id="fl">This looks wrong</button></div><div id="askh"></div>`;
  askBox($('askh'), it);
  const ch = $('ex').querySelector('.choices');
  if (ch && !extra) ch.after($('rbd'));
  if ($('nxslot')) $('nxslot').appendChild($('nx'));
  forceExplain = !!(L && L.explain); Breakdown($('rbd')).render(it); forceExplain = false;
  $('nx').onclick = () => { if (L) L.i++; nextInLesson(); $('v-practise').scrollIntoView({behavior: 'smooth', block: 'start'}); };
  $('sv').onclick = () => { saveItem(it); $('sv').textContent = 'Saved ✓'; $('sv').disabled = true; };
  $('fl').onclick = () => { openFeedback('wrong', `This sentence or breakdown looks wrong: ${it.fi}\n`); };
  if (L) lessonHeader();
}
$('modes').innerHTML = [['mixed', 'Mixed'], ...TYPES].map(([k, n]) => `<button class="chip${k === mode ? ' on' : ''}" data-m="${k}">${n}</button>`).join('');
$('modes').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; mode = b.dataset.m; $('modes').querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b)); nextInLesson(); });
function goHome(e){
  if (e) e.preventDefault();
  L = null; ph = {view: 'path', unit: null};
  $('menu') && ($('menu').hidden = true); $('fbsheet').hidden = true;
  $('plesson').hidden = true; $('phome').hidden = false;
  if (location.hash !== '#practise') { location.hash = '#practise'; } else route();
  toTop();
}
document.querySelector('.top a.home').addEventListener('click', goHome);
$('lexit').onclick = () => { L = null; ph = {view: 'path', unit: null}; renderPHome(); toTop(); };
$('hear').addEventListener('change', () => { try { localStorage.setItem('fww-hear', $('hear').checked ? '1' : ''); } catch (e) {} });
try { $('hear').checked = !!localStorage.getItem('fww-hear'); } catch (e) {}

/* ---------- analyse ---------- */
let anBd = null, anCur = null;
function showAnalysis(a){
  anCur = a;
  $('an-host').innerHTML = `<div id="anbd"></div><div id="antr"></div>`;
  anBd = Breakdown($('anbd')); anBd.render(a);
  $('antr').innerHTML = transHTML(a) + '<div id="anask"></div>';
  askBox($('anask'), a);
  updSave();
}
async function analyse(text){
  text = text.trim(); if (!text) return;
  const nk = normS(text);
  const hit = [...pool, ...saved.map(s => s.a)].find(a => normS(a.fi) === nk) || SENTS.get(nk);
  if (hit) { showAnalysis(hit); $('status').textContent = ''; return; }
  if (!sample) { $('status').textContent = 'Breaking down a new sentence needs a Claude account. Any sentence from your lessons or saved list still works here.'; return; }
  $('go').disabled = true; const t0 = Date.now();
  const tick = setInterval(() => $('status').textContent = `Breaking it down… ${Math.round((Date.now() - t0) / 1000)}s`, 1000);
  $('status').textContent = 'Breaking it down…';
  try {
    let a = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      const raw = await askJSON(`You are a careful, accurate Finnish teacher. Analyse this Finnish sentence for an English-speaking beginner who knows some root words but struggles with how words change.\n\nSentence: """${text}"""\n\n${SCHEMA}\n\nReturn ONLY the JSON analysis object, no prose and no code fences.`, 'complex');
      if (raw && !raw.fi) raw.fi = text;
      a = bankApply(clean(raw));
      if (a.words.filter(w => w.failed).length <= Math.floor(a.words.length / 4)) break;
      $('status').textContent = 'Checking that breakdown again…';
    }
    learn(a); showAnalysis(a); $('status').textContent = '';
  } catch (e) { $('status').textContent = errMsg(e); }
  finally { clearInterval(tick); $('go').disabled = false; }
}
$('askf').addEventListener('submit', e => { e.preventDefault(); analyse($('q').value); });
$('q').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); analyse($('q').value); } });
$('an-say').onclick = () => anCur && speak(anCur.fi); $('an-slow').onclick = () => anCur && speak(anCur.fi, .7);

const isSaved = a => a && saved.some(s => s.k === keyOf(a.fi));
function updSave(){ const b = $('save'), on = isSaved(anCur); b.textContent = on ? 'Saved ✓' : 'Save to my collection'; b.disabled = on; }
async function saveItem(a){
  if (!a || isSaved(a)) return;
  const item = {k: keyOf(a.fi), a, at: Date.now()};
  saved = [item, ...saved]; renderList(); updSave();
  try { await store.put(item); } catch (e) { saved = saved.filter(s => s !== item); renderList(); updSave(); }
}
$('save').onclick = () => saveItem(anCur);
let filter = 'all';
function renderList(){
  const tags = [...new Set(saved.flatMap(s => s.a.tags || []))].sort();
  if (filter !== 'all' && !tags.includes(filter)) filter = 'all';
  const nm = t => RULES[t] ? RULES[t].name.replace(/ \(.*\)$/, '') : t;
  $('filters').innerHTML = saved.length ? [`<button class="chip ${filter === 'all' ? 'on' : ''}" data-f="all">All (${saved.length})</button>`, ...tags.map(t => `<button class="chip ${filter === t ? 'on' : ''}" data-f="${esc(t)}">${esc(nm(t))} (${saved.filter(s => (s.a.tags || []).includes(t)).length})</button>`)].join('') : '';
  const rows = saved.filter(s => filter === 'all' || (s.a.tags || []).includes(filter));
  $('list').innerHTML = rows.length ? rows.map(s => `<div class="item"><button class="open" data-k="${esc(s.k)}"><b>${esc(s.a.fi)}</b><span>${esc(s.a.en)}</span></button><button class="x" data-del="${esc(s.k)}" aria-label="Remove">×</button></div>`).join('') : `<p class="muted small">Nothing saved yet. Save sentences from Analyse or Practise and they collect here, sorted by rule.</p>`;
}
$('filters').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; filter = b.dataset.f; renderList(); });
$('list').addEventListener('click', async e => {
  const o = e.target.closest('.open');
  if (o) { const s = saved.find(x => x.k === o.dataset.k); if (s) { $('q').value = s.a.fi; showAnalysis(s.a); window.scrollTo({top: 0, behavior: 'smooth'}); } return; }
  const d = e.target.closest('.x');
  if (d) { const k = d.dataset.del, old = saved; saved = saved.filter(x => x.k !== k); renderList(); updSave(); try { await store.del(k); } catch (err) { saved = old; renderList(); updSave(); } }
});

/* ---------- topics and chapter placement ---------- */
const TL = [['New', 'muted', 'Not yet'], ['Some', 'lv1', 'Some words'], ['Comfortable', 'lv2', 'Comfortable']];
const catOf = id => VOCAB.find(c => c.id === id);
const diffOf = fi => DIFF.easy.includes(fi) ? 1 : DIFF.hard.includes(fi) ? 3 : 2;
function applyTopics(tested){
  const v = profile.vocab;
  ORDER.forEach(id => {
    const L0 = profile.topics[id] ?? 0, r = (tested && tested[id]) || [];
    catOf(id).words.forEach(w => {
      const a = r.find(x => x.fi === w.fi), d = diffOf(w.fi);
      v[w.fi] = a ? (a.ok ? 2 : 0) : L0 === 2 ? (d === 3 ? 1 : 2) : L0 === 1 ? (d === 3 ? 0 : 1) : 0;
    });
  });
}
function topicLevels(){
  if (profile.topics && Object.keys(profile.topics).length) return profile.topics;
  const out = {};
  ORDER.forEach(id => { const c = catOf(id), k = c.words.filter(w => (profile.vocab[w.fi] ?? 0) > 0).length / c.words.length; out[id] = k >= .6 ? 2 : k > 0 ? 1 : 0; });
  return out;
}
// Chapter-ordered placement: ask one question per chapter unit in order and start at the first mistake.
function newPlacement(){ return {units: CH_UNITS, i: 0, hist: [], q: null, locked: false}; }
function plQuestion(t){
  const u = t.units[t.i];
  if (!u) { t.q = null; return; }
  if (u.kind === 'vocab' && u.vocab && u.vocab.length >= 4) {
    const w = u.vocab[Math.floor(Math.random() * u.vocab.length)];
    const others = shuffle(u.vocab.filter(x => x.fi !== w.fi && x.en !== w.en)).slice(0, 3).map(x => x.en);
    t.q = {kind: 'word', u, w, prompt: w.fi, ans: w.en, opts: shuffle([w.en, ...others])};
  } else {
    let c = shuffle(pool.filter(i => i.unit === u.id && i.alts && i.alts.length >= 2 && (!i.tier || i.tier <= 2)));
    if (!c.length) c = shuffle(pool.filter(i => i.unit === u.id && i.alts && i.alts.length >= 2));
    const it = c[0];
    t.q = {kind: 'sent', u, it, prompt: it.fi, ans: it.en, opts: shuffle([it.en, ...it.alts.slice(0, 2)])};
  }
}
function plAnswer(t, right){
  const u = t.units[t.i];
  t.hist.push({unit: u.id, chapter: u.chapter, ok: right, fi: t.q.prompt});
  if (!right) return false;
  t.i++;
  return t.i < t.units.length;
}
function plFinish(t){
  const passed = new Set(t.hist.filter(h => h.ok).map(h => h.unit));
  const startU = t.i < t.units.length ? t.units[t.i] : (MERGED[CH_UNITS.length] || CH_UNITS[0]);
  P().startUnit = startU ? startU.id : CH_UNITS[0].id;
  P().chStart = startU && startU.chapter ? startU.chapter : (Math.max(0, ...CH_UNITS.map(u => u.chapter || 0)) + 1);
  P().start = 0;
  profile.tier = passed.size >= t.units.length ? 2 : 1;
  t.units.forEach(u => {
    if (passed.has(u.id) && u.vocab) u.vocab.forEach(w => { profile.vocab[w.fi] = Math.max(profile.vocab[w.fi] || 0, 2); });
  });
  profile.placed = {unit: P().startUnit, passed: passed.size, at: Date.now()};
  profile.tested = Date.now(); saveProfile(); firstRun();
}
function renderPlacement(v, t, done){
  const ep = navEpoch, q = t.q;
  if (!q) { done(t); return; }
  const total = t.units.length;
  v.innerHTML = `<div class="card1"><div class="prog">Chapter ${q.u.chapter} · ${esc(q.u.title)} (${t.i + 1} of ${total})</div>
    <div class="bar" style="margin:8px 0 14px"><i style="width:${t.i / total * 100}%;background:var(--stem)"></i></div>
    <div class="small muted">What does this mean?</div>
    <div class="${q.kind === 'word' ? 'w' : 'big'}" style="${q.kind === 'sent' ? 'white-space:normal;text-align:center;font-size:clamp(22px,5.5vw,30px)' : ''}">${esc(q.prompt)}</div>
    ${tts ? '<button class="btn" id="tsay">▶ Listen</button>' : ''}
    <div class="choices${q.kind === 'sent' ? ' one' : ''}" style="margin-top:16px">${q.opts.map(o => `<button class="choice qopt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>
    <div class="row" style="justify-content:center"><button class="btn" id="tdk">I don't know</button></div>
    <p class="small" style="margin-bottom:0">${t.i === 0 ? '<a href="#setup" id="tbeg">I\'m a complete beginner, skip the test</a>' : '<a href="#setup" id="tstop">Stop here and start at this unit</a>'}</p></div>`;
  if ($('tsay')) $('tsay').onclick = () => speak(q.prompt);
  const answer = o => {
    if (t.locked) return; t.locked = true;
    const right = o === q.ans;
    v.querySelectorAll('.choice').forEach(b => { if (b.dataset.o === q.ans) b.classList.add('ok'); else if (b.dataset.o === o) b.classList.add('no'); });
    const more = plAnswer(t, right);
    setTimeout(() => { if (navEpoch !== ep) return; t.locked = false; if (more) { plQuestion(t); renderPlacement(v, t, done); } else done(t); }, right ? 450 : 1100);
  };
  v.querySelector('.choices').onclick = e => { const b = e.target.closest('.choice'); if (b) answer(b.dataset.o); };
  $('tdk').onclick = () => answer(null);
  if ($('tstop')) $('tstop').onclick = e => { e.preventDefault(); done(t); };
  if ($('tbeg')) $('tbeg').onclick = e => { e.preventDefault(); done(newPlacement()); };
}

/* ---------- setup flow ---------- */
let su = {step: 0, t: null};
const STEPS = ['Welcome', 'Typing', 'Level test', 'Your start', 'Daily goal'];
function renderSetup(){
  navEpoch++;
  const v = $('v-setup');
  const dots = `<div class="steps">${STEPS.map((s, i) => `<span class="${i === su.step ? 'on' : i < su.step ? 'done' : ''}">${s}</span>`).join('')}</div>`;
  if (su.step === 0) {
    v.innerHTML = dots + `<div class="card1" style="text-align:left"><div class="wm" style="font-size:44px;margin:4px 0 2px">Summ<i>a</i></div><h2 class="sec" style="margin-top:6px">Tervetuloa!</h2>
      <p>This app shows how Finnish words are built, so long sentences stop feeling like a wall of letters.</p>
      <ul class="ticks"><li>See each word split into its stem and endings, with a note on everything that changed</li><li>Follow a step-by-step path, one grammar idea at a time</li><li>Switch explanations off as the rules start to feel natural</li></ul>
      <p class="muted small">Setup takes about 4 minutes: a typing tip, a short level test and a daily goal.</p>
      <div class="row"><button class="btn pri" id="snext">Get started</button><button class="btn" id="sskip">Skip for now</button></div></div>`;
    $('snext').onclick = () => { su.step = 1; renderSetup(); };
    $('sskip').onclick = () => { try { localStorage.setItem('fww-skip', '1'); } catch (e) {} location.hash = 'practise'; };
  } else if (su.step === 1) {
    v.innerHTML = dots + `<div class="card1" style="text-align:left"><h2 class="sec" style="margin-top:0">Typing ä and ö</h2>
      <p>You don't need a Finnish keyboard. <b>Hold down the a key</b> and slide to <b>ä</b>. Hold <b>o</b> for <b>ö</b>. This works on iPhone and Android.</p>
      <p class="muted small">Most of what you type here is English. You'll only need ä and ö when you translate your own Finnish sentences.</p>
      <label class="small muted" for="ttry">Try it here:</label><input id="ttry" class="in1" lang="fi" autocomplete="off" placeholder="päivää, hyvää yötä…">
      <details class="more"><summary>Prefer a full Finnish keyboard?</summary>
      <p><b>iPhone:</b> Settings › General › Keyboard › Keyboards › Add New Keyboard › Finnish. Switch with the globe key.</p>
      <p><b>Android (Gboard):</b> Settings › System › Keyboard › On-screen keyboard › Gboard › Languages › Add keyboard › Finnish. Hold the space bar to switch.</p></details>
      <div class="row"><button class="btn pri" id="snext">Next: find my level</button></div></div>`;
    $('snext').onclick = () => { su.step = 2; su.t = null; renderSetup(); };
  } else if (su.step === 2) {
    if (!su.t) { su.t = newPlacement(); plQuestion(su.t); }
    v.innerHTML = dots + `<p class="muted small" style="text-align:center;margin:0 0 10px">One quick question per unit in chapter order. The quiz stops at the first one you miss so you start right where you need to.</p><div id="qh"></div>`;
    renderPlacement($('qh'), su.t, t => { plFinish(t); su.step = 3; renderSetup(); });
  } else if (su.step === 3) {
    const us = unitState(MERGED), curU = us.find(s => s.open && !s.done && !s.out) || us[0];
    const u = curU.u, skipped = us.filter(s => s.out).length;
    const startLabel = u.chapter ? `Chapter ${u.chapter}: ${u.title}` : `Year 1 extras: ${u.title}`;
    const note = !u.chapter ? ' You passed every available chapter — Chapters 1 to ' + Math.max(0, ...CH_UNITS.map(x => x.chapter || 0)) + ' stay open for review.' : skipped ? ' Earlier units stay open if you want a refresher.' : '';
    v.innerHTML = dots + `<div class="card1" style="text-align:left"><h2 class="sec" style="margin-top:0">Your starting point</h2>
      <p>You'll start the path at <b>${esc(startLabel)}</b>.${esc(note)}</p>
      <p class="muted small" style="margin-top:12px">You can adjust topics any time in My words, or retake the quiz later.</p>
      <div class="row"><button class="btn pri" id="snext">Next: daily goal</button></div></div>`;
    $('snext').onclick = () => { su.step = 4; renderSetup(); };
  } else {
    v.innerHTML = dots + '<div id="gh"></div>';
    goalEditor($('gh'), () => { location.hash = 'practise'; ph = {view: 'path'}; renderPHome(); });
  }
}

/* ---------- my words ---------- */
function renderWords(){
  const v = $('v-words');
  if (!profile.tested && !Object.keys(profile.vocab).length) {
    v.innerHTML = `<div class="card1" style="text-align:left"><h2 class="sec" style="margin-top:0">Find your level first</h2><p>A short quiz sets which words your practice uses. About 3 minutes.</p><div class="row"><button class="btn pri" id="wq">Take the level quiz</button></div></div>`;
    $('wq').onclick = () => { su = {step: 2, t: null}; location.hash = 'setup'; };
    return;
  }
  const T = topicLevels(), tot = [0, 0, 0]; Object.values(profile.vocab).forEach(x => tot[x]++);
  const open = new Set([...v.querySelectorAll('details.topic[open]')].map(d => d.dataset.id));
  v.innerHTML = `<h2 class="sec" style="margin-top:0">My words</h2><p class="muted">${tot[2]} you know well · ${tot[1]} you recognise. Open a topic to see its words (green outline: know well, orange: recognise) or change its level.</p>
    ${ORDER.map(id => { const c = catOf(id), L = T[id] ?? 0;
      return `<details class="topic" data-id="${id}"${open.has(id) ? ' open' : ''}><summary><span>${esc(c.name)}</span><span class="pill ${TL[L][1]}">${TL[L][2]}</span></summary>
        <div class="tin"><div class="seg" data-id="${id}">${TL.map((l, i) => `<button data-lv="${i}" class="${L === i ? 'on' : ''}">${l[0]}</button>`).join('')}</div>
        <div class="wlist">${c.words.map(w => `<span class="wi s${profile.vocab[w.fi] ?? 0}"><b class="fi">${esc(w.fi)}</b> ${esc(w.en)}</span>`).join('')}</div></div></details>`; }).join('')}
    <p class="small" style="margin-top:22px"><a href="#setup" id="wre">Retake the level quiz</a></p>`;
  v.querySelectorAll('.seg').forEach(sg => sg.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    profile.topics = {...T, [sg.dataset.id]: +b.dataset.lv}; applyTopics(null); saveProfile(); renderWords();
  });
  $('wre').onclick = e => { e.preventDefault(); su = {step: 2, t: null}; location.hash = 'setup'; renderSetup(); };
}

/* ---------- rules ---------- */
function renderRules(){
  const v = $('v-rules');
  const groups = Object.entries(LAYERS).filter(([k]) => k !== 'stem').map(([k, L]) => {
    const rs = Object.entries(RULES).filter(([, r]) => r.layer === k);
    if (!rs.length) return '';
    return `<div class="rgroup"><h3><span class="lg k-${k === 'phrase' ? 'stem' : k}" style="${k === 'phrase' ? 'color:var(--phr)' : ''}">${k === 'tone' ? 'kö' : k === 'role' ? 'ssa' : k === 'gram' ? 'n' : k === 'change' ? 'd' : '⎵'}</span> ${esc(L.name)}</h3><p>${esc(L.desc)}</p>
      ${rs.map(([id, r]) => `<div class="rl"><span>${esc(r.name)}</span><div class="seg" data-rule="${id}">${LEVELS.map(l => `<button data-lv="${l}" class="${ruleLevel(id) === l ? 'on' : ''}">${LEVEL_NAMES[l]}</button>`).join('')}</div></div>`).join('')}</div>`;
  }).join('');
  const th = (() => { try { return localStorage.getItem('fww-theme') || ''; } catch (e) { return ''; } })();
  v.innerHTML = `<h2 class="sec" style="margin-top:0">Settings</h2>
    <div class="rl" style="border:0"><span>Theme</span><div class="seg" data-theme-set="1">${[['light', 'Light'], ['dark', 'Dark'], ['', 'Match my device']].map(([k, n]) => `<button data-th="${k}" class="${th === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
    <div class="rl"><span>English</span><div class="seg" data-eng="1">${[['uk', 'English (UK)'], ['us', 'English (US)']].map(([k, n]) => `<button data-en="${k}" class="${(profile.english || 'uk') === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
    <div class="rl"><span>My class is on</span><select id="clsch" class="sel">${['Not set', ...Object.entries(window.FWW_DATA.CHAPTERS || {}).map(([n, c]) => `Chapter ${n}: ${c.en}`)].map((t, k) => `<option value="${k}" ${(profile.classCh || 0) === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
    <p class="small muted" style="margin:-4px 0 8px">Quick review then includes every chapter up to this one, even ones you haven't reached on the path.</p>
    <div class="rl"><span>Daily goal and reminder</span><a class="btn" href="#practise" id="sgoal" style="display:inline-flex;align-items:center;text-decoration:none">Change</a></div>
    <h3 class="lh" style="margin-top:22px">On this device</h3>
    <div class="rl" style="border:0"><span>Progress</span><span class="small" style="text-align:right;max-width:60%">${fbcol ? 'Saved to your Claude account' : 'Saved in this browser only. Clearing site data resets it.'}</span></div>
    <div class="rl"><span>Listening</span><span class="small" style="text-align:right;max-width:60%">${!tts ? 'No Finnish voice found on this device' : ttsDevice ? 'Using your device\'s Finnish voice' : 'On'}</span></div>
    <div class="rl"><span>Claude features</span><span class="small" style="text-align:right;max-width:60%">${sample ? 'On' : 'Needs a Claude account. Lessons, practice and the path all work without one.'}</span></div>
    <h3 class="lh" style="margin-top:22px">Listening</h3>
    <p style="margin-top:0" id="nlmsg">${noListen() ? 'Listening exercises are off for today. They come back on tomorrow.' : 'Somewhere you can\'t use sound? Turn listening exercises off until tomorrow.'}</p>
    <div class="row"><button class="btn" id="nolisten">${noListen() ? 'Turn listening back on' : 'Can\'t listen today'}</button></div>
    <h3 class="lh" style="margin-top:22px">Move your progress</h3>
    <p style="margin-top:0">Save your progress and saved sentences as a file, then load it into Summa on another device or another copy of the app. Loading merges with what's here, so nothing already done is lost.</p>
    <div class="row"><button class="btn" id="pexport">Save progress file</button><button class="btn" id="pimport">Load progress file</button><input type="file" id="pfile" accept=".json,application/json" hidden></div>
    <p class="small" id="pmsg" style="margin:6px 0 0"></p>
    <h3 class="lh" style="margin-top:22px">Explanations</h3>
    <p style="margin-top:0">Choose how much help each rule gets. <b>Explain</b> shows the note and its explanation. <b>Label only</b> keeps a short note. <b>Faint</b> keeps a pale colour so you can still see where something changed. <b>Off</b> shows it as plain text.</p>
    <div class="rl" style="border:0"><span>Spoken Finnish in mixed practice</span><div class="seg" data-spk="1"><button data-sp="1" class="${profile.spoken !== false ? 'on' : ''}">Show</button><button data-sp="0" class="${profile.spoken === false ? 'on' : ''}">Hide</button></div></div>
    <p class="small muted" style="margin:-4px 0 8px">Spoken sentences are marked <span class="spk">Spoken</span>. The spoken Finnish units on the path always include them.</p>
    <div class="rl"><span>Meanings under each word</span><div class="seg" data-gloss="1"><button data-g="1" class="${profile.gloss ? 'on' : ''}">On</button><button data-g="0" class="${profile.gloss ? '' : 'on'}">Off</button></div></div>
    ${groups}<button class="btn" id="rreset">Reset all to Explain</button>
    <h3 class="lh" style="margin-top:28px">About Summa</h3>
    <p class="small" style="margin-top:0">${aboutText()}</p>
    <h3 class="lh" style="margin-top:28px">Start over</h3>
    <p style="margin-top:0">Clears your level test, path progress, streak and daily goal, and takes you back to the welcome screen. Your settings and saved sentences are kept. This can't be undone.</p>
    <button class="btn" id="restart" style="color:var(--bad);border-color:var(--bad)">Start over</button>`;
}
$('v-rules').addEventListener('change', e => { if (e.target.id === 'pfile' && e.target.files[0]) { importProgress(e.target.files[0]); return; } if (e.target.id === 'clsch') { profile.classCh = +e.target.value || 0; saveProfile(); } });
$('v-rules').addEventListener('click', e => {
  const b = e.target.closest('.seg button');
  if (b && b.dataset.th !== undefined) { setTheme(b.dataset.th); renderRules(); return; }
  if (b && b.dataset.en) { profile.english = b.dataset.en; saveProfile(); buildPool(); rerenderAll(); renderRules(); return; }
  if (e.target.id === 'sgoal') { ph = {view: 'goal'}; }
  if (e.target.id === 'nolisten') { setNoListen(!noListen()); $('nlmsg').textContent = noListen() ? 'Listening exercises are off for today. They come back on tomorrow.' : 'Listening is on.'; e.target.textContent = noListen() ? 'Turn listening back on' : 'Can\'t listen today'; return; }
  if (e.target.id === 'pexport') { exportProgress(); return; }
  if (e.target.id === 'pimport') { $('pfile').value = ''; $('pfile').click(); return; }
  if (e.target.id === 'restart') {
    const btn = e.target;
    if (!btn.dataset.armed) { btn.dataset.armed = '1'; btn.textContent = 'Tap again to clear your progress'; setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = 'Start over'; } }, 5000); return; }
    const keep = {english: profile.english, gloss: profile.gloss, rules: profile.rules, spoken: profile.spoken, classCh: profile.classCh};
    profile = {vocab:{}, topics:{}, rules:{}, gloss:true, flags:[], tested:0, tier:1, path:{free:1}, daily:{}, days:{}, placed:null, english:'uk', at:0, ...keep, resetAt: Date.now()};
    saveProfile();
    try { localStorage.removeItem('fww-skip'); } catch (err) {}
    L = null; ph = {view: 'path', unit: null}; seen.clear();
    su = {step: 0, t: null};
    location.hash = 'setup'; route();
    return;
  }
  if (b && b.dataset.sp !== undefined) { profile.spoken = b.dataset.sp === '1'; saveProfile(); renderRules(); return; }
  if (b && b.dataset.g !== undefined) { profile.gloss = b.dataset.g === '1'; saveProfile(); rerenderAll(); renderRules(); return; }
  if (b) { setRule(b.parentElement.dataset.rule, b.dataset.lv); return; }
  if (e.target.id === 'rreset') { profile.rules = {}; saveProfile(); rerenderAll(); renderRules(); }
});

/* ---------- moving progress between copies (claude.ai <-> GitHub Pages, or phone <-> laptop) ---------- */
async function exportProgress(){
  const data = JSON.stringify({app: 'summa', version: 1, at: Date.now(), profile, saved}, null, 1);
  const name = 'summa-progress-' + new Date().toISOString().slice(0, 10) + '.json', msg = t => { if ($('pmsg')) $('pmsg').textContent = t; };
  if (downloads) { try { await downloads.save({filename: name, data}); msg('Saved ' + name + '. Load it in the other copy of Summa from Settings.'); return; } catch (e) {} }
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], {type: 'application/json'})); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); msg('Saved ' + name + ' to your downloads.'); return; } catch (e) {}
  try { await navigator.clipboard.writeText(data); msg('This view can\'t save files, so your progress was copied instead. Paste it into a note and save it as a .json file.'); } catch (e) { msg('This view can\'t save files or copy. Try Summa in a normal browser tab.'); }
}
async function importProgress(file){
  const msg = t => { if ($('pmsg')) $('pmsg').textContent = t; };
  try {
    const d = JSON.parse(await file.text());
    if (!d || d.app !== 'summa' || !d.profile) throw new Error('not summa');
    applyProfile(d.profile); saveProfile();
    const have = new Set(saved.map(x => x.k)), add = [];
    for (const x of (Array.isArray(d.saved) ? d.saved : [])) {
      if (!x || typeof x.k !== 'string' || !x.a || have.has(x.k)) continue;
      try { const a = clean(clone(x.a)); add.push({k: x.k, a, at: Number(x.at) || Date.now()}); have.add(x.k); } catch (err) {}
    }
    for (const it of add) { saved.push(it); try { await store.put(it); } catch (e) {} }
    saved.sort((x, y) => (y.at || 0) - (x.at || 0)); renderList(); updSave();
    msg('Loaded. Your progress is merged' + (add.length ? ' and ' + add.length + ' saved sentence' + (add.length > 1 ? 's were' : ' was') + ' added' : '') + '.');
  } catch (e) { msg('That file isn\'t a Summa progress file. Use the one made by "Save progress file".'); }
}

/* ---------- storage ---------- */
function localStore(){
  const K = 'fww-saved', KP = 'fww-profile';
  const rd = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  return {where: 'Saved in this browser only.',
    load(cb){ cb(rd(K, []), rd(KP, null)); },
    async put(item){ wr(K, [item, ...rd(K, []).filter(x => x.k !== item.k)]); },
    async del(k){ wr(K, rd(K, []).filter(x => x.k !== k)); },
    async prof(p){ wr(KP, p); }};
}
let ptimer = null;
let pWriting = false, pDirty = false;
async function flushProfile(){
  if (pWriting) { pDirty = true; return; }
  pWriting = true;
  try { for (let tries = 0; tries < 4; tries++) { try { await store.prof(profile); break; } catch (e) { await new Promise(r => setTimeout(r, 1000 * (tries + 1))); } } }
  finally { pWriting = false; if (pDirty) { pDirty = false; flushProfile(); } }
}
function saveProfile(){ profile.at = Date.now(); try { localStorage.setItem('fww-profile', JSON.stringify(profile)); } catch (e) {} clearTimeout(ptimer); ptimer = setTimeout(flushProfile, 500); }
const clamp = (n, lo, hi, def) => { const v = Number(n); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : def; };
const normProfile = p => {
  p = (p && typeof p === 'object') ? p : {};
  const path = (p.path && typeof p.path === 'object') ? {...p.path} : {};
  if (path.start !== undefined) path.start = clamp(path.start, 0, Math.max(0, UNITS.length - 1), 0);
  if (path.chStart !== undefined) path.chStart = clamp(path.chStart, 1, 99, 1);
  if (path.startUnit !== undefined && typeof path.startUnit !== 'string') delete path.startUnit;
  path.free = clamp(path.free, 1, 99, 0) || freeUpTo(path); // progress from before the lanterns: whatever was open stays open
  if (path.ends !== undefined && (!path.ends || typeof path.ends !== 'object')) delete path.ends;
  const daily = (p.daily && typeof p.daily === 'object') ? {...p.daily} : {};
  if (daily.goal !== undefined) daily.goal = clamp(daily.goal, 1, 10, 1);
  return {vocab: (p.vocab && typeof p.vocab === 'object') ? p.vocab : {}, topics: (p.topics && typeof p.topics === 'object') ? p.topics : {}, rules: (p.rules && typeof p.rules === 'object') ? p.rules : {}, gloss: p.gloss !== false, flags: Array.isArray(p.flags) ? p.flags : [], tested: Number(p.tested) || 0, tier: clamp(p.tier, 1, 3, 1), path, daily, days: (p.days && typeof p.days === 'object') ? p.days : {}, placed: p.placed || null, english: p.english === 'us' ? 'us' : 'uk', spoken: p.spoken !== false, classCh: clamp(p.classCh, 0, 99, 0), resetAt: Number(p.resetAt) || 0, at: Number(p.at) || 0};
};
/* Progress from two devices or tabs is merged, never overwritten: steps, scores and streak days only go up.
   A deliberate Start over carries a newer resetAt and replaces older progress wholesale. */
function mergeProfiles(a, b){
  if ((b.resetAt || 0) !== (a.resetAt || 0)) return (b.resetAt || 0) > (a.resetAt || 0) ? b : a;
  const [old, nw] = (a.at || 0) >= (b.at || 0) ? [b, a] : [a, b];
  const m = {...nw, vocab: {...old.vocab, ...nw.vocab}, days: {...old.days}, tested: Math.max(old.tested || 0, nw.tested || 0), at: Math.max(a.at || 0, b.at || 0)};
  Object.entries(nw.days || {}).forEach(([d, n]) => { m.days[d] = Math.max(m.days[d] || 0, n); });
  const pa = old.path || {}, pb = nw.path || {}, steps = {...(pa.steps || {})}, scores = JSON.parse(JSON.stringify(pa.scores || {}));
  Object.entries(pb.steps || {}).forEach(([u, n]) => { steps[u] = Math.max(steps[u] || 0, n); });
  Object.entries(pb.scores || {}).forEach(([u, ks]) => { scores[u] = scores[u] || {}; Object.entries(ks).forEach(([k, v]) => { const o = scores[u][k]; scores[u][k] = !o || (v.best || 0) >= (o.best || 0) ? v : {...o, at: Math.max(o.at || 0, v.at || 0)}; }); });
  const ends = JSON.parse(JSON.stringify(pa.ends || {}));
  Object.entries(pb.ends || {}).forEach(([c, e]) => { const o = ends[c] || {}, best = [o.course, e.course].filter(Boolean).sort((x, y) => (y.right || 0) - (x.right || 0))[0]; ends[c] = {...o, ...e, ...(best ? {course: best} : {})}; });
  m.path = {...pa, ...pb, steps, scores, free: Math.max(pa.free || 1, pb.free || 1), ...(Object.keys(ends).length ? {ends} : {})};
  return m;
}
function applyProfile(p){
  if (!p) return;
  const remote = normProfile(p), mine = normProfile(profile), next = mergeProfiles(mine, remote);
  if (JSON.stringify(next) === JSON.stringify(mine)) return;
  const pushBack = JSON.stringify(next) !== JSON.stringify(remote);
  const langChanged = next.english !== profile.english;
  profile = next; if (pushBack) { clearTimeout(ptimer); ptimer = setTimeout(flushProfile, 800); }
  try { localStorage.setItem('fww-profile', JSON.stringify(profile)); } catch (e) {}
  if (langChanged) buildPool(); rerenderAll(); if (!$('v-setup').hidden && profile.tested && su.step < 2) location.hash = 'practise'; if (!$('v-words').hidden) renderWords(); if (!$('v-rules').hidden) renderRules(); firstRun();
}
function firstRun(){ $('firstrun').hidden = !!profile.tested || Object.keys(profile.vocab).length > 0; }

/* ---------- feedback ---------- */
// remember the last answer picked, so feedback can say what the learner chose
document.addEventListener('click', e => { const b = e.target.closest('#ex .choice, #ex .qopt'); if (b && cur) cur.answer = (b.dataset.o || b.textContent || '').trim(); }, true);
let fbcol = null, fbKind = null;
const CFG = window.SUMMA_CONFIG || {}, FB_EMAIL = (CFG.feedbackEmail || '').trim();
function context(){
  const view = (location.hash.slice(1) || 'practise');
  const c = {view, width: window.innerWidth};
  if (view === 'practise' && here) { const u = unitById(here.u); if (u) c.lesson = `${u.title} (${u.id}) · step ${here.k + 1}: ${stepN(u, here.k)}`; }
  if (endNow) { c.lesson = `End of chapter ${endNow.no}${endNow.text ? ' · ' + endNow.text : ''}`; return c; }
  if (view === 'practise' && drillNow) c.exercise = drillNow.startsWith('words:') ? drillNow : 'drill: ' + drillNow;
  else if (view === 'practise' && cur) { c.exercise = cur.type; c.sentence = cur.it.fi; if (cur.answer) c['my answer'] = cur.answer; }
  if (view === 'analyse' && anCur) c.sentence = anCur.fi;
  if (view === 'setup') c.step = STEPS[su.step];
  return c;
}
function ctxText(c){ return Object.entries(c).filter(([k]) => k !== 'width').map(([k, v]) => `${k}: ${v}`).join(' · '); }
function openFeedback(kind, text){
  fbKind = kind || null;
  $('fbkinds').querySelectorAll('.chip').forEach(b => b.classList.toggle('on', b.dataset.k === fbKind));
  $('fbtext').value = text || '';
  $('fbctxt').textContent = ctxText(context());
  $('fberr').textContent = '';
  $('fbsend').disabled = false; $('fbsend').textContent = fbcol ? 'Send' : FB_EMAIL ? 'Email it' : 'Share';
  $('fbnote').hidden = !!fbcol;
  if (FB_EMAIL) $('fbnotet').textContent = 'You\'re not signed in to Claude, so this opens an email to the person who made Summa. Just press send.';
  $('fbmanual').hidden = true; $('fbmanual').innerHTML = '';
  $('fbsheet').hidden = false; $('fbtext').focus();
}
$('fbopen').onclick = () => openFeedback();
// iOS: hiding the sheet while the keyboard is open leaves the page offset and taps miss.
// Close the keyboard first, wait for it to go, then hide and reset the viewport.
// Same iOS keyboard problem anywhere you type: when a text box loses focus, wait for the
// keyboard to go and nudge the page so taps line up again.
document.addEventListener('focusout', e => {
  if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
  setTimeout(() => { if (/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) return; const y = window.scrollY; window.scrollTo(0, y + 1); window.scrollTo(0, y); }, 300);
});
// Tapping a button while typing: close the keyboard before the button changes the page.
document.addEventListener('pointerdown', e => {
  const a = document.activeElement;
  if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && e.target.closest('button') && !e.target.closest('#fbsheet')) a.blur();
}, true);
function closeFeedback(){
  const a = document.activeElement; if (a && a.blur) a.blur();
  setTimeout(() => { $('fbsheet').hidden = true; const y = window.scrollY; window.scrollTo(0, y + 1); window.scrollTo(0, y); }, 250);
}
$('fbcancel').onclick = closeFeedback;
$('fbkinds').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; fbKind = b.dataset.k; $('fbkinds').querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); $('fberr').textContent = ''; };
$('fbsend').onclick = async () => {
  $('fbtext').blur();
  const text = $('fbtext').value.trim();
  if (!fbKind && !text) { $('fberr').textContent = 'Pick a type or write something first.'; return; }
  const item = {kind: fbKind || 'note', text, at: Date.now(), ctx: $('fbctx').checked ? context() : null};
  try { const u = await claude.use('user'); if (u) { item.by = await u.id(); item.owner = !!(await u.isOwner()); } } catch (e) {}
  $('fbsend').disabled = true; $('fbsend').textContent = 'Sending…';
  try {
    if (fbcol) await fbcol.doc('fb-' + item.at + '-' + Math.random().toString(36).slice(2, 6)).set(item);
    else {
      const body = `Summa feedback (${item.kind}): ${item.text}${item.ctx ? '\n[' + ctxText(item.ctx) + ']' : ''}`;
      let ok = false;
      if (FB_EMAIL) {
        const mail = `${body}\n\n---\nSent from Summa on ${location.host || 'a local copy'} · ${navigator.userAgent}`;
        location.href = 'mailto:' + FB_EMAIL + '?subject=' + encodeURIComponent('Summa feedback: ' + item.kind) + '&body=' + encodeURIComponent(mail);
        $('fbsend').textContent = 'Opening email…'; setTimeout(closeFeedback, 1200); return;
      }
      if (navigator.share) { try { await navigator.share({title: 'Summa feedback', text: body}); ok = true; } catch (e) { if (e && e.name === 'AbortError') { $('fbsend').disabled = false; $('fbsend').textContent = 'Share'; return; } } }
      if (!ok && navigator.clipboard) { try { await navigator.clipboard.writeText(body); ok = true; $('fberr').textContent = 'Copied. Paste it into a message to whoever shared Summa with you.'; $('fbsend').textContent = 'Copied'; return; } catch (e) {} }
      if (!ok) {
        $('fberr').textContent = '';
        const box = $('fbmanual'); box.hidden = false;
        box.innerHTML = `<p class="small" style="margin:8px 0 4px">Your browser won't let Summa share this, so copy it and send it on in a message or email:</p><textarea readonly rows="4" style="width:100%;font:inherit;font-size:14px;padding:8px;border-radius:10px;border:1px solid var(--line);background:var(--soft);color:var(--ink)"></textarea><div class="row" style="margin-top:6px"><a class="btn" id="fbmail" style="text-decoration:none;display:inline-flex;align-items:center" target="_blank" rel="noopener">Open in email</a></div>`;
        const ta = box.querySelector('textarea'); ta.value = body; ta.focus(); ta.select();
        box.querySelector('#fbmail').href = 'mailto:?subject=' + encodeURIComponent('Summa feedback') + '&body=' + encodeURIComponent(body);
        $('fbsend').disabled = false; $('fbsend').textContent = 'Share'; return;
      }
    }
    $('fbsend').textContent = 'Sent, thanks';
    setTimeout(closeFeedback, 700);
  } catch (e) { try { const q = JSON.parse(localStorage.getItem('fww-feedback') || '[]'); q.push(item); localStorage.setItem('fww-feedback', JSON.stringify(q)); } catch (e2) {} $('fberr').textContent = 'Couldn\'t send yet. It\'s saved on this device and will send next time you open Summa.'; $('fbsend').disabled = false; $('fbsend').textContent = 'Send'; }
};
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('fbsheet').hidden) closeFeedback(); });

/* ---------- router ---------- */
const VIEWS = ['practise', 'analyse', 'words', 'rules', 'setup'];
function route(){
  navEpoch++;
  let h = location.hash.slice(1);
  if (!VIEWS.includes(h)) { let skip = false; try { skip = !!localStorage.getItem('fww-skip'); } catch (e) {} h = (!profile.tested && !Object.keys(profile.vocab).length && !skip) ? 'setup' : 'practise'; }
  VIEWS.forEach(v => $('v-' + v).hidden = v !== h);
  if (h === 'practise' && !L) renderPHome();
  window.scrollTo({top: 0});
  if (h === 'analyse' && !anCur) showAnalysis(pool[0]);
  if (h === 'words') renderWords();
  if (h === 'rules') renderRules();
  if (h === 'setup') renderSetup();
  requestAnimationFrame(drawAll);
}
window.addEventListener('hashchange', route);

/* ---------- start ---------- */
store = localStore();
store.load((items, p) => { saved = Array.isArray(items) ? items : []; if (p) applyProfile(p); renderList(); });
$('frgo').onclick = () => { su = {step: 2, t: null}; };
function setTheme(t){ try { if (t) localStorage.setItem('fww-theme', t); else localStorage.removeItem('fww-theme'); } catch (e) {} if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; themeIcon(); drawAll(); }
function isDark(){ const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; }
function themeIcon(){ $('themeicon').setAttribute('d', isDark() ? 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1v3M12 20v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1 12h3M20 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1' : 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z'); $('themeicon').setAttribute('stroke', isDark() ? 'currentColor' : 'none'); $('themeicon').setAttribute('stroke-width', '2'); $('themeicon').setAttribute('fill', isDark() ? 'none' : 'currentColor'); }
try { const t0 = localStorage.getItem('fww-theme'); if (t0) document.documentElement.dataset.theme = t0; } catch (e) {}
themeIcon();
$('theme').onclick = () => setTheme(isDark() ? 'light' : 'dark');
const openMenu = o => { $('menu').hidden = !o; $('menubtn').setAttribute('aria-expanded', String(o)); };
$('menubtn').onclick = () => openMenu($('menu').hidden);
$('menu').addEventListener('click', e => {
  if (e.target === $('menu')) { openMenu(false); return; }
  const a = e.target.closest('a,button'); if (!a) return;
  if (a.id === 'mfb') { openMenu(false); openFeedback(); return; }
  if (a.dataset.ph) { L = null; ph = {view: a.dataset.ph, unit: null}; if (location.hash === '#practise') { e.preventDefault(); route(); } }
  if (a.dataset.saved) setTimeout(() => { const el = $('list'); if (el) el.scrollIntoView({block: 'start'}); }, 120);
  openMenu(false);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') openMenu(false); });
firstRun(); route();
$('where').textContent = 'Saved sentences, filterable by rule. ' + store.where;

(async () => {
  try { sample = await claude.use('sample'); } catch (e) { sample = null; }
  try { tts = await claude.use('tts'); } catch (e) { tts = null; }
  try { downloads = await claude.use('downloads'); } catch (e) { downloads = null; }
  if (!tts) tts = await deviceVoice();
  ttsDevice = !!(tts && tts.device);
  const reRules = () => { if ((location.hash.slice(1) || '') === 'rules') renderRules(); }; reRules();
  if (tts) { $('an-say').hidden = false; $('an-slow').hidden = false; if (cur && $('out') && !$('out').innerHTML) show(cur.it, cur.type); }
  else $('hear').parentElement.hidden = true;
  try {
    const db = await claude.use('db'), user = await claude.use('user');
    if (db && user) {
      const id = await user.id(), col = db.collection('data/users/' + id), local = profile;
      fbcol = db.collection('feedback'); setTimeout(reRules, 0);
      bankcol = db.collection('bank'); sentcol = db.collection('sentences');
      const docsOf = s => (Array.isArray(s) ? s : (s && s.docs) || []).map(d => typeof d.data === 'function' ? d.data() : d).filter(Boolean);
      bankcol.onSnapshot(s => docsOf(s).forEach(d => { if (d.k && Array.isArray(d.entries)) d.entries.forEach(e => { try { const w = clean({words: [e.w]}).words[0]; bankAdd(w, !!e.checked); } catch (err) {} }); }), () => {});
      sentcol.onSnapshot(s => docsOf(s).forEach(d => { if (d.k && d.a) { try { SENTS.set(d.k, clean(d.a)); } catch (err) {} } }), () => {});
      try { const q = JSON.parse(localStorage.getItem('fww-feedback') || '[]'); if (q.length) { for (const it of q) await fbcol.doc('fb-' + it.at + '-' + Math.random().toString(36).slice(2, 6)).set(it); localStorage.removeItem('fww-feedback'); } } catch (e) {}
      let first = true;
      store = {where: 'Saved to your account, so it follows you across devices.',
        load(){},
        async put(item){ await col.doc(item.k).set(item); },
        async del(k){ await col.doc(k).delete(); },
        async prof(p){ await col.doc('profile').set({k: 'profile', profile: p, at: Date.now()}); }};
      col.onSnapshot(s => {
        const docs = (Array.isArray(s) ? s : (s && s.docs) || []).map(d => typeof d.data === 'function' ? d.data() : d).filter(Boolean);
        const pd = docs.find(d => d.k === 'profile');
        if (pd) applyProfile(pd.profile);
        else if (first && Object.keys(local.vocab).length) saveProfile();
        first = false;
        saved = docs.filter(d => d.k && d.k !== 'profile' && d.a).sort((x, y) => (y.at || 0) - (x.at || 0));
        renderList(); updSave();
      }, () => {});
      $('where').textContent = 'Saved sentences, filterable by rule. ' + store.where;
    }
  } catch (e) {}
})();
if (document.fonts) document.fonts.ready.then(drawAll);
}

/* ---------- map background: one trip down Finland over the whole page ---------- */
(() => {
  const m = document.getElementById('map'); if (!m) return;
  let ticking = false;
  const place = () => {
    ticking = false;
    const vh = window.innerHeight, doc = document.documentElement.scrollHeight - vh, mh = m.getBoundingClientRect().height;
    const p = doc > 0 ? Math.min(1, Math.max(0, window.scrollY / doc)) : 0;
    m.style.transform = `translateY(${-p * Math.max(0, mh - vh)}px)`;
  };
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(place); } };
  window.addEventListener('scroll', req, {passive: true}); window.addEventListener('resize', req);
  new ResizeObserver(req).observe(document.body); place();
})();
