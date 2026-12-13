// Wave's bedroom, drawn in code from Wave's room photo (3/4 top-down, 16 px tiles).
// Run: node tools/room/room.js -> out/room_preview.png and out/room.json (bg + object sprites + layout)
const P = require('./pixel.js');
const fs = require('fs'), path = require('path');
const CH = require('./char.js');
const OUT = path.join(__dirname, 'out');

const hex = (c) => { const n = parseInt(c.slice(1), 16); return P.rgb(n >> 16, (n >> 8) & 255, n & 255); };
const C = new Proxy({}, { get: (_, k) => hex(COL[k]) });
const COL = {
  ol: '#241a18',
  wall: '#eadfc2', wall2: '#dccfae', wall3: '#c9b993', cap: '#b9ab8f', cap2: '#8e8270', capd: '#5d5346',
  base: '#4e2717', base2: '#6a3420',
  f1: '#8c3f22', f2: '#9d4b29', f3: '#7a361d', f4: '#a9572f', fl: '#5f2814',
  w1: '#5b3321', w2: '#6f4029', w3: '#462618', w4: '#86523a', // wardrobe wood
  c1: '#3a2420', c2: '#4d3029', c3: '#2a1916', gl: '#7d8f96', gl2: '#a9bcc2',
  d1: '#6b3420', d2: '#7d4128', d3: '#552814', knob: '#d6b04e',
  desk: '#c79d68', desk2: '#a87f4f', desk3: '#8a653c', leg: '#8c8c94', leg2: '#5e5e66',
  mon: '#18191e', scr: '#24304a', txt: '#86c98c', txt2: '#d8d6a0', spk: '#5a3a2a', spk2: '#2a1d18',
  ch: '#26262c', ch2: '#3a3a44', ch3: '#55555f',
  fan: '#8fd18a', fan2: '#5ea865', fan3: '#3f7d49', grill: '#2c3a2e',
  sheet: '#3f6fc9', sheet2: '#2f56a3', pk: '#f08cb4', yl: '#f2d34a', or: '#f0954a', wh: '#f4f1ea', bl: '#1d1d22',
  camo: '#2d8ccf', camo2: '#1a5c95', camo3: '#9ad1ef', bol: '#55545c', bol2: '#3e3d45', bol3: '#6c6b74',
  lamp: '#efeeea', lamp2: '#cfcdc6', lamp3: '#a8a69e',
  gtr: '#17171a', gtr2: '#2e2e34', neck: '#dcc9a0', neck2: '#b39e72', stk1: '#7ed08a', stk2: '#e4e4e4', stk3: '#e8b84a',
  amp: '#24242a', amp2: '#3a3a42', amp3: '#8c8064',
  bin: '#e9e9e6', bin2: '#c8c8c4', bin3: '#a3a39e',
  brm: '#3a7cc8', brm2: '#2a5c99', bris: '#c47a3a', bris2: '#9c5a26',
  hat: '#6b4a32', hat2: '#4e3321', hat3: '#8a6446', cap1: '#b08a68', cap1b: '#8a6a4e',
  win: '#fff3cf', win2: '#ffe39a', wfr: '#7a4a2c', cur: '#eaa23a', cur2: '#c9832a', cur3: '#f4c063',
  clk: '#cda44c', clk2: '#9c7a30', face: '#f5f0e0',
  frog: '#5cc94c', frog2: '#3f9a35', frog3: '#a5ec8a',
  bib: '#2c1f1a', bib2: '#46322a', gold: '#e2b84a', page: '#efe6cf',
  bag: '#3a3c48', bag2: '#2a2b34', bag3: '#555866',
  bot: '#d6eef0', bot2: '#9cc9cf', botc: '#45b05a',
  boards: '#3e3a36', boards2: '#5a5550', plank: '#a07a50',
};

// Room size in pixels. Floor runs from y = FY0 to FY1, x = FX0 to FX1.
const RW = 352, RH = 224, WALL = 48, FX0 = 8, FX1 = RW - 8, FY0 = 8 + WALL, FY1 = RH - 10;

const R = (b, x, y, w, h, c) => b.rect(x, y, x + w, y + h, c);
const px = (b, x, y, c) => b.pset(x, y, c);
function frame(b, x, y, w, h, c) { R(b, x, y, w, 1, c); R(b, x, y + h - 1, w, 1, c); R(b, x, y, 1, h, c); R(b, x + w - 1, y, 1, h, c); }

