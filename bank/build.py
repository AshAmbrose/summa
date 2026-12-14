#!/usr/bin/env python3
"""Sentence bank compiler for Finnish, word by word.

Source format (bank/src/*.txt):
  # g1 | I am, I live                unit header
  ## g1a | home                      family header (id | topic)
  @ Finnish sentence. = English. || wrong translation 1 || wrong translation 2
  - surface | lemma | gloss | seg|seg:code|seg:code:label:sub   (full word)
  - surface | gloss                                               (fixed word, learn whole)
  -! surface | ...                                                (sentence-local homograph override)
  ph 0-1 poss I have                 phrase across words (from-to, code, label)
  ! Title :: text                    what word-for-word misses
Words not defined in a sentence are looked up in everything defined earlier.
"""
import json, re, sys, pathlib

ROOT = pathlib.Path(__file__).parent
CODES = {
 'p1':('gram','verb-person','I','-n marks I (minä). The ending already shows who, so minä is usually left out.'),
 'p2':('gram','verb-person','you','-t marks you, one person (sinä).'),
 'p3':('gram','verb-person','he/she/it','The he/she/it form usually doubles the last vowel of the stem: asuu, matkustaa, nukkuu.'),
 'p4':('gram','verb-person','we','-mme marks we (me).'),
 'p5':('gram','verb-person','you all','-tte marks you, more than one person (te).'),
 'p6':('gram','verb-person','they','-vat or -vät marks they (he).'),
 'past':('gram','past','past','-i- marks the past tense: ostan (I buy) → ostin (I bought).'),
 'cond':('gram','conditional','would','-isi- means would: haluan (I want) → haluaisin (I would like).'),
 'part':('gram','participle','has done','-nut or -nyt is the past participle. With olla it makes the perfect: olen asunut, I have lived.'),
 'inf':('gram','infinitive','verb as noun','-ma- or -mä- turns a verb into a noun-like form so it can take a case ending.'),
 'pl':('gram','plural','plural','Plural: -t at the end of a word, or -i- (sometimes -j-) before another ending.'),
 'px1':('gram','possessive','my','-ni means my: ystäväni, my friend.'),
 'px2':('gram','possessive','your','-si means your: ystäväsi, your friend.'),
 'px3':('gram','possessive','his/her','-nsa/-nsä means his or her own: ystäväänsä, his or her friend.'),
 'px4':('gram','possessive','our','-mme means our: kotimme, our home.'),
 'ine':('role','inessive','in','Inessive -ssa/-ssä: inside, in. Words with ä, ö or y take -ssä.'),
 'ela':('role','elative','from','Elative -sta/-stä: out of or from inside. Also means about, and some verbs take it: pidän kirjasta, I like the book.'),
 'ill':('role','illative','into / to','Illative, movement into: usually copy the last vowel and add -n (Italia → Italiaan, talo → taloon). Long vowels take -hVn or -seen (maa → maahan).'),
 'ade':('role','adessive','at / on','Adessive -lla/-llä: at or on. Also used for owners (minulla on), times of day (aamulla) and transport (bussilla).'),
 'abl':('role','ablative','from','Ablative -lta/-ltä: off, or from a surface or a person (äidiltä, from mum). Also clock times: kuudelta, at six.'),
 'all':('role','allative','to / onto','Allative -lle/-lle: onto, or to a person or an open place (äidille, to mum; järvelle, to the lake).'),
 'par':('role','partitive','some / of','Partitive -a, -ta or -tta: after numbers, for some amounts, in negative sentences, and for the objects of many verbs (tavata, rakastaa, opettaa).'),
 'gen':('role','genitive',"'s / of","Genitive -n: belonging, like 's (Rooman keskusta, Rome's centre). Words like kanssa (with) and vieressä (next to) also take it."),
 'acc':('role','accusative','whole object',"Object ending -n: a whole, specific thing the action completes (ostan auton, I'll buy the car)."),
 'dur':('role','accusative','for all of','With time words, -n means for the whole of: koko viikonlopun, all weekend.'),
 'ess':('role','essive','on / as','Essive -na/-nä: as, or on a day (lauantaina, on Saturday).'),
 'tra':('role','translative','for / into','Translative -ksi: becoming something, or for a time or purpose (aamupalaksi, for breakfast).'),
 'ko':('tone','question-ko','question','-ko or -kö turns a statement into a yes/no question. Words with ä, ö or y take -kö.'),
 'kin':('tone','clitic-kin','also / even','-kin means also or even.'),
 'han':('tone','clitic-han','you know','-han/-hän softens a sentence or adds "you know".'),
 'evr':('role','habitual','every','-sin / -isin on a time word means every or regularly: perjantaisin, on Fridays; iltaisin, in the evenings.'),
 'gr':('change','gradation','softened','Consonant gradation: k, p and t weaken when an ending closes the syllable (kk → k, pp → p, tt → t, t → d, nt → nn, nk → ng, p → v). Some verbs strengthen instead (tavata → tapaan).'),
 'st':('change','stem-change','stem','The dictionary form changes before endings: type 3 verbs drop -la/-na/-ra/-sta and add -e- (mennä → mene-), and many words ending in -i switch to -e- (Suomi → Suome-).'),
 'hv':('change','helper-vowel','helper','Words ending in a consonant get a helper -i- before endings: Vancouverissa.'),
 'cmp':('gram','comparative','more / -er','-mpi means more, like English -er: iso → isompi, bigger. Before another ending it becomes -mpa- or -mma-: isommassa, in a bigger one.'),
 'sup':('gram','superlative','most / -est','-in means most, like English -est: iso → isoin, biggest. Before another ending it becomes -impa- or -imma-: isoimmassa.'),
 'imp':('gram','imperative','command','Commands. To one person, use the I-form without -n: tule!, come! To several people, or politely, add -kaa/-kää: tulkaa!'),
 'pass':('gram','passive','one / people','Passive -taan/-tään (or -aan/-ään): the action happens without saying who does it. Täällä puhutaan suomea: Finnish is spoken here. In everyday speech it is also the we-form: me mennään, we\'re going.'),
 'ppas':('gram','passive-past','was done','Past passive -ttiin/-tiin: someone did it, but we don\'t say who. Talo rakennettiin 1950: the house was built in 1950.'),
 'pva':('gram','participle','-ing / that does','Present participle -va/-vä works like an adjective: nukkuva kissa, a sleeping cat; seuraava bussi, the next (following) bus.'),
 'ptu':('gram','participle','-ed / done','Passive past participle -ttu/-tty or -tu/-ty: done to something. Suljettu ovi: a closed door.'),
 'agt':('gram','participle','made by','Agent participle -ma/-mä: done by someone. Äidin tekemä kakku: a cake made by mum. The doer takes -n.'),
 'nom':('gram','infinitive','-ing (thing)','-minen turns a verb into a noun, like English -ing: uida → uiminen, swimming. Before endings it becomes -mise-: uimisesta.'),
 'car':('gram','caritive','-less / -free','-ton/-tön means without, like English -less or -free: sokeriton, sugar-free; työtön, jobless.'),
 'ord':('gram','ordinal','-th','-s makes an ordinal number: viisi → viides, fifth. Before endings it becomes -nne- or -nte-: viidentenä, on the fifth.'),
 'kaan':('tone','clitic-kin','either / even','-kaan/-kään is the partner of -kin in negative sentences: en minäkään, me neither; ei yhtään, not even one.'),
 'sp':('change','spoken','spoken','Spoken Finnish shortens and merges words: minä → mä, olen → oon, tuletko sinä → tuutsä. Normal with friends and family, but not in formal writing.'),
}
PHRASES = {
 'poss':('possession','There is no verb "to have". The owner takes -lla/-llä and the verb is on: minulla on, literally at me is. In negatives: minulla ei ole + partitive.'),
 'num':('number-partitive','Number + partitive singular: kolme omenaa, literally three of apple. The noun stays singular.'),
 'must':('necessive','Must: the person takes -n (minun) and the verb stays in the it-form: minun täytyy, pitääkö minun.'),
 'exist':('existential','There is: the place comes first and the thing after the verb: pöydällä on kirja, there is a book on the table.'),
 'agr':('agreement','Adjectives copy the ending of their noun: iso talo, isossa talossa (in a big house), isoon taloon (into a big house).'),
 'neg':('negative','Saying no uses a negative verb that takes the person ending (en, et, ei, emme, ette, eivät). The main verb loses its ending: en tiedä, I don\'t know.'),
 'perf':('perfect','olla + -nut/-nyt is the perfect: olen käynyt, I have been. Use it for experiences and things that are still true now.'),
 'plup':('pluperfect','oli + -nut/-nyt is the pluperfect: olin jo syönyt, I had already eaten. It sets one past event before another.'),
 'comp':('comparison','Comparing two things: X on isompi kuin Y, X is bigger than Y.'),
 'rel':('relative','joka (who, which) starts a describing clause and takes whatever ending its own clause needs: talo, jossa asun, the house I live in (literally: in which I live).'),
 'opin':('opinion','Giving an opinion: minun mielestäni or minusta + a statement. Literally: in my mind, from me.'),
 'cpast':('conditional-perfect','olisi + -nut/-nyt means would have: olisin tullut, I would have come.'),
 'nec2':('necessive','Must, need to and should: the person takes -n and the verb stays in the it-form (minun pitää lähteä, I have to leave). Kannattaa means it\'s worth it, you should.'),
}
CASE_NAMES = {'inessive':'inessive','elative':'elative','illative':'illative','adessive':'adessive','ablative':'ablative','allative':'allative','partitive':'partitive','genitive':'genitive','accusative':'object','essive':'essive','translative':'translative'}
PUNCT = '.,!?;:'

