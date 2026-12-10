"""Hand-built 64x64 enemies, facing left, feet on row 63. Two frames each for an idle animation.
Materials a/b/c are the elite-tintable ones. k = flat dark, e = glowing eyes, w = white."""
import json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out') + '/'
os.makedirs(D + 't', exist_ok=True)
POOL = 'abcdfghijlmnpqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!$%&*+-=?@^_~'

class C:
    def __init__(s):
        s.mats = ['']; s.im = Image.new('L', (64, 64), 0); s.dr = ImageDraw.Draw(s.im); s.tone = {}
    def m(s, n):
        if n not in s.mats: s.mats.append(n)
        return s.mats.index(n)
    def rect(s, n, x0, y0, x1, y1): s.dr.rectangle([x0, y0, x1, y1], fill=s.m(n))
    def ell(s, n, x0, y0, x1, y1): s.dr.ellipse([x0, y0, x1, y1], fill=s.m(n))
    def circ(s, n, cx, cy, r): s.dr.ellipse([cx - r, cy - r, cx + r, cy + r], fill=s.m(n))
    def poly(s, n, pts): s.dr.polygon(pts, fill=s.m(n))
    def line(s, n, pts, w=1): s.dr.line(pts, fill=s.m(n), width=w)
    def arc(s, n, box, a0, a1, w=1): s.dr.arc(box, a0, a1, fill=s.m(n), width=w)
    def px(s, n, x, y, t=None):
        if 0 <= x < 64 and 0 <= y < 64:
            s.im.putpixel((x, y), s.m(n))
            if t is not None: s.tone[(x, y)] = t
    def hi(s, x, y, t=3): s.tone[(x, y)] = t
    def erase(s, x0, y0, x1, y1): s.dr.rectangle([x0, y0, x1, y1], fill=0)
    def grid(s): return [[s.mats[s.im.getpixel((x, y))] for x in range(64)] for y in range(64)]

