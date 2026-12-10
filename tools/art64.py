import json
from PIL import Image, ImageDraw
import os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out') + '/'
os.makedirs(D + 't', exist_ok=True)
POOL='abcdfghijlmnpqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!$%&*+-=?@^_~'

class Canvas:
    """Paint materials (not colors) onto a grid; tones and outlines are worked out afterwards."""
    def __init__(s, w, h):
        s.w, s.h = w, h; s.mats = ['']; s.im = Image.new('L', (w, h), 0); s.dr = ImageDraw.Draw(s.im); s.tone = {}
    def m(s, name):
        if name not in s.mats: s.mats.append(name)
        return s.mats.index(name)
    def rect(s, mat, x0, y0, x1, y1): s.dr.rectangle([x0, y0, x1, y1], fill=s.m(mat))
    def ell(s, mat, x0, y0, x1, y1): s.dr.ellipse([x0, y0, x1, y1], fill=s.m(mat))
    def poly(s, mat, pts): s.dr.polygon(pts, fill=s.m(mat))
    def line(s, mat, pts, w=1): s.dr.line(pts, fill=s.m(mat), width=w)
    def px(s, mat, x, y, tone=None):
        s.im.putpixel((x, y), s.m(mat))
        if tone is not None: s.tone[(x, y)] = tone
    def force(s, x, y, tone): s.tone[(x, y)] = tone
    def grid(s):
        return [[s.mats[s.im.getpixel((x, y))] for x in range(s.w)] for y in range(s.h)]

FLAT = {'k', 'e', 'w'}   # materials drawn in one tone
METAL = {'steel', 'gold', 'blade', 'gem', 'helm', 'paul', 'arm', 'vamb', 'greave', 'knee', 'gorget', 'cross'}
STEEL_ALIASES = ['helm', 'paul', 'arm', 'vamb', 'greave', 'knee', 'gorget']
def shade(g, forced, dither=()):
    H, W = len(g), len(g[0]); out = [[None] * W for _ in range(H)]
    get = lambda x, y: g[y][x] if 0 <= x < W and 0 <= y < H else ''
    for y in range(H):
        for x in range(W):
            m = g[y][x]
            if not m: continue
            if m in FLAT: out[y][x] = (m, 0); continue
            t = 1
            up, lf, dn, rt = get(x, y - 1), get(x - 1, y), get(x, y + 1), get(x + 1, y)
            if up != m: t = 2
            if up != m and lf != m and m in METAL: t = 3
            if dn != m or rt != m: t = 0
            if m in dither and t == 1 and (x + y) % 2 == 0 and get(x, y + 2) != m: t = 0
            if (x, y) in forced: t = forced[(x, y)]
            out[y][x] = (m, t)
    return out
def outline(cells):
    H, W = len(cells), len(cells[0]); o = [[c for c in r] for r in cells]
    for y in range(H):
        for x in range(W):
            if cells[y][x] is None:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    X, Y = x + dx, y + dy
                    if 0 <= X < W and 0 <= Y < H and cells[Y][X] is not None:
                        o[y][x] = ('o', 0); break
    return o
def encode(cells):
    keys = {}; rows = []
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
    return rows, {v: k.split(':') for k, v in keys.items()}

