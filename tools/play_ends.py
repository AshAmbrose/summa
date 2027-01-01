"""Plays every end-of-chapter page in the lab from start to finish and reports anything that breaks.
python3 tools/play_ends.py [chapters] [seeds] [folder for screenshots]"""
import sys, re, random, os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CH = [int(x) for x in sys.argv[1].split(',')] if len(sys.argv) > 1 else range(1, 10)
SEEDS = int(sys.argv[2]) if len(sys.argv) > 2 else 1
SHOT = sys.argv[3] if len(sys.argv) > 3 else None
bad = 0
def play(b, ch, seed):
    global bad; random.seed(ch * 100 + seed); acc = [1, .6, .8, .5][seed % 4]; err = []; log = []
    pg = b.new_page(viewport={'width': 412, 'height': 860}, reduced_motion='reduce'); pg.on('pageerror', lambda e: err.append(str(e))); pg.on('console', lambda m: err.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    pg.route(re.compile('fonts\\.g'), lambda r: r.abort()); pg.goto('file://' + ROOT + '/lab/index.html'); pg.click(f'[data-end="{ch}"]')
    C = pg.evaluate("n => { const C = LAB_ENDS.find(e => e[0] === n)[1].C; return {W: C.WORDS, S: C.STORY, R: C.REPLY, D: window['CH' + n], U: C.UNITS, N: C.next}; }", ch); by = {i['id']: i for i in C['D']}
    shot = lambda n, full=False: SHOT and seed == 0 and pg.screenshot(path=f'{SHOT}/{ch}_{n}.png', full_page=full)
    wide = lambda at: pg.evaluate('document.documentElement.scrollWidth') > 412 and err.append('too wide: ' + at)
    def tile(t, ic=False): pg.locator('#ti .t:not([disabled])').filter(has_text=re.compile('^' + re.escape(t) + '$', re.I if ic else 0)).first.click()
    shot('hub'); wide('hub'); pg.locator('.leg').nth(0).click(); pg.click('#go'); k = rounds = 0
    while True:
        if pg.locator('.res').count():
            log.append(pg.inner_text('h2')); shot(f'res{rounds}', True); wide('result')
            if pg.locator('#redo').count(): rounds += 1; acc = 1; pg.click('#redo'); continue
            break
        if pg.locator('#go').count(): wide('extra'); pg.click('#go'); continue
        ok = random.random() < acc; txt = pg.inner_text('#body'); wide('walk')
        if pg.locator('#sl').count():
            en = pg.locator('p.q').inner_text(); ws = next(i for i in C['D'] if i['en'] == en and 3 <= len(i['w']) <= 6)['w']
            for x in (ws if ok else ws[::-1]): tile(x, True)
            pg.click('#ck')
            if not pg.locator('#nx').count(): pg.click('#ck')
        else:
            T = pg.locator('.list .t').all_inner_texts()
            if len(set(T)) != 3: err.append(f'answers: {T}')
            good = [x for x in T if any((x == i['en'] and i['fi'] in txt) or (i['en'] in txt and any(x == v and ' '.join('____' if j == n else z for j, z in enumerate(i['w'])) in txt for n, v in enumerate(i['w']))) for i in C['D']) or any(r[2] == x and r[0] in txt for r in C['R'])]
            pg.locator('.list .t').nth(T.index(good[0]) if good and ok else random.randrange(3)).click()
        if k in (0, 5): shot(f'walk{k}')
        pg.click('#nx'); k += 1
    pg.click('#sk'); pg.locator('.leg').nth(1).click(); n = miss = 0
    while pg.locator('.grid').count() and pg.locator('.grid button:not(.gone)').count():
        a = [x.strip() for x in pg.inner_text('#ask').split('\n') if x.strip()][1]
        fit = [x for x in C['W'] if a == x[1] or ' '.join('____' if j == x[3] else v for j, v in enumerate(by[x[2]]['w'])) == a]
        if len(fit) != 1: err.append(f'board: {a} fits {len(fit)}'); break
        x = fit[0][4]['t']
        if seed and miss < 2 and random.random() < .15:
            miss += 1; tx = pg.locator('.grid button:not(.gone)').all_inner_texts()
            if len(tx) > 1: pg.locator('.grid button:not(.gone)').nth(next(i for i, t in enumerate(tx) if t != x)).click(); pg.wait_for_timeout(3300); continue
        pg.locator('.grid button:not(.gone)').filter(has_text=re.compile('^' + re.escape(x) + '$')).click(); n += 1
        if n == 9: shot('board'); wide('board')
    pg.wait_for_selector('#sk', timeout=5000); log.append(f'{n} words'); pg.click('#sk'); pg.locator('.leg').nth(2).click(); q = 0
    for i, sc in enumerate(C['S']):
        for s in sc.get('qs') or [sc]:
            wide(f'story {i+1}')
            if seed % 2 and not s.get('build') and len(s.get('o', [])) > 1: pg.locator('[data-o]').filter(has_text=re.compile('^' + re.escape(s['o'][1]) + '$')).first.click()
            shot(f's{q:02}a', True)
            if s.get('build'):
                for x in s['build']: tile(x)
                pg.click('#ck')
            else: pg.locator(f'''[data-o="{s['o'][0]}"]''').click()
            if s.get('end') or sc.get('end'): shot(f's{q:02}b', True)
            q += 1; pg.click('#nx')
    log.append(pg.inner_text('h2')); pg.click('#sk'); pg.click('#gate'); log.append(pg.inner_text('#gate'))
    if not pg.locator('.hero.all').count(): err.append('not finished')
    pg.wait_for_timeout(200 if seed else 2700); shot('lit'); bad += bool(err); print(ch, seed, 'FAIL' if err else 'ok', log, *err, sep='\n   ' if err else ' | '); pg.close()
with sync_playwright() as p:
    b = p.chromium.launch()
    for c in CH:
        for s in range(SEEDS):
            try: play(b, c, s)
            except Exception as e: bad += 1; print(c, s, 'FAIL', str(e)[:400])
sys.exit(bad > 0)
