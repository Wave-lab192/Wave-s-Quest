"""Turn Wave's painted art sheets (tools/hd_src/*.jpg) into crisp pixel sprites for the game.

Output: js/art_hd.js with window.WQ_HD. Sprites are stored the same way as js/art.js
(rows of characters + a palette), so they draw instantly with no image loading.
World backdrops are stored as small PNG data URLs.

Steps per sprite: cut the cell from the sheet, remove the dark background, shrink to
game size, snap to a small palette, and add a 1px dark outline.

Run:  python3 tools/import_art.py      (needs Pillow, numpy, scipy)
"""
import base64, difflib, io, json, os, re
import numpy as np
from PIL import Image, ImageEnhance
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'hd_src')
OUT = os.path.join(HERE, '..', 'js', 'art_hd.js')
PREVIEW = os.path.join(HERE, 'out', 'hd_preview')
OUTLINE = '#0b0d14'
# palette characters: skip '.', and 'o' (outline) and 'e' (the game makes 'e' pixels glow as eyes)
CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789abcdfghijklmnpqrstuvwxyz!#$%&*+-/:;<=>?@^_~'


def load(name):
    return np.asarray(Image.open(os.path.join(SRC, name + '.jpg')).convert('RGB')).astype(np.int32)


def cut(img, box, tol=48):
    """Return an RGBA crop of one cell with the background removed."""
    x0, y0, x1, y1 = box
    c = img[y0:y1, x0:x1]
    border = np.concatenate([c[:4].reshape(-1, 3), c[-4:].reshape(-1, 3), c[:, :4].reshape(-1, 3), c[:, -4:].reshape(-1, 3)])
    bg = np.median(border, axis=0)
    near = np.abs(c - bg).sum(2) < tol
    lab, n = ndimage.label(near)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bgmask = np.isin(lab, list(edge))
    # big background-colored holes inside a figure (between an arm and a spear, say) are background too
    tight = np.abs(c - bg).sum(2) < tol * 0.55
    tl, tn = ndimage.label(tight)
    if tn:
        ts = ndimage.sum(tight, tl, range(1, tn + 1))
        bgmask |= np.isin(tl, [i + 1 for i, v in enumerate(ts) if v >= 900])
    fg = ~bgmask
    # drop specks
    flab, fn = ndimage.label(fg)
    if fn:
        sizes = ndimage.sum(fg, flab, range(1, fn + 1))
        big = int(np.argmax(sizes)) + 1
        edge_l = set(np.unique(np.concatenate([flab[0], flab[-1], flab[:, 0], flab[:, -1]]))) - {0}
        # keep the main figure plus real pieces of it; drop specks and background smudges at the cell edge
        fg = np.isin(flab, [i + 1 for i, v in enumerate(sizes) if (i + 1 == big) or (v >= max(150, sizes.max() * 0.015) and (i + 1) not in edge_l)])
    ys, xs = np.where(fg)
    if not len(ys):
        raise SystemExit('empty cell %r' % (box,))
    a, b, cc, d = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    rgba = np.zeros((b - a, d - cc, 4), np.uint8)
    rgba[..., :3] = c[a:b, cc:d]
    rgba[..., 3] = fg[a:b, cc:d] * 255
    return rgba


def shrink(rgba, w, h, bottom=True, sat=1.18, con=1.08):
    """Fit into w x h (1px kept for the outline), premultiplied so edges don't go dark."""
    H, W = rgba.shape[:2]
    s = min((w - 2) / W, (h - 2) / H)
    nw, nh = max(1, round(W * s)), max(1, round(H * s))
    al = rgba[..., 3:4].astype(np.float32) / 255
    pm = (rgba[..., :3].astype(np.float32) * al)
    pm_i = Image.fromarray(np.clip(pm, 0, 255).astype(np.uint8)).resize((nw, nh), Image.LANCZOS)
    al_i = Image.fromarray((al[..., 0] * 255).astype(np.uint8)).resize((nw, nh), Image.BOX)
    pa = np.asarray(pm_i).astype(np.float32); aa = np.asarray(al_i).astype(np.float32) / 255
    rgb = np.clip(pa / np.maximum(aa[..., None], 1e-3), 0, 255).astype(np.uint8)
    im = Image.fromarray(rgb)
    im = ImageEnhance.Color(im).enhance(sat)
    im = ImageEnhance.Contrast(im).enhance(con)
    out = np.zeros((h, w, 4), np.uint8)
    ox = (w - nw) // 2
    oy = (h - 1 - nh) if bottom else (h - nh) // 2
    out[oy:oy + nh, ox:ox + nw, :3] = np.asarray(im)
    a = aa > 0.5
    lab, n = ndimage.label(a)
    if n > 1:
        sizes = ndimage.sum(a, lab, range(1, n + 1))
        a = np.isin(lab, [i + 1 for i, v in enumerate(sizes) if v >= 4])
    out[oy:oy + nh, ox:ox + nw, 3] = a * 255
    return out


