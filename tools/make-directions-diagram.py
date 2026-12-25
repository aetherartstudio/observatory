"""Draws the pinboard diagram "Directions since November 4" (Wave 3, day 1).

A hand-drawn route map of East Asia: one pen colour per Kanaputz, one line per move
since November 4th, taken from the sightings on the map and the terminal that are
visible on Wave 3 day 1. The place where the lines meet is deliberately not named.

    python tools/make-directions-diagram.py [output.webp]

Needs Pillow and numpy. Re-run after changing a sighting, then bump the image ?v in data.js.
"""
import math, sys, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

OUT = sys.argv[1] if len(sys.argv) > 1 else 'assets/diagram-directions.webp'
SS = 2                                    # supersampling
W, H = 1600, 1700                         # final size
MX, MY, MW, MH = 80, 76, 1440, 1272       # map frame (the top centre stays empty: the pushpin sits there)
LON0, LON1, LAT0, LAT1 = 97.0, 147.0, 8.0, 47.0
KX = math.cos(math.radians(28))
SC = MW / ((LON1 - LON0) * KX)            # px per degree of latitude
HAND = 'assets/fonts/Festigan.otf'
rnd = random.Random(11)

PAPER = (241, 238, 228); GRID = (188, 205, 222); LAND = (229, 224, 205)
PENCIL = (92, 86, 80); INK = (40, 36, 34); RED = (176, 38, 30)
PEN = {'M': (205, 112, 12), 'T': (186, 30, 104), 'W': (22, 104, 184), 'F': (34, 132, 58)}
NAME = {'M': 'Munchaputz', 'T': 'Tadaputz', 'W': 'Woobaputz', 'F': 'Fizzaputz'}

def P(lon, lat):
    """lon/lat -> map-layer pixels (final scale)"""
    return ((lon - LON0) * KX * SC, (LAT1 - lat) * SC)

# ---- simplified coastlines (lon, lat) ------------------------------------
MAINLAND = [(138.6,47),(136.8,45),(135.3,43.5),(132.9,42.8),(131.9,43.1),(130.7,42.3),(129.8,41.8),(129.7,40.8),
 (127.6,39.8),(127.4,39.2),(128.4,38.6),(128.9,37.8),(129.4,37.0),(129.5,36.0),(129.1,35.1),(128.0,34.8),
 (126.5,34.3),(126.4,34.8),(126.5,35.6),(126.5,36.7),(126.6,37.5),(125.7,37.8),(124.8,38.1),(125.2,38.7),
 (125.1,39.6),(124.4,39.9),(123.0,39.6),(121.3,38.8),(121.7,39.5),(122.2,40.6),(121.1,40.9),(119.6,39.9),
 (117.8,39.0),(118.3,38.0),(119.0,37.8),(119.2,37.1),(120.0,37.4),(120.7,37.8),(121.4,37.5),(122.6,37.4),
 (122.4,36.9),(121.0,36.6),(120.4,36.1),(119.6,35.4),(119.3,34.7),(120.3,34.0),(120.9,33.0),(121.7,32.0),
 (121.9,31.1),(121.0,30.6),(120.9,30.3),(121.9,29.9),(122.0,29.3),(121.6,28.7),(120.9,28.0),(120.3,27.2),
 (119.7,26.1),(119.4,25.4),(118.8,24.9),(118.1,24.5),(117.3,23.7),(116.7,23.3),(115.5,22.8),(114.3,22.3),
 (113.6,22.2),(112.5,21.8),(111.5,21.5),(110.5,21.2),(110.3,20.3),(109.8,20.4),(109.7,21.4),(109.1,21.5),
 (108.0,21.5),(107.1,20.9),(106.6,20.2),(105.9,19.6),(105.8,18.7),(106.5,17.8),(107.7,16.5),(108.3,16.1),
 (108.9,15.3),(109.3,13.8),(109.4,12.6),(109.0,11.5),(108.1,10.9),(107.1,10.3),(106.7,9.6),(105.4,8.7),
 (104.8,8.6),(104.8,9.8),(104.5,10.4),(103.5,10.6),(103.0,11.4),(102.6,12.1),(102.0,12.5),(101.3,12.7),
 (100.9,12.7),(100.9,13.2),(100.5,13.5),(100.0,13.4),(99.95,12.6),(99.8,11.8),(99.2,10.5),(99.3,9.2),
 (100.0,8.5),(100.3,7.0),
 (98.3,7.0),(98.3,9.0),(98.6,10.0),(98.5,11.5),(98.6,12.4),(98.1,13.5),(98.2,14.1),(97.8,15.3),(97.6,16.5),
 (96.0,17.0),(96.0,48.0),(138.6,48.0)]
