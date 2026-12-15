/* PC + iPad sync test for Wave's Quest.
   Run:  node tests/sync/two_devices.test.js
   Each scenario starts both devices from the same synced save, makes progress on each in a different order
   (offline, closed early, asleep for hours, ...), lets them sync, then checks that NOTHING was lost and that
   both devices end up with the same save. Prints a plain-English report. Exit code 1 if anything fails. */
const { world, Cloud } = require('./harness');

/* ---------- small actions, the same game functions the buttons call ---------- */
const reedLv = (d) => d.run(() => window.__T.weaponLv('w15'));
const upReed = (d) => d.run(() => { const T = window.__T, b = T.weaponLv('w15'); T.upWeapon('w15'); return T.weaponLv('w15') - b; });
const quest = (d) => d.run(() => {
  const T = window.__T, day = T.ensureDay(T.todayStr()), id = day.board.find((q) => day.done.indexOf(q) < 0 && q !== 'wboss');
  if (!id) return null; T.claimQuest(id); T.closeOv(); return day.done.indexOf(id) >= 0 ? id : null;
});
const buyShield = (d) => d.run(() => { const T = window.__T, S = T.S(), g = S.gold; T.buyItem('shield'); return g - S.gold; });
const peek = (d) => d.run(() => { const T = window.__T, S = T.S(), day = S.days[T.todayStr()] || { done: [] };
  return { reed: T.weaponLv('w15'), xp: S.xp, gold: S.gold, silver: S.idle.silver, shields: S.shields, done: day.done.slice().sort(), stage: S.idle.stage, kills: S.idle.tot.kills, chests: S.chests.map((c) => c.id).sort() }; });
// freeze the idle battle so Gold math is exact (the Knight lies down; quests still pay)
const freezeIdle = (d) => d.run(() => { const S = window.__T.S(); window.__T.ensureIdle(); S.knight = S.knight || {}; S.knight.down = true; window.__T.persist(); });

async function freshPair(w, opts) {
  const cloud = new Cloud(opts && opts.lag);
  const pc = await w.make(cloud, 'PC').open();
  await pc.run((frozen) => {
    const T = window.__T, S = T.S(); T.ensureIdle();
    S.gold = 20000; S.idle.silver = 200; S.weapons.own.w15 = 1; S.weapons.eq = 'w15';
    if (frozen) { S.knight = S.knight || { hp: 1000 }; S.knight.down = true; }
    const day = T.ensureDay(T.todayStr()); T.claimQuest(day.board[0]); T.closeOv(); T.persist();
  }, !!(opts && opts.frozen));
  await pc.settle(1500);
  const ipad = await w.make(cloud, 'iPad').open();
  await ipad.settle(1500);
  return { cloud, pc, ipad };
}
async function syncAll(pc, ipad) {
  for (const d of [pc, ipad]) { if (!d.page) await d.open(); if (!d.online) await d.goOnline(); }
  await pc.settle(2500); await ipad.settle(2500);
  // a last nudge in each order, like opening the app again
  await ipad.hide(); await ipad.show(); await ipad.settle(2000);
  await pc.hide(); await pc.show(); await pc.settle(2500);
}
function same(a, b, keys) { return keys.every((k) => JSON.stringify(a[k]) === JSON.stringify(b[k])); }

