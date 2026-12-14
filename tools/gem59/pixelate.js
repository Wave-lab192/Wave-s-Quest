// Update 59: turn Wave's Gemini paintings into game pixel art with Codixel (core/pixel.js).
// 1) python3 tools/gem59/crop.py <folder with Wave's 8 jpgs>   -> /tmp/g59/crops/*.png
// 2) python3 tools/gem59/devine.py                              -> vineyard without the painted vine
// 3) node tools/gem59/pixelate.js [path to codixel pixel.js]     -> js/art_gem.js (WQ_GEM) + /tmp/g59/sheet.png
const P = require(process.argv[2] || '/root/.claude/skills/codixel/core/pixel.js');
const fs = require('fs'), path = require('path');
const C = '/tmp/g59/crops/', BG = [30, 42, 58];
const KEYS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&*+-=?@^~:;<>[]{}|'.split('');

function hex(c) { const u = P.unpack(c); return '#' + u.map((v) => v.toString(16).padStart(2, '0')).join(''); }
function toRows(buf) {
  const pal = {}, by = new Map(), rows = [];
  for (let y = 0; y < buf.h; y++) {
    let r = '';
    for (let x = 0; x < buf.w; x++) {
      const c = buf.px[y * buf.w + x];
      if (!(c >>> 24)) { r += '.'; continue; }
      const h = hex(c);
      if (!by.has(h)) { const k = KEYS[by.size]; by.set(h, k); pal[k] = h; }
      r += by.get(h);
    }
    rows.push(r);
  }
  return { rows, pal };
}
// fit a cut-out into a w x h box (keeps its shape), standing on the bottom edge
function fit(buf, w, h, colors, opt = {}) {
  const t = P.trim ? P.trim(buf) : buf;
  const s = Math.min(w / t.w, h / t.h), tw = Math.max(1, Math.round(t.w * s)), th = Math.max(1, Math.round(t.h * s));
  const q0 = P.quantize(t, colors * 2, { dither: false });
  let small = P.resize(q0.buf, tw, th, { mode: !opt.soft, alpha: opt.alpha ?? 0.5 });
  let q = P.quantize(small, colors, { dither: false }).buf;
  if (!opt.keep) q = P.cleanup(q, { tol: 26, keepLone: true });
  const out = new P.Buf(w, h), ox = Math.floor((w - tw) / 2), oy = opt.mid ? Math.floor((h - th) / 2) : h - th;
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) out.px[(y + oy) * w + x + ox] = q.px[y * tw + x];
  return out;
}
function cut(name, tol) { return P.removeBg(P.load(C + name + '.png'), { color: BG, tol: tol || 42 }); }

const OUT = { icon: {}, cls: {}, chest: {}, ev: {}, spr: {}, foe: {}, face: {}, bp: null, bg: {} };
const sheet = [];
const add = (grp, k, buf) => { const r = toRows(buf); if (grp === 'bp') OUT.bp = r; else OUT[grp][k] = r; sheet.push({ buf, label: k.toUpperCase().slice(0, 12), scale: buf.w > 40 ? 2 : 4 }); };

for (const k of ['note', 'check', 'frog', 'clock', 'link', 'scroll', 'pray']) add('icon', k, fit(cut(k), 24, 24, 20, { mid: true }));
for (const k of ['silver', 'stone', 'gem']) add('icon', k, fit(cut(k), 20, 20, 14, { mid: true }));
for (const k of 'FBMCKT') add('cls', k, fit(cut('cls_' + k), 20, 20, 14, { mid: true }));
for (const k of ['wooden', 'silver', 'golden', 'boss', 'chain', 'level']) {
  OUT.chest[k] = {};
  for (const o of ['c', 'o']) { const b = fit(cut('ch_' + k + '_' + o, 34), 32, 30, 18); OUT.chest[k][o] = toRows(b); sheet.push({ buf: b, label: (k + o).toUpperCase(), scale: 4 }); }
}
for (const k of ['advent', 'tide', 'newyear', 'teacher', 'love', 'holy', 'songkran', 'mother', 'father']) add('ev', k, fit(cut('ev_' + k), 32, 32, 26, { mid: true }));
// mini game sprites keep the exact size of the old ones (so every game position still fits), Goliath and David at double detail
add('spr', 'SHEP', fit(cut('SHEP', 50), 14, 23, 12, { soft: true, keep: true }));
add('spr', 'SHEEP_BODY', fit(cut('SHEEP_BODY'), 14, 9, 6, { soft: true, keep: true, mid: true }));
add('spr', 'SHEEP_HEAD', fit(cut('SHEEP_HEAD'), 7, 6, 6, { soft: true, keep: true, mid: true }));
add('spr', 'DAVID', fit(cut('DAVID'), 24, 30, 14, { soft: true, keep: true }));
add('spr', 'GOL', fit(cut('GOL'), 36, 56, 16, { soft: true, keep: true }));
add('foe', 'scorpion', fit(cut('scorpion'), 60, 54, 16, { soft: true }));
for (const k of ['face_rune', 'face_silver']) add('face', k.slice(5), fit(P.load(C + k + '.png'), 32, 32, 26, { soft: true }));
add('bp', 'bp', fit(cut('bp', 36), 64, 64, 28, { mid: true, soft: true }));

// backgrounds: 320 x 240 PNGs (data URLs), like the camp
for (const [k, f] of [['sheep', 'bg_sheep'], ['vine', 'bg_vine_clean'], ['sling', 'bg_elah']]) {
  const src = P.load(C + f + '.png'), q0 = P.quantize(src, 44, { dither: false });
  const small = P.resize(q0.buf, 320, 240, { mode: true }), q = P.quantize(small, 44, { palette: q0.palette, dither: false });
  const c = P.cleanup(q.buf, { tol: 18 });
  P.save(c, '/tmp/g59/' + k + '_320.png');
  OUT.bg[k] = 'data:image/png;base64,' + P.png(c).toString('base64');
}
P.save(P.sheet(sheet, { cols: 8 }), '/tmp/g59/sheet.png');
const js = '/* Wave\'s Gemini art, pixelated with Codixel by tools/gem59/pixelate.js (update 59). Do not hand-edit. */\nwindow.WQ_GEM = ' + JSON.stringify(OUT) + ';\n';
fs.writeFileSync(path.join(__dirname, '../../js/art_gem.js'), js);
console.log('ok', (js.length / 1024).toFixed(0) + ' KB');
