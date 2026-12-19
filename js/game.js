/* Wave's Quest: game logic. Plain JavaScript, no build step. */
(function () {
'use strict';

/* ---------- helpers ---------- */
var $ = function (s) { return document.querySelector(s); };
var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var pad = function (n) { return String(n).padStart(2, '0'); };
var dstr = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
var parse = function (s) { var p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
var addDays = function (s, n) { var d = parse(s); d.setDate(d.getDate() + n); return dstr(d); };
var todayStr = function () { return dstr(new Date()); };
var weekdayOf = function (s) { return parse(s).getDay(); };
var mondayOf = function (s) { return addDays(s, -((weekdayOf(s) + 6) % 7)); };
var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
var niceDate = function (s) { var d = parse(s); return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; };
var shortDate = function (s) { var d = parse(s); return d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3); };
var reduced = function () { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
function hashStr(s) { var h = 1779033703 ^ s.length; for (var i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return function () { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^= h >>> 16) >>> 0; }; }
function seeded(s) { var a = hashStr(s)(); return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shuffle(arr, rng) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function rand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

/* ---------- pixel icons ---------- */
var SHAPES = {
  heart: ['.##..##.', '########', '########', '########', '.######.', '..####..', '...##...', '........'],
  star: ['...##...', '...##...', '########', '.######.', '..####..', '.##..##.', '.#....#.', '........'],
  bolt: ['.....##.', '....##..', '...##...', '..#####.', '....##..', '...##...', '..##....', '..#.....'],
  coin: ['..####..', '.######.', '##.##.##', '##.##.##', '##.##.##', '##.##.##', '.######.', '..####..'],
  cat: ['#......#', '##....##', '########', '#.####.#', '########', '########', '.######.', '..####..'],
  gear: ['...##...', '.#.##.#.', '.######.', '##....##', '##....##', '.######.', '.#.##.#.', '...##...'],
  book: ['.#######', '##.....#', '##.###.#', '##.....#', '##.###.#', '##.....#', '.#######', '..#.....'],
  key: ['.####...', '##..##..', '#....#..', '##..##..', '.####...', '..##....', '..###...', '..##....'],
  flame: ['...#....', '...##...', '..###.#.', '.######.', '.######.', '########', '.######.', '..####..'],
  tool: ['##....##', '###..###', '.######.', '..####..', '...##...', '...##...', '..####..', '..####..'],
  shield: ['########', '#.####.#', '#.####.#', '#.####.#', '.#.##.#.', '.#.##.#.', '..####..', '...##...'],
  crown: ['#..##..#', '##.##.##', '########', '########', '.######.', '.######.', '........', '........'],
  paw: ['.#..#...', '###.###.', '.#..#...', '..####..', '.######.', '.######.', '..#..#..', '........'],
  cross: ['...##...', '...##...', '########', '########', '...##...', '...##...', '...##...', '...##...'],
  gem: ['..####..', '.######.', '########', '########', '.######.', '..####..', '...##...', '........'],
  bulb: ['..####..', '.######.', '.######.', '.######.', '..####..', '..####..', '...##...', '...##...'],
  chip: ['.#.##.#.', '########', '##....##', '########', '##....##', '########', '.#.##.#.', '........'],
  chest: ['.######.', '########', '########', '#######.', '###..###', '########', '########', '########'],
  drop: ['...##...', '...##...', '..####..', '.######.', '########', '########', '.######.', '..####..'],
  moon: ['..####..', '.###....', '###.....', '###.....', '###.....', '.###....', '..#####.', '...###..'],
  sword: ['......##', '.....###', '....###.', '#..###..', '##.###..', '.####...', '..##....', '.#..#...'],
  camera: ['..####..', '########', '#.####.#', '#.#..#.#', '#.#..#.#', '#.####.#', '########', '........'],
  note: ['######..', '#....##.', '#.##.###', '#......#', '#.####.#', '#......#', '#.####.#', '########'],
  check: ['########', '#......#', '#.....##', '#....#.#', '##..##.#', '#.###..#', '#..#...#', '########'],
  frog: ['.##..##.', '#.#..#.#', '########', '########', '#......#', '.######.', '.#....#.', '##....##'],
  clock: ['..####..', '.#..#.#.', '#...#..#', '#...#..#', '#...###.', '#......#', '.#....#.', '..####..'],
  link: ['....###.', '...#...#', '...#..#.', '..#.##..', '..##.#..', '.#..#...', '#...#...', '.###....'],
  wave: ['........', '.##.....', '#..#..#.', '....##..', '.##.....', '#..#..#.', '....##..', '........'],
  pin: ['..####..', '.######.', '.######.', '..####..', '...##...', '...##...', '...#....', '...#....'],
  pad: ['........', '.######.', '##.##.##', '#...####', '##.##..#', '########', '##....##', '........'],
  run: ['....##..', '....##..', '..####..', '.#.##.#.', '...##...', '..#..#..', '.#....#.', '#.....#.'],
  scroll: ['.######.', '#......#', '.#.##.#.', '.#....#.', '.#.##.#.', '.#....#.', '#......#', '.######.'],
  bag: ['..####..', '.#....#.', '########', '#......#', '#.####.#', '#......#', '#......#', '########'],
  home: ['...##...', '..####..', '.######.', '########', '.#....#.', '.#.##.#.', '.#.##.#.', '.######.'],
  pray: ['...##...', '..####..', '..####..', '..####..', '..####..', '.##..##.', '##....##', '##....##']
};
var _icoCache = {};
function iconCells(shape) {
  if (_icoCache[shape]) return _icoCache[shape];
  var src = (SHAPES[shape] || SHAPES.gem).map(function (r) { return r.split('').map(function (c) { return c === '#' ? 1 : 0; }); });
  var g = []; for (var y = 0; y < 16; y++) g.push(new Array(16).fill(0));
  var at = function (x, y) { return y >= 0 && y < 8 && x >= 0 && x < 8 ? src[y][x] : 0; };
  for (var yy = 0; yy < 8; yy++) for (var xx = 0; xx < 8; xx++) {
    var P = src[yy][xx], A = at(xx, yy - 1), B = at(xx + 1, yy), C = at(xx - 1, yy), Dd = at(xx, yy + 1);
    g[yy * 2][xx * 2] = C === A && C !== Dd && A !== B ? A : P; g[yy * 2][xx * 2 + 1] = A === B && A !== C && B !== Dd ? B : P;
    g[yy * 2 + 1][xx * 2] = Dd === C && Dd !== B && C !== A ? C : P; g[yy * 2 + 1][xx * 2 + 1] = B === Dd && B !== A && Dd !== C ? Dd : P;
  }
  var get = function (x, y) { return y >= 0 && y < 16 && x >= 0 && x < 16 ? g[y][x] : 0; }, out = { fill: '', hi: '', sh: '', ol: '' };
  for (var y2 = -1; y2 <= 16; y2++) for (var x2 = -1; x2 <= 16; x2++) {
    var r = '<rect x="' + (x2 + 1) + '" y="' + (y2 + 1) + '" width="1" height="1"/>';
    if (get(x2, y2)) { out.fill += r; if (!get(x2, y2 - 1) || (!get(x2 - 1, y2) && !get(x2 - 1, y2 - 1))) out.hi += r; else if (!get(x2, y2 + 1) || !get(x2 + 1, y2)) out.sh += r; }
    else if (get(x2 + 1, y2) || get(x2 - 1, y2) || get(x2, y2 + 1) || get(x2, y2 - 1)) out.ol += r;
  }
  return (_icoCache[shape] = out);
}
/* update 59: Wave's own Gemini paintings, pixelated with Codixel (js/art_gem.js, tools/gem59). Classic art stays as the fallback (Status > Art style). */
var GEM = window.WQ_GEM || null;
function gemOn() { return !!GEM && !(typeof S !== 'undefined' && S && S.classicArt); }
function gemSvg(key, g, cls) { return g ? pixSvg('gem:' + key, g.rows, g.pal, cls) : ''; }
function evIcon(ev, cls) { return gemOn() && GEM.ev[ev.id] ? gemSvg('ev:' + ev.id, GEM.ev[ev.id], (cls || '') + ' evico') : icon(ev.ic, cls); }
function icon(shape, cls) {
  if (gemOn() && GEM.icon[shape]) return gemSvg('i:' + shape, GEM.icon[shape], (cls || '') + ' hdico gemico');
  var hi = window.WQ_HD && window.WQ_HD.icon && window.WQ_HD.icon[shape];
  if (hi && !(S && S.classicArt)) return pixSvg('hdi:' + shape, hi.rows, hi.pal, (cls || '') + ' hdico');
  var c = iconCells(shape);
  return '<svg class="' + (cls || '') + '" viewBox="0 0 18 18" shape-rendering="crispEdges" aria-hidden="true"><g fill="#0b0d14" opacity=".8">' + c.ol + '</g><g fill="currentColor">' + c.fill + '</g><g fill="#fff" opacity=".42">' + c.hi + '</g><g fill="#000" opacity=".28">' + c.sh + '</g></svg>';
}

/* ---------- game data ---------- */
var R = {
  F: { name: 'Faith', cls: 'faith', klass: 'Paladin' }, B: { name: 'Body', cls: 'body', klass: 'Brawler' }, M: { name: 'Mind', cls: 'mind', klass: 'Tech' },
  C: { name: 'Craft', cls: 'craft', klass: 'Engineer' }, K: { name: 'Kindness', cls: 'kind', klass: 'Medic' }, T: { name: 'Treasury', cls: 'treasury', klass: 'Merchant' }
};
/* update 24: class icons (16x16 pixel art), shown on every quest card */
var CLASS_ICONS = {
  F: { pal: { o: '#0b0d14', w: '#f2f6ff', s: '#9aa3b2', g: '#f2c14e', G: '#c98a1e' }, rows: ['................', '.oooooooooooooo.', '.owwwwwggwwwwso.', '.owwwwwggwwwwso.', '.owwwwwggwwwwso.', '.owggggggggggso.', '.owGGGGggGGGGso.', '.owwwwwggwwwwso.', '.owwwwwggwwwwso.', '..owwwwggwwwso..', '..owwwwggwwwso..', '...owwwGGwwso...', '....owwwwsso....', '.....owwsso.....', '......osso......', '.......oo.......'] },
  B: { pal: { o: '#0b0d14', R: '#d8382f', L: '#ff6a5f', D: '#8a1a20', B: '#f0e6d0', b: '#c8b8a0' }, rows: ['................', '................', '..ooooooooooooo.', '..oLLoLLoLLoLLo.', '..oRRoRRoRRoRRo.', '..oRRoRRoRRoRRo.', '..oDDoDDoDDoDDo.', '.ooRRRRRRRRRRRo.', '.oLLLLoRRRRRRRo.', '.oRRRRoRRRRRRRo.', '..ooooRRRRRRRRo.', '...oRRRRRRRRRDo.', '...oDDDDDDDDDDo.', '...oBBBBBBBBBBo.', '...oBbBbBbBbBbo.', '...oooooooooooo.'] },
  M: { pal: { o: '#0b0d14', U: '#1e3f8a', B: '#3a78e0', c: '#7ff6ff', w: '#ffffff', P: '#9aa3b2' }, rows: ['................', '....P.P.P.P.....', '....P.P.P.P.....', '..oooooooooooo..', 'PPoUUUUUUUUUUoPP', '..oUBBBBBBBBUo..', 'PPoUBccccccBUoPP', '..oUBcwwwwcBUo..', 'PPoUBcwwwwcBUoPP', '..oUBccccccBUo..', 'PPoUBBBBBBBBUoPP', '..oUUUUUUUUUUo..', '..oooooooooooo..', '....P.P.P.P.....', '....P.P.P.P.....', '................'] },
  C: { pal: { o: '#0b0d14', O: '#ff9a3c', F: '#c0641a', f: '#ffd0a0' }, rows: ['......oooo......', '......ofOo......', '..oo..ofOo..oo..', '.ofOooOOOOooOOo.', '.ofOOOOOOOOOOOo.', '..ofOOooooOOOo..', 'ooOOOo....oOOOoo', 'ofOOOo....oOOFFo', 'oOOOOo....oOFFFo', 'ooOOOo....oFFFoo', '..oOOFooooFFFo..', '.oOFFFFFFFFFFFo.', '.oFFooFFFFooFFo.', '..oo..oFFo..oo..', '......oFFo......', '......oooo......'] },
  K: { pal: { o: '#0b0d14', K: '#ff7ac8', k: '#ffd0ea', D: '#c0407a', w: '#ffffff' }, rows: ['................', '..oooo....oooo..', '.oKKKKo..oKKKKo.', 'oKkKKKKooKKKKKKo', 'oKkKKKKwwKKKKKKo', 'oKKKKKKwwKKKKKKo', 'oKKKKwwwwwwKKKKo', 'oKKKKwwwwwwKKKKo', '.oKKKKKwwKKKKKo.', '.oKKKKKwwKKKKKo.', '..oKKKKKKKKKKo..', '...oKKKKKKKKo...', '....oDKKKKDo....', '.....oDKKDo.....', '......oDDo......', '.......oo.......'] },
  T: { pal: { o: '#0b0d14', N: '#8a4ad0', n: '#c08af0', D: '#4a2a6a', Y: '#ffe27a', G: '#f2b52e' }, rows: ['......oooo......', '.....oNNNNo.....', '......oGGo......', '.....oNNNNo.....', '....oNnNNNNo....', '...oNnNNNNNNo...', '..oNnNNYYNNNNo..', '.oNnNYGGYNNNNNo.', '.oNNNYGGYNNNNNo.', '.oNNNNYYNNNNNNo.', '.oNNNNNNNNNNNNo.', '.oNNNNNNNNNNNDo.', '..oNNNNNNNNNDo..', '...oDDDDDDDDo...', '....oooooooo....', '................'] }
};
function classIcon(k, cls) { if (gemOn() && GEM.cls[k]) return gemSvg('cls:' + k, GEM.cls[k], 'cico' + (cls ? ' ' + cls : '')); var c = CLASS_ICONS[k]; return c ? pixSvg('cls:' + k, c.rows, c.pal, 'cico' + (cls ? ' ' + cls : '')) : ''; }
var TIER = { e: ['Easy', 10], g: ['Goofy', 15], m: ['Medium', 25], h: ['Hard', 50], s: ['Wildcard', 30], x: ['Epic', 100], a: ['Anchor', 20] };
var GOLD = { e: 10, g: 15, m: 20, s: 25, h: 40, x: 60, a: 20 };
var REROLL_COST = 15;
var WIN_LINES = ['QUEST COMPLETE!', 'Critical success!', 'The bards will sing of this.', 'Flawless victory.', 'Too easy, hero.', 'Another page for the legend.', 'The tavern hears of your deeds.', 'Certified W.', 'GG, next!'];
var STEP_LINES = ['Combo +1!', 'Step cleared!', 'The party presses on…', 'Nice rep, hero!', 'Keep the chain going!'];

var POOL = [
  // Faith
  ['f1', 'F', 'e', 'Pray for three people by name, one minute each.', 3],
  ['f2', 'F', 'e', "Write one verse from today's Luke chapter on a sticky note and put it where you will see it.", 3],
  ['f3', 'F', 'm', 'Journal: where did you see God act yesterday? Write three specifics.', 6, 'Naming specifics trains your attention to notice good things.'],
  ['f4', 'F', 'm', 'Memorize one short verse from Luke. Say it five times from memory tonight.', 10],
  ['f5', 'F', 'h', "Read today's Luke chapter, write a 5-sentence summary in your own words, then name one thing you will do about it.", 20],
  ['f6', 'F', 's', 'Text a friend an encouraging verse and ask how you can pray for them.', 4],
  ['f7', 'F', 'h', 'Share your testimony in 60 seconds with one person today, or record it as a voice note.', 10],
  ['f8', 'F', 'm', "Look up the meaning of one word from today's reading (Greek if you feel bold).", 8],
  ['f9', 'F', 'g', 'Sing one worship song at full volume while brushing your teeth.', 3],
  // Body
  ['b1', 'B', 'e', 'Drink a full glass of water before you touch your phone.', 1, 'Make the good action the very first thing in the morning (Atomic Habits: habit stacking).'],
  ['b2', 'B', 'e', '5-minute stretch: hamstrings, hips, shoulders.', 5],
  ['b3', 'B', 'm', "Gym day: finish today's lift list and log every set in your Workout tab.", 60],
  ['b4', 'B', 'm', 'Walk 10 minutes right after class with your phone in your pocket.', 10, 'A short walk breaks the pull toward the screen.'],
  ['b5', 'B', 'h', 'Beat your last logged number on your first lift: one more rep or a little more weight.', 10],
  ['b6', 'B', 'g', 'Do 10 pull-up attempts and announce each one like a wrestling commentator.', 5],
  ['b7', 'B', 's', 'Get 10 minutes of morning daylight before any screen. A balcony counts.', 10, 'Morning light helps set your body clock.'],
  ['b8', 'B', 'e', 'Full 2-minute brush, then floss.', 2],
  ['b9', 'B', 'm', 'Make or help make one real meal with protein and a vegetable.', 30],
  ['b10', 'B', 'h', 'Plank for 60 seconds. Three attempts allowed, rest as needed.', 5],
  ['b11', 'B', 'e', 'Stand up and walk for 2 minutes at the top of every hour tonight.', 2],
  // Mind
  ['m1', 'M', 'e', 'Watch one 10-minute electronics video and write down one thing you learned.', 12],
  ['m2', 'M', 'm', 'Solve three problems on capacitors and RC circuits (τ = RC) and check each answer.', 25],
  ['m3', 'M', 'm', "Explain Ohm's law out loud to the wall in 60 seconds, no notes.", 5, "The Feynman technique: if you can't explain it simply, you've found what to study next."],
  ['m4', 'M', 'h', 'Research paper: write 200 words, or find two sources and note one key finding from each.', 30],
  ['m5', 'M', 'e', "Reread yesterday's notes for 5 minutes before learning anything new.", 5, 'Reviewing before new material is spaced repetition at its simplest.'],
  ['m6', 'M', 'm', 'Prep one tutoring example: one worked problem plus the trap students fall into.', 20],
  ['m7', 'M', 'h', 'Build and test one tiny circuit: LED plus resistor, then add a button. Photograph it.', 40],
  ['m8', 'M', 's', 'Learn five physics terms in both Thai and English that your students trip over.', 10],
  ['m9', 'M', 'g', 'Explain one physics idea to a family dog using only sound effects and one analogy.', 5],
  ['m10', 'M', 'e', 'Two-minute rule: open your project notes and write only the first tiny step.', 2, 'Atomic Habits: make it so small you cannot say no.'],
  ['m11', 'M', 'h', 'Tiny prototype: sketch a device as exactly three boxes (sensor, brain, output). Stop there.', 15, 'Scope it so small it cannot fall apart before you start.'],
  ['m12', 'M', 'm', 'Matrix practice: five multiplication problems, rows times columns.', 15],
  ['m13', 'M', 's', 'Pick a medical instrument (ECG, pulse oximeter, thermometer) and explain how it measures in five sentences.', 15],
  ['m14', 'M', 'e', "Write tomorrow's three must-do things on one sticky note tonight.", 3],
  ['m15', 'M', 'h', 'Two focus blocks: 25 minutes with your phone in another room, 5 minutes off, repeat.', 60],
  ['m16', 'M', 's', 'Pick a stop time for Pixel Gun 3D before you open it. Stop when the time comes.', 5, 'Deciding the end in advance beats deciding in the moment.'],
  // Craft
  ['c1', 'C', 'e', 'Write one video idea in your Ideas tab, even a bad one.', 2],
  ['c2', 'C', 'm', 'Film 30 seconds of raw footage of something you are building or doing.', 10],
  ['c3', 'C', 'h', 'Edit a 60-second clip start to finish and export it.', 60],
  ['c4', 'C', 'm', 'Sketch the joint you are least sure of on the bed frame or workout station and list its dimensions.', 20],
  ['c5', 'C', 'e', 'Tidy your workbench for 5 minutes: every tool back in its place.', 5, 'Environment design: make the good action obvious and easy.'],
  ['c6', 'C', 'g', 'Name your next build like a Pixel Gun 3D weapon: stats, rarity, special ability.', 5],
  ['c7', 'C', 'h', 'Gym area: clear one corner, rebuild one cable run or fix one piece of equipment.', 45],
  ['c8', 'C', 's', "Set out tomorrow's first-task tools on your desk tonight so the first step is already in sight.", 5, 'Atomic Habits: design your environment so the cue is unavoidable.'],
  ['c9', 'C', 'm', 'Write a 5-step plan for the Bench build with measurements and a shopping list.', 25],
  ['c10', 'C', 's', 'Watch 5 minutes of a build or repair video, pause, and write down one trick to steal.', 10],
  ['c11', 'C', 'g', 'Build something absurd from junk in 10 minutes. Name it. It does not need to work.', 10],
  // Kindness
  ['k1', 'K', 'm', "Night bike run: feed any stray cats or dogs you meet, and bring water too.", 30],
  ['k2', 'K', 'e', 'Send one real compliment to someone. Make it specific.', 2],
  ['k3', 'K', 'e', 'Reply to one chat you have been putting off.', 3],
  ['k4', 'K', 'm', 'Do a chore for your parents before they ask.', 15],
  ['k5', 'K', 'm', 'Call or voice-message someone you have not spoken to in a month.', 10, 'Close relationships are consistently linked with wellbeing and health.'],
  ['k6', 'K', 'h', 'Evangelism quest: invite one person to church or Tuesday Bible study. Be kind, no pressure.', 10],
  ['k7', 'K', 's', 'Anonymous kindness: pay for someone’s drink or leave a kind note and tell no one.', 5],
  ['k8', 'K', 'm', "Ask Yam three questions you don't know the answers to, then just listen.", 20],
  ['k9', 'K', 'g', 'Give a stray a royal title and a dramatic backstory. Tell Yam.', 5],
  ['k10', 'K', 's', 'Write a thank-you message to a teacher or mentor who helped you.', 10],
  ['k11', 'K', 'e', 'Pick up five pieces of litter on your route.', 5],
  ['k12', 'K', 's', 'Plan a tiny surprise for Yam this week: a note, a snack, or a playlist.', 15],
  ['k13', 'K', 'h', 'Offer free help to one person who is stuck (a student, a friend) and follow through.', 30],
  // Treasury
  ['t1', 'T', 'e', "Log today's spending in your Cash tab, even if it is zero.", 2],
  ['t2', 'T', 'm', 'List three skills someone would pay you for. Circle the easiest to sell.', 10],
  ['t3', 'T', 'm', 'Message one person who could use tutoring and offer a trial session.', 5],
  ['t4', 'T', 'h', 'Draft a one-page offer: what you teach, your price, how to book. Make it shareable.', 30],
  ['t5', 'T', 'e', 'Find one subscription or habit that costs money without giving value. Cancel it or write it down.', 5],
  ['t6', 'T', 's', 'Research one way someone your age earns money online or locally and write the first step.', 15],
  ['t7', 'T', 'g', "Write your 'future millionaire' sticky note in the voice of an old fantasy merchant.", 3],
  ['t8', 'T', 'm', 'Price one build: list the material cost for the bed frame or workout station.', 20],
  ['t9', 'T', 's', "Ask someone you respect: 'What is one thing I should learn to earn more?' Write down the answer.", 10],
  ['t10', 'T', 'h', 'Earn money from a NEW source today. Any amount counts.', 60],
  // Added in update 2
  ['f10', 'F', 'e', 'Thank God out loud for three small things you usually skip past.', 2],
  ['f11', 'F', 'm', 'Write a short prayer for someone you find hard to love, then pray it twice.', 6, 'Praying for someone often softens how you see them.'],
  ['f12', 'F', 's', "Read today's Luke chapter aloud, slowly, as if telling it to a friend.", 15],
  ['f13', 'F', 'g', 'Read your verse in a dramatic movie-trailer voice, then again quietly and sincerely.', 3],
  ['b12', 'B', 'e', 'Do 10 slow squats before your first snack or coffee.', 2],
  ['b13', 'B', 'm', 'Try one exercise you have never done at the gym. Learn the form first.', 20],
  ['b14', 'B', 'g', 'Dance for one full song. No audience required.', 4],
  ['b15', 'B', 's', 'Set a wind-down alarm 30 minutes before midnight and follow it.', 30, 'A steady bedtime routine supports better sleep.'],
  ['b16', 'B', 'h', 'Run or brisk-walk for 20 minutes without stopping.', 20],
  ['b17', 'B', 'e', 'Fill your water bottle and keep it within reach all evening.', 1],
  ['m17', 'M', 'm', 'Teach one concept from class to someone at home in under 3 minutes.', 10],
  ['m18', 'M', 'e', 'Write down the one question you still cannot answer from today.', 3],
  ['m19', 'M', 'h', 'Redo one past homework or quiz problem you got wrong, from scratch.', 25, 'Fixing your own mistakes sticks better than rereading.'],
  ['m20', 'M', 's', 'Look up one real medical device company and write what it builds and for whom.', 15],
  ['m21', 'M', 'g', 'Describe your day as a game patch note: bug fixes, new features, balance changes.', 4],
  ['m22', 'M', 'm', "Draw a circuit for Ohm's law with real values and calculate every current and voltage.", 20],
  ['m23', 'M', 's', 'Memory palace: place five terms from today around your room, then walk through and recall them.', 10],
  ['m24', 'M', 'h', 'Read one section of a research paper and write a 3-sentence summary of its method.', 30],
  ['c12', 'C', 'e', 'Take one photo of your current build and write a caption for it.', 3],
  ['c13', 'C', 'm', 'Plan a video: write the three shots that would show your next build best.', 10],
  ['c14', 'C', 'g', 'Hold a 60-second ribbon-cutting ceremony for something you just finished.', 2],
  ['c15', 'C', 's', 'Clean or oil one tool. Take a before and after photo.', 10],
  ['c16', 'C', 'h', 'Do the first physical step of a build: measure, mark, or cut one piece.', 40],
  ['c17', 'C', 'm', 'Make a parts list for one circuit idea with exact component values.', 15],
  ['k14', 'K', 'e', 'Ask your parents about their day and listen without your phone.', 5],
  ['k15', 'K', 'm', "Prepare tomorrow night's stray-feeding kit: food, water, a bowl.", 10],
  ['k16', 'K', 'g', 'Give a stray a motivational speech before they eat. Keep a straight face.', 3],
  ['k17', 'K', 's', 'Write a note of encouragement to a student and give it to them.', 10],
  ['k18', 'K', 'h', 'Spend 30 minutes helping someone with something they asked for, phone away.', 30],
  ['k19', 'K', 'e', 'Thank someone who usually goes unthanked: a guard, a cleaner, a canteen worker.', 2],
  ['t11', 'T', 'e', 'Write down the price of one thing you almost bought. Decide yes or no tomorrow.', 3, 'A 24-hour pause cuts impulse buys.'],
  ['t12', 'T', 'm', 'Compare two ways to earn from tutoring (private, online, group) and pick one to test.', 20],
  ['t13', 'T', 's', 'Record a 60-second tutoring teaser and save it as a draft.', 15],
  ['t14', 'T', 'h', 'Do one hour of focused work that is paid or builds directly toward paid work.', 60],
  ['t15', 'T', 'g', 'Count your savings in the voice of a dragon counting treasure. Then write the number down.', 3],
  // Added in update 4: electric guitar (Craft)
  ['c18', 'C', 'm', 'Worship Riff Practice: chord transitions, lead lines, or dynamics for one worship song.', 15, 'Slow and clean beats fast and sloppy.'],
  ['c19', 'C', 'h', 'Metal / Post-Hardcore Riff Shred: drill downpicking, palm-muting, or one breakdown riff cleanly with a metronome.', 15, 'Start the metronome slow. Add 5 BPM only when it is clean.'],
  ['c20', 'C', 'e', 'Tone Dial & Jam: plug in the electric, dial a clean worship or heavy tone, and play one full song start to finish.', 10],
  ['c21', 'C', 'm', 'Record a 30-second voice-memo or video of a riff you are working on and listen back once.', 10],
  ['c22', 'C', 'm', 'Learn one new riff or lick by ear from a song you love. Just the first four bars counts.', 15],
  // Added in update 4: GOOFY music quests, 5 minutes, bonus Gold
  ['b18', 'B', 'g', 'Air-Guitar / Air-Drum Breakdown: put on a metalcore or post-hardcore track and go full energy through one breakdown.', 5, '', 20],
  ['f14', 'F', 'g', 'Lyric Deep-Dive (Faith): listen to one worship song with zero multitasking and read every lyric slowly.', 5, '', 20],
  ['m25', 'M', 'g', 'Lyric Deep-Dive (Mind): listen to one song with zero multitasking, read every lyric, and write what it is really about.', 5, '', 20],
  ['c23', 'C', 'g', 'Deep Cut Discovery: queue up one brand-new song or album track you have never heard before.', 5, '', 20],
  ['m26', 'M', 'g', 'Boss Theme Sync: put on an epic heavy track while you knock out your hardest quest of the day. +5 bonus Gold.', 5, 'Pair it with your hardest quest for the +5 G.', 25],
  // Added in update 5: creator (TikTok)
  ['c24', 'C', 'e', 'B-roll run: film a 15-second clip of something you are building or wiring. Raw footage is fine.', 5],
  ['c25', 'C', 'e', 'Hook forge: write 3 opening lines for future TikToks. The first 2 seconds decide everything.', 5],
  ['c26', 'C', 'm', 'Physics in 30: explain one physics idea with a single prop and film it.', 20, 'Teaching on camera is tutoring practice too.'],
  ['c27', 'C', 'm', 'Clip it: edit a Minecraft or PG3D clip with a cut, a caption and a sound.', 20],
  ['c28', 'C', 's', 'Friendly NPC mode: reply to 3 comments or DMs on your TikTok.', 5],
  ['c29', 'C', 'h', 'Ship it: post one TikTok (a build, physics or gaming). Done beats perfect.', 30],
  // gospel through creating (shy-friendly ramp)
  ['f15', 'F', 'e', 'Stealth verse: add a Bible verse to the caption of your next video or story.', 3],
  ['f16', 'F', 'm', 'Hands-only worship: record a worship riff on guitar, hands only, no face. Save it or post it.', 15],
  ['f17', 'F', 'm', 'Testimony draft: write your story as a 30-second script. Private, just for you.', 15, 'Nobody has to see it yet. Writing it is the first brave step.'],
  ['f18', 'F', 's', 'Faceless voice-over: read one verse over workshop or build footage.', 15],
  ['f19', 'F', 'e', 'Verse drop: share one verse as a story over a background you shot yourself.', 5],
  ['f20', 'F', 'h', 'Boss move: post one piece of faith content in any format. Faceless counts. Shy is allowed, brave gets paid.', 30],
  // Minecraft
  ['m27', 'M', 'm', 'Redstone lab: build an AND gate and an OR gate in Minecraft, then explain their truth tables out loud.', 25, 'Same logic as the chips on your breadboard.'],
  ['c30', 'C', 's', 'Block physics: build a physics demo in Minecraft (pendulum, ramp or circuit) and film 15 seconds of it.', 30],
  ['m28', 'M', 'e', 'Respawn timer: before Minecraft or PG3D, set a timer for your stop time. Respawn into real life when it rings.', 2, 'Deciding the end before you start is the whole trick.'],
  ['m29', 'M', 'g', 'Nature documentary: narrate 5 minutes of Minecraft like a wildlife film. Creepers are majestic.', 5, '', 20],
  // reading and learning
  ['m30', 'M', 'e', 'Page grind: read 10 pages of a real book.', 15],
  ['m31', 'M', 'm', 'Recap: sum up the last chapter you read in 3 lines.', 10, 'Recalling it in your own words is what makes it stick.'],
  ['m32', 'M', 's', 'Pass it on: teach one idea from your reading to someone, or to the camera.', 10],
  // church people
  ['k20', 'K', 'e', 'Check-in ping: message someone from Bible study midweek: "how is your week going?"', 3],
  ['k21', 'K', 'm', 'Prayer support: pray for someone from your group, then tell them you did.', 5],
  ['k22', 'K', 's', 'Squad invite: invite a church friend to a build session or a Minecraft night.', 5],
  // gentle sleep and screen
  ['b19', 'B', 'e', 'Clean spawn: keep the first 15 minutes after waking phone-free. Coffee first, feed later.', 15, 'Starting the day on your terms makes the rest of it easier.'],
  ['b20', 'B', 'e', 'Wind-down alarm: set an 11:30 PM alarm and start winding down when it rings.', 2],
  ['b21', 'B', 's', 'Grayscale mode: switch your phone to grayscale after 10 PM and watch scrolling get boring.', 5],
  ['b22', 'B', 'm', 'No-scroll bed: no feeds in bed tonight. Calls stay, the feed goes.', 5],
  // weekend-only
  ['c31', 'C', 'h', 'Saturday Build Day: 2 hours on one build. Measure, cut, solder, and film the progress.', 120, 'Weekend-only mission.', null, [6]],
  // update 55: KiCad / PCB practice
  ['c32', 'C', 'm', 'Obsession session: 30 minutes on your current KiCad rung.', 30, 'Small steady sessions beat one giant weekend.'],
  ['c33', 'C', 'e', 'KiCad drill: draw one schematic symbol or footprint you have never made before.', 10],
  ['c34', 'C', 'm', 'Read one page of a datasheet for a part on your board. Write down one thing that surprised you.', 15, 'Datasheets answer most "why doesn’t it work?" questions.'],
  ['c35', 'C', 'e', 'Watch one PCB layout tip video and use the tip on your board today.', 15],
  ['f21', 'F', 'm', 'Sunday sermon loot: write down one line from the sermon and one thing you will do about it.', 10, 'Sunday-only mission.', null, [0]],
  ['k23', 'K', 'h', 'Sunday new face: after service, talk to someone you do not know yet. Ask their name and one question.', 10, 'Sunday-only mission.', null, [0]],
  ['k24', 'K', 'm', 'Date quest: plan something small and fun with Yam, phones down for the main part.', 60, 'Weekend-only mission.', null, [0, 6]],
  // update 13: atomic habits. Make it obvious, make it easy, make it satisfying.
  ['at1', 'B', 'e', 'Two-minute rule: put your workout clothes on. That is the whole quest. Keep going only if you feel like it.', 2, 'Showing up is the habit. The workout is a bonus.'],
  ['at2', 'C', 'e', 'Bench reset: clear one square foot of your workbench so the next build can start instantly.', 3, 'Make the good habit easy: remove the friction before you need it.'],
  ['at3', 'M', 'e', 'Tab purge: close every browser tab you are not using right now.', 2],
  ['at4', 'F', 'e', 'Habit stack: right after your first drink of the day, say one sentence of thanks to God.', 1, 'After I [current habit], I will [new habit].'],
  ['at5', 'K', 'e', 'Name drop: greet one student or coworker by name today and ask how they are.', 2],
  ['at6', 'T', 'e', 'Receipt snap: photograph today’s receipts into one album.', 2],
  ['at7', 'B', 'e', 'Water first: drink one full glass of water before your first coffee or snack.', 1],
  ['at8', 'M', 'e', 'Tomorrow’s first move: write tomorrow’s #1 task on a sticky note and put it where you will see it first.', 2, 'Make it obvious: the cue decides the habit.'],
  ['at9', 'C', 'e', 'Guitar in sight: take the guitar out of its case and leave it on the stand. Play one chord every time you walk past.', 2],
  ['at10', 'F', 'e', 'Bible on the pillow: put your Bible where your phone usually sleeps tonight.', 1, 'Environment beats willpower.'],
  ['at11', 'B', 'e', 'Stretch stack: after brushing your teeth, do 10 slow neck rolls and a 20-second hamstring stretch.', 2],
  ['at12', 'T', 'e', 'Subscription check: look at one subscription and ask, “would I buy this again today?”', 3],
  ['at13', 'M', 'e', 'Phone exile: put your phone in another room for your next 25 minutes of work.', 1],
  ['at14', 'K', 'e', 'Leave it better: tidy one shared space (desk, kitchen, staff room) for 2 minutes.', 2],
  ['at15', 'M', 'm', 'Three next steps: write the next 3 steps of your bed frame or workout station build.', 10, 'A vague goal stalls. A clear next step moves.'],
  ['at16', 'C', 'm', 'Parts list: price out every part for one build in a single list.', 20],
  ['at17', 'B', 'm', 'Walk and talk: a 15-minute walk with a worship playlist or a call with Yam.', 15],
  ['at18', 'F', 'm', 'SOAP journal: Scripture, Observation, Application, Prayer on one verse.', 15],
  ['at19', 'T', 'm', 'Money date: compare this week’s spending with your plan and make one tweak for next week.', 15],
  ['at20', 'M', 'm', 'Lesson upgrade: make one physics demo or question sharper for your students.', 20],
  ['at21', 'C', 'm', 'Arduino warm-up: blink, fade or read one sensor from scratch without copying code.', 20],
  ['at22', 'K', 'm', 'Ask and listen: ask someone one real question and only listen for 5 minutes.', 10],
  ['at23', 'M', 'm', 'Instrument breakdown: explain how one medical instrument works (ECG, pulse oximeter, ultrasound) in 5 sentences.', 15],
  ['at24', 'B', 'm', 'Mobility 10: ten minutes of stretching for hips, shoulders and wrists.', 10],
  ['at25', 'C', 'm', 'Sharpen and oil: maintain one tool (chisel, saw blade or soldering tip).', 15],
  ['at26', 'M', 'm', 'Inbox sprint: 15 minutes on your messages, oldest first.', 15],
  ['at27', 'F', 'm', 'Prayer walk: walk for 10 minutes and pray for the people and places you pass.', 10],
  ['at28', 'T', 'm', 'Declutter for coin: list one thing you never use for sale, or put it in a give-away bag.', 15],
  ['at29', 'K', 'm', 'Word bridge: make a mini Thai-English card for one physics word your students struggle with.', 15],
  ['at30', 'C', 'h', 'Deep work hour: 60 minutes on one build, phone in another room, timer where you can see it.', 60],
  ['at31', 'M', 'h', 'Identity votes: do three things today the man you want to become would do, and write them down.', 30, 'Every action is a vote for the type of person you wish to become.'],
  ['at32', 'B', 'h', 'Record attempt: max push-ups or max plank, then write the number down to beat next time.', 15],
  ['at33', 'M', 'h', 'Weekly review: what worked, what did not, and one thing to change. 20 minutes.', 20],
  ['at34', 'F', 'h', 'Fast from one thing today (feeds, snacks or games). Pray each time you miss it.', 60],
  ['at35', 'T', 'h', 'Funding push: research one grant, scholarship or side-income idea for your builds and write the next step.', 40],
  ['at36', 'C', 'h', 'Finish line: complete one stalled sub-task of a project all the way. No “almost”.', 45],
  ['at37', 'K', 'h', 'Secret service: do one helpful thing for someone without them ever finding out.', 20],
  ['at38', 'M', 'h', 'Teach-back: explain one idea from your instrumentation class in 2 minutes on camera. Keep it or delete it.', 25],
  ['at39', 'B', 'g', 'Floor is lava: cross your room 3 times without touching the floor. Pillows allowed.', 5, '', 20],
  ['at40', 'M', 'g', 'Chore speedrun: time yourself doing the dishes. Next time, beat the record.', 10, '', 20],
  ['at41', 'C', 'g', 'Junk-drawer engineer: build something tiny and useless from scrap in 10 minutes.', 10, '', 20],
  ['at42', 'F', 'g', 'Psalm remix: turn one Psalm verse into a metalcore song title.', 3, '', 20],
  ['at43', 'K', 'g', 'Pun delivery: tell one physics pun to a student or to Yam. Groans count.', 2, '', 20],
  ['at44', 'T', 'g', 'Coin hunt: find every loose coin in your room and drop them into one jar.', 5, '', 20],
  ['at45', 'M', 'g', 'Tutorial mode: narrate your next chore like a video game tutorial.', 5, '', 20],
  // update 23: quests from everyday life
  ['lf1', 'B', 'm', 'Cleanse the temple: scrub one section of your workout space (floor, bench or bucket) until it shines.', 20, 'A clean place to train is one less excuse not to.'],
  ['lf2', 'M', 'e', 'Room reset: 10 minutes, timer on. Floor, desk, bed. Future you walks into a clean room.', 10],
  ['lf3', 'M', 'e', 'Bottle roundup: collect every empty bottle and cup in your room and take them out.', 5, '', 15],
  ['lf4', 'M', 'm', 'Laundry run: wash, hang and fold one load of your own clothes, start to finish.', 30, 'Independence is built one boring chore at a time.'],
  ['lf5', 'K', 'e', 'Water the plants at home, and ask whoever loves them which one is their favorite.', 5],
  ['lf6', 'M', 'e', 'Sweep one room of the house without being asked.', 10],
  ['lf7', 'B', 'e', 'Ride, don’t ride along: bike to class or an errand today and notice one new thing on the way.', 15],
  ['lf8', 'K', 'm', 'Talk to one NPC: start a short real conversation with a shop owner, guard or classmate you never talk to.', 5, 'Side quests only appear when you talk to the townsfolk.'],
  ['lf9', 'K', 'm', 'Translator mode: help someone who is lost or struggling with the language, or offer to.', 10],
  ['lf10', 'K', 'e', 'Litter patrol: pick up 10 pieces of trash on your street or campus.', 10, '', 15],
  ['lf11', 'M', 'm', '“I wish somebody told me”: write the one tip you wish you had known about a topic, and share it with a student.', 15],
  ['lf12', 'K', 'e', 'Check on your best friend: send one message that asks about them, not about plans.', 3],
  ['lf13', 'K', 'm', 'Tell one family member one real thing about your day (not just “fine”).', 5, 'Closeness grows from small honest updates.'],
  ['lf14', 'F', 'm', 'Worship set: work out or clean to three worship songs, full volume.', 15],
  ['lf15', 'M', 'm', 'Phone exile: put your phone in another room for one full hour.', 60, 'Out of reach is out of mind.'],
  ['lf16', 'K', 'h', 'One honest sentence: tell someone you trust how you actually feel today.', 5, 'Bottled things get heavier. Said things get lighter.'],
  ['lf17', 'K', 'e', 'Stray patrol: put out water or food for a street animal, or share a post to help one find a home.', 10],
  ['lf18', 'B', 'e', 'Walkies: take a pet out or play with one for 10 minutes. No pet? Walk around the block.', 10],
  ['lf19', 'M', 'g', 'Sidequest outside: go somewhere you have never been within 3 km. Snap one photo as proof.', 30, '', 20],
  ['lf20', 'T', 'm', 'Pay day ledger: write down every baht that came in this week and where it went.', 10],
  ['lf21', 'K', 'm', 'Treat someone you love: a snack, a note or a small surprise, under 50 baht.', 15],
  ['lf22', 'M', 'g', 'Meme review: before opening any feed, make your own meme about your day instead.', 5, '', 20],
  // update 40: builder, creator and teacher quests. Ugly first versions are allowed on purpose.
  ['bd1', 'C', 'e', 'Ugly version 0.1: spend 15 minutes on a project and stop, even if it looks bad.', 15, 'Done is a skill. Perfect is a trap that keeps projects at zero.'],
  ['bd2', 'T', 'e', 'Problem hunter: write down one thing that annoyed someone today. Every business starts as an annoyance.', 3],
  ['bd3', 'T', 'm', 'Read one small-business founder story and write the first thing they sold.', 15, 'Most companies started with something tiny and unpolished.'],
  ['bd4', 'T', 'm', 'Price it: pick one thing you could make or teach and write what you would charge and why.', 10],
  ['bd5', 'C', 'm', 'Show your work: post a photo or clip of something half-finished and say what is next.', 10, 'Sharing early beats waiting until it is perfect.'],
  ['bd6', 'T', 'h', 'One-page plan: idea, who it is for, what it costs, first step this week. One page only.', 30],
  ['bd7', 'C', 's', 'Revive a dropped project for 20 minutes. Write what scared you away from it.', 20],
  ['cr1', 'M', 'e', 'Write three video ideas you could film with only your phone.', 5],
  ['cr2', 'M', 'm', 'Record a 30-second test clip talking to the camera. You do not have to post it.', 10, 'The first 10 videos are practice. Get them out of the way.'],
  ['cr3', 'M', 'm', 'Explain one idea in Thai and then in English, out loud, in under a minute each.', 10],
  ['cr4', 'M', 'h', 'Script, film and edit a 60-second video. Post it or save it as "draft 1".', 45],
  ['cr5', 'F', 'm', 'Write a 5-line caption about what God taught you this week, as if for a post.', 10],
  ['cr6', 'M', 'g', 'Make a thumbnail for a video that does not exist yet. Make it ridiculous.', 10],
  ['te1', 'M', 'e', 'Three-sentence rule: explain one concept in three sentences, no more.', 5, 'If it does not fit in three sentences, you are not done simplifying.'],
  ['te2', 'M', 'm', 'Prep the next tutoring sheet today, not the night before: 3 key ideas and 1 example each.', 20],
  ['te3', 'M', 'm', 'Teach an idea to an empty room out loud, then write the clean order you found.', 15, 'Talking it through first gives you a better flow than the textbook order.'],
  ['te4', 'K', 'm', 'Ask a student (or friend) "what part lost you?" and write their exact words.', 5],
  ['te5', 'M', 'h', 'Turn one hard topic into a one-page cheat sheet with a drawing.', 30],
  ['te6', 'B', 'e', 'Before teaching, breathe slowly for one minute and plan to go slower than feels natural.', 2],
  ['op1', 'K', 'm', 'Talk to one new person today and ask what they are working on.', 10],
  ['op2', 'T', 'm', 'Look up one event, workshop, competition or club near you and write down the date.', 10],
  ['op3', 'T', 'h', 'Message one person a few steps ahead of you and ask one specific question.', 15, 'Short, specific questions get answers. Big vague ones do not.'],
  ['op4', 'K', 's', 'Say yes to one invitation you would normally skip.', 30],
  ['op5', 'F', 'e', 'Pray for courage for one thing that scares you this week. Name it.', 3],
  // update 53: focus resets (Wave asked for a blank-wall quest to calm a busy mind)
  ['fo1', 'M', 'e', 'Wall time: sit facing a blank wall for 5 to 10 minutes. No phone, no music. When your mind wanders, notice it and come back.', 8, 'Boredom on purpose trains your attention. It feels hard at first, which is the point.'],
  ['fo2', 'M', 'e', 'Single-task sprint: one task, phone in another room, 20-minute timer. Write down every distraction thought instead of following it.', 20],
  ['fo3', 'B', 'e', 'Slow walk: 10 minutes outside with no phone or earbuds. Notice 5 things you never saw before.', 10],
  ['fo4', 'M', 'e', 'Breath count: count 10 slow breaths, 3 rounds. If you lose count, start again at 1 with no guilt.', 4],
  ['fo5', 'M', 'm', 'Dopamine-light hour: no short videos, games or scrolling for one hour while you do one real thing.', 60, 'If you slip, just restart the hour. The goal is noticing the pull.']
].map(function (a) { return { id: a[0], realm: a[1], tier: a[2], text: a[3], mins: a[4], why: a[5] || '', gold: a[6] == null ? undefined : a[6], days: a[7] }; });
// The old "Gym day" quest is replaced by the daily Workout anchor. It stays defined so old boards still read correctly.
POOL.forEach(function (q) { if (q.id === 'b3') q.retired = true; });

/* update 41: New Horizon quests. Brand-new skills, personality and mindset, outside the usual routine. One shows up on the board every day. */
var HORIZON = [
  ['hz1', 'B', 'e', 'Learn to juggle 3 balls (rolled socks work). 10 minutes of practice, then log your best streak.', 10, 'Start with one ball tossed to eye height, then two, then three.'],
  ['hz2', 'B', 'g', 'Learn one dance move from a tutorial and do it badly, with full commitment.', 10],
  ['hz3', 'B', 'm', 'Try a sport you have never played (badminton, takraw, climbing, swimming, futsal) for 30 minutes.', 30, 'Being a beginner again is a skill too.'],
  ['hz4', 'B', 'e', 'Balance on one leg with your eyes closed for 30 seconds on each leg. Three rounds.', 3],
  ['hz5', 'B', 'm', 'Learn 3 basic self-defense moves (stance, wrist escape, palm strike) from a trusted video and practice them slowly.', 20],
  ['hz6', 'B', 'e', 'Learn 4-7-8 breathing (in 4, hold 7, out 8) and use it once today when you feel stressed.', 3],
  ['hz7', 'B', 'm', 'Start a handstand: 10 minutes of wall-supported practice. Film it for later.', 10],
  ['hz8', 'B', 's', 'Swim, hike or climb somewhere you have never been.', 60],
  ['hz9', 'B', 'g', 'Eat a food you have never tried before.', 10, 'New tastes are tiny adventures.'],
  ['hz10', 'B', 'g', 'Take a different route home and notice 5 things you never saw before.', 10],
  ['hz11', 'M', 'e', 'Learn 10 words in a language you do not speak (Japanese, Korean, Spanish, Chinese...). Use one today.', 10],
  ['hz12', 'M', 'm', 'Learn the rules and one opening of chess (or Go) and play one full game.', 30],
  ['hz13', 'M', 'e', 'Memory palace: memorize a 10-item list by placing each item somewhere in your house.', 10, 'Weird, vivid pictures stick best.'],
  ['hz14', 'M', 'm', 'Read about a period of history you know nothing about for 20 minutes. Write 3 surprising facts.', 20],
  ['hz15', 'M', 'e', 'Learn one thinking trap (sunk cost, confirmation bias, anchoring) and spot it in your own life today.', 5],
  ['hz16', 'M', 'm', 'Watch one lecture far outside your field (biology, law, art history, economics) and explain it to someone.', 30],
  ['hz17', 'M', 'g', 'Learn 3 constellations and find one in the night sky tonight.', 15],
  ['hz18', 'M', 'm', 'Typing trainer for 15 minutes. Log your words per minute before and after.', 15],
  ['hz19', 'M', 'e', 'Look up how one everyday thing is made (a pencil, glass, paper, a zipper).', 10],
  ['hz20', 'M', 'h', 'Learn the basics of a tool you have never used (spreadsheets, Figma, Blender, video editing) and finish one tiny project.', 60],
  ['hz21', 'M', 'e', 'Write down one opinion you hold strongly, then argue the other side as well as you can.', 10, 'Make the best version of their case, not a cartoon of it.'],
  ['hz22', 'M', 'm', 'Learn 2 mental math tricks (times 11, squaring near 50) and use them 10 times.', 15],
  ['hz23', 'M', 'e', 'Do one thing you are bad at, on purpose, and enjoy being a beginner.', 10, 'Nobody gets good without being bad first.'],
  ['hz24', 'M', 'e', 'Be bored on purpose for 10 minutes: no phone, no music. Write down the ideas that show up.', 10],
  ['hz25', 'M', 'm', 'Teach yourself one thing from a video in under 30 minutes, then actually do it.', 30],
  ['hz26', 'C', 'e', 'Draw something in front of you for 10 minutes. No erasing.', 10],
  ['hz27', 'C', 'g', 'Fold one origami animal from a tutorial.', 10],
  ['hz28', 'C', 'm', 'Learn 3 useful knots (bowline, clove hitch, taut-line) and tie each one from memory.', 15],
  ['hz29', 'C', 'm', 'Cook one dish you have never cooked, from scratch.', 45, 'Read the whole recipe first. Lay everything out before the heat goes on.'],
  ['hz30', 'C', 'e', 'Take 10 photos of one ordinary object from 10 different angles. Keep the best one.', 10, 'Try the rule of thirds, a low angle and light from the side.'],
  ['hz31', 'C', 'm', 'Learn to sew on a button or fix a small tear in your clothes.', 15],
  ['hz32', 'C', 'g', 'Write a short poem or 4 lines of lyrics about today. Rhymes optional.', 10],
  ['hz33', 'C', 'm', 'Learn 3 chords or one beat on an instrument you do not play (piano, ukulele, drums).', 20],
  ['hz34', 'C', 'e', 'Hand-letter one word in calligraphy or a fancy lettering style.', 10],
  ['hz35', 'C', 'g', 'Learn a basic beatbox pattern ("boots and cats") and record 10 seconds.', 5],
  ['hz36', 'C', 'h', 'Fix something broken at home instead of replacing it: a hinge, a cable, a chair leg.', 45],
  ['hz37', 'C', 'm', 'Learn one magic trick and perform it for someone.', 20],
  ['hz38', 'C', 'e', 'Sing one song out loud from start to finish and try to hit every note.', 5],
  ['hz39', 'C', 'm', 'Make a short stop-motion clip (10+ frames) with objects on your desk.', 30],
  ['hz40', 'C', 'e', 'Make one thing with your other hand: write your name, draw a cat.', 5],
  ['hz41', 'K', 'm', 'Learn 10 signs in Thai Sign Language or ASL, including "thank you" and "my name is".', 15],
  ['hz42', 'K', 'm', 'Learn first aid for one emergency (choking, burns or CPR steps) from an official source.', 20, 'One day you may be the only person in the room who knows.'],
  ['hz43', 'K', 'e', 'Active listening: in one conversation, only ask questions and repeat back what you heard. No advice.', 10],
  ['hz44', 'K', 'e', 'Give 3 specific compliments today about effort, taste or skill (not looks).', 3],
  ['hz45', 'K', 'g', 'Learn a joke in another language and tell it to someone.', 5],
  ['hz46', 'K', 'm', 'Ask an older person what their life was like at your age. Just listen for 15 minutes.', 15],
  ['hz47', 'K', 'e', 'Learn the name of someone you see often but never talk to (a guard, a vendor, a cleaner) and use it.', 3],
  ['hz48', 'K', 'h', 'Volunteer somewhere you have never been: a shelter, a cleanup, a charity event.', 120],
  ['hz49', 'K', 'e', 'Say "I don’t know, can you teach me?" to someone today.', 2],
  ['hz50', 'T', 'e', 'Learn what compound interest, inflation and an index fund are. Explain each in one sentence.', 10],
  ['hz51', 'T', 'm', 'Negotiation practice: politely ask for a better price, a discount or a free extra once today.', 10, 'The worst answer is "no". Smile and ask.'],
  ['hz52', 'T', 'm', 'Study one ad you like: who is it for, what does it promise, and why does it work?', 15],
  ['hz53', 'T', 'e', 'Work out how many hours of work one thing you want really costs.', 5],
  ['hz54', 'T', 'h', 'Build a simple monthly budget sheet: income, needs, wants and savings.', 45],
  ['hz55', 'T', 'm', 'Pick a small shop near you and guess how it makes money: costs, prices, customers per day.', 15],
  ['hz56', 'T', 'g', 'Write a 30-second sales pitch for a random object in your room and say it out loud.', 5],
  ['hz57', 'T', 'e', 'Write one skill that would make you more valuable in 5 years and find one free resource for it.', 5],
  ['hz58', 'F', 'e', 'Five minutes of complete silence before God: no words, no music, just listening.', 5],
  ['hz59', 'F', 'm', 'Learn the story of one Christian from history (a missionary, scientist or reformer).', 20, 'Faraday, Pascal and Newton all wrote about their faith.'],
  ['hz60', 'F', 'm', 'Start memorizing a short Psalm (23 or 121). Learn the first two lines today.', 15],
  ['hz61', 'F', 'e', 'Pray in a new form: a letter, a list of thanks, or a psalm of your own.', 10],
  ['hz62', 'F', 'g', 'Learn the meaning of one Hebrew or Greek Bible word (shalom, agape, hesed).', 5],
  ['hz63', 'F', 'm', 'Read a short book of the Bible you have never read, in one sitting (Jonah, Ruth, Philemon).', 20],
  ['hz64', 'F', 'e', 'Write 3 things you would regret never trying. Pick one tiny first step.', 5],
  // update 53: the investor track (learning first, paper money before real money; never advice to buy anything)
  ['hz65', 'T', 'e', 'Investor’s notebook: for each investment you own, write why you bought it and what would make you sell. Change nothing today.', 10, 'Writing the reason down is what separates investing from guessing.'],
  ['hz66', 'T', 'm', 'Learn dollar-cost averaging, then use a compound calculator: what does 100 baht a week become in 10 years at 7%?', 15],
  ['hz67', 'T', 'm', 'Paper trade: “buy” 3 stocks or ETFs with pretend money in a notebook or a paper-trading app. Write why. Check back in a week.', 15, 'Practise with fake money until your rules work, then use real money.'],
  ['hz68', 'T', 'e', 'Learn one term: P/E ratio, market cap, dividend or expense ratio. Explain it in one sentence.', 5],
  ['hz69', 'T', 'm', 'Read one company’s yearly results summary (revenue, profit, debt). Write 3 things you noticed.', 20],
  ['hz70', 'T', 'h', 'Write your investing rules: how much a month, what you buy, how long you hold, and what you never do (borrowed money, hot tips, panic selling).', 30, 'Rules made on a calm day protect you on a scary one.'],
  ['hz71', 'T', 'e', 'Look up why buying right after a big price jump is risky (FOMO). Write the lesson in one line.', 5],
  ['hz72', 'T', 'm', 'Learn diversification and the emergency fund rule. Decide how much stays safe in savings before you invest more.', 15],
  ['hz73', 'T', 'e', 'Market journal: write today’s S&P 500 move and how it made you feel. Do not buy or sell.', 3, 'A week of this shows you how noisy daily prices are.'],
  ['hz74', 'T', 'm', 'Compare 2 ways to buy a global index fund from Thailand: fees, minimums and taxes. Write the cheapest route.', 20],
  ['hz75', 'T', 'm', 'Learn what day trading costs: fees, spreads and what share of day traders lose money. Write your honest take.', 15],
  // update 53: AI creator track (renders, scene videos, clips) with Claude as the planning partner
  ['hz76', 'C', 'm', 'Ask Claude to help you write a detailed scene prompt, then make your first AI 3D render or image from it.', 20],
  ['hz77', 'C', 'm', 'Make a 10-second AI scene video: plan the shot with Claude (camera move, light, mood), generate it and keep the best take.', 30],
  ['hz78', 'C', 'e', 'Before clipping anyone: read one streamer’s clip rules and the basics of fair use and credit. Write the 3 rules you will follow.', 10],
  ['hz79', 'C', 'h', 'Clip a stream: from a streamer who allows clips, cut a 30 to 60 second highlight with captions and credit. Save it as draft 1.', 45],
  ['hz80', 'C', 'm', 'Paste a long video transcript into Claude and ask for the 3 best moments with timestamps. Cut one into a short.', 30],
  ['hz81', 'C', 'm', 'Learn one AI video skill from a tutorial (keeping a character consistent, camera moves, upscaling, lip sync) and try it once.', 25],
  ['hz82', 'C', 'g', 'Make a silly AI render of your Knight in the real world and set it as your wallpaper.', 10],
  ['hz83', 'C', 'm', 'Ask Claude to write a hook, 3 beats and an ending for a 30-second clip, then edit your footage to match it.', 30]
].map(function (a) { return { id: a[0], realm: a[1], tier: a[2], text: a[3], mins: a[4], why: a[5] || '', hz: 1 }; });
POOL = POOL.concat(HORIZON);

/* update 58: Wave's quest ideas (runs, vegetables, bike rides, getting out of the bedroom, new friends, Thai food and drinks,
   straight ways to earn money, being a better friend) plus more for growing humble, kind and wise, with God at the centre. */
var POOL58 = [
  // Body: runs, rides, vegetables
  ['nw1', 'B', 'm', 'Morning run: 15 minutes before breakfast. Easy pace. Walking a bit still counts.', 15, 'A run before the day starts is a win nobody can take back.'],
  ['nw2', 'B', 'h', 'Run 3 km and note your time. Next time, beat it by 10 seconds.', 25],
  ['nw3', 'B', 'm', 'Bike somewhere new within 5 km (a park, a market, a café). Look around for 10 minutes, then ride home.', 40],
  ['nw4', 'B', 'e', 'Add one extra portion of vegetables to a meal today (pak boong, kana, cabbage, anything green).', 5],
  ['nw5', 'B', 'g', 'Vegetable boss fight: eat the vegetable you like least and narrate it like a final boss battle.', 5, 'Broccoli has 3 phases. You have a fork.'],
  ['nw6', 'B', 'g', 'Eat a vegetable like a food critic on TV: describe the crunch, the colour and the "notes". Out loud.', 5],
  ['nw7', 'B', 'g', 'Try a Thai street food you have never eaten (khanom krok, khao lam, miang kham, sai krok Isan...). Rate it out of 10.', 15],
  ['nw8', 'B', 'g', 'Drink something new today: a fruit shake you never tried, cha takrai, nam bael, or a coconut straight from the shell.', 10],
  // Getting out of the bedroom
  ['nw9', 'M', 'h', 'Find one event, workshop, talk or meetup in your city and sign up or put it in your calendar.', 20, 'Search Facebook events, your faculty page, or ask one friend what they are going to.'],
  ['nw10', 'B', 's', 'Leave your bedroom for 2 hours: library, café, park or campus. Take one thing to do there.', 120],
  ['nw11', 'K', 's', 'Eat a meal with people today instead of alone in your room.', 30],
  ['nw12', 'K', 'g', 'Ask a street vendor what they recommend, and order exactly that.', 10],
  // Friends
  ['nw13', 'K', 'm', 'Make a new friend: start a real conversation with someone you do not know, and remember their name.', 15, 'Ask "what are you working on?" People light up.'],
  ['nw14', 'K', 'e', 'Give a friend a firm handshake or a high five and tell them one thing you appreciate about them.', 2],
  ['nw15', 'K', 'e', 'Bring a small snack to share with a friend or classmate.', 5],
  ['nw16', 'K', 'm', 'Ask a friend how they are really doing, then listen for 5 minutes without fixing anything.', 10],
  ['nw17', 'K', 's', 'Invite a friend for food or a walk this week. Pick the day now.', 10],
  ['nw18', 'K', 'e', 'Message an old friend you have not talked to in months: "Hey, I thought of you today."', 3],
  ['nw19', 'K', 'g', 'Compliment three people on something they chose (an idea, their work, their kindness), not their looks.', 5],
  ['nw20', 'K', 'm', 'Help someone who is stuck in class or the lab, without doing it for them: ask questions until they get it.', 20],
  // Money, straight up
  ['nw21', 'T', 'm', 'Post a tutoring offer (physics, maths or electronics) in one Facebook or LINE group or on a campus board, with your price.', 20, 'A clear price gets more replies than "DM me".'],
  ['nw22', 'T', 'h', 'Ask 3 parents or students if they need a tutor. Every "no" is practice for the "yes".', 30],
  ['nw23', 'T', 'm', 'Write a price list of what you can do for money (tutoring, Arduino or gadget repair, simple woodwork, translation) and what each costs.', 20],
  ['nw24', 'T', 'm', 'List one thing you no longer use on Facebook Marketplace or Shopee.', 15],
  ['nw25', 'T', 'h', 'Offer to fix a broken gadget (a fan, a lamp, a charger) for a neighbour or classmate for a small fee.', 40],
  ['nw26', 'T', 'm', 'Do a small Thai-English translation or proofread for someone and ask what it was worth to them.', 30],
  ['nw27', 'T', 's', 'Ask someone who earns from a side hustle how they got their first customer. Write their answer down.', 15],
  ['nw28', 'T', 'e', 'Write down every baht you spent today and circle one you could have kept.', 5],
  // Humble, kind, wise, God at the centre
  ['nw29', 'F', 'e', 'Before sleep, name one moment today where God helped you, and say thank You out loud.', 2],
  ['nw30', 'F', 'm', 'Do one good thing in secret today and tell no one (Matthew 6:3-4).', 10],
  ['nw31', 'F', 'e', 'Pray for someone who annoys you, by name, for their good.', 3],
  ['nw32', 'F', 'm', 'Read Philippians 2:1-11 slowly. Write one way Jesus humbled Himself and one way you can follow Him today.', 15],
  ['nw33', 'F', 'h', 'Skip one meal and use that time to pray for your family and friends, one by one.', 30],
  ['nw34', 'K', 'e', 'Let someone else go first today: in line, in a conversation, or with the last snack.', 2],
  ['nw35', 'K', 'e', 'Say sorry first, even for something small.', 2],
  ['nw36', 'M', 'm', 'Ask someone to teach you something they are better at than you, and thank them properly.', 15],
  ['nw37', 'M', 'e', 'When someone praises you today, say thank you and pass some of the credit to someone who helped.', 1],
  ['nw38', 'M', 'm', 'Ask one question to someone people usually overlook (a guard, a cleaner, a vendor) about their work, and really listen.', 10],
  ['nw39', 'K', 'm', 'Do one job at home nobody asked you to do (dishes, sweeping, watering the plants).', 15],
  ['nw40', 'F', 'g', 'Write a thank-you note to God like a 5-star review. Be specific. Be dramatic.', 5]
].map(function (a) { return { id: a[0], realm: a[1], tier: a[2], text: a[3], mins: a[4], why: a[5] || '' }; });
POOL = POOL.concat(POOL58);

/* update 62: Sabbath Sunday (Wave's pick). "Remember the Sabbath day, to keep it holy" (Exodus 20:8). Every Sunday the board turns
   into a calm Sabbath board: rest, worship and time with God, no hustle (chains, forge rungs and deadlines wait until Monday).
   4 quests clear the day. Wave loves pencil drawing, so some quests are sketches. These quests (sab) only ever appear on Sundays. */
var SABBATH = [
  ['sb1', 'F', 'e', 'Be still for 5 minutes: no phone, no music, just "Be still, and know that I am God" (Psalm 46:10).', 5, 'Rest is not lost time. It is trust.'],
  ['sb2', 'F', 'm', 'Pencil sketch: draw one scene from today’s Bible reading. Stick figures are welcome.', 20, 'Drawing a passage makes you slow down and really see it.'],
  ['sb3', 'F', 'm', 'Pencil sketch: draw something God made that you can see right now (a leaf, a cloud, your dog).', 15, '"The heavens declare the glory of God" (Psalm 19:1).'],
  ['sb4', 'F', 'e', 'Write three things God did for you this week.', 5, 'Remembering is worship. Israel built stones to remember.'],
  ['sb5', 'F', 'm', 'Go to church or watch a full service, and write one line you want to keep.', 60],
  ['sb6', 'F', 'e', 'Sing or play one worship song from start to finish, just for God.', 5],
  ['sb7', 'F', 'm', 'Read one Psalm slowly, out loud, then pray it back in your own words.', 10],
  ['sb8', 'F', 'g', 'Pencil sketch: draw how you picture God’s care for you this week, as a comic strip of 3 boxes.', 15, 'Silly is fine. Honest is better.'],
  ['sb9', 'F', 'e', 'Pray for each person in your family by name.', 5],
  ['sb10', 'F', 'm', 'Take a slow walk with no phone and thank God for everything you notice.', 20, 'Jesus often went out to quiet places to pray (Luke 5:16).'],
  ['sb11', 'K', 'e', 'Send a message of encouragement to someone from church or Bible study.', 3],
  ['sb12', 'K', 'm', 'Share a meal with family or friends and put the phones away.', 30, 'The Sabbath is for people (Mark 2:27).'],
  ['sb13', 'F', 'e', 'Confess one thing to God honestly, then read 1 John 1:9 and let it go.', 5],
  ['sb14', 'F', 'm', 'Pencil sketch: copy a verse in your best hand-lettering and decorate it.', 20, 'Keep it on your desk for the week.'],
  ['sb15', 'F', 'e', 'Read the 4 Gospels’ story for one minute each: open each one at random and read one paragraph.', 5],
  ['sb16', 'F', 'g', 'Pencil sketch: draw your pets (or any animals you love) entering Noah’s Ark two by two.', 15, 'Even Noah’s Ark needed good boys.'],
  ['sb17', 'F', 'm', 'Write a short letter to God about this week: the good, the hard, the questions.', 15],
  ['sb18', 'B', 'e', 'Take a real nap or lie down for 20 minutes without guilt.', 20, 'God rested on the seventh day. You are allowed to.'],
  ['sb19', 'F', 'e', 'Look at the sky for 3 minutes and read Isaiah 40:26.', 3],
  ['sb20', 'F', 'm', 'Pencil sketch: draw a map of your week, then circle where you saw God at work.', 15],
  ['sb21', 'K', 'm', 'Visit or call someone who is old, sick or alone.', 20, '"I was sick and you visited me" (Matthew 25:36).'],
  ['sb22', 'F', 'e', 'Memorize one verse for the coming week and say it 3 times.', 5],
  ['sb23', 'F', 'm', 'Listen to a sermon or a Bible teaching and write 3 takeaways.', 30],
  ['sb24', 'F', 'g', 'Pencil sketch: draw yourself as one Bible character for a day. Who did you pick, and why?', 10],
  ['sb25', 'F', 'e', 'Thank God out loud for one thing about your body that works.', 2],
  ['sb26', 'K', 'e', 'Feed or care for a stray or your pets slowly, as a small act of kindness.', 10, 'A righteous man cares for the needs of his animal (Proverbs 12:10).'],
  ['sb27', 'F', 'm', 'Plan the coming week with God: write the week’s top 3 and pray over each.', 10],
  ['sb28', 'F', 'e', 'Turn off all games and social apps until evening.', 1, 'A screen fast is a small way to keep the day holy.'],
  ['sb29', 'F', 'm', 'Pencil sketch: draw the Tabernacle or the Temple from a description in Exodus or 1 Kings.', 25, 'Bezalel would approve.'],
  ['sb30', 'F', 'e', 'Read Matthew 11:28-30 and write what rest Jesus is offering you.', 5]
].map(function (a) { return { id: a[0], realm: a[1], tier: a[2], text: a[3], mins: a[4], why: a[5] || '', sab: true }; });
POOL = POOL.concat(SABBATH);
function isSabbath(d) { return S.sabbathOff !== true && weekdayOf(d) === 0; }

/* update 58: holiday events. Every year, on these dates, one event quest joins your daily board, and the Quests page shows the event.
   They come back every year by themselves (Easter moves, so it is worked out from the date). */
function easterOf(y) { // the Western Easter date (anonymous Gregorian algorithm)
  var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  var h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  var mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + da).slice(-2);
}
var EVENTS = [
  { id: 'father', name: 'Father’s Day', ic: 'crown', range: function (y) { return [y + '-12-04', y + '-12-05']; }, verse: ['Exodus 20:12', 'Honour thy father and thy mother.'] },
  { id: 'mother', name: 'Mother’s Day', ic: 'heart', range: function (y) { return [y + '-08-11', y + '-08-12']; }, verse: ['Exodus 20:12', 'Honour thy father and thy mother.'] },
  { id: 'teacher', name: 'Teachers’ Day', ic: 'book', range: function (y) { return [y + '-01-16', y + '-01-16']; }, verse: ['Proverbs 9:9', 'Give instruction to a wise man, and he will be yet wiser.'] },
  { id: 'holy', name: 'Holy Week', ic: 'cross', range: function (y) { var e = easterOf(y); return [addDays(e, -7), addDays(e, 1)]; }, verse: ['Luke 24:6', 'He is not here, but is risen.'] },
  { id: 'advent', name: 'Advent', ic: 'star', range: function (y) { return [y + '-12-01', y + '-12-25']; }, verse: ['John 1:5', 'And the light shineth in darkness; and the darkness comprehended it not.'] },
  { id: 'tide', name: 'Christmastide', ic: 'star', range: function (y) { return [y + '-12-26', y + '-12-31']; }, verse: ['Luke 2:20', 'And the shepherds returned, glorifying and praising God for all the things that they had heard and seen.'] },
  { id: 'newyear', name: 'New Mercies', ic: 'moon', range: function (y) { return [y + '-01-01', y + '-01-07']; }, verse: ['Lamentations 3:22-23', 'His compassions fail not. They are new every morning: great is thy faithfulness.'] },
  { id: 'love', name: 'Love Week', ic: 'heart', range: function (y) { return [y + '-02-10', y + '-02-14']; }, verse: ['1 Corinthians 13:4', 'Charity suffereth long, and is kind; charity envieth not; charity vaunteth not itself, is not puffed up.'] },
  { id: 'songkran', name: 'Songkran', ic: 'drop', range: function (y) { return [y + '-04-12', y + '-04-16']; }, verse: ['Isaiah 43:19', 'Behold, I will do a new thing; now it shall spring forth.'] }
];
var EVENT_Q = {
  advent: [
    'Give a small gift (a snack, a candy cane, a pen) with a handwritten note: "Jesus came for you. Merry Christmas."',
    'Read one of the Christmas prophecies (Isaiah 9:6, Micah 5:2, Isaiah 7:14) and tell someone what it means to you.',
    'Play or sing one Christmas carol on guitar, and look up what its words actually mean.',
    'Write a Christmas card for someone who will probably be alone this Christmas, and give it to them.',
    'Put up one small Christmas light or decoration in your room and pray a short prayer each time you turn it on.',
    'Help a family member get ready for Christmas: wrapping, cleaning, cooking or shopping.',
    'Invite one friend to a Christmas service or event at your church.',
    'Give away something good you own (not junk) to someone who needs it more.',
    'Make a short Christmas video or post about why Jesus is the reason you celebrate. Thai, English or both.',
    'Buy or make a small treat for a guard, cleaner or vendor you see every day, with a "Merry Christmas".'
  ],
  tide: [
    'Write down 10 good things God did this year. Read them back slowly.',
    'Thank one person, by message or in person, for something they did for you this year.',
    'Give leftover Christmas sweets to someone who did not get any.',
    'Read Luke 2:21-40 (Simeon and Anna) and write one line about waiting on God.'
  ],
  newyear: [
    'Pick one word for the year and one verse to go with it. Write both somewhere you will see daily.',
    'Write 3 goals for this year: one for faith, one for your body, one for someone else.',
    'Pray over your calendar: the next month, week by week, and the people in it.',
    'Clear one drawer or one shelf: start the year lighter.',
    'Ask an older Christian what they would tell their younger self at the start of a year.'
  ],
  holy: [
    'Read one day of Jesus\'s last week (Mark 11-16, one chapter a day) and write one line about it.',
    'Wash something for someone else today (dishes, a car, shoes) and remember John 13.',
    'Spend 10 quiet minutes thinking about the cross. No phone, no music.',
    'Invite someone to an Easter service, or tell one person why Easter matters to you.',
    'Give one thing up for the week and pray each time you miss it.'
  ],
  songkran: [
    'Pour water over the hands of an elder in your family and ask for their blessing. Say a prayer for them too.',
    'Clean your room top to bottom for the new year.',
    'Call or visit your grandparents and ask them about Songkran when they were young.',
    'Splash water with friends, safely and kindly. Help someone who is getting soaked too much.',
    'Thank God for water today: drink a full bottle and pray for people who don\'t have clean water.'
  ],
  love: [
    'Read 1 Corinthians 13 and pick one line to live out today.',
    'Write a note to someone who loves you well and tell them how it helped you.',
    'Do a kind thing for a friend who might feel lonely this week.',
    'Pray for the people you love, one by one, by name.'
  ],
  mother: [
    'Do something your mom usually does, before she asks.',
    'Write your mom (or a mother figure) a real letter: three things you are thankful for.',
    'Spend 30 minutes with your mom or grandma doing what she likes.'
  ],
  father: [
    'Do something your dad usually does, before he asks.',
    'Ask your dad (or a father figure) one question about his life you never asked before.',
    'Thank God the Father for one way He has been a good Father to you, and write it down.'
  ],
  teacher: [
    'Thank a teacher who helped you, in person or with a message. Be specific.',
    'Write down what your best teacher did that you want to copy when you teach.',
    'Bring a small thank-you treat to a teacher at uni.'
  ]
};
var EVENT_REALM = { advent: 'K', tide: 'F', newyear: 'F', holy: 'F', songkran: 'K', love: 'K', mother: 'K', father: 'K', teacher: 'K' };
Object.keys(EVENT_Q).forEach(function (ev) {
  EVENT_Q[ev].forEach(function (t, i) { POOL.push({ id: 'ev-' + ev + (i + 1), realm: EVENT_REALM[ev], tier: 'm', text: t, mins: 20, why: '', ev: ev }); });
});
function eventOn(d) {
  d = d || todayStr(); var y = +d.slice(0, 4);
  for (var i = 0; i < EVENTS.length; i++) { var r = EVENTS[i].range(y); if (d >= r[0] && d <= r[1]) return EVENTS[i]; }
  return null;
}
function eventLeft(ev, d) { d = d || todayStr(); var r = ev.range(+d.slice(0, 4)); return Math.round((parse(r[1]) - parse(d)) / 86400000); }
// the event quest for a day: seeded by the date so the PC and iPad pick the same one, and not one done in the last few days
function eventPick(d) {
  var ev = eventOn(d); if (!ev) return null;
  var pool = POOL.filter(function (q) { return q.ev === ev.id; }), recent = {};
  for (var k = 1; k <= 6; k++) { var od = S.days[addDays(d, -k)]; if (od) (od.done || []).concat(od.board || []).forEach(function (id) { recent[id] = 1; }); }
  var fresh = pool.filter(function (q) { return !recent[q.id]; });
  var list = fresh.length ? fresh : pool;
  return list[Math.floor(daySeed(d, 'event-') * list.length)].id;
}

var SPECIAL = {
  teeth: { id: 'teeth', realm: 'B', tier: 'a', text: 'Polish the Armor: brush your teeth this morning for a full 2 minutes.', mins: 2, why: 'Morning anchor. Tiny, daily, and the first win of the day.', xp: 10, gold: 10 },
  ledger: { id: 'ledger', realm: 'T', tier: 'a', text: 'Joseph’s Ledger: tick today’s Daily Reality Check row in your Life Report sheet.', mins: 5, why: 'Joseph kept good records and fed a nation. Your sheet, your numbers, every day.', xp: 15, gold: 15 },
  luke: { id: 'luke', realm: 'F', tier: 'a', text: 'Read Luke {n} (the Christmas countdown).', mins: 15, why: 'Your anchor: one chapter a day until Christmas.', xp: 20, gold: 20 },
  gate: { id: 'gate', realm: 'M', tier: 'a', text: '{gate}', mins: 5, why: 'Enter by the narrow gate (Matthew 7:13). One small real thing first, then the game is a reward, not an escape.', xp: 15, gold: 15 },
  workout: { id: 'workout', realm: 'B', tier: 'a', text: '{challenge}', mins: 3, why: "Today's one little exercise. Serious or goofy, the dice decide.", xp: 35, gold: 35 },
  wboss: { id: 'wboss', realm: 'F', tier: 'x', text: '{wboss}', mins: 60, why: 'The World Boss is down to 1 HP. This real-life Final Strike conquers the world.', xp: 100, gold: 150 },
  revive: { id: 'revive', realm: 'F', tier: 'h', text: '{revive}', mins: 15, why: 'Your Knight has fallen. This brings him back to full HP, and idle battle starts again.', xp: 40, gold: 20 },
  scripture: { id: 'scripture', realm: 'F', tier: 'a', text: 'Scripture Memory: memorize today\'s verse and recite it out loud from memory.', mins: 10, why: 'Test yourself first: try it with the verse hidden, then reveal to check. 3 days in a row earns the Sword of the Spirit bonus.', xp: 30, gold: 30 }
};
var KJV = [
  ['Psalm 119:11', 'Thy word have I hid in mine heart, that I might not sin against thee.'],
  ['Joshua 1:9', 'Have not I commanded thee? Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.'],
  ['Philippians 4:13', 'I can do all things through Christ which strengtheneth me.'],
  ['Proverbs 3:5-6', 'Trust in the LORD with all thine heart; and lean not unto thine own understanding. In all thy ways acknowledge him, and he shall direct thy paths.'],
  ['Isaiah 41:10', 'Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee; yea, I will uphold thee with the right hand of my righteousness.'],
  ['Romans 8:28', 'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.'],
  ['Matthew 6:33', 'But seek ye first the kingdom of God, and his righteousness; and all these things shall be added unto you.'],
  ['2 Timothy 1:7', 'For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.'],
  ['Colossians 3:23', 'And whatsoever ye do, do it heartily, as to the Lord, and not unto men.'],
  ['Luke 1:37', 'For with God nothing shall be impossible.'],
  ['Psalm 23:1-3', 'The LORD is my shepherd; I shall not want. He maketh me to lie down in green pastures: he leadeth me beside the still waters. He restoreth my soul.'],
  ['John 3:16', 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.'],
  ['Ephesians 6:17', 'And take the helmet of salvation, and the sword of the Spirit, which is the word of God.'],
  ['Galatians 6:9', 'And let us not be weary in well doing: for in due season we shall reap, if we faint not.'],
  ['1 Corinthians 16:13-14', 'Watch ye, stand fast in the faith, quit you like men, be strong. Let all your things be done with charity.']
];
function verseFor(d) { var p = d.split('-').map(Number), n = Math.floor(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000 / 3); return KJV[n % KJV.length]; }
var MICRO_F = [0.25, 0.35, 0.40];
function mk(a, fr) { fr = fr || MICRO_F; return a.map(function (t, i) { return { t: t, f: fr[i] }; }); }
var MICRO = {
  c3: mk(['Pick and trim your clips', 'Assemble the edit', 'Export and save it']),
  c7: mk(['Clear the space', 'Fix or rebuild the piece', 'Test it and tidy up']),
  c9: mk(['List the five steps', 'Add measurements', 'Finish the shopping list']),
  c16: mk(['Gather tools and material', 'Measure and mark', 'Make the first cut or fix']),
  m7: mk(['Place the LED and resistor', 'Power it and fix any issue', 'Add the button and photograph it'])
};

var CHAIN_XP = [25, 30, 45], CHAIN_GOLD = [20, 25, 40];
var CHAINS = [
  { id: 'bench', realm: 'C', name: 'Bench Build Chain', mins: [20, 25, 40], days: ['Sketch the Bench with every dimension labeled.', 'Write the cut list and a shopping list with prices.', 'Complete one physical step (measure, mark or cut one piece) and photograph it.'] },
  { id: 'plank', realm: 'B', name: 'Plank Ladder', mins: [6, 8, 10], days: ['Hold a plank for 30 seconds, 3 times.', 'Hold a plank for 45 seconds, 3 times.', 'Hold a plank for 60 seconds, 3 times, and log it.'] },
  { id: 'upload', realm: 'C', name: 'First Upload Chain', mins: [10, 20, 45], days: ['Write a 3-shot plan for a 30-second video.', 'Film the three shots.', 'Edit and export the 30-second clip.'] },
  { id: 'pullup', realm: 'B', name: 'Pull-Up Progress', mins: [8, 12, 10], days: ['Do 5 slow negatives: jump up, lower over 3 seconds.', 'Do 4 sets of max-effort chin-up holds or negatives.', 'Test your max pull-ups once and log the number.'] },
  { id: 'gym', realm: 'C', name: 'Gym Area Rescue', mins: [20, 35, 15], days: ['Clear and sweep one corner of the gym area.', 'Fix or rebuild one cable run or loose part.', 'Test it with a real set and film a 15-second clip.'] },
  { id: 'mobility', realm: 'B', name: 'Mobility Reset', mins: [10, 15, 25], days: ['Stretch for 10 minutes: hips, hamstrings, shoulders.', 'Do 15 minutes of mobility plus 20 slow squats.', 'Do a 25-minute full mobility flow and note what feels looser.'] },
  { id: 'proto', realm: 'C', name: 'Tiny Prototype Chain', mins: [15, 35, 20], days: ['Draw a 3-box diagram of one device (sensor, brain, output).', 'Breadboard the smallest working piece and photograph it.', 'Test it and write 3 lines about what worked.'] }
];

/* Rarity tiers: parts needed per relic */
var RAR = {
  common: { label: 'Common', need: 1000, v: '--common' },
  rare: { label: 'Rare', need: 2000, v: '--rare' },
  epic: { label: 'Epic', need: 3000, v: '--epic' },
  legend: { label: 'Legendary', need: 5000, v: '--legend' },
  mystical: { label: 'Mystical', need: 10000, v: '--mystic' },
  unob: { label: 'Unobtainable', need: 20000, v: '--unob' },
  trophy: { label: 'Boss Trophy', need: 1, v: '--gold' },
  armor: { label: 'Armor of God', need: 20, v: '--legend' }
};
var RAR_ORDER = ['common', 'rare', 'epic', 'legend', 'mystical', 'unob', 'trophy'];
/* update 29: hard mode. Full parts only make a relic ready; to own it you break its chains with Gold,
   a level, and every relic of the tier below. Relics owned before this update stay owned (S.relicOwn, ecoMig). */
var OLD_NEED = { common: 25, rare: 50, epic: 100, legend: 150, mystical: 200, unob: 250 };
var RGATE = { common: { g: 1500, lv: 5 }, rare: { g: 6000, lv: 15, below: 'common' }, epic: { g: 25000, lv: 30, below: 'rare' },
  legend: { g: 80000, lv: 45, below: 'epic' }, mystical: { g: 250000, lv: 60, below: 'legend' }, unob: { g: 1000000, lv: 80, below: 'mystical' } };
var SCRAP_KINDS = ['common', 'rare', 'epic', 'legend', 'mystical'];

/* [id, name, rarity, icon, flavor, [effects]]  effect = [type, realm|null, value]
   types: xpAll, xpR, goldAll, goldR, parts, luck, rerolls, treat, skip, disc */
var RELICS = [
  ['r1', 'Rookie Cat-Food Scoop', 'common', 'paw', 'Every legend starts with a scoop.', [['xpR', 'K', 0.10]]],
  ['r2', 'Chalk Stub of Truth', 'common', 'bulb', 'Writes only correct answers. Mostly.', [['xpR', 'M', 0.10]]],
  ['r3', 'Wobbly Breadboard', 'common', 'chip', 'Holds circuits and your dreams.', [['xpR', 'C', 0.10]]],
  ['r4', 'Hydration Flask', 'common', 'heart', 'Refill before the phone.', [['xpR', 'B', 0.10]]],
  ['r5', 'Dog-Eared Page', 'common', 'book', 'Folded at exactly the right verse.', [['xpR', 'F', 0.10]]],
  ['r6', 'Sticky Note of Courage', 'common', 'bolt', 'Says: just do the first step.', [['goldAll', null, 0.05]]],
  ['r7', 'Loose M3 Screw', 'common', 'gear', 'There is always one left over.', [['goldR', 'C', 0.10]]],
  ['r8', 'Dawn Alarm Clock', 'common', 'coin', 'Rings at 7:00. Rumored to be friendly.', [['xpAll', null, 0.04]]],
  ['r9', 'Third-Hand Clamp', 'common', 'tool', 'Holds the wire. Judges nobody.', [['goldR', 'M', 0.10]]],
  ['r10', 'Pocket Voltmeter', 'common', 'bolt', 'Reads 5V of pure motivation.', [['luck', null, 0.05]]],
  ['r30', 'Spare Jumper Wire', 'common', 'bolt', 'Always the exact length you needed.', [['goldR', 'B', 0.10]]],
  ['r31', 'Crumpled Sticky Pad', 'common', 'bulb', 'Ideas written down beat ideas remembered.', [['xpR', 'T', 0.10]]],
  ['r32', 'Cold Glass of Water', 'common', 'drop', 'Phone-free. The first sip of the day.', [['goldR', 'F', 0.10]]],
  ['r33', 'Tiny Level Vial', 'common', 'gem', 'The bubble is centered. So are you.', [['parts', null, 0.06]]],
  ['r34', 'Cat-Treat Pouch', 'common', 'paw', 'Crinkles like a tiny alarm.', [['goldR', 'K', 0.10]]],
  ['r35', 'Sunrise Pixel', 'common', 'star', 'Ten minutes of daylight, bottled.', [['goldR', 'T', 0.10]]],
  ['r36', 'Mismatched Sock of Luck', 'common', 'heart', 'Nobody knows where the other one went.', [['disc', null, 0.05]]],
  ['r37', 'Pocket Notebook', 'common', 'book', 'Fits a verse, a circuit, or a price list.', [['xpAll', null, 0.06]]],
  ['r11', "Night-Biker's Lantern", 'rare', 'flame', 'Lights the road to the hungry strays.', [['xpR', 'K', 0.20]]],
  ['r12', 'Stray Whisker Charm', 'rare', 'cat', 'Given freely. Never stolen.', [['goldR', 'K', 0.20]]],
  ['r13', 'Mug of Lukewarm Focus', 'rare', 'coin', 'Still works at room temperature.', [['xpR', 'M', 0.20]]],
  ['r14', 'Ohm Bracelet', 'rare', 'gear', 'V = IR, worn with pride.', [['goldR', 'M', 0.20]]],
  ['r15', 'Bookmark of Luke', 'rare', 'book', 'Marks your place in the story.', [['xpR', 'F', 0.20]]],
  ['r16', 'Steady Hands Gloves', 'rare', 'tool', 'No shaking while soldering.', [['xpR', 'C', 0.20]]],
  ['r17', 'Pixel Pull-Up Bar', 'rare', 'shield', 'One more rep, always.', [['xpR', 'B', 0.20]]],
  ['r18', 'Frequency Gem', 'rare', 'gem', 'Hums at exactly your RC time constant.', [['luck', null, 0.10]]],
  ['r19', 'Camera of Moments', 'rare', 'star', 'Captures the b-roll you almost skipped.', [['parts', null, 0.12]]],
  ['r38', 'Midnight Bike Bell', 'rare', 'moon', 'Rings once for every hungry whisker.', [['goldR', 'B', 0.20]]],
  ['r39', 'Soldering Fume Fan', 'rare', 'gear', 'Keeps your lungs and your lessons clear.', [['goldR', 'C', 0.20]]],
  ['r40', 'Oscilloscope Eye', 'rare', 'gem', 'Sees the wave you cannot hear.', [['xpR', 'T', 0.20]]],
  ['r41', 'Verse in the Pocket', 'rare', 'cross', 'Folded small, hits big.', [['goldR', 'F', 0.20]]],
  ['r42', 'Pixel Dumbbell', 'rare', 'tool', 'Heavy enough to count.', [['rerolls', null, 1]]],
  ['r43', "Tutor's Whiteboard Marker", 'rare', 'bolt', 'Draws diagrams that finally click.', [['goldR', 'T', 0.20]]],
  ['r44', 'Pouch of First Earnings', 'rare', 'coin', 'The first coin is always the loudest.', [['goldAll', null, 0.10]]],
  ['r20', "Ohm's Compass", 'epic', 'gem', 'Always points toward the lowest resistance to progress.', [['xpAll', null, 0.10]]],
  ['r21', 'Gospel Torch', 'epic', 'cross', 'Carry it kindly. It lights others, too.', [['xpR', 'F', 0.25], ['goldR', 'F', 0.10]]],
  ['r23', 'Cable-Rebuild Gauntlet', 'epic', 'gear', 'Tames any tangled wire.', [['parts', null, 0.20], ['luck', null, 0.05]]],
  ['r45', "Stray Whisperer's Cloak", 'epic', 'cat', 'Cats cross the street to meet you.', [['treat', null, 1]]],
  ['r46', 'Blueprint of the Bench', 'epic', 'tool', 'Every measurement already agrees with itself.', [['xpR', 'C', 0.25], ['goldR', 'C', 0.10]]],
  ['r48', 'Oath of the Early Riser', 'epic', 'flame', 'Sworn at 7:00. Kept until sundown.', [['skip', null, 1]]],
  ['r22', 'Workshop Key', 'legend', 'key', 'Opens the door you were afraid to knock on.', [['rerolls', null, 2], ['disc', null, 0.10]]],
  ['r24', 'The Tiny Prototype', 'legend', 'chip', 'Small enough to finish. Big enough to matter.', [['xpAll', null, 0.15], ['goldAll', null, 0.05]]],
  ['r25', "Teacher's Golden Chalk", 'legend', 'bulb', 'Makes every student say: oh!', [['xpR', 'M', 0.30], ['goldR', 'M', 0.15]]],
  ['r47', 'Camera of the First Upload', 'legend', 'camera', 'You hit publish before you felt ready.', [['goldAll', null, 0.15], ['parts', null, 0.10]]],
  ['r27', 'Heart of the Good Samaritan', 'mystical', 'heart', 'Warm to the touch, even at midnight.', [['xpR', 'K', 0.35], ['goldR', 'K', 0.25]]],
  ['r28', 'The One-Shot Soldering Iron', 'mystical', 'tool', 'One touch. One perfect joint.', [['xpAll', null, 0.20], ['luck', null, 0.10]]],
  ['r49', 'Sword of One-Shot Kills', 'mystical', 'sword', 'One clean strike. No second guess.', [['goldAll', null, 0.20], ['parts', null, 0.15]]],
  ['r50', 'Lantern of the Night Rounds', 'mystical', 'flame', 'Never goes out while someone is hungry.', [['treat', null, 1], ['skip', null, 1], ['luck', null, 0.08]]],
  ['r26', 'Crown of the Consistent', 'unob', 'crown', 'Awarded to whoever keeps showing up.', [['xpAll', null, 0.25], ['goldAll', null, 0.15], ['skip', null, 1]]],
  ['r29', 'Lantern of the Light', 'unob', 'cross', 'Burns brighter when shared.', [['parts', null, 0.30], ['luck', null, 0.15], ['treat', null, 1]]],
  ['r51', 'Mantle of the Maker', 'unob', 'shield', 'Stitched from every project you finished.', [['xpR', 'C', 0.40], ['goldR', 'C', 0.25], ['rerolls', null, 2]]],
  ['tr1', "Gatekeeper's Halo", 'trophy', 'cross', 'A ring of worn gold. The door opens a little easier now.', [['xpR', 'F', 0.30], ['luck', null, 0.08]]],
  ['tr2', 'Wyrm-Scale Cloak', 'trophy', 'moon', 'Scales that drank a thousand late nights. They stay dark now.', [['xpAll', null, 0.12], ['skip', null, 1]]],
  ['tr3', 'Leviathan Core', 'trophy', 'gear', 'Still warm. Still turning. Now on your side.', [['xpR', 'C', 0.30], ['xpR', 'B', 0.20]]],
  ['tr4', "Hydra's Third Fang", 'trophy', 'sword', 'The head that would not stop growing back.', [['rerolls', null, 2], ['xpAll', null, 0.08]]],
  ['tr5', 'Gilded Mimic Crown', 'trophy', 'crown', 'It pretends to be a crown. It is not pretending anymore.', [['goldAll', null, 0.25], ['goldR', 'T', 0.20]]],
  ['tr6', "Void Architect's Sigil", 'trophy', 'gem', 'A blueprint for a room that does not exist yet.', [['parts', null, 0.25], ['luck', null, 0.12], ['xpAll', null, 0.10]]]
].map(function (a) { return { id: a[0], name: a[1], rarity: a[2], shape: a[3], flavor: a[4], fx: a[5] }; });
var RBY = {}; RELICS.forEach(function (r) { RBY[r.id] = r; });

function effText(e) {
  var t = e[0], r = e[1], v = e[2], p = Math.round(v * 100) + '%';
  if (t === 'xpAll') return '+' + p + ' XP';
  if (t === 'xpR') return '+' + p + ' ' + R[r].name + ' XP';
  if (t === 'goldAll') return '+' + p + ' Gold from quests';
  if (t === 'goldR') return '+' + p + ' ' + R[r].name + ' Gold';
  if (t === 'parts') return '+' + p + ' parts from chests';
  if (t === 'luck') return '+' + p + ' better chest odds';
  if (t === 'rerolls') return '+' + v + ' free reroll' + (v > 1 ? 's' : '') + ' per day';
  if (t === 'treat') return '1 free 7-Eleven treat token per week';
  if (t === 'skip') return '1 skip token per week (skip a non-anchor quest, streak safe)';
  if (t === 'resPoison') return '+' + p + ' poison resistance';
  if (t === 'resFire') return '+' + p + ' fire resistance';
  if (t === 'resFrost') return '+' + p + ' shock resistance';
  if (t === 'resSteal') return '+' + p + ' theft resistance';
  if (t === 'dmgRed') return '-' + p + ' damage taken in idle battle';
  if (t === 'eliteDmg') return '+' + p + ' damage to elites';
  if (t === 'idleSpd') return '+' + p + ' idle attack speed';
  if (t === 'maxHp') return '+' + p + ' max HP';
  if (t === 'resAll') return '+' + p + ' to all resistances';
  if (t === 'idleDmg') return '+' + p + ' idle damage';
  if (t === 'silverDrop') return '+' + p + ' Refiner’s Silver drops';
  if (t === 'partDrop') return '+' + p + ' relic part drops';
  if (t === 'idleGold') return '+' + p + ' idle Gold';
  if (t === 'disc') return '-' + p + ' Black Market prices';
  return '';
}
function effShort(e) {
  var t = e[0], r = e[1], v = e[2], p = Math.round(v * 100) + '%';
  if (t === 'xpAll') return '+' + p + ' XP';
  if (t === 'xpR') return '+' + p + ' ' + R[r].name + ' XP';
  if (t === 'goldAll') return '+' + p + ' Gold';
  if (t === 'goldR') return '+' + p + ' ' + R[r].name + ' G';
  if (t === 'parts') return '+' + p + ' parts';
  if (t === 'luck') return '+' + p + ' luck';
  if (t === 'rerolls') return '+' + v + ' reroll';
  if (t === 'treat') return 'Weekly treat';
  if (t === 'skip') return 'Weekly skip';
  if (t === 'resPoison') return '+' + p + ' poison res';
  if (t === 'resFire') return '+' + p + ' fire res';
  if (t === 'resFrost') return '+' + p + ' shock res';
  if (t === 'resSteal') return '+' + p + ' theft res';
  if (t === 'dmgRed') return '-' + p + ' damage';
  if (t === 'eliteDmg') return '+' + p + ' vs elites';
  if (t === 'idleSpd') return '+' + p + ' speed';
  if (t === 'maxHp') return '+' + p + ' HP';
  if (t === 'resAll') return '+' + p + ' all res';
  if (t === 'idleDmg') return '+' + p + ' dmg';
  if (t === 'silverDrop') return '+' + p + ' silver';
  if (t === 'partDrop') return '+' + p + ' parts';
  if (t === 'idleGold') return '+' + p + ' idle G';
  if (t === 'disc') return '-' + p + ' shop';
  return '';
}

/* Weekly boss roster (update 4). Art is the left half of a 16x16 sprite, mirrored in code.
   Palette: o outline, a main, b shade, c accent, e eyes/glow, w white */
var BOSSES = [
  { id: 'gatekeeper', name: 'The Gospel Gatekeeper', title: 'Ancient Stone Paladin',
    lore: 'He guarded the door for a thousand years and forgot why. He opens for anyone who knocks with a real story.',
    weak: ['F', 'K'], counter: { heal: 1, drain: 15 }, trophy: 'tr1',
    bg: ['#1b2238', '#3a3f5e', '#2a2d44'], full: true, pal: {'a':'#a3abbd','b':'#6d768c','c':'#f5c542','e':'#ffe27a','w':'#ffffff','k':'#1a1d28','o':'#0b0d14'}, map: {'a':['c','2'],'b':['c','0'],'c':['c','1'],'d':['a','2'],'f':['a','0'],'g':['a','1'],'h':['w','2'],'i':['w','0'],'j':['b','2'],'l':['b','0'],'m':['b','1'],'n':['k','0']},
    art: ['................................................................','................oooooooooooooooooooooooooooooooo................','...............oaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaabo...............','............oooacbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbcbooo............','...........oaaacboooooooooooooooooooooooooooooobcaabo...........','..........oacbbbo......oooooooooooooooooo......obbbcbo..........','.........oacbooo.....oodddddddddddddddddfoo.....ooobcbo.........','.........ocbo.......odffffggggggggggggfffffo.......ocbo.........','.........ocbo.......ofhhhigggggggggggfhhhifo.......ocbo.........','.........obbo......odfiiiigggggggggggfiiiigfo......obbo.........','..........oo.......oggddddggggggggggggddddgfo.......oo..........','..................odgffffffffffffffffffffffgfo..................','..................ogfjjjjjjjjjjjjjjjjjjjjjlffo..................','.................odfjmmllllllllllllllllllmmlgfo.................','.................ogfmmlnnnnnnnnnnnnnnnnnnlmlgfo.................','.................ogfmlnnnnnnnnnnnnnnnnnnnnmlgfo.................','.................ogfmlnneeeennnnnnnneeeennmlgfo.................','.................ogfmlnneeeennnnnnnneeeennmlgfo.................','.................ogfmlnnnnnnnnnnnnnnnnnnnnmlgfo.................','.................ogfmmlnnnnnnnnnnnnnnnnnnjmlgfo.................','.................offlmmjjjjjjjjjjjjjjjjjjmmlgfo.................','..................ogfllllllmmmmmmmmmmlllllldfo..................','..................offdddddfllmmmmmmllddddddffo..................','...................ooggggggdfllllllddgggggfoo...................','....................ofgggggggddddddgggggggfo....................','.......oooooooo......offffffffffffffffffffo......oooooooo.......','.....oodddddddfo....oaaaaaaaaaaaaaaaaaaaaabo....odddddddfoo.....','....odffffgggggfo..obbbbbbbbbbbbbbbbbbbbbbbbo..odgggggfffffo....','...oofhhhigggggflo.odddddddddddddddddddddddfo.olgggggfhhhifoo...','..oddfiiiigggggfmlodgggggggffffffffffgggggggfojlgggggfiiiigdfo..','..ogggddddgggggfmldggggggffjjjjjjjjjlffggggggfmlggggggddddggfo..','.odggffffffffggfmlggggggfjjmllmmmmllmjlggggggfmlgggffffffffggfo.','.oggfjjjjjjjlfgfmlggggggfmmlablmmlablmlfgggggfmlggfjjjjjjjlfgfo.','.ogfjmmmmmmmmlgfmlgggggfjmlaccbllaccblmlgggggfmlgfjmmmmmmmmlgfo.','.ogflmmmmmmmmlgfmlgggggfmlaccccaaccccbmlgggggfmlgflmmmmmmmmlgfo.','.oggflllllllldgfmlgggggfmlbccccbbccccbmlgggggfmlggflllllllldgfo.','.ofggddddddddggfmlgggggfmmlbccbjlbccbjmlgggggfmlgggddddddddggfo.','..oggggggffggggfllgggggfmmmlcbjmmlcbjmmlgggggfllgggggffgggggfo..','..ofggggfjlfgggfoogggggfmmmlcbmmmlcbmmmlfggggfooggggfjlfggggfo..','...ogggfllllgggfooggfffjmmmlbbmmmlbbmmmmlfffgfoogggfllllgggfo...','...ogggfoooogggfoogfjjjmmmmmjjmmmmjjmmmmmjjlgfoogggfoooogggfo...','...ogggfo..ogggfoogfllllllllllllllllllllllllgfoofggfo..ofggfo...','...oggflo..oggflooggddddddddddddddddddddddddgfoolfgfo..olfgfo...','...ogfjlo..ogfjlooffffffffffffffffffffffffffffoomlgfo..omlgfo...','...ogfllo..ogfllooaaaaaaaaaaabooooaaaaaaaaaaaboomlgfo..omlgfo...','...oggflo..oggfloobbbbbbbbbbbboooobbbbbbbbbbbbooldgfo..oldgfo...','...ogggfo..ogggfoodfjjjjjjjjjjjjjjjjjjjjjjjldfoodggfo..odggfo...','...offffo..offffoogfmmmmmmmmmmmmmmmmmmmmmmmlgfooffffo..offffo...','...obaabo..obaaboofflmmmmmmmmmmmmmmmmmmmmmmlgfoobaabo..obaabo...','....obbo....obbo..ogfmmmmmmllllllllllmmmmmldfo..obbo....obbo....','.....oo......oo...offlmmmmlddfooooddflmmmmlgfo...oo......oo.....','...................ogfmmmldggfo..ogggfmmmldfo...................','...................ogfmmmlgggfo..ogggfmmmlgfo...................','...................ogfmmmlgggfo..ogggfmmmlgfo...................','...................ogflmmlgggfo..ogggflmmlgfo...................','...................oggflldgggfo..oggggflldgfo...................','...................ogggddggggfo..ogggggddggfo...................','..................odggffffgggfo..oggggffffggfo..................','..................oggfjjjlgggfo..ogggfjjjlggfo..................','.................odggfllllgggfo..ogggfllllgggfo.................','.................oggggddddgggfo..oggggddddgggfo.................','................odgggggggggggfo..oggggggggggggfo................','...............odggggggggggggfo..ofggggggggggggfo...............','...............offfffffffffffo....offfffffffffffo...............'],
    alt: [{ r: 'F', t: 'Knock: learn the story of one Christian from history and write 3 lines about them.' }, { r: 'K', t: 'Invite: learn "welcome" and "God bless you" in two new languages and use one with someone.' }, { r: 'F', t: 'Open the door: try a spiritual practice that is new to you for 3 days (silence, a fast from one meal, written prayer) and journal it.' }],
    phases: [{ r: 'F', t: 'Knock: write your 60-second testimony.' }, { r: 'K', t: 'Invite: invite two people to church, Bible study, or a coffee chat.' }, { r: 'F', t: 'Open the door: have one real faith conversation, or send one testimony message.' }] },
  { id: 'wyrm', name: 'The Midnight Scroll Wyrm', title: 'Shadow Dragon of the Late Night',
    lore: 'It grows fatter with every hour you scroll past midnight. It cannot stand a sleeping house or an open book.',
    weak: ['F', 'B'], counter: { heal: 0, drain: 30 }, trophy: 'tr2', float: true,
    bg: ['#0c0a1c', '#2a1850', '#150f2a'], full: true, pal: {'a':'#3b2d78','b':'#5a45a0','c':'#b48cff','e':'#ff4d63','w':'#f4f0ff','k':'#0b0816','o':'#0b0d14'}, map: {'a':['a','2'],'b':['a','0'],'c':['a','1'],'d':['b','2'],'f':['b','0'],'g':['b','1'],'h':['w','2'],'i':['w','0'],'j':['c','2'],'l':['c','0'],'m':['c','1']},
    art: ['................................................................','................................................................','................................................................','................................................................','................................................................','oo............................................................oo','abo..........................................................oab','ccbo........................................................oacb','ccboo......................................................ooccb','cccabo..................oo............oo..................oaaccb','bcccboo................odfo..........odfo................ooccccb','occccabo..............odgfo..........oggfo..............oaacccbo','obccccboo............ooggfo..........oggfoo............oocccccbo','.occcccabo..........oddggfo..........ogggdfo..........oaaccccbo.','.obcccccboo........ooggggfo..........oggggfoo........ooccccccbo.','..occccccabo......oddgggggfoooooooooodgggggdfo......oaacccccbo..','..obccccccboo....ooggggggggddddddddddgggggggfoo....oocccccccbo..','...occcccccabo..oddggggggggggggggggggggggggggdfo..oaaccccccbo...','...obcccccccboo.ogggggggggggggggggggggggggggggfo.ooccccccccbo...','....occccccccabodggggggggggggggggggggggggggggggfoaacccccccbo....','....obcccccccccbgggggggggggggggggggggggggggggggfbcccccccccbo....','oo...occccccccbdggggffffggggggggggggggggffffggggfccccccccbo...oo','abo..obcccccccbggggfeeeegggggggggggggggfeeeeggggfbcccccccbo..oab','ccbo..occccccbdggggfeeeegggggggggggggggfeeeegggggfccccccbo..oacb','ccboo.obbccccbggggggddddggggggggggggggggddddgggggfcccccbbo.ooccb','cccabo.ooccccbgggggggggggggggggggggggggggggggggggfccccboo.oaaccb','ccccboo.obbccbgggggggggggggggggggggggggggggggggggfcccbbo.ooccccb','cccccabo.ooccbggggggffggffggffggggffggffggffgggggfccboo.oaaccccb','ccccccboo.obbbgggggfhigfhigfhigggfhigfhigfhigggggfcbbo.ooccccccb','cccccccabo.oobgggggfiigfiigfiigggfiigfiigfiigggggfboo.oaaccccccb','bcccccccboo..ofgggggddggddggddggggddggddggddgggggfo..ooccccccccb','occccccccabo..ogggggggggggggggggggggggggggggggggfo..oaacccccccbo','obbcccccccboo.offggggggggggggggggggggggggggggggffo.ooccccccccbbo','.ooccccccccabo.ooggggggffffffffffffffffffgggggfoo.oaacccccccboo.','..obbcccccccbo..ofggggfjjjjjjjjjjjjjjjjjlfggggfo..occccccccbbo..','...ooccccccccbo..ogggfjmmmmmmmmmmmmmmmmmmlgggfo..oacccccccboo...','....obbccccccbo..ogggfmmmmmmmmmmmmmmmmmmmlgggfo..occcccccbbo....','.....ooccccccbo.odgggfmmmmmmmmmmmmmmmmmmmlggggfo.occccccboo.....','......obbccccbo.oggggfmmmmmmmmmmmmmmmmmmmlggggfo.occcccbbo......','.......ooccccboodggggfmmmmmmmmmmmmmmmmmmmlgggggfooccccboo.......','........obbccboogggggflmmmmmmmmmmmmmmmmmmlgggggfoocccbbo........','.........ooccbooggggggfmmmmmmmmmmmmmmmmmldgggggfooccboo.........','..........obcbooggggggflmmmmmmmmmmmmmmmmlggggggfooccbo..........','...........obboogggggggfmmmmmmmmmmmmmmmldggggggfoobbo...........','............oo.ogggggggflmmmmmmmmmmmmmmlgggggggfo.oo............','..............odggggggggfmmmmmmmmmmmmmldggggggggfo..............','..............ogggggggggfllmmmmmmmmmmllgggggggggfo..............','.............odgggffgggggdfmmmmmmmmmlddgggggffgggfo.............','.............ogggfoofgggggfllmmmmmmllggggggfoogggfo.............','............odgggfo.oggggggdfllllllddgggggfo.oggggfo............','............oggggfo.offggggggddddddggggggffo.ofgggfo............','...........odgggfo...oogggggggggggggggggfoo...oggggfo...........','...........oggggfo....offggggggggggggggffo....ofgggfo...........','..........odgggfo......oogggggggggggggfoo......oggggfo..........','.........odggggfo.......offggggggggggffo.......ofggggfo.........','.........offfffo.........ooffffffffffoo.........offfffo.........','..........ooooo............oooooooooo............ooooo..........','................................................................','................................................................','................................................................','................................................................','................................................................','................................................................','................................................................'],
    alt: [{ r: 'B', t: 'Dim the screen: learn a 10-minute stretch or yoga routine and do it before bed instead of scrolling.' }, { r: 'M', t: 'Starve it: spend one evening learning a brand-new skill from a tutorial (drawing, chess, a language).' }, { r: 'F', t: 'Slay it: two nights with the phone down by 11:30 PM, reading a book of the Bible you have never read.' }],
    phases: [{ r: 'B', t: 'Dim the screen: set a phone-down time before 11:30 PM tonight and keep it.' }, { r: 'M', t: 'Starve it: spend one late evening on a project, guitar, or a book instead of scrolling.' }, { r: 'F', t: 'Slay it: two nights with the phone down by 11:30 PM and a verse or Luke before sleep.' }] },
  { id: 'leviathan', name: 'The Iron Leviathan', title: 'Corrupted Mechanical Colossus',
    lore: 'A forge-engine that never learned to stop. Rust is its armor, and real work is its rust remover.',
    weak: ['C', 'B'], counter: { heal: 1, drain: 15 }, trophy: 'tr3',
    bg: ['#1c1a1a', '#4a3528', '#2c2220'], full: true, pal: {'a':'#8c99a6','b':'#5b6670','c':'#ff8a2b','e':'#ff6a2b','w':'#d8e0e8','k':'#22262b','o':'#0b0d14'}, map: {'a':['a','2'],'b':['a','0'],'c':['a','1'],'d':['b','2'],'f':['b','0'],'g':['b','1'],'h':['w','2'],'i':['w','0'],'j':['k','0'],'l':['c','0'],'m':['c','2'],'n':['c','1']},
    art: ['................................................................','................................................................','................................................................','................................................................','................................................................','...............................oo...............................','..............................oeeo..............................','.............................oeeeeo.............................','.............................oaaabo.............................','...................ooooooooooaccccboooooooooo...................','.................ooaaaaaaaaaaccccccaaaaaaaaaboo.................','................oaabbbbbbbbbbbbbbbbbbbbbbbbbbabo................','................ocbdddddddddddddddddddddddddfbbo................','...............oabdgffggggffggggggggffggggffgfcbo...............','...............ocbgfhigggfhigggggggfhigggfhigfcbo...............','...............ocbgfiigggfiigggggggfiigggfiigfcbo...............','...............ocbggddggggddggggggggddggggddgfcbo...............','...............ocbggffffffffffffffffffffffffgfcbo...............','...............ocbgfeeeeeeeeeeeeeeeeeeeeeeeegfcbo...............','...............ocbgfeeeeeeeeeeeeeeeeeeeeeeeegfcbo...............','...............ocbggddddddddddddddddddddddddgfcbo...............','...............ocbggffggffggffggggffggffggffgfcbo...............','...............obbffjjgfjjgfjjgggfjjgfjjgfjjgfcbo...............','................ocbfjjffjjffjjffffjjffjjffjjfabo................','................obbaaaaaaaaaaaaaaaaaaaaaaaaaabbo................','...oooooooooo....oobbbbbbbbbbbbbbbbbbbbbbbbbboo....oooooooooo...','.ooaaaaaaaaaboo....odddddddddddddddddddddddfo....ooaaaaaaaaaboo.','oaabbbbbbbbbbabo...offffffffffffffffffffffffo...oaabbbbbbbbbbabo','ocbfhidddfhifbbo..oaaaaaaaaaaaaaaaaaaaaaaaaabo..ocbfhidddfhifbbo','abdfiigggfiigfcbooabbbbbbbbbbbbbbbbbbbbbbbbbbbooabdfiigggfiigfcb','cbggddggggddgfccaabdddddddddddddddddddddddddfbaacbggddggggddgfcb','cbgggggggggggfcccbdggggffffffffffffffffffggggfcccbgggggggggggfcb','cbfggggggggggfcccbggggfjjjjjjjjjjjjjjjjjjfgggfcccbfggggggggggfcb','ccbffffffffffacccbgggfjjjjjjjjjjjjjjjjjjjjgggfccccbffffffffffacb','bccaaaaaaaaaaccccbgggfjjjleeeeeeeeeeeeljjjgggfcccccaaaaaaaaaaccb','occccbbccccbbbbccbgggfjjmleeeeeeeeeeeenljjgggfcccbbbbccccbbcccbo','obccbdfbccboooobcbgggfjjlleeeeeeeeeeeenljjgggfccboooobccbdfbccbo','.ocbdggfcbo....ocbgggfjjjleeeeeeeeeeeeljjjgggfcbo....ocbdggfcbo.','.ocbgggfcbo....ocbgggfjjjjjjjjjjjjjjjjjjjjgggfcbo....ocbgggfcbo.','.ocbgggfcbo....ocbggggfjjjjjjjjjjjjjjjjjjdgggfcbo....ocbgggfcbo.','.ocbgggfcbo....ocbfggggddddddddddddddddddggggfcbo....ocbgggfcbo.','.ocbffffcbo....occbffffffffffffffffffffffffffacbo....ocbffffcbo.','.ocbjjjjbbo....occcaaaaaaaaaaaaaaaaaaaaaaaaaaccbo....ocbjjjjbbo.','oabjjjjjjcbo...occcbbbbbbbbbbbbbbbbbbbbbbbbbbccbo...oabjjjjjjcbo','ocbjjjjjjbbo...occbdddddddddddddddddddddddddfbcbo...ocbjjjjjjbbo','abjjjjjjjjcbo..ocbdgffggggffggggggggffggggffgfcbo..oabjjjjjjjjcb','bbjjmmmljjcbo..ocbffhigggfhigggggggfhigggfhigfcbo..obbjjmmmljjcb','ocbjlllljabo...occbfiiffffiiffffffffiiffffiifacbo...ocbjlllljabo','obbjjjjjjbbo...obccaaaaaaaaaaaaaaaaaaaaaaaaaaccbo...obbjjjjjjbbo','.oobjjjjboo.....occccbbbbbbbbbbbbbbbbbbbbbbcccbo.....oobjjjjboo.','...oooooo.......obccbddddfooooooooooooddddfbccbo.......oooooo...','.................ocbdggggfo..........ogggggfcbo.................','.................ocbgggggfo..........ogggggfcbo.................','................oacbggggggfo........odgggggfccbo................','................occbggggggfo........oggggggfbcbo................','...............oacbdgggggggfo......odgggggggfccbo...............','...............occbggggggggfo......oggggggggfbcbo...............','..............oacbffffffffffo......offffffffffccbo..............','..............occbjjjjjjjjbabo....oaabjjjjjjjjbcbo..............','.............oacbjjjjjjjjjjbcbo..oacbjjjjjjjjjjbcbo.............','.............ocbjjjjjjjjjjjjcbo..ocbjjjjjjjjjjjjcbo.............','.............ocbjjjjjjjjjjjjcbo..ocbjjjjjjjjjjjjcbo.............','.............obcaaaaaaaaaaaacbo..obcaaaaaaaaaaaacbo.............','..............obbbbbbbbbbbbbbo....obbbbbbbbbbbbbbo..............'],
    alt: [{ r: 'C', t: 'Inspect: pick a craft you have never tried (cooking, sewing, origami, carving) and gather what you need.' }, { r: 'B', t: 'Pry the plating: try a new sport or physical skill for 30 minutes.' }, { r: 'C', t: 'Overload the core: finish one thing in that new craft and show someone.' }],
    phases: [{ r: 'C', t: 'Inspect: write the dimensions and materials for the Bench.' }, { r: 'B', t: 'Pry the plating: finish one physical step on a build (cut, clean, measure, drill).' }, { r: 'C', t: 'Overload the core: film a 30-second clip of something you built working.' }] },
  { id: 'hydra', name: 'The Sloth Hydra', title: 'Three-Headed Swamp Beast',
    lore: 'Cut one head and two sleepier ones grow back. Every day you skip, it heals twice as fast.',
    weak: ['M', 'K'], counter: { heal: 2, drain: 15 }, trophy: 'tr4',
    bg: ['#0d1f1a', '#25503f', '#142a22'], full: true, pal: {'a':'#2f7048','b':'#58b072','c':'#c9f27a','e':'#ffe23d','w':'#f2ffe0','k':'#0a1612','o':'#0b0d14'}, map: {'a':['a','2'],'b':['a','0'],'c':['a','1'],'d':['b','2'],'f':['b','0'],'g':['b','1'],'h':['w','2'],'i':['w','0'],'j':['c','2'],'l':['c','0'],'m':['c','1']},
    art: ['................................................................','................................................................','................................................................','................................................................','................................................................','................................................................','................................................................','................................................................','................................................................','................................................................','................................................................','.......................oooooooooooooooooo.......................','.....................ooaaaaaaaaaaaaaaaaaboo.....................','....................oaabbbbbbbbbbbbbbbbbbabo....................','....................ocbdddddddddddddddddfbbo....................','...oooooo..........oabdgffggggggggggggffgfcbo..........oooooo...','.ooaaaaaboo........ocbgfeegggggggggggfeegfcbo........ooaaaaaboo.','oaabbbbbbabo.......ocbgfeegggggggggggfeegfcbo.......oaabbbbbbabo','ocbdddddfbbo.......ocbggddggggggggggggddgfcbo.......ocbdddddfbbo','abdgffgggfcbo......ocbffggffggffffggffggffcbo......oabdgggffgfcb','cbgfeegggfbbo......ocbhigfhigfhhhigfhigfhicbo......ocbgggfeegfcb','cbgfeeggggfcbo.....ocbiigfiigfiiiigfiigfiicbo.....oabdgggfeegfcb','bbggddggggfbbo.....obbfdggddggddddggddggdfcbo.....ocbgggggddgfcb','obfgggffgggfcbo.....ocbgggggggggggggggggfabo.....oabdgggffgggfbo','.oifgfhigggfcbo.....obbfggggggggggggggggfcbo.....ocbgggfhiggfio.','..oiffiigggfcbo......ocbgggggggggggggggfabo......ocbgggfiigfio..','...obffdgggfcbo......obbfggggggggggggggfcbo......ocbggggdffbo...','....oabggggfcbo.......ocbgggggggggggggfabo.......ocbggggfabo....','....obbffggfbbo.......obbfggggggggggggfcbo.......ocbgggffbbo....','.....ooabgggfcbo.......ocbgggggggggggfabo.......oabdggfaboo.....','......obbffgfbboo......ocbgggggggggggfcbo......oobbggffbbo......','.......ooabggdfabo.....ocbgggggggggggfcbo.....oabddgfaboo.......','........obbffgfbboo....ocbgggggggggggfcbo....oobbggffbbo........','.........ooabggdfabo...ocbgggggggggggfcbo...oabddgfaboo.........','..........obbffgfbboo..ocbgggggggggggfbbo..oobbggffbbo..........','...........ooabggdfabooabdggggggggggggfcbooabddgfaboo...........','............obbffgfbbaabbgggggggggggggfbbaabbggffbbo............','.............oobbggdfbbddggggggggggggggdfbbddgfaboo.............','...............obfgggddggggggggggggggggggddgggfbo...............','.............ooocbgggggggggggffffffggggggggggfabooo.............','...........ooaaacbgggggggggffjjjjjlffggggggggfbcaaboo...........','..........oaabbbbdggggggggfjjmmmmmmjlgggggggggfbbbbabo..........','.........oobbddddggggggggffmmmmmmmmmlffggggggggdddfbboo.........','........oabddgggggggggggfjjmmmmmmmmmmjlggggggggggggdfabo........','.......oobbgggggggggggggfmmmmmmmmmmmmmlfggggggggggggfbboo.......','......oabddggggggggggggfjmmmmmmmmmmmmmmlgggggggggggggdfabo......','.....oobbggggggggggggggfmmmmmmmmmmmmmmmlggggggggggggggfbboo.....','....oabddggggggggggggggfmmmmmmmmmmmmmmmlgggggggggggggggdfabo....','....ocbggggggggggggggggflmmmmmmmmmmmmmmlggggggggggggggggfbbo....','...oabdgggggggggggggggggfmmmmmmmmmmmmmldgggggggggggggggggfcbo...','...ocbggggggggggggggggggfllmmmmmmmmmmllggggggggggggggggggfbbo...','..oabdgggggggggggggggggggdfmmmmmmmmmlddgggggggggggggggggggfcbo..','..ocbgggggggggggggggggggggfllmmmmmmllgggggggggggggggggggggfbbo..','.oabdgggggffgggggggggggggggdfllllllddgggggggggggggggffgggggfcbo.','.ocbgggggfabfggggggggggggggggddddddggggggggggggggggfabfggggfcbo.','.ocbggggfabbbgggggggggggggggggggggggggggggggggggggfabbbggggfcbo.','.ocbggggfboobffggggggggggggggggggggggggggggggggggffboobfgggfcbo.','.ocbgggfabo.oabgggggggggggggggggggggggggggggggggfabo.ocbgggfcbo.','.ocbgggfcbo.obbfggggggggggggggggggggggggggggggggfcbo.ocbgggfbbo.','oabdgggfcbo..ocbgggggggggggggggggggggggggggggggfabo..ocbggggfbbo','obdggggfcbo..ocbfggggggggggggggggggggggggggggggfcbo..obbfggggfbo','abfffffabo...occbffffffffffffffffffffffffffffffacbo...ocbfffffcb','bcaaaaabbo...obccaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaccbo...obbaaaaacb','obbbbbboo.....obbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbo.....oobbbbbbo'],
    alt: [{ r: 'M', t: 'Cut the first head: 25 minutes learning a subject far outside your field.' }, { r: 'K', t: 'Cauterize: ask someone to teach you something they are good at.' }, { r: 'M', t: 'Finish it: teach what you learned this week to someone else in 2 minutes.' }],
    phases: [{ r: 'M', t: 'Cut the first head: one 25-minute focus block on your hardest task.' }, { r: 'K', t: 'Cauterize: help one person with something they asked for, phone away.' }, { r: 'M', t: 'Finish it: complete that hard task and show it to someone.' }] },
  { id: 'mimic', name: 'The Gilded Mimic King', title: 'Cursed Treasure Titan',
    lore: 'It looks like the loot you always wanted. It bites anyone who takes without earning.',
    weak: ['T', 'K'], counter: { heal: 0, drain: 25 }, trophy: 'tr5',
    bg: ['#241a08', '#5a4310', '#352708'], full: true, pal: {'a':'#7a4812','b':'#b8732a','c':'#ffd23d','e':'#ff4d63','w':'#fff6dc','k':'#1a0b10','r':'#e0406a','o':'#0b0d14'}, map: {'a':['c','2'],'b':['c','0'],'c':['c','1'],'d':['a','2'],'f':['a','0'],'g':['a','1'],'h':['b','2'],'i':['b','0'],'j':['b','1'],'l':['w','2'],'m':['w','0'],'n':['k','0'],'p':['r','2'],'q':['r','0'],'r':['r','1']},
    art: ['................................................................','................................................................','................................................................','................................................................','................................................................','................................................................','................................................................','................................................................','................................................................','......oo........oo........oo........oo........oo........oo......','.....oabo......oabo......oabo......oabo......oabo......oabo.....','.....occbo....oaccbo....oaccbo....oaccbo....oaccbo....oacbo.....','.....occboo..oocccboo..oocccboo..oocccboo..oocccboo..ooccbo.....','.....occcabooaaccccabooaaccccabooaaccccabooaaccccabooaaccbo.....','.....occcccaaccccccccaaccccccccaaccccccccaaccccccccaaccccbo.....','.....occccccccbbccccccccbbccccccccccccbbccccccccbbcccccccbo.....','.....occcccccbeecccccccbeecccccccccccbeecccccccbeecccccccbo.....','.....occcccccbeecccccccbeecccccccccccbeecccccccbeecccccccbo.....','.....occccccccaaccccccccaaccccccccccccaaccccccccaacccccccbo.....','...ooobbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbooo...','.oodddddddddddddddddddddddddddddddddddddddddddddddddddddddddfoo.','oddffffffffffffffffffffffffffffffffffffffffffffffffffffffffffdfo','ogfhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhiffo','dfhjiiiijjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjiiiijigf','gfjiaaabjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjiaaabjigf','gfjibbbbjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjibbbbjigf','gfijhhhhjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjhhhhjigf','ggfiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiidgf','gggddddddddddddddddddddddddddddddddddddddddddddddddddddddddddggf','ggffggffggffggffggffggffggffgggffgggffggffggffggffggffggffggffgf','gflmgflmgflmgflmgflmgflmgflmggflmfgflmgflmgflmgflmgflmgflmgflmgf','gfmmffmmffmmffmmffmmffmmffmmffmmmmffmmffmmffmmffmmffmmffmmffmmgf','gfnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnngf','gfnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnngf','gfnnnnnnneennnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnneennnnnnngf','gfnnnnnneeeennnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnneeeennnnnngf','gfnnnnnneeeennnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnneeeennnnnngf','gfnnnnnnneennnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnneennnnnnngf','gfnnnnnnnnnnnnnnnnnnnnnnnpppppppppppppqnnnnnnnnnnnnnnnnnnnnnnngf','gfnnnnnnnnnnnnnnnnnnnnnpprrrrrrrrrrrrrrpqnnnnnnnnnnnnnnnnnnnnngf','gfnnnnnnnnnnnnnnnnnnnpprrrrrrrrrrrrrrrrrrpqnnnnnnnnnnnnnnnnnnngf','gfnnnnnnnnnnnnnnnnnnqqqqqqqqqqqqqqqqqqqqqqqqnnnnnnnnnnnnnnnnnngf','gflmdflmdflmdflmdflmdflmdflmdfmllmdflmdflmdflmdflmdflmdflmdflmgf','gfmmgfmmgfmmgfmmgfmmgfmmgfmmggfmmdgfmmgfmmgfmmgfmmgfmmgfmmgfmmgf','ggddggddggddggddggddggddggddgggddgggddggddggddggddggddggddggddgf','gggffffffffffffffffffffffffffffffffffffffffffffffffffffffffffggf','ggfhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhifgf','gfhjiiiijjjjjjjjjjjjjjjjjjjiiiiiiiiiijjjjjjjjjjjjjjjjjjjiiiijigf','gfjiaaabjjjjjjjjjjjjjjjjjiiaaaaaaaaabiijjjjjjjjjjjjjjjjiaaabjigf','gfjibbbbjjjjjjjjjjjjjjjjiaaccbbbbbbccabjjjjjjjjjjjjjjjjibbbbjigf','gfjjhhhhjjjjjjjjjjjjjjjjicccbnnnnnnbccbijjjjjjjjjjjjjjjjhhhhjigf','gfjjjjjjjjjjjjjjjjjjjjjiaccbnnnnnnnncccbjjjjjjjjjjjjjjjjjjjjjigf','gfjjjjjjjjjjjjjjjjjjjjjibccbnnnnnnnncccbjjjjjjjjjjjjjjjjjjjjjigf','gfjjjjjjjjjjjjjjjjjjjjjjicccbnnnnnnaccbhjjjjjjjjjjjjjjjjjjjjjigf','gfjjjjjjjjjjjjjjjjjjjjjjibbccaaaaaaccbbjjjjjjjjjjjjjjjjjjjjjjigf','gfjjjjjjjjjjjjjjjjjjjjjjjhibbbbbbbbbbhhjjjjjjjjjjjjjjjjjjjjjjigf','gfijjjjjjjjjjjjjjjjjjjjjjjjhhhhhhhhhhjjjjjjjjjjjjjjjjjjjjjjjjigf','ggfiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiidgf','gggddddddddddddddddddddddddddddddddddddddddddddddddddddddddddggf','gggggffffffffffffffffffffffffffffffffffffffffffffffffffffffggggf','fggffoabooooabooooooooooooooooooooooooooooooooooooabooooaboffggf','offooacbo.oaccbo................................oaccbo.occbooffo','.oooaccbooaccccbo..............................oaccccboobccbooo.','...obbbo.obbbbbbo..............................obbbbbbo.obbbo...'],
    alt: [{ r: 'T', t: 'Pry the lid: learn how one business you never thought about makes money.' }, { r: 'K', t: 'Spot the trick: practice negotiating once, kindly (a price, a deal or a trade).' }, { r: 'T', t: 'Break the crown: learn one new money skill (budget sheet, investing basics, pricing) and use it.' }],
    phases: [{ r: 'T', t: 'Pry the lid: list 5 people or places that could pay you.' }, { r: 'K', t: 'Spot the trick: contact 3 of them with something genuinely useful.' }, { r: 'T', t: 'Break the crown: earn money from a NEW source, any amount.' }] },
  { id: 'void', name: 'The Void Architect', title: 'Cosmic Final Boss',
    lore: 'It draws rooms that do not exist yet and fills them with everything you keep postponing.',
    weak: ['F', 'M'], counter: { heal: 1, drain: 10 }, trophy: 'tr6', float: true,
    bg: ['#05030f', '#20104a', '#0d0722'], full: true, pal: {'a':'#6a4fe0','b':'#33268f','c':'#37e6ff','e':'#9ffcff','w':'#ffffff','k':'#04020c','o':'#0b0d14'}, map: {'a':['a','0'],'b':['b','2'],'c':['b','0'],'d':['a','2'],'f':['b','1'],'g':['c','2'],'h':['c','0'],'i':['c','1'],'j':['k','0'],'l':['w','2'],'m':['w','0'],'n':['w','1'],'p':['a','1']},
    art: ['................................................................','...............................oo...............................','..............................oeeo..............................','.............................oeeeeo.............................','...........................ooabbbcaoo...........................','..........................odabffffcdao..........................','.........................ooaafffffcaaoo.........................','............oo..........odabbffffffbcdao..........oo............','...........ogho........ooaafffffffffcaaoo........ogho...........','...........oiho.......odabbffffffffffbcdao.......oiho...........','...........oiho......ooaafffffffffffffcaaoo......oiho...........','...........ohho.....odabbffffffffffffffbcdao.....ohho...........','............oo.....ooaafffffffffffffffffcaaoo.....oo............','..................odabbffffffffffffffffffbcdao..................','.................ooaafffffffffffffffffffffcaaoo.................','................odabbffffffffccccccffffffffbcdao................','...............ooaaffffffffccggggghccfffffffcaaoo...............','..............odabbfffffffcggiiiiiighffffffffbcdao..............','.............ooaafffffffffciiiiiiiiihcffffffffcaaoo.............','............odabbffffffffchhhhhhhhhhhhcffffffffbcdao............','...........ooaaffffffffccjjjjjjjjjjjjjjccfffffffcaaoo...........','..........odabbfffffffcjjjjjjjjjjjjjjjjjjffffffffbcdao..........','.........ooaaffffffffccjjlllllllllllllmjjccfffffffcaaoo.........','........odabbfffffffcjjllnnnnnnnnnnnnnnlmjjffffffffbcdao........','.......ooaaffffffffccjjnnnnnnnnnnnnnnnnnmjjccfffffffcaaoo.......','......odabbfffffffcjjllnnnnmmmmmmmmmmnnnnlmjjffffffffbcdao......','.....ooaafffffffffcjjnnnnnmeeeeeeeeeemnnnnmjjcffffffffcaaoo.....','....odabbffffffffcjjlnnnnmeeeeeeeeeeeennnnnmjjfffffffffbcdao....','....opaffffffffffcjjnnnnnmeeejjjjjjeeennnnnmjjffffffffffcaao....','...odabffffffffffcjjnnnnnmeejjjjjjjjeennnnnmjjfffffffffffcpao...','...oaacffffffffffcjjnnnnnmeejjjjjjjjeennnnnmjjfffffffffffcpao...','....opaffffffffffcjjnnnnnmeeejjjjjjeeennnnnmjjffffffffffcdao....','....oaaccffffffffcjjmnnnnmeeeeeeeeeeeennnnnmjjfffffffffccaao....','.....oodafffffffffcjjnnnnnmeeeeeeeeeelnnnnmjjbffffffffcdaoo.....','......oaaccfffffffcjjmmnnnnllllllllllnnnnmmjjffffffffccaao......','.......oodaffffffffbcjjnnnnnnnnnnnnnnnnnmjjbbfffffffcdaoo.......','........oaaccfffffffcjjmmnnnnnnnnnnnnnnmmjjffffffffccaao........','.........oodaffffffffbcjjmmmmmmmmmmmmmmjjbbfffffffcdaoo.........','..........oaaccfffffffcjjjjjjjjjjjjjjjjjjffffffffccaao..........','...........oodaffffffffbcjjjjjjjjjjjjjjbbfffffffcdaoo...........','............oaaccffffffffchgggggggggghbffffffffccaao............','.............oodafffffffffciiiiiiiiihbffffffffcdaoo.............','..............oaaccfffffffchhiiiiiihhffffffffccaao..............','...............oodaffffffffbchhhhhhbbfffffffcdaoo...............','................oaaccffffffffbbbbbbffffffffccaao................','.................oodafffffffffffffffffffffcdaoo.................','..................oaaccffffffffffffffffffccaao..................','......oo...........oodafffffffffffffffffcdaoo...........oo......','.....ogho...........oaaccffffffffffffffccaao...........ogho.....','.....oiho............oodafffffffffffffcdaoo............oiho.....','.....oiho.............oaaccffffffffffccaao.............oiho.....','.....ohho..............oodafffffffffcdaoo..............ohho.....','......oo................oaaccffffffccaao................oo......','.........................oodafffffcdaoo.........................','..........................oaacffffcaao..........................','...........................ooaccccaoo...........................','.............................oeeeeo.............................','..............................oeeo..............................','...............................oo...............................','....oooo................................................oooo....','...ogggho..............................................ogggho...','...ohhhho..............................................ohhhho...','....oooo................................................oooo....','................................................................'],
    alt: [{ r: 'F', t: 'Find the fault: write 3 things you would regret never trying.' }, { r: 'M', t: 'Draw the blueprint: pick one and plan the first 3 steps.' }, { r: 'C', t: 'Break the void: do step one for real this week.' }],
    phases: [{ r: 'F', t: 'Find the fault: write down the one project you keep avoiding.' }, { r: 'M', t: 'Draw the blueprint: a three-box diagram of it, plus the first tiny step.' }, { r: 'C', t: 'Break the void: build, film, or finish the smallest working piece.' }] }
];
var BOSS_BY = {}; BOSSES.forEach(function (b) { BOSS_BY[b.id] = b; });
function bossIdFor(wk) { var n = Math.round((parse(wk) - parse('2026-12-07')) / 604800000); return BOSSES[((n % BOSSES.length) + BOSSES.length) % BOSSES.length].id; }

var SHOP = [
  { id: 'gaming', name: '30-Minute Gaming Pass', desc: '30 minutes of Pixel Gun 3D or any game, guilt-free.', price: 40, limit: { d: 3 }, icon: 'bolt', kind: 'token' },
  { id: 'gaming60', name: '1-Hour Gaming Pass', desc: 'A full hour of Pixel Gun 3D or any game, guilt-free.', price: 75, limit: { d: 1 }, icon: 'bolt', kind: 'token', mins: 60 },
  { id: 'scroll', name: '30-Minute Late-Night Scrolling Pass', desc: '30 minutes of scrolling after dark, on purpose.', price: 50, limit: { d: 2 }, icon: 'moon', kind: 'token' },
  { id: 'treat', name: '7-Eleven Snack or Drink Run', desc: 'One treat run, guilt-free.', price: 80, limit: { d: 1 }, icon: 'star', kind: 'token' },
  { id: 'shield', name: 'Streak Freeze Shield', desc: 'Protects your streak from one missed day (the chest is still lost).', price: 100, icon: 'shield', kind: 'instant' },
  { id: 'rest', name: 'Rest Day Pass', desc: "Skip today's workout. It counts toward clearing the day but pays nothing.", price: 150, limit: { w: 1 }, icon: 'heart', kind: 'token' },
  { id: 'potion', name: 'Balm of Gilead Potion', desc: 'Heals 50% of your Knight’s HP and breaks camp. Can’t raise a fallen Knight.', price: 250, limit: { d: 2 }, icon: 'heart', kind: 'instant' },
  { id: 'chest', name: 'Standard Loot Chest', desc: 'A silver chest with ONE prize: Gold, XP, Silver, relic parts, or (rarely) a Blueprint or Diamonds. 3 a day: 200, then 300, then 500 G.', price: 200, limit: { d: 3 }, icon: 'chest', kind: 'instant' }
];

var TITLES = [[1, 'Fresh Spawn'], [3, 'Rookie Scout'], [5, 'Quest Runner'], [8, 'Streak Walker'], [11, 'Workshop Hand'], [14, 'Night Biker'], [17, 'Circuit Whisperer'], [20, 'Light Bearer'], [24, 'Master Builder'], [28, 'Servant Leader'], [32, 'Legend of the Workshop'], [36, 'Watchman on the Wall'], [40, 'Captain of Hundreds'], [45, 'Mighty Man of David'], [50, 'Elder at the Gate'], [60, 'Judge of the Land'], [70, 'Companion of Prophets'], [80, 'Pillar of the Temple'], [90, 'Faithful Steward'], [99, 'Well Done, Good and Faithful']];
// update 31: the main level climb gets steeper every level (XP_A * L^2 on top of the old 80 + 20 L)
var XP_A = 3;
var need = function (L) { return Math.round(80 + 20 * L + XP_A * L * L); };
function needOld(L) { return 80 + 20 * L; }
var LV_CAP = 200; // update 30: raised from 99 so the stage gates can run for years
function levelInfo(xp) { var L = 1, rem = xp; while (rem >= need(L) && L < LV_CAP) { rem -= need(L); L++; } return { level: L, into: rem, need: need(L) }; }
function titleFor(L) { var t = TITLES[0][1]; TITLES.forEach(function (x) { if (L >= x[0]) t = x[1]; }); return t; }

/* ---------- state ---------- */
var LS = 'wave-quest-board-v1';
function seedBacklog() {
  return [
    { id: 'b-cap', title: 'Capacitors and RC circuits', realm: 'M', tier: 'm', due: '2026-11-29', done: false },
    { id: 'b-uni', title: 'Preparing Uni', realm: 'M', tier: 'm', due: '2026-11-29', done: false },
    { id: 'b-gym', title: 'Clean gym area and rebuild the cable', realm: 'C', tier: 'h', due: '2027-01-03', done: false },
    { id: 'b-bench', title: 'Build the Bench', realm: 'C', tier: 'h', due: '2027-01-24', done: false },
    { id: 'b-banana', title: "Sister's birthday gift: the banana monkey build", realm: 'C', tier: 'm', due: '', done: false }
  ];
}
function newState() {
  var t = todayStr();
  return {
    v: 1, ver: 2, savedAt: 0, startDate: t, settledThrough: addDays(t, -1), xp: 0, lvlAwarded: 1, realmXp: {}, streak: 0, bestStreak: 0, shields: 0,
    days: {}, chests: [], relics: {}, bosses: {}, backlog: seedBacklog(), custom: [], log: [],
    stats: { quests: 0, cleared: 0, lostChests: 0, bosses: 0, escaped: 0 }, sound: true, seq: 1,
    gold: 0, parts: {}, scrap: {}, equip: [null, null, null], inv: {}, active: {}, skips: 0, grants: {}, buys: {},
    v2Since: t, chain: { idx: 0, step: 0, unlockOn: t, done: 0 }, trophies: {}, scrip: { last: '', n: 0 },
    forge: { proj: 'A shareable promo for your tutoring', rung: 0, unlockOn: t, done: 0 }, debrief: null, debriefs: {}, proof: [], bestWeek: null, bestBody: 0, store: newStore()
  };
}
var justMigrated = false;
function migrate(s) {
  // Update 3: keep XP, level, streak, history. Old unlocked relics become 1 part each under the new part system.
  var old = s.relics || {};
  s.oldRelics = JSON.parse(JSON.stringify(old));
  s.parts = {};
  Object.keys(old).forEach(function (id) { if (RBY[id]) s.parts[id] = 1; });
  s.relics = {};
  s.gold = (s.gold || 0) + 100;
  s.ver = 2; s.v2Since = todayStr();
  s.log = s.log || [];
  s.log.unshift({ d: todayStr(), m: 'Update 3: Gold, relic parts, shop and loadout unlocked. Welcome bonus: +100 G' });
  justMigrated = true;
}
function hydrate(obj) {
  var needs = !obj.ver;
  var s = Object.assign(newState(), obj);
  if (needs) migrate(s);
  s.equip = (s.equip || []).slice(0, 3); while (s.equip.length < 3) s.equip.push(null);
  ['parts', 'scrap', 'inv', 'active', 'grants', 'buys'].forEach(function (k) { if (!s[k]) s[k] = {}; });
  if (!s.chain) s.chain = { idx: 0, step: 0, unlockOn: todayStr(), done: 0 };
  if (!s.home || typeof s.home !== 'object') s.home = {}; // update 42: life apps keep their data in s.home.os (js/os.js)
  // update 50: Mailbox letters, the Scroll library, and a log of Flee! wins and slips
  if (!Array.isArray(s.mail)) s.mail = [];
  if (!s.quotes || !Array.isArray(s.quotes.seen)) s.quotes = { seen: [], fav: [] }; if (!Array.isArray(s.quotes.fav)) s.quotes.fav = [];
  if (!Array.isArray(s.fleeLog)) s.fleeLog = [];
  if (!Array.isArray(s.stones)) s.stones = []; // update 58: Ebenezer Stones, what went well today (Check-in)
  if (!Array.isArray(s.prayers)) s.prayers = []; // update 56: the Prayer List (people and what they are going through)
  if (!s.trophies) s.trophies = {};
  if (!s.scrip) s.scrip = { last: '', n: 0 };
  if (!s.relicOwn) s.relicOwn = {};
  // update 55: Study log, topic levels, spaced review, and Bezalel's Bench (KiCad ladder)
  if (!s.learn || typeof s.learn !== 'object') s.learn = {};
  ['tx', 'ca', 'pa', 'ra'].forEach(function (k) { if (!s.learn[k] || typeof s.learn[k] !== 'object' || Array.isArray(s.learn[k])) s.learn[k] = {}; });
  ['rev', 'out'].forEach(function (k) { if (!Array.isArray(s.learn[k])) s.learn[k] = []; });
  if (!s.bench || typeof s.bench !== 'object') s.bench = {}; if (!s.bench.st) s.bench.st = {}; if (!s.bench.done) s.bench.done = {};
  if (!s.relicBp) s.relicBp = {};
  if (s.relicPin === undefined) s.relicPin = null; // update 65: Tracked Relic
  if (s.stats && !s.stats.focusMin) s.stats.focusMin = 0; // update 65: Focus Battle minutes
  if (!s.wbpMig) { // update 63: Commons need a Blueprint now. Keep every weapon you own, and the blueprint of any you started forging.
    if (s.weapons && s.weapons.own) {
      try { if (!localStorage.getItem(LS + '-pre63')) localStorage.setItem(LS + '-pre63', JSON.stringify(obj)); } catch (e) {}
      if (!s.weapons.bp) s.weapons.bp = {};
      WEAPONS.forEach(function (w) { if (w.tier === 'common' && (s.weapons.own[w.id] || (s.weapons.parts && s.weapons.parts[w.id]))) s.weapons.bp[w.id] = 1; });
    }
    s.wbpMig = 1;
  }
  if (!s.xpMig) { // update 31: steeper curves, same levels. Top up XP so every level and bar stays where it was.
    var L0 = 1, r0 = s.xp || 0; while (r0 >= needOld(L0) && L0 < LV_CAP) { r0 -= needOld(L0); L0++; }
    var nx = 0; for (var l = 1; l < L0; l++) nx += need(l); s.xp = Math.max(s.xp || 0, nx + Math.round(r0 / needOld(L0) * need(L0)));
    Object.keys(s.realmXp || {}).forEach(function (k) { var x = s.realmXp[k] || 0, cl = Math.floor(x / 150) + 1, ci = x % 150, cx = 0; for (var j = 1; j < cl; j++) cx += cNeed(j); s.realmXp[k] = Math.max(x, cx + Math.round(ci / 150 * cNeed(cl))); });
    s.xpMig = 1;
  }
  if (s.gems == null) s.gems = 0;
  if (!s.ecoMig) { RELICS.forEach(function (r) { if (OLD_NEED[r.rarity] && (s.parts[r.id] || 0) >= OLD_NEED[r.rarity]) s.relicOwn[r.id] = 1; }); s.ecoMig = 1; }
  if (s.backlog && s.backlog.length) {
    s.custom = s.custom || [];
    s.backlog.forEach(function (it) { if (!it.done) s.custom.push({ id: it.id, realm: it.realm, tier: it.tier === 'x' && !it.due ? 'h' : it.tier, text: it.title, mins: 15, why: '', pool: true, due: it.due || '' }); });
    s.backlog = [];
  }
  if (!s.forge) s.forge = { proj: 'A shareable promo for your tutoring', rung: 0, unlockOn: todayStr(), done: 0 };
  if (!s.debriefs) s.debriefs = {};
  if (!s.proof) s.proof = [];
  if (!s.store) s.store = newStore();
  if (s.bestWeek == null) { var wk = {}; Object.keys(s.days || {}).forEach(function (k) { if (s.days[k].cleared) { var m = mondayOf(k); wk[m] = (wk[m] || 0) + 1; } }); s.bestWeek = Object.keys(wk).reduce(function (a, k) { return Math.max(a, wk[k]); }, 0); }
  return s;
}
var S;
try { var raw = localStorage.getItem(LS); S = raw ? hydrate(JSON.parse(raw)) : newState(); } catch (e) { S = newState(); }
// update 22: one untouched copy of the save from before this update, just in case
try { if (raw && !localStorage.getItem(LS + '-pre22')) localStorage.setItem(LS + '-pre22', raw); } catch (e) {}
// update 54: and one from before the new two-device merge, in case anything ever needs rolling back
try { if (raw && !localStorage.getItem(LS + '-pre54')) localStorage.setItem(LS + '-pre54', raw); } catch (e) {}

/* ---------- persistence ---------- */
var remote = null, saveTimer = null, saving = false, dirty = false, syncState = 'local', editGen = 0, retryTimer = null;
/* Which copy is "newer" when this device has never synced before (update 54 merges both copies; see js/sync.js):
   a newer deliberate reset first, then more XP, then the newer save. */
function remoteWins(r, l) {
  if (!r || r.v !== 1) return false;
  var rr = r.resetAt || 0, lr = l.resetAt || 0;
  if (rr !== lr) return rr > lr;
  if ((r.xp || 0) !== (l.xp || 0)) return (r.xp || 0) > (l.xp || 0);
  // update 30: same XP. If another device saved since this one last synced, its save wins: a device waking up
  // with an old copy (chest still closed, idle clock hours behind) must not overwrite newer play just because it saved last.
  if (syncBase && (r.savedAt || 0) > syncBase) return true;
  if (syncBase && (r.savedAt || 0) <= syncBase) return false;
  return (r.savedAt || 0) > (l.savedAt || 0);
}
var syncBase = 0; try { syncBase = +localStorage.getItem(LS + '-base') || 0; } catch (e) {}
function setBase(t) { syncBase = t || 0; try { localStorage.setItem(LS + '-base', String(syncBase)); } catch (e) {} }
/* update 54: this device keeps a copy of the last save it shared with the cloud (the "base"), so when the PC and the iPad
   both changed things, js/sync.js can keep BOTH sets of changes instead of throwing one device's away. */
var LSY = LS + '-synced', LSP = LS + '-sending';
function readJ(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
function setSynced(o) { try { localStorage.setItem(LSY, JSON.stringify(o)); } catch (e) {} setBase(o && o.savedAt); }
function clean(o) { var c = Object.assign({}, o); delete c.savedAt; delete c.wid; delete c.rev; delete c.hist; return c; }
function sameSave(a, b) { return WQ_SYNC.same(clean(a), clean(b)); }
// a name for this device, so the cloud copy says who wrote it, and so only one device's Knight fights at a time
var DEV = (function () { try { var d = localStorage.getItem(LS + '-dev'); if (!d) { d = Math.random().toString(36).slice(2, 10); localStorage.setItem(LS + '-dev', d); } return d; } catch (e) { return 'dev'; } })();
// update 60: each open page signs its cloud writes with its own name (two tabs on one iPad are two writers)
var WRITER = DEV + '.' + Math.random().toString(36).slice(2, 6);
/* update 64 (Wave's 281,369 G on Dec 15, with the PC off): TWO copies of the game were open on the iPad at once (two Safari
   tabs or windows). They share one save on the device and one "last synced" copy, and both ran the idle fight. Each copy kept
   merging the other's saves against a "last synced" copy the other one had just rewritten, so the same kills and Gold were
   counted again on every round trip (531,446 locusts, 276,349 G of "loose change" in idle.gf). Now only ONE copy per device
   may play and save: the one opened or looked at last. Any other copy goes to sleep behind a cover and saves nothing,
   and when you look at it again it reloads the save first, so nothing is ever counted twice. */
var LSLIVE = LS + '-live', asleep = false;
function liveOwner() { try { return localStorage.getItem(LSLIVE) || ''; } catch (e) { return ''; } }
function claimLive() { try { localStorage.setItem(LSLIVE, WRITER); } catch (e) {} }
function isLive() {
  if (asleep) return false;
  var o = liveOwner();
  if (o && o !== WRITER) { goAsleep(); return false; }
  return true;
}
function goAsleep() {
  if (asleep) return; asleep = true;
  clearTimeout(saveTimer); clearTimeout(retryTimer); dirty = false; queuedRemote = null;
  if (unlisten) { try { if (typeof unlisten === 'function') unlisten(); } catch (e) {} unlisten = null; }
  remote = null; attachArgs = null; bestRef = null;
  try { musicStop(); } catch (e) {}
  var c = document.getElementById('asleep');
  if (!c) {
    c = document.createElement('div'); c.id = 'asleep';
    c.setAttribute('style', 'position:fixed;inset:0;z-index:9999;background:rgba(10,14,26,.94);display:flex;align-items:center;justify-content:center;padding:24px;text-align:center');
    c.innerHTML = '<div style="max-width:420px"><h2 style="font-family:\'Press Start 2P\',monospace;font-size:14px;line-height:1.6;color:#ffd36b">The Knight is in another tent</h2>' +
      '<p style="margin:14px 0 18px;color:#c9d3ea;font-size:15px">Wave\'s Quest is open in another tab or window on this device. Only one copy can play at a time, so your Gold is never counted twice.</p>' +
      '<button class="btn" id="playHere">Play here</button></div>';
    document.body.appendChild(c);
    c.querySelector('#playHere').addEventListener('click', function () { claimLive(); location.reload(); });
  }
}
claimLive(); // the copy you just opened is the one that plays
window.addEventListener('storage', function (e) { if (e.key === LSLIVE && e.newValue && e.newValue !== WRITER) goAsleep(); });
/* the cloud copy r, merged with this device's copy (local defaults to S) */
function combine(r, local) {
  local = local || JSON.parse(JSON.stringify(S));
  var base = readJ(LSY), pend = readJ(LSP);
  // a save this device sent that landed in the cloud after we stopped waiting (app closed, slow network).
  // update 57: the base is what this device SENT, not the merged copy it wrote: that copy also held the other device's
  // changes, which this device never got on screen, so using it as the base made them look "removed" here (a lost Reed).
  if (pend) {
    var landed = pend.sent && (r.wid === pend.wid || (r.hist || []).indexOf(pend.wid) >= 0);
    if (landed) { base = pend.sent; setSynced(pend.sent); }
    if (landed || !pend.sent || (r.rev || 0) >= (pend.rev || 0)) { try { localStorage.removeItem(LSP); } catch (e) {} } // landed, or never will
  }
  if (base && (base.resetAt || 0) !== (r.resetAt || 0)) base = null;
  /* update 60 (Wave's 177 million Gold and level 200): if every cloud write since our base came from THIS page, the cloud
     holds nothing this page doesn't already have. Merging it anyway added this page's own new Gold, XP and kills a second
     time (base + mine + the same again), and each save-and-echo round doubled them. So we keep our own copy as it is. */
  if (base && base.wid && r.wid && (r.resetAt || 0) === (local.resetAt || 0)) {
    var h = r.hist || [], at = h.indexOf(base.wid);
    // update 64: since only one copy per device can play now, every page this device opened before counts as "us" too
    // (iPadOS reloads a page it closed in the background; the old page's saves are already in this device's save)
    if (r.wid === base.wid || (at >= 0 && h.slice(at + 1).every(function (w) { return String(w).indexOf(DEV + '.') === 0; }))) return JSON.parse(JSON.stringify(local));
  }
  // a brand-new device with no progress simply takes the cloud save
  if (!((local.xp || 0) > 0) && (local.resetAt || 0) <= (r.resetAt || 0)) return JSON.parse(JSON.stringify(r));
  var alarms = [], out = WQ_SYNC.merge(base, local, r, base ? { alarms: alarms } : { prefer: remoteWins(r, local) ? 'r' : 'l', alarms: alarms });
  return noteAlarms(out, alarms);
}
/* update 64: if the sync safety net ever has to step in, the save keeps a short note of it (last 10), so a future bug
   can be found from a save code instead of guessed at. */
function noteAlarms(out, alarms) {
  if (!alarms.length) return out;
  out.syncAlarm = alarms.map(function (x) { return { t: Date.now(), dev: WRITER, k: x.k, b: x.b, l: x.l, r: x.r, v: x.v }; }).concat(out.syncAlarm || []).slice(0, 10);
  return out;
}
/* update 57: one-time repair of the Gold the sync bug multiplied (Wave's iPad showed 23,297,970 G at level 5).
   Only for a save that is still early (below level 20) and holds over a million Gold, which no real play there can earn.
   A copy of the save from before goes to localStorage first. resetAt makes this fixed copy win on every device
   (the same way loading a backup does), so the other device can't add its old millions back in. */
function repairGold() {
  if (!S || S.goldFix || !(S.gold > 1e6) || levelInfo(S.xp).level >= 20) return false;
  try { localStorage.setItem(LS + '-pre57', JSON.stringify(S)); } catch (e) {}
  var was = S.gold;
  S.gold = 5000; S.goldFix = 1; S.resetAt = Date.now();
  if (!S.weapons.own.w15) S.weapons.own.w15 = 1; // and the Measuring Reed the bug took comes back
  log('Sync repair: Gold set from ' + was + ' to 5000 G (a sync bug had multiplied it)');
  sendMail('goldfix57', 'The Gold flood is over', 'A sync bug between your PC and iPad counted Gold twice every time a device woke up, so it grew to ' + was + ' G. ' +
    'It is fixed now. Your Gold was set to 5,000 G (about what you had before it ran away), and Ezekiel’s Measuring Reed is back in your Armory. ' +
    'Nothing else was touched: your XP, quests, levels and gear are as they were. "A false balance is an abomination to the LORD, but a just weight is his delight." (Proverbs 11:1)');
  persist();
  return true;
}
/* update 60: one-time repair of the sync flood of Dec 14 (Wave: 177,540,702 G, level 200, 3.9 million Silver).
   The game only ever gave out level 5 (lvlAwarded): every level past that came from the merge counting the same
   progress again and again, never from quests. A save whose XP is more than 10 levels past the levels the game handed
   out can only come from that, so the copied numbers are put back. A backup of the save from before goes to localStorage
   first, and resetAt makes this fixed copy win on every device (like loading a backup). */
function floodHit() { return !!S && !S.floodFix && typeof S.lvlAwarded === 'number' && levelInfo(S.xp).level > S.lvlAwarded + 10; }
function repairFlood() {
  if (!floodHit()) return false;
  try { localStorage.setItem(LS + '-pre60', JSON.stringify(S)); } catch (e) {}
  var was = { g: S.gold, lv: levelInfo(S.xp).level, s: S.idle && S.idle.silver };
  var R = S.realmXp || {}, k, sum = 0;
  for (k in R) { if (R[k] > 1e5) R[k] = 0; sum += R[k] || 0; }
  var floor = 0; for (var l = 1; l < S.lvlAwarded; l++) floor += need(l);
  S.xp = Math.max(sum, floor); if (levelInfo(S.xp).level > S.lvlAwarded) S.xp = floor;
  if (S.gold > 1e6) S.gold = 5000;
  if (S.idle) {
    if (S.idle.silver > 1e5) S.idle.silver = 50;
    var kc = S.idle.kc || {}, kills = 0; for (k in kc) { if (kc[k] > 1e5) kc[k] = 0; kills += kc[k]; }
    if (S.idle.tot) { if (S.idle.tot.kills > 1e5) S.idle.tot.kills = kills; if (S.idle.tot.gold > 1e6) S.idle.tot.gold = 0; }
  }
  var L = levelInfo(S.xp).level;
  S.mail = (S.mail || []).filter(function (m) { var n = /^lv:(\d+)$/.exec(m.id); return !n || +n[1] <= L; });
  S.floodFix = 1; S.goldFix = 1; S.resetAt = Date.now();
  log('Sync repair: level ' + was.lv + ' back to ' + L + ', ' + was.g + ' G back to ' + S.gold + ' G (a sync bug had copied them)');
  sendMail('flood60', 'The great flood is over', 'A sync bug counted the same progress again and again on the night of Dec 14, so you jumped to level ' + was.lv + ' with ' + was.g + ' G and ' + was.s + ' Silver. ' +
    'It is fixed now. Your level is back to ' + L + ', Gold to ' + S.gold + ' G and Silver to ' + ((S.idle && S.idle.silver) || 0) + '. Quests, chests, gear and everything else are untouched, and a copy of the save from before is kept on this device. ' +
    '"Better is a little with righteousness than great revenues without right." (Proverbs 16:8)');
  persist();
  return true;
}
/* update 64: one-time repair of the Dec 15 flood (two copies of the game open on the iPad, see claimLive). Its fingerprint
   can't come from play: idle.gf is the Knight's loose change, always below 1 G between kills, but the flood had piled
   276,349 G into it, and the kill counts were doubled ~19 times (531,446 locusts on stage 1). A copy of the save from before
   goes to localStorage (-pre64) first; resetAt makes the fixed copy win on every device, like loading a backup. */
function floodHit64() {
  var I = S && S.idle; if (!I || S.fix64) return false;
  var kc = I.kc || {}, big = Object.keys(kc).some(function (k) { return kc[k] > 1e5; });
  return I.gf > 50 || (big && levelInfo(S.xp).level < 30);
}
function repair64() {
  if (!floodHit64()) return false;
  try { localStorage.setItem(LS + '-pre64', JSON.stringify(S)); } catch (e) {}
  var I = S.idle, was = S.gold, k, kills = 0, L = levelInfo(S.xp).level;
  I.gf = Math.max(0, (I.gf || 0) % 1);
  if (S.gold > 5e4 && L < 20) S.gold = 5000;
  var kc = I.kc || {}; for (k in kc) { if (kc[k] > 1e5) kc[k] = 0; kills += kc[k]; }
  if (I.tot) { if (I.tot.kills > 1e5) I.tot.kills = kills; if (I.tot.gold > S.gold) I.tot.gold = S.gold; }
  if (I.silver > 1e5) I.silver = 50;
  S.fix64 = 1; S.goldFix = 1; S.resetAt = Date.now();
  log('Sync repair: ' + was + ' G back to ' + S.gold + ' G (two copies of the game were open on one device)');
  sendMail('fix64', 'The hidden twin is found', 'You were right, something was hidden. The game was open TWICE on your iPad (two tabs or windows of the same page). ' +
    'Both copies fought, saved and counted each other\'s kills and Gold again and again, so it grew to ' + was + ' G even though the away popup only paid +21 G. ' +
    'Now only one copy can play at a time: the other one goes to sleep and saves nothing. Your Gold is back to ' + S.gold + ' G and the doubled kill counts are cleared. ' +
    'Quests, level, gear, Study and everything else are untouched, and a copy of the save from before is kept on this device. ' +
    '"A double-minded man is unstable in all his ways." (James 1:8)');
  persist();
  return true;
}
function runRepairs() { repairGold(); repairFlood(); repair64(); }
/* put a merged save on screen (only if it differs from what is there) */
function takeMerged(m, quiet) {
  if (WQ_SYNC.same(m, S)) return false;
  var was = S;
  S = hydrate(m); undoSnap = null; // an Undo from before the sync would also undo the other device's progress
  runRepairs();
  try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {}
  render();
  if (!quiet) syncNote(was, S);
  return true;
}
/* update 58 (Wave: "it keeps saying synced from other device"): the idle Knight on the other device saves every few seconds,
   and each save used to pop that notice. Now it only speaks when something you'd care about came over (a quest, a chest,
   a level, an upgrade, a prayer), says what it was, and waits at least 3 minutes before speaking again. */
var syncNoteAt = 0, syncNoteBits = {};
function syncNote(a, b) {
  try {
    var t = todayStr(), da = (a.days[t] || { done: [] }).done.length, db = (b.days[t] || { done: [] }).done.length, bits = syncNoteBits;
    var ids = {}; (a.chests || []).forEach(function (c) { ids[c.id] = 1; });
    var newCh = (b.chests || []).filter(function (c) { return !ids[c.id]; });
    var lv = function (x) { var n = 0, w = (x.weapons && x.weapons.own) || {}, ar = (x.armor && x.armor.own) || {}, k; for (k in w) n += w[k]; for (k in ar) n += ar[k]; for (k in (x.skills || {})) n += x.skills[k]; return n; };
    if (db > da) bits.q = (bits.q || 0) + db - da;
    if (newCh.length) { bits.c = (bits.c || []).concat(newCh.map(chestLabel)); }
    if (levelInfo(b.xp).level > levelInfo(a.xp).level) bits.lv = levelInfo(b.xp).level;
    if (lv(b) > lv(a)) bits.up = (bits.up || 0) + lv(b) - lv(a);
    if ((b.prayers || []).length > (a.prayers || []).length) bits.p = (bits.p || 0) + (b.prayers.length - a.prayers.length);
    var parts = [];
    if (bits.q) parts.push(bits.q + ' quest' + (bits.q > 1 ? 's' : ''));
    if (bits.c) parts.push(bits.c.length === 1 ? 'a ' + bits.c[0] : bits.c.length + ' chests');
    if (bits.lv) parts.push('level ' + bits.lv);
    if (bits.up) parts.push(bits.up + ' upgrade' + (bits.up > 1 ? 's' : ''));
    if (bits.p) parts.push(bits.p + ' prayer request' + (bits.p > 1 ? 's' : ''));
    if (!parts.length || Date.now() - syncNoteAt < 180000) return;
    syncNoteAt = Date.now(); syncNoteBits = {};
    toast('From your other device: ' + parts.join(', ') + '.', false);
  } catch (e) {}
}
/* hold idle catch-up until the cloud copy has arrived, so a waking device doesn't count hours you spent on another one */
var cloudWait = 0;
function holdForCloud(ms) { cloudWait = performance.now() + ms; }
function cloudHeld() { return cloudWait && performance.now() < cloudWait; }
function releaseCloud() { var was = cloudHeld(); cloudWait = 0; if (!document.hidden) claimKnight(); if (was) { settle(); render(); catchUp(); } }
var LSB = LS + '-best', bestRemote = null, bestRef = null;
function readBest() { try { return JSON.parse(localStorage.getItem(LSB) || 'null'); } catch (e) { return null; } }
function keepBest() {
  var b = readBest();
  if (!b || (S.resetAt || 0) > (b.resetAt || 0) || (S.xp || 0) >= (b.xp || 0)) {
    try { localStorage.setItem(LSB, JSON.stringify(S)); } catch (e) {}
    if (bestRef && (!bestRemote || (S.resetAt || 0) > (bestRemote.resetAt || 0) || (S.xp || 0) > (bestRemote.xp || 0))) { bestRemote = JSON.parse(JSON.stringify(S)); bestRef.set(bestRemote).catch(function () {}); }
  }
}
function persist() {
  if (!isLive()) return;
  S.savedAt = Date.now(); editGen++;
  try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {}
  keepBest();
  if (remote) { dirty = true; clearTimeout(saveTimer); saveTimer = setTimeout(flush, 700); }
}
function retryLater(ms) { clearTimeout(retryTimer); retryTimer = setTimeout(function () { if (dirty) flush(); }, ms || 8000); }
/* send this device's progress to the cloud: read the cloud copy, merge, write, all in one go (a transaction on Firebase),
   so a write never lands on top of changes it hasn't seen. If the cloud can't be read, nothing is written: we try again later. */
function flush() {
  if (saving || !dirty || !remote || !isLive()) return;
  if (spinning) { setTimeout(flush, 1200); return; }
  saving = true; dirty = false;
  var sent = JSON.parse(JSON.stringify(S)), gen = editGen;
  function build(r) {
    var out = r ? combine(r, JSON.parse(JSON.stringify(sent))) : JSON.parse(JSON.stringify(sent));
    out.savedAt = Date.now(); out.wid = WRITER + ':' + out.savedAt;
    // update 57: every cloud write gets the next number (rev) and remembers the last 30 writers (hist),
    // so an old copy can be spotted and a device can tell whether its last save landed after it was closed
    out.rev = ((r && r.rev) || 0) + 1; out.hist = ((r && r.hist) || []).concat(out.wid).slice(-30);
    var sentBase = JSON.parse(JSON.stringify(sent)); delete sentBase.wid;
    try { localStorage.setItem(LSP, JSON.stringify({ wid: out.wid, rev: out.rev, sent: sentBase })); } catch (e) {}
    return out;
  }
  var job = remote.update ? withTimeout(remote.update(build), 15000) : withTimeout(remote.get(), 8000).then(function (snap) {
    if (!snap) return null; // could not read the cloud: never write blind
    var out = build(snap.exists ? snap.data() : null);
    return withTimeout(remote.set(out), 10000).then(function (ok) { return ok === null ? null : out; });
  });
  job.then(function (out) {
    if (!out) throw new Error('no answer');
    setSynced(out); try { localStorage.removeItem(LSP); } catch (e) {}
    syncState = 'cloud';
    // the cloud had changes from the other device: fold them into what is on screen, keeping anything done while we were saving
    if (!sameSave(out, sent)) { var al = []; takeMerged(noteAlarms(WQ_SYNC.merge(sent, JSON.parse(JSON.stringify(S)), out, { prefer: 'l', alarms: al }), al), false); }
    if (editGen !== gen) dirty = true;
  }).catch(function () { syncState = 'local'; dirty = true; retryLater(); }).then(function () {
    saving = false; paintSync();
    // a cloud copy that arrived while we were saving waits until now (update 57), so it is never counted twice
    var q = queuedRemote; queuedRemote = null; if (q) adoptRemote(q.r, q.quiet, q.first);
    if (dirty && syncState === 'cloud' && !saving) flush();
  });
}
window.addEventListener('online', function () { if (!remote) retryAttach(); else if (dirty) flush(); else pullRemote(); });
function paintSync() { var el = $('#sync'); if (el) el.textContent = syncState === 'cloud' ? 'Progress saved to your account' : 'Progress saved on this device'; }
function withTimeout(p, ms) { return Promise.race([p, new Promise(function (r) { setTimeout(function () { r(null); }, ms); })]); }
function connect() {
  if (window.claude && window.claude.use) return connectClaude();
  if (window.WQ_CLOUD && WQ_CLOUD.enabled()) connectFirebase();
}
function connectClaude() {
  var uid = null;
  withTimeout(window.claude.use('user'), 10000).then(function (u) { return u && u.id ? u.id() : null; }).then(function (id) {
    uid = id; return id ? withTimeout(window.claude.use('db'), 10000) : null;
  }).then(function (db) {
    if (!db || !uid) return;
    return attachCloud(db.collection('data/users/' + uid).doc('save'), db.collection('data/users/' + uid).doc('best'));
  }).catch(function () {}).then(releaseCloud);
}
/* update 21: Firebase cloud save for the GitHub version (js/cloud.js). Same rules as the Claude db:
   read first, more progress wins, best-save backup kept in the cloud too. */
var cloudUser = null, cloudMsg = '';
function connectFirebase() {
  WQ_CLOUD.onUser(function (u) {
    cloudUser = u ? { name: u.displayName || u.email || 'you', email: u.email || '' } : null;
    if (u) {
      // one-time safety copy of this device's save, taken the first time it meets the cloud
      try { if (S.savedAt && !localStorage.getItem(LS + '-precloud')) localStorage.setItem(LS + '-precloud', JSON.stringify(S)); } catch (e) {}
      attachCloud(WQ_CLOUD.ref('save'), WQ_CLOUD.ref('best')).then(releaseCloud);
    } else { detachCloud(); releaseCloud(); }
    if (tab === 'settings') render(); else paintSync();
  });
  WQ_CLOUD.boot().then(function (ok) { if (!ok) { cloudMsg = 'Cloud save could not load. Your progress is still safe on this device.'; if (tab === 'settings') render(); } });
}
function detachCloud() {
  if (unlisten) { try { if (typeof unlisten === 'function') unlisten(); } catch (e) {} unlisten = null; }
  remote = null; bestRef = null; bestRemote = null; syncState = 'local'; attachArgs = null;
}
var attachArgs = null;
function retryAttach() { if (!remote && attachArgs) attachCloud(attachArgs[0], attachArgs[1]); }
function attachCloud(ref, best) {
  if (!isLive()) return Promise.resolve();
  attachArgs = [ref, best]; bestRef = best;
  withTimeout(bestRef.get(), 10000).then(function (bs) { if (bs && bs.exists) { bestRemote = bs.data(); render(); } }).catch(function () {});
  return withTimeout(ref.get(), 10000).then(function (snap) {
    if (remote === ref) return; // another try already connected
    if (!snap) { setTimeout(retryAttach, 15000); return; } // cloud slow or offline: try again soon (or as soon as the network is back)
    attachArgs = null; remote = ref;
    var r = snap.exists ? snap.data() : null;
    if (r) { var needsMig = !r.ver; if (adoptRemote(r, true, true)) { if (needsMig) persist(); welcome(); } }
    else if (S.savedAt) { dirty = true; flush(); }
    syncState = 'cloud'; paintSync();
    runRepairs();
    listen(); releaseCloud();
  }).catch(function () {});
}
function cloudPanel() {
  if (window.claude && window.claude.use) return '';
  var body;
  if (!window.WQ_CLOUD || !WQ_CLOUD.enabled()) body = '<p class="sub" style="font-size:13px;margin-top:6px">Not set up yet. Progress saves on this device only. Paste your Firebase config into <code>js/cloud.js</code> to turn on cloud save (see <code>docs/cloud-save.md</code>).</p>';
  else if (cloudUser) body = '<p class="sub" style="font-size:13px;margin-top:6px">Signed in as <b style="color:var(--ink)">' + esc(cloudUser.name) + '</b>. ' + (syncState === 'cloud' ? 'Your save is in the cloud and follows you to every device you sign in on.' : 'Connecting…') + '</p>' +
    '<div class="wacts" style="margin-top:10px"><button class="btn ghost small" data-act="cloudout">Sign out</button></div>';
  else body = '<p class="sub" style="font-size:13px;margin-top:6px">Sign in with Google to keep your save in the cloud. If a device has less progress than the cloud, the cloud wins. More progress always wins, so a fresh phone can never wipe your Knight.</p>' +
    '<div class="wacts" style="margin-top:10px"><button class="btn small" data-act="cloudin">Sign in with Google</button></div>';
  return '<section class="panel" id="cloud"><div class="sec-head"><h2>☁ Cloud save</h2><span class="sub">' + (cloudUser && syncState === 'cloud' ? 'On' : 'Off') + '</span></div>' + body +
    (cloudMsg ? '<p class="sub" style="font-size:12px;color:var(--muted);margin-top:6px">' + esc(cloudMsg) + '</p>' : '') + '</section>';
}

// Live sync between devices (update 54): merge in whatever another device wrote, keeping this device's changes too.
var unlisten = null, queuedRemote = null;
/* update 57 (Wave's 23 million Gold): a cloud copy that arrives WHILE this device is saving must wait. The save already
   reads the cloud and folds it in; taking the same copy in on screen at the same moment counted the other device's
   Gold (and Reed upgrades) twice. It happened on every wake-up (the Knight moving over + the cloud download), so it doubled. */
function adoptRemote(r, quiet, first) {
  if (!r || r.v !== 1 || !isLive()) return false;
  if (saving) { if (!queuedRemote || (r.rev || 0) >= (queuedRemote.r.rev || 0)) queuedRemote = { r: r, quiet: quiet, first: first }; return false; }
  var base = readJ(LSY);
  if (!first && base && r.wid && r.wid === base.wid) return false; // already have it (or it is our own save coming back)
  if (base && r.rev != null && base.rev != null && r.rev < base.rev) return false; // an older copy than the one we already merged: ignore it
  if (spinning) { setTimeout(function () { adoptRemote(r, quiet, first); }, 1200); return false; }
  var m = combine(r);
  setSynced(r);
  var changed = takeMerged(m, quiet);
  if (changed && !quiet) settle();
  // this device had changes the cloud doesn't have yet: send the merged save back
  if (!sameSave(m, r)) { dirty = true; clearTimeout(saveTimer); saveTimer = setTimeout(flush, 300); }
  return changed;
}
function listen() {
  if (!remote || unlisten) return;
  try {
    unlisten = remote.onSnapshot(function (snap) { if (snap && snap.exists) adoptRemote(snap.data()); }, function () { unlisten = null; });
  } catch (e) { unlisten = null; }
}
function pullRemote(done) {
  if (!remote) { if (done) done(); return; }
  withTimeout(remote.get(), 8000).then(function (snap) { if (snap && snap.exists) adoptRemote(snap.data()); if (!unlisten) listen(); }).catch(function () {}).then(function () { if (done) done(); });
}

/* ---------- relic, buff and gold helpers ---------- */
function isComplete(id) { var r = RBY[id]; if (!r) return false; if (RGATE[r.rarity]) return !!(S.relicOwn && S.relicOwn[id]); return (S.parts[id] || 0) >= RAR[r.rarity].need; }
function partsFull(id) { var r = RBY[id]; return !!r && (S.parts[id] || 0) >= RAR[r.rarity].need; }
function tierOpen(rar) { var g = RGATE[rar]; if (!g) return true; var why = gateWhy(rar); return !why.length; }
function gateWhy(rar) {
  var g = RGATE[rar], out = []; if (!g) return out; var L = levelInfo(S.xp).level;
  if (L < g.lv) out.push('Reach level ' + g.lv + ' (you are ' + L + ')');
  if (g.below) { var bl = RELICS.filter(function (r) { return r.rarity === g.below; }), own = bl.filter(function (r) { return isComplete(r.id); }).length; if (own < bl.length) out.push('Own all ' + bl.length + ' ' + RAR[g.below].label + ' relics (' + own + '/' + bl.length + ')'); }
  return out;
}
/* update 30: relic blueprints. Every relic you don't own yet also needs its Blueprint. Update 59: a chest holds a Blueprint
   0.8% (wooden) to 5% (boss) of the time, see CHEST_DROP, with a drought guard (BP_PITY). */
function hasRbp(id) { return !!(S.relicBp && S.relicBp[id]); }
function dropRelicBp(rar) {
  if (!S.relicBp) S.relicBp = {};
  var pool = RELICS.filter(function (r) { return r.rarity === rar && RGATE[r.rarity] && !isComplete(r.id) && !hasRbp(r.id); });
  if (!pool.length) return null;
  var pin = pinned(), r = pin && pool.indexOf(pin) >= 0 && Math.random() < PIN_BP ? pin : rand(pool); S.relicBp[r.id] = 1; log('BLUEPRINT FOUND: ' + r.name); return r;
}
function buyRelic(id) {
  var r = RBY[id], g = r && RGATE[r.rarity]; if (!g || isComplete(id)) return;
  if (!partsFull(id)) { toast('Fill all ' + RAR[r.rarity].need + ' parts first.'); return; }
  if (!hasRbp(id)) { toast('You still need the Blueprint for this relic.'); return; }
  var why = gateWhy(r.rarity); if (why.length) { toast(why[0] + '.'); return; }
  if (S.gold < g.g) { toast('You need ' + g.g.toLocaleString() + ' G to break these chains.'); return; }
  undoSnap = JSON.stringify(S); S.gold -= g.g; S.relicOwn[id] = 1; log('Broke the chains on ' + r.name + ' for ' + g.g + ' G');
  persist(); render(); showText('CHAINS BROKEN!', r.name + ' is yours. Equip it from the Armory or a relic slot.'); beep(3);
}
var RES_TYPES = ['resPoison', 'resFire', 'resFrost', 'resSteal'], RES_VAL = { common: 0.05, rare: 0.08, epic: 0.1, legend: 0.12, mystical: 0.15, unob: 0.2, trophy: 0.15 };
function relicResist(r) { if (!r || r.rarity === 'armor') return null; return [RES_TYPES[RELICS.indexOf(r) % 4], null, RES_VAL[r.rarity] || 0.05]; }
function buffs() {
  var b = { xpAll: 0, xpR: {}, goldAll: 0, goldR: {}, parts: 0, luck: 0, rerolls: 0, treat: 0, skip: 0, disc: 0, resPoison: 0, resFire: 0, resFrost: 0, resSteal: 0, dmgRed: 0, eliteDmg: 0, idleSpd: 0, maxHp: 0 };
  b.idleGold = 0; b.partDrop = 0; b.silverDrop = 0; b.idleDmg = 0; b.resAll = 0;
  var addFx = function (e) { if (e[0] === 'xpR') b.xpR[e[1]] = (b.xpR[e[1]] || 0) + e[2]; else if (e[0] === 'goldR') b.goldR[e[1]] = (b.goldR[e[1]] || 0) + e[2]; else b[e[0]] = (b[e[0]] || 0) + e[2]; };
  if (S.armor) {
    ensureArmor();
    ASLOTS.forEach(function (sl) { var id = S.armor.eq[sl]; if (id && S.armor.own[id]) armorFx(id).forEach(addFx); });
    var sc = setCounts(); Object.keys(sc).forEach(function (k) { if (k === 'aog') { if (sc[k] >= 2) ASETS.aog.b2.forEach(addFx); if (sc[k] >= 4) ASETS.aog.b4.forEach(addFx); return; } var cb = COMBOS[k]; if (!cb) return; if (sc[k] >= 3) cb.n3.forEach(addFx); if (sc[k] >= 5) cb.n5.forEach(addFx); });
  }
  b.crit = 0; b.regen = 0;
  if (S.weapons && WBY[S.weapons.eq]) {
    var sc2 = setCounts(), cl = WBY[S.weapons.eq].el, fm = (sc2[cl] || 0) >= 3 ? 2 : 1;
    if (cl === 'F') b.eliteDmg += 0.5 * fm; if (cl === 'B') b.dmgRed += fm === 2 ? 0.4 : 0.25; if (cl === 'M') b.crit += 0.15 * fm;
    if (cl === 'C') b.idleSpd += 0.2 * fm; if (cl === 'K') b.regen += 0.02 * fm; if (cl === 'T') b.idleGold += 0.3 * fm;
  }
  try { masteryFx().forEach(addFx); } catch (e) {}
  if (S.jubilee) { b.xpAll += 0.1 * S.jubilee; b.goldAll += 0.1 * S.jubilee; }
  b.resPoison += b.resAll; b.resFire += b.resAll; b.resFrost += b.resAll; b.resSteal += b.resAll;
  S.equip.forEach(function (id) {
    if (!id || !isComplete(id)) return;
    var rs = relicResist(RBY[id]); if (rs) b[rs[0]] += rs[2];
    RBY[id].fx.forEach(function (e) {
      if (e[0] === 'xpR') b.xpR[e[1]] = (b.xpR[e[1]] || 0) + e[2];
      else if (e[0] === 'goldR') b.goldR[e[1]] = (b.goldR[e[1]] || 0) + e[2];
      else b[e[0]] += e[2];
    });
  });
  return b;
}
function mult() { return 1 + 0.05 * Math.min(S.streak, 20); }
function qGold(q) { if (q.gold != null) return q.gold; var g = GOLD[q.tier] || 10; if (q.mins >= 60) g += 10; else if (q.mins >= 30) g += 5; return g; }
function qXp(q) { return q.xp || TIER[q.tier][1]; }
function payout(q) {
  var b = buffs();
  return {
    xp: Math.round(qXp(q) * mult() * (1 + b.xpAll + (b.xpR[q.realm] || 0))),
    gold: Math.round(qGold(q) * (1 + b.goldAll + (b.goldR[q.realm] || 0))) + flameBonus(q.id)
  };
}
/* update 14: anchor flames. 7 days in a row lights a flame (+5 G per flame, max 4). Never miss twice: one missed day is forgiven if you show up the next day. */
var ANCHOR_IDS = ['teeth', 'luke', 'gate', 'workout', 'scripture'];
var SHEET_URL = 'https://docs.google.com/spreadsheets/d/1ks80oLmoQkkZ2e_vZlXpHq5UPTYjmeufiUF-K0IXMYs/edit';
function anchorInfo(id, t) {
  t = t || todayStr();
  var n = 0, miss = 0, d = addDays(t, -1), yMiss = false, first = true;
  for (var g = 0; g < 500; g++) {
    var day = S.days[d]; if (!day) break;
    if ((day.board || []).indexOf(id) >= 0) {
      if ((day.done || []).indexOf(id) >= 0 && (day.skipped || []).indexOf(id) < 0) { n++; miss = 0; }
      else { if (first) yMiss = true; miss++; if (miss >= 2) break; }
      first = false;
    }
    d = addDays(d, -1);
  }
  var td = S.days[t], doneToday = !!(td && (td.done || []).indexOf(id) >= 0 && (td.skipped || []).indexOf(id) < 0);
  if (miss >= 2 && n === 0) yMiss = false;
  return { n: n + (doneToday ? 1 : 0), prior: n, yMiss: yMiss && !doneToday && n > 0, flames: Math.min(4, Math.floor(n / 7)) };
}
function flameBonus(id) { return ANCHOR_IDS.indexOf(id) >= 0 && S && S.days ? 5 * anchorInfo(id).flames : 0; }
function goldSvg() { return icon('coin'); }

/* ---------- game logic ---------- */
function allQuests() { return POOL.concat(S.custom.filter(function (c) { return c.pool && !c.done && !c.due; })); }
function dueCustoms(d) { return S.custom.filter(function (c) { return c.due && !c.done && d >= addDays(c.due, -2); }); }
function chainQuest() {
  var c = S.chain, ch = CHAINS[c.idx % CHAINS.length], st = Math.min(2, c.step);
  return {
    id: 'chain', realm: ch.realm, tier: 'a', chain: true,
    text: ch.name + ', day ' + (st + 1) + ' of 3: ' + ch.days[st],
    mins: ch.mins[st], xp: CHAIN_XP[st], gold: CHAIN_GOLD[st],
    why: st === 2 ? 'Clear day 3 for a guaranteed Rare or better relic part bundle.' : "Clear it to unlock tomorrow's step."
  };
}
/* ---------- update 7: forge, debrief, ghost, proof, helps ---------- */
var FORGE_RUNGS = [
  { r: 'M', tier: 'e', mins: 3, t: 'Name it: write "{p}" as one sentence, plus who it helps.', why: 'Rung 1 of 6. Tiny on purpose.' },
  { r: 'M', tier: 'e', mins: 10, t: 'Three boxes: sketch "{p}" as three boxes (hook, offer, how to start; or input, brain, output). Paper is fine.', why: 'Rung 2 of 6. Three boxes, nothing more.' },
  { r: 'M', tier: 'm', mins: 20, t: 'Research cap: 20 minutes on "{p}", timer on. When it rings, write the 3 things you learned and stop.', why: 'Rung 3 of 6. Research has a cap so it can never replace doing.' },
  { r: 'C', tier: 'h', mins: 15, t: 'Ugly v0.1: make the roughest possible version of "{p}" in 15 minutes, 0 baht. Only you see it.', why: 'Rung 4 of 6. Ugly is the assignment. Done gets paid, polish does not.', ugly: true },
  { r: 'K', tier: 's', mins: 10, t: 'Show one: show your v0.1 of "{p}" to one person you trust and ask what is confusing.', why: 'Rung 5 of 6. One honest look beats a week of guessing.' },
  { r: 'C', tier: 'h', mins: 30, t: 'v0.2: fix the one thing they pointed out in "{p}". Then it goes on your Proof Wall.', why: 'Rung 6 of 6. Finish this and the Forge drops a Rare-or-better chest.', ugly: true }
];
function forgeUnlocked(d) { return !!(S.forge && S.forge.proj) && S.forge.unlockOn <= d; }
function forgeQuest() {
  var f = S.forge, g = FORGE_RUNGS[Math.min(5, f.rung)];
  return { id: 'forge', realm: g.r, tier: g.tier, forge: true, ugly: !!g.ugly, text: g.t.replace('{p}', f.proj), mins: g.mins, why: g.why, xp: TIER[g.tier][1], gold: GOLD[g.tier] + (g.ugly ? 25 : 0) };
}
function addProof(text) { S.proof.unshift({ d: todayStr(), t: text }); S.proof = S.proof.slice(0, 80); try { bookYear(todayStr()).p++; } catch (e) {} }
function advanceForge(t) {
  var f = S.forge;
  if (f.rung === 3) addProof('Made an ugly v0.1: ' + f.proj);
  if (f.rung >= 5) {
    addProof('Shipped v0.2: ' + f.proj);
    S.chests.push({ id: 'c' + (S.seq++), kind: 'chain', tier: 'chain', date: t });
    log('Forge complete: ' + f.proj + '. A Rare-or-better chest dropped');
    f.done++; f.proj = ''; f.rung = 0; f.unlockOn = addDays(t, 1);
  } else { f.rung++; f.unlockOn = addDays(t, 1); log('Forge rung cleared. The next rung unlocks tomorrow'); }
}
var COMEBACK = {
  big: { realm: 'M', text: 'Shrink it: pick the hardest quest on today’s board and write its 2-minute first step. Then do just that step.' },
  forgot: { realm: 'M', text: 'Cue it: set a daily 7 PM phone reminder that says "Quest Board". Done.' },
  drained: { realm: 'B', text: 'Recharge on purpose: 10 minutes outside or a short nap, then claim the easiest quest on the board.' },
  nowant: { realm: 'F', text: 'Pick your favourite: do the one quest today you would actually enjoy, first, before anything else.' }
};
var REASONS = [['big', 'Too big'], ['forgot', 'Forgot'], ['drained', 'Drained'], ['nowant', 'Didn’t want to']];
function weekClears(t) { var m = mondayOf(t), n = 0; for (var i = 0; i < 7; i++) { var dd = S.days[addDays(m, i)]; if (dd && dd.cleared) n++; } return n; }
function bodyStreak(t) { var n = 0, d = t, day = S.days[d]; if (!(day && day.done.indexOf('workout') >= 0)) d = addDays(d, -1); while (S.days[d] && S.days[d].done.indexOf('workout') >= 0 && S.days[d].skipped.indexOf('workout') < 0) { n++; d = addDays(d, -1); } return n; }
var HELPS = { m6: 'your students', m8: 'your students', m17: 'whoever you teach', k1: 'hungry strays', k15: 'tomorrow’s strays', k2: 'someone who needs a lift', k5: 'an old friend', k6: 'someone searching', k8: 'Yam', k12: 'Yam', k24: 'Yam', k13: 'someone stuck', k17: 'a student', k18: 'someone who asked', k19: 'someone overlooked', k20: 'a church friend', k21: 'a church friend', k22: 'a church friend', k23: 'a newcomer at church', k4: 'your parents', k14: 'your parents', t3: 'a student who needs help', t4: 'future students', t13: 'future students', c26: 'anyone curious about physics', c29: 'someone who learns from it', m32: 'someone learning', f6: 'a friend', f7: 'someone who needs hope', f16: 'whoever needs worship today', f18: 'someone scrolling past', f19: 'someone scrolling past', f20: 'someone who needs to hear it' };
var PROOF = { c29: 'Posted a TikTok', f20: 'Posted faith content', c3: 'Edited and exported a clip', t10: 'Earned money from a new source', c16: 'Made the first cut on a build', m7: 'Built and tested a circuit', f7: 'Shared your testimony', k6: 'Invited someone to church', t4: 'Drafted a tutoring offer', k23: 'Talked to someone new at church', c31: 'Put in a Saturday Build Day', t3: 'Offered a tutoring trial', c26: 'Filmed a physics explainer', f16: 'Recorded hands-only worship', c19: 'Drilled a riff clean on the metronome' };
function questById(id, dateStr) {
  if (id === 'forge') {
    var fd = S.days[dateStr || todayStr()];
    if (fd && fd.forgeSnap && fd.done.indexOf('forge') >= 0) return fd.forgeSnap;
    return forgeQuest();
  }
  if (id === 'comeback') {
    var cd = S.days[dateStr || todayStr()], cb = COMEBACK[(cd && cd.comeback) || 'big'];
    return { id: 'comeback', realm: cb.realm, tier: 'e', text: cb.text, mins: 2, why: 'Comeback quest from your debrief. Two minutes, zero pressure.', xp: 15, gold: 20 };
  }
  if (id === 'chain') {
    var d = S.days[dateStr || todayStr()];
    if (d && d.chainSnap && d.done.indexOf('chain') >= 0) return d.chainSnap;
    return chainQuest();
  }
  if (SPECIAL[id]) { var q = Object.assign({}, SPECIAL[id]); if (id === 'luke') q.text = q.text.replace('{n}', parse(dateStr || todayStr()).getDate()); if (id === 'workout') q.text = bodyChallenge(dateStr || todayStr()); if (id === 'gate') { q.text = gateAction(dateStr || todayStr()); q.realm = gatePick(dateStr || todayStr())[0]; } if (id === 'revive') { var rv = reviveFor(dateStr || todayStr()); q.realm = rv[0]; q.text = rv[1]; } if (id === 'wboss') { var wq = WBOSS[worldN() - 1]; q.realm = wq.realm; q.text = 'Final Strike on ' + wq.name + ': ' + wq.quest; } return q; }
  var f = POOL.concat(S.custom).filter(function (x) { return x.id === id; })[0];
  return f || { id: id, realm: 'M', tier: 'e', text: 'Retired quest', mins: 1, why: '' };
}
var BODY_CHALLENGES = [
  'Push-up Pyramid: 1-2-3-4-5-4-3-2-1 push-ups with no rest at the top, then the Baby Shark Abs finisher.',
  'Pull-up Ladder: 5 rounds of (your max minus one) pull-ups, then the Baby Shark Abs finisher.',
  'The 100: 40 push-ups, 30 sit-ups, 20 squats and 10 pull-ups, split however you like, then Baby Shark Abs.',
  'EMOM 10: every minute for 10 minutes, do 8 push-ups and 2 pull-ups. Then Baby Shark Abs.',
  'Plank Gauntlet: 3 planks to near-failure, and the last one has to beat the first. Then Baby Shark Abs.',
  'Beat Yesterday: one more rep on every set than your last session, then Baby Shark Abs.',
  'Core Siege: 4 rounds of a 20-second hollow hold plus 15 sit-ups, then Baby Shark Abs.',
  'Slow Mode: 3 sets of push-ups at 3 seconds down and 1 second up, plus 3 slow pull-ups each set. Then Baby Shark Abs.'
];
// update 49: Wave asked for a little exercise each day, not a full workout. Small, quick, still serious or goofy.
var BODY_ONE = [
  'Serious: 10 push-ups.', 'Serious: 20 bodyweight squats.', 'Serious: a 30-second plank.', 'Serious: 3 pull-ups (or 3 slow negatives).',
  'Serious: 10 lunges on each leg.', 'Serious: 15 sit-ups.', 'Serious: a 30-second wall sit.', 'Serious: 10 chair dips.',
  'Serious: 20 calf raises.', 'Serious: 2 minutes of stretching: hamstrings, hips, shoulders.', 'Serious: a 20-second hollow hold.', 'Serious: 10 glute bridges.',
  'Goofy: 10 dinosaur squats. Roar at the bottom of every one.', 'Goofy: 5 superhero push-ups. Say your hero name on each rep.', 'Goofy: bear-crawl across your room twice like a final boss.',
  'Goofy: 20 jumping jacks while singing a worship chorus.', 'Goofy: 10 frog jumps. Ribbit required.', 'Goofy: 5 air-guitar burpees. Shred a solo at the top.',
  'Goofy: 20 mountain climbers narrated like a sports commentator.', 'Goofy: 30 seconds of penguin-waddle squats.', 'Goofy: 7 Jericho push-ups. Shout on the last one.',
  'Goofy: 10 sumo squats with a sumo stomp and a battle cry.'
];
/* update 22: The Gate of Play. Before any gaming or scrolling, one small real thing first, from any class.
   Each entry: [class, action]. Your own gate quests (S.gateMine) join the pool. */
var GATE_ACTS = [
  ['C', 'open your build notes and add one line'], ['C', 'strip and tin 3 wires'], ['C', 'sketch one part with real measurements'], ['C', 'measure and mark one board for the bed frame'],
  ['C', 'sort 10 loose components into bins'], ['C', 'sand one edge or one face'], ['C', 'clean the soldering tip and tidy the iron stand'], ['C', 'take one photo of a project as it is right now'],
  ['C', 'record one riff idea on your phone'], ['C', 'play one song start to finish on guitar'],
  ['M', 'open one Arduino sketch and get it to compile'], ['M', 'watch 5 minutes of a build tutorial and write one takeaway'], ['M', 'write down one physics demo idea'],
  ['M', 'prep one slide or example for your next physics class'], ['M', 'read 5 pages of a book'], ['M', 'learn one new line of code and write what it does'],
  ['F', 'read one Psalm out loud'], ['F', 'pray for 2 minutes for one person by name'], ['F', 'write one verse on a sticky note and put it where you game'], ['F', 'listen to one worship song with no phone in hand'],
  ['B', 'do 20 push-ups'], ['B', 'hold a 1-minute plank'], ['B', 'stretch for 3 minutes'], ['B', 'fill and drink a full glass of water'],
  ['K', 'send one encouraging message to a friend'], ['K', 'ask Mom or Dad if they need a hand with anything'], ['K', 'play with the dogs for 5 minutes'], ['K', 'top up the food bag for tonight’s ride'],
  ['T', 'write one sentence of a TikTok script'], ['T', 'wishlist one part you need, with its price'], ['T', 'write down today’s spending'], ['T', 'put 20 baht aside in your savings'],
  ['T', 'list 3 parts you still need for a build'], ['T', 'label one box of parts'], ['B', 'tidy your workout station corner for 5 minutes']
];
function gatePool() { return GATE_ACTS.concat((S.gateMine || []).map(function (g) { return [g.r, g.t]; })); }
// the pick is frozen on the day once made, so adding your own gate quests never changes today's
function gatePick(d) { var dd = S.days && S.days[d]; if (dd && dd.gate) return dd.gate; var p = gatePool(), g = p[Math.floor(daySeed(d, 'gate-') * p.length)]; if (dd) dd.gate = g; return g; }
function daySeed(d, salt) { var r = seeded(salt + d); return r(); }
function bodyChallenge(d) { return BODY_ONE[Math.floor(daySeed(d, 'body1-') * BODY_ONE.length)]; }
function gateAction(d) { return 'The Gate of Play: before you game or scroll today, ' + gatePick(d)[1] + '. Then play guilt-free.'; }
function lukeOn(d) { var p = parse(d); return p.getMonth() === 11 && p.getDate() >= 1 && p.getDate() <= 24; }
function chainUnlocked(d) { return !!S.chain && S.chain.unlockOn <= d; }
// update 31: 15 quests a day. Top up with fresh quests, cycling the tiers, until the board is full.
var BOARD_N = 15;
function fillBoard(board, pick) { var order = ['e', 'm', 'g', 'h', 's', 'm', 'e', 'g'], i = 0, tries = 0; while (board.length < BOARD_N && tries++ < 40) { var id = pick(order[i++ % order.length]); if (id && board.indexOf(id) < 0) board.push(id); } }
function buildBoard(d) {
  var rng = seeded('board-' + d), wd = weekdayOf(d), used = {}, board = [], taken = {}, recent = {};
  for (var ri = 1; ri <= 5; ri++) { var od = S.days[addDays(d, -ri)]; if (od) (od.board || []).forEach(function (id) { recent[id] = 1; }); }
  function pick(tier) {
    var all = allQuests().filter(function (q) { return q.tier === tier && !q.retired && !q.ev && !q.sab && !taken[q.id] && (!q.days || q.days.indexOf(wd) >= 0); });
    var cool = all.filter(function (q) { return !recent[q.id]; });
    var pool = shuffle(cool.length ? cool : all, rng);
    var fresh = pool.filter(function (q) { return !used[q.realm]; });
    var q = (fresh[0] || pool[0]);
    if (!q) return null;
    taken[q.id] = 1; used[q.realm] = 1; return q.id;
  }
  function pickHz() {
    var all = allQuests().filter(function (q) { return q.hz && !taken[q.id]; }), cool = all.filter(function (q) { return !recent[q.id]; });
    var q = shuffle(cool.length ? cool : all, rng)[0]; if (!q) return null; taken[q.id] = 1; return q.id;
  }
  board.push('teeth');
  if (isSabbath(d)) { // update 62: the Sabbath board
    board.push('scripture');
    var sp = shuffle(allQuests().filter(function (q) { return q.sab && !recent[q.id]; }), rng), seen = {};
    sp.forEach(function (q) { if (board.length < 11 && (!seen[q.tier] || seen[q.tier] < 4)) { seen[q.tier] = (seen[q.tier] || 0) + 1; board.push(q.id); } });
    var sev = eventPick(d); if (sev) board.push(sev);
    return board;
  }
  if (lukeOn(d)) { board.push('luke'); used.F = 1; } else { var f = pick('m'); if (f) board.push(f); }
  if (wd >= 1 && wd <= 5) board.push('gate');
  board.push('workout'); used.B = 1;
  board.push('scripture'); used.F = 1;
  if (chainUnlocked(d)) board.push('chain');
  if (forgeUnlocked(d)) board.push('forge');
  dueCustoms(d).forEach(function (c) { board.push(c.id); });
  var hzq = pickHz(); if (hzq) board.push(hzq);
  var evq = eventPick(d); if (evq) board.push(evq); // update 58: holiday event quest
  ['e', 'g', 'm', rng() < 0.5 ? 'h' : 's'].forEach(function (t) { var id = pick(t); if (id) board.push(id); });
  fillBoard(board, pick);
  return board;
}
function ensureDay(d) {
  var day = S.days[d];
  if (!day) day = S.days[d] = { board: buildBoard(d), done: [], rerolls: 0, cleared: false, need: isSabbath(d) ? 4 : 5 };
  if (!day.micro) day.micro = {};
  if (!day.skipped) day.skipped = [];
  if (d === todayStr() && !day.missed && !day.filled15 && day.board.length < BOARD_N) { buildBoard(d).forEach(function (id) { if (day.board.length < BOARD_N && day.board.indexOf(id) < 0 && day.done.indexOf(id) < 0) day.board.push(id); }); day.filled15 = 1; }
  // update 53: Joseph's Ledger quest retired at Wave's request; drop it from today if not done
  if (d === todayStr() && day.board.indexOf('ledger') >= 0 && day.done.indexOf('ledger') < 0) day.board.splice(day.board.indexOf('ledger'), 1);
  // update 58: during a holiday event, one event quest joins today's board (once)
  if (d === todayStr() && !day.missed && !day.evq) { day.evq = 1; var evq = eventPick(d); if (evq && !day.board.some(function (id) { return /^ev-/.test(id); })) day.board.push(evq); }
  if (d === todayStr() && !day.missed) {
    if (day.board.indexOf('workout') < 0 && day.done.indexOf('workout') < 0) day.board.splice(Math.min(2, day.board.length), 0, 'workout');
    if (day.board.indexOf('scripture') < 0 && day.done.indexOf('scripture') < 0) day.board.splice(Math.min(3, day.board.length), 0, 'scripture');
    if (isSabbath(d)) {} // update 62: on the Sabbath, chains, forge rungs and deadlines wait until Monday
    else if (chainUnlocked(d) && day.board.indexOf('chain') < 0 && day.done.indexOf('chain') < 0) day.board.push('chain');
    if (!isSabbath(d) && forgeUnlocked(d) && day.board.indexOf('forge') < 0 && day.done.indexOf('forge') < 0) day.board.push('forge');
    if (!isSabbath(d)) dueCustoms(d).forEach(function (c) { if (day.board.indexOf(c.id) < 0 && day.done.indexOf(c.id) < 0) day.board.push(c.id); });
    if (S.knight && S.knight.down && day.board.indexOf('revive') < 0) day.board.unshift('revive');
    if (S.idle && S.idle.wbReady && day.board.indexOf('wboss') < 0 && day.done.indexOf('wboss') < 0) day.board.unshift('wboss');
  }
  return day;
}
function chestTier(count, n) { return count >= Math.min(n, 7) ? 'golden' : count >= Math.min(n - 1, 6) ? 'silver' : 'wooden'; }
function log(msg) { S.log.unshift({ d: todayStr(), m: msg }); S.log = S.log.slice(0, 40); }
function addXp(n, realm) {
  S.xp += n; S.realmXp[realm] = (S.realmXp[realm] || 0) + n;
  var up = false;
  while (levelInfo(S.xp).level > S.lvlAwarded) {
    S.lvlAwarded++; up = true;
    log('Reached level ' + S.lvlAwarded + ' (' + titleFor(S.lvlAwarded) + ')');
    if (S.lvlAwarded % 5 === 0) { S.chests.push({ id: 'c' + (S.seq++), kind: 'level', tier: 'level', date: todayStr() }); log('Level chest earned'); }
  }
  return up;
}
function grantWeekly() {
  var wk = 'W' + mondayOf(todayStr()), b = buffs(), ch = false;
  ['treat', 'skip'].forEach(function (k) {
    var key = wk + ':' + k;
    if (b[k] > 0 && !S.grants[key]) {
      S.grants[key] = 1;
      if (k === 'treat') S.inv.treat = (S.inv.treat || 0) + b[k]; else S.skips += b[k];
      log('Relic perk: +' + b[k] + (k === 'treat' ? ' 7-Eleven treat token' : ' skip token')); ch = true;
    }
  });
  Object.keys(S.grants).forEach(function (k) { if (k.indexOf(wk) !== 0) delete S.grants[k]; });
  return ch;
}
function settle() {
  if (cloudHeld()) return; // update 54: wait for the cloud copy, so a missed day is never settled twice (once per device)
  var t = todayStr(), changed = false, d = addDays(S.settledThrough, 1);
  while (d < t) {
    var day = S.days[d];
    if (!(day && day.cleared)) {
      if (!S.days[d]) S.days[d] = { board: [], done: [], rerolls: 0, cleared: false };
      S.days[d].missed = true; S.stats.lostChests++;
      var dbPrev = S.debrief && !S.debrief.reason ? S.debrief : null;
      S.debrief = { d: d, n: dbPrev ? dbPrev.n + 1 : 1, streak: dbPrev ? dbPrev.streak : (S.shields > 0 ? 0 : S.streak), shielded: S.shields > 0, boss: dbPrev ? dbPrev.boss : '' };
      if (S.shields > 0) { S.shields--; S.days[d].shielded = true; log(shortDate(d) + ': a shield saved your streak, but the chest was lost'); }
      else if (S.armor && dentWorn(1)) { log(shortDate(d) + ': your worn armor took a dent. Quests of its class polish it back.'); if (S.debrief) S.debrief.dent = true; }
      else { if (S.streak > 0) log(shortDate(d) + ': streak of ' + S.streak + ' lost, and the chest with it'); else log(shortDate(d) + ': missed day, chest lost'); S.streak = 0; }
      // The weekly boss counter-attacks on any day you fail to clear
      if (d >= S.v2Since) {
        var bb = S.bosses[mondayOf(d)];
        if (bb && bb.status === 'active') {
          var bo = BOSS_BY[bb.bid] || { name: 'The boss', counter: { heal: 1, drain: 15 } }, cn = bo.counter, healed = 0;
          for (var h = 0; h < cn.heal + (worldN() >= 4 ? 1 : 0); h++) { var hit = bb.steps.lastIndexOf(true); if (hit < 0) break; bb.steps[hit] = false; healed++; }
          bb.chip = 0; bb.hits = (bb.hits || 0) + 1; hurtKnight(Math.round(250 * wDmg()), true);
          if (healed) { log(shortDate(d) + ': ' + bo.name + ' counter-attacked and regenerated ' + healed + ' phase' + (healed > 1 ? 's' : '')); S.debrief.boss = bo.name.replace('The ', 'the ') + ' healed ' + healed + ' phase' + (healed > 1 ? 's' : ''); }
          else { var dr = Math.min(Math.round(cn.drain * wDmg()), S.gold); S.gold -= dr; log(shortDate(d) + ': ' + bo.name + ' counter-attacked and drained ' + dr + ' G'); S.debrief.boss = bo.name.replace('The ', 'the ') + ' stole ' + dr + ' G'; }
        }
      }
      changed = true;
    }
    S.settledThrough = d; d = addDays(d, 1); changed = true;
  }
  Object.keys(S.bosses).forEach(function (k) {
    var b = S.bosses[k];
    if (b.status === 'active' && addDays(k, 6) < t) { b.status = 'escaped'; S.stats.escaped++; log('The boss of ' + shortDate(k) + ' escaped'); changed = true; }
  });
  Object.keys(S.days).forEach(function (k) { if (k < addDays(t, -60)) { delete S.days[k]; changed = true; } });
  Object.keys(S.buys).forEach(function (k) { var p = k.split('|')[1] || ''; if (p.replace('W', '') < addDays(t, -8)) { delete S.buys[k]; changed = true; } });
  ensureBoss();
  if (grantWeekly()) changed = true;
  Object.keys(S.active).forEach(function (k) { if (S.active[k] < Date.now() - 3600000) { delete S.active[k]; changed = true; } });
  if (changed) persist();
}
function ensureBoss() {
  var wk = mondayOf(todayStr()), b = S.bosses[wk];
  if (!b) b = S.bosses[wk] = { bid: bossIdFor(wk), steps: [false, false, false], status: 'active', chip: 0, hits: 0, alt: raidAltFor(wk) };
  if (!b.bid) b.bid = bossIdFor(wk);
  if (b.chip == null) b.chip = 0;
  if (b.hits == null) b.hits = 0;
  return b;
}
function bossOf(b) { var bo = BOSS_BY[b.bid] || BOSSES[0]; return b.alt && bo.alt ? Object.assign({}, bo, { phases: bo.alt }) : bo; }
/* update 41: every other week the raid boss brings New Horizon trials (new skills). Set when the week starts, so a running raid never changes. */
function raidAltFor(wk) { var n = Math.round((parse(wk) - parse('2026-12-07')) / 604800000); return (n + Math.floor(n / BOSSES.length)) % 2 === 1 ? 1 : 0; }
function isGolden() { var h = new Date().getHours(); return h >= 16 && h < 19; }
function bossHpFrac(b) { if (b.status === 'won') return 0; var n = b.steps.filter(Boolean).length; return Math.max(0.02, 1 - (n + (b.chip || 0)) / 3); }
var KHP = 1000, ENEMY_EVERY = 60, ENEMY_DMG = 2, QUEST_HEAL = 150;
function knightInit() {
  if (S.knight && !S.campMig) {
    S.campMig = 1;
    if (S.knight.down) { S.knight.down = false; S.knight.camp = true; S.knight.hp = Math.round(KHP * 0.25); var td = S.days && S.days[todayStr()]; if (td && td.done.indexOf('revive') < 0) td.board = td.board.filter(function (q) { return q !== 'revive'; }); log('Make Camp arrived: your Knight was pulled back from the battlefield and is resting at camp'); S.campRescue = true; }
  }
  if (!S.knight) { var b = S.bosses && S.bosses[mondayOf(todayStr())], hits = b ? b.hits || 0 : 0; S.knight = { hp: Math.round(KHP * Math.max(0.1, 1 - 0.25 * Math.min(3, hits))), down: false }; }
  return S.knight;
}
function knightHpFrac() { return Math.max(0, Math.min(1, knightInit().hp / kmax())); }
function healKnight(realm) { var k = knightInit(); if (k.down) return; k.hp = Math.min(kmax(), k.hp + (realm === 'K' ? QUEST_HEAL * 2 : QUEST_HEAL)); breakCamp(); }
function breakCamp() { var k = knightInit(); if (k.camp && k.hp >= kmax() * 0.5) { k.camp = false; log('Your Knight broke camp'); return true; } return false; }
var CAMP_REGEN = 0.12;
function hurtKnight(n, lethal) {
  var k = knightInit(); if (k.down) return false;
  if (!lethal) { k.hp = Math.max(1, k.hp - n); if (!k.camp && k.hp <= kmax() * 0.25) { k.camp = true; k.campNote = true; log('Your Knight made camp at 25% HP to rest'); } return false; }
  k.hp = Math.max(0, k.hp - n);
  if (k.hp <= 0) { k.down = true; log('Your Knight fell. Do the Revival quest to bring him back'); return true; }
  return false;
}
var REVIVE = [
  ['F', 'Lazarus, Come Forth: pray for 10 minutes without your phone, then read one Psalm out loud.'],
  ['B', 'Rise and Fight: 20 push-ups, 20 squats and a 1-minute plank, then pray for one person by name.'],
  ['K', 'Raised to Serve: write and send a real message of encouragement to someone who needs it.']
];
function reviveFor(d) { var p = parse(d); return REVIVE[(p.getDate() + p.getMonth()) % REVIVE.length]; }
var pendingAtk = null;
function makeAtk(realm, xp, crit, sword, phase) {
  var kb = knightHpFrac(); healKnight(realm);
  var b = ensureBoss(); if (b.status !== 'active') return null;
  var boss = bossOf(b), weak = boss.weak.indexOf(realm) >= 0;
  var dmg = Math.max(5, Math.round(xp * (weak ? 1.5 : 1) * (crit ? 2 : 1)));
  var a = { realm: realm, dmg: dmg, crit: !!crit, weak: weak, sword: !!sword, hpBefore: bossHpFrac(b), kBefore: kb };
  if (!phase) b.chip = Math.min(0.9, (b.chip || 0) + dmg / 800); else a.phase = true;
  a.hpAfter = bossHpFrac(b); a.kAfter = knightHpFrac(b);
  return a;
}
function scripNext(t) { var c = S.scrip; return c.last === t ? c.n : (c.last === addDays(t, -1) ? c.n + 1 : 1); }
function scripTouch(t) { var n = scripNext(t); S.scrip = { last: t, n: n }; return n % 3 === 0; }
var undoSnap = null;
function advanceChain(t) {
  var c = S.chain;
  if (c.step < 2) { c.step++; c.unlockOn = addDays(t, 1); log('Chain day cleared. The next step unlocks tomorrow'); }
  else {
    S.chests.push({ id: 'c' + (S.seq++), kind: 'chain', tier: 'chain', date: t });
    c.done++; c.idx = (c.idx + 1) % CHAINS.length; c.step = 0; c.unlockOn = addDays(t, 1);
    log('Chain complete! A guaranteed Rare or better chest dropped');
  }
}
function completeQuest(day, q, t, skipped) {
  var out = { cleared: false, up: false, chain: false };
  day.done.push(q.id);
  if (skipped) day.skipped.push(q.id); else { S.stats.quests++; if (q.tier === 'h') { S.gems = (S.gems || 0) + 1; out.gem = 1; } }
  if (q.id === 'chain') { day.chainSnap = Object.assign({}, q); advanceChain(t); out.chain = true; }
  if (q.id === 'forge') { day.forgeSnap = Object.assign({}, q); advanceForge(t); out.forge = true; }
  if (q.id === 'wboss' && S.idle && S.idle.wbReady) {
    var wbn = WBOSS[worldN() - 1].name; S.gold += 500; S.chests.push({ id: 'c' + (S.seq++), kind: 'boss', tier: 'boss', date: t }); S.chests.push({ id: 'c' + (S.seq++), kind: 'boss', tier: 'boss', date: t });
    var gear = giveArmor(rollArmor(2)) + '. ' + giveWeapon(rollWeapon('boss'));
    S.idle.wbReady = false; out.world = 'World ' + worldN() + ' conquered! ' + wbn + ' has fallen. +500 G, two boss chests, ' + gear + '.' + advanceWorld();
  }
  if (q.id === 'revive') { var kk = knightInit(); kk.hp = kmax(); kk.down = false; if (S.idle) S.idle.last = Date.now(); out.revived = true; log('Your Knight rose again at full HP'); }
  if (!skipped && PROOF[q.id]) addProof(PROOF[q.id]);
  if (q.due) S.custom.forEach(function (c) { if (c.id === q.id) c.done = true; });
  if (!skipped && S.armor) { out.polished = polishFor(q.realm); out.awake = checkTrial(); }
  if (!skipped) { try { out.record = bookQuest(q, t, day); } catch (e) {} }
  if (q.id === 'workout' && !skipped) { var bs = bodyStreak(t); if (bs > (S.bestBody || 0)) { if (S.bestBody) out.bodyRecord = bs; S.bestBody = bs; } }
  if (!skipped) { try { document.dispatchEvent(new CustomEvent('wq-quest', { detail: { id: q.id, realm: q.realm, date: t } })); } catch (e) {} }
  var n = day.board.length;
  if (!day.cleared && day.done.length >= (day.need || 4)) {
    day.cleared = true; out.cleared = true; S.streak++; S.stats.cleared++;
    if (S.streak > S.bestStreak) S.bestStreak = S.streak;
    try { bookClear(day, t); } catch (e) {}
    var wc = weekClears(t);
    if (wc > (S.bestWeek || 0)) { if (S.bestWeek) { out.ghost = wc; S.gold += 20; log('New record week: ' + wc + ' clears. Ghost beaten! +20 G'); } S.bestWeek = wc; }
    out.up = addXp(Math.round((day.mvd ? 10 : 20) * mult()), q.realm) || out.up;
    S.gold += day.mvd ? 0 : 25;
    S.chests.push({ id: 'c' + (S.seq++), kind: 'daily', tier: day.mvd ? 'wooden' : chestTier(day.done.length, n), date: t });
    log('Day cleared. Streak: ' + S.streak);
    if (S.streak % 7 === 0 && S.shields < 2) { S.shields++; log('Earned a streak shield'); }
  } else if (day.cleared) {
    var c = S.chests.filter(function (x) { return x.kind === 'daily' && x.date === t; })[0];
    if (c && !day.mvd) c.tier = chestTier(day.done.length, n);
  }
  return out;
}
function claimQuest(id, stepIdx) {
  var t = todayStr(), day = ensureDay(t);
  if (day.done.indexOf(id) >= 0) return null;
  var q = questById(id, t), P = payout(q), micro = MICRO[id], f = 1, partial = false, sword = false;
  undoSnap = JSON.stringify(S);
  if (id === 'scripture') { sword = scripTouch(t); if (sword) { P.xp = Math.round(P.xp * 1.5); P.gold = Math.round(P.gold * 1.5); log('Sword of the Spirit: 3 days of scripture in a row, +50% XP and Gold'); } }
  if (micro) {
    var ms = day.micro[id] || (day.micro[id] = [false, false, false]);
    if (stepIdx == null) { f = 0; micro.forEach(function (m, i) { if (!ms[i]) { f += m.f; ms[i] = true; } }); }
    else {
      if (ms[stepIdx]) return null;
      for (var i = 0; i < stepIdx; i++) if (!ms[i]) return null;
      ms[stepIdx] = true; f = micro[stepIdx].f;
    }
    partial = !ms.every(Boolean);
  } else if (id === 'workout' && day.micro && day.micro.workout) {
    // older saves: steps already paid today under the 3-step anchor, so pay only the rest
    var OLD = [10 / 35, 10 / 35, 15 / 35]; day.micro.workout.forEach(function (on, i) { if (on) f -= OLD[i]; }); f = Math.max(0, f);
  }
  var xp = Math.round(P.xp * f), gold = Math.round(P.gold * f);
  var up = addXp(xp, q.realm); S.gold += gold;
  var out = { xp: xp, gold: gold, up: up, cleared: false, partial: partial, chain: false };
  if (!partial) { var c = completeQuest(day, q, t, false); out.cleared = c.cleared; out.up = out.up || c.up; out.chain = c.chain; out.ghost = c.ghost; out.bodyRecord = c.bodyRecord; out.revived = c.revived; out.world = c.world; out.forgeDone = c.forge && !S.forge.proj; out.polished = c.polished; out.awake = c.awake; out.record = c.record; }
  out.sword = sword;
  out.atk = idleBurst(makeAtk(q.realm, xp, isGolden() || out.cleared || sword, sword), q.realm, xp);
  persist();
  return out;
}
function skipQuest(id) {
  var t = todayStr(), day = ensureDay(t);
  if (S.skips < 1 || day.done.indexOf(id) >= 0 || id === 'chain' || SPECIAL[id]) return;
  undoSnap = JSON.stringify(S);
  var q = questById(id, t); S.skips--;
  var c = completeQuest(day, q, t, true);
  log('Skipped a quest with a skip token');
  persist(); render();
  if (c.cleared) { showText('DAY CLEARED! STREAK UP', 'Streak: ' + S.streak + '. A chest is waiting on the Today tab.'); beep(3); }
  else toast('Quest skipped. It counts toward your clear.', true);
}
function rerollQuest(i) {
  var t = todayStr(), day = ensureDay(t), id = day.board[i];
  if (!id || SPECIAL[id] || id === 'chain' || day.done.indexOf(id) >= 0) return;
  var q = questById(id, t);
  var wdNow = weekdayOf(t), pool = allQuests().filter(function (x) { return x.tier === q.tier && !x.retired && (q.ev ? x.ev === q.ev : !x.ev) && !!x.sab === !!q.sab && day.board.indexOf(x.id) < 0 && x.id !== id && (!x.days || x.days.indexOf(wdNow) >= 0); });
  if (!pool.length) { toast('No other quest of that type left today.'); return; }
  var free = 1 + buffs().rerolls, cost = day.rerolls >= free ? REROLL_COST : 0;
  if (cost > S.gold) { toast('Not enough Gold. A reroll costs ' + cost + ' G.'); return; }
  var diff = pool.filter(function (x) { return x.realm !== q.realm; });
  var list = diff.length ? diff : pool;
  undoSnap = JSON.stringify(S);
  day.board[i] = list[Math.floor(Math.random() * list.length)].id;
  day.rerolls++; S.gold -= cost;
  persist(); render();
  toast(cost ? 'Rerolled for -' + cost + ' G.' : 'Free reroll used.', true);
}

/* chests, parts, scrap */
var WTAB = {
  wooden: { common: 90, rare: 8.5, epic: 1.3, legend: 0.18, mystical: 0.02 },
  silver: { common: 85, rare: 12, epic: 2.5, legend: 0.45, mystical: 0.05 },
  golden: { common: 78, rare: 17, epic: 4.2, legend: 0.7, mystical: 0.1 },
  level: { common: 60, rare: 32, epic: 6.8, legend: 1.1, mystical: 0.1 },
  boss: { common: 0, rare: 50, epic: 45, legend: 4.5, mystical: 0.5 },
  chain: { common: 0, rare: 85, epic: 13, legend: 1.8, mystical: 0.2 }
};
var BUNDLE = { wooden: 1, silver: 1.5, golden: 2, level: 2, boss: 1, chain: 2.5 };
/* update 58: painted-in-code chests, one look per kind (wooden, silver, golden, boss, chain, level), closed and open */
var CHEST_ART = { C: ["....oooooooooooooooo....", "...oAsAmAAAAAAAAmAAAo...", "..oAsaaMaaaaaaaaMaaaAo..", ".oAaaaaMaaaaaaaaMaaaaAo.", ".oaaaaaMaaaaaaaaMaaaaao.", "oaaaaaaMaaaaaaaaMaaaaaao", "obbbbbbmbbbbbbbbmbbbbbbo", "onnnnnnnnoooooonnnnnnnno", "oMBBBBBMoLLLLLLoMBBBBBMo", "oMBccccMoLloolLoMccccBMo", "oMcccccMoLloolLoMcccccMo", "oMdddddMoLllllLoMdddddMo", "oMcccccMooooooooMcccccMo", "oMcccccMccccccccMcccccMo", "oMdddddMddddddddMdddddMo", "oMdddddMddddddddMdddddMo", "onnnnnnnnnnnnnnnnnnnnnno", "oddddddddddddddddddddddo", ".odo................odo.", ".oo..................oo."],
  O: ["...oooooooooooooooooo...", "..oAsAmAAAAAAAAAAmAAAo..", "..oaaaMaaaaaaaaaaMaaao..", "..obbbmbbbbbbbbbbmbbbo..", "..oooooooooooooooooooo..", ".oyyyysyyyyyyyyyyyysyyo.", "oyYYYYYYYYYYYYYYYYYYYYyo", "onnnnnnnnoooooonnnnnnnno", "oMBBBBBMoLLLLLLoMBBBBBMo", "oMBccccMoLloolLoMccccBMo", "oMcccccMoLloolLoMcccccMo", "oMdddddMoLllllLoMdddddMo", "oMcccccMooooooooMcccccMo", "oMcccccMccccccccMcccccMo", "oMdddddMddddddddMdddddMo", "oMdddddMddddddddMdddddMo", "onnnnnnnnnnnnnnnnnnnnnno", "oddddddddddddddddddddddo", ".odo................odo.", ".oo..................oo."],
  P: {"wooden": {"a": "#b07a3e", "A": "#d9a560", "b": "#7a4a22", "B": "#a8703a", "c": "#8a5528", "d": "#6a3a1a", "M": "#9aa3b2", "m": "#6a7282", "n": "#3e4452", "L": "#d8b04a", "l": "#8a6a2a", "o": "#0b0d14", "s": "#ffffff", "y": "#ffd23d", "Y": "#fff6c8"}, "silver": {"a": "#b4c0d4", "A": "#eef3fb", "b": "#7c889e", "B": "#a6b2c6", "c": "#8692a8", "d": "#5c6780", "M": "#e8eef8", "m": "#9aa3b2", "n": "#3a4256", "L": "#f2f6ff", "l": "#7c889e", "o": "#0b0d14", "s": "#ffffff", "y": "#ffd23d", "Y": "#fff6c8"}, "golden": {"a": "#f2c14e", "A": "#ffe58a", "b": "#c98a1e", "B": "#e8b23e", "c": "#c98a1e", "d": "#8a5a10", "M": "#fff2b0", "m": "#d8a83a", "n": "#6a4410", "L": "#ff5a5a", "l": "#a8201a", "o": "#0b0d14", "s": "#ffffff", "y": "#ffd23d", "Y": "#fff6c8"}, "boss": {"a": "#c8382f", "A": "#ff6a5f", "b": "#8a1a20", "B": "#b02e28", "c": "#8a1a20", "d": "#5a0e14", "M": "#f2c14e", "m": "#c98a1e", "n": "#4a2a08", "L": "#ffd23d", "l": "#a87a1a", "o": "#0b0d14", "s": "#ffffff", "y": "#ffd23d", "Y": "#fff6c8"}, "chain": {"a": "#9a6ae0", "A": "#c8a8ff", "b": "#5e3aa0", "B": "#8a5ed0", "c": "#5e3aa0", "d": "#3a2470", "M": "#c8d2e0", "m": "#8a96aa", "n": "#2a2440", "L": "#7ff6ff", "l": "#2a8aa0", "o": "#0b0d14", "s": "#ffffff", "y": "#ffd23d", "Y": "#fff6c8"}, "level": {"a": "#3ec08a", "A": "#8af0c0", "b": "#1e7a5a", "B": "#33a878", "c": "#1e7a5a", "d": "#10503a", "M": "#f2c14e", "m": "#c98a1e", "n": "#3a3010", "L": "#fff2b0", "l": "#c98a1e", "o": "#0b0d14", "s": "#ffffff", "y": "#ffd23d", "Y": "#fff6c8"}} };
var SILVER_ROWS = ["................", "................", "....oooooooo....", "...oW+WWWWWWo...", "...ommmmmmmmo...", "...oSSSSSSSDo...", "...oDDDDDDDDo...", "oooooooooooooooo", "oW+WWWWooWWWWWWo", "ommmmmmoommmmmmo", "oSSSSSDooSSSSSDo", "oSSSSSDooSSSSSDo", "oDDDDDDooDDDDDDo", "oooooooooooooooo", "................", "................"];
var SILVER_PAL = { o: '#0b0d14', W: '#f2f6ff', '+': '#ffffff', m: '#aeb9cc', S: '#c8d2e0', D: '#7c889e' };
function silverIcon(cls) { if (gemOn()) return gemSvg('i:silver', GEM.icon.silver, cls); return pixSvg('silver', SILVER_ROWS, SILVER_PAL, cls); }
function chestArtKey(c) { var k = typeof c === 'string' ? c : chestKey(c); return CHEST_ART.P[k] ? k : k === 'shop' ? 'silver' : 'golden'; }
function chestSvg(c, open, cls) { var k = chestArtKey(c); if (gemOn() && GEM.chest[k]) return gemSvg('ch:' + k + (open ? ':o' : ''), GEM.chest[k][open ? 'o' : 'c'], cls); return pixSvg('chest:' + k + (open ? ':o' : ''), open ? CHEST_ART.O : CHEST_ART.C, CHEST_ART.P[k], cls); }
function chestKey(c) { if (c.kind === 'daily') return c.tier; if (c.kind === 'shop') return 'silver'; if (c.kind === 'login') return 'golden'; return c.kind; }
function chestLabel(c) {
  if (c.src === 'store') return c.kind === 'login' ? 'Golden Storehouse chest' : 'Storehouse chest';
  if (c.src === 'guard') return 'Guardian chest';
  if (c.src === 'advent') return c.kind === 'boss' ? 'Christmas boss chest' : c.kind === 'login' ? 'Golden Christmas chest' : 'Christmas chest';
  if (c.src === 'login') return c.kind === 'login' ? 'Golden login chest' : 'Login chest';
  return c.kind === 'daily' ? c.tier[0].toUpperCase() + c.tier.slice(1) + ' chest' : c.kind === 'boss' ? 'Boss chest' : c.kind === 'level' ? 'Level chest' : c.kind === 'chain' ? 'Chain chest' : c.kind === 'login' ? 'Golden login chest' : 'Standard chest';
}
// update 58: where a chest came from, so one that arrives from the other device never feels like it came "from nowhere"
function chestFrom(c) {
  var m = { store: 'Storehouse milestone', guard: 'A Guardian dropped it in battle', advent: 'Christmas Pass', login: 'Daily login reward', shop: 'Bought in the Market' }[c.src];
  if (m) return m;
  return c.kind === 'daily' ? 'Day cleared · ' + shortDate(c.date) : c.kind === 'boss' ? 'A boss fell' : c.kind === 'level' ? 'Every 5 levels' : c.kind === 'chain' ? 'Quest chain or Forge finished' : c.kind === 'login' ? 'Login or Christmas reward' : 'Guardian, login or Market';
}
var CHEST_ORDER = ['boss', 'chain', 'level', 'golden', 'silver', 'wooden'];
function rollRarity(chest) {
  var key = chestKey(chest), w = Object.assign({}, WTAB[key]), b = buffs();
  if (chest.kind === 'daily') {
    var s = Math.min(S.streak, 20);
    w.rare += s * 0.25; w.epic += s * 0.1; w.legend += s * 0.02; w.mystical += s * 0.002;
    w.common = Math.max(5, w.common - s * 0.372);
  }
  ['rare', 'epic', 'legend', 'mystical'].forEach(function (k) { w[k] *= 1 + b.luck * 3; });
  var tot = 0, k; for (k in w) tot += w[k];
  var r = Math.random() * tot, acc = 0, order = ['mystical', 'legend', 'epic', 'rare', 'common'];
  for (var i = 0; i < order.length; i++) { acc += w[order[i]]; if (r < acc) return order[i]; }
  return 'common';
}
/* update 65: Tracked Relic. Pin one relic in the Armory (S.relicPin). Drop chances never change; only WHICH relic gets a drop of the
   pinned relic's rarity: PIN_PARTS of those part drops go to it (while it still needs parts), and PIN_BP of that rarity's relic
   Blueprints are its Blueprint (while you don't have it). Tuned so a first Common takes about 6 months instead of about 2 years. */
var PIN_PARTS = 0.3, PIN_BP = 0.5;
function pinned() { var r = S.relicPin && RBY[S.relicPin]; return r && RGATE[r.rarity] && !isComplete(r.id) ? r : null; }
function canPin(r) { return !!(r && RGATE[r.rarity] && r.rarity !== 'unob' && !isComplete(r.id) && ((S.parts[r.id] || 0) > 0 || hasRbp(r.id))); }
function rollRelic(rar) {
  var pin = pinned();
  if (pin && pin.rarity === rar && (S.parts[pin.id] || 0) < RAR[rar].need && Math.random() < PIN_PARTS) return pin;
  var pool = RELICS.filter(function (r) { return r.rarity === rar; });
  var started = pool.filter(function (r) { return (S.parts[r.id] || 0) > 0 && !isComplete(r.id); });
  if (started.length && Math.random() < 0.35) return rand(started);
  return rand(pool);
}
function applyParts(relic, n) {
  var need = RAR[relic.rarity].need, have = S.parts[relic.id] || 0;
  var add = Math.min(n, Math.max(0, need - have)), over = n - add;
  S.parts[relic.id] = have + add;
  if (over > 0 && relic.rarity !== 'unob' && relic.rarity !== 'trophy' && relic.rarity !== 'armor') S.scrap[relic.rarity] = (S.scrap[relic.rarity] || 0) + over;
  var completed = have < need && have + add >= need;
  if (completed) log('All parts found: ' + relic.name + (RGATE[relic.rarity] ? ' (break its chains to own it)' : ''));
  return { relic: relic, n: n, add: add, over: over, wasNew: have === 0, completed: completed, after: have + add, need: need };
}
/* update 59 (Wave's design): every chest holds ONE prize: Gold, XP, Refiner's Silver, relic parts, a relic Blueprint or Diamonds (Gems).
   CHEST_DROP = chance in % of each prize (each row adds up to 100); bigger chests lean to parts, Blueprints and Diamonds.
   CHEST_AMT = [min, max] of that prize. Because a chest now gives one thing, that one thing is bigger than before.
   Luck (relics, blessings) makes parts, Blueprints and Diamonds likelier. Blueprint drought guard: after BP_PITY chests
   without one, each further chest adds +0.5% until one drops (S.bpDry counts them). */
/* update 63: a Weapon Blueprint slice (wbp) joined the table; Gold and XP gave up the room. Bigger chests roll higher weapon
   tiers (WB_CHEST -> WDROP). Its own drought guard: after WBP_PITY chests without one, +0.5% per chest (S.wbpDry). */
var CHEST_DROP = {
  wooden: { gold: 41.25, xp: 29.25, silver: 8, parts: 19, wbp: 1.5, bp: 0.8, gem: 0.2 },
  silver: { gold: 39, xp: 27, silver: 9, parts: 21.5, wbp: 2, bp: 1.2, gem: 0.3 },
  golden: { gold: 34.5, xp: 24.5, silver: 10, parts: 25.5, wbp: 3, bp: 2, gem: 0.5 },
  level: { gold: 28.25, xp: 24.25, silver: 10, parts: 30.5, wbp: 3.5, bp: 2.5, gem: 1 },
  chain: { gold: 26.25, xp: 22.25, silver: 10, parts: 34.5, wbp: 3.5, bp: 2.5, gem: 1 },
  boss: { gold: 15, xp: 10, silver: 10, parts: 47, wbp: 10, bp: 5, gem: 3 }
};
var WB_CHEST = { wooden: 'low', silver: 'mid', golden: 'mid', level: 'high', chain: 'high', boss: 'boss' }, WBP_PITY = 50;
var CHEST_AMT = {
  wooden: { gold: [40, 80], xp: [25, 45], silver: [2, 4], gem: [2, 3] },
  silver: { gold: [60, 120], xp: [35, 60], silver: [3, 5], gem: [2, 3] },
  golden: { gold: [100, 180], xp: [50, 90], silver: [4, 7], gem: [3, 4] },
  level: { gold: [150, 260], xp: [70, 120], silver: [5, 8], gem: [3, 5] },
  chain: { gold: [130, 240], xp: [70, 120], silver: [6, 9], gem: [3, 5] },
  boss: { gold: [250, 450], xp: [100, 160], silver: [8, 14], gem: [5, 8] }
};
var BP_PITY = 60, DROP_ORDER = ['gold', 'xp', 'silver', 'parts', 'wbp', 'bp', 'gem'];
var DROP_NAME = { gold: 'Gold', xp: 'XP', silver: 'Refiner’s Silver', parts: 'Relic parts', wbp: 'Weapon Blueprint', bp: 'Relic Blueprint', gem: 'Diamonds (Gems)' };
function bpLeft() { return RELICS.some(function (r) { return RGATE[r.rarity] && !isComplete(r.id) && !hasRbp(r.id); }); }
// the odds right now for one kind of chest (luck and the drought guard included), in %
function chestOdds(key) {
  var w = Object.assign({}, CHEST_DROP[key] || CHEST_DROP.silver), luck = 1 + buffs().luck, tot = 0;
  w.parts *= luck; w.bp = w.bp * luck + Math.max(0, (S.bpDry || 0) - BP_PITY) * 0.5; w.gem *= luck;
  w.wbp = w.wbp * luck + Math.max(0, (S.wbpDry || 0) - WBP_PITY) * 0.5;
  if (!bpLeft()) { w.parts += w.bp; w.bp = 0; }
  if (!wbpLeft()) { w.parts += w.wbp; w.wbp = 0; }
  DROP_ORDER.forEach(function (k) { tot += w[k]; });
  DROP_ORDER.forEach(function (k) { w[k] = w[k] / tot * 100; });
  return w;
}
function chestPrize(key) { var w = chestOdds(key), r = Math.random() * 100, acc = 0; for (var i = DROP_ORDER.length - 1; i >= 0; i--) { acc += w[DROP_ORDER[i]]; if (r < acc) return DROP_ORDER[i]; } return 'gold'; }
// a Blueprint of the rolled rarity; if you already hold every one of those, the nearest rarity that still has one
function bpDrop(chest) {
  var want = rollRarity(chest), order = ['common', 'rare', 'epic', 'legend', 'mystical', 'unob'], i = order.indexOf(want), tries = [want];
  for (var d = 1; d < order.length; d++) { if (order[i - d]) tries.push(order[i - d]); if (order[i + d]) tries.push(order[i + d]); }
  for (var k = 0; k < tries.length; k++) { var r = dropRelicBp(tries[k]); if (r) return r; }
  return null;
}
function chestBonus(key, type) {
  var A = CHEST_AMT[key] || CHEST_AMT.silver, out = { g: 0, s: 0, x: 0, gem: 0 };
  var roll = function (a) { return a[0] + Math.floor(Math.random() * (a[1] - a[0] + 1)); };
  ensureIdle();
  if (type === 'gold') { out.g = roll(A.gold); S.gold += out.g; }
  if (type === 'silver') { out.s = Math.round(roll(A.silver) * (1 + (buffs().silverDrop || 0))); S.idle.silver += out.s; }
  if (type === 'xp') { out.x = Math.round(roll(A.xp) * mult()); addXp(out.x, 'T'); }
  if (type === 'gem') { out.gem = roll(A.gem); S.gems = (S.gems || 0) + out.gem; log('LEGENDARY: ' + out.gem + ' Diamonds (Gems) in a chest'); }
  return out;
}
var chestBusy = false; // one chest at a time: a double tap or a sync can never open two at once
function openChest(cid) {
  var i = S.chests.map(function (c) { return c.id; }).indexOf(cid);
  if (i < 0 || spinning || chestBusy) return;
  var chest = S.chests[i]; undoSnap = null; chestBusy = true;
  var key = chestKey(chest), type = chestPrize(key), res = {}, bp = null, wbp = null;
  ensureIdle(); if (!S.weapons.bp) S.weapons.bp = {};
  S.chests.splice(i, 1);
  if (chest.kind === 'daily' && S.days[chest.date]) S.days[chest.date].opened = true; // so a sync can't bring a second chest for that day
  if (type === 'bp') { bp = bpDrop(chest); if (!bp) type = 'parts'; }
  if (type === 'wbp') { wbp = freshWeapon(rollFrom(WDROP[WB_CHEST[key] || 'low'])); if (wbp) { S.weapons.bp[wbp.id] = 1; log('WEAPON BLUEPRINT FOUND: ' + wbp.name); } else type = 'parts'; }
  S.bpDry = type === 'bp' ? 0 : Math.max(0, S.bpDry || 0) + 1;
  S.wbpDry = type === 'wbp' ? 0 : Math.max(0, S.wbpDry || 0) + 1;
  if (type === 'parts') {
    var relic = rollRelic(rollRarity(chest));
    var base = key === 'boss' ? 60 + Math.floor(Math.random() * 31) : 18 + Math.floor(Math.random() * 17);
    res = applyParts(relic, Math.max(1, Math.round(base * (BUNDLE[key] || 1) * (1 + (chest.bonus || 0) + buffs().parts))));
  }
  res.chest = chest; res.type = type; res.bp = bp; res.wbp = wbp;
  res.bonus = chestBonus(key, type);
  if (key === 'boss') { var wmsg = giveArmor(rollArmor(2)); res.gear = wmsg; log('Boss chest gear: ' + wmsg); } // update 63: the weapon is now part of the one-prize roll
  var bn = res.bonus, what = res.relic ? '+' + res.n + ' parts of ' + res.relic.name : bp ? 'the Blueprint of ' + bp.name : wbp ? 'the weapon Blueprint of ' + wbp.name : bn.g ? '+' + bn.g + ' G' : bn.s ? '+' + bn.s + ' silver' : bn.x ? '+' + bn.x + ' XP' : '+' + bn.gem + ' Diamonds';
  log('Opened a ' + chestLabel(chest).toLowerCase() + ': ' + what);
  persist(); render(); chestIntro(res);
}
/* the chest shakes, bursts open, then the relic reel spins (if it held parts) or the loot pops straight out */
function chestIntro(res) {
  var after = function () { spinning = false; if (res.relic) showSpin(res); else { showLoot(res); if (res.bp || res.wbp || res.type === 'gem') bigReveal(res); } };
  if (reduced()) { after(); return; }
  var ov = $('#ov'); ov.hidden = false; spinning = true;
  ov.innerHTML = '<div class="ov-card chest-ov"><div class="chest-stage"><i class="rays"></i>' + chestSvg(res.chest, false, 'chest-spr shake') + '</div><div class="rar">LOOT INCOMING…</div><h2>' + esc(chestLabel(res.chest)) + '</h2><p class="sub chest-from">' + esc(chestFrom(res.chest)) + '</p></div>';
  lootSfx('thud'); setTimeout(function () { tick(0.6); }, 250); setTimeout(function () { tick(0.75); }, 500); setTimeout(function () { tick(0.9); }, 750);
  setTimeout(function () { var st = ov.querySelector('.chest-stage'); if (st) { st.classList.add('open'); st.innerHTML = '<i class="rays"></i>' + chestSvg(res.chest, true, 'chest-spr pop'); } lootSfx('creak'); setTimeout(function () { beep(2); }, 160); }, 950);
  setTimeout(after, 1700);
}
/* the loot as tiles that pop in one by one */
function lootTiles(res) {
  var b = res.bonus || {}, t = [];
  var tile = function (cls, ic, big, small) { t.push('<div class="loot-t ' + cls + '" style="--i:' + t.length + '">' + ic + '<b>' + big + '</b><small>' + small + '</small></div>'); };
  if (res.relic) tile('parts r-' + res.relic.rarity, relicIcon(res.relic, 'ico'), '+' + res.n, 'parts');
  if (b.g) tile('gold', icon('coin'), '+' + b.g, 'Gold');
  if (b.s) tile('silver', silverIcon(), '+' + b.s, 'Silver');
  if (b.x) tile('xp', icon('scroll'), '+' + b.x, 'XP');
  if (b.gem) tile('gem legend', icon('gem'), '+' + b.gem, 'Diamonds!');
  if (res.bp) tile('bp r-' + res.bp.rarity, bpArt(res.bp), 'Blueprint', esc(res.bp.name));
  if (res.wbp) tile('bp wbp wt-' + res.wbp.tier, wbpArt(res.wbp), 'Weapon Blueprint', esc(res.wbp.name));
  return '<div class="loot' + (t.length === 1 ? ' one' : '') + '">' + t.join('') + '</div>';
}
function lootNotes(res) {
  var notes = '';
  if (res.bp) notes += '<div class="note good bpnote">BLUEPRINT FOUND: ' + esc(res.bp.name) + '! FINALLY!</div>';
  if (res.wbp) notes += '<div class="note good bpnote">WEAPON BLUEPRINT: ' + esc(res.wbp.name) + ' (' + WTIER[res.wbp.tier].label + ')! FINALLY!</div>';
  if (res.bonus && res.bonus.gem) notes += '<div class="note good bpnote">LEGENDARY! +' + res.bonus.gem + ' Diamonds (Gems)</div>';
  if (res.wasNew) notes += '<div class="note good">New relic discovered!</div>';
  if (res.completed) notes += '<div class="note good">' + (RGATE[res.relic.rarity] ? 'All parts found! Break its chains in the Armory to own it.' : 'Relic complete! You can equip it now.') + '</div>';
  if (res.over > 0) notes += '<div class="note">+' + res.over + ' ' + RAR[res.relic.rarity].label + ' Scrap from overflow parts</div>';
  if (res.gear) notes += '<div class="note good">The boss chest also held gear: ' + esc(res.gear) + '</div>';
  return notes;
}
// the next chest to offer: never today's daily chest while quests are still open (it still gets better)
function chestRisky(c) { var dd = S.days[todayStr()]; return !!c && c.kind === 'daily' && c.date === todayStr() && !!dd && dd.done.length < dd.board.length; }
function nextChest() { return S.chests.filter(function (c) { return !chestRisky(c); })[0] || null; }
function chestActs() {
  var nx = nextChest(), acts = '<button class="btn" data-act="closeov">Collect</button>';
  if (nx) acts += '<button class="btn ghost" data-act="open" data-cid="' + nx.id + '">Open next · ' + S.chests.length + ' left</button>';
  return acts;
}
function showLoot(res) {
  chestBusy = false;
  var ov = $('#ov'); ov.hidden = false;
  ov.innerHTML = '<div class="ov-card chest-ov"><div class="rar">' + esc(chestLabel(res.chest).toUpperCase()) + '</div><div class="chest-stage open still"><i class="rays"></i>' + chestSvg(res.chest, true, 'chest-spr') + '</div>' +
    lootTiles(res) + '<p class="sub" style="font-size:12px;margin-top:8px">Every chest holds one prize. Bigger chests hold parts, Blueprints and Diamonds more often.</p>' + lootNotes(res) + '<div class="acts">' + chestActs() + '</div></div>';
  lootSound(res);
}
function lootSound(res) {
  var tl = document.querySelectorAll('#ov .loot-t'), n = tl.length;
  Array.prototype.forEach.call(tl, function (el, k) { var c = el.classList, nm = c.contains('gold') ? 'coin' : c.contains('silver') ? 'silver' : c.contains('xp') ? 'xp' : c.contains('gem') ? 'gem' : null; setTimeout(function () { if (nm) lootSfx(nm); else tick(0.5); }, 180 + k * 160); });
}
function craft(id, n) {
  var r = RBY[id]; if (!r || r.rarity === 'trophy' || r.rarity === 'armor') return;
  var need = RAR[r.rarity].need, have = S.parts[id] || 0, sk = r.rarity === 'unob' ? 'mystical' : r.rarity;
  if (r.rarity !== 'unob' && have < 1) { toast('Find at least one part in a chest first.'); return; }
  var missing = need - have, sc = S.scrap[sk] || 0;
  var amt = n === 'max' ? Math.min(missing, sc) : Math.min(n, missing);
  if (amt < 1 || sc < amt) { toast('Not enough ' + RAR[sk].label + ' Scrap.'); return; }
  undoSnap = JSON.stringify(S);
  S.scrap[sk] = sc - amt; S.parts[id] = have + amt;
  var done = have + amt >= need;
  log('Crafted ' + amt + ' part' + (amt > 1 ? 's' : '') + ' of ' + r.name + (done ? ' (complete)' : ''));
  persist(); render();
  if (done) { showText('ALL PARTS FOUND!', r.name + ' is ready. Break its chains in the Armory to own it.'); beep(3); }
  else toast('Crafted +' + amt + ' part' + (amt > 1 ? 's' : '') + '.', true);
}
function equip(slot, id) {
  if (id && !isComplete(id)) return;
  S.equip = S.equip.map(function (x) { return x === id ? null : x; });
  S.equip[slot] = id || null;
  grantWeekly(); persist(); closeOv(); render();
}

/* boss, backlog */
function claimBoss(step) {
  var b = ensureBoss(); if (b.status !== 'active' || b.steps[step]) return;
  var boss = bossOf(b), ph = boss.phases[step], amt = Math.round(20 * mult());
  undoSnap = JSON.stringify(S);
  var atk = makeAtk(ph.r, amt * 3, isGolden(), false, true);
  b.steps[step] = true; b.chip = 0; addXp(amt, ph.r); S.gold += 15;
  var won = b.steps.every(Boolean), later = null;
  if (won) {
    var idx = (weekdayOf(todayStr()) + 6) % 7, daysLeft = Math.max(0, 4 - idx), tr = RBY[boss.trophy], old = S.trophies[boss.id] || { n: 0 }, first = !old.n;
    b.status = 'won'; S.stats.bosses++; S.gems = (S.gems || 0) + 2; S.sigils = (S.sigils || 0) + 1; var wmsg = ' ' + raidBlueprint(boss) + '. +1 Raid Sigil (' + S.sigils + ' held, 4 buys any blueprint).'; addXp(Math.round(150 * mult()), ph.r); S.gold += 100;
    S.trophies[boss.id] = { n: old.n + 1, first: old.first || todayStr() };
    if (first) S.parts[boss.trophy] = 1; else S.gold += 40;
    S.chests.push({ id: 'c' + (S.seq++), kind: 'boss', tier: 'boss', date: todayStr(), bonus: 0.2 * daysLeft });
    log('Defeated ' + boss.name + (daysLeft ? ' early: +' + (20 * daysLeft) + '% parts in the boss chest' : ''));
    later = ['RAID BOSS DOWN! GG', boss.name + ' falls. +100 G.' + (first ? ' Trophy relic unlocked: ' + tr.name + '.' : ' Repeat victory: +40 G.') + (daysLeft ? ' +' + (20 * daysLeft) + '% parts in the boss chest for finishing early.' : ' A boss chest is waiting.') + wmsg];
  }
  if (atk) atk.hpAfter = bossHpFrac(b);
  pendingAtk = atk;
  persist(); render();
  if (later) setTimeout(function () { showText(later[0], later[1]); beep(3); }, reduced() ? 300 : 2300);
  else { toast('Hit! +' + amt + ' XP · +15 G', true); beep(1); }
}
function backlogPay(it) {
  var late = it.due && it.due < todayStr(), b = buffs();
  var xp = Math.round(TIER[it.tier][1] * (late ? 1.5 : 1));
  var gold = Math.round((GOLD[it.tier] || 10) * (late ? 1.5 : 1) * (1 + b.goldAll + (b.goldR[it.realm] || 0)));
  return { xp: xp, gold: gold, late: late };
}
function claimBacklog(id) {
  var it = S.backlog.filter(function (x) { return x.id === id; })[0]; if (!it || it.done) return;
  undoSnap = JSON.stringify(S);
  var p = backlogPay(it);
  it.done = true; it.doneOn = todayStr();
  addXp(p.xp, it.realm); S.gold += p.gold; S.stats.quests++;
  log((p.late ? 'Rescue mission complete: ' : 'Backlog cleared: ') + it.title);
  var atk = makeAtk(it.realm, p.xp, isGolden(), false);
  persist(); render(); battleOv(atk); toast((p.late ? 'Rescued! ' : 'Cleared! ') + '+' + p.xp + ' XP · +' + p.gold + ' G', true); beep(2);
}

/* shop */
function shopPrice(it) { var p = it.id === 'chest' ? [200, 300, 500][Math.min(2, buyCount(it))] : it.price; return Math.max(1, Math.round(p * (1 - Math.min(0.5, buffs().disc)))); }
function buyKey(it) { return it.id + '|' + (it.limit && it.limit.w ? 'W' + mondayOf(todayStr()) : todayStr()); }
function buyLimit(it) { return it.limit ? (it.limit.d || it.limit.w) : 0; }
function buyCount(it) { return S.buys[buyKey(it)] || 0; }
function buyItem(id) {
  var it = SHOP.filter(function (x) { return x.id === id; })[0]; if (!it) return;
  var price = shopPrice(it);
  if (S.gold < price) { toast('Not enough Gold.'); return; }
  if (buyLimit(it) && buyCount(it) >= buyLimit(it)) { toast('Limit reached for ' + (it.limit.w ? 'this week' : 'today') + '.'); return; }
  if (id === 'shield' && S.shields >= 2) { toast('You already hold the maximum of 2 shields.'); return; }
  if (id === 'potion' && knightInit().down) { toast('A potion can’t raise a fallen Knight. Do the Revival quest.'); return; }
  if (id === 'potion' && knightInit().hp >= kmax()) { toast('Your Knight is already at full HP.'); return; }
  undoSnap = JSON.stringify(S);
  S.gold -= price;
  if (buyLimit(it)) S.buys[buyKey(it)] = buyCount(it) + 1;
  if (id === 'shield') { S.shields++; log('Bought a streak shield'); }
  else if (id === 'potion') { var kp = knightInit(); kp.hp = Math.min(kmax(), kp.hp + Math.round(kmax() * 0.5)); breakCamp(); log('Drank a Balm of Gilead potion'); }
  else if (id === 'chest') { var scid = 'c' + (S.seq++); S.chests.push({ id: scid, kind: 'shop', tier: 'silver', date: todayStr(), src: 'shop' }); log('Bought a standard chest'); persist(); render(); openChest(scid); return; }
  else { S.inv[id] = (S.inv[id] || 0) + 1; log('Bought: ' + it.name); }
  persist(); render(); toast('Bought: ' + it.name + ' (-' + price + ' G)', true); beep(2);
}
function useToken(id) {
  if (!(S.inv[id] > 0)) return;
  var it = SHOP.filter(function (x) { return x.id === id; })[0];
  if (id === 'rest') {
    var t = todayStr(), day = ensureDay(t);
    if (day.done.indexOf('workout') >= 0 || day.board.indexOf('workout') < 0) { toast("Today's workout is already done."); return; }
    undoSnap = JSON.stringify(S);
    S.inv.rest--;
    var c = completeQuest(day, questById('workout', t), t, true);
    log('Used a Rest Day Pass: workout skipped');
    persist(); render();
    if (c.cleared) { showText('DAY CLEARED! STREAK UP', 'Streak: ' + S.streak + '. A chest is waiting on the Today tab.'); beep(3); } else toast('Rest day taken. Recover well.', true);
    return;
  }
  undoSnap = JSON.stringify(S);
  S.inv[id]--;
  if (id === 'gaming' || id === 'scroll' || id === 'gaming60') {
    var now = Date.now(), base = Math.max(now, S.active[id] || 0);
    S.active[id] = base + (it.mins || 30) * 60000;
    log('Started: ' + it.name);
  } else log('Redeemed: ' + it.name);
  persist(); render(); toast('Enjoy it. ' + it.name + ' started.', true);
}
function timeLeft(ts) { var m = Math.max(0, Math.ceil((ts - Date.now()) / 60000)); return m; }

/* ---------- sound, toast, overlay ---------- */
var actx = null;
function audio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; } catch (e) { return null; } }
function beep(kind) {
  if (!S.sound) return;
  var a = audio(); if (!a) return;
  try {
    var notes = kind === 3 ? [392, 523, 659, 784] : kind === 2 ? [440, 660] : kind === 1 ? [330, 494] : [523, 784];
    notes.forEach(function (f, i) {
      var o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + i * 0.07;
      o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(Math.max(0.0002, 0.06 * sfxVol()), t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
      o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + 0.13);
    });
  } catch (e) {}
}
/* update 58: small loot sounds (update 59: renamed lootSfx, the arena's own sfx() further down had been hiding them). coin = the classic two-note coin, silver = a lighter ting, xp = a rising blip,
   gem = a sparkle run, creak = the lid opening, thud = the chest landing. All made from tiny waves, no sound files. */
function lootSfx(name) {
  if (!S.sound) return;
  var a = audio(); if (!a) return;
  var V = { coin: [['square', [988, 1319], 0.06, 0.08]], silver: [['triangle', [1568, 2093], 0.05, 0.09]], xp: [['square', [523, 659, 784], 0.04, 0.05]],
    gem: [['triangle', [1319, 1568, 1976, 2637, 3136], 0.05, 0.06]], thud: [['triangle', [110, 82], 0.12, 0.09]], creak: [['sawtooth', [220, 180, 150], 0.03, 0.07]] }[name];
  if (!V) return;
  try {
    V.forEach(function (v) {
      v[1].forEach(function (f, i) {
        var o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + i * v[3];
        o.type = v[0]; o.frequency.value = f; g.gain.setValueAtTime(Math.max(0.0002, v[2] * sfxVol()), t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + v[3] * 1.8);
        o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + v[3] * 1.9);
      });
    });
  } catch (e) {}
}
function tick(s) {
  if (!S.sound) return;
  var a = audio(); if (!a) return;
  try {
    var o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime;
    o.type = 'square'; o.frequency.value = 480 + 620 * s;
    g.gain.setValueAtTime(Math.max(0.0002, 0.035 * sfxVol()), t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.035);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + 0.04);
  } catch (e) {}
}
var toastTimer = null;
function toast(msg, withUndo) {
  var el = $('#toast');
  el.innerHTML = '<div class="toast" data-act="toastx" title="Tap to close"><span>' + esc(msg) + '</span>' + (withUndo && undoSnap ? '<button data-act="undo">Undo</button>' : '') + '</div>';
  clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.innerHTML = ''; }, 7000);
}
function showText(h, p) {
  $('#ov').hidden = false;
  $('#ov').innerHTML = '<div class="ov-card"><div class="relic legend" style="border:0;box-shadow:none;background:none">' + icon('crown', 'big ico') + '</div><h2>' + esc(h) + '</h2><p>' + esc(p) + '</p><button class="btn" data-act="closeov">Continue</button></div>';
  var b = $('#ov .btn'); if (b) b.focus();
}
function closeOv() { chestBusy = false; $('#ov').hidden = true; $('#ov').innerHTML = ''; $('#ov').removeAttribute('data-tray'); trayOpen = null; chestArm = null; }
function welcome() {
  if (!justMigrated) return;
  justMigrated = false;
  toast('Update 3 loaded. Your level, XP and streak are safe. +100 G welcome bonus.');
}

/* ---------- case spinner ---------- */
var spinning = false, spinRaf = 0, finishFn = null;
function sampleRarity() {
  var w = [['common', 70], ['rare', 21], ['epic', 7.5], ['legend', 1.3], ['mystical', 0.2]], r = Math.random() * 100, acc = 0;
  for (var i = 0; i < w.length; i++) { acc += w[i][1]; if (r < acc) return w[i][0]; }
  return 'common';
}
function randRelic(rar) { return rand(RELICS.filter(function (r) { return r.rarity === rar; })); }
function cardHtml(relic, rar, extra) { return '<div class="rc ' + rar + (extra || '') + '">' + relicIcon(relic, 'ico') + '<span>' + esc(relic.name) + '</span></div>'; }
/* update 59: the big reveal for parts, Blueprints and Diamonds (Wave: "make it big, with coloured lights for the rarity").
   Light rays and a glow in the rarity colour turn behind the prize, sparks fly out, a little fanfare plays
   (longer for rarer finds). One tap anywhere and it's gone, showing the chest card underneath. */
var RV_COL = { common: '--common', rare: '--rare', epic: '--epic', legend: '--legend', mystical: '--mystic', unob: '--unob', trophy: '--legend', gem: '--gemc' };
var RV_NOTES = { common: 2, rare: 3, epic: 4, legend: 5, mystical: 6, unob: 7, trophy: 5, gem: 6 };
function bpArt(r, cls) {
  var scroll = gemOn() && GEM.bp ? gemSvg('bp', GEM.bp, 'bp-scroll') : icon('scroll', 'bp-scroll');
  return '<span class="bpart' + (cls ? ' ' + cls : '') + '">' + scroll + (r ? '<span class="bp-badge r-' + r.rarity + '">' + relicIcon(r, 'ico') + '</span>' : '') + '</span>';
}
// update 63: a weapon Blueprint is the same scroll with the weapon in its corner, in the weapon tier's colour
function wbpArt(w, cls) {
  var scroll = gemOn() && GEM.bp ? gemSvg('bp', GEM.bp, 'bp-scroll') : icon('scroll', 'bp-scroll');
  return '<span class="bpart' + (cls ? ' ' + cls : '') + '">' + scroll + '<span class="bp-badge wbp" style="--rr:' + WTIER[w.tier].col + '"><img alt="" src="' + weaponSprite(w.id).toDataURL() + '"></span></span>';
}
var WRV = { common: 'common', uncommon: 'rare', rare: 'rare', epic: 'epic', legend: 'legend', mythic: 'mystical' };
function bigReveal(res) {
  var r = res.bp || res.relic, rar = res.wbp ? WRV[res.wbp.tier] : res.bp || res.relic ? r.rarity : 'gem', old = document.getElementById('reveal');
  if (old) old.remove();
  var kind, art, title, line;
  if (res.wbp) { kind = 'WEAPON BLUEPRINT!'; art = wbpArt(res.wbp, 'rv-bp'); title = res.wbp.name; line = 'FINALLY! Forge its Grip, Guard, Head and Gem in the Armory.'; }
  else if (res.bp) { kind = 'BLUEPRINT FOUND!'; art = bpArt(res.bp, 'rv-bp'); title = res.bp.name; line = 'FINALLY! Now fill its parts and break its chains in the Armory.'; }
  else if (res.relic) { kind = res.wasNew ? 'NEW RELIC DISCOVERED!' : res.completed ? 'ALL PARTS FOUND!' : 'RELIC PARTS'; art = relicIcon(res.relic, 'rv-ico'); title = res.relic.name; line = '+' + res.n + ' parts · ' + res.after + ' / ' + res.need; }
  else { kind = 'DIAMONDS!'; art = icon('gem', 'rv-ico'); title = '+' + res.bonus.gem + ' Diamonds'; line = 'Spend them on skill upgrades. The rarest prize a chest can hold.'; }
  var label = res.wbp ? WTIER[res.wbp.tier].label.toUpperCase() : rar === 'gem' ? 'LEGENDARY' : (RAR[rar] ? RAR[rar].label : rar).toUpperCase(), sparks = '';
  for (var k = 0; k < 14; k++) sparks += '<b style="--a:' + Math.round(k * 360 / 14 + Math.random() * 12) + 'deg;--d:' + (0.9 + Math.random() * 0.9).toFixed(2) + 's;--w:' + (k % 3) + '"></b>';
  var el = document.createElement('div');
  el.id = 'reveal'; el.className = 'reveal rv-' + rar; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', kind + ' ' + label + ' ' + title); el.tabIndex = 0;
  el.style.setProperty('--rv', res.wbp ? WTIER[res.wbp.tier].col : 'var(' + (RV_COL[rar] || '--legend') + ')');
  el.innerHTML = '<i class="rv-rays"></i><i class="rv-glow"></i><i class="rv-sparks">' + sparks + '</i><div class="rv-body"><div class="rv-kind">' + kind + '</div><div class="rv-art">' + art + '</div>' +
    '<div class="rv-rar">' + label + '</div><h2>' + esc(title) + '</h2><p>' + esc(line) + '</p>' + (res.relic ? '<div class="pbar" style="--rr:var(--rv)"><i style="width:' + Math.round(res.after / res.need * 100) + '%"></i></div>' : '') + '<small>Tap anywhere to continue</small></div>';
  var shut = function (e) { if (e && e.type === 'keydown' && !/Escape|Enter| /.test(e.key)) return; el.classList.add('out'); setTimeout(function () { el.remove(); }, 180); document.removeEventListener('keydown', shut); };
  el.addEventListener('click', shut); document.addEventListener('keydown', shut);
  document.body.appendChild(el); try { el.focus({ preventScroll: true }); } catch (e) {}
  revealSound(rar);
}
function revealSound(rar) {
  if (!S.sound) return; var n = RV_NOTES[rar] || 3, base = [392, 494, 587, 784, 988, 1175, 1568];
  lootSfx(rar === 'gem' ? 'gem' : 'creak');
  for (var i = 0; i < n; i++) tone(base[i], base[i], i === n - 1 ? 0.4 : 0.12, i % 2 ? 'triangle' : 'square', 0.035, 0.12 + i * 0.09);
  if (n >= 5) setTimeout(function () { lootSfx('gem'); }, 200 + n * 90);
}
function showSpin(res) {
  var ov = $('#ov'); ov.hidden = false;
  var W = 50, total = 60, cards = [];
  for (var i = 0; i < total; i++) {
    if (i === W) { cards.push(cardHtml(res.relic, res.relic.rarity, ' win')); continue; }
    var near = Math.abs(i - W) <= 3;
    var rar = near && Math.random() < 0.18 ? (Math.random() < 0.9 ? 'legend' : 'mystical') : sampleRarity();
    cards.push(cardHtml(randRelic(rar), rar, ''));
  }
  ov.innerHTML = '<div class="ov-card wide"><div class="rar">' + esc(chestLabel(res.chest).toUpperCase()) + '</div>' +
    '<div class="reel" id="reel"><div class="strip" id="strip">' + cards.join('') + '</div><div class="needle"></div></div>' +
    '<div id="spinres" class="res" style="min-height:8px"></div><div class="acts" id="spinacts"><button class="btn ghost small" data-act="skipspin">Skip</button></div></div>';
  var reel = $('#reel'), strip = $('#strip'), cardW = window.innerWidth <= 480 ? 96 : 112, step = cardW + 8;
  var reelW = reel.clientWidth;
  var target = W * step + cardW / 2 - reelW / 2 + (Math.random() * 0.7 - 0.35) * cardW;
  var dur = reduced() ? 0 : 6200, t0 = performance.now(), lastIdx = -1;
  spinning = true;
  function finish() {
    if (!spinning) return;
    spinning = false; cancelAnimationFrame(spinRaf); finishFn = null;
    strip.style.transform = 'translateX(' + (-target) + 'px)';
    var win = strip.querySelector('.win'); if (win) win.classList.add('lit');
    var rr = RAR[res.relic.rarity], pct = Math.round(res.after / res.need * 100);
    chestBusy = false;
    $('#spinres').innerHTML = relicIcon(res.relic, 'big ico') + '<div class="rar" style="color:var(' + rr.v + ')">' + rr.label.toUpperCase() + '</div><h2>' + esc(res.relic.name) + '</h2>' +
      '<p><b>+' + res.n + ' parts</b> · ' + res.after + ' / ' + res.need + '</p><div class="pbar" style="--rr:var(' + rr.v + ')"><i style="width:' + pct + '%"></i></div>' + lootTiles(res) + lootNotes(res);
    $('#spinacts').innerHTML = chestActs();
    if (dur) setTimeout(function () { bigReveal(res); }, 350); else bigReveal(res);
  }
  finishFn = finish;
  function frame(now) {
    var p = dur ? Math.min(1, (now - t0) / dur) : 1, e = 1 - Math.pow(1 - p, 4), pos = target * e;
    strip.style.transform = 'translateX(' + (-pos) + 'px)';
    var idx = Math.floor((pos + reelW / 2) / step);
    if (idx !== lastIdx) { lastIdx = idx; tick(Math.pow(1 - p, 2)); }
    if (p < 1) spinRaf = requestAnimationFrame(frame); else finish();
  }
  spinRaf = requestAnimationFrame(frame);
}

/* ---------- pixel arena: art and sound ---------- */
function mirrorRows(h) { var n = 0; h.forEach(function (r) { n = Math.max(n, r.length); }); return h.map(function (r) { r = r.padEnd(n, '.'); return r + r.split('').reverse().join(''); }); }
var KNIGHT64 = WQ_ART.KNIGHT64;
var KNIGHT_ART = KNIGHT64.cape.rows;
var _spr = {};
/* update 52: find the Knight's front fist (the right-most solid pixels at chest-to-waist height) so the weapon sits in his hand on every outfit */
var _hand = {};
function handOf(spr) {
  var key = spr && (spr._hk || (spr._hk = 'h' + Math.random())); if (_hand[key]) return _hand[key];
  var best = { x: 45, y: 40 };
  try {
    var d = spr.getContext('2d').getImageData(0, 0, spr.width, spr.height).data, mx = -1, my = 0;
    for (var y = 24; y <= 40; y++) for (var x = spr.width - 1; x > 30; x--) { if (d[(y * spr.width + x) * 4 + 3] > 100) { if (x > mx) { mx = x; my = y; } break; } }
    if (mx > 0) { var ys = [], y2; for (y2 = 22; y2 <= 42; y2++) { var i = (y2 * spr.width + mx - 1) * 4; if (d[i + 3] > 100) ys.push(y2); } best = { x: mx - 2, y: ys.length ? Math.round((ys[0] + ys[ys.length - 1]) / 2) : my }; }
  } catch (e) {}
  return (_hand[key] = best);
}
function sprite(key, rows, pal, flat) {
  if (_spr[key]) return _spr[key];
  var c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length; var g = c.getContext('2d');
  rows.forEach(function (r, y) { for (var x = 0; x < r.length; x++) { var ch = r[x]; if (ch !== '.' && pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } } });
  // voxel shading: light on top edges, shadow on bottom edges, for a blocky 3D feel
  if (flat) return (_spr[key] = c);
  var at = function (x, y) { var r = rows[y]; return r && x >= 0 && x < r.length ? r[x] : '.'; };
  rows.forEach(function (r, y) { for (var x = 0; x < r.length; x++) { var ch = r[x]; if (ch === '.' || ch === 'o' || ch === 'k') continue;
    var up = at(x, y - 1), dn = at(x, y + 1), lf = at(x - 1, y);
    if (up === '.' || up === 'o') { g.fillStyle = 'rgba(255,255,255,.32)'; g.fillRect(x, y, 1, 1); }
    else if (lf === '.' || lf === 'o') { g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x, y, 1, 1); }
    if (dn === '.' || dn === 'o') { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, y, 1, 1); } } });
  return (_spr[key] = c);
}
function silhouette(key, src, col) {
  var k = 'sil:' + key + col; if (_spr[k]) return _spr[k];
  var c = document.createElement('canvas'); c.width = src.width; c.height = src.height; var g = c.getContext('2d');
  g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
  return (_spr[k] = c);
}
/* update 24: HD sprites made from Wave's painted art (js/art_hd.js). Classic art stays as the fallback. */
var HD = window.WQ_HD || null, HDIMG = {}, _blank = null;
function hdOn() { return !!HD && !(S && S.classicArt); }
// update 59: Wave's painted scorpion joins the HD foes (60x54 -> centred on the 64x64 foe canvas)
if (HD && HD.foe && GEM && GEM.foe.scorpion && !HD.foe.scorpion) HD.foe.scorpion = { pal: GEM.foe.scorpion.pal, rows: Array(10).fill('.'.repeat(64)).concat(GEM.foe.scorpion.rows.map(function (r) { return '..' + r + '..'; })) };
function blankSprite() { if (!_blank) { _blank = document.createElement('canvas'); _blank.width = 64; _blank.height = 64; } return _blank; }
function hdKnightKey(L) {
  var lv = L >= 25 ? 'c25' : L >= 20 ? 'c20' : L >= 15 ? 'c15' : L >= 10 ? 'c10' : L >= 5 ? 'c5' : 'base';
  if (!HD.knight[lv]) lv = 'base';
  if (!S || !S.armor || !S.armor.eq) return lv; var n = {};
  ASLOTS.forEach(function (sl) { var id = S.armor.eq[sl]; if (id && S.armor.own[id]) { var k = aSet(id); n[k] = (n[k] || 0) + 1; } });
  var best = lv, bn = 2; Object.keys(n).forEach(function (k) { if (n[k] > bn && HD.knight[k]) { best = k; bn = n[k]; } }); return best;
}
function hdOf(b) {
  if (!hdOn() || !b) return null; var id = b.id || '', m;
  if (HD.boss[id]) return { s: HD.boss[id] };
  if ((m = /^wb:(\d+)/.exec(id))) return HD.wboss[+m[1] - 1] ? { s: HD.wboss[+m[1] - 1] } : null;
  if ((m = /^e:([a-z]+)(?::([a-z]+))?/.exec(id)) && HD.foe[m[1]]) return { s: HD.foe[m[1]], elite: m[2] };
  if ((m = /^mb:([a-z]+)/.exec(id)) && HD.foe[m[1]]) return { s: HD.foe[m[1]], tint: '#c0142e' };
  return null;
}
/* update 25: every foe has its own attack move in the arena */
var EATK = {
  rat: 'dash', raider: 'dash', taskmaster: 'dash', legionnaire: 'dash', anakim: 'dash', 'wb:6': 'dash',
  chariot: 'charge', 'wb:2': 'charge', giant: 'charge',
  frog: 'leap', slime: 'leap', locust: 'leap',
  gnat: 'swoop', moth: 'swoop', quail: 'swoop', fumeimp: 'swoop', phantom: 'swoop',
  archer: 'shoot',
  spear: 'thrust', champion: 'thrust', shield: 'thrust', idol: 'thrust',
  pharisee: 'cast', wisp: 'cast', void: 'cast', 'wb:4': 'cast',
  fieryserpent: 'breath', wyrm: 'breath',
  golem: 'slam', gatekeeper: 'slam', leviathan: 'slam', 'wb:3': 'slam',
  dustwraith: 'spin', splinter: 'spin', scorpion: 'spin', 'wb:1': 'spin',
  serpent: 'bite', courtserpent: 'bite', hydra: 'bite', mimic: 'bite', scarab: 'bite', 'wb:5': 'bite'
};
// when the hit lands (seconds) and how long the move lasts
var EATK_T = { dash: [0.15, 0.45], charge: [0.24, 0.6], leap: [0.3, 0.6], swoop: [0.28, 0.6], shoot: [0.3, 0.4], thrust: [0.16, 0.42], cast: [0.36, 0.5], breath: [0.3, 0.5], slam: [0.32, 0.6], spin: [0.26, 0.5], bite: [0.18, 0.42] };
function atkStyle(id) { id = id || ''; var m = /^e:([a-z]+)/.exec(id), k = m ? m[1] : /^wb:\d+/.test(id) ? id.slice(0, 4) : id; return EATK[k] || 'dash'; }
function atkPose(st, e) {
  var T = EATK_T[st], h = T[0], L = T[1], p = { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1 };
  if (e < 0 || e > L) return p;
  var up = Math.min(1, e / h), back = e > h ? Math.min(1, (e - h) / (L - h)) : 0, out = e <= h ? up : 1 - back;
  if (st === 'dash') p.dx = -40 * out;
  else if (st === 'charge') { p.dx = e < 0.08 ? 8 * e / 0.08 : -95 * out; p.sx = e > 0.08 && e < h ? 1.08 : 1; }
  else if (st === 'leap') { p.dx = -70 * out; p.dy = -32 * Math.sin(Math.PI * Math.min(1, e / h)) - (e > h ? 8 * Math.sin(Math.PI * back) : 0); }
  else if (st === 'swoop') { p.dx = -85 * out; p.dy = 22 * Math.sin(Math.PI * Math.min(1, e / h)) - 10 * Math.sin(Math.PI * back); p.rot = -0.35 * out; }
  else if (st === 'shoot') { p.dx = e < 0.12 ? 5 * Math.sin(Math.PI * e / 0.12) : 0; }
  else if (st === 'thrust') { p.dx = e < 0.07 ? 7 * e / 0.07 : -30 * out; }
  else if (st === 'cast') { p.dy = -10 * Math.sin(Math.PI * Math.min(1, e / L)); p.sy = 1 + 0.06 * Math.sin(Math.PI * Math.min(1, e / L)); }
  else if (st === 'breath') { p.dx = -8 * out; p.rot = -0.12 * out; }
  else if (st === 'slam') { p.dy = e < 0.22 ? -20 * (e / 0.22) : e < h ? -20 * (1 - (e - 0.22) / (h - 0.22)) : 0; p.sy = e < 0.22 ? 1.1 : e < h + 0.08 && e >= h ? 0.86 : 1; p.sx = 2 - p.sy; p.dx = -16 * out; }
  else if (st === 'spin') { p.rot = -6.283 * Math.min(1, e / L); p.dx = -34 * Math.sin(Math.PI * Math.min(1, e / L)); }
  else if (st === 'bite') { p.dx = -26 * out; p.sx = p.sy = 1 + 0.16 * out; }
  return p;
}
function tintPal(pal, col, f) { var p = {}; Object.keys(pal).forEach(function (k) { p[k] = k === 'o' ? pal[k] : mixHex(pal[k], col, f); }); return p; }
/* a foreground strip of ground for the fighters to stand on, colored from the bottom of the backdrop */
function hdGround(g, wi) {
  var d = g.getImageData(0, 104, 320, 12).data, r = 0, gg = 0, b = 0, n = d.length / 4;
  for (var i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
  var base = '#' + [r, gg, b].map(function (v) { return ('0' + Math.round(v / n).toString(16)).slice(-2); }).join('');
  var mid = mixHex(base, '#000000', 0.25), dark = mixHex(base, '#000000', 0.5), lite = mixHex(base, '#ffffff', 0.22), rng = seeded('ground' + wi);
  g.fillStyle = mid; g.fillRect(0, 113, 320, 15);
  g.fillStyle = dark; g.fillRect(0, 121, 320, 7);
  g.fillStyle = lite; g.fillRect(0, 113, 320, 1);
  g.fillStyle = dark; g.fillRect(0, 114, 320, 1);
  for (var k = 0; k < 140; k++) { var x = Math.floor(rng() * 320), y = 115 + Math.floor(rng() * 12); g.fillStyle = rng() < 0.5 ? lite : dark; g.fillRect(x, y, rng() < 0.3 ? 2 : 1, 1); }
}
function hdScene(wi, mode) {
  var k = wi + ':' + (mode === 'day' || mode === 'guard' ? 'day' : 'night'), src = HD.scene[k]; if (!src) return null;
  var im = HDIMG[k]; if (!im) { im = HDIMG[k] = new Image(); im.src = src; }
  if (!im.complete || !im.naturalWidth) return null;
  var key = 'hd:' + wi + ':' + mode; if (SCENE_CACHE[key]) return SCENE_CACHE[key];
  var cv = document.createElement('canvas'); cv.width = 320; cv.height = 128; var g = cv.getContext('2d'); g.drawImage(im, 0, 0, 320, 128);
  g.fillStyle = 'rgba(10,14,28,0.16)'; g.fillRect(0, 0, 320, 128); // a touch darker so the fighters pop
  hdGround(g, wi);
  if (mode === 'guard' || mode === 'boss') { g.globalCompositeOperation = 'multiply'; g.fillStyle = mode === 'guard' ? '#f0a070' : '#c04050'; g.fillRect(0, 0, 320, 128); g.globalCompositeOperation = 'source-over'; }
  return (SCENE_CACHE[key] = cv);
}
function knightTier(L) { return L >= 16 ? 2 : L >= 8 ? 1 : 0; }
function mixHex(h, t, f) { var a = [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }), b = [1, 3, 5].map(function (i) { return parseInt(t.substr(i, 2), 16); }); return '#' + a.map(function (v, i) { return ('0' + Math.round(v + (b[i] - v) * f).toString(16)).slice(-2); }).join(''); }
function ramp4(base) { return [mixHex(base, '#000000', 0.38), base, mixHex(base, '#ffffff', 0.28), mixHex(base, '#ffffff', 0.6)]; }
function palFromMap(map, base) { var p = { o: '#0b0d14', e: base.e || '#ffffff' }; Object.keys(map).forEach(function (ch) { var m = map[ch][0], t = +map[ch][1]; p[ch] = m === 'k' ? base.k : ramp4(base[m] || '#888888')[t]; }); return p; }
var KR = { gold: ['#7a5210', '#c98a1e', '#f2c14e', '#fff0b0'], leather: ['#3a220c', '#6b421a', '#9a6430', '#c8925a'], k: ['#05070d', '#05070d', '#05070d', '#05070d'], w: ['#ffffff', '#ffffff', '#ffffff', '#ffffff'],
  bone: ['#8a7a5a', '#e8dcc0', '#f6efdc', '#ffffff'], wood: ['#4a2a10', '#8a5a2a', '#b88050', '#e0b080'], stone: ['#3a3a40', '#7a7a84', '#a8a8b0', '#e0e0e8'], cord: ['#5a3a1a', '#9a6a3a', '#c09060', '#e0c090'] };
function knightTier(L) { return L >= 16 ? 2 : L >= 8 ? 1 : 0; }
function knightPal(L) {
  var t = knightTier(L), steel = [['#4a5568', '#8e9ab0', '#c3cddd', '#f2f6ff'], ['#33508f', '#7f9be0', '#bcd0ff', '#ffffff'], ['#8a5a14', '#d9a441', '#ffd978', '#fff6d6']][t];
  var red = L >= 16, R4 = Object.assign({}, KR, {
    steel: steel, helm: steel, paul: steel, arm: steel, vamb: steel, greave: steel, knee: steel, gorget: steel, cross: KR.gold,
    tabard: red ? ['#5a0f1c', '#9a1f2a', '#c8323f', '#ff6a72'] : ['#1c3270', '#2f57c4', '#4f7ff0', '#8fb0ff'],
    shield: red ? ['#4a0c16', '#7a1626', '#a8263a', '#e0505e'] : ['#1c3270', '#2a4aa8', '#3f66d0', '#7f9cf0'],
    cape: L >= 20 ? ['#2a0610', '#5a0f1c', '#7a1426', '#b02a37'] : ['#4a0c16', '#8a1a28', '#b8283a', '#e0505e'],
    plume: L >= 15 ? ['#0a5a7a', '#1a9ac0', '#38e0ff', '#c0f8ff'] : ['#7a1020', '#c0283a', '#ff4d5e', '#ffb0b8'] });
  var p = { o: '#0b0d14', e: L >= 10 ? '#5df2ff' : '#9fe7ff' };
  [KNIGHT64.cape.map, KNIGHT64.plain.map].forEach(function (mp) { Object.keys(mp).forEach(function (ch) { p[ch + (mp === KNIGHT64.plain.map ? '' : '')] = (R4[mp[ch][0]] || steel)[+mp[ch][1]]; }); });
  return p;
}
function knightVariant(L) { return L >= 5 ? KNIGHT64.cape : KNIGHT64.plain; }
function knightPalFor(L, v) { var base = knightPal(L), p = { o: base.o, e: base.e }, t = knightTier(L); var tmp = {}; tmp[v === KNIGHT64.cape ? 'cape' : 'plain'] = v; Object.keys(v.map).forEach(function (ch) { p[ch] = knightColor(L, v.map[ch]); }); return p; }
function knightColor(L, mt) {
  var asl = ARM_MAT[mt[0]]; if (asl && S && S.armor && S.armor.eq[asl] && S.armor.own[S.armor.eq[asl]]) return aRamp(S.armor.eq[asl])[+mt[1]];
  var t = knightTier(L), steel = [['#4a5568', '#8e9ab0', '#c3cddd', '#f2f6ff'], ['#33508f', '#7f9be0', '#bcd0ff', '#ffffff'], ['#8a5a14', '#d9a441', '#ffd978', '#fff6d6']][t], red = L >= 16, m = mt[0], i = +mt[1];
  var R4 = { tabard: red ? ['#5a0f1c', '#9a1f2a', '#c8323f', '#ff6a72'] : ['#1c3270', '#2f57c4', '#4f7ff0', '#8fb0ff'], shield: red ? ['#4a0c16', '#7a1626', '#a8263a', '#e0505e'] : ['#1c3270', '#2a4aa8', '#3f66d0', '#7f9cf0'],
    cape: L >= 20 ? ['#2a0610', '#5a0f1c', '#7a1426', '#b02a37'] : ['#4a0c16', '#8a1a28', '#b8283a', '#e0505e'], plume: L >= 15 ? ['#0a5a7a', '#1a9ac0', '#38e0ff', '#c0f8ff'] : ['#7a1020', '#c0283a', '#ff4d5e', '#ffb0b8'], cross: KR.gold };
  return (R4[m] || KR[m] || steel)[i];
}
/* update 28: paper-doll armor. With HD art on and no full class set (3+ pieces) worn, each armor piece you wear
   is drawn onto the Knight from Wave's armor icons. Where they go is found from the sprite itself (head and feet),
   so it lines up on every level look, capes included. */
var _dressAnch = {};
function rowsBox(rows) { var x0 = 99, y0 = 99, x1 = -1, y1 = -1; rows.forEach(function (r, y) { for (var x = 0; x < r.length; x++) if (r[x] !== '.') { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }); return [x0, y0, x1 + 1, y1 + 1]; }
function dressAnchors(hk, rows) {
  if (_dressAnch[hk]) return _dressAnch[hk];
  var top = -1, sx = 0, n = 0, y, x;
  for (y = 0; y < 12 && top < 0; y++) if (/[^.]/.test(rows[y])) top = y;
  for (y = top; y <= top + 6; y++) for (x = 0; x < rows[y].length; x++) if (rows[y][x] !== '.') { sx += x; n++; }
  var cols = []; for (x = 0; x < 64; x++) for (y = 56; y < 64; y++) if (rows[y] && rows[y][x] !== '.') { cols.push(x); break; }
  var gi = 0, gb = -1; for (var i = 0; i < cols.length - 1; i++) if (cols[i + 1] - cols[i] > gb) { gb = cols[i + 1] - cols[i]; gi = i; }
  return (_dressAnch[hk] = { dx: Math.round(sx / Math.max(1, n) - 31.5), dy: top, f1: [cols[0], cols[gi]], f2: [cols[gi + 1], cols[cols.length - 1]] });
}
var DRESS_Z = { shield: [9, 22, 23, 40], breastplate: [18, 12, 42, 33], belt: [19, 32, 41, 38], helmet: [25, 0, 39, 15] };
function dressKnight(hk, hs, base) {
  if (!HD.armor || !S || !S.armor || !S.armor.eq) return base;
  var ids = ASLOTS.map(function (sl) { var id = S.armor.eq[sl]; return id && S.armor.own[id] && HD.armor[id] ? id : ''; });
  if (!ids.join('')) return base;
  var key = 'dress:' + hk + ':' + ids.join('|'); if (_spr[key]) return _spr[key];
  var c = document.createElement('canvas'); c.width = 64; c.height = 64; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(base, 0, 0);
  var A = dressAnchors(hk, hs.rows);
  var put = function (id, sx, sy, sw, sh, z, bottom) {
    var a = HD.armor[id], src = sprite('hda:' + id, a.rows, a.pal, true), w = z[2] - z[0], h = z[3] - z[1], k = Math.min(w / sw, h / sh);
    var dw = Math.max(1, Math.round(sw * k)), dh = Math.max(1, Math.round(sh * k));
    g.drawImage(src, sx, sy, sw, sh, z[0] + Math.floor((w - dw) / 2), bottom ? z[3] - dh : z[1] + Math.floor((h - dh) / 2), dw, dh);
  };
  ['breastplate', 'belt', 'helmet', 'shield'].forEach(function (sl) {
    var id = ids[ASLOTS.indexOf(sl)]; if (!id) return; var b = rowsBox(HD.armor[id].rows), z = DRESS_Z[sl];
    put(id, b[0], b[1], b[2] - b[0], b[3] - b[1], [z[0] + A.dx, z[1] + A.dy, z[2] + A.dx, z[3] + A.dy]);
  });
  var bo = ids[ASLOTS.indexOf('boots')];
  if (bo) { var bb = rowsBox(HD.armor[bo].rows), hw = Math.floor((bb[2] - bb[0]) / 2);
    put(bo, bb[0], bb[1], hw, bb[3] - bb[1], [A.f1[0] - 1, 48, A.f1[1] + 2, 64], true);
    put(bo, bb[0] + hw, bb[1], bb[2] - bb[0] - hw, bb[3] - bb[1], [A.f2[0] - 1, 48, A.f2[1] + 2, 64], true); }
  return (_spr[key] = c);
}
function knightKey(L) { return 'k64:' + (S && S.armor ? ASLOTS.map(function (sl) { var id = S.armor.eq[sl]; return id ? (hdOn() ? id + ',' : aSet(id)) : '-'; }).join('') : '') + knightTier(L) + (L >= 5 ? 'c' : '') + (L >= 10 ? 'g' : '') + (L >= 15 ? 'x' : '') + (L >= 16 ? 'r' : '') + (L >= 20 ? 'd' : '') + (hdOn() ? 'hd' + hdKnightKey(L) : ''); }
function knightSprite(L) { if (hdOn()) { var hk = hdKnightKey(L), hs = HD.knight[hk], base = sprite('hdk:' + hk, hs.rows, hs.pal, true); return /^c\d+$|^base$/.test(hk) ? dressKnight(hk, hs, base) : base; } var v = knightVariant(L); return sprite(knightKey(L), v.rows, knightPalFor(L, v), true); }
function bossSprite(b) { var h = hdOf(b); if (h) return sprite('hd:' + b.id, h.s.rows, h.elite && ELITES[h.elite] ? tintPal(h.s.pal, ELITES[h.elite].pal.b, 0.35) : h.tint ? tintPal(h.s.pal, h.tint, 0.3) : h.s.pal, true); return b.map ? sprite('b:' + b.id, b.art, palFromMap(b.map, b.pal), true) : sprite('b:' + b.id, b.full ? b.art : mirrorRows(b.art), b.pal); }
function eyesOnly(rows) { return rows.map(function (r) { return r.replace(/[^e]/g, '.'); }); }
function bossEyes(b, fr) { if (hdOf(b)) return blankSprite(); if (fr && b.art2) return sprite('be2:' + b.id, eyesOnly(b.art2), b.pal, true); return sprite('be:' + b.id, eyesOnly(b.full ? b.art : mirrorRows(b.art)), b.pal, true); }
function bossSprite2(b) { if (hdOf(b)) return bossSprite(b); return sprite('b2:' + b.id, b.art2, palFromMap(b.map, b.pal), true); }
function knightEyes(L) { if (hdOn()) return blankSprite(); return sprite('ke64' + (L >= 10 ? 'g' : '') + (L >= 5 ? 'c' : ''), eyesOnly(knightVariant(L).rows), { e: L >= 10 ? '#5df2ff' : '#9fe7ff' }, true); }
var RCOL = { F: '#ffd54a', B: '#ff3b3b', M: '#4da3ff', C: '#ff9a3c', K: '#ff7ac8', T: '#ffc933' };

function tone(f0, f1, dur, type, vol, delay) {
  var a = audio(); if (!a) return;
  try {
    var o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + (delay || 0);
    o.type = type || 'square'; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(Math.max(0.0002, (vol || 0.05) * sfxVol()), t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  } catch (e) {}
}
function noise(dur, vol, delay, lowpass) {
  var a = audio(); if (!a) return;
  try {
    var n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter(), t0 = a.currentTime + (delay || 0);
    s.buffer = buf; f.type = 'lowpass'; f.frequency.value = lowpass || 4000; g.gain.value = (vol || 0.08) * sfxVol();
    s.connect(f); f.connect(g); g.connect(a.destination); s.start(t0);
  } catch (e) {}
}
var idleMute = 0;
function sfxVol() { return (S && S.vol ? S.vol.sfx : 0.8) * (performance.now() < idleMute ? 0.45 : 1); }
function sfxSwing(type) {
  if (!S.sound) return; var q = 0.4;
  if (type === 'sling') { noise(0.12, 0.05 * q, 0, 3000); tone(500, 900, 0.08, 'triangle', 0.03 * q); noise(0.06, 0.09 * q, 0.12, 900); }
  else if (type === 'hammer') { tone(180, 90, 0.18, 'square', 0.07 * q); noise(0.12, 0.1 * q, 0, 1500); tone(1320, 1250, 0.25, 'triangle', 0.025 * q, 0.01); }
  else if (type === 'club') { noise(0.14, 0.12 * q, 0, 700); tone(120, 50, 0.16, 'sine', 0.1 * q); }
  else if (type === 'spear') { noise(0.06, 0.08 * q, 0, 5000); tone(700, 300, 0.08, 'sawtooth', 0.03 * q); }
  else if (type === 'staff') { [880, 1175, 1568].forEach(function (f, i) { tone(f, f, 0.16, 'triangle', 0.035 * q, i * 0.05); }); }
  else { noise(0.09, 0.08 * q, 0, 7000); tone(1900, 1500, 0.12, 'sine', 0.03 * q); if (type === 'great') tone(140, 70, 0.14, 'square', 0.05 * q); }
}
function sfx(kind) {
  if (!S.sound) return;
  if (kind === 'slash') { noise(0.14, 0.09, 0, 6000); tone(1000, 180, 0.16, 'sawtooth', 0.04); }
  else if (kind === 'boom') { noise(0.4, 0.14, 0, 900); tone(150, 38, 0.38, 'square', 0.07); }
  else if (kind === 'holy') { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, f, 0.22, 'triangle', 0.05, i * 0.07); }); }
  else if (kind === 'zap') { tone(1400, 260, 0.2, 'square', 0.04); noise(0.18, 0.07, 0.02, 7000); tone(900, 200, 0.14, 'sawtooth', 0.03, 0.08); }
  else if (kind === 'coin') { tone(988, 988, 0.06, 'square', 0.04); tone(1319, 1319, 0.12, 'square', 0.04, 0.06); }
  else if (kind === 'heal') { [440, 554, 659, 880].forEach(function (f, i) { tone(f, f, 0.2, 'sine', 0.06, i * 0.08); }); }
  else if (kind === 'crit') { tone(220, 1100, 0.22, 'square', 0.06); noise(0.2, 0.1, 0.05, 5000); }
  else if (kind === 'hit') { noise(0.1, 0.09, 0, 2500); tone(180, 70, 0.12, 'square', 0.05); }
  else if (kind === 'launch') { tone(320, 760, 0.16, 'square', 0.05); }
}

/* ---------- pixel arena: engine ---------- */
function createArena(cv, o) {
  var ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
  var W = 320, H = 128, FOOT = 116, SC = 2, SZ = 64, KX = 36, BX = 220, bgB = BOSS_BY[o.bossId], L = o.level, rm = reduced();
  var disp = o.getTarget ? o.getTarget() : { key: 'boss', def: bgB, hp: o.bHp, hud: o.hud, won: o.won, escaped: o.escaped }, boss = disp.def;
  var kS = knightSprite(L), kHand = handOf(kS), bS = bossSprite(boss), kW = silhouette(knightKey(L), kS, '#fff'), bW = silhouette('b:' + boss.id, bS, '#fff');
  var wSling = !!(S.weapons && WBY[S.weapons.eq].type === 'sling'), SWING_LEN = wSling ? 0.6 : 0.35, swingT = 1.2, swingA = -1, skillT = {}, appear = 0, busyUntil = 0, wSpr = weaponSprite(S.weapons ? S.weapons.eq : 'w1'), wFlame = S.weapons && WBY[S.weapons.eq].id === 'w12';
  var t = 0, last = 0, raf = 0, dead = false;
  var kHp = o.kHp, bHp = o.bHp, kT = kHp, bT = bHp;
  var shake = 0, flashB = 0, flashK = 0, kx = 0, recoil = 0, pulse = 0, healAura = 0, critFlash = 0, eAtk = null;
  var fx = [], parts = [], floats = [], sched = [], banner = null, trail = [], stars = [], loot = [], pendGold = 0, pendXp = 0;
  for (var i = 0; i < 28; i++) stars.push({ x: Math.random() * W, y: Math.random() * 66, s: Math.random() });
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function at(sec, fn) { sched.push({ t: t + sec, fn: fn }); }
  function burst(x, y, col, n, spd, g) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = rnd(0.3, 1) * spd; parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - spd * 0.2, life: rnd(0.35, 0.7), max: 0.7, col: col, sz: Math.random() < 0.3 ? 3 : 2, g: g == null ? 160 : g }); } }
  function bossC() { return { x: BX + 32, y: FOOT - 34 }; }
  function knightC() { return { x: KX + kx + 32, y: FOOT - 34 }; }
  function shot(col, n, travel, sz, wob) { var b = bossC(), k = knightC(); for (var i = 0; i < n; i++) parts.push({ x: b.x - 14 + rnd(-2, 2), y: b.y - 6 + rnd(-wob, wob), vx: (k.x - b.x + 14) / travel * rnd(0.92, 1.05), vy: rnd(-wob, wob) * 2, life: travel, max: travel, col: col, sz: sz, g: 0 }); }
  function startAtk(st) {
    eAtk = { s: st, t0: t }; var c = (boss.pal && (boss.pal.c || boss.pal.b)) || '#ffffff', e = (boss.pal && boss.pal.e) || '#ff4d63', h = EATK_T[st][0];
    if (st === 'shoot') { at(0.06, function () { shot('#f0e6d0', 1, 0.24, 3, 0); shot('#8a5a2a', 3, 0.24, 2, 0); sfxSwing('spear'); }); }
    else if (st === 'cast') { at(0.1, function () { for (var i = 0; i < 4; i++) at(i * 0.03, function () { shot(e, 2, 0.26, 3, 3); shot('#ffffff', 1, 0.26, 2, 2); }); }); }
    else if (st === 'breath') { for (var i = 0; i < 8; i++) at(0.04 + i * 0.03, function () { shot(Math.random() < 0.5 ? '#ff7a2b' : '#ffd54a', 3, 0.22, 3, 6); }); }
    else if (st === 'slam') { at(h, function () { shake = Math.max(shake, 5); var b = bossC(); for (var i = 0; i < 14; i++) parts.push({ x: b.x - 10 + rnd(-20, 20), y: FOOT - 2, vx: rnd(-160, -40), vy: rnd(-60, -10), life: 0.5, max: 0.5, col: i % 2 ? c : '#d8c8a0', sz: 2, g: 200 }); }); }
    else if (st === 'charge' || st === 'dash') { at(0.05, function () { var b = bossC(); for (var i = 0; i < 6; i++) parts.push({ x: b.x + 20, y: FOOT - 3, vx: rnd(20, 60), vy: rnd(-30, -5), life: 0.4, max: 0.4, col: '#d8c8a0', sz: 2, g: 120 }); }); }
    else if (st === 'spin') { at(0.05, function () { var b = bossC(); burst(b.x, b.y, c, 10, 70, 0); }); }
    else if (st === 'bite') { at(h, function () { var k = knightC(); burst(k.x + 8, k.y - 4, '#ffffff', 5, 40, 0); }); }
    else if (st === 'swoop' || st === 'leap') { at(h, function () { var k = knightC(); burst(k.x + 6, k.y, c, 6, 50); }); }
    else if (st === 'thrust') { at(h, function () { var k = knightC(); burst(k.x + 10, k.y - 6, '#ffffff', 4, 40, 0); }); }
    return h;
  }
  function float(txt, x, y, col, big) { floats.push({ txt: txt, x: x, y: y, vy: -22, life: 1.15, col: col, big: big }); }
  function hit(a) {
    var c = bossC();
    flashB = 0.22; recoil = a.crit ? 9 : 5; if (!a.visual) bT = a.hpAfter; busyUntil = t + 0.5;
    if (!rm) shake = Math.max(shake, a.crit ? 7 : 2.5);
    burst(c.x, c.y, RCOL[a.realm], a.crit ? 22 : 12, 90);
    float((a.crit ? 'CRIT ' : a.weak ? 'WEAK ' : a.affinity ? 'AFFINITY ' : '') + '-' + a.dmg + ' DMG!', c.x, FOOT - 58, a.crit ? '#ffd54a' : a.weak ? '#ff9a3c' : '#ffffff', a.crit);
    if (!a.visual) sfx(a.crit ? 'crit' : 'hit');
    if (a.kill && !a.crit) banner = { txt: a.skill || 'WIPED OUT!', life: 1.1, col: '#5dffa8' };
    if (a.skill) banner = { txt: a.skill, life: 1.1, col: RCOL[a.realm] };
    if (a.phase && !a.crit) banner = { txt: 'ONE SHOT!', life: 1.3, col: '#5dffa8' };
    if (a.crit) { critFlash = 0.18; banner = { txt: a.sword ? 'SWORD OF THE SPIRIT!' : 'CRITICAL HIT!', life: 1.3, col: a.sword ? '#ffd54a' : '#ff4d63' }; }
    if (a.kAfter > a.kBefore) { kT = a.kAfter; healAura = 1; float('+HEAL', knightC().x, FOOT - 58, '#5dffa8', false); }
  }
  function ring(x, y, col, r1, dur, w) { fx.push({ t0: t, dur: dur, draw: function (p) { ctx.strokeStyle = col; ctx.globalAlpha = 1 - p; ctx.lineWidth = w || 3; ctx.beginPath(); ctx.arc(x, y, 4 + r1 * p, 0, 6.283); ctx.stroke(); ctx.globalAlpha = 1; } }); }
  function beam(x, col, dur, w) { fx.push({ t0: t, dur: dur, draw: function (p) { var ww = w * (1 - p * 0.6); ctx.globalAlpha = 1 - p * 0.8; ctx.fillStyle = col; ctx.fillRect(x - ww / 2, 0, ww, FOOT); ctx.fillStyle = '#fff'; ctx.fillRect(x - ww / 5, 0, ww * 0.4, FOOT); ctx.globalAlpha = 1; } }); }
  function bolt(x1, y1, x2, y2, col, dur) {
    var pts = [[x1, y1]], n = 6; for (var i = 1; i < n; i++) pts.push([x1 + (x2 - x1) * i / n + rnd(-9, 9), y1 + (y2 - y1) * i / n]); pts.push([x2, y2]);
    fx.push({ t0: t, dur: dur, draw: function (p) { ctx.globalAlpha = 1 - p; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); pts.forEach(function (q, i) { i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1; } });
  }
  function proj(x1, y1, x2, y2, dur, drawFn, onHit) {
    var f = { t0: t, dur: dur, draw: function (p) { var e = p * p * (3 - 2 * p), x = x1 + (x2 - x1) * e, y = y1 + (y2 - y1) * e - Math.sin(p * 3.14) * 6; drawFn(x, y, p); if (Math.random() < 0.5) parts.push({ x: x, y: y, vx: rnd(-10, 10), vy: rnd(-10, 10), life: 0.3, max: 0.3, col: drawFn.col || '#fff', sz: 2, g: 0 }); } };
    fx.push(f); at(dur, onHit);
  }
  function stoneAt(x, y) { ctx.fillStyle = '#0b0d14'; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.fillStyle = '#a8a8b0'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#e0e0e8'; ctx.fillRect(x - 2, y - 2, 2, 2); }
  function gearAt(x, y, p) { ctx.save(); ctx.translate(x, y); ctx.rotate(p * 14); ctx.fillStyle = '#ff9a3c'; ctx.fillRect(-4, -4, 8, 8); ctx.fillRect(-7, -2, 14, 4); ctx.fillRect(-2, -7, 4, 14); ctx.fillStyle = '#3a1d05'; ctx.fillRect(-2, -2, 4, 4); ctx.restore(); }
  function starAt(x, y, p) { ctx.save(); ctx.translate(x, y); ctx.rotate(p * 9); ctx.fillStyle = '#ff7ac8'; ctx.fillRect(-2, -8, 4, 16); ctx.fillRect(-8, -2, 16, 4); ctx.fillStyle = '#5dffa8'; ctx.fillRect(-5, -5, 3, 3); ctx.fillRect(2, -5, 3, 3); ctx.fillRect(-5, 2, 3, 3); ctx.fillRect(2, 2, 3, 3); ctx.restore(); }
  function runeAt(x, y, p) { ctx.globalAlpha = Math.min(1, p * 4) * (1 - Math.max(0, p - 0.7) * 3); ctx.strokeStyle = '#4da3ff'; ctx.lineWidth = 2; ctx.strokeRect(x - 7, y - 7, 14, 14); ctx.fillStyle = '#bfe1ff'; ctx.fillRect(x - 1, y - 5, 2, 10); ctx.fillRect(x - 4, y - 1, 8, 2); ctx.globalAlpha = 1; }

  var ATK = {
    F: function (a) {
      var k = knightC(), b = bossC(); sfx('holy'); ring(k.x, k.y, '#ffd54a', 38, 0.6, 3); at(0.12, function () { ring(k.x, k.y, '#fff3b0', 52, 0.55, 2); });
      at(0.35, function () { beam(b.x, '#ffd54a', 0.55, 30); burst(b.x, FOOT - 6, '#fff3b0', 14, 70, -40); });
      at(0.5, function () { hit(a); });
    },
    B: function (a) {
      sfx('slash'); var t0 = t, dist = BX - KX - 58, last = -1;
      fx.push({ t0: t, dur: 0.75, draw: function (p) { var tt = p * 0.75; kx = tt < 0.16 ? dist * (tt / 0.16) : tt < 0.4 ? dist : dist * (1 - (tt - 0.4) / 0.35); if (kx < 0) kx = 0; if (tt < 0.4 && tt - last > 0.025) { last = tt; trail.push({ x: KX + kx, t: t }); } if (p >= 0.99) kx = 0; } });
      at(0.17, function () {
        var b = bossC(); fx.push({ t0: t, dur: 0.3, draw: function (p) { ctx.globalAlpha = 1 - p; ctx.strokeStyle = '#ff2a2a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(b.x - 30, b.y - 30 + p * 6); ctx.lineTo(b.x + 30, b.y + 30 + p * 6); ctx.stroke(); ctx.strokeStyle = '#ffd0c0'; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1; } });
        burst(b.x, b.y, '#ff3b3b', 10, 110); hit(a);
      });
    },
    M: function (a) {
      var b = bossC(); sfx('zap');
      [[-34, 18], [0, 8], [34, 22]].forEach(function (r, i) { at(i * 0.06, function () { fx.push({ t0: t, dur: 0.7, draw: function (p) { runeAt(b.x + r[0], r[1] + 8, p); } }); }); });
      [[-30, 0.3], [0, 0.38], [30, 0.46]].forEach(function (r) { at(r[1], function () { bolt(b.x + r[0], 0, b.x + rnd(-6, 6), b.y + 10, '#7fc4ff', 0.28); burst(b.x + r[0] * 0.3, b.y, '#4da3ff', 5, 70); }); });
      at(0.48, function () { sfx('zap'); hit(a); });
    },
    C: function (a) {
      var k = knightC(), b = bossC(); sfx('launch');
      proj(k.x + 24, k.y - 6, b.x - 8, b.y, 0.42, gearAt, function () {
        sfx('boom'); fx.push({ t0: t, dur: 0.4, draw: function (p) { var r = 6 + p * 26; ctx.globalAlpha = 1 - p; ctx.fillStyle = '#ffb347'; ctx.fillRect(b.x - r / 2, b.y - r / 2, r, r); ctx.fillStyle = '#fff3b0'; ctx.fillRect(b.x - r / 4, b.y - r / 4, r / 2, r / 2); ctx.globalAlpha = 1; } });
        burst(b.x, b.y, '#ff9a3c', 20, 120); hit(a);
      });
    },
    K: function (a) {
      var k = knightC(), b = bossC(); sfx('heal'); ring(k.x, k.y, '#5dffa8', 44, 0.7, 3);
      proj(k.x + 24, k.y, b.x - 8, b.y, 0.4, starAt, function () { ring(b.x, b.y, '#ff7ac8', 40, 0.5, 4); burst(b.x, b.y, '#ff7ac8', 16, 100); hit(a); });
    },
    T: function (a) {
      var b = bossC(); sfx('coin');
      for (var i = 0; i < 9; i++) (function (i) {
        var dl = i * 0.07, tx = b.x + rnd(-26, 26), ty = b.y + rnd(-18, 18);
        at(dl, function () {
          var sx = tx - 70 - rnd(0, 40), sy = -10; fx.push({ t0: t, dur: 0.32, draw: function (p) { var x = sx + (tx - sx) * p, y = sy + (ty - sy) * p; ctx.fillStyle = '#ffc933'; ctx.fillRect(x - 3, y - 3, 7, 7); ctx.fillStyle = '#fff3b0'; ctx.fillRect(x - 1, y - 2, 2, 4); parts.push({ x: x, y: y, vx: -20, vy: -10, life: 0.25, max: 0.25, col: '#ff9a3c', sz: 2, g: 0 }); } });
          at(0.32, function () { burst(tx, ty, '#ffc933', 6, 70); if (i % 3 === 0) sfx('coin'); if (i === 8) hit(a); });
        });
      })(i);
    }
  };

  function drawBg() {
    var md = sceneMode(); ctx.drawImage(paintScene(worldN() - 1, md), 0, 0);
    var tt = rm ? 0 : t;
    if (md === 'night') { stars.forEach(function (s0, i) { if (s0.y > 56 || i % 2) return; ctx.globalAlpha = 0.25 + 0.6 * (Math.sin(tt * 2 + s0.x) * 0.5 + 0.5); ctx.fillStyle = '#fff'; ctx.fillRect(Math.floor(s0.x), Math.floor(s0.y), 1, 1); }); ctx.globalAlpha = 1; }
    else if (md === 'day') {
      for (var i = 0; i < 3; i++) { var cx = ((tt * 3 + i * 137) % 380) - 40, cy = 12 + i * 10; ctx.globalAlpha = 0.85; ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(cx), cy, 24, 4); ctx.fillRect(Math.round(cx) + 4, cy - 3, 12, 3); ctx.fillRect(Math.round(cx) + 14, cy - 2, 6, 2); ctx.fillStyle = '#d8e4ee'; ctx.fillRect(Math.round(cx) + 2, cy + 3, 20, 1); }
      ctx.globalAlpha = 1;
    } else {
      for (var e = 0; e < 12; e++) { var ex = (e * 29 + tt * (6 + e % 4 * 3)) % W, ey = FOOT - ((tt * (10 + e % 3 * 5) + e * 17) % 96); ctx.globalAlpha = 0.35 + 0.4 * ((e * 7) % 3) / 2; ctx.fillStyle = e % 3 ? '#ffb040' : '#ff6a2a'; ctx.fillRect(Math.round(ex), Math.round(ey), 1, e % 4 ? 1 : 2); }
      ctx.globalAlpha = 1;
    }
  }
  function drawBar(x, y, w, frac, col, lab) {
    ctx.fillStyle = '#0a0d16'; ctx.fillRect(x - 2, y - 2, w + 4, 10); ctx.fillStyle = '#39415c'; ctx.fillRect(x, y, w, 6);
    ctx.fillStyle = col; ctx.fillRect(x, y, Math.max(0, Math.round(w * frac)), 6); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x, y, Math.max(0, Math.round(w * frac)), 2);
    ctx.fillStyle = '#fff'; ctx.font = '6px "Press Start 2P", monospace'; ctx.fillText(lab, x, y + 17);
  }
  function drawKnight() {
    var fr = Math.floor(t * 4) % 4, bob = rm ? 0 : [0, 1, 2, 1][fr], lunge = swingA >= 0 && swingA < 0.35 ? [0, 2, 8, 4][Math.min(3, Math.floor(swingA / 0.0875))] : 0;
    var x = KX + kx + lunge, y = FOOT - SZ;
    if (S.knight && S.knight.down) { ctx.save(); ctx.globalAlpha = 0.55; ctx.translate(x + 32, FOOT - 10); ctx.rotate(-Math.PI / 2); ctx.drawImage(kS, -32, -40, 64, 64); ctx.restore(); ctx.fillStyle = '#ff6a5f'; ctx.font = '7px "Press Start 2P", monospace'; ctx.fillText('FALLEN', x + 8, FOOT - 46); return; }
    ctx.globalAlpha = 0.3; ctx.fillStyle = '#000'; ctx.fillRect(x + 12, FOOT - 3, 40, 4); ctx.globalAlpha = 1;
    if (L >= 15 || healAura > 0) { var ar = 40 + (rm ? 0 : Math.sin(t * 3) * 3); ctx.globalAlpha = (L >= 15 ? 0.16 : 0) + healAura * 0.28; ctx.fillStyle = healAura > 0 ? '#5dffa8' : '#38e0ff'; ctx.beginPath(); ctx.arc(x + 32, y + 36, ar, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1; }
    trail.forEach(function (tr) { var age = t - tr.t; if (age < 0.25) { ctx.globalAlpha = 0.35 * (1 - age / 0.25); ctx.drawImage(kW, Math.round(tr.x), y, SZ, SZ); } }); ctx.globalAlpha = 1;
    relicOrbs(x, y, true);
    // 4-frame breathing: the upper body moves, the legs stay planted
    var kg = awakenGlow(); if (kg) { ctx.save(); ctx.shadowColor = kg; ctx.shadowBlur = rm ? 6 : 8 + Math.sin(t * 3) * 4; }
    ctx.drawImage(kS, 0, 0, 64, 45, x, y + bob, 64, 45); ctx.drawImage(kS, 0, 45, 64, 19, x, y + 45, 64, 19);
    if (kg) ctx.restore();
    ctx.save(); ctx.shadowColor = '#5df2ff'; ctx.shadowBlur = rm ? 4 : 5 + Math.sin(t * 4) * 3; ctx.drawImage(knightEyes(L), 0, 0, 64, 45, x, y + bob, 64, 45); ctx.restore();
    if (flashK > 0) { ctx.globalAlpha = Math.min(1, flashK * 5); ctx.drawImage(kW, x, y, SZ, SZ); ctx.globalAlpha = 1; }
    if (L >= 25 && !hdOn()) { ctx.fillStyle = '#ffd54a'; ctx.fillRect(x + 25, y + 2 + bob, 15, 3); ctx.fillRect(x + 25, y - 2 + bob, 3, 4); ctx.fillRect(x + 31, y - 4 + bob, 3, 6); ctx.fillRect(x + 37, y - 2 + bob, 3, 4); }
    // equipped weapon in hand, 4-frame swing
    var isSling = wSling, hx = x + kHand.x, hy = y + kHand.y + bob, ang = 0.35 + (rm ? 0 : Math.sin(t * (isSling ? 3.2 : 2)) * (isSling ? 0.28 : 0.06));
    if (swingA >= 0 && swingA < SWING_LEN) ang = isSling ? (swingA < 0.45 ? -0.6 + swingA / 0.45 * Math.PI * 4 : 1.25) : [-0.9, -1.3, 1.5, 0.8][Math.min(3, Math.floor(swingA / 0.0875))];
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang);
    if (L >= 10 || wFlame) { ctx.shadowColor = wFlame ? '#ff7a2b' : '#7fe9ff'; ctx.shadowBlur = rm ? 4 : 7 + Math.sin(t * 5) * 3; }
    ctx.drawImage(wSpr, -8, isSling ? -40 : -32, 16, 44); ctx.restore();
    if (!rm && wFlame && Math.random() < 0.4) parts.push({ x: hx + Math.sin(ang) * 20 + rnd(-3, 3), y: hy - Math.cos(ang) * 20, vx: rnd(-4, 4), vy: -20, life: 0.4, max: 0.4, col: Math.random() < 0.5 ? '#ff7a2b' : '#ffd54a', sz: 2, g: 0 });
    relicOrbs(x, y, false);
  }
  // relic orbs circle the Knight's waist like a ring: the back half is drawn behind him, the front half in front
  function relicOrbs(x, y, back) {
    (o.relics || []).forEach(function (c, i) {
      var a = (rm ? 1.2 : t * 1.6) + i * 2.09, behind = Math.sin(a) < 0; if (behind !== back) return;
      var ox = Math.round(x + 32 + Math.cos(a) * 30), oy = Math.round(y + 40 + Math.sin(a) * 7), s = behind ? 4 : 5;
      ctx.globalAlpha = behind ? 0.6 : 1; ctx.fillStyle = '#0b0d14'; ctx.fillRect(ox - 3, oy - 3, s + 2, s + 2); ctx.fillStyle = c; ctx.fillRect(ox - 2, oy - 2, s, s); ctx.fillStyle = '#fff'; ctx.fillRect(ox - 1, oy - 1, 2, 2); ctx.globalAlpha = 1;
    });
  }
  function drawBoss() {
    var ps = eAtk && !rm ? atkPose(eAtk.s, t - eAtk.t0) : null;
    var fr = Math.floor(t * 4 + 2) % 4, fl = boss.float && !rm ? Math.sin(t * 1.8) * 5 - 6 : 0, br = rm ? 0 : [0, 1, 2, 1][fr], x = BX + recoil + (ps ? Math.round(ps.dx) : 0), y = FOOT - SZ + fl + (ps ? Math.round(ps.dy) : 0);
    var al = appear > 0 ? 1 - appear : 1;
    ctx.globalAlpha = 0.3; ctx.fillStyle = '#000'; ctx.fillRect(BX + 10, FOOT - 3, 44, 4); ctx.globalAlpha = 1;
    if (disp.won || disp.escaped) { ctx.globalAlpha = 0.35; ctx.drawImage(bS, BX, FOOT - 54, SZ, 54); ctx.globalAlpha = 1; ctx.fillStyle = disp.won ? '#ffd54a' : '#ff6a5f'; ctx.font = '8px "Press Start 2P", monospace'; ctx.fillText(disp.won ? 'DEFEATED' : 'ESCAPED', BX, 46); return; }
    if (!rm && boss.pal && Math.random() < 0.2) { var up = boss.id !== 'leviathan'; parts.push({ x: BX + 8 + Math.random() * 48, y: up ? FOOT - 6 - Math.random() * 30 : FOOT - 36, vx: (Math.random() - 0.5) * 8, vy: up ? -(10 + Math.random() * 16) : 10, life: 0.6 + Math.random() * 0.6, max: 1.2, col: boss.pal.c, sz: 1, g: up ? 0 : 60 }); }
    if (disp.elite && !rm) { var ec = ELITES[disp.elite].pal.c; ctx.globalAlpha = 0.18 + 0.08 * Math.sin(t * 5); ctx.fillStyle = ec; ctx.beginPath(); ctx.arc(x + 32, y + 36, 34, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1; if (Math.random() < 0.5) parts.push({ x: x + 6 + Math.random() * 52, y: y + 20 + Math.random() * 40, vx: (Math.random() - 0.5) * 10, vy: -12 - Math.random() * 14, life: 0.7, max: 0.7, col: ec, sz: 2, g: 0 }); }
    ctx.globalAlpha = al;
    var fr2 = !!(boss.art2 && !rm && Math.floor(t * 2.2) % 2), bImg = fr2 ? bossSprite2(boss) : bS;
    var tf = ps && (ps.rot || ps.sx !== 1 || ps.sy !== 1); if (tf) { var py = ps.rot ? y + 34 : y + 64; ctx.save(); ctx.translate(x + 32, py); ctx.rotate(ps.rot); ctx.scale(ps.sx, ps.sy); ctx.translate(-x - 32, -py); }
    ctx.drawImage(bImg, 0, 0, 64, 40, x, y + br + 4 * (1 - al), 64, 40); ctx.drawImage(bImg, 0, 40, 64, 24, x, y + 40 + 4 * (1 - al), 64, 24);
    ctx.save(); ctx.shadowColor = boss.pal.e; ctx.shadowBlur = rm ? 4 : 6 + Math.sin(t * 4) * 4; ctx.drawImage(bossEyes(boss, fr2), 0, 0, 64, 40, x, y + br, 64, 40); ctx.restore();
    if (tf) ctx.restore();
    ctx.globalAlpha = 1;
    if (flashB > 0) { ctx.globalAlpha = Math.min(1, flashB * 5); ctx.drawImage(bW, x, y, SZ, SZ); ctx.globalAlpha = 1; }
  }
  function shatter() {
    var w = bS.width, h = bS.height, d; try { d = bS.getContext('2d').getImageData(0, 0, w, h).data; } catch (e) { return; }
    var ox = BX + recoil, oy = FOOT - h;
    for (var y = 0; y < h; y += 2) for (var x = 0; x < w; x += 2) {
      var i = (y * w + x) * 4; if (d[i + 3] < 40 || Math.random() < 0.35) continue;
      parts.push({ x: ox + x, y: oy + y, vx: (x - w / 2) * rnd(2, 4.5) + rnd(-12, 12), vy: (y - h * 0.65) * rnd(1.5, 3) - rnd(40, 90), life: rnd(0.55, 1), max: 1, col: 'rgb(' + d[i] + ',' + d[i + 1] + ',' + d[i + 2] + ')', sz: Math.random() < 0.25 ? 3 : 2, g: 260 });
    }
  }
  function spill(n, kind) {
    var c = bossC();
    for (var i = 0; i < n; i++) loot.push({ kind: kind, x: c.x + rnd(-8, 8), y: c.y + rnd(-6, 6), vx: rnd(-70, 50), vy: rnd(-150, -80), age: -i * 0.03, bounced: false });
  }
  function drawLoot(dt) {
    var k = knightC();
    loot = loot.filter(function (o) {
      o.age += dt; if (o.age < 0) return true;
      if (o.age < 0.75) { o.vy += 420 * dt; o.x += o.vx * dt; o.y += o.vy * dt; if (o.y > FOOT - 4 && o.vy > 0) { o.y = FOOT - 4; o.vy *= o.bounced ? -0.2 : -0.45; o.vx *= 0.6; o.bounced = true; } }
      else { var p = Math.min(1, (o.age - 0.75) * 2.6); o.x += (k.x - o.x) * p; o.y += (k.y - 10 - o.y) * p; if (p >= 1 || Math.abs(o.x - k.x) < 4) { if (o.kind === 'coin' && Math.random() < 0.3) sfx('coin'); burst(k.x, k.y - 10, o.kind === 'coin' ? '#ffd54a' : '#7ad7ff', 2, 30, 0); return false; } }
      var spin = Math.abs(Math.sin(o.age * 12));
      if (o.kind === 'coin') { var cw = Math.max(1, Math.round(5 * spin)); ctx.fillStyle = '#b8860b'; ctx.fillRect(Math.round(o.x - cw / 2), Math.round(o.y - 3), cw, 6); ctx.fillStyle = '#ffd54a'; ctx.fillRect(Math.round(o.x - cw / 2), Math.round(o.y - 3), Math.max(1, cw - 1), 5); if (cw > 2) { ctx.fillStyle = '#fff3b0'; ctx.fillRect(Math.round(o.x - cw / 2) + 1, Math.round(o.y - 2), 1, 2); } }
      else { ctx.globalAlpha = 0.35; ctx.fillStyle = '#7ad7ff'; ctx.fillRect(Math.round(o.x) - 3, Math.round(o.y) - 3, 7, 7); ctx.globalAlpha = 1; ctx.fillStyle = '#bff0ff'; ctx.fillRect(Math.round(o.x) - 2, Math.round(o.y) - 2, 4, 4); ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(o.x) - 1, Math.round(o.y) - 1, 2, 2); }
      return true;
    });
  }
  function drawCamp(tt) {
    var k = knightC(), x = Math.round(k.x + 20), y = FOOT - 2;
    ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x - 6, y - 2, 12, 3); ctx.fillStyle = '#3a2410'; ctx.fillRect(x - 5, y - 1, 10, 1);
    var fl = Math.floor(tt * 8) % 3, hs = [7, 9, 8][fl];
    ctx.fillStyle = '#ff6a1a'; ctx.fillRect(x - 3, y - 2 - hs + 3, 6, hs - 3); ctx.fillStyle = '#ffd23d'; ctx.fillRect(x - 2, y - hs + 2, 4, hs - 4); ctx.fillStyle = '#fff3b0'; ctx.fillRect(x - 1, y - 4, 2, 2);
    ctx.globalAlpha = 0.18 + 0.05 * fl; ctx.fillStyle = '#ffb040'; ctx.beginPath(); ctx.arc(x, y - 4, 18, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1;
    if (fl === 0 && Math.random() < 0.3) parts.push({ x: x + rnd(-2, 2), y: y - hs, vx: rnd(-6, 6), vy: rnd(-30, -18), life: 0.8, max: 0.8, col: '#ffb040', sz: 1, g: 0 });
  }
  function swapTarget(nt) {
    var c = bossC();
    if (rm) burst(c.x, c.y, boss.pal ? boss.pal.b : '#fff', 18, 90);
    else { shatter(); burst(c.x, c.y, '#ffffff', 14, 120); ring(c.x, c.y, '#ffd54a', 34, 0.45, 2); shake = Math.max(shake, 3); sfx('boom'); spill(Math.min(14, 4 + Math.ceil((pendGold || 2) / 2)), 'coin'); if (pendXp) spill(Math.min(10, 3 + Math.ceil(pendXp / 10)), 'xp'); }
    float('+' + (pendGold || '') + ' G', c.x, FOOT - 60, '#ffd54a', false);
    if (pendXp) float('+' + pendXp + ' XP', c.x, FOOT - 72, '#7ad7ff', false);
    pendGold = 0; pendXp = 0;
    disp = nt; boss = nt.def; bS = bossSprite(boss); bW = silhouette('b:' + boss.id, bS, '#fff'); bHp = 1; bT = nt.hp; appear = 1;
  }
  function idleFrame(dt) {
    appear = Math.max(0, appear - dt * 3);
    if (!o.getTarget) return;
    if (!sched.length && t > busyUntil) { var nt = o.getTarget(); if (nt.key !== disp.key) swapTarget(nt); else disp = nt; }
    if (swingA >= 0) { swingA += dt; if (swingA > SWING_LEN) swingA = -1; }
  }
  function frame(now) {
    if (dead) return;
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now; t += dt;
    sched = sched.filter(function (s) { if (t >= s.t) { s.fn(); return false; } return true; });
    idleFrame(dt);
    kHp += (kT - kHp) * Math.min(1, dt * 4); bHp += (bT - bHp) * Math.min(1, dt * 4);
    flashB = Math.max(0, flashB - dt); flashK = Math.max(0, flashK - dt); recoil = recoil > 0 ? Math.max(0, recoil - dt * 40) : Math.min(0, recoil + dt * 40); healAura = Math.max(0, healAura - dt * 0.7); critFlash = Math.max(0, critFlash - dt);
    shake = Math.max(0, shake - dt * 14);
    ctx.save(); ctx.clearRect(0, 0, W, H);
    if (shake > 0.2) ctx.translate(Math.round(rnd(-shake, shake)), Math.round(rnd(-shake, shake)));
    drawBg(); drawBoss(); drawKnight();
    fx = fx.filter(function (f) { var p = (t - f.t0) / f.dur; if (p >= 1) { f.draw(1); return false; } f.draw(Math.max(0, p)); return true; });
    drawLoot(dt);
    if (S.knight && S.knight.camp && !S.knight.down) drawCamp(t);
    parts = parts.filter(function (p) { p.life -= dt; if (p.life <= 0) return false; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; ctx.globalAlpha = Math.min(1, p.life / p.max * 1.5); ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.sz, p.sz); ctx.globalAlpha = 1; return true; });
    drawBar(8, 8, 96, kHp, kHp < 0.4 ? '#ff6a5f' : '#5dffa8', 'KNIGHT'); drawBar(216, 8, 96, bHp, '#ff4d63', disp.key.indexOf('boss') === 0 ? 'BOSS' : 'ENEMY');
    var topEl = document.getElementById('arenaTop'); if (topEl) { var th = arenaTopHtml(); if (topEl._h !== th) { topEl._h = th; topEl.innerHTML = th; } }
    floats = floats.filter(function (f) { f.life -= dt; if (f.life <= 0) return false; f.y += f.vy * dt; ctx.globalAlpha = Math.min(1, f.life * 2); ctx.font = (f.big ? '9px' : '7px') + ' "Press Start 2P", monospace'; var w = ctx.measureText(f.txt).width, x = Math.max(4, Math.min(W - w - 4, f.x - w / 2)); ctx.fillStyle = '#10131c'; ctx.fillText(f.txt, x + 1, f.y + 1); ctx.fillStyle = f.col; ctx.fillText(f.txt, x, f.y); ctx.globalAlpha = 1; return true; });
    if (banner) { banner.life -= dt; if (banner.life <= 0) banner = null; else { var s2 = rm ? 1 : 1 + Math.sin(t * 20) * 0.04; ctx.font = '10px "Press Start 2P", monospace'; var bw = ctx.measureText(banner.txt).width; ctx.fillStyle = '#10131c'; ctx.fillText(banner.txt, (W - bw) / 2 + 1, 37 * s2); ctx.fillStyle = banner.col; ctx.fillText(banner.txt, (W - bw) / 2, 36 * s2); } }
    if (critFlash > 0) { ctx.globalAlpha = critFlash * 2.2; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    ctx.restore();
    if (!document.body.contains(cv)) { dead = true; return; }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return {
    play: function (a) {
      if (!a) return;
      if (a.kill) { pendGold += (a.loot && a.loot.gold) || 0; pendXp += a.xp || 0; }
      if (rm) { at(0.05, function () { hit(a); }); return; }
      if (a.crit) at(0, function () { flashK = 0.25; });
      ATK[a.realm](a);
    },
    enemyHit: function (ev) {
      if (dead) return;
      if (rm) { kT = ev.kAfter; return; }
      var st = atkStyle(boss.id), hitAt = startAtk(st);
      at(hitAt, function () { flashK = 0.2; kT = ev.kAfter; var k = knightC(); burst(k.x, k.y, '#ff4d63', 6, 60); float('-' + ev.dmg + ' HP' + (ev.tag || ''), k.x, FOOT - 58, ev.el === 'poison' ? '#9dff5a' : ev.el === 'fire' ? '#ff8a2b' : ev.el === 'electric' ? '#6ad0ff' : '#ff6a5f', false); if (ev.stolen) float('-' + ev.stolen + ' G STOLEN', k.x + 10, FOOT - 70, '#c77dff', false); sfx('hit');
        if (ev.fell) banner = { txt: 'KNIGHT DOWN!', life: 2, col: '#ff4d63' }; });
    },
    idleHit: function (ev) {
      if (ev.killed) pendGold += ev.gold || 0;
      if (knightInit().down) return;
      if (dead || disp.won || disp.escaped) return;
      busyUntil = t + (wSling ? 0.75 : 0.45);
      if (ev.kind === 'swing') {
        if (rm) { bT = ev.killed ? 0 : ev.hpAfter; return; }
        swingA = 0;
        if (wSling) { sfx('launch'); at(0.42, function () { var kc = knightC(), bc = bossC(); proj(kc.x + 14, kc.y - 16, bc.x - 6, bc.y, 0.18, stoneAt, function () {}); }); }
        at(wSling ? 0.6 : 0.2, function () { flashB = 0.12; recoil = 3; var c = bossC(); burst(c.x - 10, c.y, '#ffffff', 4, 50); sfxSwing(WBY[S.weapons.eq].type); if (!ev.quiet) float('-' + ev.dmg + (ev.crit ? ' CRIT' : ''), c.x, FOOT - 50, ev.crit ? '#ffd23d' : '#c9d4ee', false); if (ev.weak) float('WEAK!', c.x + 8, FOOT - 64, '#7dff7a', false); bT = ev.killed ? 0 : ev.hpAfter; });
      } else {
        idleMute = performance.now() + 1600;
        if (rm) { bT = ev.killed ? 0 : ev.hpAfter; return; }
        ATK[ev.kind]({ realm: ev.kind, dmg: ev.dmg, skill: SKILLS[ev.kind].name.toUpperCase(), hpAfter: ev.killed ? 0 : ev.hpAfter, kBefore: 1, kAfter: 1 });
      }
    },
    destroy: function () { dead = true; cancelAnimationFrame(raf); }
  };
}
var ARENA = null, ovArena = null, ovTimer = null;
function equippedColors() { return S.equip.filter(function (id) { return id && isComplete(id); }).map(function (id) { var r = RBY[id]; return getComputedStyle(document.documentElement).getPropertyValue(RAR[r.rarity].v).trim() || '#fff'; }); }
function arenaOpts(bHp, kHp) {
  var b = ensureBoss();
  return { bossId: b.bid, level: levelInfo(S.xp).level, kHp: kHp == null ? knightHpFrac(b) : kHp, bHp: bHp == null ? idleTarget().hp : bHp, relics: equippedColors(), getTarget: idleTarget, won: b.status === 'won', escaped: b.status === 'escaped', hud: b.status === 'won' ? 'BOSS DOWN' : 'RAID ' + Math.min(3, b.steps.filter(Boolean).length + 1) + '/3' };
}
function drawAvatar() { var c = $('#hudAv'); if (!c) return; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 24, 24); g.drawImage(knightSprite(levelInfo(S.xp).level), 0, 0); }
function stopArena() { if (focArena) return; if (ARENA) { ARENA.destroy(); ARENA = null; } }
function initArena() {
  if (focArena) return; // update 65: the Focus Battle arena owns the fight while it is open
  var cv = $('#arenaCv'); if (!cv) return;
  var a = pendingAtk; pendingAtk = null;
  ARENA = createArena(cv, a ? arenaOpts(a.hpBefore, a.kBefore) : arenaOpts());
  if (a) setTimeout(function () { if (ARENA) ARENA.play(a); }, 350);
}
function battleOv(atk) {
  var el = $('#arena-ov'); if (!el) return;
  if (focArena) { if (atk) focArena.play(atk); return; }
  var hc = $('#arenaCv');
  if (atk && hc) { var rc = hc.getBoundingClientRect(); if (rc.top >= 0 && rc.bottom <= window.innerHeight) { stopArena(); ARENA = createArena(hc, arenaOpts(atk.hpBefore, atk.kBefore)); ARENA.play(atk); return; } }
  if (ovArena) { ovArena.destroy(); ovArena = null; } clearTimeout(ovTimer);
  if (!atk) { el.hidden = true; el.innerHTML = ''; return; }
  var b = ensureBoss(), boss = bossOf(b);
  el.hidden = false;
  el.innerHTML = '<div class="arena-card"><canvas id="ovCv" class="arena-cv" width="320" height="128" aria-hidden="true"></canvas><div class="arena-names"><span>Knight</span><span>' + esc(idleTarget().name) + '</span></div></div>';
  ovArena = createArena($('#ovCv'), arenaOpts(atk.hpBefore, atk.kBefore)); ovArena.play(atk);
  ovTimer = setTimeout(function () { if (ovArena) { ovArena.destroy(); ovArena = null; } el.hidden = true; el.innerHTML = ''; }, reduced() ? 1500 : 2900);
}
/* update 65: Focus Battle. A small Start button on a Daily Quest opens a focus timer (5 / 15 / 25 min or the quest's own length).
   Your Knight fights in a little arena while it runs (the real idle fight when it runs on this device, practice swings when not).
   When time is up, or on "Done early", the quest's Claim button lights up right there. It pays nothing extra: the reward is the
   quest itself. Focus minutes are counted in S.stats.focusMin (Status > Record). The timer is a real-clock end time kept only on this
   device (localStorage key FOC_KEY, never in the save), so an iPad going to sleep or a reload doesn't lose it. */
var FOC_KEY = 'wave-quest-board-v1-focus', FOC = null, focTick = null, focArena = null, focPractice = 0;
function focLoad() { try { var f = JSON.parse(localStorage.getItem(FOC_KEY) || 'null'); FOC = f && f.id && f.d === todayStr() ? f : null; } catch (e) { FOC = null; } }
function focSave() { try { if (FOC) localStorage.setItem(FOC_KEY, JSON.stringify(FOC)); else localStorage.removeItem(FOC_KEY); } catch (e) {} }
function focLeft() { return FOC && FOC.end ? Math.max(0, Math.ceil((FOC.end - Date.now()) / 1000)) : 0; }
function focOpen(id) {
  var t = todayStr(), day = ensureDay(t); if (day.done.indexOf(id) >= 0) return;
  if (!FOC || FOC.id !== id) { FOC = { id: id, d: t, end: 0, mins: 0, fin: false }; focSave(); }
  focDraw();
}
function focStart(mins) { if (!FOC) return; FOC.mins = mins; FOC.end = Date.now() + mins * 60000; FOC.fin = false; focSave(); tick(0.5); focDraw(); }
function focCount(sec) { if (sec > 30) { S.stats.focusMin = (S.stats.focusMin || 0) + Math.round(sec / 60); persist(); } }
function focFinish(early) {
  if (!FOC || FOC.fin || !FOC.end) return;
  var used = FOC.mins * 60 - focLeft(); FOC.fin = true; FOC.early = !!early; FOC.end = Date.now(); focSave(); focCount(used);
  if (!early && S.sound) { var a = audio(); if (a) { tone(784, 784, 0.18, 'square', 0.05); tone(1047, 1047, 0.18, 'square', 0.05, 0.2); tone(1568, 1568, 0.4, 'triangle', 0.06, 0.4); } }
  focDraw();
}
function focClose() { FOC = null; focSave(); clearInterval(focTick); focTick = null; if (focArena) { focArena.destroy(); focArena = null; } var el = document.getElementById('focus'); if (el) el.remove(); if (ARENA === null) initArena(); }
function focDraw() {
  if (!FOC) return focClose();
  var day = ensureDay(todayStr()); if (day.done.indexOf(FOC.id) >= 0) return focClose();
  var q = questById(FOC.id, todayStr()); if (!q) return focClose();
  var el = document.getElementById('focus');
  if (!el) { el = document.createElement('div'); el.id = 'focus'; el.className = 'focus-ov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Focus Battle'); document.body.appendChild(el); }
  var P = payout(q), run = FOC.end && !FOC.fin, mid = '';
  if (!FOC.end) {
    var opts = [5, 15, 25]; if (q.mins >= 5 && opts.indexOf(q.mins) < 0) opts.push(q.mins); opts.sort(function (a, b) { return a - b; });
    mid = '<p class="fo-k">How long will you focus?</p><div class="fo-pre">' + opts.map(function (m) { return '<button class="btn' + (m === q.mins ? '' : ' ghost') + '" data-act="foc-go" data-m="' + m + '">' + m + ' min' + (m === q.mins ? '<small>quest time</small>' : '') + '</button>'; }).join('') + '</div>' +
      '<div class="fo-acts"><button class="btn ghost small" data-act="foc-x">Not now</button></div>';
  } else if (run) {
    var L = focLeft(), pct = Math.round((1 - L / (FOC.mins * 60)) * 100);
    mid = '<div class="fo-time" id="focTime" aria-live="off">' + fmtMS(L) + '</div><div class="pbar fo-bar"><i id="focBar" style="width:' + pct + '%"></i></div>' +
      '<div class="fo-acts"><button class="btn small" data-act="foc-done">Done early</button><button class="btn ghost small" data-act="foc-x">Stop</button></div>';
  } else {
    mid = '<div class="fo-time fin">' + (FOC.early ? 'DONE!' : 'TIME!') + '</div><p class="fo-k">' + (FOC.early ? 'Finished early. Well fought!' : FOC.mins + ' minutes of focus. Well fought!') + ' Claim your quest:</p>' +
      '<div class="fo-acts"><button class="btn goldbtn fo-claim" data-act="claim" data-id="' + esc(q.id) + '">' + goldSvg() + 'Claim +' + P.gold + ' G · +' + P.xp + ' XP</button><button class="btn ghost small" data-act="foc-x">Not yet</button></div>';
  }
  var keep = focArena && el.querySelector('#focusCv');
  if (!keep) el.innerHTML = '<div class="fo-card"><p class="fo-h">' + icon('sword') + ' Focus Battle</p><p class="fo-q">' + esc(q.text) + '</p><canvas id="focusCv" class="arena-cv" width="320" height="128" aria-hidden="true"></canvas><div class="fo-mid"></div></div>';
  el.querySelector('.fo-mid').innerHTML = mid;
  if (!focArena) { stopArena(); focArena = ARENA = createArena(el.querySelector('#focusCv'), arenaOpts()); }
  clearInterval(focTick); focTick = null;
  if (run) focTick = setInterval(focStep, 1000);
}
// the real idle fight drives the arena when it runs on this device; otherwise the Knight trains with quiet practice swings
function focReal() { var I = S.idle || {}, k = knightInit(); return !document.hidden && knightHere() && isLive() && !k.down && !k.camp && !(isMB() && I.mbDown); }
function focStep() {
  if (!FOC || !FOC.end || FOC.fin) { clearInterval(focTick); focTick = null; return; }
  if (ensureDay(todayStr()).done.indexOf(FOC.id) >= 0) { focClose(); return; } // claimed on the other device
  var L = focLeft(), te = document.getElementById('focTime'), be = document.getElementById('focBar');
  if (te) te.textContent = fmtMS(L); if (be) be.style.width = Math.round((1 - L / (FOC.mins * 60)) * 100) + '%';
  if (L <= 0) { focFinish(false); return; }
  if (focArena && !focReal() && ++focPractice % 3 === 0 && focArena.idleHit) focArena.idleHit({ kind: 'swing', quiet: true, dmg: 0, killed: false, hpAfter: idleTarget().hp });
}
function bestCandidate() {
  var c = [readBest(), bestRemote].filter(function (b) { return b && b.v === 1 && (b.resetAt || 0) >= (S.resetAt || 0) && (b.xp || 0) > (S.xp || 0); });
  c.sort(function (a, b) { return (b.xp || 0) - (a.xp || 0); });
  return c[0] || null;
}
/* update 20: one-tap backups (copy a save code, download a file, load one back) */
function saveCode() { var j = JSON.stringify(S); try { return 'WQB1.' + btoa(unescape(encodeURIComponent(j))); } catch (e) { return ''; } }
function readSaveCode(txt) {
  txt = (txt || '').trim(); var j = null;
  try { if (txt.indexOf('WQB1.') === 0) j = JSON.parse(decodeURIComponent(escape(atob(txt.slice(5))))); else j = JSON.parse(txt); } catch (e) { return null; }
  return j && j.v === 1 ? j : null;
}
function savePanel() {
  var li = levelInfo(S.xp);
  return '<section class="panel" id="backup"><div class="sec-head"><h2>💾 Save &amp; backup</h2><span class="sub">Level ' + li.level + ' · ' + S.xp + ' XP · ' + S.gold + ' G</span></div>' +
    '<p class="sub" style="font-size:13px;margin-top:6px">' + (syncState === 'cloud' ? 'Your game saves itself to your account and syncs across devices.' : 'Your game saves itself on this device.') + ' Make a backup before big changes, or to move your progress to a new version of the game.</p>' +
    '<div class="wacts" style="margin-top:10px"><button class="btn small" data-act="bkcopy">Copy save code</button><button class="btn ghost small" data-act="bkfile">Download backup file</button></div>' +
    '<details style="margin-top:10px"><summary class="sub" style="cursor:pointer;font-size:13px">Load a backup</summary><textarea id="bkin" rows="3" style="width:100%;margin-top:8px;font:12px monospace" placeholder="Paste a save code here, or pick a backup file below"></textarea>' +
    '<div class="wacts" style="margin-top:6px"><input type="file" id="bkfilein" accept=".json,.txt,application/json"><button class="btn small" data-act="bkload">Load backup</button></div>' +
    '<p class="sub" id="bkmsg" style="font-size:12px;color:var(--muted);margin-top:4px">Loading replaces your current progress on every device. Tap twice to confirm.</p></details></section>';
}
var bkArm = 0;
function bkCopy() {
  var code = saveCode(); if (!code) return;
  var done = function () { toast('Save code copied! Keep it in Notes, LINE Keep or Google Drive.'); S.lastBackup = Date.now(); persist(); };
  try { navigator.clipboard.writeText(code).then(done, function () { fallback(); }); } catch (e) { fallback(); }
  function fallback() { var ta = document.getElementById('bkin'); if (ta) { ta.closest('details').open = true; ta.value = code; ta.select(); } toast('Select all the text in the box and copy it.'); }
}
async function bkFile() {
  var name = 'wave-quest-backup-' + todayStr() + '.json', data = JSON.stringify(S);
  try { var dl = window.claude && (await claude.use('downloads')); if (dl) { await dl.save({ filename: name, data: data }); S.lastBackup = Date.now(); persist(); toast('Backup file saved: ' + name); return; } } catch (e) { if (e && e.code === 'dismissed') return; }
  bkCopy();
}
function bkLoad() {
  var ta = document.getElementById('bkin'), msg = document.getElementById('bkmsg'), j = readSaveCode(ta && ta.value);
  if (!j) { if (msg) msg.textContent = 'That doesn’t look like a Wave’s Quest Board save. Paste the whole code (it starts with WQB1.) or pick the backup file.'; return; }
  if (Date.now() - bkArm > 6000) { bkArm = Date.now(); if (msg) msg.textContent = 'Ready: level ' + levelInfo(j.xp || 0).level + ', ' + (j.xp || 0) + ' XP, ' + (j.gold || 0) + ' G. Tap “Load backup” again to replace your current progress.'; return; }
  bkArm = 0; keepBest && keepBest(); S = hydrate(j); S.savedAt = Date.now(); S.resetAt = Math.max(S.resetAt || 0, Date.now()); persist(); settle(); render(); toast('Backup loaded: level ' + levelInfo(S.xp).level + '. Your other devices will pick it up.');
}
function restorePanel() {
  var b = bestCandidate(); if (!b) return '';
  return '<section class="panel" style="border-color:var(--good)"><div class="sec-head"><h2>Backup found</h2></div><p style="margin-top:8px">A save with more progress exists: level ' + levelInfo(b.xp || 0).level + ', ' + (b.xp || 0) + ' XP, ' + (b.gold || 0) + ' G (saved ' + esc(new Date(b.savedAt || 0).toLocaleString()) + '). Your current save is level ' + levelInfo(S.xp).level + ', ' + S.xp + ' XP.</p><div class="acts" style="margin-top:10px"><button class="btn" data-act="restorebest">Restore the backup</button></div></section>';
}
function proofWall() {
  var items = S.proof.length ? '<ul class="proof">' + S.proof.map(function (p) { return '<li><span class="pd">' + esc(shortDate(p.d)) + '</span>' + esc(p.t) + '</li>'; }).join('') + '</ul>' : '<p class="empty">Nothing yet. Post, build, earn, share or finish a Forge rung and it lands here automatically.</p>';
  var cnt = {}; Object.keys(S.debriefs).forEach(function (k) { var r = S.debriefs[k]; cnt[r] = (cnt[r] || 0) + 1; });
  var why = Object.keys(cnt).length ? '<p class="sub" style="color:var(--muted);font-size:13px;margin-top:12px">Why days get missed: ' + REASONS.filter(function (r) { return cnt[r[0]]; }).map(function (r) { return r[1] + ' ×' + cnt[r[0]]; }).join(' · ') + '</p>' : '';
  return '<section class="panel"><div class="sec-head"><h2>Proof Wall</h2><span class="sub">' + S.proof.length + ' receipt' + (S.proof.length === 1 ? '' : 's') + ' of your potential</span></div>' +
    '<div class="forge-new" style="margin-top:12px"><input type="text" id="proofText" maxlength="120" placeholder="Did something real? Add it (e.g. fixed a friend’s phone charger)" aria-label="Add to Proof Wall"><button class="btn ghost" data-act="proof-add">Add proof</button></div>' +
    '<div style="margin-top:12px">' + items + '</div>' + why + '</section>';
}
function trophyWall() {
  var n = Object.keys(S.trophies).length;
  var cells = BOSSES.map(function (b) {
    var tro = S.trophies[b.id], r = RBY[b.trophy];
    return '<div class="troph' + (tro ? ' got' : '') + '"><canvas class="tcv" width="64" height="64" data-boss="' + b.id + '" data-got="' + (tro ? 1 : 0) + '" aria-hidden="true"></canvas>' +
      '<div class="tn">' + esc(b.name.replace('The ', '')) + '</div>' +
      '<div class="tr">' + (tro ? esc(r.name) : 'Trophy: ???') + '</div>' +
      '<div class="tb">' + (tro ? 'Defeated' + (tro.n > 1 ? ' ×' + tro.n : '') : 'Not yet defeated') + '</div></div>';
  }).join('');
  return '<section class="panel"><div class="sec-head"><h2>Trophy Wall</h2><span class="sub">' + n + ' / ' + BOSSES.length + ' bosses defeated</span></div><div class="troph-grid" style="margin-top:12px">' + cells + '</div></section>';
}
function drawTrophies() {
  document.querySelectorAll('canvas.tcv').forEach(function (c) {
    var b = BOSS_BY[c.getAttribute('data-boss')], got = c.getAttribute('data-got') === '1', g = c.getContext('2d'), src = bossSprite(b);
    g.imageSmoothingEnabled = false; g.clearRect(0, 0, 64, 64);
    g.drawImage(got ? src : silhouette('b:' + b.id, src, '#2a3148'), 0, 0);
  });
}

/* ---------- update 11: relic icons, armor, worlds ---------- */
var ICON_PAL = {'w':'#ffffff','l':'#d8dde6','g':'#9aa3b2','d':'#5a6272','x':'#2a2a38','y':'#f6d7a8','b':'#c0844a','n':'#6b4220','Y':'#ffe27a','G':'#f2b52e','O':'#a8701a','R':'#ff6a5f','r':'#d8382f','m':'#8a1a20','B':'#8fc4ff','u':'#3a78e0','U':'#1e3f8a','E':'#a8ff8a','e':'#3ab84a','v':'#1e6a2a','P':'#d9a8ff','p':'#9a5ae0','q':'#5a2a90','c':'#7ff6ff','C':'#1a9ac0','f':'#ffb04a','F':'#e0641a','k':'#ffaad6','K':'#e0407a','s':'#f0e6d0'};
var RELIC_ICONS = WQ_ART.RELIC_ICONS;
var ARMOR_ICONS = {'helmet':['................','.....oooo.......','....o4444o......','...o433332o.....','..o43333332o....','..o43333332o....','..o4333kk32o....','..o433kkkk2o....','..o43355552o....','..o432ooo32o....','..o432o.o32o....','...o2o...o2o....','....o.....o.....','................','................','................'],'breastplate':['................','....oo....oo....','...o44oooo44o...','..o4335555334o..','..o43333333342o.','..o4333553332o..','..o4333553332o..','..o4333333332o..','...o43333332o...','...o43333332o...','...o43355332o...','....o444442o....','.....oooooo.....','................','................','................'],'belt':['................','................','................','................','..oooooooooooo..','.o444444444444o.','.o333335553333o.','.o333335k53333o.','.o222225552222o.','..oooooooooooo..','................','................','................','................','................','................'],'boots':['................','.....oooo.......','....o4444o......','....o4332o......','....o4332o......','....o4332o......','....o4332o......','....o43332o.....','....o433332o....','....o4333332o...','....o55555555o..','....o22222222o..','.....oooooooo...','................','................','................'],'shield':['................','...oooooooooo...','..o4444444444o..','..o4333553332o..','..o4333553332o..','..o4355555532o..','..o4333553332o..','..o4333553332o..','...o43355332o...','...o43333332o...','....o433332o....','.....o4332o.....','......o42o......','.......oo.......','................','................']};
var _pix = {};
function pixSvg(key, rows, pal, cls) {
  var k = key + '|' + (cls || ''); if (_pix[k]) return _pix[k];
  var by = {};
  rows.forEach(function (r, y) { for (var x = 0; x < r.length; x++) { var c = pal[r[x]]; if (r[x] === '.' || !c) continue; (by[c] = by[c] || []).push('<rect x="' + x + '" y="' + y + '" width="1" height="1"/>'); } });
  return (_pix[k] = '<svg class="' + (cls || '') + '" viewBox="0 0 ' + rows[0].length + ' ' + rows.length + '" shape-rendering="crispEdges" aria-hidden="true">' + Object.keys(by).map(function (c) { return '<g fill="' + c + '">' + by[c].join('') + '</g>'; }).join('') + '</svg>');
}
function relicIcon(r, cls) {
  if (!r) return icon('gem', cls);
  if (hdOn() && HD.relic[r.id]) return pixSvg('hdr:' + r.id, HD.relic[r.id].rows, HD.relic[r.id].pal, cls);
  var rows = RELIC_ICONS[r.id]; if (!rows) return icon(r.shape, cls);
  return pixSvg('r:' + r.id, rows, Object.assign({ o: '#1a1420' }, ICON_PAL), cls);
}

/* armor (update 17): 5 slots x 6 classes x 6 rarities = 180 pieces, forged from blueprints like weapons. Plus the special Armor of God. */
var ASLOTS = ['helmet', 'breastplate', 'belt', 'boots', 'shield'];
var ASLOT_LABEL = { helmet: 'Helmet', breastplate: 'Breastplate', belt: 'Belt', boots: 'Boots', shield: 'Shield' };
var ARAR = ['common', 'uncommon', 'rare', 'epic', 'legend', 'mythic'];
var AF = { common: [0.05, 0.03], uncommon: [0.09, 0.05], rare: [0.14, 0.08], epic: [0.2, 0.11], legend: [0.28, 0.15], mythic: [0.4, 0.22] };
var ASERIES = {
  F: { common: 'Acolyte’s', uncommon: 'Temple Guard', rare: 'Levite', epic: 'Nazirite', legend: 'Cherubim', mythic: 'Seraphim' },
  B: { common: 'Shepherd Boy’s', uncommon: 'Peniel Wrestler’s', rare: 'Goliath’s Bronze', epic: 'Samson’s', legend: 'Mighty Men’s', mythic: 'Lion of Judah' },
  M: { common: 'Apprentice’s', uncommon: 'Breadboard', rare: 'Circuit-Weave', epic: 'Oscilloscope', legend: 'Daniel’s Scholar', mythic: 'Urim' },
  C: { common: 'Carpenter’s', uncommon: 'Woodworker’s', rare: 'Bronzesmith’s', epic: 'Bezalel’s', legend: 'Hiram’s Temple', mythic: 'Ark-Builder’s' },
  K: { common: 'Bandage', uncommon: 'Samaritan’s', rare: 'Physician Luke’s', epic: 'Bethesda', legend: 'Balm of Gilead', mythic: 'Tree of Life' },
  T: { common: 'Peddler’s', uncommon: 'Tentmaker’s', rare: 'Lydia’s Purple', epic: 'Joseph’s Granary', legend: 'Solomon’s Gold', mythic: 'Ophir' }
};
var ANOUN = { helmet: 'Helm', breastplate: 'Breastplate', belt: 'Belt', boots: 'Boots', shield: 'Shield' };
var CLS_RAMP = { F: ['#6a6a7a', '#c8ccd8', '#eef0f8', '#ffffff'], B: ['#5a1414', '#a82a2a', '#e05a4a', '#ffb0a0'], M: ['#10305a', '#2a6ad8', '#6aa8ff', '#d0e6ff'],
  C: ['#5a3410', '#b8692a', '#e8a060', '#ffe0b8'], K: ['#6a2a4a', '#d0709a', '#f6b0cc', '#fff0f6'], T: ['#4a2a6a', '#8a4ad0', '#c08af0', '#f0dcff'] };
var CPERK = { F: ['xpR', 'F', 1], B: ['dmgRed', null, 0.5], M: ['idleSpd', null, 1], C: ['idleDmg', null, 1], K: ['maxHp', null, 1], T: ['idleGold', null, 1] };
var PERKF = { common: 0.02, uncommon: 0.03, rare: 0.045, epic: 0.06, legend: 0.08, mythic: 0.11 };
var COMBOS = {
  F: { name: 'Paladin’s Oath', n3: [['xpR', 'F', 0.1]], n5: [['xpAll', null, 0.05], ['resAll', null, 0.1]] },
  B: { name: 'Brawler’s Grit', n3: [['dmgRed', null, 0.06]], n5: [['maxHp', null, 0.2], ['dmgRed', null, 0.06]] },
  M: { name: 'Tech Overclock', n3: [['idleSpd', null, 0.08]], n5: [['xpR', 'M', 0.15], ['idleSpd', null, 0.07]] },
  C: { name: 'Engineer’s Precision', n3: [['idleDmg', null, 0.1]], n5: [['xpR', 'C', 0.15], ['silverDrop', null, 0.2]] },
  K: { name: 'Medic’s Mercy', n3: [['maxHp', null, 0.15]], n5: [['xpR', 'K', 0.15], ['partDrop', null, 0.15]] },
  T: { name: 'Merchant’s Fortune', n3: [['idleGold', null, 0.15]], n5: [['goldAll', null, 0.1], ['xpR', 'T', 0.1]] }
};
var ASETS = { aog: { name: 'Armor of God', r: 'mythic', forge: true, ramp: ['#8a7a4a', '#e8e2c8', '#ffffff', '#ffffff'], names: ['Helmet of Salvation', 'Breastplate of Righteousness', 'Belt of Truth', 'Shoes of the Gospel of Peace', 'Shield of Faith'], b2: [['resAll', null, 0.1]], b4: [['eliteDmg', null, 0.4], ['xpR', 'F', 0.1]], lore: 'Put on the whole armour of God. (Ephesians 6:11)' } };
var AOG_VERSE = { belt: 'Having your loins girt about with truth. (Ephesians 6:14)', breastplate: 'Having on the breastplate of righteousness. (Ephesians 6:14)', boots: 'Your feet shod with the preparation of the gospel of peace. (Ephesians 6:15)', shield: 'Above all, taking the shield of faith. (Ephesians 6:16)', helmet: 'And take the helmet of salvation. (Ephesians 6:17)' };
var ARM_MAT = { helm: 'helmet', steel: 'breastplate', paul: 'breastplate', arm: 'breastplate', vamb: 'breastplate', gorget: 'breastplate', greave: 'boots', knee: 'boots', shield: 'shield', leather: 'belt' };
var AROLL = [{ common: 90, uncommon: 9, rare: 1 }, { common: 75, uncommon: 18, rare: 6, epic: 1 }, { common: 55, uncommon: 28, rare: 13, epic: 3.5, legend: 0.5 }, { common: 35, uncommon: 35, rare: 20, epic: 8, legend: 1.8, mythic: 0.2 }, { common: 20, uncommon: 35, rare: 28, epic: 13, legend: 3.5, mythic: 0.5 }, { uncommon: 30, rare: 35, epic: 25, legend: 8.5, mythic: 1.5 }, { rare: 35, epic: 40, legend: 21, mythic: 4 }, { epic: 45, legend: 45, mythic: 10 }];
var ASHOP = { common: 240, uncommon: 960, rare: 2880, epic: 6000, legend: 12000, mythic: 24000 }, APARTS = ['Frame', 'Plates', 'Lining', 'Emblem'];
var ARMORS = []; ASLOTS.forEach(function (sl) { Object.keys(R).forEach(function (k) { ARAR.forEach(function (r) { ARMORS.push(sl + ':' + k + ':' + r); }); }); });
function isAog(id) { return /:aog$/.test(id); }
function aSlot(id) { return id.split(':')[0]; }
function aCls(id) { return isAog(id) ? 'F' : id.split(':')[1]; }
function aRar(id) { return isAog(id) ? 'mythic' : id.split(':')[2] || 'common'; }
function aSet(id) { return isAog(id) ? 'aog' : aCls(id); }
function aName(id) { if (isAog(id)) return ASETS.aog.names[ASLOTS.indexOf(aSlot(id))]; var p = id.split(':'); return (ASERIES[p[1]] || {})[p[2]] + ' ' + ANOUN[p[0]]; }
function aRamp(id) { return isAog(id) ? ASETS.aog.ramp : CLS_RAMP[aCls(id)]; }
function armorStats(id, lvl) {
  var sl = aSlot(id), r = aRar(id), f = AF[r], up = 1 + 0.06 * ((lvl || 1) - 1), m = f[0] * up, fx = [];
  if (sl === 'helmet') fx.push(['resSteal', null, m]);
  if (sl === 'breastplate') fx.push(['dmgRed', null, m * 0.5]);
  if (sl === 'belt') fx.push(['resPoison', null, m]);
  if (sl === 'boots') { fx.push(['resFrost', null, m]); fx.push(['idleSpd', null, m * 0.15]); }
  if (sl === 'shield') fx.push(['resFire', null, Math.min(0.9, m * 1.33)]);
  fx.push(['maxHp', null, f[1] * up]);
  var pk = !isAog(id) && CPERK[aCls(id)]; if (pk) fx.push([pk[0], pk[1], PERKF[r] * pk[2] * up]);
  return fx;
}
function armorIcon(id, cls) {
  var rp = aRamp(id), r = aRar(id), pal = { o: '#1a1420', k: '#1a1420', '1': rp[0], '2': rp[1], '3': rp[2], '4': rp[3], '5': isAog(id) ? '#ffd23d' : WTIER[r].col };
  if (hdOn() && HD.armor && HD.armor[id]) return pixSvg('hda:' + id, HD.armor[id].rows, HD.armor[id].pal, cls);
  return pixSvg('a:' + id, ARMOR_ICONS[aSlot(id)], pal, cls);
}
function ensureArmor() {
  if (!S.armor) S.armor = { own: {}, eq: {}, frag: {} };
  if (!S.armor.bp) S.armor.bp = {}; if (!S.armor.parts) S.armor.parts = {};
  if (!S.armorMig) {
    var map = { ag1: 'belt', ag2: 'breastplate', ag3: 'boots', ag4: 'shield', ag5: 'helmet' };
    Object.keys(map).forEach(function (k) { var n = S.parts[k] || 0; if (n) { S.armor.frag[map[k]] = Math.max(S.armor.frag[map[k]] || 0, n); delete S.parts[k]; } });
    delete S.parts.ag6; S.equip = S.equip.map(function (id) { return id && /^ag\d$/.test(id) ? null : id; }); S.armorMig = 1;
  }
  if (S.armorMig < 3) {
    // update 17: the old named sets are refunded as Gold and XP; the Armor of God stays
    var oldR = { shepherd: 'common', fisherman: 'common', carpenter: 'uncommon', pilgrim: 'uncommon', bronze: 'rare', levite: 'rare', gideon: 'epic', bezalel: 'epic', solomon: 'legend', david: 'legend', seraph: 'mythic', common: 'common', rare: 'rare', epic: 'epic', legend: 'legend', mystical: 'mythic' };
    var g = 0, x = 0, n = 0, own = {}, eq = {};
    Object.keys(S.armor.own).forEach(function (id) {
      var p = id.split(':'); if (p.length === 2 && p[1] === 'aog') { own[id] = S.armor.own[id]; return; }
      if (p.length === 3) { own[id] = S.armor.own[id]; return; }
      var rr = BP_DUP[oldR[p[1]] || 'common'], lv = S.armor.own[id] || 1; g += rr[0] * lv; x += rr[1] * lv; n++;
    });
    ASLOTS.forEach(function (sl) { var id = S.armor.eq[sl]; if (id && own[id]) eq[sl] = id; });
    S.armor.own = own; S.armor.eq = eq; S.armorMig = 3;
    if (n) { S.gold += g; addXp(x, 'F'); S.armorRefund = { n: n, g: g, x: x }; log('Armory rebuilt: ' + n + ' old armor pieces refunded for ' + g + ' G and ' + x + ' XP'); }
  }
  return S.armor;
}
function hasABp(id) { var A = ensureArmor(); return !!(A.bp[id] || A.own[id]) || aRar(id) === 'common'; }
function giveArmor(id) {
  var A = ensureArmor();
  if (isAog(id)) { A.own[id] = A.own[id] || 1; return aName(id); }
  if (hasABp(id)) { var dp = BP_DUP[aRar(id)], gg = Math.round(dp[0] * 0.5), xx = Math.round(dp[1] * 0.5); S.gold += gg; addXp(xx, aCls(id)); return aName(id) + ' blueprint (duplicate): +' + gg + ' G, +' + xx + ' XP'; }
  A.bp[id] = 1; return 'Armor blueprint: ' + aName(id) + ' (' + WTIER[aRar(id)].label + ')';
}
function rollArmor(boost) {
  var r = rollFrom(AROLL[Math.min(AROLL.length - 1, worldN() - 1 + (boost || 0))]);
  return rand(ASLOTS) + ':' + rand(Object.keys(R)) + ':' + r;
}
function aLock(id) {
  var r = aRar(id), L = levelInfo(S.xp).level, prev = ARAR[ARAR.indexOf(r) - 1], A = ensureArmor();
  if (!hasABp(id)) return 'Blueprint not found yet';
  if (L < WSHOP[r].lv) return 'Requires level ' + WSHOP[r].lv;
  if (prev && !Object.keys(A.own).some(function (o) { return !isAog(o) && aSlot(o) === aSlot(id) && aRar(o) === prev; })) return 'Own a ' + WTIER[prev].label + ' ' + ASLOT_LABEL[aSlot(id)] + ' first';
  return '';
}
function forgeArmor(id) {
  var A = ensureArmor(); if (A.own[id] || isAog(id) || aLock(id)) return;
  var p = ASHOP[aRar(id)] / 4; if (S.gold < p) return;
  var n = (A.parts[id] || 0) + 1; S.gold -= p; A.parts[id] = n;
  if (n >= 4) { delete A.parts[id]; A.own[id] = 1; if (!A.eq[aSlot(id)]) A.eq[aSlot(id)] = id; log('Forged ' + aName(id)); persist(); render(); toast('All 4 parts forged: ' + aName(id) + ' is yours!'); beep(3); return; }
  persist(); render(); toast(APARTS[n - 1] + ' forged (' + n + '/4) for ' + aName(id)); beep(2);
}
function upArmor(id) { var A = ensureArmor(), l = A.own[id] || 0; if (!l || l >= 10) return; var c = wupCost(l), g = Math.round(c.g * 0.6); if (S.gold < g || S.idle.silver < c.s) return; S.gold -= g; S.idle.silver -= c.s; A.own[id] = l + 1; persist(); render(); toast(aName(id) + ' upgraded to +' + l + '!'); beep(2); }
function aogFrag(n) {
  var A = ensureArmor(), open = ASLOTS.filter(function (sl) { return !A.own[sl + ':aog']; }); if (!open.length) { S.gold += 20; return 'Armor of God complete: +20 G'; }
  var sl = rand(open), nm = ASETS.aog.names[ASLOTS.indexOf(sl)]; A.frag[sl] = (A.frag[sl] || 0) + n;
  if (A.frag[sl] >= 20) { A.own[sl + ':aog'] = 1; log('Armor of God forged: ' + nm); return nm + ' forged!'; }
  return nm + ' +' + n + ' (' + A.frag[sl] + '/20)';
}
function aogSet() { var A = ensureArmor(); return ASLOTS.every(function (sl) { return A.eq[sl] === sl + ':aog'; }); }
function setCounts() { var A = ensureArmor(), c = {}; ASLOTS.forEach(function (sl) { var id = A.eq[sl]; if (id && A.own[id]) c[aSet(id)] = (c[aSet(id)] || 0) + 1; }); return c; }

/* update 22: armor that lives. Three layers on top of the armor you already own (nothing is rebuilt):
   Blessings  = every piece gets one random bonus line (S.armor.bless[id] = [key, class|null, value]).
   Battle wear = a missed day (without a shield) dents each worn piece (S.armor.wear[id] 0..4, -10% stats per dent);
                 claiming a quest of the piece's class polishes one dent off it.
   Awakening  = wear 5 pieces of one class, then pass that class's Trial (a quest of that class 7 days in a row).
                 Awakened classes (S.armor.awake[k]) give their pieces +25% stats, +50% blessings, and a glow. */
var BLESS = [['xpR', 'Blessing of Wisdom', 1], ['goldR', 'Blessing of Increase', 1], ['idleGold', 'Blessing of the Talents', 1.5], ['idleDmg', 'Blessing of Strength', 1.5],
  ['silverDrop', 'Blessing of the Refiner', 1.5], ['partDrop', 'Blessing of Gleaning', 1.5], ['eliteDmg', 'Blessing of Gideon', 2], ['luck', 'Blessing of the Lot', 1]];
var BLESS_V = { common: 0.03, uncommon: 0.04, rare: 0.06, epic: 0.08, legend: 0.1, mythic: 0.13 };
var TRIALS = { F: ['Trial of Daniel', 'Do a Faith quest 7 days in a row, like Daniel praying three times a day.'], B: ['Trial of Samson', 'Do a Body quest 7 days in a row.'],
  M: ['Trial of Solomon', 'Do a Mind quest 7 days in a row.'], C: ['Trial of Bezalel', 'Do a Craft quest 7 days in a row.'],
  K: ['Trial of the Samaritan', 'Do a Kindness quest 7 days in a row.'], T: ['Trial of Joseph', 'Do a Treasury quest 7 days in a row.'] };
var TRIAL_DAYS = 7, WEAR_MAX = 4;
function armorExtras() { var A = S.armor; if (!A.bless) A.bless = {}; if (!A.wear) A.wear = {}; if (!A.awake) A.awake = {}; return A; }
function rollBless(id) {
  var b = rand(BLESS), v = Math.round(BLESS_V[aRar(id)] * b[2] * 1000) / 1000;
  return [b[0], b[0] === 'xpR' || b[0] === 'goldR' ? rand(Object.keys(R)) : null, v];
}
function blessOf(id) { var A = armorExtras(); if (!A.bless[id] && A.own[id]) A.bless[id] = rollBless(id); return A.bless[id] || null; }
function blessName(e) { var b = BLESS.filter(function (x) { return x[0] === e[0]; })[0]; return b ? b[1] : 'Blessing'; }
function wearOf(id) { return (armorExtras().wear[id] || 0); }
function awakeOf(id) { return !isAog(id) && !!armorExtras().awake[aCls(id)]; }
// the stats a worn piece really gives right now: wear, awakening and its blessing
function armorFx(id) {
  var lvl = S.armor.own[id], f = (1 - 0.1 * wearOf(id)) * (awakeOf(id) ? 1.25 : 1);
  var fx = armorStats(id, lvl).map(function (e) { return [e[0], e[1], e[2] * f]; });
  var bl = blessOf(id); if (bl) fx.push([bl[0], bl[1], bl[2] * (1 - 0.1 * wearOf(id)) * (awakeOf(id) ? 1.5 : 1)]);
  return fx;
}
function dentWorn(n) {
  var A = armorExtras(), hit = 0;
  ASLOTS.forEach(function (sl) { var id = A.eq[sl]; if (id && A.own[id] && !isAog(id)) { var w = Math.min(WEAR_MAX, (A.wear[id] || 0) + n); if (w !== (A.wear[id] || 0)) hit++; A.wear[id] = w; } });
  return hit;
}
function polishFor(realm) {
  var A = armorExtras(), out = null;
  ASLOTS.some(function (sl) { var id = A.eq[sl]; if (id && A.own[id] && !isAog(id) && aCls(id) === realm && A.wear[id] > 0) { A.wear[id]--; out = aName(id); return true; } return false; });
  return out;
}
function realmDoneOn(d, k) {
  var dd = S.days[d]; if (!dd) return false;
  return dd.done.some(function (id) { return (!dd.skipped || dd.skipped.indexOf(id) < 0) && questById(id, d).realm === k; });
}
function trialState() {
  var A = armorExtras(), tr = A.trial; if (!tr) return null;
  var t = todayStr(), n = 0, d = tr.start, broken = false;
  while (d <= t) { if (realmDoneOn(d, tr.k)) n++; else if (d < t) { broken = true; n = 0; } d = addDays(d, 1); }
  return { k: tr.k, n: n, broken: broken, todayDone: realmDoneOn(t, tr.k) };
}
function trialReady() { var sc = setCounts(), A = armorExtras(); return Object.keys(R).filter(function (k) { return (sc[k] || 0) >= 5 && !A.awake[k]; })[0] || null; }
function checkTrial() {
  var st = trialState(); if (!st || st.n < TRIAL_DAYS) return null;
  var A = armorExtras(); A.awake[st.k] = Date.now(); A.trial = null;
  log(TRIALS[st.k][0] + ' passed: ' + R[st.k].klass + ' armor awakened'); addProof('Passed the ' + TRIALS[st.k][0] + ' (' + TRIAL_DAYS + ' days in a row)');
  return st.k;
}
function awakenGlow() { var sc = setCounts(), A = S.armor && S.armor.awake; if (!A) return null; var k = Object.keys(R).filter(function (c) { return A[c] && (sc[c] || 0) >= 3; })[0]; return k ? RCOL[k] : null; }
function trialPanel() {
  var A = armorExtras(), st = trialState(), ready = trialReady();
  if (st) {
    var cells = ''; for (var i = 0; i < TRIAL_DAYS; i++) cells += '<span class="' + (i < st.n ? 'on' : '') + '"></span>';
    return '<section class="panel trial"><div class="sec-head"><h2>' + esc(TRIALS[st.k][0]) + '</h2><span class="sub">Day ' + st.n + ' of ' + TRIAL_DAYS + '</span></div><p class="sub" style="font-size:13px;margin-top:6px">' + esc(TRIALS[st.k][1]) + (st.todayDone ? ' Today is done.' : ' Today still needs one.') + (st.broken ? ' The chain broke once, so it restarted. You can do this.' : '') + '</p><div class="meter" aria-hidden="true">' + cells + '</div></section>';
  }
  if (ready) return '<section class="panel trial"' + (itemDot('a') ? ' data-dot="a"' : '') + '>' + itemDot('a') + '<div class="sec-head"><h2>Awaken your ' + R[ready].klass + ' armor</h2><span class="sub">Full set worn</span></div><p class="sub" style="font-size:13px;margin-top:6px">' + esc(TRIALS[ready][0]) + ': ' + esc(TRIALS[ready][1]) + ' Pass it and every ' + R[ready].klass + ' piece gets +25% stats, +50% blessings and a glow, forever.</p><div class="acts" style="margin-top:8px"><button class="btn" data-act="trial-start" data-k="' + ready + '">Begin the trial</button></div></section>';
  return '';
}
function kmax() { return Math.round(KHP * (1 + buffs().maxHp)); }

/* worlds: beat the weekly raid boss to march to the next one */
/* update 19: painted backdrops. 6 worlds x (day, night, guardian, boss), pre-rendered once, crisp pixels. */
var SCENE_CACHE = {};
function sceneHx(a, b, f) {
  var pa = [1, 3, 5].map(function (i) { return parseInt(a.substr(i, 2), 16); }), pb = [1, 3, 5].map(function (i) { return parseInt(b.substr(i, 2), 16); });
  return '#' + pa.map(function (v, i) { return ('0' + Math.round(v + (pb[i] - v) * f).toString(16)).slice(-2); }).join('');
}
function paintScene(wi, mode) {
  if (hdOn()) { var hsc = hdScene(wi, mode); if (hsc) return hsc; }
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

function arenaTopHtml() {
  var k = S.knight || {}, I = S.idle; if (!I) return '';
  var n = worldN(), md = sceneMode(), head = '<small>' + esc(WORLDS[n - 1].name.replace(/^The /, '')) + (md === 'day' ? ' · Day' : md === 'night' ? ' · Night' : '') + '</small>';
  if (k.down) return head + '<b class="bad">Fallen</b><span>Do the Revival quest</span>';
  if (k.camp) return head + '<b>🏕️ Camping</b><span>Resting to 50% HP</span>';
  if (isWB()) return head + '<b>' + esc(WBOSS[n - 1].name) + '</b><span>' + (I.wbReady ? 'Final Strike ready!' : 'Wear it down') + '</span>';
  var l1 = 'Stage ' + I.stage + ' / ' + wLen();
  if (isMB()) return head + '<b>' + l1 + '</b><span class="g">👑 Mini-boss' + (I.mbDown ? ': do your Urgent Quest!' : ' fight') + '</span>';
  if (I.guard) return head + '<b>' + l1 + '</b><span class="g">🐍 Guardian fight</span>';
  var el = I.elite && ELITES[I.elite];
  return head + '<b>' + l1 + '</b><span>' + (el ? el.icon + ' ' + el.label + ' · ' : '') + 'Enemy ' + Math.min(KILLS_PER_STAGE, I.kills + 1) + ' / ' + KILLS_PER_STAGE + '</span>';
}
var WORLDS = [
  { name: 'Egypt', sub: 'Out of bondage', bg: ['#1e1430', '#a8643a', '#4a3020'] },
  { name: 'The Wilderness', sub: 'Forty years of manna', bg: ['#160e28', '#8a4a2a', '#5a3a20'] },
  { name: 'Jericho', sub: 'The walls will fall', bg: ['#0e1a30', '#3a7a5a', '#24402a'] },
  { name: 'Babylon', sub: 'Stand like Daniel', bg: ['#0a0a24', '#2e3a8a', '#20183a'] },
  { name: 'Nineveh', sub: 'Jonah’s second chance', bg: ['#081a24', '#1a6070', '#0e3030'] },
  { name: 'Rome', sub: 'Paul’s final road', bg: ['#240a0a', '#7a2a2a', '#3a2a2a'] }
];
function worldN() { return Math.max(1, Math.min(WORLDS.length, (S && S.world && S.world.n) || 1)); }
function wHp() { return Math.pow(1.8, worldN() - 1); }
function wLoot() { return (1 + 0.6 * (worldN() - 1)) * (1 + 0.25 * jubN()); }
function wDmg() { return 1 + 0.25 * (worldN() - 1); }
/* update 30: stage level-gates. The idle fight never stops, but the next stage only opens at its level:
   1 level for every GATE_STEP stages, counted across all worlds (World 6's last stage needs about level 72). */
var GATE_STEP = 38; // update 31: re-tuned for the steeper level curve, still about 4 years for all six worlds
function globalStage(n, st) { var g = 0; for (var i = 1; i < n; i++) g += wLen(i); return g + st; }
function stageLv(n, st) { return 1 + Math.floor(globalStage(n, st) / GATE_STEP); }
function nextGateLv() { var I = S.idle, n = worldN(); return I.stage < wLen() ? stageLv(n, I.stage + 1) : (n < WORLDS.length ? stageLv(n + 1, 1) : 0); }
function stageGated() { var L = levelInfo(S.xp).level, need = nextGateLv(); return need > L ? need : 0; }
function advanceWorld() {
  if (!S.world) S.world = { n: 1 };
  ensureIdle();
  if (S.world.n >= WORLDS.length) { S.world.done = true; S.idle.stage = wLen() - 1; S.idle.kills = 0; spawnEnemy(); return ' You have conquered every world! Proclaim the Year of Jubilee on the world map to march again, stronger. More worlds are coming in a future update.'; }
  S.world.n++; S.idle.stage = 1; S.idle.kills = 0; S.idle.wbReady = false; spawnEnemy();
  var w = WORLDS[S.world.n - 1]; log('Marched on to World ' + S.world.n + ': ' + w.name);
  return ' World ' + S.world.n + ' unlocked: ' + w.name + ' (' + w.sub + '), ' + wLen() + ' stages. Tougher enemies, better loot.';
}

/* update 22: Year of Jubilee (Leviticus 25). After Rome, start the journey again from Egypt.
   You keep everything: level, gear, relics, history. Each Jubilee adds a star: +10% XP and Gold from quests,
   +25% battle loot, and enemies get 60% tougher. S.jubilee = number of Jubilees proclaimed. */
function jubN() { return (S && S.jubilee) || 0; }
function jubHp() { return 1 + 0.6 * jubN(); }
function jubileePanel() {
  if (!(S.world && S.world.done)) return jubN() ? '<p class="sub" style="font-size:13px;margin-top:8px">Jubilee ' + '★'.repeat(Math.min(jubN(), 10)) + ' · +' + jubN() * 10 + '% quest XP and Gold, +' + jubN() * 25 + '% loot, tougher foes.</p>' : '';
  return '<div class="jubilee"><h3>The Year of Jubilee</h3><p class="sub" style="font-size:13px">Every 50th year, land returned, debts were forgiven and slaves went free. Proclaim it and your Knight marches from Egypt again: you keep your level, gear, relics and history, and gain a Jubilee star (+10% quest XP and Gold, +25% loot). Enemies grow tougher each time.</p><div class="acts"><button class="btn' + (jubArm ? ' arm' : '') + '" data-act="jubilee">' + (jubArm ? 'Tap again to blow the ram’s horn' : 'Proclaim Jubilee ' + (jubN() + 1)) + '</button></div></div>';
}
var jubArm = false;
function proclaimJubilee() {
  if (!(S.world && S.world.done)) return;
  S.jubilee = jubN() + 1; S.world = { n: 1 }; ensureIdle(); S.idle.stage = 1; S.idle.kills = 0; S.idle.wbReady = false; spawnEnemy();
  log('Proclaimed the Year of Jubilee ' + S.jubilee + '. The march begins again in Egypt.'); addProof('Conquered all 6 worlds and proclaimed Jubilee ' + S.jubilee);
  persist(); render(); showText('YEAR OF JUBILEE ' + S.jubilee + '!', 'The ram’s horn sounds. Your Knight returns to Egypt with every piece of gear and a new Jubilee star. Quests now pay +' + S.jubilee * 10 + '% XP and Gold.');
}
/* update 52: the world progress bar lives under the World Map in Journey (it used to sit in the Raid tab) */
function worldProgress() {
  var n = worldN(), I = ensureIdle(), pc = Math.min(100, Math.round((I.stage - 1 + I.kills / KILLS_PER_STAGE) / wLen() * 100));
  return '<div class="wprog"><div class="wp-h"><b>' + esc(WORLDS[n - 1].name) + '</b><span>Stage ' + I.stage + ' / ' + wLen() + ' · ' + pc + '%</span></div><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pc + '" aria-label="World progress"><i style="width:' + pc + '%"></i></div>' +
    '<div class="wp-steps">' + WORLDS.map(function (w, i) { var st = i + 1 < n ? 'done' : i + 1 === n ? 'here' : 'next'; return '<span class="' + st + '" title="' + esc(w.name) + (st === 'done' ? ': conquered' : st === 'here' ? ': ' + w.sub : ': ' + wLen(i + 1) + ' stages') + '">' + (st === 'done' ? '✓' : i + 1) + '</span>'; }).join('') + '</div>' +
    '<p class="sub" style="font-size:12px;margin-top:8px">Your Knight marches through every stage by himself (50 enemies each). A mini-boss guards the end of each stage, and the World Boss, ' + esc(WBOSS[n - 1].name) + ', waits at the last one: wear it down in battle, then finish it with a real-life Final Strike quest.</p></div>' + jubileePanel();
}
function worldMap() {
  var n = worldN(), I = ensureIdle(), pc = Math.min(100, Math.round((I.stage - 1 + I.kills / KILLS_PER_STAGE) / wLen() * 100));
  return '<section class="panel"><div class="sec-head"><h2>World map</h2><span class="sub">World ' + n + ' of ' + WORLDS.length + ' · stage ' + I.stage + ' / ' + wLen() + '</span></div>' +
    '<div class="bar" style="margin-top:10px" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pc + '" aria-label="World progress"><i style="width:' + pc + '%"></i></div>' +
    '<div class="wmap">' + WORLDS.map(function (w, i) { var st = i + 1 < n ? 'done' : i + 1 === n ? 'here' : 'next'; return '<div class="wnode ' + st + '"><b>' + (i + 1) + '</b><span>' + esc(w.name) + '</span><small>' + (st === 'done' ? 'Conquered' : st === 'here' ? esc(w.sub) : wLen(i + 1) + ' stages') + '</small></div>'; }).join('') +
    '</div><p class="sub" style="color:var(--muted);font-size:13px;margin-top:8px">Your Knight marches through every stage by himself (50 enemies each). At the last stage waits the World Boss, ' + esc(WBOSS[n - 1].name) + ': wear it down in battle, then finish it with a real-life Final Strike quest. Each world brings tougher enemies, harder hits and better loot.</p>' + jubileePanel() + '</section>';
}

/* ---------- update 8: idle waves, weapons, skills, manna bounties ---------- */
var ENEMY_ART = WQ_ART.ENEMY_ART;
Object.assign(ENEMY_ART, WQ_ART.ENEMY_EXTRA);
var WEAP_ART = WQ_ART.WEAP_ART;
var STAGES = [
  ['locust', 'Locust of Distraction'], ['frog', 'Frog of Excuses'], ['gnat', 'Gnat of Procrastination'],
  ['idol', 'Bronze Idol'], ['wisp', 'Wisp of Overthinking'], ['phantom', 'Phantom of “What If I Lose Money”'],
  ['shield', 'Philistine Shield-Bearer'], ['spear', 'Spearman of Doubt'], ['champion', 'Champion of Perfection']
].map(function (a, i) { return { stage: i + 1, name: a[1], def: Object.assign({ id: 'e:' + a[0], full: true, map: ENEMY_ART[a[0]].map, float: ['locust', 'gnat', 'wisp', 'phantom'].indexOf(a[0]) >= 0 }, ENEMY_ART[a[0]]) }; });
var KILLS_PER_STAGE = 50, IDLE_CAP = 8 * 3600, SWING = 2.4;
function wLen(n) { return 200 + 100 * ((n || worldN()) - 1); }
function wOffset(n) { var o = 0; for (var i = 1; i < (n || worldN()); i++) o += wLen(i); return o; }
function stageHp(s) { return Math.round(1800 * Math.pow(1.0015, wOffset() + Math.min(s, wLen()) - 1) * jubHp()); }
function isWB() { return S && S.idle && S.idle.stage >= wLen(); }
var WBOSS = [
  { name: 'Pharaoh’s Hardened Heart', type: 'golem', pal: { a: '#3a3a44', b: '#6a6a78', c: '#d8382f', e: '#ff4d2b' }, realm: 'F', quest: 'Let My People Go: finish one task you have been putting off for over a month, start to finish.' },
  { name: 'The Golden Calf', type: 'idol', pal: { a: '#9a6a10', b: '#ffd23d', c: '#fff0a0', e: '#ff4d63' }, realm: 'M', quest: 'No Other Gods: lock or delete your biggest time-waster app for one full day.' },
  { name: 'Wall Titan of Jericho', type: 'giant', pal: { a: '#7a5a3a', b: '#c8a070', c: '#f0d8a8', e: '#ff8a2b' }, realm: 'B', quest: 'Seven Laps: clear seven quests in a single day.' },
  { name: 'Golden Statue of Babylon', type: 'champion', pal: { a: '#8a6a10', b: '#ffd978', c: '#3a78e0', e: '#ff2a4a' }, realm: 'F', quest: 'Stand Like Daniel: say no to one thing that pulls you away from God, and tell someone you trust.' },
  { name: 'The Great Fish', type: 'serpent', pal: { a: '#0a3a5a', b: '#1a7a9a', c: '#8fe0f0', e: '#ffffff' }, realm: 'K', quest: 'Go to Nineveh: share your faith or testimony with one person you have been avoiding.' },
  { name: 'Spirit of the Colosseum', type: 'shield', pal: { a: '#5a0a10', b: '#a82a2a', c: '#f2c14e', e: '#ff4d2b' }, realm: 'C', quest: 'Finish the Race: write a letter about what this whole journey changed in you. (2 Timothy 4:7)' }
];
function wbMax() { return stageHp(wLen()) * 80; }
function wbDef() { var w = WBOSS[worldN() - 1], src = ENEMY_ART[w.type]; return { id: 'wb:' + worldN(), full: true, art: src.art, map: src.map, pal: Object.assign({}, src.pal, w.pal) }; }
var ENEMY_TYPES = {splinter: 'Splinter of Unfinished Builds', hydra: 'Hydra of Too Many Tabs', archer: 'Archer of Comparison', anakim: 'Anakim Chieftain', fumeimp: 'Solder-Fume Imp', scarab: 'Scarab of Hoarding', taskmaster: 'Taskmaster of Overwork', chariot: 'Chariot Wraith', courtserpent: 'Serpent of Pharaoh’s Court', quail: 'Grumbling Quail', slime: 'Snooze-Alarm Slime', dustwraith: 'Dust Wraith of Doomscrolling', raider: 'Amalekite Raider', scorpion: 'Wilderness Scorpion', fieryserpent: 'Fiery Serpent',
   locust: 'Locust of Distraction', frog: 'Frog of Excuses', gnat: 'Gnat of Procrastination', rat: 'Rat of Hoarding', moth: 'Moth of the Midnight Screen',
  idol: 'Bronze Idol', wisp: 'Wisp of Overthinking', phantom: 'Phantom of “What If I Lose Money”', golem: 'Clay Golem of Comparison', serpent: 'Serpent of Envy',
  shield: 'Philistine Shield-Bearer', spear: 'Spearman of Doubt', champion: 'Champion of Perfection', giant: 'Anakim Brute', pharisee: 'Pharisee of Pride' };
var BANDS = [['locust', 'frog', 'gnat', 'rat', 'moth'], ['idol', 'wisp', 'phantom', 'golem', 'serpent'], ['shield', 'spear', 'champion', 'giant', 'pharisee']];
var FLOATERS = ['locust', 'gnat', 'wisp', 'phantom', 'moth', 'dustwraith'];
var ELITES = {
  poison: { label: 'Poison', icon: '☠️', counter: 'K', pal: { a: '#3a6b1a', b: '#7ad13a', c: '#c47aff', e: '#d6ff3a' }, what: 'Every strike adds poison damage. Medic counters it.' },
  fire: { label: 'Fire', icon: '🔥', counter: 'C', pal: { a: '#8a2a0a', b: '#ff6a1a', c: '#ffd23d', e: '#fff3b0' }, what: 'Half its strikes burn for big extra damage. Engineer counters it.' },
  electric: { label: 'Electric', icon: '⚡', counter: 'M', pal: { a: '#1a3a8a', b: '#4ab0ff', c: '#fff36a', e: '#ffffff' }, what: 'Shocks you with a second jolt on every strike. Tech counters it.' },
  pride: { label: 'Prideful', icon: '👑', counter: 'F', pal: { a: '#5a1a6a', b: '#c050d0', c: '#ffd23d', e: '#ffe9ff' }, what: 'Takes half damage from everyone except a Paladin. Pride goes before a fall.' },
  thief: { label: 'Thief', icon: '🗝️', counter: 'T', pal: { a: '#1a1030', b: '#4a2a70', c: '#8a5ad0', e: '#ff2a4a' }, what: 'Steals Gold on every strike. Merchant counters it.' },
  buffed: { label: 'Buffed', icon: '💪', counter: 'B', pal: { a: '#6a1a1a', b: '#d83a2a', c: '#ffb070', e: '#ffff60' }, what: '5× HP and double damage, the toughest elite. Brawler hits it twice as hard.' },
  golden: { label: 'Golden', icon: '✨', counter: null, pal: { a: '#9a6a10', b: '#ffd23d', c: '#fff0a0', e: '#ffffff' }, what: 'Harmless and rare. Triple loot.' }
};
var ELITE_W = [['poison', 2], ['fire', 2], ['electric', 2], ['pride', 2], ['thief', 2], ['buffed', 1.5], ['golden', 0.5]];
var EWEAK = { locust: 'M', frog: 'B', gnat: 'C', rat: 'T', moth: 'K', idol: 'F', wisp: 'M', phantom: 'T', golem: 'K', serpent: 'K', shield: 'B', spear: 'F', champion: 'C', giant: 'F', pharisee: 'K',
  fumeimp: 'C', scarab: 'T', taskmaster: 'K', chariot: 'F', courtserpent: 'F', quail: 'K', slime: 'B', dustwraith: 'M', raider: 'B', scorpion: 'K', fieryserpent: 'K', splinter: 'C', hydra: 'M', archer: 'F', anakim: 'B' };
var STANCE = { F: 'Holy Zeal: +50% damage vs elites', B: 'Iron Skin: take 25% less damage', M: 'Overclock: 15% chance to crit for double damage', C: 'Power Tools: +20% attack speed', K: 'Second Wind: regenerate 2% HP every minute', T: 'Golden Touch: +30% Gold from battle' };
var STANCE_FULL = { F: '+100% vs elites', B: 'take 40% less damage', M: '30% crit chance', C: '+40% attack speed', K: 'regenerate 4% HP a minute', T: '+60% Gold' };
function raidBlueprint(boss) {
  var weak = boss.weak || ['F'], tb = worldN() >= 2 ? { epic: 60, legend: 32, mythic: 8 } : { rare: 60, epic: 30, legend: 9, mythic: 1 }, t = rollFrom(tb);
  if (Math.random() < 0.5) {
    var pool = WEAPONS.filter(function (w) { return weak.indexOf(w.el) >= 0 && w.tier === t && w.id !== 'w13' && w.id !== 'w38'; }), fresh = pool.filter(function (w) { return !hasBp(w.id); });
    return giveWeapon(rand(fresh.length ? fresh : pool).id);
  }
  return giveArmor(rand(ASLOTS) + ':' + rand(weak) + ':' + t);
}
function useSigil(kind, id) {
  if ((S.sigils || 0) < 4) return;
  if (kind === 'w') { if (hasBp(id)) return; if (!S.weapons.bp) S.weapons.bp = {}; S.weapons.bp[id] = 1; }
  else { if (hasABp(id)) return; ensureArmor().bp[id] = 1; }
  S.sigils -= 4; log('Traded 4 Raid Sigils for a blueprint'); persist(); render(); toast('4 Raid Sigils traded: blueprint unlocked for ' + (kind === 'w' ? WBY[id].name : aName(id)) + '!'); beep(3);
}
function stanceCls() { return (WBY[S.weapons.eq] || WEAPONS[0]).el; }
function fullStance() { var c = stanceCls(), sc = setCounts(); return (sc[c] || 0) >= 3; }
var _plan = {};
function stagePlan(st) {
  var key = worldN() + ':' + st; if (_plan[key]) return _plan[key];
  var r = seeded('plan-' + key), p = [], ch = 0.05 + 0.01 * (worldN() - 1), tot = ELITE_W.reduce(function (a, x) { return a + x[1]; }, 0);
  for (var i = 0; i < KILLS_PER_STAGE; i++) {
    var e = null;
    if (st >= 2 && i > 0 && r() < ch) { var q = r() * tot; for (var j = 0; j < ELITE_W.length; j++) { q -= ELITE_W[j][1]; if (q <= 0) { e = ELITE_W[j][0]; break; } } }
    p.push(e);
  }
  return (_plan[key] = p);
}
function hitInfo() {
  var I = S.idle, c = stanceCls(), m = 1, weak = false, bf = buffs(), crit = false;
  if (I.elite && ELITES[I.elite] && ELITES[I.elite].counter === c) { weak = true; m *= I.elite === 'buffed' ? 2 : 1.5; }
  else if (!I.elite && EWEAK[I.etype] === c) { weak = true; m *= 1.5; }
  if (I.elite === 'pride' && c !== 'F') m *= 0.5;
  if (bf.crit && Math.random() < bf.crit) { crit = true; m *= 2; }
  return { m: m, weak: weak, crit: crit, avg: m / (crit ? 2 : 1) * (1 + (bf.crit || 0)) };
}
function stageStrip() {
  var I = S.idle; if (!I || isWB()) return '<div class="sstrip" id="sstrip"></div>';
  var p = stagePlan(I.stage), c = stanceCls(), marks = '', nxt = -1;
  p.forEach(function (e, i) { if (e) { marks += '<span class="sx' + (i < I.kills ? ' gone' : '') + '" style="left:' + (i / (KILLS_PER_STAGE - 1) * 100).toFixed(1) + '%" title="' + ELITES[e].label + ' elite">' + ELITES[e].icon + '</span>'; if (i >= I.kills && nxt < 0) nxt = i; } });
  if (isGuardStage()) { marks += '<span class="sx g" style="left:100%" title="Guardian">🐍</span>'; }
  var txt;
  if (isMB()) txt = '<b>👑 Mini-boss!</b> ' + esc(mbName()) + (I.mbDown ? ' is on its knees. <a href="#urgent">Finish it with your Urgent Quest</a>' : ' · wear it down, or beat it now with your <a href="#urgent">Urgent Quest</a>');
  else if (I.guard) txt = '<b>Guardian!</b> ' + esc(ENEMY_TYPES[I.etype]) + ' · weak to ' + R[EWEAK[I.etype] || 'F'].klass;
  else if (nxt >= 0) { var e = ELITES[p[nxt]], ok = e.counter && e.counter === c; txt = (nxt === I.kills ? '<b>Now:</b> ' : '<b>Next:</b> ') + e.icon + ' ' + e.label + (nxt === I.kills ? '' : ' in ' + (nxt - I.kills)) + (e.counter ? ' · counter: ' + R[e.counter].klass + (ok ? ' ✓' : '') : ''); }
  else txt = isGuardStage() ? 'Guardian waits at the end of this stage' : 'No elites left in this stage';
  var gl = stageGated(); if (gl) txt = '<b>🔒 Stage ' + (I.stage + 1 <= wLen() ? I.stage + 1 : 'ahead') + ' needs level ' + gl + '.</b> Farming this stage until then · ' + txt;
  return '<div class="sstrip" id="sstrip"><div class="sbar"><i style="width:' + (I.kills / KILLS_PER_STAGE * 100).toFixed(1) + '%"></i>' + marks + '</div><div class="stxt"><span>' + txt + '</span><span class="stance" title="' + esc(STANCE[c]) + '">' + R[c].klass + ' stance' + (fullStance() ? ' · FULL' : '') + '</span></div></div>';
}
function updateStrip() { var el = document.getElementById('sstrip'); if (el) el.outerHTML = stageStrip(); }
var _edef = {};
function enemyDef(type, elite) {
  var key = 'e:' + type + (elite ? ':' + elite : ''); if (_edef[key]) return _edef[key];
  var src = ENEMY_ART[type] || ENEMY_ART.locust;
  return (_edef[key] = { id: key, full: true, float: FLOATERS.indexOf(type) >= 0, art: src.art, art2: src.art2, map: src.map, pal: elite ? Object.assign({}, src.pal, ELITES[elite].pal) : src.pal });
}
var WROSTER = [
  ['frog', 'locust', 'fumeimp', 'scarab', 'scarab', 'taskmaster', 'taskmaster', 'chariot', 'chariot'],
  ['quail', 'slime', 'rat', 'dustwraith', 'dustwraith', 'raider', 'raider', 'scorpion', 'scorpion'],
  ['shield', 'spear', 'splinter', 'splinter', 'hydra', 'hydra', 'archer', 'archer', 'champion'], ['golem', 'wisp', 'idol', 'phantom'], ['moth', 'gnat', 'wisp', 'serpent'], ['pharisee', 'champion', 'shield', 'spear']
];
var WGUARD = ['courtserpent', 'fieryserpent', 'anakim', 'serpent', 'champion', 'giant'];
var GUARD_EVERY = 50;
/* update 51: a mini-boss at the end of every stage. The Knight can wear it down while you are away,
   but only your Urgent Quest (one medium real-life task) defeats it, so the road never runs on forever without you. */
var MB_HP = 12;
var MB_TITLE = [['Pharaoh’s Overseer', 'Captain of the Chariots', 'Court Magician'], ['Warlord of the Wastes', 'Chief Grumbler', 'Desert Captain'], ['Champion of Jericho', 'Gatekeeper', 'Chieftain of the Walls'], ['High Priest of the Idols', 'Keeper of the High Place', 'False Prophet'], ['Lord of the Night', 'Whisperer', 'Shadow Captain'], ['Captain of the Guard', 'Chief Scribe', 'Herald of the Court']];
var MB_PAL = { a: '#3a0812', b: '#a3122a', c: '#ffd23d', e: '#fff6d0' };
function isMB() { var I = S && S.idle; return !!I && I.mbAt === I.stage && I.stage < wLen(); }
function mbDue() { var I = S.idle; return S.mbOff !== true && I.stage < wLen() && !(I.stage % GUARD_EVERY === 0); }
function mbType() { var r = seeded('mb' + worldN() + ':' + S.idle.stage); return bandOf(S.idle.stage)[Math.floor(r() * bandOf(S.idle.stage).length)]; }
function mbName() { var r = seeded('mbn' + worldN() + ':' + S.idle.stage), t = MB_TITLE[(worldN() - 1) % MB_TITLE.length], n = ENEMY_TYPES[mbType()] || 'Foe'; return n + ', ' + t[Math.floor(r() * t.length)]; }
function mbDef() { var src = ENEMY_ART[mbType()] || ENEMY_ART.locust, key = 'mb:' + mbType(); if (_edef[key]) return _edef[key]; return (_edef[key] = { id: key, full: true, float: FLOATERS.indexOf(mbType()) >= 0, art: src.art, art2: src.art2, map: src.map, pal: Object.assign({}, src.pal, MB_PAL) }); }
function mbDamage(dmg) {
  var I = S.idle; I.ehp = Math.max(1, I.ehp - dmg);
  if (I.ehp <= 1 && !I.mbDown) { I.mbDown = true; log('The mini-boss is on its knees. Finish it with the Urgent Quest'); if (ARENA) setTimeout(function () { toast('👑 ' + mbName() + ' is on its knees! Finish it with your Urgent Quest.'); render(); }, 900); }
}
function bandOf(stage) { return WROSTER[Math.min(WROSTER.length, worldN()) - 1]; }
function isGuardStage() { var I = S.idle; return I.stage % GUARD_EVERY === 0 && I.stage < wLen() && !stageGated(); }
function enemyMax() { var el = S.idle.elite && ELITES[S.idle.elite] ? S.idle.elite : null; return isWB() ? wbMax() : stageHp(S.idle.stage) * (isMB() ? MB_HP : S.idle.guard ? 20 : el === 'buffed' ? 5 : el ? 3 : 1); }
function spawnEnemy() { var I = S.idle; I.guard = false; if (I.stage >= wLen()) { I.etype = null; I.elite = null; I.ehp = wbMax(); return; } if (isMB()) { I.etype = mbType(); I.elite = null; I.ehp = I.mbDown ? 1 : enemyMax(); return; } if (isGuardStage() && I.kills === KILLS_PER_STAGE - 1) { I.etype = WGUARD[worldN() - 1]; I.elite = null; I.guard = true; I.ehp = enemyMax(); return; } I.etype = rand(bandOf(I.stage)); I.elite = stagePlan(I.stage)[I.kills] || null; I.ehp = enemyMax(); }
function enemyStrike() {
  var b = buffs(), I = S.idle, el = I.elite && ELITES[I.elite] ? I.elite : null, c = stanceCls(), ctr = el && ELITES[el].counter === c ? 0.5 : 1;
  var base = ENEMY_DMG * wDmg() * (I.guard ? 3.5 : isMB() ? 3 : 1) * (el && el !== 'golden' ? 2 : 1) * (el === 'buffed' ? 2 : 1), dmg = base, stolen = 0, tag = '';
  if (el === 'poison') { dmg += 4 * wDmg() * (1 - Math.min(1, b.resPoison)) * ctr; tag = ' POISON'; }
  if (el === 'fire' && Math.random() < 0.5) { dmg += 8 * wDmg() * (1 - Math.min(1, b.resFire)) * ctr; tag = ' FIRE'; }
  if (el === 'electric') { dmg += base * (1 - Math.min(1, b.resFrost)) * ctr; tag = ' SHOCK'; }
  if (el === 'thief' && c !== 'T') { stolen = Math.min(S.gold, Math.round(5 * wDmg() * (1 - Math.min(1, b.resSteal)))); S.gold -= stolen; }
  dmg = Math.max(1, Math.round(dmg * (1 - Math.min(0.6, b.dmgRed))));
  return { dmg: dmg, stolen: stolen, el: el, tag: tag, fell: hurtKnight(dmg) };
}

var WTIER = { common: { label: 'Common', m: 1, col: '#c9d1dc' }, uncommon: { label: 'Uncommon', m: 1.4, col: '#7fe07a' }, rare: { label: 'Rare', m: 2, col: '#5aa8ff' }, epic: { label: 'Epic', m: 2.9, col: '#c77dff' }, legend: { label: 'Legendary', m: 4.2, col: '#ffc23d' }, mythic: { label: 'Mythical', m: 6, col: '#ff5a6e' } };
var WEAPONS = [
  ['w1', 'Shepherd’s Sling', 'common', 'sling', 'F', 'The one David carried. Small, but it dropped a giant.'],
  ['w14', 'Fisherman’s Oar', 'common', 'club', 'B', 'Peter rowed all night. Then he swung.'],
  ['w15', 'Ezekiel’s Measuring Reed', 'common', 'spear', 'M', 'It measured the temple. Now it measures enemies.'],
  ['w2', 'Carpenter’s Mallet', 'common', 'hammer', 'C', 'Honest work, honest hits.'],
  ['w16', 'Shepherd’s Crook', 'common', 'staff', 'K', 'For rescuing strays, not just sheep.'],
  ['w17', 'Matthew’s Ledger Knife', 'common', 'dagger', 'T', 'He left the tax booth. He kept the letter opener.'],
  ['w3', 'Gideon’s Torch Blade', 'uncommon', 'sword', 'F', 'Three hundred were enough.'],
  ['w18', 'Shamgar’s Ox Goad', 'uncommon', 'spear', 'B', 'Six hundred Philistines, one farm tool. (Judges 3:31)'],
  ['w19', 'Multimeter Mace', 'uncommon', 'hammer', 'M', 'Reads the voltage. Then delivers it.'],
  ['w4', 'Solder-Iron Shortsword', 'uncommon', 'sword', 'C', 'Hot tip, clean joints.'],
  ['w20', 'Balm of Gilead Staff', 'uncommon', 'staff', 'K', 'Is there no balm in Gilead? (Jeremiah 8:22)'],
  ['w21', 'Zacchaeus’ Sycamore Club', 'uncommon', 'club', 'T', 'He climbed up for a better view and came down generous.'],
  ['w22', 'Ehud’s Double-Edged Dagger', 'rare', 'dagger', 'F', 'A cubit long, with two edges. (Judges 3:16)'],
  ['w5', 'Samson’s Jawbone', 'rare', 'club', 'B', 'Not pretty. Extremely effective.'],
  ['w23', 'Tesla Coil Spear', 'rare', 'spear', 'M', 'Crackles. Constantly.'],
  ['w6', 'Riff-Forged Greatsword', 'rare', 'great', 'C', 'Tuned to drop D. Every swing is a breakdown.'],
  ['w24', 'Good Shepherd’s Staff', 'rare', 'staff', 'K', 'I am the good shepherd. (John 10:11)'],
  ['w25', 'Lydia’s Purple Blade', 'rare', 'sword', 'T', 'A seller of purple, doing business the right way. (Acts 16:14)'],
  ['w26', 'Sword of the LORD’s Host', 'epic', 'great', 'F', 'As captain of the host of the LORD am I now come. (Joshua 5:14)'],
  ['w27', 'Benaiah’s Lion-Slayer Spear', 'epic', 'spear', 'B', 'He slew a lion in a pit in the time of snow. (2 Samuel 23:20)'],
  ['w8', 'Oscilloscope Halberd', 'epic', 'spear', 'M', 'It reads the enemy’s waveform before it strikes.'],
  ['w7', 'Nehemiah’s Trowel Sword', 'epic', 'trowel', 'C', 'Build with one hand, hold the sword in the other.'],
  ['w28', 'Bronze Serpent Staff', 'epic', 'staff', 'K', 'Everyone who looked upon it lived. (Numbers 21:9)'],
  ['w29', 'Joseph’s Granary Axe', 'epic', 'axe', 'T', 'Seven good years, seven lean years, one sharp axe.'],
  ['w10', 'Jericho Horn Hammer', 'legend', 'hammer', 'F', 'Seven laps, one shout, no walls.'],
  ['w9', 'Sword of Goliath', 'legend', 'great', 'B', 'There is none like it. Give it to me.'],
  ['w30', 'Daniel’s Interpreter Blade', 'legend', 'sword', 'M', 'It can read the writing on the wall.'],
  ['w31', 'Bezalel’s Masterwork Hammer', 'legend', 'hammer', 'C', 'Filled with wisdom and knowledge in all workmanship. (Exodus 31:3)'],
  ['w32', 'Elisha’s Mantle Staff', 'legend', 'staff', 'K', 'Let a double portion of thy spirit be upon me. (2 Kings 2:9)'],
  ['w33', 'Solomon’s Judgment Sword', 'legend', 'sword', 'T', 'Bring me a sword. (1 Kings 3:24)'],
  ['w12', 'Flaming Sword of Eden', 'mythic', 'sword', 'F', 'It guarded the way to the tree of life.'],
  ['w34', 'Jael’s Tent-Peg Hammer', 'mythic', 'hammer', 'B', 'Blessed above women shall Jael be. (Judges 5:24)'],
  ['w35', 'Ezekiel’s Wheel Halberd', 'mythic', 'spear', 'M', 'A wheel in the middle of a wheel. (Ezekiel 1:16)'],
  ['w36', 'Noah’s Ark-Builder Axe', 'mythic', 'axe', 'C', 'Built the ark before the first drop of rain.'],
  ['w11', 'Staff of Moses', 'mythic', 'staff', 'K', 'Seas part. Rocks give water. Enemies give up.'],
  ['w37', 'Gold of Ophir Greatsword', 'mythic', 'great', 'T', 'Treasure from the far port of Ophir. (1 Kings 9:28)'],
  ['w39', 'Watchman’s Staff', 'common', 'staff', 'F', 'I have made thee a watchman (Ezekiel 3:17).'],
  ['w40', 'Pilgrim’s Shortbow', 'common', 'bow', 'F', 'For the long road up to Zion.'],
  ['w41', 'Rope-Belt Whip', 'common', 'whip', 'B', 'Samson snapped new ropes like thread. This one held.'],
  ['w42', 'Threshing Flail', 'common', 'flail', 'B', 'Gideon was threshing wheat when the angel came (Judges 6:11).'],
  ['w43', 'Ten-Cubit Rule Rod', 'common', 'rod', 'M', 'Measure twice, strike once.'],
  ['w44', 'Breadboard Mace', 'common', 'mace', 'M', 'Jumper wires wrapped around the grip.'],
  ['w45', 'Splitting Maul', 'common', 'hammer', 'C', 'Every bed frame starts with one.'],
  ['w46', 'Chisel Dagger', 'common', 'dagger', 'C', 'Honed on a whetstone after Sunday service.'],
  ['w47', 'Bandage Whip', 'common', 'whip', 'K', 'Wraps wounds first, enemies second.'],
  ['w48', 'Lamp-Oil Rod', 'common', 'rod', 'K', 'The wise took oil in their vessels (Matthew 25:4).'],
  ['w49', 'Abacus Mace', 'common', 'mace', 'T', 'Every bead counts.'],
  ['w50', 'Market Scale Sickle', 'common', 'khopesh', 'T', 'A just weight is his delight (Proverbs 11:1).'],
  ['w51', 'Jonathan’s Bow', 'uncommon', 'bow', 'F', 'The bow of Jonathan turned not back (2 Samuel 1:22).'],
  ['w52', 'Psalmist’s Blade', 'uncommon', 'sword', 'F', 'David played, and the darkness left the room.'],
  ['w53', 'Ox-Yoke Flail', 'uncommon', 'flail', 'B', 'Take my yoke upon you (Matthew 11:29).'],
  ['w54', 'Peniel Wrestler’s Mace', 'uncommon', 'mace', 'B', 'Jacob wrestled until the breaking of the day (Genesis 32:24).'],
  ['w55', 'Logic-Gate Trident', 'uncommon', 'trident', 'M', 'AND, OR, NOT. Three prongs, three gates.'],
  ['w56', 'Breadboard Bow', 'uncommon', 'bow', 'M', 'Strung with 22 AWG wire.'],
  ['w57', 'Ark-Pitch Axe', 'uncommon', 'axe', 'C', 'Pitch it within and without (Genesis 6:14).'],
  ['w58', 'Hand-Plane Cleaver', 'uncommon', 'khopesh', 'C', 'Shaves an enemy like a cedar board.'],
  ['w59', 'Healer’s Lancet', 'uncommon', 'dagger', 'K', 'Sharp enough to heal.'],
  ['w60', 'Rod of Comfort', 'uncommon', 'rod', 'K', 'Thy rod and thy staff they comfort me (Psalm 23:4).'],
  ['w61', 'Talent-Weight Flail', 'uncommon', 'flail', 'T', 'Five talents, swung with interest (Matthew 25:16).'],
  ['w62', 'Merchant’s Scimitar', 'uncommon', 'khopesh', 'T', 'Bought in the markets of Tyre.'],
  ['w63', 'Elijah’s Altar Mace', 'rare', 'mace', 'F', 'The fire of the LORD fell (1 Kings 18:38).'],
  ['w64', 'Trumpet-Spear of Jericho', 'rare', 'spear', 'F', 'When ye hear the sound of the trumpet, shout.'],
  ['w65', 'Abishai’s Spear', 'rare', 'spear', 'B', 'He lifted up his spear against three hundred (2 Samuel 23:18).'],
  ['w66', 'Lion-Tamer Whip', 'rare', 'whip', 'B', 'Samson rent the lion as he would have rent a kid (Judges 14:6).'],
  ['w67', 'Oscilloscope Bow', 'rare', 'bow', 'M', 'Locks onto the waveform, then the target.'],
  ['w68', 'Op-Amp Rod', 'rare', 'rod', 'M', 'Gain of one thousand.'],
  ['w69', 'Tabernacle Carving Trident', 'rare', 'trident', 'C', 'A three-pronged fork from the tabernacle workshop.'],
  ['w70', 'Reciprocating Saw-Scythe', 'rare', 'scythe', 'C', 'It hums before it cuts.'],
  ['w71', 'Samaritan’s Oil Flail', 'rare', 'flail', 'K', 'Pouring in oil and wine (Luke 10:34).'],
  ['w72', 'Bethesda Trident', 'rare', 'trident', 'K', 'Whosoever first stepped in was made whole (John 5:4).'],
  ['w73', 'Zacchaeus’ Fourfold Axe', 'rare', 'axe', 'T', 'I restore him fourfold (Luke 19:8).'],
  ['w74', 'Silversmith’s Rod', 'rare', 'rod', 'T', 'Demetrius, a silversmith, made silver shrines (Acts 19:24).'],
  ['w75', 'Bow of Jehu', 'epic', 'bow', 'F', 'Jehu drew a bow with his full strength (2 Kings 9:24).'],
  ['w76', 'Ark-Bearer’s Halberd', 'epic', 'spear', 'F', 'Carried on the shoulders of the Levites.'],
  ['w77', 'Spear of Josheb', 'epic', 'spear', 'B', 'He lift up his spear against eight hundred (2 Samuel 23:8).'],
  ['w78', 'Samson’s Pillar Mace', 'epic', 'mace', 'B', 'He bowed himself with all his might (Judges 16:30).'],
  ['w79', 'Solomon’s Wisdom Rod', 'epic', 'rod', 'M', 'God gave Solomon wisdom exceeding much (1 Kings 4:29).'],
  ['w80', 'Phased-Array Bow', 'epic', 'bow', 'M', 'Steers every arrow with interference.'],
  ['w81', 'Hiram’s Bronze Trident', 'epic', 'trident', 'C', 'Hiram cast the two pillars of brass (1 Kings 7:15).'],
  ['w82', 'Ark-Keel Scythe', 'epic', 'scythe', 'C', 'Three hundred cubits of gopher wood, sharpened.'],
  ['w83', 'Dorcas’ Needle Dagger', 'epic', 'dagger', 'K', 'Full of good works and almsdeeds (Acts 9:36).'],
  ['w84', 'Siloam Water Whip', 'epic', 'whip', 'K', 'Go, wash in the pool of Siloam (John 9:7).'],
  ['w85', 'Hezekiah’s Treasury Mace', 'epic', 'mace', 'T', 'He shewed them all the house of his treasures (2 Kings 20:13).'],
  ['w86', 'Queen of Sheba’s Scimitar', 'epic', 'khopesh', 'T', 'Spices, and very much gold, and precious stones (1 Kings 10:2).'],
  ['w87', 'Bow of the Covenant', 'legend', 'bow', 'F', 'I do set my bow in the cloud (Genesis 9:13).'],
  ['w88', 'Gabriel’s Herald Mace', 'legend', 'mace', 'F', 'I am Gabriel, that stand in the presence of God (Luke 1:19).'],
  ['w89', 'Javelin of Saul', 'legend', 'spear', 'B', 'Saul cast the javelin (1 Samuel 18:11).'],
  ['w90', 'Mighty Men’s Flail', 'legend', 'flail', 'B', 'These be the names of the mighty men (2 Samuel 23:8).'],
  ['w91', 'Antikythera Trident', 'legend', 'trident', 'M', 'Gears within gears, predicting the heavens.'],
  ['w92', 'Superconductor Scythe', 'legend', 'scythe', 'M', 'Zero resistance.'],
  ['w93', 'Lampstand Rod', 'legend', 'rod', 'C', 'Of beaten work, with seven lamps (Exodus 25:31).'],
  ['w94', 'Temple Builder’s Khopesh', 'legend', 'khopesh', 'C', 'Neither hammer nor axe was heard in the house (1 Kings 6:7).'],
  ['w95', 'Bow of Mercy', 'legend', 'bow', 'K', 'Mercy rejoiceth against judgment (James 2:13).'],
  ['w96', 'Hem of the Garment Whip', 'legend', 'whip', 'K', 'If I may but touch his garment, I shall be whole (Matthew 9:21).'],
  ['w97', 'Joseph’s Signet Dagger', 'legend', 'dagger', 'T', 'Pharaoh put his ring upon Joseph’s hand (Genesis 41:42).'],
  ['w98', 'Solomon’s Ivory Flail', 'legend', 'flail', 'T', 'A great throne of ivory, overlaid with gold (1 Kings 10:18).'],
  ['w99', 'Sword of the Faithful and True', 'mythic', 'great', 'F', 'Out of his mouth goeth a sharp sword (Revelation 19:15).'],
  ['w100', 'Chariot-Fire Trident', 'mythic', 'trident', 'F', 'A chariot of fire, and horses of fire (2 Kings 2:11).'],
  ['w101', 'Weaver’s Beam Spear', 'mythic', 'spear', 'B', 'The staff of his spear was like a weaver’s beam (1 Samuel 17:7).'],
  ['w102', 'Leviathan-Hook Whip', 'mythic', 'whip', 'B', 'Canst thou draw out leviathan with an hook? (Job 41:1)'],
  ['w103', 'Urim and Thummim Rod', 'mythic', 'rod', 'M', 'Judgment of Urim before the LORD (Numbers 27:21).'],
  ['w104', 'Entanglement Bow', 'mythic', 'bow', 'M', 'Spooky action at a distance.'],
  ['w105', 'Tubal-cain’s Forge Mace', 'mythic', 'mace', 'C', 'An instructer of every artificer in brass and iron (Genesis 4:22).'],
  ['w106', 'City-Builder’s Scythe', 'mythic', 'scythe', 'C', 'Whose builder and maker is God (Hebrews 11:10).'],
  ['w107', 'Leaf of Healing Rod', 'mythic', 'rod', 'K', 'The leaves of the tree were for the healing of the nations (Revelation 22:2).'],
  ['w108', 'Grave-Cloth Whip', 'mythic', 'whip', 'K', 'Loose him, and let him go (John 11:44).'],
  ['w109', 'Streets of Gold Trident', 'mythic', 'trident', 'T', 'The street of the city was pure gold (Revelation 21:21).'],
  ['w110', 'Pearl Gate Khopesh', 'mythic', 'khopesh', 'T', 'Every several gate was of one pearl (Revelation 21:21).'],
  ['w38', 'Star of Bethlehem Staff', 'mythic', 'staff', 'F', 'It led wise men across a desert. Christmas pass reward, 2026.'],
  ['w13', 'Sword of the Spirit', 'mythic', 'great', 'F', 'Which is the word of God. Granted for wearing the whole armor of God.']
].map(function (a) { return { id: a[0], name: a[1], tier: a[2], type: a[3], el: a[4], blurb: a[5] }; });
var WBY = {}; WEAPONS.forEach(function (w) { WBY[w.id] = w; });
var WSHOP = { common: { price: 600, lv: 1 }, uncommon: { price: 2400, lv: 6 }, rare: { price: 7200, lv: 12 }, epic: { price: 15000, lv: 16 }, legend: { price: 30000, lv: 22 }, mythic: { price: 60000, lv: 28 } }, WPARTS = ['Grip', 'Guard', 'Head', 'Gem'];
var BP_DUP = { common: [60, 10], uncommon: [150, 20], rare: [400, 35], epic: [900, 60], legend: [2000, 100], mythic: [4000, 150] };
var WPRICE = {};
WEAPONS.forEach(function (w) { if (w.id !== 'w1' && w.id !== 'w13') WPRICE[w.id] = 1; });
// update 63 (Wave: "I can buy a weapon right away"): every weapon needs its Blueprint now, Commons too. Only the starter sling is free.
function hasBp(id) { return !!(S.weapons.bp && S.weapons.bp[id]) || id === 'w1' || !!weaponLv(id); }
var WB_TIERS = ['common', 'uncommon', 'rare', 'epic', 'legend', 'mythic'];
function wbpPool(tier) { return WEAPONS.filter(function (w) { return (!tier || w.tier === tier) && w.id !== 'w13' && w.id !== 'w38' && !hasBp(w.id); }); }
function wbpLeft() { return wbpPool().length > 0; }
// a weapon Blueprint you don't know yet: the rolled tier, or the nearest tier that still has one (null if you know them all)
function freshWeapon(tier) {
  var i = WB_TIERS.indexOf(tier), tries = [tier];
  for (var d = 1; d < WB_TIERS.length; d++) { if (WB_TIERS[i - d]) tries.push(WB_TIERS[i - d]); if (WB_TIERS[i + d]) tries.push(WB_TIERS[i + d]); }
  for (var k = 0; k < tries.length; k++) { var pool = wbpPool(tries[k]); if (pool.length) return rand(pool); }
  return null;
}
function wShopLock(id) {
  var w = WBY[id], sh = WSHOP[w.tier], L = levelInfo(S.xp).level, ord = ['common', 'uncommon', 'rare', 'epic', 'legend', 'mythic'], prev = ord[ord.indexOf(w.tier) - 1];
  if (!hasBp(id)) return 'Blueprint not found yet';
  if (L < sh.lv) return 'Requires level ' + sh.lv;
  if (prev && !WEAPONS.some(function (x) { return x.tier === prev && weaponLv(x.id); })) return 'Own a ' + WTIER[prev].label + ' weapon first';
  return '';
}
var WDROP = { low: { common: 92, uncommon: 8 }, mid: { common: 70, uncommon: 22, rare: 8 }, high: { common: 30, uncommon: 45, rare: 20, epic: 4.5, legend: 0.5 }, boss: { uncommon: 20, rare: 50, epic: 25, legend: 4.5, mythic: 0.5 } };
var SKILLS = {
  F: { name: 'Jericho Shout', req: 20, cd: 20, m: 6, kind: 'active', what: 'Shout, and the walls come down: a huge burst every 20 seconds.' },
  B: { name: 'Samson’s Cleave', req: 20, cd: 9, m: 2.5, kind: 'active', what: 'A heavy cleave every 9 seconds.' },
  M: { name: 'Elijah’s Fire', req: 20, cd: 14, m: 4, kind: 'active', what: 'Fire from heaven every 14 seconds.' },
  C: { name: 'Bezalel’s Turret', req: 20, kind: 'passive', what: 'A turret built by the master craftsman: +10% idle damage per level.' },
  K: { name: 'Good Samaritan', req: 20, kind: 'passive', what: 'Mercy pays forward: +20% relic part and Refiner’s Silver drops per level.' },
  T: { name: 'Parable of Talents', req: 20, kind: 'passive', what: 'Put it to work: +10% idle Gold per level.' }
};

function ensureIdle() {
  var wk = mondayOf(todayStr());
  if (!S.idle) S.idle = { wk: wk, stage: 1, kills: 0, ehp: stageHp(1), last: Date.now(), gf: 0, silver: 0, speedUntil: 0, tot: { kills: 0, gold: 0 } };
  if (S.idle.wk !== wk) S.idle.wk = wk;
  if (!S.vol) S.vol = { sfx: 0.8, music: 0.35 };
  if (!S.world) S.world = { n: 1 };
  ensureArmor();
  if (S.musicOn == null) S.musicOn = true;
  if (!S.bgm) S.bgm = 'original';
  if (!S.weapons) S.weapons = { own: { w1: 1 }, eq: 'w1' };
  if (!S.skills) S.skills = {};
  if (!S.bounty) S.bounty = { p: -1, done: [] };
  return S.idle;
}
// update 31: class levels scale too: level L costs 150 + 10 (L - 1) class XP
function cNeed(L) { return 150 + 10 * (L - 1); }
function clsInfo(x) { var L = 1, rem = x || 0; while (rem >= cNeed(L) && L < 999) { rem -= cNeed(L); L++; } return { lv: L, into: rem, need: cNeed(L) }; }
function realmLv(k) { return clsInfo(S.realmXp[k]).lv; }
function skillLv(k) { var l = S.skills[k] || 0; return realmLv(k) >= SKILLS[k].req ? Math.max(1, l) : 0; }
function weaponLv(id) { return S.weapons.own[id] || 0; }
function weaponPower(id) { var w = WBY[id]; return WTIER[w.tier].m * (1 + 0.12 * (Math.max(1, weaponLv(id)) - 1)); }
function idleDps() {
  ensureIdle();
  var L = levelInfo(S.xp).level, extra = 0;
  ['F', 'B', 'M'].forEach(function (k) { var l = skillLv(k); if (l) extra += SKILLS[k].m * (1 + 0.4 * (l - 1)) / SKILLS[k].cd; });
  var bf = buffs();
  return (3 + 0.6 * L) * weaponPower(S.weapons.eq) * (1 + 0.1 * skillLv('C')) * (1 + bf.idleDmg) * (1 + bf.idleSpd) * (S.idle.speedUntil > Date.now() ? 1.1 : 1) * (1 + extra);
}
function goldPerKill(st) { return stageHp(st) * 0.0007 * (1 + 0.1 * skillLv('T')) * (1 + buffs().idleGold); }
function rollFrom(tab) { var tot = 0, k; for (k in tab) tot += tab[k]; var r = Math.random() * tot; for (k in tab) { r -= tab[k]; if (r < 0) return k; } return Object.keys(tab)[0]; }
function rollWeapon(src) { var tier = rollFrom(WDROP[src]); return rand(WEAPONS.filter(function (w) { return w.tier === tier && w.id !== 'w13' && w.id !== 'w38'; })).id; }
function giveWeapon(id) {
  var w = WBY[id];
  if (!S.weapons.bp) S.weapons.bp = {};
  if (hasBp(id) && id !== 'w38') { var fw = freshWeapon(w.tier); if (fw) w = fw; } // update 63: never a duplicate while a new one is left
  id = w.id;
  if (hasBp(id)) { var dp = BP_DUP[w.tier]; S.gold += dp[0]; addXp(dp[1], w.el); return w.name + ' blueprint (duplicate): +' + dp[0] + ' G, +' + dp[1] + ' XP'; }
  S.weapons.bp[id] = 1; log('WEAPON BLUEPRINT FOUND: ' + w.name); return 'Blueprint found: ' + w.name + ' (' + WTIER[w.tier].label + ')';
}
function idleKill(st) {
  var I = S.idle, s = I.stage, el = I.elite, bf = buffs(), dm = (1 + 0.2 * skillLv('K')) * wLoot() * 2.5, lm = el === 'golden' ? 3 : 1;
  I.tot.kills++; st.kills++;
  if (!I.kc) I.kc = {}; if (I.etype) I.kc[I.etype] = (I.kc[I.etype] || 0) + 1; if (el) { I.kc['el:' + el] = (I.kc['el:' + el] || 0) + 1; }
  I.gf += goldPerKill(s) * (el ? 3 : 1) * lm; var g = Math.floor(I.gf); if (g) { I.gf -= g; S.gold += g; I.tot.gold += g; st.gold += g; }
  var r = Math.random();
  if (r < 0.03 * dm * (1 + bf.partDrop)) { var rc = rollRelic('common'), n1 = 1 + Math.floor(Math.random() * 2); applyParts(rc, n1); st.parts += n1; }
  else if (r < 0.034 * dm * (1 + bf.partDrop)) { var rr = rollRelic('rare'); applyParts(rr, 1); st.parts += 1; }
  if (Math.random() < 0.036 * dm * (1 + bf.silverDrop)) { I.silver++; st.silver++; }
  if (Math.random() < 0.0075 * wLoot()) st.armor.push(giveArmor(rollArmor(0)));
  // update 63: weapon Blueprints come only from chests and bosses now (no more random drops from plain foes or elites)
  if (el) {
    st.elites++; I.tot.elites = (I.tot.elites || 0) + 1;
    if (Math.random() < 0.0005 * lm) { var ebp = dropRelicBp(Math.random() < 0.85 ? 'common' : 'rare'); if (ebp) { st.bps = (st.bps || []).concat(ebp.name); if (ARENA) toast('📜 An elite dropped a Blueprint: ' + ebp.name + '!'); } }
    var rc2 = rollRelic(Math.random() < 0.1 ? 'epic' : 'rare'), n2 = (3 + Math.floor(Math.random() * 4)) * lm; applyParts(rc2, n2); st.parts += n2;
    if (Math.random() < 0.35 * lm) st.armor.push(aogFrag(3 + Math.floor(Math.random() * 4)));
    if (Math.random() < 0.06 * lm) st.armor.push(giveArmor(rollArmor(1)));
    I.silver += 2; st.silver += 2;
    log('Defeated an elite: ' + ELITES[el].label + ' ' + ENEMY_TYPES[I.etype]);
  }
  if (I.guard) {
    var gn = ENEMY_TYPES[I.etype], gg = 100 * worldN(); I.kc['g:' + I.etype] = (I.kc['g:' + I.etype] || 0) + 1;
    S.gold += gg; st.gold += gg; S.chests.push({ id: 'c' + (S.seq++), kind: 'shop', tier: 'silver', date: todayStr(), src: 'guard' });
    var bpm = Math.random() < 0.35 ? giveWeapon(rollWeapon(worldN() === 1 ? 'mid' : worldN() === 2 ? 'high' : 'boss')) : 'no weapon this time';
    if (Math.random() < 0.01) { var gbp = dropRelicBp(Math.random() < 0.7 ? 'common' : 'rare'); if (gbp) { st.bps = (st.bps || []).concat(gbp.name); bpm += ', and a Blueprint: ' + gbp.name; } }
    st.guards.push(gn); st.weapons.push(bpm); I.guard = false;
    log('Guardian defeated: ' + gn + '. ' + bpm);
    if (ARENA) setTimeout(function () { toast('Guardian down: ' + gn + '! +' + gg + ' G, a chest, and ' + bpm + '.'); }, 1200);
  }
  if (I.stage < wLen()) { I.kills++; if (I.kills >= KILLS_PER_STAGE && stageGated()) { I.kills = 0; st.gated = stageGated(); } else if (I.kills >= KILLS_PER_STAGE && mbDue()) { I.kills = KILLS_PER_STAGE; I.mbAt = I.stage; I.mbDown = false; st.mb = mbName(); log('A mini-boss blocks the road at stage ' + I.stage + ': ' + mbName()); } else if (I.kills >= KILLS_PER_STAGE) { I.stage++; I.kills = 0; st.stage = I.stage; if (I.stage % 10 === 0 || I.stage === wLen()) log('Idle: reached stage ' + I.stage + ' of ' + wLen() + (I.stage === wLen() ? '. The World Boss awaits' : '')); } }
  spawnEnemy();
}
function idleAdvance(sec, st) {
  var I = ensureIdle(), pool = idleDps() * sec, guard = 0;
  while (pool > 0 && guard++ < 20000) { if (isWB()) { wbDamage(pool); pool = 0; break; } if (isMB()) { mbDamage(pool * hitInfo().avg); pool = 0; break; } var am = hitInfo().avg; if (pool * am >= I.ehp) { pool -= I.ehp / am; idleKill(st); } else { I.ehp -= pool * am; pool = 0; } }
  if (!isWB()) I.ehp = Math.max(1, I.ehp);
}
function newStats() { return { kills: 0, gold: 0, parts: 0, silver: 0, weapons: [], stage: 0, elites: 0, armor: [], guards: [] }; }
function idleTarget() {
  var I = ensureIdle(), b = ensureBoss();
  if (isWB()) { var wb = WBOSS[worldN() - 1]; return { key: 'wb:' + worldN(), def: wbDef(), hp: I.ehp / wbMax(), hud: 'W' + worldN() + ' · WORLD BOSS' + (I.wbReady ? ' · FINAL STRIKE!' : ''), name: wb.name, elite: 'golden' }; }
  if (false) { var bo = bossOf(b); return { key: 'boss:' + b.bid, def: bo, hp: bossHpFrac(b), hud: b.status === 'won' ? 'BOSS DOWN' : 'W' + worldN() + ' · STAGE 10 · RAID ' + Math.min(3, b.steps.filter(Boolean).length + 1) + '/3', name: bo.name.replace('The ', ''), won: b.status === 'won', escaped: b.status === 'escaped' }; }
  if (I.elite && !ELITES[I.elite]) I.elite = null;
  if (!I.etype || !ENEMY_TYPES[I.etype]) { I.etype = rand(bandOf(I.stage)); I.elite = null; I.guard = false; }
  if (isMB()) I.etype = mbType();
  if (isMB()) return { key: 'mb:' + worldN() + ':' + I.stage, def: mbDef(), hp: I.ehp / enemyMax(), hud: 'MINI-BOSS · W' + worldN() + ' · STAGE ' + I.stage + '/' + wLen() + (I.mbDown ? ' · URGENT QUEST!' : ''), name: mbName(), elite: 'golden' };
  if (I.guard) return { key: 'g:' + I.stage + ':' + I.etype, def: enemyDef(I.etype, null), hp: I.ehp / enemyMax(), hud: 'GUARDIAN · W' + worldN() + ' · STAGE ' + I.stage + '/' + wLen(), name: 'Guardian: ' + ENEMY_TYPES[I.etype], elite: 'golden' };
  if (I.ehp > enemyMax()) I.ehp = enemyMax();
  return { key: 'e:' + I.stage + ':' + I.kills + ':' + I.etype + (I.elite || ''), def: enemyDef(I.etype, I.elite), hp: I.ehp / enemyMax(), hud: (I.elite ? 'ELITE · ' : '') + 'W' + worldN() + ' · STAGE ' + I.stage + '/' + wLen() + ' · ' + (I.kills + 1) + '/' + KILLS_PER_STAGE, name: (I.elite ? ELITES[I.elite].label + ' ' : '') + ENEMY_TYPES[I.etype], elite: I.elite };
}
function idleBurst(atk, realm, xp) {
  var I = ensureIdle(), w = WBY[S.weapons.eq];
  if (knightInit().down) return atk;
  if (!atk) { var b = ensureBoss(); atk = { realm: realm, dmg: Math.max(5, Math.round(xp || 10)), crit: false, kBefore: knightHpFrac(b), kAfter: knightHpFrac(b) }; }
  if (!atk) return null;
  atk.xp = Math.round(xp || 0);
  if (w.el === realm) { atk.dmg = Math.round(atk.dmg * 1.25); atk.affinity = true; }
  if (isWB()) { atk.hpBefore = I.ehp / wbMax(); wbDamage(wbMax() * 0.04); atk.hpAfter = I.ehp / wbMax(); }
  else if (isMB()) { atk.hpBefore = I.ehp / enemyMax(); mbDamage(enemyMax() * 0.08); atk.hpAfter = I.ehp / enemyMax(); }
  else { var st = newStats(); atk.hpBefore = I.ehp / enemyMax(); idleKill(st); atk.hpAfter = 0; atk.kill = true; atk.loot = st; }
  return atk;
}
var idleSaveAt = 0, liveSwing = SWING, liveSkill = {}, liveEnemy = ENEMY_EVERY;
function baseDps() { ensureIdle(); var L = levelInfo(S.xp).level; return (3 + 0.6 * L) * weaponPower(S.weapons.eq) * (1 + 0.1 * skillLv('C')) * (1 + buffs().idleDmg); }
function wbDamage(dmg) {
  var I = S.idle; I.ehp = Math.max(1, I.ehp - dmg);
  I.gf += dmg * 0.0007; var g = Math.floor(I.gf); if (g) { I.gf -= g; S.gold += g; I.tot.gold += g; }
  if (I.ehp <= 1 && !I.wbReady) { I.wbReady = true; log('The World Boss is on its knees. Finish it with the Final Strike quest'); ensureDay(todayStr()); setTimeout(function () { toast('The World Boss is down to 1 HP! The Final Strike quest is on your board.'); render(); }, 900); }
}
function idleHit(dmg, kind) {
  var I = S.idle, st = newStats(), killed = false;
  if (isWB()) { wbDamage(dmg); if (ARENA && ARENA.idleHit) ARENA.idleHit({ dmg: Math.round(dmg), kind: kind, killed: false, hpAfter: idleTarget().hp }); return st; }
  var hi = hitInfo(); dmg *= hi.m;
  if (isMB()) { mbDamage(dmg); if (ARENA && ARENA.idleHit) ARENA.idleHit({ dmg: Math.round(dmg), kind: kind, killed: false, weak: hi.weak, crit: hi.crit, hpAfter: idleTarget().hp }); return st; }
  I.ehp -= dmg;
  if (I.ehp <= 0) { idleKill(st); killed = true; updateStrip(); }
  if (ARENA && ARENA.idleHit) ARENA.idleHit({ dmg: Math.round(dmg), kind: kind, killed: killed, gold: st.gold, weak: hi.weak, crit: hi.crit, hpAfter: idleTarget().hp });
  return st;
}
/* update 54: one Knight, one battlefield. Only the device you used last runs the idle fight, so having the PC and the iPad
   open at the same time never fights (and pays) twice. Opening or tapping a device brings the Knight to it. */
function knightHere() { var o = S.idle && S.idle.own; return !o || o.d === DEV; }
function claimKnight() { var I = ensureIdle(); if (I.own && I.own.d === DEV) return; I.own = { d: DEV, t: Date.now() }; persist(); }
function idleTick() {
  if (!S || document.hidden || cloudHeld() || !knightHere() || !isLive()) return;
  var I = ensureIdle(), now = Date.now(), gap = (now - I.last) / 1000;
  if (gap > 90) { catchUp(); return; }
  I.last = now; if (gap <= 0) return;
  if (knightInit().down) return;
  var kk = knightInit(), KM0 = kmax(), bfr = buffs();
  if (bfr.regen && kk.hp < KM0) kk.hp = Math.min(KM0, kk.hp + bfr.regen * KM0 * gap / 60);
  if (kk.camp) {
    kk.hp = Math.min(KM0, kk.hp + CAMP_REGEN * KM0 * gap / 3600);
    if (breakCamp()) toast('Your Knight broke camp and is back in the fight!');
    var hb0 = document.getElementById('hudHpBar'); if (hb0) hb0.style.width = Math.round(knightHpFrac() * 100) + '%';
    if (now - (idleSaveAt || 0) > 30000) { idleSaveAt = now; persist(); }
    return;
  }
  if (isMB() && I.mbDown) { if (now - (idleSaveAt || 0) > 30000) { idleSaveAt = now; persist(); } return; } // update 61: the mini-boss is on its knees. Nobody swings until your Urgent Quest
  liveEnemy -= gap;
  if (liveEnemy <= 0) {
    liveEnemy += ENEMY_EVERY; var es = enemyStrike(), fell = es.fell;
    if (ARENA && ARENA.enemyHit) ARENA.enemyHit({ dmg: es.dmg, kAfter: knightHpFrac(), fell: fell, stolen: es.stolen, el: es.el, tag: es.tag });
    if (fell) { ensureDay(todayStr()); persist(); setTimeout(render, 1600); toast('Your Knight has fallen! Do the Revival quest on the Quests tab.'); return; }
    if (kk.campNote) { kk.campNote = false; persist(); setTimeout(render, 1200); toast('Your Knight is at 25% HP and made camp. He rests back to 50% (about 2 hours), or heal him now with a quest or a potion.'); return; }
  }
  var bf = buffs(), spd = (I.speedUntil > now ? 1.1 : 1) * (1 + bf.idleSpd) * 1, before = I.stage, found = [], d0 = baseDps() * (I.elite ? 1 + bf.eliteDmg : 1);
  liveSwing -= gap * spd;
  while (liveSwing <= 0) { liveSwing += SWING; found = found.concat(idleHit(d0 * SWING, 'swing').weapons); }
  ['F', 'B', 'M'].forEach(function (k) {
    var l = skillLv(k); if (!l) return;
    if (liveSkill[k] == null) liveSkill[k] = SKILLS[k].cd * (0.3 + 0.7 * Math.random());
    liveSkill[k] -= gap * spd;
    if (liveSkill[k] <= 0) { liveSkill[k] = SKILLS[k].cd; found = found.concat(idleHit(d0 * SKILLS[k].m * (1 + 0.4 * (l - 1)), k).weapons); }
  });
  var gEl = document.getElementById('hudGold'); if (gEl) gEl.textContent = S.gold + ' G';
  var hb = document.getElementById('hudHpBar'); if (hb) hb.style.width = Math.round(knightHpFrac() * 100) + '%';
  var nEl = document.getElementById('tgtName'); if (nEl) nEl.textContent = idleTarget().name;
  if (found.length) toast(found[0] + '!');
  if (!idleSaveAt) idleSaveAt = now;
  if (I.stage !== before || found.length || now - idleSaveAt > 30000) { idleSaveAt = now; persist(); }
}
function catchUp() {
  if (cloudHeld() || !knightHere() || !isLive()) return;
  var I = ensureIdle(), now = Date.now(), gap = (now - I.last) / 1000;
  if (gap < 60) { I.last = now; return; }
  var k = knightInit(), st = newStats(), from = I.stage, fought = 0, camped = 0, campAt = -1, KM = kmax(), b = buffs();
  var perSec = ENEMY_DMG * wDmg() * 1.4 * (1 - Math.min(0.6, b.dmgRed)) / ENEMY_EVERY;
  var waiting = isMB() && I.mbDown; // update 60: the mini-boss is on its knees. Nothing to fight until the Urgent Quest, so the Knight just waits (no hurt, no popup)
  if (!k.down && !waiting) {
    var left = Math.min(gap, 72 * 3600);
    while (left > 0) {
      var dt = Math.min(300, left); left -= dt;
      if (b.regen) k.hp = Math.min(KM, k.hp + b.regen * KM * dt / 60);
      if (k.camp) { camped += dt; k.hp = Math.min(KM, k.hp + CAMP_REGEN * KM * dt / 3600); if (k.hp >= KM * 0.5) k.camp = false; continue; }
      if (fought >= IDLE_CAP) continue;
      idleAdvance(dt, st); fought += dt; k.hp = Math.max(1, k.hp - perSec * dt);
      if (k.hp <= KM * 0.25) { k.camp = true; if (campAt < 0) campAt = fought; }
    }
    k.hp = Math.round(k.hp); k.campNote = false;
  }
  I.last = now; persist();
  if (!st.kills && !camped && !st.mb) return;
  var fmt = function (sec) { var h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60); return (h ? h + 'h ' : '') + m + 'm'; };
  var msg = 'Your Knight fought for ' + fmt(fought) + (fought >= IDLE_CAP ? ' (8h max)' : '') + ': ' + st.kills + ' enemies down, +' + st.gold + ' G' +
    (st.parts ? ', +' + st.parts + ' relic parts' : '') + (st.silver ? ', +' + st.silver + ' Refiner’s Silver' : '') + (st.elites ? ', ' + st.elites + ' elite' + (st.elites > 1 ? 's' : '') + ' slain' : '') + (st.guards && st.guards.length ? ', GUARDIAN DEFEATED: ' + st.guards.join(', ') : '') +
    (st.weapons.length ? '. Found: ' + st.weapons.join('; ') : '') + (st.armor.length ? '. Armor: ' + st.armor.join('; ') : '') +
    (I.stage > from ? '. Now on stage ' + I.stage + ' of ' + wLen() + '.' : '.') + (isMB() ? ' 👑 A mini-boss blocks the road: ' + mbName() + '. Beat it with your Urgent Quest.' : '') +
    (camped ? ' 🏕️ He made camp at 25% HP and rested for ' + fmt(camped) + (k.camp ? '. Still resting: heal him with a quest or potion, or let him rest to 50%.' : ', then went back to the fight.') : '') + ' HP: ' + k.hp + ' / ' + KM + '.';
  if ($('#ov').hidden) { showText('WHILE YOU WERE AWAY', msg); render(); } else toast(msg);
}

/* manna bounties: a 5-hour clock that only runs from 7 AM to midnight */
var BOUNTY_POOL = [
  ['n1', 'F', 'Quick scripture check: read today’s verse card twice, then say it once without looking.', 5], ['n2', 'F', 'One-minute prayer for the first person who crossed your mind today.', 3],
  ['n3', 'F', 'Read one Psalm out loud.', 5], ['n4', 'F', 'Write one line of thanks to God on a sticky note.', 3],
  ['n5', 'B', 'Hydration break: a full glass of water, then 20 squats.', 5], ['n6', 'B', 'Stretch reset: 5 minutes of hips, hamstrings and shoulders.', 5],
  ['n7', 'B', 'Max push-ups in one set. Log the number.', 5], ['n8', 'B', '10-minute walk, phone in your pocket.', 10],
  ['n9', 'M', 'Flip through today’s class notes for 10 minutes.', 10], ['n10', 'M', 'Solve one physics problem you skipped.', 15],
  ['n11', 'M', 'Watch a 10-minute electronics or medical-device video and write one takeaway.', 12], ['n12', 'M', 'Notification sweep: clear 10 messages or alerts.', 10],
  ['n13', 'C', '10-minute guitar riff drill with a metronome.', 10], ['n14', 'C', '5-item room tidy: put away five things that are out of place.', 5],
  ['n15', 'C', 'Sketch one gadget idea as three boxes.', 10], ['n16', 'C', 'Workbench reset: every tool back in its place.', 10],
  ['n17', 'K', 'Send a friend a voice message just to check in.', 5], ['n18', 'K', 'Help someone at home with one task before they ask.', 10],
  ['n19', 'K', 'Refill the stray-feeding kit.', 5], ['n20', 'K', 'Leave a genuinely kind comment for a friend.', 3],
  ['n21', 'T', 'Log today’s spending in your Cash tab.', 5], ['n22', 'T', 'Write one way your skills could earn money this month.', 5],
  ['n23', 'T', 'Check one subscription or expense: keep it or cut it.', 5], ['n24', 'T', 'Message one possible tutoring student or parent.', 10],
  // update 41: New Horizon bounties
  ['n25', 'F', 'Look up one word from today’s verse in Hebrew or Greek.', 5], ['n26', 'F', 'Two minutes of silent listening prayer. No words.', 3], ['n27', 'F', 'Sing or hum one hymn you have never sung.', 5],
  ['n28', 'B', 'Juggling or balance drill for 5 minutes.', 5], ['n29', 'B', 'Learn one new stretch or yoga pose and hold it 60 seconds.', 3], ['n30', 'B', '20 seconds on one leg with eyes closed, each side.', 2],
  ['n31', 'M', 'Learn 5 words in a new language.', 5], ['n32', 'M', 'Open a random encyclopedia article and remember one fact to share.', 5], ['n33', 'M', 'Five mental math problems, no calculator.', 5],
  ['n34', 'C', 'Doodle the nearest object in 2 minutes.', 3], ['n35', 'C', 'Fold a paper airplane design you have never tried and test it.', 5], ['n36', 'C', 'Learn one knot (or tie one from memory).', 5],
  ['n37', 'K', 'Ask someone a question you have never asked them, like "what was your best day this year?"', 5], ['n38', 'K', 'Learn "thank you" in a new language and use it.', 3], ['n39', 'K', 'Give one specific compliment about someone’s effort.', 2],
  ['n40', 'T', 'Look up the price of one thing 10 years ago and today. Work out the inflation.', 5], ['n41', 'T', 'Write one sentence on what problem a business you used today solves.', 3], ['n42', 'T', 'Find one free course for a skill you have never studied.', 5],
  // update 55: KiCad bounties
  ['n43', 'C', 'KiCad: make (or fix) one footprint and save it in your own library.', 15], ['n44', 'C', 'KiCad: run DRC and clear every error on your board.', 15], ['n45', 'C', 'KiCad: route 5 traces on your current board.', 10],
  ['n46', 'M', 'Read the "Typical Application" section of one chip datasheet and sketch the circuit.', 10],
  // update 58: Wave's ideas
  ['n47', 'B', 'Eat one vegetable with your next meal. Any colour counts.', 5], ['n48', 'K', 'High-five or fist-bump a friend and say one kind thing.', 2],
  ['n49', 'K', 'Share a snack with someone near you.', 5], ['n50', 'B', 'Step outside for 10 minutes with your phone in your pocket.', 10],
  ['n51', 'T', 'Reply to one tutoring or repair lead, or post one offer with your price.', 10], ['n52', 'F', 'Thank God out loud for one thing that went well today.', 1],
  ['n53', 'B', 'Drink a full glass of water, then eat a Thai fruit you rarely eat.', 5], ['n54', 'K', 'Ask a classmate how their day is going, and really listen.', 5],
  ['n55', 'F', 'Pray for the person who last praised you, and give God the credit for what they praised.', 2], ['n56', 'T', 'Check one price before you buy: is there a cheaper honest option?', 3]
].map(function (a) { return { id: a[0], realm: a[1], text: a[2], mins: a[3] }; });
var BPERIOD = 18000, AWAKE_START = 7 * 3600, AWAKE_LEN = 17 * 3600;
function awakeSec(ms) {
  var d = new Date(ms), mid = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  var D = Math.round((mid - new Date(2026, 0, 1).getTime()) / 86400000), s = (ms - mid) / 1000;
  return D * AWAKE_LEN + Math.min(Math.max(s - AWAKE_START, 0), AWAKE_LEN);
}
function bountyPeriod() { return Math.floor(awakeSec(Date.now()) / BPERIOD); }
function bountySet(p) {
  var rng = seeded('manna' + p), realms = shuffle(Object.keys(R), rng).slice(0, 3);
  return realms.map(function (k) { var pool = BOUNTY_POOL.filter(function (b) { return b.realm === k; }); return pool[Math.floor(rng() * pool.length)]; });
}
function ensureBounty() { ensureIdle(); var p = bountyPeriod(); if (S.bounty.p !== p) S.bounty = { p: p, done: [] }; return S.bounty; }
function bountyLeft() { var a = awakeSec(Date.now()); return BPERIOD - (a % BPERIOD); }
function isNight() { return new Date().getHours() < 7; }
function fmtHMS(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 3600) + 'h ' + pad(Math.floor(s % 3600 / 60)) + 'm ' + pad(s % 60) + 's'; }
function claimBounty(id) {
  var bs = ensureBounty(); if (bs.done.indexOf(id) >= 0) return;
  var q = BOUNTY_POOL.filter(function (b) { return b.id === id; })[0]; if (!q || bountySet(bs.p).indexOf(q) < 0) return;
  undoSnap = JSON.stringify(S);
  var xp = Math.round(12 * mult()); addXp(xp, q.realm); S.gold += 25; S.idle.silver += 2;
  S.idle.speedUntil = Math.max(Date.now(), S.idle.speedUntil) + 3600000;
  bs.done.push(id); S.stats.quests++;
  log('Manna bounty cleared: ' + q.text);
  var atk = idleBurst(makeAtk(q.realm, xp, isGolden(), false), q.realm, xp);
  persist(); render(); battleOv(atk);
  toast('Bounty cleared! +' + xp + ' XP · +25 G · +2 Refiner’s Silver · +10% idle speed for 1h', true); beep(2);
}

/* armory actions */
function wupCost(l) { return { g: Math.round(40 * Math.pow(1.55, l - 1)), s: l }; }
function skCost(l) { return 240 * Math.pow(2, l - 1); }
var SK_GEMS = [0, 50, 70, 120, 200]; // update 32: Gems to go from level l to l + 1
function skGems(l) { return SK_GEMS[l] || 200; }
function buyWeapon(id) {
  if (!WPRICE[id] || S.weapons.own[id] || wShopLock(id)) return;
  var p = WSHOP[WBY[id].tier].price / 4; if (S.gold < p) return;
  if (!S.weapons.parts) S.weapons.parts = {};
  var n = (S.weapons.parts[id] || 0) + 1; S.gold -= p; S.weapons.parts[id] = n;
  if (n >= 4) { delete S.weapons.parts[id]; S.weapons.own[id] = 1; log('Forged ' + WBY[id].name); persist(); render(); toast('All 4 parts forged: ' + WBY[id].name + ' is yours! Equip it to swing it.'); beep(3); return; }
  log('Forged the ' + WPARTS[n - 1] + ' of ' + WBY[id].name); persist(); render(); toast(WPARTS[n - 1] + ' forged (' + n + '/4). ' + (4 - n) + ' more part' + (n === 3 ? '' : 's') + ' to go.'); beep(2);
}
function upWeapon(id) { var l = weaponLv(id); if (!l || l >= 10) return; var c = wupCost(l); if (S.gold < c.g || S.idle.silver < c.s) return; S.gold -= c.g; S.idle.silver -= c.s; S.weapons.own[id] = l + 1; persist(); render(); toast(WBY[id].name + ' upgraded to +' + l + '!'); beep(2); }
function equipWeapon(id) { if (!S.weapons.own[id]) return; S.weapons.eq = id; persist(); render(); toast('Equipped ' + WBY[id].name); }
function upSkill(k) { var l = skillLv(k); if (!l || l >= 5) return; var c = skCost(l), gm = skGems(l); if (S.gold < c || (S.gems || 0) < gm) { toast('You need ' + c + ' G and ' + gm + ' Gems.'); return; } S.gold -= c; S.gems -= gm; S.skills[k] = l + 1; persist(); render(); toast(SKILLS[k].name + ' is now level ' + (l + 1) + '!'); beep(2); }

/* views */
var armTab = 'w', wFilt = 'all', aFilt = 'all', aSlotF = 'helmet';
function weapCanvas(id, big) { return '<canvas class="wcv' + (big ? ' big' : '') + '" width="16" height="44" data-weap="' + id + '" aria-hidden="true"></canvas>'; }
function weaponSprite(id) {
  var w = WBY[id];
  if (hdOn() && HD.weap[w.type] && HD.weap[w.type][w.tier]) { var hw = HD.weap[w.type][w.tier]; return sprite('hdw:' + w.type + ':' + w.tier, hw.rows, hw.pal, true); }
  var a = WEAP_ART[w.type], tc = WTIER[w.tier].col, ec = RCOL[w.el] || '#ff8a2b', p = { o: '#0b0d14', e: ec };
  Object.keys(a.map).forEach(function (ch) { var m = a.map[ch][0], t = +a.map[ch][1]; p[ch] = m === 'blade' ? ramp4(tc)[t] : m === 'gem' ? ramp4(ec)[t] : (KR[m] || KR.gold)[t]; });
  return sprite('w64:' + id, a.rows, p, true);
}
function drawWeapons() { document.querySelectorAll('canvas[data-weap]').forEach(function (c) { var g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, c.width, c.height); g.drawImage(weaponSprite(c.getAttribute('data-weap')), 0, 0); }); }
function viewWeapons() {
  ensureIdle();
  var eq = WBY[S.weapons.eq], dps = idleDps();
  var head = '<section class="panel"><div class="sec-head"><h2>Weapons</h2><span class="sub">Idle damage: ' + dps.toFixed(1) + ' per second · Refiner’s Silver: ' + S.idle.silver + ' · Raid Sigils: ' + (S.sigils || 0) + '</span></div>' +
    '<div class="weq">' + weapCanvas(eq.id, true) + '<div><div class="wn">' + esc(eq.name) + ' +' + (weaponLv(eq.id) - 1) + '</div><div class="sub" style="color:var(--muted);font-size:13px">' + WTIER[eq.tier].label + ' · ' + R[eq.el].klass + ' stance · ' + esc(STANCE[eq.el]) + (fullStance() ? ' · FULL (3+ armor): ' + STANCE_FULL[eq.el] : ' · wear 3 ' + R[eq.el].klass + ' armor for FULL: ' + STANCE_FULL[eq.el]) + '. Quests of this class burst 25% harder.</div><div class="sub" style="font-size:13px;margin-top:4px">' + esc(eq.blurb) + '</div></div></div></section>';
  var cardFor = function (w) {
    var own = weaponLv(w.id), t = WTIER[w.tier], acts = '';
    if (own) {
      if (S.weapons.eq !== w.id) acts += '<button class="btn small" data-act="wequip" data-id="' + w.id + '">Equip</button>';
      else acts += '<span class="stamp s">EQUIPPED</span>';
      if (own < 10) { var c = wupCost(own); acts += '<button class="btn ghost small" data-act="wup" data-id="' + w.id + '"' + (S.gold < c.g || S.idle.silver < c.s ? ' disabled' : '') + '>Upgrade · ' + c.g + ' G + ' + c.s + ' silver</button>'; }
    } else if (WPRICE[w.id]) {
      var lock = wShopLock(w.id), pn = (S.weapons.parts || {})[w.id] || 0, pp = WSHOP[w.tier].price / 4;
      if (hasBp(w.id)) acts += '<div class="wparts" aria-label="' + pn + ' of 4 parts forged">' + WPARTS.map(function (nm, i) { return '<span class="' + (i < pn ? 'on' : '') + '">' + nm + '</span>'; }).join('') + '</div>';
      if (!hasBp(w.id) && (S.sigils || 0) >= 4) acts += '<button class="btn ghost small" data-act="sigil" data-k="w" data-id="' + w.id + '">Use 4 Raid Sigils</button>';
      acts += lock ? '<span class="sub" style="color:var(--muted);font-size:12px">🔒 ' + lock + (hasBp(w.id) ? ' · ' + WSHOP[w.tier].price + ' G in 4 parts' : ' · Blueprint drops from chests, Guardians, World Bosses and raids') + '</span>'
        : '<button class="btn small" data-act="wbuy" data-id="' + w.id + '"' + (S.gold < pp ? ' disabled' : '') + '>Forge ' + WPARTS[pn] + ' (' + (pn + 1) + '/4) · ' + pp + ' G</button>';
    }
    else acts += '<span class="sub" style="color:var(--muted);font-size:12px">Drops from idle battle, elites and boss chests</span>';
    var wd = S.weapons.eq === w.id ? itemDot('w') : '';
    return '<div class="wcard' + (own ? '' : ' locked') + '"' + (wd ? ' data-dot="w"' : '') + ' style="--wt:' + t.col + '">' + wd + weapCanvas(w.id) + '<div class="wbody"><div class="rr" style="color:' + t.col + '">' + t.label + ' · ' + R[w.el].klass + '</div><div class="wn">' + (own || WPRICE[w.id] || w.tier === 'common' ? esc(w.name) : '???') + (own > 1 ? ' +' + (own - 1) : '') + '</div>' +
      '<div class="sub" style="color:var(--muted);font-size:12px">Power ×' + weaponPower(w.id).toFixed(2) + (own ? '' : ' at +0') + '</div><div class="wacts">' + acts + '</div></div></div>';
  };
  var wtile = function (id) { var w = WBY[id], own = weaponLv(id), eqd = S.weapons.eq === id; return bagTile('w', id, weapCanvas(id), { own: own, eq: eqd, lv: own > 1 ? own - 1 : 0, col: WTIER[w.tier].col, name: own || WPRICE[id] || w.tier === 'common' ? w.name : '???', dot: eqd && itemDot('w') ? 'w' : '', pct: !own && hasBp(id) ? Math.round(((S.weapons.parts || {})[id] || 0) / 4 * 100) : null }); };
  var wcard = function (id) { return cardFor(WBY[id]); };
  return head + '<section class="panel bagbar">' + filterBar('wf', wFilt) + '<div class="fbar">' + bagToggle() + '<span class="sub">Tap any weapon to see it</span></div></section>' + ['common', 'uncommon', 'rare', 'epic', 'legend', 'mythic'].map(function (t) {
    var list = WEAPONS.filter(function (w) { return w.tier === t && (wFilt === 'all' || w.el === wFilt); }), have = list.filter(function (w) { return weaponLv(w.id); }).length;
    var ids = list.filter(function (w) { return !bagOwn || weaponLv(w.id); }).map(function (w) { return w.id; });
    return bagSection('w', WTIER[t].label, WTIER[t].col, have + ' / ' + list.length + ' owned', ids, wtile, wcard);
  }).join('');
}
function viewSkills() { return viewSkills1() + safePanel(viewMastery); }
function viewSkills1() {
  var cards = Object.keys(SKILLS).map(function (k) {
    var sk = SKILLS[k], l = skillLv(k), rl = realmLv(k), c = l && l < 5 ? skCost(l) : 0;
    var sd = itemDot('s', 's:' + k + ':' + l);
    return '<div class="skcard' + (l ? '' : ' locked') + '"' + (sd ? ' data-dot="s"' : '') + ' style="--rc:var(--' + R[k].cls + ')">' + sd + '<div class="rr">' + R[k].klass + ' · ' + (sk.kind === 'active' ? 'Active' : 'Passive') + '</div><div class="wn">' + esc(sk.name) + (l ? ' · Lv ' + l : '') + '</div>' +
      '<div class="sub" style="font-size:13px">' + esc(sk.what) + '</div>' +
      (l ? (l < 5 ? '<button class="btn small" data-act="skup" data-k="' + k + '"' + (S.gold < c || (S.gems || 0) < skGems(l) ? ' disabled' : '') + '>Level up · ' + c + ' G + ' + skGems(l) + ' 💎</button>' : '<span class="stamp s">MAX</span>') :
        '<div class="sub" style="color:var(--muted);font-size:12px">Unlocks at ' + R[k].klass + ' level ' + sk.req + ' (you are level ' + rl + ')</div>') + '</div>';
  }).join('');
  return '<section class="panel"><div class="sec-head"><h2>Skills</h2><span class="sub">Unlock at class level 20. Upgrades cost Gold and 💎 Gems (' + (S.gems || 0) + ' held): 1 per Hard quest, 2 per Raid win.</span></div><div class="skgrid" style="margin-top:12px">' + cards + '</div></section>';
}

/* update 22: Class Mastery. Class levels never go down; on top of them:
   ranks with a small bonus each (no cap), a second skill per class from class level 10 that grows by itself,
   and a subclass choice at class level 20 (S.subclass[k], switch later for 500 G). */
var RANKS = [[1, 'Novice'], [5, 'Journeyman'], [10, 'Adept'], [20, 'Master'], [35, 'Elder'], [50, 'Patriarch'], [75, 'Legend']];
function rankOf(k) {
  var lv = realmLv(k), i = 0; RANKS.forEach(function (r, j) { if (lv >= r[0]) i = j; });
  var stars = lv >= 100 ? Math.floor((lv - 75) / 25) : 0;
  return { lv: lv, i: i, name: RANKS[i][1] + (stars ? ' ' + '★'.repeat(Math.min(stars, 5)) + (stars > 5 ? '+' + (stars - 5) : '') : ''), next: RANKS[i + 1] || null, bonus: 0.02 * (i + stars) };
}
var SKILL2 = { F: ['Gideon’s Trumpet', 'eliteDmg', 0.06, 'Three hundred trumpets broke the camp: more damage to elites.'], B: ['Nehemiah’s Wall', 'dmgRed', 0.03, 'Build the wall with one hand, hold a sword in the other: less damage taken.'],
  M: ['Daniel’s Insight', 'xpAll', 0.02, 'Ten times wiser: a little more XP from every quest.'], C: ['Hiram’s Bellows', 'idleDmg', 0.05, 'Bronze for the Temple: more idle damage.'],
  K: ['Widow’s Oil', 'maxHp', 0.04, 'The jar never ran dry: more max HP.'], T: ['Widow’s Mite', 'idleGold', 0.05, 'Small coins, given faithfully, add up: more idle Gold.'] };
var SUBS = { F: [['Prophet', ['xpR', 'F', 0.1], 'Speaks truth: +10% Faith XP'], ['Priest', ['maxHp', null, 0.1], 'Stands in the gap: +10% max HP']],
  B: [['Warrior', ['idleDmg', null, 0.1], 'Hits hard: +10% idle damage'], ['Runner', ['idleSpd', null, 0.1], 'Runs the race: +10% idle attack speed']],
  M: [['Scholar', ['xpR', 'M', 0.1], 'Studies hard: +10% Mind XP'], ['Inventor', ['idleDmg', null, 0.1], 'Builds gadgets that fight: +10% idle damage']],
  C: [['Carpenter', ['goldR', 'C', 0.1], 'Builds to sell: +10% Craft Gold'], ['Smith', ['silverDrop', null, 0.15], 'Works the furnace: +15% Refiner’s Silver drops']],
  K: [['Healer', ['maxHp', null, 0.1], 'Binds wounds: +10% max HP'], ['Shepherd', ['partDrop', null, 0.15], 'Finds the lost: +15% relic part drops']],
  T: [['Steward', ['idleGold', null, 0.1], 'Grows what he is given: +10% idle Gold'], ['Trader', ['goldR', 'T', 0.1], 'Buys low, sells honest: +10% Treasury Gold']] };
var SKILL2_LV = 40, SUB_LV = 100, SUB_SWITCH = 500;
function skill2Lv(k) { var lv = realmLv(k); return lv < SKILL2_LV ? 0 : Math.min(5, Math.floor((lv - SKILL2_LV) / 5) + 1); }
function masteryFx() {
  var fx = [];
  Object.keys(R).forEach(function (k) {
    var rk = rankOf(k); if (rk.bonus) { fx.push(['xpR', k, rk.bonus]); fx.push(['goldR', k, rk.bonus]); }
    var l2 = skill2Lv(k); if (l2) fx.push([SKILL2[k][1], null, SKILL2[k][2] * l2]);
    var sub = (S.subclass || {})[k]; if (sub != null && SUBS[k][sub]) fx.push(SUBS[k][sub][1]);
  });
  return fx;
}
function viewMastery() {
  var cards = Object.keys(R).map(function (k) {
    var rk = rankOf(k), l2 = skill2Lv(k), sub = (S.subclass || {})[k], sk = SKILL2[k];
    var subHtml = rk.lv < SUB_LV ? '<div class="sub" style="color:var(--muted);font-size:12px">Subclass unlocks at ' + R[k].klass + ' level ' + SUB_LV + '</div>' :
      '<div class="subpick">' + SUBS[k].map(function (o, i) { var on = sub === i; return '<button class="btn small' + (on ? '' : ' ghost') + '" data-act="subclass" data-k="' + k + '" data-i="' + i + '"' + (on ? ' aria-pressed="true"' : '') + '>' + esc(o[0]) + (on ? ' ✓' : sub != null ? ' · ' + SUB_SWITCH + ' G' : '') + '</button>'; }).join('') + '</div>' +
      '<div class="sub" style="font-size:12px">' + (sub != null ? esc(SUBS[k][sub][2]) : 'Pick a path: ' + SUBS[k].map(function (o) { return esc(o[2]); }).join(' · ')) + '</div>';
    return '<div class="skcard" style="--rc:var(--' + R[k].cls + ')"><div class="rr">' + R[k].klass + ' · level ' + rk.lv + '</div><div class="wn">' + esc(rk.name) + (rk.bonus ? ' · +' + Math.round(rk.bonus * 100) + '% ' + R[k].name + ' XP and Gold' : '') + '</div>' +
      (rk.next ? '<div class="sub" style="font-size:12px;color:var(--muted)">Next rank: ' + rk.next[1] + ' at level ' + rk.next[0] + '</div>' : '') +
      '<div class="sub" style="font-size:13px;margin-top:6px"><b>' + esc(sk[0]) + '</b>' + (l2 ? ' · Lv ' + l2 + ': ' + esc(effText([sk[1], null, sk[2] * l2])) : ' · unlocks at level ' + SKILL2_LV) + '</div><div class="sub" style="font-size:12px;color:var(--muted)">' + esc(sk[3]) + '</div>' + subHtml + '</div>';
  }).join('');
  return '<section class="panel"><div class="sec-head"><h2>Class Mastery</h2><span class="sub">Ranks never cap. Second skills grow by themselves as your class levels rise.</span></div><div class="skgrid" style="margin-top:12px">' + cards + '</div></section>';
}
/* daily login rewards: a 7-day calendar, missing a day restarts it */
var LOGIN = [['30 G', 'coin'], ['2 silver', 'gem'], ['50 G', 'coin'], ['Chest', 'chest'], ['3 silver + 50 G', 'gem'], ['Shield', 'shield'], ['Gold chest + 100 G', 'crown']];
function loginState() {
  ensureIdle(); if (!S.login) S.login = { last: '', day: 0 };
  var t = todayStr(), y = addDays(t, -1);
  return { ready: S.login.last !== t, day: S.login.last === t ? S.login.day : (S.login.last === y ? S.login.day % 7 + 1 : 1), broke: !!S.login.last && S.login.last !== t && S.login.last !== y };
}
function loginGrid(ls) {
  return '<div class="login-grid">' + LOGIN.map(function (r, i) { var d = i + 1, st = d < ls.day || (d === ls.day && !ls.ready) ? ' got' : d === ls.day ? ' today' : ' later'; return '<div class="lc' + st + '">' + icon(r[1]) + '<b>DAY ' + d + '</b><span>' + esc(r[0]) + '</span></div>'; }).join('') + '</div>';
}
function showLogin() {
  var ls = loginState(); if (!ls.ready) return;
  $('#ov').hidden = false;
  $('#ov').innerHTML = '<div class="ov-card wide"><div class="rar">DAILY LOGIN REWARD</div><h2>Day ' + ls.day + ' of 7</h2>' + loginGrid(ls) +
    '<p class="sub" style="color:var(--muted);font-size:13px">' + (ls.broke ? 'You missed a day, so the calendar restarted at day 1. ' : '') + 'Come back tomorrow for day ' + (ls.day % 7 + 1) + '. Miss a day and it restarts.</p>' +
    '<div class="acts"><button class="btn" data-act="loginclaim">Claim day ' + ls.day + '</button><button class="btn ghost" data-act="closeov">Later</button></div></div>';
}
function claimLogin() {
  var ls = loginState(); if (!ls.ready) return;
  var d = ls.day, msg = LOGIN[d - 1][0];
  if (d === 1) S.gold += 30;
  else if (d === 2) S.idle.silver += 2;
  else if (d === 3) S.gold += 50;
  else if (d === 4) S.chests.push({ id: 'c' + (S.seq++), kind: 'shop', tier: 'silver', date: todayStr(), src: 'login' });
  else if (d === 5) { S.idle.silver += 3; S.gold += 50; }
  else if (d === 6) { if (S.shields < 2) S.shields++; else { S.gold += 40; msg = '40 G (your shields were full)'; } }
  else { S.chests.push({ id: 'c' + (S.seq++), kind: 'login', tier: 'golden', date: todayStr(), src: 'login' }); S.gold += 100; }
  S.login = { last: todayStr(), day: d };
  log('Daily login, day ' + d + ': ' + msg);
  persist(); closeOv(); render(); toast('Day ' + d + ' login reward: ' + msg + '!'); beep(3);
}
/* update 15: daily scroll of great quotes */
var QUOTES = [
  ['Be strong and of a good courage; be not afraid.', 'Joshua 1:9'],
  ['Whatsoever ye do, do it heartily, as to the Lord, and not unto men.', 'Colossians 3:23'],
  ['Let us not be weary in well doing: for in due season we shall reap, if we faint not.', 'Galatians 6:9'],
  ['Commit thy works unto the LORD, and thy thoughts shall be established.', 'Proverbs 16:3'],
  ['Iron sharpeneth iron; so a man sharpeneth the countenance of his friend.', 'Proverbs 27:17'],
  ['For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.', '2 Timothy 1:7'],
  ['For who hath despised the day of small things?', 'Zechariah 4:10'],
  ['Go to the ant, thou sluggard; consider her ways, and be wise.', 'Proverbs 6:6'],
  ['By perseverance the snail reached the ark.', 'Charles Spurgeon'],
  ['Thou hast made us for thyself, O Lord, and our heart is restless until it finds its rest in thee.', 'Augustine, Confessions'],
  ['Expect great things from God. Attempt great things for God.', 'William Carey'],
  ['He is no fool who gives what he cannot keep to gain that which he cannot lose.', 'Jim Elliot'],
  ['Never be afraid to trust an unknown future to a known God.', 'Corrie ten Boom'],
  ['Character is what you are in the dark.', 'D. L. Moody'],
  ['God’s work done in God’s way will never lack God’s supply.', 'Hudson Taylor'],
  ['Courage is not simply one of the virtues, but the form of every virtue at the testing point.', 'C. S. Lewis'],
  ['If you can’t fly, then run. If you can’t run, then walk. If you can’t walk, then crawl. But whatever you do, you have to keep moving forward.', 'Martin Luther King Jr.'],
  ['Every saint has a past, and every sinner has a future.', 'Oscar Wilde'],
  ['We are what we repeatedly do. Excellence, then, is not an act, but a habit.', 'Will Durant, on Aristotle'],
  ['The impediment to action advances action. What stands in the way becomes the way.', 'Marcus Aurelius'],
  ['Waste no more time arguing about what a good man should be. Be one.', 'Marcus Aurelius'],
  ['It is not that we have a short time to live, but that we waste a lot of it.', 'Seneca'],
  ['First say to yourself what you would be; and then do what you have to do.', 'Epictetus'],
  ['No man is free who is not master of himself.', 'Epictetus'],
  ['Never give in, never give in, never, never, never.', 'Winston Churchill'],
  ['If I have seen further it is by standing on the shoulders of Giants.', 'Isaac Newton'],
  ['Life is like riding a bicycle. To keep your balance you must keep moving.', 'Albert Einstein'],
  ['Nothing in life is to be feared, it is only to be understood.', 'Marie Curie'],
  ['The first principle is that you must not fool yourself, and you are the easiest person to fool.', 'Richard Feynman'],
  ['Work as if you were to live a hundred years. Pray as if you were to die tomorrow.', 'Benjamin Franklin'],
  ['Well done is better than well said.', 'Benjamin Franklin'],
  ['We ought not to be weary of doing little things for the love of God.', 'Brother Lawrence']
];
var quoteShift = 0;
function quoteScroll() {
  var t = todayStr(), i = (Math.floor(seeded('quote-' + t)() * QUOTES.length) + quoteShift) % QUOTES.length, q = QUOTES[i];
  return '<section class="panel scroll"><div class="scroll-in"><p class="scroll-k">Today’s scroll</p><blockquote>“' + esc(q[0]) + '”</blockquote><p class="scroll-by">— ' + esc(q[1]) + '</p></div><button class="btn ghost small" data-act="quote" aria-label="Unroll another quote">Another</button></section>';
}

/* update 15: Christmas event pass (Dec 1-25 earns stars, claim until Dec 31) */
var ADVENT = [
  ['50 G', function () { S.gold += 50; }], ['2 Refiner’s Silver', function () { S.idle.silver += 2; }], ['Skip token', function () { S.skips += 1; }],
  ['100 G', function () { S.gold += 100; }], ['Standard chest', function () { S.chests.push({ id: 'c' + (S.seq++), kind: 'shop', tier: 'silver', date: todayStr(), src: 'advent' }); }],
  ['3 Refiner’s Silver', function () { S.idle.silver += 3; }], ['Armor piece', function () { return giveArmor(rollArmor(1)); }], ['150 G', function () { S.gold += 150; }],
  ['Streak shield', function () { S.shields = Math.min(2, S.shields + 1); }], ['Golden chest', function () { S.chests.push({ id: 'c' + (S.seq++), kind: 'login', tier: 'golden', date: todayStr(), src: 'advent' }); }],
  ['5 Refiner’s Silver', function () { S.idle.silver += 5; }], ['200 G', function () { S.gold += 200; }], ['Rare+ armor piece', function () { return giveArmor(rollArmor(2)); }],
  ['Weapon roll', function () { return giveWeapon(rollWeapon('high')); }], ['Boss chest', function () { S.chests.push({ id: 'c' + (S.seq++), kind: 'boss', tier: 'boss', date: todayStr(), src: 'advent' }); }],
  ['300 G', function () { S.gold += 300; }], ['8 Refiner’s Silver', function () { S.idle.silver += 8; }], ['Rare+ armor piece', function () { return giveArmor(rollArmor(2)); }],
  ['2 Boss chests', function () { for (var k = 0; k < 2; k++) S.chests.push({ id: 'c' + (S.seq++), kind: 'boss', tier: 'boss', date: todayStr(), src: 'advent' }); }],
  ['Star of Bethlehem Staff blueprint', function () { return giveWeapon('w38'); }]
];
function adventNeed(i) { return Math.ceil((i + 1) * 1.5); }
// update 58: the Christmas Pass comes back every December (it was 2026 only). Each year has its own claimed count.
function advY() { return todayStr().slice(0, 4); }
function adventOn() { return todayStr().slice(5) >= '12-01'; }
function advGot() { if (!S.advent) S.advent = { got: 0 }; var y = advY(); return y === '2026' ? (S.advent.got || 0) : ((S.advent.by || {})[y] || 0); }
function advInc() { var y = advY(); if (y === '2026') S.advent.got = (S.advent.got || 0) + 1; else { S.advent.by = S.advent.by || {}; S.advent.by[y] = (S.advent.by[y] || 0) + 1; } }
function adventStars() { var n = 0, y = advY(); for (var d = y + '-12-01'; d <= y + '-12-25'; d = addDays(d, 1)) { var day = S.days[d]; if (!day) continue; if (day.cleared) n++; if ((day.done || []).indexOf('luke') >= 0 && (day.skipped || []).indexOf('luke') < 0) n++; } return n + (y === '2026' && S.advent && S.advent.bonus || 0); }
/* update 33: one-time Christmas Pass catch-up after a fresh start. Gives the stars a full
   Dec 1 .. yesterday would have earned (1 cleared + 1 Luke per day), minus stars already earned. */
function adventCatchStars() {
  var t = todayStr(); if (!adventOn() || t > '2026-12-14' || (S.advent && S.advent.catchDone)) return 0;
  var full = 0, has = 0; for (var d = '2026-12-01'; d < t && d <= '2026-12-25'; d = addDays(d, 1)) { full += 2; var day = S.days[d]; if (!day) continue; if (day.cleared) has++; if ((day.done || []).indexOf('luke') >= 0 && (day.skipped || []).indexOf('luke') < 0) has++; }
  return Math.max(0, full - has);
}
function showAdventCatch() {
  var n = adventCatchStars(); if (!n) return false; var t = parse(todayStr()).getDate();
  $('#ov').hidden = false;
  $('#ov').innerHTML = '<div class="ov-card"><div class="rar">🎄 CHRISTMAS PASS CATCH-UP</div><h2>+' + n + '★</h2>' +
    '<p>Your journey started fresh, but the Christmas countdown didn’t wait. Here are the stars for Dec 1–' + (t - 1) + ' (a cleared day and a Luke chapter each), so you can pick up at Luke ' + t + '.</p>' +
    '<p class="sub" style="color:var(--muted);font-size:13px">One-time gift. It disappears once you accept.</p>' +
    '<div class="acts"><button class="btn" data-act="advcatch">Accept</button></div></div>';
  return true;
}
function acceptAdventCatch() {
  var n = adventCatchStars(); if (!S.advent) S.advent = { got: 0 };
  S.advent.bonus = (S.advent.bonus || 0) + n; S.advent.catchDone = 1;
  log('Christmas Pass catch-up: +' + n + ' stars'); persist(); closeOv(); render();
  if (n) { toast('+' + n + '★ added to your Christmas Pass! Open Cmas to claim tiers.', true); beep(3); }
  setTimeout(function () { if (loginState().ready && $('#ov').hidden) showLogin(); }, 600);
}
function adventPanel() {
  if (!adventOn()) return '';
  if (!S.advent) S.advent = { got: 0 };
  var st = adventStars(), got = advGot(), left = Math.max(0, Math.round((parse(advY() + '-12-25') - parse(todayStr())) / 86400000));
  var tiles = ADVENT.map(function (a, i) {
    var need = adventNeed(i), has = i < got, ready = i === got && st >= need, fin = i === ADVENT.length - 1;
    return '<div class="adv' + (has ? ' got' : ready ? ' ready' : '') + (fin ? ' fin' : '') + '"><span class="adv-n">' + (i + 1) + '</span><span class="adv-r">' + esc(a[0]) + '</span><span class="adv-s">' + (has ? '✓ Claimed' : need + '★') + '</span>' + (ready ? '<button class="btn small" data-act="advent">Claim</button>' : '') + '</div>';
  }).join('');
  return '<section class="panel advent"><div class="sec-head"><h2>🎄 Christmas Pass</h2><span class="sub"><b>' + st + '★</b> · ' + got + '/' + ADVENT.length + ' claimed · ' + (left ? left + ' day' + (left === 1 ? '' : 's') + ' to Christmas' : 'Merry Christmas! Claim until Dec 31') + '</span></div>' +
    '<p class="sub" style="font-size:13px;color:var(--muted);margin-top:6px">Earn 1★ for every cleared day and 1★ for every Luke chapter, Dec 1–25. Tier 20 unlocks the blueprint for the Mythical Star of Bethlehem Staff. The pass comes back every December.</p>' +
    '<div class="adv-track" tabindex="0" aria-label="Christmas pass rewards">' + tiles + '</div></section>';
}
function claimAdvent() {
  if (!S.advent || !adventOn()) return; var i = advGot(); if (i >= ADVENT.length || adventStars() < adventNeed(i)) return;
  var msg = ADVENT[i][1](); advInc(); log('Christmas Pass tier ' + (i + 1) + ': ' + ADVENT[i][0]); persist(); render();
  toast('Tier ' + (i + 1) + ' claimed: ' + (msg || ADVENT[i][0]) + '!'); beep(i === ADVENT.length - 1 ? 3 : 2);
}

/* update 15: bestiary */
var FOE_LORE = { splinter: 'A plank you never sanded, nails you never hammered flat. Every half-built project feeds it. Finish one small thing and it cracks.',
  hydra: 'Close one tab and two open. Each head stares at a different screen. Single-tasking for 25 minutes cuts them all off.',
  archer: 'Shoots arrows tipped with other people’s trophies from the walls. Run your own race (Hebrews 12:1) and the arrows miss.',
  anakim: 'The giant who made the spies feel like grasshoppers (Numbers 13:33). Caleb saw him and still said: we can do it.',
  fumeimp: 'Lives in your workshop. Breathes rosin smoke straight into your face. Open a window and it gets weaker.', scarab: 'Rolls every cable, screw and “maybe useful” part into one giant ball. Never throws anything away.', taskmaster: 'More bricks, less straw, no rest (Exodus 5:7). He wants you busy, not fruitful.', chariot: 'A charioteer of Pharaoh’s host, still riding after the sea closed over him (Exodus 14:28).', courtserpent: 'The staff of Pharaoh’s sorcerers, turned to a serpent. Aaron’s staff swallowed it (Exodus 7:12).', quail: 'You asked for meat and got quail. It still complains (Numbers 11:31).', slime: 'Formed from every snooze button you ever pressed. Very comfortable. Very sticky.', dustwraith: 'A sandstorm with a feed for a face. It never runs out of things to show you.', raider: 'Attacked the stragglers at the back (Deuteronomy 25:18). Keep your arms raised like Moses.', scorpion: 'From that great and terrible wilderness, wherein were fiery serpents, and scorpions (Deuteronomy 8:15).', fieryserpent: 'Its bite burned. Those who looked at the bronze serpent lived (Numbers 21:8).', locust: 'Swarms in whenever a notification pings. Weak to phones left in other rooms.', frog: 'Croaks “tomorrow” on repeat and hops away from every deadline.', gnat: 'Tiny, constant, and always there the moment you sit down to work.', rat: 'Hoards half-finished projects and cables you “might need someday”.', moth: 'Drawn to a glowing screen at 1 AM. Grayscale mode singes its wings.',
  idol: 'Shiny, polished and hollow. Takes your time and gives nothing back.', wisp: 'Runs the same thought in circles. Banished by writing it down.', phantom: 'Whispers worst-case prices. Fades when you check the real numbers.', golem: 'Built from other people’s highlight reels. Crumbles when you look at your own progress.', serpent: 'Hisses whenever a friend wins. Silenced by a sincere congrats.',
  shield: 'Blocks every first step. Push through the first 2 minutes and it drops its guard.', spear: 'Throws “are you sure?” from far away. Answered by action, not argument.', champion: 'Refuses to ship anything below 100%. Falls to “done beats perfect”.', giant: 'Huge and loud, like the giants the spies feared. Joshua and Caleb were not impressed. (Numbers 14:9)', pharisee: 'Keeps score of everyone’s sins except his own. Undone by humility.' };
function foeCanvas(key) { return '<canvas class="foe-cv" width="64" height="64" data-foe="' + key + '" aria-hidden="true"></canvas>'; }
function drawFoes() {
  document.querySelectorAll('canvas[data-foe]').forEach(function (c) {
    var k = c.getAttribute('data-foe'), seen = c.hasAttribute('data-seen'), g = c.getContext('2d'), p = k.split(':'), def;
    if (p[0] === 'wb') def = (function () { var w = WBOSS[+p[1]], src = ENEMY_ART[w.type]; return { id: 'wbx:' + p[1], full: true, art: src.art, map: src.map, pal: Object.assign({}, src.pal, w.pal) }; })();
    else def = enemyDef(p[0], p[1] || null);
    g.imageSmoothingEnabled = false; g.clearRect(0, 0, 64, 64);
    var spr = bossSprite(def); g.drawImage(seen ? spr : silhouette('sil:' + k, spr, '#1a1420'), 0, 0, 64, 64);
  });
}
function bestiary() {
  var I = ensureIdle(), kc = I.kc || {}, found = 0, total = 0, groups = '';
  var tile = function (key, n, title, sub, cls) { total++; if (n) found++; return '<div class="foe' + (cls || '') + (n ? '' : ' unseen') + '">' + foeCanvas(key).replace('data-foe', n ? 'data-seen data-foe' : 'data-foe') + '<div><div class="wn">' + title + '</div><div class="sub" style="font-size:12px;color:var(--muted)">' + sub + '</div></div></div>'; };
  WORLDS.forEach(function (w, wi) {
    var seen = {}, tiles = '';
    WROSTER[wi].forEach(function (k) { if (seen[k]) return; seen[k] = 1; var n = kc[k] || 0; tiles += tile(k, n, n ? esc(ENEMY_TYPES[k]) : '???', n ? n + ' defeated · <b>Weak to ' + R[EWEAK[k] || 'F'].klass + '</b> · ' + esc(FOE_LORE[k] || '') : 'Not met yet. Keep marching.'); });
    var gk = WGUARD[wi], gn = kc['g:' + gk] || 0;
    tiles += tile(gk, gn, (gn || worldN() === wi + 1 ? esc(ENEMY_TYPES[gk]) : '???') + ' <small style="color:var(--gold)">GUARDIAN</small>', gn ? gn + ' defeated · ' + esc(FOE_LORE[gk] || '') : 'Blocks the road every ' + GUARD_EVERY + ' stages. Drops blueprints.', ' boss');
    var beat = worldN() > wi + 1 || (S.world && S.world.done);
    tiles += tile('wb:' + wi, beat ? 1 : 0, beat || worldN() === wi + 1 ? esc(WBOSS[wi].name) : '???', 'World Boss · ' + (beat ? 'Conquered' : worldN() === wi + 1 ? 'Waiting at stage ' + wLen(wi + 1) : 'Locked'), ' boss');
    groups += '<h3 class="foe-w">World ' + (wi + 1) + ' · ' + esc(w.name) + '</h3><div class="foes">' + tiles + '</div>';
  });
  var etiles = Object.keys(ELITES).map(function (e) { var n = kc['el:' + e] || 0; return tile('golem:' + e, n, n ? esc(ELITES[e].label) + ' elites' : '??? elite', n ? n + ' defeated · ' + esc(ELITES[e].what) : 'Rare. Hits hard. Drops Armor of God fragments.'); }).join('');
  return '<details class="panel bestiary"><summary class="sec-head"><h2>Bestiary</h2><span class="sub">' + found + ' / ' + (total + Object.keys(ELITES).length) + ' discovered · tap to open</span></summary>' + groups + '<h3 class="foe-w">Elites</h3><div class="foes">' + etiles + '</div></details>';
}
function safePanel(fn) { try { return fn(); } catch (e) { console.error(e); return ''; } }

/* update 21: Joseph's Storehouse. Real savings goal, real deposits, game rewards.
   Genesis 41: Joseph stored grain in the seven good years so there was bread in the lean ones.
   S.store = { goal, target, saved, dep:[{d,a}], ms (highest milestone paid), paid (last rewarded date), barns:[{n,t,d}] } */
function newStore() { return { goal: '', target: 0, saved: 0, dep: [], ms: 0, paid: '', barns: [] }; }
var STORE_MS = [[10, 'First sheaf'], [25, 'Quarter barn'], [50, 'Half full'], [75, 'Overflowing'], [100, 'Barn sealed']];
var STORE_BASE = 20, STORE_WEEK_BONUS = 5;
function storeWeeks() {
  // Seven Good Years: weeks in a row (ending this week or last week) with at least one deposit
  var st = S.store, wk = {}; st.dep.forEach(function (x) { if (x.a > 0) wk[mondayOf(x.d)] = 1; });
  var m = mondayOf(todayStr()); if (!wk[m]) m = addDays(m, -7);
  var n = 0; while (wk[m]) { n++; m = addDays(m, -7); }
  return n;
}
function storePct() { var st = S.store; return st.target > 0 ? Math.max(0, Math.min(100, Math.floor(st.saved / st.target * 100))) : 0; }
function baht(n) { return '฿' + Math.round(n).toLocaleString('en-US'); }
function storeDeposit(amt) {
  var st = S.store, t = todayStr(), msgs = [];
  st.dep.unshift({ d: t, a: amt }); st.dep = st.dep.slice(0, 200);
  st.saved = Math.max(0, st.saved + amt);
  var rec = bookSaved(amt, t); if (rec) msgs.push('NEW RECORD: ' + rec);
  if (amt > 0 && st.paid !== t) {
    // one paid deposit per day, so the habit is "save something every week", not "tap ten times"
    st.paid = t;
    var wks = storeWeeks(), g = STORE_BASE + STORE_WEEK_BONUS * Math.min(wks - 1, 6), xp = Math.round(15 * mult());
    S.gold += g; addXp(xp, 'T'); msgs.push('+' + g + ' G, +' + xp + ' XP');
  }
  var pct = storePct();
  STORE_MS.forEach(function (m, i) {
    if (pct >= m[0] && st.ms < m[0]) {
      st.ms = m[0];
      var tier = m[0] === 100 ? 'golden' : 'silver';
      S.chests.push({ id: 'c' + (S.seq++), kind: m[0] === 100 ? 'login' : 'shop', tier: tier, date: t, src: 'store' });
      msgs.push(m[1] + '! ' + (m[0] === 100 ? 'Golden chest' : 'Chest') + ' dropped');
      log('Storehouse milestone: ' + m[1] + ' (' + m[0] + '% of ' + st.goal + ')');
    }
  });
  if (amt < 0) log('Storehouse: drew ' + baht(-amt) + ' from the barn');
  else log('Storehouse: stored ' + baht(amt) + ' for ' + st.goal);
  if (pct >= 100) {
    addProof('Saved ' + baht(st.target) + ' for ' + st.goal);
    st.barns.unshift({ n: st.goal, t: st.target, d: t });
    showText('BARN SEALED!', 'You stored up ' + baht(st.target) + ' for ' + st.goal + '. Joseph would be proud. Pick your next goal when you are ready.');
    st.goal = ''; st.target = 0; st.saved = 0; st.ms = 0;
  }
  return msgs.join(' · ');
}
function storePanel() {
  var st = S.store;
  if (!st.goal) {
    var past = st.barns.length ? '<p class="sub" style="color:var(--muted);font-size:13px;margin-top:8px">Barns sealed: ' + st.barns.map(function (b) { return esc(b.n) + ' (' + baht(b.t) + ')'; }).join(' · ') + '</p>' : '';
    return '<section class="panel store"><div class="sec-head"><h2>Joseph’s Storehouse</h2><span class="sub">Store up in the good years</span></div>' +
      '<p class="sub" style="color:var(--muted);font-size:13px;margin-top:6px">Name one real thing you are saving for and how much it costs. Every real deposit earns Gold, and saving every week grows a streak.</p>' +
      '<div class="forge-new"><input type="text" id="storeGoal" maxlength="60" placeholder="e.g. workout station steel, new guitar strings" aria-label="Savings goal">' +
      '<input type="number" id="storeTarget" min="1" step="1" inputmode="numeric" placeholder="Target in baht" aria-label="Target amount in baht" style="flex:0 1 150px">' +
      '<button class="btn" data-act="store-goal">Build the barn</button></div>' + past + '</section>';
  }
  var pct = storePct(), wks = storeWeeks(), sheaves = '';
  for (var i = 0; i < 7; i++) sheaves += '<span class="' + (i < wks ? 'on' : '') + '"></span>';
  var nextMs = STORE_MS.filter(function (m) { return m[0] > st.ms; })[0];
  var paidToday = st.paid === todayStr(), bonus = STORE_WEEK_BONUS * Math.min(Math.max(wks, 1) - 1, 6);
  var recent = st.dep.slice(0, 3).map(function (x) { return esc(shortDate(x.d)) + ' ' + (x.a < 0 ? '−' + baht(-x.a) : '+' + baht(x.a)); }).join(' · ');
  return '<section class="panel store"><div class="sec-head"><h2>Joseph’s Storehouse</h2><span class="sub">' + esc(st.goal) + '</span></div>' +
    '<div class="barn" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="Savings progress"><i style="width:' + pct + '%"></i><b>' + baht(st.saved) + ' / ' + baht(st.target) + ' · ' + pct + '%</b></div>' +
    '<p class="sub" style="color:var(--muted);font-size:13px;margin-top:8px">Seven Good Years: <b style="color:var(--ink)">' + wks + '</b> week' + (wks === 1 ? '' : 's') + ' in a row' + (nextMs ? ' · next milestone: ' + nextMs[1] + ' at ' + nextMs[0] + '%' : '') + '</p>' +
    '<div class="meter sheaves" aria-hidden="true">' + sheaves + '</div>' +
    '<div class="forge-new"><input type="number" id="storeAmt" min="1" step="1" inputmode="numeric" placeholder="Baht you put aside" aria-label="Deposit amount in baht">' +
    '<button class="btn goldbtn" data-act="store-dep">' + (paidToday ? 'Store it' : 'Store it · +' + (STORE_BASE + bonus) + ' G') + '</button>' +
    '<button class="btn ghost small" data-act="store-draw">Lean day: take out</button></div>' +
    (recent ? '<p class="sub" style="color:var(--muted);font-size:12px;margin-top:8px">Recent: ' + recent + '</p>' : '') +
    '<details style="margin-top:8px"><summary class="sub" style="cursor:pointer;font-size:12px">Change goal</summary><div class="forge-new"><button class="btn ghost small" data-act="store-reset">Start a different goal (keeps your Gold)</button></div></details></section>';
}
/* update 53: Joseph's Storehouse gets its own page (camp building), apart from the daily quests */
function viewStore() {
  var st = S.store, hist = st.dep.slice(0, 30).map(function (x) { return '<li><span class="pd">' + esc(shortDate(x.d)) + '</span>' + (x.a < 0 ? '<b class="neg">−' + baht(-x.a) + '</b> taken out on a lean day' : '<b class="pos">+' + baht(x.a) + '</b> stored') + '</li>'; }).join('');
  var barns = st.barns.map(function (b) { return '<div class="barn-done">' + icon('chest') + '<b>' + esc(b.n) + '</b><span>' + baht(b.t) + ' · sealed ' + esc(shortDate(b.d)) + '</span></div>'; }).join('');
  return '<section class="panel store-intro"><div class="sec-head"><h2>What is the Storehouse?</h2><span class="sub">Genesis 41</span></div>' +
    '<p>Joseph stored grain in the seven good years, so Egypt had bread in the seven lean ones. This is your real savings jar in game form:</p>' +
    '<ol class="store-how"><li><b>Build a barn:</b> name one real thing you are saving for and its price in baht.</li>' +
    '<li><b>Store it:</b> each time you put real money aside, type the amount. Your first deposit each day pays Gold and XP.</li>' +
    '<li><b>Seven Good Years:</b> save at least once every week and the streak grows your Gold bonus (up to 7 weeks).</li>' +
    '<li><b>Milestones</b> at 10, 25, 50 and 75% drop chests, and sealing the barn at 100% drops a Golden chest and lands on your Proof Wall.</li></ol>' +
    '<p class="sub">Only type money you really moved. The game never touches your bank; it just keeps score.</p></section>' +
    safePanel(storePanel) +
    (barns ? '<section class="panel"><div class="sec-head"><h2>Sealed barns</h2><span class="sub">' + st.barns.length + ' goal' + (st.barns.length === 1 ? '' : 's') + ' reached</span></div><div class="barns">' + barns + '</div></section>' : '') +
    (hist ? '<section class="panel"><div class="sec-head"><h2>Ledger</h2><span class="sub">Your last ' + Math.min(30, st.dep.length) + ' moves</span></div><ul class="proof">' + hist + '</ul></section>' : '');
}
/* update 53: the Hall of Fame. Pillars are lifetime milestones; the showcase panels moved here from Status. */
var FAME = [
  ['q1', 'Mustard Seed', 'Claim your first quest', function () { return [S.stats.quests, 1]; }],
  ['q100', 'Faithful in Little', 'Claim 100 quests', function () { return [S.stats.quests, 100]; }],
  ['q1000', 'Good and Faithful Servant', 'Claim 1,000 quests', function () { return [S.stats.quests, 1000]; }],
  ['q5000', 'Harvest Hundredfold', 'Claim 5,000 quests', function () { return [S.stats.quests, 5000]; }],
  ['s7', 'Seven Days', 'Reach a 7 day streak', function () { return [S.bestStreak, 7]; }],
  ['s40', 'Forty Days', 'Reach a 40 day streak', function () { return [S.bestStreak, 40]; }],
  ['s365', 'Year of Favor', 'Reach a 365 day streak', function () { return [S.bestStreak, 365]; }],
  ['l10', 'Shepherd Boy', 'Reach level 10', function () { return [S.lvlAwarded, 10]; }],
  ['l25', 'Mighty Man', 'Reach level 25', function () { return [S.lvlAwarded, 25]; }],
  ['l50', 'Judge of Israel', 'Reach level 50', function () { return [S.lvlAwarded, 50]; }],
  ['l100', 'King’s Champion', 'Reach level 100', function () { return [S.lvlAwarded, 100]; }],
  ['l200', 'Crown of Life', 'Reach level 200', function () { return [S.lvlAwarded, 200]; }],
  ['r1', 'Giant Slayer', 'Win your first Raid', function () { return [S.stats.bosses, 1]; }],
  ['r10', 'Ten Plagues', 'Win 10 Raids', function () { return [S.stats.bosses, 10]; }],
  ['r52', 'A Year of Battles', 'Win 52 Raids', function () { return [S.stats.bosses, 52]; }],
  ['b1', 'First Barn', 'Seal a Storehouse barn', function () { return [(S.store && S.store.barns.length) || 0, 1]; }],
  ['b7', 'Seven Full Barns', 'Seal 7 barns', function () { return [(S.store && S.store.barns.length) || 0, 7]; }],
  ['w1', 'Out of the Boat', 'Finish a Water Walk', function () { return [(S.walk && S.walk.total) || 0, 1]; }],
  ['w10', 'Walked on Water', 'Finish 10 Water Walks', function () { return [(S.walk && S.walk.total) || 0, 10]; }],
  ['w50', 'Fisher of Men', 'Finish 50 Water Walks', function () { return [(S.walk && S.walk.total) || 0, 50]; }],
  ['f10', 'Stood Firm', 'Win 10 Flee! fights', function () { return [S.fleeWins || 0, 10]; }],
  ['f100', 'Whole Armor of God', 'Win 100 Flee! fights', function () { return [S.fleeWins || 0, 100]; }],
  ['p50', 'Intercessor', 'Pray for someone 50 times', function () { return [prayCount(), 50]; }],
  ['p10a', 'He Heard Me', 'Record 10 answered prayers', function () { return [(S.prayers || []).filter(function (p) { return p.ans; }).length, 10]; }],
  ['x1', 'Treasure in Heaven', 'Complete a relic', function () { return [RELICS.filter(function (r) { return isComplete(r.id); }).length, 1]; }],
  ['x10', 'Ark of Treasures', 'Complete 10 relics', function () { return [RELICS.filter(function (r) { return isComplete(r.id); }).length, 10]; }],
  ['m2', 'Through the Red Sea', 'Reach World 2', function () { return [worldN(), 2]; }],
  ['m6', 'The Promised Land', 'Conquer every world', function () { return [S.world && S.world.done ? 6 : worldN() - 1, 6]; }]
];
function fameState() { return FAME.map(function (f) { var v = [0, 1]; try { v = f[3](); } catch (e) {} return { id: f[0], name: f[1], how: f[2], have: Math.min(v[0] || 0, v[1]), need: v[1], got: (v[0] || 0) >= v[1] }; }); }
function fameNew() { var seen = S.fameSeen || {}; return fameState().filter(function (f) { return f.got && !seen[f.id]; }).length; }
function fameSeenAll() { var n = fameNew(); if (!n) return; S.fameSeen = S.fameSeen || {}; fameState().forEach(function (f) { if (f.got) S.fameSeen[f.id] = todayStr(); }); persist(); }
function viewFame() {
  var fs = fameState(), got = fs.filter(function (f) { return f.got; }).length, seen = S.fameSeen || {};
  var cells = fs.map(function (f) {
    var pct = Math.round(f.have / f.need * 100), fresh = f.got && !seen[f.id];
    return '<div class="pillar' + (f.got ? ' got' : '') + (fresh ? ' fresh' : '') + '" title="' + esc(f.how) + '"><span class="pl-cap"></span><span class="pl-ic">' + icon(f.got ? 'crown' : 'star') + '</span><b>' + esc(f.name) + '</b><small>' + esc(f.how) + '</small>' +
      (f.got ? '<em>' + (seen[f.id] ? esc(shortDate(seen[f.id])) : 'NEW!') + '</em>' : '<div class="bar"><i style="width:' + pct + '%"></i></div><em>' + f.have.toLocaleString('en-US') + ' / ' + f.need.toLocaleString('en-US') + '</em>') + '</div>';
  }).join('');
  return '<section class="panel fame-hero"><div class="sec-head"><h2>Pillars of Fame</h2><span class="sub">' + got + ' of ' + fs.length + ' pillars raised</span></div>' +
    '<p class="sub">Lifetime milestones. Each one raises a golden pillar in your hall, forever. “Well done, good and faithful servant.” (Matthew 25:21)</p>' +
    '<div class="pillars">' + cells + '</div></section>' +
    proofWall() + safePanel(recordsPanel) + safePanel(bookPanel) + trophyWall();
}
function loginPanel() {
  var ls = loginState(); if (!ls.ready) return '';
  return '<section class="panel login-ready"><div class="sec-head"><h2>Daily login reward</h2><span class="sub">Day ' + ls.day + ' of 7: ' + esc(LOGIN[ls.day - 1][0]) + '</span></div><div class="acts" style="margin-top:10px"><button class="btn" data-act="loginopen">Claim</button></div></section>';
}

/* update 22: the tray. Small pixel buttons under the HUD with red dots when something waits.
   Chests, the login reward, the Christmas Pass and the quote scroll live behind them now, so the
   quest board stays clean and a chest can't be opened by a stray tap. */
var trayOpen = null, chestArm = null;
function trayDots() {
  var ls = loginState(), adv = false;
  if (adventOn()) { if (!S.advent) S.advent = { got: 0 }; adv = advGot() < ADVENT.length && adventStars() >= adventNeed(advGot()); }
  var life = false; try { life = !!(window.WQ_OS && window.WQ_OS.dot()); } catch (e) {}
  return { chest: S.chests.length, login: !!ls.ready, advent: adv, study: studyDue() > 0, valve: !valveDone(), life: life };
}
function trayHtml() {
  var d = trayDots();
  var btn = function (k, ic, label, dot, n) {
    return '<button class="tb" data-act="tray" data-k="' + k + '" aria-label="' + label + (dot ? ' (ready)' : '') + '">' + icon(ic) + '<span>' + label + '</span>' + (dot ? '<i class="rdot">' + (n > 1 ? n : '') + '</i>' : '') + '</button>';
  };
  // update 47: Study, Flee, Check-in, Scroll and Life moved to the phone home screen (js/phone.js)
  return '<div class="tray" style="--n:6" role="toolbar" aria-label="Rewards and events">' + btn('chest', 'chest', 'Chests', d.chest > 0, d.chest) + btn('login', 'coin', 'Login', d.login) +
    (adventOn() ? btn('advent', 'star', 'Cmas', d.advent) : '') + '</div>';
}
/* update 58: chests as a grid of big pixel chests, one tile per kind, with how many you have */
function chestGroups() {
  var g = {}, order = [];
  S.chests.forEach(function (c) {
    var k = chestLabel(c) + '|' + (chestRisky(c) ? 'today' : '');
    if (!g[k]) { g[k] = { label: chestLabel(c), art: chestArtKey(c), list: [], risky: chestRisky(c) }; order.push(k); }
    g[k].list.push(c);
  });
  return order.map(function (k) { return g[k]; }).sort(function (a, b) { return CHEST_ORDER.indexOf(a.art) - CHEST_ORDER.indexOf(b.art) || (a.risky ? 1 : 0) - (b.risky ? 1 : 0); });
}
function chestGrid() {
  return '<div class="chgrid">' + chestGroups().map(function (gp) {
    var c = gp.list[0], arm = chestArm === c.id, n = gp.list.length;
    return '<button class="chtile ct-' + gp.art + (arm ? ' arm' : '') + (gp.risky ? ' today' : '') + '" data-act="trayopen" data-cid="' + c.id + '" aria-label="Open a ' + esc(gp.label) + ' (' + n + ' waiting)">' +
      '<span class="ch-art">' + chestSvg(c, false, 'chest-spr') + (n > 1 ? '<i class="ch-n">×' + n + '</i>' : '') + '</span>' +
      '<b>' + esc(gp.label) + '</b><small>' + (arm ? 'Tap again to open it now' : gp.risky ? 'Grows with every quest today' : esc(chestFrom(c))) + '</small><span class="ch-go">' + (arm ? 'Open now' : 'Open') + '</span></button>';
  }).join('') + '</div>';
}
// update 59: "What's inside?" the odds of each prize for every chest kind, right now (luck included)
function chestOddsBox() {
  var kinds = ['wooden', 'silver', 'golden', 'level', 'chain', 'boss'], f = function (v) { return v >= 10 ? Math.round(v) + '%' : v >= 1 ? v.toFixed(1) + '%' : v.toFixed(2) + '%'; };
  var head = '<tr><th></th>' + kinds.map(function (k) { return '<th>' + chestSvg(k, false, 'chest-spr') + '</th>'; }).join('') + '</tr>';
  var rows = DROP_ORDER.map(function (d) { return '<tr class="od-' + d + '"><td>' + DROP_NAME[d] + '</td>' + kinds.map(function (k) { return '<td>' + f(chestOdds(k)[d]) + '</td>'; }).join('') + '</tr>'; }).join('');
  var dry = S.bpDry || 0, wd = S.wbpDry || 0;
  return '<details class="odds"><summary>What’s inside? Odds of each prize</summary><p class="sub">Every chest holds ONE prize. Boss chests also hold a piece of armor. Bigger chests hold rarer weapon Blueprints.</p><div class="odds-wrap"><table>' + head + rows + '</table></div>' +
    '<p class="sub">Blueprint guard: ' + (dry > BP_PITY ? 'it has been ' + dry + ' chests, so Blueprints are getting likelier with every chest.' : dry + ' / ' + BP_PITY + ' chests without a Blueprint. After ' + BP_PITY + ', every chest makes one likelier until it drops.') + '</p>' +
    '<p class="sub">Weapon guard: ' + (wd > WBP_PITY ? 'it has been ' + wd + ' chests, so a weapon Blueprint gets likelier with every chest.' : wd + ' / ' + WBP_PITY + ' chests without a weapon Blueprint.') + '</p></details>';
}
function trayBody(k) {
  if (k === 'chest') {
    if (!S.chests.length) return '<h2>Chests</h2><div class="chest-empty">' + chestSvg('wooden', false, 'chest-spr dim') + '<p>No chests right now. Clear your day and one drops here. Guardians, bosses, level-ups and the login calendar drop them too.</p></div>';
    var t = todayStr(), dd = S.days[t], left = dd ? dd.board.length - dd.done.length : 0;
    return '<h2>Chests <span class="ch-total">' + S.chests.length + '</span></h2><p class="sub" style="font-size:13px">Tap a chest to open one. The number is how many of that kind you have.' + (left && S.chests.some(chestRisky) ? ' Today’s daily chest still grows with every quest (' + left + ' left on the board), so it asks twice.' : '') + '</p>' + chestGrid() + chestOddsBox();
  }
  if (k === 'login') { var ls = loginState(); return '<h2>Daily login reward</h2>' + loginGrid(ls) + (ls.ready ? '<p>Day ' + ls.day + ' of 7 is ready: ' + esc(LOGIN[ls.day - 1][0]) + '</p><div class="acts"><button class="btn" data-act="loginclaim">Claim day ' + ls.day + '</button></div>' : '<p>Day ' + ls.day + ' claimed. Come back tomorrow for day ' + (ls.day % 7 + 1) + ': ' + esc(LOGIN[ls.day % 7][0]) + '.</p>'); }
  if (k === 'advent') return adventPanel().replace('<section class="panel advent">', '<div class="advent">').replace(/<\/section>$/, '</div>');
  if (k === 'study') return studyBody();
  if (k === 'flee') return fleeBody();
  if (k === 'valve') return valveBody();
  if (k === 'scroll') return quoteScroll().replace('<section class="panel scroll">', '<div class="scroll">').replace(/<\/section>$/, '</div>');
  return '';
}
function showTray(k) {
  if (['study', 'flee', 'valve', 'scroll'].indexOf(k) >= 0) { location.hash = '#' + k; return; } // update 50: these are pages behind the camp banners now
  if (k === 'life') { if (window.WQ_OS) window.WQ_OS.desk(); return; } // update 46: Notes, Life Report, Frog Bank, Screen Time, Sheet Link (js/os.js)
  trayOpen = k; var ov = $('#ov'); ov.hidden = false; ov.setAttribute('data-tray', k);
  ov.innerHTML = '<div class="ov-card tray-card">' + trayBody(k) + '<button class="btn ghost" data-act="closeov">Close</button></div>';
}
/* the gear you wear, on the HUD: tap it to jump to the Armory */

/* update 52: the battle loadout under the arena. Weapon in a big frame, five armor slots, three relic orbs and the numbers that matter. */
var SLOT_PAL = { o: '#2a2f45', '2': '#3b4260', '3': '#4a5275', '4': '#5c668c', '5': '#6c77a0', k: '#3b4260' };
/* update 57: an empty armor slot shows the painted (HD) common piece as a cool blue-grey "ghost", in the same style as real gear.
   Classic art (Status > Art style) keeps the old code-drawn outline. */
var ghostPals = {};
function slotIcon(sl) {
  var a = hdOn() && HD.armor && HD.armor[sl + ':F:common'];
  if (!a) return pixSvg('slot:' + sl, ARMOR_ICONS[sl], SLOT_PAL, 'ico');
  if (!ghostPals[sl]) {
    var gp = {};
    Object.keys(a.pal).forEach(function (k) {
      var h = a.pal[k], v = (parseInt(h.slice(1, 3), 16) * 0.3 + parseInt(h.slice(3, 5), 16) * 0.59 + parseInt(h.slice(5, 7), 16) * 0.11) / 255;
      if (k === 'o') { gp[k] = '#1b1f2e'; return; }
      var t = 0.25 + 0.55 * v; // shade -> blue-grey, kept dim so it reads as "empty"
      gp[k] = 'rgb(' + Math.round(70 * t + 30) + ',' + Math.round(80 * t + 34) + ',' + Math.round(118 * t + 48) + ')';
    });
    ghostPals[sl] = gp;
  }
  return pixSvg('slotg:' + sl, a.rows, ghostPals[sl], 'ico');
}
function gearPanel() {
  if (!S.weapons || !WBY[S.weapons.eq]) return '';
  var A = ensureArmor(), w = WBY[S.weapons.eq], wl = weaponLv(w.id), t = WTIER[w.tier], b = buffs(), sc = setCounts(), best = null;
  Object.keys(sc).forEach(function (k) { if (R[k] && (!best || sc[k] > sc[best])) best = k; });
  var dot = armDots(), wd = dot.w ? '<i class="rdot" aria-label="upgrade ready"></i>' : '';
  var weap = '<button class="lo-w" style="--wt:' + t.col + '" data-act="gotoarm" data-t="w" aria-label="Weapon: ' + esc(w.name) + '. Open weapons.">' + wd +
    '<span class="lo-wf">' + weapCanvas(w.id, true) + '</span><span class="lo-wt"><small style="color:' + t.col + '">' + t.label + ' · ' + R[w.el].klass + '</small><b>' + esc(w.name) + (wl > 1 ? ' <em>+' + (wl - 1) + '</em>' : '') + '</b><span class="lo-st">' + R[w.el].klass + ' stance' + (fullStance() ? ' · FULL' : '') + '</span></span></button>';
  var armor = ASLOTS.map(function (sl) {
    var id = A.eq[sl], on = id && A.own[id], wr = on ? wearOf(id) : 0, col = on ? WTIER[aRar(id)].col : 'var(--line)';
    return '<button class="lo-a' + (on ? '' : ' empty') + (on && awakeOf(id) ? ' awake' : '') + '" style="--wt:' + col + '" data-act="gotoarm" data-t="a" data-s="' + sl + '" title="' + (on ? esc(aName(id)) : 'No ' + ANOUN[sl] + ': tap to choose') + '" aria-label="' + ASLOT_LABEL[sl] + ': ' + (on ? esc(aName(id)) : 'empty') + '">' +
      (on ? armorIcon(id, 'ico') : slotIcon(sl)) + (on && A.own[id] > 1 ? '<span class="bt-n">+' + (A.own[id] - 1) + '</span>' : '') + (wr ? '<i class="dn">' + wr + '</i>' : '') + '<small>' + (sl === 'breastplate' ? 'Chest' : ANOUN[sl]) + '</small></button>';
  }).join('');
  var relics = [0, 1, 2].map(function (i) {
    var id = S.equip[i], r = id && RBY[id];
    if (r && isComplete(id)) return '<button class="lo-r filled ' + r.rarity + '" data-act="slot" data-i="' + i + '" title="' + esc(r.name + ': ' + r.fx.map(effShort).join(' · ')) + '" aria-label="Relic ' + (i + 1) + ': ' + esc(r.name) + '">' + relicIcon(r, 'ico') + '</button>';
    return '<button class="lo-r" data-act="slot" data-i="' + i + '" title="Empty relic slot" aria-label="Equip relic slot ' + (i + 1) + '"><span class="plus">+</span></button>';
  }).join('');
  var stats = [['⚔', idleDps().toFixed(1), 'dmg/s'], ['❤', kmax(), 'max HP'], ['🛡', '-' + Math.round(Math.min(0.6, b.dmgRed) * 100) + '%', 'dmg taken'], ['✦', best ? R[best].klass + ' ' + sc[best] + '/3' : 'no set', 'armor set']]
    .map(function (x) { return '<span><i>' + x[0] + '</i><b>' + esc(String(x[1])) + '</b><small>' + x[2] + '</small></span>'; }).join('');
  return '<div class="lo"><div class="lo-top">' + weap + '<div class="lo-stats">' + stats + '</div></div>' +
    '<div class="lo-row"><span class="lo-lb">Armor</span><div class="lo-arm">' + armor + '</div><span class="lo-lb">Relics</span><div class="lo-rel">' + relics + '</div></div></div>';
}
function gearStrip() {
  if (!S.weapons || !WBY[S.weapons.eq]) return '';
  var A = ensureArmor(), w = WBY[S.weapons.eq];
  var pieces = ASLOTS.map(function (sl) { var id = A.eq[sl]; var w = id ? wearOf(id) : 0; return '<span class="gs' + (id ? '' : ' empty') + (id && awakeOf(id) ? ' awake' : '') + (w ? ' dented' : '') + '" title="' + (id ? esc(aName(id)) + (w ? ' (' + w + ' dent' + (w > 1 ? 's' : '') + ')' : '') : 'No ' + ANOUN[sl]) + '">' + (id ? armorIcon(id, 'ico') : '') + (w ? '<i class="dn">' + w + '</i>' : '') + '</span>'; }).join('');
  return '<a class="gear" href="#relics" aria-label="Equipped: ' + esc(w.name) + ' and ' + ASLOTS.filter(function (sl) { return A.eq[sl]; }).length + ' armor pieces. Open the Armory.">' +
    '<span class="gw">' + weapCanvas(w.id) + '<span><b>' + esc(w.name) + '</b><small>+' + (weaponLv(w.id) - 1) + ' · ' + R[w.el].klass + ' stance</small></span></span><span class="ga">' + pieces + '</span></a>';
}
/* red dot on the Armory tab when you can afford to forge or upgrade your equipped weapon */
function armoryReady() {
  try { var w = S.weapons && WBY[S.weapons.eq]; if (!w) return false; var own = weaponLv(w.id); if (own >= 10) return false; var c = wupCost(own); return S.gold >= c.g && S.idle.silver >= c.s; } catch (e) { return false; }
}
/* update 34: red dots that lead somewhere. A dot shows on the Armory tab, on the sub tab, and on the item
   itself. Tapping the item marks that dot seen (S.dotSeen), so a dot you choose to ignore goes away
   until something new is ready (the next upgrade level, another trial, another skill). */
function dotKeys() {
  var d = {};
  try {
    if (armoryReady()) d.w = 'w:' + S.weapons.eq + ':' + weaponLv(S.weapons.eq);
    var tr = trialReady(); if (tr && !(S.armor && S.armor.trial)) d.a = 'a:' + tr;
    Object.keys(SKILLS).some(function (k) { var l = skillLv(k); if (l && l < 5 && S.gold >= skCost(l) && (S.gems || 0) >= skGems(l)) { d.s = 's:' + k + ':' + l; return true; } return false; });
  } catch (e) {}
  return d;
}
function armDots() { var d = dotKeys(), seen = S.dotSeen || {}, o = {}; Object.keys(d).forEach(function (t) { if (seen[t] !== d[t]) o[t] = d[t]; }); return o; }
function seeDot(t, key) { if (!key) return; if (!S.dotSeen) S.dotSeen = {}; if (S.dotSeen[t] === key) return; S.dotSeen[t] = key; persist(); render(); }
function itemDot(t, key) { var d = armDots(); return d[t] && (!key || d[t] === key) ? '<i class="rdot idot" aria-label="new"></i>' : ''; }

/* update 22: Elijah's Rest (Minimum Viable Day). 1 Kings 19: Elijah was spent, and the angel said "get up and eat,
   for the journey is too much for you." On a low-battery day, 3 clears keep the streak alive.
   It pays less (wooden chest, no +25 G, half clear XP), up to 2 times a week. */
var MVD_WEEK = 2;
function mvdLeft(t) { var wk = mondayOf(t); return MVD_WEEK - ((S.mvd || {})[wk] || 0); }
var mvdArm = false;
function mvdHtml(day, t) {
  if (day.cleared) return day.mvd ? '<p class="sub" style="color:var(--muted);font-size:13px;margin-top:6px">Elijah’s Rest day: streak kept. Rest well, hero.</p>' : '';
  if (day.mvd) return '<p class="sub" style="color:var(--muted);font-size:13px;margin-top:6px">Elijah’s Rest is on: 3 clears keep your streak today.</p>';
  var left = mvdLeft(t); if (left <= 0 || day.done.length >= 3) return '';
  return '<div class="acts" style="margin-top:8px"><button class="btn ghost small' + (mvdArm ? ' arm' : '') + '" data-act="mvd">' + (mvdArm ? 'Tap again: 3 clears, smaller reward' : 'Low battery? Take Elijah’s Rest (' + left + ' left this week)') + '</button></div>';
}

/* update 22: The Book of Wave + Hall of Records. Day history is trimmed after 60 days, so each year keeps
   its own running totals in S.book[year] = { q quests, c days cleared, s best streak, r {class: quests}, saved baht, p proofs, mvd rests }.
   S.records = { day: {n, d} most quests in a day, month: {n, m} most baht stored in a month }. */
function ensureBook() {
  if (S.book) return S.book;
  S.book = {};
  Object.keys(S.days || {}).forEach(function (d) {
    var dd = S.days[d], Y = bookYear(d); if (!dd || !dd.done) return;
    dd.done.forEach(function (id) { if (dd.skipped && dd.skipped.indexOf(id) >= 0) return; Y.q++; var rl = questById(id, d).realm; Y.r[rl] = (Y.r[rl] || 0) + 1; });
    if (dd.cleared) Y.c++;
  });
  var Y0 = bookYear(todayStr()); Y0.s = Math.max(Y0.s, S.streak || 0);
  return S.book;
}
function bookYear(d) { if (!S.book) ensureBook(); var y = d.slice(0, 4); return S.book[y] || (S.book[y] = { q: 0, c: 0, s: 0, r: {}, saved: 0, p: 0, mvd: 0 }); }
function bookQuest(q, t, day) {
  var Y = bookYear(t); Y.q++; Y.r[q.realm] = (Y.r[q.realm] || 0) + 1;
  S.records = S.records || {}; var n = day.done.length - (day.skipped || []).length, rd = S.records.day;
  if (!rd || n > rd.n) { var was = rd ? rd.n : 0; S.records.day = { n: n, d: t }; if (was && n > was) return 'Most quests in one day: ' + n; }
  return null;
}
function bookClear(day, t) { var Y = bookYear(t); Y.c++; Y.s = Math.max(Y.s, S.streak); if (day.mvd) Y.mvd++; }
function bookSaved(amt, t) {
  if (amt <= 0) return null; bookYear(t).saved += amt;
  S.records = S.records || {}; var m = t.slice(0, 7), tot = 0; (S.store.dep || []).forEach(function (x) { if (x.d.slice(0, 7) === m) tot += x.a; });
  var rm = S.records.month; if (!rm || tot > rm.n) { var was = rm ? rm.n : 0; S.records.month = { n: tot, m: m }; if (was && tot > was) return 'Best saving month ever: ' + baht(tot); }
  return null;
}
var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function pl(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
function chapterLines(y) {
  var Y = ensureBook()[y]; if (!Y) return [];
  var top = Object.keys(Y.r).sort(function (a, b) { return Y.r[b] - Y.r[a]; })[0];
  return [pl(Y.q, 'quest') + ' done', pl(Y.c, 'day') + ' cleared', 'best streak ' + pl(Y.s, 'day'), top ? 'most of all a ' + R[top].klass + ' (' + pl(Y.r[top], R[top].name + ' quest') + ')' : '', Y.saved ? baht(Y.saved) + ' stored up' : '', Y.p ? Y.p + ' receipts on the Proof Wall' : '', Y.mvd ? Y.mvd + ' Elijah’s Rest days' : '', Y.quiz ? pl(Y.quiz, 'Study Scroll') + ' solved' : '', Y.flee ? pl(Y.flee, 'time') + ' you fled and stood firm' : ''].filter(Boolean);
}
function bookPanel() {
  var B = ensureBook(), years = Object.keys(B).sort().reverse(), now = todayStr().slice(0, 4);
  var cards = years.map(function (y) { return '<div class="chapter' + (y === now ? ' writing' : '') + '"><div class="ch-h">Chapter ' + esc(y) + (y === now ? ' <small>being written</small>' : '') + '</div><ul>' + chapterLines(y).map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></div>'; }).join('');
  return '<section class="panel"><div class="sec-head"><h2>The Book of Wave</h2><span class="sub">One chapter for every year of your quest</span></div><div class="book">' + (cards || '<p class="empty">Your first chapter starts with your first quest.</p>') + '</div></section>';
}
function recordsPanel() {
  var rc = S.records || {}, rows = [
    ['Longest streak', (S.bestStreak || 0) + ' days'], ['Best week', (S.bestWeek || 0) + ' days cleared'],
    ['Most quests in one day', rc.day ? rc.day.n + ' · ' + shortDate(rc.day.d) : 'not yet'], ['Longest Body run', (S.bestBody || 0) + ' days'],
    ['Best saving month', rc.month ? baht(rc.month.n) + ' · ' + MONTHS[+rc.month.m.slice(5, 7) - 1] + ' ' + rc.month.m.slice(0, 4) : 'not yet'], ['Jubilees proclaimed', String(jubN())]];
  return '<section class="panel"><div class="sec-head"><h2>Hall of Records</h2><span class="sub">The only rival is yesterday’s you</span></div><div class="kv" style="margin-top:12px">' + rows.map(function (r) { return '<div><b>' + esc(r[1]) + '</b><span>' + esc(r[0]) + '</span></div>'; }).join('') + '</div></section>';
}
function newChapterCheck() {
  var y = +todayStr().slice(0, 4), prev = String(y - 1), B = ensureBook();
  if (!B[prev] || (S.bookShown || 0) >= y - 1) return;
  S.bookShown = y - 1; persist();
  showText('CHAPTER ' + prev + ' IS WRITTEN', 'Your ' + prev + ': ' + chapterLines(prev).join(', ') + '. Read it any time on the Status tab. Chapter ' + y + ' starts today.');
}
/* update 23: Study Scrolls (10 a day since update 48). Bite-size questions, picked by date. Right answers pay class XP.
   Each: [class, question, [4 options], index of the right one, why]. Big topics come in small pieces (see the capacitor series). */
var QUIZ = [
  // Capacitors, one small bite at a time
  ['M', 'A capacitor stores energy in...', ['a magnetic field', 'an electric field between two plates', 'a chemical reaction', 'spinning electrons'], 1, 'Two plates, an insulator between them, and charge piled up on each side: the energy sits in the electric field.'],
  ['M', 'Capacitance is measured in...', ['ohms', 'henries', 'farads', 'teslas'], 2, 'Farads, after Michael Faraday. Real parts are usually micro (µF), nano (nF) or pico (pF) farads.'],
  ['M', 'Q = C × V. A 100 µF capacitor charged to 5 V holds how much charge?', ['20 µC', '500 µC', '0.05 µC', '105 µC'], 1, '100 µF × 5 V = 500 µC. Charge = capacitance × voltage.'],
  ['M', 'In an RC circuit, the time constant τ equals...', ['R / C', 'R × C', 'C / R', 'R + C'], 1, 'τ = RC. 10 kΩ × 100 µF = 1 second.'],
  ['M', 'After one time constant (1τ), a charging capacitor reaches about what percent of the supply voltage?', ['50%', '63%', '86%', '99%'], 1, 'About 63%. After 5τ it is basically full (over 99%).'],
  ['M', 'Two 10 µF capacitors in PARALLEL make...', ['5 µF', '10 µF', '20 µF', '100 µF'], 2, 'In parallel, capacitances add, like making the plates bigger. (Resistors do the opposite.)'],
  ['M', 'Two 10 µF capacitors in SERIES make...', ['5 µF', '10 µF', '20 µF', '100 µF'], 0, 'In series, 1/C = 1/C1 + 1/C2, so two equal ones give half: 5 µF.'],
  ['M', 'Why does an Arduino project often have a 100 nF capacitor right next to a chip?', ['To store the program', 'To smooth tiny dips and spikes on the power line', 'To make it faster', 'To cool the chip'], 1, 'A decoupling capacitor is a tiny local energy tank that covers quick current gulps.'],
  ['M', 'Energy stored in a capacitor is...', ['CV', '½CV²', 'V/C', 'C²V'], 1, 'E = ½CV². Double the voltage and you store four times the energy.'],
  ['M', 'A capacitor in a DC circuit, once fully charged, acts like...', ['a short circuit', 'an open circuit (no current flows)', 'a resistor of 1 Ω', 'a battery that never drains'], 1, 'Once charged, no steady DC flows through it. AC keeps it charging and discharging.'],
  // Electronics
  ['M', 'Ohm’s law: a 220 Ω resistor with 5 V across it carries about...', ['1.1 A', '23 mA', '44 mA', '220 mA'], 1, 'I = V/R = 5 / 220 ≈ 0.023 A = 23 mA. A classic LED resistor.'],
  ['M', 'An LED only lights when current flows from...', ['cathode to anode', 'anode (long leg) to cathode (short leg)', 'either way', 'ground to ground'], 1, 'Diodes are one-way streets. The long leg is the anode (+).'],
  ['M', 'Power used by a resistor: P = ?', ['V × R', 'I² × R', 'R / I', 'V / I²'], 1, 'P = VI = I²R = V²/R. Too much power and the resistor gets hot.'],
  ['M', 'In a semiconductor, adding phosphorus to silicon makes it...', ['p-type', 'n-type', 'an insulator', 'a superconductor'], 1, 'Phosphorus has 5 valence electrons, so one extra electron is free: n-type.'],
  ['M', 'A PN junction lets current flow easily when it is...', ['reverse biased', 'forward biased', 'frozen', 'unpowered'], 1, 'Forward bias (p to +, n to -) shrinks the depletion zone and current flows. A silicon diode drops about 0.7 V.'],
  ['M', 'A transistor used as a switch lets a small base current control...', ['a bigger collector current', 'the clock speed', 'the voltage of the battery', 'nothing'], 0, 'That is the magic of a transistor: a small signal steers a big one.'],
  ['M', 'analogRead() on an Arduino Uno returns values from...', ['0 to 255', '0 to 1023', '0 to 5', '-512 to 512'], 1, 'Its ADC is 10-bit: 2¹⁰ = 1024 steps.'],
  ['M', 'PWM (analogWrite) fakes a lower voltage by...', ['lowering the battery', 'switching on and off fast with a set duty cycle', 'adding a resistor', 'heating the pin'], 1, '50% duty cycle at 5 V looks like about 2.5 V to an LED or motor.'],
  // Physics
  ['M', 'The photoelectric effect showed that light comes in packets with energy...', ['E = mc²', 'E = hf', 'E = ½mv²', 'E = mgh'], 1, 'Einstein’s Nobel Prize: each photon carries E = hf. Brighter light means more photons, not more energy each.'],
  ['M', 'Heisenberg’s uncertainty principle says you can’t precisely know both a particle’s...', ['mass and charge', 'position and momentum', 'color and spin', 'speed and direction of light'], 1, 'Δx·Δp ≥ ħ/2. It is about nature, not bad instruments.'],
  ['M', 'Why do electrons in an atom have only certain energy levels?', ['They are too heavy', 'They behave like standing waves', 'Gravity holds them', 'The nucleus spins'], 1, 'Only whole-number standing waves fit around the nucleus, so energy comes in steps.'],
  ['M', 'A ball dropped from rest falls about how far in 1 second (g ≈ 9.8 m/s²)?', ['9.8 m', '4.9 m', '1 m', '19.6 m'], 1, 's = ½gt² = ½ × 9.8 × 1² = 4.9 m. A favorite trick question for students.'],
  ['M', 'Newton’s 3rd law: when you push on a wall, the wall...', ['does nothing', 'pushes back just as hard', 'pushes back harder', 'absorbs the force'], 1, 'Equal and opposite, on different objects. That is how you can walk.'],
  ['M', 'Ultrasound imaging works because sound...', ['travels faster in air', 'echoes back at boundaries between tissues', 'ionizes cells', 'is magnetic'], 1, 'Different tissues have different acoustic impedance, so part of the wave reflects at each boundary.'],
  ['M', 'A pulse oximeter estimates blood oxygen by shining...', ['X-rays', 'red and infrared light through the finger', 'ultrasound', 'a magnet'], 1, 'Oxygenated and deoxygenated hemoglobin absorb red and infrared light differently.'],
  // Anatomy (Medic)
  ['K', 'The heart’s natural pacemaker is the...', ['AV node', 'SA node', 'aorta', 'left ventricle'], 1, 'The sinoatrial node fires first. An ECG’s P wave is the atria responding to it.'],
  ['K', 'On an ECG, the QRS complex shows...', ['the atria contracting', 'the ventricles depolarizing', 'the heart resting', 'the valves closing'], 1, 'QRS = ventricles firing. It is big because the ventricles are big.'],
  ['K', 'Which blood vessel carries oxygen-poor blood to the lungs?', ['Aorta', 'Pulmonary artery', 'Pulmonary vein', 'Carotid artery'], 1, 'The trick: arteries carry blood AWAY from the heart, even when it is oxygen-poor.'],
  ['K', 'How many bones in the adult human body?', ['106', '206', '306', '186'], 1, '206. Babies start with around 270, and some fuse as they grow.'],
  ['K', 'The largest organ of the human body is the...', ['liver', 'brain', 'skin', 'lungs'], 2, 'Skin: about 2 square meters on an adult.'],
  ['K', 'Neurons send signals mainly using...', ['sound waves', 'electrical impulses and chemical messengers', 'light', 'magnetism'], 1, 'Action potentials run along the axon. Neurotransmitters cross the synapse.'],
  ['K', 'Normal resting heart rate for an adult is about...', ['20 to 40 bpm', '60 to 100 bpm', '120 to 160 bpm', '200 bpm'], 1, 'Fit athletes can rest lower, around 40 to 60.'],
  // Bible
  ['F', 'Who built the Tabernacle’s furnishings and was “filled with the Spirit of God, with skill”?', ['Bezalel', 'Hiram', 'Nehemiah', 'Joseph'], 0, 'Exodus 31:1-5. God fills makers with skill too.'],
  ['F', '“Do you see a man skillful in his work? He will stand before kings.” Which book?', ['Psalms', 'Proverbs', 'Ecclesiastes', 'James'], 1, 'Proverbs 22:29.'],
  ['F', 'Which disciple was a doctor?', ['Peter', 'Luke', 'Matthew', 'Thomas'], 1, 'Colossians 4:14 calls him “the beloved physician”.'],
  ['F', 'How many loaves fed the 5,000?', ['Two', 'Five', 'Seven', 'Twelve'], 1, 'Five loaves and two fish. Twelve baskets left over.'],
  ['F', '“Flee youthful passions and pursue righteousness...” is from...', ['1 Timothy', '2 Timothy', 'Titus', 'Romans'], 1, '2 Timothy 2:22. Notice it says flee, not fight it alone: “along with those who call on the Lord from a pure heart.”'],
  ['F', 'Who rebuilt Jerusalem’s wall in 52 days?', ['Ezra', 'Nehemiah', 'Solomon', 'David'], 1, 'Nehemiah 6:15. One hand working, one holding a weapon.'],
  ['F', '“Be angry and do not sin; do not let the sun go down on your anger.” Where?', ['Ephesians 4:26', 'James 1:19', 'Proverbs 15:1', 'Matthew 5:22'], 0, 'Ephesians 4:26. Anger itself is not the sin. Letting it pile up gives it a foothold.'],
  ['F', 'Who was told by an angel “Arise and eat, for the journey is too great for you”?', ['Elijah', 'Elisha', 'Jonah', 'Moses'], 0, '1 Kings 19:7. God’s answer to burnout started with food and sleep.'],
  ['F', 'Who said “Here I am! Send me”?', ['Jeremiah', 'Isaiah', 'Samuel', 'Gideon'], 1, 'Isaiah 6:8.'],
  ['F', 'What did Jesus call the greatest commandment?', ['Keep the Sabbath', 'Love God with all your heart, soul and mind', 'Do not steal', 'Honor your parents'], 1, 'Matthew 22:37-39. The second: love your neighbor as yourself.'],
  ['F', '“Carry each other’s burdens” is in...', ['Galatians 6:2', 'John 3:16', 'Psalm 23', 'Acts 2:42'], 0, 'Galatians 6:2. That includes letting others carry yours.'],
  // Money (Merchant)
  ['T', 'You earn 1,000 baht and save 10% every week. After a year (52 weeks) you have saved...', ['5,200 baht', '1,000 baht', '10,000 baht', '520 baht'], 0, '100 × 52 = 5,200 baht, before any interest.'],
  ['T', 'The “pay yourself first” rule means...', ['spend first, save what is left', 'save a set amount the moment money arrives', 'pay off friends first', 'buy what you want first'], 1, 'Saving first means it actually happens. What is left is for spending.'],
  ['T', 'Compound interest means you earn interest on...', ['only your first deposit', 'your deposit and the interest already earned', 'nothing', 'other people’s money'], 1, 'Interest on interest. Time is the secret ingredient.'],
  ['T', 'An emergency fund is usually...', ['money for gadgets', '3 to 6 months of basic expenses set aside', 'a loan', 'a credit card'], 1, 'It turns a crisis into an inconvenience.'],
  ['T', 'If a tutoring lesson pays 600 baht for 2 hours, plus 30 minutes of travel each way, the real hourly rate is...', ['300 baht', '200 baht', '600 baht', '150 baht'], 1, '600 / 3 hours = 200 baht an hour. Counting travel time helps you price fairly.'],
  // Craft
  ['C', 'When cutting wood with a hand saw, you measure twice and...', ['cut once', 'sand once', 'glue twice', 'drill first'], 0, 'Measure twice, cut once. A wrong cut cannot be un-cut.'],
  ['C', 'A good solder joint looks...', ['dull and balled up', 'shiny and shaped like a small volcano', 'black', 'like a bridge between pins'], 1, 'Heat the pad and the lead, then feed the solder. A dull ball is usually a cold joint.'],
  ['C', 'Wood glue is strongest on...', ['end grain', 'long grain to long grain', 'painted wood', 'wet wood'], 1, 'End grain soaks glue up like straws. Long grain bonds can be stronger than the wood itself.'],
  ['C', 'Before drilling metal you should...', ['paint it', 'center-punch the spot', 'heat it red hot', 'skip safety glasses'], 1, 'A small dent stops the bit from wandering. And always wear eye protection.'],
  ['C', 'A pulley system with 2 supporting rope segments lets you lift a load with about...', ['the same force', 'half the force', 'double the force', 'no force'], 1, 'Mechanical advantage of 2, but you pull twice as much rope. Energy is conserved.'],
  // Body
  ['B', 'Progressive overload means...', ['the same workout forever', 'slowly adding weight, reps or sets over time', 'working out once a month', 'lifting until injury'], 1, 'Muscles adapt to what you ask of them. Ask for a little more over time.'],
  ['B', 'Roughly how much protein per kg of body weight helps building muscle?', ['0.2 g', '1.6 to 2.2 g', '5 g', '10 g'], 1, 'About 1.6 to 2.2 g/kg a day is a common target for strength training.'],
  ['B', 'A 20-minute walk after a big meal mainly helps...', ['grow hair', 'blood sugar control and mood', 'eyesight', 'nothing'], 1, 'Moving muscles soak up glucose. It also resets your head away from the screen.'],
  ['B', 'Sleep matters for muscle because...', ['muscles grow while you lift', 'most repair and growth hormone release happens during deep sleep', 'it burns muscle', 'it doesn’t'], 1, 'Lifting is the signal. Sleep and food are the building.'],
  // update 48: more scrolls, since Study is its own app now (10 a day)
  // Semiconductors and electronics
  ['M', 'Silicon has how many valence electrons?', ['2', '3', '4', '5'], 2, 'Four. Each silicon atom shares them with four neighbors in the crystal.'],
  ['M', 'Adding boron to silicon makes it...', ['n-type', 'p-type', 'a conductor', 'magnetic'], 1, 'Boron has only 3 valence electrons, leaving a “hole”. Holes act like positive charge carriers: p-type.'],
  ['M', 'The band gap of silicon is about...', ['0.01 eV', '1.1 eV', '5.5 eV', '13.6 eV'], 1, 'About 1.1 eV at room temperature. Germanium is about 0.67 eV, diamond about 5.5 eV.'],
  ['M', 'In a MOSFET, the voltage on the ___ controls the current.', ['drain', 'source', 'gate', 'body diode'], 2, 'The gate sits on a thin oxide. Its electric field opens or closes the channel, so almost no gate current flows.'],
  ['M', 'An LED makes light when...', ['the plastic heats up', 'electrons drop into holes and release photons', 'a filament glows', 'current flows backwards'], 1, 'Electron-hole recombination. The band gap sets the photon energy, so it sets the color.'],
  ['M', 'Why is a blue LED’s forward voltage higher than a red one’s?', ['Blue is brighter', 'Blue photons carry more energy, so the band gap is bigger', 'Blue LEDs are bigger', 'It isn’t'], 1, 'E = hf. Blue light has a higher frequency, so it needs a wider band gap and more voltage (about 3 V vs 2 V).'],
  ['M', 'A Zener diode is mostly used to...', ['amplify sound', 'hold a steady voltage', 'store charge', 'make light'], 1, 'Run in reverse, it breaks down at a set voltage and holds it there: a simple voltage reference.'],
  ['M', 'A solar cell is basically a...', ['capacitor', 'large PN junction', 'resistor', 'transformer'], 1, 'Light creates electron-hole pairs, and the junction’s built-in field pushes them apart: current flows.'],
  ['M', 'Doping silicon makes it conduct better because it...', ['melts it', 'adds free charge carriers', 'removes all electrons', 'cools it'], 1, 'Pure silicon has very few free carriers. A tiny bit of dopant adds a lot of them.'],
  ['M', 'Moore’s law originally said the number of transistors on a chip doubles about every...', ['2 months', '2 years', '20 years', '200 years'], 1, 'Gordon Moore, 1965 (revised in 1975). It held for decades.'],
  ['M', 'Kirchhoff’s current law says current flowing into a junction...', ['doubles', 'equals the current flowing out', 'disappears', 'reverses'], 1, 'Charge is conserved. What goes in must come out.'],
  ['M', 'Kirchhoff’s voltage law: around any closed loop, the voltages...', ['add up to zero', 'multiply', 'always equal 5 V', 'cancel only in AC'], 0, 'Rises (batteries) and drops (resistors) balance out around the loop.'],
  ['M', 'A voltage divider uses two resistors, 10 kΩ on top and 10 kΩ on the bottom, from 5 V. The middle reads...', ['1 V', '2.5 V', '5 V', '10 V'], 1, 'Vout = Vin × R2 / (R1 + R2) = 5 × 10/20 = 2.5 V.'],
  ['M', 'Two 100 Ω resistors in series make...', ['50 Ω', '100 Ω', '200 Ω', '10 kΩ'], 2, 'In series, resistances add: 200 Ω.'],
  ['M', 'Two 100 Ω resistors in parallel make...', ['50 Ω', '100 Ω', '200 Ω', '0 Ω'], 0, 'Two equal resistors in parallel give half: 50 Ω.'],
  ['M', 'A resistor with bands brown, black, red is...', ['102 Ω', '1 kΩ', '10 kΩ', '100 Ω'], 1, 'Brown 1, black 0, red ×100: 10 × 100 = 1,000 Ω.'],
  ['M', 'An inductor resists...', ['any voltage', 'changes in current', 'light', 'heat'], 1, 'V = L × dI/dt. It stores energy in a magnetic field and pushes back when the current changes.'],
  ['M', 'Why does a relay coil need a flyback diode across it?', ['To make it louder', 'To absorb the voltage spike when it switches off', 'To make it faster', 'To light it up'], 1, 'A collapsing magnetic field makes a big reverse spike that can kill the transistor driving it.'],
  ['M', 'An op-amp with negative feedback tries to make its two inputs...', ['opposite', 'the same voltage', 'zero amps', 'oscillate'], 1, 'That golden rule is what makes amplifier circuits easy to analyze.'],
  ['M', 'I2C uses how many signal wires?', ['1', '2', '4', '8'], 1, 'SDA (data) and SCL (clock), plus ground. Many devices share the same two wires with addresses.'],
  ['M', 'A pull-up resistor on a button input makes the pin read ___ when the button is NOT pressed.', ['LOW', 'HIGH', 'random', 'analog'], 1, 'It gently pulls the pin up to HIGH. Pressing the button connects it to ground: LOW. Arduino has INPUT_PULLUP built in.'],
  ['M', 'A multimeter measures current when it is connected...', ['in parallel', 'in series', 'to the case', 'without wires'], 1, 'Current has to flow through the meter, so it goes in series. Voltage is measured in parallel.'],
  ['M', 'The Arduino Uno’s main chip is the...', ['ESP32', 'ATmega328P', 'Raspberry Pi', 'Z80'], 1, 'An 8-bit AVR microcontroller running at 16 MHz with 32 KB of flash.'],
  // Physics and quantum
  ['M', 'The de Broglie wavelength of a particle is...', ['λ = h / p', 'λ = p / h', 'λ = mc²', 'λ = hf'], 0, 'Every moving particle has a wavelength. More momentum means a shorter wavelength.'],
  ['M', 'The double-slit experiment with single electrons shows...', ['electrons are only particles', 'an interference pattern builds up one dot at a time', 'nothing', 'electrons are light'], 1, 'Each electron lands as a dot, but together the dots form wave fringes. Wave-particle duality.'],
  ['M', 'Quantum tunneling lets a particle...', ['go faster than light', 'cross an energy barrier it classically could not', 'split in two', 'stop time'], 1, 'Its wave function leaks through the barrier. Flash memory and tunnel diodes use this.'],
  ['M', 'Electron spin can be measured as...', ['any value', 'up or down (two values)', 'only zero', 'red or blue'], 1, 'An electron is spin-½: measured along an axis you get one of two results.'],
  ['M', 'A qubit, unlike a normal bit, can be in...', ['only 0', 'only 1', 'a superposition of 0 and 1', 'three places'], 2, 'Until measured, it holds a blend of both. Measuring gives 0 or 1 with set probabilities.'],
  ['M', 'The Pauli exclusion principle says two electrons in an atom cannot...', ['touch', 'have all the same quantum numbers', 'spin', 'move'], 1, 'That is why electrons fill shells, and why chemistry works at all.'],
  ['M', 'Planck’s constant h is about...', ['6.6 × 10⁻³⁴ J·s', '9.8 m/s²', '3 × 10⁸ m/s', '1.6 × 10⁻¹⁹ C'], 0, 'Tiny, which is why quantum effects hide in everyday life.'],
  ['M', 'The speed of light in a vacuum is about...', ['300 km/s', '300,000 km/s', '3,000 km/s', '30 km/s'], 1, 'About 3 × 10⁸ m/s. Light from the Sun takes about 8 minutes to reach us.'],
  ['M', 'The charge of one electron is about...', ['1.6 × 10⁻¹⁹ C', '1 C', '9.1 × 10⁻³¹ C', '6.0 × 10²³ C'], 0, 'The elementary charge e. (9.1 × 10⁻³¹ kg is its mass.)'],
  ['M', 'Kinetic energy is...', ['mgh', '½mv²', 'Fd²', 'mv'], 1, 'Double the speed and you get four times the energy. That is why crashes at speed are so violent.'],
  ['M', 'Momentum is...', ['m × v', '½mv²', 'm × a', 'F / t'], 0, 'Mass times velocity. In a collision, total momentum is conserved.'],
  ['M', 'A wave’s speed equals...', ['frequency ÷ wavelength', 'frequency × wavelength', 'amplitude × period', 'period ÷ frequency'], 1, 'v = fλ. A guitar string’s pitch follows from this.'],
  ['M', 'Pressing a guitar string at the 12th fret makes the note one octave higher because...', ['the string gets tighter', 'the vibrating length is halved, so the frequency doubles', 'the wood resonates', 'magic'], 1, 'Half the length, double the frequency. An octave is a 2:1 frequency ratio.'],
  ['M', 'Tightening a guitar string makes the pitch go up because...', ['the wave on the string travels faster', 'the string gets longer', 'the string gets heavier', 'the pickup changes'], 0, 'Wave speed on a string is √(T/μ). More tension, faster wave, higher frequency.'],
  ['M', 'Ohm’s law is V = I × R. What is the power in a 12 V circuit with 2 A?', ['6 W', '14 W', '24 W', '10 W'], 2, 'P = V × I = 12 × 2 = 24 W.'],
  ['M', 'Specific heat capacity tells you...', ['how hot something feels', 'the energy needed to warm 1 kg by 1 °C', 'its melting point', 'how fast it cools in air'], 1, 'Water’s is very high (about 4,200 J/kg·°C), which is why the sea warms slowly.'],
  ['M', 'In an X-ray machine, X-rays are made when...', ['light hits a mirror', 'fast electrons slam into a metal target', 'magnets spin', 'water boils'], 1, 'The electrons slow down suddenly and give off high-energy photons (bremsstrahlung).'],
  ['M', 'An MRI scanner mainly detects signals from...', ['bones', 'hydrogen nuclei in water and fat', 'X-rays', 'blood iron only'], 1, 'Strong magnets line up hydrogen nuclei, radio pulses tip them, and their echo builds the image.'],
  ['M', 'A strain gauge measures force because stretching it changes its...', ['color', 'resistance', 'mass', 'temperature only'], 1, 'Longer and thinner wire has more resistance. A Wheatstone bridge reads the tiny change.'],
  ['M', 'A thermocouple makes a small voltage from...', ['light', 'a temperature difference between two different metals', 'pressure', 'sound'], 1, 'The Seebeck effect. Industrial ovens and kilns use them.'],
  ['M', 'A 4-20 mA signal is popular in industrial instruments because...', ['it is cheap', 'current is not lost over long wires, and 0 mA means a broken wire', 'it is AC', 'it is wireless'], 1, 'The live zero at 4 mA lets you tell a real zero reading from a cut cable.'],
  // Anatomy (Medic)
  ['K', 'Red blood cells carry oxygen using...', ['insulin', 'hemoglobin', 'keratin', 'collagen'], 1, 'Each hemoglobin molecule holds up to 4 oxygen molecules on its iron atoms.'],
  ['K', 'The smallest blood vessels, where oxygen passes into tissues, are...', ['arteries', 'veins', 'capillaries', 'valves'], 2, 'Capillary walls are only one cell thick.'],
  ['K', 'Which part of the brain mainly coordinates balance and movement?', ['cerebellum', 'frontal lobe', 'hippocampus', 'pituitary gland'], 0, 'The “little brain” at the back fine-tunes every movement.'],
  ['K', 'The longest bone in the body is the...', ['tibia', 'humerus', 'femur', 'spine'], 2, 'The thigh bone. It is also one of the strongest.'],
  ['K', 'Gas exchange in the lungs happens in tiny air sacs called...', ['bronchi', 'alveoli', 'villi', 'nephrons'], 1, 'Hundreds of millions of alveoli give an area about the size of a tennis court.'],
  ['K', 'Insulin is made by the...', ['liver', 'pancreas', 'kidneys', 'stomach'], 1, 'Beta cells in the pancreas. It lets cells take in glucose from the blood.'],
  ['K', 'The kidneys’ main job is to...', ['pump blood', 'filter blood and make urine', 'digest fat', 'make hormones only'], 1, 'They filter about 180 liters of blood plasma a day and return almost all of it.'],
  ['K', 'Tendons connect...', ['bone to bone', 'muscle to bone', 'nerve to muscle', 'skin to muscle'], 1, 'Ligaments connect bone to bone.'],
  ['K', 'CPR on an adult: compressions about how deep?', ['1 cm', '5 to 6 cm', '15 cm', 'as soft as possible'], 1, 'Push hard and fast in the center of the chest, 100 to 120 a minute, and let the chest come back up.'],
  ['K', 'For a small burn, first aid is to...', ['put butter on it', 'cool it under running water for about 20 minutes', 'pop the blisters', 'cover it with ice'], 1, 'Cool running water, not ice. Then cover it loosely with clean plastic wrap or a clean cloth.'],
  ['K', 'Blood pressure is written like 120/80. The 120 is...', ['the pressure when the heart squeezes (systolic)', 'the pressure between beats', 'heart rate', 'oxygen level'], 0, 'The top number is systolic, the bottom is diastolic, both in mmHg.'],
  ['K', 'The body’s main blood sugar for energy is...', ['fructose', 'glucose', 'sucrose', 'lactose'], 1, 'Glucose. The brain alone uses about 20% of your energy.'],
  ['K', 'Nerve signals jump between neurons across a gap called a...', ['synapse', 'axon', 'myelin', 'ganglion'], 0, 'Chemical messengers called neurotransmitters cross the synapse.'],
  // Bible
  ['F', 'Who wrote most of the Psalms?', ['Moses', 'David', 'Solomon', 'Asaph'], 1, 'About half of them are credited to David.'],
  ['F', 'How many books are in the Protestant Bible?', ['39', '27', '66', '73'], 2, '39 in the Old Testament and 27 in the New.'],
  ['F', 'What is the shortest verse in the English Bible?', ['“Jesus wept.”', '“Pray without ceasing.”', '“God is love.”', '“Rejoice always.”'], 0, 'John 11:35, at Lazarus’s tomb. Jesus feels grief with us.'],
  ['F', 'Who was swallowed by a great fish?', ['Jonah', 'Job', 'Joel', 'Jeremiah'], 0, 'Jonah ran from God’s call, and God came after him anyway.'],
  ['F', 'Who was thrown into the lions’ den?', ['Daniel', 'Elijah', 'Joseph', 'Paul'], 0, 'Daniel 6. He kept praying three times a day, even when it was banned.'],
  ['F', 'What did David use to defeat Goliath?', ['a sword', 'a sling and a stone', 'a spear', 'a bow'], 1, '1 Samuel 17. He refused Saul’s armor and used what he had practiced with.'],
  ['F', 'The fruit of the Spirit in Galatians 5 starts with...', ['faith, hope, love', 'love, joy, peace', 'power, wisdom, might', 'grace, mercy, truth'], 1, 'Love, joy, peace, patience, kindness, goodness, faithfulness, gentleness, self-control.'],
  ['F', '“I can do all things through Christ who strengthens me” is from...', ['Philippians 4:13', 'Romans 8:28', 'Isaiah 40:31', 'John 14:6'], 0, 'Paul wrote it about being content whether he had plenty or nothing.'],
  ['F', 'Who denied Jesus three times?', ['Judas', 'Peter', 'Thomas', 'John'], 1, 'And Jesus restored him three times later (John 21). Failure was not the end.'],
  ['F', 'Who was the first king of Israel?', ['David', 'Saul', 'Solomon', 'Samuel'], 1, 'Saul. David came after him.'],
  ['F', 'In the parable of the talents, the servant who buried his talent was...', ['praised', 'rebuked for not using it', 'given more', 'made a ruler'], 1, 'Matthew 25. God expects us to put our gifts to work.'],
  ['F', 'Which book says “Whatever you do, work heartily, as for the Lord and not for men”?', ['Colossians', 'Galatians', 'Hebrews', 'Jude'], 0, 'Colossians 3:23. Even ordinary work can be worship.'],
  ['F', 'Who was the tax collector who climbed a tree to see Jesus?', ['Matthew', 'Zacchaeus', 'Nicodemus', 'Bartimaeus'], 1, 'Luke 19. Jesus invited Himself to his house, and Zacchaeus’s life turned around.'],
  ['F', 'How many days and nights did it rain in Noah’s flood?', ['7', '12', '40', '100'], 2, 'Forty days and forty nights (Genesis 7:12).'],
  ['F', 'Who led Israel across the Jordan into the Promised Land?', ['Moses', 'Joshua', 'Aaron', 'Caleb'], 1, '“Be strong and courageous” was God’s word to him (Joshua 1:9).'],
  ['F', 'The Armor of God is described in...', ['Ephesians 6', 'Romans 12', 'John 15', 'Revelation 21'], 0, 'Belt of truth, breastplate of righteousness, shoes of peace, shield of faith, helmet of salvation, sword of the Spirit.'],
  ['F', '“Trust in the LORD with all your heart, and lean not on your own understanding” is in...', ['Proverbs 3', 'Psalm 1', 'Isaiah 53', 'Matthew 5'], 0, 'Proverbs 3:5-6.'],
  ['F', 'Which prophet was taken up to heaven in a whirlwind?', ['Elisha', 'Elijah', 'Enoch', 'Ezekiel'], 1, '2 Kings 2. Elisha asked for a double portion of his spirit.'],
  ['F', 'What was Paul’s name before his conversion?', ['Silas', 'Saul', 'Simon', 'Stephen'], 1, 'Saul of Tarsus met Jesus on the road to Damascus (Acts 9).'],
  ['F', 'Jesus’s first miracle in John’s Gospel was...', ['walking on water', 'turning water into wine', 'feeding 5,000', 'healing a blind man'], 1, 'At a wedding in Cana (John 2).'],
  ['F', 'In the parable, the Good Samaritan helped a man who was...', ['his brother', 'beaten by robbers on the road', 'a priest', 'lost at sea'], 1, 'Luke 10. A neighbor is anyone who needs your mercy.'],
  ['F', '“Iron sharpens iron, so one man sharpens another” is in...', ['Proverbs 27:17', 'Psalm 133', 'James 1', 'Acts 2'], 0, 'Good friends make each other better. Find your iron.'],
  ['F', 'Who was the youngest son anointed king while still a shepherd?', ['Saul', 'David', 'Joseph', 'Gideon'], 1, '1 Samuel 16: “The LORD looks on the heart.”'],
  // Money (Merchant)
  ['T', 'The “Rule of 72” estimates...', ['your tax', 'how many years it takes money to double', 'your salary', 'inflation forever'], 1, '72 ÷ interest rate = years to double. At 6% a year, about 12 years.'],
  ['T', 'Inflation means...', ['prices go down', 'the same money buys less over time', 'your savings grow', 'banks close'], 1, 'At 3% inflation, 100 baht buys about 97 baht of stuff next year.'],
  ['T', 'Diversification means...', ['putting all your money in one thing', 'spreading money across different things to lower risk', 'spending everything', 'only using cash'], 1, 'Don’t put all your eggs in one basket. Ecclesiastes 11:2 says much the same.'],
  ['T', 'Profit equals...', ['revenue', 'revenue minus costs', 'costs minus revenue', 'price × 2'], 1, 'Selling a lot means nothing if your costs eat it all.'],
  ['T', 'A budget is best described as...', ['a punishment', 'a plan that tells your money where to go', 'a bank account', 'a loan'], 1, 'Plan it before the month starts, not after it is gone.'],
  ['T', 'If you sell 20 tutoring lessons at 500 baht, and spend 2,000 baht on materials and travel, your profit is...', ['10,000 baht', '8,000 baht', '12,000 baht', '2,000 baht'], 1, '20 × 500 = 10,000 in revenue, minus 2,000 in costs = 8,000.'],
  ['T', 'A credit card’s interest is charged when you...', ['pay the full bill on time', 'carry a balance past the due date', 'use it once', 'never use it'], 1, 'Pay in full every month and you pay no interest.'],
  // Craft
  ['C', 'In woodworking, a dovetail joint is valued because it...', ['needs no tools', 'locks together strongly against pulling apart', 'is made of metal', 'is the quickest joint'], 1, 'The angled pins and tails can’t pull straight out. Classic drawer joint.'],
  ['C', 'Sandpaper grit: a higher number means...', ['rougher', 'finer', 'wetter', 'faster'], 1, 'Start coarse (80) and finish fine (220 or more).'],
  ['C', 'On a guitar, the truss rod adjusts...', ['the string height at the bridge', 'the neck’s bow (relief)', 'the pickup volume', 'the tuning'], 1, 'It counters string tension. Small turns, then wait.'],
  ['C', 'Flux is used when soldering to...', ['color the joint', 'clean oxide off so solder can flow and stick', 'cool the iron', 'insulate wires'], 1, 'Most electronics solder has flux in its core.'],
  ['C', 'Heat-shrink tubing is used to...', ['solder wires', 'insulate and protect a joint', 'measure voltage', 'cool a chip'], 1, 'Slide it on before you solder, then shrink it with heat.'],
  ['C', 'Basic workshop safety: always wear...', ['gloves near spinning blades', 'eye protection when cutting, drilling or grinding', 'loose sleeves', 'headphones only'], 1, 'Never wear gloves near a spinning blade or drill: they can grab and pull your hand in.'],
  // Body
  ['B', 'Which muscle group does a pull-up mainly train?', ['quads', 'back (lats) and biceps', 'calves', 'chest only'], 1, 'Lats do most of the pulling, helped by biceps and the upper back.'],
  ['B', 'DOMS (sore muscles a day or two after training) is mostly...', ['a sign of injury', 'normal soreness from new or harder work', 'lactic acid stuck in muscles', 'dehydration'], 1, 'It fades as your body adapts. Lactic acid clears within an hour.'],
  ['B', 'A good warm-up mainly...', ['tires you out', 'raises body temperature and gets joints ready', 'replaces the workout', 'builds muscle'], 1, 'Five to ten minutes of easier movement makes the hard work safer and stronger.'],
  ['B', 'About how much water is the adult body made of?', ['10%', '30%', '60%', '90%'], 2, 'Roughly 60%. Even a little dehydration hurts focus and strength.'],
  ['B', 'Blue screen light late at night mostly affects sleep by...', ['heating your eyes', 'delaying melatonin, your sleep hormone', 'making you hungry', 'nothing'], 1, 'Dim the screen, or better, put it away for the last 30 minutes.']
];
// update 48: Study is its own app now, so 10 scrolls a day. The first 3 pay full, the other 7 are bonus scrolls at half pay.
var STUDY_N = 10, STUDY_FULL = 3;
function studyToday() {
  var t = todayStr(); if (!S.study || S.study.d !== t) S.study = { d: t, q: [], a: {}, recent: (S.study && S.study.recent) || [], right: (S.study && S.study.right) || 0 };
  var st = S.study;
  if (st.q.length < STUDY_N) { // different questions, no repeats from the last ~2 weeks when possible (also tops up a day that started with 3)
    var r = seeded('quiz-' + t), seen = st.recent || [], tries = 0, before = st.q.length;
    while (st.q.length < STUDY_N && tries < 600) { var i = Math.floor(r() * QUIZ.length); tries++; if (st.q.indexOf(i) < 0 && (seen.indexOf(i) < 0 || tries > 400)) st.q.push(i); }
    st.recent = seen.concat(st.q.slice(before)).slice(-120);
  }
  return st;
}
function studyPay(st, i) { var full = st.q.indexOf(i) < STUDY_FULL; return { xp: Math.round((full ? 12 : 6) * mult()), g: full ? 3 : 1, miss: full ? 3 : 1 }; }
function studyLeft() { var st = studyToday(); return st.q.filter(function (i) { return st.a[i] == null; }).length; }

/* update 55: Study has three tabs.
   Daily = the multiple-choice scrolls above (now 200+ questions, each with a topic).
   Calculations = 5 a day, made fresh with new numbers (js/study_data.js WQ_STUDY.calc). A wrong answer shows the worked steps and where yours went off.
   Profound = 2 deep "why" questions a day. Write first; the explanation unlocks after; then rate yourself Got it / Partly / Missed.
   Misses come back for review after 1, 3, 7 and 21 days (S.learn.rev) until you beat them. Every topic has its own level (S.learn.tx).
   Every answer is queued in S.learn.out and sent to the Study Log tab of the Life Report sheet by js/os.js (tools/sheet/Code.gs).
   Once a week: teach one Profound answer out loud (S.learn.tb). Bezalel's Bench (#bench) is the KiCad board ladder (S.bench). */
var WS = window.WQ_STUDY || { TOPICS: {}, calc: [], quiz: [], deep: [], ladder: [], teach: [], fmt: String };
var QUIZ_OLD = QUIZ.length; QUIZ = QUIZ.concat(WS.quiz); // new questions go on the end, so the old numbers (in S.study.recent) stay the same
var CALC_N = 5, DEEP_N = 2, REV_GAP = [1, 3, 7, 21], REV_MAX = 5;
var CALC_PAY = { xp: 20, g: 5, miss: 5 }, DEEP_PAY = { xp: 25, g: 8, low: 5 }, REV_PAY = { xp: 8, g: 2, miss: 2 }, TEACH_PAY = { xp: 60, g: 25, gems: 1 };
var TXP = { right: 10, miss: 3, deep: 12, rev: 6, teach: 20, rung: 40 };
var TOPIC_TITLES = [[0, 'Seeker'], [1, 'Disciple'], [3, 'Scribe'], [6, 'Teacher'], [10, 'Sage']];
var studyTab = 'd', calcDraft = {}, deepDraft = {}, teachArm = false, benchArm = null;
try { deepDraft = JSON.parse(localStorage.getItem('wave-quest-deep-drafts') || '{}') || {}; } catch (e) { deepDraft = {}; }
function saveDrafts() { try { localStorage.setItem('wave-quest-deep-drafts', JSON.stringify(deepDraft)); } catch (e) {} }
function learn() {
  var L = S.learn; if (!L || typeof L !== 'object') L = S.learn = {};
  ['tx', 'ca', 'pa', 'ra'].forEach(function (k) { if (!L[k] || typeof L[k] !== 'object' || Array.isArray(L[k])) L[k] = {}; });
  ['rev', 'out'].forEach(function (k) { if (!Array.isArray(L[k])) L[k] = []; });
  var old = addDays(todayStr(), -30); // answers older than a month only live in the sheet
  ['ca', 'pa', 'ra'].forEach(function (k) { Object.keys(L[k]).forEach(function (d) { if (d < old) delete L[k][d]; }); });
  return L;
}
function dayNo(t) { return Math.round((parse(t) - new Date(2026, 0, 1)) / 86400000); }
// the n-th pick of a never-repeating cycle through a list (the same on every device, so nothing has to be stored)
function cyclePick(len, p, salt) { if (!len) return 0; var cyc = Math.floor(p / len), order = shuffle(Array.from({ length: len }, function (_, i) { return i; }), seeded(salt + cyc)); return order[p % len]; }
function topicName(k) { return (WS.TOPICS[k] || [k])[0]; }
function topicRealm(k) { return (WS.TOPICS[k] || [0, 'M'])[1]; }
function quizTopic(i) {
  var q = QUIZ[i]; if (!q) return 'phys'; if (q[5]) return q[5];
  var s = q[1] + ' ' + q[4];
  if (/capacit|resist|ohm|volt|current|diode|transistor|\bLED|circuit|semiconduct|farad|arduino|battery|MOSFET|inductor|multimeter/i.test(s)) return 'elec';
  if (/God|Jesus|Bible|psalm|gospel|apostle|prophet|Paul|Moses|David|Genesis|Luke|Matthew|John|church|pray|scripture|verse/i.test(s)) return 'theo';
  if (/muscle|heart|blood|sleep|bone|warm-up|injur|first aid|CPR|protein|DOMS|calori|stretch|hydrat|body/i.test(s)) return 'body';
  if (/money|interest|saving|budget|invest|stock|debt|inflation|baht|income|tithe/i.test(s)) return 'money';
  if (/guitar|chord|music|melody|rhythm|tempo|fret/i.test(s)) return 'music';
  if (/wood|glue|saw|solder|drill|chisel|sand/i.test(s)) return 'make';
  if (/quantum|force|energy|wave|gravity|light|atom|newton|momentum|frequency|magnet|photon|electron|laser|ultrasound|x-ray/i.test(s)) return 'phys';
  return { F: 'theo', B: 'body', M: 'phys', C: 'make', K: 'speak', T: 'money' }[q[0]] || 'phys';
}
function topicLv(x) { x = x || 0; var L = 0, need = 40; while (x >= need) { x -= need; L++; need = 40 + 20 * L; } return { lv: L, cur: x, need: need }; }
function topicTitle(lv) { var t = TOPIC_TITLES[0][1]; TOPIC_TITLES.forEach(function (p) { if (lv >= p[0]) t = p[1]; }); return t; }
function addTopic(k, n) {
  var L = learn(), before = topicLv(L.tx[k]).lv; L.tx[k] = (L.tx[k] || 0) + n; var after = topicLv(L.tx[k]).lv;
  if (after > before) setTimeout(function () { toast('📚 ' + topicName(k) + ' is now level ' + after + ' (' + topicTitle(after) + ')!'); }, 1400);
}
function studyRow(o) {
  var L = learn(), id = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  var row = { id: id, d: todayStr(), tab: o.tab, topic: topicName(o.topic), q: String(o.q || '').slice(0, 500), you: String(o.you == null ? '' : o.you).slice(0, 2000), right: String(o.right == null ? '' : o.right).slice(0, 500), res: o.res, sc: o.sc == null ? '' : o.sc, why: String(o.why || '').slice(0, 900) };
  L.out.push(row); if (L.out.length > 400) L.out = L.out.slice(-400);
  try { document.dispatchEvent(new CustomEvent('wq-study')); } catch (e) {}
}
/* spaced review */
function revAdd(key) { var L = learn(), t = todayStr(), it = L.rev.filter(function (x) { return x.id === key; })[0]; if (it) { it.s = 0; it.due = addDays(t, 1); it.n = (it.n || 1) + 1; } else L.rev.push({ id: key, due: addDays(t, 1), s: 0, n: 1 }); }
function revResult(key, ok) {
  var L = learn(), t = todayStr(), it = L.rev.filter(function (x) { return x.id === key; })[0]; if (!it) return 'gone';
  if (!ok) { it.s = 0; it.due = addDays(t, 1); return 'again'; }
  it.s = (it.s || 0) + 1;
  if (it.s >= REV_GAP.length) { L.rev = L.rev.filter(function (x) { return x.id !== key; }); L.beaten = (L.beaten || 0) + 1; return 'beaten'; }
  it.due = addDays(t, REV_GAP[it.s]); return 'next';
}
function revKind(key) { return key.charAt(0) === 'q' ? 'd' : key.charAt(0) === 'c' ? 'c' : 'p'; }
// today's review cards for one tab: the ones already answered today, then the ones due (oldest first)
function revToday(kind) {
  var L = learn(), t = todayStr(), done = L.ra[t] || {}, out = Object.keys(done).filter(function (k) { return revKind(k) === kind; });
  var due = L.rev.filter(function (x) { return revKind(x.id) === kind && x.due <= t && !done[x.id] && revValid(x.id); }).sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : 0; });
  return out.concat(due.slice(0, Math.max(0, REV_MAX - out.length)).map(function (x) { return x.id; }));
}
function revValid(key) { var v = key.slice(2); if (key.charAt(0) === 'q') return !!QUIZ[+v]; if (key.charAt(0) === 'c') return calcIdx(v) >= 0; return !!deepById(v); }
function revDue() { var t = todayStr(), L = learn(), done = L.ra[t] || {}; return L.rev.filter(function (x) { return x.due <= t && !done[x.id] && revValid(x.id); }).length; }
/* Calculations */
function calcIdx(id) { for (var i = 0; i < WS.calc.length; i++) if (WS.calc[i][0] === id) return i; return -1; }
function calcMake(gi, seed) { var c = WS.calc[gi]; var o = c[2](seeded(seed)); o.id = c[0]; o.topic = c[1]; return o; }
function calcToday(t) { t = t || todayStr(); var out = []; for (var k = 0; k < CALC_N; k++) { var gi = cyclePick(WS.calc.length, dayNo(t) * CALC_N + k, 'calc-cycle-'); out.push(calcMake(gi, 'calc-' + t + '-' + k)); } return out; }
function near(v, a) { return Math.abs(v - a) <= Math.max(Math.abs(a) * 0.02, 1e-9); }
function readNum(s) {
  s = String(s || '').replace(/[−–]/g, '-').replace(/,/g, '').replace(/\s+/g, '').replace(/[a-zA-Zµ฿$%°Ωω²³]+$/, '');
  if (/^-?\d*\.?\d+(e-?\d+)?$/i.test(s)) return parseFloat(s);
  var fr = s.match(/^(-?\d+)\/(\d+)$/); if (fr && +fr[2]) return +fr[1] / +fr[2];
  return NaN;
}
// what went wrong: a known slip, a step you stopped at, a power-of-ten unit slip, or a sign flip
function calcWhy(o, v) {
  var i, tr = o.traps || [];
  for (i = 0; i < tr.length; i++) if (!near(tr[i][0], o.a) && near(v, tr[i][0])) return { why: tr[i][1], at: -1 };
  for (i = 0; i < o.steps.length - 1; i++) if (near(v, o.steps[i][1]) && !near(o.steps[i][1], o.a)) return { why: 'Your number matches step ' + (i + 1) + '. You stopped there: step ' + (i + 2) + ' finishes the job.', at: i + 1, good: i };
  if (v && o.a) { var lg = Math.log10(Math.abs(v / o.a)), n = Math.round(lg); if (n && Math.abs(lg - n) < 0.01) return { why: 'Right digits, wrong size: you are off by ×10' + (n > 0 ? '^' + n : '^(' + n + ')') + '. That is a unit slip (k, m, µ, mm, cm...). Check the step that changes units.', at: -1 }; }
  if (near(-v, o.a)) return { why: 'Right size, wrong sign. Check which number you subtracted from which.', at: -1 };
  return { why: 'Your number doesn’t match any step. Start from step 1 below and redo each line; the tip shows the usual slip.', at: 0 };
}
function calcCard(o, rec, act, label, k) {
  var u = o.u ? ' ' + o.u : '', F = WS.fmt, head = '<div class="rr" style="color:var(--' + R[topicRealm(o.topic)].cls + ')">' + esc(topicName(o.topic)) + ' · ' + label + '</div><p class="qq">' + esc(o.q) + '</p>';
  if (!rec) {
    var inId = 'cin-' + k;
    return '<div class="quiz calc">' + head + '<div class="cin"><input id="' + inId + '" type="text" inputmode="decimal" autocomplete="off" placeholder="your answer" value="' + esc(calcDraft[inId] || '') + '" aria-label="Your answer' + esc(u) + '"><span class="cu">' + esc(o.u || '') + '</span><button class="btn small" data-act="' + act + '" data-k="' + esc(k) + '">Check</button></div></div>';
  }
  var w = rec.ok ? null : calcWhy(o, rec.v);
  var steps = '<ol class="csteps">' + o.steps.map(function (s, i) { var cls = !w ? '' : w.at === i ? ' class="off"' : w.good != null && i <= w.good ? ' class="ok"' : ''; return '<li' + cls + '>' + esc(s[0]) + ' = <b>' + esc(F(s[1])) + '</b></li>'; }).join('') + '</ol>';
  return '<div class="quiz calc ' + (rec.ok ? 'good' : 'bad') + '">' + head + '<p class="cres">' + (rec.ok ? '✓ Right! ' : '✗ You said ' + esc(F(rec.v)) + '. ') + 'Answer: <b>' + esc(F(o.a)) + esc(u) + '</b></p>' + (w ? '<p class="qwhy cwhy">' + esc(w.why) + '</p>' : '') + steps + (o.tip ? '<p class="qwhy">💡 ' + esc(o.tip) + '</p>' : '') + '</div>';
}
function calcLeft() { var t = todayStr(), a = learn().ca[t] || {}, n = 0; for (var k = 0; k < CALC_N; k++) if (!a[k]) n++; return n; }
function answerCalc(k) {
  var t = todayStr(), L = learn(), list = calcToday(t), o = list[k]; if (!o) return;
  var a = L.ca[t] || (L.ca[t] = {}); if (a[k]) return;
  var inId = 'cin-' + k, el = document.getElementById(inId), v = readNum(el ? el.value : calcDraft[inId]);
  if (!isFinite(v)) { toast('Type a number (like 12.5 or 0.47)'); return; }
  var ok = near(v, o.a), m = mult(); a[k] = { v: v, ok: ok }; delete calcDraft[inId];
  var xp = Math.round((ok ? CALC_PAY.xp : CALC_PAY.miss) * m); addXp(xp, topicRealm(o.topic)); if (ok) S.gold += CALC_PAY.g;
  addTopic(o.topic, ok ? TXP.right : TXP.miss); if (!ok) revAdd('c:' + o.id);
  L.n = L.n || {}; L.n.calc = (L.n.calc || 0) + 1; if (ok) L.n.calcOk = (L.n.calcOk || 0) + 1;
  studyRow({ tab: 'Calculations', topic: o.topic, q: o.q, you: WS.fmt(v) + ' ' + (o.u || ''), right: WS.fmt(o.a) + ' ' + (o.u || ''), res: ok ? 'Right' : 'Wrong', sc: ok ? 1 : 0, why: ok ? '' : calcWhy(o, v).why + ' Steps: ' + o.steps.map(function (s, i) { return (i + 1) + ') ' + s[0] + ' = ' + WS.fmt(s[1]); }).join('  ') });
  persist(); render(); toast(ok ? 'Correct! +' + xp + ' XP · +' + CALC_PAY.g + ' G' : 'Not this time. The steps show where it slipped. +' + xp + ' XP for trying; it comes back for review tomorrow.');
}
/* Profound */
function deepById(id) { for (var i = 0; i < WS.deep.length; i++) if (WS.deep[i][0] === id) return WS.deep[i]; return null; }
function deepToday(t) { t = t || todayStr(); var out = []; for (var k = 0; k < DEEP_N; k++) out.push(WS.deep[cyclePick(WS.deep.length, dayNo(t) * DEEP_N + k, 'deep-cycle-')]); return out.filter(Boolean); }
function deepLeft() { var t = todayStr(), a = learn().pa[t] || {}; return deepToday(t).filter(function (d) { var x = a[d[0]]; return !x || !x.r; }).length; }
function sentences(s) { return (String(s).trim().match(/[^.!?]+[.!?]+(\s|$)/g) || []).length + (/[^.!?\s]\s*$/.test(String(s).trim()) ? 1 : 0); }
var RATE = { g: ['Got it', 1, 'Right'], p: ['Partly', 0.5, 'Partly'], m: ['Missed', 0, 'Missed'] };
function deepCard(d, rec, key, label, review) {
  var head = '<div class="rr" style="color:var(--' + R[topicRealm(d[1])].cls + ')">' + esc(topicName(d[1])) + ' · ' + label + '</div><p class="qq">' + esc(d[2]) + '</p>';
  if (!rec || !rec.t) {
    var dk = key, txt = deepDraft[dk] || '';
    return '<div class="quiz deep">' + head + '<textarea class="dta" id="dta-' + esc(dk) + '" data-dk="' + esc(dk) + '" rows="5" maxlength="2000" placeholder="Write what you think first. Why does it happen? When would you use it? How would you explain it to a student?">' + esc(txt) + '</textarea>' +
      '<div class="drow"><span class="sub dcount" id="dct-' + esc(dk) + '">' + deepCount(txt) + '</span><button class="btn small" data-act="' + (review ? 'rev-deep' : 'deep-lock') + '" data-k="' + esc(key) + '">Lock in &amp; reveal</button></div><p class="sub dnote">🔒 The explanation unlocks after you write. 3+ sentences earns the full reward' + (review ? '' : ', right or wrong') + '.</p></div>';
  }
  var rate = rec.r ? '<span class="stamp s dstamp r-' + rec.r + '">' + RATE[rec.r][0] + '</span>' : '<div class="drate"><span class="sub">How close were you?</span>' + ['g', 'p', 'm'].map(function (r) { return '<button class="btn small ghost" data-act="' + (review ? 'rev-rate' : 'deep-rate') + '" data-k="' + esc(key) + '" data-r="' + r + '">' + RATE[r][0] + '</button>'; }).join('') + '</div>';
  return '<div class="quiz deep">' + head + '<div class="dmine"><b>Your answer</b><p>' + esc(rec.t).replace(/\n/g, '<br>') + '</p></div><details class="dex"' + (rec.r ? '' : ' open') + '><summary>The explanation</summary><p>' + esc(d[3]) + '</p></details>' + rate + '</div>';
}
function deepCount(t) { var w = (String(t).trim().match(/\S+/g) || []).length, s = sentences(t); return w + ' word' + (w === 1 ? '' : 's') + ' · ' + s + ' sentence' + (s === 1 ? '' : 's'); }
function lockDeep(id) {
  var t = todayStr(), L = learn(), d = deepById(id); if (!d || deepToday(t).indexOf(d) < 0) return;
  var a = L.pa[t] || (L.pa[t] = {}); if (a[id] && a[id].t) return;
  var txt = String(deepDraft[id] || '').trim(); if (txt.length < 40) { toast('Write a little more first (at least a couple of sentences).'); return; }
  var full = sentences(txt) >= 3 || txt.length >= 160, xp = Math.round((full ? DEEP_PAY.xp : DEEP_PAY.low) * mult());
  a[id] = { t: txt.slice(0, 2000), r: '', at: Date.now() }; delete deepDraft[id]; saveDrafts();
  addXp(xp, topicRealm(d[1])); if (full) S.gold += DEEP_PAY.g; addTopic(d[1], TXP.deep);
  L.n = L.n || {}; L.n.deep = (L.n.deep || 0) + 1;
  persist(); render(); toast('Thought locked in! +' + xp + ' XP' + (full ? ' · +' + DEEP_PAY.g + ' G' : ' (write 3+ sentences for the full reward)') + '. Now read the explanation.');
}
function rateDeep(id, r) {
  var t = todayStr(), L = learn(), d = deepById(id), a = (L.pa[t] || {})[id]; if (!d || !a || !a.t || a.r || !RATE[r]) return;
  a.r = r; if (r !== 'g') revAdd('p:' + id);
  studyRow({ tab: 'Profound', topic: d[1], q: d[2], you: a.t, right: '', res: RATE[r][2], sc: RATE[r][1], why: d[3] });
  persist(); render(); toast(r === 'g' ? 'Nice! Honest rating logged.' : 'Logged. It comes back for review tomorrow, so it sticks.');
}
/* review answers */
function revRec(key) { return (learn().ra[todayStr()] || {})[key]; }
function revSet(key, rec) { var L = learn(), t = todayStr(); (L.ra[t] || (L.ra[t] = {}))[key] = rec; }
function revStage(key) { var it = learn().rev.filter(function (x) { return x.id === key; })[0]; return it ? 'review ' + ((it.s || 0) + 1) + ' of 4' : 'review'; }
function revPayOut(topic, ok) { var xp = Math.round((ok ? REV_PAY.xp : REV_PAY.miss) * mult()); addXp(xp, topicRealm(topic)); if (ok) S.gold += REV_PAY.g; addTopic(topic, ok ? TXP.rev : TXP.miss); return xp; }
function revMsg(res, xp) { return res === 'beaten' ? '🏆 Beaten for good! It won’t come back. +' + xp + ' XP' : res === 'next' ? 'Remembered! It comes back later to make sure. +' + xp + ' XP' : 'Not yet. It comes back tomorrow. +' + xp + ' XP'; }
function answerRevQuiz(key, j) {
  if (revRec(key)) return; var i = +key.slice(2), q = QUIZ[i]; if (!q) return;
  var ok = j === q[3], tp = quizTopic(i); revSet(key, { j: j, ok: ok }); var res = revResult(key, ok), xp = revPayOut(tp, ok);
  studyRow({ tab: 'Daily (review)', topic: tp, q: q[1], you: q[2][j], right: q[2][q[3]], res: ok ? 'Right' : 'Wrong', sc: ok ? 1 : 0, why: ok ? '' : q[4] });
  persist(); render(); toast(revMsg(res, xp));
}
function answerRevCalc(key) {
  if (revRec(key)) return; var gi = calcIdx(key.slice(2)); if (gi < 0) return;
  var o = calcMake(gi, 'rev-' + todayStr() + '-' + key), inId = 'cin-' + key, el = document.getElementById(inId), v = readNum(el ? el.value : calcDraft[inId]);
  if (!isFinite(v)) { toast('Type a number (like 12.5 or 0.47)'); return; }
  var ok = near(v, o.a); revSet(key, { v: v, ok: ok }); delete calcDraft[inId]; var res = revResult(key, ok), xp = revPayOut(o.topic, ok);
  studyRow({ tab: 'Calculations (review)', topic: o.topic, q: o.q, you: WS.fmt(v) + ' ' + (o.u || ''), right: WS.fmt(o.a) + ' ' + (o.u || ''), res: ok ? 'Right' : 'Wrong', sc: ok ? 1 : 0, why: ok ? '' : calcWhy(o, v).why });
  persist(); render(); toast(revMsg(res, xp));
}
function lockRevDeep(key) {
  var rec = revRec(key); if (rec && rec.t) return; var d = deepById(key.slice(2)); if (!d) return;
  var txt = String(deepDraft[key] || '').trim(); if (txt.length < 40) { toast('Write a little more first (at least a couple of sentences).'); return; }
  revSet(key, { t: txt.slice(0, 2000), r: '' }); delete deepDraft[key]; saveDrafts(); persist(); render();
}
function rateRevDeep(key, r) {
  var rec = revRec(key), d = deepById(key.slice(2)); if (!rec || !rec.t || rec.r || !d || !RATE[r]) return;
  rec.r = r; var ok = r === 'g', res = revResult(key, ok), xp = revPayOut(d[1], ok);
  studyRow({ tab: 'Profound (review)', topic: d[1], q: d[2], you: rec.t, right: '', res: RATE[r][2], sc: RATE[r][1], why: d[3] });
  persist(); render(); toast(revMsg(res, xp));
}
function revCards(kind) {
  var keys = revToday(kind); if (!keys.length) return '';
  return '<div class="revbox"><h3>🔁 Review: ' + keys.length + ' to beat</h3><p class="sub">Things you missed before. Remember them 4 times (after 1, 3, 7 and 21 days) and they are beaten for good.</p>' + keys.map(function (key) {
    var rec = revRec(key);
    if (kind === 'd') { var i = +key.slice(2), q = QUIZ[i]; return quizCard(q, i, rec ? rec.j : null, 'rev-quiz', key, topicName(quizTopic(i)) + ' · ' + revStage(key)); }
    if (kind === 'c') { var o = calcMake(calcIdx(key.slice(2)), 'rev-' + todayStr() + '-' + key); return calcCard(o, rec, 'rev-calc', revStage(key) + ' · new numbers', key); }
    return deepCard(deepById(key.slice(2)), rec, key, revStage(key), true);
  }).join('') + '</div>';
}
function quizCard(q, i, ans, act, key, label) {
  return '<div class="quiz"><div class="rr" style="color:var(--' + R[q[0]].cls + ')">' + esc(label) + '</div><p class="qq">' + esc(q[1]) + '</p><div class="qopts">' + q[2].map(function (o, j) {
    var cls = ans == null ? '' : j === q[3] ? ' right' : j === ans ? ' wrong' : '';
    return '<button class="btn ghost small qopt' + cls + '" data-act="' + act + '" data-i="' + esc(key) + '" data-j="' + j + '"' + (ans != null ? ' disabled' : '') + '>' + esc(o) + '</button>';
  }).join('') + '</div>' + (ans != null ? '<p class="qwhy">' + (ans === q[3] ? '✓ ' : '✗ ') + esc(q[4]) + '</p>' : '') + '</div>';
}
/* the three tabs */
function studyBody() { // the Daily tab (kept under its old name)
  var st = studyToday();
  var done = st.q.filter(function (i) { return st.a[i] != null; }).length;
  return revCards('d') + '<p class="sub">Ten bite-size questions a day (' + done + '/' + st.q.length + ' done). Right answers pay class XP. Scrolls 1-3 pay full, 4-10 are bonus scrolls at half pay. Misses come back for review.' + (st.right ? ' Scrolls solved so far: ' + st.right + '.' : '') + '</p>' + st.q.map(function (i, n) {
    return quizCard(QUIZ[i], i, st.a[i], 'quiz', i, R[QUIZ[i][0]].klass + ' · ' + topicName(quizTopic(i)) + ' · scroll ' + (n + 1) + (n >= STUDY_FULL ? ' · bonus' : ''));
  }).join('');
}
function calcBody() {
  var t = todayStr(), a = learn().ca[t] || {}, list = calcToday(t), n = list.filter(function (o, k) { return a[k]; }).length;
  return revCards('c') + '<p class="sub">Five problems a day with fresh numbers, so you can’t just remember the answer (' + n + '/' + CALC_N + ' done). Type a number; units are already shown. Right pays +' + CALC_PAY.xp + ' XP and ' + CALC_PAY.g + ' G. Wrong shows the steps and where yours went off.</p>' +
    list.map(function (o, k) { return calcCard(o, a[k], 'calc', 'problem ' + (k + 1), k); }).join('');
}
function deepBody() {
  var t = todayStr(), a = learn().pa[t] || {};
  return teachCard() + revCards('p') + '<p class="sub">Two big "why" questions a day. Think, write your answer, then the explanation unlocks. Rate yourself honestly: nobody checks it but you.</p>' +
    deepToday(t).map(function (d, k) { return deepCard(d, a[d[0]], d[0], 'Profound ' + (k + 1), false); }).join('');
}
/* teach-back: once a week, teach one Profound answer out loud */
function teachCard() {
  var L = learn(), t = todayStr(), w = mondayOf(t), tb = L.tb && L.tb.w === w ? L.tb : null, tip = WS.teach[dayNo(w) % Math.max(1, WS.teach.length)] || '';
  if (tb && tb.d) { var dd = deepById(tb.id); return '<div class="teach done"><b>🎙️ Teach-back done this week</b><p class="sub">You taught: ' + esc(dd ? dd[2] : 'a Profound answer') + '</p></div>'; }
  var mine = []; Object.keys(L.pa).sort().reverse().forEach(function (d) { if (d >= addDays(t, -14)) Object.keys(L.pa[d]).forEach(function (id) { if (L.pa[d][id].t && mine.indexOf(id) < 0 && deepById(id)) mine.push(id); }); });
  if (!mine.length) return '<div class="teach"><b>🎙️ Teach-back of the week</b><p class="sub">Answer a Profound question below, then teach it out loud once this week for +' + TEACH_PAY.xp + ' XP, ' + TEACH_PAY.g + ' G and ' + TEACH_PAY.gems + ' 💎. Great public speaking practice.</p></div>';
  return '<div class="teach"><b>🎙️ Teach-back of the week</b><p class="sub">Pick one of your answers and teach it out loud for 2-3 minutes. ' + esc(tip) + '</p><div class="drow"><select id="tbPick" aria-label="Which answer to teach">' + mine.map(function (id) { var d = deepById(id); return '<option value="' + esc(id) + '">' + esc(d[2].length > 70 ? d[2].slice(0, 68) + '…' : d[2]) + '</option>'; }).join('') + '</select><button class="btn small' + (teachArm ? ' arm' : '') + '" data-act="teach">' + (teachArm ? 'Tap again: I taught it' : 'I taught it') + '</button></div></div>';
}
function teachDone() {
  if (!teachArm) { teachArm = true; render(); setTimeout(function () { if (teachArm) { teachArm = false; if (tab === 'study') render(); } }, 5000); return; }
  teachArm = false; var L = learn(), t = todayStr(), w = mondayOf(t); if (L.tb && L.tb.w === w && L.tb.d) return;
  var sel = document.getElementById('tbPick'), id = sel ? sel.value : '', d = deepById(id); if (!d) return;
  L.tb = { w: w, id: id, d: t }; var xp = Math.round(TEACH_PAY.xp * mult()); addXp(xp, 'K'); S.gold += TEACH_PAY.g; S.gems = (S.gems || 0) + TEACH_PAY.gems; addTopic('speak', TXP.teach); addTopic(d[1], TXP.teach);
  studyRow({ tab: 'Teach-back', topic: d[1], q: d[2], you: 'Taught it out loud', right: '', res: 'Done', sc: '', why: '' });
  log('Taught a Profound answer out loud'); persist(); render(); toast('🎙️ Teacher mode! +' + xp + ' XP · +' + TEACH_PAY.g + ' G · +' + TEACH_PAY.gems + ' 💎', true); beep(2);
}
function topicPanel() {
  var L = learn(), keys = Object.keys(WS.TOPICS);
  keys.sort(function (a, b) { return (L.tx[b] || 0) - (L.tx[a] || 0); });
  return '<details class="topics"><summary>📚 Topic levels' + (L.beaten ? ' · ' + L.beaten + ' reviews beaten' : '') + '</summary><div class="tgrid">' + keys.map(function (k) {
    var x = topicLv(L.tx[k]); return '<div class="tlv"><b>' + esc(topicName(k)) + '</b><small>Lv ' + x.lv + ' · ' + topicTitle(x.lv) + '</small><span class="bar"><i style="width:' + Math.round(x.cur / x.need * 100) + '%"></i></span></div>';
  }).join('') + '</div><p class="sub" style="font-size:12px">Every answer grows its topic. Ranks: Seeker, Disciple (Lv 1), Scribe (3), Teacher (6), Sage (10). Your full history is in the Study Log tab of your sheet.</p></details>';
}
function studyDue() { return studyLeft() + calcLeft() + deepLeft() + revDue(); }
function viewStudy() {
  var dots = { d: studyLeft() + revToday('d').filter(function (k) { return !revRec(k); }).length, c: calcLeft() + revToday('c').filter(function (k) { return !revRec(k); }).length, p: deepLeft() + revToday('p').filter(function (k) { var r = revRec(k); return !r || !r.r; }).length };
  var seg = '<div class="seg stabs" role="tablist" aria-label="Study sections">' + [['d', 'Daily'], ['c', 'Calculations'], ['p', 'Profound']].map(function (x) { return '<button class="btn small' + (studyTab === x[0] ? '' : ' ghost') + '" role="tab" aria-selected="' + (studyTab === x[0]) + '" data-act="studytab" data-t="' + x[0] + '">' + x[1] + (dots[x[0]] ? '<i class="rdot">' + dots[x[0]] + '</i>' : '') + '</button>'; }).join('') + '</div>';
  var waiting = learn().out.length, sheet = S.home && S.home.os && S.home.os.sheet && S.home.os.sheet.url;
  var foot = '<p class="sub" style="font-size:12px">' + (sheet ? (waiting ? waiting + ' answer' + (waiting === 1 ? '' : 's') + ' waiting to go to your Study Log.' : '✓ All answers are in the Study Log tab of your sheet.') : 'Link your sheet (Life › Sheet Link) to keep every answer in a Study Log tab.') + '</p>';
  return '<section class="panel"><div class="sec-head"><h2>Study</h2><span class="sub">' + revDue() + ' review' + (revDue() === 1 ? '' : 's') + ' due · ' + (learn().beaten || 0) + ' beaten</span></div>' + seg + topicPanel() + '</section>' +
    '<section class="panel">' + (studyTab === 'c' ? calcBody() : studyTab === 'p' ? deepBody() : studyBody()) + foot + '</section>';
}
function answerQuiz(i, j) {
  var st = studyToday(); if (st.q.indexOf(i) < 0 || st.a[i] != null) return;
  var q = QUIZ[i], ok = j === q[3], tp = quizTopic(i); st.a[i] = j;
  var pay = studyPay(st, i);
  if (ok) { st.right++; addXp(pay.xp, q[0]); S.gold += pay.g; } else { addXp(pay.miss, q[0]); revAdd('q:' + i); }
  addTopic(tp, ok ? TXP.right : TXP.miss);
  studyRow({ tab: 'Daily', topic: tp, q: q[1], you: q[2][j], right: q[2][q[3]], res: ok ? 'Right' : 'Wrong', sc: ok ? 1 : 0, why: ok ? '' : q[4] });
  try { bookYear(todayStr()).quiz = (bookYear(todayStr()).quiz || 0) + (ok ? 1 : 0); } catch (e) {}
  persist(); render(); toast(ok ? 'Correct! +' + pay.xp + ' ' + R[q[0]].klass + ' XP · +' + pay.g + ' G' : 'Not quite, but now you know. +' + pay.miss + ' XP for trying. It comes back for review tomorrow.');
}

/* update 55: Bezalel's Bench, the KiCad board ladder (Exodus 31:1-5). Update 61 (Wave): it grew into Obsession, the same
   step-by-step ladder for many skills (WS.tracks: KiCad, AI YouTube channel, health, guitar, ...). One rung at a time in each
   track; tick the steps, then finish the rung. Saved in S.bench (st = ticked steps, done = finished rungs, tr = the open track);
   rung ids are unique across tracks, so old KiCad progress stays exactly where it was. */
function bench() { if (!S.bench || typeof S.bench !== 'object') S.bench = {}; if (!S.bench.st) S.bench.st = {}; if (!S.bench.done) S.bench.done = {}; return S.bench; }
function obTracks() { return WS.tracks || [{ id: 'kicad', name: 'KiCad & PCB', realm: 'C', topic: 'pcb', blurb: '', rungs: WS.ladder }]; }
function obTrack(id) { var T = obTracks(); for (var i = 0; i < T.length; i++) if (T[i].id === id) return T[i]; return T[0]; }
function obCur() { return obTrack(bench().tr); }
function obRung(t) { var B = bench(); for (var i = 0; i < t.rungs.length; i++) if (!B.done[t.rungs[i][0]]) return i; return t.rungs.length; }
function benchRung() { return obRung(obTrack('kicad')); }
function obRw(t, i) { var r = t.rungs[i]; return r[4] || { xp: 120 + 60 * i, g: 150 + 80 * i, gems: 2 + i }; } // later rungs pay more
function obFind(id) { var T = obTracks(); for (var a = 0; a < T.length; a++) for (var i = 0; i < T[a].rungs.length; i++) if (T[a].rungs[i][0] === id) return { t: T[a], i: i, r: T[a].rungs[i] }; return null; }
function obTotals() { var T = obTracks(), done = 0, all = 0; T.forEach(function (t) { all += t.rungs.length; done += obRung(t); }); return { done: done, all: all }; }
function viewBench() {
  var B = bench(), t = obCur(), cur = obRung(t), L = t.rungs;
  var chips = obTracks().map(function (o) { var n = obRung(o), on = o.id === t.id, busy = Object.keys(B.st).some(function (k) { var f = obFind(k.split(':')[0]); return f && f.t.id === o.id && !B.done[f.r[0]]; });
    return '<button class="obchip' + (on ? ' on' : '') + (n >= o.rungs.length ? ' full' : '') + '" data-act="obtrack" data-id="' + o.id + '" aria-pressed="' + on + '">' + classIcon(o.realm) + '<b>' + esc(o.name) + '</b><small>' + n + ' / ' + o.rungs.length + (busy ? ' · in progress' : '') + '</small></button>'; }).join('');
  var rungs = L.map(function (r, i) {
    var rw = obRw(t, i), pay = '+' + rw.xp + ' XP · ' + rw.g + ' G · ' + rw.gems + ' 💎';
    if (B.done[r[0]]) return '<div class="rung done"><div class="rr">Rung ' + (i + 1) + '</div><b>' + esc(r[1]) + '</b><span class="stamp s">DONE · ' + esc(shortDate(B.done[r[0]])) + '</span></div>';
    if (i > cur) return '<div class="rung locked"><div class="rr">Rung ' + (i + 1) + '</div><b>🔒 ' + esc(r[1]) + '</b><small>' + esc(r[2]) + '</small></div>';
    var ticks = r[3].map(function (s, j) { var on = !!B.st[r[0] + ':' + j]; return '<button class="bstep' + (on ? ' on' : '') + '" data-act="bstep" data-r="' + r[0] + '" data-j="' + j + '" aria-pressed="' + on + '"><span class="bx">' + (on ? '✓' : '') + '</span>' + esc(s) + '</button>'; }).join('');
    var all = r[3].every(function (s, j) { return B.st[r[0] + ':' + j]; }), arm = benchArm === r[0];
    return '<div class="rung now"><div class="rr">Rung ' + (i + 1) + ' · now climbing</div><b>' + esc(r[1]) + '</b><p class="sub">' + esc(r[2]) + '</p><div class="bsteps">' + ticks + '</div><p class="sub" style="font-size:12px">Reward: ' + pay + '</p><button class="btn' + (arm ? ' arm' : '') + '" data-act="bdone" data-r="' + r[0] + '"' + (all ? '' : ' disabled') + '>' + (all ? (arm ? 'Tap again: it’s done' : 'Finish this rung') : 'Tick every step first') + '</button></div>';
  }).join('');
  var tot = obTotals();
  return '<section class="panel"><div class="sec-head"><h2>Obsession</h2><span class="sub">' + tot.done + ' / ' + tot.all + ' rungs climbed</span></div><p class="sub">“Whatever you do, work at it with all your heart, as working for the Lord” (Colossians 3:23). Pick a skill and go deep, one real step at a time. Every track keeps its own place.</p>' +
    '<div class="obchips">' + chips + '</div></section>' +
    '<section class="panel"><div class="sec-head"><h2>' + esc(t.name) + '</h2><span class="sub">' + cur + ' / ' + L.length + ' rungs</span></div><p class="sub">' + esc(t.blurb || '') + '</p><div class="ladder">' + rungs + '</div></section>';
}
function obPick(id) { var B = bench(); if (obTrack(id).id !== id) return; B.tr = id; benchArm = null; persist(); render(); }
function benchStep(id, j) { var B = bench(), f = obFind(id), k = id + ':' + j; if (!f || obRung(f.t) !== f.i) return; if (B.st[k]) delete B.st[k]; else B.st[k] = todayStr(); persist(); render(); }
function benchDone(id) {
  var B = bench(), f = obFind(id); if (!f || obRung(f.t) !== f.i) return; var t = f.t, i = f.i, r = f.r;
  if (!r[3].every(function (s, j) { return B.st[id + ':' + j]; })) return;
  if (benchArm !== id) { benchArm = id; render(); setTimeout(function () { if (benchArm === id) { benchArm = null; if (tab === 'bench') render(); } }, 5000); return; }
  benchArm = null; undoSnap = JSON.stringify(S); B.done[id] = todayStr();
  var rw = obRw(t, i); addXp(rw.xp, t.realm || 'C'); S.gold += rw.g; S.gems = (S.gems || 0) + rw.gems; addTopic(t.topic || 'make', TXP.rung);
  log('Obsession · ' + t.name + ', rung ' + (i + 1) + ': ' + r[1]); addProof(t.name + ': ' + r[1]);
  studyRow({ tab: 'Obsession', topic: t.topic || 'make', q: t.name + ' · rung ' + (i + 1) + ': ' + r[1], you: 'Done', right: '', res: 'Done', sc: '', why: r[2] });
  persist(); render(); toast('🔥 ' + t.name + ' rung ' + (i + 1) + ' done: ' + r[1] + '! +' + rw.xp + ' XP · +' + rw.g + ' G · +' + rw.gems + ' 💎', true); beep(3);
}

/* update 23: Flee! (2 Timothy 2:22). When an urge hits, don't fight it alone in the moment: leave.
   Start a 10-minute flee quest with a real-world action; holding out pays XP and Gold. Slips cost nothing. */
var FLEE_MIN = 10;
var FLEE_ACTS = ['Walk outside for 10 minutes. Leave the phone at home or in your pocket.', 'Splash cold water on your face, then drink a full glass.', '20 push-ups, then 20 squats.', 'Pray out loud: name the urge, and hand it to God.',
  'Text a friend anything, even a meme.', 'Tidy one corner of your room until the timer ends.', 'Put on one worship song and sing it.', 'Step outside and play with a pet, or just look at the sky.', 'Go somewhere with people, like the living room.'];
var FLEE_KINDS = [['scroll', 'Doomscrolling'], ['game', 'Gaming too long'], ['other', 'Another urge']];
function fleeBody() {
  var u = S.urge, wins = S.fleeWins || 0;
  if (!u) return '<h2>Flee!</h2><p>“Flee youthful passions... along with those who call on the Lord” (2 Timothy 2:22). When an urge hits, you don’t have to win an argument with it. Just leave for 10 minutes. What’s pulling at you?</p><div class="row">' +
    FLEE_KINDS.map(function (k) { return '<button class="btn small" data-act="flee" data-k="' + k[0] + '">' + esc(k[1]) + '</button>'; }).join('') + '</div><p class="sub" style="font-size:12px">Times you stood firm: ' + wins + '</p>';
  var left = Math.max(0, Math.ceil((u.t + FLEE_MIN * 60000 - Date.now()) / 1000));
  return '<h2>Flee! ' + (left ? '<span id="fleeLeft">' + fmtMS(left) + '</span>' : 'Done') + '</h2><p><b>Your move:</b> ' + esc(FLEE_ACTS[u.a % FLEE_ACTS.length]) + '</p>' +
    '<div class="row"><button class="btn" data-act="flee-win"' + (left ? ' disabled' : '') + '>I stood firm' + (left ? ' (when the timer ends)' : '') + '</button><button class="btn ghost small" data-act="flee-swap">Different move</button><button class="btn ghost small" data-act="flee-slip">I slipped</button></div>';
}
function fmtMS(s) { return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }

/* update 23: Pressure Valve. A 10-second daily check-in: how full is the tank? Let small things out before they pile up. */
var VALVE = ['Empty and calm', 'A little pressure', 'Getting full', 'Close to the top', 'About to blow'];
function valveDone() { return S.valve && S.valve.d === todayStr(); }
function valveBody() {
  var v = valveDone() ? S.valve : null, hist = (S.valveLog || []).slice(-7);
  var advice = v && v.l >= 3 ? '<p class="qwhy">That’s a lot to carry. Let some out today, while it’s small: tell one person one honest sentence about how you feel, go for a walk, or write it to God. “Be angry and do not sin; do not let the sun go down on your anger” (Ephesians 4:26). If you ever want to talk to someone, you can call the 1323 mental health line in Thailand, or visit your university’s counseling service.</p>' : v ? '<p class="qwhy">Nice. Naming it early keeps it small.</p>' : '';
  return '<h2>Pressure Valve</h2><p>How full is your tank right now?</p><div class="row">' + VALVE.map(function (n, i) { return '<button class="btn small' + (v && v.l === i ? '' : ' ghost') + '" data-act="valve" data-l="' + i + '">' + (i + 1) + ' · ' + esc(n) + '</button>'; }).join('') + '</div>' +
    '<div class="forge-new"><input type="text" id="valveNote" maxlength="120" placeholder="One small thing that’s bugging me (stays in your save only)" value="' + esc(v && v.n || '') + '"><button class="btn ghost small" data-act="valve-note">Let it out</button></div>' + advice +
    (hist.length ? '<p class="sub" style="font-size:12px">Last days: ' + hist.map(function (h) { return shortDate(h.d) + ' ' + (h.l + 1); }).join(' · ') + '</p>' : '');
}
/* update 58: Ebenezer Stones. Wave: "I remember I could write what I'm proud of today... but don't let it get to my head."
   Samuel set up a stone and called it Ebenezer, "Hitherto hath the LORD helped us" (1 Samuel 7:12). Write what went well,
   be glad about it, then give the thanks back to God. The first stone each day gives a little Faith XP. Stays in the save only. */
var HUMBLE = [
  ['1 Samuel 7:12', 'Hitherto hath the LORD helped us.'],
  ['Psalm 115:1', 'Not unto us, O LORD, not unto us, but unto thy name give glory, for thy mercy, and for thy truth’s sake.'],
  ['Proverbs 27:2', 'Let another man praise thee, and not thine own mouth; a stranger, and not thine own lips.'],
  ['1 Corinthians 4:7', 'What hast thou that thou didst not receive? now if thou didst receive it, why dost thou glory, as if thou hadst not received it?'],
  ['James 4:10', 'Humble yourselves in the sight of the Lord, and he shall lift you up.'],
  ['Philippians 2:3', 'Let nothing be done through strife or vainglory; but in lowliness of mind let each esteem other better than themselves.'],
  ['Micah 6:8', 'What doth the LORD require of thee, but to do justly, and to love mercy, and to walk humbly with thy God?'],
  ['Colossians 3:17', 'And whatsoever ye do in word or deed, do all in the name of the Lord Jesus, giving thanks to God and the Father by him.'],
  ['Matthew 5:16', 'Let your light so shine before men, that they may see your good works, and glorify your Father which is in heaven.'],
  ['John 3:30', 'He must increase, but I must decrease.'],
  ['1 Peter 5:5', 'God resisteth the proud, and giveth grace to the humble.'],
  ['Ecclesiastes 3:22', 'Wherefore I perceive that there is nothing better, than that a man should rejoice in his own works; for that is his portion.']
];
var STONE_XP = 5, stoneArm = null;
function humbleFor(d) { return HUMBLE[Math.floor(daySeed(d, 'humble-') * HUMBLE.length)]; }
function stoneToday() { var t = todayStr(); return (S.stones || []).filter(function (x) { return x.d === t; }); }
function stonePanel() {
  var t = todayStr(), today = stoneToday(), v = humbleFor(t), all = S.stones || [];
  var past = all.slice().reverse().slice(0, 12).map(function (x) {
    return '<div class="stone"><span class="st-ic">' + stoneSvg() + '</span><div><div class="t">' + esc(x.t) + '</div>' + (x.g ? '<div class="st-g">Thank You, Lord, for ' + esc(x.g) + '</div>' : '') +
      '<div class="meta">' + esc(shortDate(x.d)) + (x.d === t ? ' · today' : '') + '</div></div><button class="btn ghost small" data-act="stone-del" data-id="' + esc(x.id) + '" aria-label="Remove this stone">' + (stoneArm === x.id ? 'Tap again' : '×') + '</button></div>';
  }).join('');
  return '<section class="panel stones"><div class="sec-head"><h2>Ebenezer Stones</h2><span class="sub">' + all.length + ' stone' + (all.length === 1 ? '' : 's') + ' laid</span></div>' +
    '<p class="sub" style="font-size:13px;margin:6px 0 10px">What went well today, or what are you glad you did? It is good to feel good about it. Then give the thanks back: Samuel set up a stone and said “Hitherto hath the LORD helped us” (1 Samuel 7:12).</p>' +
    '<div class="stone-new"><textarea id="stoneTxt" maxlength="240" rows="2" placeholder="Today I…"></textarea>' +
    '<input type="text" id="stoneThanks" maxlength="80" placeholder="Thank You, Lord, for… (the strength, the people, the chance)">' +
    '<button class="btn" data-act="stone-add">Lay the stone' + (today.length ? '' : ' · +' + Math.round(STONE_XP * mult()) + ' Faith XP') + '</button></div>' +
    '<div class="verse humble"><div class="vref">' + esc(v[0]) + ' (KJV)</div><p class="vtxt">' + esc(v[1]) + '</p></div>' +
    (past ? '<div class="stone-pile">' + past + '</div>' : '') + '</section>';
}
var STONE_ROWS = ['................', '................', '.....oooooo.....', '...ooHHhhhhoo...', '..oHHhhhhhhhho..', '.oHhhhhhhhhhhdo.', '.oHhhhhXhhhhhdo.', 'oHhhhhXXXhhhhhdo', 'ohhhhhhXhhhhhddo', 'ohhhhhhXhhhhdddo', 'ohhhhhhhhhhddddo', '.odhhhhhhhdddddo', '.oddddddddddddo.', '..oooooooooooo..', '................', '................'];
function stoneSvg() { if (gemOn()) return gemSvg('i:stone', GEM.icon.stone, 'ico'); return pixSvg('stone', STONE_ROWS, { o: '#0b0d14', H: '#d8d2c4', h: '#aaa294', d: '#7a7466', X: '#f2c14e' }, 'ico'); }
function stoneAct(act, b) {
  if (act === 'stone-add') {
    var tx = $('#stoneTxt'), th = $('#stoneThanks'), txt = tx ? tx.value.trim().slice(0, 240) : '', g = th ? th.value.trim().replace(/^for\s+/i, '').slice(0, 80) : '';
    if (txt.length < 3) { toast('Write a few words first: what went well today?'); return; }
    var first = !stoneToday().length, v = humbleFor(todayStr()); tx.value = ''; if (th) th.value = '';
    S.stones.push({ id: 'st' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), d: todayStr(), t: txt, g: g });
    if (S.stones.length > 400) S.stones = S.stones.slice(-400);
    var xp = Math.round(STONE_XP * mult()); if (first) addXp(xp, 'F');
    persist(); render(); beep(2);
    showText('STONE LAID', (first ? '+' + xp + ' Faith XP. ' : '') + 'Be glad about it! And remember who helped: “' + v[1] + '” (' + v[0] + ')');
  } else if (act === 'stone-del') {
    var id = b.getAttribute('data-id');
    if (stoneArm !== id) { stoneArm = id; render(); return; }
    stoneArm = null; S.stones = S.stones.filter(function (x) { return x.id !== id; }); persist(); render();
  }
}
var addqOpen = false;
function viewBounties() {
  var bs = ensureBounty(), set = bountySet(bs.p), night = isNight();
  var cards = set.map(function (q) {
    var done = bs.done.indexOf(q.id) >= 0;
    return '<div class="q r-' + R[q.realm].cls + (done ? ' done' : '') + '" style="--rc:var(--' + R[q.realm].cls + ')"><div class="q-top"><span class="chip realm">' + classIcon(q.realm) + R[q.realm].klass + ' · ' + R[q.realm].name + '</span><span class="chip t-e">Bounty</span><span class="mins">' + q.mins + ' min</span></div>' +
      '<p class="q-text">' + esc(q.text) + '</p><div class="q-foot"><span class="xp">+' + Math.round(12 * mult()) + ' XP · +25 G · +2 silver · +10% speed 1h</span><div class="acts">' + (done ? '<span class="stamp">DONE</span>' : '<button class="btn goldbtn" data-act="bounty" data-id="' + q.id + '">' + goldSvg() + 'Claim</button>') + '</div></div></div>';
  }).join('');
  var realmOpts = Object.keys(R).map(function (k) { return '<option value="' + k + '">' + R[k].klass + ' · ' + R[k].name + '</option>'; }).join('');
  var mine = S.custom.filter(function (c) { return !c.done; });
  var mineList = mine.length ? '<div class="list" style="margin-top:10px">' + mine.map(function (c) { return '<div class="item"><div><div class="t">' + esc(c.text) + '</div><div class="meta"><span class="chip realm r-' + R[c.realm].cls + '" style="--rc:var(--' + R[c.realm].cls + ')">' + R[c.realm].klass + '</span><span class="chip t-' + c.tier + '">' + TIER[c.tier][0] + '</span><span>' + (c.due ? 'Due ' + shortDate(c.due) + ' · shows up on your board from 2 days before' : 'In the daily rotation') + '</span></div></div><button class="btn ghost small" data-act="cdel" data-id="' + esc(c.id) + '" aria-label="Remove ' + esc(c.text) + '">Remove</button></div>'; }).join('') + '</div>' : '';
  return '<section class="panel"><div class="sec-head"><h2>Manna Bounties</h2><span class="sub btimer" id="bountyTimer">' + (night ? 'Paused until 7:00 AM' : 'New bounties in ' + fmtHMS(bountyLeft())) + '</span></div>' +
    '<p class="sub" style="color:var(--muted);font-size:13px;margin-top:6px">Fresh every 5 hours, like manna. The clock only runs from 7 AM to midnight. Bounties pay Gold, Refiner’s Silver for weapon upgrades, and +10% idle speed. They don’t count toward clearing the day.</p></section>' +
    '<div class="quests">' + cards + '</div>' +
    '<section class="panel"><div class="sec-head"><h2>Your quests</h2><button class="btn ghost small addq" data-act="addq" aria-expanded="' + addqOpen + '" aria-controls="addq" aria-label="Add a quest">＋</button></div>' +
    '<form class="form" id="addq" data-form="add" style="margin-top:10px"' + (addqOpen ? '' : ' hidden') + '>' +
    '<label for="f-title">Quest<input id="f-title" type="text" maxlength="140" required placeholder="What needs doing?"></label>' +
    '<div class="grid"><label for="f-realm">Class<select id="f-realm">' + realmOpts + '</select></label>' +
    '<label for="f-tier">Size<select id="f-tier"><option value="e">Easy · 10 XP</option><option value="m" selected>Medium · 25 XP</option><option value="h">Hard · 50 XP</option><option value="x">Epic · 100 XP</option></select></label>' +
    '<label for="f-due">Due date (optional)<input id="f-due" type="date"></label></div>' +
    '<div><button class="btn" type="submit">Add to my rotation</button></div></form>' +
    (mineList || '<p class="empty" style="margin-top:8px">Tap ＋ to add your own quest to the daily rotation. Give it a due date and it is guaranteed on your board before then.</p>') + '</section>';
}

/* ---------- music: a tiny live chiptune sequencer ---------- */
var MUS = { gain: null, timer: null, step: 0, next: 0, track: 'calm' };
var TRACKS = {
  calm: { bpm: 78, chords: [[62, 66, 69], [57, 61, 64], [59, 62, 66], [55, 59, 62]], scale: [62, 64, 66, 69, 71, 74, 76, 78] },
  battle: { bpm: 140, chords: [[64, 67, 71], [60, 64, 67], [62, 66, 69], [59, 63, 66]], scale: [64, 67, 69, 71, 74, 76, 79, 81] }
};
function mf(m) { return 440 * Math.pow(2, (m - 69) / 12); }
function mNote(a, f, t0, dur, type, vol) {
  var o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0);
  g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(MUS.gain); o.start(t0); o.stop(t0 + dur + 0.05);
}
function mNoise(a, t0, dur, vol, hp) {
  var n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  var src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); src.buffer = buf; f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(MUS.gain); src.start(t0);
}
/* update 39: background music picker. 'Original' is the chiptune above (calm theme, battle theme in fights).
   The others are original worship-style pieces written here (familiar worship chord loops and feels, but
   their own melodies, since the site is public). 16-bar cycle: 8 bars soft verse, 8 bars fuller chorus. */
var BGM = [['original', 'Original'], ['altar', 'Altar Call'], ['sunrise', 'Sunrise Song'], ['faithful', 'Faithful Again'], ['throne', 'Throne Room']];
var DEG = { I: [0, 4, 7], ii: [2, 5, 9], iii: [4, 7, 11], IV: [5, 9, 12], V: [7, 11, 14], vi: [9, 12, 16] };
TRACKS.altar = { w: 'ballad', bpm: 66, root: 52, prog: ['I', 'V', 'vi', 'IV'] };    // E, slow piano ballad
TRACKS.sunrise = { w: 'sway', bpm: 72, root: 55, prog: ['IV', 'I', 'V', 'vi'] };    // G, gentle 3+3+2 sway
TRACKS.faithful = { w: 'drive', bpm: 84, root: 47, prog: ['vi', 'IV', 'I', 'V'] };  // B, steady build
TRACKS.throne = { w: 'anthem', bpm: 70, root: 57, prog: ['I', 'IV', 'vi', 'V'] };   // A, big pads and swells
function bgmKey() { var k = S && S.bgm; return TRACKS[k] && TRACKS[k].w ? k : 'original'; }
function mPad(a, ch, t0, dur, vol) {
  var f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1100; f.connect(MUS.gain);
  ch.forEach(function (m) { [-4, 4].forEach(function (dt) { var o = a.createOscillator(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(mf(m), t0); o.detune.value = dt; g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + dur * 0.35); g.gain.linearRampToValueAtTime(0.0001, t0 + dur); o.connect(g); g.connect(f); o.start(t0); o.stop(t0 + dur + 0.05); }); });
}
function mKick(a, t0, v) { var o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(110, t0); o.frequency.exponentialRampToValueAtTime(38, t0 + 0.14); g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2); o.connect(g); g.connect(MUS.gain); o.start(t0); o.stop(t0 + 0.25); }
function mTom(a, t0, f, v) { var o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * 0.6, t0 + 0.25); g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3); o.connect(g); g.connect(MUS.gain); o.start(t0); o.stop(t0 + 0.35); }
function mSwell(a, t0, dur, v) { var n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(i / n, 2); var s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = buf; f.type = 'highpass'; f.frequency.value = 5000; g.gain.value = v; s.connect(f); f.connect(g); g.connect(MUS.gain); s.start(t0); }
function mPiano(a, m, t0, dur, vol) { mNote(a, mf(m), t0, dur, 'triangle', vol); mNote(a, mf(m + 12), t0, dur * 0.5, 'sine', vol * 0.25); }
/* melody: 4-bar phrases in the major pentatonic, chord tones on the downbeat, mostly stepwise; phrase A, A, B, A' */
function melNote(T, key, bar, pos, chord) {
  var ph = Math.floor(bar / 4) % 4, kind = ph === 2 ? 'B' : 'A', rng = seeded('mel' + key + kind + (bar % 4)), pent = [0, 2, 4, 7, 9, 12, 14, 16], rhythm = [[0, 2, 4, 6], [0, 3, 4, 6], [0, 2, 3, 4], [0, 4, 6], [0, 2, 6]][Math.floor(rng() * 5)];
  if ((bar % 4) === 3) rhythm = [0, 4]; // breathe at the end of each phrase
  var at = rhythm.indexOf(pos); if (at < 0) return null;
  var notes = [], cur = chord[Math.floor(rng() * 3)] % 12; if (ph === 3 && bar % 4 === 3) cur = 0;
  for (var i = 0; i < rhythm.length; i++) { if (i) { var idx = pent.indexOf(cur); if (idx < 0) idx = 2; idx = Math.max(0, Math.min(pent.length - 1, idx + [-1, 1, 1, -1, 2, -2][Math.floor(rng() * 6)])); cur = pent[idx]; } notes.push(cur); }
  var next = rhythm[at + 1] == null ? 8 : rhythm[at + 1];
  return { m: T.root + 12 + notes[at], len: next - pos };
}
function worshipStep(a, st, t0) {
  var key = MUS.track, T = TRACKS[key], e8 = 60 / T.bpm / 2, bar = Math.floor(st / 8), pos = st % 8, chorus = bar % 16 >= 8, ch = DEG[T.prog[bar % 4]].map(function (x) { return T.root + x; });
  var bass = T.root - 12 + (DEG[T.prog[bar % 4]][0] % 12), last = bar % 16 === 7 || bar % 16 === 15;
  if (pos === 0) { mPad(a, ch.map(function (m) { return m + 12; }), t0, e8 * 8.5, chorus ? 0.014 : 0.009); mNote(a, mf(bass), t0, e8 * 7.5, 'triangle', chorus ? 0.09 : 0.06); }
  if (T.w === 'ballad') {
    var arp = [0, 1, 2, 1, 3, 2, 1, 2], tone12 = arp[pos] === 3 ? ch[0] + 12 : ch[arp[pos]];
    mPiano(a, tone12 + 12, t0, e8 * 2.2, 0.028);
    if (chorus && pos === 0) mKick(a, t0, 0.12); if (chorus && pos === 4) mNoise(a, t0, 0.18, 0.03, 1800);
  } else if (T.w === 'sway') {
    if (pos === 0 || pos === 3 || pos === 6) ch.forEach(function (m) { mPiano(a, m + 12, t0, e8 * 2.6, 0.016); });
    if (pos === 0 || pos === 3 || pos === 6) mNote(a, mf(bass + 12), t0, e8 * 2, 'triangle', 0.04);
    if (chorus) { if (pos === 0) mKick(a, t0, 0.13); if (pos === 4) mNoise(a, t0, 0.12, 0.035, 2200); if (pos % 2 === 1) mNoise(a, t0, 0.03, 0.012, 8000); }
  } else if (T.w === 'drive') {
    mNote(a, mf((pos % 2 ? ch[2] : ch[0]) + 12), t0, e8 * 0.6, 'square', 0.012); // muted eighth-note guitar
    if (pos % 2 === 0) mNote(a, mf(bass), t0, e8 * 0.9, 'triangle', 0.05);
    if (chorus || bar % 16 >= 4) { if (pos % 2 === 0) mKick(a, t0, chorus ? 0.14 : 0.08); mNoise(a, t0, 0.03, 0.014, 8000); }
    if (chorus && (pos === 2 || pos === 6)) mNoise(a, t0, 0.15, 0.04, 1800);
  } else { // anthem
    if (pos === 0 || pos === 4) ch.forEach(function (m) { mPiano(a, m + 12, t0, e8 * 4, 0.014); });
    if (chorus && pos === 0) mKick(a, t0, 0.15);
    if (last && pos >= 4) mTom(a, t0, [0, 0, 0, 0, 160, 140, 120, 100][pos], 0.1);
    if (last && pos === 0) mSwell(a, t0, e8 * 8, 0.05);
  }
  if (chorus || T.w === 'ballad' && bar % 16 >= 4) { var mn = melNote(T, key, bar, pos, DEG[T.prog[bar % 4]]); if (mn) { mNote(a, mf(mn.m + 12), t0, e8 * mn.len * 0.95, 'triangle', 0.04); mNote(a, mf(mn.m + 12), t0, e8 * mn.len * 0.9, 'sine', 0.02); } }
}
function wantTrack() { if (bgmKey() !== 'original') return bgmKey(); return tab === 'boss' || (S && S.idle && (S.idle.elite || isWB()) && !(S.knight && S.knight.down)) ? 'battle' : 'calm'; }
function musicStep(a, st, t0) {
  if (TRACKS[MUS.track].w) return worshipStep(a, st, t0);
  var T = TRACKS[MUS.track], e8 = 60 / T.bpm / 2, bar = Math.floor(st / 8), pos = st % 8, ch = T.chords[bar % 4], rng = seeded('mus' + MUS.track + (bar % 16));
  if (MUS.track === 'calm') {
    if (pos === 0) { mNote(a, mf(ch[0] - 24), t0, e8 * 7, 'triangle', 0.09); ch.forEach(function (n) { mNote(a, mf(n), t0, e8 * 8, 'sine', 0.018); }); }
    if (pos === 4) mNote(a, mf(ch[0] - 12), t0, e8 * 3, 'triangle', 0.06);
    mNote(a, mf(ch[pos % 3] + 12), t0, e8 * 0.9, 'square', 0.012);
    if (pos % 2 === 0) { for (var k = 0; k < pos; k++) rng(); if (rng() < 0.45) mNote(a, mf(T.scale[Math.floor(rng() * T.scale.length)] + 12), t0, e8 * 1.8, 'triangle', 0.035); }
  } else {
    mNote(a, mf(ch[0] - 24), t0, e8 * 0.8, 'sawtooth', 0.04);
    mNoise(a, t0, 0.03, 0.03, 7000);
    if (pos % 4 === 0) { var o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(150, t0); o.frequency.exponentialRampToValueAtTime(40, t0 + 0.12); g.gain.setValueAtTime(0.18, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.15); o.connect(g); g.connect(MUS.gain); o.start(t0); o.stop(t0 + 0.2); }
    if (pos % 4 === 2) mNoise(a, t0, 0.1, 0.07, 1500);
    for (var k2 = 0; k2 < pos; k2++) rng();
    if (rng() < 0.6) mNote(a, mf(T.scale[Math.floor(rng() * T.scale.length)]), t0, e8 * 0.9, 'square', 0.025);
  }
}
function musicStart() {
  if (MUS.timer || !S || !S.musicOn || document.hidden) return;
  var a = audio(); if (!a) return;
  if (!MUS.gain) { MUS.gain = a.createGain(); MUS.gain.connect(a.destination); }
  MUS.gain.gain.value = (S.vol ? S.vol.music : 0.35) * 0.9;
  MUS.next = a.currentTime + 0.1; MUS.track = wantTrack();
  MUS.timer = setInterval(function () {
    var T = TRACKS[MUS.track];
    while (MUS.next < a.currentTime + 0.25) {
      if (MUS.step % 32 === 0) MUS.track = wantTrack();
      try { musicStep(a, MUS.step, MUS.next); } catch (e) {}
      MUS.next += 60 / TRACKS[MUS.track].bpm / 2; MUS.step++;
    }
  }, 60);
}
function musicStop() { if (MUS.timer) { clearInterval(MUS.timer); MUS.timer = null; } }
function setMusicVol() { if (MUS.gain && S.vol) MUS.gain.gain.value = S.vol.music * 0.9; }
document.addEventListener('pointerdown', function () { if (S && S.musicOn && !MUS.timer) musicStart(); });
document.addEventListener('visibilitychange', function () { if (document.hidden) musicStop(); else if (S && S.musicOn && actx) musicStart(); });

/* ---------- rendering ---------- */
var tab = 'today';
function route() { var h = (location.hash || '').replace('#', ''); if (h === 'armor') { h = 'relics'; armTab = 'a'; } tab = ['camp', 'quests', 'today', 'boss', 'backlog', 'brave', 'urgent', 'bench', 'journey', 'relics', 'shop', 'games', 'stats', 'settings', 'study', 'pray', 'valve', 'scroll', 'mail', 'store', 'fame'].indexOf(h) >= 0 ? h : 'camp'; if (h === 'flee') { tab = 'pray'; prayTab = 'flee'; try { history.replaceState(null, '', '#pray'); } catch (e) {} } }
function relicMini(i) {
  var id = S.equip[i], r = id && RBY[id];
  if (r && isComplete(id)) return '<button class="rs filled ' + r.rarity + '" data-act="slot" data-i="' + i + '" title="' + esc(r.name + ': ' + r.fx.map(effShort).join(' · ')) + '" aria-label="Relic slot ' + (i + 1) + ': ' + esc(r.name) + '">' + relicIcon(r, 'ico') + '</button>';
  return '<button class="rs" data-act="slot" data-i="' + i + '" title="Empty relic slot" aria-label="Equip relic slot ' + (i + 1) + '"><span class="plus">+</span></button>';
}
function slotHtml(i) {
  var id = S.equip[i], r = id && RBY[id];
  if (r && isComplete(id)) return '<button class="slot filled ' + r.rarity + '" data-act="slot" data-i="' + i + '" aria-label="Slot ' + (i + 1) + ': ' + esc(r.name) + '">' + relicIcon(r, 'ico') + '<span class="sn">' + esc(r.name) + '</span><span class="sb">' + esc(r.fx.map(effShort).join(' · ')) + '</span></button>';
  return '<button class="slot" data-act="slot" data-i="' + i + '" aria-label="Equip slot ' + (i + 1) + '"><span class="sn">Empty slot</span><span class="sb">Tap to equip a relic</span></button>';
}
function renderHud() {
  // update 50: the top bar. Tap your face for Status and Settings.
  var li = levelInfo(S.xp), pct = Math.round(li.into / li.need * 100), k = knightInit(), KM = kmax(), hpc = Math.round(k.hp / KM * 100);
  $('#hud').innerHTML = '<a class="tb-prof" href="#stats" aria-label="Profile: level ' + li.level + '. Open Status and Settings."><span class="tb-face">' + profFace() + '</span><span class="tb-lv">' + li.level + '</span></a>' +
    '<div class="tb-mid"><div class="tb-name"><b>Wave</b><small>' + esc(titleFor(li.level)) + '</small></div>' +
    '<div class="tb-bar xp" role="progressbar" aria-valuemin="0" aria-valuemax="' + li.need + '" aria-valuenow="' + li.into + '" aria-label="XP to next level"><i style="width:' + pct + '%"></i><span>XP ' + li.into + '/' + li.need + '</span></div>' +
    '<div class="tb-bar hp' + (hpc < 35 ? ' low' : '') + '" role="progressbar" aria-valuemin="0" aria-valuemax="' + KM + '" aria-valuenow="' + Math.round(k.hp) + '" aria-label="Knight HP"><i id="hudHpBar" style="width:' + hpc + '%"></i><span id="hudHp">' + (k.down ? 'FALLEN · do the Revival quest' : 'HP ' + Math.round(k.hp) + '/' + KM + (k.camp ? ' 🏕️' : '')) + '</span></div></div>' +
    '<div class="tb-cur"><span class="cs' + (S.streak ? ' hot' : '') + '" title="Day streak">' + icon('flame') + S.streak + '</span><span class="cs" title="Gems: from Hard quests, Raid wins and rare chests. They pay for skill upgrades.">' + icon('gem') + (S.gems || 0) + '</span><a class="cs silver" href="#relics" title="Refiner’s Silver: upgrades weapons and armor">' + silverIcon() + ((S.idle && S.idle.silver) || 0) + '</a><span class="cs gold" title="Gold">' + goldSvg() + '<span id="hudGold">' + S.gold + ' G</span></span></div>';
  var cur = navOf(tab);
  $('#tabs').innerHTML = NAV.map(function (n) { var d = navDot(n[0]); return '<a href="#' + n[0] + '"' + (cur === n[0] ? ' aria-current="page"' : '') + '>' + icon(n[1]) + '<span>' + n[2] + '</span>' + (d ? '<i class="rdot">' + (typeof d === 'number' && d > 0 ? d : '') + '</i>' : '') + '</a>'; }).join('');
}
function microHtml(q, day, P) {
  var micro = MICRO[q.id]; if (!micro) return '';
  var ms = day.micro[q.id] || [false, false, false];
  return '<div class="micro">' + micro.map(function (m, i) {
    var done = ms[i], ready = !done && ms.slice(0, i).every(Boolean);
    return '<div class="mstep' + (done ? ' done' : '') + '"><span class="mt">Step ' + (i + 1) + ': ' + esc(m.t) + '</span><span class="mp">+' + Math.round(P.xp * m.f) + ' XP · +' + Math.round(P.gold * m.f) + ' G</span>' +
      (done ? '<span class="stamp s">HIT</span>' : '<button class="btn small" data-act="mstep" data-id="' + esc(q.id) + '" data-s="' + i + '"' + (ready ? '' : ' disabled') + '>Done</button>') + '</div>';
  }).join('') + '</div>';
}
var verseShown = false;
function verseHtml(swordNow) {
  var v = verseFor(todayStr()), n = S.scrip.last === todayStr() ? S.scrip.n : (S.scrip.last === addDays(todayStr(), -1) ? S.scrip.n : 0);
  return '<div class="verse"><div class="vref">' + esc(v[0]) + ' (KJV)</div><p class="vtxt" id="vtxt"' + (verseShown ? '' : ' hidden') + '>' + esc(v[1]) + '</p>' +
    '<button class="btn ghost small" data-act="verse" aria-expanded="' + verseShown + '" aria-controls="vtxt">' + (verseShown ? 'Hide verse' : 'Reveal verse') + '</button>' +
    '<p class="vnote">Try it from memory first, then reveal to check. The verse changes every 3 days. Scripture streak: ' + n + ' day' + (n === 1 ? '' : 's') + '.</p>' +
    (swordNow ? '<p class="sword">Day 3 in a row: Sword of the Spirit! +50% XP and Gold, plus a critical holy strike on the boss.</p>' : '<p class="vnote">Every 3rd day in a row pays +50% XP and Gold and strikes the boss with a critical Holy Light.</p>') + '</div>';
}
function questCard(q, i, day) {
  var done = day.done.indexOf(q.id) >= 0, P = payout(q), rc = R[q.realm].cls, skipped = day.skipped.indexOf(q.id) >= 0;
  var micro = MICRO[q.id], ms = day.micro[q.id] || [], remF = 1;
  if (micro) { remF = 0; micro.forEach(function (m, k) { if (!ms[k]) remF += m.f; }); }
  var gold = Math.round(P.gold * remF), xp = Math.round(P.xp * remF);
  var dyn = q.id === 'chain' || q.id === 'forge' || q.id === 'comeback';
  var free = 1 + buffs().rerolls, rerollable = !SPECIAL[q.id] && !dyn && !done && !(micro && ms.some(Boolean));
  var rl = day.rerolls >= free ? 'Reroll (-' + REROLL_COST + ' G)' : 'Reroll (free)';
  var swordNow = q.id === 'scripture' && !done && scripNext(todayStr()) % 3 === 0;
  if (swordNow) { gold = Math.round(gold * 1.5); xp = Math.round(xp * 1.5); }
  var canSkip = S.skips > 0 && !done && !dyn && !SPECIAL[q.id] && !micro;
  var extra = '';
  if (HELPS[q.id]) extra += '<p class="q-help">Helps: ' + esc(HELPS[q.id]) + '</p>';
  if (q.id === 'workout') { var bsn = bodyStreak(todayStr()); extra += '<p class="q-help">Body streak: ' + bsn + ' day' + (bsn === 1 ? '' : 's') + ' · Your record: ' + (S.bestBody || 0) + (bsn >= (S.bestBody || 0) && bsn > 0 && !done ? ' · Clear it to set a new record!' : '') + '</p>'; }
  if (ANCHOR_IDS.indexOf(q.id) >= 0) {
    var ai = anchorInfo(q.id), fl = ai.flames;
    extra += '<p class="q-help flame' + (fl ? ' lit' : '') + '">' + (fl ? '🔥'.repeat(fl) + ' ' : '') + 'Anchor streak: ' + ai.n + ' day' + (ai.n === 1 ? '' : 's') +
      (fl ? ' · +' + 5 * fl + ' G flame bonus' : ai.prior > 0 ? ' · ' + (7 - ai.prior % 7) + ' more for a flame' : '') + '</p>';
    if (ai.yMiss) extra += '<p class="q-help" style="color:var(--bad);font-weight:600">🛡️ Missed yesterday. Never miss twice: clear it today and the streak lives.</p>';
  }
  if (q.id === 'gate' && !done) extra += '<details class="q-help"><summary style="cursor:pointer">Add your own gate quest</summary><div class="forge-new"><input type="text" id="gateNew" maxlength="80" placeholder="e.g. water the plants" aria-label="Your own gate quest">' +
    '<select id="gateCls" aria-label="Class">' + Object.keys(R).map(function (k) { return '<option value="' + k + '">' + R[k].klass + '</option>'; }).join('') + '</select><button class="btn ghost small" data-act="gate-add">Add</button></div>' +
    ((S.gateMine || []).length ? '<p class="sub" style="font-size:12px;margin-top:6px">Yours: ' + S.gateMine.map(function (g, gi) { return esc(g.t) + ' <button class="btn ghost small" data-act="gate-del" data-i="' + gi + '" aria-label="Remove ' + esc(g.t) + '">×</button>'; }).join(' · ') + '</p>' : '') + '</details>';
  if (q.id === 'ledger') extra += '<p class="q-help"><a href="' + SHEET_URL + '" target="_blank" rel="noopener">Open your Life Report sheet ↗</a></p>';
  if (q.due && !done) extra += '<p class="q-help" style="color:var(--bad)">' + (q.due < todayStr() ? 'Overdue since ' : 'Due ') + esc(shortDate(q.due)) + '</p>';
  var tag = q.id === 'chain' ? 'Chain' : q.id === 'forge' ? 'Forge' : q.id === 'comeback' ? 'Comeback' : TIER[q.tier][0];
  return '<article class="q r-' + rc + (done ? ' done' : '') + '" data-qid="' + esc(q.id) + '">' +
    '<div class="q-top"><span class="chip realm" title="' + R[q.realm].name + '">' + classIcon(q.realm) + R[q.realm].klass + ' · ' + R[q.realm].name + '</span>' + (q.days ? '<span class="chip wk">' + (q.days.length > 1 ? 'Weekend' : DAYS[q.days[0]]) + ' only</span>' : '') + '<span class="chip t-' + q.tier + (q.tier === 'g' ? ' goofy' : '') + '">' + tag + '</span>' + (q.hz ? '<span class="chip hz" title="A brand-new skill or mindset">✨ New Horizon</span>' : '') + (q.ev ? (function () { var E = EVENTS.filter(function (e) { return e.id === q.ev; })[0]; return E ? '<span class="chip evc" title="Holiday event quest">' + evIcon(E) + esc(E.name) + '</span>' : ''; })() : '') + (q.ugly ? '<span class="chip ugly">Ugly OK · +25 G</span>' : '') + '<span class="mins">' + q.mins + ' min</span></div>' +
    '<p class="q-text">' + esc(q.text) + '</p>' + (q.why ? '<p class="q-why">' + esc(q.why) + '</p>' : '') + extra +
    (micro && !done ? microHtml(q, day, P) : '') + (q.id === 'scripture' && !done ? verseHtml(swordNow) : '') +
    '<div class="q-foot"><span class="xp">+' + xp + ' XP</span>' +
    (done ? '<span class="stamp">' + (skipped ? 'SKIPPED' : 'CLEARED') + '</span>' : '<div class="acts">' +
      (canSkip ? '<button class="btn ghost small" data-act="skip" data-id="' + esc(q.id) + '">Skip token (' + S.skips + ')</button>' : '') +
      (rerollable ? '<button class="btn ghost small" data-act="reroll" data-i="' + i + '"' + (day.rerolls >= free && S.gold < REROLL_COST ? ' disabled' : '') + '>' + rl + '</button>' : '') +
      (q.mins >= 5 && !micro ? '<button class="btn ghost small fo-start" data-act="foc" data-id="' + esc(q.id) + '" aria-label="Start a focus timer for this quest">▶ Start</button>' : '') +
      '<button class="btn goldbtn" data-act="claim" data-id="' + esc(q.id) + '" aria-label="One shot: claim for ' + gold + ' gold and ' + xp + ' XP">' + goldSvg() + '+' + gold + ' G</button></div>') +
    '</div></article>';
}
function viewToday() {
  var t = todayStr(), day = ensureDay(t), n = day.board.length, dn = day.done.length;
  var segs = '';
  for (var i = 0; i < n; i++) segs += '<span class="' + (i < dn ? 'on' : (i === (day.need || 4) - 1 ? 'gate' : '')) + '"></span>';
  var gh = isGolden() ? ' Golden Hour is live: every claim is a critical hit on the boss.' : '';
  var need = day.need || 4, ready = (dn >= need ? 'Day cleared! Every extra quest upgrades tonight’s loot chest.' : (need - dn) + ' more quest' + (need - dn === 1 ? '' : 's') + ' to clear the day. Miss it and the raid boss hits back.') + gh;
  var banner = S.chests.length ? '<section class="panel banner"><div class="sec-head"><h2>Loot ready · ' + S.chests.length + '</h2><span class="sub">Open the daily chest last, after your final quest, so it is as good as it can be.</span></div>' + chestGrid() + '</section>' : '';
  var ch = S.chain, chLocked = '';
  if (ch && ch.unlockOn > t) {
    var cd = CHAINS[ch.idx % CHAINS.length];
    chLocked = '<section class="panel"><div class="sec-head"><h2>Quest chain</h2><span class="sub">' + esc(cd.name) + ': day ' + (ch.step + 1) + ' of 3 unlocks tomorrow</span></div></section>';
  }
  var db = S.debrief, debrief = '';
  if (db && !db.reason) {
    var lost = ['that day’s chest' + (db.n > 1 ? ' (×' + db.n + ' days)' : '')];
    if (db.streak > 0) lost.push('your ' + db.streak + '-day streak');
    if (db.boss) lost.push(db.boss);
    debrief = '<section class="panel debrief"><div class="sec-head"><h2>Debrief · ' + esc(shortDate(db.d)) + '</h2><span class="sub">No blame, just data</span></div>' +
      '<p class="lost">What you missed: ' + esc(lost.join(', ')) + (db.shielded ? '. A shield saved your streak.' : '.') + '</p>' +
      '<p class="sub" style="color:var(--muted);font-size:13px;margin-top:6px">What broke? One tap, and you get a 2-minute comeback quest.</p>' +
      '<div class="row" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">' + REASONS.map(function (r) { return '<button class="btn ghost small" data-act="debrief" data-r="' + r[0] + '">' + esc(r[1]) + '</button>'; }).join('') + '</div></section>';
  }
  var wcNow = weekClears(t), ghost = S.bestWeek || 0;
  var ghostLine = '<p class="ghost">This week: <b>' + wcNow + '</b> clear' + (wcNow === 1 ? '' : 's') + ' · Ghost of your best week: <b>' + ghost + '</b>' + (ghost && wcNow >= ghost ? ' · <span class="beat">' + (wcNow > ghost ? 'Ghost beaten!' : 'Tied. One more clear beats it.') + '</span>' : ghost ? ' · ' + (ghost - wcNow + 1) + ' more to beat it' : '') + '</p>';
  var fg = S.forge, forgePanel = '';
  var rungs = ''; for (var ri = 0; ri < 6; ri++) rungs += '<span class="' + (fg.proj && ri < fg.rung ? 'on' : '') + '"></span>';
  if (!fg.proj) {
    forgePanel = '<section class="panel forge"><div class="sec-head"><h2>Prototype Forge</h2><span class="sub">' + fg.done + ' project' + (fg.done === 1 ? '' : 's') + ' forged</span></div>' +
      '<p class="sub" style="color:var(--muted);font-size:13px;margin-top:6px">Pick the next idea sitting in your Ideas tab. The Forge turns it into 6 tiny daily rungs, from one sentence to a v0.2 someone has seen. Ugly is allowed.</p>' +
      '<div class="forge-new"><input type="text" id="forgeName" maxlength="80" placeholder="e.g. posture-alert gadget, physics TikTok series" aria-label="Next forge project"><button class="btn" data-act="forge-new">Light the forge</button></div></section>';
  } else if (fg.unlockOn > t || day.done.indexOf('forge') >= 0) {
    forgePanel = '<section class="panel forge"><div class="sec-head"><h2>Prototype Forge</h2><span class="sub">Rung ' + (fg.rung + 1) + ' of 6 unlocks tomorrow</span></div><p class="fp">' + esc(fg.proj) + '</p><div class="meter" aria-hidden="true">' + rungs + '</div></section>';
  }
  var sabP = isSabbath(t) ? '<section class="panel sabbath"><div class="sec-head"><h2>🕊️ Sabbath</h2><span class="sub">A day of rest · 4 quests clear it</span></div><p class="sub">“Remember the Sabbath day, to keep it holy” (Exodus 20:8). Today’s board is rest, worship and time with God. Chains, forge rungs and deadlines wait until Monday. “Come to me, all who labor and are heavy laden, and I will give you rest” (Matthew 11:28).</p></section>' : '';
  return debrief + sabP +
    '<section class="panel"><div class="sec-head"><h2>Today’s quests</h2><span class="sub">' + dn + ' / ' + n + ' cleared · ' + need + ' clears the day</span></div><div class="meter" aria-hidden="true">' + segs + '</div><p class="sub" style="color:var(--muted);font-size:13px;margin-top:8px">' + esc(ready) + '</p>' + ghostLine + mvdHtml(day, t) + '</section>' +
    '<div class="quests">' + day.board.map(function (id, i) { return questCard(questById(id, t), i, day); }).join('') + '</div>' + chLocked + forgePanel + (S.armor && S.armor.trial ? safePanel(trialPanel) : '') +
    '<section class="panel"><details class="rules"><summary>Rules of the board</summary><ul>' +
    '<li>Clear 5 quests to clear the day. Your streak goes up, you earn 25 G and a chest drops. More quests make the chest better.</li>' +
    '<li>Every quest pays XP and Gold. The gold button shows your payout. Gold is separate from XP: you spend Gold, never XP.</li>' +
    '<li>Streak bonus: +5% XP per day, up to ×2.0 at 20 days. A longer streak also improves chest odds.</li>' +
    '<li>Miss a day and you lose that day’s chest. Then a shield saves your streak if you have one; if not, your worn armor takes a dent instead (streak kept, quests of its class polish it away); with neither, the streak resets. If a weekly raid boss is active it also counter-attacks (heals a phase or drains Gold) and hits your Knight.</li>' +
    '<li>A shield keeps the streak alive but not the chest. You earn one every 7-day streak (max 2) or buy one in the shop.</li>' +
    '<li>One free reroll a day. After that each reroll costs ' + REROLL_COST + ' G.</li>' +
    '<li>Quests with steps (big builds and chains) pay out as you tick each step. The Body anchor is one little exercise every day.</li>' +
    '<li>Every quest you claim sends your Knight against the weekly boss. Each realm has its own attack. Claims during Golden Hour (4 to 7 PM), the quest that clears the day, and a Sword of the Spirit scripture day are critical hits.</li>' +
    '<li>Goofy quests are short, silly ones that pay bonus Gold.</li>' +
    '<li>Realms are classes: Paladin (Faith), Brawler (Body), Tech (Mind), Engineer (Craft), Medic (Kindness), Merchant (Treasury). Some missions only spawn on weekends.</li>' +
    '<li>Chains: clear day 1 to unlock day 2 tomorrow, and day 3 drops a guaranteed Rare or better chest.</li>' +
    '<li>Every chest holds ONE prize: Gold, XP, Refiner’s Silver or relic parts, rarely a weapon or relic Blueprint, and very rarely Diamonds (Gems). Bigger chests roll better. Equip up to 3 finished relics for passive perks.</li>' +
    '<li>Prototype Forge: one rung a day turns an idea into a v0.2 someone has seen. Research is capped at 20 minutes, ugly versions earn +25 G, and finishing drops a Rare-or-better chest.</li>' +
    '<li>After a missed day you get a debrief: tap what broke and a 2-minute comeback quest appears.</li>' +
    '<li>Ghost rival: beat your best week of clears for +20 G.</li>' +
    '<li>Idle battle: your Knight fights by himself, 50 enemies a stage (up to 8 hours of fighting while you are away). Idle earns Gold and loot, never XP. Every quest you claim wipes out the current enemy. A mini-boss guards the end of every stage and only your Urgent Quest beats it, and each new stage also needs a high enough level. The weekly raid boss is separate and needs real-life Strikes.</li>' +
    '<li>Enemies hit back: your Knight loses a little HP every minute he fights. Every quest heals 15% (Medic quests 30%). Only a missed day during an active raid can knock him down to 0 HP; then he stops fighting until you finish the Revival quest.</li>' +
    '<li>Your weapon’s class is your battle stance (Paladin: +50% vs elites · Brawler: −25% damage taken · Tech: crits · Engineer: +20% speed · Medic: regen · Merchant: +30% Gold). Wear 3 armor pieces of that class for FULL stance (doubled). Every enemy is weak to one class (+50%, shown in the Bestiary).</li>' +
    '<li>Elites hit twice as hard: ☠️ Poison (Medic counters), 🔥 Fire (Engineer), ⚡ Electric (Tech), 👑 Prideful (only a Paladin hits it fully), 🗝️ Thief (Merchant), 💪 Buffed (5× HP, Brawler hits it double), ✨ Golden (harmless, triple loot). The strip under the battle shows where they wait in this stage.</li>' +
    '<li>Make Camp: your Knight never dies in battle. At 25% HP he camps and rests back to 50% (about 2 hours); quests and potions heal him faster. Only a fully missed day can knock him out.</li>' +
    '<li>Daily login reward: open the board each day for a 7-day calendar of Gold, silver, chests and a shield. Missing a day restarts it at day 1. It never gives XP.</li>' +
    '<li>Every 50 stages a Guardian blocks the road (20× HP, hits twice as hard). Beat it for Gold, a chest and a weapon blueprint. Weapons must be unlocked by blueprint before you can forge them; duplicate blueprints turn into Gold and XP.</li>' +
    '<li>Worlds: Egypt (200 stages), the Wilderness (300), Jericho (400), Babylon (500), Nineveh (600), Rome (700). Each stage is 50 enemies. A World Boss waits at the end: wear it down in battle, then finish it with a real-life Final Strike quest. The weekly raid boss is separate and gives trophies and chests.</li>' +
    '<li>Armor (in the Armory): 180 pieces, 5 slots × 6 classes × 6 rarities, found and forged like weapons. Each piece adds defense plus a small perk for its class. Wear 3 or 5 of one class for a COMBO bonus. Elites drop fragments of the secret Armor of God.</li>' +
    '<li>Weapons and skills live in the Armory. Manna Bounties refresh every 5 waking hours on the Bounties tab.</li></ul></details></section>';
}
function counterText(boss) {
  var c = boss.counter;
  return c.heal ? 'regenerates ' + c.heal + ' phase' + (c.heal > 1 ? 's' : '') + ' (or drains ' + c.drain + ' G if there is nothing to heal)' : 'drains ' + c.drain + ' G';
}
function realmChip(r) { return '<span class="chip realm r-' + R[r].cls + '" style="--rc:var(--' + R[r].cls + ')">' + classIcon(r) + R[r].klass + ' · ' + R[r].name + '</span>'; }
function viewBoss() {
  var b = ensureBoss(), boss = bossOf(b), wk = mondayOf(todayStr()), li = levelInfo(S.xp);
  var left = Math.max(0, Math.round((parse(addDays(wk, 7)) - parse(todayStr())) / 86400000));
  var status = b.status === 'won' ? '<span class="stamp">DEFEATED</span>' : b.status === 'escaped' ? '<span class="chip">Escaped</span>' : '<span class="sub" style="color:var(--muted);font-size:13px">' + left + ' day' + (left === 1 ? '' : 's') + ' left this week</span>';
  var steps = boss.phases.map(function (p, i) {
    var done = b.steps[i], weak = boss.weak.indexOf(p.r) >= 0, idx = p.t.indexOf(':'), head = p.t.slice(0, idx), rest = p.t.slice(idx + 1).trim();
    return '<div class="step' + (done ? ' done' : '') + '"><div class="t"><small>Phase ' + (i + 1) + ' · ' + esc(head) + ' · ' + R[p.r].name + (weak ? ' · weak spot' : '') + '</small>' + esc(rest) + '</div>' +
      (done ? '<span class="stamp">HIT</span>' : '<button class="btn small" data-act="boss" data-s="' + i + '"' + (b.status !== 'active' ? ' disabled' : '') + '>Strike</button>') + '</div>';
  }).join('');
  var idx0 = (weekdayOf(todayStr()) + 6) % 7, dl = Math.max(0, 4 - idx0);
  var early = b.status === 'active' ? (dl > 0 ? 'Defeat it today for +' + (20 * dl) + '% parts in the boss chest. The bonus drops by 20% each day, and is gone from Friday.' : 'The early bonus is gone. Defeat it before Friday next week for extra parts.') : '';
  var tr = RBY[boss.trophy], owned = !!S.trophies[boss.id];
  return '<section class="panel"><div class="sec-head"><h2>Raid boss ' + (BOSSES.indexOf(boss) + 1) + ' of ' + BOSSES.length + '</h2>' + status + '</div>' +
    '<p class="boss-name" style="margin-top:10px">' + esc(boss.name) + '</p><p class="sub" style="color:var(--ink);margin-top:2px;font-weight:600">' + esc(boss.title) + '</p>' +
    '<p class="sub" style="color:var(--muted);margin-top:6px">' + esc(boss.lore) + '</p>' +
    '<div class="chips" style="margin-top:10px"><span class="sub" style="color:var(--muted);font-size:13px;align-self:center">Weak to:</span>' + boss.weak.map(realmChip).join('') + '</div>' +
    (b.alt ? '<p class="sub" style="font-size:13px;margin-top:10px">✨ <b>New Horizon week:</b> this boss can only be beaten by trying new skills.</p>' : '') + '<div class="steps" style="margin-top:12px">' + steps + '</div>' +
    '<p style="color:var(--muted);font-size:13px;margin-top:12px">Each phase pays 20 XP and 15 G. Every quest you claim on the Today tab also chips the boss, and hits its weak realms for 50% more damage. Defeat it for 150 XP, 100 G, 2 Gems and a boss chest. Like every chest it holds one prize; when that prize is relic parts it is a big pile (60 to 90 or more), Rare or better.</p>' +
    '<p style="color:var(--muted);font-size:13px;margin-top:6px">' + esc(early) + '</p>' +
    '<p style="color:var(--bad);font-size:13px;margin-top:6px;font-weight:600">Counter-attack: on any day you do not clear 5 quests, it ' + esc(counterText(boss)) + '.</p>' +
    '<p style="font-size:13px;margin-top:10px"><b>Exclusive drop:</b> ' + esc(tr.name) + ' (' + esc(tr.fx.map(effText).join(', ')) + '). ' + (owned ? 'Already in your Relics tab.' : 'Only dropped by this boss.') + '</p>' +
    '<p style="color:var(--muted);font-size:13px;margin-top:6px">Critical hits (double damage): any claim during Golden Hour (4 to 7 PM), the quest that clears your day, and the Sword of the Spirit scripture bonus.' + (isGolden() ? ' <b style="color:var(--gold)">Golden Hour is live now.</b>' : '') + '</p></section>';
}
function backlogItem(it) {
  var p = backlogPay(it), late = p.late;
  var days = it.due ? Math.round((parse(it.due) - parse(todayStr())) / 86400000) : null;
  var when = it.due ? (late ? '<span class="late-tag">Rescue: ' + Math.abs(days) + ' day' + (Math.abs(days) === 1 ? '' : 's') + ' overdue (+50%)</span>' : '<span>Due ' + shortDate(it.due) + ' · ' + days + ' day' + (days === 1 ? '' : 's') + ' left</span>') : '<span>No deadline</span>';
  return '<div class="item' + (late ? ' late' : '') + '"><div><div class="t">' + esc(it.title) + '</div><div class="meta"><span class="chip realm r-' + R[it.realm].cls + '" style="--rc:var(--' + R[it.realm].cls + ')">' + R[it.realm].name + '</span><span class="chip t-' + it.tier + '">' + TIER[it.tier][0] + '</span><span>+' + p.xp + ' XP · +' + p.gold + ' G</span>' + when + '</div></div>' +
    '<div class="acts"><button class="btn small" data-act="blclaim" data-id="' + esc(it.id) + '">Claim</button><button class="btn ghost small" data-act="bldel" data-id="' + esc(it.id) + '" aria-label="Remove ' + esc(it.title) + '">Remove</button></div></div>';
}
function viewBacklog() {
  var open = S.backlog.filter(function (x) { return !x.done; }).sort(function (a, b) { return (a.due || '9999') < (b.due || '9999') ? -1 : 1; });
  var done = S.backlog.filter(function (x) { return x.done; });
  var realmOpts = Object.keys(R).map(function (k) { return '<option value="' + k + '">' + R[k].name + '</option>'; }).join('');
  return '<section class="panel"><div class="sec-head"><h2>Side quests and rescue missions</h2><span class="sub">Real tasks from your life report. They pay XP and Gold but do not count toward your streak.</span></div>' +
    '<div class="list" style="margin-top:12px">' + (open.length ? open.map(backlogItem).join('') : '<p class="empty">Nothing open. Add something below.</p>') + '</div></section>' +
    '<section class="panel"><div class="sec-head"><h2>Add a quest</h2></div><form class="form" data-form="add" style="margin-top:10px">' +
    '<label for="f-title">Quest<input id="f-title" type="text" maxlength="140" required placeholder="What needs doing?"></label>' +
    '<div class="grid"><label for="f-realm">Realm<select id="f-realm">' + realmOpts + '</select></label>' +
    '<label for="f-tier">Size<select id="f-tier"><option value="e">Easy · 10 XP</option><option value="m" selected>Medium · 25 XP</option><option value="h">Hard · 50 XP</option><option value="x">Epic · 100 XP</option></select></label>' +
    '<label for="f-due">Due date (optional)<input id="f-due" type="text" placeholder="YYYY-MM-DD" pattern="\\d{4}-\\d{2}-\\d{2}"></label>' +
    '<label for="f-dest">Goes to<select id="f-dest"><option value="backlog">Backlog (one time)</option><option value="pool">Daily pool (can be drawn)</option></select></label></div>' +
    '<div><button class="btn" type="submit">Add quest</button></div></form></section>' +
    (done.length ? '<section class="panel"><div class="sec-head"><h2>Completed</h2></div><div class="list" style="margin-top:10px">' + done.slice(-8).reverse().map(function (it) { return '<div class="item"><div class="t" style="color:var(--muted);text-decoration:line-through">' + esc(it.title) + '</div><span class="stamp">DONE</span></div>'; }).join('') + '</div></section>' : '');
}
function relicCard(r) {
  var rr = RAR[r.rarity], have = S.parts[r.id] || 0, done = isComplete(r.id), full = have >= rr.need, started = have > 0 || done, unob = r.rarity === 'unob', gate = RGATE[r.rarity];
  var trophy = r.rarity === 'trophy', showName = started || unob, pct = Math.round(Math.min(have, rr.need) / rr.need * 100);
  var sk = unob ? 'mystical' : r.rarity, sc = S.scrap[sk] || 0, eqd = S.equip.indexOf(r.id) >= 0;
  var cls = 'relic ' + r.rarity + (done ? ' complete' : '') + (!showName ? ' locked' : '');
  var h = '<div class="' + cls + '">' + relicIcon(r, 'ico') + '<div class="rr">' + rr.label + '</div>' + '<div class="rn">' + (showName ? esc(r.name) : '???') + '</div>';
  if (showName) h += '<div class="rf">' + esc(r.flavor) + '</div>';
  if (started || (unob && false)) h += '<div class="rb">' + r.fx.concat(relicResist(r) ? [relicResist(r)] : []).map(function (e) { return '<span>' + esc(effText(e)) + '</span>'; }).join('') + '</div>';
  if (!showName) h += '<div class="rf">' + (trophy ? 'Dropped only by a weekly boss. Defeat it to claim it.' : r.rarity === 'armor' ? 'Dropped by elite enemies in idle battle.' : 'Locked. Find parts in chests.') + '</div>';
  else if (trophy) h += '<div class="pnum">Boss trophy · complete</div>';
  else if (done && gate) h += '<div class="pnum">Owned</div>';
  else h += '<div class="pbar"><i style="width:' + pct + '%"></i></div><div class="pnum">' + Math.min(have, rr.need).toLocaleString() + ' / ' + rr.need.toLocaleString() + ' parts' + (done ? ' · complete' : '') + '</div>';
  if (!done && gate && showName) h += '<div class="pnum bpline' + (hasRbp(r.id) ? ' got' : '') + '">' + bpArt(hasRbp(r.id) ? r : null, 'mini') + 'Blueprint: ' + (hasRbp(r.id) ? 'found ✓' : 'not found yet (rare chest drop)') + '</div>';
  if (!done && full && gate) {
    var why = gateWhy(r.rarity).concat(hasRbp(r.id) ? [] : ['Find its Blueprint']), ok = !why.length && S.gold >= gate.g;
    h += '<button class="btn small chainbtn" data-act="relicbuy" data-id="' + r.id + '"' + (ok ? '' : ' disabled') + '>' + icon('key') + ' Break the chains · ' + gate.g.toLocaleString() + ' G</button>' +
      (why.length ? '<div class="pnum">' + esc(why.join(' · ')) + '</div>' : S.gold < gate.g ? '<div class="pnum">You have ' + S.gold.toLocaleString() + ' G</div>' : '');
  }
  if (showName && !full && !done && !trophy && r.rarity !== 'armor') {
    var can = sc > 0 && (unob || have >= 1);
    h += '<div class="craft-row"><button class="btn ghost small" data-act="craft" data-id="' + r.id + '" data-n="1"' + (can ? '' : ' disabled') + '>Craft +1</button>' +
      '<button class="btn ghost small" data-act="craft" data-id="' + r.id + '" data-n="10"' + (can ? '' : ' disabled') + '>+10</button>' +
      '<button class="btn ghost small" data-act="craft" data-id="' + r.id + '" data-n="max"' + (can ? '' : ' disabled') + '>Max</button></div>' +
      '<div class="pnum">Uses 1 ' + RAR[sk].label + ' Scrap per part (you have ' + sc + ')</div>';
  }
  if (!done && canPin(r)) h += S.relicPin === r.id ? '<div class="pinrow"><span class="chip pinned">📌 Tracked</span><button class="btn ghost small" data-act="relicpin" data-id="">Untrack</button></div>' :
    '<div class="pinrow"><button class="btn ghost small" data-act="relicpin" data-id="' + r.id + '">📌 Track this relic</button></div>';
  if (done) h += eqd ? '<span class="stamp s">EQUIPPED</span>' : '<button class="btn small" data-act="equipnew" data-id="' + r.id + '">Equip</button>';
  return h + '</div>';
}

/* update 51: the Armory "bag". Every item is a small tile, grouped by rarity. Tap a tile to open its card right below. */
var bagSel = { w: null, a: null, r: null }, bagOwn = false;
function bagTile(k, id, ic, o) {
  return '<button class="btile' + (o.own ? '' : ' locked') + (o.eq ? ' eq' : '') + (bagSel[k] === id ? ' sel' : '') + '" style="--wt:' + o.col + '" data-act="bsel" data-k="' + k + '" data-id="' + id + '"' + (o.dot ? ' data-dot="' + o.dot + '"' : '') + ' title="' + esc(o.name) + '" aria-label="' + esc(o.name) + '">' + ic +
    (o.lv ? '<span class="bt-n">+' + o.lv + '</span>' : '') + (o.eq ? '<i class="bt-eq" aria-label="in use">✓</i>' : '') + (o.pct ? '<span class="bt-p"><i style="width:' + o.pct + '%"></i></span>' : '') + (o.dot ? itemDot(o.dot) : '') + (!o.own && !o.pct ? '<span class="bt-lock">' + icon('key') + '</span>' : '') + '</button>';
}
function bagSection(k, title, col, sub, ids, tileFn, cardFn, extra, cls) {
  var tiles = '', sel = bagSel[k] && ids.indexOf(bagSel[k]) >= 0 ? bagSel[k] : null;
  ids.forEach(function (id) { tiles += tileFn(id); });
  return '<section class="panel bag ' + (cls || '') + '" style="--wt:' + col + '"><div class="sec-head"><h2 style="color:' + col + '">' + title + '</h2><span class="sub">' + sub + '</span></div>' + (extra || '') +
    (ids.length ? '<div class="bgrid">' + tiles + '</div>' : '<p class="sub" style="font-size:13px">Nothing here yet.</p>') + (sel ? '<div class="bdetail" id="bdetail">' + cardFn(sel) + '</div>' : '') + '</section>';
}
function bagToggle(k) { return '<button class="chipb' + (bagOwn ? ' on' : '') + '" data-act="bown">' + (bagOwn ? '✓ ' : '') + 'Owned only</button>'; }
function filterBar(act, cur) {
  return '<div class="fbar" role="group" aria-label="Filter by class">' + [['all', 'All']].concat(Object.keys(R).map(function (k) { return [k, R[k].klass]; })).map(function (x) { return '<button class="chipb' + (cur === x[0] ? ' on' : '') + '" data-act="' + act + '" data-v="' + x[0] + '"' + (x[0] !== 'all' ? ' style="--cc:var(--' + R[x[0]].cls + ')"' : '') + '>' + (x[0] !== 'all' ? classIcon(x[0]) : '') + x[1] + '</button>'; }).join('') + '</div>';
}
function armorLife(id) {
  if (isAog(id)) return '';
  var bl = blessOf(id), w = wearOf(id), dents = ''; for (var i = 0; i < WEAR_MAX; i++) dents += '<span class="' + (i < w ? 'on' : '') + '"></span>';
  return (bl ? '<div class="bless">✦ ' + esc(blessName(bl)) + ': ' + esc(effText(bl)) + ' <button class="btn ghost small" data-act="bless-roll" data-id="' + id + '"' + (S.idle.silver < 3 ? ' disabled' : '') + ' aria-label="Reroll blessing for 3 silver">Reroll · 3 silver</button></div>' : '') +
    (w ? '<div class="dents" title="' + w + ' dent' + (w > 1 ? 's' : '') + ': -' + w * 10 + '% stats. Claim ' + R[aCls(id)].name + ' quests to polish.">Dents <span class="dbar">' + dents + '</span> -' + w * 10 + '% · ' + R[aCls(id)].name + ' quests polish it</div>' : '');
}
function viewArmor() {
  var A = ensureArmor(), b = buffs(), km = kmax(), sc = setCounts();
  var head = '<section class="panel"><div class="sec-head"><h2>Armor</h2><span class="sub">5 slots · mix any classes · 3 of one class = combo</span></div>' +
    (S.armorRefund ? '<p class="sub" style="font-size:13px;margin-top:6px;color:var(--gold)">Armory rebuilt: your ' + S.armorRefund.n + ' old pieces were refunded for ' + S.armorRefund.g + ' G and ' + S.armorRefund.x + ' XP.</p>' : '') +
    '<div class="astats"><span>Max HP <b>' + km + '</b></span><span>Damage taken <b>-' + Math.round(Math.min(0.6, b.dmgRed) * 100) + '%</b></span><span>Poison <b>' + Math.round(Math.min(1, b.resPoison) * 100) + '%</b></span><span>Fire <b>' + Math.round(Math.min(1, b.resFire) * 100) + '%</b></span><span>Shock <b>' + Math.round(Math.min(1, b.resFrost) * 100) + '%</b></span><span>Theft <b>' + Math.round(Math.min(1, b.resSteal) * 100) + '%</b></span></div>' +
    '<div class="arows" style="margin-top:10px">' + ASLOTS.map(function (sl) {
      var id = A.eq[sl];
      if (!id || !A.own[id]) return '<div class="aeq empty"><div class="aslot-empty">' + ASLOT_LABEL[sl] + '</div><div class="sub" style="color:var(--muted);font-size:13px">Nothing worn</div></div>';
      return '<div class="aeq">' + armorIcon(id, 'aico big') + '<div><div class="rr" style="color:' + WTIER[aRar(id)].col + '">' + WTIER[aRar(id)].label + ' ' + ASLOT_LABEL[sl] + (A.own[id] > 1 ? ' +' + (A.own[id] - 1) : '') + ' · ' + (isAog(id) ? 'Armor of God' : R[aCls(id)].klass) + '</div><div class="wn">' + esc(aName(id)) + (awakeOf(id) ? ' <span class="awk">AWAKENED</span>' : '') + '</div><div class="sub" style="font-size:12px;color:var(--muted)">' + esc(armorFx(id).slice(0, blessOf(id) ? -1 : undefined).map(effText).join(' · ')) + '</div>' + armorLife(id) + '</div></div>';
    }).join('') + '</div></section>';
  var slotBar = '<div class="fbar" role="group" aria-label="Filter by slot">' + ASLOTS.map(function (sl) { return '<button class="chipb' + (aSlotF === sl ? ' on' : '') + '" data-act="asf" data-v="' + sl + '">' + ASLOT_LABEL[sl] + '</button>'; }).join('') + '</div>';
  var cardFor = function (id) {
    var own = A.own[id] || 0, r = aRar(id), t = WTIER[r], acts = '', known = hasABp(id);
    if (own) {
      acts += A.eq[aSlot(id)] === id ? '<span class="stamp s">WORN</span>' : '<button class="btn small" data-act="aequip" data-id="' + id + '">Wear</button>';
      if (own < 10 && !isAog(id)) { var c = wupCost(own), g = Math.round(c.g * 0.6); acts += '<button class="btn ghost small" data-act="aup" data-id="' + id + '"' + (S.gold < g || S.idle.silver < c.s ? ' disabled' : '') + '>Upgrade · ' + g + ' G + ' + c.s + ' silver</button>'; }
    } else if (isAog(id)) acts += '<span class="sub" style="font-size:12px;color:var(--muted)">Forged from elite drops: ' + (A.frag[aSlot(id)] || 0) + '/20</span>';
    else {
      var lock = aLock(id), pn = A.parts[id] || 0, pp = ASHOP[r] / 4;
      if (known) acts += '<div class="wparts">' + APARTS.map(function (nm, i) { return '<span class="' + (i < pn ? 'on' : '') + '">' + nm + '</span>'; }).join('') + '</div>';
      if (!known && (S.sigils || 0) >= 4) acts += '<button class="btn ghost small" data-act="sigil" data-k="a" data-id="' + id + '">Use 4 Raid Sigils</button>';
      acts += lock ? '<span class="sub" style="color:var(--muted);font-size:12px">🔒 ' + lock + (known ? ' · ' + ASHOP[r] + ' G in 4 parts' : ' · drops from Guardians, chests and battle') + '</span>'
        : '<button class="btn small" data-act="aforge" data-id="' + id + '"' + (S.gold < pp ? ' disabled' : '') + '>Forge ' + APARTS[pn] + ' (' + (pn + 1) + '/4) · ' + pp + ' G</button>';
    }
    return '<div class="wcard' + (own ? '' : ' locked') + '" style="--wt:' + t.col + '">' + armorIcon(id, 'aico big') + '<div class="wbody"><div class="rr" style="color:' + t.col + '">' + t.label + ' · ' + (isAog(id) ? 'Armor of God' : R[aCls(id)].klass) + '</div><div class="wn">' + esc(aName(id)) + (own > 1 ? ' +' + (own - 1) : '') + '</div>' +
      '<div class="sub" style="color:var(--muted);font-size:12px">' + esc(armorStats(id, own || 1).map(effText).join(' · ')) + '</div>' + (own ? armorLife(id) : '') + '<div class="wacts">' + acts + '</div></div></div>';
  };
  var atile = function (id) { var own = A.own[id] || 0, r = aRar(id), pn = A.parts[id] || 0; return bagTile('a', id, armorIcon(id, 'aico'), { own: own, eq: own && A.eq[aSlot(id)] === id, lv: own > 1 ? own - 1 : 0, col: WTIER[r].col, name: aName(id), pct: own ? null : isAog(id) ? Math.round(Math.min(20, A.frag[aSlot(id)] || 0) / 20 * 100) || null : hasABp(id) ? Math.round(pn / 4 * 100) : null }); };
  return head + safePanel(trialPanel) + '<section class="panel bagbar">' + slotBar + filterBar('af', aFilt) + '<div class="fbar">' + bagToggle() + '<span class="sub">Tap any piece to see it</span></div></section>' + ARAR.map(function (r) {
    var list = ARMORS.filter(function (id) { return aSlot(id) === aSlotF && aRar(id) === r && (aFilt === 'all' || aCls(id) === aFilt); });
    if (r === 'mythic' && (aFilt === 'all' || aFilt === 'F')) list.push(aSlotF + ':aog');
    var have = list.filter(function (id) { return A.own[id]; }).length;
    return bagSection('a', WTIER[r].label + ' ' + ASLOT_LABEL[aSlotF] + 's', WTIER[r].col, have + ' / ' + list.length + ' owned', list.filter(function (id) { return !bagOwn || A.own[id]; }), atile, cardFor);
  }).join('');
}
function viewCombo() {
  var A = ensureArmor(), sc = setCounts(), any = false;
  var bestOwned = function (k, sl) { var ids = ARAR.slice().reverse().map(function (r) { return sl + ':' + k + ':' + r; }); for (var i = 0; i < ids.length; i++) if (A.own[ids[i]] || A.bp[ids[i]]) return ids[i]; return null; };
  var cards = Object.keys(R).map(function (k) {
    var cb = COMBOS[k], n = sc[k] || 0, seenAny = ASLOTS.some(function (sl) { return bestOwned(k, sl); }) || ARMORS.some(function (id) { return aCls(id) === k && aRar(id) !== 'common' && A.bp[id]; });
    var known = ASLOTS.some(function (sl) { return ARMORS.some(function (id) { return aCls(id) === k && aSlot(id) === sl && A.own[id]; }); });
    if (known) any = true;
    var slots = ASLOTS.map(function (sl) {
      var worn = A.eq[sl] && aCls(A.eq[sl]) === k && !isAog(A.eq[sl]) ? A.eq[sl] : null, own = ARMORS.filter(function (id) { return aCls(id) === k && aSlot(id) === sl && A.own[id]; });
      if (worn) return '<div class="cslot on" title="' + esc(aName(worn)) + '">' + armorIcon(worn, 'aico') + '<span>' + ASLOT_LABEL[sl] + '</span></div>';
      if (own.length) return '<div class="cslot" title="' + esc(aName(own[own.length - 1])) + '">' + armorIcon(own[own.length - 1], 'aico') + '<span>' + ASLOT_LABEL[sl] + '</span></div>';
      return '<div class="cslot hidden"><b>?</b><span>???</span></div>';
    }).join('');
    if (!known) return '<div class="combo hidden"><div class="combo-h"><div class="wn">??? Combo</div><span class="sub">Own a ' + R[k].klass + ' armor piece to reveal it</span></div><div class="cslots">' + slots + '</div></div>';
    return '<div class="combo' + (n >= 3 ? ' live' : '') + '" style="--cc:var(--' + R[k].cls + ')"><div class="combo-h"><div><div class="rr" style="color:var(--' + R[k].cls + ')">' + R[k].klass + ' class combo</div><div class="wn">' + esc(cb.name) + '</div></div><span class="sub"><b>' + n + '/5</b> worn</span></div><div class="cslots">' + slots + '</div>' +
      '<p class="sub" style="font-size:13px;margin-top:8px">' + (n >= 3 ? '✅' : '◻️') + ' <b>3 pieces:</b> ' + esc(cb.n3.map(effText).join(', ')) + '</p><p class="sub" style="font-size:13px">' + (n >= 5 ? '✅' : '◻️') + ' <b>5 pieces:</b> ' + (n >= 3 || ASLOTS.every(function (sl) { return ARMORS.some(function (id) { return aCls(id) === k && aSlot(id) === sl && A.own[id]; }); }) ? esc(cb.n5.map(effText).join(', ')) : '??? (reach 3 pieces to reveal)') + '</p></div>';
  }).join('');
  var aogKnown = ASLOTS.some(function (sl) { return A.own[sl + ':aog'] || A.frag[sl]; }), an = sc.aog || 0;
  var aog = aogKnown ? '<div class="combo' + (an >= 2 ? ' live' : '') + '" style="--cc:var(--gold)"><div class="combo-h"><div><div class="rr" style="color:var(--gold)">Secret set</div><div class="wn">Armor of God</div></div><span class="sub"><b>' + an + '/5</b> worn</span></div><div class="cslots">' + ASLOTS.map(function (sl) { var id = sl + ':aog'; return A.own[id] ? '<div class="cslot' + (A.eq[sl] === id ? ' on' : '') + '">' + armorIcon(id, 'aico') + '<span>' + ASLOT_LABEL[sl] + '</span></div>' : '<div class="cslot hidden"><b>' + (A.frag[sl] || 0) + '</b><span>/20</span></div>'; }).join('') + '</div>' +
    '<p class="sub" style="font-size:13px;margin-top:8px">' + (an >= 2 ? '✅' : '◻️') + ' <b>2:</b> ' + esc(ASETS.aog.b2.map(effText).join(', ')) + ' · ' + (an >= 4 ? '✅' : '◻️') + ' <b>4:</b> ' + esc(ASETS.aog.b4.map(effText).join(', ')) + ' · ' + (an >= 5 ? '✅' : '◻️') + ' <b>5:</b> the Sword of the Spirit</p><p class="sub" style="font-size:11px;font-style:italic;color:var(--muted)">' + esc(ASETS.aog.lore) + '</p></div>'
    : '<div class="combo hidden"><div class="combo-h"><div class="wn">??? Secret set</div><span class="sub">Something holy drops from elites…</span></div></div>';
  return '<section class="panel"><div class="sec-head"><h2>COMBO</h2><span class="sub">Wear 3 or 5 pieces of one class. Only what you have unlocked is shown.</span></div>' + (any ? '' : '<p class="sub" style="font-size:13px;color:var(--muted);margin-top:8px">No combos discovered yet. Forge or find armor to reveal them.</p>') + '<div class="combos" style="margin-top:10px">' + cards + aog + '</div></section>';
}
/* update 58: what you have saved up, at the top of every Armory tab (Wave couldn't find the Silver) */
function armPurse() {
  var scrap = 0; for (var k in (S.scrap || {})) scrap += S.scrap[k] || 0;
  return '<div class="purse" aria-label="Your purse"><span class="cs gold" title="Gold">' + goldSvg() + S.gold.toLocaleString() + '<small>Gold</small></span>' +
    '<span class="cs silver" title="Refiner’s Silver: weapon and armor upgrades, blessing rerolls">' + silverIcon() + ((S.idle && S.idle.silver) || 0) + '<small>Silver</small></span>' +
    '<span class="cs" title="Gems: skill upgrades">' + icon('gem') + (S.gems || 0) + '<small>Gems</small></span>' +
    '<span class="cs" title="Raid Sigils">' + icon('crown') + (S.sigils || 0) + '<small>Sigils</small></span>' +
    (scrap ? '<span class="cs" title="Relic Scrap from extra parts: craft relics with it">' + icon('tool') + scrap + '<small>Scrap</small></span>' : '') + '</div>';
}
function viewRelics() {
  var dots = armDots(), seg = '<div class="seg" role="tablist" aria-label="Armory sections">' + [['w', 'Weapons'], ['a', 'Armor'], ['c', 'COMBO'], ['s', 'Skills'], ['r', 'Relics']].map(function (x) { return '<button class="btn small' + (armTab === x[0] ? '' : ' ghost') + '" role="tab" aria-selected="' + (armTab === x[0]) + '" data-act="armtab" data-t="' + x[0] + '">' + x[1] + (dots[x[0]] ? '<i class="rdot" aria-label="something new"></i>' : '') + '</button>'; }).join('') + '</div>';
  return seg + armPurse() + (armTab === 'w' ? viewWeapons() : armTab === 'a' ? viewArmor() : armTab === 'c' ? viewCombo() : armTab === 's' ? viewSkills() : viewRelicsCore());
}
function viewRelicsCore() {
  var got = RELICS.filter(function (r) { return isComplete(r.id); }).length, startedN = RELICS.filter(function (r) { return (S.parts[r.id] || 0) > 0; }).length;
  var scraps = SCRAP_KINDS.map(function (k) { return '<span class="stat" style="--rr:var(' + RAR[k].v + ')">' + icon('gear') + RAR[k].label + ' Scrap: ' + (S.scrap[k] || 0) + '</span>'; }).join('');
  var groups = RAR_ORDER.slice().reverse().map(function (k) {
    var list = RELICS.filter(function (r) { return r.rarity === k; });
    var note = k === 'armor' ? 'The full armor of God (Ephesians 6). Dropped by elite enemies in idle battle, about 1 in 20 spawns from stage 2. 20 parts each.' : k === 'trophy' ? 'Dropped only by beating a weekly boss. One per boss, complete on the first win.' : k === 'unob' ? 'Not found in chests. Craft with Mystical Scrap only (' + RAR[k].need + ' parts each).' : RAR[k].need + ' parts to complete each relic.';
    var g = RGATE[k], why = gateWhy(k), locked = why.length > 0;
    if (g) note = RAR[k].need.toLocaleString() + ' parts + its Blueprint, then ' + g.g.toLocaleString() + ' G to break the chains' + (k === 'unob' ? '. Crafted with Mystical Scrap only' : '') + '.';
    var lock = locked ? '<div class="lockreq"><b>' + icon('key') + ' Locked tier</b>' + why.map(function (w) { return '<span>' + esc(w) + '</span>'; }).join('') + '<span class="sub">You can still collect parts. Break the chains once these are done.</span></div>' : '';
    var rtile = function (id) { var r = RBY[id], rr = RAR[r.rarity], have = S.parts[id] || 0, done = isComplete(id), started = have > 0 || done, nm = started || r.rarity === 'unob' ? r.name : '???'; return bagTile('r', id, relicIcon(r, 'ico'), { own: done, eq: done && S.equip.indexOf(id) >= 0, col: 'var(' + rr.v + ')', name: nm, pct: !done && have > 0 && r.rarity !== 'trophy' ? Math.max(4, Math.round(Math.min(have, rr.need) / rr.need * 100)) : null }); };
    var ids = list.filter(function (r) { return !bagOwn || isComplete(r.id) || (S.parts[r.id] || 0) > 0; }).map(function (r) { return r.id; });
    var done = list.filter(function (r) { return isComplete(r.id); }).length;
    return bagSection('r', RAR[k].label, 'var(' + RAR[k].v + ')', done + ' / ' + list.length + ' complete · ' + note, ids, rtile, function (id) { return relicCard(RBY[id]); }, lock, 'rgroup' + (locked ? ' chained' : ''));
  }).join('');
  return '<section class="panel"><div class="sec-head"><h2>Armory</h2><span class="sub">' + got + ' complete · ' + startedN + ' started · ' + RELICS.length + ' total</span></div>' +
    '<p style="color:var(--muted);font-size:13px;margin-top:8px">Duplicate parts beyond a relic’s limit turn into Scrap of the same rarity. Spend Scrap to craft missing parts of relics you have already found. 📌 Track one relic you have found: more of its rarity’s parts and Blueprints go to it (the drop chances stay the same). When every part is found, break the relic’s chains with Gold to own it. Each tier also needs a level and every relic of the tier below.</p>' + (pinned() ? '<p class="pinline">📌 Tracking <b>' + esc(pinned().name) + '</b> · ' + Math.min(S.parts[pinned().id] || 0, RAR[pinned().rarity].need).toLocaleString() + ' / ' + RAR[pinned().rarity].need.toLocaleString() + ' parts · Blueprint ' + (hasRbp(pinned().id) ? 'found ✓' : 'not yet') + '</p>' : '') + '<div class="scraps">' + scraps + '</div></section>' + groups;
}
function viewShop() {
  var t = todayStr();
  var items = SHOP.map(function (it) {
    var price = shopPrice(it), lim = buyLimit(it), used = buyCount(it);
    var blocked = (lim && used >= lim) || (it.id === 'shield' && S.shields >= 2);
    var limTxt = lim ? ((it.limit.w ? 'Weekly limit' : 'Daily limit') + ': ' + used + ' / ' + lim) : (it.id === 'shield' ? 'Holding ' + S.shields + ' / 2' : '');
    return '<div class="sitem"><div class="sh">' + icon(it.icon) + '<div class="sn">' + esc(it.name) + '</div></div><div class="sd">' + esc(it.desc) + '</div>' +
      (limTxt ? '<div class="sl">' + esc(limTxt) + '</div>' : '') +
      '<div><button class="btn goldbtn" data-act="buy" data-id="' + it.id + '"' + (S.gold < price || blocked ? ' disabled' : '') + '>' + goldSvg() + price + ' G</button></div></div>';
  }).join('');
  var inv = SHOP.filter(function (it) { return it.kind === 'token' && (S.inv[it.id] > 0 || (S.active[it.id] && S.active[it.id] > Date.now())); }).map(function (it) {
    var on = S.active[it.id] && S.active[it.id] > Date.now(), n = S.inv[it.id] || 0, short = it.name.replace(/ Pass$/, '').replace('Late-Night ', '');
    return '<div class="ptile' + (on ? ' on' : '') + '" title="' + esc(it.name + ': ' + it.desc) + '"><span class="pt-ic">' + icon(it.icon) + (n ? '<i class="pt-n">×' + n + '</i>' : '') + '</span><b>' + esc(short) + '</b>' +
      (on ? '<span class="pt-on">▶ ' + timeLeft(S.active[it.id]) + ' min left</span>' : '') + (n ? '<button class="btn small" data-act="use" data-id="' + it.id + '">' + (on ? '+ Add time' : '▶ Use') + '</button>' : '') + '</div>';
  }).join('');
  var perks = [];
  if (S.skips > 0) perks.push('<a class="ptile" href="#today" title="Use the Skip button on any non-anchor quest on the Today tab."><span class="pt-ic">' + icon('key') + '<i class="pt-n">×' + S.skips + '</i></span><b>Skip token</b><span class="btn small ghost">Go to quests</span></a>');
  var disc = buffs().disc ? '<p class="sub" style="color:var(--good);font-weight:600;font-size:13px;margin-top:6px">Relic discount active: -' + Math.round(buffs().disc * 100) + '% on all prices.</p>' : '';
  return '<section class="panel"><div class="sec-head"><h2>Black Market</h2><span class="stat gold">' + goldSvg() + S.gold + ' G</span></div>' +
    '<p style="color:var(--muted);font-size:13px;margin-top:8px">Spend Gold on real-life privileges and boosts. These run on the honor system, so use them when you really use them. Daily limits keep the passes meaningful.</p>' + disc +
    '<div class="shop" style="margin-top:12px">' + items + '</div></section>' +
    '<section class="panel"><div class="sec-head"><h2>Your passes</h2></div><div class="list" style="margin-top:10px">' + (inv || perks.length ? '<div class="ptiles">' + inv + perks.join('') + '</div>' : '<p class="empty">No passes yet. Buy one above, or equip a relic that grants weekly tokens.</p>') + '</div></section>' +
    '<a class="panel fame-link" href="#store">' + icon('coin') + '<span><b>Joseph’s Storehouse</b><small>' + (S.store && S.store.goal ? esc(S.store.goal) + ' · ' + storePct() + '% saved' : 'Save real money for a real goal and earn Gold for it.') + '</small></span><i>›</i></a>';
}
function viewStats() {
  var t = todayStr();
  var rows = Object.keys(R).map(function (k) {
    var ci = clsInfo(S.realmXp[k]), lv = ci.lv, pct = Math.round(ci.into / ci.need * 100);
    return '<div class="realm-row" style="--rc:var(--' + R[k].cls + ')"><span>' + R[k].klass + ' <small style="color:var(--muted)">' + esc(rankOf(k).name) + '</small></span><div class="bar"><i style="width:' + pct + '%"></i></div><span class="lv">LV ' + lv + '</span></div>';
  }).join('');
  var cells = '';
  for (var i = 27; i >= 0; i--) {
    var d = addDays(t, -i), day = S.days[d], cls = 'fu', label = parse(d).getDate();
    if (d === t) cls = (day && day.cleared ? 'cl' : day && day.done.length ? 'pt' : '') + ' td';
    else if (d < S.startDate) cls = 'fu';
    else if (day && day.cleared) cls = 'cl';
    else if (day && day.missed) cls = 'ms';
    else if (day && day.done.length) cls = 'pt';
    cells += '<div class="' + cls + '" title="' + esc(shortDate(d)) + '">' + label + '</div>';
  }
  var logHtml = S.log.length ? S.log.slice(0, 10).map(function (e) { return '<li><b style="color:var(--ink)">' + esc(shortDate(e.d)) + '</b> · ' + esc(e.m) + '</li>'; }).join('') : '<li>Your story starts with the first quest.</li>';
  var complete = RELICS.filter(function (r) { return isComplete(r.id); }).length;
  return '<section class="panel"><div class="sec-head"><h2>Class levels</h2><span class="sub">Each level costs 10 XP more than the last</span></div><div class="realms" style="margin-top:12px">' + rows + '</div></section>' +
    '<section class="panel"><div class="sec-head"><h2>Record</h2></div><div class="kv" style="margin-top:12px">' +
    '<div><b>' + S.stats.quests + '</b><span>Quests claimed</span></div><div><b>' + S.stats.cleared + '</b><span>Days cleared</span></div><div><b>' + S.bestStreak + '</b><span>Best streak</span></div>' +
    '<div><b>' + S.stats.bosses + '</b><span>Bosses defeated</span></div><div><b>' + S.stats.lostChests + '</b><span>Chests lost</span></div><div><b>' + complete + '/' + RELICS.length + '</b><span>Relics complete</span></div>' +
    '<div><b>' + (S.chain ? S.chain.done : 0) + '</b><span>Chains finished</span></div><div><b>' + (S.stats.focusMin || 0).toLocaleString() + '</b><span>Focus minutes</span></div></div></section>' +
    '<a class="panel fame-link" href="#fame">' + icon('crown') + '<span><b>Hall of Fame</b><small>Pillars, Proof Wall, records, the Book of Wave and boss trophies now live in the Hall of Fame in your camp.</small></span><i>›</i></a>' +
    '<section class="panel"><div class="sec-head"><h2>Last 28 days</h2><span class="sub">Green cleared · striped missed</span></div><div class="cal" style="margin-top:12px">' + cells + '</div></section>' +
    '<section class="panel"><div class="sec-head"><h2>Recent events</h2></div><ul class="log" style="margin-top:10px">' + logHtml + '</ul></section>';
}
/* update 27: Settings tab. Sound, art style, cloud save, backups and reset moved out of Status. */
var relicResetArm = false;
function resetRelics() {
  try { localStorage.setItem(LS + '-prerelicreset', JSON.stringify(S)); } catch (e) {}
  undoSnap = JSON.stringify(S);
  RELICS.forEach(function (r) { if (RGATE[r.rarity]) { delete S.parts[r.id]; var i = S.equip.indexOf(r.id); if (i >= 0) S.equip[i] = null; } });
  S.relicOwn = {}; S.relicBp = {}; S.scrap = {}; S.relicPin = null; relicResetArm = false;
  log('Started relics over: every relic, part, blueprint and Scrap back to zero'); persist(); render();
  showText('RELICS RESET', 'Every relic, part, blueprint and Scrap is back to zero. Your level, Gold, weapons, armor and trophies are untouched. A backup was saved on this device.');
}
function viewSettings() {
  return '<section class="panel"><div class="sec-head"><h2>Sound</h2><span class="sub">Music is made live in your browser</span></div><div class="vol">' +
    '<div class="vrow"><button class="btn ghost small" data-act="sound" aria-pressed="' + !!S.sound + '">Effects: ' + (S.sound ? 'on' : 'off') + '</button><label for="volSfx">Effects volume<input type="range" id="volSfx" min="0" max="100" value="' + Math.round(S.vol.sfx * 100) + '"></label></div>' +
    '<div class="vrow"><button class="btn ghost small" data-act="music" aria-pressed="' + !!S.musicOn + '">Music: ' + (S.musicOn ? 'on' : 'off') + '</button><label for="volMusic">Music volume<input type="range" id="volMusic" min="0" max="100" value="' + Math.round(S.vol.music * 100) + '"></label></div>' +
    '<div class="bgm" role="group" aria-label="Background music">' + BGM.map(function (b) { return '<button class="btn small' + (bgmKey() === b[0] ? '' : ' ghost') + '" data-act="bgm" data-k="' + b[0] + '" aria-pressed="' + (bgmKey() === b[0]) + '">' + (bgmKey() === b[0] ? '♪ ' : '') + b[1] + '</button>'; }).join('') + '</div>' +
    '<p class="sub" style="color:var(--muted);font-size:13px">' + (bgmKey() === 'original' ? 'Original: calm theme while idling, battle theme on the Raid tab, at stage 10 and against elites.' : 'Worship-style track: plays everywhere, soft verse then a fuller chorus.') + ' Tap anywhere once to let the browser start it.</p></div></section>' +
    (HD ? '<section class="panel"><div class="sec-head"><h2>Art style</h2><span class="sub">' + (hdOn() ? 'HD pixel art' : 'Classic pixel art') + '</span></div><div class="row" style="margin-top:10px"><button class="btn ghost small" data-act="artstyle">Switch to ' + (hdOn() ? 'classic' : 'HD') + ' art</button></div></section>' : '') +
    (GEM ? '<section class="panel"><div class="sec-head"><h2>Portrait</h2><span class="sub">Your face in the top bar</span></div><div class="row faces" style="margin-top:10px">' + FACES.map(function (f) { var on = (S.face || 'rune') === f[0]; return '<button class="btn small' + (on ? '' : ' ghost') + '" data-act="face" data-k="' + f[0] + '" aria-pressed="' + on + '">' + (f[0] === 'helmet' ? icon('shield') : gemSvg('face:' + f[0], GEM.face[f[0]], 'ico face')) + f[1] + '</button>'; }).join('') + '</div></section>' : '') +
    '<section class="panel"><div class="sec-head"><h2>Sabbath Sunday</h2><span class="sub">' + (S.sabbathOff ? 'Off' : 'On: every Sunday is a calm board of rest and time with God') + '</span></div><div class="row" style="margin-top:10px"><button class="btn ghost small" data-act="sabtoggle">' + (S.sabbathOff ? 'Turn Sabbath Sunday on' : 'Turn Sabbath Sunday off') + '</button></div></section>' +
    '<section class="panel"><div class="sec-head"><h2>Mini-bosses</h2><span class="sub">' + (S.mbOff ? 'Off' : 'On: one blocks the end of every stage until you do its Urgent Quest') + '</span></div><div class="row" style="margin-top:10px"><button class="btn ghost small" data-act="mbtoggle">' + (S.mbOff ? 'Turn mini-bosses on' : 'Turn mini-bosses off') + '</button></div></section>' +

    restorePanel() + safePanel(cloudPanel) + savePanel() +
    '<section class="panel danger"><div class="sec-head"><h2>Start my relics over</h2><span class="sub">Hard mode, from zero</span></div><p class="sub" style="font-size:13px;margin-top:6px">Takes away every relic (Common to Unobtainable), all their parts, blueprints and Scrap. Your level, Gold, weapons, armor and boss trophies stay. A backup is saved on this device first.</p><div class="acts" style="margin-top:10px"><button class="btn ghost small" data-act="relicreset">' + (relicResetArm ? 'Tap again to wipe all relics' : 'Start my relics over') + '</button></div></section>' +
    '<section class="panel danger"><div class="foot"><span id="sync"></span><div class="acts"><button class="btn ghost small" data-act="reset1">Reset everything</button></div></div></section>';
}
/* update 35: Mini games tab. A shelf of small games (MINIGAMES); each playable one registers in MGI.
   update 37: better sprites, tiny capped rewards (mgReward), runaway sheep + cutscene, Manna combos,
   and a spinning skill-check for David's Sling with Easy / Medium / Hard. */
var MINIGAMES = [
  { id: 'sheep', name: 'The Lost Sheep', icon: '🐑', what: 'Sheep keep wandering off. Tap one once it slips past the Shepherd and he brings it home.', verse: 'Rejoice with me; for I have found my sheep which was lost. (Luke 15:6)' },
  { id: 'vine', name: 'The True Vine', icon: '🍇', what: 'Tend the vine: harvest ripe grapes, prune withered branches, graft loose ones back.', verse: 'I am the vine, ye are the branches: He that abideth in me, and I in him, the same bringeth forth much fruit. (John 15:5)' },
  { id: 'sling', name: 'David’s Sling', icon: '🪨', what: 'Stop the spinning needle in the green. Two green stones fell the giant.', verse: 'Thou comest to me with a sword... but I come to thee in the name of the LORD of hosts. (1 Samuel 17:45)' },
];
var mgOpen = null;
function ensureMini() { if (!S.mini) S.mini = { sheep: 0, day: '', today: 0 }; if (S.mini.day !== todayStr()) { S.mini.day = todayStr(); S.mini.today = 0; S.mini.rx = 0; S.mini.rg = 0; } return S.mini; }
/* games pay a tiny bit, capped per day across all games, so they never replace real quests */
var MG_CAP = { xp: 15, g: 25 };
function mgReward(xp, g, realm) {
  var m = ensureMini(); xp = Math.max(0, Math.min(xp, MG_CAP.xp - (m.rx || 0))); g = Math.max(0, Math.min(g, MG_CAP.g - (m.rg || 0)));
  if (xp) { addXp(xp, realm); m.rx = (m.rx || 0) + xp; } if (g) { S.gold += g; m.rg = (m.rg || 0) + g; }
  persist(); return xp || g ? '+' + xp + ' XP +' + g + ' G' : '';
}
function mgCapLine(m) { return ' · game rewards today ' + (m.rx || 0) + '/' + MG_CAP.xp + ' XP, ' + (m.rg || 0) + '/' + MG_CAP.g + ' G'; }
/* update 47: Games is its own app on the phone home screen; the game's HUD and tabs hide while it is open */
function soloBar() { return backBar('#camp', 'Camp', 'Games'); }
function viewGames() {
  var m = ensureMini(), I = mgOpen && MGI[mgOpen];
  if (I) {
    var g = MINIGAMES.filter(function (x) { return x.id === mgOpen; })[0];
    return soloBar() + '<section class="panel mg"><div class="sec-head"><h2>' + g.icon + ' ' + esc(g.name) + '</h2><span class="sub">' + I.stats(m) + '</span></div>' +
      (I.top ? I.top() : '') + '<div class="mg-stage"><canvas id="mg-' + g.id + '" width="' + I.w + '" height="' + I.h + '" aria-label="' + esc(I.label) + '"></canvas></div>' + (I.controls ? I.controls() : '') +
      '<p class="sub mg-verse">“' + esc(g.verse) + '”</p><p class="sub" style="font-size:12px;color:var(--muted)">' + mgCapLine(m).slice(3) + '</p><div class="acts"><button class="btn ghost small" data-act="mgclose">← All games</button></div></section>';
  }
  return soloBar() + '<section class="panel"><div class="sec-head"><h2>Mini games</h2><span class="sub">Small games for a break. Each pays a tiny bit of XP and Gold, up to ' + MG_CAP.xp + ' XP and ' + MG_CAP.g + ' G a day.</span></div><div class="mg-list">' +
    MINIGAMES.map(function (g) {
      var note = g.id === 'sheep' && m.sheep ? m.sheep + ' sheep found' : g.id === 'vine' && m.vineBest ? 'Best ' + m.vineBest + ' clusters' : g.id === 'sling' && (m.gE || m.gM || m.gH) ? ((m.gE || 0) + (m.gM || 0) + (m.gH || 0)) + ' giants felled' : '';
      return '<div class="mg-card' + (g.soon ? ' soon' : '') + '"><div class="mg-ic">' + g.icon + '</div><div><div class="wn">' + esc(g.name) + '</div><div class="sub" style="font-size:13px">' + esc(g.what) + '</div>' +
        (g.soon ? '<span class="stamp">SOON</span>' : '<button class="btn small" data-act="mgopen" data-id="' + g.id + '">Play</button>' + (note ? ' <span class="sub" style="font-size:12px">' + note + '</span>' : '')) + '</div></div>';
    }).join('') + '</div></section>';
}
var SL_DIFF = { // update 61 (Wave's design): Goliath has 100 HP and walks 12 steps toward you; stones never run out
  e: { name: 'Easy', spd: 0.4, zones: 1, gw: 0.95, pad: 0.4, green: 50, yellow: 25, xp: 2, tip: 'slow needle · green 50 · yellow 25' },
  m: { name: 'Normal', spd: 0.62, zones: 1, gw: 0.5, pad: 0.2, green: 20, yellow: 10, chaos: true, xp: 4, tip: 'fast, wild needle · green 20 · yellow 10' },
  h: { name: 'Hard', spd: 0.62, zones: 1, gw: 0.46, pad: 0, green: 25, yellow: 0, chaos: true, hits: 3, xp: 6, tip: '3 greens load one stone · no yellow' }
};
var MGI = {
  sheep: { w: 320, h: 240, label: 'The Lost Sheep field. Tap a lost sheep once it has passed the Shepherd.', stats: function (m) { return 'Found today <b id="mg-today">' + m.today + '</b> · all time <b id="mg-all">' + m.sheep + '</b>'; }, start: function () { sgStart(); } },
  vine: { w: 320, h: 240, label: 'The True Vine. Tap ripe grapes, tap withered branches to prune, drag loose branches back to the trunk.', stats: function (m) { return 'Best <b>' + (m.vineBest || 0) + '</b> clusters · <b>' + (m.grapes || 0) + '</b> harvested'; }, start: function () { vnStart(); } },
  sling: { w: 320, h: 240, label: 'David’s Sling. Press SLING when the spinning needle is in the green.', stats: function (m) { return 'Giants felled: Easy <b>' + (m.gE || 0) + '</b> · Normal <b>' + (m.gM || 0) + '</b> · Hard <b>' + (m.gH || 0) + '</b>'; },
    top: function () { var d = slDiff(); return '<div class="mg-diff" role="group" aria-label="Difficulty">' + ['e', 'm', 'h'].map(function (k) { var D = SL_DIFF[k]; return '<button class="btn small' + (d === k ? '' : ' ghost') + '" data-act="slingdiff" data-d="' + k + '">' + D.name + '<small>' + D.tip + '</small></button>'; }).join('') + '</div>'; },
    controls: function () { return '<button class="mg-big" data-act="slingthrow" aria-label="Release the sling">🪨 SLING!</button>'; }, start: function () { slStart(); } }
};
function mgCanvas(id) { return document.getElementById('mg-' + id); }
function mgBind(id, fn) {
  var cv = mgCanvas(id); if (!cv || cv.dataset.on) return cv; cv.dataset.on = 1;
  var at = function (e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.addEventListener('pointerdown', function (e) { var p = at(e); fn('down', p[0], p[1]); });
  cv.addEventListener('pointermove', function (e) { if (e.buttons || e.pointerType === 'touch') { var p = at(e); fn('move', p[0], p[1]); } });
  var up = function (e) { var p = at(e); fn('up', p[0], p[1]); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  return cv;
}
function mgText(g, s, x, y, col, size) { g.font = 'bold ' + (size || 10) + 'px monospace'; g.textAlign = 'center'; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillText(s, x + 1, y + 1); g.fillStyle = col || '#fff'; g.fillText(s, x, y); }
function mgBar(g, x, y, w, f, col, label) { g.fillStyle = '#2b2118'; g.fillRect(x - 1, y - 1, w + 2, 7); g.fillStyle = '#5a4632'; g.fillRect(x, y, w, 5); g.fillStyle = col; g.fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, f))), 5); if (label) { g.font = 'bold 7px monospace'; g.textAlign = 'left'; g.fillStyle = '#fff'; g.fillText(label, x, y - 2); } }

function sgMap(ctx, map, x, y, flip, pal) {
  for (var r = 0; r < map.length; r++) for (var c = 0; c < map[r].length; c++) {
    var ch = map[r][c]; if (ch === '.') continue;
    ctx.fillStyle = (pal || SG_PAL)[ch]; ctx.fillRect(flip ? x + map[r].length - 1 - c : x + c, y + r, 1, 1);
  }
}
function sgRand(a, b) { return a + Math.random() * (b - a); }
var SPR = {'SHEEP_BODY':['....wwvww.....','..wwwvwwwwvw..','.wwvwwwwvwwwww','wwwwwwvwwwwvww','wvwwwwwwwwwwws','swwwvwwwwvwwss','.sswwwwwwwwss.','..ssssssssss..'],'SHEEP_HEAD':['..ww..','nkkkk.','kkkkkk','kkkkek','.kkkkp','..kkk.'],'SHEP':['.....hhhh.....','....hhhhhh....','...hhhhhhhh...','...hhffffhh...','..Hhfeffefhh..','..HhffFFffhH..','..HhbffffbhH..','..HHbbffbbHH..','..HH.bbbb.HH..','..H.rrwwwww.H.','...rrRwwwwww..','..wwrrRwwwwww.','.wwwwrrRwwwww.','.fwwwwrrRwwwf.','.fwwwwwrrRwwf.','..wwwwwwrrRw..','..wwgwwwwrrR..','..wwgwwwwwrr..','..wwgwwwgwwr..','..wwgwwwgwww..','..wwgwwwgwww..','..gwgwwwgwwg..','...gggggggg...'],'BOY':['...cccccc...','..cccccccc..','..qqqqqqqq..','.ccffffffcc.','.cfeffffefc.','.ccffFFffcc.','..cffffffc..','...tttttt...','..tttttttt..','.fttttttttf.','.fTttttttTf.','..bbbbbbbb..','..tttttttt..','..tTttttTt..','..ttttTttt..','...ff..ff...'],'DAVID':['...hhhhhh...','..hhhhhhhh..','..rrrrrrrr..','..hffffffh..','..hfeffefh..','...ffFFff...','....ffff....','..ttttttst..','.tttttsttt..','.fttttstttf.','.fTttstttTf.','..bbbbbbbb..','..tttttttt..','..TttttttT..','...ff..ff...'],'GOL':['......pppppp......','.....pppppppp.....','......yyyyyy......','.....yYyyyyyy.....','.....yyyyyyyy.....','.....yoffffoy.....','.....yfeffefy.....','.....yoffffoy.....','......kkkkkk......','......kkkkkk......','....yyakkkkayy....','...yYaasaasaaYy...','..ffaasaasaasaff..','..ffsaasaasaasff..','..ffaasaasaasaff..','..ffsaasaasaasff..','..ff.aasaasaa.ff..','..ff.oooooooo.ff..','.....rrrrrrrr.....','.....rbrrbrrb.....','.....rbrrbrrb.....','......ll..ll......','......ll..ll......','.....yYy..yYy.....','.....yyy..yyy.....','.....yyy..yyy.....','.....ddd..ddd.....','....dddd..dddd....']};
/* pixel sprites (update 37, drawn from Wave's reference paintings) */
var SHEEP_BODY = SPR.SHEEP_BODY, SHEEP_HEAD = SPR.SHEEP_HEAD, SHEP = SPR.SHEP, BOY = SPR.BOY, DAVID = SPR.DAVID, GOL = SPR.GOL;
var SG_PAL = { w: '#f3eee0', v: '#fffdf6', s: '#cfc5ae', k: '#3f322c', n: '#5a463d', p: '#c49a8c', e: '#0d0d0d', h: '#6b4226', H: '#4e2f1a', f: '#e2b48c', F: '#c9966e', b: '#5a3620', r: '#b8323a', R: '#8e2229', g: '#d8cfbb' };
/* update 59: Wave's painted sprites and backgrounds (Codixel). Each sprite is drawn once into a small canvas, then stamped. */
var _gemPic = {}, _gemBg = {};
function gemPic(key) {
  if (_gemPic[key]) return _gemPic[key]; var sp = GEM && GEM.spr[key]; if (!sp) return null;
  var c = document.createElement('canvas'); c.width = sp.rows[0].length; c.height = sp.rows.length; sgMap(c.getContext('2d'), sp.rows, 0, 0, false, sp.pal); return (_gemPic[key] = c);
}
function sgPic(g, key, x, y, w, h, flip) {
  var c = gemOn() && gemPic(key); if (!c) return false;
  if (flip) { g.save(); g.translate(x + w, y); g.scale(-1, 1); g.drawImage(c, 0, 0, w, h); g.restore(); } else g.drawImage(c, x, y, w, h);
  return true;
}
// a painted 320x240 backdrop, ready once its picture has loaded (the code-drawn one is used until then)
function gemBg(k, extra) {
  if (!gemOn() || !GEM.bg[k]) return null; var o = _gemBg[k];
  if (!o) { o = _gemBg[k] = { img: new Image() }; o.img.src = GEM.bg[k]; }
  if (o.c) return o.c; if (!o.img.complete || !o.img.naturalWidth) return null;
  var c = document.createElement('canvas'); c.width = 320; c.height = 240; var g = c.getContext('2d'); g.drawImage(o.img, 0, 0); if (extra) extra(g); return (o.c = c);
}
var BOY_PAL = { c: '#efe6d0', q: '#a0703c', f: '#d9a47a', F: '#bf8a62', e: '#1a1a1a', t: '#e9dfc6', T: '#cbbd9c', b: '#7a4f28', d: '#6b4a2b' };
var DAVID_PAL = { h: '#4a2c17', r: '#b8323a', f: '#d9a47a', F: '#bf8a62', e: '#1a1a1a', t: '#c9a46a', T: '#a8844f', s: '#6b4a2b', b: '#5a3a1e' };
var GOL_PAL = { p: '#b8323a', y: '#c8963c', Y: '#ecc878', o: '#8a5f26', f: '#c98d63', e: '#111', k: '#2a1a10', a: '#b9853c', s: '#7d5520', r: '#8b2a26', b: '#5a1a18', l: '#c98d63', d: '#5a3a1e' };
var MG_CUT = 'data:image/png;base64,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'; // Wave's lamb painting, pixelated to 120x136 (28 colours)
var mgCutImg = null;
function mgCutPic() { if (!mgCutImg) { mgCutImg = new Image(); mgCutImg.src = MG_CUT; } return mgCutImg; }

/* The Lost Sheep. The field is 320 x 240 art pixels, scaled up crisp. A sheep can be tapped only after it has
   slipped past the Shepherd at the gate. Some strays are runners that bolt for the edge; if one gets off the
   field, a cutscene plays (fade to black, the Shepherd holding a lamb, one of Jesus' words) and every sheep
   is brought back to the pen. */
var SG = { W: 320, H: 240, pen: { l: 96, r: 224, t: 150, b: 228 }, gate: 160, raf: 0, last: 0, bg: null, sheep: null, sh: null, next: 3, t: 0, cut: null, fx: [] };
var SG_WORDS = [
  ['I am the good shepherd: the good shepherd giveth his life for the sheep.', 'John 10:11'],
  ['My sheep hear my voice, and I know them, and they follow me: and they shall never perish.', 'John 10:27-28'],
  ['For the Son of man is come to seek and to save that which was lost.', 'Luke 19:10'],
  ['Rejoice with me; for I have found my sheep which was lost.', 'Luke 15:6'],
  ['It is not the will of your Father which is in heaven, that one of these little ones should perish.', 'Matthew 18:14'],
  ['I am the good shepherd, and know my sheep, and am known of mine.', 'John 10:14']
];
function sgRand(a, b) { return a + Math.random() * (b - a); }
function sgPenSpot() { var p = SG.pen; return { x: sgRand(p.l + 12, p.r - 12), y: sgRand(p.t + 14, p.b - 6) }; }
function sgFieldSpot() { return { x: sgRand(16, SG.W - 16), y: sgRand(28, SG.pen.t - 26) }; }
function sgNewSheep(p) { return { x: p.x, y: p.y, st: 'pen', tx: p.x, ty: p.y, wait: sgRand(0, 3), dir: Math.random() < 0.5 ? -1 : 1, sp: 7, step: 0, graze: false, bub: '', bubT: 0, hop: 0, path: [] }; }
function sgInit() {
  SG.sheep = []; for (var i = 0; i < 12; i++) SG.sheep.push(sgNewSheep(sgPenSpot()));
  SG.sh = { x: SG.gate, y: SG.pen.t - 10, dir: 1, step: 0, q: [], carry: null, path: [] };
  SG.next = 3; SG.cut = null; SG.fx = [];
}
function sgHome() { // the Shepherd gathers everyone back after a runaway
  SG.sheep.forEach(function (s) { if (s.st !== 'pen') { var n = sgNewSheep(sgPenSpot()); Object.keys(n).forEach(function (k) { s[k] = n[k]; }); s.picked = false; s.follow = null; s.run = false; } });
  SG.sh = { x: SG.gate, y: SG.pen.t - 10, dir: 1, step: 0, q: [], carry: null, path: [] }; SG.next = 5;
}
function sgBackground() {
  var c = document.createElement('canvas'); c.width = SG.W; c.height = SG.H; var g = c.getContext('2d'), i, x, y;
  var seed = 7; var rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  g.fillStyle = '#86b04e'; g.fillRect(0, 0, SG.W, SG.H);
  for (i = 0; i < 70; i++) { g.fillStyle = rnd() < 0.5 ? '#7aa545' : '#93bb58'; x = rnd() * SG.W; y = rnd() * SG.H; g.fillRect(x | 0, y | 0, 10 + rnd() * 26 | 0, 4 + rnd() * 8 | 0); }
  // winding dirt path from the gate to the top
  for (y = SG.pen.t; y >= -4; y -= 1) { x = SG.gate + Math.sin(y / 26) * 18 * (1 - y / SG.pen.t) ; g.fillStyle = '#b8935c'; g.fillRect(x - 7 | 0, y, 14, 1); g.fillStyle = '#c9a56d'; g.fillRect(x - 5 | 0, y, 10, 1); }
  for (i = 0; i < 260; i++) { g.fillStyle = rnd() < 0.6 ? '#5f8c37' : '#a7c96a'; x = rnd() * SG.W | 0; y = rnd() * SG.H | 0; g.fillRect(x, y, 1, 2); g.fillRect(x + 1, y + 1, 1, 1); }
  var fl = ['#f4d03f', '#fff', '#8fb3ff', '#f7a8c4'];
  for (i = 0; i < 70; i++) { x = rnd() * SG.W | 0; y = rnd() * SG.H | 0; g.fillStyle = fl[i % 4]; g.fillRect(x, y, 2, 1); g.fillRect(x, y - 1, 1, 1); g.fillRect(x + 1, y + 1, 1, 1); }
  [[30, 40], [250, 70], [60, 120], [290, 150], [20, 200]].forEach(function (r) { g.fillStyle = '#8b8f8c'; g.fillRect(r[0], r[1], 9, 5); g.fillStyle = '#a9ada9'; g.fillRect(r[0] + 1, r[1], 6, 2); g.fillStyle = '#5c6260'; g.fillRect(r[0], r[1] + 4, 9, 1); });
  [[0, 90], [300, 30], [0, 170], [300, 120], [40, 230], [280, 225]].forEach(function (b) { for (var k = 0; k < 9; k++) { g.fillStyle = k % 3 ? '#4f7f33' : '#3f6a29'; g.beginPath(); g.arc(b[0] + rnd() * 20, b[1] + rnd() * 12, 5 + rnd() * 5, 0, 6.3); g.fill(); } });
  // pen floor: trodden dirt and hay
  var p = SG.pen; g.fillStyle = '#a98a55'; g.fillRect(p.l, p.t, p.r - p.l, p.b - p.t);
  for (i = 0; i < 160; i++) { g.fillStyle = rnd() < 0.5 ? '#9b7d4b' : '#b99a62'; g.fillRect(p.l + rnd() * (p.r - p.l) | 0, p.t + rnd() * (p.b - p.t) | 0, 2, 1); }
  for (i = 0; i < 5; i++) { x = p.l + 8 + rnd() * (p.r - p.l - 30); y = p.t + 10 + rnd() * (p.b - p.t - 20); for (var h = 0; h < 30; h++) { g.fillStyle = rnd() < 0.5 ? '#e2c472' : '#cfae58'; g.fillRect(x + rnd() * 22 | 0, y + rnd() * 8 | 0, 3, 1); } }
  // back and side fences (the front rail is drawn over the sheep each frame)
  sgRail(g, p.l, p.t, SG.gate - 10); sgRail(g, SG.gate + 10, p.t, p.r);
  for (y = p.t; y <= p.b; y += 13) { sgPost(g, p.l, y); sgPost(g, p.r, y); }
  g.fillStyle = '#6e4a2a'; g.fillRect(p.l, p.t, 2, p.b - p.t); g.fillRect(p.r, p.t, 2, p.b - p.t);
  // open gate leaves
  g.fillStyle = '#7a5230'; for (i = 0; i < 9; i++) { g.fillRect(SG.gate - 10 - i, p.t - 2 - i, 2, 2); g.fillRect(SG.gate + 9 + i, p.t - 2 - i, 2, 2); g.fillRect(SG.gate - 10 - i, p.t + 3 - i, 2, 2); g.fillRect(SG.gate + 9 + i, p.t + 3 - i, 2, 2); }
  return c;
}
function sgRail(g, x0, y, x1) { g.fillStyle = '#7a5230'; g.fillRect(x0, y - 4, x1 - x0, 2); g.fillRect(x0, y, x1 - x0, 2); g.fillStyle = '#9a6c40'; g.fillRect(x0, y - 4, x1 - x0, 1); g.fillRect(x0, y, x1 - x0, 1); for (var x = x0; x <= x1; x += 16) sgPost(g, Math.min(x, x1 - 3), y); sgPost(g, x1 - 3, y); }
function sgPost(g, x, y) { g.fillStyle = '#5e3d20'; g.fillRect(x, y - 7, 3, 9); g.fillStyle = '#8a5d34'; g.fillRect(x, y - 7, 3, 1); }
function sgBaa(lo) { if (!S.sound) return; tone(lo ? 330 : 420, lo ? 260 : 340, 0.22, 'sawtooth', 0.018); tone(lo ? 335 : 425, lo ? 270 : 350, 0.2, 'triangle', 0.02, 0.05); }
function sgSay(s, b, t) { s.bub = b; s.bubT = t || 1.4; }
function sgGo(o, x, y, dt, sp) {
  var dx = x - o.x, dy = y - o.y, d = Math.sqrt(dx * dx + dy * dy); if (d < 0.6) { o.x = x; o.y = y; return true; }
  var m = Math.min(d, sp * dt); o.x += dx / d * m; o.y += dy / d * m; if (Math.abs(dx) > 0.3) o.dir = dx < 0 ? -1 : 1; o.step += dt * sp / 3; return false;
}
function sgStray() {
  var lost = SG.sheep.filter(function (s) { return s.st !== 'pen'; }).length; if (lost >= 4) return;
  var pen = SG.sheep.filter(function (s) { return s.st === 'pen'; }); if (pen.length < 3) return;
  var lead = pen[Math.random() * pen.length | 0], p = SG.pen;
  var go = function (s, d) { s.st = 'leave'; s.wait = d; s.graze = false; s.hop = 0.4; sgSay(s, '!', 1); s.run = false; s.path = [{ x: SG.gate + sgRand(-3, 3), y: p.t + 8 }, { x: SG.gate + sgRand(-3, 3), y: p.t - 24 }]; };
  go(lead, 0.9);
  if (Math.random() < 0.3) { lead.run = true; lead.bolt = sgRand(1.2, 2.6); }
  else if (Math.random() < 0.3 && lost < 3) { var f = pen.filter(function (s) { return s !== lead; })[0]; if (f) { go(f, 1.8); f.follow = lead; } }
  sgBaa(false);
}
function sgClickable(s) { return s.st === 'astray' && !s.picked && s.y < SG.pen.t - 16; } // only once it has passed the Shepherd at the gate
function sgTap(px, py) {
  if (SG.cut) { if (SG.cut.ph === 'show' && SG.cut.t > 2) { SG.cut.ph = 'out'; SG.cut.t = 0; } return; }
  var best = null, bd = 14;
  SG.sheep.forEach(function (s) { var d = Math.hypot(s.x - px, s.y - 5 - py); if (d < bd) { bd = d; best = s; } });
  if (!best) return;
  if (best.st === 'pen') { sgSay(best, '♥', 1); best.hop = 0.3; sgBaa(true); return; }
  if (sgClickable(best)) { SG.sh.q.push(best); best.picked = true; best.path = []; best.wait = 99; sgSay(best, '?', 2); }
  else if (best.st === 'leave' || best.st === 'astray') sgSay(best, '…', 0.8);
}
function sgUpdate(dt) {
  SG.t += dt; SG.fx = SG.fx.filter(function (e) { e.t -= dt; e.y -= 12 * dt; return e.t > 0; });
  if (SG.cut) { var c = SG.cut; c.t += dt; if (c.ph === 'in' && c.t > 0.9) { c.ph = 'show'; c.t = 0; } else if (c.ph === 'show' && c.t > 11) { c.ph = 'out'; c.t = 0; } else if (c.ph === 'out' && c.t > 0.8) { sgHome(); c.ph = 'back'; c.t = 0; } else if (c.ph === 'back' && c.t > 0.8) SG.cut = null; return; }
  SG.next -= dt; if (SG.next <= 0) { sgStray(); SG.next = sgRand(7, 14); }
  var p = SG.pen;
  SG.sheep.forEach(function (s) {
    if (s.bubT > 0) s.bubT -= dt; if (s.hop > 0) s.hop -= dt;
    if (s.st === 'carried') return;
    if (s.wait > 0) { s.wait -= dt; return; }
    if (s.st === 'pen') {
      if (sgGo(s, s.tx, s.ty, dt, 6)) { s.graze = Math.random() < 0.6; s.wait = sgRand(1.5, 5); var n = sgPenSpot(); s.tx = n.x; s.ty = n.y; }
      else s.graze = false;
    } else if (s.st === 'leave') {
      if (sgGo(s, s.path[0].x, s.path[0].y, dt, s.run ? 14 : 9)) { s.path.shift(); if (!s.path.length) { s.st = 'astray'; s.wait = 0.2; var t = sgFieldSpot(); s.tx = t.x; s.ty = t.y; s.sp = s.run ? 16 : 8; } }
    } else if (s.st === 'astray' && !s.picked) {
      if (s.run) { // a runner: zig-zags a moment, then bolts for the edge of the field
        s.bolt -= dt;
        if (s.bolt <= 0 && !s.edge) { s.edge = true; var side = Math.random(); s.tx = side < 0.33 ? -20 : side < 0.66 ? SG.W + 20 : sgRand(30, SG.W - 30); s.ty = side < 0.66 ? sgRand(30, 110) : -20; s.sp = sgRand(19, 24); s.hop = 0.35; sgSay(s, '!!', 1.2); sgBaa(false); }
        if (sgGo(s, s.tx, s.ty, dt, s.sp) && !s.edge) { var z = sgFieldSpot(); s.tx = z.x; s.ty = z.y; }
        if (s.x < -10 || s.x > SG.W + 10 || s.y < -10) { s.st = 'gone'; SG.cut = { ph: 'in', t: 0, w: SG_WORDS[Math.random() * SG_WORDS.length | 0] }; mgCutPic(); }
        return;
      }
      var tx = s.tx, ty = s.ty;
      if (s.follow && s.follow.st === 'astray' && !s.follow.picked) { tx = s.follow.x - s.follow.dir * 14; ty = s.follow.y + 4; }
      else s.follow = null;
      if (sgGo(s, tx, ty, dt, s.sp)) {
        if (s.follow) { s.wait = 0.4; return; }
        var r = Math.random(); s.graze = r < 0.45; s.wait = s.graze ? sgRand(2, 5) : sgRand(0.4, 1.5);
        if (r > 0.85) { s.hop = 0.35; sgSay(s, Math.random() < 0.5 ? '♪' : '?', 1.2); }
        var t2 = sgFieldSpot(); if (Math.random() < 0.6) { t2.x = Math.max(14, Math.min(SG.W - 14, s.x + sgRand(-50, 50))); t2.y = Math.max(26, Math.min(p.t - 26, s.y + sgRand(-30, 30))); }
        s.tx = t2.x; s.ty = t2.y; s.sp = Math.random() < 0.2 ? 15 : sgRand(6, 9);
      } else s.graze = false;
    }
  });
  var h = SG.sh, sp = 30;
  if (h.carry) {
    if (sgGo(h, h.path[0].x, h.path[0].y, dt, sp * 0.85)) { h.path.shift(); if (!h.path.length) {
      var s = h.carry; h.carry = null; s.st = 'pen'; s.picked = false; s.run = false; s.edge = false; s.x = h.x; s.y = h.y + 4; s.graze = false; var n = sgPenSpot(); s.tx = n.x; s.ty = n.y; s.wait = 0.6; s.hop = 0.4; sgSay(s, '♥', 1.6); sgBaa(true);
      var m = ensureMini(); m.sheep++; m.today++; var rw = mgReward(1, 1, 'K'); if (rw) SG.fx.push({ x: h.x, y: h.y - 30, t: 1.2, s: rw }); else persist();
      var a = $('#mg-today'), b = $('#mg-all'); if (a) a.textContent = m.today; if (b) b.textContent = m.sheep;
      h.path = [{ x: SG.gate, y: p.t - 10 }];
    } }
  } else if (h.q.length) {
    var tg = h.q[0];
    if (sgGo(h, tg.x - tg.dir * 4, tg.y + 1, dt, sp)) { h.q.shift(); tg.st = 'carried'; tg.bub = ''; h.carry = tg; h.path = [{ x: SG.gate, y: p.t - 12 }, { x: SG.gate, y: p.t + 14 }]; sgBaa(false); }
  } else if (h.path.length) { if (sgGo(h, h.path[0].x, h.path[0].y, dt, sp)) h.path.shift(); }
  else { h.step = 0; h.dir = 1; }
}
function sgSheep(g, s, t) {
  var x = Math.round(s.x) - 7, y = Math.round(s.y) - 10 - (s.hop > 0 ? Math.round(Math.sin(s.hop * 9) * 2 + 1) : 0), f = s.dir < 0;
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + 2, Math.round(s.y), 13, 2);
  var w = Math.floor(s.step * 2) % 2, legs = w ? [2, 5, 8, 11] : [3, 4, 9, 10];
  g.fillStyle = '#2f2622'; legs.forEach(function (lx) { g.fillRect(f ? x + 15 - lx : x + 1 + lx, y + 8, 1, 2); });
  if (!sgPic(g, 'SHEEP_BODY', f ? x + 3 : x, y - 1, 14, 9, f)) sgMap(g, SHEEP_BODY, f ? x + 3 : x, y, f);
  var hy = s.graze ? 4 : 0, hx = f ? x - 1 : x + 11;
  // update 61: the painted body is narrower than the old code-drawn one, so its head sits further in (it floated off before)
  if (!sgPic(g, 'SHEEP_HEAD', f ? x + 3 : x + 7, y + 1 + hy, 7, 6, f)) sgMap(g, SHEEP_HEAD, hx, y + hy, f);
  if (sgClickable(s) && !SG.cut) { g.fillStyle = 'rgba(255,224,102,' + (0.45 + 0.35 * Math.sin(t * 6)).toFixed(2) + ')'; g.fillRect(x + 2, Math.round(s.y) + 1, 13, 1); }
  if (s.picked && s.st !== 'carried') { g.fillStyle = '#ffd34d'; g.fillRect(Math.round(s.x) - 1, y - 6 + (Math.floor(t * 3) % 2), 3, 3); }
  if (s.bubT > 0 && s.bub) sgBubble(g, Math.round(s.x), y - 2, s.bub.length > 1 ? s.bub[0] : s.bub);
}
function sgBubble(g, x, y, ch) {
  g.fillStyle = '#fff'; g.fillRect(x - 4, y - 9, 9, 8); g.fillRect(x - 1, y - 1, 2, 2); g.fillStyle = '#2b2b2b'; g.fillRect(x - 4, y - 10, 9, 1); g.fillRect(x - 5, y - 9, 1, 8); g.fillRect(x + 5, y - 9, 1, 8); g.fillRect(x - 4, y - 1, 3, 1); g.fillRect(x + 1, y - 1, 4, 1);
  g.fillStyle = ch === '♥' ? '#e8323c' : ch === '!' ? '#e8323c' : '#2b2b2b'; g.font = 'bold 7px monospace'; g.textAlign = 'center'; g.fillText(ch, x + 0.5, y - 2);
}
function sgShepherd(g, h, t) {
  var x = Math.round(h.x) - 7, moving = h.step > 0 && (h.q.length || h.carry || h.path.length), bob = moving ? Math.floor(h.step * 2) % 2 : 0, y = Math.round(h.y) - 24 - bob, f = h.dir < 0;
  var gl = g.createRadialGradient(x + 7, y + 8, 1, x + 7, y + 8, 20); gl.addColorStop(0, 'rgba(255,236,150,.5)'); gl.addColorStop(1, 'rgba(255,236,150,0)'); g.fillStyle = gl; g.fillRect(x - 14, y - 12, 42, 44);
  g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x + 2, Math.round(h.y) - 1, 11, 2);
  g.strokeStyle = 'rgba(232,192,80,.85)'; g.lineWidth = 1; g.beginPath(); g.arc(x + 7, y + 4, 6.5, 0, 6.3); g.stroke(); // halo
  if (h.carry) sgSheep(g, { x: h.x, y: y + 12, dir: h.dir, step: 0, graze: false, hop: 0 }, t); // across the shoulders, behind the head
  if (sgPic(g, 'SHEP', x, y + 1, 14, 23, f)) return; // Wave's painting already holds the staff
  sgMap(g, SHEP, x, y, f);
  var w = Math.floor(h.step * 2) % 2; g.fillStyle = '#7a4f28'; g.fillRect(x + (moving && w ? 2 : 3), y + 23, 2, 1); g.fillRect(x + (moving && !w ? 10 : 9), y + 23, 2, 1);
  var sx = f ? x - 1 : x + 14; g.fillStyle = '#7a4f28'; g.fillRect(sx, y + 3, 1, 21); g.fillStyle = '#8d5e31'; g.fillRect(sx, y + 1, 1, 2); g.fillRect(f ? sx + 1 : sx - 1, y, 1, 1); g.fillRect(f ? sx + 2 : sx - 2, y + 1, 1, 2); g.fillRect(f ? sx + 1 : sx - 1, y + 3, 1, 1);
}
function sgCut(g) {
  var c = SG.cut, a;
  if (c.ph === 'in') { a = Math.min(1, c.t / 0.9); g.fillStyle = 'rgba(0,0,0,' + a.toFixed(3) + ')'; g.fillRect(0, 0, SG.W, SG.H); return; }
  if (c.ph === 'back') { a = 1 - Math.min(1, c.t / 0.8); g.fillStyle = 'rgba(0,0,0,' + a.toFixed(3) + ')'; g.fillRect(0, 0, SG.W, SG.H); return; }
  g.fillStyle = '#000'; g.fillRect(0, 0, SG.W, SG.H);
  var vis = c.ph === 'show' ? Math.min(1, c.t / 0.8) : 1 - Math.min(1, c.t / 0.8), img = mgCutPic();
  g.globalAlpha = vis; if (img.complete && img.naturalWidth) g.drawImage(img, 14, 52);
  g.strokeStyle = '#c8a25a'; g.lineWidth = 2; g.strokeRect(13, 51, 122, 138);
  mgText(g, 'A sheep ran away...', 226, 40, '#ffe9a8', 9);
  g.font = '8px monospace'; g.textAlign = 'left'; g.fillStyle = '#f4ead2';
  var words = ('“' + c.w[0] + '”').split(' '), line = '', ly = 72;
  words.forEach(function (wd) { if ((line + ' ' + wd).length > 27) { g.fillText(line, 146, ly); ly += 11; line = wd; } else line = line ? line + ' ' + wd : wd; });
  if (line) g.fillText(line, 146, ly);
  g.fillStyle = '#c8a25a'; g.fillText('Jesus, ' + c.w[1], 146, ly + 16);
  if (c.ph === 'show' && c.t > 2) { g.fillStyle = 'rgba(255,255,255,' + (0.5 + 0.4 * Math.sin(SG.t * 4)).toFixed(2) + ')'; g.fillText('He brings them all home. Tap.', 146, 214); }
  g.globalAlpha = 1;
}
function sgDraw() {
  var cv = mgCanvas('sheep'); if (!cv) return false;
  var g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  if (SG.cut && SG.cut.ph !== 'in' && SG.cut.ph !== 'back') { sgCut(g); return true; }
  var bgc = gemBg('sheep') || SG.bg || (SG.bg = sgBackground()); g.drawImage(bgc, 0, 0);
  var list = SG.sheep.filter(function (s) { return s.st !== 'carried' && s.st !== 'gone'; }).map(function (s) { return { y: s.y, d: function () { sgSheep(g, s, SG.t); } }; });
  list.push({ y: SG.sh.y, d: function () { sgShepherd(g, SG.sh, SG.t); } });
  list.sort(function (a, b) { return a.y - b.y; }).forEach(function (o) { o.d(); });
  var p = SG.pen; if (bgc !== SG.bg) g.drawImage(bgc, p.l - 6, p.b - 7, p.r - p.l + 14, 14, p.l - 6, p.b - 7, p.r - p.l + 14, 14); else sgRail(g, p.l, p.b, p.r + 2); // the front rail stays in front of the sheep
  SG.fx.forEach(function (e) { mgText(g, e.s, e.x, e.y, '#fff6b0', 8); });
  if (SG.cut) sgCut(g);
  return true;
}
function sgFrame(now) {
  SG.raf = 0; if (tab !== 'games' || mgOpen !== 'sheep' || document.hidden) return;
  var dt = Math.max(0, Math.min(0.05, (now - SG.last) / 1000)); SG.last = now;
  sgUpdate(dt); if (!sgDraw()) return;
  SG.raf = requestAnimationFrame(sgFrame);
}
function sgStart() {
  if (!SG.sheep) sgInit();
  mgBind('sheep', function (k, x, y) { if (k === 'down') sgTap(x, y); });
  sgDraw(); if (!SG.raf) { SG.last = performance.now(); SG.raf = requestAnimationFrame(sgFrame); }
}

/* The True Vine (John 15). Golden sap rises from the trunk into the connected branches and ripens their
   grapes. Tap ripe clusters to harvest. Now and then a branch withers (drains the vine's vigor until you
   tap it to prune it; a new shoot grows back) or works loose and drifts away (drag it back to the trunk to
   graft it, or it is lost). 90-second rounds; stars at 20 / 30 / 40 fruit; the round ends early if vigor
   runs out. */
var VN = { W: 320, H: 240, raf: 0, last: 0, st: 'ready', bg: null, len: 90, stars: [20, 30, 40], tx: 160 };
var VN_SLOTS = [ // where branches leave the trunk: y on the trunk, side, angle up from flat, length
  [196, -1, 0.35, 92], [172, -1, 0.75, 86], [150, -1, 1.15, 70], [128, -1, 1.45, 46],
  [186, 1, 0.3, 96], [162, 1, 0.7, 88], [140, 1, 1.1, 72], [122, 1, 1.4, 50]
];
function vnBase(i) { var sl = VN_SLOTS[i], y = sl[0]; return { x: VN.tx + sl[1] * (3 + (230 - y) * -0.02 + 5), y: y }; }
function vnPts(b) { // a gently curving branch from its base to its tip
  var sl = VN_SLOTS[b.i], o = vnBase(b.i), L = sl[3] * b.grow, a = sl[2], dx = sl[1] * Math.cos(a) * L, dy = -Math.sin(a) * L, pts = [];
  for (var k = 0; k <= 12; k++) { var t = k / 12, sag = Math.sin(t * Math.PI) * 8 * sl[1] * (a < 1 ? -0.6 : 0.5); pts.push({ x: o.x + b.ox + dx * t + (a < 1 ? 0 : sag), y: o.y + b.oy + dy * t + (a < 1 ? -sag * sl[1] * 0.6 : 0) }); }
  return pts;
}
function vnAt(b, t) { t = Math.max(0, Math.min(1, t || 0)); var p = vnPts(b), f = t * 12, k = Math.min(11, Math.floor(f)), r = f - k; return { x: p[k].x + (p[k + 1].x - p[k].x) * r, y: p[k].y + (p[k + 1].y - p[k].y) * r }; }
function vnNew(i, grown) { return { i: i, st: 'ok', grow: grown ? 1 : 0.05, ox: 0, oy: 0, vx: 0, vy: 0, drift: 0, cl: [{ t: 0.55, r: grown ? Math.random() * 0.7 : 0 }, { t: 0.92, r: grown ? Math.random() * 0.7 : 0 }], wt: 0 }; }
function vnReset() { VN.st = 'play'; VN.t = 0; VN.fruit = 0; VN.vig = 1; VN.next = 5; VN.fx = []; VN.drag = null; VN.br = VN_SLOTS.map(function (s, i) { return i === 3 || i === 7 ? null : vnNew(i, true); }); VN.regrow = {}; }
function vnPop(x, y, s, c) { VN.fx.push({ x: x, y: y, t: 1, s: s, c: c || '#fff6b0' }); }
function vnEvent() {
  var ok = VN.br.filter(function (b) { return b && b.st === 'ok' && b.grow >= 1 && b !== (VN.drag && VN.drag.b); }); if (!ok.length) return;
  var b = ok[Math.random() * ok.length | 0];
  if (Math.random() < 0.6) { b.st = 'dry'; b.wt = 0; vnPop(vnAt(b, 0.6).x, vnAt(b, 0.6).y - 8, 'WITHERING', '#d8b48a'); }
  else { b.st = 'loose'; b.drift = 0; var sl = VN_SLOTS[b.i]; b.vx = sl[1] * sgRand(5, 8); b.vy = sgRand(-3, 4); vnPop(vnAt(b, 0.3).x, vnAt(b, 0.3).y - 8, 'COMING LOOSE!', '#9fe07a'); }
  if (S.sound) tone(300, 220, 0.15, 'triangle', 0.03);
}
function vnUpdate(dt) {
  if (VN.st !== 'play') return;
  VN.t += dt; VN.fx = VN.fx.filter(function (e) { e.t -= dt; e.y -= 12 * dt; return e.t > 0; });
  VN.next -= dt; if (VN.next <= 0) { vnEvent(); VN.next = sgRand(3.5, 6.5) * (1 - Math.min(0.4, VN.t / VN.len * 0.4)); }
  var dry = 0;
  VN.br.forEach(function (b, i) {
    if (!b) { VN.regrow[i] = (VN.regrow[i] || 0) + dt; if (VN.regrow[i] > 3) { VN.br[i] = vnNew(i, false); VN.regrow[i] = 0; } return; }
    if (b.grow < 1) b.grow = Math.min(1, b.grow + dt / 4);
    if (b.st === 'ok') { var sap = b.grow >= 1 ? 1 : 0.3; b.cl.forEach(function (c) { if (c.r < 1) c.r = Math.min(1, c.r + dt * sap / sgRand(5, 7)); }); }
    else if (b.st === 'dry') { dry++; b.wt += dt; b.cl.forEach(function (c) { c.r = Math.max(0, c.r - dt * 0.3); }); }
    else if (b.st === 'loose') {
      if (!VN.drag || VN.drag.b !== b) { b.drift += dt; b.ox += b.vx * dt; b.oy += b.vy * dt + Math.sin(VN.t * 2 + i) * 2 * dt; }
      b.cl.forEach(function (c) { c.r = Math.max(0, c.r - dt * 0.12); });
      if (b.drift > 9) { var p = vnAt(b, 0.5); vnPop(p.x, p.y, 'LOST', '#ffb0a0'); VN.br[i] = null; }
    }
  });
  VN.vig = Math.max(0, Math.min(1, VN.vig + (dry ? -0.035 * dry : 0.01) * dt));
  if (VN.vig <= 0 || VN.t >= VN.len) vnEnd();
}
function vnStarsFor(n) { return VN.stars.filter(function (s) { return n >= s; }).length; }
function vnEnd() {
  VN.st = 'done'; VN.endT = performance.now(); VN.drag = null; var m = ensureMini(), st = vnStarsFor(VN.fruit);
  m.grapes = (m.grapes || 0) + VN.fruit; VN.best = VN.fruit > (m.vineBest || 0); if (VN.best) m.vineBest = VN.fruit;
  VN.rw = mgReward(st * 2, st * 3, 'F'); persist();
  if (S.sound) { tone(520, 780, 0.18, 'triangle', 0.04); tone(780, 1040, 0.22, 'triangle', 0.04, 0.15); }
  var el = document.querySelector('.mg .sec-head .sub'); if (el) el.innerHTML = MGI.vine.stats(m);
}
function vnSegDist(b, x, y) { var p = vnPts(b), best = 99; for (var k = 0; k < 12; k++) { var a = p[k], c = p[k + 1], vx = c.x - a.x, vy = c.y - a.y, l = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / l)); best = Math.min(best, Math.hypot(a.x + vx * t - x, a.y + vy * t - y)); } return best; }
function vnInput(k, x, y) {
  if (VN.st === 'ready') { if (k === 'down') vnReset(); return; }
  if (VN.st === 'done') { if (k === 'down' && performance.now() - VN.endT > 900) vnReset(); return; }
  if (k === 'down') {
    // ripe grapes first, then a dry branch to prune, then a loose branch to drag
    var hit = null; VN.br.forEach(function (b) { if (!b || b.st !== 'ok') return; b.cl.forEach(function (c) { if (c.r >= 1) { var p = vnAt(b, c.t); if (Math.hypot(p.x - x, p.y + 7 - y) < 10) hit = { b: b, c: c, p: p }; } }); });
    if (hit) { hit.c.r = 0; VN.fruit++; vnPop(hit.p.x, hit.p.y, '+1', '#e2b0ff'); if (S.sound) tone(800 + VN.fruit * 10, 1300, 0.08, 'triangle', 0.035); return; }
    var dry = VN.br.filter(function (b) { return b && b.st === 'dry' && vnSegDist(b, x, y) < 9; })[0];
    if (dry) { var pp = vnAt(dry, 0.5); VN.br[dry.i] = null; VN.regrow[dry.i] = 0; vnPop(pp.x, pp.y, 'PRUNED ✂', '#fff'); VN.snip = { x: pp.x, y: pp.y, t: 0.5 }; if (S.sound) { noise(0.06, 0.06, 0, 5000); tone(1200, 600, 0.06, 'square', 0.03); } return; }
    var lo = VN.br.filter(function (b) { return b && b.st === 'loose' && vnSegDist(b, x, y) < 12; })[0];
    if (lo) VN.drag = { b: lo, x: x, y: y };
  } else if (k === 'move' && VN.drag) { var d = VN.drag; d.b.ox += x - d.x; d.b.oy += y - d.y; d.x = x; d.y = y; }
  else if (k === 'up' && VN.drag) {
    var b = VN.drag.b; VN.drag = null;
    if (Math.hypot(b.ox, b.oy) < 16) { b.ox = 0; b.oy = 0; b.st = 'ok'; b.drift = 0; var q = vnBase(b.i); vnPop(q.x, q.y - 6, 'GRAFTED!', '#9fe07a'); if (S.sound) { tone(600, 900, 0.1, 'triangle', 0.04); tone(900, 1200, 0.12, 'triangle', 0.04, 0.08); } }
  }
}
function vnBackground() {
  var c = document.createElement('canvas'); c.width = VN.W; c.height = VN.H; var g = c.getContext('2d'), i, x, y, seed = 31, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  g.fillStyle = '#7fa44a'; g.fillRect(0, 0, VN.W, VN.H);
  // soil terraces with furrows, held up by dry-stone walls
  [[34, 40], [96, 52], [168, 44]].forEach(function (tr) {
    g.fillStyle = '#8a5f3a'; g.fillRect(0, tr[0], VN.W, tr[1]);
    for (y = tr[0] + 4; y < tr[0] + tr[1] - 4; y += 6) { g.fillStyle = '#76502f'; g.fillRect(0, y, VN.W, 2); g.fillStyle = '#9a6d45'; g.fillRect(0, y + 2, VN.W, 1); }
    for (i = 0; i < 30; i++) { g.fillStyle = '#5f8f35'; x = rnd() * VN.W | 0; g.fillRect(x, tr[0] + 3 + (rnd() * (tr[1] - 6) | 0), 2, 2); }
    var wy = tr[0] + tr[1]; for (x = -6; x < VN.W; x += 12) { var o = (Math.floor(x / 12) % 2) * 6; g.fillStyle = '#8f8a82'; g.fillRect(x + o, wy, 11, 5); g.fillStyle = '#b3aea5'; g.fillRect(x + o, wy, 11, 1); g.fillStyle = '#6c675f'; g.fillRect(x + o + 10, wy, 1, 5); g.fillStyle = '#9d988f'; g.fillRect(x + 6 - o, wy + 5, 11, 4); g.fillStyle = '#6c675f'; g.fillRect(x + 6 - o, wy + 8, 11, 1); }
  });
  for (i = 0; i < 160; i++) { g.fillStyle = rnd() < 0.5 ? '#6d9440' : '#95b85c'; x = rnd() * VN.W | 0; y = rnd() * VN.H | 0; if ((y > 34 && y < 83) || (y > 96 && y < 157) || (y > 168 && y < 221)) continue; g.fillRect(x, y, 1, 2); }
  var fl = ['#f4d03f', '#fff', '#8fb3ff', '#f7a8c4']; for (i = 0; i < 30; i++) { x = rnd() * VN.W | 0; y = [rnd() * 30, 86 + rnd() * 8, 160 + rnd() * 6, 226 + rnd() * 12][i % 4] | 0; g.fillStyle = fl[i % 4]; g.fillRect(x, y, 2, 1); }
  // the old root stock
  g.fillStyle = '#4a3220'; for (i = 0; i < 7; i++) { var a = Math.PI * (0.05 + i * 0.15), l = 14 + rnd() * 12; for (var k = 0; k < l; k++) g.fillRect(VN.tx + Math.cos(a) * k * (i % 2 ? 1 : -1) | 0, 228 + Math.sin(a) * k * 0.25 | 0, 2, 2); }
  return c;
}
// the old root stock under the trunk, drawn onto Wave's painted vineyard too
function vnRoots(g) { var seed = 77, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; g.fillStyle = '#4a3220'; for (var i = 0; i < 7; i++) { var a = Math.PI * (0.05 + i * 0.15), l = 14 + rnd() * 12; for (var k = 0; k < l; k++) g.fillRect(VN.tx + Math.cos(a) * k * (i % 2 ? 1 : -1) | 0, 228 + Math.sin(a) * k * 0.25 | 0, 2, 2); } }
function vnLine(g, a, b, w, col) { var n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y))); g.fillStyle = col; for (var k = 0; k <= n; k++) g.fillRect(Math.round(a.x + (b.x - a.x) * k / n - w / 2), Math.round(a.y + (b.y - a.y) * k / n - w / 2), w, w); }
function vnGrapes(g, x, y, r, dead) {
  x = Math.round(x); y = Math.round(y);
  var rows = r < 0.35 ? [2, 1] : r < 0.7 ? [3, 2, 1] : [4, 3, 3, 2, 1], col = dead ? '#6b5a4a' : r >= 1 ? '#6a2f8f' : r > 0.6 ? '#8a5aa8' : '#8fbf5a', hi = dead ? '#7d6b5a' : r >= 1 ? '#b37be0' : r > 0.6 ? '#b28ad0' : '#bfe08a';
  g.fillStyle = '#4f7a2a'; g.fillRect(x, y, 1, 2);
  rows.forEach(function (n, j) { for (var k = 0; k < n; k++) { var gx = x - n + 1 + k * 2, gy = y + 2 + j * 2; g.fillStyle = col; g.fillRect(gx, gy, 2, 2); g.fillStyle = hi; g.fillRect(gx, gy, 1, 1); } });
  if (r >= 1 && !dead && Math.floor(VN.t * 4 + x) % 4 === 0) { g.fillStyle = '#fff7b0'; g.fillRect(x + 4, y + 1, 1, 1); g.fillRect(x - 4, y + 5, 1, 1); }
}
function vnBranch(g, b) {
  var p = vnPts(b), st = b.st, wood = st === 'dry' ? '#5a4a3c' : st === 'loose' ? '#7a5a34' : '#6b4524', glow = VN.drag && VN.drag.b === b;
  if (st === 'loose') { g.globalAlpha = 0.85 + 0.15 * Math.sin(VN.t * 6); }
  for (var k = 0; k < 12; k++) vnLine(g, p[k], p[k + 1], k < 3 ? 4 : k < 7 ? 3 : 2, wood);
  if (st !== 'dry') for (var k2 = 0; k2 < 12; k2 += 3) { g.fillStyle = st === 'loose' ? '#9a7a4a' : '#8a5f34'; g.fillRect(Math.round(p[k2].x), Math.round(p[k2].y) - 1, 1, 1); }
  if (st === 'ok' && b.grow >= 1) { var ph = (VN.t * 0.8 + b.i * 0.13) % 1, q = vnAt(b, ph); g.fillStyle = 'rgba(255,214,90,.9)'; g.fillRect(Math.round(q.x), Math.round(q.y) - 1, 2, 1); }
  if (st === 'dry') { // bare twigs and a couple of dead leaves
    [0.35, 0.6, 0.85].forEach(function (t, j) { var q = vnAt(b, t); vnLine(g, q, { x: q.x + (j % 2 ? 5 : -4), y: q.y - 6 }, 1, '#4a3c30'); });
    var d = vnAt(b, 0.7); g.fillStyle = '#9a6a3a'; g.fillRect(Math.round(d.x) + 2, Math.round(d.y) + 2, 2, 2);
  } else {
    [0.18, 0.3, 0.42, 0.66, 0.78, 0.88, 1].forEach(function (t, j) { // grape leaves: five-lobed, alternating sides
      if (t > b.grow + 0.02 && b.grow < 1) return; var q = vnAt(b, Math.min(t, 1)), s = j % 2 ? 1 : -1, x = Math.round(q.x) + s * 2, y = Math.round(q.y) - (j % 2 ? 5 : 2), lc = st === 'loose' ? '#8fae5a' : '#3f8f32', lm = st === 'loose' ? '#a3bf72' : '#58a83e', lh = st === 'loose' ? '#c2d69a' : '#86cf5e';
      g.fillStyle = lc; g.fillRect(x - 3, y - 1, 7, 3); g.fillRect(x - 2, y - 3, 5, 2); g.fillRect(x - 1, y + 2, 3, 1); g.fillRect(x - 4, y - 2, 1, 1); g.fillRect(x + 4, y - 2, 1, 1); g.fillRect(x, y - 4, 1, 1);
      g.fillStyle = lm; g.fillRect(x - 2, y - 2, 5, 3); g.fillStyle = lh; g.fillRect(x - 1, y - 2, 2, 1); g.fillRect(x, y - 1, 1, 2); g.fillStyle = '#2f6d26'; g.fillRect(x, y + 1, 1, 1);
    });
    if (b.grow >= 1) b.cl.forEach(function (c) { var q = vnAt(b, c.t); vnGrapes(g, q.x, q.y, c.r, st !== 'ok' && c.r < 0.3); });
  }
  if (glow || st === 'loose') { var o = vnBase(b.i); g.strokeStyle = 'rgba(159,224,122,' + (0.4 + 0.3 * Math.sin(VN.t * 5)).toFixed(2) + ')'; g.setLineDash([2, 2]); g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(p[0].x, p[0].y); g.stroke(); g.setLineDash([]); g.strokeStyle = 'rgba(159,224,122,.6)'; g.strokeRect(o.x - 3, o.y - 3, 6, 6); }
  g.globalAlpha = 1;
}
function vnTrunk(g) {
  var tx = VN.tx, pulse = 0.35 + 0.25 * Math.sin(VN.t * 3);
  for (var y = 118; y <= 230; y++) { var w = Math.round(5 + (y - 118) * 0.07 + Math.sin(y / 6) * 1.2), off = Math.round(Math.sin(y / 14) * 3); g.fillStyle = '#5c3b22'; g.fillRect(tx - w + off, y, w * 2, 1); g.fillStyle = '#7a5232'; g.fillRect(tx - w + off + 1, y, Math.max(1, w - 2), 1); g.fillStyle = '#3e2716'; if (y % 7 < 2) g.fillRect(tx - 2 + off + ((y / 7 | 0) % 3) * 2, y, 2, 1); }
  g.fillStyle = 'rgba(255,210,90,' + pulse.toFixed(2) + ')'; for (var y2 = 120; y2 < 228; y2 += 2) { var o2 = Math.round(Math.sin(y2 / 14) * 3 + Math.sin(y2 / 5) * 2); g.fillRect(tx + o2, y2, 1, 2); }
  var sp = 230 - ((VN.t * 40) % 112); g.fillStyle = '#ffe9a0'; g.fillRect(tx + Math.round(Math.sin(sp / 14) * 3) - 1, Math.round(sp), 3, 3);
}
function vnDraw() {
  var cv = mgCanvas('vine'); if (!cv) return false; var g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  g.drawImage(gemBg('vine', vnRoots) || VN.bg || (VN.bg = vnBackground()), 0, 0);
  if (!VN.br) VN.br = VN_SLOTS.map(function (s, i) { return i === 3 || i === 7 ? null : vnNew(i, true); });
  VN.t = VN.t || 0;
  vnTrunk(g);
  VN.br.forEach(function (b) { if (b && b.st !== 'loose') vnBranch(g, b); });
  VN.br.forEach(function (b) { if (b && b.st === 'loose') vnBranch(g, b); });
  sgShepherd(g, { x: 122, y: 232, dir: 1, step: 0, q: [], carry: null, path: [] }, VN.t);
  if (VN.snip && VN.snip.t > 0) { VN.snip.t -= 1 / 60; var s = VN.snip; g.fillStyle = '#d8d8d8'; g.fillRect(Math.round(s.x) - 3, Math.round(s.y) - 3, 2, 2); g.fillRect(Math.round(s.x) + 1, Math.round(s.y) - 3, 2, 2); g.fillRect(Math.round(s.x) - 1, Math.round(s.y) - 1, 2, 2); g.fillStyle = '#b8323a'; g.fillRect(Math.round(s.x) - 4, Math.round(s.y) + 1, 2, 3); g.fillRect(Math.round(s.x) + 2, Math.round(s.y) + 1, 2, 3); }
  (VN.fx || []).forEach(function (e) { mgText(g, e.s, e.x, e.y, e.c, 8); });
  var f = VN.fruit || 0, nx = VN.stars.filter(function (s) { return f < s; })[0] || VN.stars[2], left = Math.max(0, Math.ceil(VN.len - (VN.t || 0)));
  mgBar(g, 8, 10, 110, f / nx, '#a46ad8', 'FRUIT ' + f + ' / ' + nx + '  ' + '★'.repeat(vnStarsFor(f)) + '☆'.repeat(3 - vnStarsFor(f)));
  var vg = VN.vig == null ? 1 : VN.vig; mgBar(g, 202, 10, 110, vg, vg < 0.35 ? '#e8503c' : '#6fcf4a', 'VINE VIGOR ' + Math.round(vg * 100) + '%');
  if (VN.st === 'play') mgText(g, Math.floor(left / 60) + ':' + pad(left % 60), 160, 16, left <= 10 ? '#ffb0a0' : '#fff', 9);
  if (VN.st === 'ready') { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, VN.W, VN.H); mgText(g, 'THE TRUE VINE', 160, 70, '#e2c4ff', 16); mgText(g, 'Tap ripe purple grapes to harvest.', 160, 94, '#fff', 8); mgText(g, 'Tap WITHERED branches to prune them.', 160, 108, '#d8b48a', 8); mgText(g, 'DRAG loose branches back to the trunk to graft.', 160, 122, '#9fe07a', 8); mgText(g, 'Every branch that beareth fruit, he purgeth it. (John 15:2)', 160, 142, '#ffe9a8', 7); mgText(g, 'Tap to begin!', 160, 164, '#fff', 9); }
  if (VN.st === 'done') { var st = vnStarsFor(VN.fruit); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, 0, VN.W, VN.H); mgText(g, VN.vig <= 0 ? 'THE VINE GREW FAINT' : 'HARVEST TIME', 160, 78, '#e2c4ff', 16); mgText(g, '★'.repeat(st) + '☆'.repeat(3 - st), 160, 100, '#ffe066', 16); mgText(g, VN.fruit + ' clusters' + (VN.best ? ' · NEW BEST!' : ''), 160, 120, '#fff', 9); if (VN.rw) mgText(g, VN.rw, 160, 136, '#fff6b0', 9); mgText(g, 'I am the vine, ye are the branches. (John 15:5)', 160, 156, '#ffe9a8', 7); mgText(g, 'Tap to tend it again', 160, 174, '#fff', 8); }
  return true;
}
function vnFrame(now) { VN.raf = 0; if (tab !== 'games' || mgOpen !== 'vine' || document.hidden) return; var dt = Math.max(0, Math.min(0.05, (now - VN.last) / 1000)); VN.last = now; if (VN.st !== 'play') VN.t = (VN.t || 0) + dt; vnUpdate(dt); if (!vnDraw()) return; VN.raf = requestAnimationFrame(vnFrame); }
function vnStart() { mgBind('vine', vnInput); vnDraw(); if (!VN.raf) { VN.last = performance.now(); VN.raf = requestAnimationFrame(vnFrame); } }

/* David's Sling (1 Samuel 17). Update 61, Wave's design: Goliath has 100 HP and walks 12 steps toward David,
   one step with every stone (and one more if you wait too long). Stones never run out. A needle spins around a ring:
   press SLING in the green for a stone to the forehead, yellow glances off the armor, the rest misses. Every green
   makes the next needle a little faster. Easy: slow needle, wide green (50) and yellow (25). Normal: fast needle that
   changes direction at random, small green (20), yellow 10. Hard: the Normal needle, no yellow, and it takes 3 greens
   in a row to load one stone (25). Goliath reaches David at step 12: the battle is lost. */
var SL = { W: 320, H: 240, raf: 0, last: 0, st: 'ready' }, SL_HP = 100, SL_STEPS = 12, SL_WAIT = 6;
function slDiff() { var d = ensureMini().slingDiff; return SL_DIFF[d] ? d : 'e'; }
function slZones() {
  var D = SL_DIFF[SL.d], z = [], tries = 0;
  while (z.length < D.zones && tries++ < 200) { var c = sgRand(0.9, Math.PI * 2 - 0.5); if (z.every(function (o) { return Math.abs(o.c - c) > D.gw + D.pad * 2 + 0.15; })) z.push({ c: c, w: D.gw }); }
  SL.zones = z; SL.ang = 0; SL.dirn = 1; SL.flip = sgRand(0.5, 1.4);
}
function slGy() { return 92 + Math.round((SL.steps || 0) * 7.5); } // where Goliath stands: further down the valley with every step
function slReset() { SL.d = slDiff(); SL.st = 'aim'; SL.hp = SL_HP; SL.steps = 0; SL.load = 0; SL.boost = 0; SL.wait = SL_WAIT; SL.t = 0; SL.stone = null; SL.frz = null; SL.hold = 0; SL.fx = []; SL.fall = 0; SL.shake = 0; SL.rw = ''; slZones(); }
function slSpd() { var D = SL_DIFF[SL.d]; return D.spd * (1 + 0.07 * Math.min(10, SL.boost || 0)); } // every green: a little faster
function slThrow() {
  if (SL.st === 'ready') { slReset(); return; }
  if (SL.st === 'won' || SL.st === 'lost') { if (performance.now() - SL.endT > 900) slReset(); return; }
  if (SL.st !== 'aim' || SL.stone || SL.frz) return;
  var D = SL_DIFF[SL.d], q = 0, side = Math.random() < 0.5 ? -1 : 1;
  SL.zones.forEach(function (z) { var d = Math.abs(SL.ang - z.c); if (d <= z.w / 2) q = 2; else if (D.pad && d <= z.w / 2 + D.pad && q < 1) q = 1; });
  if (q === 2) SL.boost = (SL.boost || 0) + 1;
  SL.frz = { a: SL.ang, q: q }; SL.wait = SL_WAIT;
  if (D.hits && q === 2 && SL.load + 1 < D.hits) { // Hard: load the sling, green by green
    SL.load++; SL.hold = 0.45; if (S.sound) tone(600 + SL.load * 160, 700 + SL.load * 160, 0.07, 'triangle', 0.03); return;
  }
  SL.load = 0; SL.stone = { t: 0, q: q, side: side }; SL.lastHit = q;
  if (S.sound) { noise(0.12, 0.05, 0, 3000); tone(500, 900, 0.08, 'triangle', 0.03); }
}
function slStep() { // Goliath takes a step. At step 12 he reaches David
  SL.steps++; SL.shake = Math.max(SL.shake, 0.12); if (S.sound) noise(0.1, 0.06, 0, 300);
  if (SL.steps >= SL_STEPS) { SL.st = 'lost'; SL.endT = performance.now(); SL.frz = null; SL.stone = null; if (S.sound) tone(220, 110, 0.4, 'sawtooth', 0.03); return true; }
  return false;
}
function slUpdate(dt) {
  SL.t += dt; if (SL.shake > 0) SL.shake -= dt;
  SL.fx = (SL.fx || []).filter(function (e) { e.t -= dt; e.y -= 10 * dt; return e.t > 0; });
  if (SL.st === 'won') { SL.fall = Math.min(1, SL.fall + dt * 1.4); return; }
  if (SL.st !== 'aim') return;
  var D = SL_DIFF[SL.d], T = Math.PI * 2;
  if (SL.frz && !SL.stone) { SL.hold -= dt; if (SL.hold <= 0) { SL.frz = null; slZones(); } return; } // needle stays frozen so you can see where it stopped
  if (!SL.stone) {
    SL.wait -= dt; if (SL.wait <= 0) { SL.wait = SL_WAIT; SL.fx.push({ x: 160, y: slGy() - 70, t: 1, s: 'HE ADVANCES!', c: '#ffb0a0' }); if (slStep()) return; }
    var sp = slSpd();
    if (D.chaos) { SL.flip -= dt; SL.ang += SL.dirn * T * sp * dt; if (SL.flip <= 0) { SL.dirn *= -1; SL.flip = sgRand(0.5, 1.4); } SL.ang = ((SL.ang % T) + T) % T; }
    else SL.ang = (SL.ang + T * sp * dt) % T;
    return;
  }
  var s = SL.stone; s.t += dt / 0.55;
  if (s.t < 1) return;
  SL.stone = null;
  var gy = slGy(), dmg = s.q === 2 ? D.green : s.q === 1 ? D.yellow : 0;
  if (s.q === 2) { SL.shake = 0.45; SL.fx.push({ x: 160, y: gy - 66, t: 1.1, s: 'CRITICAL HIT! -' + dmg, c: '#ffe066' }); if (S.sound) { tone(200, 60, 0.3, 'square', 0.06); noise(0.2, 0.08, 0, 1200); } }
  else if (s.q === 1) { SL.shake = 0.15; SL.fx.push({ x: 160, y: gy - 44, t: 1, s: 'GLANCING BLOW -' + dmg, c: '#ffd08a' }); if (S.sound) tone(900, 700, 0.12, 'square', 0.03); }
  else { SL.fx.push({ x: 160 + s.side * 44, y: gy - 40, t: 1, s: 'MISSED!', c: '#ffb0a0' }); if (S.sound) tone(300, 200, 0.15, 'sawtooth', 0.02); }
  SL.hp = Math.max(0, SL.hp - dmg);
  if (SL.hp <= 0) {
    SL.st = 'won'; SL.frz = null; SL.endT = performance.now(); var m = ensureMini(), key = 'g' + SL.d.toUpperCase(); m[key] = (m[key] || 0) + 1; SL.rw = mgReward(D.xp, D.xp, 'B'); persist();
    var el = document.querySelector('.mg .sec-head .sub'); if (el) el.innerHTML = MGI.sling.stats(m);
    if (S.sound) { tone(520, 780, 0.18, 'triangle', 0.05); tone(780, 1170, 0.3, 'triangle', 0.05, 0.18); } return;
  }
  if (slStep()) return;
  SL.hold = 0.9;
}
function slBackground() {
  var c = document.createElement('canvas'); c.width = SL.W; c.height = SL.H; var g = c.getContext('2d'), i, x, seed = 23, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  var sky = g.createLinearGradient(0, 0, 0, 40); sky.addColorStop(0, '#9ec3e6'); sky.addColorStop(1, '#e8e2cf'); g.fillStyle = sky; g.fillRect(0, 0, SL.W, 40);
  g.fillStyle = '#d6b989'; g.fillRect(0, 30, SL.W, SL.H - 30);
  for (i = 0; i < 400; i++) { g.fillStyle = rnd() < 0.5 ? '#cbad7b' : '#e0c597'; g.fillRect(rnd() * SL.W | 0, 30 + rnd() * 200 | 0, 2 + rnd() * 4 | 0, 1); }
  for (x = 0; x < SL.W; x++) { var lh = 120 - x * 0.9 + Math.sin(x / 7) * 4, rh = 120 - (SL.W - x) * 0.9 + Math.sin(x / 9) * 4; if (lh > 0) { g.fillStyle = '#a57a4e'; g.fillRect(x, 0, 1, lh); g.fillStyle = '#8c6440'; g.fillRect(x, lh - 3, 1, 3); } if (rh > 0) { g.fillStyle = '#a57a4e'; g.fillRect(x, 0, 1, rh); g.fillStyle = '#8c6440'; g.fillRect(x, rh - 3, 1, 3); } }
  var army = function (x0, y0, col, dir) { for (var k = 0; k < 9; k++) { var ax = x0 + (k % 5) * 7 * dir, ay = y0 + Math.floor(k / 5) * 8; g.fillStyle = col; g.fillRect(ax, ay, 3, 5); g.fillStyle = '#d9a47a'; g.fillRect(ax, ay - 2, 3, 2); g.fillStyle = '#ddd'; g.fillRect(ax + 3, ay - 5, 1, 8); } };
  army(8, 52, '#5a6e9a', 1); army(306, 52, '#8b2a26', -1);
  g.fillStyle = '#3f6fa8'; g.fillRect(0, 196, SL.W, 9); g.fillStyle = '#6fa0d6'; for (i = 0; i < 40; i++) g.fillRect(rnd() * SL.W | 0, 197 + rnd() * 7 | 0, 4, 1);
  for (i = 0; i < 18; i++) { g.fillStyle = '#9a9188'; x = rnd() * SL.W | 0; g.fillRect(x, 193 + (rnd() * 14 | 0), 5, 3); }
  [[0, 160], [296, 170], [10, 215], [292, 222]].forEach(function (b) { for (var k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#6f8a3e' : '#58702f'; g.fillRect(b[0] + rnd() * 16 | 0, b[1] + rnd() * 8 | 0, 5, 4); } });
  return c;
}
function slRing(g, cx, cy, R) {
  var D = SL_DIFF[SL.d || slDiff()], top = -Math.PI / 2;
  g.fillStyle = 'rgba(20,14,8,.55)'; g.beginPath(); g.arc(cx, cy, R + 7, 0, 6.3); g.fill();
  g.lineWidth = 7; g.strokeStyle = '#3a2c1e'; g.beginPath(); g.arc(cx, cy, R, 0, 6.3); g.stroke();
  g.lineWidth = 5; g.strokeStyle = '#8f3a2a'; g.beginPath(); g.arc(cx, cy, R, 0, 6.3); g.stroke();
  (SL.zones || []).forEach(function (z) {
    g.strokeStyle = '#e7b53c'; g.beginPath(); g.arc(cx, cy, R, top + z.c - z.w / 2 - D.pad, top + z.c + z.w / 2 + D.pad); g.stroke();
    g.strokeStyle = '#4fd34a'; g.beginPath(); g.arc(cx, cy, R, top + z.c - z.w / 2, top + z.c + z.w / 2); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, R + 3, top + z.c - z.w / 2, top + z.c + z.w / 2); g.stroke(); g.lineWidth = 5;
  });
  if (SL.frz) { var fa = top + SL.frz.a, fc = SL.frz.q === 2 ? '#7dff6a' : SL.frz.q === 1 ? '#ffd24a' : '#ff6a5a'; g.strokeStyle = fc; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + Math.cos(fa) * 6, cy + Math.sin(fa) * 6); g.lineTo(cx + Math.cos(fa) * (R + 7), cy + Math.sin(fa) * (R + 7)); g.stroke(); g.fillStyle = '#fff'; g.fillRect(Math.round(cx + Math.cos(fa) * (R + 6)) - 1, Math.round(cy + Math.sin(fa) * (R + 6)) - 1, 3, 3); g.lineWidth = 1; mgText(g, SL.frz.q === 2 ? 'GREEN!' : SL.frz.q === 1 ? 'YELLOW' : 'MISS', cx, cy + R + 18, fc, 8); }
  else if (SL.st === 'aim' && !SL.stone) { var a = top + SL.ang; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6); g.lineTo(cx + Math.cos(a) * (R + 6), cy + Math.sin(a) * (R + 6)); g.stroke(); g.fillStyle = '#e8323c'; g.fillRect(Math.round(cx + Math.cos(a) * (R + 5)) - 1, Math.round(cy + Math.sin(a) * (R + 5)) - 1, 3, 3); }
  g.fillStyle = '#e7d3a8'; g.beginPath(); g.arc(cx, cy, 5, 0, 6.3); g.fill(); g.fillStyle = '#6b4a2b'; g.fillRect(cx - 1, cy - 1, 3, 3);
  g.lineWidth = 1;
}
function slDraw() {
  var cv = mgCanvas('sling'); if (!cv) return false; var g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  g.drawImage(gemBg('sling') || SL.bg || (SL.bg = slBackground()), 0, 0);
  var gy = SL.st === 'ready' ? 92 : slGy(), sx = SL.shake > 0 ? Math.round(Math.sin(SL.t * 60) * 2) : 0, gh = GOL.length * 2;
  g.save(); g.translate(160 + sx, gy);
  if (SL.st === 'won') { g.rotate(-SL.fall * 1.45); }
  g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(-18, -2, 36, 4);
  g.scale(2, 2);
  if (!sgPic(g, 'GOL', -9, -28, 18, 28, false)) { // Wave's Goliath carries his own spear and shield
  g.fillStyle = '#7a5a32'; g.fillRect(-8, -31, 1, 28); g.fillStyle = '#d6d6d6'; g.fillRect(-9, -34, 3, 3); g.fillRect(-8, -35, 1, 1); // spear
  sgMap(g, GOL, -9, -28, false, GOL_PAL);
  g.fillStyle = '#9a6a24'; g.beginPath(); g.arc(8, -14, 6, 0, 6.3); g.fill(); g.fillStyle = '#c8963c'; g.beginPath(); g.arc(8, -14, 5, 0, 6.3); g.fill(); g.fillStyle = '#ecc878'; g.fillRect(7, -15, 2, 2); g.fillRect(5, -18, 2, 1); } // shield
  g.restore();
  if (SL.st === 'aim' || SL.st === 'ready') { var hx = 160 + sx, hy = gy - gh + 13; g.strokeStyle = 'rgba(255,224,102,' + (0.5 + 0.3 * Math.sin(SL.t * 5)).toFixed(2) + ')'; g.beginPath(); g.arc(hx, hy, 6, 0, 6.3); g.stroke(); g.fillStyle = '#ffe066'; g.fillRect(hx - 9, hy, 4, 1); g.fillRect(hx + 6, hy, 4, 1); g.fillRect(hx, hy - 9, 1, 4); g.fillRect(hx, hy + 6, 1, 4); }
  var spin = SL.st === 'aim' && !SL.stone, ang = SL.t * 14;
  g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(150, 235, 20, 3);
  g.save(); g.translate(160, 236); g.scale(2, 2); if (!sgPic(g, 'DAVID', -6, -15, 12, 15, false)) sgMap(g, DAVID, -6, -15, false, DAVID_PAL); g.fillStyle = '#5a3a1e';
  if (spin) { g.fillRect(4, -9, 1, 3); g.fillRect(4 + Math.round(Math.cos(ang) * 5), -12 + Math.round(Math.sin(ang) * 2.5), 2, 2); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(4 + Math.round(Math.cos(ang - 0.6) * 5), -12 + Math.round(Math.sin(ang - 0.6) * 2.5), 1, 1); }
  g.restore();
  if (SL.stone) { var s = SL.stone, t = s.t, tx = s.q === 2 ? 160 : s.q === 1 ? 176 : 160 + s.side * 50, ty = s.q === 2 ? gy - gh + 13 : s.q === 1 ? gy - 30 : gy - 40, x0 = 170, y0 = 210; var x = x0 + (tx - x0) * t, y = y0 + (ty - y0) * t - Math.sin(t * Math.PI) * 26; g.fillStyle = '#8f8a84'; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); g.fillStyle = '#c9c4bd'; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 1, 1); }
  slRing(g, 272, 150, 30);
  var D = SL_DIFF[SL.d || slDiff()];
  var hpNow = SL.hp == null ? SL_HP : SL.hp; mgBar(g, 8, 12, 120, hpNow / SL_HP, '#d8432f', 'GOLIATH ' + hpNow + '/' + SL_HP + ' HP · ' + D.name.toUpperCase());
  g.font = 'bold 8px monospace'; g.textAlign = 'left'; g.fillStyle = '#fff'; g.fillText('STEPS', 8, 230); var st = SL.steps || 0; for (var i = 0; i < SL_STEPS; i++) { g.fillStyle = i < st ? '#d8432f' : '#5b5248'; g.fillRect(40 + i * 6, 224, 4, 4); }
  if (D.hits) { g.fillStyle = '#fff'; g.fillText('LOAD', 8, 218); for (var j = 0; j < D.hits; j++) { g.fillStyle = j < (SL.load || 0) ? '#7dff6a' : '#5b5248'; g.fillRect(40 + j * 8, 212, 6, 4); } }
  if (SL.boost) { g.fillStyle = '#ffe066'; g.fillText('SPEED +' + Math.round(7 * Math.min(10, SL.boost)) + '%', 8, 206); }
  (SL.fx || []).forEach(function (e) { mgText(g, e.s, e.x, e.y, e.c, 9); });
  if (SL.st === 'ready') { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, SL.W, SL.H); mgText(g, 'DAVID’S SLING · ' + D.name.toUpperCase(), 160, 86, '#ffe9a8', 13); mgText(g, 'Stop the spinning needle in the GREEN.', 160, 108, '#fff', 8); mgText(g, 'Goliath has 100 HP and walks 12 steps. Fell him first!', 160, 120, '#fff', 8); mgText(g, D.tip, 160, 132, '#ffe066', 8); mgText(g, 'Press SLING to begin!', 160, 152, '#fff', 9); }
  if (SL.st === 'won') { mgText(g, 'THE GIANT FALLS!', 160, 62, '#ffe066', 16); mgText(g, 'The battle is the LORD’s. (1 Sam 17:47)', 160, 80, '#fff', 8); if (SL.rw) mgText(g, SL.rw, 160, 94, '#fff6b0', 9); mgText(g, 'Press SLING for another giant', 160, 108, '#fff', 8); }
  if (SL.st === 'lost') { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, SL.W, SL.H); mgText(g, 'GOLIATH REACHED YOU', 160, 96, '#ffb0a0', 14); mgText(g, 'Take a breath and try again. Press SLING.', 160, 118, '#fff', 8); }
  return true;
}
function slFrame(now) { SL.raf = 0; if (tab !== 'games' || mgOpen !== 'sling' || document.hidden) return; var dt = Math.max(0, Math.min(0.05, (now - SL.last) / 1000)); SL.last = now; slUpdate(dt); if (!slDraw()) return; SL.raf = requestAnimationFrame(slFrame); }
function slStart() { if (SL.st === 'ready') SL.d = slDiff(); mgBind('sling', function (k) { if (k === 'down') slThrow(); }); slDraw(); if (!SL.raf) { SL.last = performance.now(); SL.raf = requestAnimationFrame(slFrame); } }
function slSetDiff(d) { if (!SL_DIFF[d]) return; ensureMini().slingDiff = d; persist(); SL.st = 'ready'; SL.d = d; SL.zones = []; SL.hp = null; SL.steps = 0; SL.load = 0; SL.boost = 0; render(); }
document.addEventListener('pointerdown', function (e) { var bt = e.target.closest && e.target.closest('.mg-big'); if (bt && tab === 'games' && mgOpen === 'sling') { e.preventDefault(); slThrow(); } });
document.addEventListener('keydown', function (e) { if (tab === 'games' && mgOpen === 'sling' && (e.code === 'Space' || e.key === 'Enter') && !/INPUT|TEXTAREA|BUTTON/.test((e.target || {}).tagName || '')) { e.preventDefault(); slThrow(); } });
document.addEventListener('visibilitychange', function () { if (!document.hidden && tab === 'games' && mgOpen && MGI[mgOpen]) MGI[mgOpen].start(); });

/* update 40: Water Walk. "And Peter... walked on the water, to go to Jesus." (Matthew 14:29)
   Three optional, very hard out-of-comfort-zone quests each month, picked from WALKS by the month.
   No penalty if you skip them. Each one you finish pays big and goes in the Book of Wave. */
var WALKS = [
  // [id, realm, title, what to do, a nudge]
  ['w1', 'T', 'First sale', 'Sell something you made or a skill you have to someone outside your family, even for 20 baht.', 'The first baht from a stranger changes how you see yourself.'],
  ['w2', 'M', 'Face on camera', 'Film and post a 60-second video with your face and voice. Thai, English or both. Ugly is allowed.', 'Video 1 is supposed to be bad. Video 50 is where it gets good.'],
  ['w3', 'T', '10 conversations', 'Ask 10 different people what problem annoys them most. Write every answer down.', 'This is how real businesses find their first idea.'],
  ['w4', 'K', 'Alone in a room of strangers', 'Go to a meetup, workshop, talk or event alone and start a conversation with 3 people.', 'Ask "what brought you here?" It works every time.'],
  ['w5', 'C', 'Ship in 7 days', 'Pick a small project, finish a working version within 7 days and show it to people, flaws and all.', 'Set the deadline first, then cut features until it fits.'],
  ['w6', 'T', 'The cold message', 'Message someone you admire who is far ahead of you (founder, engineer, creator) and ask for a 15-minute call.', 'Be short, specific, and say why them.'],
  ['w7', 'M', 'Teach a crowd', 'Teach a free 20-minute mini-lesson to a group of at least 5 people.', 'Plan 3 ideas only. Go slower than feels natural.'],
  ['w8', 'F', 'Lead the study', 'Lead a Bible study or share your testimony out loud in front of a group.', 'You are a messenger, not a performer.'],
  ['w9', 'K', 'Rejection hunt', 'Collect 5 "no" answers this month by asking for things you would normally never ask for.', 'Every "no" is a point. A "yes" is a bonus.'],
  ['w10', 'T', 'Landing page', 'Make a simple page for an idea and get 10 people to sign up or say "I would pay for this".', 'Test the idea before you build it.'],
  ['w11', 'C', 'Show and tell', 'Present a project you made at a showcase, class or online maker forum, and ask for harsh feedback.', 'Feedback is free consulting.'],
  ['w12', 'T', 'Out of your league', 'Apply for an internship, job, competition, grant or programme that feels too big for you.', 'Let them say no. Do not say it for them.'],
  ['w13', 'K', 'Day trip solo', 'Spend a day exploring a district or town you have never been to, alone, and talk to 3 locals.', 'Ask locals for their favourite food spot.'],
  ['w14', 'M', 'Mic check', 'Speak or perform in front of an audience: open mic, church band, class talk or an MC role.', 'Nerves and excitement are the same feeling with a different story.'],
  ['w15', 'T', 'Owner interview', 'Interview a small-business owner about how they started and what they would do differently.', 'Buy something first, then ask.'],
  ['w16', 'C', 'Hackathon', 'Enter a hackathon, competition or build challenge and submit something before the deadline.', 'Submitting is the win. Placing is a bonus.'],
  ['w17', 'T', 'Your first offer', 'Post a clear offer for a service (group tutoring, repairs, design, editing) with a price, and get one paying customer.', 'A clear price beats a perfect pitch.'],
  ['w18', 'B', 'Dawn week', 'Wake before 6 for 7 days straight and do your hardest task first.', 'Sleep early. The morning is won the night before.'],
  ['w19', 'F', 'Fast and pray', 'Fast from social media for 3 days and spend that time in prayer and the Word.', 'Delete the apps for 3 days. Reinstall after.'],
  ['w20', 'K', 'Ask the professor', 'Talk to a lecturer or researcher about their work and ask if you could help on a project.', 'Read one of their papers first.'],
  ['w21', 'K', 'Say it out loud', 'Tell someone you trust about something real you usually keep inside.', 'Strong people ask for help too.'],
  ['w22', 'M', 'Fail in public', 'Write and post about a project you dropped: what happened and what you learned.', 'Honest stories connect more than polished ones.'],
  ['w23', 'C', 'Workshop host', 'Run a hands-on workshop (Arduino, making, music) for friends, kids or classmates.', 'Prepare kits first. Talk less, build more.'],
  ['w24', 'T', 'Collab', 'Start a small project with someone else: a video, a product or an event. Split the work and finish it.', 'Two imperfect people ship faster than one perfect one.'],
  // update 41: walks further outside the usual life
  ['w25', 'B', 'New sport day', 'Join a class or session of a sport you have never played (climbing, boxing, swimming, dance).', 'Tell the coach it is your first time. Coaches love beginners.'],
  ['w26', 'C', 'Cook for a crowd', 'Cook a full meal for 4 or more people, including one dish you have never made.', 'One main, one side, one dessert. Shop and prep the day before.'],
  ['w27', 'M', 'Language sprint', 'Learn 100 words and 10 phrases of a new language this month, then hold a 2-minute chat with a native speaker.', 'Ten words a day with flashcards gets you there.'],
  ['w28', 'C', 'Open mic', 'Sing, play or read something in front of strangers (open mic, karaoke night, talent show).', 'Pick something you could do half-asleep.'],
  ['w29', 'K', 'Volunteer day', 'Spend a whole day volunteering somewhere completely new to you (hospital, shelter, home for the elderly, relief work).', 'Ask what they actually need.'],
  ['w30', 'B', 'Night under the stars', 'Camp outdoors for one night. Phone only for safety.', 'Bring a light, water, bug spray and a star map.'],
  ['w31', 'M', 'Read a classic', 'Finish a famous book from a field you never read (philosophy, history, a novel, a biography).', 'Twenty pages a day finishes most books in a month.'],
  ['w32', 'C', 'Made by hand', 'Learn a craft from zero (pottery, leather, knitting, woodcarving) and finish one object.', 'Many cities have one-day beginner workshops.'],
  ['w33', 'T', 'Pitch it', 'Pitch a business idea to someone who could invest, partner or buy, even for a tiny amount.', 'Problem, solution, who pays, why you. Five minutes, no slides needed.'],
  ['w34', 'K', 'Mentor someone', 'Teach a younger person a skill for free in 4 sessions this month.', 'Ask them what they want to learn first.'],
  ['w35', 'B', 'Cold water', 'Take a cold shower every day for 14 days.', 'Breathe out slowly. The first 30 seconds are the hardest.'],
  ['w36', 'M', 'Analog weekend', 'Spend a whole weekend with no screens except calls. Plan real things to do.', 'Write the plan on paper on Friday.'],
  ['w37', 'C', 'Faces in 14 days', 'Draw one face every day for 2 weeks. Put day 1 next to day 14.', 'Learn the proportions first: eyes sit halfway down the head.'],
  ['w38', 'K', 'Deep stranger talk', 'Have a 20-minute conversation with someone from another generation or another country.', 'Ask: what do you wish you had known at my age?'],
  ['w39', 'T', 'Run a stall', 'Sell at a market, a fair or online for one full day. Price it, display it, talk to every customer.', 'Write your prices big. People do not ask.'],
  ['w40', 'M', 'Other side', 'Join or host a friendly debate and argue the side you disagree with.', 'Understanding is not the same as agreeing.'],
  ['w41', 'B', 'The long ride', 'Ride or walk 30 km in one day to somewhere you have never been.', 'Pack water, snacks and a repair kit. Go early.'],
  ['w42', 'C', 'Photo story', 'Shoot a 10-photo story of your city in one day, then post or print the best 3.', 'Faces, hands, signs, light. Tell a story, not a list.'],
  ['w43', 'F', 'Prayer walk', 'Walk your neighborhood or campus for one hour and pray for every street and building you pass.', 'Pray with your eyes open. It is still prayer.'],
  ['w44', 'F', 'Serve somewhere new', 'Serve in a church ministry you have never tried (kids, sound and tech, welcome team, outreach).', 'Ask the leader for the job nobody wants.'],
  ['w45', 'K', 'Host a table', 'Host a dinner or game night for people who do not know each other yet.', 'Introduce everyone with one fun fact about them.'],
  ['w46', 'T', 'Too big for me', 'Apply for a job, competition, scholarship or program that feels too big for you.', 'Let them say no. Do not say it for them.'],
  ['w47', 'M', 'Museum day', 'Visit a museum, gallery or exhibition alone and write one page about what moved you.', 'Spend 10 minutes in front of just one piece.'],
  ['w48', 'B', 'Martial arts trial', 'Take a trial class in a martial art (Muay Thai, judo, jiu-jitsu, karate).', 'Everyone in the room was a white belt once.'],
  ['w49', 'C', 'New instrument song', 'Learn a full song on an instrument you do not play yet and record it.', 'Pick a song with 3 or 4 chords.'],
  ['w50', 'K', 'Trip leader', 'Plan and lead a day trip for friends: route, budget, food, everything.', 'Have a plan B for rain.'],
  ['w51', 'T', 'Paper trader', 'Run a one-month paper-trading challenge with written rules. Log every trade and its reason, then review what worked.', 'Most traders who skip this step pay for the lesson with real money.'],
  ['w52', 'C', 'AI short film', 'Make a 30 to 60 second AI short with a story: script it with Claude, generate the scenes, edit, add sound, and show one person.', 'Finished beats perfect. Version 1 is the hardest one.'],
  ['w53', 'M', 'Quiet hour', 'Spend one full hour alone with no screens, music or books: a notebook and a walk are allowed. Write what came up.', 'Your best ideas are waiting behind the noise.'],
  // update 55
  ['w54', 'C', 'Order a real board', 'Design a PCB in KiCad and actually order it from a fab (JLCPCB, PCBWay...). Pay, wait, and hold it in your hands.', 'The first board always has a mistake. That is how every engineer learns.'],
  // update 58: Wave's ideas (friends, going out, earning)
  ['w55', 'K', 'New friend, real hangout', 'Make a new friend and actually hang out once: food, a walk, a game or a workshop together.', 'Most friendships start with one "want to grab food?"'],
  ['w56', 'B', 'Solo adventure', 'Take a day trip alone somewhere you have never been (a town, a beach, a mountain, a museum).', 'Pack water, tell someone where you are going, then enjoy it.'],
  ['w57', 'T', 'First 1,000 on the side', 'Earn 1,000 baht this month from something new: a new tutoring student, a repair, a sale.', 'Ask more people. Most money comes from asking.'],
  ['w58', 'C', 'Workshop day', 'Go to a real workshop or class in person (maker space, woodworking, coding, cooking) and finish what they teach.', 'Sit in the front row. Ask one question.'],
  ['w59', 'K', 'Host something', 'Host a small thing: a game night, a study group or a snack table after Bible study. You invite, you set it up.', 'Five people is a party.'],
  ['w60', 'B', 'The 5K', 'Run 5 km. Walk breaks are fine the first time, then try again without them.', 'Slow is fine. Stopping is fine. Finishing is the point.'],
  ['w61', 'F', 'Unseen servant', 'Serve a whole church or community event in a job nobody notices: chairs, cleaning, cooking.', '"Thy Father which seeth in secret himself shall reward thee openly" (Matthew 6:4).'],
  ['w62', 'T', 'Sell five', 'Make and sell 5 of something (a small gadget, keychains, a printed study guide) to people who are not family.', 'Price it, post it, ask people directly.']
];
var WALK_N = 5;
var WALK_PAY = { xp: 250, g: 400, gems: 5 };
var walkArm = null;
function walkMonth(t) { return (t || todayStr()).slice(0, 7); }
function ensureWalk() { if (!S.walk) S.walk = { done: {}, total: 0 }; return S.walk; }
// December 2026 keeps its first 3 (some may already be done) and adds 2 from the new walks.
function walkPicks(mo) { if (mo <= '2026-12') return shuffle(WALKS.slice(0, 24), seeded('walk' + mo)).slice(0, 3).concat(shuffle(WALKS.slice(24, 50), seeded('walk2' + mo)).slice(0, 2)); return shuffle(WALKS, seeded('walk' + mo)).slice(0, WALK_N); }
function walkLeft() { var W = ensureWalk(), mo = walkMonth(); return walkPicks(mo).filter(function (w) { return !W.done[mo + ':' + w[0]]; }).length; }
function walkDone(id) {
  var W = ensureWalk(), mo = walkMonth(), w = walkPicks(mo).filter(function (x) { return x[0] === id; })[0]; if (!w || W.done[mo + ':' + id]) return;
  if (walkArm !== id) { walkArm = id; render(); setTimeout(function () { if (walkArm === id) { walkArm = null; if (tab === 'brave') render(); } }, 5000); return; }
  walkArm = null; undoSnap = JSON.stringify(S);
  W.done[mo + ':' + id] = todayStr(); W.total = (W.total || 0) + 1;
  addXp(WALK_PAY.xp, w[1]); S.gold += WALK_PAY.g; S.gems = (S.gems || 0) + WALK_PAY.gems;
  log('Walked on water: ' + w[2]); addProof('Stepped out of the boat: ' + w[2]);
  persist(); render(); toast('You walked on water! ' + w[2] + ': +' + WALK_PAY.xp + ' XP · +' + WALK_PAY.g + ' G · +' + WALK_PAY.gems + ' 💎', true); beep(3);
}
function viewBrave() {
  var W = ensureWalk(), mo = walkMonth(), picks = walkPicks(mo), d = parse(todayStr()), end = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate();
  var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var cards = picks.map(function (w) {
    var done = W.done[mo + ':' + w[0]], arm = walkArm === w[0];
    return '<div class="walk' + (done ? ' done' : '') + '" style="--rc:var(--' + R[w[1]].cls + ')"><div class="rr">' + R[w[1]].klass + ' · Water Walk</div><div class="wn">' + esc(w[2]) + '</div>' +
      '<div class="sub" style="font-size:14px">' + esc(w[3]) + '</div><div class="sub" style="font-size:12px;color:var(--muted)">💡 ' + esc(w[4]) + '</div>' +
      (done ? '<span class="stamp s">WALKED ON WATER · ' + esc(done.slice(5)) + '</span>' : '<button class="btn small' + (arm ? ' arm' : '') + '" data-act="walkdone" data-id="' + w[0] + '">' + (arm ? 'Tap again: I really did it' : 'I did it') + '</button>') + '</div>';
  }).join('');
  return '<section class="panel"><div class="sec-head"><h2>🌊 Water Walk · ' + months[d.getMonth()] + '</h2><span class="sub">' + (WALK_N - walkLeft()) + ' / ' + WALK_N + ' this month · ' + end + ' day' + (end === 1 ? '' : 's') + ' left · ' + (W.total || 0) + ' waters walked in all</span></div>' +
    '<p class="sub" style="font-size:13px;margin-top:6px">Five hard, optional quests that pull you out of the boat. No penalty for skipping. Each one pays <b>' + WALK_PAY.xp + ' XP, ' + WALK_PAY.g + ' G and ' + WALK_PAY.gems + ' 💎</b> and goes in your Book of Wave. New ones every month.</p>' +
    '<div class="walks">' + cards + '</div><p class="sub mg-verse">“And when Peter was come down out of the ship, he walked on the water, to go to Jesus.” (Matthew 14:29)</p></section>';
}


/* update 51: Urgent Quests. One medium real-life task beats the mini-boss at the end of each stage. */
var URGENT = [
  ['u1', 'F', 'Read one whole chapter of Scripture and write 3 lines on what it says about God.', 25], ['u2', 'F', 'Pray through a list: 5 people, 5 needs, 5 thanks. Write it down.', 20],
  ['u3', 'F', 'Memorize one verse and say it from memory to someone.', 20], ['u4', 'F', 'Listen to a sermon or Bible talk and write one thing to do this week.', 30],
  ['u5', 'F', 'Worship set: play or sing 3 worship songs with nothing else open.', 20], ['u6', 'F', 'Write a one-page letter to God about this week. Be honest.', 20],
  ['u7', 'B', 'Full workout: 3 rounds of push-ups, squats, rows and plank.', 30], ['u8', 'B', 'Go for a 30-minute walk, run or bike ride outside.', 30],
  ['u9', 'B', 'Cook one healthy meal from scratch.', 40], ['u10', 'B', '20 minutes of mobility: hips, back, shoulders, neck.', 20],
  ['u11', 'B', 'Pull-up bar session: 5 sets, rest 90 seconds. Log the reps.', 20], ['u12', 'B', 'Lights out 30 minutes earlier tonight, phone outside the room.', 30],
  ['u13', 'M', '30 minutes of focused study on your hardest class. Timer on, phone away.', 30], ['u14', 'M', 'Solve 3 practice problems and check the answers.', 30],
  ['u15', 'M', 'Turn one lecture into a one-page summary sheet.', 30], ['u16', 'M', 'Learn one electronics idea and explain it out loud in 2 minutes.', 25],
  ['u17', 'M', 'Read 20 pages of a real book.', 30], ['u18', 'M', 'Plan tomorrow on paper: top 3 tasks and when you will do them.', 15],
  ['u19', 'C', 'Clean and reset your room: floor, desk, bed, bottles out.', 25], ['u20', 'C', '30 minutes on a build project. Take a photo of the progress.', 30],
  ['u21', 'C', 'Guitar practice: learn 8 bars of something new, slow then up to speed.', 30], ['u22', 'C', 'Fix one broken or wobbly thing at home.', 30],
  ['u23', 'C', 'Draft one video or post idea: hook, 3 points, ending.', 25], ['u24', 'C', 'Do a load of laundry start to finish, folded and put away.', 40],
  ['u25', 'K', 'Call (not text) someone you have not talked to in a while.', 20], ['u26', 'K', 'Do a chore at home nobody asked you to do.', 25],
  ['u27', 'K', 'Help a classmate or student with something they are stuck on.', 30], ['u28', 'K', 'Feed or care for an animal, or give your dogs a long walk.', 25],
  ['u29', 'K', 'Write a real thank-you message to someone who helped you.', 15], ['u30', 'K', 'Pick up litter for 20 minutes somewhere public.', 20],
  ['u31', 'T', 'Track this week’s spending and find one thing to cut.', 20], ['u32', 'T', 'Prepare your next tutoring lesson completely.', 40],
  ['u33', 'T', 'Reach out to 2 possible students, clients or buyers.', 20], ['u34', 'T', 'Learn one money skill (budgeting, investing, pricing) for 25 minutes.', 25],
  ['u35', 'T', 'Write down 3 ways to earn more this month and pick one to start.', 20], ['u36', 'T', 'Put money in savings, even a little, and log it.', 10],
  // update 58
  ['u37', 'K', 'Take a friend for food or a snack and ask about their week.', 40], ['u38', 'B', 'Go for a 20-minute run or a 5 km bike ride.', 25],
  ['u39', 'T', 'Post a tutoring or repair offer with your price somewhere new.', 20], ['u40', 'K', 'Make or buy a small gift for someone and add a handwritten note.', 25]
].map(function (a) { return { id: a[0], realm: a[1], text: a[2], mins: a[3] }; });
var urgArm = false;
function ensureUrg() { if (!S.urgent) S.urgent = { n: 0, sw: {}, log: [] }; if (!S.urgent.sw) S.urgent.sw = {}; if (!S.urgent.log) S.urgent.log = []; return S.urgent; }
function urgKey() { return worldN() + ':' + S.idle.stage; }
function urgTask() { var U = ensureUrg(), k = urgKey(), r = seeded('urg' + k), a = Math.floor(r() * URGENT.length), b = (a + 1 + Math.floor(r() * (URGENT.length - 1))) % URGENT.length; return URGENT[U.sw[k] ? b : a]; }
function urgPay(t) { var p = payout({ id: 'urgent', realm: t.realm, tier: 'm', mins: t.mins }); p.gold += Math.round(goldPerKill(S.idle.stage) * 15); return p; }
function urgentDone() {
  if (!isMB()) return;
  if (!urgArm) { urgArm = true; render(); setTimeout(function () { if (urgArm) { urgArm = false; if (tab === 'urgent') render(); } }, 5000); return; }
  urgArm = false; undoSnap = JSON.stringify(S);
  var I = S.idle, U = ensureUrg(), t = urgTask(), p = urgPay(t), nm = mbName(), rc = rollRelic(Math.random() < 0.15 ? 'epic' : 'rare'), np = 3 + Math.floor(Math.random() * 4);
  addXp(p.xp, t.realm); S.gold += p.gold; applyParts(rc, np); I.silver += 3;
  U.n++; U.log.unshift({ d: todayStr(), w: worldN(), s: I.stage, t: t.id, b: nm }); U.log = U.log.slice(0, 60);
  I.mbAt = null; I.mbDown = false; I.stage++; I.kills = 0; spawnEnemy();
  log('Urgent Quest done: ' + t.text + ' Mini-boss defeated: ' + nm);
  persist(); render(); toast('👑 ' + nm + ' defeated! +' + p.xp + ' XP · +' + p.gold + ' G · +' + np + ' relic parts · +3 Silver. On to stage ' + I.stage + '!', true); beep(3);
}
function urgSwap() { var U = ensureUrg(), k = urgKey(); if (U.sw[k] || !isMB()) return; U.sw[k] = 1; persist(); render(); }
function viewUrgent() {
  var I = ensureIdle(), U = ensureUrg(), on = isMB(), t = urgTask(), p = urgPay(t), k = urgKey();
  var hp = on ? Math.min(100, Math.round(I.ehp / enemyMax() * 100)) : 100, left = KILLS_PER_STAGE - I.kills;
  var head = '<section class="panel urg' + (on ? ' on' : '') + '"><div class="sec-head"><h2>👑 Urgent Quest</h2><span class="sub">World ' + worldN() + ' · Stage ' + I.stage + ' / ' + wLen() + ' · ' + U.n + ' mini-bosses defeated</span></div>';
  var foe;
  if (isWB()) foe = '<p class="sub">The World Boss stands at the end of this world. Its Final Strike quest is on your Daily Quests.</p>';
  else if (on) foe = '<div class="urg-foe"><canvas id="urgCv" width="64" height="64" class="pix"></canvas><div><b>' + esc(mbName()) + '</b><div class="urg-hp"><i style="width:' + Math.max(1, hp) + '%"></i></div><small>' + (I.mbDown ? 'On its knees! Only you can finish it.' : 'HP ' + hp + '%. Your Knight is wearing it down, or you can beat it now.') + '</small></div></div>';
  else if (S.mbOff) foe = '<p class="sub">Mini-bosses are switched off in Settings.</p>';
  else foe = '<p class="sub">No mini-boss yet. Your Knight is on stage ' + I.stage + (stageGated() ? ', waiting for level ' + stageGated() : ', ' + left + ' foe' + (left === 1 ? '' : 's') + ' from the end') + '. ' + (mbDue() ? 'A mini-boss waits at the end of this stage and blocks the road until you do its Urgent Quest.' : 'This stage ends with a Guardian instead.') + '</p>';
  var task = isWB() || S.mbOff ? '' : '<div class="walk urg-t' + (on ? '' : ' locked') + '" style="--rc:var(--' + R[t.realm].cls + ')"><div class="rr">' + R[t.realm].klass + ' · Medium · about ' + t.mins + ' min</div><div class="wn">' + esc(t.text) + '</div>' +
    '<div class="sub" style="font-size:12px">Reward: ' + p.xp + ' XP · ' + p.gold + ' G · relic parts · 3 Silver · the road opens</div>' +
    (on ? '<div class="urg-b"><button class="btn small' + (urgArm ? ' arm' : '') + '" data-act="urgdone">' + (urgArm ? 'Tap again: I really did it' : 'I did it: strike!') + '</button>' + (U.sw[k] ? '' : '<button class="btn small ghost" data-act="urgswap">Swap task (once)</button>') + '</div>' : '<span class="stamp">Unlocks when the mini-boss appears</span>') + '</div>';
  var hist = U.log.length ? '<div class="urg-log"><b>Defeated</b>' + U.log.slice(0, 6).map(function (x) { return '<span>' + esc(x.d.slice(5)) + ' · W' + x.w + ' S' + x.s + ' · ' + esc(x.b) + '</span>'; }).join('') + '</div>' : '';
  return head + foe + task + '<p class="sub mg-verse">“Whatsoever thy hand findeth to do, do it with thy might.” (Ecclesiastes 9:10)</p>' + hist + '</section>';
}
function drawUrgFoe() { var cv = document.getElementById('urgCv'); if (!cv || !isMB()) return; try { var d = mbDef(), x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, 64, 64); x.drawImage(bossSprite(d), 0, 0, 64, 64); } catch (e) {} }

/* ---------- update 50: the Camp layout ----------
   Inspired by mobile RPG home screens, in our own pixel style. A top bar (profile, XP, HP, streak, Gems, Gold),
   a bottom bar (Camp / Quests / Journey / Armory / Market), and pages:
   - Camp: a pixel camp of Israel in the wilderness. Ribbon banners open Study, Flee!, Check-in, Scroll, Life,
     Games and the Mailbox. Chests, Login and Xmas sit on the left. Widgets below: verse, today ring + next up,
     7-day strip, Storehouse bar, countdowns.
   - Quests: big cards for Daily Quests, Bounties, Raid and Water Walk.
   - Journey: the idle battle, the stage strip, your gear and the World Map.
   - Profile (tap your face): Status and Settings. */
var QUEST_TABS = ['quests', 'today', 'backlog', 'boss', 'brave', 'urgent', 'bench'];
var APP_TABS = ['study', 'pray', 'flee', 'valve', 'scroll', 'mail', 'games'];
var NAV = [['camp', 'flame', 'Camp'], ['quests', 'book', 'Quests'], ['journey', 'sword', 'Journey'], ['relics', 'shield', 'Armory'], ['shop', 'coin', 'Market']];
function navOf(t) { return QUEST_TABS.indexOf(t) >= 0 ? 'quests' : t === 'journey' || t === 'relics' || t === 'shop' ? t : t === 'stats' || t === 'settings' ? '' : 'camp'; }
function navDot(k) {
  try {
    if (k === 'camp') { var d = trayDots(); return d.study || d.valve || d.chest > 0 || d.login || d.advent || d.life || mailUnread() > 0; }
    if (k === 'quests') { if (isMB()) return '!'; var dd = ensureDay(todayStr()); return dd.cleared ? 0 : Math.max(0, dd.board.length - dd.done.length); }
    if (k === 'relics') return Object.keys(armDots()).length > 0;
  } catch (e) {}
  return false;
}
// update 59: Wave's own portrait in the top bar (Rune Knight by default; Silver Knight or the equipped helmet in Settings)
var FACES = [['rune', 'Rune Knight'], ['silver', 'Silver Knight'], ['helmet', 'My helmet']];
function faceKey() { var f = S.face || 'rune'; return f !== 'helmet' && !(gemOn() && GEM.face[f]) ? 'helmet' : f; }
function profFace() { var f = faceKey(); if (f !== 'helmet') return gemSvg('face:' + f, GEM.face[f], 'ico face'); try { var A = ensureArmor(); if (A.eq.helmet) return armorIcon(A.eq.helmet, 'ico'); } catch (e) {} return icon('shield'); }
function backBar(href, label, title) { return '<div class="backbar"><a class="backb" href="' + href + '">‹ ' + esc(label) + '</a><b>' + esc(title) + '</b></div>'; }

/* the camp scene, drawn in code (320 x 220), one painting per time of day */
var CAMP_CACHE = {};
function campMode() { var h = new Date().getHours(); return h < 6 || h >= 19 ? 'night' : h < 8 ? 'dawn' : h >= 17 ? 'dusk' : 'day'; }
/* update 52: the camp is Wave's Gemini painting turned into pixel art with Codixel (js/camp_art.js). The code-drawn camp below stays as a fallback. */
var CAMP_IMG = {};
function artImg(k, cb) {
  if (!window.WQ_CAMP || !window.WQ_CAMP[k]) return null;
  var im = CAMP_IMG[k]; if (!im) { im = CAMP_IMG[k] = new Image(); im.src = window.WQ_CAMP[k]; }
  if (!im.complete || !im.naturalWidth) { im.onload = cb; return null; } return im;
}
function paintCamp(cv) {
  if (window.WQ_CAMP) {
    var im = artImg(campMode(), function () { var c2 = document.getElementById('campCv'); if (c2) paintCamp(c2); });
    if (im) { var g0 = cv.getContext('2d'); g0.imageSmoothingEnabled = false; g0.drawImage(im, 0, 0); if (window.WQ_CAMP.live) campLive(cv); }
    return;
  }
  paintCampCode(cv);
}
/* update 53: the camp comes alive. The campfire flickers (Codixel flame frames), one sheep wanders and grazes,
   and the pillar of cloud (fire at night) sways slowly. The layers come from tools/camp/alive.js.
   Runs at 12 frames a second only while the camp is on screen; with reduced motion the scene stays still. */
var CL = { raf: 0, cv: null, last: 0, sheep: null, base: {} };
function campLive(cv) {
  if (CL.cv === cv && CL.raf) return;
  CL.cv = cv; cancelAnimationFrame(CL.raf); CL.raf = 0;
  if (reduced()) { campFrame(cv, performance.now() / 1000, true); return; }
  var step = function (now) {
    if (CL.cv !== cv || !document.body.contains(cv)) { CL.raf = 0; CL.cv = null; return; }
    CL.raf = requestAnimationFrame(step);
    if (document.hidden || now - CL.last < 83) return;
    var dt = CL.last ? Math.min(0.25, (now - CL.last) / 1000) : 0; CL.last = now;
    campFrame(cv, now / 1000, false, dt);
  };
  CL.raf = requestAnimationFrame(step);
}
// the sky band around the pillar, read once per time of day so each frame warps the clean painting
var PIL = { x0: 128, x1: 196, y0: 4, y1: 92, cx: 162 };
function campBase(mode, g) {
  var b = CL.base[mode]; if (b) return b;
  var im = artImg(mode); if (!im) return null;
  var c = document.createElement('canvas'); c.width = 320; c.height = 144; var x = c.getContext('2d'); x.drawImage(im, 0, 0);
  b = CL.base[mode] = { im: im, sky: x.getImageData(PIL.x0, PIL.y0, PIL.x1 - PIL.x0 + 1, PIL.y1 - PIL.y0 + 1), out: x.createImageData(PIL.x1 - PIL.x0 + 1, PIL.y1 - PIL.y0 + 1) };
  return b;
}
function campFrame(cv, t, still, dt) {
  var mode = campMode(), g = cv.getContext('2d'), b = campBase(mode, g); if (!b) return;
  g.imageSmoothingEnabled = false; g.drawImage(b.im, 0, 0);
  if (!still) {
    // pillar: each row slides a pixel or two, most at the top, none where it meets the tent
    var w = PIL.x1 - PIL.x0 + 1, h = PIL.y1 - PIL.y0 + 1, src = b.sky.data, dst = b.out.data;
    for (var y = 0; y < h; y++) {
      var wy = PIL.y0 + y, A = 1.8 * Math.max(0, Math.min(1, (86 - wy) / 56)), d = A * (Math.sin(t * 0.9 + wy * 0.09) * 0.7 + Math.sin(t * 0.5 - wy * 0.04) * 0.5);
      for (var x = 0; x < w; x++) {
        var k = 1 - Math.abs(PIL.x0 + x - PIL.cx) / 34, sx = Math.max(0, Math.min(w - 1, x - Math.round(d * Math.max(0, k)))), i = (y * w + x) * 4, j = (y * w + sx) * 4;
        dst[i] = src[j]; dst[i + 1] = src[j + 1]; dst[i + 2] = src[j + 2]; dst[i + 3] = 255;
      }
    }
    g.putImageData(b.out, PIL.x0, PIL.y0);
  }
  // campfire
  var big = mode === 'night' || mode === 'dusk', fire = artImg(big ? 'fire_l' : 'fire_s'), fr = Math.floor(t * 12) % 24;
  if (fire) g.drawImage(fire, fr * 24, 0, 24, 28, 148, 107, 24, 28);
  // the wandering sheep
  var sh = artImg('sheep_' + mode); if (!sh) return;
  var s = CL.sheep || (CL.sheep = { x: 210, y: 130, tx: 210, ty: 130, face: -1, wait: 2, walk: 0 });
  if (!still && dt) {
    if (s.wait > 0) s.wait -= dt;
    else {
      var dx = s.tx - s.x, dy = s.ty - s.y, dist = Math.sqrt(dx * dx + dy * dy), sp = 4 * dt;
      if (dist <= sp) { s.x = s.tx; s.y = s.ty; s.wait = 2 + Math.random() * 5; s.tx = 180 + Math.random() * 42; s.ty = 127 + Math.random() * 3; }
      else { s.x += dx / dist * sp; s.y += dy / dist * sp; s.face = dx > 0 ? 1 : -1; s.walk += dt; }
    }
  }
  var moving = s.wait <= 0, f = moving && Math.floor(s.walk * 4) % 2 ? 1 : 0, sx0 = Math.round(s.x), sy0 = Math.round(s.y);
  g.fillStyle = 'rgba(40,24,10,.22)'; g.fillRect(sx0 + 3, sy0 + 12, 11, 1);
  if (s.face > 0) { g.save(); g.translate(sx0 + 16, sy0); g.scale(-1, 1); g.drawImage(sh, f * 16, 0, 16, 13, 0, 0, 16, 13); g.restore(); }
  else g.drawImage(sh, f * 16, 0, 16, 13, sx0, sy0, 16, 13);
}
function paintCampCode(cv) {
  var mode = campMode(), g = cv.getContext('2d');
  if (CAMP_CACHE[mode]) { g.drawImage(CAMP_CACHE[mode], 0, 0); return; }
  var W = 320, H = 220, HZ = 96, c = document.createElement('canvas'); c.width = W; c.height = H;
  var x = c.getContext('2d'), night = mode === 'night', seed = 11;
  var rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  var R = function (a, b, w, h, col) { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); };
  var px = function (a, b, col) { R(a, b, 1, 1, col); };
  var SKY = { day: ['#4f8fd6', '#6aa6e0', '#8cbde8', '#b4d4ee', '#e4dcc0'], dawn: ['#3a3d78', '#6a4f8a', '#c26a7a', '#f0986a', '#ffd08a'], dusk: ['#2a2350', '#5a2f6a', '#a8405a', '#e8703a', '#f8b060'], night: ['#060818', '#0b1028', '#121a3c', '#1a2550', '#243064'] }[mode];
  var bh = HZ / SKY.length; SKY.forEach(function (col, i) { R(0, i * bh, W, bh + 1, col); if (i) for (var a = i % 2; a < W; a += 2) px(a, Math.round(i * bh) - 1, col); });
  if (night) { for (var s = 0; s < 70; s++) px(Math.floor(rnd() * W), Math.floor(rnd() * (HZ - 10)), rnd() > 0.7 ? '#ffffff' : '#8a96d0'); var mx = 40, my = 22; for (var yy = -7; yy <= 7; yy++) { var w0 = Math.round(Math.sqrt(49 - yy * yy)); R(mx - w0, my + yy, w0 * 2 + 1, 1, '#fff3c4'); } for (var y2 = -6; y2 <= 6; y2++) { var w1 = Math.round(Math.sqrt(36 - y2 * y2)); R(mx + 3 - w1, my - 2 + y2, w1 * 2 + 1, 1, SKY[0]); } }
  else { var sx = mode === 'dawn' ? 40 : mode === 'dusk' ? 280 : 250, sy = mode === 'day' ? 22 : 70; for (var y3 = -9; y3 <= 9; y3++) { var w3 = Math.round(Math.sqrt(81 - y3 * y3)); R(sx - w3, sy + y3, w3 * 2 + 1, 1, mode === 'day' ? '#fff6d0' : '#ffe0a0'); } }
  // far mountains (Sinai on the right)
  var hill = function (base, amp, f, ph, col) { for (var a = 0; a < W; a++) { var y = Math.round(base - amp * (0.6 * Math.sin(a * f + ph) + 0.4 * Math.sin(a * f * 2.3 + ph * 1.7))); R(a, y, 1, HZ + 6 - y, col); } };
  hill(HZ - 6, 8, 0.03, 1, night ? '#1a1f3a' : mode === 'day' ? '#9a8aa8' : '#6a4a6a');
  for (var m = 0; m < 46; m++) R(250 - m, HZ - 40 + m, m * 2 + 1, 1, night ? '#141830' : mode === 'day' ? '#8a7a96' : '#5a3a5a');
  // desert floor with dither
  var sandA = night ? '#3a3248' : mode === 'day' ? '#e2c48a' : '#d09a6a', sandB = night ? '#2e283c' : mode === 'day' ? '#d4b277' : '#b8845a';
  R(0, HZ, W, H - HZ, sandA); for (var yy2 = HZ; yy2 < H; yy2 += 2) for (var a2 = (yy2 / 2) % 2; a2 < W; a2 += 6) px(a2 + Math.floor(rnd() * 3), yy2, sandB);
  var dark = night ? '#14101c' : '#3a2418', wood = night ? '#3a2a22' : '#7a4a2a', cloth = night ? '#6a6070' : '#efe2c4', cloth2 = night ? '#4a4252' : '#c8b48e';
  // palms
  var palm = function (px0, py0, h) { for (var i = 0; i < h; i++) R(px0 + Math.round(Math.sin(i / 6) * 2), py0 - i, 3, 1, i % 3 ? wood : dark); var tx = px0 + Math.round(Math.sin(h / 6) * 2) + 1, ty = py0 - h; var lf = night ? '#1f3a2a' : '#2f8a3a'; [[-1, 0], [1, 0], [-1, 1], [1, 1], [0, -1]].forEach(function (d) { for (var k = 0; k < 12; k++) px(tx + d[0] * k, ty + d[1] * Math.round(k * k / 18) + (d[1] < 0 ? -Math.round(k / 3) : 0), lf); }); };
  palm(18, 120, 30); palm(306, 150, 26); palm(118, 104, 18);
  // Study: a tent of scrolls
  var tent = function (cx, base, hw, h, col, sh) { for (var i = 0; i <= h; i++) { var w = Math.round(hw * i / h); R(cx - w, base - h + i, w * 2 + 1, 1, col); R(cx + 1, base - h + i, w, 1, sh); } R(cx - 3, base - 12, 7, 12, dark); };
  tent(80, 128, 26, 30, cloth, cloth2); R(60, 112, 10, 8, '#e8d8a8'); R(60, 112, 10, 1, wood); R(60, 119, 10, 1, wood); // a scroll sign
  // Life: the Tabernacle courtyard with the pillar of cloud (day) or fire (night)
  R(128, 100, 88, 4, cloth); for (var p2 = 128; p2 <= 214; p2 += 8) R(p2, 98, 2, 8, wood);
  R(152, 92, 40, 30, night ? '#2a2038' : '#5a3a6a'); R(152, 92, 40, 4, night ? '#3a2a48' : '#7a5a8a'); R(168, 108, 8, 14, '#c8a040');
  R(122, 122, 100, 10, cloth); R(122, 122, 100, 2, cloth2); for (var p3 = 122; p3 <= 220; p3 += 10) R(p3, 120, 2, 13, wood); R(164, 122, 16, 10, '#a83a3a'); // gate of the court
  if (night) { for (var f = 0; f < 46; f++) { var fw = 4 + Math.round(Math.sin(f / 5) * 2); R(171 - fw, 46 + f, fw * 2, 1, f % 4 < 2 ? '#ff8a2a' : '#ffcc44'); } }
  else { for (var cl = 0; cl < 8; cl++) { var cy = 84 - cl * 6, cr = 6 + (cl % 3); for (var yy3 = -cr; yy3 <= cr; yy3++) { var w4 = Math.round(Math.sqrt(cr * cr - yy3 * yy3)); R(172 + Math.round(Math.sin(cl) * 2) - w4, cy + yy3, w4 * 2 + 1, 1, cl % 2 ? '#f4f0e6' : '#e6dfd0'); } } }
  // Flee!: the watchtower
  R(264, 54, 22, 74, night ? '#4a4252' : '#b8a07a'); R(262, 50, 26, 6, night ? '#5a5262' : '#c8b08a'); for (var cr2 = 262; cr2 < 288; cr2 += 6) R(cr2, 45, 4, 5, night ? '#5a5262' : '#c8b08a');
  for (var br = 60; br < 128; br += 8) R(264, br, 22, 1, night ? '#3a3242' : '#a08a66'); R(271, 112, 8, 16, dark); R(272, 66, 6, 8, night ? '#ffcc44' : dark);
  // Mailbox: a dove post
  R(232, 104, 2, 34, wood); R(224, 96, 18, 10, wood); R(226, 98, 14, 6, cloth2); R(230, 99, 6, 4, dark); px(244, 92, '#ffffff'); R(242, 93, 4, 2, '#ffffff'); px(246, 92, '#ffffff');
  // Check-in: the well
  R(56, 158, 30, 14, night ? '#5a5462' : '#a89a88'); for (var st = 56; st < 86; st += 6) R(st, 158, 5, 3, night ? '#6a6472' : '#c0b2a0'); R(60, 160, 22, 3, '#1a2a4a');
  R(57, 140, 2, 18, wood); R(83, 140, 2, 18, wood); R(54, 138, 34, 3, wood); R(70, 141, 1, 10, '#c8b48e'); R(68, 150, 5, 4, wood);
  // Scroll: the campfire with the elders' logs
  R(146, 180, 14, 4, wood); R(172, 180, 14, 4, wood); [[160, 178], [164, 174], [168, 178]].forEach(function (s0) { R(s0[0], s0[1], 4, 3, '#8a8478'); });
  for (var fl = 0; fl < 12; fl++) { var w5 = Math.max(1, 6 - Math.floor(fl / 2)); R(166 - w5, 177 - fl, w5 * 2, 1, fl < 4 ? '#ff6a1a' : fl < 8 ? '#ffaa2a' : '#ffe27a'); }
  if (night) { x.fillStyle = 'rgba(255,160,60,.18)'; x.beginPath(); x.arc(166, 172, 30, 0, 7); x.fill(); }
  // Games: the sheep pen
  for (var fx = 222; fx <= 300; fx += 8) R(fx, 160, 2, 24, wood); R(222, 166, 80, 2, wood); R(222, 176, 80, 2, wood);
  var sheep = function (sx0, sy0) { R(sx0, sy0, 12, 7, night ? '#b8b4c0' : '#f8f4ec'); R(sx0 + 1, sy0 - 1, 10, 1, night ? '#b8b4c0' : '#f8f4ec'); R(sx0 + 10, sy0 + 1, 4, 4, '#3a3038'); R(sx0 + 2, sy0 + 7, 2, 3, '#3a3038'); R(sx0 + 8, sy0 + 7, 2, 3, '#3a3038'); };
  sheep(234, 186); sheep(258, 190); sheep(282, 184); sheep(204, 196);
  // a few stones and shrubs
  for (var sb = 0; sb < 14; sb++) { var bx = Math.floor(rnd() * W), by = HZ + 30 + Math.floor(rnd() * (H - HZ - 34)); if ((bx > 50 && bx < 230 && by < 190) || bx > 216) continue; R(bx, by, 4, 2, night ? '#2a3a2a' : '#7a9a4a'); }
  CAMP_CACHE[mode] = c; g.drawImage(c, 0, 0);
}
// [tab or action, label, left %, top %]
// update 52: banner spots on the painted camp (320 x 144)
var CAMP_SPOTS_ART = [['fame', 'Hall of Fame', 25, 50, 'Fame'], ['store', 'Storehouse', 79, 79, 'Barns'], ['study', 'Study', 11, 64], ['life', 'Life', 51, 46], ['pray', 'Prayers', 87, 46], ['mail', 'Mailbox', 70, 64], ['valve', 'Check-in', 27, 86], ['scroll', 'Scroll', 51, 75], ['games', 'Games', 89, 93]];
var CAMP_SPOTS = [['study', 'Study', 30, 36], ['life', 'Life', 52, 26], ['pray', 'Prayers', 86, 15], ['mail', 'Mailbox', 76, 41], ['valve', 'Check-in', 29, 63], ['scroll', 'Scroll', 52, 72], ['games', 'Games', 82, 65]];
function campSpotDot(k) {
  var d = trayDots();
  if (k === 'study') return d.study; if (k === 'valve') return d.valve; if (k === 'pray') return prayDot(); if (k === 'life') return d.life; if (k === 'mail') return mailUnread(); if (k === 'fame') return fameNew();
  return false;
}
function campWidgets(part) {
  var t = todayStr(), day = ensureDay(t), n = day.board.length, dn = day.done.length, v = verseFor(t);
  /* update 65: the ring counts toward what clears the day (5, 4 on the Sabbath, 3 on Elijah's Rest), not the whole board.
     Once the day is cleared it turns gold and counts toward the next chest: 6 for Silver, 7 for Golden, then extra quests. */
  var need = day.need || 5, gold = day.cleared || dn >= need, top = Math.min(n, 7), goal = need, rsub = 'to clear';
  if (gold) {
    if (day.mvd) { goal = 0; rsub = 'rested ✓'; }
    else if (dn < top) { goal = dn >= Math.min(n - 1, 6) ? top : Math.min(n - 1, 6); rsub = goal === top ? 'for Golden' : 'for Silver'; }
    else { goal = 0; rsub = dn > top ? '+' + (dn - top) + ' bonus' : 'Golden ✓'; }
  }
  var R0 = 26, C0 = 2 * Math.PI * R0, f = goal ? Math.min(1, dn / goal) : gold ? 1 : 0;
  var ring = '<svg class="ring' + (gold ? ' gold' : '') + '" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="' + R0 + '" class="rg-bg"/><circle cx="32" cy="32" r="' + R0 + '" class="rg-fg" stroke-dasharray="' + (C0 * f).toFixed(1) + ' ' + C0.toFixed(1) + '" transform="rotate(-90 32 32)"/></svg>';
  var days = ''; for (var i = 6; i >= 0; i--) { var d = addDays(t, -i), dd = S.days[d], c = dd && dd.cleared ? 'ok' : dd && dd.done.length ? 'part' : i ? 'miss' : 'now'; days += '<span class="wk ' + c + (i ? '' : ' today') + '" title="' + esc(shortDate(d)) + '"><small>' + 'SMTWTFS'[parse(d).getDay()] + '</small><b>' + (dd && dd.cleared ? '✓' : dd ? dd.done.length : '·') + '</b></span>'; }
  var st = S.store || {}, save = st.goal && st.target ? '<a class="panel cw-save" href="#store"><div class="cw-h">' + icon('coin') + '<b>Storehouse</b><span>' + esc(st.goal) + '</span></div><div class="bar"><i style="width:' + storePct() + '%"></i></div><p class="cw-s">' + baht(st.saved) + ' of ' + baht(st.target) + ' · ' + storePct() + '%</p></a>' : '';
  var wk = mondayOf(t), raidDays = 7 - Math.round((parse(t) - parse(wk)) / 86400000), now = new Date(), mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now;
  var md = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
  if (part === 'today') return '<section class="panel cw-today"><a class="cw-ring' + (gold ? ' gold' : '') + '" href="#today" aria-label="' + dn + (goal ? ' of ' + goal : '') + ' quests, ' + esc(rsub) + '">' + ring + '<span><b>' + dn + '</b>' + (goal ? '/' + goal : '') + '<small>' + esc(rsub) + '</small></span></a><div class="cw-next"><p class="cw-k">Today</p>' + safePanel(goalBar) + '<div class="wkstrip" aria-label="Last 7 days">' + days + '</div></div></section>';
  return '<div class="camp-w">' +
    '<section class="panel cw-verse"><p class="cw-k">Memory verse · ' + esc(v[0]) + '</p><p class="vtxt" id="vtxt"' + (verseShown ? '' : ' hidden') + '>' + esc(v[1]) + '</p><button class="btn ghost small" data-act="verse" aria-expanded="' + verseShown + '" aria-controls="vtxt">' + (verseShown ? 'Hide verse' : 'Reveal verse') + '</button></section>' +
    save +
    '<section class="panel cw-cd"><p class="cw-k">Timers</p><div class="cds">' +
    '<a href="#backlog"><span>New bounties</span><b id="cdBounty">' + (isNight() ? 'at 7:00' : fmtHMS(bountyLeft())) + '</b></a>' +
    '<a href="#today"><span>Day ends</span><b id="cdDay">' + fmtHMS(Math.floor(mid / 1000)) + '</b></a>' +
    '<a href="#boss"><span>Raid resets</span><b>' + raidDays + ' day' + (raidDays === 1 ? '' : 's') + '</b></a>' +
    '<a href="#brave"><span>Water Walk</span><b>' + walkLeft() + ' left · ' + md + 'd</b></a></div></section></div>';
}
function viewCamp() {
  var spots = (window.WQ_CAMP ? CAMP_SPOTS_ART : CAMP_SPOTS).map(function (s) {
    var dot = campSpotDot(s[0]), href = s[0] === 'life' ? '' : ' href="#' + s[0] + '"';
    return '<a class="banner"' + href + (s[0] === 'life' ? ' data-act="life" role="button" tabindex="0"' : '') + ' style="left:' + s[2] + '%;top:' + s[3] + '%"><span>' + (s[4] ? '<b class="bn-l">' + esc(s[1]) + '</b><b class="bn-s">' + esc(s[4]) + '</b>' : esc(s[1])) + '</span>' + (dot ? '<i class="rdot">' + (typeof dot === 'number' && dot > 1 ? dot : '') + '</i>' : '') + '</a>';
  }).join('');
  return campWidgets('today') + '<section class="camp' + (window.WQ_CAMP ? ' art' : '') + '"><canvas id="campCv" width="320" height="' + (window.WQ_CAMP ? 144 : 220) + '" role="img" aria-label="Your camp: the Tabernacle, tents, a well, a campfire, a watchtower and a sheep pen"></canvas>' +
    '<div class="camp-ev">' + trayHtml() + '</div>' + spots + '</section>' + campWidgets();
}
/* update 58: the holiday event banner on the Quests page */
function eventBanner() {
  var ev = eventOn(); if (!ev) return '';
  var left = eventLeft(ev), done = ((S.days[todayStr()] || {}).done || []).some(function (id) { return /^ev-/.test(id); });
  return '<a class="ev-banner" href="#today">' + evIcon(ev) + '<span><b>' + esc(ev.name) + '</b><small>' + (done ? 'Today’s event quest is done. ' : 'An event quest is on your Daily board. ') + (left ? left + ' day' + (left === 1 ? '' : 's') + ' left' : 'Last day') + ' · “' + esc(ev.verse[1]) + '” ' + esc(ev.verse[0]) + '</small></span></a>';
}
function viewQuestHub() {
  var t = todayStr(), day = ensureDay(t), left = day.board.length - day.done.length, b = ensureBoss(), boss = bossOf(b), bsx = ensureBounty(), bl = isNight() ? 0 : 3 - bsx.done.length, wl = walkLeft(), m = mult();
  var card = function (href, ic, name, sub, badge, cls) { return '<a class="qhub-c ' + (cls || '') + '" href="' + href + '"><span class="qh-ic">' + icon(ic) + (badge ? '<i class="rdot">' + badge + '</i>' : '') + '</span><span class="qh-t"><b>' + esc(name) + '</b><small>' + sub + '</small></span></a>'; };
  return '<section class="panel"><div class="sec-head"><h2>Quests</h2><span class="sub">Where the real-life work happens</span></div>' + safePanel(goalBar) +
    eventBanner() +
    '<div class="qh-chips"><span class="cs' + (S.streak ? ' hot' : '') + '">' + icon('flame') + S.streak + ' day streak</span><span class="cs">×' + m.toFixed(2) + ' XP</span><span class="cs">' + icon('shield') + S.shields + '/2 shields</span></div>' +
    '<div class="qhub">' +
    card('#today', 'star', 'Daily Quests', day.cleared ? 'Day cleared! Extra quests upgrade your chest.' : left + ' of ' + day.board.length + ' left today', day.cleared ? '' : left, 'daily') +
    card('#backlog', 'key', 'Bounties', isNight() ? 'Paused until 7:00 AM' : bl + ' open · new ones in <span id="qhBounty">' + fmtHMS(bountyLeft()) + '</span>', bl, 'bounty') +
    card('#boss', 'crown', 'Raid', esc(boss.name) + ' · ' + b.steps.filter(Boolean).length + '/3 steps', b.status === 'active' ? '' : '', 'raid') +
    card('#brave', 'drop', 'Water Walk', wl + ' hard quests left this month', wl, 'walk') +
    card('#urgent', 'sword', 'Urgent Quest', isMB() ? '👑 ' + esc(mbName()) + (S.idle.mbDown ? ' is on its knees!' : ' blocks the road') : 'Mini-boss at the end of stage ' + S.idle.stage, isMB() ? '!' : '', 'urgent' + (isMB() ? ' hot' : '')) +
    card('#bench', 'chip', 'Obsession', (function () { var o = obTotals(); return 'Deep dives in ' + obTracks().length + ' skills · ' + o.done + ' / ' + o.all + ' rungs'; })(), '', 'bench') +
    '</div></section>';
}
/* the world map: six lands along one road */
var MAP_PTS = [[52, 172], [150, 138], [256, 170], [264, 96], [160, 70], [62, 40]];
// update 52: where each land sits on the painted map (320 x 88): x, label y
var MAP_ART = [[58, 47], [150, 77], [280, 80], [286, 56], [172, 44], [122, 20]], MAP_FLAG = [[66, 60], [158, 52], [250, 60], [282, 26], [188, 22], [86, 14]], MAP_H = 88;
function mapArt() { return !!(window.WQ_CAMP && window.WQ_CAMP.map); }
function paintMap(cv) {
  if (mapArt()) {
    var im = artImg('map', function () { var c2 = document.getElementById('mapCv'); if (c2) paintMap(c2); }); if (!im) return;
    var g = cv.getContext('2d'), n = worldN(), done = S.world && S.world.done; g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0);
    if (!done && n > 1) { var cp = MAP_FLAG[n - 1]; g.fillStyle = '#3a2418'; g.fillRect(cp[0], cp[1], 1, 12); g.fillStyle = '#d83a3a'; g.fillRect(cp[0] + 1, cp[1], 7, 4); g.fillStyle = '#ffd23d'; g.fillRect(cp[0] + 1, cp[1], 2, 1); }
    return;
  }
  paintMapCode(cv);
}
function paintMapCode(cv) {
  var x = cv.getContext('2d'), W = 320, H = 210, n = worldN(), done = S.world && S.world.done;
  var R = function (a, b, w, h, c) { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); };
  R(0, 0, W, H, '#d8c08a'); for (var y = 0; y < H; y += 3) for (var a = (y % 2) * 3; a < W; a += 7) R(a, y, 1, 1, '#c8aa72');
  R(0, 0, W, 3, '#8a6a3a'); R(0, H - 3, W, 3, '#8a6a3a'); R(0, 0, 3, H, '#8a6a3a'); R(W - 3, 0, 3, H, '#8a6a3a');
  // the Great Sea on the left, the Nile at the bottom, the desert in the middle
  for (var s = 0; s < 70; s++) R(3, 20 + s * 2, 16 + Math.round(Math.sin(s / 6) * 6), 2, '#6a9ac0');
  for (var nl = 0; nl < 60; nl++) R(20 + nl * 2, 190 + Math.round(Math.sin(nl / 5) * 4), 3, 2, '#6a9ac0');
  // the road
  for (var i = 0; i < MAP_PTS.length - 1; i++) { var p = MAP_PTS[i], q = MAP_PTS[i + 1], steps = 30; for (var k = 0; k < steps; k += 2) { var t = k / steps; R(p[0] + (q[0] - p[0]) * t - 1, p[1] + (q[1] - p[1]) * t - 1, 3, 3, i + 1 < n || done ? '#8a2a2a' : '#8a7a5a'); } }
  var icons = [
    function (cx, cy) { for (var j = 0; j < 14; j++) R(cx - j, cy - 14 + j, j * 2 + 1, 1, j % 2 ? '#c8a060' : '#b89050'); }, // pyramid
    function (cx, cy) { for (var j = 0; j < 9; j++) R(cx - 10 + j, cy - 9 + j, 20 - j * 2, 1, '#efe2c4'); R(cx - 1, cy - 4, 3, 4, '#3a2418'); }, // tent
    function (cx, cy) { R(cx - 12, cy - 10, 24, 10, '#a08a66'); for (var j = -12; j < 12; j += 4) R(cx + j, cy - 13, 2, 3, '#a08a66'); R(cx - 2, cy - 6, 4, 6, '#3a2418'); }, // walls
    function (cx, cy) { R(cx - 12, cy - 4, 24, 4, '#6a6aa8'); R(cx - 8, cy - 8, 16, 4, '#5a5a98'); R(cx - 4, cy - 12, 8, 4, '#4a4a88'); }, // ziggurat
    function (cx, cy) { R(cx - 10, cy - 6, 20, 6, '#3a7a8a'); R(cx - 12, cy - 4, 4, 4, '#3a7a8a'); R(cx + 6, cy - 9, 2, 3, '#a8e0f8'); }, // the great fish
    function (cx, cy) { R(cx - 12, cy - 10, 24, 10, '#c8b8a0'); for (var j = -10; j < 12; j += 5) R(cx + j, cy - 8, 3, 5, '#8a7a6a'); R(cx - 12, cy - 12, 24, 2, '#a89880'); } // colosseum
  ];
  MAP_PTS.forEach(function (p, i) { var c = i + 1 < n || done ? 1 : i + 1 === n ? 2 : 0; R(p[0] - 15, p[1] - 2, 30, 6, c ? 'rgba(80,50,20,.25)' : 'rgba(80,50,20,.15)'); icons[i](p[0], p[1]); if (!c) { x.fillStyle = 'rgba(216,192,138,.55)'; x.fillRect(p[0] - 14, p[1] - 16, 28, 18); } });
  // the Knight's flag on the current land
  if (!done) { var cp = MAP_PTS[n - 1]; R(cp[0] + 12, cp[1] - 26, 1, 20, '#3a2418'); R(cp[0] + 13, cp[1] - 26, 8, 5, '#d83a3a'); }
}
function viewJourney() {
  var b = ensureBoss(), boss = bossOf(b), li = levelInfo(S.xp), n = worldN(), done = S.world && S.world.done, I = S.idle || {};
  var arena = '<div class="arena-panel hud-arena"><div class="arena-stage"><canvas id="arenaCv" class="arena-cv" width="320" height="128" role="img" aria-label="Pixel battle: your Knight faces ' + esc(idleTarget().name) + '. Knight health ' + Math.round(knightHpFrac(b) * 100) + ' percent."></canvas><div class="arena-top" id="arenaTop" aria-live="polite"></div></div>' + '<div class="arena-names"><span>Knight · Lv ' + li.level + ' · ' + esc(WBY[S.weapons.eq].name) + '</span><span id="tgtName">' + esc(idleTarget().name) + '</span></div></div>';
  var MP = mapArt() ? MAP_ART : MAP_PTS, MH = mapArt() ? MAP_H : 210;
  var labels = MP.map(function (p, i) { var c = i + 1 < n || done ? 'done' : i + 1 === n ? 'now' : 'lock', w = WORLDS[i]; return '<span class="wm-l ' + c + '" style="left:' + (p[0] / 320 * 100).toFixed(1) + '%;top:' + (mapArt() ? p[1] / MH * 100 : (p[1] + 6) / 210 * 100).toFixed(1) + '%"><b>' + (c === 'done' ? '✓ ' : c === 'lock' ? '🔒 ' : '⚔ ') + esc(w.name) + '</b>' + (c === 'now' ? '<small>Stage ' + (I.stage || 1) + ' / ' + wLen() + '</small>' : '') + '</span>'; }).join('');
  return '<section class="panel jr">' + arena + stageStrip() + safePanel(gearPanel) + '</section>' +
    '<section class="panel"><div class="sec-head"><h2>World Map</h2><span class="sub">World ' + n + ' of ' + WORLDS.length + ': ' + esc(WORLDS[n - 1].name) + ' · ' + esc(WORLDS[n - 1].sub) + '</span></div><div class="wmap' + (mapArt() ? ' art' : '') + '"><canvas id="mapCv" width="320" height="' + (mapArt() ? MAP_H : 210) + '" role="img" aria-label="World map of the six lands"></canvas>' + labels + '</div>' +
    worldProgress() + '</section>' + safePanel(bestiary);
}
/* apps behind the camp banners */
var FLEE_VERSES = [['1 Corinthians 10:13', 'God is faithful, who will not suffer you to be tempted above that ye are able; but will with the temptation also make a way to escape, that ye may be able to bear it.'],
  ['James 4:7', 'Submit yourselves therefore to God. Resist the devil, and he will flee from you.'], ['Psalm 46:1', 'God is our refuge and strength, a very present help in trouble.'],
  ['Proverbs 24:16', 'For a just man falleth seven times, and riseth up again.'], ['Genesis 39:12', 'And he left his garment in her hand, and fled, and got him out.']];
function fleeExtras() {
  var log = S.fleeLog || [], run = 0; for (var i = log.length - 1; i >= 0; i--) { if (log[i].s) break; run++; }
  var wins = log.filter(function (l) { return !l.s; }).slice(-24).reverse(), kinds = {}; FLEE_KINDS.forEach(function (k) { kinds[k[0]] = k[1]; });
  var v = FLEE_VERSES[Math.floor(seeded('fv-' + todayStr())() * FLEE_VERSES.length)];
  return '<section class="panel"><div class="sec-head"><h2>Standing firm</h2><span class="sub">' + (S.fleeWins || 0) + ' wins in all</span></div><div class="ff-stats"><div><b>' + run + '</b><span>wins in a row</span></div><div><b>' + (S.fleeWins || 0) + '</b><span>times you stood firm</span></div></div>' +
    '<p class="cw-k" style="margin-top:12px">Wall of wins</p><div class="ff-wall">' + (wins.length ? wins.map(function (w) { return '<span class="ff-w" title="' + esc(kinds[w.k] || 'An urge') + '">' + icon('shield') + '<small>' + esc(shortDate(w.d)) + '</small></span>'; }).join('') : '<p class="sub" style="font-size:13px">Your first win will hang here.</p>') + '</div></section>' +
    '<section class="panel cw-verse"><p class="cw-k">' + esc(v[0]) + ' (KJV)</p><p class="vtxt">' + esc(v[1]) + '</p></section>';
}
/* update 56: Prayers (Mark 12:31, "Love thy neighbour as thyself"). Write down what friends ask you to pray for,
   who it is for and what they are going through, so you never forget them. Pray each day, check in on them,
   and keep a wall of answered prayers. Flee! lives on as the second tab of this page.
   Each request: { id, who, what, tag, d (asked on), days (dates you prayed), ck (dates you checked in), ans (answered on), an (how) }.
   The list syncs between devices by id (js/sync.js: pray lists). It only lives in your private save, never in the repo. */
var prayTab = 'pray', prayAdd = false, prayEdit = null, prayAns = null, prayDel = null;
var PRAY_TAGS = [['health', 'Health'], ['family', 'Family'], ['work', 'Work / school'], ['heart', 'Heart & mind'], ['faith', 'Faith'], ['need', 'A need'], ['other', 'Other']];
var PRAY_XP_DAY = 5; // the first 5 prayers each day give a little Faith XP
var PRAY_VERSES = [['Mark 12:31', 'Thou shalt love thy neighbour as thyself. There is none other commandment greater than these.'],
  ['Galatians 6:2', 'Bear ye one another’s burdens, and so fulfil the law of Christ.'],
  ['James 5:16', 'Pray one for another, that ye may be healed. The effectual fervent prayer of a righteous man availeth much.'],
  ['Philippians 4:6', 'Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.'],
  ['1 Samuel 12:23', 'God forbid that I should sin against the LORD in ceasing to pray for you.'],
  ['Romans 12:15', 'Rejoice with them that do rejoice, and weep with them that weep.'],
  ['1 Thessalonians 5:17', 'Pray without ceasing.']];
function prayList() { if (!Array.isArray(S.prayers)) S.prayers = []; return S.prayers; }
function prayOpen() { return (S.prayers || []).filter(function (p) { return !p.ans; }); }
function prayedToday(p) { return (p.days || []).indexOf(todayStr()) >= 0; }
function prayDot() { var n = prayOpen().filter(function (p) { return !prayedToday(p); }).length; return S.urge ? '!' : n; }
function prayCount() { return (S.prayers || []).reduce(function (a, p) { return a + (p.days || []).length; }, 0); }
function prayToday() { return (S.prayers || []).filter(prayedToday).length; }
function prayFind(id) { return (S.prayers || []).filter(function (p) { return p.id === id; })[0]; }
function prayId() { return 'pr' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); } // random so the PC and iPad never make the same id
function daysSince(d) { return Math.round((parse(todayStr()) - parse(d)) / 86400000); }
function prayTag(k) { for (var i = 0; i < PRAY_TAGS.length; i++) if (PRAY_TAGS[i][0] === k) return PRAY_TAGS[i][1]; return 'Other'; }
function prayForm(p) {
  var pre = p ? 'pe-' : 'pn-', tg = p ? p.tag : 'other';
  return '<div class="pr-form"><label>Who is it for?<input type="text" id="' + pre + 'who" maxlength="40" placeholder="Name, like Mom or Pastor John" value="' + (p ? esc(p.who) : '') + '"></label>' +
    '<label>What are they going through?<textarea id="' + pre + 'what" maxlength="300" rows="2" placeholder="What they asked you to pray for">' + (p ? esc(p.what) : '') + '</textarea></label>' +
    '<label>Kind<select id="' + pre + 'tag">' + PRAY_TAGS.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === tg ? ' selected' : '') + '>' + esc(t[1]) + '</option>'; }).join('') + '</select></label>' +
    '<div class="row">' + (p ? '<button class="btn small" data-act="pray-save" data-id="' + esc(p.id) + '">Save</button><button class="btn ghost small" data-act="pray-cancel">Cancel</button>' : '<button class="btn small" data-act="pray-add">' + icon('pray') + ' Add to my list</button>' + (prayAdd ? '<button class="btn ghost small" data-act="pray-cancel">Cancel</button>' : '')) + '</div></div>';
}
function prayCard(p) {
  if (prayEdit === p.id) return '<div class="pr-c">' + prayForm(p) + '</div>';
  var done = prayedToday(p), n = (p.days || []).length, ck = (p.ck || []).slice(-1)[0] || p.d, gap = daysSince(ck);
  var nudge = gap >= 7 ? '<div class="pr-nudge">' + icon('heart') + '<span>It’s been ' + gap + ' days. Ask ' + esc(p.who) + ' how it’s going?</span><button class="btn ghost small" data-act="pray-ck" data-id="' + esc(p.id) + '">I checked in</button></div>' : '';
  var ans = prayAns === p.id ? '<div class="pr-form"><label>How did God answer?<textarea id="pa-note" maxlength="300" rows="2" placeholder="What happened (optional)"></textarea></label><div class="row"><button class="btn small" data-act="pray-ans-ok" data-id="' + esc(p.id) + '">Mark answered</button><button class="btn ghost small" data-act="pray-cancel">Cancel</button></div></div>' : '';
  return '<div class="pr-c' + (done ? ' done' : '') + '"><div class="pr-h"><b>' + esc(p.who) + '</b><span class="pr-tag t-' + esc(p.tag) + '">' + esc(prayTag(p.tag)) + '</span></div>' +
    '<p class="pr-w">' + esc(p.what).replace(/\n/g, '<br>') + '</p>' +
    '<p class="pr-m">Asked ' + esc(shortDate(p.d)) + (n ? ' · prayed ' + pl(n, 'day') : ' · not prayed for yet') + (gap < 7 && p.ck && p.ck.length ? ' · checked in ' + (gap ? gap + 'd ago' : 'today') : '') + '</p>' + nudge + ans +
    '<div class="row"><button class="btn small' + (done ? ' ghost' : '') + '" data-act="pray-did" data-id="' + esc(p.id) + '"' + (done ? ' disabled' : '') + '>' + (done ? '✓ Prayed today' : icon('pray') + ' I prayed') + '</button>' +
    (prayAns === p.id ? '' : '<button class="btn ghost small" data-act="pray-ans" data-id="' + esc(p.id) + '">Answered!</button>') +
    '<button class="btn ghost small" data-act="pray-edit" data-id="' + esc(p.id) + '">Edit</button>' +
    '<button class="btn ghost small" data-act="pray-del" data-id="' + esc(p.id) + '">' + (prayDel === p.id ? 'Tap again to remove' : 'Remove') + '</button></div></div>';
}
function viewPray() {
  var tabs = '<div class="seg stabs pr-tabs" role="tablist" aria-label="Prayers sections">' + [['pray', 'Prayers'], ['flee', 'Flee!']].map(function (x) { var d = x[0] === 'flee' ? (S.urge ? '!' : '') : prayOpen().filter(function (p) { return !prayedToday(p); }).length; return '<button class="btn small' + (prayTab === x[0] ? '' : ' ghost') + '" role="tab" aria-selected="' + (prayTab === x[0]) + '" data-act="pray-tab" data-t="' + x[0] + '">' + x[1] + (d ? '<i class="rdot">' + d + '</i>' : '') + '</button>'; }).join('') + '</div>';
  if (prayTab === 'flee') return tabs + '<section class="panel">' + fleeBody() + '</section>' + fleeExtras();
  var open = prayOpen(), ans = (S.prayers || []).filter(function (p) { return p.ans; }).sort(function (a, b) { return a.ans < b.ans ? 1 : -1; });
  open.sort(function (a, b) { return prayedToday(a) - prayedToday(b) || (a.d < b.d ? 1 : -1); }); // not yet prayed today first, newest first
  var left = open.filter(function (p) { return !prayedToday(p); }).length;
  var v = PRAY_VERSES[Math.floor(seeded('pv-' + todayStr())() * PRAY_VERSES.length)];
  return tabs +
    '<section class="panel pr-hero"><div class="sec-head"><h2>Prayer List</h2><span class="sub">' + (open.length ? (left ? left + ' of ' + open.length + ' still to lift up today' : 'You prayed for everyone today ✓') : 'Love your neighbor') + '</span></div>' +
    '<p class="sub">When a friend asks you to pray, write it here so you never forget, and so you remember what they are going through. Each day, pray and tap “I prayed”.</p>' +
    (prayAdd || !open.length ? prayForm(null) : '<div class="row" style="margin-top:8px"><button class="btn small" data-act="pray-new">+ New prayer request</button></div>') + '</section>' +
    '<section class="panel"><div class="sec-head"><h2>Lifting up</h2><span class="sub">' + open.length + (open.length === 1 ? ' person' : ' people') + ' · ' + pl(prayCount(), 'prayer') + ' in all</span></div>' +
    (open.length ? '<div class="pr-list">' + open.map(prayCard).join('') + '</div>' : '<p class="sub" style="font-size:13px">No requests yet. The next time someone says “please pray for me”, add them here.</p>') + '</section>' +
    (ans.length ? '<section class="panel"><div class="sec-head"><h2>Answered prayers</h2><span class="sub">' + (ans.length === 1 ? 'God answered once' : 'God answered ' + ans.length + ' times') + '</span></div><div class="pr-list">' +
      ans.slice(0, 40).map(function (p) { return '<div class="pr-c ans"><div class="pr-h"><b>' + icon('star') + esc(p.who) + '</b><small>' + esc(shortDate(p.ans)) + '</small></div><p class="pr-w">' + esc(p.what) + '</p>' + (p.an ? '<p class="pr-an">“' + esc(p.an) + '”</p>' : '') +
        '<div class="row"><button class="btn ghost small" data-act="pray-del" data-id="' + esc(p.id) + '">' + (prayDel === p.id ? 'Tap again to remove' : 'Remove') + '</button></div></div>'; }).join('') + '</div></section>' : '') +
    '<section class="panel cw-verse"><p class="cw-k">' + esc(v[0]) + ' (KJV)</p><p class="vtxt">' + esc(v[1]) + '</p></section>';
}
function prayAct(act, b) {
  prayList(); var id = b.getAttribute('data-id'), p = id ? prayFind(id) : null;
  if (act !== 'pray-del') prayDel = null;
  if (act === 'pray-tab') { prayTab = b.getAttribute('data-t'); prayEdit = prayAns = null; render(); return; }
  if (act === 'pray-cancel') { prayEdit = prayAns = null; prayAdd = false; render(); return; }
  if (act === 'pray-new') { prayAdd = true; render(); var wi = $('#pn-who'); if (wi) wi.focus(); return; }
  if (act === 'pray-add' || act === 'pray-save') {
    var pre = act === 'pray-add' ? 'pn-' : 'pe-', who = ($('#' + pre + 'who') || {}).value || '', what = ($('#' + pre + 'what') || {}).value || '', tag = ($('#' + pre + 'tag') || {}).value || 'other';
    who = who.trim().slice(0, 40); what = what.trim().slice(0, 300);
    if (!who) { toast('Write who the prayer is for first.'); return; }
    if (act === 'pray-add') { S.prayers.push({ id: prayId(), who: who, what: what, tag: tag, d: todayStr(), days: [], ck: [] }); prayAdd = false; toast('🙏 ' + who + ' is on your prayer list.'); }
    else if (p) { p.who = who; p.what = what; p.tag = tag; prayEdit = null; }
    persist(); render(); return;
  }
  if (!p) return;
  if (act === 'pray-did') {
    if (prayedToday(p)) return;
    var before = prayToday(); if (!p.days) p.days = []; p.days.push(todayStr()); p.days = p.days.slice(-400);
    if (before < PRAY_XP_DAY) { var fx = Math.round(6 * mult()); addXp(fx, 'F'); toast('🙏 Prayed for ' + p.who + '. +' + fx + ' Faith XP'); }
    else toast('🙏 Prayed for ' + p.who + '.');
    persist(); render(); return;
  }
  if (act === 'pray-ck') { if (!p.ck) p.ck = []; p.ck.push(todayStr()); p.ck = p.ck.slice(-100); persist(); render(); toast('💛 Thank you for caring for ' + p.who + '.'); return; }
  if (act === 'pray-edit') { prayEdit = id; prayAns = null; render(); return; }
  if (act === 'pray-ans') { prayAns = id; prayEdit = null; render(); return; }
  if (act === 'pray-ans-ok') {
    if (p.ans) return;
    var note = (($('#pa-note') || {}).value || '').trim().slice(0, 300);
    p.ans = todayStr(); if (note) p.an = note; prayAns = null; var ax = Math.round(25 * mult()); addXp(ax, 'F');
    log('Answered prayer for ' + p.who);
    persist(); render(); showText('PRAYER ANSWERED!', '“The LORD hath heard my supplication” (Psalm 6:9). ' + p.who + '’s answer now hangs on your wall. +' + ax + ' Faith XP. Maybe tell them you were praying.');
    return;
  }
  if (act === 'pray-del') {
    if (prayDel !== id) { prayDel = id; render(); return; }
    S.prayers = S.prayers.filter(function (x) { return x.id !== id; }); prayDel = null; persist(); render(); return;
  }
}
function valveChart() {
  var t = todayStr(), log = {}, sum = 0, cnt = 0, bars = '';
  (S.valveLog || []).forEach(function (h) { log[h.d] = h.l; });
  for (var i = 13; i >= 0; i--) { var d = addDays(t, -i), l = log[d]; if (l != null) { sum += l; cnt++; } bars += '<span class="vc' + (l == null ? ' none' : ' l' + l) + '" title="' + esc(shortDate(d)) + (l == null ? ': no check-in' : ': ' + (l + 1) + ' · ' + VALVE[l]) + '"><i style="height:' + (l == null ? 4 : 18 + l * 18) + '%"></i><small>' + parse(d).getDate() + '</small></span>'; }
  var avg = cnt ? sum / cnt + 1 : 0;
  return '<section class="panel"><div class="sec-head"><h2>Last 14 days</h2><span class="sub">' + (cnt ? 'Average ' + avg.toFixed(1) + ' of 5 · ' + cnt + ' check-ins' : 'Check in daily to see your pattern') + '</span></div><div class="vchart">' + bars + '</div>' +
    (cnt >= 3 && avg >= 3.5 ? '<p class="qwhy">Your tank has been running full. Pick one way to let pressure out this week: a walk, a talk with a friend, or writing it out to God.</p>' : '') + '</section>';
}
function quoteIdx() { var t = todayStr(); return (Math.floor(seeded('quote-' + t)() * QUOTES.length) + quoteShift) % QUOTES.length; }
function viewScrollApp() {
  var Q = S.quotes, i = quoteIdx(), q = QUOTES[i], fav = Q.fav.indexOf(i) >= 0;
  if (Q.seen.indexOf(i) < 0) { Q.seen.push(i); persist(); }
  var list = Q.seen.slice().reverse().filter(function (k) { return !scrollFavOnly || Q.fav.indexOf(k) >= 0; });
  list.sort(function (a, b) { return (Q.fav.indexOf(b) >= 0) - (Q.fav.indexOf(a) >= 0); });
  return '<section class="panel scroll"><div class="scroll-in"><p class="scroll-k">Today’s scroll</p><blockquote>“' + esc(q[0]) + '”</blockquote><p class="scroll-by">— ' + esc(q[1]) + '</p></div><div class="row"><button class="btn ghost small" data-act="quote">Another</button><button class="btn small' + (fav ? '' : ' ghost') + '" data-act="qfav" data-i="' + i + '" aria-pressed="' + fav + '">' + (fav ? '★ Favorite' : '☆ Favorite') + '</button></div></section>' +
    '<section class="panel"><div class="sec-head"><h2>Scroll library</h2><span class="sub">' + Q.seen.length + ' of ' + QUOTES.length + ' scrolls found · ' + Q.fav.length + ' ★</span></div><div class="row"><button class="btn small' + (scrollFavOnly ? ' ghost' : '') + '" data-act="qfilter" data-f="0">All</button><button class="btn small' + (scrollFavOnly ? '' : ' ghost') + '" data-act="qfilter" data-f="1">★ Favorites</button></div>' +
    '<div class="qlib">' + (list.length ? list.map(function (k) { var x = QUOTES[k], fv = Q.fav.indexOf(k) >= 0; return '<div class="ql"><p>“' + esc(x[0]) + '” <small>— ' + esc(x[1]) + '</small></p><button class="ql-star' + (fv ? ' on' : '') + '" data-act="qfav" data-i="' + k + '" aria-label="' + (fv ? 'Remove from favorites' : 'Add to favorites') + '">' + (fv ? '★' : '☆') + '</button></div>'; }).join('') : '<p class="sub" style="font-size:13px">No favorites yet. Tap ☆ on a scroll you love.</p>') + '</div></section>';
}
var scrollFavOnly = false, mailOpen = null;
/* the Mailbox: a weekly report every Monday, and letters for big moments */
function mailUnread() { return (S.mail || []).filter(function (m) { return !m.read; }).length; }
function sendMail(id, title, body) { if (!S.mail) S.mail = []; if (S.mail.some(function (m) { return m.id === id; })) return false; S.mail.push({ id: id, d: todayStr(), t: title, b: body, read: 0 }); if (S.mail.length > 60) S.mail = S.mail.slice(-60); return true; }
// update 58: the week's Ebenezer Stones come back in the Monday letter, so the good things are remembered and the thanks goes up again
function stoneLines(wk) {
  var st = (S.stones || []).filter(function (x) { return x.d >= wk && x.d <= addDays(wk, 6); });
  if (!st.length) return '';
  return '\n\nStones you laid this week (Hitherto hath the LORD helped us):\n' + st.slice(-5).map(function (x) { return '• ' + x.t + (x.g ? ' (thank You, Lord, for ' + x.g + ')' : ''); }).join('\n');
}
function weekReport(wk) {
  var q = 0, cl = 0, best = 0, bestD = '', fl = 0, vs = [], tot = 0;
  for (var i = 0; i < 7; i++) { var d = addDays(wk, i), dd = S.days[d]; if (dd) { var n = dd.done.length - (dd.skipped || []).length; q += n; if (dd.cleared) cl++; if (n > best) { best = n; bestD = d; } tot++; } }
  (S.fleeLog || []).forEach(function (l) { if (!l.s && l.d >= wk && l.d <= addDays(wk, 6)) fl++; });
  (S.valveLog || []).forEach(function (h) { if (h.d >= wk && h.d <= addDays(wk, 6)) vs.push(h.l + 1); });
  if (!tot) return null;
  var avg = vs.length ? (vs.reduce(function (a, b) { return a + b; }, 0) / vs.length).toFixed(1) : null;
  return 'Here is your week of ' + shortDate(wk) + ' to ' + shortDate(addDays(wk, 6)) + ':\n\n• ' + pl(q, 'quest') + ' done\n• ' + cl + ' of 7 days cleared' + (best ? '\n• Best day: ' + shortDate(bestD) + ' with ' + pl(best, 'quest') : '') + (fl ? '\n• You stood firm ' + pl(fl, 'time') : '') + (avg ? '\n• Pressure check-ins averaged ' + avg + ' of 5' : '') + stoneLines(wk) +
    '\n\n' + (cl >= 5 ? 'A strong week. Well done, good and faithful servant. Keep the fire going.' : cl >= 3 ? 'Solid ground. Pick the one day you missed most and guard it this week.' : 'A quiet week. That is okay: His mercies are new every morning (Lamentations 3:23). Start small today.');
}
function ensureMail() {
  if (!Array.isArray(S.mail)) S.mail = [];
  if (!S.quotes || !Array.isArray(S.quotes.seen)) S.quotes = { seen: [], fav: [] }; if (!Array.isArray(S.quotes.fav)) S.quotes.fav = [];
  if (!Array.isArray(S.fleeLog)) S.fleeLog = [];
  var t = todayStr(), changed = false;
  changed = sendMail('welcome50', 'Welcome to the Camp', 'Your quest board has moved into a camp in the wilderness.\n\n• Tap the banners to open Study, Prayers, Check-in, Scroll, Life, Games and this Mailbox.\n• Quests holds your Daily Quests, Bounties, Raid and Water Walk.\n• Journey shows your Knight’s battle and the World Map.\n• Tap your face in the top corner for Status and Settings.\n\nA new letter comes every Monday with your weekly report.') || changed;
  var prev = addDays(mondayOf(t), -7), rep = weekReport(prev);
  if (rep) changed = sendMail('w:' + prev, 'Weekly report · ' + shortDate(prev), rep) || changed;
  var lv = levelInfo(S.xp).level; for (var L = 10; L <= lv; L += 10) changed = sendMail('lv:' + L, 'Level ' + L + '!', 'You reached level ' + L + ' and the title “' + titleFor(L) + '”. Every level here is real work you did out there. Keep climbing.') || changed;
  [7, 30, 100, 365].forEach(function (k) { if ((S.bestStreak || 0) >= k) changed = sendMail('st:' + k, k + '-day streak!', k + ' days in a row. “Let us not be weary in well doing: for in due season we shall reap, if we faint not.” (Galatians 6:9)') || changed; });
  var wc = worldN() - 1 + (S.world && S.world.done ? 1 : 0);
  for (var w = 1; w <= wc; w++) { changed = sendMail('wd:' + w, 'You cleared ' + WORLDS[w - 1].name + '!', 'The Knight has left ' + WORLDS[w - 1].name + ' (' + WORLDS[w - 1].sub + ') behind. ' + (WORLDS[w] ? 'Next land: ' + WORLDS[w].name + '. Tougher foes, better loot.' : 'Every land is conquered. Proclaim the Jubilee!')) || changed; }
  if (changed) persist();
}
function viewMail() {
  var M = (S.mail || []).slice().reverse();
  return '<section class="panel"><div class="sec-head"><h2>Mailbox</h2><span class="sub">' + mailUnread() + ' unread · weekly reports every Monday</span></div><div class="mail">' +
    (M.length ? M.map(function (m) { var o = mailOpen === m.id; return '<div class="ml' + (m.read ? '' : ' unread') + (o ? ' open' : '') + '"><button class="ml-h" data-act="mail" data-id="' + esc(m.id) + '" aria-expanded="' + o + '">' + icon('note') + '<b>' + esc(m.t) + '</b><small>' + esc(shortDate(m.d)) + '</small>' + (m.read ? '' : '<i class="rdot"></i>') + '</button>' + (o ? '<div class="ml-b">' + esc(m.b).replace(/\n/g, '<br>') + '</div>' : '') + '</div>'; }).join('') : '<p class="sub">No letters yet.</p>') + '</div></section>';
}
function viewApp(k) {
  var T = { study: 'Study', pray: 'Prayers', valve: 'Check-in', scroll: 'Scroll', mail: 'Mailbox' }[k];
  var body = k === 'study' ? viewStudy() : k === 'pray' ? viewPray() : k === 'valve' ? '<section class="panel">' + valveBody() + '</section>' + stonePanel() + valveChart() : k === 'scroll' ? viewScrollApp() : viewMail();
  return backBar('#camp', 'Camp', T) + body;
}

function render() {
  stopArena(); route(); ensureIdle(); ensureMail(); renderHud();
  var qb = function (title, v) { return backBar('#quests', 'Quests', title) + v; };
  var v = tab === 'camp' ? viewCamp() : tab === 'quests' ? viewQuestHub() : tab === 'journey' ? viewJourney() : tab === 'boss' ? qb('Raid', viewBoss()) : tab === 'backlog' ? qb('Bounties', viewBounties()) : tab === 'brave' ? qb('Water Walk', viewBrave()) : tab === 'urgent' ? qb('Urgent Quest', viewUrgent()) : tab === 'bench' ? qb('Obsession', viewBench()) : tab === 'today' ? qb('Daily Quests', viewToday()) :
    tab === 'relics' ? viewRelics() : tab === 'shop' ? viewShop() : tab === 'stats' ? profTabs() + viewStats() : tab === 'settings' ? profTabs() + viewSettings() : tab === 'games' ? viewGames() : tab === 'store' ? backBar('#camp', 'Camp', 'Joseph’s Storehouse') + viewStore() : tab === 'fame' ? backBar('#camp', 'Camp', 'Hall of Fame') + viewFame() : viewApp(tab);
  var foc = document.activeElement, focId = foc && foc.id && /^(cin-|dta-|stone|valveNote|pn-|pe-)/.test(foc.id) ? foc.id : null, focAt = focId ? foc.selectionStart : 0; // update 55: keep typing after a redraw
  // update 58: half-typed text survives a redraw (a sync from the other device, the timers) instead of vanishing
  var keepTx = {}; Array.prototype.forEach.call(document.querySelectorAll('#app input[type=text][id], #app textarea[id]'), function (el) { if (el.value && /^(stone|valveNote|pn-|pe-)/.test(el.id)) keepTx[el.id] = el.value; });
  $('#app').innerHTML = '<div class="page page-' + tab + '" style="display:grid;gap:16px;min-width:0">' + v + '</div>';
  paintSync();
  for (var kid in keepTx) { var ke = document.getElementById(kid); if (ke && !ke.value) ke.value = keepTx[kid]; }
  if (focId) { var fe = document.getElementById(focId); if (fe) { try { fe.focus({ preventScroll: true }); fe.setSelectionRange(focAt, focAt); } catch (e) {} } }
  var cc = $('#campCv'); if (cc) paintCamp(cc); var mc = $('#mapCv'); if (mc) paintMap(mc);
  initArena(); if (tab === 'fame') { drawTrophies(); fameSeenAll(); } if (tab === 'games' && mgOpen && MGI[mgOpen]) MGI[mgOpen].start(); if (trayOpen && !$('#ov').hidden && $('#ov').getAttribute('data-tray')) showTray(trayOpen); drawWeapons(); try { drawFoes(); } catch (e) { console.error(e); } if (tab === 'urgent') drawUrgFoe();
}
function profTabs() { return '<div class="backbar"><a class="backb" href="#camp">‹ Camp</a><div class="seg"><a href="#stats"' + (tab === 'stats' ? ' aria-current="page"' : '') + '>Status</a><a href="#settings"' + (tab === 'settings' ? ' aria-current="page"' : '') + '>Settings</a></div></div>'; }

/* equip pickers */
function showSlotPicker(i) {
  var cur = S.equip[i];
  // only relics you are not already wearing; the one in this slot is shown on top
  var owned = RELICS.filter(function (r) { return isComplete(r.id); });
  var list = owned.filter(function (r) { return S.equip.indexOf(r.id) < 0; });
  var cr = cur && RELICS.find(function (r) { return r.id === cur; });
  var opts = list.map(function (r) {
    return '<button class="opt" data-act="equip" data-slot="' + i + '" data-id="' + r.id + '"><span class="relic ' + r.rarity + '" style="border:0;box-shadow:none;background:none;padding:0">' + relicIcon(r, 'ico') + '</span><span><span class="on">' + esc(r.name) + '</span><br><span class="od">' + esc(r.fx.map(effText).join(' · ')) + '</span></span></button>';
  }).join('');
  $('#ov').hidden = false;
  $('#ov').innerHTML = '<div class="ov-card"><h2>Slot ' + (i + 1) + '</h2>' +
    (cr ? '<p class="sub">Wearing: <b>' + esc(cr.name) + '</b></p>' : '') +
    (owned.length ? '<div class="pick">' + (opts || '<p class="sub">All your finished relics are already equipped. Craft another one to swap.</p>') + (cur ? '<button class="opt" data-act="equip" data-slot="' + i + '" data-id=""><span></span><span class="on">Unequip this slot</span></button>' : '') + '</div>' : '<p>Complete a relic first. Open chests to collect parts, then craft with Scrap.</p>') +
    '<button class="btn ghost" data-act="closeov">Close</button></div>';
}
function showRelicSlotChoice(id) {
  var r = RBY[id];
  var opts = [0, 1, 2].map(function (i) {
    var c = S.equip[i] && RBY[S.equip[i]];
    return '<button class="opt" data-act="equip" data-slot="' + i + '" data-id="' + id + '"><span></span><span><span class="on">Slot ' + (i + 1) + '</span><br><span class="od">' + (c ? 'Replaces ' + esc(c.name) : 'Empty') + '</span></span></button>';
  }).join('');
  $('#ov').hidden = false;
  $('#ov').innerHTML = '<div class="ov-card"><h2>Equip ' + esc(r.name) + '</h2><p>' + esc(r.fx.map(effText).join(' · ')) + '</p><div class="pick">' + opts + '</div><button class="btn ghost" data-act="closeov">Close</button></div>';
}

/* ---------- events ---------- */
/* update 26: juice. Click sounds, and Gold / XP that bursts out of the button and flies to your counters. */
/* update 26: next-unlock goal bar. Always shows the nearest reward, so the next small step is obvious. */
function nextGoals() {
  var out = [], day = ensureDay(todayStr()), need = day.need || 5, li = levelInfo(S.xp);
  if (!day.cleared && !day.missed) out.push({ k: 'day', ic: 'chest', f: day.done.length / need, txt: pl(need - day.done.length, 'more quest') + ' to clear the day', rw: 'chest + streak', href: '#today' });
  out.push({ k: 'lv', ic: 'star', f: li.into / li.need, txt: (li.need - li.into) + ' XP to level ' + (li.level + 1), rw: titleFor(li.level + 1) !== titleFor(li.level) ? 'new title' : 'level up', href: '#today' });
  var w = S.weapons && WBY[S.weapons.eq], l = w ? weaponLv(w.id) : 0;
  if (w && l && l < 10) { var c = wupCost(l), sil = (S.idle && S.idle.silver) || 0, f = Math.min(S.gold / c.g, c.s ? sil / c.s : 1);
    out.push({ k: 'wp', ic: 'sword', f: f, txt: f >= 1 ? 'Upgrade ready: ' + w.name + ' +' + l : (S.gold < c.g ? (c.g - S.gold) + ' G' : (c.s - sil) + ' silver') + ' to upgrade ' + w.name, rw: '+' + l + ' power', href: '#relics' }); }
  return out;
}
function goalBar() {
  var gs = nextGoals(), g = gs[0].k === 'day' ? gs[0] : gs.slice().sort(function (a, b) { return Math.min(1, b.f) - Math.min(1, a.f); })[0];
  var pct = Math.max(3, Math.min(100, Math.round(g.f * 100))), ready = g.f >= 1;
  return '<a class="goalbar' + (ready ? ' ready' : '') + '" href="' + g.href + '" aria-label="Next goal: ' + esc(g.txt) + '">' + icon(g.ic) + '<span class="gb-body"><span class="gb-txt"><b>NEXT</b> ' + esc(g.txt) + '</span><span class="gb-bar"><i style="width:' + pct + '%"></i></span></span><span class="gb-rw">' + esc(g.rw) + '</span></a>';
}
var FX = { cv: null, g: null, parts: [], tokens: [], raf: 0, combo: 0, comboT: 0 };
function fxLayer() {
  if (FX.cv) return FX.cv;
  var c = document.createElement('canvas'); c.id = 'fxLayer'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c);
  FX.cv = c; FX.g = c.getContext('2d'); fxResize(); window.addEventListener('resize', fxResize); return c;
}
function fxResize() { if (!FX.cv) return; var d = window.devicePixelRatio || 1; FX.cv.width = innerWidth * d; FX.cv.height = innerHeight * d; FX.g.setTransform(d, 0, 0, d, 0, 0); FX.g.imageSmoothingEnabled = false; }
// a crisp, clearly audible UI tick (the old one was too quiet to hear over the music)
function sfxClick() { if (!S || !S.sound) return; var a = audio(); if (!a) return; var q = idleMute > performance.now() ? 2.2 : 1; tone(1400, 700, 0.05, 'square', 0.07 * q); tone(2100, 2100, 0.025, 'triangle', 0.05 * q); noise(0.03, 0.05 * q, 0, 6000); }
function sfxPickup(kind) {
  if (!S || !S.sound) return;
  var now = performance.now(); FX.combo = now - FX.comboT < 350 ? Math.min(FX.combo + 1, 14) : 0; FX.comboT = now;
  var f = 880 * Math.pow(2, FX.combo / 12);
  if (kind === 'xp') tone(f * 0.75, f * 1.5, 0.07, 'sine', 0.05); else { tone(f, f, 0.04, 'square', 0.03); tone(f * 1.5, f * 1.5, 0.08, 'square', 0.03, 0.04); }
}
function fxBump(el) { if (!el) return; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
function fxTarget(kind) {
  var el = kind === 'gold' ? document.getElementById('hudGold') : document.querySelector('.tb-bar.xp');
  if (!el) return { x: innerWidth - 40, y: 20, el: null };
  var r = el.getBoundingClientRect(); return { x: r.left + (kind === 'gold' ? 10 : r.width * 0.5), y: r.top + r.height / 2, el: el };
}
function juice(rect, gold, xp, big) {
  if (!rect) return; fxLayer();
  var rm = reduced(), cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
  var cols = gold > 0 ? ['#ffd54a', '#ffe9a0', '#f2b52e', '#ffffff'] : ['#7fd0ff', '#c0ecff', '#ffffff'];
  var n = rm ? 6 : big ? 70 : 26;
  for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = (big ? 260 : 160) * (0.35 + Math.random()); FX.parts.push({ x: cx + (Math.random() - 0.5) * rect.width * 0.6, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, life: 0.5 + Math.random() * 0.5, max: 1, col: cols[i % cols.length], sz: Math.random() < 0.3 ? 4 : 3, g: 420 }); }
  if (big) for (var j = 0; j < 40 && !rm; j++) FX.parts.push({ x: innerWidth / 2, y: innerHeight * 0.35, vx: (Math.random() - 0.5) * 520, vy: -Math.random() * 420, life: 1.2, max: 1.2, col: ['#ff6a5f', '#ffd54a', '#5df2ff', '#9dff5a', '#c77dff'][j % 5], sz: 4, g: 520 });
  var add = function (kind, amt, max) {
    if (amt <= 0) return; var k = Math.min(max, Math.max(1, Math.ceil(amt / (kind === 'gold' ? 4 : 6)))), tg = fxTarget(kind);
    for (var i = 0; i < k; i++) {
      var a = Math.random() * 6.283, v = 120 + Math.random() * 140;
      FX.tokens.push({ kind: kind, x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, t: -i * 0.035, tg: tg, trail: [], done: false });
    }
  };
  if (!rm) { add('gold', gold, 14); add('xp', xp, 10); }
  else { if (gold > 0) { sfxPickup('gold'); fxBump(fxTarget('gold').el); } if (xp > 0) fxBump(fxTarget('xp').el); }
  if (!FX.raf) { FX.last = performance.now(); FX.raf = requestAnimationFrame(fxFrame); }
}
function fxFrame(now) {
  var dt = Math.max(0, Math.min(0.05, (now - FX.last) / 1000)); FX.last = now; var g = FX.g; g.clearRect(0, 0, innerWidth, innerHeight);
  FX.parts = FX.parts.filter(function (p) { p.life -= dt; if (p.life <= 0) return false; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = Math.min(1, p.life / p.max * 1.6); g.fillStyle = p.col; g.fillRect(Math.round(p.x), Math.round(p.y), p.sz, p.sz); return true; });
  FX.tokens = FX.tokens.filter(function (k) {
    k.t += dt; if (k.t < 0) return true;
    // first pop outward, then home in on the counter
    if (k.t < 0.28) { k.vy += 500 * dt; k.vx *= 0.96; } else { var dx = k.tg.x - k.x, dy = k.tg.y - k.y, d = Math.sqrt(dx * dx + dy * dy) || 1, sp = 260 + (k.t - 0.28) * 2200; k.vx += (dx / d * sp - k.vx) * Math.min(1, dt * 9); k.vy += (dy / d * sp - k.vy) * Math.min(1, dt * 9); if (d < 14) { sfxPickup(k.kind); fxBump(k.tg.el); for (var i = 0; i < 5; i++) FX.parts.push({ x: k.tg.x, y: k.tg.y, vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.7) * 160, life: 0.3, max: 0.3, col: k.kind === 'gold' ? '#fff3b0' : '#c0ecff', sz: 2, g: 300 }); return false; } }
    k.x += k.vx * dt; k.y += k.vy * dt; k.trail.push(k.x, k.y); if (k.trail.length > 16) k.trail.splice(0, 2);
    var c1 = k.kind === 'gold' ? '#ffd54a' : '#7fd0ff', c2 = k.kind === 'gold' ? '#fff3b0' : '#ffffff';
    for (var i = 0; i < k.trail.length; i += 2) { g.globalAlpha = (i + 2) / k.trail.length * 0.6; g.fillStyle = c1; g.fillRect(Math.round(k.trail[i]) - 1, Math.round(k.trail[i + 1]) - 1, 3, 3); }
    g.globalAlpha = 1; g.fillStyle = '#0b0d14'; g.fillRect(Math.round(k.x) - 4, Math.round(k.y) - 4, 9, 9); g.fillStyle = c1; g.fillRect(Math.round(k.x) - 3, Math.round(k.y) - 3, 7, 7); g.fillStyle = c2; g.fillRect(Math.round(k.x) - 2, Math.round(k.y) - 2, 2, 2);
    return k.t < 3;
  });
  g.globalAlpha = 1;
  if (FX.parts.length || FX.tokens.length) FX.raf = requestAnimationFrame(fxFrame); else { FX.raf = 0; g.clearRect(0, 0, innerWidth, innerHeight); }
}
function goldCountUp(from, to) {
  var el = document.getElementById('hudGold'); if (!el || to <= from || reduced()) return; var t0 = performance.now(), dur = 700;
  (function step(now) { var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3), cur = document.getElementById('hudGold'); if (!cur) return; cur.textContent = Math.round(from + (to - from) * e) + ' G'; if (p < 1) requestAnimationFrame(step); })(t0);
}
document.addEventListener('pointerdown', function (e) {
  if (!knightHere()) claimKnight();
  var b = e.target.closest('button, a, [data-act], .tb, summary'); if (!b || b.disabled) return;
  sfxClick(); try { if (navigator.vibrate) navigator.vibrate(8); } catch (err) {}
}, true);
document.addEventListener('click', function (e) {
  var dotEl = e.target.closest && e.target.closest('[data-dot]'); if (dotEl) { var dt = dotEl.getAttribute('data-dot'), dk = armDots()[dt]; setTimeout(function () { seeDot(dt, dk); }, 0); }
  var b = e.target.closest('[data-act]'); if (!b) return;
  var act = b.getAttribute('data-act');
  // remember where the tap was, and what you had, so any reward can burst out of this button
  var jRect = b.getBoundingClientRect(), jG = S.gold, jX = S.xp, jL = levelInfo(S.xp).level;
  setTimeout(function () { var dg = S.gold - jG, dx = S.xp - jX, up = levelInfo(S.xp).level > jL; if (dg > 0 || dx > 0) { juice(jRect, dg, dx, up); goldCountUp(jG, S.gold); } }, 0);
  if (act === 'relicpin') { var pid = b.getAttribute('data-id'); if (pid && !canPin(RBY[pid])) return; S.relicPin = pid || null; persist(); render(); if (pid) toast('📌 Tracking ' + RBY[pid].name + '. More ' + RAR[RBY[pid].rarity].label + ' parts and Blueprints will go to it.'); return; }
  if (act === 'foc') { focOpen(b.getAttribute('data-id')); return; }
  if (act === 'foc-go') { focStart(+b.getAttribute('data-m')); return; }
  if (act === 'foc-done') { focFinish(true); return; }
  if (act === 'foc-x') { if (FOC && FOC.end && !FOC.fin) focCount(FOC.mins * 60 - focLeft()); focClose(); return; }
  if (act === 'claim' || act === 'mstep') {
    var id = b.getAttribute('data-id'), si = act === 'mstep' ? +b.getAttribute('data-s') : null;
    if (act === 'claim' && FOC && FOC.id === id) { if (FOC.end && !FOC.fin) focCount(FOC.mins * 60 - focLeft()); focClose(); }
    var r = claimQuest(id, si);
    if (!r) return;
    render(); battleOv(r.atk);
    var nc = document.querySelector('[data-qid="' + id + '"]');
    if (nc) { nc.classList.add('hit'); nc.insertAdjacentHTML('beforeend', '<span class="cross"></span><span class="pop">+' + r.gold + ' G</span>'); }
    beep(0);
    var lag = r.atk && !reduced() ? 2400 : 0, later = function (h, p) { if (lag) setTimeout(function () { showText(h, p); beep(3); }, lag); else { showText(h, p); beep(3); } };
    if (r.awake) later('ARMOR AWAKENED!', 'You passed the ' + TRIALS[r.awake][0] + '. Every ' + R[r.awake].klass + ' piece now gives +25% stats and +50% blessings, and your Knight glows when wearing 3 or more.');
    else if (r.world) later('WORLD CONQUERED!', r.world);
    else if (r.revived) later('HE IS RISEN!', 'Your Knight is back at full HP and fighting again. Keep him fed with quests: each one heals 15%.');
    else if (r.forgeDone) later('FORGE COMPLETE! PROOF EARNED', 'It went from an idea to a v0.2 someone has seen. It is on your Proof Wall, and a Rare-or-better chest dropped. Name your next project on the Quests tab.');
    else if (r.ghost) later('GHOST BEATEN!', 'New record week: ' + r.ghost + ' clears. You just beat your own best. +20 G.');
    else if (r.cleared) later('DAY CLEARED! STREAK UP', 'Streak: ' + S.streak + '. +25 G, and a chest is waiting in the Chests button at the top.');
    else if (r.record) later('NEW RECORD!', r.record + '. You just beat your own best.');
    else if (r.bodyRecord) later('NEW BODY RECORD!', r.bodyRecord + ' days of Body challenges in a row. That is your best ever.');
    else if (r.chain && S.chain.step === 0) later('CHAIN COMPLETE! LOOT DROP', 'A guaranteed Rare or better chest dropped. Open it on the Today tab.');
    else if (r.up) later('LEVEL UP!', 'You are now level ' + levelInfo(S.xp).level + ': ' + titleFor(levelInfo(S.xp).level) + '.');
    else if (r.sword) toast('Sword of the Spirit! +' + r.xp + ' XP · +' + r.gold + ' G (+50%)', true);
    else toast(rand(r.partial ? STEP_LINES : WIN_LINES) + ' +' + r.xp + ' XP · +' + r.gold + ' G' + (r.polished ? ' · polished a dent off ' + r.polished : ''), true);
  } else if (act === 'reroll') rerollQuest(+b.getAttribute('data-i'));
  else if (act === 'skip') skipQuest(b.getAttribute('data-id'));
  else if (act === 'open') openChest(b.getAttribute('data-cid'));
  else if (act === 'trial-start') { var tk = b.getAttribute('data-k'), TA = armorExtras(); if (trialReady() === tk && !TA.trial) { TA.trial = { k: tk, start: todayStr() }; log('Began the ' + TRIALS[tk][0]); persist(); render(); toast(TRIALS[tk][0] + ' begun: day 1 starts today.'); } }
  else if (act === 'bless-roll') { var bid = b.getAttribute('data-id'), BA = armorExtras(); if (BA.own[bid] && S.idle.silver >= 3) { S.idle.silver -= 3; BA.bless[bid] = rollBless(bid); persist(); render(); var nb = BA.bless[bid]; toast('New blessing: ' + blessName(nb) + ' (' + effText(nb) + ')'); } }
  else if (act === 'subclass') {
    var sk2 = b.getAttribute('data-k'), si2 = +b.getAttribute('data-i'); S.subclass = S.subclass || {};
    if (realmLv(sk2) < SUB_LV || !SUBS[sk2] || S.subclass[sk2] === si2) return;
    var paid = S.subclass[sk2] != null; if (paid && S.gold < SUB_SWITCH) { toast('Switching paths costs ' + SUB_SWITCH + ' G'); return; }
    if (paid) S.gold -= SUB_SWITCH; S.subclass[sk2] = si2; log(R[sk2].klass + ' path chosen: ' + SUBS[sk2][si2][0]); persist(); render(); toast('You walk the path of the ' + SUBS[sk2][si2][0] + '.');
  }
  else if (act === 'jubilee') { if (!jubArm) { jubArm = true; render(); return; } jubArm = false; proclaimJubilee(); }
  else if (act === 'mvd') {
    var mt = todayStr(), md = ensureDay(mt);
    if (md.cleared || md.mvd || mvdLeft(mt) <= 0 || md.done.length >= 3) return;
    if (!mvdArm) { mvdArm = true; render(); return; }
    mvdArm = false; md.mvd = true; md.need = Math.min(md.need || 5, 3); S.mvd = S.mvd || {}; var mwk = mondayOf(mt); S.mvd[mwk] = (S.mvd[mwk] || 0) + 1;
    log('Took Elijah’s Rest: 3 clears keep the streak today'); persist(); render(); toast('Elijah’s Rest: 3 clears keep your streak today. Rest is part of the journey.');
  }
  else if (act === 'quiz') answerQuiz(+b.getAttribute('data-i'), +b.getAttribute('data-j'));
  else if (act === 'studytab') { studyTab = b.getAttribute('data-t'); render(); }
  else if (act === 'calc') answerCalc(+b.getAttribute('data-k'));
  else if (act === 'rev-quiz') answerRevQuiz(b.getAttribute('data-i'), +b.getAttribute('data-j'));
  else if (act === 'rev-calc') answerRevCalc(b.getAttribute('data-k'));
  else if (act === 'deep-lock') lockDeep(b.getAttribute('data-k'));
  else if (act === 'deep-rate') rateDeep(b.getAttribute('data-k'), b.getAttribute('data-r'));
  else if (act === 'rev-deep') lockRevDeep(b.getAttribute('data-k'));
  else if (act === 'rev-rate') rateRevDeep(b.getAttribute('data-k'), b.getAttribute('data-r'));
  else if (act === 'teach') teachDone();
  else if (act === 'bstep') benchStep(b.getAttribute('data-r'), +b.getAttribute('data-j'));
  else if (act === 'bdone') benchDone(b.getAttribute('data-r'));
  else if (act === 'obtrack') obPick(b.getAttribute('data-id'));
  else if (act.indexOf('pray-') === 0) prayAct(act, b);
  else if (act === 'flee') { S.urge = { k: b.getAttribute('data-k'), t: Date.now(), a: Math.floor(Math.random() * FLEE_ACTS.length) }; persist(); render(); toast('Go. Ten minutes. You’ve got this.'); }
  else if (act === 'flee-swap') { if (S.urge) { S.urge.a++; persist(); render(); } }
  else if (act === 'flee-win') {
    if (!S.urge || Date.now() < S.urge.t + FLEE_MIN * 60000) return;
    S.fleeLog.push({ d: todayStr(), k: S.urge.k }); S.fleeLog = S.fleeLog.slice(-200); S.urge = null; S.fleeWins = (S.fleeWins || 0) + 1; var fx = Math.round(15 * mult()); addXp(fx, 'F'); S.gold += 10;
    try { bookYear(todayStr()).flee = (bookYear(todayStr()).flee || 0) + 1; } catch (e) {}
    persist(); render(); showText('YOU STOOD FIRM!', 'That’s ' + S.fleeWins + ' time' + (S.fleeWins === 1 ? '' : 's') + ' you walked away and won. +' + fx + ' Faith XP, +10 G. Every win makes the next one easier.');
  }
  else if (act === 'flee-slip') { if (S.urge) { S.fleeLog.push({ d: todayStr(), k: S.urge.k, s: 1 }); S.fleeLog = S.fleeLog.slice(-200); } S.urge = null; persist(); render(); showText('GRACE, NOT GUILT', 'A slip doesn’t erase a single win. “The righteous falls seven times and rises again” (Proverbs 24:16). Get up, drink some water, and tell someone you trust when you’re ready.'); }
  else if (act === 'valve' || act === 'valve-note') {
    var vt = todayStr(), first = !valveDone(), vn = $('#valveNote');
    S.valve = S.valve && S.valve.d === vt ? S.valve : { d: vt, l: 0, n: '' };
    if (act === 'valve') S.valve.l = +b.getAttribute('data-l');
    S.valve.n = vn ? vn.value.trim().slice(0, 120) : S.valve.n;
    S.valveLog = (S.valveLog || []).filter(function (h) { return h.d !== vt; }).concat([{ d: vt, l: S.valve.l }]).slice(-30);
    if (first) { addXp(Math.round(5 * mult()), 'K'); }
    persist(); render(); if (first) toast('Checked in. +' + Math.round(5 * mult()) + ' Medic XP for being honest with yourself.');
  }
  else if (act === 'stone-add' || act === 'stone-del') stoneAct(act, b);
  else if (act === 'life') { if (window.WQ_OS) window.WQ_OS.desk(); }
  else if (act === 'qfav') { var qi = +b.getAttribute('data-i'), fv = S.quotes.fav, at = fv.indexOf(qi); if (at >= 0) fv.splice(at, 1); else fv.push(qi); persist(); render(); }
  else if (act === 'qfilter') { scrollFavOnly = b.getAttribute('data-f') === '1'; render(); }
  else if (act === 'mail') { var mid = b.getAttribute('data-id'); mailOpen = mailOpen === mid ? null : mid; (S.mail || []).forEach(function (m) { if (m.id === mid) m.read = 1; }); persist(); render(); }
  else if (act === 'tray') { chestArm = null; showTray(b.getAttribute('data-k')); }
  else if (act === 'trayopen') {
    var tcid = b.getAttribute('data-cid'), tch = S.chests.filter(function (c) { return c.id === tcid; })[0];
    if (chestRisky(tch) && chestArm !== tcid) { chestArm = tcid; if (trayOpen === 'chest') showTray('chest'); else render(); return; }
    chestArm = null; trayOpen = null; openChest(tcid);
  }
  else if (act === 'skipspin') { if (finishFn) finishFn(); }
  else if (act === 'boss') claimBoss(+b.getAttribute('data-s'));
  else if (act === 'blclaim') claimBacklog(b.getAttribute('data-id'));
  else if (act === 'bldel') { S.backlog = S.backlog.filter(function (x) { return x.id !== b.getAttribute('data-id'); }); persist(); render(); }
  else if (act === 'craft') craft(b.getAttribute('data-id'), b.getAttribute('data-n') === 'max' ? 'max' : +b.getAttribute('data-n'));
  else if (act === 'buy') buyItem(b.getAttribute('data-id'));
  else if (act === 'use') useToken(b.getAttribute('data-id'));
  else if (act === 'slot') showSlotPicker(+b.getAttribute('data-i'));
  else if (act === 'gotoarm') { armTab = b.getAttribute('data-t'); if (b.getAttribute('data-s')) aSlotF = b.getAttribute('data-s'); location.hash = '#relics'; render(); window.scrollTo(0, 0); }
  else if (act === 'equipnew') {
    var rid = b.getAttribute('data-id'), empty = S.equip.indexOf(null);
    if (empty >= 0) equip(empty, rid); else showRelicSlotChoice(rid);
  }
  else if (act === 'equip') equip(+b.getAttribute('data-slot'), b.getAttribute('data-id') || null);
  else if (act === 'toastx') { clearTimeout(toastTimer); $('#toast').innerHTML = ''; } // update 57: tap a notice to close it
  else if (act === 'undo') { if (undoSnap) { var snap = JSON.parse(undoSnap); snap.ver = 2; S = hydrate(snap); undoSnap = null; persist(); render(); $('#toast').innerHTML = ''; } }
  else if (act === 'closeov') { if (spinning && finishFn) finishFn(); closeOv(); render(); }
  else if (act === 'debrief') {
    var rs = b.getAttribute('data-r'), td = ensureDay(todayStr());
    if (S.debrief && !S.debrief.reason && COMEBACK[rs]) {
      undoSnap = JSON.stringify(S);
      S.debrief.reason = rs; S.debriefs[S.debrief.d] = rs;
      var dk = Object.keys(S.debriefs).sort(); while (dk.length > 90) delete S.debriefs[dk.shift()];
      if (td.board.indexOf('comeback') < 0 && td.done.indexOf('comeback') < 0) { td.comeback = rs; td.board.unshift('comeback'); }
      log('Debrief: ' + REASONS.filter(function (x) { return x[0] === rs; })[0][1].toLowerCase() + '. Comeback quest added');
      persist(); render(); toast('Logged. Your comeback quest is at the top.', true);
    }
  }
  else if (act === 'forge-new') {
    var fi = $('#forgeName'), nm = fi ? fi.value.trim().slice(0, 80) : '';
    if (!nm) { if (fi) fi.focus(); return; }
    S.forge.proj = nm; S.forge.rung = 0; if (S.forge.unlockOn > todayStr()) S.forge.unlockOn = addDays(todayStr(), 1);
    log('Forge project started: ' + nm); ensureDay(todayStr()); persist(); render(); toast('Forge lit: ' + nm, true);
  }
  else if (act === 'gate-add') {
    var gn2 = $('#gateNew'), gt = gn2 ? gn2.value.trim().replace(/[.!]+$/, '').slice(0, 80) : '', gc = ($('#gateCls') || {}).value || 'C';
    if (!gt) { if (gn2) gn2.focus(); return; }
    S.gateMine = S.gateMine || []; S.gateMine.push({ r: R[gc] ? gc : 'C', t: gt }); persist(); render(); toast('Added to your Gate of Play pool. It can show up from tomorrow.');
  }
  else if (act === 'gate-del') { var gdi = +b.getAttribute('data-i'); if (S.gateMine && S.gateMine[gdi]) { S.gateMine.splice(gdi, 1); persist(); render(); } }
  else if (act === 'store-goal') {
    var gi = $('#storeGoal'), ti = $('#storeTarget'), gn = gi ? gi.value.trim().slice(0, 60) : '', tg = ti ? Math.floor(Number(ti.value)) : 0;
    if (!gn) { if (gi) gi.focus(); return; }
    if (!(tg > 0)) { if (ti) ti.focus(); return; }
    S.store.goal = gn; S.store.target = tg; S.store.saved = 0; S.store.ms = 0;
    log('Storehouse goal: ' + gn + ' (' + baht(tg) + ')'); persist(); render(); toast('Barn built for ' + gn);
  }
  else if (act === 'store-dep' || act === 'store-draw') {
    var ai = $('#storeAmt'), am = ai ? Math.floor(Number(ai.value)) : 0;
    if (!(am > 0)) { if (ai) ai.focus(); return; }
    if (act === 'store-draw') am = -Math.min(am, S.store.saved);
    if (!am) { toast('The barn is empty, nothing to take out'); return; }
    var sm = storeDeposit(am); persist(); render(); sfx('coin');
    toast(am > 0 ? 'Stored ' + baht(am) + (sm ? ' · ' + sm : '') : 'Took out ' + baht(-am) + '. Lean days happen. Store again soon.', true);
  }
  else if (act === 'store-reset') {
    log('Storehouse goal changed (was ' + S.store.goal + ', ' + baht(S.store.saved) + ' saved)');
    S.store.goal = ''; S.store.target = 0; S.store.saved = 0; S.store.ms = 0; persist(); render();
  }
  else if (act === 'proof-add') {
    var pi = $('#proofText'), pt = pi ? pi.value.trim().slice(0, 120) : '';
    if (!pt) { if (pi) pi.focus(); return; }
    addProof(pt); persist(); render(); toast('Added to your Proof Wall', true);
  }
  else if (act === 'aequip') { var aid = b.getAttribute('data-id'), AR = ensureArmor(); if (AR.own[aid]) { AR.eq[aSlot(aid)] = aid; if (aogSet() && !S.weapons.own.w13) { S.weapons.own.w13 = 1; showText('THE WHOLE ARMOR OF GOD', 'All five pieces are on. The Sword of the Spirit is yours: equip it in the Armory.'); } var km2 = kmax(); if (S.knight.hp > km2) S.knight.hp = km2; persist(); render(); toast('Equipped ' + aName(aid)); } }
  else if (act === 'loginclaim') claimLogin();
  else if (act === 'relicbuy') buyRelic(b.getAttribute('data-id'));
  else if (act === 'relicreset') { if (relicResetArm) resetRelics(); else { relicResetArm = true; render(); setTimeout(function () { if (relicResetArm) { relicResetArm = false; if (tab === 'settings') render(); } }, 5000); } }
  else if (act === 'loginopen') showLogin();
  else if (act === 'bounty') claimBounty(b.getAttribute('data-id'));
  else if (act === 'wequip') equipWeapon(b.getAttribute('data-id'));
  else if (act === 'wbuy') buyWeapon(b.getAttribute('data-id'));
  else if (act === 'advent') claimAdvent();
  else if (act === 'advcatch') acceptAdventCatch();
  else if (act === 'quote') { quoteShift++; render(); }
  else if (act === 'wup') upWeapon(b.getAttribute('data-id'));
  else if (act === 'skup') upSkill(b.getAttribute('data-k'));
  else if (act === 'walkdone') walkDone(b.getAttribute('data-id'));
  else if (act === 'urgdone') urgentDone();
  else if (act === 'urgswap') urgSwap();
  else if (act === 'mgopen') { mgOpen = b.getAttribute('data-id'); render(); }
  else if (act === 'mgclose') { mgOpen = null; render(); }
  else if (act === 'slingthrow') { if (!e.detail) slThrow(); } // keyboard only; taps fire on pointerdown below
  else if (act === 'slingdiff') slSetDiff(b.getAttribute('data-d'));
  else if (act === 'armtab') { armTab = b.getAttribute('data-t'); render(); }
  else if (act === 'wf') { wFilt = b.getAttribute('data-v'); render(); }
  else if (act === 'bsel') { var bk = b.getAttribute('data-k'), bid = b.getAttribute('data-id'); bagSel[bk] = bagSel[bk] === bid ? null : bid; render(); var bd = document.getElementById('bdetail'); if (bd && bd.scrollIntoView) bd.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  else if (act === 'bown') { bagOwn = !bagOwn; render(); }
  else if (act === 'af') { aFilt = b.getAttribute('data-v'); render(); }
  else if (act === 'asf') { aSlotF = b.getAttribute('data-v'); render(); }
  else if (act === 'aforge') forgeArmor(b.getAttribute('data-id'));
  else if (act === 'sigil') useSigil(b.getAttribute('data-k'), b.getAttribute('data-id'));
  else if (act === 'aup') upArmor(b.getAttribute('data-id'));
  else if (act === 'addq') { addqOpen = !addqOpen; var fq = $('#addq'); if (fq) fq.hidden = !addqOpen; b.setAttribute('aria-expanded', addqOpen); if (addqOpen) { var ft = $('#f-title'); if (ft) ft.focus(); } }
  else if (act === 'cdel') { var cid = b.getAttribute('data-id'); S.custom = S.custom.filter(function (c) { return c.id !== cid; }); persist(); render(); toast('Quest removed'); }
  else if (act === 'verse') { verseShown = !verseShown; var vt = $('#vtxt'); if (vt) vt.hidden = !verseShown; b.textContent = verseShown ? 'Hide verse' : 'Reveal verse'; b.setAttribute('aria-expanded', verseShown); }
  else if (act === 'bkcopy') bkCopy();
  else if (act === 'cloudin') { cloudMsg = ''; WQ_CLOUD.signIn().catch(function (e) { cloudMsg = 'Sign-in did not finish' + (e && e.code ? ' (' + e.code + ')' : '') + '. Try again.'; render(); }); }
  else if (act === 'cloudout') { flush(); WQ_CLOUD.signOut().then(function () { toast('Signed out. This device keeps its own copy.'); }); }
  else if (act === 'bkfile') bkFile();
  else if (act === 'bkload') bkLoad();
  else if (act === 'restorebest') { var bk = bestCandidate(); if (bk) { S = hydrate(JSON.parse(JSON.stringify(bk))); S.savedAt = Date.now(); S.resetAt = Math.max(S.resetAt || 0, Date.now()); persist(); settle(); render(); toast('Backup restored: level ' + levelInfo(S.xp).level + '. Your other devices will pick it up.'); } }
  else if (act === 'sound') { S.sound = !S.sound; persist(); render(); }
  else if (act === 'sabtoggle') { S.sabbathOff = !S.sabbathOff; persist(); render(); toast(S.sabbathOff ? 'Sabbath Sunday is off. Sundays get the normal board from next Sunday.' : 'Sabbath Sunday is on. Rest well!'); }
  else if (act === 'mbtoggle') { S.mbOff = !S.mbOff; if (S.mbOff && isMB()) { S.idle.mbAt = null; S.idle.mbDown = false; S.idle.stage++; S.idle.kills = 0; spawnEnemy(); } persist(); render(); toast(S.mbOff ? 'Mini-bosses are off.' : 'Mini-bosses are back on.'); }
  else if (act === 'face') { S.face = b.getAttribute('data-k'); persist(); render(); }
  else if (act === 'artstyle') { S.classicArt = !S.classicArt; persist(); location.reload(); }
  else if (act === 'bgm') { S.bgm = b.getAttribute('data-k'); persist(); musicStop(); MUS.step = 0; if (S.musicOn) musicStart(); else { S.musicOn = true; musicStart(); } render(); }
  else if (act === 'music') { S.musicOn = !S.musicOn; if (S.musicOn) musicStart(); else musicStop(); persist(); render(); }
  else if (act === 'reset1') { b.setAttribute('data-act', 'reset2'); b.textContent = 'Tap again to erase all progress'; b.className = 'btn danger small'; }
  else if (act === 'reset2') { S = newState(); S.resetAt = Date.now(); persist(); location.hash = '#today'; render(); toast('Fresh start. Good luck, Wave.'); }
});
document.addEventListener('submit', function (e) {
  var f = e.target.closest('[data-form="add"]'); if (!f) return;
  e.preventDefault();
  var title = $('#f-title').value.trim(); if (!title) return;
  var realm = $('#f-realm').value, tier = $('#f-tier').value, due = $('#f-due').value.trim();
  if (due && !/^\d{4}-\d{2}-\d{2}$/.test(due)) due = '';
  S.custom.push({ id: 'u' + (S.seq++), realm: realm, tier: tier === 'x' && !due ? 'h' : tier, text: title, mins: 15, why: '', pool: true, due: due });
  addqOpen = false; ensureDay(todayStr()); persist(); render();
  toast(due ? 'Added. It will be on your board by ' + shortDate(addDays(due, -2)) + ' at the latest.' : 'Added to your daily rotation.');
});
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#ov').hidden && !spinning) { closeOv(); render(); } });
window.addEventListener('hashchange', render);
var draftT = null;
document.addEventListener('input', function (e) {
  var id = e.target.id || '';
  if (id.indexOf('cin-') === 0) { calcDraft[id] = e.target.value; return; }
  if (id.indexOf('dta-') === 0) { var dk = e.target.getAttribute('data-dk'); deepDraft[dk] = e.target.value; var c = document.getElementById('dct-' + dk); if (c) c.textContent = deepCount(e.target.value); clearTimeout(draftT); draftT = setTimeout(saveDrafts, 800); return; }
  if (e.target.id === 'volSfx') S.vol.sfx = e.target.value / 100;
  else if (e.target.id === 'volMusic') { S.vol.music = e.target.value / 100; setMusicVol(); }
});
document.addEventListener('keydown', function (e) { // update 55: Enter checks a calculation
  var id = e.target && e.target.id || ''; if (e.key !== 'Enter' || id.indexOf('cin-') !== 0) return; e.preventDefault();
  var k = id.slice(4); if (k.indexOf('c:') === 0) answerRevCalc(k); else answerCalc(+k);
});
document.addEventListener('change', function (e) { if (e.target.id === 'bkfilein' && e.target.files && e.target.files[0]) { var fr = new FileReader(); fr.onload = function () { var ta = document.getElementById('bkin'); if (ta) ta.value = String(fr.result || ''); bkArm = 0; bkLoad(); }; fr.readAsText(e.target.files[0]); return; } if (e.target.id === 'volSfx') { persist(); beep(1); } else if (e.target.id === 'volMusic') persist(); });
document.addEventListener('visibilitychange', function () {
  // update 64: another copy played while this one was in the background: this one's save is old, so load the fresh one first
  if (!document.hidden && (asleep || (liveOwner() && liveOwner() !== WRITER))) { claimLive(); location.reload(); return; }
  if (!document.hidden) { claimKnight(); if (remote) { holdForCloud(9000); render(); pullRemote(releaseCloud); } else { settle(); render(); setTimeout(catchUp, 400); } }
  else if (S && S.idle) { persist(); }
});

if ((window.claude && window.claude.use) || (window.WQ_CLOUD && WQ_CLOUD.enabled())) holdForCloud(12000);
settle();
if (justMigrated) persist();
// update 64: with cloud save on, repairs wait for the cloud copy (attachCloud), so a device that sat unused for days
// can't "repair" its own old save and have that old copy win over the newer play on your other device
if (!((window.claude && window.claude.use) || (window.WQ_CLOUD && WQ_CLOUD.enabled()))) runRepairs();
claimKnight();
render();
focLoad(); if (FOC) focDraw(); // update 65: a Focus Battle that was running before a reload carries on
welcome();
try { if ($('#ov').hidden) newChapterCheck(); } catch (e) {}
connect();
var lastBP = -1;
setInterval(idleTick, 250);
setInterval(function () {
  var cb = document.getElementById('cdBounty'), cq = document.getElementById('qhBounty'), cdd = document.getElementById('cdDay');
  if (cb) cb.textContent = isNight() ? 'at 7:00' : fmtHMS(bountyLeft()); if (cq) cq.textContent = fmtHMS(bountyLeft());
  if (cdd) { var nw = new Date(); cdd.textContent = fmtHMS(Math.floor((new Date(nw.getFullYear(), nw.getMonth(), nw.getDate() + 1) - nw) / 1000)); }
  var el = document.getElementById('bountyTimer'); if (!el) return;
  var p = bountyPeriod();
  if (lastBP >= 0 && p !== lastBP && tab === 'backlog') { lastBP = p; render(); return; }
  lastBP = p; el.textContent = isNight() ? 'Paused until 7:00 AM' : 'New bounties in ' + fmtHMS(bountyLeft());
}, 1000);
setTimeout(catchUp, 900);
/* update 42: a small bridge for the add-on scripts (js/os.js life apps, js/phone.js home screen).
   They read the save and today's board through these, and never pay XP or Gold by themselves. */
window.WQ_GAME = {
  S: function () { return S; },
  persist: function () { persist(); },
  render: function () { render(); },
  today: todayStr,
  board: function () {
    var d = ensureDay(todayStr());
    return d.board.map(function (id) { var q = questById(id, todayStr()); return { id: id, realm: q.realm, text: q.text, done: d.done.indexOf(id) >= 0 || d.skipped.indexOf(id) >= 0 }; });
  },
  tray: function (k) { try { showTray(k); } catch (e) {} },
  info: function () { var d = S.days[todayStr()] || { done: [], skipped: [] }; return { level: levelInfo(S.xp).level, gold: S.gold, gems: S.gems || 0, quests: d.done.length - (d.skipped || []).length, cleared: !!d.cleared }; },
  game: function (id) { mgOpen = id; location.hash = '#games'; render(); },
  toast: function (m) { toast(m); },
  icon: function (k, c) { return icon(k, c); },
  dayInfo: function (t) { var d = S.days[t]; return d ? { quests: d.done.length - (d.skipped || []).length, cleared: !!d.cleared } : null; },
  minis: function () { return MINIGAMES.map(function (m) { return { id: m.id, name: m.name, icon: m.icon }; }); },
  gold: function () { return S.gold; },
  arena: function () { return document.getElementById('arenaCv'); },
  // update 47: red dots for the phone icons
  dots: function () { var d = trayDots(), dd = ensureDay(todayStr()); d.flee = !!S.urge; d.left = dd.board.length - dd.done.length; d.game = d.chest > 0 || d.login || d.advent; return d; },
  tab: function () { return tab; }
};
try { document.dispatchEvent(new Event('wq-ready')); } catch (e) {}
setInterval(function () { var el = document.getElementById('fleeLeft'); if (!el || !S.urge) return; var left = Math.max(0, Math.ceil((S.urge.t + FLEE_MIN * 60000 - Date.now()) / 1000)); if (left) el.textContent = fmtMS(left); else if (trayOpen === 'flee') showTray('flee'); else if (tab === 'pray' && prayTab === 'flee') render(); }, 1000);
setTimeout(function bootPop() { if (cloudHeld()) { setTimeout(bootPop, 1000); return; } if (!$('#ov').hidden) return; if (S.advent || adventOn()) { if (!S.advent) S.advent = { got: 0 }; if (showAdventCatch()) return; } if (loginState().ready) showLogin(); }, 3500);
})();
