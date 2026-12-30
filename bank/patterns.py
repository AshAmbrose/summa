"""Sentence patterns: slots filled from checked word lists, so the app gets many correct sentences
without each one being written by hand. Every Finnish form is written out here once (with its
breakdown); build.py turns the combinations into ordinary bank entries.

Word format is the same as the .txt sources: (surface, lemma, gloss, segs or None).
"""
import random

# ---------------------------------------------------------------- subjects
# person: 1-6. en: English subject. be: contracted 'be' form. third: takes -s in English.
PRON = {
    1: ('Minä', 'minä', 'I'), 2: ('Sinä', 'sinä', 'you'), 3: ('Hän', 'hän', 'he / she'),
    4: ('Me', 'me', 'we'), 5: ('Te', 'te', 'you (plural)'), 6: ('He', 'he', 'they'),
}
SUBJECTS = [
    # (fi word or None if dropped, person, English subject, contracted be)
    (None, 1, 'I', "I'm"), ('Minä', 1, 'I', "I'm"),
    (None, 2, 'you', "you're"), ('Sinä', 2, 'you', "you're"),
    ('Hän', 3, 'she', "she's"), ('Hän', 3, 'he', "he's"),
    ('Mikko', 3, 'Mikko', 'Mikko is'), ('Anna', 3, 'Anna', 'Anna is'), ('Äiti', 3, 'Mum', 'Mum is'), ('Isä', 3, 'Dad', 'Dad is'),
    (None, 4, 'we', "we're"), ('Me', 4, 'we', "we're"),
    (None, 5, 'you', "you're"), ('Te', 5, 'you', "you're"),
    ('He', 6, 'they', "they're"), ('Lapset', 6, 'the children', 'the children are'),
]
SUBJ_WORDS = {
    'Minä': ('Minä', 'minä', 'I', None), 'Sinä': ('Sinä', 'sinä', 'you', None), 'Hän': ('Hän', 'hän', 'he / she', None),
    'Me': ('Me', 'me', 'we', None), 'Te': ('Te', 'te', 'you (plural)', None), 'He': ('He', 'he', 'they', None),
    'Mikko': ('Mikko', 'Mikko', 'Mikko', None), 'Anna': ('Anna', 'Anna', 'Anna', None),
    'Äiti': ('Äiti', 'äiti', 'Mum', None), 'Isä': ('Isä', 'isä', 'Dad', None),
    'Lapset': ('Lapset', 'lapsi', 'children', 'Lap|se:st:si → se|t:pl'),
}

def conj(lemma, gloss, forms):
    """forms: list of 6 (surface, segs). gloss: English base verb."""
    return {p + 1: (s, lemma, gloss, g) for p, (s, g) in enumerate(forms)}

ASUA = conj('asua', 'live', [('asun', 'asu|n:p1'), ('asut', 'asu|t:p2'), ('asuu', 'asu|u:p3:-V:he/she'),
                            ('asumme', 'asu|mme:p4'), ('asutte', 'asu|tte:p5'), ('asuvat', 'asu|vat:p6')])
PUHUA = conj('puhua', 'speak', [('puhun', 'puhu|n:p1'), ('puhut', 'puhu|t:p2'), ('puhuu', 'puhu|u:p3:-V:he/she'),
                               ('puhumme', 'puhu|mme:p4'), ('puhutte', 'puhu|tte:p5'), ('puhuvat', 'puhu|vat:p6')])
OLLA = conj('olla', 'be', [('olen', 'ol|e:st:la → e|n:p1'), ('olet', 'ol|e:st:la → e|t:p2'), ('on', None),
                          ('olemme', 'ol|e:st:la → e|mme:p4'), ('olette', 'ol|e:st:la → e|tte:p5'), ('ovat', 'o|vat:p6')])
TULLA = conj('tulla', 'come', [('tulen', 'tul|e:st:la → e|n:p1'), ('tulet', 'tul|e:st:la → e|t:p2'), ('tulee', 'tul|e:st:la → e|e:p3:-V:he/she'),
                              ('tulemme', 'tul|e:st:la → e|mme:p4'), ('tulette', 'tul|e:st:la → e|tte:p5'), ('tulevat', 'tul|e:st:la → e|vat:p6')])

