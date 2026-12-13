// Update 45: the other places you can walk to from your room, built the same way as the bedroom
// (a little 3D model in centimetres, drawn as stylized pixel art). Each scene registers itself with
// room3d.js; build.js turns them into js/home_art.js. Shapes follow Wave's photos, styled like a game.
'use strict';
const R3 = require('./room3d.js');
const { Layer, quad, box, stand, cyl, puff, hx, shade, rnd, wood, panels, flat, makeSprite, P, BW } = R3.api;
const id = () => R3.api.newId();
const D = () => R3.api.dims();

// walls, floor and the cut wall tops, like the bedroom. tex.back/left/right(u, v) get cm along the wall
// (v from the top down); tex.floor(u, v) cm across and from the back.
function shell(BG, tex, opt) {
  opt = opt || {};
  const [RX, RD, RH] = D(), LH = opt.leftH || RH, RHh = opt.rightH || RH;
  quad(BG, [0, 0, 0], [RX, 0, 0], [0, 0, RD], tex.floor, 1);
  quad(BG, [0, RH, 0], [RX, RH, 0], [0, 0, 0], tex.back, 2);
  quad(BG, [0, LH, RD], [0, LH, 0], [0, 0, RD], tex.left, 3);
  quad(BG, [RX, RHh, 0], [RX, RHh, RD], [RX, 0, 0], tex.right, 4);
  const capC = (u, v) => (rnd(u, v) < 0.08 ? hx('#a99b80') : hx(opt.cap || '#c4b697'));
  quad(BG, [-14, RH, -14], [RX + 14, RH, -14], [-14, RH, 0], capC, 5);
  quad(BG, [-14, LH, -14], [0, LH, -14], [-14, LH, RD], capC, 5);
  quad(BG, [RX, RHh, -14], [RX + 14, RHh, -14], [RX, RHh, RD], capC, 5);
  quad(BG, [-14, LH, RD], [0, LH, RD], [-14, 0, RD], (u, v) => (v > LH - 2 ? hx('#5d5346') : hx('#9c8e74')), 6);
  quad(BG, [RX, RHh, RD], [RX + 14, RHh, RD], [RX, 0, RD], (u, v) => (v > RHh - 2 ? hx('#5d5346') : hx('#8e8270')), 6);
  quad(BG, [-14, 0, RD], [RX + 14, 0, RD], [-14, -10, RD], flat(hx(opt.edge || '#7d7160')), 7);
}
const disc = (r, inner) => (u, v) => { const d = Math.hypot(u - r, v - r) / r; return d > 1 ? null : inner(d, u - r, v - r); };

