// Update 53: bring the painted camp to life (Codixel, core/pixel.js).
// For each time of day this writes tools/camp/live/<mode>_base.png (the camp with the painted flame and one sheep
// removed and the new Hall of Fame + Joseph's Storehouse drawn in), <mode>_sheep.png (2 walk frames)
// and fire_s.png / fire_l.png (looping campfire frames). build_camp_art.py packs them into js/camp_art.js.
// Run: node tools/camp/alive.js <path to codixel pixel.js>
const path = require('path');
const P = require(process.argv[2] || '/root/.claude/skills/codixel/core/pixel.js');
const HERE = __dirname, OUT = path.join(HERE, 'live');
const MODES = ['day', 'dawn', 'dusk', 'night'];
const W = 320, H = 144;
const un = (c) => P.unpack(c), col = (r, g, b) => P.col([Math.round(r), Math.round(g), Math.round(b)]);
const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
const sat = (c) => { const mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]); return mx ? (mx - mn) / mx : 0; };

const day = P.load(path.join(HERE, 'camp_day.png'));

/* lighting of each mode compared to day, a per-channel line fit over the ground */
function fit(img) {
  const f = [];
  for (let ch = 0; ch < 3; ch++) {
    let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (let y = 100; y < H; y += 1) for (let x = 0; x < W; x += 2) {
      const a = un(day.get(x, y))[ch], b = un(img.get(x, y))[ch];
      n++; sx += a; sy += b; sxx += a * a; sxy += a * b;
    }
    const k = (n * sxy - sx * sy) / (n * sxx - sx * sx), c0 = (sy - k * sx) / n;
    f.push([k, c0]);
  }
  return (c) => [0, 1, 2].map((i) => Math.max(0, Math.min(255, c[i] * f[i][0] + f[i][1])));
}

/* --- the Hall of Fame: a small pillared hall with trophies glinting inside --- */
const STONE = P.hueRamp(6, { hue: 36, shift: 40, sat: 0.3, light: [0.3, 0.86] }).map(P.unpack);
const GOLD = [[150, 92, 26], [214, 150, 40], [255, 210, 80], [255, 244, 180]];
function hall(put, x0, yb) {
  const w = 27;
  const S = (i) => STONE[i];
  // steps
  for (let x = x0; x < x0 + w; x++) { put(x, yb, S(1)); put(x, yb - 1, x < x0 + 3 ? S(4) : S(3)); }
  for (let x = x0 + 1; x < x0 + w - 1; x++) put(x, yb - 2, x < x0 + 4 ? S(5) : S(4));
  // dark interior with trophies glinting
  for (let y = yb - 11; y <= yb - 3; y++) for (let x = x0 + 2; x < x0 + w - 2; x++) put(x, y, y < yb - 9 ? [52, 34, 40] : [70, 46, 46]);
  [[x0 + 5, yb - 5], [x0 + 15, yb - 6], [x0 + 20, yb - 4], [x0 + 10, yb - 4]].forEach((p, i) => {
    put(p[0], p[1], GOLD[2]); put(p[0], p[1] + 1, GOLD[1]); if (i % 2) put(p[0], p[1] - 1, GOLD[3]);
  }, 'glint');
  // columns: lit on the left, shaded on the right, with a capital and a base
  for (let c = 0; c < 5; c++) {
    const cx = x0 + 2 + c * 5 + (c === 4 ? 1 : 0);
    for (let y = yb - 10; y <= yb - 3; y++) { put(cx, y, S(5)); put(cx + 1, y, S(3)); }
    put(cx - 1, yb - 3, S(4)); put(cx + 2, yb - 3, S(2));
    put(cx - 1, yb - 11, S(5)); put(cx, yb - 11, S(5)); put(cx + 1, yb - 11, S(4)); put(cx + 2, yb - 11, S(3));
  }
  // beam with a gold band
  for (let x = x0 + 1; x < x0 + w - 1; x++) { put(x, yb - 12, GOLD[x % 3 === 0 ? 2 : 1]); put(x, yb - 13, x < x0 + 5 ? S(5) : S(4)); }
  // pediment
  for (let r = 0; r < 6; r++) {
    const a = x0 + 1 + r * 2, b = x0 + w - 2 - r * 2, y = yb - 14 - r;
    for (let x = a; x <= b; x++) put(x, y, x === a || x === a + 1 ? S(5) : x >= b - 1 ? S(2) : S(3));
  }
  put(x0 + 13, yb - 20, S(5));
  // a gold crown on the pediment
  const cx = x0 + 13, cy = yb - 16;
  put(cx - 2, cy, GOLD[1]); put(cx, cy, GOLD[2]); put(cx + 2, cy, GOLD[1]);
  for (let x = cx - 2; x <= cx + 2; x++) put(x, cy + 1, GOLD[x === cx ? 3 : 2]);
}