// ---------------- background: walls, floor, things fixed to the wall ----------------
function background() {
  const b = new P.Buf(RW, RH);
  // parquet floor: 8 px squares, alternating stripes (basket weave like Wave's floor)
  for (let y = FY0; y < FY1; y++) for (let x = FX0; x < FX1; x++) {
    const tx = (x - FX0) >> 4, ty = (y - FY0) >> 4, lx = (x - FX0) & 15, ly = (y - FY0) & 15;
    const vert = (tx + ty) & 1, strip = (vert ? lx : ly) >> 2, along = vert ? ly : lx;
    let c = [C.f1, C.f2, C.f1, C.f4][(strip + tx + ty * 2) % 4];
    if ((vert ? lx : ly) % 4 === 3) c = C.f3;                     // seam between strips
    if (lx === 15 || ly === 15) c = C.f3;                          // seam between blocks
    if (along === ((strip * 5 + tx * 3 + ty) % 13) + 1) c = C.f3;  // a few end joints
    px(b, x, y, c);
  }
  // soft shadow along the back wall
  for (let x = FX0; x < FX1; x++) { px(b, x, FY0, C.fl); if ((x & 1) === 0) px(b, x, FY0 + 1, C.fl); }
  // back wall face
  R(b, FX0, 8, FX1 - FX0, WALL, C.wall);
  for (let x = FX0; x < FX1; x++) for (let y = 8; y < 8 + WALL; y++) {
    const n = P.fbm ? P.fbm(x * 0.05, y * 0.08, 3) : 0.5;
    if (n > 0.7) px(b, x, y, C.wall2);
  }
  R(b, FX0, 8, FX1 - FX0, 2, C.wall3);
  R(b, FX0, 8 + WALL - 4, FX1 - FX0, 4, C.base); R(b, FX0, 8 + WALL - 4, FX1 - FX0, 1, C.base2);
  // conduit pipe and switch like the photo
  R(b, 118, 10, 2, 22, C.wall3); R(b, 114, 30, 9, 7, C.wall3); R(b, 115, 31, 7, 5, C.wh); px(b, 117, 33, C.cap2); px(b, 120, 33, C.cap2);
  // wall caps (the cut top of the walls, seen from above)
  R(b, 0, 0, RW, 8, C.cap); R(b, 0, 0, RW, 1, C.capd); R(b, 0, 7, RW, 1, C.cap2);
  R(b, 0, 0, FX0, RH, C.cap); R(b, 0, 0, 1, RH, C.capd); R(b, FX0 - 1, 8, 1, RH - 8, C.cap2);
  R(b, FX1, 0, RW - FX1, RH, C.cap); R(b, RW - 1, 0, 1, RH, C.capd); R(b, FX1, 8, 1, RH - 8, C.cap2);
  R(b, 0, FY1, RW, RH - FY1, C.cap); R(b, 0, FY1, RW, 1, C.cap2); R(b, 0, RH - 1, RW, 1, C.capd);
  // doors
  door(b, 92, 14); door(b, 276, 14, true);
  // clock
  clock(b, 178, 16);
  // window with orange curtains on the right of the back wall
  windowW(b, 304, 12);
  // hats on the wall: cap + cowboy hat (cowboy is an object, drawn separately)
  R(b, 254, 18, 1, 2, C.capd);
  R(b, 250, 20, 9, 6, C.cap1); R(b, 249, 25, 11, 2, C.cap1b); R(b, 251, 21, 3, 2, C.wh);
  return b;
}
function door(b, x, y, transom) {
  const w = 22, h = 38;
  if (transom) { R(b, x, y - 6, w, 5, C.wfr); R(b, x + 1, y - 5, w - 2, 3, C.win); for (let i = 0; i < w - 2; i += 3) px(b, x + 1 + i, y - 4, C.wfr); }
  R(b, x - 1, y - 1, w + 2, h + 1, C.d3);
  R(b, x, y, w, h, C.d1);
  for (let i = 0; i < w; i += 4) R(b, x + i, y, 1, h, C.d2);
  R(b, x + 2, y + 3, w - 4, 1, C.d3); R(b, x + 2, y + 20, w - 4, 1, C.d3);
  R(b, x + w - 5, y + 20, 2, 2, C.knob);
}
function clock(b, x, y) {
  b.blob(x, y + 6, 6.5, C.clk2); b.blob(x, y + 6, 5.6, C.clk); b.blob(x, y + 6, 4.4, C.face);
  px(b, x, y + 6, C.clk2); // hands are drawn live in the game (real time)
}
function windowW(b, x, y) {
  R(b, x, y, 34, 30, C.wfr); R(b, x + 2, y + 2, 30, 26, C.win); R(b, x + 2, y + 2, 30, 8, C.win2);
  R(b, x + 16, y + 2, 2, 26, C.wfr); R(b, x + 2, y + 14, 30, 2, C.wfr);
  R(b, x - 3, y - 2, 40, 1, C.wfr);
  // curtains
  for (const cx of [x - 2, x + 24]) {
    R(b, cx, y - 1, 12, 36, C.cur);
    for (let i = 0; i < 12; i += 3) R(b, cx + i, y - 1, 1, 36, C.cur2);
    for (let i = 1; i < 12; i += 3) R(b, cx + i, y - 1, 1, 36, C.cur3);
  }
}

