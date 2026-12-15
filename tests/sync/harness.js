/* Two-device test harness for Wave's Quest cloud sync.
   It runs the REAL game (index.html + js/game.js) in two browser "devices" (a PC and an iPad),
   and swaps js/cloud.js for a pretend cloud that lives in this Node script. The pretend cloud behaves
   like Firebase: reads, writes, live updates to the other device, transactions, and an offline mode
   where plain writes wait in a queue and land later (that is what Firebase does on a flaky iPad).

   Nothing here touches Wave's real save: every device is a fresh, private browser profile. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium, devices } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/json', '.svg': 'image/svg+xml' };

/* Test hook: lets the test press the same game functions the buttons press. Added only in the test copy of game.js. */
const HOOK = `
window.__T = {
  S: function () { return S; },
  claimQuest: claimQuest, upWeapon: upWeapon, upArmor: upArmor, buyItem: buyItem, openChest: openChest,
  persist: persist, catchUp: catchUp, ensureIdle: ensureIdle, ensureDay: ensureDay, todayStr: todayStr,
  weaponLv: weaponLv, levelInfo: levelInfo, closeOv: closeOv, render: render, idleKill: idleKill, newStats: newStats,
  cloudHeld: cloudHeld, writer: function () { return WRITER; }, adopt: adoptRemote, flood: floodHit, dbg: function () { return { remote: !!remote, dirty: dirty, saving: saving, syncState: syncState, held: cloudHeld(), attaching: !!attachArgs, listen: !!unlisten }; }, act: function (name, id) { var b = document.createElement('button'); b.setAttribute('data-act', name); if (id) b.setAttribute('data-id', id); document.body.appendChild(b); b.click(); b.remove(); }
};
`;

const FAKE_CLOUD = `
var WQ_CLOUD = (function () {
  var user = { uid: 'wave', displayName: 'Wave', email: '' }, subs = {};
  window.__snap = function (name, json) { var cb = subs[name]; if (cb) cb(wrap(json)); };
  function wrap(json) { return { exists: json != null, data: function () { return json == null ? null : JSON.parse(json); } }; }
  function ref(name) {
    return {
      get: function () { return window.__cloudGet(name).then(function (r) { return wrap(r.json); }); },
      set: function (obj) { return window.__cloudSet(name, JSON.stringify(obj)); },
      // Firebase-style transaction: read, build the new save, write only if nobody wrote in between, else try again
      update: function (fn) {
        var tries = 0;
        function attempt() {
          return window.__cloudGet(name, true).then(function (r) {
            var out = fn(r.json == null ? null : JSON.parse(r.json));
            if (out == null) return null;
            return window.__cloudCas(name, r.ver, JSON.stringify(out)).then(function (ok) {
              if (ok) return out;
              if (++tries > 5) throw new Error('busy');
              return attempt();
            });
          });
        }
        return attempt();
      },
      onSnapshot: function (cb) { subs[name] = cb; window.__cloudListen(name); return function () { delete subs[name]; }; }
    };
  }
  return {
    enabled: function () { return true; }, boot: function () { return Promise.resolve(true); }, user: function () { return user; },
    onUser: function (f) { setTimeout(function () { f(user); }, 30); }, ref: ref,
    signIn: function () { return Promise.resolve(); }, signOut: function () { return Promise.resolve(); }
  };
})();
`;

function startServer() {
  return new Promise((ok) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/') p = '/index.html';
      if (p === '/js/cloud.js') { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(FAKE_CLOUD); }
      if (p === '/sw.js') { res.writeHead(404); return res.end(); }
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
      let body = fs.readFileSync(f);
      if (p === '/js/game.js') { const s = body.toString('utf8'); const i = s.lastIndexOf('})();'); body = s.slice(0, i) + HOOK + s.slice(i); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
      res.end(body);
    });
    srv.listen(0, '127.0.0.1', () => ok(srv));
  });
}

/* The pretend cloud: one save document per name, a version number for transactions, and live listeners. */
class Cloud {
  // lag: milliseconds each trip to the pretend cloud takes (a real phone network takes a few hundred)
  // opts.echo: like real Firebase, a page's own listener also hears its own writes (after the server has them)
  constructor(lag, opts) { this.docs = {}; this.ver = {}; this.devices = []; this.writes = 0; this.lag = lag || 0; this.echo = !!(opts && opts.echo); this.cache = !!(opts && opts.cache); }
  get(name) { return { json: this.docs[name] == null ? null : this.docs[name], ver: this.ver[name] || 0 }; }
  put(name, json, from) {
    this.docs[name] = json; this.ver[name] = (this.ver[name] || 0) + 1; this.writes++;
    if (process.env.CLOG && name === 'save') { const o = JSON.parse(json); console.log('   cloud<-', from && from.name, 'v' + this.ver[name], 'rev', o.rev, 'reed', o.weapons.own.w15, 'gold', o.gold, 'xp', o.xp, o.wid); }
    for (const d of this.devices) if ((d !== from || this.echo) && d.online && d.page && d.listening[name]) { if (this.lag) setTimeout(() => d.push(name, json), this.lag); else d.push(name, json); }
  }
}

