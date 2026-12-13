/* Wave's Quest: the phone home screen (update 47).
   The first thing you see. Every app icon opens one thing, full screen:
   Wave's Quest (the idle game), Games (mini games), Study, Flee!, Check-in, Scroll,
   the Life folder (Notes, Life Report, Frog Bank, Screen Time, Sheet Link) and Wallpaper.
   Wallpapers are small pixel paintings drawn here in code. The choice is saved in S.phone.wp.
   Nothing here pays XP or Gold. */
(function () {
  'use strict';
  var G = null, root = null, clockT = 0;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function ico(k) { try { return G.icon(k, 'ph-ico'); } catch (e) { return ''; } }
  function P() { var S = G.S(); if (!S.phone || typeof S.phone !== 'object') S.phone = { wp: 'dawn' }; return S.phone; }

  /* ---------- wallpapers: 90 x 160 pixel paintings ---------- */
  var WPS = [
    { id: 'dawn', n: 'Galilee Dawn' }, { id: 'stars', n: 'Count the Stars' }, { id: 'calvary', n: 'Three Crosses' },
    { id: 'desert', n: 'Wilderness' }, { id: 'eden', n: 'Garden' }, { id: 'circuit', n: 'Circuit Board' }
  ];
  var WP_CACHE = {};
  function rnd(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function paintWp(id) {
    if (WP_CACHE[id]) return WP_CACHE[id];
    var W = 90, H = 160, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d'), r = rnd(7 + id.length * 31);
    var R = function (x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    var px = function (x, y, c) { R(x, y, 1, 1, c); };
    // banded sky with a dithered seam, like old console games
    var sky = function (cols, top, bot) {
      var n = cols.length, bh = (bot - top) / n;
      for (var i = 0; i < n; i++) { R(0, top + i * bh, W, bh + 1, cols[i]); if (i) for (var x = i % 2; x < W; x += 2) px(x, Math.round(top + i * bh) - 1, cols[i]); }
    };
    var hill = function (base, amp, freq, ph, c) { for (var x = 0; x < W; x++) { var y = Math.round(base - amp * (0.6 * Math.sin(x * freq + ph) + 0.4 * Math.sin(x * freq * 2.3 + ph * 1.7))); R(x, y, 1, H - y, c); } };
    var disc = function (cx, cy, rr, c) { for (var y = -rr; y <= rr; y++) { var w = Math.round(Math.sqrt(rr * rr - y * y)); R(cx - w, cy + y, w * 2 + 1, 1, c); } };
    if (id === 'dawn') {
      sky(['#2b2350', '#4b2f6b', '#8a3f73', '#d0606a', '#f0925a', '#ffc06a'], 0, 96);
      disc(45, 92, 13, '#ffe7a0'); disc(45, 92, 10, '#fff4cf');
      hill(98, 6, 0.09, 1, '#3a2e5a'); hill(102, 4, 0.13, 3, '#2a2246');
      R(0, 104, W, H - 104, '#1f4e78');
      for (var y = 104; y < H; y += 3) for (var k = 0; k < 7; k++) { var x0 = Math.floor(r() * W), ln = 2 + Math.floor(r() * 6); R(x0, y, ln, 1, y < 120 ? '#f0925a' : '#2f6c9a'); }
      R(36, 104, 18, 1, '#ffe7a0'); R(39, 108, 12, 1, '#ffd08a'); R(41, 112, 8, 1, '#f0b070');
      // a little fishing boat
      R(60, 120, 14, 3, '#3a2418'); R(62, 123, 10, 1, '#2a1810'); R(66, 108, 1, 12, '#3a2418'); for (var s = 0; s < 9; s++) R(67, 109 + s, Math.max(1, 6 - Math.floor(s * 0.6)), 1, '#efe2c4');
    } else if (id === 'stars') {
      sky(['#05060f', '#0a0d22', '#111737', '#1a2350', '#25306a'], 0, 120);
      for (var i = 0; i < 120; i++) { var sx = Math.floor(r() * W), sy = Math.floor(r() * 110), b = r(); px(sx, sy, b > 0.85 ? '#ffffff' : b > 0.5 ? '#b8c4ff' : '#6a78b8'); if (b > 0.96) { px(sx - 1, sy, '#8090d0'); px(sx + 1, sy, '#8090d0'); px(sx, sy - 1, '#8090d0'); px(sx, sy + 1, '#8090d0'); } }
      disc(68, 26, 8, '#fff3c4'); disc(72, 23, 7, '#0a0d22');
      hill(124, 8, 0.07, 2, '#151a33'); hill(134, 6, 0.11, 5, '#0d1124');
      // a tent with a warm lamp: Abraham under the stars (Genesis 15:5)
      for (var t = 0; t < 12; t++) R(22 - t, 128 + t, t * 2 + 1, 1, '#5a3a24'); R(21, 132, 3, 8, '#ffcc66'); px(22, 131, '#ffe7a0');
      R(0, 146, W, H - 146, '#0a0d1c');
    } else if (id === 'calvary') {
      sky(['#2a1638', '#4a1f45', '#7a2a48', '#b8403f', '#e8703a', '#f8a048'], 0, 132);
      disc(45, 104, 16, '#ffd27a');
      for (var hx = 0; hx < W; hx++) { var hy = Math.round(104 + (hx - 45) * (hx - 45) / 90); R(hx, hy, 1, H - hy, '#24121e'); }
      R(0, 136, W, H - 136, '#1a0d16');
      var cross = function (cx, base, h) { R(cx - 1, base - h, 3, h, '#0e0710'); R(cx - Math.round(h / 3), base - Math.round(h * 0.75), Math.round(h / 3) * 2 + 1, 2, '#0e0710'); };
      cross(45, 105, 26); cross(27, 109, 18); cross(63, 109, 18);
      for (var b2 = 0; b2 < 5; b2++) { var bx = 10 + b2 * 15 + Math.floor(r() * 6), by = 20 + Math.floor(r() * 30); px(bx, by, '#1a0d16'); px(bx - 1, by - 1, '#1a0d16'); px(bx + 1, by - 1, '#1a0d16'); }
    } else if (id === 'desert') {
      sky(['#3f7bc0', '#5a95d0', '#7fb0dc', '#a8cbe4', '#f0d8a8'], 0, 92);
      disc(66, 26, 9, '#fff2c0');
      // pillar of cloud
      for (var c = 0; c < 9; c++) disc(22 + Math.round(Math.sin(c) * 2), 82 - c * 8, 5 + (c % 3), c % 2 ? '#f4f0e6' : '#e6dfd0');
      hill(98, 6, 0.05, 0.5, '#e0a860'); hill(110, 8, 0.07, 2.5, '#c88a48'); hill(126, 7, 0.06, 4.2, '#a86e38');
      R(0, 140, W, H - 140, '#8a5a2e');
      // a palm at the oasis
      R(68, 108, 2, 22, '#5a3a20'); [[-7, 0], [6, 0], [-5, -3], [5, -3], [0, -4]].forEach(function (l) { R(69 + Math.min(0, l[0]), 106 + l[1], Math.abs(l[0]) || 1, 2, '#2f7a3a'); });
      R(60, 129, 18, 3, '#3a8fc0');
    } else if (id === 'eden') {
      sky(['#6ac0e8', '#8ad0ee', '#b0e0f2', '#d8f0f6'], 0, 80);
      [[18, 20], [62, 34]].forEach(function (cl) { disc(cl[0], cl[1], 5, '#ffffff'); disc(cl[0] + 6, cl[1] + 1, 4, '#ffffff'); disc(cl[0] - 6, cl[1] + 1, 3, '#f0f8fc'); });
      hill(86, 8, 0.06, 1, '#5aa850'); hill(100, 7, 0.08, 3, '#3f8f3c'); hill(116, 6, 0.07, 5, '#2f7a30');
      // a river
      for (var yy = 116; yy < H; yy++) { var cx2 = 45 + Math.round(Math.sin(yy * 0.08) * 10), w2 = 3 + Math.round((yy - 116) / 7); R(cx2 - w2, yy, w2 * 2, 1, '#4aa8d8'); if (yy % 4 === 0) R(cx2 - 1, yy, 3, 1, '#a8e0f8'); }
      var tree = function (tx, ty, s) { R(tx, ty, 2, s, '#5a3a20'); disc(tx + 1, ty - 2, s - 2, '#2a6a2a'); disc(tx, ty - 3, s - 4, '#3f8f3c'); px(tx - 2, ty - 4, '#d83a3a'); px(tx + 3, ty - 2, '#d83a3a'); };
      tree(12, 112, 9); tree(76, 120, 10); tree(64, 98, 7);
      for (var f = 0; f < 40; f++) px(Math.floor(r() * W), 120 + Math.floor(r() * 40), ['#ffe066', '#ff8ac0', '#ffffff'][f % 3]);
    } else {
      // circuit board (for the maker in you)
      R(0, 0, W, H, '#0f3a24');
      for (var dy = 0; dy < H; dy += 2) for (var dx = (dy / 2) % 2; dx < W; dx += 4) px(dx, dy, '#124a2c');
      var gold = '#d8b04a', trace = '#2f8a4e';
      for (var n = 0; n < 26; n++) {
        var x = Math.floor(r() * 18) * 5, y2 = Math.floor(r() * 32) * 5, len = 10 + Math.floor(r() * 40), dir = r() > 0.5;
        if (dir) R(x, y2, len, 1, trace); else R(x, y2, 1, len, trace);
        R(x - 1, y2 - 1, 3, 3, gold);
      }
      var chip = function (cx, cy, w, h) { R(cx, cy, w, h, '#1a1a1e'); R(cx + 1, cy + 1, w - 2, 1, '#34343a'); for (var p = cx + 2; p < cx + w - 1; p += 3) { R(p, cy - 2, 1, 2, '#c8c8d0'); R(p, cy + h, 1, 2, '#c8c8d0'); } };
      chip(30, 60, 30, 16); chip(12, 112, 16, 10); chip(58, 26, 18, 10);
      R(66, 116, 6, 12, '#3a6ad8'); R(66, 116, 6, 2, '#6a9af0'); // a capacitor
      R(20, 30, 10, 4, '#c89058'); R(22, 30, 1, 4, '#8a2a2a'); R(24, 30, 1, 4, '#2a2a2a'); R(26, 30, 1, 4, '#d8a020'); // a resistor
      px(76, 140, '#ff4040'); px(77, 140, '#ff8080'); // a tiny LED
    }
    WP_CACHE[id] = cv.toDataURL();
    return WP_CACHE[id];
  }

  /* ---------- apps ---------- */
  var LIFE = [['notes', 'note', 'Notes'], ['life', 'check', 'Life Report'], ['money', 'frog', 'Frog Bank'], ['screen', 'clock', 'Screen Time'], ['link', 'link', 'Sheet Link']];
  function dots() { try { return G.dots(); } catch (e) { return {}; } }
  function lifeDot() { try { return !!(window.WQ_OS && WQ_OS.dot()); } catch (e) { return false; } }
  function appBtn(k, ic, name, color, badge) {
    return '<button class="ph-app" data-p="' + k + '" aria-label="' + esc(name) + (badge ? ' (new)' : '') + '"><span class="ph-tile" style="--c:' + color + '">' + ico(ic) +
      (badge ? '<i class="rdot">' + (typeof badge === 'number' ? badge : '') + '</i>' : '') + '</span><span class="ph-name">' + esc(name) + '</span></button>';
  }
  function folderBtn() {
    var minis = LIFE.slice(0, 4).map(function (a) { return '<span>' + ico(a[1]) + '</span>'; }).join('');
    return '<button class="ph-app" data-p="folder" aria-label="Life folder' + (lifeDot() ? ' (new)' : '') + '"><span class="ph-tile ph-fold">' + minis + (lifeDot() ? '<i class="rdot"></i>' : '') + '</span><span class="ph-name">Life</span></button>';
  }
  function paint() {
    if (!root || root.hidden) return;
    var d = dots(), wp = P().wp;
    $('.ph-screen', root).style.backgroundImage = 'url(' + paintWp(WPS.some(function (w) { return w.id === wp; }) ? wp : 'dawn') + ')';
    $('#phGrid').innerHTML = appBtn('study', 'bulb', 'Study', '#3a78e0', d.study) + appBtn('flee', 'shield', d.flee ? 'Fleeing…' : 'Flee!', '#d8382f', d.flee) +
      appBtn('valve', 'heart', 'Check-in', '#e05aa8', d.valve) + appBtn('scroll', 'scroll', 'Scroll', '#c08a3e', false) + folderBtn() + appBtn('wall', 'camera', 'Wallpaper', '#2a9a9a', false);
    $('#phDock').innerHTML = appBtn('game', 'sword', 'Wave’s Quest', '#f2b52e', d.left > 0 ? d.left : d.game) + appBtn('games', 'pad', 'Games', '#8a4ad0', false);
    clock();
    var f = $('#phFolder'); if (!f.hidden) folderPaint();
  }
  function clock() { var el = $('#phTime'); if (el) el.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M$/i, ''); }
  function folderPaint() {
    var o = {}; try { (WQ_OS.apps() || []).forEach(function (a) { o[a.app] = a; }); } catch (e) {}
    $('#phFolder').innerHTML = '<div class="ph-fbox" role="dialog" aria-label="Life folder"><div class="ph-ftitle">Life</div><div class="ph-fgrid">' +
      LIFE.map(function (a) { var x = o[a[0]] || {}; return appBtn('life:' + a[0], a[1], a[2], '#4a3d6a', x.badge || !!x.dot); }).join('') + '</div></div>';
  }
  function wallPaint() {
    var cur = P().wp;
    $('#phWall').innerHTML = '<div class="ph-sheet-box" role="dialog" aria-label="Wallpaper"><div class="ph-ftitle">Wallpaper</div><div class="ph-wgrid">' +
      WPS.map(function (w) { return '<button class="ph-wp' + (w.id === cur ? ' on' : '') + '" data-wp="' + w.id + '"><img src="' + paintWp(w.id) + '" alt=""><span>' + esc(w.n) + '</span></button>'; }).join('') +
      '</div><button class="ph-done" data-p="wallclose">Done</button></div>';
  }
  function open(k) {
    if (k === 'game') { hide(); if (location.hash === '#games') location.hash = '#today'; window.scrollTo(0, 0); return; }
    if (k === 'games') { hide(); location.hash = '#games'; try { G.render(); } catch (e) {} window.scrollTo(0, 0); return; }
    if (k === 'folder') { var f = $('#phFolder'); f.hidden = false; folderPaint(); return; }
    if (k === 'wall') { var w = $('#phWall'); w.hidden = false; wallPaint(); return; }
    if (k === 'wallclose') { $('#phWall').hidden = true; return; }
    if (k.indexOf('life:') === 0) { $('#phFolder').hidden = true; if (window.WQ_OS) WQ_OS.solo(k.slice(5)); return; }
    G.tray(k); // Study, Flee!, Check-in, Scroll open full screen over the phone (game.js showTray)
  }
  function onClick(e) {
    var wpb = e.target.closest('[data-wp]');
    if (wpb) { P().wp = wpb.getAttribute('data-wp'); G.persist(); paint(); wallPaint(); return; }
    var b = e.target.closest('[data-p]');
    if (b) { open(b.getAttribute('data-p')); return; }
    // a tap outside the folder or wallpaper box closes it
    if (e.target.id === 'phFolder' || e.target.id === 'phWall') e.target.hidden = true;
  }
  function build() {
    root = document.createElement('div'); root.id = 'phone'; root.hidden = true;
    root.innerHTML = '<div class="ph-screen"><div class="ph-status"><span id="phTime"></span><span class="ph-isle"></span><span class="ph-bat" aria-hidden="true"><i></i></span></div>' +
      '<div class="ph-grid" id="phGrid"></div><div class="ph-dock" id="phDock"></div>' +
      '<div class="ph-folder" id="phFolder" hidden></div><div class="ph-folder" id="phWall" hidden></div></div>';
    document.body.appendChild(root);
    root.addEventListener('click', onClick);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root && !root.hidden) { $('#phFolder').hidden = true; $('#phWall').hidden = true; } });
  }
  function show() {
    if (!root) build();
    if (window.WQ_OS && WQ_OS.isOpen()) WQ_OS.hide();
    try { if (G.tab() === 'games') location.hash = '#today'; } catch (e) {}
    root.hidden = false; document.body.classList.add('phone-on');
    $('#phFolder').hidden = true; $('#phWall').hidden = true;
    paint();
    clearInterval(clockT); clockT = setInterval(function () { if (root.hidden) return; clock(); }, 15000);
  }
  function hide() { if (!root) return; root.hidden = true; document.body.classList.remove('phone-on'); clearInterval(clockT); }
  function init() {
    G = window.WQ_GAME; if (!G) return;
    build();
    var t = ''; try { t = G.tab(); } catch (e) {}
    if (t !== 'games') show(); // the phone is the first screen
    document.addEventListener('visibilitychange', function () { if (!document.hidden) paint(); });
    setInterval(paint, 30000);
  }
  window.WQ_PHONE = { show: show, hide: hide, paint: paint, isOpen: function () { return !!root && !root.hidden; } };
  if (window.WQ_GAME) init(); else document.addEventListener('wq-ready', init);
})();