# ---------------- knight, 64x64, facing right ----------------
def knight(cape=True):
    c = Canvas(64, 64)
    if cape:
        c.poly('cape', [(24, 24), (34, 24), (31, 40), (28, 54), (20, 62), (12, 62), (16, 50), (19, 36)])
    # legs: thigh plate, knee cop, greave, boot
    for lx in (24, 33):
        c.rect('greave', lx, 46, lx + 6, 57)
        c.rect('knee', lx - 1, 49, lx + 7, 52)
    c.poly('leather', [(22, 57), (31, 57), (31, 63), (20, 63)]); c.poly('leather', [(32, 57), (40, 57), (43, 63), (32, 63)])
    c.rect('gold', 22, 57, 31, 57); c.rect('gold', 32, 57, 40, 57)
    # torso: breastplate under a tabard with gold hem
    c.poly('steel', [(22, 24), (40, 24), (40, 44), (22, 44)])
    c.poly('tabard', [(26, 26), (36, 26), (37, 50), (25, 50)])
    c.line('gold', [(26, 26), (25, 50)]); c.line('gold', [(36, 26), (37, 50)]); c.line('gold', [(25, 50), (37, 50)])
    c.poly('gold', [(31, 29), (33, 31), (31, 33), (29, 31)])
    c.rect('leather', 22, 42, 40, 44); c.rect('gold', 29, 42, 33, 44); c.px('k', 31, 43)
    # gorget, then pauldrons as separate plates with gold rims and rivets
    c.rect('gorget', 26, 21, 37, 24)
    c.ell('paul', 16, 21, 28, 31); c.ell('paul', 34, 21, 46, 31)
    c.line('gold', [(17, 28), (22, 31), (27, 30)]); c.line('gold', [(35, 30), (40, 31), (45, 28)])
    for x, y in ((20, 25), (24, 24), (38, 24), (42, 25)): c.px('w', x, y)
    # sword arm: upper arm, vambrace, gauntlet
    c.poly('arm', [(40, 29), (44, 29), (46, 36), (42, 37)]); c.rect('vamb', 42, 35, 47, 39)
    c.rect('leather', 43, 38, 48, 42); c.px('gold', 43, 38); c.px('gold', 48, 38)
    # helmet: dome, brow band, visor with glowing eyes, breaths, crest
    c.ell('helm', 24, 6, 39, 21); c.rect('helm', 24, 13, 39, 22)
    c.rect('gold', 30, 4, 32, 7)
    c.rect('gold', 24, 11, 39, 11)
    c.rect('k', 31, 13, 39, 15); c.px('e', 36, 14); c.px('e', 37, 14); c.px('e', 38, 14)
    for bx in (33, 35, 37): c.line('k', [(bx, 18), (bx, 20)])
    c.px('w', 27, 8); c.px('w', 26, 9); c.px('w', 28, 8)
    # plume streaming back
    c.poly('plume', [(29, 4), (33, 2), (34, 5), (27, 8), (20, 13), (14, 15), (17, 9), (23, 5)])
    c.line('plume', [(15, 15), (11, 18)], 2); c.line('plume', [(19, 12), (15, 19)], 1)
    # kite shield with gold rim and cross
    c.poly('shield', [(7, 26), (22, 26), (22, 41), (14.5, 54), (7, 41)])
    c.line('gold', [(7, 26), (22, 26), (22, 41), (14, 54), (7, 41), (7, 26)])
    c.rect('cross', 13, 30, 16, 47); c.rect('cross', 9, 34, 20, 37)
    c.px('w', 10, 29); c.px('w', 11, 29); c.px('w', 10, 30)
    g = c.grid(); cells = outline(shade(g, c.tone, dither={'cape'}))
    return encode(cells)

