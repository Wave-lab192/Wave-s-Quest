/* Wave's Quest: Tabernacle OS (update 43).
   The desktop inside the monitor in Wave's Room. App icons open the game's tabs, the tray tools,
   the mini games, and the life apps: Notes, Life Report, Money (frog bank), Screen Time and Sheet Link.
   Sheet Link talks to Wave's Life Report Google Sheet through an Apps Script web app
   (tools/sheet/Code.gs). Its URL is saved in the save file, never in the repo.
   Nothing here pays XP or Gold. */
(function () {
  'use strict';
  var G = null;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var now = function () { return Date.now(); };
  var SHEET_VIEW = 'https://docs.google.com/spreadsheets/d/1ks80oLmoQkkZ2e_vZlXpHq5UPTYjmeufiUF-K0IXMYs/edit';

  /* ---------- save ---------- */
  function O() {
    var S = G && G.S(); if (!S) return { notes: [], drc: {}, drcDirty: {}, screen: {}, money: [], logSnap: {}, sheet: {} };
    if (!S.home || typeof S.home !== 'object') S.home = {};
    var o = S.home.os;
    if (!o || typeof o !== 'object') o = S.home.os = {};
    if (!Array.isArray(o.notes)) o.notes = [];
    if (!o.drc) o.drc = {}; if (!o.drcDirty) o.drcDirty = {};
    if (!o.screen) o.screen = {}; if (!Array.isArray(o.money)) o.money = [];
    if (!o.logSnap) o.logSnap = {}; if (!o.sheet) o.sheet = {};
    if (!S.home.mins) S.home.mins = {};
    return o;
  }
  function save() { if (G) G.persist(); }
  function today() { return G ? G.today() : new Date().toISOString().slice(0, 10); }
  function addDays(d, n) { var p = d.split('-'), t = new Date(+p[0], +p[1] - 1, +p[2] + n); return t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2); }
  function niceDate(d) { var p = d.split('-'), t = new Date(+p[0], +p[1] - 1, +p[2]); return d === today() ? 'Today' : d === addDays(today(), -1) ? 'Yesterday' : t.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }); }
  function trim(o, keep) { var k = Object.keys(o).sort(); while (k.length > keep) delete o[k.shift()]; }
  function uid() { return 'g' + now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function ico(k) { try { return G.icon(k, 'os-ico'); } catch (e) { return ''; } }

  /* ---------- Daily Reality Check boxes (same names as the sheet) ---------- */
  var DRC = [['Morning', ['Prayer', 'Brushes', 'Stretch', 'H20']], ['Evening', ['Project Idea', 'Video Idea', 'Research Paper', 'Gym']], ['Night', ['Prayer', 'Bible', 'Brushes', 'Stretch']]];
  var DRC_LABEL = { H20: 'Water', 'Project Idea': 'Project idea', 'Video Idea': 'Video idea', 'Research Paper': 'Research paper' };
  function tick(key, val, date) {
    var o = O(), d = date || today();
    if (!o.drc[d]) o.drc[d] = {}; if (!o.drcDirty[d]) o.drcDirty[d] = {};
    val = val !== false;
    if (o.drc[d][key] === val) return;
    o.drc[d][key] = val; o.drcDirty[d][key] = val;
    trim(o.drc, 40); save(); soon();
    if (open === 'life') draw();
    paintDots();
  }
  function part() { var h = new Date().getHours(); return h < 15 ? 'Morning' : 'Night'; }
  // quests that tick a box for you
  var QUEST_TICK = { teeth: 'Morning/Brushes', luke: 'Night/Bible', scripture: 'Night/Bible', workout: 'Evening/Gym' };
  document.addEventListener('wq-quest', function (e) { var k = e.detail && QUEST_TICK[e.detail.id]; if (k) tick(k, true, e.detail.date); });

  /* ---------- minutes from the room's timers ---------- */
  function mins(d) { var S = G.S(), h = S.home || {}, m = (h.mins && h.mins[d]) || {}; return { workout: m.workout || 0, bible: m.bible || 0, study: m.study || 0, guitar: m.guitar || 0, games: (h.gameLog && h.gameLog[d]) || 0 }; }

  /* ---------- the desktop ---------- */
  var desk, win, open = null, list = null;
  function apps() {
    var o = O(), b = (function () { try { return G.board(); } catch (e) { return []; } })(), left = b.filter(function (q) { return !q.done; }).length;
    var t = today(), boxes = o.drc[t] || {}, ticked = Object.keys(boxes).filter(function (k) { return boxes[k]; }).length;
    var openNotes = o.notes.filter(function (n) { return !n.del && !n.done; }).length;
    var lifeDot = ticked < 12 && new Date().getHours() >= 18;
    // update 45: one Games icon opens the whole game (quests, raids, armory live inside it), then the life apps
    return [
      { game: 1, n: 'Games', i: 'pad', badge: left || '' },
      { app: 'notes', n: 'Notes', i: 'note', badge: openNotes || '' }, { app: 'life', n: 'Life Report', i: 'check', dot: lifeDot }, { app: 'money', n: 'Frog Bank', i: 'frog' },
      { app: 'screen', n: 'Screen Time', i: 'clock' }, { app: 'link', n: 'Sheet Link', i: 'link', dot: !!o.sheet.err }
    ];
  }
  function build() {
    desk = document.createElement('div'); desk.id = 'osdesk'; desk.hidden = true;
    desk.innerHTML = '<div class="os-icons" id="osIcons"></div><div class="os-win" id="osWin" hidden role="dialog" aria-modal="false"></div>' +
      '<div class="os-start" id="osStart" hidden></div>' +
      '<div class="os-task"><button class="os-tb os-startbtn" data-a="start" aria-label="Start">✝</button>' +
      '<label class="os-search"><span aria-hidden="true">⌕</span><input id="osFind" placeholder="Type here to search" autocomplete="off"></label>' +
      '<button class="os-tb" data-a="room" title="My room">' + ico('home') + '</button><button class="os-tb" data-game="1" title="Games">' + ico('pad') + '</button><button class="os-tb" data-app="notes" title="Notes">' + ico('note') + '</button>' +
      '<span class="os-tray" id="osTray"></span></div>';
    document.body.appendChild(desk);
    win = $('#osWin');
    desk.addEventListener('click', onClick);
    desk.addEventListener('change', onChange);
    desk.addEventListener('input', function (e) { if (e.target.id === 'osFind') paintIcons(); });
    setInterval(function () { if (desk && !desk.hidden) paintTray(); }, 20000);
    desk.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches('[data-enter]')) { e.preventDefault(); act(e.target.getAttribute('data-enter'), e.target); } });
    var bar = $('#osbar');
    if (bar && !$('#osDesk') && false) { var bt = document.createElement('button'); bt.className = 'btn small'; bt.id = 'osDesk'; bt.textContent = '▦ Desktop'; bt.addEventListener('click', function () { showDesk(); }); bar.insertBefore(bt, bar.lastChild); }
  }
  function paintIcons() {
    var f = (($('#osFind') || {}).value || '').trim().toLowerCase();
    $('#osIcons').innerHTML = apps().filter(function (a) { return !f || a.n.toLowerCase().indexOf(f) >= 0; }).map(function (a) {
      var data = a.app ? 'data-app="' + a.app + '"' : 'data-game="1"';
      return '<button class="os-app" ' + data + '><span class="os-tile' + (a.app ? ' life' : ' game') + '">' + ico(a.i) +
        (a.badge ? '<i class="rdot">' + esc(a.badge) + '</i>' : a.dot ? '<i class="rdot"></i>' : '') + '</span><span class="os-name">' + esc(a.n) + '</span></button>';
    }).join('');
    paintTray();
  }
  function paintTray() {
    var t = $('#osTray'); if (!t) return; var d = new Date(), s = O().sheet;
    t.innerHTML = '<span class="os-cloud" title="' + esc(syncLine()) + '">' + (s.url ? (s.err ? '⚠' : '☁') : '') + '</span><span class="os-clock"><b>' + esc(d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })) + '</b><span>' + esc(d.toLocaleDateString([], { day: 'numeric', month: 'numeric', year: 'numeric' })) + '</span></span>';
  }
  function startMenu(show) {
    var m = $('#osStart'); if (!m) return;
    if (show == null) show = m.hidden; m.hidden = !show; if (!show) return;
    var i = G.info ? G.info() : {};
    m.innerHTML = '<div class="os-sm-head">✝ Tabernacle OS<span>Level ' + esc(i.level || 1) + ' · ' + esc(i.gold || 0) + ' Gold</span></div>' +
      '<button data-a="room">' + ico('home') + 'My room</button><button data-game="1">' + ico('pad') + 'Games</button>' +
      apps().filter(function (a) { return a.app; }).map(function (a) { return '<button data-app="' + a.app + '">' + ico(a.i) + esc(a.n) + '</button>'; }).join('') +
      '<button data-tab="settings">' + ico('gear') + 'Settings</button>';
  }
  function paintDots() { if (desk && !desk.hidden) paintIcons(); }
  function showDesk(app) {
    if (!desk) build();
    var home = window.WQ_HOME; if (home && home.leave) home.leave();
    document.body.classList.add('os-desk');
    desk.hidden = false; paintIcons();
    if (location.hash) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
    if (app) openApp(app); else closeApp();
    window.scrollTo(0, 0);
    sync(false);
  }
  function hideDesk() { if (!desk) return; startMenu(false); desk.hidden = true; document.body.classList.remove('os-desk'); closeApp(); }
  function onClick(e) {
    var b = e.target.closest('button,[data-a]'); if (!b || !desk.contains(b)) { if (!e.target.closest('#osStart')) startMenu(false); return; }
    if (b.hasAttribute('data-tab')) { hideDesk(); location.hash = '#' + b.getAttribute('data-tab'); G.render(); window.scrollTo(0, 0); return; }
    if (b.hasAttribute('data-tray')) { hideDesk(); if (location.hash !== '#today') location.hash = '#today'; G.render(); var k = b.getAttribute('data-tray'); setTimeout(function () { G.tray(k); }, 60); return; }
    if (!b.matches('[data-a="start"]')) startMenu(false);
    if (b.hasAttribute('data-game')) { hideDesk(); var gid = b.getAttribute('data-game'); if (gid === '1') { location.hash = '#today'; G.render(); } else G.game(gid); window.scrollTo(0, 0); return; }
    if (b.hasAttribute('data-app')) { openApp(b.getAttribute('data-app')); return; }
    if (b.hasAttribute('data-a')) act(b.getAttribute('data-a'), b);
  }
  function onChange(e) {
    var t = e.target;
    if (t.matches('[data-box]')) tick(t.getAttribute('data-box'), t.checked, lifeDay);
    if (t.matches('[data-ndone]')) { var n = noteBy(t.getAttribute('data-ndone')); if (n) { n.done = t.checked; n.upd = now(); save(); soon(); draw(); } }
    if (t.matches('[data-scr]')) { var d = t.getAttribute('data-d'), f = t.getAttribute('data-scr'), o = O(); if (!o.screen[d]) o.screen[d] = {}; var v = Math.max(0, Math.round(+t.value || 0)); o.screen[d][f] = v; o.screen[d].dirty = 1; trim(o.screen, 60); save(); soon(); draw(); }
  }

  /* ---------- app windows ---------- */
  var TITLE = { notes: 'Notes', life: 'Life Report', money: 'Frog Bank', screen: 'Screen Time', link: 'Sheet Link' };
  function openApp(k) { open = k; if (k === 'life') lifeDay = today(); draw(); win.hidden = false; var f = win.querySelector('input:not([type=checkbox])'); if (f && k === 'notes' && window.innerWidth > 700) f.focus(); }
  function closeApp() { open = null; if (win) { win.hidden = true; win.innerHTML = ''; } }
  function draw() {
    if (!open) return;
    var body = open === 'notes' ? notesHtml() : open === 'life' ? lifeHtml() : open === 'money' ? moneyHtml() : open === 'screen' ? screenHtml() : linkHtml();
    win.innerHTML = '<div class="os-title"><span>' + ico({ notes: 'note', life: 'check', money: 'frog', screen: 'clock', link: 'link' }[open]) + esc(TITLE[open]) + '</span><span class="os-sync">' + syncLine() + '</span><button class="os-wb" data-a="close" aria-label="Minimize">—</button><button class="os-wb os-x" data-a="close" aria-label="Close">✕</button></div><div class="os-body">' + body + '</div>';
  }
  function syncLine() {
    var s = O().sheet;
    if (!s.url) return 'Not linked to your sheet';
    if (busy) return 'Syncing…';
    if (s.err) return 'Sheet: ' + esc(s.err);
    return s.last ? 'Synced ' + new Date(s.last).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'Linked';
  }

  // Notes
  function noteBy(id) { return O().notes.filter(function (n) { return n.id === id; })[0]; }
  function notesHtml() {
    var o = O(), ns = o.notes.filter(function (n) { return !n.del; });
    var lists = []; ns.forEach(function (n) { if (n.list && lists.indexOf(n.list) < 0) lists.push(n.list); });
    var shown = ns.filter(function (n) { return !list || n.list === list; }).sort(function (a, b) { return (a.done - b.done) || (b.upd - a.upd); });
    return '<div class="os-row"><input id="noteIn" class="os-in" placeholder="Add a note or a to-do" maxlength="300" data-enter="addnote"><input id="noteList" class="os-in sm" placeholder="List" maxlength="30" value="' + esc(list || '') + '" list="osLists" data-enter="addnote"><datalist id="osLists">' + lists.map(function (l) { return '<option value="' + esc(l) + '">'; }).join('') + '</datalist><button class="btn small" data-a="addnote">Add</button></div>' +
      (lists.length ? '<div class="os-chips"><button class="chip' + (!list ? ' on' : '') + '" data-a="list" data-l="">All</button>' + lists.map(function (l) { return '<button class="chip' + (list === l ? ' on' : '') + '" data-a="list" data-l="' + esc(l) + '">' + esc(l) + '</button>'; }).join('') + '</div>' : '') +
      (shown.length ? '<ul class="os-notes">' + shown.map(function (n) {
        return '<li class="' + (n.done ? 'done' : '') + '"><label><input type="checkbox" data-ndone="' + esc(n.id) + '"' + (n.done ? ' checked' : '') + '><span>' + esc(n.text) + '</span></label>' + (n.list ? '<em>' + esc(n.list) + '</em>' : '') + '<button class="os-del" data-a="delnote" data-id="' + esc(n.id) + '" aria-label="Delete note">✕</button></li>';
      }).join('') + '</ul>' : '<p class="os-empty">No notes yet. Write one above' + (O().sheet.url ? ', or add a row in the Notes tab of your sheet.' : '.') + '</p>') +
      (ns.some(function (n) { return n.done; }) ? '<p class="os-foot"><button class="btn ghost small" data-a="cleardone">Clear finished</button></p>' : '');
  }
  // Life Report (Daily Reality Check)
  var lifeDay = null;
  function lifeHtml() {
    var o = O(), d = lifeDay || today(), boxes = o.drc[d] || {}, n = 0;
    var html = '<div class="os-row os-nav"><button class="btn ghost small" data-a="lday" data-n="-1"' + (d <= addDays(today(), -6) ? ' disabled' : '') + '>◀</button><b>' + esc(niceDate(d)) + '</b><button class="btn ghost small" data-a="lday" data-n="1"' + (d >= today() ? ' disabled' : '') + '>▶</button></div><div class="os-drc">';
    DRC.forEach(function (sec) {
      html += '<div class="os-sec"><h4>' + sec[0] + '</h4>' + sec[1].map(function (nm) { var k = sec[0] + '/' + nm, on = !!boxes[k]; if (on) n++; return '<label class="os-box' + (on ? ' on' : '') + '"><input type="checkbox" data-box="' + esc(k) + '"' + (on ? ' checked' : '') + '><span>' + esc(DRC_LABEL[nm] || nm) + '</span></label>'; }).join('') + '</div>';
    });
    html += '</div><p class="os-foot">' + n + ' of 12 for ' + esc(niceDate(d).toLowerCase()) + '. Brushing teeth, reading Luke or your verse, and the daily workout tick themselves when you finish those quests.</p>';
    var m = mins(d);
    if (m.workout || m.bible || m.games || m.study) html += '<p class="os-foot">Room timers: ' + [['workout', 'workout'], ['bible', 'Bible'], ['study', 'study'], ['guitar', 'guitar'], ['games', 'games']].filter(function (x) { return m[x[0]]; }).map(function (x) { return m[x[0]] + ' min ' + x[1]; }).join(', ') + '.</p>';
    return html;
  }
  // Frog Bank (money log into the Cash tab)
  var KIND = { income: 'Income', eating: 'Eating', extra: 'Extra' };
  var mKind = 'eating';
  function moneyHtml() {
    var o = O(), t = today(), sums = { income: 0, eating: 0, extra: 0 };
    o.money.forEach(function (m) { if (m.date === t) sums[m.kind] += m.amt; });
    return '<div class="os-row os-kinds">' + Object.keys(KIND).map(function (k) { return '<button class="chip' + (mKind === k ? ' on' : '') + '" data-a="mkind" data-k="' + k + '">' + KIND[k] + '</button>'; }).join('') + '</div>' +
      '<div class="os-row"><input id="mAmt" class="os-in sm" type="number" inputmode="decimal" min="0" step="0.01" placeholder="฿ amount" data-enter="addmoney"><input id="mNote" class="os-in" placeholder="What for? (optional)" maxlength="60" data-enter="addmoney"><button class="btn small" data-a="addmoney">Drop it in</button></div>' +
      '<div class="os-sums">' + Object.keys(KIND).map(function (k) { return '<span><small>' + KIND[k] + ' today</small><b>฿' + sums[k].toLocaleString() + '</b></span>'; }).join('') + '</div>' +
      (o.money.length ? '<ul class="os-money">' + o.money.slice(-12).reverse().map(function (m) { return '<li><span>' + esc(niceDate(m.date)) + '</span><span>' + KIND[m.kind] + '</span><b class="' + (m.kind === 'income' ? 'in' : 'out') + '">' + (m.kind === 'income' ? '+' : '−') + '฿' + m.amt.toLocaleString() + '</b><span class="os-note">' + esc(m.note || '') + '</span><span class="os-st">' + (m.sent ? '✓ in sheet' : o.sheet.url ? 'waiting' : 'not linked') + '</span>' + (!m.sent ? '<button class="os-del" data-a="delmoney" data-id="' + m.id + '" aria-label="Remove">✕</button>' : '') + '</li>'; }).join('') + '</ul>' : '') +
      '<p class="os-foot">Each coin is added to today’s row in the Cash tab (Income, Eating or Extra), on top of anything already there.</p>';
  }
  // Screen Time
  function screenHtml() {
    var o = O(), rows = [], max = 60;
    for (var i = 0; i < 7; i++) { var d = addDays(today(), -i), s = o.screen[d] || {}, g = mins(d).games, tot = (s.ig || 0) + (s.yt || 0) + (s.tt || 0) + Math.max(g, s.games || 0); rows.push({ d: d, s: s, g: Math.max(g, s.games || 0), tot: tot }); if (tot > max) max = tot; }
    var t = rows[0];
    return '<p class="os-foot" style="margin-top:0">Check your phone’s screen time and put in today’s minutes. Games come from the play timer in your room.</p><div class="os-scr">' +
      [['ig', 'Instagram'], ['yt', 'YouTube'], ['tt', 'TikTok']].map(function (f) { return '<label><span>' + f[1] + '</span><input class="os-in sm" type="number" inputmode="numeric" min="0" max="1440" data-scr="' + f[0] + '" data-d="' + t.d + '" value="' + (t.s[f[0]] != null ? t.s[f[0]] : '') + '" placeholder="min"></label>'; }).join('') +
      '<label><span>Games</span><b>' + t.g + ' min</b></label></div>' +
      '<div class="os-bars">' + rows.map(function (r) { var h = Math.floor(r.tot / 60), m = r.tot % 60; return '<div class="os-bar"><span>' + esc(niceDate(r.d)) + '</span><i style="width:' + Math.round(r.tot / max * 100) + '%" class="' + (r.tot >= 240 ? 'hi' : r.tot >= 120 ? 'mid' : '') + '"></i><b>' + (h ? h + 'h ' : '') + m + 'm</b></div>'; }).join('') + '</div>';
  }
  // Sheet Link
  function linkHtml() {
    var s = O().sheet;
    return (s.url ? '<p><b>Linked.</b> ' + esc(syncLine()) + '</p><div class="os-row"><button class="btn small" data-a="syncnow">Sync now</button><a class="btn ghost small" href="' + SHEET_VIEW + '" target="_blank" rel="noopener">Open my sheet ↗</a><button class="btn ghost small" data-a="unlink">Unlink</button></div>'
      : '<p>Link this game to your Life Report sheet so Notes, Life Report, Frog Bank and Screen Time show up there too (and notes you add in the sheet show up here).</p>') +
      '<ol class="os-steps"><li>Open your sheet, then <b>Extensions › Apps Script</b>.</li><li>Delete what is there and paste the code from <b>tools/sheet/Code.gs</b> in the Wave’s Quest repo. Save.</li><li><b>Deploy › New deployment</b>, type <b>Web app</b>, execute as <b>Me</b>, access <b>Anyone</b>. Copy the Web app URL.</li><li>Paste it here and tap Link.</li></ol>' +
      '<div class="os-row"><input id="linkUrl" class="os-in" placeholder="https://script.google.com/macros/s/…/exec" value="' + esc(s.url || '') + '" data-enter="link"><button class="btn small" data-a="link">Link</button></div>' +
      '<p class="os-foot">Keep this URL private: anyone who has it can write to your sheet. It is saved only in your own game save. The Feeling tab is never read.</p>';
  }

  function act(a, b) {
    var o = O();
    if (a === 'close') { closeApp(); paintIcons(); return; }
    if (a === 'start') { startMenu(); return; }
    if (a === 'room') { hideDesk(); if (window.WQ_HOME) window.WQ_HOME.open(); return; }
    if (a === 'addnote') { var t = $('#noteIn').value.trim(), l = $('#noteList').value.trim(); if (!t) return; o.notes.push({ id: uid(), text: t, list: l, done: false, upd: now() }); list = l || list; save(); soon(); draw(); var f = $('#noteIn'); if (f) f.focus(); return; }
    if (a === 'delnote') { var n = noteBy(b.getAttribute('data-id')); if (n) { n.del = 1; n.upd = now(); if (!n.s) o.notes.splice(o.notes.indexOf(n), 1); save(); soon(); draw(); } return; }
    if (a === 'cleardone') { o.notes.slice().forEach(function (n) { if (n.done && !n.del) { n.del = 1; n.upd = now(); if (!n.s) o.notes.splice(o.notes.indexOf(n), 1); } }); save(); soon(); draw(); return; }
    if (a === 'list') { list = b.getAttribute('data-l') || null; draw(); return; }
    if (a === 'lday') { lifeDay = addDays(lifeDay || today(), +b.getAttribute('data-n')); draw(); return; }
    if (a === 'mkind') { mKind = b.getAttribute('data-k'); draw(); return; }
    if (a === 'addmoney') {
      var v = Math.round(parseFloat($('#mAmt').value) * 100) / 100; if (!(v > 0)) { G.toast('Type an amount first.'); return; }
      o.money.push({ id: uid(), date: today(), kind: mKind, amt: v, note: $('#mNote').value.trim() });
      while (o.money.length > 200 && o.money[0].sent) o.money.shift();
      save(); soon(); draw(); G.toast('Clink! ฿' + v.toLocaleString() + ' ' + KIND[mKind].toLowerCase() + ' logged.'); return;
    }
    if (a === 'delmoney') { var id = b.getAttribute('data-id'); o.money = o.money.filter(function (m) { return m.id !== id || m.sent; }); save(); draw(); return; }
    if (a === 'link') {
      var u = $('#linkUrl').value.trim();
      if (!/^https:\/\/script\.google(usercontent)?\.com\/.+/.test(u)) { G.toast('That doesn’t look like an Apps Script Web app URL.'); return; }
      o.sheet.url = u; o.sheet.err = ''; save(); draw();
      fetch(u).then(function (r) { return r.json(); }).then(function (j) { if (!j || j.app !== 'wq-sheet') throw new Error('not the Wave’s Quest script'); o.sheet.err = ''; G.toast('Linked to your Life Report sheet!'); sync(true); })
        .catch(function (e) { o.sheet.err = 'link failed (' + (e.message || 'network') + ')'; save(); draw(); });
      return;
    }
    if (a === 'unlink') { o.sheet = {}; save(); draw(); return; }
    if (a === 'syncnow') { sync(true); return; }
  }

  /* ---------- sync with the sheet ---------- */
  var busy = false, timer = null, lastTry = 0;
  function soon() { clearTimeout(timer); timer = setTimeout(function () { sync(true); }, 6000); }
  function snapLog() {
    var o = O(), t = today(), i = G.info(), m = mins(t);
    o.logSnap[t] = { quests: i.quests, cleared: i.cleared, level: i.level, gold: i.gold, gems: i.gems, workout: m.workout, bible: m.bible, games: m.games };
    trim(o.logSnap, 14);
  }
  function sync(force) {
    var o = O(); if (!o.sheet.url || busy || !G) return;
    if (!force && now() - lastTry < 60000) return;
    lastTry = now(); busy = true; if (open) draw();
    snapLog();
    var t = today(), drc = {}, screen = {}, log = {};
    for (var i = 0; i < 3; i++) { var d = addDays(t, -i); drc[d] = Object.assign({}, o.drcDirty[d] || {}); }
    Object.keys(o.drcDirty).forEach(function (d) { if (!drc[d] && Object.keys(o.drcDirty[d]).length) drc[d] = Object.assign({}, o.drcDirty[d]); });
    for (var j = 0; j < 7; j++) { var d2 = addDays(t, -j), s = o.screen[d2] || {}, g = mins(d2).games, row = {}; ['ig', 'yt', 'tt'].forEach(function (f) { if (typeof s[f] === 'number') row[f] = s[f]; }); if (g) row.games = g; if (Object.keys(row).length || j === 0) screen[d2] = row; }
    [t, addDays(t, -1)].forEach(function (d) { if (o.logSnap[d]) log[d] = o.logSnap[d]; });
    var money = o.money.filter(function (m) { return !m.sent; }).map(function (m) { return { id: m.id, date: m.date, kind: m.kind, amt: m.amt, note: m.note }; });
    var notes = o.notes.map(function (n) { return { id: n.id, done: !!n.done, text: n.text, list: n.list || '', upd: n.upd || 0, del: n.del ? 1 : 0, s: n.s ? 1 : 0 }; });
    var sentNotes = JSON.stringify(notes);
    fetch(o.sheet.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ app: 'wq', v: 1, drc: drc, screen: screen, log: log, money: money, notes: notes }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) throw new Error((j && j.error) || 'the sheet said no');
        var o2 = O();
        // boxes: the sheet's row is the truth once our changes are in
        Object.keys(j.drc || {}).forEach(function (d) {
          var sentD = drc[d] || {}, dirty = o2.drcDirty[d] || {};
          Object.keys(sentD).forEach(function (k) { if (dirty[k] === sentD[k]) delete dirty[k]; });
          var merged = j.drc[d]; Object.keys(dirty).forEach(function (k) { merged[k] = dirty[k]; });
          o2.drc[d] = merged; if (!Object.keys(dirty).length) delete o2.drcDirty[d];
        });
        // screen time typed in the sheet fills days the game has nothing for
        Object.keys(j.screen || {}).forEach(function (d) { var row = j.screen[d], s = o2.screen[d] || (o2.screen[d] = {}); ['ig', 'yt', 'tt'].forEach(function (f) { if (s[f] == null && typeof row[f] === 'number' && row[f] !== '') s[f] = row[f]; }); });
        (j.money || []).forEach(function (id) { o2.money.forEach(function (m) { if (m.id === id) m.sent = 1; }); });
        // notes: take the sheet's list, unless a note changed while we were waiting
        var nowNotes = JSON.stringify(o2.notes.map(function (n) { return { id: n.id, done: !!n.done, text: n.text, list: n.list || '', upd: n.upd || 0, del: n.del ? 1 : 0, s: n.s ? 1 : 0 }; }));
        if (Array.isArray(j.notes) && nowNotes === sentNotes) o2.notes = j.notes.map(function (n) { return { id: n.id, text: n.text, list: n.list || '', done: !!n.done, upd: n.upd || 0, s: 1 }; });
        o2.sheet.last = now(); o2.sheet.err = '';
        busy = false; save(); if (open) draw(); paintDots();
      })
      .catch(function (e) { busy = false; O().sheet.err = 'offline or blocked (' + (e.message || 'network') + ')'; save(); if (open) draw(); paintDots(); });
  }

  /* ---------- start ---------- */
  function init() {
    G = window.WQ_GAME; if (!G) return;
    build();
    window.addEventListener('hashchange', function () { if (location.hash && desk && !desk.hidden) hideDesk(); });
    setInterval(function () { sync(false); }, 10 * 60000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') sync(false); });
    setTimeout(function () { sync(false); }, 4000);
  }
  window.WQ_OS = { desk: showDesk, hide: hideDesk, tick: tick, part: part, app: function (k) { showDesk(k); }, sync: sync, isOpen: function () { return desk && !desk.hidden; } };
  if (window.WQ_GAME) init(); else document.addEventListener('wq-ready', init);
})();