MAINLAND_OPEN = 106        # coast is drawn up to this vertex; the rest only closes the fill
ISLANDS = [
 # Hokkaido
 [(141.9,45.5),(142.6,44.9),(143.4,44.4),(144.3,44.1),(145.3,44.3),(145.6,43.4),(144.4,43.0),(143.3,41.95),
  (142.0,42.6),(141.0,42.35),(141.2,41.8),(140.7,41.75),(140.0,41.45),(139.8,42.2),(140.5,43.3),(141.3,43.2),
  (141.7,43.9),(141.7,44.9)],
 # Honshu
 [(141.3,41.4),(141.5,40.5),(142.0,39.6),(141.6,38.4),(141.0,38.0),(141.0,37.0),(140.6,36.3),(140.9,35.7),
  (140.3,35.1),(139.9,34.9),(139.85,35.45),(139.2,35.2),(138.9,34.6),(138.5,35.0),(138.2,34.6),(137.3,34.6),
  (136.9,34.3),(136.3,33.9),(135.8,33.45),(135.1,33.9),(135.2,34.3),(135.4,34.65),(134.7,34.7),(133.9,34.5),
  (132.5,34.3),(131.8,34.0),(130.9,34.0),(130.9,34.4),(131.5,34.6),(132.1,35.1),(133.0,35.5),(134.2,35.5),
  (135.2,35.7),(135.9,35.6),(136.1,36.2),(136.7,36.8),(136.8,37.3),(137.3,37.5),(137.0,37.1),(137.2,36.8),
  (138.2,37.2),(139.1,38.0),(139.8,38.9),(140.0,39.7),(139.7,39.9),(140.0,40.6),(140.3,41.2),(140.9,40.9),
  (141.0,41.45)],
 # Shikoku
 [(134.6,34.2),(134.7,33.8),(134.2,33.3),(133.6,33.5),(133.0,32.75),(132.5,33.0),(132.1,33.4),(132.7,33.9),
  (133.5,34.0),(134.0,34.35)],
 # Kyushu
 [(130.9,33.9),(131.7,33.6),(131.9,33.0),(131.5,31.9),(131.1,31.3),(130.7,31.0),(130.2,31.25),(130.2,32.0),
  (130.4,32.6),(129.8,32.7),(129.7,33.2),(129.9,33.5),(130.4,33.65)],
 # Taiwan
 [(121.5,25.3),(122.0,25.0),(121.85,24.5),(121.6,23.9),(121.4,23.1),(120.9,22.0),(120.7,22.0),(120.3,22.6),
  (120.1,23.1),(120.2,23.8),(120.6,24.4),(121.0,25.0)],
 # Hainan
 [(110.7,20.1),(111.0,19.6),(110.5,18.8),(109.6,18.2),(108.7,18.5),(108.6,19.3),(109.3,19.9),(110.1,20.1)],
 # Luzon
 [(120.6,18.5),(121.0,18.6),(121.9,18.3),(122.2,18.5),(122.3,17.4),(122.5,17.1),(122.2,16.3),(121.6,15.9),
  (121.6,14.9),(121.8,14.2),(122.4,14.1),(123.0,14.0),(123.9,13.8),(124.1,12.9),(123.6,12.9),(123.2,13.3),
  (122.6,13.9),(121.8,13.9),(121.3,13.6),(120.9,13.75),(120.6,14.3),(120.95,14.55),(120.6,14.9),(120.1,14.8),
  (119.9,15.5),(119.8,16.3),(120.3,16.05),(120.3,16.6),(120.4,17.5),(120.5,18.0)],
 # Mindoro, Palawan, Panay, Negros+Cebu, Samar+Leyte, Mindanao (north)
 [(120.3,13.4),(121.2,13.4),(121.5,12.6),(121.1,12.2),(120.8,12.6)],
 [(119.5,11.4),(119.7,10.5),(118.7,9.6),(117.5,8.4),(117.2,8.4),(118.0,9.6),(119.0,10.7)],
 [(122.0,11.8),(123.1,11.5),(122.9,10.9),(122.5,10.5),(122.0,10.6)],
 [(123.3,10.95),(124.05,11.2),(123.6,9.9),(123.2,9.1),(122.6,9.4),(122.9,10.2)],
 [(124.3,12.5),(125.3,12.5),(125.7,11.2),(125.2,10.3),(124.8,10.1),(124.5,11.2)],
 [(123.3,8.6),(124.6,8.5),(125.5,9.0),(126.3,9.3),(126.4,7.0),(122.9,7.0),(122.2,7.8)],
 # small ones: Tsushima, Jeju, Tanegashima, Amami, Okinawa, Miyako, Ishigaki
 [(129.2,34.2),(129.45,34.7),(129.5,34.4)],
 [(126.2,33.3),(126.9,33.5),(126.6,33.25)],
 [(130.9,30.4),(131.05,30.8),(131.1,30.5)],
 [(129.3,28.2),(129.7,28.5),(129.6,28.2)],
 [(127.65,26.1),(128.25,26.85),(128.0,26.4)],
 [(125.2,24.7),(125.45,24.9),(125.4,24.7)],
 [(124.05,24.35),(124.3,24.55),(124.3,24.35)],
]

