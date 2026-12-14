"""Terrain strip for Summa's background: Gulf of Finland coast (top) to Lapland fells (bottom).
Procedural, shaped after Finnish glacial landforms: NW-SE ice-flow grain, eskers,
the two Salpausselkä ridges, a lake district, an archipelago and fells in the north."""
import numpy as np
from scipy import ndimage as nd
from skimage import measure

W, H = 420, 1470
rng = np.random.default_rng(1917)
y = np.linspace(0, 1, H)[:, None] * np.ones((1, W)); x = np.ones((H, 1)) * np.linspace(0, 1, W)[None, :]

def aniso(sig_long, sig_short, angle, amp=1.0, seed=None):
    r = np.random.default_rng(seed)
    big = r.standard_normal((H + 600, W + 600))
    rot = nd.rotate(big, angle, reshape=False, order=1)
    sm = nd.gaussian_filter(rot, (sig_long, sig_short))
    back = nd.rotate(sm, -angle, reshape=False, order=1)[300:300 + H, 300:300 + W]
    return amp * back / back.std()

def iso(sig, seed):
    n = nd.gaussian_filter(np.random.default_rng(seed).standard_normal((H, W)), sig); return n / n.std()

ss = lambda a, b, t: np.clip((t - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((t - a) / (b - a), 0, 1))
ICE = 35  # degrees: NW-SE grain once rotated into image space

# regional base height (m): coast ~0, lakeland ~100, rising to fells in the north
base = 8 + 95 * ss(0.02, 0.30, y) + 50 * ss(0.55, 0.78, y) + 70 * ss(0.78, 1.0, y)
# relief that grows northward; glacial streamlining in the south and middle
relief = (aniso(20, 10, ICE, seed=2) * 12 + iso(7, 31) * 5 + aniso(7, 4, ICE, seed=3) * 4 + iso(2.5, 4) * 1.8) * (0.55 + 0.6 * ss(0.05, 0.5, y))
fells = np.zeros((H, W))
r2 = np.random.default_rng(77)
for _ in range(12):  # rounded fells (tunturit) in the north
    cy, cx = r2.uniform(0.74, 1.0), r2.uniform(-0.05, 1.05)
    sy, sx, hgt = r2.uniform(0.02, 0.04), r2.uniform(0.06, 0.13), r2.uniform(70, 190)
    fells += hgt * np.exp(-(((y - cy) / sy) ** 2 + ((x - cx) / sx) ** 2) / 2)
fells += iso(18, 9) * 35 * ss(0.7, 0.9, y)
h = base + relief + fells

# Salpausselkä I and II: two long ridges arcing across the south, parallel to the coast
for cy0, amp in ((0.135, 28), (0.175, 22)):
    line = cy0 + 0.018 * np.sin(x * 5.2 + cy0 * 30) + 0.01 * (x - 0.5)
    h += amp * np.exp(-((y - line) / 0.006) ** 2)
# eskers: narrow winding ridges running NNW-SSE through the lake district
r3 = np.random.default_rng(5)
for _ in range(7):
    x0, y0, y1 = r3.uniform(0.05, 0.95), r3.uniform(0.18, 0.4), r3.uniform(0.45, 0.72)
    t = np.clip((y - y0) / (y1 - y0), 0, 1); inside = (y > y0) & (y < y1)
    cx = x0 + (t) * r3.uniform(-0.18, -0.05) + 0.02 * np.sin(t * r3.uniform(8, 14))
    h += inside * 16 * np.exp(-((x - cx) / 0.0045) ** 2) * np.sin(np.pi * t) ** .3

# sea and archipelago at the top
coast = 0.065 + 0.02 * iso(30, 11) * 0.6 + 0.012 * np.sin(x * 9)
sea = (y < coast)
h = np.where(sea, -4 + (y - coast) * 300, h)
islands = (y < coast) & (aniso(7, 4, ICE, seed=12) + 0.4 * iso(2, 14) > 0.75 + (coast - y) * 28)
h = np.where(islands, 3 + 4 * aniso(4, 2, ICE, seed=13).clip(0), h)

# lakes: elongated hollows, densest in the lake district
lk = aniso(18, 9, ICE, seed=21) * 0.7 + iso(6, 23) * 0.5 + aniso(6, 3, ICE, seed=22) * 0.35 + iso(2, 24) * 0.12
dens = ss(0.2, 0.3, y) * (1 - ss(0.58, 0.7, y)) * 1.0 + 0.3 * ss(0.7, 0.78, y) * (1 - ss(0.9, 1, y)) + 0.05
lake = (lk > 1.55 - dens * 1.05) & ~sea
lake = nd.binary_opening(lake, iterations=1)
lab, n = nd.label(lake)
sizes = nd.sum(lake, lab, range(1, n + 1))
lake = np.isin(lab, np.where(sizes > 18)[0] + 1)
# flatten lakes to their shore level so contours wrap around them
lab, n = nd.label(lake)
mins = nd.minimum(h, lab, range(1, n + 1))
lvl = np.zeros(n + 1); lvl[1:] = mins - 2
h = np.where(lake, lvl[lab], h)
h = nd.gaussian_filter(h, 0.9)

water = (sea & ~islands) | lake
def path(c, tol):
    c = measure.approximate_polygon(c, tol)
    if len(c) < 3: return ''
    return 'M' + ' '.join(f"{p[1]:.1f} {p[0]:.1f}" for p in c)

out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">']
wpaths = [path(c - 1, 0.7) for c in measure.find_contours(np.pad(water.astype(float), 1), 0.5)]
shore = [path(c, 0.7) for c in measure.find_contours(water.astype(float), 0.5)]
out.append(f'<path fill="#000" fill-opacity=".22" fill-rule="evenodd" d="{" ".join(p + "Z" for p in wpaths if p)}"/>')
minor, major = [], []
for lv in range(10, int(h.max()), 10):
    ps = [path(c, 0.65) for c in measure.find_contours(h, lv)]
    ps = [p for p in ps if p and len(p) > 40]
    (major if lv % 50 == 0 else minor).extend(ps)
out.append(f'<path fill="none" stroke="#000" stroke-opacity=".55" stroke-width=".7" d="{" ".join(minor)}"/>')
out.append(f'<path fill="none" stroke="#000" stroke-opacity=".95" stroke-width="1.25" d="{" ".join(major)}"/>')
out.append(f'<path fill="none" stroke="#000" stroke-opacity=".7" stroke-width=".8" d="{" ".join(p for p in shore if p)}"/>')
out.append('</svg>')
from pathlib import Path
(Path(__file__).resolve().parent.parent / 'map.svg').write_text('\n'.join(out), encoding='utf-8')
print('h range', h.min().round(), h.max().round(), 'lakes', n, 'water %', round(water.mean() * 100, 1))
