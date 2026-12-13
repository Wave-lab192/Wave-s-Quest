// Wave's bedroom as a little 3D diorama, rendered to stylized pixel art (update 44).
// Built in centimetres from Wave's room photo, then drawn through a camera like the photo's
// angled top-down view, with flat game colors, hand-placed details and dark pixel outlines.
// Run: node tools/room/room3d.js -> out/room3d_preview.png ; build.js uses the export.
'use strict';
const P = require('./pixel.js');
const fs = require('fs'), path = require('path');

const W = 560, H = 380;
// room size (cm): X left->right, Y up, Z back wall (0) -> front (D)
let RX = 520, RD = 400, RH = 255;
// where each piece of furniture sits, as a shift (cm) from where it was first modelled; build.js uses the same table
const POS = { desk: [80, 0], chair: [82, 4], broom: [110, 0], bag: [108, 4], fan: [44, 6], amp: [30, 50], guitar: [20, 78], bottle: [60, 62], lamp: [76, 36], bin: [136, 26], bed: [138, 62], cabinet: [0, 60], bible: [0, 60], cap: [0, 60], wardrobe: [0, 8], frog: [0, 8] };

/* ---------- camera ---------- */
const ROOM_CAM = { E: [260, 820, 1180], T: [260, 40, 205], F: 880, CY: H / 2 + 26 };
let E, T, F, CX, CY, fw, rt, up;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
// each scene has its own size and camera; setScene switches both
function setScene(dims, cam) { RX = dims[0]; RD = dims[1]; RH = dims[2]; E = cam.E; T = cam.T; F = cam.F; CX = cam.CX || W / 2; CY = cam.CY; fw = norm(sub(T, E)); rt = norm(cross(fw, [0, 1, 0])); up = cross(rt, fw); }
setScene([520, 400, 255], ROOM_CAM);
let OFF = [0, 0, 0];
function proj(p) { p = [p[0] + OFF[0], p[1], p[2] + OFF[2]]; const d = sub(p, E); const z = dot(d, fw); return [CX + F * dot(d, rt) / z, CY - F * dot(d, up) / z, z]; }
// screen scale (px per cm) at a floor point: used for the character's size
function scaleAt(X, Z) { const a = proj([X, 0, Z]), b = proj([X, 100, Z]); return (a[1] - b[1]) / 100; }

/* ---------- colors ---------- */
const hx = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const shade = (c, k) => { const v = typeof c === 'string' ? hx(c) : c; return v.map((x) => Math.max(0, Math.min(255, Math.round(k > 0 ? x + (255 - x) * k : x * (1 + k))))); };
const OL = hx('#1c1210');

/* ---------- layers ---------- */
function Layer() { this.c = new Array(W * H).fill(null); this.id = new Int32Array(W * H).fill(-1); }
Layer.prototype.set = function (x, y, col, id) { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; this.c[i] = col; this.id[i] = id; };
let nextId = 0;