# ---------------- weapons, 16 wide, blade up, grip at the bottom ----------------
def weapon(kind):
    c = Canvas(16, 44)
    if kind == 'sword':
        c.poly('blade', [(7, 2), (9, 2), (10, 6), (10, 30), (6, 30), (6, 6)]); c.line('w', [(8, 5), (8, 28)])
        c.rect('gold', 2, 30, 13, 32); c.px('gem', 7, 31); c.px('gem', 8, 31)
        c.rect('leather', 7, 33, 8, 39); [c.px('k', 7, y) for y in (34, 36, 38)]
        c.ell('gold', 6, 39, 9, 42); c.px('gem', 7, 40)
    elif kind == 'great':
        c.poly('blade', [(7, 0), (9, 0), (12, 5), (12, 31), (4, 31), (4, 5)]); c.line('w', [(8, 3), (8, 29)]); c.line('w', [(5, 7), (5, 29)])
        c.rect('gold', 0, 31, 15, 33); c.px('gem', 7, 32); c.px('gem', 8, 32)
        c.rect('leather', 7, 34, 8, 40); [c.px('k', 7, y) for y in (35, 37, 39)]
        c.ell('gold', 5, 40, 10, 43); c.px('gem', 7, 41)
    elif kind == 'trowel':
        c.poly('blade', [(8, 1), (13, 10), (12, 22), (9, 30), (7, 30), (4, 22), (3, 10)]); c.line('w', [(8, 4), (8, 28)])
        c.rect('gold', 3, 30, 12, 32); c.rect('leather', 7, 33, 8, 40); c.ell('gold', 6, 40, 9, 43)
    elif kind == 'hammer':
        c.rect('blade', 1, 3, 14, 13); c.rect('gold', 1, 7, 14, 8); [c.px('w', x, 5) for x in (3, 6, 9, 12)]
        c.rect('leather', 7, 14, 8, 41); [c.px('k', 7, y) for y in range(17, 40, 3)]; c.rect('gold', 6, 40, 9, 42)
    elif kind == 'club':
        c.poly('bone', [(5, 2), (11, 4), (13, 12), (11, 22), (9, 30), (7, 30), (7, 20), (4, 12)])
        for y in (8, 11, 14, 17): c.px('k', 11, y)
        for y in (9, 12, 15): c.px('w', 12, y)
        c.rect('leather', 7, 30, 9, 41); c.rect('gold', 6, 34, 10, 35)
    elif kind == 'spear':
        c.poly('blade', [(8, 0), (10, 6), (8, 12), (6, 6)]); c.line('w', [(8, 2), (8, 9)])
        c.poly('blade', [(9, 12), (15, 10), (15, 20), (9, 18)]); c.poly('blade', [(7, 13), (3, 15), (7, 17)])
        c.rect('leather', 7, 12, 8, 42); c.rect('gold', 6, 19, 9, 20); c.rect('gold', 6, 41, 9, 43)
    elif kind == 'staff':
        c.line('wood', [(8, 43), (8, 8)], 2); c.line('wood', [(8, 8), (6, 4), (8, 1), (12, 2), (13, 6), (11, 8)], 2)
        c.ell('gem', 9, 3, 11, 5)
        for y in (14, 22, 30): c.rect('gold', 7, y, 9, y + 1)
    elif kind == 'axe':
        c.poly('blade', [(8, 3), (14, 1), (15, 8), (14, 15), (8, 13)]); c.line('w', [(13, 3), (14, 12)])
        c.poly('blade', [(7, 5), (4, 7), (7, 9)])
        c.rect('leather', 7, 2, 8, 42); [c.px('k', 7, y) for y in range(18, 40, 3)]; c.rect('gold', 6, 14, 9, 15); c.rect('gold', 6, 41, 9, 43)
    elif kind == 'dagger':
        c.poly('blade', [(8, 10), (10, 15), (10, 30), (6, 30), (6, 15)]); c.line('w', [(8, 13), (8, 28)])
        c.rect('gold', 3, 30, 12, 31); c.px('gem', 7, 30); c.px('gem', 8, 30)
        c.rect('leather', 7, 32, 8, 37); c.ell('gold', 6, 37, 9, 40)
    elif kind == 'sling':
        c.ell('stone', 6, 2, 10, 6); c.line('cord', [(5, 6), (3, 14), (6, 26), (8, 34)]); c.line('cord', [(11, 6), (13, 14), (10, 26), (8, 34)])
        c.rect('leather', 5, 4, 11, 7); c.rect('leather', 7, 34, 9, 41); c.rect('gold', 6, 41, 10, 42)
    elif kind == 'bow':
        c.arc = None
        pts = [(9, 2), (12, 6), (13, 14), (13, 22), (12, 30), (9, 36)]
        c.line('wood', pts, 2); c.line('cord', [(8, 3), (8, 35)])
        c.rect('leather', 11, 17, 14, 21); c.rect('gold', 8, 1, 10, 3); c.rect('gold', 8, 35, 10, 37)
        c.line('blade', [(3, 19), (9, 19)]); c.poly('blade', [(1, 19), (4, 17), (4, 21)]); c.px('gem', 9, 18); c.px('gem', 9, 20)
        c.rect('leather', 11, 37, 12, 42)
    elif kind == 'whip':
        c.line('cord', [(8, 30), (11, 24), (12, 17), (9, 11), (5, 8), (4, 4), (7, 1)], 1); c.px('blade', 7, 0); c.px('blade', 8, 1)
        c.line('cord', [(9, 30), (12, 23)], 1)
        c.rect('gold', 6, 30, 10, 31); c.rect('leather', 7, 32, 9, 41); [c.px('k', 7, y) for y in (34, 37, 40)]; c.ell('gold', 6, 41, 10, 43)
    elif kind == 'mace':
        c.ell('blade', 3, 3, 13, 13); c.rect('gold', 3, 7, 13, 8)
        for (x, y) in ((8, 0), (1, 8), (15, 8), (3, 2), (12, 2), (3, 13), (12, 13)): c.px('blade', x, y)
        c.px('gem', 8, 8); c.px('w', 5, 5); c.px('w', 6, 4)
        c.rect('leather', 7, 14, 8, 41); [c.px('k', 7, y) for y in range(17, 40, 3)]; c.rect('gold', 6, 14, 9, 15); c.rect('gold', 6, 40, 9, 42)
    elif kind == 'scythe':
        c.poly('blade', [(8, 4), (3, 3), (0, 6), (1, 11), (3, 8), (8, 7)]); c.line('w', [(2, 5), (7, 5)])
        c.line('wood', [(9, 3), (10, 42)], 2); c.rect('gold', 8, 6, 11, 7); c.rect('leather', 9, 20, 12, 22); c.rect('gold', 9, 41, 11, 43)
    elif kind == 'flail':
        c.ell('blade', 2, 1, 10, 9); [c.px('blade', x, y) for (x, y) in ((6, 0), (1, 5), (11, 5), (6, 10))]; c.px('w', 4, 3); c.px('gem', 6, 5)
        c.line('stone', [(6, 10), (8, 14), (6, 18), (8, 22)]); c.rect('gold', 6, 22, 10, 24)
        c.rect('leather', 7, 25, 9, 41); [c.px('k', 7, y) for y in (28, 31, 34, 37)]; c.ell('gold', 6, 40, 10, 43)
    elif kind == 'trident':
        c.rect('blade', 3, 6, 13, 8); c.poly('blade', [(3, 8), (3, 1), (5, 4), (5, 8)]); c.poly('blade', [(13, 8), (13, 1), (11, 4), (11, 8)])
        c.poly('blade', [(8, 0), (10, 4), (9, 8), (7, 8), (6, 4)]); c.line('w', [(8, 2), (8, 6)])
        c.rect('leather', 7, 9, 8, 42); c.rect('gold', 6, 9, 9, 10); c.rect('gold', 6, 24, 9, 25); c.rect('gold', 6, 41, 9, 43); c.px('gem', 8, 7)
    elif kind == 'khopesh':
        c.poly('blade', [(7, 30), (7, 16), (5, 10), (2, 4), (4, 1), (9, 3), (12, 10), (11, 18), (10, 30)]); c.line('w', [(8, 28), (8, 17), (6, 10), (4, 5)])
        c.rect('gold', 4, 30, 12, 31); c.rect('leather', 7, 32, 9, 39); c.ell('gold', 6, 39, 10, 42); c.px('gem', 8, 30)
    elif kind == 'rod':
        c.line('gold', [(8, 42), (8, 10)], 2); c.ell('gold', 4, 4, 12, 12); c.ell('gem', 6, 6, 10, 10); c.px('w', 7, 7)
        c.poly('gold', [(8, 0), (9, 4), (7, 4)]); c.rect('leather', 7, 26, 9, 34); c.rect('gem', 7, 14, 9, 15)
    g = c.grid(); cells = outline(shade(g, c.tone))
    return encode(cells)