# ---- the moves (dates = first report of each sighting) --------------------
SPOT = {'Sapporo': (141.35,43.06), 'Tokyo': (139.75,35.68), 'Osaka': (135.5,34.67), 'Fukuoka': (130.4,33.6),
        'X': (121.53,25.05), 'Laoag': (120.59,18.2), 'Manila': (120.98,14.6), 'Bangkok': (100.5,13.75)}
ROUTES = {
 'M': {'path': ['Bangkok', 'Manila', 'Laoag']},
 'T': {'enter': (147.0,45.3), 'path': ['Sapporo', 'Tokyo', 'Osaka', 'Fukuoka']},
 'W': {'enter': (97.0,40.8),  'path': ['Tokyo', 'Osaka']},
 'F': {'enter': (147.0,27.6), 'path': ['X']},
}
# label: text, anchor ('l' = text starts at, 'r' = text ends at), offset from the spot in px
LABELS = [
 ('Sapporo', 'Sapporo  Nov 6', 'r', (-30, -8)),
 ('Tokyo', 'Tokyo  Nov 7', 'r', (196, 44)),
 ('Osaka', 'Osaka  Nov 9', 'l', (-70, 96)),
 ('Fukuoka', 'Fukuoka  Nov 12', 'r', (-26, 2)),
 ('X', 'Nov 7. Has not left.', 'l', (96, 44)),
 ('Laoag', 'Laoag  Nov 11', 'r', (-24, -22)),
 ('Manila', 'Manila  Nov 4', 'l', (26, 22)),
 ('Bangkok', 'Bangkok  Oct 31', 'l', (22, -58)),
]
FROM = [('from Chicago', 'r', (1426, 2)), ('from Istanbul', 'l', (22, 236)), ('from New York', 'r', (1424, 560))]

# ---- drawing helpers ------------------------------------------------------
def wobble(pts, amp=1.6, step=7, closed=False):
    """resample a polyline and push it slightly off-line, like a line drawn by hand"""
    pts = list(pts) + ([pts[0]] if closed else [])
    out = []; s = 0.0; ph = [rnd.uniform(0, 6.28) for _ in range(3)]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        L = math.hypot(x1 - x0, y1 - y0)
        if L == 0: continue
        nx, ny = -(y1 - y0) / L, (x1 - x0) / L; n = max(1, int(L / step))
        for i in range(n):
            t = i / n; d = amp * (0.6 * math.sin((s + t * L) / 23 + ph[0]) + 0.4 * math.sin((s + t * L) / 9 + ph[1]))
            out.append((x0 + (x1 - x0) * t + nx * d, y0 + (y1 - y0) * t + ny * d))
        s += L
    out.append(pts[-1]); return out
S = lambda pts: [(x * SS, y * SS) for x, y in pts]
def stroke(d, pts, col, w, amp=1.6):
    d.line(S(wobble(pts, amp)), fill=col, width=int(round(w * SS)), joint='curve')
