/* End of chapter 4: a present for Gran */
window.END_CHAPTERS[4] = base => {
const A = window.END_ART(base), {V, M, LI, TOM, MU, CLERK, W, B, txt} = A, w = A.w(4);
const UNITS = [['c4a', 'My family'], ['c4b', 'Married, single, working, retired'], ['c4c', 'The partitive'], ['c4d', 'Minulla on: I have'], ['c4e', 'What people are like'], ['c4f', 'Colours and clothes'], ['c4g', 'Liking and loving'], ['c4h', 'In the clothes shop']];
const WORDS = [w('perhe', 'my family', 'a1-1', 'perheeni', 0), w('veli', 'my brother', 'b2-3', 'veljeni', 0), w('vielä', 'still', 'a1-5', 'vielä'),
 w('naimisissa', 'married', 'b1-1', 'naimisissa', 0), w('eläke', 'retired', 'b2-2', 'eläkkeellä', 0), w('yksin', 'alone', 'b3-5', 'yksin'),
 w('poika', 'boys (after a number)', 'c1-1', 'poikaa', 0), w('päivä', 'days (after a number)', 'c2-4', 'päivää'), w('kieli', 'languages (after a number)', 'c4-1', 'kieltä'),
 w('minä', 'I (with on, I have)', 'd1-1', 'minulla'), w('kylmä', 'cold', 'd2-5', 'kylmä', 0), w('auto', 'car (after ei ole)', 'd3-1', 'autoa'),
 w('parta', 'beard', 'e1-2', 'parta'), w('surullinen', 'sad', 'e3-4', 'surullinen', 0), w('nuori', 'young', 'e4-4', 'nuori', 0),
 w('sininen', 'blue (more than one)', 'f1-2', 'siniset'), w('päällä', 'on (wearing)', 'f2-1', 'päällä'), w('liian', 'too (too much)', 'f4-4', 'liian', 0),
 w('pitää', 'I like', 'g3-2', 'pidän'), w('rakastaa', 'loves', 'g3-3', 'rakastaa'), w('tee', 'tea (with like)', 'g1-2', 'teestä'),
 w('kenkä', 'shoes', 'h2-3', 'kengät'), w('kallis', 'expensive', 'h3-1', 'kallis', 0), w('lahja', 'a present (with look for)', 'h3-5', 'lahjaa', 0)];
const REPLY = A.replies(4, [['h1-1', 'Koko M, kiitos.', 'Kortilla, kiitos.'], ['h1-2', 'Se on sininen.', 'Kuusikymmentä euroa.'], ['h3-4', 'Koko M, kiitos.', 'Sovituskoppi on tuolla.'], ['h4-3', 'Se on liian pieni.', 'Etsin mekkoa.']]);
const cafe = A.room('#F1DDBD', '#9C6B4A', 0), frame = (s, x = 176) => `<path fill="#8A5A3B" d="M${x} 12h130v92H${x}z"/><path fill="#DCEBEF" d="M${x + 7} 19h116v78H${x + 7}z"/><g transform="translate(${x} 20)">${s}</g>`, small = (f, x, o = {}) => `<g transform="translate(${x} 37) scale(.58)">${f(0, 0, o)}</g>`;
const DAD = (x, y, o) => base.P(x, y, '#4F8A5B', '#6B5A4A', o), MUM = (x, y, o) => base.P(x, y, '#E0A04A', '#C98A3A', o), pair = `${M(66, 98, {up: 1})}${TOM(126, 98, {flip: 1})}`;
const shop = A.room('#E7DDF0', '#A98BB0', 0) + A.rail(['#E0526A', '#4B7FB5', '#F6B545', '#4FA36A'], 272);
const PIC = [
 V(`${cafe}${pair}${frame(small(MU, 20) + small(DAD, 42) + small(MUM, 64) + small(M, 86) + small(LI, 108))}`),
 V(`${cafe}${pair}${frame(`<g transform="translate(62 18) scale(1)">${MU(0, 10, {up: 1})}</g>`)}`),
 V(`${cafe}${pair}${frame(small(MU, 24) + A.cat(56, 74, '#E08A3C', .8) + A.cat(82, 74, '#4A4A55', .8) + `<g transform="translate(104 74)" fill="#8A5A3B"><path d="M-10 0v-16h20v16h-5v-8h-10v8z"/><circle cx="12" cy="-19" r="7"/></g>`)}`),
 V(`${cafe}${M(90, 98, {up: 1, sad: 1})}${TOM(300, 98, {flip: 1, up: 1})}${B(112, 130, 'Voi ei!', 1)}`),
 V(`${A.out('#BFE2EC', '#C9C1AF', A.sun(40, 34) + A.cloud(140, 10))}<g transform="translate(276 30)">${W.shop(0, '#8E6FA8', '#E0526A', 'Vaatteet')}</g>${M(108, 98, {})}${TOM(180, 98, {})}`),
 V(`${shop}${M(70, 98, {})}${TOM(136, 98, {up: 1})}<path fill="#7A4E36" d="M186 138h64v30h-64z"/><path fill="#D9364C" d="M192 138q0-12 10-10l12 6v4zM222 138q0-12 10-10l12 6v4z"/>`),
 V(`${shop}${M(150, 98, {})}${TOM(66, 98, {up: 1})}<path d="M86 88q10 14 24 0l6 34h-9l-5-22q-6 4-11 0z" fill="#4B7FB5"/>`),
 V(`${shop}<path fill="#7A4E36" d="M176 116h86v54h-86z"/>${M(92, 98, {})}${TOM(36, 98, {})}<g transform="translate(0 0)">${CLERK(222, 78, {flip: 1, up: 1})}</g><path fill="#8A5A3B" d="M172 112h94v60h-94z"/><path fill="#4B7FB5" d="M196 104h40v8h-40z"/>`),
 V(`${A.room('#F4D9C6', '#9C6B4A', 0)}<path d="M20 14Q110 54 200 14T380 14" fill="none" stroke="#8A5A3B" stroke-width="2"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<path fill="${['#E0526A', '#F6B545', '#4B7FB5', '#4FA36A'][i % 4]}" d="M${36 + i * 38} ${i % 4 === 1 || i % 4 === 2 ? 33 : 24}h20l-10 17z"/>`).join('')}${LI(50, 98, {up: 1})}${M(110, 98, {up: 1})}${TOM(350, 98, {flip: 1, up: 1})}${MU(240, 98, {})}<path d="M228 92q12 10 24 0l3 32h-8l-3-22q-5 3-10 0z" fill="#4B7FB5"/>${A.table(270, 172, 50)}${A.cake(269, 120)}`)];
const STORY = [
 {l: [['', 'Mikko ja Tom ovat kahvilassa.', 'Mikko and Tom are in a café.'], ['Mikko', 'Tämä on minun perheeni. Liisa on pikkusiskoni.', 'This is my family. Liisa is my little sister.']], qs: [
   {q: 'Kuka Liisa on?', qe: 'Who is Liisa?', o: ['Mikon sisko.', 'Mikon äiti.', 'Tomin sisko.'], why: "Mikon sisko is Mikko's sister. Mikko becomes Mikon."},
   {q: 'Mikko points at his father. What does he say?', o: ['Tuo on isäni.', 'Tuo on isäsi.', 'Tuo on isänsä.'], why: '-ni is my: isäni. isäsi is your father.'}]},
 {l: [['Tom', 'Kuka tuo on?', 'Who is that?'], ['Mikko', 'Hän on mummini.', "She's my gran."], ['Tom', 'Onko mummisi töissä?', 'Does your gran work?']], q: "No, she's retired.", build: ['Ei,', 'hän', 'on', 'eläkkeellä.'], extra: ['En,', 'töissä.'], why: 'ei is no for she. eläkkeellä is retired, and töissä is at work.'},
 {l: [['Mikko', 'Mummi asuu maalla.', 'Gran lives in the country.']], qs: [
   {q: 'She has two cats and a dog there.', gap: 'Siellä on kaksi ____ ja yksi koira.', o: ['kissaa', 'kissat', 'kissan'], why: 'After a number from two up, the thing is in the partitive: kaksi kissaa.'},
   {q: 'There are five people in the family.', gap: 'Perheessä on viisi ____.', o: ['ihmistä', 'ihmiset', 'ihminen'], why: 'viisi takes the partitive: ihminen, viisi ihmistä.'}]},
 {l: [['Mikko', 'Voi ei! Mummilla on huomenna syntymäpäivä!', "Oh no! It's Gran's birthday tomorrow!"]], qs: [
   {q: "I don't have a present!", gap: 'Minulla ei ole ____!', o: ['lahjaa', 'lahja', 'lahjan'], why: 'After ei ole, the missing thing is in the partitive.', then: [['Mikko', 'Minulla ei ole lahjaa!', "I don't have a present!"]]},
   {q: 'Tom has an idea. What does he say?', o: ['Minulla on idea!', 'Minä on idea!', 'Minun on idea!'], why: 'I have is minulla on.'}]},
 {l: [['Tom', 'Millainen mummi on?', 'What is Gran like?'], ['Mikko', 'Hän on pieni ja pirteä, ja hän on tosi puhelias!', "She's small and lively, and she's really talkative!"]], qs: [
   {q: 'What does Mikko say about Gran?', o: ['She talks a lot.', 'She is quiet.', 'She is tired.'], why: 'puhelias is talkative. hiljainen is quiet, and väsynyt is tired.'},
   {q: 'Gran has grey hair.', gap: 'Mummilla on ____ tukka.', o: ['harmaa', 'harmaat', 'harmaan'], why: 'Hair is one thing in Finnish, so the colour is singular: harmaa tukka.'}]},
 {l: [['Tom', 'Nämä kengät ovat hyvät.', 'These shoes are good.'], ['Mikko', 'Mutta ne ovat liian kalliit.', "But they're too expensive."]], q: 'The shoes are red.', gap: 'Kengät ovat ____.', o: ['punaiset', 'punainen', 'punaista'], why: 'Two shoes, so the colour takes -t as well: punaiset.'},
 {l: [['Tom', 'Tämä huivi on kaunis! Pitääkö mummi sinisestä?', 'This scarf is beautiful! Does Gran like blue?']], qs: [
   {q: 'Yes, Gran likes blue a lot.', gap: 'Joo, mummi pitää ____ paljon.', o: ['sinisestä', 'sininen', 'sinistä'], why: 'pitää, when it means like, takes -sta or -stä.'},
   {q: "But she doesn't like red.", build: ['Mutta', 'hän', 'ei', 'pidä', 'punaisesta.'], extra: ['pitää', 'punainen.'], why: 'pitää becomes ei pidä: t softens to d, and the ending goes.'}]},
 {l: [['Myyjä', 'Voinko auttaa?', 'Can I help you?']], qs: [
   {q: 'What does Mikko say?', o: ['Kiitos, otan tämän huivin.', 'Kiitos, koko on M.', 'Kiitos samoin! Näkemiin!'], why: "Thanks, I'll take this scarf. näkemiin is goodbye.", then: [['Mikko', 'Kiitos, otan tämän huivin.', "Thanks, I'll take this scarf."], ['Myyjä', 'Se maksaa kolmekymmentäviisi euroa.', "That's thirty-five euros."]]},
   {q: 'How much is it?', o: ['35 €', '53 €', '13,50 €'], why: 'kolmekymmentä is thirty, and viisi is five.'}], endPic: 8, end: [['Mummi', 'Voi, kiitos! Se on kaunis.', "Oh, thank you! It's beautiful."], ['Mummi', 'Kuka tämä nuori mies on?', 'Who is this young man?'], ['Mikko', 'Hän on Tom, minun ystäväni.', "He's Tom, my friend."]]}
];
const lw = (x, y, a = 18, b = 20) => `<rect x="${x}" y="${y}" width="${a}" height="${b}" fill="#2B3A55"/><rect class="aur" x="${x}" y="${y}" width="${a}" height="${b}" fill="#FFD77E"/>`, who = (f, x, k = .42) => `<g class="aur"><g transform="translate(${x} ${176 - 64 * k}) scale(${k})">${f(0, 0, {up: x % 2})}</g></g>`;
const SCENE = A.scene({n: 4, label: "Gran's yellow house in the country at dusk, with three lanterns by the gate", sky: ['#2F4A7A', '#8C6A9A', '#FFC58F'], ground: '#4F7A4A',
 back: `<path fill="#5A5F86" d="M0 146q60-34 140-14t130-16q80-10 130 24v36H0z"/>${A.tree(40, 176, '#2F6A4A', 1.25)}${A.tree(372, 176, '#2F6A4A', 1.1)}<path fill="#E0A83C" d="M138 96h168v80H138z"/><path fill="#7A3A36" d="M124 98l98-54 98 54z"/><path fill="#7A3A36" d="M270 48h16v30h-16z"/>${lw(154, 112)}${lw(182, 112)}${lw(262, 112)}<path fill="#fff" d="M210 124h30v52h-30z"/><path fill="#8A4A3A" d="M214 128h22v48h-22z"/>${lw(213, 70, 20, 16)}`,
 front: `<path fill="#C9B58A" d="M212 174h26l30 46h-84z"/>${[['#E0526A', 20], ['#F6B545', 46], ['#F7A8B8', 318], ['#E0526A', 346], ['#F6B545', 376]].map(([c, x]) => `<path stroke="#2F5A34" stroke-width="2.5" d="M${x} 212v-14"/><circle cx="${x}" cy="196" r="5" fill="${c}"/>`).join('')}<path d="M138 168Q222 196 306 168" fill="none" stroke="#3A2A3A" stroke-width="1.5"/><g class="aur">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const x = 150 + i * 21, t = (x - 138) / 168; return `<path fill="${['#E0526A', '#F6B545', '#9BE7C4', '#8DB8F0'][i % 4]}" d="M${x - 7} ${168 + 56 * t * (1 - t)}h14l-7 12z"/>`; }).join('')}</g>${who(M, 320)}${who(LI, 341)}${who(TOM, 118)}${who(MU, 99)}`});
return {UNITS, WORDS, REPLY, STORY, PIC, SCENE, count: 'Eight', prior: [2, 2, 0, 1, 2, 2, 1, 2], next: 'Tavallinen päivä', boardPic: 8, me: 'Mikko', title: 'Mummin lahja', storyLine: 'A present for Gran, in eight scenes', hook: 'In chapter 5 Mikko has a bad Monday.', pass: .8, card: "Gran's birthday",
 walk: A.walk('M', [x => W.block(x, '#8FB3A3'), x => W.shop(x, '#8E6FA8', '#E0526A', 'Vaatteet'), x => W.bus(x), x => W.church(x), x => W.sea(x), x => W.firs(x, '#3F7A5E', '#2F6A4E'), x => W.house(x, '#C9705A'), x => W.trees(x, '#5FA36A', '#4F9460'), x => W.house(x, '#E8C04A')], {intro: "Walk with Mikko from town to Gran's house in the country.", end: "Gran's house", extra: A.clouds()})};
};
