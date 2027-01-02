/* End of a chapter: three lanterns to light (the walk, the board and the story) before the next one opens.
   The engine is here. Each chapter's words, story and pictures are in ch1.js, ch2.js and so on, and the drawing kit
   is in art.js. app.js decides when a chapter's page opens, and keeps the lanterns with the rest of the progress. */
window.END_CHAPTERS = {};
// The sentences a chapter's page can use, straight from the checked bank. gaps: [place, other forms of the word]
window.endData = (pool, ch) => {
  const lc = s => s.toLowerCase(), forms = {}, you = new Set(); // you: both words for English "you", never offered against each other
  const spoken = w => w.parts.some(p => p.note && p.note.id === 'spoken'), all = pool.filter(i => /^c\d/.test(i.unit || '') && i.words && i.checked !== false);
  all.filter(i => +i.unit[1] <= ch).forEach(i => i.words.forEach(w => { if (spoken(w)) return; if (w.parts.some(p => p.note && p.note.id === 'verb-person' && /^you/i.test(p.note.sub))) you.add(lc(w.text)); (forms[lc(w.lemma)] = forms[lc(w.lemma)] || new Set()).add(lc(w.text)); }));
  const SKIP = ch === 1 ? /^(ei|minä|sinä|hän|me|te|he|se|tämä|kello|anna)$/ : /^(olla|ei|minä|sinä|hän|me|te|he|se|tämä|tuo|kello|mikä|kuka|jo|oma|ilta|aamu|lauantai|talvi|anna|aika)$/;
  return all.filter(i => i.unit.startsWith('c' + ch) && !i.id.includes('-pat-')).map(i => {
    const gaps = [];
    i.words.forEach((w, k) => { const f = [...(forms[lc(w.lemma)] || [])].filter(x => x !== lc(w.text) && !(you.has(x) && you.has(lc(w.text)))); if (f.length >= 2 && !SKIP.test(lc(w.lemma)) && !spoken(w) && /^[a-zåäö]/i.test(w.text) && !(k === 0 && /^[A-ZÅÄÖ]/.test(w.lemma))) gaps.push([k, f.slice(0, 5)]); });
    return {id: i.id, u: i.unit, fi: i.fi, en: i.en, alts: i.alts, w: i.words.map(w => w.text), gaps, ...(i.prompt ? {p: [i.prompt.fi, i.prompt.en]} : {})};
  });
};
// words that keep their capital when a sentence is broken into tiles
window.END_NAMES = /^(Mikko|Mikon|Mikolla|Anna|Annan|Annalla|Hannan|Liisa|Liisan|Pekka|Pekan|Ville|Villen|Aino|Ainon|Sari|Sarin|Tom|Tomin|Maija|Maijan|Oulu|Kiina|Ranska|Tukholma|Lapissa|Suomi|Suomen|Suomessa|Helsinki|Helsingin|Helsingissä|Turku|Turun|Turussa|Ruotsi|Ruotsin|Ruotsissa|Kanada|Kanadan|Viro|Viron|Espanja|Italia|Virtanen|Huoltoyhtiö)[,.!?]?$/;
function endOfChapter(no, api){
const {esc, shuffle, say, hasVoice, toTop} = api, DATA = window['CH' + no], $ = s => api.app.querySelector(s), $$ = s => [...api.app.querySelectorAll(s)];
const note = (good, head, body) => `<div class="note ${good ? 'ok' : 'no'}" role="status"><b class="h">${head}</b>${body}</div>`;
const st = api.lit(); // {course: {right, n}, board: true, story: true, units: {unit: share right on the last walk}}
// lights a lantern, and says so once; playing again never puts one out
const light = (k, v) => { const first = !st[k]; if (first || (v.right || 0) > (st[k].right || 0)) st[k] = v; api.save(st, k); const n = left(); return !first ? '' : n ? `${n === 2 ? 'One lantern is' : 'Two lanterns are'} lit.` : 'All three lanterns are lit.'; };
const left = () => ['course', 'board', 'story'].filter(k => !st[k]).length;
const back = f => { $('#back').onclick = f; };

/* ---------- pictures ---------- */
const trees = (y, n, s, c) => Array.from({length: n}, (_, i) => { const x = i * 400 / (n - 1) + ((i * 37) % 11) - 5, h = s * (.75 + ((i * 53) % 10) / 20); return `<path d="M${x} ${y - h}l${h * .28} ${h}h-${h * .56}z" fill="${c}"/>`; }).join('');
const lamp = (k, x, y) => `<path d="M${x} ${y - 26}v40" stroke="#0E2732" stroke-width="3"/><rect x="${x - 7}" y="${y - 30}" width="14" height="18" rx="3" fill="#29495A"/><g class="lamp l-${k}"><circle cx="${x}" cy="${y - 21}" r="30" fill="#FFC75A" opacity=".28"/><rect x="${x - 7}" y="${y - 30}" width="14" height="18" rx="3" fill="#FFD77E"/><path d="M${x - 5} ${y + 22}h10v24h-10z" fill="#FFC75A" opacity=".5"/></g>`;
const P = (x, y, c, h, o = {}) => `<g transform="translate(${x} ${y})${o.flip ? ' scale(-1 1)' : ''}"><path d="${o.run ? 'M-4 34L-20 56M4 34L18 50L30 46' : o.sit ? 'M-4 34H22V56M6 34H28V56' : 'M-6 34V64M6 34V64'}" stroke="#26364A" stroke-width="9" stroke-linecap="round" fill="none"/><rect x="-14" y="-2" width="28" height="40" rx="12" fill="${c}"/><path d="${o.run ? 'M-10 8L-26 20M10 8L26 2' : o.up ? 'M-11 8L-22 26M11 8L24 -8' : 'M-11 8L-20 28M11 8L22 24'}" stroke="${c}" stroke-width="8" stroke-linecap="round"/><circle cy="-18" r="14" fill="#F3C9A5"/><path d="M-15 -18Q-15 -35 0 -35T15 -18Q8 -27 -2 -26T-15 -18z" fill="${h}"/><path d="${o.sad ? 'M0 -10q4 -4 8 0' : 'M0 -12q4 4 8 0'}" stroke="#7A3B2E" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="1" cy="-19" r="1.6" fill="#26364A"/><circle cx="8" cy="-19" r="1.6" fill="#26364A"/></g>`;
const M = (x, y, o) => P(x, y, '#3E7CB1', '#5A3A22', o), LI = (x, y, o) => P(x, y, '#D9573F', '#E8B64A', o) ;
const TOM = (x, y, o) => P(x, y, '#E0A52E', '#B5482A', o);
const clk = (x, y, h, m, r = 16) => { const a = (h % 12 + m / 60) * 30 * Math.PI / 180, b = m * 6 * Math.PI / 180; return `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFF8E6" stroke="#26364A" stroke-width="${r / 7}"/><path d="M${x + Math.sin(a) * r * .5} ${y - Math.cos(a) * r * .5}L${x} ${y}L${x + Math.sin(b) * r * .78} ${y - Math.cos(b) * r * .78}" stroke="#26364A" stroke-width="${r / 7}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`; };
const clockFace = (h, m) => { const r = 60; return `<svg class="clock" viewBox="0 0 130 130" role="img" aria-label="A clock showing ${h}.${String(m).padStart(2, '0')}"><circle cx="65" cy="65" r="62" fill="#FFF8E6"/>${Array.from({length: 12}, (_, i) => { const a = i * Math.PI / 6; return `<text x="${65 + Math.sin(a) * 49}" y="${70 - Math.cos(a) * 49}" text-anchor="middle" font-size="14" font-weight="700" fill="#26364A" font-family="inherit">${i || 12}</text>`; }).join('')}<path d="M65 65l${Math.sin((h % 12 + m / 60) * Math.PI / 6) * 26} ${-Math.cos((h % 12 + m / 60) * Math.PI / 6) * 26}" stroke="#26364A" stroke-width="6" stroke-linecap="round"/><path d="M65 65l${Math.sin(m * Math.PI / 30) * 38} ${-Math.cos(m * Math.PI / 30) * 38}" stroke="#D9573F" stroke-width="4" stroke-linecap="round"/><circle cx="65" cy="65" r="4" fill="#26364A"/></svg>`; };
const V = s => `<svg viewBox="0 0 400 200" aria-hidden="true">${s}</svg>`, bed = (bl) => `<path fill="#7A4E36" d="M150 92h10v72h-10zM338 110h10v54h-10z"/><path fill="#FFF8E6" d="M158 118h60v22h-60z"/><path fill="${bl}" d="M196 120q70-22 144 4v28H158v-12h38z"/>`, asleep = `<g transform="translate(188 116) rotate(-72)"><circle r="14" fill="#F3C9A5"/><path d="M-15 0Q-15 -17 0 -17T15 0Q8 -9 -2 -8T-15 0z" fill="#5A3A22"/><path d="M0 1h4M7 1h4" stroke="#26364A" stroke-width="2"/></g>`;

const C = window.END_CHAPTERS[no]({trees, lamp, P, M, LI, TOM, clk, clockFace, V, bed, asleep}), {UNITS, WORDS, REPLY, STORY, PIC, SCENE, SPECIAL} = C, N = UNITS.length, TOTAL = N * 2 + 4, PASS = Math.ceil(TOTAL * (C.pass || .7)), LAST = UNITS[N - 1][0];
// how well a unit is going, from 0 (weak) to 2 (strong): the lesson scores, and the last walk if there was one
const strength = u => { const a = api.strength(u), b = (st.units || {})[u]; return b === undefined ? a : (a + b * 2) / 2; };

/* ---------- hub ---------- */
const IC = {c: '<path d="M28 9L45 40H11z" fill="none" stroke="#F0609E" stroke-width="5"/>', b: '<g fill="#F6B545"><rect x="8" y="8" width="18" height="18" rx="4"/><rect x="30" y="8" width="18" height="18" rx="4" opacity=".35"/><rect x="8" y="30" width="18" height="18" rx="4" opacity=".35"/><rect x="30" y="30" width="18" height="18" rx="4"/></g>', s: '<path d="M28 14Q18 6 6 10V44Q18 40 28 47Q38 40 50 44V10Q38 6 28 14zM28 14V47" fill="none" stroke="#9ADBA4" stroke-width="4.5" stroke-linejoin="round"/>'};
function hub(){
  const d = {c: !!st.course, b: !!st.board, s: !!st.story}, n = left(), gate = api.gate(); api.at('hub', '');
  const leg = (k, t, s, res) => `<button class="leg ${d[k] ? 'done' : ''}" data-k="${k}"><svg viewBox="0 0 56 56" aria-hidden="true">${k === 'c' && C.walk ? '<path d="M28 50V6M28 11h17l6 6-6 6H28zM28 27H12l-6 6 6 6h16z" fill="none" stroke="#F0809E" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/>' : IC[k]}</svg><div><b>${t}</b><span>${s}</span></div><i>${d[k] ? res : 'Start'}</i></button>`;
  api.app.innerHTML = `<div class="hero ${d.c ? 'lit-c' : ''} ${d.b ? 'lit-b' : ''} ${d.s ? 'lit-s' : ''} ${n ? '' : 'all'}">${SCENE}<button class="bk" id="back" aria-label="Back to the path">←</button><div class="ttl"><h1>Chapter ${no}</h1><p>${n === 3 ? 'Light all three lanterns to finish' : n ? `${n} ${n === 1 ? 'lantern' : 'lanterns'} to go` : 'All three lanterns are lit'}</p></div></div>
    ${leg('c', 'The walk', 'Every unit, with more on your weaker ones', d.c && `${st.course.right}/${st.course.n}`)}${leg('b', 'Clear the board', `${WORDS.length} words from the whole chapter`, 'Cleared')}${leg('s', 'The story', C.storyLine, 'Read')}
    ${gate ? `<button class="gate ${gate.open ? 'open' : ''}" id="gate">${gate.open ? `Go to chapter ${no + 1}: ${gate.title}` : `Chapter ${no + 1} opens when all three are done`}</button>` : ''}<p class="mute" id="gm" role="status">${n && gate && gate.open ? 'The next chapter is already open for you, so these are extra.' : ''}</p>`;
  back(api.close);
  $$('.leg').forEach(b => b.onclick = () => ({c: intro, b: board, s: story})[b.dataset.k]());
  if (gate) $('#gate').onclick = () => { if (gate.open) return api.next(); $('#gm').textContent = 'Still to do: ' + [!d.c && 'the walk', !d.b && 'the board', !d.s && 'the story'].filter(Boolean).join(', ') + '.'; };
  toTop();
}
function top(i, n, html){ api.app.innerHTML = `<div class="top"><button id="back" aria-label="Back">←</button><div class="bar"><i style="width:${i / n * 100}%"></i></div></div><div id="body">${html}</div><div id="fb"></div>`; back(hub); }
function next(fn, t = 'Next'){ $('#fb').insertAdjacentHTML('beforeend', `<div class="row"><button class="btn pri" id="nx">${t}</button></div>`); $('#nx').onclick = fn; $('#nx').scrollIntoView({block: 'nearest'}); }
function result(head, sub, extra = ''){ top(1, 1, `<h2>${head}</h2>${sub ? `<p class="mute">${sub}</p>` : ''}${extra}<div class="row"><button class="btn pri" id="sk">Back to the lanterns</button></div>`); $('#sk').onclick = hub; toTop(); }

/* ---------- 1 the course ---------- */
const CPS = [[62, 236], [48, 168], [112, 128], [70, 62], [150, 42], [218, 84], [196, 158], [276, 196]], CP = CPS.slice(0, N), START = [124, 262], FIN = [312, 72];
const line = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; return `M${a[0] + u[0] * 15} ${a[1] + u[1] * 15}L${b[0] - u[0] * 15} ${b[1] - u[1] * 15}`; };
function map(at, marks, full){
  const ring = (x, y, w, h) => Array.from({length: 5}, (_, i) => `<ellipse cx="${x}" cy="${y}" rx="${w * (1 - i * .18)}" ry="${h * (1 - i * .18)}" transform="rotate(${i * 7} ${x} ${y})"/>`).join('');
  const pts = [START, ...CP, FIN], p = at < 0 ? START : at >= N ? FIN : CP[at], box = full ? '0 0 360 300' : `${Math.max(0, Math.min(150, p[0] - 105))} ${Math.max(0, Math.min(225, p[1] - 38))} 210 75`;
  return `<div class="mapw ${full ? 'full' : ''}"><svg viewBox="${box}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Map of the course"><path fill="#F3EFD9" d="M0 0h360v300H0z"/><path fill="#CFE3B4" d="M0 0h110q30 60-20 90T0 130zM230 110q60-10 130 30v90q-70 10-110-20t-20-100z"/><path fill="#F7D98B" d="M130 190q50-20 80 20t-10 70h-60q-40-50-10-90z"/><path fill="#8CC7E0" stroke="#3A7FA3" stroke-width="1.5" d="M232 20q40-26 82 0t6 30q-30 6-50-2t-38-28zM8 190q20-12 30 8t-8 30-24-8 2-30z"/><g fill="none" stroke="#B9814A" stroke-width="1" opacity=".75">${ring(120, 78, 86, 52)}${ring(286, 150, 66, 60)}${ring(70, 210, 50, 36)}</g><path d="M0 284Q90 240 170 262T360 244" fill="none" stroke="#3B3B3B" stroke-width="2" stroke-dasharray="7 4"/>
  <g fill="none" stroke="#C2187A" stroke-width="2.6">${pts.slice(1).map((q, i) => `<path d="${line(pts[i], q)}"/>`).join('')}<path d="M${START[0]} ${START[1] - 13}l12 20h-24z"/><circle cx="${FIN[0]}" cy="${FIN[1]}" r="12"/><circle cx="${FIN[0]}" cy="${FIN[1]}" r="7.5"/></g>${CP.map((c, i) => { const m = marks[i]; return `<circle cx="${c[0]}" cy="${c[1]}" r="12" fill="${m === undefined ? 'none' : m >= 1 ? '#4FA36A' : m > 0 ? '#F6B545' : '#E0526A'}" fill-opacity=".85" stroke="#C2187A" stroke-width="2.6"/><text x="${c[0] + 15}" y="${c[1] - 9}" font-size="15" font-weight="800" fill="#C2187A" font-family="inherit">${i + 1}</text>`; }).join('')}${full ? '' : `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="#1B3C5E"/>`}</svg></div>`;
}
// A chapter can bring its own street to walk along (C.walk). Without one, the course uses the map.
let walkX = null;
function route(at, marks, full){ return C.walk ? C.walk.draw(at, marks, full) : map(at, marks, full); }
function stroll(at){
  const svg = $('#walk'); if (!svg) return; const to = C.walk.x(at), from = walkX === null ? to : walkX, me = $('#walker'); walkX = to;
  const put = (x, hop) => { svg.setAttribute('viewBox', C.walk.box(x)); me.setAttribute('transform', `translate(${x} ${C.walk.y - hop}) scale(.72)`); };
  if (from === to || matchMedia('(prefers-reduced-motion:reduce)').matches) return put(to, 0);
  const t0 = performance.now(); put(from, 0); (function step(t){ if (!svg.isConnected) return; const k = Math.min(1, Math.max(0, (t - t0) / 900)), e = k * k * (3 - 2 * k); put(from + (to - from) * e, k < 1 ? Math.abs(Math.sin(k * Math.PI * 5)) * 4 : 0); if (k < 1) requestAnimationFrame(step); })(t0);
}
function intro(){
  top(0, 1, `<h2>The walk</h2><p>${C.walk.intro} ${C.count} stops, one for each unit, with two questions at each. Then four more on the units you need most, going by your lesson scores and how the walk goes.</p><p class="mute">You need ${PASS} of ${TOTAL} right to light the lantern. If you miss it, you only redo the units that slipped.</p><div class="row"><button class="btn pri" id="go">Start walking</button></div>`);
  api.at('walk', 'the walk'); $('#go').onclick = () => { walkX = null; course(); }; toTop();
}
function question(u, kind, used){
  const all = DATA.filter(i => i.u === u && !used.has(i.id)), pool = shuffle(all.length ? all : DATA.filter(i => i.u === u)); let it;
  if (SPECIAL && u === SPECIAL.u && kind !== 'order') { const X = SPECIAL.of; it = pool.find(i => X[i.id]); if (it) { used.add(it.id); return {k: 'special', it, h: SPECIAL.show(X[it.id]), o: shuffle([it.fi, ...shuffle(DATA.filter(i => X[i.id] && i.id !== it.id)).slice(0, 2).map(i => i.fi)]), a: it.fi}; } }
  if (u === LAST && kind !== 'order') { const r = shuffle(REPLY.filter(x => !used.has(x[0])))[0]; if (r) { used.add(r[0]); return {k: 'reply', it: {fi: r[2], en: r[3]}, p: r, o: shuffle([r[2], r[4], r[5]]), a: r[2]}; } }
  if (kind === 'gap') { it = pool.find(i => i.gaps.length); if (it) { used.add(it.id); const g = shuffle(it.gaps)[0], w = it.w[g[0]], cap = /^[A-ZÅÄÖ]/.test(w) && g[0] === 0, c = x => cap ? x[0].toUpperCase() + x.slice(1) : x; return {k: 'gap', it, g, o: shuffle([w, ...shuffle(g[1]).slice(0, 2).map(c)]), a: w}; } }
  if (kind === 'order') { it = pool.find(i => i.w.length >= 3 && i.w.length <= 6); if (it) { used.add(it.id); return {k: 'order', it}; } }
  it = pool[0]; used.add(it.id); return {k: kind === 'hear' && hasVoice() ? 'hear' : 'read', it, o: shuffle([it.en, ...it.alts]), a: it.en};
}
// prev: the scores so far, when someone redoes only the units they slipped on
function course(prev){
  const used = new Set(), kinds = ['gap', 'read', 'order', 'hear'], run = {}, plan = []; if (prev) UNITS.forEach(([u], i) => { if (prev[u][0] < prev[u][1]) { for (let j = 0; j < prev[u][1]; j++) plan.push([u, i, kinds[(i + j * 2 + 1) % 4]]); run[u] = [0, 0]; } });
  else UNITS.forEach(([u], i) => { plan.push([u, i, i % 2 ? 'order' : 'gap'], [u, i, i % 2 ? 'gap' : i % 4 ? 'hear' : 'read']); run[u] = [0, 0]; });
  let i = 0, right = 0; const marks = []; let extra = !!prev; const LEN = prev ? plan.length : TOTAL, main = prev ? 99 : N * 2; if (prev) UNITS.forEach(([u], k) => { if (!run[u]) marks[k] = 1; });
  (function go(){
    if (i === N * 2 && !extra) { // the last four go to the weakest units: the starting score counts, and so does every miss on the way round
      extra = true; const rank = UNITS.map(([u], k) => [u, k, strength(u) - 1.2 * (run[u][1] - run[u][0]) + Math.random() * .01]).sort((a, b) => a[2] - b[2]); [0, 1, 2, 0].forEach((r, n) => plan.push([rank[r][0], rank[r][1], kinds[(n + 2) % 4]]));
      const names = rank.slice(0, 3).map(r => UNITS[r[1]][1]);
      top(N * 2, TOTAL, `${route(N, marks, true)}<h2 style="margin-top:14px">${C.walk ? 'A bit more practice' : `All ${C.count.toLowerCase()} controls found`}</h2><p>${C.walk ? 'You have done every unit. The last four questions are on' : 'Four questions left, on the units that need them most:'} <b>${names.join('</b>, <b>')}</b>.</p><div class="row"><button class="btn pri" id="go">${C.walk ? 'Carry on' : 'Run to the finish'}</button></div>`); $('#go').onclick = go; toTop(); return;
    }
    if (i >= plan.length) return done();
    const [u, n, kind] = plan[i], q = question(u, kind, used), it = q.it; api.at('walk', `the walk, ${UNITS[n][1]}: ${it.fi}`);
    const h = q.k === 'special' ? q.h : q.k === 'gap' ? `<p class="mute" style="margin-bottom:0">${esc(it.en)}</p><p class="q fi">${it.w.map((w, k) => k === q.g[0] ? '____' : esc(w)).join(' ')}</p>` : q.k === 'order' ? `<p class="mute" style="margin-bottom:0">Say it in Finnish</p><p class="q">${esc(it.en)}</p>` : q.k === 'reply' ? `<p class="mute" style="margin-bottom:0">Choose the answer that fits</p><p class="q fi">${esc(q.p[0])}</p>` : q.k === 'hear' ? `<p class="q">What did you hear?</p><div class="row" style="margin:0"><button class="btn" id="pl">Play again</button></div>` : `<p class="mute" style="margin-bottom:0">What does it mean?</p><p class="q fi">${esc(it.fi)}</p>`;
    top(i, LEN, `${route(i < main ? n : N, marks)}<p class="mute" style="margin:12px 0 0">${i < main ? `${C.walk ? 'Stop' : 'Control'} ${n + 1}` : C.walk ? 'A bit more practice' : 'To the finish'}: ${UNITS[n][1]}</p>${h}${q.k === 'order' ? '<div class="slots" id="sl"></div><div class="tiles" id="ti"></div><div class="row"><button class="btn pri" id="ck" disabled>Check</button></div>' : `<div class="list">${q.o.map(o => `<button class="t">${esc(o)}</button>`).join('')}</div>`}`);
    const fin = good => { run[u][1]++; if (good) { run[u][0]++; right++; } if (prev || (i < N * 2 && i % 2)) marks[n] = run[u][0] / run[u][1]; $$('#body button').forEach(b => { if (b.id !== 'pl') b.disabled = true; }); $('#fb').innerHTML = note(good, good ? 'Right.' : 'The answer:', `<div class="fi">${esc(it.fi)}</div>${esc(it.en)}`); say(it.fi); i++; next(go); };
    if (q.k === 'hear') { say(it.fi); $('#pl').onclick = () => say(it.fi, .8, true); }
    if (q.k === 'order') {
      const ans = it.w, tiles = shuffle(ans), got = [], lc = w => w === ans[0] && !window.END_NAMES.test(w) ? w.toLowerCase() : w;
      const draw = () => { $('#sl').innerHTML = got.map((k, j) => `<button class="t" data-j="${j}">${esc(lc(tiles[k]))}</button>`).join(''); $('#ti').innerHTML = tiles.map((w, k) => `<button class="t ${got.includes(k) ? 'used' : ''}" data-k="${k}" ${got.includes(k) ? 'disabled' : ''}>${esc(lc(w))}</button>`).join(''); $('#ck').disabled = got.length < tiles.length; $$('#sl .t').forEach(b => b.onclick = () => { got.splice(+b.dataset.j, 1); draw(); }); $$('#ti .t').forEach(b => b.onclick = () => { got.push(+b.dataset.k); draw(); }); }; draw();
      let moved = false; $('#ck').onclick = () => { const m = got.map(k => tiles[k]).join(' '), ok = m === ans.join(' '); if (!ok && !moved) { moved = true; $('#fb').innerHTML = note(false, 'The words are right, but the order is different.', 'Tap a word to take it out, and try once more.'); return; } fin(ok); };
    } else $$('.list .t').forEach(b => b.onclick = () => { const ok = b.textContent === q.a; $$('.list .t').forEach(x => { if (x.textContent === q.a) x.classList.add('ok'); }); if (!ok) b.classList.add('no'); fin(ok); });
    stroll(i < main ? n : N); toTop();
  })();
  function done(){
    if (prev) { right = 0; UNITS.forEach(([u]) => { run[u] = run[u] && run[u][0] > prev[u][0] ? run[u] : prev[u]; right += run[u][0]; }); UNITS.forEach(([u], k) => { marks[k] = run[u][0] / run[u][1]; }); }
    const pass = right >= PASS; st.units = {}; UNITS.forEach(([u]) => { st.units[u] = run[u][0] / run[u][1]; });
    const sub = pass ? light('course', {right, n: TOTAL}) : `You need ${PASS} to light the lantern.`, weak = UNITS.filter(([u]) => run[u][0] < run[u][1]).map(x => x[1]); if (!pass) api.save(st);
    result(`${right} of ${TOTAL} right`, sub, `${route(N, marks, true)}<div class="res">${UNITS.map(([u, t]) => { const p = run[u][0] / run[u][1]; return `<span>${t}</span><div class="b"><i class="${p < .7 ? 'lo' : ''}" style="width:${p * 100}%"></i></div><span>${run[u][0]}/${run[u][1]}</span>`; }).join('')}</div><p>${weak.length ? `Worth another look: <b>${weak.join('</b>, <b>')}</b>` : 'Every unit is solid.'}</p>${!pass ? `<div class="row"><button class="btn pri" id="redo">Redo ${weak.length === 1 ? 'that unit' : `those ${weak.length} units`}</button></div><p class="mute">You keep your marks for the rest.</p>` : ''}`);
    if ($('#redo')) $('#redo').onclick = () => { walkX = null; course(run); };
  }
}