FLAT = {'k', 'e'}
def shade(g, forced, metal=(), soft=(), light=(-0.62, -0.78)):
    H = W = 64; out = [[None] * W for _ in range(H)]
    arr = np.array([[g[y][x] for x in range(W)] for y in range(H)], dtype=object)
    for m in set(arr.flatten()) - {''}:
        mask = (arr == m)
        if m in FLAT:
            for y, x in zip(*np.nonzero(mask)): out[y][x] = (m, 0)
            continue
        im = Image.fromarray((mask * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(2.2))
        b = np.asarray(im).astype(float); gy, gx = np.gradient(b)
        ys, xs = np.nonzero(mask); y0, y1 = ys.min(), ys.max(); hgt = max(1, y1 - y0)
        for y, x in zip(ys, xs):
            nx, ny = -gx[y, x], -gy[y, x]; mag = math.hypot(nx, ny) + 1e-6
            lit = (nx * light[0] + ny * light[1]) / mag * min(1, mag / 34)
            rel = (y - y0) / hgt
            lit += 0.28 * (0.5 - rel) * (1 if hgt > 10 else 0.4)
            t = 1
            if lit > 0.33: t = 2
            if lit > 0.72 and m in metal: t = 3
            if lit < -0.30: t = 0
            dn = arr[y + 1, x] if y < 63 else ''
            if dn != m and dn != '': t = 0 if t < 2 else 1
            if m in soft and t == 1 and (x + y) % 2 == 0 and lit < -0.12: t = 0
            if m in soft and t == 1 and (x + y) % 2 == 1 and lit > 0.2: t = 2
            if m == 'w' and t < 1: t = 1
            if (x, y) in forced: t = forced[(x, y)]
            out[y][x] = (m, t)
    return out
def outline(cells):
    o = [[c for c in r] for r in cells]
    for y in range(64):
        for x in range(64):
            if cells[y][x] is None:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    X, Y = x + dx, y + dy
                    if 0 <= X < 64 and 0 <= Y < 64 and cells[Y][X] is not None and cells[Y][X][0] not in ('f',):
                        o[y][x] = ('o', 0); break
    return o
def encode(frames):
    keys = {}; outs = []
    for cells in frames:
        rows = []
        for r in cells:
            line = ''
            for c in r:
                if c is None: line += '.'
                elif c[0] == 'o': line += 'o'
                elif c[0] == 'e': line += 'e'
                else:
                    k = c[0] + ':' + str(c[1])
                    if k not in keys: keys[k] = POOL[len(keys)]
                    line += keys[k]
            rows.append(line)
        outs.append(rows)
    return outs, {v: k.split(':') for k, v in keys.items()}
def build(fn, metal=(), soft=()):
    frames = []
    for f in (0, 1):
        c = C(); fn(c, f); frames.append(outline(shade(c.grid(), c.tone, metal, soft)))
    return encode(frames)

# ======================= WORLD 1 · EGYPT =======================
def fumeimp(c, f):
    # tail with an arrow tip, curling behind
    c.line('a', [(44, 52), (52, 50), (57, 44), (58, 38)], 2); c.poly('b', [(55, 36), (61, 36), (58, 31)])
    # stubby legs and clawed feet
    c.rect('a', 26, 52, 31, 60); c.rect('a', 36, 52, 41, 60)
    c.ell('a', 22, 58, 32, 63); c.ell('a', 34, 58, 44, 63)
    for x in (22, 25, 34, 37): c.px('w', x, 62)
    # pot belly with a scorched leather apron
    c.ell('a', 22, 34, 46, 58)
    c.poly('b', [(25, 40), (42, 40), (44, 56), (24, 56)]); c.line('k', [(29, 46), (31, 50), (29, 53)]); c.px('k', 38, 49); c.px('k', 39, 50)
    c.rect('b', 24, 39, 43, 40)
    # big head, pointed ears, little horns
    c.poly('a', [(18, 22), (9, 13), (13, 25)]); c.poly('a', [(44, 20), (55, 12), (49, 26)])
    c.ell('a', 14, 13, 46, 42)
    c.poly('c2', [(22, 15), (20, 6), (26, 13)]); c.poly('c2', [(37, 13), (41, 5), (41, 15)])
    # goggles pushed on the eyes, glowing behind the glass
    c.rect('b', 14, 22, 45, 24)
    c.circ('m', 22, 26, 6); c.circ('m', 35, 26, 6)
    c.circ('k', 22, 26, 4); c.circ('k', 35, 26, 4)
    c.circ('e', 22, 26, 2); c.circ('e', 35, 26, 2); c.px('w', 20, 24); c.px('w', 33, 24)
    c.hi(18, 21); c.hi(19, 20); c.hi(31, 21); c.hi(32, 20)
    # wide grin with crooked teeth, puffing fumes
    c.poly('k', [(17, 34), (33, 34), (30, 39), (20, 39)])
    for x in (19, 23, 28): c.rect('w', x, 34, x + 1, 35)
    c.rect('w', 25, 38, 26, 39)
    # front arm holding the soldering iron
    c.poly('a', [(24, 42), (17, 46), (15, 50), (19, 51), (26, 47)])
    c.rect('h', 6, 45, 18, 49); c.rect('b', 15, 45, 16, 49)
    c.line('m', [(5, 47), (0, 47)], 2); c.px('g', 0, 46); c.px('g', 0, 47); c.px('g', 0, 48)
    c.hi(8, 45); c.hi(9, 45)
    # back arm on the hip
    c.poly('a', [(44, 42), (50, 46), (47, 51), (43, 48)])
    # solder fumes: one cloud from the iron tip, one from the grin
    dx = 0 if f == 0 else 2; dy = 0 if f == 0 else -2
    for cx, cy, r in ((2, 42, 2), (4 + dx // 2, 37 + dy, 3), (3 + dx, 31 + dy, 3), (6 + dx, 25 + dy, 4), (4 + dx, 18 + dy, 3)):
        c.circ('c', cx, cy, r)
    for cx, cy, r in ((13, 33, 2), (11 - dx // 2, 29 + dy, 2)):
        c.circ('c', cx, cy, r)
    c.px('c2', 5 + dx, 24 + dy); c.px('c2', 4 + dx, 30 + dy)

def scarab(c, f):
    # the hoard ball: tangled cables and junk, rolled behind the beetle
    c.circ('c', 50, 49, 13)
    for pts, col in (([(39, 44), (47, 38), (57, 42), (62, 50)], 'r1'), ([(40, 54), (50, 46), (60, 56)], 'r2'), ([(44, 60), (46, 50), (54, 40)], 'r3'), ([(52, 62), (56, 52), (62, 46)], 'r1')):
        c.line(col, pts, 1)
    c.rect('m', 46, 51, 49, 53); c.px('k', 47, 52); c.rect('r2', 55, 44, 57, 45)
    # legs (behind), jointed and spiked; frame 2 shifts the stride
    s = 0 if f == 0 else 2
    for (hx, hy, kx, ky, fx, fy) in ((14, 46, 8 - s, 52, 4 - s, 63), (24, 48, 22 + s, 56, 18 + s, 63), (34, 48, 38 - s, 56, 40 - s, 63)):
        c.line('b', [(hx, hy), (kx, ky)], 3); c.line('b', [(kx, ky), (fx, fy)], 2)
        c.px('b', kx - 1, ky + 2); c.px('b', fx - 2, fy)
    # body: thorax and the great domed wing case
    c.ell('a', 10, 34, 44, 58)
    c.ell('a', 16, 24, 46, 56)
    c.line('k', [(29, 25), (31, 40), (31, 55)])
    for (x0, y0, x1, y1) in ((20, 32, 26, 50), (36, 30, 42, 48)):
        c.line('k', [(x0, y0), (x1, y1)])
    c.arc('g', (16, 24, 46, 56), 200, 300, 1)
    # pronotum plate with a gold rim
    c.ell('a', 6, 30, 28, 50); c.arc('g', (6, 30, 28, 50), 190, 330, 1)
    # head with a serrated clypeus, horn and mandibles
    c.poly('a', [(2, 40), (8, 34), (14, 36), (12, 46), (4, 48)])
    for i in range(4): c.px('a', 1, 41 + i * 2)
    c.poly('a', [(4, 35), (5, 22), (8, 18), (9, 24), (10, 34)]); c.hi(6, 22, 3); c.hi(6, 23, 3)
    c.circ('g', 30, 33, 3); c.px('k', 30, 33)
    for x, y in ((24, 38), (36, 38), (30, 44)): c.px('g', x, y)
    c.line('b', [(3, 46), (0, 50), (3, 52)], 1); c.line('b', [(6, 47), (4, 52)], 1)
    c.circ('e', 8, 39, 1); c.px('e', 9, 38)
    # sheen
    for (x, y) in ((22, 28), (23, 28), (24, 27), (21, 29), (12, 33), (13, 32)): c.hi(x, y, 3)
    # front legs (in front)
    c.line('b', [(10, 48), (6 + s, 55), (2 + s, 63)], 3); c.line('b', [(28, 52), (30 - s, 58), (27 - s, 63)], 3)

def taskmaster(c, f):
    # the whip: raised behind his head in frame 0, cracked forward in frame 1
    if f == 0:
        c.line('h', [(46, 30), (50, 18), (46, 8), (36, 3), (24, 4), (14, 9), (8, 16)], 1); c.px('k', 7, 17); c.px('k', 6, 18)
    else:
        c.line('h', [(46, 30), (40, 22), (28, 18), (16, 20), (6, 26), (1, 34)], 1); c.px('k', 0, 35); c.px('k', 1, 36)
    # legs with sandals
    c.poly('a', [(25, 46), (31, 46), (30, 60), (25, 60)]); c.poly('a', [(34, 46), (40, 46), (41, 60), (36, 60)])
    c.rect('h', 22, 60, 31, 63); c.rect('h', 35, 60, 43, 63); c.line('g', [(25, 57), (30, 57)]); c.line('g', [(36, 57), (41, 57)])
    # linen kilt (shendyt) with gold belt
    c.poly('l', [(22, 38), (44, 38), (46, 50), (20, 50)]); c.poly('g', [(29, 40), (37, 40), (34, 50), (31, 50)])
    for x in (24, 27, 39, 42): c.line('k', [(x, 41), (x - 1, 49)]) if x < 30 else c.line('k', [(x, 41), (x + 1, 49)])
    c.rect('g', 21, 36, 45, 38); c.px('w', 23, 37)
    # broad muscled torso
    c.poly('a', [(20, 19), (46, 19), (44, 36), (22, 36)])
    c.line('k', [(33, 24), (33, 34)]); c.arc('k', (23, 21, 33, 29), 20, 160); c.arc('k', (33, 21, 43, 29), 20, 160)
    c.line('k', [(27, 31), (31, 31)]); c.line('k', [(35, 31), (39, 31)])
    # broad collar (usekh) in gold and blue
    c.poly('g', [(21, 17), (45, 17), (42, 22), (24, 22)]); c.line('b', [(23, 19), (43, 19)]); c.line('b', [(25, 21), (41, 21)])
    # whip arm raised behind
    c.poly('a', [(43, 19), (49, 21), (49, 31), (45, 32), (44, 24)]); c.rect('g', 44, 28, 49, 29)
    # front arm: fist forward, pointing
    c.poly('a', [(22, 20), (16, 24), (12, 30), (15, 32), (20, 27), (24, 25)]); c.ell('a', 8, 28, 15, 34); c.rect('g', 15, 26, 18, 29)
    # head: jaw, nose, nemes headdress striped blue and gold
    c.poly('b', [(22, 6), (42, 6), (46, 20), (41, 22), (40, 12), (24, 12), (23, 22), (18, 20)])
    for y in (9, 13, 17): c.line('g', [(19 + (y - 6) // 4, y), (45 - (y - 6) // 5, y)])
    c.ell('a', 23, 4, 41, 22)
    c.poly('b', [(22, 3), (42, 3), (43, 8), (21, 8)]); c.line('g', [(22, 5), (42, 5)])
    c.px('g', 24, 2); c.px('g', 25, 1); c.px('g', 26, 2)
    c.poly('a', [(22, 12), (19, 15), (22, 16)])
    c.line('k', [(23, 10), (31, 12)]); c.rect('k', 24, 12, 29, 14); c.rect('e', 25, 13, 27, 13)
    c.line('k', [(22, 19), (27, 19)]); c.poly('k', [(25, 20), (30, 20), (28, 22)])
    c.line('k', [(24, 10), (31, 9)])
    c.hi(25, 6, 3); c.hi(26, 5, 3)

def chariot(c, f):
    # smoke trail of the drowned host, dripping sea water
    for cx, cy, r in ((56, 26, 6), (60, 36, 4), (52, 16, 4), (62, 22, 3)): c.circ('s', cx + (1 if f else 0), cy - (1 if f else 0), r)
    # wraith: hooded, skeletal, rising from the cab
    c.poly('a', [(22, 34), (24, 14), (32, 6), (42, 10), (46, 22), (50, 34)])
    c.poly('a', [(46, 22), (54, 26), (58, 34), (50, 32)])
    for x in range(26, 50, 4): c.line('k', [(x, 26), (x + 1, 34)])
    c.ell('k', 25, 10, 37, 24)
    c.ell('w', 26, 12, 35, 22); c.rect('w', 28, 20, 34, 24)
    c.circ('k', 29, 16, 2); c.circ('k', 33, 16, 2); c.px('e', 29, 16); c.px('e', 33, 16); c.px('e', 28, 16)
    c.rect('k', 29, 21, 33, 22); c.px('w', 30, 21); c.px('w', 32, 21); c.line('k', [(31, 18), (31, 19)])
    # spear arm thrust forward
    c.poly('w', [(26, 26), (16, 26), (16, 28), (26, 29)])
    c.line('h', [(0, 22), (30, 30)], 1); c.poly('m', [(0, 22), (5, 19), (4, 24)]); c.hi(2, 21, 3)
    # chariot cab: gold trimmed, curved front
    c.poly('b', [(16, 34), (48, 34), (50, 50), (20, 50), (14, 44)])
    c.line('g', [(16, 34), (48, 34)]); c.line('g', [(14, 44), (20, 50), (50, 50)]); c.line('g', [(24, 37), (42, 37)])
    for x in (26, 32, 38): c.px('g', x, 42); c.px('g', x, 43)
    c.poly('b', [(14, 44), (4, 52), (6, 54), (17, 47)])
    # the wheel, six spokes, turning between frames
    c.circ('k', 34, 52, 11); c.circ('h', 34, 52, 10); c.circ('k', 34, 52, 8); c.circ('b', 34, 52, 2)
    ang0 = 0 if f == 0 else math.pi / 6
    for i in range(6):
        a = ang0 + i * math.pi / 3; c.line('h', [(34, 52), (34 + 8 * math.cos(a), 52 + 8 * math.sin(a))])
    c.arc('g', (24, 42, 44, 62), 200, 300)
    # sea water dripping from the axle
    for x, y in ((22, 58), (46, 60), (40, 63)): c.px('s2', x, y + (1 if f else 0))

def courtserpent(c, f):
    sway = 0 if f == 0 else 1
    # coils on the ground, gold bands
    c.ell('a', 12, 46, 62, 63); c.ell('a', 28, 40, 60, 56)
    c.arc('k', (12, 46, 62, 63), 190, 350); c.arc('k', (28, 40, 60, 56), 200, 340)
    for x in range(18, 60, 7): c.line('g', [(x, 49), (x + 2, 60)])
    # rearing neck
    c.poly('a', [(30, 52), (26, 40), (26, 30), (36, 30), (38, 40), (42, 50)])
    # the hood: wide, flared, with the dark spectacle mark and gold rim
    c.poly('a', [(16 + sway, 30), (14, 20), (20, 10), (30, 6), (40, 10), (46, 20), (44 - sway, 30), (36, 36), (24, 36)])
    c.poly('b', [(20 + sway, 28), (19, 20), (24, 13), (30, 11), (36, 13), (41, 20), (40 - sway, 28), (34, 32), (26, 32)])
    c.arc('g', (14, 6, 46, 40), 200, 340)
    for i, y in enumerate((16, 21, 26)):
        w = 8 - i * 2
        c.line('g', [(30 - w, y - 3), (30, y), (30 + w, y - 3)])
    for x, y in ((22, 14), (38, 14), (24, 25), (36, 25)): c.px('k', x, y)
    # belly plates down the throat
    c.poly('l', [(28, 34), (34, 34), (36, 50), (30, 50)])
    for y in range(36, 50, 3): c.line('k', [(29 + (y - 34) // 8, y), (35, y)])
    # the head, struck forward over the hood, mouth open with fangs
    c.poly('a', [(4, 14), (10, 6), (22, 4), (30, 8), (28, 14), (18, 16), (12, 20), (4, 18)])
    c.line('g', [(18, 5), (20, 15)]); c.line('g', [(19, 5), (21, 15)])
    c.poly('k', [(8, 9), (14, 8), (12, 11)]); c.px('e', 10, 9); c.px('e', 11, 9); c.px('e', 12, 9)
    c.line('k', [(10, 6), (16, 7)])
    c.poly('k', [(3, 14), (16, 15), (10, 19), (3, 18)])
    c.px('w', 5, 15); c.px('w', 5, 16); c.px('w', 11, 15); c.px('w', 11, 16)
    if f == 0: c.line('t', [(4, 16), (0, 17)]); c.px('t', 0, 15); c.px('t', 0, 19)
    else: c.line('t', [(4, 16), (1, 16)])
    for (x, y) in ((12, 5), (13, 5), (14, 5), (20, 8), (30, 8), (31, 8)): c.hi(x, y, 3)

# ======================= WORLD 2 · THE WILDERNESS =======================
def quail(c, f):
    c.line('h', [(28, 56), (27, 63)], 1); c.line('h', [(36, 56), (37, 63)], 1)
    for x in (24, 27, 34, 38): c.px('h', x, 63)
    # round body, speckled
    c.ell('a', 14, 28, 52, 60)
    c.ell('l', 18, 40, 40, 58)
    for x, y in ((40, 36), (44, 40), (46, 46), (42, 48), (22, 46), (27, 50), (33, 46), (36, 54), (25, 55)): c.px('k', x, y)
    # wing, flapping in frame 1
    if f == 0: c.poly('b', [(32, 38), (50, 36), (56, 46), (44, 52), (34, 48)])
    else: c.poly('b', [(32, 38), (46, 26), (58, 28), (52, 40), (36, 46)])
    c.line('k', [(40, 42), (50, 42)]) if f == 0 else c.line('k', [(40, 38), (52, 32)])
    # head with the bobbing topknot plume
    c.ell('a', 8, 14, 32, 38)
    c.line('k', [(20, 14), (18, 6)]); c.poly('k', [(18, 6), (12, 3), (14, 9)]) if f == 0 else c.poly('k', [(18, 6), (11, 6), (15, 10)])
    c.line('w', [(9, 26), (25, 30)]); c.line('w', [(14, 20), (26, 22)])
    # angry brow, glaring eye, open grumbling beak
    c.circ('w', 16, 24, 3); c.circ('k', 15, 24, 2); c.px('e', 15, 24)
    c.line('k', [(12, 19), (20, 22)], 1)
    c.poly('g', [(9, 27), (1, 29), (9, 31)]); c.poly('g', [(9, 31), (3, 33), (9, 33)]); c.px('k', 4, 31)
    # grumble marks
    c.line('k', [(2, 18), (5, 20)]); c.line('k', [(1, 23), (4, 23)])

def slime(c, f):
    sq = 0 if f == 0 else 2
    c.ell('a', 6, 22 + sq, 58, 63); c.rect('a', 6, 50, 58, 63)
    c.ell('a', 2, 52, 14, 63); c.ell('a', 50, 52, 62, 63)
    # the alarm clock trapped inside
    c.circ('b', 32, 42 + sq, 11); c.circ('w', 32, 42 + sq, 8)
    c.line('k', [(32, 42 + sq), (32, 36 + sq)]); c.line('k', [(32, 42 + sq), (36, 44 + sq)]); c.px('k', 32, 35 + sq); c.px('k', 32, 49 + sq); c.px('k', 25, 42 + sq); c.px('k', 39, 42 + sq)
    bx = 0 if f == 0 else 1
    c.circ('c', 23 - bx, 30 + sq, 4); c.circ('c', 41 + bx, 30 + sq, 4); c.line('k', [(29, 30 + sq), (35, 30 + sq)])
    c.line('b', [(26, 53 + sq), (24, 56)]); c.line('b', [(38, 53 + sq), (40, 56)])
    # sleepy eyes and drool
    c.line('k', [(12, 36 + sq), (18, 37 + sq)]); c.line('k', [(44, 37 + sq), (50, 36 + sq)])
    c.arc('k', (14, 50, 22, 56), 20, 160); c.line('s', [(16, 54), (16, 58 + sq)])
    # shine
    for (x, y) in ((14, 28 + sq), (15, 27 + sq), (16, 27 + sq), (13, 29 + sq), (12, 31 + sq)): c.px('w', x, y)
    # Zz
    z = 0 if f == 0 else -2
    c.line('z', [(48, 8 + z), (54, 8 + z), (48, 14 + z), (54, 14 + z)]); c.line('z', [(56, 2 + z), (60, 2 + z), (56, 6 + z), (60, 6 + z)])

def dustwraith(c, f):
    o = 0 if f == 0 else 2
    # swirling sand tail
    c.poly('a', [(30, 40), (50, 44), (58, 54), (48, 63), (34, 63), (40, 56), (32, 52)])
    c.arc('b', (30, 44, 60, 63), 280, 60, 1) if f == 0 else c.arc('b', (28, 42, 58, 63), 300, 80, 1)
    for x, y in ((52 - o, 40), (58, 46 + o), (44, 60 - o), (60 - o, 58), (38 + o, 46)): c.px('s', x, y); c.px('s', x + 1, y)
    # tattered cloak body
    c.poly('a', [(18, 20), (36, 12), (48, 22), (48, 42), (40, 50), (30, 46), (22, 52), (18, 40), (12, 44)])
    for x in range(16, 48, 5): c.poly('a', [(x, 44), (x + 3, 44), (x + 1, 52 + (x % 3))])
    c.line('k', [(24, 26), (22, 44)]); c.line('k', [(38, 24), (42, 42)])
    # hood with the glowing phone for a face
    c.poly('b', [(16, 18), (24, 4), (36, 2), (44, 12), (44, 26), (34, 30), (20, 28)])
    c.poly('k', [(20, 10), (36, 8), (38, 26), (22, 27)])
    c.rect('m', 22, 10, 35, 26); c.rect('p', 23, 12, 34, 24)
    c.rect('pw', 25, 14, 32, 15); c.rect('pw', 25, 17, 30, 17); c.rect('pw', 25, 19, 32, 19); c.rect('pw', 25, 21, 28, 21)
    c.rect('e', 27 - (o // 2), 14 + o, 30 - (o // 2), 15 + o)
    # long clawed arms reaching
    c.poly('a', [(20, 28), (10, 30), (4, 36), (8, 38), (14, 34), (22, 34)])
    for i in range(3): c.line('w', [(4 + i * 2, 36), (1 + i * 2, 42)])
    c.poly('a', [(44, 28), (52, 26), (58, 20), (60, 23), (54, 30), (46, 34)])
    for i in range(3): c.line('w', [(57 + i, 21), (61, 16 + i * 2)])
    # drifting grains
    for x, y in ((6, 10 + o), (12, 4), (54, 8 - o), (60, 12), (4, 50 - o), (10, 58)): c.px('s', x, y)

def raider(c, f):
    # cape snapping in the wind
    c.poly('c', [(36, 16), (50, 20), (58 + (2 if f else 0), 44), (52, 46), (46, 40), (40, 30)])
    # legs, wrapped boots
    c.poly('l', [(24, 44), (31, 44), (30, 58), (24, 58)]); c.poly('l', [(34, 44), (41, 44), (44, 58), (37, 58)])
    c.rect('h', 21, 57, 31, 63); c.rect('h', 36, 57, 46, 63)
    for y in (58, 60): c.line('k', [(22, y), (30, y)]); c.line('k', [(37, y), (45, y)])
    # tunic and sash
    c.poly('l', [(22, 22), (42, 22), (44, 46), (20, 46)])
    c.poly('c', [(22, 34), (42, 34), (42, 38), (22, 38)]); c.poly('c', [(40, 36), (46, 46), (42, 47)])
    c.line('k', [(32, 24), (32, 33)])
    # round hide shield on the back arm
    c.circ('b', 46, 30, 9); c.circ('h', 46, 30, 7); c.circ('m', 46, 30, 2); c.arc('g', (37, 21, 55, 39), 200, 300)
    for a in range(0, 360, 60): c.px('m', round(46 + 6 * math.cos(math.radians(a))), round(30 + 6 * math.sin(math.radians(a))))
    # sword arm with a curved blade, raised or slashing
    if f == 0:
        c.poly('a', [(24, 24), (16, 18), (13, 20), (21, 28)])
        c.line('h', [(14, 19), (11, 16)], 2)
        c.poly('m', [(11, 16), (6, 6), (2, 2), (4, 8), (8, 15)]); c.line('w', [(9, 13), (5, 6)])
    else:
        c.poly('a', [(24, 24), (14, 28), (13, 31), (22, 30)])
        c.line('h', [(14, 29), (10, 30)], 2)
        c.poly('m', [(10, 30), (2, 34), (0, 40), (4, 36), (9, 32)]); c.line('w', [(8, 31), (3, 35)])
    # head wrapped, eyes only
    c.ell('a', 23, 4, 39, 22)
    c.poly('b', [(22, 4), (34, 0), (42, 6), (40, 14), (22, 12)]); c.poly('b', [(22, 15), (38, 15), (38, 22), (24, 23)])
    c.poly('b', [(40, 8), (48, 12), (46, 18), (40, 14)])
    c.rect('k', 23, 12, 33, 14); c.px('e', 25, 13); c.px('e', 26, 13); c.px('e', 30, 13)
    c.line('g', [(23, 5), (38, 3)])
    c.hi(4, 7, 3); c.hi(5, 9, 3)

def scorpion(c, f):
    t = 0 if f == 0 else 2
    # tail arching over: segments and a glowing stinger
    segs = [(48, 44), (54, 36), (56, 26), (52, 16), (44, 10 + t), (36, 10 + t)]
    for i, (x, y) in enumerate(segs): c.circ('a', x, y, 5 - i // 2)
    for x, y in segs[:-1]: c.px('k', x + 2, y + 2)
    c.poly('b', [(36, 8 + t), (30, 12 + t), (26, 18 + t), (32, 15 + t), (38, 13 + t)]); c.px('c', 27, 17 + t); c.px('c', 28, 16 + t)
    # legs
    for i, x in enumerate((22, 30, 38, 46)):
        k = (1 if (i + f) % 2 else -1)
        c.line('b', [(x, 50), (x - 6 + k, 54), (x - 9 + k, 63)], 3)
    # body: plated abdomen and carapace
    c.ell('a', 14, 40, 54, 58)
    for x in range(24, 54, 6): c.line('k', [(x, 41), (x - 1, 57)])
    c.ell('a', 12, 40, 28, 56)
    c.circ('e', 16, 43, 1); c.px('e', 19, 42); c.px('e', 21, 42)
    # pincers: two big claws held forward at head height, opening and closing
    c.line('a', [(14, 46), (12, 42)], 3); c.line('a', [(16, 52), (12, 54)], 3)
    gap = 2 if f == 0 else 0
    for (cx, cy) in ((8, 40), (7, 53)):
        c.ell('a', cx - 2, cy - 4, cx + 6, cy + 4)
        c.poly('b', [(cx, cy - 3), (cx - 7, cy - 3 - gap), (cx - 8, cy - 1 - gap), (cx - 1, cy - gap // 2)])
        c.poly('b', [(cx, cy + 3), (cx - 6, cy + 3 + gap), (cx - 7, cy + 1 + gap), (cx - 1, cy + gap // 2)])
        c.hi(cx, cy - 3, 3)
    for (x, y) in ((26, 43), (27, 42), (32, 42), (13, 41), (52, 33), (53, 23)): c.hi(x, y, 3)

def fieryserpent(c, f):
    fl = 0 if f == 0 else 1
    # flames rising off its back
    for (x, y, h) in ((40, 22, 10), (48, 30, 8), (54, 40, 9), (32, 16, 7), (58, 50, 6)):
        hh = h + (2 if (x + f) % 2 else -1)
        c.poly('f', [(x - 3, y), (x + 3, y), (x + 1 - fl, y - hh), (x - 1, y - hh // 2)])
        c.poly('c', [(x - 1, y), (x + 1, y), (x, y - hh // 2 - fl)])
    # coils
    c.ell('a', 12, 46, 62, 63); c.arc('k', (12, 46, 62, 63), 190, 350)
    c.poly('a', [(26, 52), (34, 40), (46, 34), (56, 42), (58, 52), (48, 48), (40, 46), (34, 54)])
    # neck rising
    c.poly('a', [(18, 52), (14, 38), (16, 24), (24, 16), (34, 18), (32, 28), (26, 36), (28, 50)])
    c.poly('l', [(18, 50), (15, 38), (17, 26), (22, 24), (22, 36), (24, 50)])
    for y in range(28, 50, 3): c.line('k', [(16, y), (22, y)])
    # crested, horned head
    c.poly('a', [(4, 18), (10, 10), (22, 8), (30, 14), (26, 22), (12, 24), (4, 22)])
    c.poly('b', [(18, 8), (22, 0), (24, 7)]); c.poly('b', [(24, 10), (32, 4), (30, 12)]); c.poly('b', [(12, 9), (14, 3), (17, 9)])
    c.poly('k', [(9, 13), (15, 12), (13, 16)]); c.px('e', 11, 13); c.px('e', 12, 13); c.px('e', 13, 14)
    c.line('k', [(4, 20), (18, 21)])
    c.poly('f', [(4, 20), (0, 18 - fl), (0, 23 + fl)])
    for x in (6, 10, 14): c.px('w', x, 21)
    # glowing scale seams
    for (x, y) in ((30, 46), (38, 40), (48, 38), (20, 34), (18, 44), (40, 56), (50, 56)): c.px('c', x, y)
    for (x, y) in ((10, 11), (11, 10), (17, 26)): c.hi(x, y, 3)

# ======================= WORLD 3 · JERICHO =======================
def splinter(c, f):
    # Splinter of Unfinished Builds: a half-built plank golem, nails sticking out, hammer raised
    up = 0 if f == 0 else -3
    # stick legs and plank feet
    c.rect('b', 24, 50, 27, 60); c.rect('b', 36, 50, 39, 60)
    c.rect('a', 19, 60, 30, 63); c.rect('a', 33, 60, 44, 63)
    # main plank body with a jagged, unsanded top
    c.poly('a', [(20, 50), (20, 20), (24, 14), (27, 18), (31, 11), (35, 17), (39, 12), (42, 19), (44, 20), (44, 50)])
    # grain lines and a cross brace nailed on
    for x in (25, 31, 38): c.line('b', [(x, 22), (x, 48)])
    c.poly('c', [(20, 40), (44, 30), (44, 34), (20, 44)])
    for (x, y) in ((22, 41), (42, 32)): c.px('m', x, y); c.hi(x, y, 3)
    # bent nails sticking out of the sides
    for (x0, y0, x1, y1) in ((20, 24, 15, 22), (44, 26, 50, 23), (20, 33, 14, 34), (44, 44, 49, 47)):
        c.line('m', [(x0, y0), (x1, y1)]); c.px('m', x1, y1 - 1)
    # knot-hole face with glowing eyes
    c.ell('k', 24, 24, 31, 31); c.ell('k', 33, 24, 40, 31)
    c.circ('e', 27, 27, 1); c.circ('e', 36, 27, 1)
    c.poly('k', [(26, 35), (38, 35), (36, 38), (28, 38)])
    for x in (28, 32, 35): c.px('w', x, 35)
    # front arm: a stick holding a claw hammer
    c.line('b', [(20, 32), (13, 36 + up), (9, 30 + up)], 3)
    c.line('h', [(9, 31 + up), (7, 18 + up)], 2)
    c.rect('m', 1, 14 + up, 11, 18 + up); c.poly('m', [(1, 14 + up), (-1, 10 + up), (3, 13 + up)])
    c.hi(3, 15 + up); c.hi(4, 15 + up); c.hi(5, 15 + up)
    # back arm: a measuring tape dangling, never used
    c.line('b', [(44, 32), (50, 38)], 3); c.rect('g', 49, 37, 55, 43); c.line('g', [(52, 43), (52, 50 - up)])
    for (x, y) in ((22, 16), (29, 13), (37, 14)): c.hi(x, y, 3)

def hydra(c, f):
    # Hydra of Too Many Tabs: three heads, each staring at a different glowing screen
    sw = 0 if f == 0 else 2
    # coiled body
    c.ell('a', 26, 44, 62, 63); c.poly('a', [(40, 48), (58, 40), (62, 50), (52, 56)])
    c.ell('l', 32, 52, 54, 62)
    for x in range(34, 54, 4): c.arc('k', (x, 52, x + 6, 60), 200, 340)
    # three necks
    necks = [((34, 50), (24, 38), (14, 26 + sw), (8, 18 + sw)), ((42, 46), (38, 30), (32, 16 - sw), (26, 8 - sw)), ((50, 44), (54, 30), (50, 20 + sw), (44, 14 + sw))]
    for n in necks: c.line('a', list(n), 6)
    for n in necks: c.line('l', [(n[0][0] - 2, n[0][1]), (n[1][0] - 2, n[1][1]), (n[2][0] - 2, n[2][1])], 2)
    # heads with horns
    heads = [(8, 18 + sw), (26, 8 - sw), (44, 14 + sw)]
    for i, (hx, hy) in enumerate(heads):
        c.ell('a', hx - 7, hy - 5, hx + 6, hy + 5); c.poly('a', [(hx - 7, hy), (hx - 13, hy + 2), (hx - 7, hy + 4)])
        c.poly('b', [(hx + 1, hy - 4), (hx + 4, hy - 10), (hx + 5, hy - 3)])
        c.px('e', hx - 3, hy - 1); c.px('e', hx - 2, hy - 1); c.line('k', [(hx - 12, hy + 2), (hx - 4, hy + 3)])
        c.px('w', hx - 10, hy + 3); c.px('w', hx - 7, hy + 3)
    # floating screens, one per head, lighting their faces
    for (sx, sy) in ((0, 4 + sw), (12, -4 - sw), (54, 2 + sw)):
        c.rect('k', sx, max(0, sy), sx + 8, max(0, sy) + 6); c.rect('s', sx + 1, max(0, sy) + 1, sx + 7, max(0, sy) + 5)
        c.line('w', [(sx + 2, max(0, sy) + 2), (sx + 5, max(0, sy) + 2)])
    for (x, y) in ((4, 15 + sw), (22, 5 - sw), (40, 11 + sw)): c.hi(x, y, 3)

def archer(c, f):
    # Archer of Comparison: shoots arrows of "look how far ahead they are"
    dr = 0 if f == 0 else 3
    # legs and boots
    c.rect('b', 26, 46, 30, 59); c.rect('b', 34, 46, 38, 59)
    c.rect('h', 23, 58, 31, 63); c.rect('h', 33, 58, 41, 63)
    # long hooded cloak
    c.poly('a', [(22, 50), (24, 24), (32, 18), (40, 22), (44, 50), (38, 54), (28, 54)])
    c.poly('c', [(30, 24), (36, 24), (38, 48), (28, 48)])
    c.rect('g', 26, 38, 40, 40); c.px('m', 33, 39)
    # hood and shadowed face with glowing eyes
    c.poly('a', [(22, 22), (26, 8), (34, 4), (42, 10), (42, 22), (34, 26)])
    c.poly('k', [(25, 14), (33, 10), (37, 16), (34, 22), (26, 21)])
    c.px('e', 28, 16); c.px('e', 29, 16); c.px('e', 32, 15); c.px('e', 33, 15)
    # quiver over the back with fletching
    c.poly('h', [(40, 20), (46, 16), (50, 38), (44, 40)])
    for x in (44, 46, 48): c.line('w', [(x, 16), (x - 1, 11)]); c.px('c2', x - 1, 10)
    # bow held out front, string drawn back
    c.arc('b', (2, 10, 22, 52), 100, 260, 2)
    c.line('w', [(9, 12), (16 + dr, 31), (9, 50)])
    c.line('a', [(24, 28), (16 + dr, 31)], 3); c.line('a', [(24, 32), (8, 31)], 3)
    # the arrow, tipped with a tiny trophy
    c.line('m', [(16 + dr, 31), (0, 31)]); c.poly('g', [(0, 28), (3, 31), (0, 34)]); c.px('c2', 16 + dr, 30); c.px('c2', 16 + dr, 32)
    for (x, y) in ((30, 6), (31, 6), (27, 10)): c.hi(x, y, 3)

def anakim(c, f):
    # Anakim Chieftain: the giant who made the spies feel like grasshoppers (Numbers 13:33)
    bob = 0 if f == 0 else 1
    # tree-trunk legs and sandals
    c.rect('a', 20, 48, 29, 60); c.rect('a', 35, 48, 44, 60)
    c.rect('h', 17, 60, 30, 63); c.rect('h', 34, 60, 47, 63)
    # bronze kilt with straps
    c.poly('g', [(16, 40), (48, 40), (50, 52), (14, 52)])
    for x in (20, 26, 32, 38, 44): c.line('h', [(x, 41), (x - 1, 51)])
    # huge chest with bronze scale armor
    c.poly('a', [(14, 18 + bob), (50, 18 + bob), (52, 40), (12, 40)])
    c.poly('g', [(18, 22 + bob), (46, 22 + bob), (46, 38), (18, 38)])
    for y in range(24 + bob, 38, 4):
        for x in range(20, 46, 5): c.arc('h', (x, y, x + 5, y + 4), 0, 180)
    # massive head, braided beard, bronze helmet
    c.ell('a', 22, 2 + bob, 42, 22 + bob)
    c.poly('g', [(20, 10 + bob), (32, 0 + bob), (44, 10 + bob), (44, 12 + bob), (20, 12 + bob)])
    c.poly('m', [(30, 0 + bob), (32, -4 + bob), (34, 0 + bob)])
    c.rect('k', 25, 13 + bob, 29, 15 + bob); c.rect('k', 34, 13 + bob, 38, 15 + bob)
    c.px('e', 26, 14 + bob); c.px('e', 27, 14 + bob); c.px('e', 35, 14 + bob); c.px('e', 36, 14 + bob)
    c.poly('b', [(24, 18 + bob), (40, 18 + bob), (36, 30 + bob), (32, 34 + bob), (28, 30 + bob)])
    for y in (22, 26, 30): c.line('h', [(28, y + bob), (36, y + bob)])
    # front arm swinging a cedar club with bronze bands
    c.poly('a', [(14, 20 + bob), (6, 30), (8, 36), (16, 28)])
    c.line('c', [(7, 34), (2, 4 + bob * 2)], 5)
    for y in (10, 18, 26): c.line('g', [(1, y + bob), (8, y + bob)])
    # back arm with a shield as big as a door
    c.poly('a', [(50, 20 + bob), (56, 30), (52, 34)])
    c.ell('g', 50, 22, 63, 50); c.ell('h', 53, 26, 60, 46); c.circ('m', 56, 36, 2)
    for (x, y) in ((28, 2 + bob), (29, 3 + bob), (21, 21 + bob), (51, 24)): c.hi(x, y, 3)

ROSTER = {
  'fumeimp': (fumeimp, 'Solder-Fume Imp', {'a': '#7a6a96', 'b': '#6b4a2a', 'c': '#9ad64a', 'c2': '#3a3048', 'm': '#a8b2c4', 'g': '#ff8a2b', 'h': '#2a2026', 'w': '#ffffff', 'k': '#140c18', 'e': '#ffe23d'}, (), ('c',)),
  'scarab': (scarab, 'Scarab of Hoarding', {'a': '#1f6a6c', 'b': '#4a3a58', 'c': '#5a4a3a', 'g': '#d9a441', 'm': '#a8b2c4', 'r1': '#d8382f', 'r2': '#3a78e0', 'r3': '#f2c14e', 'w': '#ffffff', 'k': '#0a1214', 'e': '#ff3b3b'}, ('a', 'g'), ()),
  'taskmaster': (taskmaster, 'Taskmaster of Overwork', {'a': '#a8622e', 'b': '#2a4aa8', 'c': '#c83a2a', 'g': '#e0a83a', 'l': '#e8e0cc', 'h': '#4a2a14', 'w': '#ffffff', 'k': '#1a0a06', 'e': '#ff7a1a'}, ('g',), ()),
  'chariot': (chariot, 'Chariot Wraith', {'a': '#5a7a8a', 'b': '#7a4a22', 'c': '#3a5a6a', 'g': '#e0b040', 'h': '#5a3a1a', 'm': '#c9d1dc', 's': '#5a6a7a', 's2': '#4aa8d8', 'w': '#e8e6d8', 'k': '#081014', 'e': '#5dffdf'}, ('g', 'm'), ('a', 's')),
  'courtserpent': (courtserpent, 'Serpent of Pharaoh’s Court', {'a': '#1f6a4a', 'b': '#123a2c', 'c': '#d8382f', 'g': '#e8b84a', 'l': '#e8dcb0', 't': '#d8283a', 'w': '#ffffff', 'k': '#06120c', 'e': '#ff3b3b'}, ('a', 'g'), ()),
  'quail': (quail, 'Grumbling Quail', {'a': '#9a6a3a', 'b': '#6a4422', 'c': '#c8a070', 'l': '#e8d0a0', 'g': '#f2a23a', 'h': '#d07a3a', 'w': '#ffffff', 'k': '#1a1008', 'e': '#ff3b3b'}, (), ()),
  'slime': (slime, 'Snooze-Alarm Slime', {'a': '#4ab0d8', 'b': '#d83a3a', 'c': '#e0c040', 's': '#bfeaff', 'z': '#ffffff', 'w': '#ffffff', 'k': '#0a2030', 'e': '#ffffff'}, ('c',), ()),
  'dustwraith': (dustwraith, 'Dust Wraith of Doomscrolling', {'a': '#a8865a', 'b': '#6a5034', 'c': '#d8b880', 'm': '#2a2a34', 'p': '#4aa8ff', 'pw': '#d8f0ff', 's': '#e0c890', 'w': '#f0e6d0', 'k': '#140e08', 'e': '#ff3b6b'}, ('m',), ('a',)),
  'raider': (raider, 'Amalekite Raider', {'a': '#8a5a34', 'b': '#3a2a4a', 'c': '#a8282a', 'l': '#c8b088', 'h': '#5a3a1a', 'm': '#c9d1dc', 'g': '#e0b040', 'w': '#ffffff', 'k': '#100a08', 'e': '#ffd23d'}, ('m',), ()),
  'scorpion': (scorpion, 'Wilderness Scorpion', {'a': '#3a3048', 'b': '#7a4a3a', 'c': '#9dff5a', 'w': '#ffffff', 'k': '#06060a', 'e': '#ff3b3b'}, ('a',), ()),
  'fieryserpent': (fieryserpent, 'Fiery Serpent', {'a': '#b8461a', 'b': '#5a1a0a', 'c': '#ffd23d', 'f': '#ff6a1a', 'l': '#f0b060', 'w': '#ffffff', 'k': '#1a0604', 'e': '#fff3b0'}, ('a',), ()),
  'splinter': (splinter, 'Splinter of Unfinished Builds', {'a': '#c89060', 'b': '#7a4a24', 'c': '#a86a3a', 'g': '#e8c840', 'h': '#4a2a14', 'm': '#b8c0cc', 'w': '#ffffff', 'k': '#1a0c04', 'e': '#ffb03a'}, ('m',), ('a',)),
  'hydra': (hydra, 'Hydra of Too Many Tabs', {'a': '#3a7a5a', 'b': '#c8b070', 'l': '#a8d890', 's': '#6ad0ff', 'w': '#ffffff', 'k': '#06140c', 'e': '#ff3b3b'}, ('a',), ()),
  'archer': (archer, 'Archer of Comparison', {'a': '#5a3a7a', 'b': '#6a4a2a', 'c': '#3a2a5a', 'c2': '#e84a5a', 'g': '#d9a441', 'h': '#3a2414', 'm': '#c9d1dc', 'w': '#f0e6d0', 'k': '#0a0610', 'e': '#ffd23d'}, ('g', 'm'), ('a',)),
  'anakim': (anakim, 'Anakim Chieftain', {'a': '#b07a54', 'b': '#3a2418', 'c': '#7a5a3a', 'g': '#c8963a', 'h': '#5a3a1a', 'm': '#e0e4ea', 'w': '#ffffff', 'k': '#140a06', 'e': '#ff5a2b'}, ('g', 'm'), ())
}
out = {}
for k, (fn, name, pal, metal, soft) in ROSTER.items():
    (r0, r1), mp = build(fn, metal, soft)
    pal = dict(pal); pal['o'] = '#0b0d14'
    out[k] = {'art': r0, 'art2': r1, 'map': mp, 'pal': pal, 'name': name}
json.dump(out, open(D + 'foes.json', 'w'))

# preview: both frames on the dusk arena colour, 4x
def mix(h, t, fr):
    a = [int(h[i:i + 2], 16) for i in (1, 3, 5)]; b = [int(t[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join('%02x' % round(a[i] + (b[i] - a[i]) * fr) for i in range(3))
def ramp(b): return [mix(b, '#000000', .38), b, mix(b, '#ffffff', .28), mix(b, '#ffffff', .6)]
def palOf(v):
    p = {'o': '#0b0d14', 'e': v['pal']['e']}
    for ch, (m, t) in v['map'].items(): p[ch] = v['pal']['k'] if m == 'k' else ramp(v['pal'].get(m, '#888888'))[int(t)]
    return p
sc = 4; n = len(out)
sheet = Image.new('RGB', (n * 2 * (64 * sc + 8), 64 * sc + 8), (58, 44, 52))
for i, v in enumerate(out.values()):
    p = palOf(v)
    for j, rows in enumerate((v['art'], v['art2'])):
        ox = (i * 2 + j) * (64 * sc + 8) + 4
        for y, r in enumerate(rows):
            for x, ch in enumerate(r):
                if ch != '.': sheet.paste(Image.new('RGB', (sc, sc), p[ch]), (ox + x * sc, 4 + y * sc))
sheet.save(D + 't/foes_sheet.png')
for i in range(0, n, 3):
    part = sheet.crop((i * 2 * (64 * sc + 8), 0, min(n, i + 3) * 2 * (64 * sc + 8), 64 * sc + 8)); part.save(D + 't/foes_%d.png' % (i // 3))
print('ok', {k: len(v['map']) for k, v in out.items()})
