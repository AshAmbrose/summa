window.FWW_DATA = (() => {
const LAYERS = {
  stem:   {name: "Stem", desc: "the word itself"},
  change: {name: "Sound change", desc: "spelling mechanics, no new meaning"},
  gram:   {name: "Bookkeeping", desc: "who, when, how many, whose"},
  role:   {name: "Role", desc: "what the word is doing: in, into, of"},
  tone:   {name: "Tone", desc: "question, also/even, softening"},
  phrase: {name: "Across words", desc: "meaning spread over several words"}
};

const RULES = {
  "gradation":        {name: "Consonant gradation (k, p, t changes)", layer: "change"},
  "stem-change":      {name: "Stem changes (olla → ole-, minä → minu-)", layer: "change"},
  "helper-vowel":     {name: "Helper vowel -i- after consonants", layer: "change"},
  "vowel-harmony":    {name: "Vowel harmony (a/ä, o/ö, u/y)", layer: "change"},
  "verb-person":      {name: "Verb person endings (-n, -t, -mme…)", layer: "gram"},
  "past":             {name: "Past tense -i-", layer: "gram"},
  "conditional":      {name: "Conditional -isi- (would)", layer: "gram"},
  "plural":           {name: "Plural markers -t, -i-", layer: "gram"},
  "possessive":       {name: "Possessive endings (-ni, -si…)", layer: "gram"},
  "infinitive":       {name: "Verb forms (-ma-, -minen, -va…)", layer: "gram"},
  "negative":         {name: "Negative verb (en, et, ei…)", layer: "gram"},
  "partitive":        {name: "Partitive (some / of)", layer: "role"},
  "genitive":         {name: "Genitive -n ('s, of)", layer: "role"},
  "accusative":       {name: "Object forms (-n, -t)", layer: "role"},
  "inessive":         {name: "Inessive -ssa (in)", layer: "role"},
  "elative":          {name: "Elative -sta (out of, from)", layer: "role"},
  "illative":         {name: "Illative -Vn, -hVn, -seen (into)", layer: "role"},
  "adessive":         {name: "Adessive -lla (at, on)", layer: "role"},
  "ablative":         {name: "Ablative -lta (off, from)", layer: "role"},
  "allative":         {name: "Allative -lle (onto, to)", layer: "role"},
  "essive":           {name: "Essive -na (as)", layer: "role"},
  "translative":      {name: "Translative -ksi (becoming)", layer: "role"},
  "question-ko":      {name: "Question -ko / -kö", layer: "tone"},
  "clitic-kin":       {name: "-kin / -kaan (also, even)", layer: "tone"},
  "clitic-han":       {name: "-han / -hän (softening)", layer: "tone"},
  "possession":       {name: "Having: minulla on", layer: "phrase"},
  "number-partitive": {name: "Number + partitive", layer: "phrase"},
  "necessive":        {name: "Must: minun täytyy", layer: "phrase"},
  "existential":      {name: "There is: pöydällä on", layer: "phrase"},
  "habitual":         {name: "Every… -sin (perjantaisin)", layer: "role"},
  "participle":       {name: "Past participle -nut (has done)", layer: "gram"},
  "other":            {name: "Other notes", layer: "gram"}
};

const W = (fi, en) => ({fi, en});
const VOCAB = [
 {id: "greetings", name: "Greetings", words: [W("hei","hi"),W("moi","hi (casual)"),W("kiitos","thank you"),W("anteeksi","sorry / excuse me"),W("ole hyvä","here you go / you're welcome"),W("näkemiin","goodbye"),W("hyvää huomenta","good morning"),W("hyvää päivää","good day"),W("hyvää yötä","good night"),W("kyllä","yes"),W("ei","no"),W("tervetuloa","welcome"),W("mitä kuuluu?","how are you?")]},
 {id: "numbers", name: "Numbers", words: [W("nolla","zero"),W("yksi","one"),W("kaksi","two"),W("kolme","three"),W("neljä","four"),W("viisi","five"),W("kuusi","six"),W("seitsemän","seven"),W("kahdeksan","eight"),W("yhdeksän","nine"),W("kymmenen","ten"),W("sata","hundred")]},
 {id: "days", name: "Days and months", words: [W("maanantai","Monday"),W("tiistai","Tuesday"),W("keskiviikko","Wednesday"),W("torstai","Thursday"),W("perjantai","Friday"),W("lauantai","Saturday"),W("sunnuntai","Sunday"),W("tammikuu","January"),W("kesäkuu","June"),W("joulukuu","December"),W("viikko","week"),W("kuukausi","month")]},
 {id: "time", name: "Time words", words: [W("tänään","today"),W("huomenna","tomorrow"),W("eilen","yesterday"),W("nyt","now"),W("aamu","morning"),W("ilta","evening"),W("yö","night"),W("päivä","day"),W("tunti","hour"),W("minuutti","minute"),W("vuosi","year"),W("aina","always")]},
 {id: "colours", name: "Colours", words: [W("väri","colour"),W("punainen","red"),W("sininen","blue"),W("keltainen","yellow"),W("vihreä","green"),W("musta","black"),W("valkoinen","white"),W("ruskea","brown"),W("harmaa","grey"),W("oranssi","orange"),W("violetti","purple"),W("vaaleanpunainen","pink")]},
 {id: "people", name: "Family and people", words: [W("perhe","family"),W("äiti","mother"),W("isä","father"),W("lapsi","child"),W("poika","boy / son"),W("tyttö","girl"),W("veli","brother"),W("sisko","sister"),W("vaimo","wife"),W("mies","man / husband"),W("nainen","woman"),W("ystävä","friend")]},
 {id: "food", name: "Food and drink", words: [W("ruoka","food"),W("vesi","water"),W("kahvi","coffee"),W("tee","tea"),W("maito","milk"),W("leipä","bread"),W("juusto","cheese"),W("kala","fish"),W("liha","meat"),W("omena","apple"),W("peruna","potato"),W("olut","beer")]},
 {id: "home", name: "Home", words: [W("koti","home"),W("talo","house"),W("huone","room"),W("keittiö","kitchen"),W("olohuone","living room"),W("kylpyhuone","bathroom"),W("sauna","sauna"),W("ovi","door"),W("ikkuna","window"),W("pöytä","table"),W("tuoli","chair"),W("sänky","bed")]},
 {id: "body", name: "Body", words: [W("pää","head"),W("silmä","eye"),W("korva","ear"),W("nenä","nose"),W("suu","mouth"),W("hammas","tooth"),W("hiukset","hair"),W("käsi","hand / arm"),W("jalka","foot / leg"),W("selkä","back"),W("vatsa","stomach"),W("sydän","heart")]},
 {id: "weather", name: "Weather", words: [W("sää","weather"),W("aurinko","sun"),W("sade","rain"),W("sataa","it's raining"),W("lumi","snow"),W("tuuli","wind"),W("pilvi","cloud"),W("myrsky","storm"),W("pakkanen","frost / below zero"),W("kylmä","cold"),W("lämmin","warm"),W("kuuma","hot")]},
 {id: "travel", name: "Travel and places", words: [W("matka","trip"),W("kaupunki","city"),W("maa","country"),W("kauppa","shop"),W("ravintola","restaurant"),W("hotelli","hotel"),W("asema","station"),W("lentokenttä","airport"),W("juna","train"),W("bussi","bus"),W("auto","car"),W("tie","road")]},
 {id: "verbs", name: "Common verbs", words: [W("olla","to be"),W("mennä","to go"),W("tulla","to come"),W("asua","to live"),W("syödä","to eat"),W("juoda","to drink"),W("puhua","to speak"),W("tehdä","to do / make"),W("nähdä","to see"),W("ostaa","to buy"),W("lukea","to read"),W("nukkua","to sleep")]}
];

const N = (id, label, sub, rule) => ({id, label, sub, rule});
const P = (t, k, note) => ({t, k, note: note || null});
const NPERS_I = N("verb-person","-n","I","-n marks I. The ending already shows who, so minä is usually left out in written Finnish.");

const STARTERS = [
{fi:"Lähden huomenna Italiaan.",en:"I'm leaving for Italy tomorrow.",literal:"leave-I tomorrow Italy-into",punct:".",topic:"travel",
 words:[
  {text:"Lähden",gloss:"I leave",lemma:"lähteä",pos:"verb · present · I",rule:"Type 1 verb: drop -ä for the stem lähte-, soften t to d, add -n for I.",parts:[P("Läh","stem"),P("d","change",N("gradation","t → d","softened","The -n ending closes the syllable (läh·den), so the strong t softens to d. In lähtee (he or she leaves) the syllable stays open and the t stays.")),P("e","stem"),P("n","gram",NPERS_I)]},
  {text:"huomenna",gloss:"tomorrow",lemma:"huomenna",pos:"adverb",rule:"A fixed word. Learn it whole.",parts:[P("huomenna","plain")]},
  {text:"Italiaan",gloss:"to Italy",lemma:"Italia",pos:"noun · illative",rule:"Italia plus the illative ending.",parts:[P("Italia","stem"),P("an","role",N("illative","-an","into","Illative, movement into: repeat the last vowel, then add -n. Italia → Italiaan, talo → taloon."))]}],
 phrases:[],
 misses:[{title:"Present tense, future meaning",text:"Finnish has no separate future tense. Lähden can mean I leave, I'm leaving or I will leave. Huomenna makes it future."},{title:"No word for 'for' or 'to'",text:"English needs a preposition for the destination. Finnish puts the direction into the ending -an."}],
 tags:["gradation","verb-person","illative"],
 alts:["I'm leaving from Italy tomorrow.","We're leaving for Italy tomorrow."],pick:{word:2,options:["Italiassa","Italiaan","Italiasta"],meanings:["in Italy","to Italy","from Italy"],answer:1},build:{word:0,extra:["Lähte","ko"]}},
{fi:"Olen kolme viikkoa Sisiliassa.",en:"I'll be in Sicily for three weeks.",literal:"be-I three week-of Sicily-in",punct:".",topic:"travel",
 words:[
  {text:"Olen",gloss:"I am",lemma:"olla",pos:"verb · present · I",rule:"Type 3 verb: drop -la, add -e- for the stem ole-, then -n for I.",parts:[P("Ol","stem"),P("e","change",N("stem-change","la → e","stem","Type 3 verbs (ending in -la, -na, -ra or -sta) drop that ending and add -e-: olla → ole-, tulla → tule-.")),P("n","gram",NPERS_I)]},
  {text:"kolme",gloss:"three",lemma:"kolme",pos:"number",rule:"Unchanged, but it puts the next noun in the partitive.",parts:[P("kolme","plain")]},
  {text:"viikkoa",gloss:"weeks",lemma:"viikko",pos:"noun · partitive",rule:"viikko plus the partitive -a, because it follows a number.",parts:[P("viikko","stem"),P("a","role",N("partitive","-a","of / some","After a number above one the noun takes the partitive singular. The kk stays strong because the syllable is open (viik·ko·a). In viikon it closes and weakens to k."))]},
  {text:"Sisiliassa",gloss:"in Sicily",lemma:"Sisilia",pos:"noun · inessive",rule:"Sisilia plus the inessive -ssa.",parts:[P("Sisilia","stem"),P("ssa","role",N("inessive","-ssa","in","Inessive, location in. The back vowel a in Sisilia takes -ssa, not -ssä. Compare Helsingissä."))]}],
 phrases:[{from:1,to:2,id:"number-partitive",label:"three weeks",rule:"Number + partitive singular: literally three of week. On its own this phrase also means for three weeks, with no word for for."}],
 misses:[{title:"Olen means I'll be",text:"Present tense again, with the trip making it future."},{title:"Weeks is singular",text:"After a number Finnish counts in the singular. The plural only exists in the English."}],
 tags:["stem-change","verb-person","partitive","inessive","number-partitive"],
 alts:["I'll be going to Sicily for three weeks.","You'll be in Sicily for three weeks."],pick:{word:3,options:["Sisiliassa","Sisiliaan","Sisiliasta"],meanings:["in Sicily","to Sicily","from Sicily"],answer:0},build:{word:2,extra:["ssa","t"]}},
{fi:"Asun Vancouverissa.",en:"I live in Vancouver.",literal:"live-I Vancouver-in",punct:".",topic:"home",
 words:[
  {text:"Asun",gloss:"I live",lemma:"asua",pos:"verb · present · I",rule:"Type 1 verb: drop -a for the stem asu-, add -n.",parts:[P("Asu","stem"),P("n","gram",NPERS_I)]},
  {text:"Vancouverissa",gloss:"in Vancouver",lemma:"Vancouver",pos:"noun · inessive",rule:"Vancouver plus a helper vowel plus -ssa.",parts:[P("Vancouver","stem"),P("i","change",N("helper-vowel","+ i","helper","Names ending in a consonant get a helper -i- before endings: Vancouverissa, Vancouveriin, Vancouverista.")),P("ssa","role",N("inessive","-ssa","in","Inessive, location in. Back vowels in Vancouver, so -ssa rather than -ssä."))]}],
 phrases:[],
 misses:[{title:"One form, two Englishes",text:"Asun covers both I live and I'm living. Finnish doesn't mark that difference on the verb."}],
 tags:["verb-person","helper-vowel","inessive"],
 alts:["You live in Vancouver.","I'm going to Vancouver."],pick:{word:1,options:["Vancouverissa","Vancouveriin","Vancouverista"],meanings:["in Vancouver","to Vancouver","from Vancouver"],answer:0},build:{word:1,extra:["sta","an"]}},
{fi:"Minulla on kaksi kissaa.",en:"I have two cats.",literal:"me-at is two cat-of",punct:".",topic:"home",
 words:[
  {text:"Minulla",gloss:"at me",lemma:"minä",pos:"pronoun · adessive",rule:"minä uses the stem minu- before case endings, then -lla.",parts:[P("Min","stem"),P("u","change",N("stem-change","ä → u","pronoun stem","Personal pronouns change stem before endings: minä → minu-, sinä → sinu-.")),P("lla","role",N("adessive","-lla","at / on","Adessive, at or on. Here it marks the owner: minulla, at me."))]},
  {text:"on",gloss:"is",lemma:"olla",pos:"verb · he/she/it",rule:"The he/she/it form of olla. Irregular, so learn it whole.",parts:[P("on","plain")]},
  {text:"kaksi",gloss:"two",lemma:"kaksi",pos:"number",rule:"Unchanged, but it puts the next noun in the partitive.",parts:[P("kaksi","plain")]},
  {text:"kissaa",gloss:"cats",lemma:"kissa",pos:"noun · partitive",rule:"kissa plus the partitive -a.",parts:[P("kissa","stem"),P("a","role",N("partitive","-a","of","After a number above one: partitive singular. kissa + a = kissaa."))]}],
 phrases:[{from:0,to:1,id:"possession",label:"I have",rule:"Finnish has no verb to have. The owner takes -lla and the verb is on: minulla on, literally at me is."},{from:2,to:3,id:"number-partitive",label:"two cats",rule:"Number + partitive singular: literally two of cat."}],
 misses:[{title:"No verb 'have'",text:"Minulla on is literally at me is. The same frame gives minulla on nälkä, I'm hungry."},{title:"Cats is singular",text:"kissaa is singular, as always after a number."}],
 tags:["stem-change","adessive","partitive","possession","number-partitive"],
 alts:["You have two cats.","I have a cat."],pick:{word:3,options:["kissa","kissaa","kissat"],meanings:["a cat (one)","cats, after a number","the cats"],answer:1},build:{word:0,extra:["ssa","n"]}},
{fi:"Juotko kahvia?",en:"Do you drink coffee?",literal:"drink-you-? coffee-some",punct:"?",topic:"food",
 words:[
  {text:"Juotko",gloss:"do you drink",lemma:"juoda",pos:"verb · present · you · question",rule:"Type 2 verb: drop -da for juo-, add -t for you, then -ko for a question.",parts:[P("Juo","stem"),P("t","gram",N("verb-person","-t","you","-t marks you (one person): juot, you drink.")),P("ko","tone",N("question-ko","-ko","question","-ko turns a statement into a yes/no question. After front vowels it's -kö: syötkö?"))]},
  {text:"kahvia",gloss:"coffee",lemma:"kahvi",pos:"noun · partitive",rule:"kahvi plus the partitive -a.",parts:[P("kahvi","stem"),P("a","role",N("partitive","-a","some","Things you can't count, like coffee or water, take the partitive when you mean some or in general."))]}],
 phrases:[],
 misses:[{title:"No 'do'",text:"English builds the question with do. Finnish just adds -ko to the verb."},{title:"Coffee in general",text:"kahvia means coffee as a substance. kahvin would mean a specific cup, drunk up."}],
 tags:["verb-person","question-ko","partitive"],
 alts:["I drink coffee.","Does he drink coffee?"],pick:{word:1,options:["kahvia","kahvissa","kahviin"],meanings:["(some) coffee","in coffee","into coffee"],answer:0},build:{word:0,extra:["n","kö"]}},
{fi:"Menen kauppaan ostamaan maitoa.",en:"I'm going to the shop to buy milk.",literal:"go-I shop-into buy-ing-into milk-some",punct:".",topic:"food",
 words:[
  {text:"Menen",gloss:"I go",lemma:"mennä",pos:"verb · present · I",rule:"Type 3 verb: drop -nä, add -e- for mene-, then -n.",parts:[P("Men","stem"),P("e","change",N("stem-change","nä → e","stem","Type 3 verbs drop -la, -na, -ra or -sta and add -e-: mennä → mene-.")),P("n","gram",NPERS_I)]},
  {text:"kauppaan",gloss:"to the shop",lemma:"kauppa",pos:"noun · illative",rule:"kauppa plus the illative -an.",parts:[P("kauppa","stem"),P("an","role",N("illative","-an","into","Illative: copy the last vowel and add -n. The pp stays strong here. In kaupassa (in the shop) it weakens to p."))]},
  {text:"ostamaan",gloss:"to buy",lemma:"ostaa",pos:"verb · -ma form · illative",rule:"osta- + -ma- + the illative -an.",parts:[P("osta","stem"),P("ma","gram",N("infinitive","-ma-","verb as noun","-ma- turns the verb into a noun-like form so it can take case endings.")),P("an","role",N("illative","-an","to (do)","After going or coming, the second verb takes the into ending: menen ostamaan, I go to buy."))]},
  {text:"maitoa",gloss:"milk",lemma:"maito",pos:"noun · partitive",rule:"maito plus the partitive -a.",parts:[P("maito","stem"),P("a","role",N("partitive","-a","some","Some milk, an uncountable amount, so partitive."))]}],
 phrases:[],
 misses:[{title:"Two intos",text:"Finnish marks both the place (kauppaan) and the activity (ostamaan) with the into ending. English uses to for both."}],
 tags:["stem-change","verb-person","illative","infinitive","partitive"],
 alts:["I'm in the shop buying milk.","I'm coming from the shop with milk."],pick:{word:1,options:["kaupassa","kauppaan","kaupasta"],meanings:["in the shop","to the shop","from the shop"],answer:1},build:{word:2,extra:["ssa","t"]}}
];


const DIFF = {
  easy: ["hei","moi","kiitos","kyllä","ei","yksi","kaksi","kolme","viikko","maanantai","tänään","huomenna","nyt","päivä","punainen","sininen","musta","oranssi","äiti","isä","tyttö","mies","vesi","kahvi","tee","koti","talo","sauna","pää","nenä","käsi","aurinko","lumi","kylmä","kauppa","ravintola","hotelli","juna","bussi","auto","olla","mennä","syödä","puhua"],
  hard: ["ole hyvä","tervetuloa","seitsemän","kahdeksan","yhdeksän","sata","keskiviikko","torstai","lauantai","tammikuu","tunti","vuosi","aina","ruskea","harmaa","vaaleanpunainen","veli","vaimo","ystävä","juusto","liha","peruna","olut","olohuone","kylpyhuone","tuoli","sänky","hammas","hiukset","selkä","vatsa","sataa","myrsky","pakkanen","lentokenttä","tie","tehdä","nähdä","nukkua"]
};

const UNITS = [
 {id:"g1", title:"I am, I live", rules:["verb-person","stem-change"], intro:"Finnish verbs carry the person in their ending: -n means I, -t means you. So asun is \"I live\" and asut is \"you live\". No separate word for I is needed.", ex:"Asun Vancouverissa."},
 {id:"g2", title:"In and from", rules:["inessive","elative"], intro:"-ssa means in and -sta means from or out of. Words with ä, ö or y take -ssä and -stä instead.", ex:"Olen kolme viikkoa Sisiliassa."},
 {id:"g3", title:"Into", rules:["illative"], intro:"Moving into somewhere: copy the last vowel and add -n. Italia → Italiaan, talo → taloon.", ex:"Lähden huomenna Italiaan."},
 {id:"g4", title:"At, on and having", rules:["adessive","allative","ablative","possession"], intro:"-lla means at or on, -lle onto or to, -lta off or from. -lla is also how Finnish says have: minulla on, literally at me is.", ex:"Minulla on kaksi kissaa."},
 {id:"g5", title:"Some and counting", rules:["partitive","number-partitive"], intro:"The partitive (-a, -ta, -tta) means some, or part of something. Numbers above one also take it: kaksi kissaa.", ex:"Juotko kahvia?"},
 {id:"g6", title:"k, p, t changes", rules:["gradation"], intro:"k, p and t often soften when an ending closes the syllable: lähteä → lähden, kauppa → kaupassa.", ex:"Lähden huomenna Italiaan."},
 {id:"g7", title:"Asking questions", rules:["question-ko"], intro:"Add -ko or -kö to the verb to make a yes/no question: juot (you drink) → juotko? (do you drink?)", ex:"Juotko kahvia?"},
 {id:"g8", title:"Going to do", rules:["infinitive","illative"], intro:"After going or coming, the next verb takes -maan or -mään: menen ostamaan, I go to buy.", ex:"Menen kauppaan ostamaan maitoa."}
];

const LESSONS = {
 g1: {what: "Finnish verbs change their ending to show who is doing the action. The ending does the job of English I, you or we, so the pronoun is usually left out.",
  head: ["Who", "Ending", "asua (live)", "olla (be)"],
  rows: [["minä, I", "-n", "asun", "olen"], ["sinä, you", "-t", "asut", "olet"], ["hän, he/she", "long vowel", "asuu", "on"], ["me, we", "-mme", "asumme", "olemme"], ["te, you all", "-tte", "asutte", "olette"], ["he, they", "-vat / -vät", "asuvat", "ovat"]],
  when: ["Find the stem first. Verbs like asua and puhua drop the final -a: asu-, puhu-. Verbs like syödä and juoda drop -dä/-da: syö-, juo-.", "Verbs ending in -la, -na, -ra or -sta (olla, mennä, tulla) drop that ending and add -e-: ole-, mene-, tule-.", "Then add the person ending."],
  trap: "olla is irregular in two places: hän on (not ole) and he ovat."},
 g2: {what: "Two endings cover a lot of everyday Finnish: -ssa means in, and -sta means from or out of. They go straight onto the word, where English uses a separate preposition.",
  head: ["Ending", "Means", "Back-vowel word", "Front-vowel word"],
  rows: [["-ssa / -ssä", "in, inside", "Kanadassa", "Helsingissä"], ["-sta / -stä", "from, out of", "Kanadasta", "Helsingistä"]],
  when: ["Vowel harmony picks the vowel: words with a, o or u take -ssa/-sta; words with only ä, ö, y, e or i take -ssä/-stä.", "Use them for towns, countries and buildings: kahvilassa, Englannista.", "-sta also means about (kertoa historiasta), and some verbs take it: pidän kirjasta, I like the book."],
  trap: "Open places and surfaces often use -lla/-lta instead (torilla, at the market). That's unit 4."},
 g3: {what: "Moving into or towards a place has its own ending, the illative. It answers the question mihin, where to?",
  head: ["Word type", "How", "Example"],
  rows: [["Ends in a short vowel", "copy the vowel + n", "Italia → Italiaan, talo → taloon"], ["Ends in -i (many words)", "i → e, then copy + n", "Suomi → Suomeen"], ["One syllable, long vowel", "-h + vowel + n", "maa → maahan, työ → työhön"], ["Longer word, long vowel", "-seen", "Lontoo → Lontooseen"]],
  when: ["After verbs of moving: mennä, tulla, lähteä, matkustaa, muuttaa.", "When putting something in: laitan maidon jääkaappiin.", "Adjectives copy it: uuteen ravintolaan, to a new restaurant."],
  trap: "The illative keeps the strong consonant: kauppa → kauppaan (not kaupaan), even though kaupassa weakens."},
 g4: {what: "The -lla family works like -ssa, but for surfaces, open places and people: at, on, onto, off. -lla also gives Finnish its way of saying have.",
  head: ["Ending", "Means", "Example"],
  rows: [["-lla / -llä", "at, on", "pöydällä, on the table"], ["-lle", "onto, to", "pöydälle, onto the table"], ["-lta / -ltä", "off, from", "pöydältä, off the table"]],
  when: ["Having: the owner takes -lla and the verb is on: minulla on, sinulla on, hänellä on, meillä on, teillä on, heillä on.", "Times of day: aamulla, illalla, yöllä.", "Transport: bussilla, by bus; pyörällä, by bike."],
  trap: "The verb never changes in a having sentence: meillä on, not meillä olemme."},
 g5: {what: "The partitive is Finland's most-used case. It means some, part of, or an unfinished amount.",
  head: ["Word ends in", "Ending", "Example"],
  rows: [["one short vowel", "-a / -ä", "kala → kalaa, leipä → leipää"], ["a long vowel or a consonant", "-ta / -tä", "tee → teetä, avain → avainta"], ["-e", "-tta / -ttä", "tuore → tuoretta"]],
  when: ["After every number above one: kaksi kissaa, kolme omenaa.", "Some amounts and uncountable things: juon kahvia.", "In negatives: minulla ei ole aikaa.", "After some verbs: tavata, rakastaa, opettaa, and for actions in progress: luen kirjaa."],
  trap: "After a number the noun stays singular: kolme omenaa, never omenat."},
 g6: {what: "k, p and t often change when an ending is added. This is consonant gradation, and it's why many words look different in a sentence.",
  head: ["Strong", "Weak", "Example"],
  rows: [["kk", "k", "viikko → viikon"], ["pp", "p", "kauppa → kaupassa"], ["tt", "t", "ottaa → otan"], ["t", "d", "pöytä → pöydällä"], ["k", "disappears", "lukea → luen"], ["p", "v", "leipä → leivän"], ["nt / nk / lt", "nn / ng / ll", "Englanti → Englannista"]],
  when: ["The weak form appears when an ending closes the last syllable, like -n, -t, -ssa or -lla.", "Endings that keep the syllable open keep the strong form: the he/she form (nukkuu), the illative (kauppaan) and the partitive (kauppaa)."],
  trap: "Some verbs go the other way and strengthen: tavata → tapaan, opetella → opettelen."},
 g7: {what: "Add -ko or -kö to the first word to make a yes/no question. That word, usually the verb, moves to the front.",
  head: ["Statement", "Question", "Means"],
  rows: [["Asut Suomessa.", "Asutko Suomessa?", "Do you live in Finland?"], ["Tämä on bussi.", "Onko tämä bussi?", "Is this the bus?"], ["Pidät saunasta.", "Pidätkö saunasta?", "Do you like the sauna?"]],
  when: ["Words with ä, ö or y take -kö: pidätkö, tiedätkö.", "Answer by repeating the verb: Puhutko suomea? Puhun. or En puhu.", "Saanko…? (may I have…?) is the polite way to ask for something."],
  trap: "Don't add -ko when there's a question word already: Missä asut? not Missä asutko?"},
 g8: {what: "After verbs of going, the next verb takes -maan or -mään: menen syömään, I'm going to eat. It's literally 'into eating'.",
  head: ["Form", "Means", "Example"],
  rows: [["-maan / -mään", "going to do", "menen uimaan"], ["-massa / -mässä", "doing (there)", "olen uimassa"], ["-masta / -mästä", "coming back from doing", "tulen uimasta"]],
  when: ["Build it from the they-form: they swim, uivat → ui- + maan = uimaan.", "Use it after mennä, tulla, lähteä, jäädä, and after opetella (learn to)."],
  trap: "After haluta (want), voida (can) or täytyy (must), use the plain dictionary form: haluan uida, not haluan uimaan."}
};
return {LAYERS, RULES, VOCAB, STARTERS, DIFF, UNITS, LESSONS};
})();
