/* End of chapter 1: Tom's first day on the course */
window.END_CHAPTERS[1] = base => {
const A = window.END_ART(base), {V, TOM, AN, PEK, W, B, txt} = A, w = A.w(1);
const UNITS = [['c1a', 'Hello and thank you'], ['c1b', 'Days and numbers'], ['c1c', 'I am, you are'], ['c1d', 'Long and short sounds'], ['c1e', 'Meeting the class']];
const WORDS = [w('kiitos', 'thank you', 'a2-1', 'kiitos'), w('näkemiin', 'goodbye', 'a4-1', 'näkemiin', 0), w('anteeksi', 'sorry', 'a2-3', 'anteeksi', 0), w('tervetuloa', 'welcome', 'a3-4', 'tervetuloa'),
 w('maanantai', 'Monday', 'b1-1', 'maanantai', 0), w('tiistai', 'Tuesday', 'b1-2', 'tiistai', 0), w('huomenna', 'tomorrow', 'b1-2', 'huomenna', 0), w('lauantai', 'on Saturday', 'b2-3', 'lauantaina', 0), w('viisi', 'five', 'b3-2', 'viisi'),
 w('opiskelija', 'student', 'c1-2', 'opiskelija', 0), w('opettaja', 'teacher', 'c2-1', 'opettaja', 0), w('koti', 'at home', 'c3-2', 'kotona', 0), w('työ', 'at work', 'b2-2', 'töissä', 0), w('täällä', 'here', 'c4-1', 'täällä', 0), w('mutta', 'but', 'c6-3', 'mutta'), w('uusi', 'new', 'c2-3', 'uusi', 0),
 w('tuuli', 'wind', 'd1-2', 'tuuli', 0), w('tuli', 'fire', 'd1-1', 'tuli', 0), w('kala', 'fish', 'd2-2', 'kala', 0), w('pieni', 'small', 'd2-3', 'pieni'), w('lämmin', 'warm', 'd3-3', 'lämmin'),
 w('entä', 'and (what about)', 'e1-2', 'entä'), w('samoin', 'likewise', 'e1-3', 'samoin', 0), w('kiva', 'nice', 'e2-1', 'kiva')];
const REPLY = A.replies(1, [['e1-1', 'Kiitos, hyvää.', 'Hän on opettaja.'], ['e1-2', 'Olen uusi opiskelija.', 'Näkemiin!'], ['e1-3', 'Ole hyvä!', 'Olen töissä.'], ['e2-3', 'Huomenta!', 'Tänään on maanantai.']]);
const class_ = A.room('#DDE8D5', '#B98A5E', 0) + `<path fill="#2F5D50" stroke="#7A4E36" stroke-width="5" d="M120 20h160v62H120z"/>`, yard = A.out('#BFE2EC', '#C9C1AF', A.sun(50, 34) + A.cloud(280, 14)), school = `<g transform="translate(222 -24) scale(1.45)">${W.school(0)}</g>`;
const PIC = [
 V(`${yard}${school}${PEK(190, 98, {flip: 1, up: 1})}${TOM(96, 98, {})}${B(66, 104, 'Huomenta!', 0)}`),
 V(`${A.room('#E6DCC6', '#9C7B5A', 0)}${[6, 7, 8].map((n, i) => `<path fill="#7A4E36" d="M${150 + i * 84} 42h54v108h-54z"/><circle cx="${196 + i * 84}" cy="100" r="3.5" fill="#FFD05A"/><path fill="#FFF8E6" d="M${164 + i * 84} 54h26v22h-26z"/>${txt(177 + i * 84, 71, n, 17, '#26364A')}`).join('')}${TOM(84, 98, {})}`),
 V(`${class_}${txt(200, 58, 'Pekka', 28, '#F4F1E6')}${PEK(92, 98, {up: 1})}${TOM(286, 100, {flip: 1})}${AN(344, 100, {flip: 1})}`),
 V(`${A.room('#DDE8D5', '#B98A5E')}<path fill="#DDE8D5" d="M196 20h8v58h-8z"/><path d="M258 34q24-12 44 0t44 0M262 52q20-10 36 0t36 0M258 70q18-9 32 0t32 0" stroke="#7FB2C6" stroke-width="5" fill="none" stroke-linecap="round"/>${AN(92, 98, {sad: 1, up: 1})}${TOM(330, 98, {flip: 1})}`),
 V(`${class_}${txt(200, 56, 'Tauko', 26, '#F4F1E6')}${AN(112, 98, {up: 1})}${TOM(288, 98, {flip: 1})}${A.table(150, 172, 100)}${A.cup(166, 120)}${A.cup(216, 120)}`),
 V(`${A.out('#F0B98A', '#8F8A80', A.sun(70, 118, 20))}${school}${PEK(210, 98, {flip: 1, up: 1})}${TOM(92, 98, {up: 1, flip: 1})}${AN(146, 98, {})}`)];
// Each scene practises one unit, in order.
const STORY = [
 {l: [['', 'Tom on uusi opiskelija.', 'Tom is a new student.'], ['Pekka', 'Huomenta ja tervetuloa!', 'Morning, and welcome!']], qs: [
   {q: 'What does Tom say?', o: ['Huomenta!', 'Hyvää yötä!', 'Kippis!'], why: 'It is morning. Hyvää yötä is good night, and kippis is cheers.', then: [['Tom', 'Huomenta!', 'Morning!'], ['Pekka', 'Mitä kuuluu?', 'How are you?']]},
   {q: 'And now?', o: ['Kiitos, hyvää.', 'Ole hyvä.', 'Näkemiin.'], why: 'Fine, thanks. Ole hyvä is for handing someone something, or you\'re welcome.'}]},
 {l: [['', 'Tänään on maanantai.', 'Today is Monday.'], ['', 'Kurssi on tänään huoneessa seitsemän.', 'The course is in room seven today.']], qs: [
   {q: 'Which door is it?', o: ['7', '6', '8'], why: 'seitsemän is seven. kuusi is six, and kahdeksan is eight.'},
   {q: 'Tomorrow is Tuesday.', gap: 'Huomenna on ____.', o: ['tiistai', 'torstai', 'sunnuntai'], why: 'tiistai is Tuesday. torstai is Thursday.'}]},
 {l: [['Pekka', 'Hei! Minä olen Pekka. Olen opettaja.', "Hi! I'm Pekka. I'm a teacher."]], qs: [
   {q: "I'm Tom.", gap: 'Minä ____ Tom.', o: ['olen', 'olet', 'on'], why: 'minä olen, sinä olet, hän on.', then: [['Tom', 'Hei! Minä olen Tom.', "Hi! I'm Tom."]]},
   {q: "Tom and Anna are students. They're here today.", gap: 'He ____ täällä tänään.', o: ['ovat', 'olemme', 'on'], why: 'he (they) goes with ovat. me (we) goes with olemme.'}]},
 {l: [['Anna', 'Tuuli on kylmä!', 'The wind is cold!']], qs: [
   {q: 'What is cold?', o: ['The wind', 'The fire', 'The day'], why: 'tuuli, with a long uu, is wind.'},
   {q: 'So which word is fire?', o: ['tuli', 'tuuli', 'tulli'], why: 'tuli has a short u and a short l. tulli, with a long l, is a real word too: customs.'}]},
 {l: [['Anna', 'Hei! Minä olen Anna. Kuka sinä olet?', "Hi! I'm Anna. Who are you?"]], qs: [
   {q: "I'm Tom, a new student.", build: ['Olen', 'Tom,', 'uusi', 'opiskelija.'], extra: ['Olet', 'opettaja.'], why: 'olen already says I, so you can leave minä out.', then: [['Tom', 'Olen Tom, uusi opiskelija.', "I'm Tom, a new student."], ['Anna', 'Hauska tutustua!', 'Nice to meet you!']]},
   {q: 'What does Tom answer?', o: ['Samoin, hauska tutustua!', 'Anteeksi, näkemiin!', 'Hyvää yötä, Anna!'], why: 'samoin is likewise, or you too.'}]},
 {l: [['Pekka', 'Kiitos! Huomenna olemme taas täällä.', "Thank you! Tomorrow we're here again."]], q: "It's time to go home. What does Tom say?", o: ['Kiitos, näkemiin!', 'Huomenta, Pekka!', 'Tervetuloa!'], why: 'näkemiin is goodbye. huomenta is only for the morning.', end: [['Anna', 'Hei hei, huomiseen!', 'Bye bye, see you tomorrow!']]}
];
const birch = (x, h) => `<path fill="#E9E4D6" d="M${x} ${176 - h}h7v${h}h-7z"/><path stroke="#4A4A5A" stroke-width="2" d="M${x} ${186 - h}h5M${x + 2} ${200 - h}h5M${x} ${150}h4"/><circle cx="${x + 3}" cy="${170 - h}" r="22" fill="#D98A3D"/><circle cx="${x - 12}" cy="${182 - h}" r="14" fill="#C9702F"/><circle cx="${x + 18}" cy="${182 - h}" r="14" fill="#E5A64B"/>`;
const lit = (x, y, a, b) => `<rect x="${x}" y="${y}" width="${a}" height="${b}" fill="#2B3A55"/><rect class="aur" x="${x}" y="${y}" width="${a}" height="${b}" fill="#FFD77E"/>`;
const SCENE = A.scene({n: 1, label: 'A school on an autumn evening, with three lanterns along the path', sky: ['#2A3A6B', '#A0567A', '#FFB27A'], ground: '#5B5A4A',
 back: `<path fill="#6A4670" d="M0 150q80-30 170-8t230-12v46H0z"/><path fill="#9C463F" d="M176 92h196v84H176z"/><path fill="#6E2F2E" d="M166 94l108-44 108 44z"/><path fill="#9C463F" d="M262 34h24v30h-24z"/><path fill="#6E2F2E" d="M258 36l16-16 16 16z"/><circle cx="274" cy="78" r="8" fill="#FFF8E6"/>${[0, 1, 2, 4, 5, 6].map(i => lit(188 + i * 26, 104, 15, 20) + lit(188 + i * 26, 138, 15, 20)).join('')}<path fill="#F4E6CF" d="M262 136h24v40h-24z"/>${birch(40, 86)}${birch(120, 66)}`,
 front: `<path fill="#8A8272" d="M262 172h26l40 48H200z"/><g class="aur"><path fill="#F6B545" d="M188 176h172v24H188z"/><path stroke="#5A3A22" stroke-width="4" d="M190 174v46M358 174v46"/>${txt(274, 193, 'Tervetuloa!', 17, '#1A2A30')}</g><g fill="#E5A64B"><circle cx="40" cy="206" r="3"/><circle cx="96" cy="196" r="3"/><circle cx="150" cy="210" r="3"/><circle cx="380" cy="204" r="3"/></g>`});
return {UNITS, WORDS, REPLY, STORY, PIC, SCENE, count: 'Five', prior: [2, 1, 1, 0, 2], next: 'Minkämaalainen sinä olet?', boardPic: 4, me: 'Tom', title: 'Tervetuloa kurssille', storyLine: "Tom's first day on the course, in six scenes", hook: 'In chapter 2 Tom meets two new friends at the harbour.', pass: .8, card: 'The first day',
 walk: A.walk('TOM', [x => W.block(x, '#D98F7A'), x => W.trees(x, '#D98A3D', '#C9702F'), x => W.shop(x, '#6E8FB5', '#F6B545', 'Kahvila'), x => W.stop(x), x => W.trees(x, '#E5A64B', '#D98A3D'), x => W.school(x)], {intro: 'Walk with Tom from home to his first class.', end: 'the school', extra: A.clouds()})};
};