# ---------------- bosses and enemies: 32 -> 64 with scale2x, new shading, thin outline ----------------
def scale2x(g):
    H, W = len(g), len(g[0]); o = [[''] * (W * 2) for _ in range(H * 2)]
    get = lambda x, y: g[y][x] if 0 <= x < W and 0 <= y < H else ''
    for y in range(H):
        for x in range(W):
            P = g[y][x]; A, B, C, Dd = get(x, y - 1), get(x + 1, y), get(x - 1, y), get(x, y + 1)
            e0 = e1 = e2 = e3 = P
            if C == A and C != Dd and A != B: e0 = A
            if A == B and A != C and B != Dd: e1 = B
            if Dd == C and Dd != B and C != A: e2 = C
            if B == Dd and B != A and Dd != C: e3 = Dd
            o[y * 2][x * 2], o[y * 2][x * 2 + 1], o[y * 2 + 1][x * 2], o[y * 2 + 1][x * 2 + 1] = e0, e1, e2, e3
    return o
def upscale(rows):
    g = [[('' if ch in '.o' else ch) for ch in r] for r in rows]
    g2 = scale2x(g)
    global FLAT
    keep = FLAT; FLAT = {'k', 'e'}
    cells = outline(shade(g2, {}))
    FLAT = keep
    return encode(cells)

