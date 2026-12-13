// Build js/home_art.js (WQ_ROOM) from the 3D room (room3d.js) and the character (char.js).
// Run from the repo root: node tools/room/build.js
// Update 44: the room is a little 3D model in centimetres. Walking, spots and blockers are floor
// points in cm (x across, z from the back wall toward you); the game projects them with the same camera.
const P = require('./pixel.js');
const fs = require('fs'), path = require('path');
const R3 = require('./room3d.js'), CH = require('./char.js');

const url = (buf) => 'data:image/png;base64,' + Buffer.from(P.png(buf)).toString('base64');
const order = ['down', 'up', 'right'];
const frames = [];
order.forEach((d) => CH.framesHD[d].forEach((f) => frames.push(f))); // update 45: HD frames, 2x
const sheet = P.pack(frames, { cols: 4 });

require('./scenes3d.js');
const BW = 0.4;
// make one scene: sprites with their use spots, tap areas on the walls, and marks the game needs
function scene(id, USE, walls, marks) {
  const r = R3.build(id), RX = r.RX;
  const pt = (x, y, z) => R3.proj([x, y, z]).slice(0, 2).map((v) => Math.round(v * 10) / 10);
  const rect = (pts) => { const ps = pts.map((p) => R3.proj(p)); const xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1]); const x = Math.floor(Math.min(...xs)), y = Math.floor(Math.min(...ys)); return { x, y, w: Math.ceil(Math.max(...xs)) - x, h: Math.ceil(Math.max(...ys)) - y }; };
  const out = r.objs.filter((o) => o.buf).map((o) => {
    const u = USE[o.id] || {};
    const q = { id: o.id, x: o.x, y: o.y, w: o.buf.w, h: o.buf.h, base: o.sy, name: u.name || o.id, img: url(o.buf) };
    if (o.block) q.block = [o.block[0], o.block[1], o.block[2] - o.block[0], o.block[3] - o.block[1]];
    if (u.spot) { q.spot = u.spot; q.face = u.face; }
    if (u.menu) q.menu = u.menu;
    if (o.wall) q.wall = true;
    if (u.loose) q.loose = true; // thin things (bars, frames): a tap near them counts
    return q;
  });
  walls(RX).forEach((w) => out.push(Object.assign({ id: w.id, base: 0, name: w.name, wall: true }, w.spot ? { spot: w.spot, face: w.face } : {}, rect(w.pts))));
  return { w: R3.W, h: R3.H, cm: true, floor: [0, 0, r.RX, r.RD], cam: r.cam, bg: url(R3.toBuf(r.BG)), objs: out, marks: marks(pt, rect) };
}
const box4 = (x0, x1, y0, y1, z) => [[x0, y1, z], [x1, y1, z], [x0, y0, z], [x1, y0, z]];
const sideBox = (x, z0, z1, y0, y1) => [[x, y1, z0], [x, y1, z1], [x, y0, z0], [x, y0, z1]];

