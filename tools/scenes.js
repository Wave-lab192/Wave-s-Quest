/* update 19: painted backdrops. 6 worlds x (day, night, guardian, boss), pre-rendered once, crisp pixels. */
var SCENE_CACHE = {};
function sceneHx(a, b, f) {
  var pa = [1, 3, 5].map(function (i) { return parseInt(a.substr(i, 2), 16); }), pb = [1, 3, 5].map(function (i) { return parseInt(b.substr(i, 2), 16); });
  return '#' + pa.map(function (v, i) { return ('0' + Math.round(v + (pb[i] - v) * f).toString(16)).slice(-2); }).join('');
}
function paintScene(wi, mode) {
  var key = wi + ':' + mode; if (SCENE_CACHE[key]) return SCENE_CACHE[key];
  var W = 320, H = 128, F = 116, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  var g = cv.getContext('2d'), night = mode === 'night';
  var R = function (x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  var px = function (x, y, c) { R(x, y, 1, 1, c); };
  var sky = function (cols) { // banded sky with a dithered seam between bands, like old console games
    var n = cols.length, bh = F / n;
    for (var i = 0; i < n; i++) { R(0, i * bh, W, bh + 1, cols[i]); if (i) for (var x = (i % 2); x < W; x += 2) px(x, Math.round(i * bh) - 1, cols[i]); }
  };
  var tri = function (cx, base, hw, h, c, shade) {
    for (var i = 0; i <= h; i++) { var w = Math.round(hw * i / h); R(cx - w, base - h + i, w * 2 + 1, 1, c); if (shade) R(cx + 1, base - h + i, w, 1, shade); }
  };
  var ell = function (cx, cy, rx, ry, c) { for (var y = -ry; y <= ry; y++) { var w = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry))); R(cx - w, cy + y, w * 2 + 1, 1, c); } };
  var ridge = function (base, amp, f1, f2, ph, c) { for (var x = 0; x < W; x++) { var y = base - amp * (0.6 * Math.sin(x * f1 + ph) + 0.4 * Math.sin(x * f2 + ph * 2)); R(x, y, 1, F - y + 1, c); } };
  var sun = function (x, y, r, c, glow) { g.globalAlpha = 0.18; ell(x, y, r + 6, r + 6, glow); g.globalAlpha = 0.3; ell(x, y, r + 3, r + 3, glow); g.globalAlpha = 1; ell(x, y, r, r, c); };
  var moon = function (x, y, r, c, skyc) { g.globalAlpha = 0.15; ell(x, y, r + 5, r + 5, c); g.globalAlpha = 1; ell(x, y, r, r, c); ell(x + Math.round(r * 0.55), y - 1, r, r, skyc); };
  var palm = function (x, base, h, c, leaf) {
    for (var i = 0; i < h; i++) R(x + Math.round(Math.sin(i / h * 1.4) * 3), base - i, 2, 1, c);
    var tx = x + Math.round(Math.sin(1.4) * 3), ty = base - h;
    [[-9, 3], [-6, -2], [0, -4], [6, -2], [9, 3], [-4, 5], [4, 5]].forEach(function (d) { for (var k = 0; k <= 8; k++) { var f = k / 8; R(tx + d[0] * f, ty + d[1] * f + f * f * 3, 2, 1, leaf); } });
  };
  var wall = function (x0, x1, top, c, lite, dark) {
    R(x0, top, x1 - x0, F - top + 1, c); R(x0, top, x1 - x0, 1, lite);
    for (var x = x0; x < x1; x += 6) R(x, top - 3, 3, 3, c);
    for (var y = top + 4; y < F; y += 4) for (var xx = x0 + ((y / 4) % 2 ? 0 : 4); xx < x1; xx += 8) R(xx, y, 1, 3, dark);
  };
  var torch = function (x, y) { R(x, y, 1, 4, '#3a2410'); R(x - 1, y - 3, 3, 3, '#ff8a2b'); px(x, y - 4, '#ffd23d'); g.globalAlpha = 0.18; ell(x, y - 2, 6, 6, '#ffb040'); g.globalAlpha = 1; };
  var tents = function (y, c, d) { [[30, 5], [52, 4], [70, 6], [246, 5], [268, 4], [292, 5]].forEach(function (t) { tri(t[0], y, t[1], t[1] + 1, c, d); }); };
  var ground = function (top, line, speck) { R(0, F, W, H - F, top); R(0, F, W, 1, line); for (var x = 3; x < W; x += 11) px(x, F + 3 + (x % 5), speck), px(x + 5, F + 7 + (x % 3), speck); };
  var stars0 = function (n, c) { for (var i = 0; i < n; i++) px((i * 97) % W, (i * 53) % 60, c); };

  var w = wi + 1;
  if (w === 1) { // EGYPT: pyramids, dunes, palms, the Nile
    if (mode === 'day') { sky(['#4a90d0', '#6aa8dc', '#8cc0e0', '#b8d4dc', '#e8d8b0', '#f6d090']); sun(258, 26, 9, '#fff6c0', '#ffe080'); }
    else if (night) { sky(['#0a0a24', '#141838', '#1e2448', '#2a2c58', '#3a3060', '#503a68']); stars0(30, '#8890c0'); moon(254, 22, 7, '#f0ecd0', '#141838'); }
    else if (mode === 'guard') { sky(['#2a0a14', '#4a1420', '#7a2420', '#a83a20', '#d0602a', '#e88a3a']); sun(160, 70, 18, '#ffb04a', '#ff6a2a'); }
    else { sky(['#0a0208', '#1a0410', '#2a0814', '#3a0c14', '#521414', '#6a1a14']); ell(160, 28, 12, 12, '#a81a1a'); g.globalAlpha = 0.25; ell(160, 28, 20, 20, '#ff2a2a'); g.globalAlpha = 1; }
    var far = night ? '#2a2448' : mode === 'day' ? '#d8b888' : mode === 'guard' ? '#7a3424' : '#2a0c12', farD = night ? '#1a1834' : mode === 'day' ? '#b89060' : mode === 'guard' ? '#5a2018' : '#1a060a';
    tri(90, 92, 30, 30, far, farD); tri(140, 92, 20, 20, far, farD); tri(228, 94, 36, 36, far, farD);
    if (mode === 'guard' || mode === 'boss') { [[118, 34], [202, 34]].forEach(function (o) { R(o[0], 92 - o[1], 6, o[1], farD); tri(o[0] + 3, 92 - o[1], 3, 3, farD); }); torch(116, 70); torch(210, 70); }
    if (mode === 'boss') { R(146, 50, 28, 42, '#1a060a'); ell(160, 48, 12, 10, '#1a060a'); R(150, 60, 4, 4, '#ff3b3b'); R(166, 60, 4, 4, '#ff3b3b'); }
    ridge(100, 5, 0.03, 0.07, 1, night ? '#2a2040' : mode === 'day' ? '#e0b878' : mode === 'guard' ? '#8a4a2a' : '#30100e');
    if (mode === 'day' || night) R(0, 104, W, 3, night ? '#2a3a6a' : '#4a9ac0'), R(0, 104, W, 1, night ? '#4a5a8a' : '#8ad0e8');
    ridge(110, 3, 0.05, 0.11, 3, night ? '#3a2a40' : mode === 'day' ? '#d8a868' : mode === 'guard' ? '#6a3220' : '#22080a');
    var trunk = night ? '#1a1420' : mode === 'boss' ? '#0e0408' : '#5a3a1a', lf = night ? '#1a3020' : mode === 'boss' ? '#120608' : mode === 'guard' ? '#3a2a14' : '#2a7a3a';
    palm(14, 112, 26, trunk, lf); palm(302, 112, 22, trunk, lf); palm(184, 106, 14, trunk, lf);
    ground(night ? '#3a2c34' : mode === 'day' ? '#c89a58' : mode === 'guard' ? '#5a2a1a' : '#2a0c0c', night ? '#5a4a50' : mode === 'day' ? '#e8c080' : '#8a4a2a', night ? '#2a1e24' : '#9a7040');
  }
  if (w === 2) { // THE WILDERNESS: mesas, Sinai, Israel's tents; pillar of cloud by day, pillar of fire by night
    if (mode === 'day') { sky(['#5a9ad8', '#7ab0dc', '#a0c4d8', '#c8d0c0', '#e0c8a0', '#e8b880']); }
    else if (night) { sky(['#08081c', '#10102c', '#1a1838', '#241e40', '#302440', '#3a2a40']); stars0(40, '#a0a8d0'); }
    else if (mode === 'guard') { sky(['#1a0808', '#3a1008', '#6a2008', '#a03a10', '#d06018', '#f09030']); }
    else { sky(['#06060e', '#0e0e1a', '#161624', '#1e1c2a', '#28222c', '#322a2c']); }
    var mz = night ? '#2a2034' : mode === 'day' ? '#b07a50' : mode === 'guard' ? '#7a2a14' : '#1a1418', mzD = night ? '#1a1424' : mode === 'day' ? '#8a5a38' : mode === 'guard' ? '#5a1a0a' : '#100c10';
    tri(250, 98, 44, 46, mz, mzD); if (mode === 'boss') { g.globalAlpha = 0.5; ell(250, 50, 30, 8, '#3a3a4a'); g.globalAlpha = 1; }
    [[20, 70, 40], [96, 78, 34]].forEach(function (m) { R(m[0], m[1], m[2], 98 - m[1], mz); R(m[0] + m[2] - 8, m[1], 8, 98 - m[1], mzD); R(m[0], m[1], m[2], 1, mode === 'day' ? '#d09a68' : mz); });
    if (mode === 'day') { for (var i = 0; i < 9; i++) ell(186 + (i % 2) * 3, 92 - i * 8, 6 + (i % 3), 5, i % 2 ? '#f0f0f0' : '#dcdce4'); }
    if (night) { for (var j = 0; j < 9; j++) { ell(186 + (j % 2) * 2, 92 - j * 8, 5 + (j % 3), 5, j % 2 ? '#ff7a1a' : '#ffb030'); } g.globalAlpha = 0.07; ell(186, 60, 14, 42, '#ff8a2a'); g.globalAlpha = 1; }
    if (mode === 'guard') { R(160, 56, 2, 46, '#c08040'); R(150, 60, 22, 2, '#c08040'); for (var s = 0; s < 6; s++) R(156 + (s % 2) * 6, 62 + s * 6, 6, 3, '#e0a050'); }
    if (mode === 'boss') { g.globalAlpha = 0.18; ell(160, 76, 30, 20, '#ffb020'); g.globalAlpha = 1; R(144, 86, 32, 12, '#3a2a20'); R(144, 86, 32, 1, '#5a4a30'); ell(162, 78, 11, 5, '#ffd23d'); R(156, 81, 2, 5, '#e0a820'); R(168, 81, 2, 5, '#e0a820'); ell(150, 73, 4, 3, '#ffd23d'); R(147, 69, 1, 2, '#fff0a0'); R(152, 69, 1, 2, '#fff0a0'); R(173, 76, 3, 1, '#e0a820'); px(148, 73, '#3a2a20'); }
    ridge(104, 4, 0.04, 0.09, 2, night ? '#2a2030' : mode === 'day' ? '#c89068' : mode === 'guard' ? '#5a1c0e' : '#18141a');
    if (mode !== 'boss') tents(108, night ? '#4a3a40' : mode === 'day' ? '#e8d8b8' : '#8a4a2a', night ? '#2a2028' : '#a89070');
    ground(night ? '#3a2a30' : mode === 'day' ? '#a87048' : mode === 'guard' ? '#4a1a0c' : '#1a1418', night ? '#5a4448' : '#d0905a', night ? '#2a1c22' : '#8a5a38');
  }
  if (w === 3) { // JERICHO: green plain, palms, the walled city
    if (mode === 'day') sky(['#4a98e0', '#68b0e4', '#90c8e8', '#b8dce8', '#d8ecd8', '#e8f0c8']);
    else if (night) { sky(['#060a1e', '#0c1430', '#121c3c', '#18264a', '#203056', '#2a3a5c']); stars0(36, '#9ab0d8'); moon(60, 22, 6, '#e8f0ff', '#0c1430'); }
    else if (mode === 'guard') sky(['#1a1a2a', '#2a2a3a', '#4a3a3a', '#7a5040', '#a87050', '#c89060']);
    else { sky(['#140a08', '#2a120c', '#3a1a10', '#5a2a14', '#7a3a18', '#9a5020']); }
    ridge(98, 5, 0.025, 0.06, 4, night ? '#14223a' : mode === 'day' ? '#6aa060' : mode === 'guard' ? '#4a4a3a' : '#3a2010');
    var wc = night ? '#3a3a4a' : mode === 'day' ? '#c8a878' : mode === 'guard' ? '#8a7058' : '#6a4028', wl = night ? '#5a5a6a' : '#e8c898', wd = night ? '#24242e' : '#9a7a50';
    wall(120, 300, 72, wc, wl, wd); [[124, 56], [196, 50], [276, 58]].forEach(function (t) { wall(t[0], t[0] + 16, t[1], wc, wl, wd); });
    R(204, 92, 14, 24, night ? '#1a1a24' : '#5a3a20'); ell(211, 92, 7, 6, night ? '#1a1a24' : '#5a3a20');
    if (night || mode === 'guard') { torch(130, 70); torch(202, 66); torch(282, 72); }
    if (mode === 'boss') { for (var cr = 0; cr < 5; cr++) { var cx = 150 + cr * 30; R(cx, 74 + cr % 3 * 6, 1, 18, '#1a0a06'); R(cx + 1, 84 + cr % 3 * 4, 4, 1, '#1a0a06'); } g.globalAlpha = 0.4; for (var d = 0; d < 7; d++) ell(130 + d * 26, 112, 14, 6, '#c8a070'); g.globalAlpha = 1; }
    var tr = night ? '#14141e' : '#5a3a1a', lf3 = night ? '#10281e' : mode === 'boss' ? '#3a2a10' : '#2a8a3a';
    palm(20, 112, 28, tr, lf3); palm(48, 110, 20, tr, lf3); palm(96, 112, 24, tr, lf3);
    ridge(110, 2, 0.06, 0.13, 1, night ? '#1a2a2a' : mode === 'day' ? '#5a9a4a' : mode === 'guard' ? '#3a3a2a' : '#2a160a');
    ground(night ? '#1e2a24' : mode === 'day' ? '#6a8a3a' : mode === 'guard' ? '#4a3a2a' : '#3a2010', night ? '#3a4a40' : '#9ab060', night ? '#141e18' : '#4a6a2a');
  }
  if (w === 4) { // BABYLON: ziggurat, Ishtar blue gate, hanging gardens
    if (mode === 'day') sky(['#3a7ad0', '#5a94d8', '#80b0dc', '#a8c8d8', '#d0d8c8', '#e8d8b0']);
    else if (night) { sky(['#04041a', '#0a0a2a', '#12123a', '#1a1a4a', '#24225a', '#302a60']); stars0(40, '#c0c8ff'); moon(40, 24, 7, '#fff0c0', '#0a0a2a'); }
    else if (mode === 'guard') sky(['#0a0a2a', '#14143a', '#1e2050', '#283066', '#30407a', '#3a508a']);
    else sky(['#1a0400', '#3a0a00', '#6a1a00', '#a03000', '#d05008', '#f08020']);
    var zc = night ? '#2a2a48' : mode === 'day' ? '#c8a070' : mode === 'guard' ? '#2a3a6a' : '#3a1400', zd = night ? '#1a1a30' : mode === 'day' ? '#9a7448' : mode === 'guard' ? '#1a244a' : '#240a00';
    for (var z = 0; z < 5; z++) { var zw = 90 - z * 16, zy = 98 - (z + 1) * 9; R(200 - zw / 2, zy, zw, 9, zc); R(200 + zw / 2 - 6, zy, 6, 9, zd); R(200 - zw / 2, zy, zw, 1, mode === 'day' ? '#e8c090' : zc); }
    R(196, 38, 8, 15, zc); tri(200, 38, 4, 4, zd);
    var gc = mode === 'boss' ? '#5a1a00' : night ? '#1a2a6a' : '#2a5ad0', gl = mode === 'boss' ? '#ffb020' : '#ffd23d';
    R(60, 64, 56, 40, gc); R(76, 76, 24, 28, night || mode === 'boss' ? '#0a0a14' : '#1a1a2a'); ell(88, 76, 12, 9, night || mode === 'boss' ? '#0a0a14' : '#1a1a2a');
    for (var gx = 62; gx < 114; gx += 7) R(gx, 60, 4, 4, gc); for (var a = 0; a < 3; a++) { R(64 + a * 18, 68, 6, 3, gl); R(66 + a * 18, 66, 2, 2, gl); }
    if (mode === 'day' || night) for (var hg = 0; hg < 6; hg++) { R(128 + hg * 6, 88 - hg % 2 * 4, 4, 10 + hg % 3 * 3, night ? '#14301e' : '#3a8a3a'); }
    if (mode === 'boss') { R(140, 70, 30, 34, '#2a0a00'); R(146, 78, 18, 20, '#ff8a1a'); R(149, 82, 12, 14, '#ffd23d'); g.globalAlpha = 0.3; ell(155, 86, 34, 26, '#ff6a00'); g.globalAlpha = 1; }
    if (mode === 'guard') { for (var col = 0; col < 6; col++) { R(12 + col * 54, 20, 10, 96, '#1a244a'); R(12 + col * 54, 20, 10, 4, '#ffd23d'); } torch(40, 60); torch(280, 60); }
    ground(night ? '#1e1e34' : mode === 'day' ? '#b89060' : mode === 'guard' ? '#1a2a5a' : '#2a0a00', night ? '#3a3a5a' : mode === 'guard' ? '#ffd23d' : '#e0b880', night ? '#14142a' : '#8a6a40');
  }
  if (w === 5) { // NINEVEH: the sea and the great city
    if (mode === 'day') sky(['#3a8ad0', '#5aa4dc', '#80bce4', '#a8d4ec', '#c8e4ec', '#e0eee8']);
    else if (night) { sky(['#020814', '#06101e', '#0a1a2a', '#0e2236', '#122a40', '#16324a']); stars0(36, '#a0c0e0'); moon(270, 24, 7, '#eaf4ff', '#06101e'); }
    else if (mode === 'guard') { sky(['#0e1214', '#161c20', '#1e262a', '#263034', '#2e3a3e', '#364448']); }
    else { sky(['#1a0408', '#2a080c', '#3a0c10', '#4a1014', '#5a1418', '#6a181c']); }
    if (mode !== 'boss') {
      var cc = night ? '#1a2a3a' : mode === 'day' ? '#b8a088' : '#2a3438';
      [[150, 12, 18], [166, 10, 26], [180, 14, 20], [198, 8, 30], [210, 16, 16], [230, 10, 22]].forEach(function (b) { R(b[0], 86 - b[2], b[1], b[2], cc); });
      R(140, 86, 110, 2, cc);
      var sea = night ? ['#0a1a30', '#0e2440', '#123050'] : mode === 'day' ? ['#2a7ab0', '#3a92c4', '#5aaad4'] : ['#1a2a30', '#22343a', '#2a3e44'];
      R(0, 88, W, 30, sea[0]); for (var wy = 90; wy < F; wy += 5) for (var wx = (wy * 7) % 13; wx < W; wx += 13) R(wx, wy, 6, 1, sea[2]);
      if (mode === 'guard') { g.globalAlpha = 0.6; for (var cl = 0; cl < 6; cl++) ell(30 + cl * 55, 24 + (cl % 2) * 8, 34, 12, '#3a4448'); g.globalAlpha = 1; R(120, 30, 1, 20, '#e0f0ff'); R(121, 50, 3, 1, '#e0f0ff'); R(123, 50, 1, 18, '#e0f0ff'); }
      R(0, 110, W, 6, night ? '#c8b890' : '#e0d0a0');
    } else {
      for (var rb = 0; rb < 7; rb++) { var rx = 20 + rb * 46; for (var yy = 0; yy < 90; yy++) R(rx + Math.round(Math.sin(yy / 30) * 6), yy, 5, 1, '#c8a8a0'); }
      R(0, 0, W, 8, '#3a0a10'); g.globalAlpha = 0.25; ell(160, 70, 80, 40, '#ff6a6a'); g.globalAlpha = 1;
      R(0, 96, W, 20, '#4a1018'); for (var wv = 0; wv < W; wv += 9) R(wv, 98 + (wv % 4), 5, 1, '#7a2a30');
    }
    ground(night ? '#3a3628' : mode === 'day' ? '#d8c088' : mode === 'guard' ? '#3a3a34' : '#5a1820', night ? '#5a5440' : '#f0dca8', night ? '#28261a' : '#a89060');
  }
  if (w === 6) { // ROME: aqueduct, columns, cypress; the Colosseum for big fights
    if (mode === 'day') sky(['#4a8ad8', '#68a4e0', '#8cbce4', '#b4d4e4', '#d8e4e0', '#f0e8d0']);
    else if (night) { sky(['#08061a', '#100c26', '#181432', '#201c3c', '#2a2244', '#342a4a']); stars0(36, '#c0b8e0'); moon(60, 22, 7, '#fff4e0', '#100c26'); }
    else if (mode === 'guard') sky(['#3a2a1a', '#5a3a20', '#7a5028', '#9a6a34', '#c08a44', '#e0aa58']);
    else { sky(['#100408', '#200810', '#300c14', '#401018', '#54141c', '#681a20']); }
    if (mode === 'day' || night) {
      var aq = night ? '#2a2638' : '#d8c8a8', aqd = night ? '#1a1828' : '#a89878';
      R(0, 58, W, 6, aq); R(0, 58, W, 1, night ? '#3a364a' : '#f0e4c8');
      for (var ax = 0; ax < W; ax += 24) { R(ax, 64, 6, 36, aq); R(ax + 5, 64, 1, 36, aqd); }
      for (var bx = 6; bx < W; bx += 24) ell(bx + 9, 66, 9, 3, aqd);
      var cy = night ? '#101a14' : '#2a5a32';
      [18, 104, 236, 300].forEach(function (x) { for (var cyy = 0; cyy < 30; cyy++) { var cw = Math.round(4 * Math.sin(cyy / 30 * Math.PI) + 1); R(x - cw, 112 - 30 + cyy, cw * 2, 1, cy); } R(x - 1, 112, 2, 4, '#3a2a1a'); });
    } else {
      var st = mode === 'guard' ? '#a8885a' : '#3a1418', std = mode === 'guard' ? '#7a6040' : '#24080c';
      for (var tier = 0; tier < 3; tier++) { var ty = 20 + tier * 22; R(0, ty, W, 20, tier % 2 ? std : st); for (var arx = 4; arx < W; arx += 16) { R(arx, ty + 6, 9, 14, mode === 'guard' ? '#4a3420' : '#0e0204'); ell(arx + 4, ty + 6, 4, 3, mode === 'guard' ? '#4a3420' : '#0e0204'); } }
      for (var cr2 = 0; cr2 < 60; cr2++) px((cr2 * 37) % W, 24 + (cr2 * 13) % 60, mode === 'guard' ? '#e0c090' : '#8a3a3a');
      R(0, 86, W, 4, std); if (mode === 'boss') { [40, 160, 280].forEach(function (x) { R(x - 6, 6, 12, 20, '#a81a1a'); R(x - 6, 6, 12, 2, '#ffd23d'); }); torch(100, 82); torch(220, 82); }
    }
    ground(night ? '#2a2630' : mode === 'day' ? '#b8a080' : mode === 'guard' ? '#d0b080' : '#4a2018', night ? '#4a4450' : '#e0cca8', night ? '#1e1a24' : '#8a7458');
  }
  // a soft vignette so the fighters stay readable
  g.globalAlpha = 0.18; R(0, 0, W, 6, '#000'); R(0, 0, 4, H, '#000'); R(W - 4, 0, 4, H, '#000'); g.globalAlpha = 1;
  return (SCENE_CACHE[key] = cv);
}
function sceneMode() {
  var I = S && S.idle; if (I && isWB()) return 'boss'; if (I && I.guard) return 'guard';
  var h = new Date().getHours(); return h >= 6 && h < 18 ? 'day' : 'night';
}