def die(msg, ctx):
    print(f"ERROR {ctx}: {msg}"); sys.exit(1)

def parse_segs(surface, segs, ctx):
    parts = []
    for s in segs.split('|'):
        bits = s.split(':')
        t = bits[0]; code = bits[1] if len(bits) > 1 and bits[1] else None
        if not code:
            parts.append({'t': t, 'k': 'stem', 'note': None}); continue
        if code not in CODES: die(f"unknown code {code}", ctx)
        k, rid, sub, rule = CODES[code]
        label = bits[2] if len(bits) > 2 and bits[2] else ('-' + t if k != 'change' else None)
        if k == 'change' and not label: die(f"change segment '{t}' needs a label", ctx)
        if len(bits) > 3 and bits[3]: sub = bits[3]
        parts.append({'t': t, 'k': k, 'note': {'id': rid, 'label': label, 'sub': sub, 'rule': rule}})
    if ''.join(p['t'] for p in parts).lower() != surface.lower():
        die(f"segments '{segs}' don't join to '{surface}'", ctx)
    return parts

def auto_pos(parts):
    ids = [p['note']['id'] for p in parts if p['note']]
    subs = [p['note']['sub'] for p in parts if p['note'] and p['note']['id'] == 'verb-person']
    if subs: return 'verb · ' + subs[-1]
    if 'infinitive' in ids: return 'verb form'
    cases = [CASE_NAMES[i] for i in ids if i in CASE_NAMES]
    plural = 'plural' in ids
    if cases: return 'noun · ' + ('plural ' if plural else '') + cases[-1]
    if plural: return 'noun · plural'
    return ''