// where you stand to use each thing (cm) and which way you face; names for the menus
const room = scene('room', {
  wardrobe: { spot: [84, 130], face: 'left', name: 'Wardrobe' },
  frog: { spot: [84, 168], face: 'left', name: 'Frog bank' },
  cabinet: { spot: [70, 342], face: 'left', name: 'Bible' },
  bible: { spot: [70, 342], face: 'left', name: 'Bible' },
  cap: { spot: [70, 292], face: 'left', name: 'Bible', menu: 'cabinet' },
  desk: { spot: [282, 124], face: 'up', name: 'Computer' },
  chair: { spot: [282, 124], face: 'up', name: 'Computer' },
  bag: { spot: [432, 102], face: 'up', name: 'Bag' },
  broom: { spot: [452, 48], face: 'up', name: 'Broom' },
  hat: { spot: [482, 36], face: 'right', name: 'Cowboy hat' },
  fan: { spot: [142, 180], face: 'up', name: 'Fan' },
  amp: { spot: [230, 266], face: 'up', name: 'Guitar' },
  guitar: { spot: [180, 344], face: 'up', name: 'Guitar' },
  bottle: { spot: [218, 356], face: 'right', name: 'Water bottle' },
  lamp: { spot: [250, 350], face: 'right', name: 'Lamp' },
  bin: { spot: [452, 184], face: 'right', name: 'Bin' },
  bed: { spot: [330, 300], face: 'right', name: 'Bed' },
}, (RX) => [
  { id: 'doorL', name: 'Door', spot: [108, 22], face: 'up', pts: box4(66, 150, 0, 205, BW) },
  { id: 'doorR', name: 'Door', spot: [490, 108], face: 'right', pts: sideBox(RX, 62, 150, 0, 205) },
  { id: 'clock', name: 'Clock', pts: box4(274, 308, 202, 236, BW) },
  { id: 'window', name: 'Window', spot: [334, 250], face: 'right', pts: sideBox(RX, 198, 366, 74, 232) },
], (pt, rect) => ({
  clock: pt(291, 219, BW), lampHead: pt(271, 172, 349), deskSeat: [282, 96], bedHead: [430, 258], bedFoot: [430, 354], bedX: [400, 462],
  monitor: rect([[250, 124, 16], [302, 124, 16], [250, 92, 16], [302, 92, 16]]), fanHead: pt(140, 104, 146),
  workout: [310, 236], sweep: [240, 180], fanUse: [142, 180], away: 52, entry: { doorL: [108, 30], doorR: [488, 108] },
}));

const bath = scene('bath', {
  sink: { spot: [66, 124], face: 'left', name: 'Sink' },
  toilet: { spot: [168, 200], face: 'up', name: 'Toilet' },
  basin: { spot: [112, 204], face: 'up', name: 'Basin' },
  shower: { spot: [276, 150], face: 'up', name: 'Shower' },
}, (RX) => [
  { id: 'doorB', name: 'Door', spot: [60, 30], face: 'up', pts: box4(18, 102, 0, 200, BW) },
], (pt) => ({ entry: [60, 34], showerIn: [290, 70], away: 40 }));

const balcony = scene('balcony', {
  bar: { spot: [70, 52], face: 'up', name: 'Pull-up bar', loose: true },
  weights: { spot: [100, 150], face: 'down', name: 'Weights' },
  rail: { spot: [40, 140], face: 'left', name: 'Railing' },
}, (RX) => [
  { id: 'doorBal', name: 'Door', spot: [290, 88], face: 'right', pts: sideBox(RX, 40, 130, 0, 205) },
  { id: 'view', name: 'Window', spot: [236, 40], face: 'up', pts: box4(140, 330, 70, 240, BW) },
], (pt) => ({ entry: [288, 90], workout: [180, 120], barHang: [70, 40], away: 40 }));

const porch = scene('porch', {
  bike: { spot: [200, 176], face: 'up', name: 'Bike', loose: true },
  wbar: { spot: [280, 236], face: 'up', name: 'Weighted bar' },
  rack: { spot: [318, 150], face: 'up', name: 'Laundry rack', loose: true },
  plants: { spot: [80, 250], face: 'left', name: 'Plants' },
  plants2: { spot: [470, 290], face: 'right', name: 'Plants', menu: 'plants' },
}, (RX) => [
  { id: 'doorP', name: 'Door', spot: [432, 250], face: 'up', pts: [[452, 250, BW], [512, 250, BW], [452, 44, BW], [512, 44, BW], [396, 44, 236], [470, 0, 236]] },
  { id: 'gate', name: 'Gate', spot: [520, 312], face: 'right', pts: sideBox(RX, 250, 372, 0, 172) },
], (pt) => ({ entry: [432, 250], workout: [300, 290], away: 40 }));

const data = Object.assign({}, room, {
  scenes: { bath, balcony, porch },
  char: { img: url(sheet), fw: CH.W, fh: CH.H, hd: 2, rows: order, pal: CH.PAL, cm: 168 },
});
const js = '/* Generated by tools/room/build.js from tools/room/room3d.js, scenes3d.js and char.js. Do not hand-edit. */\nwindow.WQ_ROOM = ' + JSON.stringify(data) + ';\n';
fs.writeFileSync(path.join(__dirname, '..', '..', 'js', 'home_art.js'), js);
console.log('js/home_art.js', Math.round(js.length / 1024) + ' KB');