class Device {
  constructor(cloud, browser, base, name, opts) {
    this.cloud = cloud; this.browser = browser; this.base = base; this.name = name; this.opts = opts || {};
    this.online = true; this.queue = []; this.listening = {}; this.page = null; this.ctx = null; this.errors = [];
    this.stalls = []; this.stalled = false;
    this.cached = {}; // like Firebase's offline cache on the iPad (kept across reloads): the last copy this device heard
    cloud.devices.push(this);
  }
  async open() {
    if (!this.ctx) this.ctx = await this.browser.newContext(this.opts);
    const page = await this.ctx.newPage();
    this.page = page; this.listening = {};
    page.on('pageerror', (e) => this.errors.push(String(e)));
    await page.route(/^(?!http:\/\/127\.0\.0\.1)/, (r) => r.abort());
    // a switch to pretend the app went to the background (document.hidden)
    await page.addInitScript(() => {
      window.__hidden = false;
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.__hidden });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (window.__hidden ? 'hidden' : 'visible') });
    });
    await page.exposeFunction('__cloudGet', async (name, tx) => {
      // Firebase with its offline cache: offline, a plain read answers at once with the last copy it heard (maybe old)
      if (!this.online && !tx && this.cloud.cache && this.cached[name] != null) return { json: this.cached[name], ver: -1 };
      await this.gate();
      if (!this.online) return tx ? Promise.reject(new Error('offline')) : new Promise(() => {}); // offline: a read just hangs (the game times out)
      const lag = this.cloud.lag;
      const r = lag ? await wait(lag).then(() => this.cloud.get(name)) : this.cloud.get(name);
      if (!tx && this.page && r.json != null) this.cached[name] = r.json;
      return r;
    });
    await page.exposeFunction('__cloudSet', (name, json) => {
      // offline: Firebase keeps the write and sends it when the network comes back
      if (!this.online) return new Promise((ok) => this.queue.push({ name, json, ok }));
      this.cloud.put(name, json, this); return true;
    });
    await page.exposeFunction('__cloudCas', async (name, ver, json) => {
      if (this.cloud.lag) await wait(this.cloud.lag);
      await this.gate();
      if (!this.online) return Promise.reject(new Error('offline'));
      if ((this.cloud.ver[name] || 0) !== ver) return false;
      this.cloud.put(name, json, this); return true;
    });
    await page.exposeFunction('__cloudListen', (name) => {
      this.listening[name] = true;
      // Firebase answers a new listener from its cache first (maybe an old copy), then with the server copy
      if (this.cloud.cache && this.cached[name] != null) { const c = this.cached[name]; setTimeout(() => this.push(name, c, true), 5); }
      if (this.cloud.cache && this.online && this.cloud.docs[name] != null) setTimeout(() => this.push(name, this.cloud.docs[name]), 5 + this.cloud.lag);
    });
    await page.goto(this.base + '/index.html');
    await page.waitForFunction(() => window.__T && window.__T.S());
    await this.settle(1500);
    return this;
  }
  // a stalled network: every trip to the cloud waits (does not fail) until unstall(), then goes through
  gate() { return this.stalled ? new Promise((ok) => this.stalls.push(ok)) : Promise.resolve(); }
  stall() { this.stalled = true; }
  unstall() { this.stalled = false; const q = this.stalls; this.stalls = []; q.forEach((f) => f()); }
  // iPadOS suspends a page in the background: no timers, no network callbacks, until it comes back
  async freeze() { this.cdp = this.cdp || await this.ctx.newCDPSession(this.page); await this.cdp.send('Page.setWebLifecycleState', { state: 'frozen' }); }
  async thaw() { await this.cdp.send('Page.setWebLifecycleState', { state: 'active' }); }
  push(name, json, fromCache) { if (!fromCache) this.cached[name] = json; const p = this.page; if (p) p.evaluate(([n, j]) => window.__snap && window.__snap(n, j), [name, json]).catch(() => {}); }
  async goOffline() { this.online = false; }
  async goOnline() {
    this.online = true;
    const q = this.queue; this.queue = [];
    for (const w of q) { this.cloud.put(w.name, w.json, this); w.ok(true); }
    // like Firebase, a listener catches up on what it missed
    for (const name of Object.keys(this.listening)) if (this.cloud.docs[name] != null) this.push(name, this.cloud.docs[name]);
    await this.page.evaluate(() => window.dispatchEvent(new Event('online')));
  }
  async hide() { await this.page.evaluate(() => { window.__hidden = true; document.dispatchEvent(new Event('visibilitychange')); }); }
  async show() { await this.page.evaluate(() => { window.__hidden = false; document.dispatchEvent(new Event('visibilitychange')); }); }
  /* iPad Safari freezes or kills a tab soon after you leave it. This closes the tab right away, before any delayed save can run. */
  async kill() { await this.page.close({ runBeforeUnload: false }); this.page = null; this.listening = {}; this.cdp = null; }
  async settle(ms) { if (this.page) await this.page.waitForTimeout(ms == null ? 1200 : ms); }
  run(fn, arg) { return this.page.evaluate(fn, arg); }
  async save() { return this.run(() => JSON.parse(JSON.stringify(window.__T.S()))); }
  async close() { if (this.ctx) await this.ctx.close(); }
}

async function world() {
  const srv = await startServer();
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  return {
    base, browser, devs: [],
    make(cloud, name) {
      const opts = name === 'iPad' ? Object.assign({}, devices['iPad (gen 7)']) : { viewport: { width: 1280, height: 860 } };
      const d = new Device(cloud, browser, base, name, opts); this.devs.push(d); return d;
    },
    async close() { await browser.close(); srv.close(); }
  };
}

module.exports = { world, Cloud };