A32 = json.load(open(D + 'art32.json'))
out = {'K': {}, 'W': {}, 'B': {}, 'E': {}}
for cape in (True, False):
    rows, mp = knight(cape); out['K']['cape' if cape else 'plain'] = {'rows': rows, 'map': mp}
for kind in ('sword', 'great', 'trowel', 'hammer', 'club', 'spear', 'staff', 'sling', 'axe', 'dagger', 'bow', 'whip', 'mace', 'scythe', 'flail', 'trident', 'khopesh', 'rod'):
    rows, mp = weapon(kind); out['W'][kind] = {'rows': rows, 'map': mp}
for grp in ('B', 'E'):
    for k, v in A32[grp].items():
        rows, mp = upscale(v['art']); out[grp][k] = {'rows': rows, 'map': mp, 'pal': v['pal']}
json.dump(out, open(D + 'art64.json', 'w'))

# ---------------- preview ----------------
def mix(h, t, f):
    a = [int(h[i:i + 2], 16) for i in (1, 3, 5)]; b = [int(t[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join('%02x' % round(a[i] + (b[i] - a[i]) * f) for i in range(3))
def ramp(base): return [mix(base, '#000000', .38), base, mix(base, '#ffffff', .28), mix(base, '#ffffff', .6)]
KR = {'steel': ['#4a5568', '#8e9ab0', '#c3cddd', '#f2f6ff'], 'tabard': ['#1c3270', '#2f57c4', '#4f7ff0', '#8fb0ff'], 'gold': ['#7a5210', '#c98a1e', '#f2c14e', '#fff0b0'],
      'cape': ['#4a0c16', '#8a1a28', '#b8283a', '#e0505e'], 'plume': ['#7a1020', '#c0283a', '#ff4d5e', '#ffb0b8'], 'leather': ['#3a220c', '#6b421a', '#9a6430', '#c8925a'],
      'shield': ['#1c3270', '#2a4aa8', '#3f66d0', '#7f9cf0'], 'k': ['#05070d'] * 4, 'w': ['#ffffff'] * 4, 'blade': ['#5a6478', '#c9d1dc', '#e8edf5', '#ffffff'],
      'gem': ['#7a1a10', '#ff5a2b', '#ffb070', '#fff0d0'], 'bone': ['#8a7a5a', '#e8dcc0', '#f6efdc', '#ffffff'], 'wood': ['#4a2a10', '#8a5a2a', '#b88050', '#e0b080'],
      'stone': ['#3a3a40', '#7a7a84', '#a8a8b0', '#e0e0e8'], 'cord': ['#5a3a1a', '#9a6a3a', '#c09060', '#e0c090']}
for a in STEEL_ALIASES: KR[a] = KR['steel']
KR['cross'] = KR['gold']
def palK(mp):
    p = {'o': '#0b0d14', 'e': '#5df2ff'}
    for ch, (m, t) in mp.items(): p[ch] = KR[m][int(t)]
    return p
def palB(mp, base):
    p = {'o': '#0b0d14', 'e': base.get('e', '#fff')}
    for ch, (m, t) in mp.items(): p[ch] = base[m] if m in ('k',) else ramp(base[m])[int(t)]
    return p
def draw(rows, pal, sc=3):
    im = Image.new('RGBA', (len(rows[0]) * sc, len(rows) * sc), (40, 44, 70, 255))
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch != '.' and ch in pal:
                c = pal[ch]; col = tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
                im.paste(col, (x * sc, y * sc, x * sc + sc, y * sc + sc))
    return im
ims = [draw(out['K']['cape']['rows'], palK(out['K']['cape']['map']))]
ims += [draw(v['rows'], palK(v['map'])) for v in out['W'].values()]
ims += [draw(v['rows'], palB(v['map'], v['pal'])) for v in list(out['B'].values()) + list(out['E'].values())]
sh = Image.new('RGBA', (8 * 200, 3 * 200), (0, 0, 0, 255))
x = y = 0
for i, im in enumerate(ims):
    sh.paste(im, ((i % 8) * 200, (i // 8) * 200))
sh.save(D + 't/art64_preview.png'); print('ok', len(ims), 'chars K', len(out['K']['cape']['map']))
