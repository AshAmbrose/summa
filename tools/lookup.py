#!/usr/bin/env python3
"""python3 tools/lookup.py word word ...   -> how the bank already defines each word (newest first)
python3 tools/lookup.py --text "phrase"    -> sentences already in the bank that contain the phrase"""
import sys,glob,re
files=sorted(glob.glob('bank/src/*.txt'),reverse=True)
if sys.argv[1]=='--text':
    for f in files:
        for l in open(f):
            if l.startswith('@') and sys.argv[2].lower() in l.lower(): print(f[9:-4],l.split('||')[0].strip())
    sys.exit()
for w in sys.argv[1:]:
    seen=[]
    for f in files:
        for l in open(f):
            if l.startswith('-') and l.lstrip('-! ').split(' | ')[0].strip().lower()==w.lower() and l.strip() not in [s[1] for s in seen]: seen.append((f[9:-4],l.strip()))
    print(f'{w}:', '\n   '.join(f'[{a}] {b}' for a,b in seen[:4]) if seen else 'NOT IN BANK')