def w(surface, lemma, gloss, segs=None): return (surface, lemma, gloss, segs)

CITIES = [  # (word, English)
    (w('Helsingissä', 'Helsinki', 'in Helsinki', 'Helsi|ng:gr:nk → ng|i|ssä:ine'), 'in Helsinki'),
    (w('Turussa', 'Turku', 'in Turku', 'Tu|r:gr:rk → r|u|ssa:ine'), 'in Turku'),
    (w('Oulussa', 'Oulu', 'in Oulu', 'Oulu|ssa:ine'), 'in Oulu'),
    (w('Vancouverissa', 'Vancouver', 'in Vancouver', 'Vancouver|i:hv:+i|ssa:ine'), 'in Vancouver'),
    (w('Lontoossa', 'Lontoo', 'in London', 'Lontoo|ssa:ine'), 'in London'),
    (w('Tukholmassa', 'Tukholma', 'in Stockholm', 'Tukholma|ssa:ine'), 'in Stockholm'),
    (w('Suomessa', 'Suomi', 'in Finland', 'Suom|e:st:i → e|ssa:ine'), 'in Finland'),
    (w('Kanadassa', 'Kanada', 'in Canada', 'Kanada|ssa:ine'), 'in Canada'),
]
ROOMS = [
    (w('keittiössä', 'keittiö', 'in the kitchen', 'keittiö|ssä:ine'), 'in the kitchen'),
    (w('olohuoneessa', 'olohuone', 'in the living room', 'olohuone|e:st:e → ee|ssa:ine'), 'in the living room'),
    (w('makuuhuoneessa', 'makuuhuone', 'in the bedroom', 'makuuhuone|e:st:e → ee|ssa:ine'), 'in the bedroom'),
    (w('kylpyhuoneessa', 'kylpyhuone', 'in the bathroom', 'kylpyhuone|e:st:e → ee|ssa:ine'), 'in the bathroom'),
    (w('saunassa', 'sauna', 'in the sauna', 'sauna|ssa:ine'), 'in the sauna'),
    (w('eteisessä', 'eteinen', 'in the hall', 'etei|se:st:nen → se|ssä:ine'), 'in the hall'),
]
JOBS = [  # singular subjects only
    (w('opettaja', 'opettaja', 'teacher'), 'a teacher'), (w('lääkäri', 'lääkäri', 'doctor'), 'a doctor'),
    (w('opiskelija', 'opiskelija', 'student'), 'a student'), (w('sairaanhoitaja', 'sairaanhoitaja', 'nurse'), 'a nurse'),
    (w('insinööri', 'insinööri', 'engineer'), 'an engineer'), (w('kokki', 'kokki', 'cook'), 'a cook'),
]
LANGS = [
    (w('suomea', 'suomi', 'Finnish', 'suom|e:st:i → e|a:par::(partitive object)'), 'Finnish'),
    (w('englantia', 'englanti', 'English', 'englanti|a:par::(partitive object)'), 'English'),
    (w('ruotsia', 'ruotsi', 'Swedish', 'ruotsi|a:par::(partitive object)'), 'Swedish'),
    (w('ranskaa', 'ranska', 'French', 'ranska|a:par::(partitive object)'), 'French'),
    (w('saksaa', 'saksa', 'German', 'saksa|a:par::(partitive object)'), 'German'),
    (w('espanjaa', 'espanja', 'Spanish', 'espanja|a:par::(partitive object)'), 'Spanish'),
]
AT = [
    (w('kahvilassa', 'kahvila', 'at the café', 'kahvila|ssa:ine'), 'at the café'),
    (w('kaupassa', 'kauppa', 'at the shop', 'kau|p:gr:pp → p|a|ssa:ine'), 'at the shop'),
    (w('kirjastossa', 'kirjasto', 'at the library', 'kirjasto|ssa:ine'), 'at the library'),
    (w('koulussa', 'koulu', 'at school', 'koulu|ssa:ine'), 'at school'),
    (w('töissä', 'työ', 'at work', 't|ö:st:yö → ö|i:pl|ssä:ine::at (work)'), 'at work'),
]
FROM = [
    (w('kaupasta', 'kauppa', 'from the shop', 'kau|p:gr:pp → p|a|sta:ela'), 'from the shop'),
    (w('koulusta', 'koulu', 'from school', 'koulu|sta:ela'), 'from school'),
    (w('töistä', 'työ', 'from work', 't|ö:st:yö → ö|i:pl|stä:ela::from (work)'), 'from work'),
    (w('kirjastosta', 'kirjasto', 'from the library', 'kirjasto|sta:ela'), 'from the library'),
    (w('saunasta', 'sauna', 'from the sauna', 'sauna|sta:ela'), 'from the sauna'),
    (w('kahvilasta', 'kahvila', 'from the café', 'kahvila|sta:ela'), 'from the café'),
]
COUNTRIES = [
    (w('Suomesta', 'Suomi', 'from Finland', 'Suom|e:st:i → e|sta:ela'), 'Finland'),
    (w('Englannista', 'Englanti', 'from England', 'Engla|nn:gr:nt → nn|i|sta:ela'), 'England'),
    (w('Kanadasta', 'Kanada', 'from Canada', 'Kanada|sta:ela'), 'Canada'),
    (w('Ruotsista', 'Ruotsi', 'from Sweden', 'Ruotsi|sta:ela'), 'Sweden'),
    (w('Italiasta', 'Italia', 'from Italy', 'Italia|sta:ela'), 'Italy'),
    (w('Virosta', 'Viro', 'from Estonia', 'Viro|sta:ela'), 'Estonia'),
]
KOTOISIN = w('kotoisin', 'kotoisin', 'originally')