// ---------------- objects: each is a sprite with its own spot ----------------
// x, y = where the sprite's top-left goes in the room. base = the y the object stands on (for drawing order).
// block = floor rectangle the character can't walk through. spot = where the character stands to use it, face = which way.
const OBJ = [];
function obj(id, x, y, w, h, base, draw, extra) { const b = new P.Buf(w, h); draw(b); OBJ.push(Object.assign({ id, x, y, w, h, base, buf: b }, extra)); }

// Glass cabinet against the left wall, Bible on top
obj('cabinet', 10, 118, 34, 64, 182, (b) => {
  R(b, 0, 10, 34, 54, C.c3); R(b, 1, 11, 32, 52, C.c1);
  R(b, 0, 0, 34, 12, C.c2); R(b, 0, 0, 34, 1, C.ol); R(b, 0, 11, 34, 1, C.c3); // top surface
  R(b, 3, 14, 13, 34, C.gl); R(b, 18, 14, 13, 34, C.gl); R(b, 3, 14, 13, 2, C.gl2); R(b, 18, 14, 13, 2, C.gl2);
  const bk = ['#c94a4a', '#e6c14a', '#4a8ac9', '#7ac94a', '#e9e9e9', '#c97a4a'];
  for (let i = 0; i < 11; i++) R(b, 4 + i + (i > 5 ? 3 : 0), 30, 1, 8, hex(bk[i % 6]));
  for (let i = 0; i < 10; i++) R(b, 19 + i, 38, 1, 9, hex(bk[(i + 3) % 6]));
  R(b, 3, 38, 13, 1, C.c3); R(b, 18, 47, 13, 1, C.c3); R(b, 16, 20, 1, 4, C.knob); R(b, 17, 20, 1, 4, C.knob);
  R(b, 3, 51, 28, 10, C.c2); R(b, 16, 51, 1, 10, C.c3); px(b, 14, 55, C.knob); px(b, 19, 55, C.knob);
  // cap lying on top
  R(b, 4, 2, 8, 5, C.bl); R(b, 11, 4, 4, 2, C.bl); R(b, 5, 3, 3, 1, C.ch3);
}, { block: [10, 160, 34, 22], spot: [52, 168], face: 'left', name: 'Bible on the cabinet' });
obj('bible', 20, 118, 14, 9, 183, (b) => {
  R(b, 0, 2, 14, 7, C.ol); R(b, 1, 2, 12, 6, C.bib); R(b, 1, 7, 12, 1, C.page); R(b, 1, 2, 12, 1, C.bib2);
  R(b, 7, 3, 1, 4, C.gold); R(b, 6, 4, 3, 1, C.gold); // little gold cross
}, { name: 'Bible', spot: [52, 168], face: 'left', fx: 'glow' });

// Wardrobe on the back wall, frog bank on top, old boards on top
obj('wardrobe', 16, 6, 58, 66, 66, (b) => {
  R(b, 0, 10, 58, 56, C.w3); R(b, 1, 11, 56, 54, C.w1);
  for (const dx of [2, 21, 40]) { R(b, dx, 13, 17, 50, C.w2); R(b, dx, 13, 17, 1, C.w4); frame(b, dx + 2, 16, 13, 20, C.w3); frame(b, dx + 2, 39, 13, 21, C.w3); }
  R(b, 18, 36, 1, 5, C.knob); R(b, 22, 36, 1, 5, C.knob); R(b, 37, 36, 1, 5, C.knob);
  R(b, 0, 6, 58, 6, C.w3); R(b, 0, 6, 58, 1, C.w4);
  // boards and rails on top
  R(b, 2, 0, 40, 7, C.boards); R(b, 2, 0, 40, 1, C.boards2); R(b, 6, 2, 30, 1, C.plank); R(b, 4, 4, 34, 1, C.boards2);
}, { block: [16, 52, 58, 16], spot: [46, 78], face: 'up', name: 'Wardrobe' });
obj('frog', 52, 2, 10, 10, 67, (b) => {
  R(b, 1, 3, 8, 7, C.frog2); R(b, 2, 3, 6, 6, C.frog); R(b, 1, 1, 3, 3, C.frog); R(b, 6, 1, 3, 3, C.frog);
  px(b, 2, 2, C.ol); px(b, 7, 2, C.ol); R(b, 3, 4, 4, 1, C.frog3); R(b, 3, 7, 4, 1, C.frog2); px(b, 4, 6, C.frog2); px(b, 5, 6, C.frog2);
}, { name: 'Frog bank', spot: [62, 78], face: 'up', fx: 'coin' });