/* --- Joseph's Storehouse: Egyptian beehive grain silos with a sack pile --- */
const MUD = [[84, 46, 34], [120, 70, 44], [152, 94, 58], [182, 122, 78], [206, 152, 102], [226, 182, 132]];
function silo(put, cx, yb, hw, h) {
  for (let y = 0; y < h; y++) {
    const t = y / (h - 1), half = hw * Math.sqrt(Math.max(0, 1 - Math.pow(t, 2.2)));
    const r = Math.round(half);
    for (let dx = -r; dx <= r; dx++) {
      const nx = r ? dx / r : 0, v = 0.62 - nx * 0.42 + t * 0.12;
      put(cx + dx, yb - y, MUD[P.band(P.clamp(v), 6, cx + dx, yb - y, 0.25)]);
    }
  }
  put(cx, yb - h, MUD[2]); put(cx, yb - h + 1, [50, 30, 24]);
  // little hatch near the top and a door at the bottom
  put(cx - 1, yb - h + 3, [60, 36, 28]); put(cx - 1, yb - h + 4, [60, 36, 28]);
  for (let y = yb - 3; y <= yb; y++) { put(cx, y, [56, 34, 26]); put(cx + 1, y, [74, 46, 34]); }
}
function storehouse(put, x0, yb) {
  silo(put, x0 + 18, yb, 4, 10);
  silo(put, x0 + 5, yb, 4, 11);
  silo(put, x0 + 11, yb + 1, 5, 13);
  // grain sacks
  const SACK = [[150, 120, 80], [196, 166, 112], [228, 204, 150]];
  [[x0 + 21, yb], [x0 + 23, yb], [x0 + 22, yb - 2]].forEach((p) => {
    put(p[0], p[1], SACK[0]); put(p[0] + 1, p[1], SACK[1]); put(p[0], p[1] - 1, SACK[2]); put(p[0] + 1, p[1] - 1, SACK[1]);
  });
}

/* the pillar of cloud / fire is not lifted out: the game warps its columns a little each frame (campLive in game.js) */

/* --- painted flame: lift it out and leave the warm ground --- */
function flameMask(img) {
  const m = new Uint8Array(W * H);
  for (let y = 112; y <= 133; y++) for (let x = 151; x <= 169; x++) {
    const c = un(img.get(x, y));
    if ((c[0] >= 0xe0 && c[2] < 0x70 && c[1] >= 0x80) || (c[0] >= 0xe0 && c[1] >= 0xd0)) m[y * W + x] = 1;
  }
  return m;
}
function inpaintRows(img, mask, dark) {
  const out = P.crop(img, 0, 0, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!mask[y * W + x]) continue;
    let l = x, r = x;
    while (l > 0 && mask[y * W + l]) l--;
    while (r < W - 1 && mask[y * W + r]) r++;
    const a = un(img.get(l, y)), b = un(img.get(r, y)), t = (x - l) / Math.max(1, r - l);
    const c = [0, 1, 2].map((i) => a[i] * (1 - t) + b[i] * t);
    const e = y >= 127 ? [0, 1, 2].map((i) => c[i] * 0.45 + dark[i] * 0.55) : c;
    out.pset(x, y, col(e[0], e[1], e[2]));
  }
  return out;
}