def third(en): return en + ('es' if en.endswith(('sh', 'ch', 's')) else 's')

def en_simple(subj, person, verb):
    v = third(verb) if person in (3,) or subj[2] in ('Mikko', 'Anna', 'Mum', 'Dad') else verb
    return f"{subj[2]} {v}"

# ---------------------------------------------------------------- patterns
# Each pattern: id, unit, topic, tier, subject filter, builder(subject, option) -> (fi_words, en)
def P_live(s, o):
    return [ASUA[s[1]], o[0]], f"{en_simple(s, s[1], 'live')} {o[1]}"
def P_speak(s, o):
    return [PUHUA[s[1]], o[0]], f"{en_simple(s, s[1], 'speak')} {o[1]}"
def P_job(s, o):
    return [OLLA[s[1]], o[0]], f"{s[3]} {o[1]}"
def P_room(s, o):
    return [OLLA[s[1]], o[0]], f"{s[3]} {o[1]}"
def P_at(s, o):
    return [OLLA[s[1]], o[0]], f"{s[3]} {o[1]}"
def P_from(s, o):
    return [TULLA[s[1]], o[0]], f"{s[3]} coming {o[1]}"
def P_origin(s, o):
    return [OLLA[s[1]], KOTOISIN, o[0]], f"{s[3]} from {o[1]}"

PATTERNS = [
    ('g1-pat-live', 'g1', 'home', 1, None, CITIES, P_live, 30),
    ('g1-pat-speak', 'g1', 'people', 1, None, LANGS, P_speak, 30),
    ('g1-pat-job', 'g1', 'people', 1, (1, 2, 3), JOBS, P_job, 24),
    ('g1-pat-room', 'g1', 'home', 1, None, ROOMS, P_room, 30),
    ('g2-pat-at', 'g2', 'town', 1, None, AT, P_at, 30),
    ('g2-pat-from', 'g2', 'town', 1, None, FROM, P_from, 30),
    ('g2-pat-origin', 'g2', 'people', 2, None, COUNTRIES, P_origin, 30),
]