// Fan
obj('fan', 120, 58, 18, 32, 90, (b) => {
  b.blob(9, 8, 8.5, C.fan3); b.blob(9, 8, 7.5, C.grill); b.ring(9, 8, 6.5, 1, C.fan2); b.blob(9, 8, 2.2, C.fan);
  for (let i = 0; i < 3; i++) { const a = i * 2.09; R(b, 9 + Math.round(Math.cos(a) * 4) - 1, 8 + Math.round(Math.sin(a) * 4) - 1, 2, 2, C.fan2); }
  R(b, 8, 16, 3, 10, C.fan2); R(b, 8, 16, 1, 10, C.fan); R(b, 3, 26, 12, 5, C.fan2); R(b, 3, 26, 12, 2, C.fan); px(b, 6, 28, C.grill); px(b, 9, 28, C.grill);
}, { block: [122, 82, 14, 8], name: 'Fan' });

// Desk with monitor, speakers, ring light; chair in front
obj('desk', 146, 22, 64, 50, 70, (b) => {
  // shelf riser + monitor
  R(b, 8, 4, 8, 4, C.ch); R(b, 9, 3, 6, 2, C.wh); R(b, 11, 8, 2, 6, C.ch2); // ring light
  R(b, 18, 6, 30, 20, C.mon); R(b, 19, 7, 28, 17, C.scr);
  for (let i = 0; i < 7; i++) R(b, 21, 9 + i * 2, 6 + ((i * 7) % 15), 1, i % 3 ? C.txt : C.txt2);
  R(b, 31, 26, 4, 4, C.mon); R(b, 26, 29, 14, 2, C.mon);
  R(b, 10, 16, 7, 12, C.spk2); R(b, 11, 17, 5, 10, C.spk); b.blob(13.5, 23, 1.8, C.spk2);
  R(b, 49, 16, 7, 12, C.spk2); R(b, 50, 17, 5, 10, C.spk); b.blob(52.5, 23, 1.8, C.spk2);
  // desk top
  R(b, 0, 30, 64, 10, C.desk2); R(b, 0, 30, 64, 8, C.desk); R(b, 0, 30, 64, 1, C.desk3);
  R(b, 18, 32, 24, 3, C.ch); R(b, 44, 33, 4, 3, C.ch2); R(b, 4, 32, 6, 4, C.wh); R(b, 50, 31, 8, 4, C.bag3);
  // legs and drawer
  R(b, 1, 40, 2, 10, C.leg2); R(b, 61, 40, 2, 10, C.leg2); R(b, 6, 40, 52, 4, C.desk3); R(b, 7, 40, 50, 1, C.desk2);
}, { block: [146, 58, 64, 14], spot: [178, 86], face: 'up', name: 'Computer' });
obj('chair', 166, 62, 24, 30, 92, (b) => {
  R(b, 3, 0, 18, 14, C.ch); R(b, 4, 1, 16, 12, C.ch2);
  for (let y = 2; y < 12; y += 2) for (let x = 5; x < 19; x += 2) px(b, x, y, C.ch);
  R(b, 2, 14, 20, 6, C.ch); R(b, 3, 14, 18, 2, C.ch3); R(b, 11, 20, 2, 5, C.leg2);
  R(b, 3, 25, 18, 2, C.leg2); R(b, 2, 27, 3, 2, C.ch); R(b, 19, 27, 3, 2, C.ch); R(b, 10, 27, 4, 2, C.ch);
}, { name: 'Chair' });

