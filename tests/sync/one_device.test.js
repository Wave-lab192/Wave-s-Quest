/* One iPad, no PC (update 64: Wave's 281,369 Gold on Dec 15 while the PC was off).
   Run:  node tests/sync/one_device.test.js [scenario]      (SEED=n ROUNDS=n for the random run)
   Only ONE device plays here, so every Gold and XP point is known: the test adds them itself (the Knight lies down,
   so the idle fight pays nothing). Whatever the network and iPadOS do (Wi-Fi dropping in and out, requests that hang
   for longer than the game waits, the app frozen in the background, killed and reopened, a second tab), the Gold and XP
   on the iPad and in the cloud must end up exactly what was earned. Like real Firebase, the page hears its own writes. */
const { world, Cloud } = require('./harness');
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

const freezeIdle = (d) => d.run(() => { const S = window.__T.S(); window.__T.ensureIdle(); S.knight = S.knight || {}; S.knight.down = true; window.__T.persist(); });
const earn = (d, g, x) => d.run(([g, x]) => { const T = window.__T, S = T.S(); S.gold += g; S.xp += x; T.persist(); }, [g, x]);
const peek = (d) => d.run(() => { const S = window.__T.S(); return { gold: S.gold, xp: S.xp }; });
const cloudOf = (cloud) => { const j = cloud.docs.save; return j ? JSON.parse(j) : null; };

async function start(w, cloud) {
  const ipad = await w.make(cloud, 'iPad').open();
  await ipad.run(() => { const T = window.__T, S = T.S(); T.ensureIdle(); S.gold = 5000; S.xp = 300; S.xpMig = S.ecoMig = S.wbpMig = 1; T.persist(); });
  await freezeIdle(ipad); await ipad.settle(2500);
  return ipad;
}
async function settleAll(devs) {
  for (const d of devs) { if (d.stalled) d.unstall(); if (!d.online) await d.goOnline(); if (d.page && d.cdp) await d.thaw().catch(() => {}); }
  for (let k = 0; k < 3; k++) for (const d of devs) if (d.page) { await d.hide(); await d.show(); await d.settle(2500); }
  await wait(3000);
}
function checks(want, devs, cloud, got) {
  const c = cloudOf(cloud), out = [];
  for (const [i, d] of devs.entries()) if (got[i]) {
    out.push([`${d.name}: Gold is exactly what was earned`, got[i].gold === want.gold, `${got[i].gold} G, expected ${want.gold} G`]);
    out.push([`${d.name}: XP is exactly what was earned`, got[i].xp === want.xp, `${got[i].xp} XP, expected ${want.xp}`]);
  }
  out.push(['Cloud copy Gold is exactly what was earned', c && c.gold === want.gold, `${c && c.gold} G, expected ${want.gold} G`]);
  out.push(['Cloud copy XP is exactly what was earned', c && c.xp === want.xp, `${c && c.xp} XP, expected ${want.xp}`]);
  return out;
}