/* =================== bathroom =================== */
R3.addScene('bath', {
  dims: [330, 220, 230],
  cam: { E: [165, 560, 760], T: [165, 20, 118], F: 830, CY: 380 / 2 + 44 },
  draw() {
    const BG = new Layer(), FG = [], sprite = makeSprite(FG);
    const [RX, RD, RH] = D();
    const tileWall = (base, top, seed) => (u, v) => {
      const h = RH - v; // height above the floor
      if (h > 150) { let c = hx(top); if (P.fbm(u / 50 + seed, v / 50, 3, seed) > 0.66 && rnd(u, v) < 0.4) c = shade(c, -0.05); return c; }
      if (h > 148) return hx('#c9b8b0');
      const gu = u % 15, gv = h % 15; if (gu < 0.9 || gv < 0.9) return hx('#d9c8c0');
      let c = hx(base); if (rnd(Math.floor(u / 15), Math.floor(h / 15) + seed) < 0.2) c = shade(c, -0.04); return c;
    };
    const floor = (u, v) => {
      const shower = u > 244 && v < 128; const gu = u % 15, gv = v % 15;
      if (gu < 1 || gv < 1) return hx(shower ? '#9c8a6a' : '#a89470');
      let c = hx(shower ? '#c9b48a' : '#d6c296'); if (rnd(Math.floor(u / 15), Math.floor(v / 15)) < 0.25) c = shade(c, -0.06);
      if ((Math.abs(u - 244) < 2 && v < 130) || (u > 244 && Math.abs(v - 129) < 2)) return hx('#b7a27c');
      if (Math.hypot(u - 300, v - 70) < 4) return Math.hypot(u - 300, v - 70) < 2.5 && (Math.floor(u) + Math.floor(v)) % 2 ? hx('#5a5048') : hx('#8a7c66');
      return c;
    };
    shell(BG, { floor, back: tileWall('#e8c3bb', '#f3eadb', 1), left: (u, v) => shade(tileWall('#e3bdb4', '#efe5d4', 2)(u, v), -0.06), right: (u, v) => shade(tileWall('#e8c3bb', '#f3eadb', 3)(u, v), -0.02) });
    // door back to your room (back wall, left)
    quad(BG, [18, 200, BW], [102, 200, BW], [18, 0, BW], (u, v) => (u < 4 || u > 80 || v < 4 ? hx('#3a2a20') : Math.hypot(u - 72, v - 104) < 2.6 ? hx('#c9c2b0') : (u % 40 < 1 ? hx('#ddd3c2') : hx('#eee6d6'))), 10);
    // mirror cabinet with your things, towel, loofah
    box(BG, 140, 150, 0, 222, 200, 14, { front: (u, v) => { if (u < 3 || u > 79 || v < 3 || v > 47) return hx('#7a3424'); if (Math.abs(v - 25) < 1.2) return hx('#5a2418'); const sh = v < 25 ? 0 : 1, k = Math.floor(u / 7); if ((v - 3) % 22 > 9 && rnd(k, sh) < 0.75) return hx(['#3fb6c8', '#f08cb4', '#ffffff', '#45b05a', '#e8c14a', '#3f6fc9'][Math.floor(rnd(k * 3, sh + 2) * 6)]); return (u + v) % 14 < 1.4 ? hx('#d6e6ea') : hx('#9fb3ba'); }, top: flat(hx('#8a4434')), right: flat(hx('#5a2418')), left: flat(hx('#5a2418')) }, 11);
    quad(BG, [150, 138, BW + 1], [186, 138, BW + 1], [150, 92, BW + 1], (u, v) => (v < 3 ? hx('#9a9a98') : (u % 9 < 1.2 ? hx('#dcdcd6') : u < 6 ? hx('#ffffff') : hx('#f4f4ef'))), 12);
    quad(BG, [228, 150, BW + 1], [236, 150, BW + 1], [226, 110, BW + 1], (u, v) => (rnd(u * 2, v * 2) < 0.3 ? hx('#e86aa0') : hx('#f59ac0')), 12);
    // shower pipe and head, soap dish, wire caddy in the corner
    quad(BG, [292, 178, BW], [295, 178, BW], [292, 100, BW], flat(hx('#c9c9cc')), 13);
    quad(BG, [284, 186, BW + 1], [302, 186, BW + 1], [284, 172, BW + 1], (u, v) => (Math.hypot(u - 9, v - 7) < 7 ? (Math.hypot(u - 9, v - 7) < 4 ? hx('#9a9aa0') : hx('#d8d8dc')) : null), 13);
    quad(BG, [262, 118, BW + 1], [282, 118, BW + 1], [262, 110, BW + 1], flat(hx('#d0c090')), 13);
    box(BG, 300, 150, 2, 326, 154, 22, { top: (u, v) => ((u + v) % 4 < 1 ? hx('#9a9aa0') : null), front: flat(hx('#8a8a90')) }, 14);
    [[304, '#3f6fc9', 20], [312, '#ffffff', 26], [320, '#f2d34a', 18]].forEach(([x, c, h]) => box(BG, x, 154, 8, x + 6, 154 + h, 14, { front: flat(hx(c)), top: flat(shade(c, 0.2)), right: flat(shade(c, -0.3)) }, 14));

    // sink on the left wall with the oval mirror and a shelf of bottles
    sprite('sink', 150, (L) => {
      const i = id();
      quad(L, [BW + 1, 178, 152], [BW + 1, 178, 92], [BW + 1, 108, 152], disc(30, (d) => (d > 0.88 ? hx('#c9a08a') : d > 0.8 ? hx('#a87e68') : shade(hx('#b9d3da'), -d * 0.2))), i);
      box(L, 0, 0, 112, 26, 66, 132, { front: flat(hx('#e6c9b8')), right: flat(hx('#cfa996')), top: flat(hx('#e6c9b8')) }, i);
      puff(L, 0, 96, 48, 150, 66, 16, (u, v) => { const d = Math.hypot((u - 24) / 16, (v - 27) / 20); return d < 1 ? (d < 0.25 ? hx('#7a7068') : shade(hx('#e9d2c4'), -0.12 + d * 0.1)) : hx('#efdbcf'); }, i, 4);
      box(L, 8, 82, 116, 12, 96, 120, { front: flat(hx('#c9c9cc')), top: flat(hx('#e0e0e4')) }, i);
      box(L, 0, 104, 60, 16, 108, 92, { top: flat(hx('#e6c9b8')), front: flat(hx('#cfa996')), right: flat(hx('#cfa996')) }, i);
      [[66, '#45b05a', 12], [72, '#ffffff', 16], [78, '#e86aa0', 10], [84, '#f2a03a', 14]].forEach(([z, c, h]) => box(L, 4, 108, z, 10, 108 + h, z + 4, { front: flat(hx(c)), top: flat(shade(c, 0.2)), right: flat(shade(c, -0.3)) }, i));
      cyl(L, 36, 104, 82, 94, () => 4, (nx) => shade(hx('#3fb6c8'), nx > 0.4 ? -0.2 : 0), (u, v, r) => hx('#2a8a9a'), i);
      box(L, 34, 94, 102, 36, 104, 104, { front: flat(hx('#f08cb4')) }, i);
    }, { id: 'sink', obj: true, block: [0, 92, 50, 152] });

    // toilet in the middle, tank toward you
    sprite('toilet', 182, (L) => {
      const i = id(), white = (nx) => shade(hx('#f2f2ee'), nx < -0.4 ? 0.1 : nx > 0.45 ? -0.18 : 0);
      box(L, 146, 0, 120, 190, 62, 140, { top: (u, v) => (Math.abs(u - 22) < 4 && Math.abs(v - 10) < 3 ? hx('#c9c9c4') : hx('#f4f4f0')), front: (u, v) => (v < 3 ? hx('#dcdcd6') : hx('#ecece7')), left: flat(hx('#d0d0ca')), right: flat(hx('#c6c6c0')) }, i);
      cyl(L, 168, 162, 0, 30, (y) => 12 + y * 0.18, white, null, i);
      cyl(L, 168, 162, 30, 38, () => 19, white, (u, v, r) => { const d = Math.hypot(u - r, v - r) / r; return d < 0.58 ? (d < 0.4 ? hx('#9ccfd8') : hx('#c9e3e8')) : d > 0.9 ? hx('#d8d8d3') : hx('#fbfbf8'); }, i);
    }, { id: 'toilet', obj: true, block: [146, 120, 192, 184] });
    // a green basin and scoop on the floor
    sprite('basin', 176, (L) => {
      const i = id();
      cyl(L, 112, 176, 0, 14, (y) => 13 + y * 0.25, (nx) => shade(hx('#4a9a5a'), nx > 0.4 ? -0.25 : nx < -0.4 ? 0.1 : 0), (u, v, r) => { const d = Math.hypot(u - r, v - r) / r; return d > 0.85 ? hx('#5fb06e') : hx('#2f6a3a'); }, i);
    }, { id: 'basin', obj: true, block: [98, 162, 128, 190] });

    // shower: curtain on its pole, half pulled across
    sprite('shower', 130, (L) => {
      const i = id(), curtain = (u, v) => {
        const f = Math.sin(u * 0.5); let c = hx('#f4f1ea');
        const leaf = Math.sin(u * 0.16 + v * 0.05) + Math.cos(v * 0.11 - u * 0.05); if (leaf > 1.15) c = hx('#8a3a8a'); else if (leaf > 0.9) c = hx('#b6c64a'); else if (leaf < -1.3) c = hx('#6a8a2a');
        if (f > 0.6) c = shade(c, 0.08); else if (f < -0.55) c = shade(c, -0.18);
        if (v < 4 && u % 8 < 2) return hx('#ffffff');
        return c;
      };
      quad(L, [246, 196, 128], [300, 196, 128], [246, 10, 128], curtain, i);
      box(L, 244, 196, 126, RX, 199, 129, { top: flat(hx('#d8d8dc')), front: flat(hx('#a8a8ae')) }, i);
      box(L, 242, 0, 126, 246, 199, 130, { front: flat(hx('#e8e8ec')), right: flat(hx('#b8b8be')), left: flat(hx('#b8b8be')) }, i);
    }, { id: 'shower', obj: true, block: [240, 120, 304, 134] });

    return { BG, FG };
  },
});