// Backpack beside the desk
obj('bag', 212, 52, 14, 18, 70, (b) => {
  R(b, 1, 2, 12, 16, C.bag2); R(b, 2, 3, 10, 14, C.bag); R(b, 3, 0, 8, 3, C.bag2); R(b, 4, 1, 6, 1, C.bag3);
  R(b, 3, 10, 8, 6, C.bag2); R(b, 4, 11, 6, 4, C.bag3); R(b, 4, 6, 6, 1, C.bag3);
}, { block: [212, 64, 14, 6], spot: [219, 82], face: 'up', name: 'Bag' });

// Broom and dustpan leaning on the wall
obj('broom', 232, 22, 16, 48, 70, (b) => {
  R(b, 5, 0, 2, 34, C.brm2); R(b, 5, 0, 1, 34, C.brm);
  R(b, 1, 34, 10, 4, C.bris2); for (let i = 0; i < 12; i++) R(b, i, 37 + (i % 2), 1, 9, i % 3 ? C.bris : C.bris2);
  R(b, 10, 30, 2, 12, C.brm2); R(b, 9, 40, 7, 6, C.brm); R(b, 9, 40, 7, 1, C.brm2);
}, { block: [232, 64, 16, 6], spot: [240, 82], face: 'up', name: 'Broom and dustpan' });

// Cowboy hat on the wall
obj('hat', 260, 22, 14, 12, 60, (b) => {
  R(b, 6, 0, 1, 2, C.capd);
  R(b, 3, 3, 8, 5, C.hat); R(b, 4, 2, 6, 2, C.hat3); R(b, 3, 6, 8, 1, C.hat2);
  R(b, 0, 7, 14, 3, C.hat); R(b, 0, 9, 14, 1, C.hat2); px(b, 0, 7, C.hat2); px(b, 13, 7, C.hat2);
}, { name: 'Cowboy hat', spot: [266, 82], face: 'up', wall: true });

// Doors (drawn in the background, tappable here)
OBJ.push({ id: 'doorL', x: 92, y: 14, w: 22, h: 38, base: 52, name: 'Door', spot: [103, 66], face: 'up', wall: true });
OBJ.push({ id: 'doorR', x: 276, y: 8, w: 22, h: 44, base: 52, name: 'Door', spot: [287, 66], face: 'up', wall: true });
OBJ.push({ id: 'clock', x: 171, y: 15, w: 14, h: 14, base: 30, name: 'Clock', wall: true });
OBJ.push({ id: 'window', x: 302, y: 10, w: 40, h: 38, base: 48, name: 'Window', spot: [320, 70], face: 'up', wall: true });

// Bin near the head of the bed
obj('bin', 310, 64, 14, 18, 82, (b) => {
  R(b, 1, 3, 12, 15, C.bin3); R(b, 2, 3, 10, 14, C.bin); R(b, 2, 3, 3, 14, C.wh);
  R(b, 0, 0, 14, 4, C.bin2); R(b, 1, 0, 12, 1, C.wh); R(b, 5, 1, 4, 1, C.bin3);
}, { block: [310, 76, 14, 6], spot: [302, 86], face: 'right', name: 'Bin' });

// Bed: floor mattress along the right wall with cartoon sheet, camo + cow pillows, bolster
obj('bed', 262, 92, 80, 120, 212, (b) => {
  R(b, 0, 0, 80, 120, C.sheet2); R(b, 1, 1, 78, 117, C.sheet);
  // cartoon print: little faces in squares
  const cols = [C.pk, C.yl, C.or, C.wh];
  for (let ty = 0; ty < 8; ty++) for (let tx = 0; tx < 5; tx++) {
    const x0 = 3 + tx * 15, y0 = 30 + ty * 11; if (y0 > 108) continue;
    const c = cols[(tx + ty) % 4];
    b.blob(x0 + 6, y0 + 4, 2.4, c); px(b, x0 + 5, y0 + 4, C.bl); px(b, x0 + 7, y0 + 4, C.bl); px(b, x0 + 6, y0 + 6, C.or);
  }
  R(b, 0, 118, 80, 2, C.sheet2);
  // camo pillow
  R(b, 6, 4, 26, 18, C.camo2); R(b, 7, 5, 24, 16, C.camo);
  for (let i = 0; i < 9; i++) { const xx = 8 + ((i * 11) % 21), yy = 6 + ((i * 7) % 13); R(b, xx, yy, 3, 2, i % 2 ? C.camo2 : C.camo3); }
  // cow pillow
  R(b, 36, 4, 22, 18, C.lamp3); R(b, 37, 5, 20, 16, C.wh);
  R(b, 39, 7, 4, 3, C.bl); R(b, 49, 12, 5, 4, C.bl); R(b, 41, 15, 3, 3, C.bl); R(b, 52, 6, 2, 2, C.bl);
  // bolster along the wall
  R(b, 62, 24, 14, 70, C.bol2); R(b, 63, 25, 12, 68, C.bol); R(b, 64, 26, 3, 66, C.bol3); R(b, 66, 92, 6, 3, C.wh);
  // pink baby blanket near the foot
  R(b, 20, 88, 34, 20, C.pk); R(b, 22, 90, 14, 8, C.yl); R(b, 38, 98, 12, 8, C.or); b.blob(28, 100, 3, C.or);
}, { block: [262, 92, 80, 120], spot: [252, 150], face: 'right', name: 'Bed', floor: true });