def to_rows(px, colors=28):
    """Quantize to a small palette and return (rows, pal) with a dark outline."""
    h, w = px.shape[:2]
    op = px[..., 3] > 0
    rows = [['.'] * w for _ in range(h)]
    pal = {'o': OUTLINE}
    if op.any():
        flat = px[op][:, :3].reshape(1, -1, 3)
        q = Image.fromarray(flat.astype(np.uint8)).quantize(colors=min(colors, max(2, int(op.sum()))), method=Image.MEDIANCUT, dither=Image.NONE)
        idx = np.asarray(q)[0]
        qp = q.getpalette()
        used = sorted(set(idx.tolist()))
        cmap = {}
        for k, i in enumerate(used):
            ch = CHARS[k]; cmap[i] = ch
            pal[ch] = '#%02x%02x%02x' % tuple(qp[i * 3:i * 3 + 3])
        ys, xs = np.where(op)
        for (y, x, i) in zip(ys, xs, idx):
            rows[y][x] = cmap[i]
    # outline: transparent pixels touching an opaque one
    grow = ndimage.binary_dilation(op, structure=np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]]))
    for y, x in zip(*np.where(grow & ~op)):
        rows[y][x] = 'o'
    return [''.join(r) for r in rows], pal


def sprite(img, box, w=64, h=64, colors=28, flip=False, bottom=True, rot=None, tol=48):
    rgba = cut(img, box, tol)
    if rot is not None:
        rgba = rot(rgba)
    if flip:
        rgba = rgba[:, ::-1]
    return to_rows(shrink(rgba, w, h, bottom), colors)


