/* Wave's Quest: merging two copies of the save (update 54).

   Before this, when the PC and the iPad both had changes, the cloud kept ONE whole save (the one with more XP)
   and threw the other away. A Measuring Reed upgrade costs Gold but gives no XP, so it was the first thing lost.

   Now each device remembers the last save it shared with the cloud (the "base"). When two copies meet,
   we look at what each side changed since that base and keep BOTH sets of changes:
     - changed on one side only        -> take that side's value
     - a counter changed on both sides -> add both changes (earned 50 G on PC, spent 30 G on iPad -> +20 G)
     - a level/record changed on both  -> keep the higher one
     - lists (chests, quests done, log) -> keep items added on either side; drop items removed on either side
       (update 58: but only one daily chest per day, even if both devices cleared that day while apart)
     - anything else changed on both   -> the copy saved most recently wins that one field
   No device needs to be online at the same time, and nothing here reads the clock or the page, so it can be tested on its own. */
var WQ_SYNC = (function () {
  // counters: both devices' changes are added together (paths use * for "any key")
  var DELTA = ['gold', 'gems', 'xp', 'shields', 'skips', 'sigils', 'fleeWins', 'realmXp.*', 'stats.*', 'parts.*', 'scrap.*', 'inv.*',
    'idle.silver', 'idle.tot.*', 'idle.kc.*', 'weapons.parts.*', 'armor.parts.*', 'armor.frag.*', 'buys.*', 'mvd.*',
    'store.saved', 'walk.total', 'urgent.n', 'book.*.q', 'book.*.c', 'book.*.saved', 'book.*.p', 'book.*.mvd', 'book.*.r.*',
    'learn.tx.*', 'learn.beaten', 'learn.n.*', // update 55: Study topic XP, reviews beaten, answer counts
    'bpDry', 'wbpDry']; // update 59/63: chests opened since the last relic / weapon Blueprint (a reset to 0 on one device also merges right)
  // levels: both devices' upgrades count, but never past the cap
  var CAPPED = { 'weapons.own.*': 10, 'armor.own.*': 10, 'skills.*': 5 };
  // lists where each item is a thing that was added (quests done, log lines): keep additions from both sides
  var UNION = ['days.*.done', 'days.*.skipped', 'bounty.done', 'quotes.fav', 'quotes.seen', 'log', 'proof', 'fleeLog', 'store.dep',
    'valveLog', 'gateMine', 'urgent.log', 'store.barns',
    'prayers.[].days', 'prayers.[].ck']; // update 56: days you prayed for someone, days you checked in on them
  var NEWEST_FIRST = { log: 40, proof: 80 }; // these lists add new lines at the top and keep only so many
  // small groups that only make sense together: the most recently saved copy wins the whole group
  var WHOLE = ['equip', 'knight', 'vol', 'urge', 'debrief', 'valve', 'days.*.board', 'study.q', 'study.a', 'login', 'scrip', 'mini'];
  // yes/no flags where "yes" on either device should stay yes
  var ANY = ['days.*.cleared', 'days.*.opened']; // update 58: opened = that day's daily chest was opened

  function match(list, p) {
    for (var i = 0; i < list.length; i++) {
      var a = list[i].split('.');
      if (a.length !== p.length) continue;
      var ok = true;
      for (var j = 0; j < a.length; j++) if (a[j] !== '*' && a[j] !== p[j]) { ok = false; break; }
      if (ok) return list[i];
    }
    return null;
  }
  function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function same(a, b) {
    if (a === b) return true;
    if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) { if (a.length !== b.length) return false; for (var i = 0; i < a.length; i++) if (!same(a[i], b[i])) return false; return true; }
    var ka = Object.keys(a), kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    for (var k = 0; k < ka.length; k++) if (!Object.prototype.hasOwnProperty.call(b, ka[k]) || !same(a[ka[k]], b[ka[k]])) return false;
    return true;
  }
  function strip(o) { var c = Object.assign({}, o); delete c.savedAt; delete c.wid; delete c.rev; delete c.hist; return c; }
  function copy(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
  var DATE = /^\d{4}-\d{2}-\d{2}$/;
  function keyOf(v) { return typeof v === 'string' ? 's:' + v : JSON.stringify(v); }
  var SEQ_ID = /^[a-z]\d+$/; // ids made from S.seq, like c12 (chests) and u7 (your own quests)

  /* the 3-way merge of one value. b = base (what both started from), l = this device, r = the cloud. ctx.pref = 'l' or 'r' (newer copy). */
  function m(b, l, r, p, ctx) {
    if (same(l, r)) {
      // the same value on both devices. Only a counter or a group can hide two separate changes that happen to match
      // (both devices upgraded the Reed once and both paid for it): those are looked at piece by piece below.
      if (!ctx.hasBase || same(l, b) || !(typeof l === 'number' || isObj(l))) return copy(l);
    }
    if (ctx.hasBase) {
      if (same(l, b)) return copy(r);
      if (same(r, b)) return copy(l);
    }
    var pk = p.join('.');
    var newer = ctx.pref === 'l' ? l : r, older = ctx.pref === 'l' ? r : l;
    if (l === undefined || r === undefined) {
      // one side removed it. If the other side never touched it, the removal stands; if it changed it, keep the change.
      var kept = l === undefined ? r : l;
      if (ctx.hasBase && b !== undefined && !same(kept, b)) return copy(kept);
      if (!ctx.hasBase || b === undefined) return copy(kept);
      return undefined;
    }
    if (match(WHOLE, p)) return copy(newer);
    if (typeof l === 'number' && typeof r === 'number') {
      var cap = null; for (var c in CAPPED) if (match([c], p)) cap = CAPPED[c];
      if ((match(DELTA, p) || cap) && ctx.hasBase && typeof b === 'number') {
        var v = b + (l - b) + (r - b);
        if (cap) v = Math.max(Math.min(l, r), Math.min(cap, v)); // update 57: a level never ends up lower than BOTH devices show (no lost Reed)
        /* update 64, a safety net: when BOTH copies grew, the total may only beat the bigger copy by a sensible amount.
           Real play on two devices while apart adds a little on each side; the same Gold counted twice makes the total
           jump far past both copies (Wave: 5,000 G became 281,369 G). Then we keep the bigger copy and note it. */
        if (!cap && l > b && r > b) {
          var big = Math.max(l, r), extra = v - big;
          if (extra > Math.max(5000, 0.25 * big)) { ctx.alarms.push({ k: pk, b: b, l: l, r: r, v: v }); v = big; }
        }
        v = Math.round(v * 1e6) / 1e6;
        return Math.max(0, v);
      }
      return Math.max(l, r); // levels, records, clocks, counters seen for the first time: the higher one
    }
    if (typeof l === 'boolean' && typeof r === 'boolean') return match(ANY, p) ? (l || r) : newer;
    if (typeof l === 'string' && typeof r === 'string') return DATE.test(l) && DATE.test(r) ? (l > r ? l : r) : newer;
    if (Array.isArray(l) && Array.isArray(r)) return mergeList(Array.isArray(b) ? b : [], l, r, p, ctx);
    if (isObj(l) && isObj(r)) {
      if (pk === 'idle.own') return (l.t || 0) >= (r.t || 0) ? copy(l) : copy(r); // which device's Knight is fighting
      var bo = isObj(b) ? b : {}, out = {}, keys = {}, k;
      for (k in newer) keys[k] = 1; for (k in older) keys[k] = 1; for (k in bo) keys[k] = 1;
      for (k in keys) {
        var res = m(bo[k], l[k], r[k], p.concat(k), ctx);
        if (res !== undefined) out[k] = res;
      }
      if (pk === 'idle') battleSpot(out, l, r, ctx);
      return out;
    }
    return copy(newer);
  }

  /* lists */
  function mergeList(b, l, r, p, ctx) {
    var all = b.concat(l, r), withId = all.length > 0 && all.every(function (x) { return isObj(x) && x.id != null; });
    if (withId) return mergeById(b, l, r, p, ctx);
    if (all.length > 0 && all.every(function (x) { return typeof x === 'boolean'; }) && l.length === r.length) {
      // a row of yes/no steps (raid phases): merge each slot
      return l.map(function (x, i) { return m(b[i], x, r[i], p.concat(String(i)), ctx); });
    }
    if (!match(UNION, p)) return copy(ctx.pref === 'l' ? l : r);
    var newer = ctx.pref === 'l' ? l : r, older = ctx.pref === 'l' ? r : l;
    var inB = {}, inNewer = {}, inOlder = {};
    b.forEach(function (x) { inB[keyOf(x)] = 1; });
    newer.forEach(function (x) { inNewer[keyOf(x)] = 1; });
    older.forEach(function (x) { inOlder[keyOf(x)] = 1; });
    var hb = ctx.hasBase;
    // keep the newer list, minus anything the other device removed, plus anything the other device added
    var out = newer.filter(function (x) { var kk = keyOf(x); return !(hb && inB[kk] && !inOlder[kk]); });
    var added = older.filter(function (x) { var kk = keyOf(x); return !inNewer[kk] && !(hb && inB[kk]); });
    var top = NEWEST_FIRST[p.join('.')];
    if (top) {
      out = added.concat(out);
      if (out.length && out[0] && out[0].d) out.sort(function (x, y) { return x.d < y.d ? 1 : x.d > y.d ? -1 : 0; }); // newest day first (stable)
      return copy(out.slice(0, top));
    }
    return copy(out.concat(added));
  }
  function mergeById(b, l, r, p, ctx) {
    var newer = ctx.pref === 'l' ? l : r, older = ctx.pref === 'l' ? r : l;
    var B = {}, N = {}, O = {};
    b.forEach(function (x) { B[x.id] = x; });
    newer.forEach(function (x) { N[x.id] = x; });
    older.forEach(function (x) { O[x.id] = x; });
    var out = [], hb = ctx.hasBase, lp = p.concat('[]');
    function one(id) {
      var inN = N[id], inO = O[id], base = B[id];
      if (inN && inO) {
        if (!base && SEQ_ID.test(String(id)) && !same(inN, inO)) { // both devices made a new item with the same number: keep both
          out.push(copy(inN)); var twin = copy(inO); twin.id = id + 'x'; ctx.renamed.push(twin.id); out.push(twin); return;
        }
        out.push(ctx.pref === 'l' ? m(base, inN, inO, lp, ctx) : m(base, inO, inN, lp, ctx));
        return;
      }
      var only = inN || inO;
      if (hb && base) return; // it was there before and one device removed it (chest opened, quest deleted): it stays removed
      out.push(copy(only));
    }
    newer.forEach(function (x) { one(x.id); });
    older.forEach(function (x) { if (!N[x.id]) one(x.id); });
    return out;
  }

  /* The idle battle: stage, enemy and HP belong together. Keep the copy that is further along the road. */
  var SPOT = ['stage', 'kills', 'ehp', 'etype', 'elite', 'guard', 'mbAt', 'mbDown', 'wbReady'];
  function battleSpot(out, l, r, ctx) {
    var wl = (ctx.l.world && ctx.l.world.n) || 1, wr = (ctx.r.world && ctx.r.world.n) || 1;
    var d = wl - wr || (l.stage || 0) - (r.stage || 0) || (l.kills || 0) - (r.kills || 0);
    var src = d > 0 ? l : d < 0 ? r : (ctx.pref === 'l' ? l : r);
    SPOT.forEach(function (k) { if (src[k] === undefined) delete out[k]; else out[k] = copy(src[k]); });
  }

  /* merge(base, local, remote): returns the combined save. base may be null (this device never synced with this cloud save). */
  function merge(base, local, remote, opts) {
    opts = opts || {};
    if (!remote) return copy(local);
    if (!local) return copy(remote);
    // a deliberate fresh start or a loaded backup on one device replaces everything
    var rr = remote.resetAt || 0, lr = local.resetAt || 0;
    if (rr !== lr) return copy(rr > lr ? remote : local);
    var pref = opts.prefer || ((remote.savedAt || 0) > (local.savedAt || 0) ? 'r' : 'l');
    var ctx = { hasBase: !!base, pref: pref, renamed: [], l: local, r: remote, alarms: [] };
    // update 64: two copies with the same content are one copy seen twice (a save coming back as an echo), never two
    // sets of progress. Adding them would double every number that moved since the base.
    if (base && same(strip(local), strip(remote))) return copy(local);
    var out = m(base || {}, local, remote, [], ctx);
    if (out.world && out.idle) { // the world number follows the battle spot
      var wl = (local.world && local.world.n) || 1, wr = (remote.world && remote.world.n) || 1;
      out.world.n = Math.max(wl, wr);
    }
    // update 58: one daily chest per day, and one login chest per day. If both devices cleared the same day (or claimed the
    // same login) while apart, each made its own chest; keep one, at the better tier. This was the "chest from nowhere".
    if (Array.isArray(out.chests)) out.chests = oneChestPerDay(out.chests, out.days);
    // ids are made from S.seq: move it past every id now in the save, so the next chest gets a fresh number
    var hi = out.seq || 1;
    ['chests', 'custom'].forEach(function (k) { (out[k] || []).forEach(function (x) { var n = parseInt(String(x.id).replace(/^[a-z]/, ''), 10); if (n >= hi) hi = n + 1; }); });
    out.seq = hi;
    if (ctx.renamed.length) out.seq = hi + ctx.renamed.length;
    if (ctx.alarms.length && opts.alarms) ctx.alarms.forEach(function (x) { opts.alarms.push(x); });
    return out;
  }

  var TIER_RANK = { wooden: 0, silver: 1, golden: 2 };
  function oneChestPerDay(list, days) {
    var best = {}, out = [];
    list.forEach(function (c) {
      if (c && c.kind === 'daily' && days && days[c.date] && days[c.date].opened) return; // that day's chest was already opened on a device
      var k = c && c.date && (c.kind === 'daily' ? 'd:' + c.date : c.src === 'login' ? 'l:' + c.kind + ':' + c.date : null);
      if (!k) { out.push(c); return; }
      if (!best[k]) { best[k] = c; out.push(c); return; }
      if ((TIER_RANK[c.tier] || 0) > (TIER_RANK[best[k].tier] || 0)) best[k].tier = c.tier;
    });
    return out;
  }

  return { merge: merge, same: same, oneChestPerDay: oneChestPerDay };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = WQ_SYNC;
