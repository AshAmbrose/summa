#!/usr/bin/env python3
"""Find clean, already-reviewed legacy (g1-g8) sentences eligible to move into chapter units.

Usage: python3 tools/candidates.py [max_chapter]
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
raw = (ROOT / 'bank.js').read_text(encoding='utf-8')
marker = 'window.FWW_BANK = '
bank = json.loads(raw[raw.index(marker) + len(marker):raw.rindex(';')])

# Extract chapter vocab from chapters.js
ch_js = (ROOT / 'chapters.js').read_text(encoding='utf-8')
unit_blocks = re.findall(r"C\('([^']+)',\s*(\d+),\s*'([^']+)',\s*'([^']+)'(.*?)(?=\n\s*C\(|\n\);)", ch_js, re.S)
max_ch = int(sys.argv[1]) if len(sys.argv) > 1 else 3

ch_units = []
seen_lemmas = set()
seen_rules = set()

for uid, ch_s, kind, title, rest in unit_blocks:
    ch = int(ch_s)
    if ch > max_ch:
        continue
    vocab = [m.lower() for m in re.findall(r"W\('([^']+)'", rest)]
    rules = re.findall(r"rules?[^[]*\[([^\]]*)\]", rest)
    # Also grab explicit rule list from C(..., ['rule1', 'rule2'])
    rm = re.search(r",\s*\[([^\]]*)\]", rest)
    u_rules = re.findall(r"'([^']+)'", rm.group(1)) if rm else []
    seen_lemmas.update(vocab)
    seen_rules.update(u_rules)
    for s in bank:
        if s['unit'] == uid:
            for w in s['words']:
                seen_lemmas.add((w.get('lemma') or w['text']).lower())
            seen_rules.update(s.get('tags', []))
    ch_units.append((uid, ch, kind, title, set(seen_lemmas), set(seen_rules), set(u_rules)))

legacy = [s for s in bank if re.match(r'^g\d', s['unit']) and not s.get('gen') and not s.get('spoken') and s.get('checked')]

for uid, ch, kind, title, lemmas, cum_rules, u_rules in ch_units:
    if kind == 'scenario':
        continue
    matches = []
    for s in legacy:
        if s.get('tier', 1) > 1:
            continue
        tags = set(s.get('tags', []))
        if not tags.issubset(cum_rules):
            continue
        if u_rules and not (tags & u_rules):
            continue
        new_w = [
            w['text'] for w in s['words']
            if (w.get('lemma') or w['text']).lower() not in lemmas
            and not re.match(r'^[A-ZÄÖ]', w.get('lemma') or '')
        ]
        if len(new_w) == 0:
            matches.append((s['id'], s['unit'], s['fi'], s['en']))
    if matches:
        print(f"\n=== {uid} (Ch {ch} · {title}) — {len(matches)} clean 0-new-word candidates ===")
        for sid, su, fi, en in matches[:12]:
            print(f"  [{sid}] ({su}) {fi} = {en}")