// paint a planar quad a,b,c,d (3D corners in order: u along a->b, v along a->d)
// tex(u, v) gets centimetres along the edges and returns a color, or null for see-through.
function quad(L, a, b, d, tex, id) {
  const wu = Math.hypot(...sub(b, a)), wv = Math.hypot(...sub(d, a));
  const pa = proj(a), pb = proj(b), pd = proj(d);
  const nu = Math.ceil(Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) * 2.2) + 1, nv = Math.ceil(Math.hypot(pd[0] - pa[0], pd[1] - pa[1]) * 2.2) + 1;
  const du = sub(b, a), dv = sub(d, a);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const s = i / nu, t = j / nv, u = Math.min(wu - 1e-6, s * wu), v = Math.min(wv - 1e-6, t * wv);
    const col = tex(u, v, wu, wv); if (!col) continue;
    const p = [a[0] + du[0] * s + dv[0] * t, a[1] + du[1] * s + dv[1] * t, a[2] + du[2] * s + dv[2] * t];
    const q = proj(p); L.set(q[0], q[1], col, id);
  }
}
// axis box x0..x1, y0..y1, z0..z1 with textures per face {top, front, left, right, back}
function box(L, x0, y0, z0, x1, y1, z1, t, id) {
  if (id == null) id = nextId++;
  // draw far faces first: back, sides, then top and front
  if (t.back) quad(L, [x1, y1, z0], [x0, y1, z0], [x1, y0, z0], t.back, id);
  if (t.left && E[0] < x0) quad(L, [x0, y1, z0], [x0, y1, z1], [x0, y0, z0], t.left, id);
  if (t.right && E[0] > x1) quad(L, [x1, y1, z1], [x1, y1, z0], [x1, y0, z1], t.right, id);
  if (t.top) quad(L, [x0, y1, z0], [x1, y1, z0], [x0, y1, z1], t.top, id);
  if (t.front) quad(L, [x0, y1, z1], [x1, y1, z1], [x0, y0, z1], t.front, id);
  return id;
}
const flat = (c) => () => c;
// a picture standing up (faces the viewer, tilted back a little), centred at x, standing on floor point z
function stand(L, x, y0, z, w, h, tex, id, lean = 0) {
  quad(L, [x - w / 2, y0 + h, z - lean], [x + w / 2, y0 + h, z - lean], [x - w / 2, y0, z], (u, v, wu, wv) => tex(u, v * h / wv, wu, h), id);
}
// round things are built from thin horizontal slices drawn bottom to top, so the top hides the slices
// below and only the front rim shows: that is what makes pillows puffy and bins round.
// vertical round thing (bin, lamp base, bowl): radius rf(y); side(nx, y) colors the rim (nx -1 left .. 1 right); top(u, v, r) the top face
function cyl(L, cx, cz, y0, y1, rf, side, top, id) {
  for (let y = y0; y <= y1 + 1e-6; y += 0.6) {
    const r = rf(y), last = y + 0.6 > y1 + 1e-6;
    quad(L, [cx - r, y, cz - r], [cx + r, y, cz - r], [cx - r, y, cz + r], (u, v) => { const dx = (u - r) / r, dz = (v - r) / r; if (dx * dx + dz * dz > 1) return null; return last && top ? top(u, v, r) : side(dx, y, dz); }, id);
  }
}
// soft slab (mattress, pillow, folded blanket): footprint x0..x1, z0..z1, height h, round edges of radius rr
function puff(L, x0, z0, x1, z1, y0, h, tex, id, rr, sideTex) {
  rr = Math.min(rr == null ? h / 2 : rr, h / 2);
  for (let y = 0; y <= h + 1e-6; y += 0.5) {
    const e = Math.max(0, Math.min(1, Math.abs(y - h / 2) / (h / 2)));
    const ins = rr * (1 - Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (Math.abs(y - h / 2) - (h / 2 - rr))) / rr, 2))));
    const last = y + 0.5 > h + 1e-6, cr = rr + 2;
    quad(L, [x0 + ins, y0 + y, z0 + ins], [x1 - ins, y0 + y, z0 + ins], [x0 + ins, y0 + y, z1 - ins], (u, v, wu, wv) => {
      // rounded corners in the footprint
      const cx = Math.max(0, cr - u, u - (wu - cr)), cz = Math.max(0, cr - v, v - (wv - cr)); if (cx * cx + cz * cz > cr * cr) return null;
      const c = (!last && sideTex ? sideTex : tex)(u + ins, v + ins);
      if (!c) return null;
      if (last) { const edge = Math.min(u, v, wu - u, wv - v); return edge < 2 ? shade(c, -0.12) : (v < wv * 0.35 && u < wu * 0.6 ? shade(c, 0.06) : c); }
      return shade(c, -0.18 - 0.22 * (1 - y / h) - (u > wu - 3 ? 0.1 : 0));
    }, id);
  }
}
// lying round cushion along z (the bolster): axis at x = cx, radius r, from z0 to z1
function bolster(L, cx, z0, z1, y0, r, col, end, id) {
  for (let y = 0; y <= 2 * r + 1e-6; y += 0.5) {
    const w = Math.sqrt(Math.max(0, r * r - (y - r) * (y - r)));
    quad(L, [cx - w, y0 + y, z0 + 2], [cx + w, y0 + y, z0 + 2], [cx - w, y0 + y, z1 - 2], (u, v) => col((u - w) / r, y / (2 * r), v), id);
  }
  quad(L, [cx - r, y0 + 2 * r, z1], [cx + r, y0 + 2 * r, z1], [cx - r, y0, z1], (u, v) => { const d = Math.hypot(u - r, v - r) / r; return d > 1 ? null : end(d, (u - r) / r, (v - r) / r); }, id);
}
// outline: dark pixels around each object's silhouette (outside only), plus a darker edge where two objects meet
function outline(L, keepIds) {
  const out = L.c.slice();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (L.c[i]) continue;
    const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) return false; const k = yy * W + xx; return L.c[k] && (!keepIds || keepIds.has(L.id[k])); });
    if (n) out[i] = OL;
  }
  L.c = out;
}
function inner(L) { // darken pixels whose upper or left neighbour is another object id (separation lines)
  const out = L.c.slice();
  for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) {
    const i = y * W + x; if (!L.c[i]) continue;
    const a = L.id[i - W], b = L.id[i - 1];
    if ((a >= 0 && a !== L.id[i] && L.c[i - W]) || (b >= 0 && b !== L.id[i] && L.c[i - 1])) out[i] = shade(L.c[i], -0.45);
  }
  L.c = out;
}

/* ---------- textures ---------- */
const rnd = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
function parquet(u, v) {
  const B = 30, S = 6, bx = Math.floor(u / B), by = Math.floor(v / B), lx = u - bx * B, ly = v - by * B;
  const vert = (bx + by) & 1, k = Math.floor((vert ? lx : ly) / S), along = vert ? ly : lx;
  const pal = ['#8a3c20', '#9c4a28', '#7a3319', '#a8562e', '#934324'];
  let c = hx(pal[Math.floor(rnd(bx * 7 + k, by * 3 + k) * pal.length)]);
  if ((vert ? lx : ly) % S < 1 || lx < 1 || ly < 1) c = hx('#5e2612');
  if (Math.abs(along - 4 - rnd(bx, by * 9 + k) * 22) < 0.8) c = hx('#6a2c16');
  // warm light patch from the window, and darker near the walls
  const glow = Math.max(0, 1 - Math.hypot((u - 250) / 170, (v - 180) / 120));
  if (glow > 0.2 && rnd(u * 3, v * 3) < glow * 0.6) c = shade(c, 0.12);
  return c;
}
function wallTex(base, seed) {
  return (u, v) => {
    if (v > RH - 10) return hx('#5a2a18');                 // baseboard (v grows downward from the top edge)
    if (v > RH - 12) return hx('#3f1c10');
    let c = hx(base);
    const n = P.fbm(u / 60 + seed, v / 60, 3, seed);
    if (n > 0.64 && rnd(u, v) < 0.5) c = shade(c, -0.05);
    if (n > 0.72 && rnd(u * 2, v) < 0.25) c = shade(c, -0.09);
    return c;
  };
}
function wood(base, grainK = 0.12) {
  return (u, v) => { let c = hx(base); const g = Math.sin(u * 0.45 + P.noise(u / 25, v / 90) * 2.5); if (g > 0.88) c = shade(c, -grainK); else if (g < -0.93) c = shade(c, grainK * 0.6); return c; };
}
// a panelled door face (wood) with an inset frame; knobs at (kx, ky) list
function panels(base, cols, rows, knobs = [], margin = 6) {
  const w = wood(base);
  return (u, v, wu, wv) => {
    let c = w(u, v);
    const cw = wu / cols, rh = wv / rows, lu = u % cw, lv = v % rh;
    if (lu < 2.2 || lv < 2.2) c = shade(base, -0.4);
    else if (lu < margin || lv < margin || lu > cw - margin || lv > rh - margin) { if (Math.abs(lu - margin) < 2 || Math.abs(lv - margin) < 2) c = shade(base, -0.28); else if (Math.abs(lu - (cw - margin)) < 2 || Math.abs(lv - (rh - margin)) < 2) c = shade(base, 0.2); else c = shade(c, 0.06); }
    for (const [kx, ky] of knobs) if (Math.hypot(u - kx, v - ky) < 3) return hx('#e8c25a');
    return c;
  };
}

