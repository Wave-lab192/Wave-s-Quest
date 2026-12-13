/* Update 42: Wave's Room.
   Your real room from above. Your character walks around, you tap furniture for a menu of things to do,
   and when you leave it alone for a while it walks to your next quest on its own, like a gentle guide.
   The room never pays XP or Gold: rewards still come from the quests inside Tabernacle OS (the monitor).
   Art comes from js/home_art.js (WQ_ROOM, built by tools/room/build.js). Save lives in S.home. */
(function () {
  'use strict';
  var A = window.WQ_ROOM;
  if (!A) return;
  var G = null; // window.WQ_GAME, set when the game is ready
  var RW = A.w, RH = A.h, FL = A.floor, M = A.marks || {};
  // update 44: the room is a small 3D model. You walk on the floor in centimetres (x across, y = depth from
  // the back wall); proj() turns a floor point into a screen pixel with the same camera that drew the room.
  var AFK_MS = 45000, SPEED = 105, CELL = 8;
  var CAM = A.cam, CE = CAM.E;
  function v3sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function v3dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function v3norm(a) { var l = Math.sqrt(v3dot(a, a)); return [a[0] / l, a[1] / l, a[2] / l]; }
  var CF = v3norm(v3sub(CAM.T, CE)), CR = v3norm([CF[1] * 0 - CF[2] * 1, CF[2] * 0 - CF[0] * 0, CF[0] * 1 - CF[1] * 0]);
  var CU = [CR[1] * CF[2] - CR[2] * CF[1], CR[2] * CF[0] - CR[0] * CF[2], CR[0] * CF[1] - CR[1] * CF[0]];
  function proj(x, h, z) { var d = v3sub([x, h, z], CE), zz = v3dot(d, CF); return [CAM.CX + CAM.F * v3dot(d, CR) / zz, CAM.CY - CAM.F * v3dot(d, CU) / zz]; }
  function unproj(sx, sy) { // screen pixel -> floor point (cm)
    var a = (sx - CAM.CX) / CAM.F, b = (CAM.CY - sy) / CAM.F, dir = [CF[0] + CR[0] * a + CU[0] * b, CF[1] + CR[1] * a + CU[1] * b, CF[2] + CR[2] * a + CU[2] * b];
    if (dir[1] >= -1e-6) return null; var t = -CE[1] / dir[1]; return [CE[0] + dir[0] * t, CE[2] + dir[2] * t];
  }
  function pxPerCm(x, z) { var a = proj(x, 0, z), b = proj(x, 100, z); return (a[1] - b[1]) / 100; }
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var now = function () { return Date.now(); };
  var OBJ = {}; A.objs.forEach(function (o) { OBJ[o.id] = o; });

  /* ---------- save ---------- */
  function H() {
    var S = G && G.S(); if (!S) return {};
    if (!S.home || typeof S.home !== 'object') S.home = {};
    var h = S.home;
    if (h.v !== 1) { h.v = 1; h.x = 120; h.y = 130; h.dir = 'down'; h.outfit = 'casual'; h.hat = false; h.lamp = false; h.fan = false; h.start = h.start || 'room'; h.gameLog = h.gameLog || {}; h.timer = null; h.play = null; }
    if (!h.gameLog) h.gameLog = {};
    if (h.room !== 2) { h.room = 2; h.x = 180; h.y = 200; h.timer = h.timer && h.timer.pos ? null : h.timer; } // new 3D room: old pixel spots don't fit
    return h;
  }
  function save() { if (G) G.persist(); }
  // tick a box in the Life Report (Daily Reality Check); '*/' picks Morning or Night by the clock
  function tick(k) { try { var O = window.WQ_OS; if (O) O.tick(k.indexOf('*/') === 0 ? O.part() + k.slice(1) : k); } catch (e) {} }

  /* ---------- images ---------- */
  function img(src) { var i = new Image(); i.src = src; return i; }
  var bgImg = img(A.bg), sheetImg = img(A.char.img);
  A.objs.forEach(function (o) { if (o.img) { o.im = img(o.img); o.im.onload = function () { var c = document.createElement('canvas'); c.width = o.w; c.height = o.h; var x = c.getContext('2d'); x.drawImage(o.im, 0, 0); try { o.alpha = x.getImageData(0, 0, o.w, o.h).data; } catch (e) { o.alpha = null; } }; } });

  // outfits are colour swaps of the shirt (w, W) and shorts (b, B, y)
  var OUTFITS = {
    casual: { name: 'Everyday', w: '#f3f1ea', W: '#c8c8cf', b: '#2f84a3', B: '#1f5c78', y: '#c6df4a' },
    uni: { name: 'Uni day', w: '#f7f7f3', W: '#cfd3da', b: '#262a34', B: '#171a21', y: '#262a34' },
    workout: { name: 'Workout', w: '#2c2c34', W: '#1b1b22', b: '#c8382f', B: '#962722', y: '#f3f1ea' },
    church: { name: 'Sunday best', w: '#e9e1cf', W: '#c4b99f', b: '#4a3a2a', B: '#352818', y: '#4a3a2a' },
    pajamas: { name: 'Pajamas', w: '#9fc4e8', W: '#7aa3cc', b: '#2b3f73', B: '#1d2c55', y: '#f3f1ea' }
  };
  var dressed = {};
  function hexRgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function sheetFor(outfit) {
    if (dressed[outfit]) return dressed[outfit];
    if (!sheetImg.complete || !sheetImg.naturalWidth) return null;
    var c = document.createElement('canvas'); c.width = sheetImg.naturalWidth; c.height = sheetImg.naturalHeight;
    var x = c.getContext('2d'); x.drawImage(sheetImg, 0, 0);
    var o = OUTFITS[outfit] || OUTFITS.casual, base = OUTFITS.casual;
    if (outfit !== 'casual') {
      var d = x.getImageData(0, 0, c.width, c.height), p = d.data, map = [];
      ['w', 'W', 'b', 'B', 'y'].forEach(function (k) { map.push([hexRgb(base[k]), hexRgb(o[k])]); });
      for (var i = 0; i < p.length; i += 4) {
        if (!p[i + 3]) continue;
        for (var m = 0; m < map.length; m++) { var f = map[m][0]; if (p[i] === f[0] && p[i + 1] === f[1] && p[i + 2] === f[2]) { p[i] = map[m][1][0]; p[i + 1] = map[m][1][1]; p[i + 2] = map[m][1][2]; break; } }
      }
      x.putImageData(d, 0, 0);
    }
    dressed[outfit] = c; return c;
  }

  /* ---------- walking grid (4 px cells) ---------- */
  var GW = Math.ceil(FL[2] / CELL), GH = Math.ceil(FL[3] / CELL), blocked = new Uint8Array(GW * GH);
  function buildGrid() {
    blocked.fill(0);
    for (var gy = 0; gy < GH; gy++) for (var gx = 0; gx < GW; gx++) {
      var x = gx * CELL + CELL / 2, y = gy * CELL + CELL / 2;
      if (x < FL[0] + 14 || x > FL[2] - 14 || y < FL[1] + 12 || y > FL[3] - 8) blocked[gy * GW + gx] = 1;
    }
    A.objs.forEach(function (o) {
      if (!o.block) return;
      var b = o.block, x0 = Math.floor((b[0] - 8) / CELL), x1 = Math.floor((b[0] + b[2] + 8) / CELL), y0 = Math.floor((b[1] - 4) / CELL), y1 = Math.floor((b[1] + b[3] + 6) / CELL);
      for (var gy = Math.max(0, y0); gy <= Math.min(GH - 1, y1); gy++) for (var gx = Math.max(0, x0); gx <= Math.min(GW - 1, x1); gx++) blocked[gy * GW + gx] = 1;
    });
  }
  buildGrid();
  function cellOf(x, y) { return [Math.max(0, Math.min(GW - 1, Math.floor(x / CELL))), Math.max(0, Math.min(GH - 1, Math.floor(y / CELL)))]; }
  function nearestFree(c) {
    if (!blocked[c[1] * GW + c[0]]) return c;
    for (var r = 1; r < 30; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
      if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
      var x = c[0] + dx, y = c[1] + dy; if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
      if (!blocked[y * GW + x]) return [x, y];
    }
    return c;
  }
  function findPath(x0, y0, x1, y1) {
    var s = nearestFree(cellOf(x0, y0)), t = nearestFree(cellOf(x1, y1));
    var si = s[1] * GW + s[0], ti = t[1] * GW + t[0];
    var came = new Int32Array(GW * GH).fill(-1), cost = new Float32Array(GW * GH).fill(1e9), open = [si];
    cost[si] = 0; came[si] = si;
    var hfn = function (i) { var x = i % GW, y = (i / GW) | 0; return Math.abs(x - t[0]) + Math.abs(y - t[1]); };
    var guard = 0;
    while (open.length && guard++ < 20000) {
      var bi = 0, bf = 1e9;
      for (var k = 0; k < open.length; k++) { var f = cost[open[k]] + hfn(open[k]); if (f < bf) { bf = f; bi = k; } }
      var cur = open.splice(bi, 1)[0];
      if (cur === ti) break;
      var cx = cur % GW, cy = (cur / GW) | 0;
      for (var d = 0; d < 8; d++) {
        var dx = [1, -1, 0, 0, 1, 1, -1, -1][d], dy = [0, 0, 1, -1, 1, -1, 1, -1][d];
        var nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        var ni = ny * GW + nx; if (blocked[ni]) continue;
        if (dx && dy && (blocked[cy * GW + nx] || blocked[ny * GW + cx])) continue;
        var nc = cost[cur] + (dx && dy ? 1.414 : 1);
        if (nc < cost[ni]) { cost[ni] = nc; came[ni] = cur; if (open.indexOf(ni) < 0) open.push(ni); }
      }
    }
    if (came[ti] < 0) return [[x1, y1]];
    var pts = [], i = ti;
    while (i !== si) { pts.push([(i % GW) * CELL + CELL / 2, ((i / GW) | 0) * CELL + CELL / 2]); i = came[i]; }
    pts.reverse();
    // straighten: keep only corners
    var out = [], prev = null;
    for (var j = 0; j < pts.length; j++) {
      var nx2 = pts[j + 1];
      if (!nx2 || !prev || (nx2[0] - pts[j][0]) !== (pts[j][0] - prev[0]) || (nx2[1] - pts[j][1]) !== (pts[j][1] - prev[1])) out.push(pts[j]);
      prev = pts[j];
    }
    var last = out[out.length - 1];
    if (!last || Math.abs(last[0] - x1) > 1 || Math.abs(last[1] - y1) > 1) { if (!blocked[cellOf(x1, y1)[1] * GW + cellOf(x1, y1)[0]]) out.push([x1, y1]); }
    return out;
  }

  /* ---------- the character ---------- */
  var me = { x: 180, y: 200, dir: 'down', path: [], walkT: 0, anim: null, hidden: false };
  var steps = [], curStep = null, stepT = 0, action = null; // action = { label, obj, steps }
  var lastInput = now(), guide = null, bubble = null, hiddenObj = {};

  function faceTo(x, y) { var dx = x - me.x, dy = y - me.y; me.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); }
  function walkTo(x, y) { me.path = findPath(me.x, me.y, x, y); }

  /* ---------- actions ---------- */
  // A step is one of: { walk: [x, y] } { face: 'up' } { anim: 'read', dur: secs } { timer: mins, anim } { away: 'text', dur } { fn: function }
  function run(label, list, objId) {
    stopAction(true);
    action = { label: label, obj: objId || null, started: now() };
    steps = list.slice(); curStep = null; guide = null; nextStep();
    showStatus();
  }
  function nextStep() {
    curStep = steps.shift() || null; stepT = 0;
    if (!curStep) { endAction(); return; }
    if (curStep.walk) { walkTo(curStep.walk[0], curStep.walk[1]); if (!me.path.length) { nextStep(); return; } }
    if (curStep.face) { me.dir = curStep.face; nextStep(); return; }
    if (curStep.fn) { curStep.fn(); nextStep(); return; }
    if (curStep.anim || curStep.away) {
      me.anim = curStep.anim || null; me.hidden = !!curStep.away;
      if (curStep.hide) hiddenObj[curStep.hide] = 1;
      if (curStep.pos) { me.x = curStep.pos[0]; me.y = curStep.pos[1]; }
      if (curStep.timer != null) {
        var h = H(); h.timer = { label: action.label, anim: curStep.anim || null, away: curStep.away || null, obj: action.obj, start: now(), end: curStep.timer > 0 ? now() + curStep.timer * 60000 : 0, pos: curStep.pos || null, hide: curStep.hide || null, play: !!curStep.play, kind: curStep.kind || null };
        if (curStep.play) h.play = { start: now(), end: h.timer.end };
        save();
      }
      if (curStep.say) say(curStep.say, curStep.timer != null ? 0 : (curStep.dur || 6) * 1000);
      showStatus();
    }
  }
  function endAction(cancelled) {
    var h = H();
    if (h.timer && h.timer.kind) logMins(h.timer.kind, h.timer.start, now());
    if (h.play) { logPlay(h.play.start, now()); if (!cancelled) say('Time’s up! You played ' + fmtMin(now() - h.play.start) + '. Back to the quests?', 9000); h.play = null; }
    else if (h.timer && !cancelled && h.timer.end) say('Done! Nice work with ' + h.timer.label.toLowerCase() + '.', 6000);
    h.timer = null; save();
    me.anim = null; me.hidden = false; hiddenObj = {}; action = null; steps = []; curStep = null;
    var cc = cellOf(me.x, me.y); if (blocked[cc[1] * GW + cc[0]]) { var c = nearestFree(cc); me.x = c[0] * CELL + CELL / 2; me.y = c[1] * CELL + CELL / 2; }
    showStatus();
  }
  function stopAction(silent) { if (action) endAction(true); if (!silent) showStatus(); }
  function logPlay(t0, t1) {
    var h = H(), mins = Math.max(0, Math.round((t1 - t0) / 60000)), d = G.today();
    h.gameLog[d] = (h.gameLog[d] || 0) + mins;
    var keys = Object.keys(h.gameLog).sort(); while (keys.length > 60) delete h.gameLog[keys.shift()];
  }
  function logMins(kind, t0, t1) {
    var h = H(), m = Math.max(0, Math.round((t1 - t0) / 60000)), d = G.today(); if (!m) return;
    if (!h.mins) h.mins = {}; if (!h.mins[d]) h.mins[d] = {};
    h.mins[d][kind] = (h.mins[d][kind] || 0) + m;
    var keys = Object.keys(h.mins).sort(); while (keys.length > 60) delete h.mins[keys.shift()];
  }
  function fmtMin(ms) { var m = Math.max(0, Math.round(ms / 60000)); return m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : m + ' min'; }
  function fmtClock(ms) { var s = Math.max(0, Math.round(ms / 1000)), m = Math.floor(s / 60); return (m >= 60 ? Math.floor(m / 60) + ':' + ('0' + (m % 60)).slice(-2) : m) + ':' + ('0' + (s % 60)).slice(-2); }

  // resume a timer that was running when the app was closed
  function resumeTimer() {
    var h = H(), t = h.timer; if (!t) return;
    if (t.end && now() >= t.end) { if (t.kind) logMins(t.kind, t.start, t.end); if (h.play) { logPlay(h.play.start, h.play.end || now()); say('Your play timer ended while you were away (' + fmtMin((h.play.end || now()) - h.play.start) + '). Time for something real?', 9000); h.play = null; } h.timer = null; save(); return; }
    action = { label: t.label, obj: t.obj, started: t.start };
    if (t.pos) { me.x = t.pos[0]; me.y = t.pos[1]; }
    me.anim = t.anim; me.hidden = !!t.away; if (t.hide) hiddenObj[t.hide] = 1;
    curStep = { anim: t.anim, away: t.away, timer: 1, resumed: true }; steps = [];
    if (t.obj === 'desk') me.dir = 'up';
  }

  /* ---------- what each thing does ---------- */
  var SP = function (id) { return OBJ[id].spot; };
  var DESK_SEAT = M.deskSeat, BED_POS = M.bedHead;
  var TIMES = { read: [5, 10, 20], workout: [5, 10, 20], play: [15, 30, 60, 0], nap: [20, 30], guitar: [15, 30] };
  function tOpt(label, mins, make) { return mins.map(function (m) { return { t: m ? m + ' min' : 'No limit', go: function () { make(m); } }; }); }

  function menuFor(id) {
    var o = OBJ[id], s = o && o.spot, h = H();
    switch (id) {
      case 'bible': case 'cabinet': return { title: 'Bible', opts: [
        { t: 'Read a chapter', go: function () { run('Reading the Bible', [{ walk: SP('bible') }, { face: 'left' }, { anim: 'read', dur: 30, say: 'Reading a chapter. Your turn: open your real Bible too.' }], 'bible'); } },
        { t: 'Pray', go: function () { run('Praying', [{ walk: SP('bible') }, { face: 'down' }, { anim: 'pray', dur: 25, say: 'Talking with God. Not by my strength, but His.' }, { fn: function () { tick('*/Prayer'); } }], 'bible'); } },
        { t: 'Read with me', sub: tOpt('Read', TIMES.read, function (m) { run('Bible reading', [{ walk: SP('bible') }, { face: 'left' }, { anim: 'read', timer: m, kind: 'bible', say: 'Reading with you for ' + m + ' minutes.' }], 'bible'); }) },
        { t: 'Open Scroll', go: function () { openOS('today', 'scroll'); } }
      ] };
      case 'frog': return { title: 'Frog bank', opts: [
        { t: 'Drop in coins', go: function () { run('Saving', [{ walk: SP('frog') }, { face: 'up' }, { anim: 'reach', dur: 4, say: 'Clink! Every coin counts. Tap Log money to put it in your Cash sheet.' }], 'frog'); } },
        { t: 'Log money', go: function () { run('Frog Bank', [{ walk: SP('frog') }, { face: 'up' }, { anim: 'reach', dur: 1.2 }, { fn: function () { if (window.WQ_OS) window.WQ_OS.app('money'); } }], 'frog'); } },
        { t: 'Open Storehouse', go: function () { openOS('today'); } }
      ] };
      case 'wardrobe': return { title: 'Wardrobe', opts: Object.keys(OUTFITS).map(function (k) {
        return { t: OUTFITS[k].name + (h.outfit === k ? ' ✓' : ''), go: function () { run('Changing clothes', [{ walk: SP('wardrobe') }, { face: 'up' }, { anim: 'reach', dur: 2 }, { fn: function () { H().outfit = k; save(); } }, { face: 'down' }, { anim: 'spin', dur: 1.2, say: OUTFITS[k].name + ' on!' }], 'wardrobe'); } };
      }) };
      case 'desk': case 'chair': return { title: 'Computer', opts: [
        { t: 'Open desktop', go: function () { run('Opening Tabernacle OS', [{ walk: DESK_SEAT }, { face: 'up' }, { anim: 'sit', pos: DESK_SEAT, dur: 0.8 }, { fn: function () { openOS(); } }, { face: 'up' }, { anim: 'sit', pos: DESK_SEAT, dur: 1 }], 'desk'); } },
        { t: 'Play games', sub: tOpt('Play', TIMES.play, function (m) { run('Gaming', [{ walk: DESK_SEAT }, { face: 'up' }, { anim: 'game', pos: DESK_SEAT, timer: m, play: true, say: m ? 'Game time: ' + m + ' minutes. I’ll stand up when it’s over.' : 'Gaming with no limit. I’m keeping count.' }], 'desk'); }) },
        { t: 'Study', sub: tOpt('Study', TIMES.read, function (m) { run('Studying', [{ walk: DESK_SEAT }, { face: 'up' }, { anim: 'sit', pos: DESK_SEAT, timer: m, kind: 'study', say: 'Studying with you for ' + m + ' minutes.' }], 'desk'); }) }
      ] };
      case 'bag': return { title: 'Bag', opts: [
        { t: 'Pack my bag', go: function () { run('Packing', [{ walk: SP('bag') }, { face: 'up' }, { anim: 'reach', dur: 5, say: 'Packing for tomorrow. Future you says thanks.' }], 'bag'); } },
        { t: 'Head out', sub: ['Uni', 'Tutoring', 'Errands'].map(function (w) { return { t: w, go: function () { goOut(w === 'Errands' ? 'Out on errands' : 'At ' + w.toLowerCase(), 'bag'); } }; }) }
      ] };
      case 'broom': return { title: 'Broom', opts: [
        { t: 'Sweep the floor', go: function () { run('Sweeping', [{ walk: SP('broom') }, { face: 'up' }, { anim: 'reach', dur: 1 }, { walk: M.sweep }, { anim: 'sweep', hide: 'broom', dur: 14, say: 'Sweeping up. A clean room is a calm mind.' }, { walk: SP('broom') }, { face: 'up' }, { anim: 'reach', dur: 1 }], 'broom'); } }
      ] };
      case 'hat': return { title: 'Cowboy hat', opts: [
        { t: h.hat ? 'Take off hat' : 'Put on hat', go: function () { run('Hat', [{ walk: SP('hat') }, { face: 'up' }, { anim: 'reach', dur: 1.5 }, { fn: function () { H().hat = !H().hat; save(); } }, { face: 'down' }, { anim: 'spin', dur: 1, say: H().hat ? 'Yeehaw. Adventure time.' : 'Hat back on the wall.' }], 'hat'); } },
        { t: 'Go on an adventure', go: function () { openOS('brave'); } }
      ] };
      case 'doorL': return { title: 'Door', opts: [
        { t: 'Brush teeth', go: function () { tick('*/Brushes'); goAway('Brushing teeth', 'doorL', 120); } },
        { t: 'Shower', go: function () { goAway('Showering', 'doorL', 600); } },
        { t: 'Toilet', go: function () { goAway('Bathroom break', 'doorL', 300); } }
      ] };
      case 'doorR': return { title: 'Door', opts: [
        { t: 'Balcony gym', sub: ['Pull-ups', 'Dumbbells'].map(function (w) { return { t: w, go: function () { goAway(w + ' on the balcony', 'doorR', 900); } }; }) },
        { t: 'Downstairs', sub: [['Ride the bike', 1800], ['Weighted bar', 900], ['Kitchen: eat', 1200], ['Kitchen: water', 60]].map(function (w) { return { t: w[0], go: function () { goAway(w[0], 'doorR', w[1]); } }; }) },
        { t: 'Go outside', go: function () { goOut('Out the front gate', 'doorR'); } }
      ] };
      case 'window': return { title: 'Window', opts: [
        { t: 'Look outside', go: function () { run('Looking outside', [{ walk: SP('window') }, { face: 'up' }, { anim: 'stand', dur: 8, say: 'Fresh air and sunlight. Thank You for today.' }], 'window'); } }
      ] };
      case 'bin': return { title: 'Bin', opts: [
        { t: 'Take out trash', go: function () { run('Taking out the trash', [{ walk: SP('bin') }, { face: 'right' }, { anim: 'reach', dur: 2 }, { walk: SP('doorR') }, { face: 'up' }, { away: 'Taking out the trash', dur: 8 }], 'bin'); } },
        { t: 'Throw away an urge', go: function () { run('Flee!', [{ walk: SP('bin') }, { face: 'right' }, { anim: 'reach', dur: 1.5 }, { fn: function () { G.tray('flee'); } }], 'bin'); } }
      ] };
      case 'bed': return { title: 'Bed', opts: [
        { t: 'Sleep', go: function () { run('Sleeping', [{ walk: SP('bed') }, { anim: 'sleep', pos: BED_POS, timer: 0, say: 'Good night. Rest is part of the mission.' }], 'bed'); } },
        { t: 'Nap', sub: tOpt('Nap', TIMES.nap, function (m) { run('Napping', [{ walk: SP('bed') }, { anim: 'sleep', pos: BED_POS, timer: m, say: 'Power nap: ' + m + ' minutes.' }], 'bed'); }) },
        { t: 'Make the bed', go: function () { run('Making the bed', [{ walk: SP('bed') }, { face: 'right' }, { anim: 'reach', dur: 6, say: 'Bed made. First win of the day.' }], 'bed'); } },
        { t: 'Talk to God', go: function () { run('Check-in', [{ walk: SP('bed') }, { anim: 'sleep', pos: BED_POS, dur: 2 }, { fn: function () { G.tray('valve'); } }, { anim: 'sleep', pos: BED_POS, dur: 6 }], 'bed'); } }
      ] };
      case 'guitar': case 'amp': return { title: 'Guitar', opts: [
        { t: 'Practice', go: function () { run('Guitar practice', [{ walk: SP('guitar') }, { face: 'down' }, { anim: 'guitar', hide: 'guitar', dur: 30, say: 'Practicing. Small daily reps become songs.' }], 'guitar'); } },
        { t: 'Play with me', sub: tOpt('Guitar', TIMES.guitar, function (m) { run('Guitar practice', [{ walk: SP('guitar') }, { face: 'down' }, { anim: 'guitar', hide: 'guitar', timer: m, kind: 'guitar', say: 'Grab your real guitar. ' + m + ' minutes, let’s go.' }], 'guitar'); }) },
        { t: 'Write a song', go: function () { run('Songwriting', [{ walk: SP('guitar') }, { face: 'down' }, { anim: 'guitar', hide: 'guitar', dur: 25, say: 'Writing a song. Start with one honest line.' }], 'guitar'); } }
      ] };
      case 'lamp': return { title: 'Lamp', opts: [
        { t: h.lamp ? 'Turn off' : 'Turn on', go: function () { run('Lamp', [{ walk: SP('lamp') }, { face: 'right' }, { anim: 'reach', dur: 0.8 }, { fn: function () { H().lamp = !H().lamp; save(); } }], 'lamp'); } }
      ] };
      case 'fan': return { title: 'Fan', opts: [
        { t: h.fan ? 'Turn off' : 'Turn on', go: function () { run('Fan', [{ walk: M.fanUse }, { face: 'up' }, { anim: 'reach', dur: 0.8 }, { fn: function () { H().fan = !H().fan; save(); } }], 'fan'); } }
      ] };
      case 'bottle': return { title: 'Water bottle', opts: [
        { t: 'Drink water', go: function () { run('Drinking water', [{ walk: SP('bottle') }, { face: 'right' }, { anim: 'drink', hide: 'bottle', dur: 5, say: 'Gulp. Hydrated.' }, { fn: function () { tick('Morning/H20'); } }], 'bottle'); } }
      ] };
      case 'clock': return { title: 'Clock', opts: [{ t: 'What time is it?', go: function () { say('It’s ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + '. ' + nextHint(), 7000); } }] };
      case 'me': return { title: 'Me', opts: [
        { t: 'Workout', sub: [['Push-ups', 'pushup'], ['Crunches', 'crunch'], ['Squats', 'squat'], ['Jumping jacks', 'jacks']].map(function (w) {
          return { t: w[0], sub: tOpt(w[0], TIMES.workout, function (m) { run(w[0], [{ walk: M.workout }, { face: 'right' }, { anim: w[1], timer: m, kind: 'workout', say: w[0] + ' with you for ' + m + ' minutes. Go!' }]); }) };
        }) },
        { t: 'What’s next?', go: function () { startGuide(true); } },
        { t: 'Stretch', go: function () { run('Stretching', [{ anim: 'jacks', dur: 8, say: 'Stretch it out.' }, { fn: function () { tick('*/Stretch'); } }]); } }
      ] };
    }
    return null;
  }
  function goAway(label, door, secs) { run(label, [{ walk: SP(door) }, { face: 'up' }, { away: label, timer: secs / 60 }], door); }
  function goOut(label, door) { run(label, [{ walk: SP(door) }, { face: 'up' }, { away: label, timer: 0 }], door); }

  /* ---------- guide: walk to the next quest when you're away ---------- */
  var ROUTE = { teeth: 'doorL', scripture: 'bible', luke: 'bible', ledger: 'frog', workout: 'me', gate: null };
  var REALM = { F: 'bible', B: 'me', M: 'desk', C: 'guitar', K: 'doorR', T: 'frog' };
  function nextQuest() { try { return G.board().filter(function (q) { return !q.done; })[0] || null; } catch (e) { return null; } }
  function nextHint() { var q = nextQuest(); return q ? 'Next up: ' + short(q.text) : 'All of today’s quests are cleared!'; }
  function short(t) { t = String(t || '').replace(/\s+/g, ' '); return t.length > 90 ? t.slice(0, 88) + '…' : t; }
  function startGuide(asked) {
    if (action) return;
    var hr = new Date().getHours(), q = nextQuest(), target, text;
    if (hr >= 23 || hr < 5) { target = 'bed'; text = 'It’s late. Sleep is a quest too: phone down, lights off.'; }
    else if (q) { target = ROUTE[q.id] || REALM[q.realm] || 'desk'; text = 'Next up: ' + short(q.text); }
    else { target = 'guitar'; text = 'Every quest is done today. Rest, create, or help someone.'; }
    var spot = target === 'me' ? [104, 140] : (OBJ[target] && OBJ[target].spot) || [150, 130];
    guide = { target: target, text: text, q: q };
    walkTo(spot[0], spot[1]);
    guide.arrive = function () { if (OBJ[target] && OBJ[target].face) me.dir = OBJ[target].face; say(text, 0, q ? { t: 'Open quests', go: function () { openOS('today'); } } : null); };
    if (!me.path.length) { guide.arrive(); guide.arrive = null; }
    if (asked) lastInput = now();
  }

  /* ---------- DOM ---------- */
  var root, cv, ctx, stage, bub, menuEl, statusEl, kwin, kctx, timeEl, goldEl, osbar;
  function build() {
    root = document.createElement('div'); root.id = 'home'; root.setAttribute('aria-label', 'Wave’s Room');
    root.innerHTML =
      '<div class="hm-top"><div class="hm-ttl"><b>Wave’s Room</b><span id="hmTime"></span></div>' +
      '<div class="hm-right"><span class="hm-gold" id="hmGold"></span><button class="hm-knight" id="hmKnight" aria-label="Open the Knight’s battle"><canvas id="hmKcv" width="160" height="64"></canvas></button></div></div>' +
      '<div class="hm-stage" id="hmStage"><canvas id="hmCv" width="' + RW + '" height="' + RH + '" role="img" aria-label="Your room. Tap furniture to use it, tap the floor to walk."></canvas>' +
      '<div class="hm-bub" id="hmBub" hidden></div><div class="hm-menu" id="hmMenu" hidden></div></div>' +
      '<div class="hm-status" id="hmStatus"></div>';
    document.body.appendChild(root);
    osbar = document.createElement('div'); osbar.id = 'osbar'; osbar.hidden = true;
    osbar.innerHTML = '<span class="os-logo">✝ Tabernacle OS</span><button class="btn small" id="osRoom">⌂ My room</button>';
    document.body.insertBefore(osbar, document.body.firstChild);
    cv = $('#hmCv'); ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
    stage = $('#hmStage'); bub = $('#hmBub'); menuEl = $('#hmMenu'); statusEl = $('#hmStatus');
    kwin = $('#hmKcv'); kctx = kwin.getContext('2d'); kctx.imageSmoothingEnabled = false; timeEl = $('#hmTime'); goldEl = $('#hmGold');
    cv.addEventListener('pointerdown', onTap);
    $('#hmKnight').addEventListener('click', function () { openOS('boss'); });
    $('#osRoom').addEventListener('click', function () { openRoom(); });
    statusEl.addEventListener('click', function (e) { var b = e.target.closest('[data-hm]'); if (!b) return; var k = b.getAttribute('data-hm'); lastInput = now(); if (k === 'stop') { stopAction(); say('Okay, stopped.', 3000); } else if (k === 'back') { stopAction(); } });
    bub.addEventListener('click', function (e) { var b = e.target.closest('[data-bub]'); if (b && bubble && bubble.btn) { bubble.btn.go(); hideBubble(); } });
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-act="homestart"]'); if (!b) return; H().start = b.getAttribute('data-k'); save(); if (G) G.render(); });
    window.addEventListener('resize', fit); fit();
  }
  function fit() {
    if (!stage) return;
    var top = 64, bot = 58, aw = window.innerWidth - 12, ah = window.innerHeight - top - bot;
    var k = Math.min(aw / RW, ah / RH); if (k >= 2) k = Math.floor(k * 2) / 2;
    cv.style.width = Math.floor(RW * k) + 'px'; cv.style.height = Math.floor(RH * k) + 'px';
  }
  function toRoom(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * RW, (e.clientY - r.top) / r.height * RH]; }
  function toScreen(x, y) { var r = cv.getBoundingClientRect(), s = stage.getBoundingClientRect(); return [r.left - s.left + x / RW * r.width, r.top - s.top + y / RH * r.height]; }

  function hitObj(x, y) {
    // you first
    var mb = me.box; if (!me.hidden && mb && x >= mb[0] && x <= mb[2] && y >= mb[1] && y <= mb[3]) return 'me';
    var list = A.objs.slice().sort(function (a, b) { var sa = a.w * a.h < 600, sb = b.w * b.h < 600; return sa !== sb ? (sa ? -1 : 1) : b.base - a.base; }); // small things sitting on furniture win
    for (var i = 0; i < list.length; i++) {
      var o = list[i]; if (o.id === 'chair' && false) continue;
      if (x < o.x - 3 || y < o.y - 3 || x >= o.x + o.w + 3 || y >= o.y + o.h + 3) continue;
      if (o.alpha && !o.floor && !solidNear(o, x - o.x, y - o.y, 3)) continue;
      if (!o.img && !o.wall) continue;
      var mid = o.menu || o.id; if (!menuFor(mid)) continue; if (mid !== o.id) return mid === 'cabinet' ? 'bible' : mid;
      return o.id === 'cabinet' ? 'bible' : o.id === 'chair' ? 'desk' : o.id === 'amp' ? 'guitar' : o.id;
    }
    return null;
  }
  // thin things (broom, lamp pole) are easy to miss, so a tap counts if it lands within a few pixels
  function solidNear(o, lx, ly, r) {
    for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
      var x = Math.floor(lx + dx), y = Math.floor(ly + dy); if (x < 0 || y < 0 || x >= o.w || y >= o.h) continue;
      if (o.alpha[(y * o.w + x) * 4 + 3]) return true;
    }
    return false;
  }
  function onTap(e) {
    e.preventDefault(); lastInput = now(); guide = null;
    var p = toRoom(e), id = hitObj(p[0], p[1]);
    if (!menuEl.hidden) { closeMenu(); return; }
    if (id) { openMenu(id, p); flash = { id: id, t: 0.35 }; return; }
    if (action && !(curStep && curStep.timer != null)) stopAction(true);
    if (action && curStep && curStep.timer != null) { say('Busy: ' + action.label.toLowerCase() + '. Tap Stop below to end it.', 3500); return; }
    var fp = unproj(p[0], p[1]); if (!fp) return;
    hideBubble(); walkTo(Math.max(0, Math.min(FL[2], fp[0])), Math.max(0, Math.min(FL[3], fp[1])));
  }
  var flash = null;
  function openMenu(id, p, sub, title) {
    var m = sub ? { title: title, opts: sub } : menuFor(id); if (!m) return;
    var o = OBJ[id], cx = id === 'me' ? me.x : o.x + o.w / 2, cy = id === 'me' ? me.y - 14 : Math.max(o.y + 8, Math.min(o.y + o.h / 2, RH - 20));
    var sc = toScreen(cx, cy), n = m.opts.length, R = 70 + Math.max(0, n - 4) * 9, w = stage.clientWidth, h = stage.clientHeight;
    sc[0] = Math.max(R * 1.25 + 64, Math.min(w - R * 1.25 - 64, sc[0])); sc[1] = Math.max(R * 0.78 + 26, Math.min(h - R * 0.78 - 26, sc[1]));
    var html = '<div class="hm-mt" style="left:' + sc[0] + 'px;top:' + sc[1] + 'px">' + esc(m.title) + '</div>';
    m.opts.forEach(function (op, i) {
      var a = n === 1 ? -Math.PI / 2 : -Math.PI / 2 + i * (2 * Math.PI / n);
      var x = sc[0] + Math.cos(a) * R * 1.25, y = sc[1] + Math.sin(a) * R * 0.78;
      html += '<button class="hm-opt" data-i="' + i + '" style="left:' + x + 'px;top:' + y + 'px;animation-delay:' + (i * 25) + 'ms">' + esc(op.t) + (op.sub ? ' \u203A' : '') + '</button>';
    });
    menuEl.innerHTML = html; menuEl.hidden = false; var opened = now();
    menuEl.onclick = function (e) {
      if (now() - opened < 250) return; // the same tap's click lands here on touch screens
      var b = e.target.closest('.hm-opt'); if (!b) { closeMenu(); return; }
      var op = m.opts[+b.getAttribute('data-i')]; lastInput = now();
      if (op.sub) { openMenu(id, p, op.sub, op.t); return; }
      closeMenu(); hideBubble(); op.go();
    };
  }
  function closeMenu() { menuEl.hidden = true; menuEl.innerHTML = ''; }
  function say(text, ms, btn) { bubble = { text: text, until: ms ? now() + ms : 0, btn: btn || null }; bub.innerHTML = esc(text) + (btn ? '<button class="btn small" data-bub="1">' + esc(btn.t) + '</button>' : ''); bub.hidden = false; }
  function hideBubble() { bubble = null; bub.hidden = true; }
  function showStatus() {
    if (!statusEl) return;
    var h = H(), d = G ? G.today() : '', played = (h.gameLog && h.gameLog[d]) || 0, html = '';
    if (action) {
      var t = h.timer, left = t && t.end ? t.end - now() : 0, el = t ? now() - t.start : 0;
      html = '<span class="hm-doing"><b>' + esc(action.label) + '</b>' + (t ? ' · ' + (t.end ? fmtClock(left) + ' left' : fmtClock(el) + (t.play ? ' played' : '')) : '') + '</span>' +
        '<button class="btn small ghost" data-hm="' + (t && t.away ? 'back' : 'stop') + '">' + (t && t.away ? 'I’m back' : 'Stop') + '</button>';
    } else html = '<span class="hm-doing">' + (guide ? 'Guiding you to your next quest' : 'Tap furniture to use it, tap the floor to walk, tap yourself for workouts') + '</span>';
    if (played || (h.play)) { var live = h.play ? Math.round((now() - h.play.start) / 60000) : 0; html += '<span class="hm-play">🎮 today: ' + fmtMin((played + live) * 60000) + '</span>'; }
    statusEl.innerHTML = html;
  }

  /* ---------- Tabernacle OS (the desktop inside the monitor) ---------- */
  var inOS = false;
  function leaveRoom() {
    inOS = true; root.hidden = true; osbar.hidden = false; document.body.classList.add('in-os');
    if (action && action.obj === 'desk' && !(H().timer)) endAction(true);
    window.scrollTo(0, 0);
  }
  // no tab: the Tabernacle OS desktop. A tab or tray: straight into the game.
  function openOS(tab, tray) {
    leaveRoom();
    var O = window.WQ_OS;
    if (!tab && !tray && O) { O.desk(); return; }
    if (O) O.hide();
    if (tab) location.hash = '#' + tab; else if (G) G.render();
    if (tray && G) setTimeout(function () { G.tray(tray); }, 60);
  }
  function openRoom() {
    if (window.WQ_OS) window.WQ_OS.hide();
    inOS = false; root.hidden = false; osbar.hidden = true; document.body.classList.remove('in-os');
    lastInput = now(); fit(); showStatus();
    if (!action) setTimeout(function () { if (!action && !inOS) startGuide(); }, 1200);
  }

  /* ---------- drawing ---------- */
  var FW = A.char.fw, FHh = A.char.fh, ROWS = { down: 0, up: 1, right: 2, left: 2 };
  function drawFrame(sh, dir, f, x, y, opt) {
    opt = opt || {};
    var row = ROWS[dir], sx = f * FW, sy = row * FHh, flip = dir === 'left';
    var cut = opt.cut || 0;
    dctx.save();
    if (flip) { dctx.translate(Math.round(x) + FW / 2, 0); dctx.scale(-1, 1); dctx.drawImage(sh, sx, sy, FW, FHh - cut, 0, Math.round(y) - FHh + (opt.dy || 0), FW, FHh - cut); }
    else dctx.drawImage(sh, sx, sy, FW, FHh - cut, Math.round(x) - FW / 2, Math.round(y) - FHh + (opt.dy || 0), FW, FHh - cut);
    dctx.restore();
  }
  function P(x, y, w, h, c) { dctx.fillStyle = c; dctx.fillRect(Math.round(x), Math.round(y), w, h); }
  // a 2 px limb with a dark outline, from (x0, y0) to (x1, y1)
  function limb(x0, y0, x1, y1, c) {
    var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), i, px, py;
    for (i = 0; i <= n; i++) { px = x0 + (x1 - x0) * i / n; py = y0 + (y1 - y0) * i / n; P(px - 1, py - 1, 4, 4, '#241a18'); }
    for (i = 0; i <= n; i++) { px = x0 + (x1 - x0) * i / n; py = y0 + (y1 - y0) * i / n; P(px, py, 2, 2, c); }
  }
  function drawHat(x, y) { P(x - 5, y - 26, 10, 4, '#6b4a32'); P(x - 4, y - 28, 8, 2, '#8a6446'); P(x - 8, y - 23, 16, 2, '#4e3321'); P(x - 5, y - 24, 10, 1, '#2b1d13'); }

  function drawMe(t) {
    var sh = sheetFor(H().outfit || 'casual'); if (!sh || me.hidden) return;
    var x = 32, y = 74, a = me.anim, walking = me.path.length > 0;
    var f = walking ? Math.floor(me.walkT * 8) % 4 : 0, ph = Math.floor(t * 2.5) % 2;
    if (!a || a === 'stand' || walking) { drawFrame(sh, me.dir, f, x, y); if (H().hat) drawHat(x, y + (f % 2 ? -1 : 0)); return; }
    if (a === 'sit' || a === 'game') { drawFrame(sh, 'up', 0, x, y - 4, { cut: 9, dy: a === 'game' ? 0 : (Math.floor(t * 4) % 2) }); return; }
    if (a === 'read') { drawFrame(sh, 'down', 0, x, y); P(x - 4, y - 9, 8, 5, '#2c1f1a'); P(x - 3, y - 9, 6, 1, '#efe6cf'); P(x, y - 9, 1, 5, '#46322a'); if (Math.floor(t / 4) % 2) P(x - 3, y - 9, 3, 1, '#ffffff'); return; }
    if (a === 'pray') { drawFrame(sh, 'down', 0, x, y + 3, { cut: 3 }); P(x - 1, y - 11, 2, 3, '#c98f66'); if (Math.floor(t * 2) % 3 === 0) { P(x + 6, y - 28, 1, 1, '#ffe39a'); P(x - 7, y - 24, 1, 1, '#ffe39a'); } return; }
    if (a === 'reach') { drawFrame(sh, me.dir, ph ? 1 : 0, x, y - ph); return; }
    if (a === 'spin') { drawFrame(sh, ['down', 'right', 'up', 'left'][Math.floor(t * 10) % 4], 0, x, y); if (H().hat) drawHat(x, y); return; }
    if (a === 'drink') { drawFrame(sh, 'down', 0, x, y); P(x + 2, y - 18, 3, 7, '#9cc9cf'); P(x + 2, y - 19, 3, 1, '#45b05a'); return; }
    if (a === 'guitar') {
      drawFrame(sh, 'down', 0, x, y);
      P(x - 6, y - 13, 9, 6, '#17171a'); P(x - 7, y - 12, 11, 4, '#17171a'); P(x - 4, y - 11, 2, 2, '#7ed08a'); P(x + 3, y - 14, 6, 2, '#dcc9a0'); P(x + 8, y - 15, 2, 2, '#b39e72');
      P(x - 2 + (ph ? 1 : -1), y - 12 + ph, 2, 2, '#c98f66'); if (Math.floor(t * 3) % 2) P(x - 10, y - 22 - ph, 2, 3, '#f2d34a'); return;
    }
    if (a === 'sweep') {
      var sx = Math.sin(t * 2.2) * 14, d = Math.cos(t * 2.2) > 0 ? 'right' : 'left'; me.dir = d;
      drawFrame(sh, d, Math.floor(t * 6) % 4, x + sx, y);
      var bx = x + sx + (d === 'right' ? 6 : -6); dctx.fillStyle = '#3a7cc8';
      for (var i = 0; i < 14; i++) P(bx + (d === 'right' ? i * 0.4 : -i * 0.4), y - 16 + i, 1, 1, '#3a7cc8');
      P(bx + (d === 'right' ? 4 : -9), y - 2, 6, 3, '#c47a3a'); return;
    }
    if (a === 'pushup' || a === 'crunch') { drawFloorMove(sh, a, x, y, t); return; }
    if (a === 'squat') { var down = Math.floor(t * 1.2) % 2; drawFrame(sh, 'down', 0, x, y + (down ? 4 : 0), { cut: down ? 4 : 0 }); if (down) { P(x - 8, y - 15, 3, 2, '#c98f66'); P(x + 5, y - 15, 3, 2, '#c98f66'); } return; }
    if (a === 'jacks') {
      var up = Math.floor(t * 2.4) % 2;
      if (!up) { drawFrame(sh, 'down', 0, x, y); return; }
      // arms up and legs apart: head and body come from the sprite, the arms and legs are drawn fresh
      limb(x - 3, y - 7, x - 6, y - 1, '#c98f66'); limb(x + 2, y - 7, x + 5, y - 1, '#c98f66');
      dctx.save(); dctx.beginPath(); dctx.rect(x - 5, y - 40, 10, 33); dctx.clip(); drawFrame(sh, 'down', 0, x, y - 2); dctx.restore();
      limb(x - 4, y - 16, x - 8, y - 28, '#c98f66'); limb(x + 3, y - 16, x + 7, y - 28, '#c98f66');
      return;
    }
    drawFrame(sh, me.dir, 0, x, y);
  }
  function drawFloorMove(sh, a, x, y, t) {
    var ph = Math.floor(t * (a === 'pushup' ? 1.6 : 1.3)) % 2, skin = '#c98f66', o = OUTFITS[H().outfit] || OUTFITS.casual;
    P(x - 14, y - 2, 30, 3, 'rgba(0,0,0,0.18)');
    if (a === 'pushup') {
      var lift = ph ? 0 : 3;
      for (var i = 0; i < 9; i++) P(x - 13 + i, y - 3 - Math.round(i * lift / 18), 1, 2, i < 4 ? skin : o.b);            // legs
      for (var j = 0; j < 9; j++) P(x - 4 + j, y - 4 - Math.round((9 + j) * lift / 18) - 1, 1, 3, o.w);                   // body
      P(x + 5, y - 7 - lift, 5, 5, '#1d1a20'); P(x + 8, y - 5 - lift, 2, 2, skin);                                          // head
      P(x + 4, y - 4 - lift, 1, 4 + lift, skin);                                                                             // arm
    } else {
      P(x - 13, y - 3, 8, 2, skin); P(x - 8, y - 5, 3, 3, o.b); P(x - 6, y - 4, 4, 2, o.b);
      if (ph) { P(x - 3, y - 8, 4, 5, o.w); P(x, y - 13, 5, 5, '#1d1a20'); P(x + 3, y - 11, 2, 2, skin); }
      else { P(x - 3, y - 4, 9, 3, o.w); P(x + 6, y - 6, 5, 5, '#1d1a20'); P(x + 9, y - 4, 2, 2, skin); }
    }
  }

  // the character is drawn small (16 x 28), smoothed 4x with Scale2x twice, then placed with perspective
  var cCv = document.createElement('canvas'); cCv.width = 64; cCv.height = 80; var cctx = cCv.getContext('2d');
  var bigCv = document.createElement('canvas'); bigCv.width = 256; bigCv.height = 320; var bctx = bigCv.getContext('2d');
  var dctx = null;
  function scale2x(src, w, h) {
    var out = new Uint32Array(w * h * 4), W2 = w * 2;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var p = src[y * w + x], a = y > 0 ? src[(y - 1) * w + x] : p, b = x < w - 1 ? src[y * w + x + 1] : p, c = x > 0 ? src[y * w + x - 1] : p, d = y < h - 1 ? src[(y + 1) * w + x] : p;
      var o = (y * 2) * W2 + x * 2;
      out[o] = c === a && c !== d && a !== b ? a : p; out[o + 1] = a === b && a !== c && b !== d ? b : p;
      out[o + W2] = d === c && d !== b && c !== a ? c : p; out[o + W2 + 1] = b === d && b !== a && d !== c ? d : p;
    }
    return out;
  }
  function smooth4() {
    var d = cctx.getImageData(0, 0, 64, 80), s1 = scale2x(new Uint32Array(d.data.buffer), 64, 80), s2 = scale2x(s1, 128, 160);
    var img = bctx.createImageData(256, 320); new Uint32Array(img.data.buffer).set(s2); bctx.putImageData(img, 0, 0); return bigCv;
  }
  function charScale(x, z) { return pxPerCm(x, z) * A.char.cm / FHh / 4; }
  function paintMe(t) {
    if (me.hidden) { me.box = null; return; }
    if (me.anim === 'sleep') { paintSleep(t); return; }
    cctx.clearRect(0, 0, 64, 80); dctx = cctx; drawMe(t); dctx = ctx;
    var big = smooth4(), k = charScale(me.x, me.y), p = proj(me.x, 0, me.y);
    if (me.anim === 'sit' || me.anim === 'game') { var sp2 = proj(me.x, 44, me.y); p = [sp2[0], sp2[1] + 52 * k]; } // hips on the seat
    ctx.drawImage(big, Math.round(p[0] - 128 * k), Math.round(p[1] - 296 * k), Math.round(256 * k), Math.round(320 * k));
    me.box = [p[0] - 36 * k, p[1] - 124 * k, p[0] + 36 * k, p[1] + 8 * k]; me.head = [p[0], p[1] - 126 * k];
  }
  // sleeping: head on the pillow at the back of the mattress, blanket over you toward the front
  function paintSleep(t) {
    var sh = sheetFor(H().outfit || 'casual'); if (!sh) return;
    var hx = BED_POS[0], hz = BED_POS[1], X0 = M.bedX[0], X1 = M.bedX[1], Z1 = M.bedFoot[1], Y = 24;
    cctx.clearRect(0, 0, 64, 80); cctx.drawImage(sh, 0, 0, FW, 13, 24, 61, FW, 13);
    var big = smooth4(), k = charScale(hx, hz) * 0.7, hp = proj(hx, Y, hz);
    ctx.drawImage(big, Math.round(hp[0] - 128 * k), Math.round(hp[1] - 296 * k), Math.round(256 * k), Math.round(320 * k));
    var q = [proj(X0, Y, hz + 8), proj(X1, Y, hz + 8), proj(X1, Y - 6, Z1), proj(X0, Y - 6, Z1)];
    var poly = function (pts, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1])); for (var i = 1; i < pts.length; i++) ctx.lineTo(Math.round(pts[i][0]), Math.round(pts[i][1])); ctx.closePath(); ctx.fill(); };
    var lerp = function (a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
    var sub = function (u0, u1, v0, v1) { var a0 = lerp(q[0], q[3], v0), a1 = lerp(q[1], q[2], v0), b0 = lerp(q[0], q[3], v1), b1 = lerp(q[1], q[2], v1); return [lerp(a0, a1, u0), lerp(a0, a1, u1), lerp(b0, b1, u1), lerp(b0, b1, u0)]; };
    poly([[q[0][0] - 1, q[0][1] - 1], [q[1][0] + 1, q[1][1] - 1], [q[2][0] + 1, q[2][1] + 1], [q[3][0] - 1, q[3][1] + 1]], '#241a18');
    poly(q, '#f08cb4');
    poly(sub(0, 1, 0, 0.12), '#f7b2cf');
    poly(sub(0.12, 0.42, 0.25, 0.5), '#f2d34a'); poly(sub(0.55, 0.85, 0.55, 0.8), '#f0954a'); poly(sub(0.2, 0.45, 0.7, 0.9), '#9ad16a');
    poly(sub(0, 1, 0.97, 1), '#c96a92');
    var zt = (t * 0.8) % 3, zx = hp[0] + 14 + zt * 4, zy = hp[1] - 30 - zt * 7;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(zx), Math.round(zy), 5, 1); ctx.fillRect(Math.round(zx) + 3, Math.round(zy) + 1, 1, 1); ctx.fillRect(Math.round(zx) + 2, Math.round(zy) + 2, 1, 1); ctx.fillRect(Math.round(zx) + 1, Math.round(zy) + 3, 1, 1); ctx.fillRect(Math.round(zx), Math.round(zy) + 4, 5, 1);
    me.box = [Math.min(q[0][0], q[3][0]), hp[1] - 40 * k, Math.max(q[1][0], q[2][0]), q[2][1]]; me.head = [hp[0], hp[1] - 50 * k];
  }

  function drawWorld(t) {
    dctx = ctx;
    ctx.clearRect(0, 0, RW, RH);
    if (bgImg.complete) ctx.drawImage(bgImg, 0, 0);
    // live clock hands
    var d = new Date(), cc = M.clock || [0, 0], ma = d.getMinutes() / 60 * Math.PI * 2, ha = ((d.getHours() % 12) + d.getMinutes() / 60) / 12 * Math.PI * 2;
    for (var r = 0; r < 8; r++) P(cc[0] + Math.sin(ma) * r - 0.5, cc[1] - Math.cos(ma) * r - 0.5, 1, 1, '#241a18');
    for (var r2 = 0; r2 < 5; r2++) P(cc[0] + Math.sin(ha) * r2 - 0.5, cc[1] - Math.cos(ha) * r2 - 0.5, 2, 2, '#7a2a1a');
    var list = [];
    A.objs.forEach(function (o) { if (o.im && !hiddenObj[o.id]) list.push({ base: o.base, o: o }); });
    var mb = me.anim === 'sleep' ? OBJ.bed.base + 1 : me.anim === 'sit' || me.anim === 'game' ? OBJ.chair.base + 1 : proj(me.x, 0, me.y)[1];
    list.push({ base: mb, me: true });
    list.sort(function (a, b) { return a.base - b.base; });
    var hint = guide && !action ? guide.target : null;
    list.forEach(function (it) {
      if (it.me) { paintMe(t); return; }
      var o = it.o; ctx.drawImage(o.im, o.x, o.y);
      var glow = (flash && flash.id === (o.menu === 'cabinet' ? 'bible' : o.id)) ? 0.45 : (hint === o.id ? 0.12 + 0.12 * Math.sin(t * 4) : 0);
      if (glow > 0) { ctx.save(); ctx.globalAlpha = glow; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(o.im, o.x, o.y); ctx.restore(); }
      if (o.id === 'desk' && (me.anim === 'game' || me.anim === 'sit')) {
        var mr = M.monitor, gx = mr.x + 2, gy = mr.y + 2, gw = mr.w - 4, gh = mr.h - 4;
        if (me.anim === 'game') { var cols = ['#3b6fd8', '#d84a3b', '#3bd87a', '#d8c23b']; P(gx, gy, gw, gh, '#10131c'); for (var k = 0; k < 7; k++) P(gx + ((k * 7 + Math.floor(t * 9)) % (gw - 3)), gy + 1 + ((k * 5 + Math.floor(t * 5)) % (gh - 2)), 3, 2, cols[k % 4]); }
        else P(gx + 2, gy + 1 + Math.floor(t * 2) % (gh - 2), gw - 6, 1, '#d8d6a0');
      }
      if (o.id === 'fan' && H().fan) { var fh = M.fanHead, fa = t * 18; for (var b = 0; b < 3; b++) P(fh[0] + Math.cos(fa + b * 2.09) * 7 - 1, fh[1] + Math.sin(fa + b * 2.09) * 7 - 1, 3, 3, '#5ea865'); }
    });
    // night tint, lamp and window light
    var hr = d.getHours() + d.getMinutes() / 60, night = hr < 6 ? 1 : hr < 7 ? 7 - hr : hr > 19 ? Math.min(1, hr - 19) : 0;
    if (night > 0) {
      var L = nightLayer(H().lamp); ctx.save(); ctx.globalAlpha = 0.55 * night; ctx.drawImage(L, 0, 0); ctx.restore();
    } else if (H().lamp) { ctx.save(); ctx.globalAlpha = 0.18; ctx.drawImage(glowLayer(), 0, 0); ctx.restore(); }
    if (flash) { flash.t -= 1 / 60; if (flash.t <= 0) flash = null; }
  }
  var nl = {}, gl = null;
  function nightLayer(lamp) {
    var k = lamp ? 'on' : 'off'; if (nl[k]) return nl[k];
    var c = document.createElement('canvas'); c.width = RW; c.height = RH; var x = c.getContext('2d'), lh = M.lampHead;
    x.fillStyle = '#0b1030'; x.fillRect(0, 0, RW, RH);
    if (lamp) { x.globalCompositeOperation = 'destination-out'; var g = x.createRadialGradient(lh[0], lh[1], 4, lh[0], lh[1] + 30, 150); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.6, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, RW, RH); }
    var mr = M.monitor; x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(mr.x, mr.y, mr.w, mr.h);
    nl[k] = c; return c;
  }
  function glowLayer() {
    if (gl) return gl; gl = document.createElement('canvas'); gl.width = RW; gl.height = RH; var x = gl.getContext('2d'), lh = M.lampHead;
    var g = x.createRadialGradient(lh[0], lh[1], 2, lh[0], lh[1] + 30, 130); g.addColorStop(0, 'rgba(255,220,140,1)'); g.addColorStop(1, 'rgba(255,220,140,0)'); x.fillStyle = g; x.fillRect(0, 0, RW, RH); return gl;
  }

  /* ---------- loop ---------- */
  var last = performance.now(), t0 = last, statusTick = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    var dt = Math.min(0.1, (ts - last) / 1000); last = ts;
    if (!G || !root || root.hidden) return;
    var t = (ts - t0) / 1000;
    // move along the path
    if (me.path.length) {
      var p = me.path[0], dx = p[0] - me.x, dy = p[1] - me.y, dist = Math.hypot(dx, dy), stepLen = SPEED * dt;
      me.walkT += dt;
      if (Math.abs(dx) > 0.3 || Math.abs(dy) > 0.3) me.dir = Math.abs(dx) > Math.abs(dy) * 1.1 ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      if (dist <= stepLen) { me.x = p[0]; me.y = p[1]; me.path.shift(); } else { me.x += dx / dist * stepLen; me.y += dy / dist * stepLen; }
      if (!me.path.length) { me.walkT = 0; if (curStep && curStep.walk) nextStep(); else if (guide && guide.arrive) { guide.arrive(); guide.arrive = null; } }
    } else if (curStep && (curStep.anim || curStep.away) && curStep.timer == null) {
      stepT += dt; if (stepT >= (curStep.dur || 3)) { me.anim = null; me.hidden = false; if (curStep.hide) delete hiddenObj[curStep.hide]; nextStep(); }
    } else if (curStep && curStep.timer != null) {
      var tm = H().timer; if (tm && tm.end && now() >= tm.end) endAction(false);
    }
    // guide mode when you've been away
    if (!action && !guide && !me.path.length && now() - lastInput > AFK_MS) startGuide();
    if (bubble && bubble.until && now() > bubble.until) hideBubble();
    drawWorld(t);
    // bubble follows the character
    if (!bub.hidden) {
      var ob = OBJ[action && action.obj], sp = me.hidden || !me.head ? (ob ? toScreen(ob.x + ob.w / 2, ob.y + 6) : toScreen(RW / 2, 40)) : toScreen(me.head[0], me.head[1]);
      bub.style.left = sp[0] + 'px'; bub.style.top = sp[1] + 'px';
    }
    // knight window and top bar, a few times a second
    statusTick += dt;
    if (statusTick > 0.25) {
      statusTick = 0;
      var ac = G.arena(); if (ac && ac.width) { try { kctx.clearRect(0, 0, 160, 64); kctx.drawImage(ac, 0, 0, ac.width, ac.height, 0, 0, 160, 64); } catch (e) {} }
      timeEl.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      goldEl.textContent = G.gold() + ' G';
      if (action) showStatus();
      var h = H(); if (h.x !== Math.round(me.x) || h.y !== Math.round(me.y) || h.dir !== me.dir) { h.x = Math.round(me.x); h.y = Math.round(me.y); h.dir = me.dir; }
    }
  }

  /* ---------- start ---------- */
  function boot() {
    if (G) return; G = window.WQ_GAME; if (!G) return;
    build();
    var h = H(); me.x = h.x || 180; me.y = h.y || 200; me.dir = h.dir || 'down';
    var c = nearestFree(cellOf(me.x, me.y)); if (c[0] !== Math.floor(me.x / CELL) || c[1] !== Math.floor(me.y / CELL)) { me.x = c[0] * CELL + CELL / 2; me.y = c[1] * CELL + CELL / 2; }
    resumeTimer();
    if (h.start === 'os' && !h.timer) openOS(); else openRoom();
    showStatus();
    setTimeout(function () { if (!action && !inOS) startGuide(); }, 2500);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && !inOS) { lastInput = 0; showStatus(); } });
    requestAnimationFrame(loop);
  }
  if (window.WQ_GAME) boot(); else document.addEventListener('wq-ready', boot);
  window.WQ_HOME = { open: openRoom, os: openOS, leave: function () { if (!inOS) leaveRoom(); }, inRoom: function () { return !inOS; } };
})();
