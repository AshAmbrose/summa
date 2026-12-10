import json, sys
b = json.loads(open('bank.js').read()[len('window.FWW_BANK = '):-2])
pre = sys.argv[1] if len(sys.argv) > 1 else 'y'
for i in b:
    if not i['unit'].startswith(pre): continue
    for f in i.get('phrases', []):
        ws = ' '.join(w['text'] for w in i['words'][f['from']:f['to'] + 1])
        print(f"{i['id']:10} {f['id'][:10]:10} {f['label'][:28]:28} | {ws}")