def dashed(d, a, b, col, w, on=22, off=14, amp=1.2):
    L = math.hypot(b[0] - a[0], b[1] - a[1]); n = int(L / (on + off)); ux, uy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
    for i in range(n + 1):
        s0 = i * (on + off); s1 = min(L, s0 + on)
        if s0 >= L: break
        stroke(d, [(a[0] + ux * s0, a[1] + uy * s0), (a[0] + ux * s1, a[1] + uy * s1)], col, w, amp)
def arrow(d, a, b, col, size=20, at=0.55):
    L = math.hypot(b[0] - a[0], b[1] - a[1]); ux, uy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
    cx, cy = a[0] + (b[0] - a[0]) * at, a[1] + (b[1] - a[1]) * at
    tip = (cx + ux * size * 0.6, cy + uy * size * 0.6); bx, by = cx - ux * size * 0.5, cy - uy * size * 0.5
    d.polygon(S([tip, (bx - uy * size * 0.48, by + ux * size * 0.48), (bx + uy * size * 0.48, by - ux * size * 0.48)]), fill=col)
def shift(a, b, k):
    """move a segment sideways by k px (two pens on the same leg)"""
    L = math.hypot(b[0] - a[0], b[1] - a[1]); nx, ny = -(b[1] - a[1]) / L, (b[0] - a[0]) / L
    return (a[0] + nx * k, a[1] + ny * k), (b[0] + nx * k, b[1] + ny * k)
def text(d, xy, s, size, col, anchor='l', font=HAND, bold=1):
    f = ImageFont.truetype(font, int(size * SS)); w = d.textlength(s, font=f)
    x = xy[0] * SS - (w if anchor == 'r' else w / 2 if anchor == 'm' else 0)
    d.text((x, xy[1] * SS), s, font=f, fill=col, stroke_width=bold, stroke_fill=col); return w / SS

# ---- paper ----------------------------------------------------------------
img = Image.new('RGB', (W * SS, H * SS), PAPER); d = ImageDraw.Draw(img)
for x in range(0, W, 40): d.line([(x * SS, 0), (x * SS, H * SS)], fill=GRID, width=1 if x % 200 else 2)
for y in range(0, H, 40): d.line([(0, y * SS), (W * SS, y * SS)], fill=GRID, width=1 if y % 200 else 2)

# ---- map layer (clipped to its frame) -------------------------------------
m = img.crop((MX * SS, MY * SS, (MX + MW) * SS, (MY + MH) * SS)); md = ImageDraw.Draw(m, 'RGBA')
land = Image.new('L', m.size, 0); ld = ImageDraw.Draw(land)
ld.polygon(S([P(*p) for p in MAINLAND]), fill=255)
for isl in ISLANDS: ld.polygon(S([P(*p) for p in isl]), fill=255)
m.paste(Image.new('RGB', m.size, LAND), (0, 0), land.point(lambda v: int(v * 0.62)))
md = ImageDraw.Draw(m, 'RGBA')
stroke(md, [P(*p) for p in MAINLAND[:MAINLAND_OPEN]], PENCIL + (215,), 2.4, amp=1.3)
stroke(md, [P(*p) for p in MAINLAND[MAINLAND_OPEN:-2]], PENCIL + (215,), 2.4, amp=1.3)
for isl in ISLANDS:
    pts = [P(*p) for p in isl]; md.line(S(wobble(pts, 1.0, 5, closed=True)), fill=PENCIL + (215,), width=int(2.2 * SS), joint='curve')

XY = {k: P(*v) for k, v in SPOT.items()}
# the way each was facing when last seen: thin red pencil. The three lines do NOT meet in one
# point: they cross loosely around the north of the island (the exact place is not known yet)
AIM = {'Laoag': (122.25, 26.3), 'Fukuoka': (121.75, 26.15), 'Osaka': (121.05, 24.75)}
for start, aim in AIM.items():
    a, b = XY[start], P(*aim); L = math.hypot(b[0] - a[0], b[1] - a[1]); e = (b[0] + (b[0] - a[0]) / L * 80, b[1] + (b[1] - a[1]) / L * 80)
    dashed(md, a, e, RED + (235,), 2.6, on=7, off=10, amp=0.5); arrow(md, a, b, RED + (235,), size=17, at=0.62)