/* ---------- 2 clear the board ---------- */
// A word is [dictionary form, English, sentence, place in it]. A fifth entry, {t, en, gap}, puts the form the sentence
// needs on the tile, and says whether the gap has only one answer on the board.
function board(){
  const W = WORDS.map(w => ({root: w[0], en: w[4] ? w[4].en : w[1], tile: w[4] ? w[4].t : w[0], forms: !!w[4], gap: w[4] ? w[4].gap : true, it: DATA.find(i => i.id === w[2]), at: w[3]}));
  const order = shuffle(W.map((_, i) => i)), tiles = shuffle(W.map((_, i) => i)), missed = new Set(), gone = new Set(), q = order.map((w, k) => [w, W[w].gap && (W[w].forms || k % 2) ? 'gap' : 'en']); let taps = 0;
  top(0, W.length, `<h2>Clear the board</h2><div class="ask" id="ask" aria-live="polite"></div><div class="grid">${PIC[C.boardPic].replace('<svg', '<svg preserveAspectRatio="xMidYMid slice"')}${tiles.map(w => `<button data-w="${w}">${esc(W[w].tile)}</button>`).join('')}</div><p class="mute" id="last" aria-live="polite" style="min-height:1.5em"></p>`);
  const full = x => x.tile.toLowerCase() === x.root.toLowerCase() ? `<b>${esc(x.tile)}</b>: ${esc(x.en)}` : `<b>${esc(x.tile)}</b>: ${esc(x.en)}, from <b>${esc(x.root)}</b>`;
  const go = () => {
    if (!q.length) { const sub = light('board', true); return setTimeout(() => { if (!here()) return; result(missed.size ? 'The board is clear' : 'Cleared without a miss', sub, `<p>${missed.size ? `These took more than one try: <b>${[...missed].map(w => esc(`${W[w].tile} (${W[w].en})`)).join(', ')}</b>.` : `${W.length} words in ${taps} taps.`}</p>`); }, 1400); }
    const [w, k] = q[0], x = W[w];
    $('#ask').innerHTML = k === 'en' ? `<small>Find the Finnish for</small><p class="q">${esc(x.en)}</p>` : `<small>${x.forms ? 'Which word is missing?' : 'Which word is missing? The board shows its dictionary form.'}</small><p class="q fi" style="font-size:21px">${x.it.w.map((y, j) => j === x.at ? '____' : esc(y)).join(' ')}</p>${x.forms ? `<small id="eng"><button style="border:0;background:none;color:#F6B545;padding:8px 0;min-height:44px;font-weight:600">Show the English</button></small>` : `<small>${esc(x.it.en)}</small>`}`;
    const e = $('#eng button'); if (e) e.onclick = () => { $('#eng').textContent = x.it.en; };
  };
  let busy = false; const grid = $('.grid'), here = () => grid.isConnected; api.at('board', 'the board');
  $('.grid').onclick = e => { const b = e.target.closest('button'); if (!b || busy || !q.length) return; taps++; const [w, k] = q[0], x = W[w], y = W[+b.dataset.w];
    if (y === x) { b.classList.add('gone'); b.disabled = true; gone.add(w); q.shift(); say(x.tile); $('#last').innerHTML = full(x); $('.bar i').style.width = gone.size / W.length * 100 + '%'; return go(); }
    b.classList.remove('shk'); void b.offsetWidth; b.classList.add('shk'); busy = true; missed.add(w); q.shift(); q.splice(Math.min(3, q.length), 0, [w, k === 'en' && x.gap ? 'gap' : 'en']);
    $('#ask').insertAdjacentHTML('beforeend', `<small style="color:#FF9DAA">You tapped ${full(y)}. The one you want is marked, and it will come back.</small>`);
    const t = $(`[data-w="${w}"]`); t.classList.add('mark'); setTimeout(() => { if (!t.isConnected) return; t.classList.remove('mark'); busy = false; go(); }, 3200); };
  go(); toTop();
}