/* =================== balcony gym =================== */
R3.addScene('balcony', {
  dims: [360, 210, 250],
  cam: { E: [180, 600, 800], T: [180, 30, 112], F: 830, CY: 380 / 2 + 44 },
  draw() {
    const BG = new Layer(), FG = [], sprite = makeSprite(FG);
    const [RX, RD, RH] = D();
    const mint = (base, seed) => (u, v) => { const h = RH - v; if (h < 8) return hx('#8a9aa8'); let c = hx(base); const n = P.fbm(u / 40 + seed, v / 40, 3, seed); if (n > 0.62 && rnd(u, v) < 0.5) c = shade(c, -0.06); if (n < 0.3 && rnd(u, v) < 0.3) c = shade(c, 0.05); return c; };
    const floor = (u, v) => {
      let c = hx('#9aa3ab'); const n = P.fbm(u / 30, v / 30, 3, 7); if (n > 0.6) c = shade(c, -0.07); if (rnd(u * 2, v * 2) < 0.04) c = shade(c, 0.08);
      // bird droppings: the reason for the clean-up quest
      const sx = Math.floor(u / 26), sz = Math.floor(v / 26), cx = sx * 26 + 6 + rnd(sx, sz) * 14, cz = sz * 26 + 6 + rnd(sz, sx) * 14;
      if (rnd(sx * 7, sz * 3) < 0.28 && Math.hypot(u - cx, v - cz) < 1.6 + rnd(sx, sz * 5) * 1.4) return Math.hypot(u - cx, v - cz) < 0.8 ? hx('#d8d4c4') : hx('#f4f2ea');
      if (Math.abs(u - 165) < 4 && Math.abs(v - 120) < 3 && rnd(u, v) < 0.6) return hx('#5a5ac8');
      return c;
    };
    // left side is open: wall only at the back, then the railing and trees outside
    const left = (u, v) => {
      const z = RD - u, h = RH - v;
      if (z < 70) return shade(mint('#a9e2c8', 2)(u, v), -0.08);
      if (h < 6) return hx('#8a5a3a');
      if (h < 96 && h > 88) return hx('#b06a3a');
      if (h < 88 && h > 8) { const k = (z % 14); if (k < 7) { const w = 3 + Math.sin(h / 88 * Math.PI * 3) * 1.4; return Math.abs(k - 3.5) < w ? (k < 3 ? hx('#f4f1ea') : hx('#d9d6cc')) : null; } return null; }
      if (h >= 96) { const n = P.fbm(z / 18, h / 18, 3, 3); return n > 0.55 ? hx('#3f7d3a') : n > 0.4 ? hx('#5a9a45') : hx('#8fc0e8'); }
      return null;
    };
    shell(BG, { floor, back: mint('#b4ead2', 1), left: (u, v) => left(u, v) || hx('#4a7a3a'), right: (u, v) => shade(mint('#b4ead2', 3)(u, v), -0.04) }, { cap: '#c08050' });
    // big window: brown upper panes showing the roofs outside, white lower casements
    quad(BG, [140, 240, BW], [330, 240, BW], [140, 70, BW], (u, v) => {
      if (u < 4 || u > 186 || v < 4 || v > 166) return hx('#8a4a28');
      if (v < 96) { const cu = (u - 4) % 61, cv = (v - 4) % 30; if (cu < 3 || cv < 3) return hx('#8a4a28'); const lace = (u < 30 || u > 160) && (Math.sin(u * 0.8 + v * 0.3) > 0.2); if (lace) return hx('#e8e4dc'); return v < 40 ? (v < 22 ? hx('#d8e6ee') : hx('#c88a8a')) : (u > 60 && u < 140 && v < 70 ? hx('#a8a8a4') : hx('#7a8a7a')); }
      if (v < 100) return hx('#8a4a28');
      const cu = (u - 6) % 92, cv = v - 100; if (cu < 4 || cu > 88 || cv < 4 || cv > 62) return hx('#f4f4f0'); if (Math.abs(cu - 46) < 1.5 || Math.abs(cv - 33) < 1.5) return hx('#e6e6e2'); return (cu + cv) % 9 < 1 ? hx('#5a5a5a') : hx('#2a3038');
    }, 10);
    // white door on the right wall (back to the house) standing open
    quad(BG, [RX - BW, 205, 40], [RX - BW, 205, 130], [RX - BW, 0, 40], (u, v) => (u < 4 || u > 86 || v < 4 ? hx('#8a4a28') : hx('#14161a')), 11);
    quad(BG, [RX - 4, 200, 132], [RX - 56, 200, 112], [RX - 4, 0, 132], (u, v) => (Math.hypot(u - 44, v - 104) < 2.5 ? hx('#c9c2b0') : u % 26 < 1 ? hx('#dcd8cc') : hx('#f2efe6')), 12);
    // orange-brown posts at the front corners and the front kerb
    box(BG, 0, 0, 196, 16, 250, 210, { front: wood('#b8693a', 0.06), right: flat(hx('#8a4a28')) }, 13);
    box(BG, RX - 16, 0, 196, RX, 250, 210, { front: wood('#b8693a', 0.06), left: flat(hx('#8a4a28')) }, 13);
    box(BG, 16, 0, 200, RX - 16, 8, 210, { top: flat(hx('#c07848')), front: flat(hx('#9a5a30')) }, 13);
    // step under the door
    box(BG, RX - 60, 0, 130, RX - 2, 16, 196, { top: flat(hx('#a6aeb5')), front: flat(hx('#7a828a')), left: flat(hx('#8a929a')) }, 14);

    // pull-up bar on the back wall with the DIY pulley bucket hanging on a rope
    sprite('bar', 6, (L) => {
      const i = id(), steel = { front: flat(hx('#c9ccd2')), top: flat(hx('#eef0f4')), right: flat(hx('#8a8e96')), left: flat(hx('#8a8e96')) };
      box(L, 20, 200, 1, 26, 214, 26, steel, i); box(L, 112, 200, 1, 118, 214, 26, steel, i);
      box(L, 14, 206, 20, 124, 210, 24, steel, i);
      box(L, 89, 120, 21, 90, 206, 22, { front: flat(hx('#e8dcb0')) }, i);
      cyl(L, 90, 22, 96, 122, (y) => 9 + (y - 96) * 0.12, (nx) => shade(hx('#3a6ac8'), nx > 0.4 ? -0.25 : nx < -0.4 ? 0.12 : 0), (u, v, r) => (Math.hypot(u - r, v - r) / r > 0.82 ? hx('#5a8ae8') : hx('#22447a')), i);
    }, { id: 'bar', obj: true, wall: true });
    // weight plates and dumbbells on the floor
    sprite('weights', 190, (L) => {
      const i = id(), plate = (cx, cz, r) => cyl(L, cx, cz, 0, 3, () => r, (nx) => shade(hx('#8a5a3a'), nx > 0.4 ? -0.3 : 0), (u, v, rr) => { const d = Math.hypot(u - rr, v - rr) / rr; return d < 0.16 ? hx('#3a2a20') : d < 0.5 ? hx('#7a4a2a') : (Math.abs(d - 0.72) < 0.05 ? hx('#6a3a1a') : hx('#9a6a42')); }, i);
      plate(46, 178, 16); plate(80, 186, 16);
      [[132, 176], [132, 192]].forEach(([x, z]) => { box(L, x, 3, z, x + 26, 6, z + 3, { top: flat(hx('#c9ccd2')), front: flat(hx('#8a8e96')) }, i); [x, x + 20].forEach((px) => box(L, px, 0, z - 4, px + 6, 10, z + 7, { top: flat(hx('#3a3a40')), front: flat(hx('#26262c')), right: flat(hx('#1a1a20')), left: flat(hx('#1a1a20')) }, i)); });
    }, { id: 'weights', obj: true, block: [28, 160, 162, 200] });
    // the railing you lean on to look outside (tap area on the open left side)
    sprite('rail', 140, (L) => {
      box(L, 0, 86, 74, 6, 96, 196, { top: flat(hx('#c07848')), right: flat(hx('#8a4a28')), front: flat(hx('#8a4a28')) }, id());
    }, { id: 'rail', obj: true });
    return { BG, FG };
  },
});

