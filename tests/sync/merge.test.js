/* Quick checks of the merge rules in js/sync.js (no browser needed).  Run: node tests/sync/merge.test.js */
const { merge } = require('../../js/sync.js');
let fails = 0;
function check(what, ok, note) { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}${note ? '  (' + note + ')' : ''}`); }
const clone = (o) => JSON.parse(JSON.stringify(o));
const base = { v: 1, savedAt: 100, xp: 500, gold: 1000, gems: 3, shields: 1, seq: 5, settledThrough: '2026-12-12',
  weapons: { own: { w1: 1, w15: 3 }, eq: 'w15' }, idle: { stage: 4, kills: 10, ehp: 50, last: 1000, silver: 20, tot: { kills: 100, gold: 400 } }, world: { n: 1 },
  days: { '2026-12-13': { board: ['a', 'b', 'c'], done: ['a'], cleared: false } }, chests: [{ id: 'c3', tier: 'wood' }, { id: 'c4', tier: 'gold' }],
  log: [{ d: '2026-12-12', m: 'old line' }], bosses: { '2026-12-07': { steps: [true, false, false] } }, equip: ['r1', null, null] };

// 1. Reed upgraded on the iPad, quest done on the PC
let pc = clone(base), ipad = clone(base);
ipad.weapons.own.w15 = 4; ipad.gold -= 128; ipad.idle.silver -= 3; ipad.savedAt = 200;
pc.days['2026-12-13'].done.push('b'); pc.xp += 30; pc.gold += 12; pc.savedAt = 210;
let m = merge(base, pc, ipad);
check('Reed upgrade from the iPad kept', m.weapons.own.w15 === 4);
check('Quest from the PC kept', m.days['2026-12-13'].done.includes('b') && m.xp === 530);
check('Gold = spent on iPad + earned on PC', m.gold === 1000 - 128 + 12, m.gold);
check('Silver spent on the iPad', m.idle.silver === 17);

// 2. Both devices upgraded the Reed (both paid) -> two levels, capped at +10
pc = clone(base); ipad = clone(base); pc.weapons.own.w15 = 4; ipad.weapons.own.w15 = 4; pc.gold -= 128; ipad.gold -= 128;
pc.days['2026-12-13'].done.push('b'); // (the two copies differ: two real devices. Two IDENTICAL copies are one save seen twice, see 12.)
m = merge(base, pc, ipad);
check('Two upgrades on two devices = two levels', m.weapons.own.w15 === 5 && m.gold === 1000 - 256);
pc = clone(base); ipad = clone(base); base.weapons.own.w15 = 9; pc.weapons.own.w15 = 10; ipad.weapons.own.w15 = 10;
m = merge(base, pc, ipad); base.weapons.own.w15 = 3;
check('Never past +10', m.weapons.own.w15 === 10);

// 3. Chests: opened on one device, a new one found on the other
pc = clone(base); ipad = clone(base);
pc.chests = pc.chests.filter((c) => c.id !== 'c3'); // opened on PC
ipad.chests.push({ id: 'c5', tier: 'silver' }); ipad.seq = 6;
m = merge(base, pc, ipad);
check('Opened chest stays opened', !m.chests.some((c) => c.id === 'c3'));
check('New chest from the iPad arrives', m.chests.some((c) => c.id === 'c5'));
// both devices found a new chest with the same number
pc = clone(base); ipad = clone(base);
pc.chests.push({ id: 'c5', tier: 'wood' }); ipad.chests.push({ id: 'c5', tier: 'boss' }); pc.seq = ipad.seq = 6;
m = merge(base, pc, ipad);
check('Two different new chests with the same number: both kept', m.chests.length === 4 && new Set(m.chests.map((c) => c.id)).size === 4, m.chests.map((c) => c.id).join(','));
check('Next chest number is free', m.seq > 5 && !m.chests.some((c) => c.id === 'c' + m.seq), 'seq ' + m.seq);

// 4. Battle: the copy further along the road wins the battle spot; kills add up
pc = clone(base); ipad = clone(base);
pc.idle.stage = 6; pc.idle.kills = 2; pc.idle.ehp = 900; pc.idle.tot.kills = 140; pc.idle.last = 5000;
ipad.idle.stage = 4; ipad.idle.kills = 30; ipad.idle.ehp = 10; ipad.idle.tot.kills = 120; ipad.idle.last = 3000; ipad.savedAt = 999;
m = merge(base, pc, ipad);
check('Battle spot from the device further ahead', m.idle.stage === 6 && m.idle.kills === 2 && m.idle.ehp === 900);
check('Kill counts from both devices add up', m.idle.tot.kills === 160);
check('Idle clock = the latest one', m.idle.last === 5000);

// 5. Lists, flags and steps
pc = clone(base); ipad = clone(base);
pc.log.unshift({ d: '2026-12-13', m: 'PC line' }); ipad.log.unshift({ d: '2026-12-14', m: 'iPad line' });
pc.bosses['2026-12-07'].steps[1] = true; ipad.bosses['2026-12-07'].steps[2] = true;
pc.days['2026-12-13'].cleared = true; ipad.days['2026-12-13'].cleared = false; ipad.days['2026-12-13'].done.push('c'); ipad.savedAt = 999;
m = merge(base, pc, ipad);
check('Log lines from both, newest first', m.log.length === 3 && m.log[0].m === 'iPad line' && m.log[1].m === 'PC line');
check('Raid phases from both devices', m.bosses['2026-12-07'].steps.join() === 'true,true,true');
check('A cleared day stays cleared', m.days['2026-12-13'].cleared === true);

// 6. A deliberate fresh start or loaded backup replaces everything
pc = clone(base); ipad = clone(base); ipad.resetAt = 5000; ipad.xp = 0; ipad.gold = 0;
m = merge(base, pc, ipad);
check('Reset on the iPad wins over old progress', m.xp === 0 && m.gold === 0 && m.resetAt === 5000);

// 7. No base yet (first sync after this update): nothing is lost, the winner's choices are kept
pc = clone(base); ipad = clone(base); ipad.weapons.own.w15 = 5; pc.xp = 900; pc.weapons.eq = 'w1';
m = merge(null, pc, ipad, { prefer: 'l' });
check('Without a base: higher Reed level kept', m.weapons.own.w15 === 5);
check('Without a base: the PC (more XP) keeps its equipped weapon and XP', m.weapons.eq === 'w1' && m.xp === 900);

// 8. Nothing changed on one side: the other side is taken exactly
pc = clone(base); ipad = clone(base); ipad.gold = 1; ipad.weapons.eq = 'w1';
m = merge(base, pc, ipad);
check('One side unchanged: the other side taken as is', m.gold === 1 && m.weapons.eq === 'w1');
// equipped items move as one group (no duplicate relic in two slots)
pc = clone(base); ipad = clone(base); pc.equip = [null, 'r1', null]; ipad.equip = ['r1', 'r2', null]; ipad.savedAt = 999;
m = merge(base, pc, ipad);
check('Equipped relics move together', JSON.stringify(m.equip) === JSON.stringify(['r1', 'r2', null]));

// 9. update 55: Study on two devices. Topic XP adds up, answers from both stay, a sent Study Log row stays gone, reviews from both are kept
{
  const b9 = clone(base); b9.learn = { tx: { elec: 30 }, ca: {}, pa: {}, ra: {}, rev: [{ id: 'q:1', due: '2026-12-14', s: 1, n: 1 }], out: [{ id: 's1', q: 'old' }], beaten: 2 };
  const p9 = clone(b9), i9 = clone(b9);
  p9.learn.tx.elec = 40; p9.learn.ca['2026-12-14'] = { 0: { v: 5, ok: true } }; p9.learn.out = [{ id: 's2', q: 'pc' }]; // PC sent s1 to the sheet and answered a calc
  i9.learn.tx.elec = 33; i9.learn.tx.theo = 12; i9.learn.pa['2026-12-14'] = { p3: { t: 'my thought', r: 'p' } }; i9.learn.out.push({ id: 's3', q: 'ipad' });
  i9.learn.rev.push({ id: 'p:p3', due: '2026-12-15', s: 0, n: 1 }); i9.learn.beaten = 3; i9.savedAt = 999;
  m = merge(b9, p9, i9);
  check('Study: topic XP from both devices adds up', m.learn.tx.elec === 43 && m.learn.tx.theo === 12, JSON.stringify(m.learn.tx));
  check('Study: answers from both devices kept', m.learn.ca['2026-12-14'][0].ok === true && m.learn.pa['2026-12-14'].p3.t === 'my thought');
  check('Study: a row already sent to the sheet stays gone, new rows from both kept', m.learn.out.map((r) => r.id).sort().join(',') === 's2,s3', m.learn.out.map((r) => r.id).join(','));
  check('Study: reviews from both kept, beaten count kept', m.learn.rev.length === 2 && m.learn.beaten === 3);
}

{ // update 56: Prayer List
  const bp = clone(base); bp.prayers = [{ id: 'prA', who: 'Mom', what: 'knee surgery', tag: 'health', d: '2026-12-10', days: ['2026-12-12'], ck: [] }, { id: 'prB', who: 'Tom', what: 'new job', tag: 'work', d: '2026-12-11', days: [], ck: [] }];
  const pp = clone(bp), ip = clone(bp);
  pp.prayers[0].days.push('2026-12-14'); pp.prayers.push({ id: 'prC', who: 'Ana', what: 'exams', tag: 'work', d: '2026-12-14', days: [], ck: [] }); // PC: prayed for Mom, added Ana
  ip.prayers[0].days.push('2026-12-13'); ip.prayers[0].ck.push('2026-12-13'); ip.prayers = ip.prayers.filter((p) => p.id !== 'prB'); // iPad: prayed for Mom yesterday, checked in, removed Tom
  ip.prayers.push({ id: 'prD', who: 'Ben', what: 'grief', tag: 'heart', d: '2026-12-14', days: [], ck: [] }); ip.savedAt = 999;
  m = merge(bp, pp, ip);
  const mom = m.prayers.find((p) => p.id === 'prA');
  check('Prayers: days prayed on both devices kept', mom && mom.days.slice().sort().join(',') === '2026-12-12,2026-12-13,2026-12-14', mom && mom.days.join(','));
  check('Prayers: check-in from the iPad kept', mom && mom.ck.join(',') === '2026-12-13');
  check('Prayers: new requests from both devices kept, removed one stays gone', m.prayers.map((p) => p.id).sort().join(',') === 'prA,prC,prD', m.prayers.map((p) => p.id).join(','));
  const pa = clone(bp), ia = clone(bp); pa.prayers[1].ans = '2026-12-14'; pa.prayers[1].an = 'Got the job!'; ia.prayers[1].days.push('2026-12-14'); ia.savedAt = 999;
  m = merge(bp, pa, ia); const tom = m.prayers.find((p) => p.id === 'prB');
  check('Prayers: answered on PC + prayed on iPad both kept', tom.ans === '2026-12-14' && tom.an === 'Got the job!' && tom.days.includes('2026-12-14'));
}

{ // update 58: chests. Both devices cleared the same day while apart (each made its own daily chest): only one stays, at the better tier.
  const bc = clone(base); bc.chests = []; bc.days = bc.days || {}; bc.days['2026-12-14'] = { board: [], done: [], cleared: false };
  const pc = clone(bc), ic = clone(bc);
  pc.days['2026-12-14'].cleared = true; pc.chests.push({ id: 'c9', kind: 'daily', tier: 'wooden', date: '2026-12-14' });
  ic.days['2026-12-14'].cleared = true; ic.chests.push({ id: 'c9', kind: 'daily', tier: 'golden', date: '2026-12-14' }); ic.savedAt = 999;
  m = merge(bc, pc, ic);
  const dly = m.chests.filter((c) => c.kind === 'daily');
  check('Chests: one daily chest per day after both devices cleared it', dly.length === 1 && dly[0].tier === 'golden', JSON.stringify(m.chests));
  // the PC already opened that day's chest; the iPad (offline) made its own: no second chest for the same day
  const po = clone(bc), io = clone(bc);
  po.days['2026-12-14'].cleared = true; po.days['2026-12-14'].opened = true;
  io.days['2026-12-14'].cleared = true; io.chests.push({ id: 'c7', kind: 'daily', tier: 'silver', date: '2026-12-14' }); io.savedAt = 999;
  m = merge(bc, po, io);
  check('Chests: a day whose chest was opened on one device gets no second chest', m.chests.length === 0 && m.days['2026-12-14'].opened === true, JSON.stringify(m.chests));
  // a Guardian chest from the PC battle and a login chest on the iPad with the same number: both are real, both stay
  const pg = clone(bc), ig = clone(bc);
  pg.chests.push({ id: 'c5', kind: 'shop', tier: 'silver', date: '2026-12-14', src: 'guard' });
  ig.chests.push({ id: 'c5', kind: 'login', tier: 'golden', date: '2026-12-14', src: 'login' });
  m = merge(bc, pg, ig);
  check('Chests: two different new chests with the same number both stay', m.chests.length === 2 && m.seq > 5, m.chests.map((c) => c.id).join(','));
  // a chest opened on the iPad stays opened when the PC's (older) copy still has it
  const bo = clone(bc); bo.chests = [{ id: 'c3', kind: 'boss', tier: 'boss', date: '2026-12-13' }, { id: 'c4', kind: 'level', tier: 'level', date: '2026-12-13' }];
  const pk = clone(bo), ik = clone(bo); ik.chests = ik.chests.filter((c) => c.id !== 'c3'); pk.gold += 7;
  m = merge(bo, pk, ik);
  check('Chests: an opened chest never comes back', m.chests.map((c) => c.id).join(',') === 'c4', m.chests.map((c) => c.id).join(','));
}

{ // update 58: Ebenezer Stones (Check-in) from both devices are kept
  const bs = clone(base); bs.stones = [{ id: 'stA', d: '2026-12-13', t: 'old', g: '' }];
  const ps = clone(bs), is = clone(bs);
  ps.stones.push({ id: 'stB', d: '2026-12-14', t: 'helped in the lab', g: 'patience' });
  is.stones.push({ id: 'stC', d: '2026-12-14', t: 'ran 3 km', g: '' }); is.stones = is.stones.filter((x) => x.id !== 'stA'); is.savedAt = 999;
  m = merge(bs, ps, is);
  check('Stones: new stones from both kept, removed one stays gone', m.stones.map((x) => x.id).sort().join(',') === 'stB,stC', m.stones.map((x) => x.id).join(','));
}

{ // 12. update 64: the same save seen twice (an echo) is never added to itself
  const pc = clone(base); pc.gold += 500; pc.idle.tot.kills += 40; pc.savedAt = 300;
  const echo = clone(pc); echo.savedAt = 310; echo.wid = 'x:310'; echo.rev = 9; echo.hist = ['x:310'];
  const m = merge(base, pc, echo);
  check('Echo: two identical copies count once (Gold)', m.gold === 1500, m.gold);
  check('Echo: two identical copies count once (kills)', m.idle.tot.kills === 140, m.idle.tot.kills);
}
{ // 13. update 64: the safety net. Both copies grew, and the total would jump far past both: keep the bigger copy
  const b = clone(base); b.gold = 5000; b.idle.gf = 0.4;
  const pc = clone(b), ipad = clone(b); pc.gold = 140000; ipad.gold = 141000; pc.idle.gf = 0.9; ipad.idle.gf = 0.2; ipad.savedAt = 400;
  const alarms = [], m = merge(b, pc, ipad, { alarms });
  check('Safety net: a doubled total is not believed', m.gold === 141000, m.gold);
  check('Safety net: it is noted', alarms.length === 1 && alarms[0].k === 'gold', JSON.stringify(alarms));
  check('Idle loose change (gf) is never added up', m.idle.gf < 1, m.idle.gf);
  const p2 = clone(b), i2 = clone(b); p2.gold = 5600; i2.gold = 5300;
  check('Safety net: normal play on two devices still adds up', merge(b, p2, i2).gold === 5900);
}

console.log(fails ? `${fails} merge checks FAILED` : 'All merge checks passed.');
process.exit(fails ? 1 : 0);