/* ---------- the scene ---------- */
function makeSprite(FG, pos) {
  return (name, base, fn, extra) => {
    extra = extra || {}; const off = (pos && pos[name]) || [0, 0];
    const L = new Layer(); OFF = [off[0], 0, off[1]]; fn(L); OFF = [0, 0, 0];
    if (extra.block) extra.block = [extra.block[0] + off[0], extra.block[1] + off[1], extra.block[2] + off[0], extra.block[3] + off[1]];
    FG.push(Object.assign({ name, base: base + off[1], L }, extra)); return L;
  };
}
function render() {
  const BG = new Layer(), FG = []; // FG: objects the character can walk behind
  const sprite = makeSprite(FG, POS);

  /* floor and walls (background) */
  quad(BG, [0, 0, 0], [RX, 0, 0], [0, 0, RD], (u, v) => parquet(u, v), 1);
  quad(BG, [0, RH, 0], [RX, RH, 0], [0, 0, 0], wallTex('#efe4c6', 1), 2);             // back wall
  quad(BG, [0, RH, RD], [0, RH, 0], [0, 0, RD], (u, v) => shade(wallTex('#e9ddbd', 2)(u, v), -0.08), 3); // left wall (u from front to back)
  quad(BG, [RX, RH, 0], [RX, RH, RD], [RX, 0, 0], (u, v) => shade(wallTex('#efe4c6', 3)(u, v), -0.02), 4);
  // wall tops (the cut, like a doll's house)
  const capC = (u, v) => (rnd(u, v) < 0.08 ? hx('#a99b80') : hx('#c4b697'));
  quad(BG, [-14, RH, -14], [RX + 14, RH, -14], [-14, RH, 0], capC, 5);
  quad(BG, [-14, RH, -14], [0, RH, -14], [-14, RH, RD], capC, 5);
  quad(BG, [RX, RH, -14], [RX + 14, RH, -14], [RX, RH, RD], capC, 5);
  quad(BG, [-14, RH, RD], [0, RH, RD], [-14, 0, RD], (u, v) => (v > RH - 2 ? hx('#5d5346') : hx('#9c8e74')), 6); // left wall end
  quad(BG, [RX, RH, RD], [RX + 14, RH, RD], [RX, 0, RD], (u, v) => (v > RH - 2 ? hx('#5d5346') : hx('#8e8270')), 6);
  // floor front edge
  quad(BG, [-14, 0, RD], [RX + 14, 0, RD], [-14, -10, RD], flat(hx('#7d7160')), 7);

  /* on the back wall */
  const BW = 0.4; // stand-off from the wall
  // left door (back wall, left corner)
  quad(BG, [66, 205, BW], [150, 205, BW], [66, 0, BW], (u, v) => (u < 4 || u > 80 || v < 4 ? hx('#4a2414') : panels('#6e3a22', 1, 1, [[72, 108]], 12)(u, v, 84, 205)), 10);
  // power pipe, switch plate
  quad(BG, [170, RH, BW], [173, RH, BW], [170, 112, BW], flat(hx('#e8e1d2')), 11);
  quad(BG, [160, 120, BW], [182, 120, BW], [160, 106, BW], (u, v) => (u < 1 || v < 1 || u > 21 || v > 13 ? hx('#9a9284') : (Math.abs(u - 7) < 2 || Math.abs(u - 15) < 2) && Math.abs(v - 7) < 3 ? hx('#7a7468') : hx('#f2eee4')), 11);
  // clock
  quad(BG, [274, 236, BW], [308, 236, BW], [274, 202, BW], (u, v) => { const r = Math.hypot(u - 17, v - 17); if (r > 17) return null; if (r > 14) return r > 15.6 ? hx('#9c7a30') : hx('#e0b84e'); if (r > 12.6) return hx('#c9a650'); const a = Math.atan2(v - 17, u - 17); if (r > 10 && Math.abs(Math.sin(a * 6)) < 0.18) return hx('#5a4a30'); return hx('#f6f0dc'); }, 12);
  // hats on hooks: cap and the cowboy hat
  quad(BG, [472, 176, BW + 1], [498, 176, BW + 1], [472, 152, BW + 1], (u, v) => { const r = Math.hypot((u - 13) / 12, (v - 12) / 10); if (v > 18 && Math.abs(u - 13) < 13 && v < 22) return hx('#6b4a32'); return r < 1 ? (v < 6 ? hx('#a58466') : hx('#8a6446')) : null; }, 13);

  /* desk corner */
  sprite('desk', 64, (L) => {
    const id = nextId++;
    const leg = { front: flat(hx('#8c8c94')), right: flat(hx('#5e5e66')), left: flat(hx('#5e5e66')) };
    [[120, 6], [270, 6], [120, 52], [270, 52]].forEach(([x, z]) => box(L, x, 0, z, x + 4, 72, z + 4, leg, id));
    box(L, 124, 20, 8, 266, 24, 54, { top: (u, v) => (rnd(u, v) < 0.25 ? hx('#3a3a44') : hx('#4a4a54')), front: flat(hx('#3a3a44')) }, id); // lower shelf with stuff
    box(L, 116, 72, 2, 276, 76, 58, { top: (u, v) => { let c = wood('#c79d68', 0.1)(u, v); if (u > 62 && u < 112 && v > 28 && v < 46) c = hx('#2b2b34'); if (u > 64 && u < 110 && v > 30 && v < 44 && (u + v) % 6 < 1) c = hx('#45454f'); if (u > 116 && u < 128 && v > 32 && v < 42) c = hx('#55555f'); if (u > 6 && u < 40 && v > 30 && v < 48) c = hx('#7a5a8e'); return c; }, front: flat(hx('#a87f4f')), right: flat(hx('#8a653c')), left: flat(hx('#8a653c')) }, id);
    // speakers
    const spk = { front: (u, v) => (Math.hypot(u - 7, v - 12) < 4.5 ? (Math.hypot(u - 7, v - 12) < 2 ? hx('#1a1310') : hx('#2a1d18')) : Math.hypot(u - 7, v - 4) < 2 ? hx('#2a1d18') : hx('#6a4430')), top: flat(hx('#7d5038')), right: flat(hx('#4a2e22')), left: flat(hx('#4a2e22')) };
    box(L, 140, 76, 14, 154, 96, 26, spk, id); box(L, 236, 76, 14, 250, 96, 26, spk, id);
    // tissue box, small figure
    box(L, 122, 76, 10, 136, 84, 22, { front: flat(hx('#d8c9b4')), top: (u, v) => (Math.abs(u - 7) < 3 && Math.abs(v - 6) < 2 ? hx('#ffffff') : hx('#e9dcc6')), right: flat(hx('#b8a890')) }, id);
    stand(L, 258, 76, 18, 8, 14, (u, v) => (Math.hypot(u - 4, v - 3) < 3.2 ? hx('#3fb6c8') : u > 1 && u < 7 && v > 5 ? hx('#f0ece4') : null), id);
    // monitor + stand, LED light
    box(L, 192, 76, 18, 200, 92, 22, { front: flat(hx('#3a3a42')), right: flat(hx('#26262c')) }, id);
    box(L, 170, 90, 12, 222, 124, 16, { front: (u, v) => { if (u < 1.8 || u > 50.2 || v < 1.8 || v > 30) return hx('#141418'); const line = Math.floor((v - 3) / 2.4); if ((v - 3) % 2.4 < 1.1 && u > 4 && u < 4 + (rnd(line, 3) * 34 + 6)) return rnd(line, 7) < 0.3 ? hx('#d8d6a0') : rnd(line, 2) < 0.5 ? hx('#86c98c') : hx('#9fb6e8'); return hx('#1f2a40'); }, top: flat(hx('#26262c')), right: flat(hx('#141418')) }, id);
    box(L, 194, 76, 6, 197, 136, 9, { front: flat(hx('#2a2a30')), right: flat(hx('#1a1a20')) }, id);
    box(L, 186, 136, 6, 206, 148, 8, { front: (u, v) => (u > 1.5 && u < 18.5 && v > 1.5 && v < 10.5 ? hx('#fff6d8') : hx('#2a2a30')), top: flat(hx('#3a3a42')) }, id);
    // subwoofer
    box(L, 282, 0, 14, 306, 30, 40, { front: (u, v) => (Math.hypot(u - 12, v - 15) < 8 ? (Math.hypot(u - 12, v - 15) < 4 ? hx('#3a3a42') : hx('#1b1b20')) : hx('#2a2a30')), top: flat(hx('#3a3a42')), right: flat(hx('#1b1b20')), left: flat(hx('#1b1b20')) }, id);
  }, { id: 'desk', obj: true, block: [116, 2, 306, 58] });

  /* broom + dustpan (leaning on the back wall) */
  sprite('broom', 30, (L) => {
    const id = nextId++;
    quad(L, [332, 150, 3], [335, 150, 3], [326, 14, 16], flat(hx('#3a7cc8')), id);
    quad(L, [318, 16, 14], [336, 16, 14], [312, 0, 20], (u, v) => (rnd(u * 2, v) < 0.3 ? hx('#9c5a26') : hx('#c47a3a')), id);
    quad(L, [338, 22, 6], [362, 22, 6], [338, 0, 16], (u, v) => (v < 3 ? hx('#2a5c99') : hx('#3a8ed8')), id);
  }, { id: 'broom', obj: true });
  /* cowboy hat on the wall by the right door */
  sprite('hat', 2, (L) => {
    stand(L, RX - 22, 150, 34, 34, 26, (u, v) => {
      // brown cowboy hat: crown with a dent, band, wide curled brim
      const brim = v > 17 && v < 24 && Math.abs(u - 17) < 17 - Math.pow((v - 20.5) / 3.5, 2) * 3 && (Math.abs(u - 17) > 9 || v > 19);
      const curl = v > 13 && v < 19 && (Math.abs(u - 2) < 2 || Math.abs(u - 32) < 2);
      if (brim || curl) return v > 21 ? hx('#4e3321') : u < 10 ? hx('#9a7454') : hx('#7a5638');
      const cr = Math.abs(u - 17) < 9 - (v < 5 ? (5 - v) * 0.8 : 0) && v > 1 && v < 20;
      if (cr) { if (v > 15 && v < 19) return hx('#3a2418'); if (Math.abs(u - 17) < 1.2 && v < 9) return hx('#5e412b'); return u < 13 ? hx('#a07a58') : u > 22 ? hx('#6b4a32') : hx('#8a6446'); }
      return null;
    }, nextId++, 4);
  }, { id: 'hat', obj: true, wall: true });

  /* right wall: door with a transom window, then the window with orange curtains */
  quad(BG, [RX - BW, 205, 62], [RX - BW, 205, 150], [RX - BW, 0, 62], (u, v) => (u < 4 || u > 84 || v < 4 ? hx('#4a2414') : panels('#6e3a22', 1, 1, [[12, 108]], 12)(u, v, 88, 205)), 20);
  quad(BG, [RX - BW, 248, 62], [RX - BW, 248, 150], [RX - BW, 208, 62], (u, v) => (u < 4 || u > 84 || v < 3 || v > 37 ? hx('#5a3420') : (Math.abs(((u + v) % 12) - 6) < 0.9 || Math.abs(((u - v + 120) % 12) - 6) < 0.9) ? hx('#c9c2b0') : hx('#fff3cf')), 21);
  quad(BG, [RX - BW, 216, 214], [RX - BW, 216, 348], [RX - BW, 96, 214], (u, v) => { if (u < 4 || u > 130 || v < 4 || v > 116) return hx('#7a4a2c'); if (Math.abs(u - 67) < 2 || Math.abs(v - 60) < 1.5) return hx('#8a5a3c'); return v < 30 ? hx('#fffbe8') : hx('#fff3cf'); }, 22);
  const curtain = (u, v) => { const f = Math.sin(u * 0.55); let c = hx('#eaa23a'); if (f > 0.55) c = hx('#f6c463'); else if (f < -0.6) c = hx('#c9832a'); if (v < 4) c = hx('#d0902e'); return c; };
  quad(BG, [RX - 3, 232, 198], [RX - 3, 232, 240], [RX - 3, 74, 198], curtain, 23);
  quad(BG, [RX - 3, 232, 322], [RX - 3, 232, 366], [RX - 3, 74, 322], curtain, 23);
  quad(BG, [RX - 2, 236, 190], [RX - 2, 236, 374], [RX - 2, 233, 190], flat(hx('#7a4a2c')), 24);

  /* wardrobe with boards and the frog on top (left wall) */
  sprite('wardrobe', 175, (L) => {
    const id = nextId++;
    box(L, 0, 0, 52, 62, 212, 176, { top: wood('#5b3321'), front: wood('#4a2a1a'), right: panels('#6f4029', 2, 2, [[57, 104], [67, 104]], 7) }, id);
    box(L, 0, 0, 52, 62, 10, 176, { right: flat(hx('#3e2014')), front: flat(hx('#3e2014')) }, id);
    // boards and frames stacked on top
    box(L, 2, 212, 60, 58, 218, 160, { top: (u, v) => (v % 18 < 1.2 ? hx('#2a2622') : hx('#3e3a36')), right: flat(hx('#2a2622')), front: flat(hx('#2a2622')) }, id);
    box(L, 6, 218, 70, 46, 224, 140, { top: wood('#a07a50'), right: flat(hx('#7a5a38')), front: flat(hx('#7a5a38')) }, id);
    box(L, 30, 224, 64, 40, 228, 150, { top: flat(hx('#5a5550')), right: flat(hx('#3e3a36')) }, id);
  }, { id: 'wardrobe', obj: true, block: [0, 52, 66, 178] });
  sprite('frog', 175, (L) => {
    stand(L, 42, 212, 166, 14, 16, (u, v) => { const body = Math.hypot((u - 7) / 7, (v - 10) / 6) < 1, eyeL = Math.hypot(u - 3.5, v - 3.5) < 2.6, eyeR = Math.hypot(u - 10.5, v - 3.5) < 2.6; if (eyeL || eyeR) return Math.hypot(u - (eyeL ? 3.5 : 10.5), v - 3.3) < 1 ? hx('#111') : hx('#a5ec8a'); if (body) return v > 12 ? hx('#3f9a35') : u < 5 ? hx('#7ee06a') : hx('#5cc94c'); return null; }, nextId++);
  }, { id: 'frog', obj: true });

  /* glass cabinet (left wall, front) with the Bible and the cap on top */
  sprite('cabinet', 300, (L) => {
    const id = nextId++;
    const books = ['#3f6fc9', '#e7c14a', '#c0392b', '#2b7a3d', '#efe6cf', '#7d4f9e', '#2bb5b5', '#f08c4a'];
    const glass = (u, v, wu, wv) => {
      const half = wu / 2, lu = u % half;
      if (lu < 2.5 || v < 3 || v > wv - 34 || u > wu - 2.5) return v > wv - 34 ? panels('#3a2420', 2, 1, [[half - 5, 14], [half + 5, 14]], 4)(u, v - (wv - 34), wu, 34) : hx('#2a1916');
      const shelf = Math.floor((v - 3) / 24), sv = (v - 3) % 24;
      if (sv > 21) return hx('#5a3a2e');
      if (Math.abs(lu - (half - 4)) < 1.5 && Math.abs(v - 50) < 3.5) return hx('#e8c25a');
      if (Math.abs(((u - v * 0.6) % 26) - 4) < 1.6) return hx('#b9ccd2');
      if (sv > 5) { const bk = Math.floor(u / 5); if (rnd(bk, shelf) < 0.8 && sv > 5 + rnd(bk, shelf + 9) * 6) { let c = hx(books[Math.floor(rnd(bk * 3, shelf) * books.length)]); if ((u % 5) < 1) c = shade(c, -0.45); return shade(c, -0.2); } }
      return hx('#4e5f68');
    };
    box(L, 0, 0, 190, 46, 108, 306, { top: wood('#3a2420'), right: glass, front: flat(hx('#2a1916')) }, id);
  }, { id: 'cabinet', obj: true, block: [0, 188, 50, 308] });
  sprite('bible', 300, (L) => {
    box(L, 14, 108, 262, 36, 113, 292, { top: (u, v) => (Math.abs(u - 11) < 1.6 && v > 5 && v < 25 || Math.abs(v - 11) < 1.6 && u > 5 && u < 17 ? hx('#e2b84a') : hx('#2c1f1a')), right: (u, v) => (v < 1 ? hx('#efe6cf') : hx('#efe6cf')), front: flat(hx('#46322a')) }, nextId++);
  }, { id: 'bible', obj: true });
  sprite('cap', 300, (L) => {
    const id = nextId++;
    box(L, 8, 108, 206, 34, 120, 228, { top: (u, v) => (Math.hypot(u - 13, v - 11) < 2 ? hx('#3a3c48') : hx('#2b2c36')), right: flat(hx('#1d1e26')), front: flat(hx('#22232c')) }, id);
    box(L, 26, 108, 210, 44, 110, 226, { top: flat(hx('#2b2c36')), right: flat(hx('#1d1e26')) }, id);
  }, { id: 'cap', obj: true });

  /* fan */
  sprite('fan', 142, (L) => {
    const id = nextId++;
    box(L, 80, 0, 126, 112, 6, 152, { top: (u, v) => (u > 22 && v > 8 && v < 18 && u < 28 ? (u % 3 < 1.5 ? hx('#eaf7e6') : hx('#3f7d49')) : hx('#8fd18a')), front: flat(hx('#5ea865')), right: flat(hx('#3f7d49')) }, id);
    box(L, 94, 6, 136, 98, 92, 140, { front: flat(hx('#8fd18a')), right: flat(hx('#5ea865')) }, id);
    stand(L, 96, 84, 140, 40, 40, (u, v) => { const r = Math.hypot(u - 20, v - 20); if (r > 20) return null; if (r > 18) return hx('#3f7d49'); if (r < 4) return hx('#8fd18a'); if (Math.abs(Math.sin(Math.atan2(v - 20, u - 20) * 3 + r * 0.08)) > 0.6 && r < 15) return hx('#b8e6b2'); if (Math.round(r) % 4 === 0) return hx('#2c3a2e'); return hx('#d9f0d4'); }, id, 6);
  }, { id: 'fan', obj: true, block: [82, 124, 114, 154] });

  /* office chair */
  sprite('chair', 110, (L) => {
    const id = nextId++;
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; const x = 200 + Math.cos(a) * 24, z = 90 + Math.sin(a) * 18; box(L, Math.min(200, x) , 2, Math.min(90, z), Math.max(200, x) + 2, 5, Math.max(90, z) + 2, { top: flat(hx('#3a3a44')), front: flat(hx('#26262c')) }, id); box(L, x - 2, 0, z - 1, x + 2, 3, z + 2, { front: flat(hx('#18181c')), top: flat(hx('#26262c')) }, id); }
    box(L, 198, 5, 88, 202, 44, 92, { front: flat(hx('#8c8c94')), right: flat(hx('#5e5e66')) }, id);
    box(L, 176, 44, 72, 224, 50, 108, { top: (u, v) => ((u + v) % 5 < 1 ? hx('#3a3a44') : hx('#2c2c34')), front: flat(hx('#1e1e24')), right: flat(hx('#18181c')), left: flat(hx('#18181c')) }, id);
    quad(L, [178, 108, 66], [222, 108, 66], [178, 52, 72], (u, v) => { if (u < 2 || u > 42 || v < 3) return hx('#1e1e24'); return (u % 4 < 1.2 || v % 4 < 1.2) ? hx('#3a3a44') : hx('#26262c'); }, id);
    box(L, 172, 62, 74, 176, 66, 100, { top: flat(hx('#3a3a44')), left: flat(hx('#26262c')), front: flat(hx('#26262c')) }, id);
    box(L, 224, 62, 74, 228, 66, 100, { top: flat(hx('#3a3a44')), right: flat(hx('#26262c')), front: flat(hx('#26262c')) }, id);
  }, { id: 'chair', obj: true, block: [172, 70, 228, 110] });

  /* guitar on its stand, amp, bottle */
  sprite('amp', 196, (L) => {
    box(L, 176, 0, 170, 224, 38, 196, { front: (u, v) => { if (u < 2.5 || u > 45.5 || v < 6 || v > 35.5) return v < 6 && v > 1.5 && u > 6 && u < 42 ? (u > 30 && u < 40 ? hx('#e8d7a0') : hx('#a89870')) : hx('#24242a'); return (u + v * 0.5) % 2.4 < 0.8 ? hx('#141418') : hx('#2e2e34'); }, top: (u, v) => (Math.abs(u - 24) < 8 && Math.abs(v - 13) < 2 ? hx('#141418') : hx('#33333a')), right: flat(hx('#1a1a20')), left: flat(hx('#1a1a20')) }, nextId++);
  }, { id: 'amp', obj: true, block: [174, 168, 226, 198] });
  sprite('guitar', 248, (L) => {
    const id = nextId++;
    // A-frame stand: two dark legs and a cradle
    box(L, 146, 0, 238, 174, 3, 242, { top: flat(hx('#2a2a30')), front: flat(hx('#18181c')) }, id);
    box(L, 158, 0, 238, 162, 3, 258, { top: flat(hx('#2a2a30')), front: flat(hx('#18181c')) }, id);
    const shape = (u, v) => {
      const lower = Math.hypot((u - 18) / 16.5, (v - 84) / 15) < 1, upper = Math.hypot((u - 18) / 13.5, (v - 62) / 12) < 1;
      const hornL = Math.hypot((u - 8.5) / 4.5, (v - 50) / 8) < 1, hornR = Math.hypot((u - 27) / 3.8, (v - 53) / 7) < 1;
      return lower || upper || hornL || hornR;
    };
    const g = (u, v, edge) => {
      if (v < 13) { const hw = 3.2 + (13 - v) * 0.12, cx = 18 + (13 - v) * 0.15; if (Math.abs(u - cx) > hw) return null; if (edge) return hx('#6e5a3a'); return Math.abs(u - cx) > hw - 1 && v % 3.2 < 1.2 ? hx('#e6e6e6') : hx('#dcc596'); }
      if (v < 50) { if (Math.abs(u - 18) > 2.4) return null; if (edge) return hx('#6e5a3a'); return v % 5 < 0.6 ? hx('#c8c8c8') : Math.abs(u - 18) < 0.4 ? hx('#9a8660') : hx('#d8c08e'); }
      if (!shape(u, v)) return null;
      if (edge) return hx('#0c0c0e');
      if (Math.hypot((u - 21) / 10, (v - 74) / 14) < 1 && u > 12) { // white pickguard with pickups and stickers
        if (Math.abs(v - 64) < 1.3 && Math.abs(u - 19) < 4.5) return hx('#22222a');
        if (Math.abs(v - 76) < 1.3 && Math.abs(u - 19) < 4.5) return hx('#22222a');
        if (Math.hypot(u - 26, v - 84) < 2.6) return hx('#e05a8a');
        return hx('#ecebe6');
      }
      if (Math.abs(v - 90) < 1.3 && Math.abs(u - 18) < 5) return hx('#b8b8bc');
      if (Math.hypot(u - 9, v - 82) < 2.6) return hx('#7ed08a');
      if (Math.hypot(u - 12, v - 94) < 2.2) return hx('#f2c04a');
      return u < 12 ? hx('#34343c') : hx('#1b1b20');
    };
    stand(L, 160, 6, 243, 36, 100, (u, v) => g(u, v, true), id, 72); // body edge (thickness)
    stand(L, 160.6, 6.6, 245, 36, 100, (u, v) => g(u, v, false), id, 72);
  }, { id: 'guitar', obj: true, block: [150, 232, 172, 250] });
  sprite('bottle', 292, (L) => {
    stand(L, 176, 0, 292, 8, 26, (u, v) => { if (v < 3) return Math.abs(u - 4) < 1.5 ? hx('#45b05a') : null; if (v < 8) return Math.abs(u - 4) < 1.5 + (v - 3) * 0.5 ? hx('#bfe3e7') : null; if (v > 12 && v < 17) return hx('#45b05a'); return u < 2.5 ? hx('#eef8f9') : u > 6 ? hx('#9cc9cf') : hx('#d6eef0'); }, nextId++);
  }, { id: 'bottle', obj: true, block: [172, 288, 180, 296] });

  /* round white bin with a lid */
  sprite('bin', 168, (L) => {
    const id = nextId++;
    const side = (nx, y) => { let c = hx('#e4e4df'); c = shade(c, nx < -0.45 ? 0.12 : nx > 0.5 ? -0.22 : 0); if (y > 30) c = shade(c, -0.08); if (y < 2) c = shade(c, -0.25); return c; };
    cyl(L, 346, 155, 0, 32, (y) => 12 + y * 0.06, side, null, id);
    cyl(L, 346, 155, 32, 36, () => 15, (nx) => shade(hx('#cfcfca'), nx > 0.5 ? -0.2 : 0), (u, v, r) => { const d = Math.hypot(u - r, v - r) / r; return d > 0.8 ? hx('#d9d9d4') : d > 0.6 ? hx('#bdbdb8') : (u < r ? hx('#f2f2ee') : hx('#e2e2dd')); }, id);
  }, { id: 'bin', obj: true, block: [332, 140, 362, 170] });

  /* the mattress on the floor: soft edges, round pillows, a real bolster */
  sprite('bed', 330, (L) => {
    const id = nextId++;
    const print = (u, v) => {
      // blue sheet with a soft grid of pastel squares, each with a little cartoon face
      const T = 22, tx = Math.floor(u / T), ty = Math.floor(v / T), lx = u - tx * T, ly = v - ty * T;
      let c = hx('#3f74cf');
      if (Math.abs(lx - 11) < 7 && Math.abs(ly - 11) < 7) {
        const fc = ['#eeb0c9', '#efd98e', '#f1c09a', '#b6d6ee'][Math.floor(rnd(tx, ty) * 4)];
        c = hx(fc);
        if ((Math.abs(lx - 8.5) < 0.9 || Math.abs(lx - 13.5) < 0.9) && Math.abs(ly - 10) < 1.1) c = hx('#2a2a33');
        else if (Math.abs(ly - 13.5) < 0.7 && Math.abs(lx - 11) < 1.8) c = hx('#d0505a');
        else if (Math.abs(lx - 11) > 6 || Math.abs(ly - 11) > 6) c = shade(fc, -0.18);
      } else if (rnd(u * 3, v * 3) < 0.05) c = hx('#6f9be0');
      // soft wrinkles
      if (Math.sin(u * 0.08 + v * 0.05 + P.noise(u / 40, v / 40) * 3) > 0.93) c = shade(c, -0.1);
      return c;
    };
    puff(L, 210, 158, 376, 330, 0, 16, print, id, 5, (u, v) => (Math.floor(u / 22) % 2 ? hx('#3a6cc2') : hx('#3f74cf')));
    // two pillows at the head (blue pattern and cow print), puffy
    const camo = (u, v) => { const n = P.fbm(u / 7, v / 7, 3, 4); return n > 0.6 ? hx('#1a4f8a') : n > 0.46 ? hx('#2d82c8') : n > 0.38 ? hx('#8cc8ec') : hx('#2468a8'); };
    puff(L, 220, 164, 270, 196, 16, 11, camo, id, 5.5);
    const cow = (u, v) => (P.fbm(u / 7, v / 7, 2, 9) > 0.6 ? hx('#22222a') : hx('#f4f1ea'));
    puff(L, 274, 164, 324, 198, 16, 12, cow, id, 6);
    // grey bolster along the wall, with its white tag at the end
    bolster(L, 354, 196, 318, 16, 14, (nx, ny, v) => { let c = hx('#55545e'); const k = nx * -0.5 + (ny - 0.5) * 0.6; c = shade(c, Math.max(-0.45, Math.min(0.25, k * 0.5))); if (Math.abs(v % 30 - 15) < 0.7) c = shade(c, -0.15); return c; }, (d, nx, ny) => (d < 0.32 ? hx('#ecebef') : d > 0.85 ? hx('#3a3940') : shade(hx('#4a4952'), -nx * 0.15)), id);
    // folded pink cartoon blanket at the foot
    const blank = (u, v) => { const lx = u % 16, ly = v % 12; let c = hx('#f29ac0'); if (Math.hypot(lx - 8, ly - 6) < 3.4) c = ['#f6d35a', '#ffffff', '#9ad16a', '#f6a35a'][Math.floor(rnd(Math.floor(u / 16), Math.floor(v / 12)) * 4)] ; return typeof c === 'string' ? hx(c) : c; };
    puff(L, 236, 282, 318, 322, 16, 8, blank, id, 4);
  }, { id: 'bed', obj: true, block: [210, 158, 378, 332] });

  /* floor lamp: round base, white pole, bowl shade with the inside showing, little reading arm */
  sprite('lamp', 312, (L) => {
    const id = nextId++;
    const white = (nx) => shade(hx('#f1f0ea'), nx < -0.4 ? 0.1 : nx > 0.45 ? -0.2 : 0);
    cyl(L, 195, 313, 0, 3, (y) => 14 - y, white, (u, v, r) => (u < r ? hx('#ffffff') : hx('#e8e7e1')), id);
    box(L, 194, 3, 312, 197, 166, 315, { front: flat(hx('#f4f3ee')), right: flat(hx('#cfcdc6')) }, id);
    cyl(L, 195, 313, 164, 182, (y) => 4 + Math.pow((y - 164) / 18, 0.7) * 17, (nx, y) => shade(white(nx), y < 170 ? -0.08 : 0), (u, v, r) => { const d = Math.hypot(u - r, v - r) / r; return d > 0.88 ? hx('#ffffff') : shade(hx('#fff4cf'), -0.1 + d * 0.1); }, id);
    // reading arm with a small cup
    quad(L, [196, 108, 313], [214, 114, 304], [196, 106, 313], flat(hx('#f4f3ee')), id);
    cyl(L, 216, 303, 106, 113, (y) => 3 + (y - 106) * 0.5, white, (u, v, r) => hx('#fff1c4'), id);
  }, { id: 'lamp', obj: true, block: [182, 300, 210, 326] });

  /* backpack by the desk */
  sprite('bag', 74, (L) => {
    stand(L, 300, 0, 72, 22, 30, (u, v) => { const r = Math.hypot((u - 11) / 11, (v - 16) / 15); if (r > 1) return null; if (v > 17 && v < 27 && Math.abs(u - 11) < 7) return v < 19 ? hx('#2a2b34') : hx('#4a4c5a'); return u < 7 ? hx('#555866') : hx('#3a3c48'); }, nextId++);
  }, { id: 'bag', obj: true, block: [288, 62, 312, 80] });

  return { BG, FG };
}