/* =================== front porch and yard =================== */
R3.addScene('porch', {
  dims: [560, 380, 300],
  cam: { E: [280, 820, 1160], T: [280, 30, 190], F: 900, CY: 380 / 2 + 30 },
  draw() {
    const BG = new Layer(), FG = [], sprite = makeSprite(FG);
    const [RX, RD, RH] = D();
    const FH = 160; // fence height
    const ground = (u, v) => {
      let c = hx('#b9b2a2'); const n = P.fbm(u / 50, v / 50, 4, 11); if (n > 0.6) c = shade(c, -0.1); else if (n < 0.32) c = shade(c, 0.06);
      if (Math.abs(P.noise(u / 90, v / 30) - 0.5) < 0.01) c = hx('#7a7262');
      if (rnd(u * 3, v * 3) < 0.03) c = shade(c, -0.15);
      if (u > 370 && v < 170) return hx('#3a5a9a'); // under the veranda (hidden)
      return c;
    };
    const fence = (base, seed, gate) => (u, v) => {
      const h = RH - v; if (h > FH) return null;
      if (h > FH - 6) return hx('#b8693a');
      if (h > FH - 42 && h < FH - 6) { const k = u % 20, j = (h - (FH - 42)) % 18; const hole = Math.hypot(k - 10, j - 9) < 5.5 || (Math.abs(k - 10) < 2 && Math.abs(j - 9) < 8); if (u % 120 < 8) return hx('#b8693a'); return hole ? hx('#4a6a3a') : hx('#e6e2d8'); }
      if (u % 120 < 8) return hx('#b8693a');
      let c = hx(base); if (P.fbm(u / 30 + seed, h / 30, 3, seed) > 0.6) c = shade(c, -0.08); if (h < 6) c = hx('#8a7a6a'); return c;
    };
    const trees = (u, v) => { const h = RH - v; const n = P.fbm(u / 22, h / 22, 3, 21); if (h > FH + 110 * P.fbm(u / 60, 1, 2, 4)) return null; return n > 0.58 ? hx('#2f6a2a') : n > 0.45 ? hx('#4a8a3a') : n > 0.35 ? hx('#6aaa4a') : hx('#3a7a32'); };
    const house = (u, v) => {
      const h = RH - v;
      if (u < 172) return h < FH ? fence('#a9dcc4', 1)(u, v) || hx('#a9dcc4') : (trees(u, v) || hx('#cfe4f2'));
      if (h > 262) return h > 280 ? hx('#b8693a') : (rnd(u, v) < 0.3 ? hx('#f4f1ea') : hx('#c88a5a'));
      let c = hx('#a9dcc4'); if (P.fbm(u / 40, h / 40, 3, 5) > 0.62) c = shade(c, -0.07); if (h < 6) c = hx('#8a7a6a');
      if (u > 172 && u < 182) return hx('#c88a5a');
      return c;
    };
    shell(BG, { floor: ground, back: house, left: (u, v) => fence('#a9dcc4', 2)(u, v) || trees(RD - u, v) || hx('#cfe4f2'), right: (u, v) => fence('#a9dcc4', 3)(u, v) || trees(u + 400, v) || hx('#cfe4f2') }, { leftH: RH, rightH: RH, cap: '#b8693a' });
    // three white windows on the house wall
    [220, 266, 312].forEach((x) => quad(BG, [x, 220, BW], [x + 40, 220, BW], [x, 140, BW], (u, v) => (u < 3 || u > 37 || v < 3 || v > 77 ? hx('#f4f4f0') : Math.abs(u - 20) < 1.5 || Math.abs(v - 40) < 1.5 ? hx('#e6e6e2') : (v < 20 ? hx('#5a6a7a') : hx('#2a3038'))), 10));
    // green tarp over the side yard
    quad(BG, [20, 280, 30], [170, 280, 4], [20, 110, 30], (u, v) => { const f = Math.sin(u * 0.3 + v * 0.02); let c = hx('#2a9a6a'); if (f > 0.6) c = hx('#3ab07a'); else if (f < -0.6) c = hx('#1f7a52'); if ((u + v * 0.3) % 8 < 0.7) c = shade(c, -0.1); return c; }, 11);
    // orange iron gate in the right fence, near the front
    quad(BG, [RX - BW, 172, 250], [RX - BW, 172, 372], [RX - BW, 0, 250], (u, v) => { const h = 172 - v; if (u < 5 || u > 117 || h < 5 || Math.abs(u - 61) < 2) return hx('#8a3a1a'); if (h > 120) { const k = (u % 30) - 15, j = h - 120; return Math.abs(Math.hypot(k, j - 26) - 12) < 2 || Math.abs(k) < 1.2 ? hx('#c05a2a') : null; } if (h % 30 < 2) return hx('#a84a22'); const k = u % 12; return k < 2.4 ? hx('#c05a2a') : Math.abs(Math.hypot(k - 6, (h % 30) - 15) - 5) < 1.2 ? hx('#d86a32') : null; }, 15);
    // the raised veranda on the right with blue tiles, a bench, and the door inside
    box(BG, 380, 0, 0, RX, 44, 170, { top: (u, v) => ((u % 24 < 1 || v % 24 < 1) ? hx('#2a4a82') : (rnd(Math.floor(u / 24), Math.floor(v / 24)) < 0.3 ? hx('#3f65b0') : hx('#365ca6'))), front: flat(hx('#8fd0b4')), left: flat(hx('#7ab8a0')) }, 12);
    quad(BG, [452, 250, BW], [512, 250, BW], [452, 44, BW], (u, v) => (u < 4 || u > 56 || v < 4 ? hx('#8a4a28') : panels('#6e3a22', 1, 2, [[50, 110]], 8)(u, v, 60, 206)), 13);
    // stairs down from the veranda
    for (let k = 0; k < 3; k++) box(BG, 396, 0, 170 + k * 22, 470, 44 - (k + 1) * 14 + 14, 192 + k * 22, { top: (u, v) => (v < 3 ? hx('#5a5a60') : hx('#e6e4de')), front: (u, v) => (u % 12 < 6 ? hx('#5a5a60') : hx('#d0cec8')), left: flat(hx('#a6a4a0')) }, 14);
    box(BG, 470, 0, 170, 482, 44, 236, { top: flat(hx('#8fd0b4')), front: flat(hx('#7ab8a0')), left: flat(hx('#7ab8a0')) }, 14);

    // bike leaning by the wall
    sprite('bike', 150, (L) => {
      const i = id();
      stand(L, 200, 0, 150, 70, 50, (u, v) => {
        const wheel = (cx) => { const d = Math.hypot(u - cx, v - 34); return d < 16 && d > 13 ? hx('#1a1a20') : d < 13 && (Math.abs(Math.atan2(v - 34, u - cx) * 5 % 1) < 0.08 || d < 2) ? hx('#9a9aa0') : null; };
        const w = wheel(16) || wheel(54); if (w) return w;
        const seg = (x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, t = Math.max(0, Math.min(1, ((u - x0) * dx + (v - y0) * dy) / (dx * dx + dy * dy))); return Math.hypot(u - x0 - dx * t, v - y0 - dy * t) < 1.6; };
        if (seg(16, 34, 30, 34) || seg(30, 34, 46, 14) || seg(30, 34, 24, 12) || seg(24, 12, 46, 14) || seg(46, 14, 54, 34) || seg(16, 34, 24, 12)) return hx('#2a2a32');
        if (seg(20, 8, 28, 8) || seg(24, 8, 24, 12)) return hx('#1a1a20');
        if (seg(44, 6, 50, 6) || seg(46, 6, 46, 14)) return hx('#3a3a42');
        return null;
      }, i, 40);
    }, { id: 'bike', obj: true, block: [164, 140, 236, 160] });
    // weighted bar on the ground
    sprite('wbar', 210, (L) => {
      const i = id();
      box(L, 230, 10, 206, 330, 13, 209, { top: flat(hx('#d8dae0')), front: flat(hx('#8a8e96')) }, i);
      [234, 316].forEach((x) => stand(L, x + 5, 0, 208, 10, 26, (u, v) => (Math.hypot(u - 5, v - 13) < 13 ? (Math.hypot(u - 5, v - 13) < 3 ? hx('#9a9aa0') : u < 4 ? hx('#3a3a42') : hx('#24242a')) : null), i, 4));
    }, { id: 'wbar', obj: true, block: [226, 198, 334, 218] });
    // metal drying rack for laundry
    sprite('rack', 120, (L) => {
      const i = id(), m = { front: flat(hx('#c9ccd2')), top: flat(hx('#eef0f4')), right: flat(hx('#8a8e96')), left: flat(hx('#8a8e96')) };
      [[270, 100], [366, 100], [270, 124], [366, 124]].forEach(([x, z]) => box(L, x, 0, z, x + 2, 110, z + 2, m, i));
      [100, 124].forEach((z) => box(L, 270, 108, z, 368, 110, z + 2, m, i));
      [60, 85].forEach((h) => box(L, 270, h, 124, 368, h + 2, 126, m, i));
    }, { id: 'rack', obj: true, block: [268, 98, 370, 128] });
    // potted plants (grandma's) along the left fence and by the stairs
    sprite('plants', 230, (L) => {
      const i = id();
      const pot = (x, z, r, h, leaf, tall) => {
        cyl(L, x, z, 0, h, (y) => r - 2 + y * 0.12, (nx) => shade(hx('#b0603a'), nx > 0.4 ? -0.25 : nx < -0.4 ? 0.1 : 0), (u, v, rr) => hx('#4a3020'), i);
        for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, lx = x + Math.cos(a) * r * 0.6, lz = z + Math.sin(a) * r * 0.5; stand(L, lx, h, lz, 6, tall * (0.7 + rnd(k, x) * 0.5), (u, v, wu, wh) => (Math.abs(u - 3) < 3 * Math.sin((v / wh) * Math.PI) + 0.3 ? (u < 3 ? hx(leaf) : shade(leaf, -0.25)) : null), i, Math.cos(a) * 4); }
      };
      pot(40, 200, 12, 18, '#4a9a3a', 26); pot(40, 248, 11, 16, '#6aaa4a', 22); pot(44, 296, 12, 18, '#3f8a3a', 30);
    }, { id: 'plants', obj: true, block: [26, 186, 58, 310] });
    sprite('plants2', 300, (L) => {
      const i = id();
      cyl(L, 500, 262, 0, 20, (y) => 11 + y * 0.12, (nx) => shade(hx('#b0603a'), nx > 0.4 ? -0.25 : nx < -0.4 ? 0.1 : 0), () => hx('#4a3020'), i);
      for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2; stand(L, 500 + Math.cos(a) * 6, 20, 262 + Math.sin(a) * 5, 5, 40 + rnd(k, 3) * 16, (u, v, wu, wh) => (Math.abs(u - 2.5) < 2.5 * Math.sin((v / wh) * Math.PI) + 0.3 ? (u < 2.5 ? hx('#5a9a3a') : (v % 9 < 2 ? hx('#d8e070') : hx('#3f7a2a'))) : null), i, Math.cos(a) * 5); }
    }, { id: 'plants2', obj: true, block: [486, 250, 514, 276] });
    return { BG, FG };
  },
});

module.exports = {};