/* --- the wandering sheep: cut from the day painting's standing sheep, same pixels in every mode --- */
const SH = { x: 258, y: 130, w: 16, h: 13 };
function sheepMask() {
  const m = [];
  for (let y = 0; y < SH.h; y++) for (let x = 0; x < SH.w; x++) {
    const c = un(day.get(SH.x + x, SH.y + y));
    m.push(sat(c) < 0.24 || lum(c) < 95 ? 1 : 0);
  }
  return m;
}
function sheepFrames(img, m) {
  const a = new P.Buf(SH.w, SH.h);
  for (let y = 0; y < SH.h; y++) for (let x = 0; x < SH.w; x++) if (m[y * SH.w + x]) a.pset(x, y, img.get(SH.x + x, SH.y + y));
  // step frame: legs (the last 3 rows) on the front half move back a pixel, the back half forward
  const b = new P.Buf(SH.w, SH.h);
  for (let y = 0; y < SH.h; y++) for (let x = 0; x < SH.w; x++) {
    const v = a.get(x, y); if (!(v >>> 24)) continue;
    if (y >= SH.h - 3) { const nx = x < SH.w / 2 ? x + 1 : x - 1; b.pset(nx, y, v); } else b.pset(x, y + (y < SH.h - 3 ? 0 : 0), v);
  }
  const s = new P.Buf(SH.w * 2, SH.h); s.sprite ? 0 : 0;
  for (let y = 0; y < SH.h; y++) for (let x = 0; x < SH.w; x++) { s.pset(x, y, a.get(x, y)); s.pset(SH.w + x, y, b.get(x, y)); }
  return s;
}
// erase the lying sheep: blend the sand at both ends of each row and keep the grain of the sand to its left
function eraseSheep(img) {
  const out = P.crop(img, 0, 0, W, H), X0 = 205, X1 = 228;
  for (let y = 130; y <= 142; y++) {
    const a = un(img.get(X0, y)), b = un(img.get(X1, y)), mean = [0, 0, 0];
    for (let x = X0 + 1; x < X1; x++) { const c = un(img.get(x - 24, y)); for (let i = 0; i < 3; i++) mean[i] += c[i] / (X1 - X0 - 1); }
    for (let x = X0 + 1; x < X1; x++) {
      const t = (x - X0) / (X1 - X0), g = un(img.get(x - 24, y));
      const c = [0, 1, 2].map((i) => a[i] * (1 - t) + b[i] * t + (g[i] - mean[i]) * 0.7);
      out.pset(x, y, col(c[0], c[1], c[2]));
    }
  }
  return out;
}

const mask = sheepMask();
for (const k of MODES) {
  let img = P.load(path.join(HERE, 'camp_' + k + '.png'));
  const tf = k === 'day' ? (c) => c : fit(img), dk = k === 'night' || k === 'dusk';
  img = inpaintRows(img, flameMask(img), dk ? [120, 40, 20] : [150, 70, 30]);
  P.save(sheepFrames(P.load(path.join(HERE, 'camp_' + k + '.png')), mask), path.join(OUT, k + '_sheep.png'));
  img = eraseSheep(img);
  const put = (x, y, c) => {
    const t = tf(c), glow = dk && GOLD.indexOf(c) >= 0;
    img.pset(x, y, glow ? col(c[0], c[1] * 0.92, c[2] * 0.8) : col(t[0], t[1], t[2]));
  };
  hall(put, 52, 111);
  storehouse(put, 238, 111);
  P.save(img, path.join(OUT, k + '_base.png'));
}

/* --- campfire frames (small for day/dawn, tall for dusk/night) --- */
function fireSheet(file, opt, n) {
  const fw = 24, fh = 28, f = new P.Flame(opt), frames = [];
  for (let i = 0; i < n; i++) {
    const b = new P.Buf(fw, fh);
    f.draw(b, fw / 2, fh - 3, i / 12);
    frames.push(b);
  }
  const s = new P.Buf(fw * n, fh);
  frames.forEach((b, i) => { for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) { const v = b.get(x, y); if (v >>> 24) s.pset(i * fw + x, y, v); } });
  P.save(s, path.join(OUT, file));
  return frames;
}
const FIRE = [[120, 30, 14], [196, 60, 20], [234, 120, 36], [252, 182, 64], [255, 226, 130], [255, 250, 220]];
const fs = fireSheet('fire_s.png', { height: 12, width: 5, speed: 2.6, rough: 1.1, swayAmp: 2.5, sway: 1.4, bits: 0.25, cols: FIRE, seed: 4 }, 24);
const fl = fireSheet('fire_l.png', { height: 17, width: 7, speed: 2.6, rough: 1.2, swayAmp: 3.5, sway: 1.4, bits: 0.35, cols: FIRE, seed: 7 }, 24);
P.save(P.sheet([{ buf: P.crop(P.load(path.join(OUT, 'day_base.png')), 0, 0, W, H), label: 'day' }, { buf: P.load(path.join(OUT, 'night_base.png')), label: 'night' }].concat(fl.slice(0, 8).map((b, i) => ({ buf: b, label: '' + i }))), { scale: 3, cols: 2 }), '/tmp/alive/preview.png');
console.log('ok');