NOTES = {
    'dropped': "No minä needed :: The verb ending already says who: asun can only mean I live. Finnish usually leaves out minä, sinä, me and te.",
    'kept': "Pronoun kept :: Saying minä, sinä, me or te as well is fine, and adds a little emphasis: minä asun, I live (not someone else).",
    'han': "hän is he or she :: Finnish has one word for he and she: hän. Context tells you which.",
}

def capital(fi_words):
    s, l, g, segs = fi_words[0]
    if s[0].islower():
        s2 = s[0].upper() + s[1:]
        segs2 = (segs[0].upper() + segs[1:]) if segs else None
        fi_words[0] = (s2, l, g, segs2)
    return fi_words

def sentence(s, opt, build):
    fi, en = build(s, opt)
    words = ([SUBJ_WORDS[s[0]]] if s[0] else []) + list(fi)
    words = capital(words)
    en = en[0].upper() + en[1:] + '.'
    return words, en

# Only use slot words the learner has already met: a word is allowed in a unit's patterns
# if its lemma appears in a hand-written sentence of that unit or an earlier one.
from pathlib import Path
UNIT_ORDER = ['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8'] + [f'y2{c}' for c in 'abcdefghijklm'] + [f'y3{c}' for c in 'abcdefghijklm']
def known_upto(unit):
    src = Path(__file__).parent / 'src'
    lem = set()
    for u in UNIT_ORDER[:UNIT_ORDER.index(unit) + 1]:
        f = src / f'{u}.txt'
        if not f.exists(): continue
        for line in f.read_text(encoding='utf-8').splitlines():
            if line.startswith('- '):
                p = [x.strip() for x in line[2:].split('|')]
                lem.add(p[0].lower()); lem.add((p[1] if len(p) > 2 else p[0]).lower())
            elif line.startswith('@ '):
                lem.update(t.lower() for t in __import__('re').findall(r"[\wåäöÅÄÖ-]+", line[2:].split(' = ')[0]))
    return lem
ALWAYS = {'minä', 'sinä', 'hän', 'me', 'te', 'he'}
DROPPED = []
KNOWN = {u: known_upto(u) for u in UNIT_ORDER}  # (pattern, word) pairs left out because not yet taught; build.py prints them

NEG_VERBS = {
    1: w('en', 'ei', "don't", 'e|n:p1'),
    2: w('et', 'ei', "don't", 'e|t:p2'),
    3: w('ei', 'ei', "doesn't"),
    4: w('emme', 'ei', "don't", 'e|mme:p4'),
    5: w('ette', 'ei', "don't", 'e|tte:p5'),
    6: w('eivät', 'ei', "don't", 'ei|vät:p6'),
}
PUHU_STEM = w('puhu', 'puhua', 'speak')
MAKSAA_3 = w('maksaa', 'maksaa', 'costs', 'maksa|a:p3:-V:it')
EUROA = w('euroa', 'euro', 'euros', 'euro|a:par::(after a number, not 1)')

C1C_PLACES = [
    (w('täällä', 'täällä', 'here'), 'here'),
    (w('kotona', 'kotona', 'at home'), 'at home'),
    (w('koulussa', 'koulu', 'at school', 'koulu|ssa:ine'), 'at school'),
    (w('töissä', 'työ', 'at work', 't|ö:st:yö → ö|i:pl|ssä:ine::at (work)'), 'at work'),
]
C2_LANGS = LANGS[:4]  # suomi, englanti, ruotsi, ranska (all in c2a vocab)
C2F_ITEMS = [
    (w('Kahvi', 'kahvi', 'coffee'), 'Coffee'),
    (w('Tee', 'tee', 'tea'), 'Tea'),
    (w('Jäätelö', 'jäätelö', 'ice cream'), 'Ice cream'),
    (w('Lippu', 'lippu', 'the ticket'), 'The ticket'),
    (w('Kirja', 'kirja', 'the book'), 'The book'),
]
C2F_NUMS = [
    (w('kaksi', 'kaksi', 'two'), 'two'),
    (w('kolme', 'kolme', 'three'), 'three'),
    (w('neljä', 'neljä', 'four'), 'four'),
    (w('viisi', 'viisi', 'five'), 'five'),
    (w('kuusi', 'kuusi', 'six'), 'six'),
    (w('seitsemän', 'seitsemän', 'seven'), 'seven'),
    (w('kahdeksan', 'kahdeksan', 'eight'), 'eight'),
    (w('yhdeksän', 'yhdeksän', 'nine'), 'nine'),
    (w('kymmenen', 'kymmenen', 'ten'), 'ten'),
]
CH_SUBJECTS = [s for s in SUBJECTS if s[0] in (None, 'Minä', 'Sinä', 'Hän', 'Me', 'Te', 'He')]

