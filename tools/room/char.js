// Wave's little room character (16 x 28 frames), drawn as text grids.
// Run: node tools/room/char.js  -> tools/room/out/char_preview.png (+ .gif) and out/char.json
// Pixel helpers come from Codixel (tools/room/pixel.js, MIT).
const P = require('./pixel.js');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });

// Palette measured by eye from Wave's photo: tan skin, black curls, thin glasses,
// white tee, teal-blue patterned shorts, barefoot.
const PAL = {
  o: '#241a18', // outline
  h: '#1d1a20', H: '#3b3542', // hair, hair shine
  s: '#c98f66', S: '#a46c4b', f: '#b77c57', // skin, skin shade, feet
  g: '#5e4a3c', e: '#1b1414', l: '#e3ebf0', // glasses frame, eye, lens glint
  w: '#f3f1ea', W: '#c8c8cf', // shirt, shirt shade
  b: '#2f84a3', B: '#1f5c78', y: '#c6df4a', // shorts, shade, print
  r: '#7a4a2c', R: '#a8693d', k: '#1a1a1a', K: '#5c5c66', // guitar body/wood, black, grey
  p: '#6d2f8f', // book cover
};
const hex = (c) => { const n = parseInt(c.slice(1), 16); return P.rgb(n >> 16, (n >> 8) & 255, n & 255); };

const W = 16, H = 28;
// Left half mirror helper for front/back views.
const mir = (rows) => rows.map((r) => r + r.split('').reverse().join(''));
const check = (name, rows) => rows.forEach((r, i) => { if (r.length !== W) throw new Error(name + ' row ' + i + ' is ' + r.length + ' wide: ' + r); });

// ---------- facing down (toward you) ----------
const DOWN_HEAD = mir([
  '......oo',
  '....oohh',
  '...ohhHh',
  '..ohhhhH',
  '..ohHhhh',
  '.ohhhhhh',
  '.ohhhsss',
  '.ohggggs',
  '..ogelgs',
  '..osssss',
  '...ossss',
  '....osss',
]);
const DOWN_BODY = mir([
  '....owws',
  '..owwwww',
  '.owwwwww',
  '.owwWwww',
  '.osowwww',
  '.osowwww',
  '.osowwwW',
  '..ssobbb',
  '....obyb',
  '....obbB',
  '....obbo',
  '....oss.',
  '....oss.',
  '....off.',
]);
// small fix: put a mouth on the chin row
DOWN_HEAD[10] = '...osssSSssso...';

// ---------- facing up (back) ----------
const UP_HEAD = mir([
  '......oo',
  '....oohh',
  '...ohhHh',
  '..ohhhhH',
  '..ohHhhh',
  '.ohhhhhh',
  '.ohhhhhh',
  '.ohhhhHh',
  '..ohhhhh',
  '..oshhhh',
  '...ohhhh',
  '....osss',
]);
const UP_BODY = DOWN_BODY.slice();
UP_BODY[0] = '....owwwwwwo....';

// ---------- facing right (left is mirrored in game) ----------
const RIGHT = [
  '......o.oo......',
  '....oohohhoo....',
  '...ohhhHhhhho...',
  '..ohhhhhhHhhho..',
  '..ohHhhhhhhhho..',
  '..ohhhhhhhhhhho.',
  '..ohhhhhhhsssso.',
  '..ohhhhgggggggo.',
  '..ohhhssssgelgo.',
  '...ohhsssssssso.',
  '....ohsssssSso..',
  '.....osssssso...',
  '......owwso.....',
  '.....owwwwwo....',
  '.....owwwwwwo...',
  '.....owWwwwwo...',
  '.....owswwwwo...',
  '.....owswwwwo...',
  '.....owswwwWo...',
  '.....oossbbbo...',
  '......obybbbo...',
  '......obbbbBo...',
  '......obbbbo....',
  '.......osso.....',
  '.......osso.....',
  '.......offfo....',
];
check('right', RIGHT);

const DOWN = DOWN_HEAD.concat(DOWN_BODY), UP = UP_HEAD.concat(UP_BODY);
check('down', DOWN); check('up', UP);

// Walk frames: legs are the last 3 rows. Lift one foot a pixel, bob the body.
function legs(rows, which, lift) {
  const r = rows.slice(), n = r.length;
  const L = [n - 3, n - 2, n - 1];
  if (which === 'front') {
    // lift the right-hand leg (cols 9..10) by one pixel: drop its bottom row
    const side = lift > 0 ? [9, 10, 11] : [4, 5, 6];
    const s = r[L[2]].split('');
    side.forEach((c) => { s[c] = '.'; });
    r[L[2]] = s.join('');
    const m = r[L[1]].split('');
    side.forEach((c) => { if (m[c] === 's') m[c] = 'f'; });
    r[L[1]] = m.join('');
  }
  return r;
}
function sideStep(rows, k) {
  const r = rows.slice();
  if (k === 1) { r[23] = '......oso.so....'; r[24] = '.....oso..oso...'; r[25] = '.....off...ffo..'; }
  if (k === 3) { r[23] = '.......oso......'; r[24] = '......osso......'; r[25] = '......offfo.....'; }
  r.forEach((x) => { if (x.length !== W) throw new Error('step row ' + x); });
  return r;
}

function toBuf(rows, dy = 0) {
  const b = new P.Buf(W, H);
  rows.forEach((row, y) => row.split('').forEach((ch, x) => { if (PAL[ch]) b.pset(x, y + 2 + dy, hex(PAL[ch])); }));
  return b;
}

const frames = {
  down: [toBuf(DOWN), toBuf(legs(DOWN, 'front', 1), -1), toBuf(DOWN), toBuf(legs(DOWN, 'front', -1), -1)],
  up: [toBuf(UP), toBuf(legs(UP, 'front', 1), -1), toBuf(UP), toBuf(legs(UP, 'front', -1), -1)],
  right: [toBuf(RIGHT), toBuf(sideStep(RIGHT, 1), -1), toBuf(RIGHT), toBuf(sideStep(RIGHT, 3), -1)],
};

module.exports = { PAL, W, H, DOWN, UP, RIGHT, toBuf, frames };

if (require.main === module) {
  const items = [];
  for (const d of ['down', 'right', 'up']) frames[d].forEach((f, i) => items.push({ buf: f, label: d.toUpperCase() + ' ' + i, scale: 8 }));
  P.save(P.sheet(items, { cols: 4 }), path.join(OUT, 'char_preview.png'));
  const walk = [];
  for (const d of ['down', 'right', 'up']) for (let k = 0; k < 8; k++) walk.push(frames[d][k % 4]);
  fs.writeFileSync(path.join(OUT, 'char_walk.gif'), P.gif(walk, { delay: 160, scale: 8 }));
  console.log('ok');
}
