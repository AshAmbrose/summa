"""Plays the end-of-chapter pages in the app itself, from a finished chapter to the next one opening, and reports anything that breaks.
python3 tools/play_ends.py [chapters] [seeds] [folder for screenshots]"""
import sys, re, random, os, json, glob, threading, functools, http.server
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CH = [int(x) for x in sys.argv[1].split(',')] if len(sys.argv) > 1 else sorted(int(re.search(r'\d+', os.path.basename(f))[0]) for f in glob.glob(ROOT + '/ends/ch*.js'))
SEEDS = int(sys.argv[2]) if len(sys.argv) > 2 else 1
SHOT = sys.argv[3] if len(sys.argv) > 3 else None
bad = 0
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
web = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT)); threading.Thread(target=web.serve_forever, daemon=True).start(); URL = f'http://127.0.0.1:{web.server_port}'
def play(b, ch, seed):
    global bad; random.seed(ch * 100 + seed); acc = [1, .6, .8, .5][seed % 4]; err = []; log = []
    pg = b.new_page(viewport={'width': 412, 'height': 860}, reduced_motion='reduce'); pg.on('pageerror', lambda e: err.append(str(e))); pg.on('console', lambda m: err.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    pg.route(re.compile('fonts\\.g'), lambda r: r.abort()); pg.goto(URL + '/index.html')
    units = pg.evaluate("FWW_DATA.UNITS.filter(u => u.chapter).map(u => [u.id, u.chapter])"); mine = [u for u, c in units if c == ch]; nxt = [u for u, c in units if c == ch + 1]
    good = lambda u: {'best': .6 if u == mine[seed % len(mine)] else 1, 'r': 6, 't': 8}
    prof = {'at': 1, 'tested': 1, 'vocab': {'kiitos': 2}, 'path': {'free': 1, 'steps': {u: 5 for u, c in units if c <= ch}, 'scores': {u: {'4': good(u)} for u in mine}, 'ends': {str(c): {'course': {'right': 9, 'n': 9}, 'board': True, 'story': True} for c in range(1, ch)}}}
    pg.evaluate("p => localStorage.setItem('fww-profile', p)", json.dumps(prof)); pg.goto(URL + '/index.html#practise'); pg.reload()
    state = lambda: pg.evaluate("() => ({steps: __summaTest.unitState().filter(s => s.open).map(s => s.u.id), now: __summaTest.now(), days: Object.values(__summaTest.prof().days)[0] || 0, path: __summaTest.prof().path})")
    if nxt and (nxt[0] in state()['steps'] or state()['now'].get('end') != ch): err.append('the next chapter is open too early')
    pg.wait_for_selector(f'.endc.now[data-end="{ch}"]'); pg.wait_for_timeout(300); SHOT and seed == 0 and pg.screenshot(path=f'{SHOT}/{ch}_path.png'); pg.click(f'.endc[data-end="{ch}"]')
    C = pg.evaluate("n => __summaTest.end(n)", ch); by = {i['id']: i for i in C['D']}
    def shot(n, tall=False):
        if not (SHOT and seed == 0): return
        if tall: pg.set_viewport_size({'width': 412, 'height': 1150})
        pg.screenshot(path=f'{SHOT}/{ch}_{n}.png')
        if tall: pg.set_viewport_size({'width': 412, 'height': 860})
    wide = lambda at: pg.evaluate("() => { const h = document.getElementById('endhost') || document.documentElement; return h.scrollWidth; }") > 412 and err.append('too wide: ' + at)
    def tile(t, ic=False): pg.locator('#endhost #ti .t:not([disabled])').filter(has_text=re.compile('^' + re.escape(t) + '$', re.I if ic else 0)).first.click()
    shot('hub'); wide('hub'); pg.locator('#endhost .leg').nth(0).click(); pg.click('#endhost #go'); k = rounds = 0
    while True:
        if pg.locator('#endhost .res').count():
            log.append(pg.inner_text('#endhost h2')); shot(f'res{rounds}', True); wide('result')
            if pg.locator('#endhost #redo').count(): rounds += 1; acc = 1; pg.click('#endhost #redo'); continue
            break
        if pg.locator('#endhost #go').count(): wide('extra'); pg.click('#endhost #go'); continue
        ok = random.random() < acc; txt = pg.inner_text('#endhost #body'); wide('walk')
        if pg.locator('#endhost #sl').count():
            en = pg.locator('#endhost p.q').inner_text(); ws = next(i for i in C['D'] if i['en'] == en and 3 <= len(i['w']) <= 6)['w']
            for x in (ws if ok else ws[::-1]): tile(x, True)
            pg.click('#endhost #ck')
            if not pg.locator('#endhost #nx').count(): pg.click('#endhost #ck')
        else:
            T = pg.locator('#endhost .list .t').all_inner_texts()
            if len(set(T)) != 3: err.append(f'answers: {T}')
            good = [x for x in T if any((x == i['en'] and i['fi'] in txt) or (i['en'] in txt and any(x == v and ' '.join('____' if j == n else z for j, z in enumerate(i['w'])) in txt for n, v in enumerate(i['w']))) for i in C['D']) or any(r[2] == x and r[0] in txt for r in C['R'])]
            pg.locator('#endhost .list .t').nth(T.index(good[0]) if good and ok else random.randrange(3)).click()
        if k in (0, 5): shot(f'walk{k}')
        pg.click('#endhost #nx'); k += 1
    pg.click('#endhost #sk'); pg.locator('#endhost .leg').nth(1).click(); n = miss = 0
    while pg.locator('#endhost .grid').count() and pg.locator('#endhost .grid button:not(.gone)').count():
        a = [x.strip() for x in pg.inner_text('#endhost #ask').split('\n') if x.strip()][1]
        fit = [x for x in C['W'] if a == x[1] or ' '.join('____' if j == x[3] else v for j, v in enumerate(by[x[2]]['w'])) == a]
        if len(fit) != 1: err.append(f'board: {a} fits {len(fit)}'); break
        x = fit[0][4]['t']
        if seed and miss < 2 and random.random() < .15:
            miss += 1; tx = pg.locator('#endhost .grid button:not(.gone)').all_inner_texts()
            if len(tx) > 1: pg.locator('#endhost .grid button:not(.gone)').nth(next(i for i, t in enumerate(tx) if t != x)).click(); pg.wait_for_timeout(3300); continue
        pg.locator('#endhost .grid button:not(.gone)').filter(has_text=re.compile('^' + re.escape(x) + '$')).click(); n += 1
        if n == 9: shot('board'); wide('board')
    pg.wait_for_selector('#endhost #sk', timeout=5000); log.append(f'{n} words'); pg.click('#endhost #sk'); pg.locator('#endhost .leg').nth(2).click(); q = 0
    for i, sc in enumerate(C['S']):
        for s in sc.get('qs') or [sc]:
            wide(f'story {i+1}')
            if seed % 2 and not s.get('build') and len(s.get('o', [])) > 1: pg.locator('#endhost [data-o]').filter(has_text=re.compile('^' + re.escape(s['o'][1]) + '$')).first.click()
            shot(f's{q:02}a', True)
            if s.get('build'):
                for x in s['build']: tile(x)
                pg.click('#endhost #ck')
            else: pg.locator(f'''#endhost [data-o="{s['o'][0]}"]''').click()
            if s.get('end') or sc.get('end'): shot(f's{q:02}b', True)
            q += 1; pg.click('#endhost #nx')
    log.append(pg.inner_text('#endhost h2')); pg.click('#endhost #sk'); log.append(pg.inner_text('#endhost .ttl p'))
    if not pg.locator('#endhost .hero.all').count(): err.append('not finished')
    pg.wait_for_timeout(200 if seed else 2700); shot('lit'); now = state()
    if now['days'] != 3: err.append(f"{now['days']} lessons counted, not 3")
    if nxt:
        if nxt[0] not in now['steps']: err.append('the next chapter is still shut')
        pg.click('#endhost #gate'); pg.wait_for_selector('#lok', timeout=3000); log.append('opened ' + pg.inner_text('#phome h2'))
    else: pg.click('#endhost #back')
    if pg.locator('#endhost').count() or pg.evaluate("document.querySelectorAll('[inert]').length"): err.append('the page did not close')
    bad += bool(err); print(ch, seed, 'FAIL' if err else 'ok', log, *err, sep='\n   ' if err else ' | '); pg.close()
with sync_playwright() as p:
    b = p.chromium.launch()
    for c in CH:
        for s in range(SEEDS):
            try: play(b, c, s)
            except Exception as e: bad += 1; print(c, s, 'FAIL', str(e)[:400])
sys.exit(bad > 0)