// Floor lamp next to the bed
obj('lamp', 230, 108, 30, 100, 204, (b) => {
  b.blob(14, 9, 12, C.lamp3, 1, 0, 0.6); b.blob(14, 8, 11, C.lamp, 1, 0, 0.55); b.blob(14, 6, 7, C.wh, 1, 0, 0.45);
  R(b, 13, 14, 2, 80, C.lamp2); R(b, 13, 14, 1, 80, C.lamp);
  R(b, 15, 52, 12, 1, C.lamp2); b.blob(25, 54, 3, C.lamp, 1, 0, 0.7);
  b.blob(14, 95, 8, C.lamp3, 1, 0, 0.45); b.blob(14, 94, 7, C.lamp, 1, 0, 0.4);
}, { block: [236, 198, 18, 8], spot: [226, 196], face: 'right', name: 'Lamp' });

// Guitar on its stand and the amp
obj('amp', 178, 152, 22, 20, 172, (b) => {
  R(b, 0, 2, 22, 18, C.amp); R(b, 0, 2, 22, 1, C.amp2); R(b, 2, 4, 18, 12, C.amp2);
  for (let y = 5; y < 15; y += 2) for (let x = 3; x < 19; x += 2) px(b, x, y, C.amp);
  R(b, 8, 0, 6, 2, C.amp2); R(b, 7, 17, 8, 2, C.amp3);
}, { block: [178, 164, 22, 8], name: 'Amp' });
obj('guitar', 150, 136, 22, 62, 196, (b) => {
  R(b, 9, 0, 4, 6, C.neck2); R(b, 10, 6, 2, 30, C.neck); R(b, 10, 6, 1, 30, C.neck2);
  for (let y = 10; y < 36; y += 4) R(b, 10, y, 2, 1, C.leg);
  b.blob(11, 44, 8, C.gtr); b.blob(11, 50, 9, C.gtr); b.blob(8, 40, 4, C.gtr); R(b, 6, 46, 10, 2, C.gtr2);
  px(b, 6, 44, C.stk1); px(b, 7, 44, C.stk1); px(b, 14, 50, C.stk2); px(b, 15, 50, C.stk2); px(b, 8, 53, C.stk3); px(b, 15, 42, C.stk1);
  R(b, 4, 58, 2, 4, C.ch); R(b, 16, 58, 2, 4, C.ch); R(b, 2, 60, 18, 2, C.ch);
}, { block: [152, 190, 18, 8], spot: [162, 206], face: 'up', name: 'Guitar' });

// Water bottle on the floor
obj('bottle', 216, 182, 6, 14, 196, (b) => {
  R(b, 1, 3, 4, 11, C.bot2); R(b, 2, 3, 2, 11, C.bot); R(b, 2, 0, 2, 3, C.botc); R(b, 1, 7, 4, 2, C.botc);
}, { name: 'Water bottle', spot: [210, 202], face: 'right' });

module.exports = { RW, RH, FX0, FX1, FY0, FY1, OBJ, background, COL };

if (require.main === module) {
  const bg = background();
  const scene = new P.Buf(RW, RH); scene.sprite(bg, 0, 0);
  const me = CH.frames.down[0];
  const list = OBJ.filter((o) => o.buf).map((o) => ({ base: o.base, draw: () => scene.sprite(o.buf, o.x, o.y) }));
  list.push({ base: 120, draw: () => scene.sprite(me, 100, 120 - 28) });
  list.sort((a, b) => a.base - b.base).forEach((d) => d.draw());
  P.save(P.sheet([{ buf: scene, label: 'ROOM', scale: 3 }]), path.join(OUT, 'room_preview.png'));
  console.log('ok');
}