def P_neg_speak(s, o):
    neg = "doesn't" if s[1] == 3 else "don't"
    return [NEG_VERBS[s[1]], PUHU_STEM, o[0]], f"{s[2]} {neg} speak {o[1]}"

def P_price(item, num):
    return [item[0], MAKSAA_3, num[0], EUROA], f"{item[1]} costs {num[1]} euros"

CH_PATTERNS = [
    ('c1c-pat-olla', 'c1c', 'home', 1, CH_SUBJECTS, C1C_PLACES, P_at, 10),
    ('c2a-pat-origin', 'c2a', 'people', 1, CH_SUBJECTS, COUNTRIES, P_origin, 10),
    ('c2b-pat-speak', 'c2b', 'people', 1, CH_SUBJECTS, C2_LANGS, P_speak, 10),
    ('c2c-pat-neg', 'c2c', 'people', 1, CH_SUBJECTS, C2_LANGS, P_neg_speak, 10),
]

def generate_chapters(existing_fi=None, seed=2026):
    rng = random.Random(seed)
    out, forms = [], {}
    existing = set(existing_fi or ())
    for pid, unit, topic, tier, subs, opts, build, cap in CH_PATTERNS:
        combos = [(s, o) for s in subs for o in opts]
        rng.shuffle(combos)
        picked, seen = [], set()
        for s, o in combos:
            if s[0] == 'Lapset' and o[0][1] == 'työ': continue
            words, en = sentence(s, o, build)
            fi = ' '.join(x[0] for x in words) + '.'
            if fi in seen or fi.lower() in existing: continue
            others = [t for t in subs if sentence(t, o, build)[1] != en and t[1] != s[1] and not {t[1], s[1]} == {2, 5}]
            alt1 = sentence(rng.choice(others), o, build)[1] if others else None
            pool = [x for x in opts if x is not o]
            if not pool: continue
            alt2 = sentence(s, rng.choice(pool), build)[1]
            if not alt1 or alt1 == alt2: continue
            notes = []
            if s[0] is None: notes.append(NOTES['dropped'])
            elif s[0] in ('Minä', 'Sinä', 'Me', 'Te'): notes.append(NOTES['kept'])
            if s[0] == 'Hän': notes.append(NOTES['han'])
            seen.add(fi)
            picked.append({'pattern': pid, 'unit': unit, 'topic': topic, 'tier': tier, 'fi': fi, 'words': words,
                           'en': en, 'alts': [alt1, alt2], 'notes': notes})
            for x in words: forms[x[0].lower()] = x
            if len(picked) >= cap: break
        out += picked
    # Price pattern for c2f (item + maksaa + number + euroa)
    combos = [(it, num) for it in C2F_ITEMS for num in C2F_NUMS]
    rng.shuffle(combos)
    picked, seen = [], set()
    for it, num in combos:
        words, en = P_price(it, num)
        words = capital(list(words))
        fi = ' '.join(x[0] for x in words) + '.'
        en = en[0].upper() + en[1:] + '.'
        if fi in seen or fi.lower() in existing: continue
        alt1 = P_price(it, rng.choice([n for n in C2F_NUMS if n is not num]))[1] + '.'
        alt2 = P_price(rng.choice([x for x in C2F_ITEMS if x is not it]), num)[1] + '.'
        seen.add(fi)
        picked.append({'pattern': 'c2f-pat-price', 'unit': 'c2f', 'topic': 'numbers', 'tier': 1, 'fi': fi, 'words': words,
                       'en': en, 'alts': [alt1, alt2], 'notes': []})
        for x in words: forms[x[0].lower()] = x
        if len(picked) >= 8: break
    out += picked
    return out, forms