const SCENARIOS = [
  {
    name: 'Network hangs longer than the game waits (15 s), then the late save lands',
    async run(w) {
      const cloud = new Cloud(300, { echo: true, cache: true }), ipad = await start(w, cloud), want = await peek(ipad);
      for (let k = 0; k < 3; k++) {
        await earn(ipad, 100, 10); want.gold += 100; want.xp += 10;
        await ipad.settle(1200); ipad.stall();          // the save is on its way when Wi-Fi freezes
        await earn(ipad, 50, 5); want.gold += 50; want.xp += 5;
        await ipad.settle(17000);                         // the game gives up waiting and tries again later
        await earn(ipad, 25, 2); want.gold += 25; want.xp += 2;
        ipad.unstall(); await ipad.settle(4000);         // both saves now go through
      }
      await settleAll([ipad]);
      return checks(want, [ipad], cloud, [await peek(ipad)]);
    }
  },
  {
    name: 'iPad app frozen in the background mid-save, woken hours later',
    async run(w) {
      const cloud = new Cloud(300, { echo: true, cache: true }), ipad = await start(w, cloud), want = await peek(ipad);
      for (let k = 0; k < 3; k++) {
        await earn(ipad, 100, 10); want.gold += 100; want.xp += 10;
        await ipad.settle(800); ipad.stall(); await ipad.hide(); await ipad.settle(200);
        await ipad.freeze(); await wait(17000);          // suspended: every timer is overdue when it wakes
        ipad.unstall(); await ipad.thaw(); await ipad.show(); await ipad.settle(4000);
        await earn(ipad, 30, 3); want.gold += 30; want.xp += 3; await ipad.settle(2000);
      }
      await settleAll([ipad]);
      return checks(want, [ipad], cloud, [await peek(ipad)]);
    }
  },
  {
    name: 'iPad killed in the background while a save hangs, reopened later (a new page)',
    async run(w) {
      const cloud = new Cloud(300, { echo: true, cache: true }), ipad = await start(w, cloud), want = await peek(ipad);
      for (let k = 0; k < 3; k++) {
        await earn(ipad, 100, 10); want.gold += 100; want.xp += 10;
        await ipad.settle(900); ipad.stall(); await ipad.settle(500);
        await ipad.kill(); ipad.unstall(); await wait(1500); // the old page's save still lands after it is gone
        await ipad.open(); await freezeIdle(ipad); await ipad.settle(3000);
        await earn(ipad, 40, 4); want.gold += 40; want.xp += 4; await ipad.settle(2000);
      }
      await settleAll([ipad]);
      return checks(want, [ipad], cloud, [await peek(ipad)]);
    }
  },
  {
    name: 'Two tabs of the game open on the same iPad, both left running (Wave\'s Dec 15 flood: 281,369 G)',
    async run(w) {
      const cloud = new Cloud(300, { echo: true, cache: true }), a = await start(w, cloud), want = await peek(a);
      // each tab earns 1 G and 1 kill every 1.5 s, like the idle fight, but only while it is the copy that plays
      const tick = (d) => d.run(() => { window.__n = 0; setInterval(() => { if (window.__stop || document.hidden || document.getElementById('asleep')) return; const T = window.__T, S = T.S(); S.gold += 1; S.idle.tot.kills += 1; window.__n++; T.persist(); }, 1500); });
      const took = (d) => d.page ? d.run(() => { const n = window.__n || 0; window.__n = 0; return n; }) : 0;
      await tick(a);
      const b = w.make(cloud, 'iPad tab 2'); b.ctx = a.ctx; b.cached = a.cached; await b.open(); await tick(b);
      const k0 = await a.run(() => window.__T.S().idle.tot.kills);
      let n = 0;
      for (let k = 0; k < 6; k++) {
        await wait(4000);
        if (k === 2) { n += (await took(a)) + (await took(b)); await a.hide(); await a.show(); await a.page.waitForFunction(() => window.__T && window.__T.S()); await a.settle(2500); await tick(a); } // look at the first tab again
        if (k === 4) { n += (await took(a)) + (await took(b)); await b.hide(); await b.freeze(); await wait(6000); await b.thaw(); await b.show(); await b.page.waitForFunction(() => window.__T && window.__T.S()); await b.settle(2500); await tick(b); }
        n += (await took(a)) + (await took(b));
        if (process.env.VERBOSE) console.log(k, 'n', n, 'A', await peek(a), 'B', await peek(b), 'cloud', cloudOf(cloud).gold);
      }
      for (const d of [a, b]) await d.run(() => { window.__stop = true; });
      await wait(500); n += (await took(a)) + (await took(b));
      const asleep = await a.run(() => !!document.getElementById('asleep'));
      const awake = await b.run(() => !document.getElementById('asleep'));
      await settleAll([b]);
      want.gold += n;
      const live = await peek(b), kills = await b.run(() => window.__T.S().idle.tot.kills), c = cloudOf(cloud);
      return [
        ['Only the tab looked at last plays (the other sleeps)', asleep && awake, `tab 1 asleep: ${asleep}, tab 2 playing: ${awake}`],
        ['Gold is exactly what the playing tab earned', live.gold === want.gold, `${live.gold} G, expected ${want.gold} G`],
        ['Kills counted once', kills - k0 === n, `+${kills - k0} kills, expected +${n}`],
        ['Cloud copy matches', c && c.gold === want.gold, `${c && c.gold} G`]
      ];
    }
  },
  {
    name: 'Random mix: Wi-Fi flapping, hangs, freezes, kills, reloads',
    async run(w) {
      let seed = +(process.env.SEED || 7); const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const cloud = new Cloud(250, { echo: true, cache: true }), ipad = await start(w, cloud), want = await peek(ipad);
      const rounds = +(process.env.ROUNDS || 30);
      for (let i = 0; i < rounds; i++) {
        const r = rnd();
        if (!ipad.page) { await ipad.open(); await freezeIdle(ipad); }
        if (r < 0.3) { const g = 1 + Math.floor(rnd() * 200), x = Math.floor(rnd() * 20); await earn(ipad, g, x); want.gold += g; want.xp += x; }
        else if (r < 0.45) { if (ipad.online) await ipad.goOffline(); else await ipad.goOnline(); }
        else if (r < 0.6) { if (ipad.stalled) ipad.unstall(); else ipad.stall(); }
        else if (r < 0.7) { await ipad.hide(); await ipad.freeze(); await wait(2000 + rnd() * 16000); await ipad.thaw(); await ipad.show(); }
        else if (r < 0.78) { await ipad.kill(); }
        else if (r < 0.9) { await ipad.hide(); await ipad.settle(300); await ipad.show(); }
        if (ipad.page) await ipad.settle(300 + Math.floor(rnd() * 3000)); else await wait(800);
        if (process.env.VERBOSE && ipad.page) console.log(i, r.toFixed(2), ipad.online ? 'on' : 'off', ipad.stalled ? 'stall' : '', await peek(ipad), want);
      }
      if (!ipad.page) { await ipad.open(); await freezeIdle(ipad); }
      await settleAll([ipad]);
      return checks(want, [ipad], cloud, [await peek(ipad)]);
    }
  }
];

(async () => {
  const only = process.argv[2];
  const w = await world();
  let fails = 0, total = 0;
  for (const [i, sc] of SCENARIOS.entries()) {
    if (only && String(i + 1) !== only) continue;
    let res;
    try { res = await sc.run(w); } catch (e) { res = [['Scenario ran', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' ')]]; }
    for (const c of w.browser.contexts()) await c.close().catch(() => {});
    const errs = w.devs.flatMap((d) => d.errors.map((e) => d.name + ': ' + e)); w.devs.length = 0;
    res.push(['No game errors', errs.length === 0, errs.slice(0, 2).join(' | ')]);
    console.log(`\n${i + 1}. ${sc.name}`);
    for (const [what, ok, note] of res) { total++; if (!ok) fails++; console.log(`   ${ok ? 'PASS' : 'FAIL'}  ${what}${note ? '  (' + note + ')' : ''}`); }
  }
  console.log(`\n${total - fails} of ${total} checks passed.`);
  await w.close();
  process.exit(fails ? 1 : 0);
})();
