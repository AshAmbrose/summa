/* Summa · chapters following the order of Suomen mestari 1. Our own sentences and word lists; loaded after curriculum.js. */
(() => {
const D = window.FWW_DATA;
D.CHAPTERS = {
  1: {fi: 'Hei ja tervetuloa!', en: 'Hello and welcome'},
  2: {fi: 'Minkämaalainen sinä olet?', en: 'Where are you from?'},
  3: {fi: 'Sää ja vuodenajat', en: 'Weather and seasons'},
  4: {fi: 'Minä', en: 'Me and my family'},
  5: {fi: 'Tavallinen päivä', en: 'An ordinary day'},
  6: {fi: 'Uusi koti', en: 'Finding a flat'},
  7: {fi: 'Kylässä', en: 'Visiting another town'},
  8: {fi: 'Tupaantuliaiset', en: 'Housewarming party'},
  9: {fi: 'Ensimmäinen työpäivä', en: 'First day at work'}
};
const W = (fi, en, pic, extra) => Object.assign({fi, en, pic}, extra || {});
const C = (id, chapter, kind, title, intro, rules, extra) => Object.assign({id, year: 1, chapter, kind, title, intro, rules, theme: '', ex: ''}, extra || {});
D.UNITS.push(
  C('c1a', 1, 'vocab', 'Hello and thank you', 'Greetings for every time of day, and the small polite words you use all the time.', [], {vocab: [
    W('hei', 'hi, bye', '👋'), W('moi', 'hi (casual)', '🙋'), W('huomenta', 'good morning', '🌅'), W('hyvää päivää', 'good day', '☀️'),
    W('hyvää iltaa', 'good evening', '🌆'), W('hyvää yötä', 'good night', '🌙'), W('kiitos', 'thank you', '🙏'), W('ole hyvä', "here you are, you're welcome", '🤲'),
    W('anteeksi', 'sorry, excuse me', '🙇'), W('kippis', 'cheers', '🥂'), W('mitä kuuluu?', 'how are you?', '💬'), W('kiitos, hyvää', 'fine, thanks', '🙂'),
    W('hauska tutustua', 'nice to meet you', '🤝'), W('tervetuloa', 'welcome', '🏡'), W('näkemiin', 'goodbye', '🚪'), W('hei hei', 'bye bye', '👋')
  ], drills: ['harmony']}),
  C('c1b', 1, 'vocab', 'Days and numbers', 'The days of the week, yesterday to the day after tomorrow, and numbers up to twenty.', [], {vocab: [
    W('maanantai', 'Monday', 'MA'), W('tiistai', 'Tuesday', 'TI'), W('keskiviikko', 'Wednesday', 'KE'), W('torstai', 'Thursday', 'TO'),
    W('perjantai', 'Friday', 'PE'), W('lauantai', 'Saturday', 'LA'), W('sunnuntai', 'Sunday', 'SU'),
    W('toissapäivänä', 'the day before yesterday', '⏪⏪'), W('eilen', 'yesterday', '⏪'), W('tänään', 'today', '📍'), W('huomenna', 'tomorrow', '⏩'), W('ylihuomenna', 'the day after tomorrow', '⏩⏩'),
    W('nolla', 'zero', '0'), W('yksi', 'one', '1'), W('kaksi', 'two', '2'), W('kolme', 'three', '3'), W('neljä', 'four', '4'), W('viisi', 'five', '5'),
    W('kuusi', 'six', '6'), W('seitsemän', 'seven', '7'), W('kahdeksan', 'eight', '8'), W('yhdeksän', 'nine', '9'), W('kymmenen', 'ten', '10')
  ], drills: ['numbers'], numMax: 20}),
  C('c1c', 1, 'grammar', 'I am, you are', 'olla (to be) in all six persons, and the pronouns minä, sinä, hän, me, te, he.', ['verb-person', 'stem-change'], {drills: ['verbtable'], verbs: ['olla']}),
  C('c1d', 1, 'grammar', 'Long and short sounds', 'Double letters are long sounds and change the meaning. Vowels come in two families that don\'t mix.', ['vowel-harmony'], {drills: ['harmony', 'sounds']}),
  C('c1e', 1, 'scenario', 'Meeting the class', 'First day on the course: say who you are, ask how people are, and say goodbye.', [], {drills: []}),
  C('c2a', 2, 'vocab', 'Countries and languages', 'Countries take a capital letter, nationalities and languages don\'t: Suomi, suomalainen, suomi.', [], {
    groups: {country: 'Country', language: 'Language', nationality: 'Nationality'},
    groupHint: 'Capital letter = country, -lainen = person, small letter = language.',
    vocab: [
      W('Suomi', 'Finland', '🇫🇮', {group: 'country'}), W('Ruotsi', 'Sweden', '🇸🇪', {group: 'country'}), W('Norja', 'Norway', '🇳🇴', {group: 'country'}), W('Viro', 'Estonia', '🇪🇪', {group: 'country'}), W('Saksa', 'Germany', '🇩🇪', {group: 'country'}), W('Ranska', 'France', '🇫🇷', {group: 'country'}),
      W('Espanja', 'Spain', '🇪🇸', {group: 'country'}), W('Italia', 'Italy', '🇮🇹', {group: 'country'}), W('Englanti', 'England', '🏴󠁧󠁢󠁥󠁮󠁧󠁿', {group: 'country'}), W('Kanada', 'Canada', '🇨🇦', {group: 'country'}), W('Kiina', 'China', '🇨🇳', {group: 'country'}), W('Japani', 'Japan', '🇯🇵', {group: 'country'}),
      W('suomalainen', 'Finnish, a Finn', '🧑🇫🇮', {group: 'nationality'}), W('ruotsalainen', 'Swedish (person)', '🧑🇸🇪', {group: 'nationality'}), W('kanadalainen', 'Canadian', '🧑🇨🇦', {group: 'nationality'}), W('englantilainen', 'English (person)', '🧑🏴󠁧󠁢󠁥󠁮󠁧󠁿', {group: 'nationality'}),
      W('suomi', 'Finnish (language)', '💬🇫🇮', {group: 'language'}), W('ruotsi', 'Swedish (language)', '💬🇸🇪', {group: 'language'}), W('norja', 'Norwegian (language)', '💬🇳🇴', {group: 'language'}), W('viro', 'Estonian (language)', '💬🇪🇪', {group: 'language'}), W('saksa', 'German (language)', '💬🇩🇪', {group: 'language'}), W('ranska', 'French (language)', '💬🇫🇷', {group: 'language'}),
      W('espanja', 'Spanish (language)', '💬🇪🇸', {group: 'language'}), W('italia', 'Italian (language)', '💬🇮🇹', {group: 'language'}), W('englanti', 'English (language)', '💬🏴󠁧󠁢󠁥󠁮󠁧󠁿', {group: 'language'}), W('kiina', 'Chinese (language)', '💬🇨🇳', {group: 'language'}), W('japani', 'Japanese (language)', '💬🇯🇵', {group: 'language'}),
      W('pohjoinen', 'north', '⬆️', {group: 'other'}), W('etelä', 'south', '⬇️', {group: 'other'}), W('itä', 'east', '➡️', {group: 'other'}), W('länsi', 'west', '⬅️', {group: 'other'}), W('maa', 'country', '🌍', {group: 'other'}), W('kieli', 'language', '🗣️', {group: 'other'})
    ], drills: ['harmony']}),
  C('c2b', 2, 'grammar', 'Verbs: I speak, you speak', 'Type 1 verbs (puhua, asua, ostaa) in all six persons.', ['verb-person'], {drills: ['verbtable'], verbs: ['puhua', 'asua']}),
  C('c2c', 2, 'grammar', 'Saying no', 'en, et, ei, emme, ette, eivät + the verb without its ending.', ['negative'], {drills: []}),
  C('c2d', 2, 'grammar', 'Asking questions', 'Yes/no questions with -ko/-kö, and question words like missä, mistä and kuka.', ['question-ko'], {drills: ['harmony']}),
  C('c2e', 2, 'grammar', 'k, p, t: first look', 'Before many endings k, p and t weaken: kauppa → kaupassa, Englanti → Englannissa.', ['gradation'], {drills: ['wordend']}),
  C('c2f', 2, 'grammar', 'Numbers and prices', 'Numbers up to 100, prices, ages, and the partitive after a number.', ['partitive'], {drills: ['numbers'], numMax: 100}),
  C('c2g', 2, 'scenario', 'At the ice-cream kiosk', 'Ordering, paying and saying thanks at a kiosk.', [], {drills: []}),
  C('c3a', 3, 'vocab', 'Weather and seasons', 'Talking about the weather: sun, rain, snow, wind, and how cold it is.', [], {vocab: [
    W('sää', 'weather', '🌦️'), W('aurinko paistaa', 'the sun is shining', '☀️'), W('sataa', "it's raining", '🌧️'), W('sataa lunta', "it's snowing", '🌨️'), W('tuulee', "it's windy", '💨'),
    W('pilvinen', 'cloudy', '☁️'), W('ukkonen', 'thunder', '⛈️'), W('sumu', 'fog', '🌫️'), W('aste', 'degree', '🌡️'), W('pakkanen', 'frost, below zero', '🥶'),
    W('lämmin', 'warm', '🙂'), W('kuuma', 'hot', '🥵'), W('kylmä', 'cold', '🧊'), W('talvi', 'winter', '⛄'), W('kevät', 'spring', '🌱'), W('kesä', 'summer', '🏖️'), W('syksy', 'autumn', '🍂'), W('sateenvarjo', 'umbrella', '☂️')
  ], drills: []}),
  C('c3b', 3, 'vocab', 'Months and times of day', 'The twelve months, all ending in -kuu (moon), and the parts of the day.', [], {vocab: [
    W('tammikuu', 'January', '❄️'), W('helmikuu', 'February', '⛷️'), W('maaliskuu', 'March', '🌨️'), W('huhtikuu', 'April', '🌱'), W('toukokuu', 'May', '🌷'), W('kesäkuu', 'June', '☀️'),
    W('heinäkuu', 'July', '🏖️'), W('elokuu', 'August', '🫐'), W('syyskuu', 'September', '🍂'), W('lokakuu', 'October', '🍁'), W('marraskuu', 'November', '🌧️'), W('joulukuu', 'December', '🎄'),
    W('aamu', 'morning', '🌅'), W('aamupäivä', 'late morning', '☕'), W('päivä', 'day', '☀️'), W('iltapäivä', 'afternoon', '🌤️'), W('ilta', 'evening', '🌆'), W('yö', 'night', '🌙'), W('kuukausi', 'month', '📅')
  ], drills: []}),
  C('c3c', 3, 'grammar', 'When: -na, -ssa, -lla', 'Days take -na, months -ssa, seasons and times of day -lla.', ['essive', 'inessive', 'adessive'], {drills: ['harmony']}),
  C('c3d', 3, 'grammar', 'Whose: the genitive -n', "-n works like 's: Hannan kissa, Suomen pääkaupunki.", ['genitive', 'possessive'], {drills: ['wordend']}),
  C('c3e', 3, 'grammar', 'Plurals and k, p, t in verbs', 'Plural -t, and the k, p, t change in type 1 verbs: ottaa → otan.', ['plural', 'gradation'], {drills: ['wordend']}),
  C('c3f', 3, 'grammar', 'Opposites', 'Adjectives in pairs: iso and pieni, uusi and vanha, helppo and vaikea.', [], {drills: []}),
  C('c3g', 3, 'scenario', 'Signing up for a course', 'Giving your name, address, where you are from and which languages you speak.', [], {drills: []}),
  C('c4a', 4, 'vocab', 'My family', 'Family words: parents, children, brothers and sisters, grandparents, aunts, uncles and cousins.', [], {vocab: [
    W('perhe', 'family', '👨‍👩‍👧‍👦'), W('äiti', 'mother, mum', '👩'), W('isä', 'father, dad', '👨'), W('vanhemmat', 'parents', '👫'), W('lapsi', 'child', '🧒'), W('vauva', 'baby', '👶'),
    W('poika', 'son, boy', '👦'), W('tytär', 'daughter', '👧'), W('veli', 'brother', '🧑'), W('sisko', 'sister', '👩‍🦱'), W('isoveli', 'big brother', '🧔'), W('pikkusisko', 'little sister', '🎀'),
    W('isoäiti', 'grandmother', '👵'), W('isoisä', 'grandfather', '👴'), W('mummi', 'grandma', '🧶'), W('ukki', 'grandpa', '🎣'), W('täti', 'aunt', '👩‍🦰'), W('setä', "uncle (dad's brother)", '🧔‍♂️'),
    W('eno', "uncle (mum's brother)", '👨‍🦱'), W('serkku', 'cousin', '🧑‍🤝‍🧑'), W('mies', 'man, husband', '🤵'), W('vaimo', 'wife', '👰'), W('tyttöystävä', 'girlfriend', '💑'), W('poikaystävä', 'boyfriend', '💏'), W('lääkäri', 'doctor', '🩺')
  ], drills: []}),
  C('c4b', 4, 'vocab', 'Married, single, working, retired', 'Saying whether someone is married or single, and whether they work, study or are retired.', [], {vocab: [
    W('naimisissa', 'married', '💍'), W('sinkku', 'single', '🙋'), W('kihloissa', 'engaged', '💞'), W('eronnut', 'divorced', '💔'), W('leski', 'widow, widower', '🖤'), W('yksinhuoltaja', 'single parent', '👩‍👧'),
    W('eläkkeellä', 'retired', '🧓'), W('työtön', 'unemployed', '📄'), W('töissä', 'at work, working', '💼'), W('opiskelija', 'student', '🎓'), W('opiskella', 'to study', '📚'), W('kanssa', 'with', '🤝')
  ], drills: []}),
  C('c4c', 4, 'grammar', 'The partitive', 'The "some / of" form: after numbers, for things you can\'t count, and its endings -a, -ta and -tta.', ['partitive', 'number-partitive'], {drills: ['harmony', 'wordend']}),
  C('c4d', 4, 'grammar', 'Minulla on: I have', 'Finnish has no verb "to have": minulla on, sinulla on… and minulla ei ole + partitive.', ['possession', 'adessive', 'partitive'], {drills: ['wordend']}),
  C('c4e', 4, 'vocab', 'What people are like', 'Describing people: tall or short, dark or fair, and whether they are shy, talkative, calm or cheerful.', [], {vocab: [
    W('pitkä', 'tall', '🦒'), W('lyhyt', 'short', '🐭'), W('hoikka', 'slim', '🧍'), W('nuori', 'young', '🌱'), W('vanha', 'old', '🧓'), W('kalju', 'bald', '👨‍🦲'),
    W('parta', 'beard', '🧔'), W('viikset', 'moustache', '🥸'), W('silmälasit', 'glasses', '👓'), W('tukka', 'hair', '💇'), W('silmä', 'eye', '👀'), W('vaalea', 'fair, blonde', '👱'),
    W('tumma', 'dark', '⚫'), W('kihara', 'curly', '🌀'), W('suora', 'straight', '➖'), W('komea', 'handsome', '😎'), W('nätti', 'pretty', '🌸'), W('söpö', 'cute', '🥰'),
    W('iloinen', 'cheerful, happy', '😄'), W('surullinen', 'sad', '😢'), W('vihainen', 'angry', '😠'), W('ujo', 'shy', '🙈'), W('puhelias', 'talkative', '🗣️'), W('hiljainen', 'quiet', '🤫'),
    W('ystävällinen', 'friendly', '🤗'), W('rauhallinen', 'calm', '😌'), W('ystävä', 'friend', '🫂')
  ], drills: []}),
  C('c4f', 4, 'vocab', 'Colours and clothes', 'Colours, and the clothes you wear in summer and in winter.', [], {
    groups: {colour: 'Colour', clothes: 'Clothes'},
    groupHint: 'Colours describe a thing (punainen, sininen). Clothes are things you wear (paita, takki).',
    vocab: [
      W('musta', 'black', '⬛', {group: 'colour'}), W('valkoinen', 'white', '⬜', {group: 'colour'}), W('punainen', 'red', '🟥', {group: 'colour'}), W('sininen', 'blue', '🟦', {group: 'colour'}),
      W('keltainen', 'yellow', '🟨', {group: 'colour'}), W('vihreä', 'green', '🟩', {group: 'colour'}), W('ruskea', 'brown', '🟫', {group: 'colour'}), W('harmaa', 'grey', '🩶', {group: 'colour'}),
      W('oranssi', 'orange', '🟧', {group: 'colour'}), W('pinkki', 'pink', '🩷', {group: 'colour'}), W('liila', 'purple, lilac', '🟪', {group: 'colour'}),
      W('paita', 'shirt', '👔', {group: 'clothes'}), W('t-paita', 'T-shirt', '👕', {group: 'clothes'}), W('villapusero', 'jumper', '🧶', {group: 'clothes'}), W('takki', 'coat, jacket', '🧥', {group: 'clothes'}),
      W('housut', 'trousers', '👖', {group: 'clothes'}), W('farkut', 'jeans', '👖💙', {group: 'clothes'}), W('hame', 'skirt', '🎀', {group: 'clothes'}), W('mekko', 'dress', '👗', {group: 'clothes'}),
      W('shortsit', 'shorts', '🩳', {group: 'clothes'}), W('kenkä', 'shoe', '👞', {group: 'clothes'}), W('saappaat', 'boots', '👢', {group: 'clothes'}), W('lenkkarit', 'trainers', '👟', {group: 'clothes'}),
      W('sukka', 'sock', '🧦', {group: 'clothes'}), W('pipo', 'woolly hat', '🧢', {group: 'clothes'}), W('huivi', 'headscarf, scarf', '🧕', {group: 'clothes'}), W('kaulaliina', 'scarf', '🧣', {group: 'clothes'}),
      W('käsineet', 'gloves', '🧤', {group: 'clothes'}), W('vyö', 'belt', '➰', {group: 'clothes'})
    ], drills: []}),
  C('c4g', 4, 'grammar', 'Liking and loving', 'pitää (to like) + -sta, and rakastaa (to love) and etsiä (to look for) + the partitive.', ['elative', 'partitive', 'gradation'], {drills: ['verbtable', 'wordend'], verbs: ['pitää', 'rakastaa', 'etsiä']}),
  C('c4h', 4, 'scenario', 'In the clothes shop', 'Looking for clothes, asking about sizes and colours, trying things on and paying.', [], {drills: []})
);
const L = (what, head, rows, when, trap) => ({what, head, rows, when, trap});
Object.assign(D.LESSONS, {
  c4c: L('The partitive is the "some / of" form. In this chapter it comes after numbers, for things you can\'t count, and after ei ole. Its ending depends on how the word ends.',
    ['Word ends in', 'Ending', 'Example', 'Partitive'],
    [['one short vowel', '-a / -ä', 'sisko, täti', 'siskoa, tätiä'], ['two vowels', '-ta / -tä', 'tee, maa', 'teetä, maata'], ['a consonant', '-ta / -tä', 'mies', 'miestä'], ['-e', '-tta / -ttä', 'huone, perhe', 'huonetta, perhettä'], ['-nen', '-sta / -stä', 'nainen, suomalainen', 'naista, suomalaista'], ['some old -i words', 'short forms', 'lapsi, veli, kieli', 'lasta, veljeä, kieltä']],
    ['After numbers from two up: kaksi poikaa, kolme siskoa. One stays basic: yksi poika.', 'For things you can\'t count: ostan maitoa ja leipää.', 'Adjectives copy it: kaksi uutta opiskelijaa.'],
    'k, p and t usually stay strong in the partitive: kauppa → kauppaa, mökki → mökkiä.'),
  c4d: L('Finnish has no verb "to have". The owner takes -lla or -llä, and the verb is always on.',
    ['Who', 'Has', 'Doesn\'t have'],
    [['minä', 'minulla on', 'minulla ei ole'], ['sinä', 'sinulla on', 'sinulla ei ole'], ['hän', 'hänellä on', 'hänellä ei ole'], ['me', 'meillä on', 'meillä ei ole'], ['te', 'teillä on', 'teillä ei ole'], ['he', 'heillä on', 'heillä ei ole'], ['Anna', 'Annalla on', 'Annalla ei ole']],
    ['The verb stays on, even with several owners: meillä on kaksi lasta.', 'After ei ole, the thing takes the partitive: minulla on auto, but minulla ei ole autoa.', 'Ask with onko: Onko sinulla autoa? Answer On (yes) or Ei ole (no).', 'Feeling cold or hot works the same way: minulla on kylmä.'],
    'minä olen auto means I am a car. I have a car is minulla on auto.'),
  c4g: L('Some verbs decide the ending of the thing they are about. pitää (to like) takes -sta or -stä. rakastaa (to love) and etsiä (to look for) take the partitive.',
    ['Verb', 'Takes', 'Example', 'Meaning'],
    [['pitää', '-sta / -stä', 'pidän kahvista', 'I like coffee'], ['pitää', '-sta / -stä', 'pidän sinusta', 'I like you'], ['rakastaa', 'partitive', 'rakastan sinua', 'I love you'], ['etsiä', 'partitive', 'etsin takkia', 'I\'m looking for a coat']],
    ['pitää softens t to d where the ending closes the syllable: pidän, pidät, pidämme, pidätte. But hän pitää, he pitävät.', 'The negative keeps the soft form: en pidä, ei pidä.', 'Ask what someone likes with mistä: Mistä sinä pidät?'],
    'pidän kahvi is wrong: the -sta is needed. Say pidän kahvista.'),
  c3c: L('Finnish says when with an ending on the time word itself. Which ending depends on the kind of time.',
    ['Kind of time', 'Ending', 'Example', 'Meaning'],
    [['day of the week', '-na', 'maanantaina', 'on Monday'], ['month', '-ssa / -ssä', 'tammikuussa', 'in January'], ['season', '-lla / -llä', 'talvella', 'in winter'], ['time of day', '-lla / -llä', 'aamulla', 'in the morning'], ['clock time', '-lta / -ltä', 'kahdelta', 'at two (chapter 5)']],
    ['Seasons change their stem: talvi → talvella, kevät → keväällä.', 'ilta has a k, p, t change: illalla.', 'You can stack them: lauantaina aamulla (on Saturday morning).'],
    'kesä is summer, but kesäkuu is June: kesällä (in summer), kesäkuussa (in June).'),
  c3d: L("The genitive -n shows who something belongs to, like English 's or of. It goes before the thing owned.",
    ['Owner', 'Genitive', 'Phrase', 'Meaning'],
    [['Hanna', 'Hannan', 'Hannan kissa', "Hanna's cat"], ['Suomi', 'Suomen', 'Suomen pääkaupunki', 'the capital of Finland'], ['opettaja', 'opettajan', 'opettajan nimi', "the teacher's name"], ['minä', 'minun', 'minun nimeni', 'my name'], ['sinä', 'sinun', 'sinun nimesi', 'your name']],
    ['k, p and t weaken before -n: Pekka → Pekan, kauppa → kaupan.', 'With minun and sinun the noun gets -ni or -si too: minun kirjani, sinun kirjasi.', 'Adjectives take -n as well: uuden opettajan (the new teacher\'s).'],
    'Words ending in -i often change it to -e: Suomi → Suomen, nimi → nimen.'),
  c3e: L('The plural adds -t, and the verb goes plural too. In type 1 verbs, k, p and t weaken in the I, you, we and you-all forms.',
    ['Basic', 'Plural / form', 'Change', 'Meaning'],
    [['kissa', 'kissat', '-t', 'cats'], ['kauppa', 'kaupat', 'pp → p', 'shops'], ['ottaa', 'otan', 'tt → t', 'I take'], ['ottaa', 'ottavat', 'no change', 'they take'], ['tietää', 'tiedän', 't → d', 'I know'], ['lähteä', 'lähden', 't → d', 'I leave']],
    ['The same rule as chapter 2: an ending that closes the syllable weakens k, p, t.', 'hän and he forms keep the strong consonant: hän ottaa, he ottavat.', 'In the negative the weak form stays: en ota, en tiedä.'],
    'Single t between vowels becomes d, not nothing: tietää → tiedän.'),
  c3f: L('Learning adjectives as opposite pairs halves the work: know one and you can guess the other.',
    ['Word', 'Opposite', 'Meaning'],
    [['iso', 'pieni', 'big / small'], ['uusi', 'vanha', 'new / old'], ['kuuma', 'kylmä', 'hot / cold'], ['hyvä', 'huono', 'good / bad'], ['helppo', 'vaikea', 'easy / difficult'], ['pitkä', 'lyhyt', 'long / short'], ['kallis', 'halpa', 'expensive / cheap'], ['valoisa', 'pimeä', 'light / dark']],
    ['After on the adjective stays in its basic form: talo on iso.', 'For weather and atmosphere Finns often use the partitive: on pimeää, on hiljaista.', 'Adjectives copy the noun\'s ending: isossa talossa (in a big house). That comes later.'],
    'vanha is old for things and people; for "former" Finnish uses entinen.'),
  c2b: L('Type 1 verbs end in two vowels: puhua, asua, ostaa. Drop the final -a or -ä to get the stem, then add the person ending.',
    ['Who', 'Ending', 'puhua', 'ostaa'],
    [['minä', '-n', 'puhun', 'ostan'], ['sinä', '-t', 'puhut', 'ostat'], ['hän', 'long vowel', 'puhuu', 'ostaa'], ['me', '-mme', 'puhumme', 'ostamme'], ['te', '-tte', 'puhutte', 'ostatte'], ['he', '-vat / -vät', 'puhuvat', 'ostavat']],
    ['The he/she form doubles the stem\'s last vowel: puhu → puhuu. If it already ends in two vowels, nothing is added: ostaa.', 'Words with ä, ö or y take -vät: kysyä → kysyvät.', 'Some verbs change k, p or t in some persons. That comes in chapter 3.'],
    'puhua and the other type 1 verbs keep their long vowel in the he/she form. Puhu on its own is not a sentence; it needs an ending.'),
  c2c: L('No is a verb in Finnish. It takes the person ending, and the main verb drops its own ending.',
    ['Who', 'No-verb', 'puhua', 'olla'],
    [['minä', 'en', 'en puhu', 'en ole'], ['sinä', 'et', 'et puhu', 'et ole'], ['hän', 'ei', 'ei puhu', 'ei ole'], ['me', 'emme', 'emme puhu', 'emme ole'], ['te', 'ette', 'ette puhu', 'ette ole'], ['he', 'eivät', 'eivät puhu', 'eivät ole']],
    ['Take the I-form and drop the -n: puhun → puhu, olen → ole. That form stays the same for every person.', 'A short answer to a question is just the no-verb plus the stem: Puhutko ruotsia? En puhu.', 'ei on its own also means no.'],
    'Don\'t add an ending to the main verb: en puhun is wrong, en puhu is right.'),
  c2d: L('Two ways to ask. Yes/no questions put the verb first with -ko or -kö. Open questions start with a question word.',
    ['Statement', 'Question', 'Short yes', 'Short no'],
    [['Asut Suomessa.', 'Asutko Suomessa?', 'Asun.', 'En asu.'], ['Hän puhuu ruotsia.', 'Puhuuko hän ruotsia?', 'Puhuu.', 'Ei puhu.'], ['Olet opettaja.', 'Oletko opettaja?', 'Olen.', 'En ole.']],
    ['-ko for words with a, o, u; -kö for words with ä, ö, y or only e and i: asutko, syötkö.', 'Question words: kuka (who), mikä (what), missä (where), mistä (where from), minkämaalainen (what nationality), paljonko (how much).', 'Finns answer yes by repeating the verb, not with kyllä alone.'],
    'With a question word, don\'t add -ko: Missä asut? not Missä asutko?'),
  c2e: L('k, p and t weaken before many endings. Double letters lose one, and single ones change or disappear.',
    ['Basic form', 'Weak form', 'Change', 'Meaning'],
    [['kauppa', 'kaupassa', 'pp → p', 'in the shop'], ['Turkki', 'Turkissa', 'kk → k', 'in Turkey'], ['Englanti', 'Englannissa', 'nt → nn', 'in England'], ['Helsinki', 'Helsingissä', 'nk → ng', 'in Helsinki'], ['kortti', 'kortilla', 'tt → t', 'by card']],
    ['It happens when the ending closes the last syllable: kaup-pa but kau-pas-sa.', 'Endings like -ssa, -sta, -lla and -n (I) cause it. -an (into) and the partitive usually don\'t: kauppaan, kauppaa.', 'The breakdown marks every change with a yellow note.'],
    'Not every k, p or t changes. After s the t stays: posti → postissa. Some words, like auto (autossa), never change.'),
  c2f: L('Numbers build up from small parts: kaksi + kymmentä = twenty, kaksikymmentä + kolme = twenty-three.',
    ['Number', 'Finnish', 'Built from'],
    [['11', 'yksitoista', 'yksi + toista (of the second ten)'], ['20', 'kaksikymmentä', 'kaksi + kymmentä'], ['23', 'kaksikymmentäkolme', '20 + 3'], ['35', 'kolmekymmentäviisi', '30 + 5'], ['100', 'sata', ''], ['€2,50', 'kaksi euroa viisikymmentä senttiä', 'or just kaksi viisikymmentä']],
    ['After any number except yksi, the noun goes into the partitive: kaksi euroa, kolme vuotta.', 'In speech numbers shorten: kaks, kolkyt, viiskyt.', 'Paljonko se maksaa? asks how much something costs.'],
    'yksi euro, but kaksi euroa: the partitive only starts at two.'),
  c1c: L('olla means to be. Its stem changes from ol- to ole- before most endings, and each person has its own ending.',
    ['Who', 'Ending', 'olla', 'Meaning'],
    [['minä', '-n', 'olen', 'I am'], ['sinä', '-t', 'olet', 'you are'], ['hän', '(none)', 'on', 'he / she is'], ['me', '-mme', 'olemme', 'we are'], ['te', '-tte', 'olette', 'you (all) are'], ['he', '-vat', 'ovat', 'they are']],
    ['The ending already says who: olen is I am. So minä and sinä are often left out.', 'hän means he or she. Finnish pronouns don\'t show gender.', 'te is you for several people, and the polite you for one person.'],
    'on and ovat are irregular. Most verbs make the he/she form by doubling the last vowel (asuu), but olla just has on.'),
  c1d: L('A long sound is written with two letters, and it changes the meaning: tuli is fire, tuuli is wind. Vowels also come in two families, and a word keeps to one.',
    ['Short', 'Long', 'Meaning'],
    [['tuli', 'tuuli', 'fire / wind'], ['sika', 'siika', 'pig / whitefish'], ['muta', 'muuta', 'mud / other'], ['vapa', 'vapaa', 'fishing rod / free']],
    ['Back vowels a, o, u and front vowels ä, ö, y never mix in one simple word.', 'Endings follow the word: iltaa (a) but päivää (ä), talossa but kylässä.', 'e and i are neutral. A word with only e and i takes the front endings: tie → tiellä.'],
    'Say long sounds for twice as long. Getting the length wrong can turn a polite sentence into a very different one.')
});
})();