/* ---------- export ---------- */
function toBuf(L) { const b = new P.Buf(W, H); for (let i = 0; i < W * H; i++) { const c = L.c[i]; if (c) b.put(i, P.rgb(c[0], c[1], c[2])); } return b; }
function crop(L) { let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (L.c[y * W + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 < 0) return null; const b = new P.Buf(x1 - x0 + 1, y1 - y0 + 1); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = L.c[y * W + x]; if (c) b.put((y - y0) * b.w + (x - x0), P.rgb(c[0], c[1], c[2])); } return { buf: b, x: x0, y: y0 }; }

// build a scene: 'room' (Wave's bedroom) or one of the extra scenes in scenes3d.js
const EXTRA = {};
function build(id) {
  id = id || 'room';
  const sc = id === 'room' ? { dims: [520, 400, 255], cam: ROOM_CAM, draw: render } : EXTRA[id];
  setScene(sc.dims, sc.cam);
  const { BG, objs: FG } = (function () { const r = sc.draw(); return { BG: r.BG, objs: r.FG }; })();
  inner(BG);
  FG.forEach((o) => { inner(o.L); outline(o.L); });
  // objects get their screen base from the floor point they stand on (cm z -> screen y)
  const objs = FG.map((o) => { const c = crop(o.L); return Object.assign({}, o, c, { sy: Math.round(proj([RX / 2, 0, o.base])[1]) }); });
  return { BG, objs, RX, RD, RH, cam: { E, T, F, CX, CY } };
}
const api = { Layer, quad, box, stand, cyl, puff, bolster, outline, inner, hx, shade, rnd, wood, panels, wallTex, flat, parquet, makeSprite, P, BW: 0.4, newId: () => nextId++, dims: () => [RX, RD, RH] };
function addScene(id, def) { EXTRA[id] = def; }
module.exports = { W, H, RX: 520, RD: 400, POS, proj, scaleAt, build, toBuf, api, addScene, cam: ROOM_CAM };

if (require.main === module) {
  const out = path.join(__dirname, 'out'); fs.mkdirSync(out, { recursive: true });
  const id = process.argv[2] || 'room'; if (id !== 'room') require('./scenes3d.js');
  const { BG, objs } = build(id);
  const b = toBuf(BG);
  objs.slice().sort((a, c) => a.sy - c.sy).forEach((o) => { if (o.buf) b.sprite(o.buf, o.x, o.y); });
  P.save(b, path.join(out, id + '3d.png'));
  P.save(b.scaled(3), path.join(out, id + '3d_x3.png'));
  console.log('ok', objs.length, 'objects; scale front/back', scaleAt(190, 300).toFixed(2), scaleAt(190, 60).toFixed(2));
}