/* ---------- the scenarios ---------- */
const SCENARIOS = [
  {
    name: 'Upgrade the Reed on the iPad at the same moment the PC finishes a quest',
    async run(w) {
      const { pc, ipad } = await freshPair(w);
      const r0 = await reedLv(pc);
      const [up, q] = await Promise.all([upReed(ipad), quest(pc)]);
      await syncAll(pc, ipad);
      const a = await peek(pc), b = await peek(ipad);
      return [
        ['Reed upgrade kept on PC', a.reed === r0 + up, `Reed +${r0 - 1} → +${a.reed - 1} (expected +${r0 + up - 1})`],
        ['Quest kept on iPad', b.done.includes(q), q],
        ['Both devices show the same save', same(a, b, ['reed', 'xp', 'done', 'shields']), `PC Reed +${a.reed - 1}, XP ${a.xp} · iPad Reed +${b.reed - 1}, XP ${b.xp}`]
      ];
    }
  },
  {
    name: 'Open the iPad and tap Upgrade before the cloud copy arrives',
    async run(w) {
      const { pc, ipad } = await freshPair(w);
      const r0 = await reedLv(pc);
      await ipad.hide(); await ipad.goOffline();          // iPad asleep in a bag
      const q = await quest(pc); await pc.settle(1500);   // quest done on the PC meanwhile
      await ipad.show();                                  // iPad wakes up; network not back yet
      const up = await upReed(ipad);                      // Wave taps Upgrade right away
      await ipad.settle(300); await ipad.goOnline();      // then the cloud copy arrives
      await syncAll(pc, ipad);
      const a = await peek(pc), b = await peek(ipad);
      return [
        ['Reed upgrade survives the late cloud copy', b.reed === r0 + up && a.reed === r0 + up, `iPad +${b.reed - 1}, PC +${a.reed - 1} (expected +${r0 + up - 1})`],
        ['PC quest reached the iPad', b.done.includes(q), q],
        ['Both devices match', same(a, b, ['reed', 'xp', 'done']), '']
      ];
    }
  },
  {
    name: 'iPad offline for a while (upgrades + shopping), PC online doing quests',
    async run(w) {
      const { pc, ipad } = await freshPair(w, { frozen: true });
      const g0 = (await peek(pc)).gold, r0 = await reedLv(pc);
      await ipad.goOffline();
      const ups = (await upReed(ipad)) + (await upReed(ipad));
      const ipadSpent = g0 - (await peek(ipad)).gold;      // Gold the two upgrades cost
      const sh = await buyShield(ipad);
      const pcG0 = (await peek(pc)).gold, q1 = await quest(pc), q2 = await quest(pc); await pc.settle(1500);
      const pcEarned = (await peek(pc)).gold - pcG0;
      await ipad.settle(1000);
      await syncAll(pc, ipad);
      const a = await peek(pc), b = await peek(ipad), want = g0 - ipadSpent - sh + pcEarned;
      return [
        ['Both Reed upgrades kept', a.reed === r0 + ups && b.reed === r0 + ups, `PC +${a.reed - 1}, iPad +${b.reed - 1} (expected +${r0 + ups - 1})`],
        ['Both PC quests kept', b.done.includes(q1) && b.done.includes(q2), `${q1}, ${q2}`],
        ['Shield bought offline kept', a.shields === 1 && b.shields === 1, `PC ${a.shields}, iPad ${b.shields}`],
        ['Gold adds up exactly (spent on iPad, earned on PC)', a.gold === want && b.gold === want, `PC ${a.gold} G, iPad ${b.gold} G, expected ${want} G`]
      ];
    }
  },
  {
    name: 'iPad closed right after upgrading (no time to save to the cloud)',
    async run(w) {
      const { pc, ipad } = await freshPair(w);
      const r0 = await reedLv(pc);
      const up = await upReed(ipad); await ipad.kill();   // Safari closes the tab at once
      const q = await quest(pc); await pc.settle(1500);
      await ipad.open();                                  // open the iPad again later
      await syncAll(pc, ipad);
      const a = await peek(pc), b = await peek(ipad);
      return [
        ['Reed upgrade kept', a.reed === r0 + up && b.reed === r0 + up, `PC +${a.reed - 1}, iPad +${b.reed - 1} (expected +${r0 + up - 1})`],
        ['PC quest kept', b.done.includes(q), q],
        ['Both devices match', same(a, b, ['reed', 'xp', 'done']), '']
      ];
    }
  },
  {
    name: 'PC asleep for 6 hours, then the iPad opens first (AFK catch-up must be paid once, not twice)',
    async run(w) {
      const { pc, ipad } = await freshPair(w);
      const r0 = await reedLv(pc);
      await pc.hide(); await pc.show(); await pc.settle(2500);  // Wave used the PC last: the Knight fights there
      await ipad.hide(); await pc.hide();
      // the Knight last fought 6 hours ago (both devices agree), and the PC goes to sleep with that copy
      await pc.run(() => { const S = window.__T.S(); S.mbOff = true; S.idle.last -= 6 * 3600 * 1000; window.__T.persist(); });
      await pc.settle(2500); await pc.goOffline();
      await ipad.show(); await ipad.settle(5000);          // iPad opens: it fights the 6 hours of catch-up
      const k1 = (await peek(ipad)).kills;
      await ipad.run(() => window.__T.closeOv());
      const up = await upReed(ipad), q = await quest(ipad); await ipad.settle(1500);
      await ipad.hide();
      await pc.goOnline(); await pc.show(); await pc.settle(5000); // the PC wakes up with its 6-hour-old copy
      await syncAll(pc, ipad);
      const a = await peek(pc), b = await peek(ipad);
      return [
        ['The iPad paid the 6-hour catch-up', k1 > 20, `${k1} enemies down`],
        ['The PC did not pay it a second time', a.kills - k1 < 30, `${a.kills - k1} more kills after the PC woke (a second catch-up would be about ${k1})`],
        ['iPad Reed upgrade reached the PC', a.reed === r0 + up, `PC +${a.reed - 1} (expected +${r0 + up - 1})`],
        ['iPad quest reached the PC', a.done.includes(q), q],
        ['Both devices match', same(a, b, ['reed', 'xp', 'done', 'kills', 'stage']), `PC ${a.kills} kills, iPad ${b.kills} kills`]
      ];
    }
  },
  {
    name: 'Old copy on the iPad (left for days) must not undo PC progress',
    async run(w) {
      const { pc, ipad } = await freshPair(w);
      await ipad.kill();
      const r0 = await reedLv(pc);
      const up = (await upReed(pc)) + (await upReed(pc)) + (await upReed(pc));
      const q = await quest(pc); await pc.settle(1500);
      await ipad.open(); await syncAll(pc, ipad);
      const a = await peek(pc), b = await peek(ipad);
      return [
        ['PC Reed upgrades kept', a.reed === r0 + up && b.reed === r0 + up, `PC +${a.reed - 1}, iPad +${b.reed - 1} (expected +${r0 + up - 1})`],
        ['PC quest kept', a.done.includes(q) && b.done.includes(q), q],
        ['Both devices match', same(a, b, ['reed', 'xp', 'done', 'gold']), '']
      ];
    }
  },
  {
    name: 'Press Undo on the PC after the iPad upgrade synced in',
    async run(w) {
      const { pc, ipad } = await freshPair(w, { frozen: true });
      const r0 = await reedLv(pc);
      await buyShield(pc); await pc.settle(1500);         // the PC now shows an Undo button for this buy
      const up = await upReed(ipad); await ipad.settle(2500); await pc.settle(1500);
      await pc.run(() => window.__T.act('undo'));         // Wave taps Undo on the shield
      await syncAll(pc, ipad);
      const a = await peek(pc), b = await peek(ipad);
      return [
        ['Reed upgrade survives the Undo', a.reed === r0 + up && b.reed === r0 + up, `PC +${a.reed - 1}, iPad +${b.reed - 1} (expected +${r0 + up - 1})`],
        ['Both devices match', same(a, b, ['reed', 'gold', 'shields']), `PC ${a.gold} G, iPad ${b.gold} G`]
      ];
    }
  },
  {
    name: 'Both devices open at once: only one Knight fights',
    async run(w) {
      const { pc, ipad } = await freshPair(w);
      const fight = (d) => d.run(() => { const S = window.__T.S(); return S.idle.tot.kills * 1e9 - S.idle.ehp; });
      await ipad.hide(); await ipad.show(); await ipad.settle(2500); // the iPad was opened last: the Knight comes to the iPad
      await pc.settle(1000);
      await pc.goOffline(); await ipad.goOffline();             // cut the link so each device can only fight on its own
      const p0 = await fight(pc), i0 = await fight(ipad);
      await pc.settle(6000);
      const p1 = await fight(pc), i1 = await fight(ipad);
      await pc.goOnline(); await ipad.goOnline();
      await pc.hide(); await pc.show(); await pc.settle(2500);  // now Wave picks up the PC: the Knight moves back
      await pc.goOffline(); await ipad.goOffline();
      const p2 = await fight(pc), i2 = await fight(ipad);
      await pc.settle(6000);
      const p3 = await fight(pc), i3 = await fight(ipad);
      await pc.goOnline(); await ipad.goOnline(); await syncAll(pc, ipad);
      return [
        ['iPad in use: iPad fights, PC waits', i1 > i0 && p1 === p0, `iPad dealt ${Math.round(i1 - i0)} damage, PC dealt ${Math.round(p1 - p0)}`],
        ['PC picked up: PC fights, iPad waits', p3 > p2 && i3 === i2, `PC dealt ${Math.round(p3 - p2)} damage, iPad dealt ${Math.round(i3 - i2)}`]
      ];
    }
  },
  {
    name: 'First sync after this update (devices coming from the old version, no shared base yet)',
    async run(w) {
      const { pc, ipad } = await freshPair(w);
      const r0 = await reedLv(pc);
      await pc.goOffline(); await ipad.goOffline();
      // the old version never kept a base copy: remove it, as if both devices just updated
      for (const d of [pc, ipad]) await d.run(() => { localStorage.removeItem('wave-quest-board-v1-synced'); localStorage.removeItem('wave-quest-board-v1-sending'); });
      const up = await upReed(ipad);                       // iPad: Reed upgrade (no XP)
      const q1 = await quest(pc), q2 = await quest(pc);    // PC: two quests (more XP, so the PC copy "wins")
      for (const d of [pc, ipad]) await d.run(() => { localStorage.removeItem('wave-quest-board-v1-synced'); });
      await syncAll(pc, ipad);
      const a = await peek(pc), b = await peek(ipad);
      return [
        ['Reed upgrade from the iPad kept', a.reed === r0 + up && b.reed === r0 + up, `PC +${a.reed - 1}, iPad +${b.reed - 1} (expected +${r0 + up - 1})`],
        ['Both PC quests kept', b.done.includes(q1) && b.done.includes(q2), `${q1}, ${q2}`],
        ['Both devices match', same(a, b, ['reed', 'xp', 'done', 'gold']), '']
      ];
    }
  },
  {
    name: 'Slow network: waking a device while the other one keeps playing (Gold must never multiply)',
    async run(w) {
      // update 57: Wave's iPad showed 23,297,970 G. On wake-up the "Knight moves here" save and the cloud download
      // ran at the same time over a slow network, and the other device's Gold change was counted twice, every wake.
      const { pc, ipad } = await freshPair(w, { frozen: true, lag: 350 });
      const r0 = await reedLv(pc), g0 = (await peek(pc)).gold;
      let earned = 0, spent = 0, ups = 0;
      for (let i = 0; i < 6; i++) {
        const [me, other] = i % 2 ? [pc, ipad] : [ipad, pc];
        await me.hide();
        const g1 = (await peek(other)).gold; await quest(other); earned += (await peek(other)).gold - g1;
        const r = await other.run(() => { const T = window.__T, S = T.S(), g = S.gold, l = T.weaponLv('w15'); T.upWeapon('w15'); return [T.weaponLv('w15') - l, g - S.gold]; });
        ups += r[0]; spent += r[1];
        await other.settle(2500);
        await me.show(); await me.settle(3000);           // wake: claim the Knight + fetch the cloud, both at once
      }
      await syncAll(pc, ipad); await pc.settle(1500); await ipad.settle(1500);
      const a = await peek(pc), b = await peek(ipad), want = g0 + earned - spent;
      return [
        ['Gold adds up exactly after 6 slow wake-ups', a.gold === want && b.gold === want, `PC ${a.gold} G, iPad ${b.gold} G, expected ${want} G`],
        ['Reed kept and every upgrade counted once', a.reed === Math.min(10, r0 + ups) && b.reed === a.reed, `PC +${a.reed - 1}, iPad +${b.reed - 1}, expected +${Math.min(10, r0 + ups) - 1}`],
        ['Both devices match', same(a, b, ['reed', 'xp', 'gold', 'done', 'silver']), '']
      ];
    }
  },
  {
    name: 'Slow network: the PC is closed while its save is still on the way (other device\'s Reed must stay)',
    async run(w) {
      const { pc, ipad } = await freshPair(w, { frozen: true, lag: 400 });
      const r0 = await reedLv(pc), g0 = (await peek(pc)).gold;
      const a1 = await ipad.run(() => { const T = window.__T, S = T.S(), g = S.gold; T.upWeapon('w15'); return g - S.gold; });
      await ipad.settle(2500); await pc.settle(1500);       // the PC has the iPad's Reed upgrade on screen now
      const b1 = await pc.run(() => { const T = window.__T, S = T.S(), g = S.gold; T.upWeapon('w15'); return g - S.gold; });
      const a2 = await ipad.run(() => { const T = window.__T, S = T.S(), g = S.gold; T.upWeapon('w15'); return g - S.gold; }); // the iPad upgrades again at the same time
      await pc.settle(900); await pc.kill();                // the PC's save is mid-flight when the tab is closed
      await ipad.settle(2500);
      await pc.open(); await syncAll(pc, ipad);
      const a = await peek(pc), b = await peek(ipad);
      return [
        ['All 3 Reed upgrades kept', a.reed === r0 + 3 && b.reed === r0 + 3, `PC +${a.reed - 1}, iPad +${b.reed - 1}, expected +${r0 + 2}`],
        ['Both devices match', same(a, b, ['reed', 'gold', 'xp']), `PC ${a.gold} G, iPad ${b.gold} G`],
        ['Gold went down by exactly the 3 upgrade costs', a.gold === g0 - a1 - b1 - a2, `${g0} G -> ${a.gold} G, expected ${g0 - a1 - b1 - a2} G`]
      ];
    }
  },
  {
    name: 'Random mix: rounds of PC + iPad play in random order (offline, closed, asleep)',
    async run(w) {
      const { pc, ipad } = await freshPair(w, { frozen: true, lag: +(process.env.LAG || 0) });
      const devs = [pc, ipad];
      const r0 = await reedLv(pc), g0 = (await peek(pc)).gold, sh0 = (await peek(pc)).shields;
      let ups = 0, quests = new Set(), spent = 0, earned = 0, shields = 0, seed = +(process.env.SEED || 7);
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < +(process.env.ROUNDS || 25); i++) {
        const d = devs[rnd() < 0.5 ? 0 : 1], roll = rnd();
        if (!d.page) { await d.open(); continue; }
        if (roll < 0.25) { const r = await d.run(() => { const T = window.__T, S = T.S(), g = S.gold, l = T.weaponLv('w15'); T.upWeapon('w15'); return [T.weaponLv('w15') - l, g - S.gold]; }); ups += r[0]; spent += r[1]; }
        else if (roll < 0.5) { const r = await d.run(() => { const T = window.__T, S = T.S(), g = S.gold, day = T.ensureDay(T.todayStr()), id = day.board.find((x) => day.done.indexOf(x) < 0 && x !== 'wboss'); if (!id) return [null, 0]; T.claimQuest(id); T.closeOv(); return [id, S.gold - g]; }); if (r[0]) quests.add(r[0]); earned += r[1]; }
        else if (roll < 0.6) { if (shields + sh0 < 2) { const c = await buyShield(d); if (c) { shields++; spent += c; } } }
        else if (roll < 0.72) { if (d.online) await d.goOffline(); else await d.goOnline(); }
        else if (roll < 0.8) { await d.kill(); }
        else if (roll < 0.9) { await d.hide(); await d.settle(200); await d.show(); }
        await d.settle(150 + Math.floor(rnd() * 900));
        if (process.env.VERBOSE) { const st = async (x) => x.page ? (await peek(x)) : null; const A = await st(pc), B = await st(ipad); console.log(i, d.name, roll.toFixed(2), d.online ? 'on' : 'off', 'PC', A && [A.reed, A.gold, A.done.length], pc.online, 'iPad', B && [B.reed, B.gold, B.done.length], ipad.online, 'ups', ups, 'q', quests.size); }
      }
      await syncAll(pc, ipad);
      if (process.env.VERBOSE) for (const d of devs) console.log(d.name, await d.run(() => window.__T.dbg()), d.online, d.queue.length, Object.keys(d.listening));
      const a = await peek(pc), b = await peek(ipad), want = g0 - spent + earned;
      return [
        ['Every Reed upgrade kept', a.reed === Math.min(10, r0 + ups), `${ups} upgrades: expected +${Math.min(10, r0 + ups) - 1} (max +9), PC +${a.reed - 1}, iPad +${b.reed - 1}`],
        ['Every quest kept', [...quests].every((q) => a.done.includes(q)), `${quests.size} quests`],
        ['Every shield kept', a.shields === sh0 + shields, `expected ${sh0 + shields}, got ${a.shields}`],
        ['Gold adds up exactly', a.gold === want, `expected ${want} G, PC ${a.gold} G`],
        ['Both devices match', same(a, b, ['reed', 'xp', 'gold', 'done', 'shields', 'silver']), `PC ${a.gold} G / iPad ${b.gold} G`]
      ];
    }
  },
  {
    name: 'Slow network: open chests on the iPad while the PC Knight keeps fighting and saving (opened chests never come back, no "synced" spam)',
    async run(w) {
      const { pc, ipad } = await freshPair(w, { lag: 350 });
      await pc.run(() => { const T = window.__T, S = T.S(); for (let k = 0; k < 4; k++) S.chests.push({ id: 'c' + (S.seq++), kind: 'boss', tier: 'boss', date: T.todayStr() }); T.persist(); });
      await pc.settle(3000); await ipad.settle(3000);
      const have = (await peek(ipad)).chests.length;
      // count every notice the iPad shows
      await ipad.run(() => { window.__notes = []; new MutationObserver(() => { const t = document.querySelector('#toast'); if (t && t.textContent) window.__notes.push(t.textContent); }).observe(document.querySelector('#toast'), { childList: true, subtree: true }); });
      const opened = [];
      for (let k = 0; k < 4; k++) {
        const id = await ipad.run(() => { const S = window.__T.S(); return S.chests.length ? S.chests[0].id : null; });
        if (!id) break;
        await ipad.run((cid) => window.__T.openChest(cid), id); opened.push(id);
        await ipad.settle(1900); await ipad.run(() => { window.__T.act('skipspin'); window.__T.closeOv(); });
        await ipad.settle(700);
      }
      await ipad.run(() => { window.__T.openChest(window.__T.S().chests.length ? window.__T.S().chests[0].id : 'none'); window.__T.openChest(window.__T.S().chests.length ? window.__T.S().chests[0].id : 'none'); }); // double tap on a chest that is already gone
      for (let k = 0; k < 3; k++) { await ipad.hide(); await pc.settle(4000); await ipad.show(); await ipad.settle(3000); } // the iPad sleeps and wakes while the PC fights
      await syncAll(pc, ipad);
      const a = await peek(pc), b = await peek(ipad), back = opened.filter((id) => a.chests.includes(id) || b.chests.includes(id));
      const spam = (await ipad.run(() => window.__notes || [])).filter((t) => /synced|other device/i.test(t));
      return [
        ['The iPad got the PC\'s chests', have >= 4, `${have} chests`],
        ['Opened chests never come back on either device', back.length === 0 && opened.length === 4, `opened ${opened.join(',')}; back: ${back.join(',') || 'none'}`],
        ['Both devices show the same chests', JSON.stringify(a.chests) === JSON.stringify(b.chests), `PC ${a.chests.join(',')} · iPad ${b.chests.join(',')}`],
        ['No "synced from your other device" spam while the Knight fights', spam.length === 0, spam.length + ' notices: ' + spam.slice(0, 3).join(' | ')]
      ];
    }
  },
  {
    name: 'This device\'s own save comes back from the cloud while its base copy is old (update 60: the Dec 14 Gold flood)',
    async run(w) {
      const cloud = new Cloud();
      const pc = await w.make(cloud, 'PC').open();
      await freezeIdle(pc); await pc.settle(1500);
      const res = await pc.run(() => {
        const T = window.__T, me = T.writer(), copy = (o) => JSON.parse(JSON.stringify(o)), LSY = 'wave-quest-board-v1-synced';
        const out = {};
        // 1) only this page wrote since the base: the echo must not add our own +1000 G / +500 XP a second time
        let S = T.S(), base = copy(S); base.wid = me + ':1'; base.rev = 50; localStorage.setItem(LSY, JSON.stringify(base));
        const g0 = S.gold, x0 = S.xp; S.gold += 1000; S.xp += 500; S.idle.silver += 7; T.persist();
        let r = copy(T.S()); r.wid = me + ':2'; r.rev = 51; r.hist = [base.wid, r.wid];
        T.adopt(r); S = T.S(); out.own = [S.gold - g0, S.xp - x0];
        // 2) another device wrote in between: its +300 G still adds to ours
        base = copy(S); base.wid = me + ':3'; base.rev = 52; localStorage.setItem(LSY, JSON.stringify(base));
        const g1 = S.gold; S.gold += 1000; T.persist();
        r = copy(base); r.gold += 300; r.wid = 'otherdev.ab:4'; r.rev = 53; r.hist = [base.wid, r.wid];
        T.adopt(r); out.other = T.S().gold - g1;
        out.flood = T.flood();
        return out;
      });
      return [
        ['Own echo: Gold and XP counted once', res.own[0] === 1000 && res.own[1] === 500, `+${res.own[0]} G, +${res.own[1]} XP (expected +1000 G, +500 XP; the old merge gave +2000 G)`],
        ['Another device\'s Gold still adds up', res.other === 1300, `+${res.other} G (expected +1300)`],
        ['No flood repair needed', res.flood === false, '']
      ];
    }
  }
];

(async () => {
  const only = process.argv[2];
  const w = await world();
  let fails = 0, total = 0;
  for (const [i, sc] of SCENARIOS.entries()) {
    if (only && String(i + 1) !== only) continue;
    let checks;
    try { checks = await sc.run(w); } catch (e) { checks = [['Scenario ran', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' ')]]; }
    for (const c of w.browser.contexts()) await c.close().catch(() => {});
    const errs = w.devs.flatMap((d) => d.errors.map((e) => d.name + ': ' + e)); w.devs.length = 0;
    checks.push(['No game errors on either device', errs.length === 0, errs.slice(0, 2).join(' | ')]);
    console.log(`\n${i + 1}. ${sc.name}`);
    for (const [what, ok, note] of checks) { total++; if (!ok) fails++; console.log(`   ${ok ? 'PASS' : 'FAIL'}  ${what}${note ? '  (' + note + ')' : ''}`); }
  }
  console.log(`\n${total - fails} of ${total} checks passed.`);
  await w.close();
  process.exit(fails ? 1 : 0);
})();