# arrivals from places off the map: long dashes in the pen of the Kanaputz
for k, r in ROUTES.items():
    if 'enter' in r:
        a, b = P(*r['enter']), XY[r['path'][0]]
        dashed(md, a, b, PEN[k] + (235,), 4.2); arrow(md, a, b, PEN[k] + (255,), size=24, at={'T': 0.45, 'W': 0.27}.get(k, 0.5))   # W: clear of the pushpin
# the moves themselves
shared = {('Tokyo', 'Osaka')}
for k, r in ROUTES.items():
    for p, q in zip(r['path'], r['path'][1:]):
        a, b = XY[p], XY[q]
        at = 0.55
        if (p, q) in shared: a, b = shift(a, b, 8 if k == 'T' else -8); at = 0.32 if k == 'T' else 0.72
        stroke(md, [a, b], PEN[k] + (240,), 6.2, amp=1.4); arrow(md, a, b, PEN[k] + (255,), size=30, at=at)
# the spots
for k, r in ROUTES.items():
    for i, p in enumerate(r['path']):
        x, y = XY[p]
        if p in ('Tokyo', 'Osaka'): x, y = x + (9 if k == 'T' else -9) * 0.25, y + (9 if k == 'T' else -9)
        md.ellipse(S([(x - 10, y - 10), (x + 10, y + 10)]), fill=PEN[k] + (255,), outline=INK + (255,), width=SS)
# the place where everything meets: circled, not named
cx, cy = P(121.7, 25.75); ring = [(cx + 84 * math.cos(t / 40 * 6.5 + 0.4) * (1 + 0.05 * math.sin(t / 7)), cy + 70 * math.sin(t / 40 * 6.5 + 0.4)) for t in range(41)]
md.line(S(wobble(ring, 0.8, 5)), fill=RED + (240,), width=int(4.4 * SS), joint='curve')
text(md, (cx - 190, cy - 150), '?', 108, RED + (245,))
for key, s, anc, (dx, dy) in LABELS:
    text(md, (XY[key][0] + dx, XY[key][1] + dy), s, 42, INK + (255,), anc)
text(md, (30, 16), 'Directions since', 70, INK + (255,))
tw = text(md, (30, 92), 'November 4', 70, INK + (255,))
stroke(md, [(28, 176), (34 + tw, 179)], INK + (230,), 3.2, amp=1.0)
for s, anc, xy in FROM:
    text(md, xy, s, 40, INK + (235,), anc)
img.paste(m, (MX * SS, MY * SS)); d = ImageDraw.Draw(img, 'RGBA')
fr = [(MX, MY), (MX + MW, MY), (MX + MW, MY + MH), (MX, MY + MH)]
d.line(S(wobble(fr, 1.2, 9, closed=True)), fill=PENCIL + (230,), width=int(3 * SS), joint='curve')

# ---- key and note -----------------------------------------------------
y = MY + MH + 44; x = MX + 6
for k in 'MTWF':
    stroke(d, [(x, y + 30), (x + 70, y + 30)], PEN[k] + (245,), 6.5, amp=1.0)
    x += 84 + text(d, (x + 84, y), NAME[k], 46, INK + (255,)) + 46
y += 92; x = MX + 6
dashed(d, (x, y + 28), (x + 96, y + 28), PENCIL + (235,), 4.2); x += 112 + text(d, (x + 112, y), 'came from off the map', 42, INK + (255,)) + 70
dashed(d, (x, y + 28), (x + 96, y + 28), RED + (235,), 2.6, on=7, off=10, amp=0.5); arrow(d, (x, y + 28), (x + 112, y + 28), RED + (235,), size=17, at=0.92)
text(d, (x + 128, y), 'facing this way when last seen', 42, INK + (255,))
text(d, (MX + 6, y + 96), 'They all cross at one place.', 60, RED + (250,))

# ---- finish: down-sample, soften, paper grain ------------------------------
out = img.resize((W, H), Image.LANCZOS)
g = np.random.default_rng(5).normal(0, 3.0, (H, W, 1)); a = np.clip(np.asarray(out).astype(np.float32) + g, 0, 255).astype(np.uint8)
Image.fromarray(a).save(OUT, 'WEBP', quality=88, method=6)
print('saved', OUT, (W, H))
