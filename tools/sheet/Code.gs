/**
 * Wave's Quest <-> Life Report sheet link (update 43).
 *
 * Paste this whole file into your Life Report sheet: Extensions > Apps Script.
 * Then Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone.
 * Copy the Web app URL into the game: Tabernacle OS > Sheet Link.
 * The URL is your key. Keep it private and never put it in the repo.
 *
 * It only reads and writes these tabs: Daily Reality Check, Notes, Screen Time, Game Log, Cash.
 * It never opens any other tab.
 */

var TAB = { drc: 'Daily Reality Check', notes: 'Notes', screen: 'Screen Time', log: 'Game Log', cash: 'Cash' };

function doGet(e) {
  return out_({ ok: true, app: 'wq-sheet', v: 1, notes: readNotes_() });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var body = JSON.parse(e.postData.contents || '{}');
    if (body.app !== 'wq') return out_({ ok: false, error: 'not from the game' });
    var res = { ok: true };
    if (body.drc) res.drc = syncDrc_(body.drc);
    if (body.screen) res.screen = syncScreen_(body.screen);
    if (body.log) syncLog_(body.log);
    if (body.money && body.money.length) res.money = addMoney_(body.money);
    res.notes = body.notes ? syncNotes_(body.notes) : readNotes_();
    return out_(res);
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function sh_(name) { return SpreadsheetApp.getActive().getSheetByName(name); }
function tz_() { return SpreadsheetApp.getActive().getSpreadsheetTimeZone(); }
function key_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, tz_(), 'yyyy-MM-dd');
  return String(v || '');
}
function toDate_(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
// row number (1-based) for each date in column A, from row `first` down
function dateRows_(s, first) {
  var n = s.getLastRow(), map = {};
  if (n < first) return map;
  s.getRange(first, 1, n - first + 1, 1).getValues().forEach(function (r, i) { var k = key_(r[0]); if (k) map[k] = first + i; });
  return map;
}

/* Daily Reality Check: rows of dates from row 4, sections on row 2, names on row 3.
   The game sends { 'yyyy-mm-dd': { 'Morning/Brushes': true, ... } }. true ticks, false unticks,
   a missing box is left alone. The reply gives the sheet's boxes back so ticks made here reach the game. */
function drcCols_(s) {
  var w = s.getLastColumn(), sec = s.getRange(2, 1, 1, w).getValues()[0], names = s.getRange(3, 1, 1, w).getValues()[0], cur = '', cols = {};
  for (var c = 1; c < w; c++) { if (sec[c]) cur = String(sec[c]).trim(); if (names[c]) cols[cur + '/' + String(names[c]).trim()] = c + 1; }
  return cols;
}
function syncDrc_(days) {
  var s = sh_(TAB.drc); if (!s) return {};
  var cols = drcCols_(s), rows = dateRows_(s, 4), back = {};
  Object.keys(days).forEach(function (d) {
    var r = rows[d];
    if (!r) { r = s.getLastRow() + 1; s.getRange(r, 1).setValue(toDate_(d)); s.getRange(r, 2, 1, Object.keys(cols).length).insertCheckboxes(); rows[d] = r; }
    Object.keys(days[d]).forEach(function (k) { var v = days[d][k]; if (cols[k] && (v === true || v === false)) s.getRange(r, cols[k]).setValue(v); });
    var vals = s.getRange(r, 1, 1, s.getLastColumn()).getValues()[0], o = {};
    Object.keys(cols).forEach(function (k) { o[k] = vals[cols[k] - 1] === true; });
    back[d] = o;
  });
  return back;
}

/* Screen Time: Date | Instagram | YouTube | TikTok | Games | Total (formula) | Notes */
function syncScreen_(days) {
  var s = sh_(TAB.screen); if (!s) return {};
  var rows = dateRows_(s, 2), back = {}, F = ['ig', 'yt', 'tt', 'games'];
  Object.keys(days).sort().forEach(function (d) {
    var r = rows[d];
    if (!r) { r = Math.max(2, s.getLastRow() + 1); s.getRange(r, 1).setValue(toDate_(d)); rows[d] = r; }
    var cur = s.getRange(r, 2, 1, 4).getValues()[0];
    F.forEach(function (f, i) { var v = days[d][f]; if (typeof v === 'number') cur[i] = v; });
    s.getRange(r, 2, 1, 4).setValues([cur]);
    back[d] = { ig: cur[0], yt: cur[1], tt: cur[2], games: cur[3] };
  });
  return back;
}

/* Game Log: Date | Quests done | Day cleared | Level | Gold | Gems | Workout | Bible | Games | Updated */
function syncLog_(days) {
  var s = sh_(TAB.log); if (!s) return;
  var rows = dateRows_(s, 2);
  Object.keys(days).sort().forEach(function (d) {
    var x = days[d], r = rows[d] || Math.max(2, s.getLastRow() + 1);
    s.getRange(r, 1, 1, 10).setValues([[toDate_(d), x.quests || 0, x.cleared ? 'Yes' : '', x.level || '', x.gold || 0, x.gems || 0, x.workout || 0, x.bible || 0, x.games || 0, new Date()]]);
    rows[d] = r;
  });
}

/* Cash: adds to today's Income (C), Eating (D) or Extra (E). Keeps what is there:
   =40+49 becomes =40+49+12, and 179 becomes =179+12. A new day row copies the row above. */
function addMoney_(list) {
  var s = sh_(TAB.cash); if (!s) return [];
  var rows = dateRows_(s, 3), done = [], COL = { income: 3, eating: 4, extra: 5 };
  list.forEach(function (m) {
    var c = COL[m.kind], amt = Math.round(Number(m.amt) * 100) / 100;
    if (!c || !(amt > 0) || !m.date) return;
    var r = rows[m.date];
    if (!r) {
      var last = s.getLastRow(); r = last + 1;
      s.getRange(last, 1, 1, s.getLastColumn()).copyTo(s.getRange(r, 1, 1, s.getLastColumn()));
      s.getRange(r, 1).setValue(toDate_(m.date));
      s.getRange(r, 3, 1, 3).setValues([[0, 0, 0]]);
      s.getRange(r, 7).setValue(0);
      rows[m.date] = r;
    }
    var cell = s.getRange(r, c), f = cell.getFormula(), v = cell.getValue();
    if (f) cell.setFormula(f + '+' + amt);
    else if (typeof v === 'number' && v) cell.setFormula('=' + v + '+' + amt);
    else cell.setValue(amt);
    if (m.note) { var n = cell.getNote(); cell.setNote((n ? n + '\n' : '') + amt + ' ' + m.note); }
    done.push(m.id);
  });
  return done;
}

/* Notes: ID | Done | Note | List | Updated | From. Newest edit wins.
   The game sends every note it has: { id, done, text, list, upd (ms), del, s (1 = was on the sheet) }. */
function readNotes_() {
  var s = sh_(TAB.notes); if (!s) return [];
  var n = s.getLastRow(); if (n < 2) return [];
  var vals = s.getRange(2, 1, n - 1, 6).getValues(), outv = [], fix = false;
  vals.forEach(function (r, i) {
    if (!String(r[2]).trim()) return;
    if (!r[0]) { r[0] = 'n' + Date.now().toString(36) + i; r[4] = r[4] || new Date(); r[5] = r[5] || 'Sheet'; fix = true; }
    outv.push({ id: String(r[0]), done: r[1] === true, text: String(r[2]), list: String(r[3] || ''), upd: r[4] instanceof Date ? r[4].getTime() : 0 });
  });
  if (fix) s.getRange(2, 1, vals.length, 6).setValues(vals);
  return outv;
}
function syncNotes_(list) {
  var s = sh_(TAB.notes); if (!s) return [];
  var sheet = readNotes_(), byId = {}, n = s.getLastRow();
  var rowOf = {};
  if (n >= 2) s.getRange(2, 1, n - 1, 1).getValues().forEach(function (r, i) { if (r[0]) rowOf[String(r[0])] = i + 2; });
  sheet.forEach(function (x) { byId[x.id] = x; });
  var dels = [];
  list.forEach(function (g) {
    var x = byId[g.id];
    if (!x && g.s) return;                // it was on the sheet and you deleted the row there: gone
    if (g.del) { if (rowOf[g.id]) dels.push(rowOf[g.id]); return; }
    if (!x) { s.appendRow([g.id, !!g.done, g.text, g.list || '', new Date(g.upd || Date.now()), 'Game']); return; }
    if ((g.upd || 0) > (x.upd || 0)) s.getRange(rowOf[g.id], 2, 1, 4).setValues([[!!g.done, g.text, g.list || '', new Date(g.upd)]]);
  });
  dels.sort(function (a, b) { return b - a; }).forEach(function (r) { s.deleteRow(r); });
  var last = s.getLastRow();
  if (last >= 2) s.getRange(2, 2, last - 1, 1).insertCheckboxes();
  return readNotes_();
}