def auto_rule(lemma, parts, surface):
    noted = [p['note'] for p in parts if p['note']]
    if not noted:
        return 'A fixed word. Learn it whole.' if lemma.lower() == surface.lower() else f'From {lemma}.'
    return f'From {lemma}: ' + ', '.join(f"{n['label']} ({n['sub']})" for n in noted) + '.'

def tokens(fi):
    out = []
    for raw in fi.split():
        m = re.match(r'^(.*?)([' + re.escape(PUNCT) + r']*)$', raw)
        out.append((m.group(1), m.group(2)))
    return out

def reslice(parts, surface):
    i = 0; new = []
    for p in parts:
        n = len(p['t']); q = dict(p); q['t'] = surface[i:i+n]; i += n; new.append(q)
    return new

def parse_file(path, lex, items, gloss_warns=None):
    unit = fam = topic = None; cur = None; local = {}; pending = {}
    def finish():
        nonlocal cur, local
        if not cur: return
        ctx = f"{path.name}:{cur['id']}"
        words = []
        toks = tokens(cur['fi'])
        for idx, (tok, after) in enumerate(toks):
            key = tok.lower()
            e = local.get(key) or lex.get(key)
            if not e: die(f"no definition for word '{tok}'", ctx)
            w = {'text': tok, 'lemma': e['lemma'], 'gloss': e['gloss'], 'parts': reslice(e['parts'], tok)}
            w['pos'] = auto_pos(w['parts']); w['rule'] = auto_rule(w['lemma'], w['parts'], tok)
            if after and idx < len(toks) - 1: w['after'] = after
            words.append(w)
        cur['punct'] = toks[-1][1]
        cur['words'] = words
        cur['literal'] = ' · '.join(w['gloss'] for w in words)
        tags = []
        for w in words:
            for p in w['parts']:
                if p['note'] and p['note']['id'] not in tags: tags.append(p['note']['id'])
        for f in cur['phrases']:
            if f['id'] not in tags: tags.append(f['id'])
            if f['to'] >= len(words): die('phrase beyond last word', ctx)
        cur['tags'] = tags
        if len(cur['alts']) != 2: die('needs exactly 2 wrong translations', ctx)
        items.append(cur); cur = None; local = {}
    flat = False
    for ln, line in enumerate(path.read_text(encoding='utf-8').splitlines(), 1):
        s = line.strip(); ctx = f"{path.name}:{ln}"
        if not s or s.startswith('//'): continue
        if s.startswith('## '):
            finish(); hb = [x.strip() for x in s[3:].split('|')]; fam, topic = hb[0], hb[1]; flat = len(hb) > 2 and hb[2] == 'flat'; level = 0; continue
        if s.startswith('# '):
            finish(); unit = s[2:].split('|')[0].strip(); continue
        if s.startswith('@ '):
            finish(); level += 1
            body = s[2:]
            m_id = re.match(r'^\[([^\]]+)\]\s+', body)
            explicit_id = m_id.group(1).strip() if m_id else None
            if m_id: body = body[m_id.end():]
            fi, rest = body.split(' = ', 1); bits = [x.strip() for x in rest.split('||')]
            cur = {'id': explicit_id or f"{fam}-{level}", 'unit': unit, 'year': int(unit[1]) if re.match(r'^y\d', unit) else 1, 'family': fam, 'level': level, 'topic': topic,
                   'fi': fi.strip(), 'en': bits[0], 'alts': bits[1:], 'phrases': [], 'misses': [], 'checked': False, 'flat': flat}
            if pending.get('prompt'): cur['prompt'] = pending.pop('prompt')
            continue
        if s.startswith('- ') or s.startswith('-! '):
            local_only = s.startswith('-! ')
            f = [x.strip() for x in s[3 if local_only else 2:].split('|', 3)]
            if len(f) == 2:
                surface, gloss = f; e = {'lemma': surface.lower(), 'gloss': gloss, 'parts': [{'t': surface, 'k': 'plain', 'note': None}]}
            elif len(f) == 3:
                surface, lemma, gloss = f; e = {'lemma': lemma, 'gloss': gloss, 'parts': [{'t': surface, 'k': 'plain', 'note': None}]}
            elif len(f) == 4:
                surface, lemma, gloss, segs = f; e = {'lemma': lemma, 'gloss': gloss, 'parts': parse_segs(surface, segs, ctx)}
            else: die('word line needs 2, 3 or 4 fields', ctx)
            key = surface.lower()
            is_spoken = any(p['note'] and p['note']['id'] == 'spoken' for p in e['parts'])
            if key in lex:
                prev = lex[key]
                if prev['lemma'].lower() != e['lemma'].lower():
                    if not local_only and not is_spoken:
                        die(f"word '{surface}' changes lemma from '{prev['lemma']}' to '{e['lemma']}' (use '-! ' for a sentence-local homograph)", ctx)
                elif prev['gloss'] != e['gloss'] and gloss_warns is not None:
                    gloss_warns.append((ctx, surface, prev['gloss'], e['gloss']))
            elif not local_only:
                lex[key] = e
            local[key] = e; continue
        if s.startswith('ph '):
            m = re.match(r'ph (\d+)-(\d+) (\w+) (.+)$', s)
            if not m or m.group(3) not in PHRASES: die('bad phrase line', ctx)
            rid, rule = PHRASES[m.group(3)]
            cur['phrases'].append({'from': int(m.group(1)), 'to': int(m.group(2)), 'id': rid, 'label': m.group(4).strip(), 'rule': rule}); continue
        if s.startswith('~ '):
            cur['spoken'] = s[2:].strip(); continue
        if s.startswith('? '):
            pf, pe = s[2:].split(' = ', 1); finish(); pending['prompt'] = {'fi': pf.strip(), 'en': pe.strip()}; continue
        if s.startswith('! '):
            t, x = s[2:].split('::', 1); cur['misses'].append({'title': t.strip(), 'text': x.strip()}); continue
        die(f'unrecognised line: {s}', ctx)
    finish()