/* ---------- 3 the story ---------- */
function story(){
  let i = 0, right = 0, k = 0; const ASKED = STORY.reduce((n, s) => n + (s.qs ? s.qs.length : 1), 0); const ln = ([w, f, e]) => `<button class="ln ${w ? 'say' : ''} ${w === C.me ? 'me' : ''}" data-f="${esc(f)}">${w ? `<u>${w}</u>` : ''}<span lang="fi">${esc(f)}</span><em hidden>${esc(e)}</em></button>`, wire = () => $$('.ln').forEach(b => b.onclick = () => { const e = b.querySelector('em'); e.hidden = !e.hidden; if (!e.hidden) say(b.dataset.f, 1, true); });
  (function go(){
    if (i >= STORY.length) return result(`${right} of ${ASKED} right first time`, light('story', true), `<p>${C.hook}</p>`);
    api.at('story', `the story, scene ${i + 1}`); const sc = STORY[i], s = sc.qs ? sc.qs[k] : sc, last = !sc.qs || k === sc.qs.length - 1; let miss = 0;
    const task = `<p class="q" style="margin-top:0;font-size:20px">${esc(s.q)}</p>${s.qe ? `<button class="ln" style="padding:0 0 6px;font-size:15px;color:#F6B545" data-f="${esc(s.q)}">Show the English<em hidden>${esc(s.qe)}</em></button>` : ''}${s.menu ? `<div class="board" style="margin-bottom:12px">${s.menu.map(m => `<button disabled><span>${m[0]}</span><span>${m[1]}</span></button>`).join('')}</div>` : ''}${s.gap ? `<p class="q fi" id="gp">${s.gap}</p>` : ''}${s.build ? '<div class="slots" id="sl"></div><div class="tiles" id="ti"></div><div class="row"><button class="btn pri" id="ck" disabled>Check</button></div>' : s.board ? `<div class="board">${s.board.map(t => `<button data-o="${t}"><span>${s.row}</span><span>${t}</span></button>`).join('')}</div>` : `<div class="list">${shuffle(s.o).map(o => `<button class="t" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`}`;
    if (!k) top(i, STORY.length, `<div class="pic">${PIC[i]}</div><p class="mute" style="margin:8px 0 0">${i ? `Scene ${i + 1}` : C.title + '. Tap a line to hear it and see the English.'}</p>${sc.l.map(ln).join('')}<div class="task">${task}</div>`);
    else { if (sc.qs[k - 1].then) $('.task').insertAdjacentHTML('beforebegin', sc.qs[k - 1].then.map(ln).join('')); $('.task').innerHTML = task; $('#fb').innerHTML = ''; } wire();
    const good = () => { if (!miss) right++; $$('.task button').forEach(b => b.disabled = true); if (s.gap) { $('#gp').textContent = s.gap.replace('____', s.o[0]); say(s.gap.replace('____', s.o[0])); } $('#fb').innerHTML = note(true, 'Right.', esc(s.why)) + (last && sc.end ? sc.end.map(ln).join('') : ''); if (last && sc.endPic !== undefined) $('.pic').innerHTML = PIC[sc.endPic]; wire(); if (last) { i++; k = 0; } else k++; next(go, !last ? 'One more question' : i < STORY.length ? 'Next scene' : 'The end'); if (last && sc.endPic !== undefined) toTop(); };
    const bad = t => { miss++; $('#fb').innerHTML = note(false, 'Not quite.', miss > 1 ? esc(s.why) : t); };
    $$('[data-o]').forEach(b => b.onclick = () => { if (b.dataset.o === (s.a || s.o[0])) { b.classList.add('ok'); good(); } else { b.classList.add('no'); b.disabled = true; bad('Read the lines above once more. Tap one for the English.'); } });
    if (s.build) { const tiles = shuffle([...s.build, ...s.extra]), got = []; const draw = () => { const b = (k, a) => `<button class="t ${a && got.includes(k) ? 'used' : ''}" data-k="${k}" ${a && got.includes(k) ? 'disabled' : ''}>${esc(tiles[k])}</button>`; $('#sl').innerHTML = got.map(k => b(k)).join(''); $('#ti').innerHTML = tiles.map((_, k) => b(k, 1)).join(''); $('#ck').disabled = !got.length; $$('#sl .t').forEach(x => x.onclick = () => { got.splice(got.indexOf(+x.dataset.k), 1); draw(); }); $$('#ti .t').forEach(x => x.onclick = () => { got.push(+x.dataset.k); draw(); }); }; draw();
      $('#ck').onclick = () => { const m = got.map(k => tiles[k]); if (m.join(' ') === s.build.join(' ')) { say(m.join(' ')); good(); } else { $$('#sl .t').forEach((x, j) => x.classList.add(s.extra.includes(m[j]) ? 'no' : m[j] === s.build[j] ? 'ok' : 'x')); bad(m.some(x => s.extra.includes(x)) ? 'A red word has the wrong form for this sentence.' : m.length < s.build.length ? 'Some words are missing.' : 'The words are right, but the order is different.'); } }; }
    if (!k) toTop(); else $('.task').scrollIntoView({block: 'nearest'});
  })();
}
return {hub, SCENE, card: C.card, C, DATA};
}