def generate(seed=1917):
    rng = random.Random(seed)
    out = []  # list of dicts: {pattern, unit, topic, tier, words, en, alts, notes}
    forms = {}
    for pid, unit, topic, tier, persons, opts, build, cap in PATTERNS:
        # each word joins the patterns from the first unit that teaches it; a sentence belongs to the
        # latest unit among its pattern, its subject and its slot word, so nothing appears before it's taught
        def first(word):
            if word[1].lower() in ALWAYS: return 0
            for i, u in enumerate(UNIT_ORDER):
                if word[1].lower() in KNOWN[u] or word[0].lower() in KNOWN[u]: return i
            return None
        base = UNIT_ORDER.index(unit)
        subs = [s for s in SUBJECTS if (not persons or s[1] in persons) and (s[0] is None or first(SUBJ_WORDS[s[0]]) is not None)]
        su = {id(s): 0 if s[0] is None else first(SUBJ_WORDS[s[0]]) for s in subs}
        DROPPED.extend((pid, o[0][0]) for o in opts if first(o[0]) is None)
        opts = [o for o in opts if first(o[0]) is not None]
        ou = {id(o): first(o[0]) for o in opts}
        if len(opts) < 3 or not subs: continue
        combos = [(s, o) for s in subs for o in opts]
        rng.shuffle(combos)
        picked, seen = [], set()
        for s, o in combos:
            if s[0] == 'Lapset' and o[0][1] == 'työ': continue
            words, en = sentence(s, o, build)
            fi = ' '.join(x[0] for x in words) + '.'
            if fi in seen: continue
            # wrong translations: another person (with different English) and another option
            others = [t for t in subs if su[id(t)] <= max(base, ou[id(o)], su[id(s)]) and sentence(t, o, build)[1] != en and t[1] != s[1] and not {t[1], s[1]} == {2, 5}]
            alt1 = sentence(rng.choice(others), o, build)[1] if others else None
            lvl = max(base, ou[id(o)], su[id(s)])
            pool = [x for x in opts if x is not o and ou[id(x)] <= lvl]
            if not pool: continue
            alt2 = sentence(s, rng.choice(pool), build)[1]
            if not alt1 or alt1 == alt2: continue
            notes = []
            if s[0] is None: notes.append(NOTES['dropped'])
            elif s[0] in ('Minä', 'Sinä', 'Me', 'Te'): notes.append(NOTES['kept'])
            if s[0] == 'Hän': notes.append(NOTES['han'])
            seen.add(fi)
            picked.append({'pattern': pid, 'unit': UNIT_ORDER[lvl], 'topic': topic, 'tier': tier, 'fi': fi, 'words': words,
                           'en': en, 'alts': [alt1, alt2], 'notes': notes})
            for x in words: forms[x[0].lower()] = x
            if len(picked) >= cap: break
        out += picked
    ch_out, ch_forms = generate_chapters({x['fi'].lower() for x in out})
    out += ch_out
    forms.update(ch_forms)
    return out, forms

def as_dsl(gen):
    """Render generated sentences in the .txt format so build.py parses them like any other."""
    lines = []
    for n, g in enumerate(gen):
        lines.append(f"# {g['unit']} | patterns")
        lines.append(f"## P{n:04d}~{g['pattern']} | {g['topic']}")
        lines.append(f"@ {g['fi']} = {g['en']} || {g['alts'][0]} || {g['alts'][1]}")
        for s, l, gl, segs in g['words']:
            lines.append(f"- {s} | {l} | {gl}" + (f" | {segs}" if segs else ''))
        for t in g['notes']: lines.append('! ' + t)
    return '\n'.join(lines) + '\n'