def upright(rgba):
    """Weapons are drawn blade-up. Rotate the long axis to vertical; the end that was on the right goes up."""
    a = rgba[..., 3] > 0
    ys, xs = np.where(a)
    cx, cy = xs.mean(), ys.mean()
    cov = np.cov(np.vstack([xs - cx, ys - cy]))
    vals, vecs = np.linalg.eigh(cov)
    vx, vy = vecs[:, 1]
    if vx < 0:
        vx, vy = -vx, -vy  # point toward the right-hand end
    ang = np.degrees(np.arctan2(-vy, vx))  # angle above horizontal, counterclockwise
    im = Image.fromarray(rgba).rotate(90 - ang, resample=Image.NEAREST, expand=True)
    arr = np.asarray(im)
    ys, xs = np.where(arr[..., 3] > 0)
    return arr[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def grid(rows, ncols, width=2688):
    cw = width / ncols
    return [[(int(c * cw) + 6, y0, int((c + 1) * cw) - 6, y1) for c in range(ncols)] for (y0, y1) in rows]


def png_url(rgb_img):
    buf = io.BytesIO(); rgb_img.save(buf, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()


def main():
    HD = {'knight': {}, 'foe': {}, 'boss': {}, 'wboss': [], 'weap': {}, 'relic': {}, 'scene': {}, 'icon': {}, 'armor': {}}
    # Foes face LEFT (toward the Knight). These ones were painted facing right, so they get mirrored.
    FLIP = {'archer', 'shield', 'idol', 'chariot', 'wyrm', 'fumeimp'}

    # Knight (faces right). Row 1: starter, Paladin, Engineer, Tech. Row 2: Medic, Brawler, Merchant, Armor of God.
    # Row 3: the no-set looks by level: tattered cloak (5), blue cape (10), red cape (15), royal cape (20), king (25).
    kn = load('knight'); g = grid([(20, 532), (534, 1027)], 4)
    for (r, c), key in zip([(0, 0), (0, 1), (0, 2), (0, 3), (1, 0), (1, 1), (1, 2), (1, 3)], ['base', 'F', 'C', 'M', 'K', 'B', 'T', 'aog']):
        rows, pal = sprite(kn, g[r][c], colors=30)
        HD['knight'][key] = {'rows': rows, 'pal': pal}
    for c, key in enumerate(['c5', 'c10', 'c15', 'c20', 'c25']):
        rows, pal = sprite(kn, grid([(1030, 1500)], 5)[0][c], colors=30)
        HD['knight'][key] = {'rows': rows, 'pal': pal}

    # Foes sheet: 4 rows x 6, labels cut off.
    fo = load('foes'); g = grid([(40, 340), (395, 705), (755, 1073), (1125, 1430)], 6)
    names = [['gnat', 'moth', 'locust', 'scarab', 'rat', 'frog'], ['slime', 'splinter', 'wisp', 'dustwraith', 'serpent', 'fieryserpent'],
             ['raider', 'spear', 'archer', 'shield', 'taskmaster', 'champion'], ['fumeimp', 'pharisee', 'courtserpent', 'chariot', 'golem', 'quail']]
    for r, rr in enumerate(names):
        for c, n in enumerate(rr):
            rows, pal = sprite(fo, g[r][c], flip=n in FLIP)
            HD['foe'][n] = {'rows': rows, 'pal': pal}

    # World bosses + elites sheet.
    wb = load('worldboss'); g = grid([(25, 560), (610, 1012), (1065, 1458)], 4)
    for i in range(6):
        r, c = divmod(i, 4)
        rows, pal = sprite(wb, g[r][c])
        HD['wboss'].append({'rows': rows, 'pal': pal})
    # Extra foes drawn from the elite art (my picks for foes that had no new art)
    extra = {(1, 3): 'anakim', (2, 3): 'phantom', (2, 2): 'giant', (2, 0): 'idol', (1, 2): 'legionnaire'}
    for (r, c), n in extra.items():
        rows, pal = sprite(wb, g[r][c], flip=n in FLIP)
        HD['foe'][n] = {'rows': rows, 'pal': pal}

    # Raid bosses: first six cells of the raid sheet.
    ra = load('raid'); g = grid([(0, 500), (515, 1005), (1015, 1505)], 4)
    for (r, c), n in zip([(0, 0), (0, 1), (0, 2), (0, 3), (1, 0), (1, 1)], ['gatekeeper', 'wyrm', 'leviathan', 'hydra', 'mimic', 'void']):
        rows, pal = sprite(ra, g[r][c], colors=32, flip=n in FLIP)
        HD['boss'][n] = {'rows': rows, 'pal': pal}
    # the raid hydra doubles as the Hydra of Too Many Tabs foe
    HD['foe']['hydra'] = HD['boss']['hydra']

    # Weapons: 9 shapes x 6 rarities, turned blade-up to 16 x 44.
    we = load('weapons')
    wrows = [(0, 195), (195, 340), (340, 480), (480, 667), (667, 830), (830, 1020), (1020, 1205), (1205, 1335), (1335, 1512)]
    wnames = ['sword', 'spear', 'bow', 'hammer', 'staff', 'scythe', 'flail', 'khopesh', 'trowel']
    tiers = ['common', 'uncommon', 'rare', 'epic', 'legend', 'mythic']
    g = grid(wrows, 6)
    for r, n in enumerate(wnames):
        HD['weap'][n] = {}
        for c, t in enumerate(tiers):
            rows, pal = sprite(we, g[r][c], w=16, h=44, colors=14, rot=upright, bottom=False, tol=40)
            HD['weap'][n][t] = {'rows': rows, 'pal': pal}

    # Weapons, sheet 2: the other 9 shapes.
    we2 = load('weapons2')
    g = grid([(0, 209), (209, 352), (352, 488), (488, 705), (705, 858), (858, 1012), (1012, 1215), (1215, 1330), (1330, 1512)], 6)
    for r, n in enumerate(['sling', 'club', 'dagger', 'whip', 'great', 'mace', 'axe', 'rod', 'trident']):
        HD['weap'][n] = {}
        for c, t in enumerate(tiers):
            rows, pal = sprite(we2, g[r][c], w=16, h=44, colors=14, rot=upright, bottom=False, tol=40)
            HD['weap'][n][t] = {'rows': rows, 'pal': pal}
    wnames += ['sling', 'club', 'dagger', 'whip', 'great', 'mace', 'axe', 'rod', 'trident']

    # UI icons (round badges), 20 x 20
    ic = load('icons')
    # the badges sit on a 400 px pitch starting near x=340, not on an even 6-way split, so cut around each badge centre
    g = [[(140 + 400 * c, y0, 540 + 400 * c, y1) for c in range(6)] for (y0, y1) in [(60, 365), (420, 722), (770, 1074), (1120, 1428)]]
    inames = [['book', 'heart', 'cross', 'camera', 'gem', 'gear'], ['bulb', 'shield', 'sword', 'cat', 'star', 'chip'],
              ['crown', 'key', 'moon', 'tool', 'coin', 'chest'], [None, 'bolt', 'drop', 'flame', 'paw', None]]
    for r, rr in enumerate(inames):
        for c, n in enumerate(rr):
            if n:
                rows, pal = sprite(ic, g[r][c], w=20, h=20, colors=16, bottom=False)
                HD['icon'][n] = {'rows': rows, 'pal': pal}

    # Armor icons: Wave's three rarity sheets. Each has two class blocks of 5 rows (helmet, breastplate, belt,
    # boots, shield) x 6 rarities; the last sheet ends with one row of the 5 Armor of God pieces.
    ARAR = ['common', 'uncommon', 'rare', 'epic', 'legend', 'mythic']
    ASL = ['helmet', 'breastplate', 'belt', 'boots', 'shield']
    def armor_cells(img, bands, x_min=235):
        """Find each piece in a row band. Items are separated by plain background; a boot pair is two blobs, so near blobs are merged."""
        arr = np.asarray(img)[..., :3].astype(int)
        d = np.abs(arr - np.array([29, 41, 57])).sum(2) > 110; d[:, :x_min] = False
        out = []
        for (y0, y1) in bands:
            lab, n = ndimage.label(ndimage.binary_dilation(d[y0:y1], iterations=6))
            objs = sorted([(sl[1].start, sl[1].stop) for i, sl in enumerate(ndimage.find_objects(lab)) if (lab[sl] == i + 1).sum() > 1500])
            merged = []
            for a, b in objs:
                if merged and a - merged[-1][1] < 40 and b - merged[-1][0] < 270: merged[-1] = (merged[-1][0], b)
                else: merged.append((a, b))
            out.append([(max(0, a - 16), y0 - 8, b + 16, y1 + 8) for a, b in merged])
        return out
    for nm, blocks, bands in [('armor_fb', ['F', 'B'], [(221, 420), (420, 635), (650, 747), (770, 955), (962, 1191), (1318, 1511), (1515, 1716), (1737, 1836), (1857, 2033), (2048, 2262)]),
                              ('armor_mc', ['M', 'C'], [(231, 393), (422, 612), (650, 741), (770, 953), (977, 1174), (1310, 1476), (1505, 1696), (1732, 1827), (1861, 2035), (2064, 2256)]),
                              ('armor_kt', ['K', 'T', 'aog'], [(227, 382), (395, 552), (575, 668), (688, 839), (849, 1031), (1103, 1278), (1290, 1450), (1468, 1590), (1602, 1743), (1756, 1935), (2016, 2201)])]:
        img = load(nm); cells = armor_cells(img, bands)
        for bi, cls in enumerate(blocks):
            if cls == 'aog':
                for c, sl in enumerate(ASL):
                    rows, pal = sprite(img, cells[10][c], w=28, h=28, colors=24, bottom=False)
                    HD['armor'][sl + ':aog'] = {'rows': rows, 'pal': pal}
                continue
            for r, sl in enumerate(ASL):
                row = cells[bi * 5 + r]
                assert len(row) == 6, (nm, cls, sl, len(row))
                for c, rar in enumerate(ARAR):
                    rows, pal = sprite(img, row[c], w=28, h=28, colors=24, bottom=False)
                    HD['armor'][sl + ':' + cls + ':' + rar] = {'rows': rows, 'pal': pal}

    # Relics: the three new labeled sheets first, then the first sheet for anything left.
    src0 = open(os.path.join(HERE, '..', 'js', 'game.js'), encoding='utf8').read()
    rel0 = {m[2]: m[0] for m in re.findall(r"\['(r\d+|tr\d+)', (['\"])(.+?)\2", src0)}
    keys0 = list(rel0.keys())
    def relic_sheet(name, cells_labels):
        img = load(name)
        for box, lab in cells_labels:
            best = difflib.get_close_matches(lab, keys0, n=1, cutoff=0.6)
            if not best:
                print('no relic for', lab); continue
            rid = rel0[best[0]]
            if rid in HD['relic']:
                continue
            rows, pal = sprite(img, box, w=24, h=24, colors=16, bottom=False)
            HD['relic'][rid] = {'rows': rows, 'pal': pal}
    def cells(rows_y, ncols, labels, x0=0, x1=2688):
        out = []
        for (y0, y1), labs in zip(rows_y, labels):
            n = ncols if len(labs) == ncols else len(labs)
            cw = (x1 - x0) / ncols if len(labs) == ncols else 425
            start = x0 if len(labs) == ncols else 283
            for c, lab in enumerate(labs):
                out.append(((int(start + c * cw) + 6, y0, int(start + (c + 1) * cw) - 6, y1), lab))
        return out
    relic_sheet('relics_a', cells([(40, 345), (400, 712), (770, 1080), (1135, 1440)], 5, [
        ['Rookie Cat Food Scoop', 'Chalk Stub of Truth', 'Wobbly Breadboard', 'Hydration Flask', 'Dog-Eared Page'],
        ['Sticky Note of Courage', 'Loose M3 Screw', 'Dawn Alarm Clock', 'Third Hand Clamp', 'Pocket Voltmeter'],
        ["Night Biker's Lantern", 'Stray Whisker Charm', 'Mug of Lukewarm Focus', 'Ohm Bracelet', 'Bookmark of Luke'],
        ['Steady Hands Gloves', 'Pixel Pull-Up Bar', 'Frequency Gem', 'Camera of Moments', "Ohm's Compass"]]))
    relic_sheet('relics_b', cells([(70, 470), (560, 955), (1060, 1440)], 6, [
        ['Verse in the Pocket', 'Pixel Dumbbell', "Tutor's Whiteboard Marker", 'Pouch of First Earnings', "Stray Whisperer's Cloak", 'Blueprint of the Bench'],
        ['Camera of the First Upload', 'Oath of the Early Riser', 'Sword of One-Shot Kills', 'Lantern of the Night Rounds', 'Mantle of the Maker', "Gatekeeper's Halo"],
        ['Wyrm-Scale Cloak', 'Leviathan Core', "Hydra's Third Fang", 'Gilded Mimic Crown', "Void Architect's Sigil"]]))
    relic_sheet('relics_c', cells([(40, 390), (440, 752), (800, 1100), (1150, 1445)], 5, [
        ['Gospel Torch', 'Workshop Key', 'Cable Rebuild Gauntlet', 'The Tiny Prototype', "Teacher's Golden Chalk"],
        ['Crown of the Consistent', 'Heart of the Good Samaritan', 'The One-Shot Soldering Iron', 'Lantern of the Light', 'Spare Jumper Wire'],
        ['Crumpled Sticky Pad', 'Cold Glass of Water', 'Tiny Level Vial', 'Cat Treat Pouch', 'Sunrise Pixel'],
        ['Mismatched Sock of Luck', 'Pocket Notebook', 'Midnight Bike Bell', 'Soldering Fume Fan', 'Oscilloscope Eye']]))

    # Relics: match the labels on Wave's sheet to relic names in game.js.
    src = open(os.path.join(HERE, '..', 'js', 'game.js'), encoding='utf8').read()
    rel = {m[2]: m[0] for m in re.findall(r"\['(r\d+|tr\d+)', (['\"])(.+?)\2", src)}
    labels = [['Dawn Alarm Clock', 'Hydration Flask', 'Sunrise Pixel', 'Cold Glass of Water', 'Mismatched Sock of Luck', "Night Biker's Lantern"],
              ['Bookmark of Luke', 'Verse in the Pocket', 'Gospel Torch', 'Lantern of the Light', "Gatekeeper's Halo", 'Sword of One-Shot Kills'],
              ['Chalk Stub of Truth', 'Sticky Note of Courage', 'Dog-Eared Page', 'Crumpled Sticky Pad', 'Pocket Notebook', "Teacher's Golden Chalk"],
              ['Pixel Pull-Up Bar', 'Pixel Dumbbell', 'Oath of the Early Riser', 'Crown of the Consistent', 'Heart of the Good Samaritan', "Stray Whisperer's Cloak"],
              ['Soldering Fume Fan', 'Wobbly Breadboard', 'Loose M3 Screw', 'Third Hand Clamp', 'Pocket Voltmeter', 'Oscilloscope Eye'],
              ['Pouch of First Earnings', 'Workshop Key', 'Tiny Prototype', 'Blueprint of the Bench', 'Mantle of the Maker', 'Lantern of the Night Rounds']]
    rl = load('relics'); g = grid([(30, 232), (272, 476), (514, 718), (756, 960), (998, 1202), (1240, 1446)], 6)
    keys = list(rel.keys())
    for r, rr in enumerate(labels):
        for c, lab in enumerate(rr):
            best = difflib.get_close_matches(lab, keys, n=1, cutoff=0.6)
            if not best:
                print('no relic for', lab); continue
            if rel[best[0]] in HD['relic']:
                continue
            rows, pal = sprite(rl, g[r][c], w=24, h=24, colors=16, bottom=False)
            if rel[best[0]] not in HD['relic']:
                HD['relic'][rel[best[0]]] = {'rows': rows, 'pal': pal}

    # Backdrops: 320 x 128, snapped to a small palette for the pixel look.
    bd = load('backdrops')
    cols = [(50, 671), (705, 1327), (1360, 1983), (2016, 2637)]
    rws = [(104, 457), (572, 927), (1041, 1396)]
    for i in range(6):
        r, half = divmod(i, 2)
        for m, col in zip(['day', 'night'], cols[half * 2:half * 2 + 2]):
            x0, x1 = col[0] + 4, col[1] - 4; y0, y1 = rws[r][0] + 4, rws[r][1] - 4
            cw = x1 - x0; ch = cw * 128 / 320
            yb = y1 - (y1 - y0 - ch) * 0.35  # keep more of the ground than the sky
            crop = Image.fromarray(bd[int(yb - ch):int(yb), x0:x1].astype(np.uint8))
            small = crop.resize((320, 128), Image.LANCZOS)
            small = ImageEnhance.Color(small).enhance(1.1)
            small = small.quantize(colors=48, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
            HD['scene']['%d:%s' % (i, m)] = png_url(small)

    with open(OUT, 'w', encoding='utf8') as f:
        f.write('/* Wave\'s Quest: HD pixel sprites made from Wave\'s painted art by tools/import_art.py. Do not hand-edit. */\n')
        f.write('window.WQ_HD = ' + json.dumps(HD, separators=(',', ':')) + ';\n')
    print('wrote', OUT, os.path.getsize(OUT) // 1024, 'KB')

    # previews for checking by eye
    os.makedirs(PREVIEW, exist_ok=True)
    def img(s, scale=4):
        rows, pal = s['rows'], s['pal']; h, w = len(rows), len(rows[0])
        a = np.zeros((h, w, 4), np.uint8)
        for y, r in enumerate(rows):
            for x, ch in enumerate(r):
                if ch != '.':
                    v = pal[ch]; a[y, x] = [int(v[1:3], 16), int(v[3:5], 16), int(v[5:7], 16), 255]
        return Image.fromarray(a).resize((w * scale, h * scale), Image.NEAREST)
    def sheet(name, items, scale=4, cols=8):
        ims = [img(s, scale) for s in items]
        cw = max(i.width for i in ims) + 8; chh = max(i.height for i in ims) + 8
        S = Image.new('RGBA', (cw * min(cols, len(ims)), chh * ((len(ims) + cols - 1) // cols)), (28, 34, 48, 255))
        for k, im in enumerate(ims):
            S.alpha_composite(im, ((k % cols) * cw + 4, (k // cols) * chh + 4))
        S.save(os.path.join(PREVIEW, name + '.png'))
    sheet('knight', list(HD['knight'].values()), 4, 8)
    sheet('foes', list(HD['foe'].values()), 3, 10)
    sheet('bosses', list(HD['boss'].values()) + HD['wboss'], 3, 6)
    sheet('weapons', [HD['weap'][n][t] for n in wnames for t in tiers], 4, 12)
    sheet('relics', list(HD['relic'].values()), 4, 12)
    sheet('icons', list(HD['icon'].values()), 4, 11)
    sheet('armor', list(HD['armor'].values()), 3, 30)
    print('relics', len(HD['relic']), 'icons', len(HD['icon']), 'weapons', len(HD['weap']), 'knight', len(HD['knight']))


if __name__ == '__main__':
    main()