def main():
    lex, items, gloss_warns = {}, [], []
    for p in sorted((ROOT / 'src').glob('*.txt')): parse_file(p, lex, items, gloss_warns)
    if gloss_warns:
        print(f"Gloss overrides (local only, {len(gloss_warns)}): " + ', '.join(f"{s} ({a} -> {b})" for _, s, a, b in gloss_warns[:8]) + (' ...' if len(gloss_warns) > 8 else ''))
    # generated sentences from patterns.py (slots filled from checked word lists)
    import sys; sys.path.insert(0, str(ROOT))
    from patterns import generate, as_dsl
    gen, forms = generate()
    gdir = ROOT / 'gen'; gdir.mkdir(exist_ok=True); gp = gdir / 'patterns.txt'
    gp.write_text(as_dsl(gen), encoding='utf-8')
    n0 = len(items); parse_file(gp, lex, items)
    fixed = {re.sub(r'[^\w]+', ' ', x['fi'].lower()).strip() for x in items[:n0]}
    items[n0:] = [x for x in items[n0:] if re.sub(r'[^\w]+', ' ', x['fi'].lower()).strip() not in fixed]
    counters = {}
    for i in items[n0:]:
        pid = i['family'].split('~', 1)[1]; counters[pid] = counters.get(pid, 0) + 1
        g = next(x for x in gen if x['pattern'] == pid)
        i.update({'id': f"{pid}-{counters[pid]}", 'family': pid, 'gen': True, 'level': 1, 'genTier': g['tier']})
    print(f"Patterns: {len(items) - n0} generated sentences from {len(counters)} patterns, {len(forms)} word forms")
    import math
    fam_n = {}
    for i in items: fam_n[i['family']] = max(fam_n.get(i['family'], 0), i['level'])
    for i in items: i['tier'] = 1 if i.pop('flat', False) else (i.pop('genTier', None) or math.ceil(i['level'] * 3 / fam_n[i['family']]))
    ids = [i['id'] for i in items]
    assert len(ids) == len(set(ids)), 'duplicate ids'
    seen = {}
    for i in items:
        k = re.sub(r'[^\w]+', ' ', i['fi'].lower()).strip()
        if k in seen: print(f"WARNING duplicate sentence {i['id']} = {seen[k]}")
        seen[k] = i['id']
    # merge reviews saved from Gemini (bank/reviews/*.json: list of {id, verdict, issues, ...})
    revs = {}
    for p in sorted((ROOT / 'reviews').glob('*.json')) if (ROOT / 'reviews').exists() else []:
        data = json.loads(p.read_text(encoding='utf-8'))
        for r in (data if isinstance(data, list) else data.get('reviews', [])): revs[r['id']] = r
    flagged = []
    for i in items:
        r = revs.get(i['id'])
        if r and r.get('verdict') == 'ok': i['checked'] = True
        elif r: flagged.append((i['id'], r.get('verdict'), '; '.join(r.get('issues', []))))
    okforms = set()
    for p in (ROOT / 'reviews').glob('*pattern_forms*.json'):
        d = json.loads(p.read_text(encoding='utf-8'))
        if d.get('verdict') == 'ok': okforms |= {tuple(x) for x in d['forms']}
    for i in items:
        if i.get('gen'):
            i['checked'] = all((w['text'].lower(), w['lemma'].lower(), (next((f[3] for f in [forms.get(w['text'].lower())] if f), None) or '(whole word)').lower()) in okforms for w in i['words'])
    print(f"Patterns checked: {sum(1 for i in items if i.get('gen') and i['checked'])} of {sum(1 for i in items if i.get('gen'))}")
    if revs: print(f"Reviews: {sum(1 for i in items if i['checked'])} confirmed, {len(flagged)} flagged")
    for f in flagged: print('  FLAG', *f)
    # app bundle: deduplicate rule prose into FWW_RULES and omit derivable word.rule strings
    rules_pool, rule_idx = [], {}
    def intern_rule(txt):
        if txt not in rule_idx:
            rule_idx[txt] = len(rules_pool)
            rules_pool.append(txt)
        return rule_idx[txt]
    slim = []
    for i in items:
        s = dict(i)
        s['words'] = []
        for w in i['words']:
            w2 = {k: v for k, v in w.items() if k != 'rule'}
            w2['parts'] = [{**p, 'note': ({**p['note'], 'rule': intern_rule(p['note']['rule'])} if p['note'] else None)} for p in w['parts']]
            s['words'].append(w2)
        s['phrases'] = [{**f, 'rule': intern_rule(f['rule'])} for f in i['phrases']]
        slim.append(s)
    out = ROOT.parent / 'bank.js'
    rules_js = 'window.FWW_RULES = ' + json.dumps(rules_pool, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c') + ';\n'
    bank_js = 'window.FWW_BANK = ' + json.dumps(slim, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c') + ';\n'
    out.write_text(rules_js + bank_js, encoding='utf-8')
    # review export
    review = []
    for i in [x for x in items if not x.get('gen')]:
        review.append({'id': i['id'], 'level': i['level'], 'finnish': i['fi'], 'english': i['en'], 'wrong_translations': i['alts'],
            'words': [{'word': w['text'], 'dictionary_form': w['lemma'], 'meaning_here': w['gloss'],
                       'pieces': [{'text': p['t'], 'type': p['k'], 'label': p['note']['label'] if p['note'] else None,
                                   'means': p['note']['sub'] if p['note'] else None} for p in w['parts']]} for w in i['words']],
            'phrases': [{'words': ' '.join(w['text'] for w in i['words'][f['from']:f['to']+1]), 'label': f['label']} for f in i['phrases']],
            'notes_on_meaning': i['misses']})
    exp = ROOT / 'export'; exp.mkdir(exist_ok=True)
    for old in exp.glob('*.json'): old.unlink()
    items_nogen = [x for x in items if not x.get('gen')]
    for r, i in zip(review, items_nogen):
        if i.get('spoken'): r['spoken_finnish'] = True; r['written_equivalent'] = i['spoken']
        if i.get('prompt'): r['reply_to'] = i['prompt']
    todo = [(r, i) for r, i in zip(review, items_nogen) if not i['checked']]
    order = []; [order.append(i['unit']) for _, i in todo if i['unit'] not in order]
    parts, curp = [], []
    for u in order:
        us = [(r, i) for r, i in todo if i['unit'] == u]
        if curp and len(curp) + len(us) > 70: parts.append(curp); curp = []
        curp += us
    if curp: parts.append(curp)
    for n, part in enumerate(parts, 1):
        units = []; [units.append(i['unit']) for _, i in part if i['unit'] not in units]
        (exp / f'finnish_bank_part{n:02d}_of_{len(parts):02d}.json').write_text(json.dumps({'part': f'{n} of {len(parts)}', 'units': units, 'count': len(part), 'sentences': [r for r, _ in part]}, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f"Export: {len(todo)} unchecked sentences in {len(parts)} parts")
    fl = [{'word': f[0] if f[1][:1].isupper() else f[0].lower(), 'dictionary_form': f[1], 'meaning_here': f[2], 'pieces': f[3] or '(whole word)'} for f in sorted(forms.values(), key=lambda x: x[0].lower())]
    samples = [{'finnish': g['fi'], 'english': g['en']} for g in gen[::4]]
    (exp / 'pattern_word_forms.json').write_text(json.dumps({'about': 'Word forms used to build pattern sentences, plus a sample of the sentences they make. Pieces use stem|ending:code notation.', 'forms': fl, 'sample_sentences': samples}, ensure_ascii=False, indent=1), encoding='utf-8')
    units = {}
    for i in items: units.setdefault(i['unit'], 0); units[i['unit']] += 1
    tiers = {t: sum(1 for i in items if i['tier'] == t) for t in (1, 2, 3)}
    print('By year:', {y: sum(1 for i in items if i['year'] == y) for y in (1, 2, 3)}, '· spoken:', sum(1 for i in items if i.get('spoken')), '· replies:', sum(1 for i in items if i.get('prompt')))
    print(f"OK {len(items)} sentences, {len(lex)} word forms. By unit: {units}. By tier: {tiers}")
    # Report words each chapter unit introduces outside its word list (needs node; skipped if missing)
    try:
        import subprocess, shutil, os as _os
        if shutil.which('node'):
            _r = subprocess.run(['node', _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', 'tools', 'untaught.js')], capture_output=True, text=True, timeout=60)
            print('Untaught words:', (_r.stdout.strip().splitlines() or ['(no output)'])[-1])
    except Exception as _e:
        print('Untaught-word check skipped:', _e)

if __name__ == '__main__':
    main()
