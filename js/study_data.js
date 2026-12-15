/* Wave's Quest: Study content (update 55).
   Three kinds of study:
     WQ_STUDY.quiz  : extra multiple-choice questions for the Daily tab (added after the old QUIZ list, so old numbers stay the same)
     WQ_STUDY.calc  : Calculation makers. Each one makes a fresh question with new numbers every time, its worked steps,
                      and "traps" (wrong answers people often get, with why), so a wrong answer can be explained.
     WQ_STUDY.deep  : Profound questions. You write first, then the explanation unlocks.
   Also: TOPICS (each topic has its own level), the KiCad ladder (Bezalel's Bench) and teach-back tips.
   Plain data plus small maker functions. The game logic lives in js/game.js (search "update 55"). */
var WQ_STUDY = (function () {
  // topic key: [name, class realm that earns the XP]
  var TOPICS = {
    elec: ['Electronics', 'M'], pcb: ['PCB & KiCad', 'C'], phys: ['Physics', 'M'], chem: ['Chemistry', 'M'],
    theo: ['Theology', 'F'], faith: ['Faith Math', 'F'], kitchen: ['Kitchen', 'C'], speak: ['Public Speaking', 'K'],
    hist: ['History', 'M'], make: ['How Things Are Made', 'C'], mkt: ['Marketing', 'T'], money: ['Money', 'T'],
    body: ['Body & Health', 'B'], music: ['Music', 'C']
  };

  /* ---------- helpers for the calculation makers ---------- */
  function ri(r, lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); }
  function pk(r, a) { return a[Math.floor(r() * a.length)]; }
  // a number written nicely: up to 4 significant digits, no trailing zeros
  function f(v) {
    if (!isFinite(v)) return String(v);
    if (v === 0) return '0';
    var a = Math.abs(v), d = a >= 1000 ? 0 : a >= 100 ? 1 : a >= 10 ? 2 : a >= 1 ? 3 : Math.min(8, 3 - Math.floor(Math.log10(a)));
    var s = v.toFixed(d);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s.replace(/\B(?=(\d{3})+(?!\d))/g, function (m, i) { return s.indexOf('.') >= 0 && i > s.indexOf('.') ? '' : ','; });
  }

  /* ---------- Calculations ----------
     id, topic, maker(r) -> { q, a (the answer), u (unit to answer in), steps [[text, value]], traps [[value, why]], tip } */
  var calc = [
    // Electronics
    ['ohm', 'elec', function (r) {
      var V = pk(r, [3.3, 5, 9, 12, 24]), R = pk(r, [100, 150, 220, 330, 470, 680, 1000, 2200, 4700]), I = V / R;
      return { q: 'A ' + f(V) + ' V supply pushes current through a ' + f(R) + ' Ω resistor. How much current flows, in mA?', a: I * 1000, u: 'mA',
        steps: [['Ohm’s law: I = V ÷ R = ' + f(V) + ' ÷ ' + f(R), I], ['Amps to milliamps: × 1000', I * 1000]],
        traps: [[V * R, 'You multiplied V × R. Ohm’s law is V = I × R, so the current is I = V ÷ R.'], [R / V, 'You divided R by V. It is the other way round: I = V ÷ R.']],
        tip: 'Ohm’s law has three faces: V = IR, I = V/R, R = V/I. Cover the one you want with your thumb.' };
    }],
    ['ledr', 'elec', function (r) {
      var Vs = pk(r, [5, 9, 12]), led = pk(r, [['red', 2.0], ['green', 2.2], ['blue', 3.0], ['white', 3.1]]), ImA = pk(r, [10, 15, 20]), Vr = Vs - led[1], R = Vr / (ImA / 1000);
      return { q: 'You want a ' + led[0] + ' LED (forward voltage ' + f(led[1]) + ' V) to run at ' + ImA + ' mA from a ' + Vs + ' V supply. What resistor do you need, in Ω?', a: R, u: 'Ω',
        steps: [['Voltage left for the resistor: ' + Vs + ' − ' + f(led[1]), Vr], ['mA to A: ' + ImA + ' ÷ 1000', ImA / 1000], ['R = V ÷ I = ' + f(Vr) + ' ÷ ' + f(ImA / 1000), R]],
        traps: [[Vs / (ImA / 1000), 'You used the whole supply voltage. The LED eats its forward voltage first, so the resistor only sees ' + Vs + ' − ' + f(led[1]) + ' = ' + f(Vr) + ' V.'], [Vr / ImA, 'You divided by the current in mA. Change ' + ImA + ' mA to ' + f(ImA / 1000) + ' A first.']],
        tip: 'Then pick the next standard value UP (like 150 → 180 Ω), so the LED gets a little less current, not more.' };
    }],
    ['vdiv', 'elec', function (r) {
      var Vin = pk(r, [5, 9, 12, 24]), R1 = pk(r, [1000, 2200, 3300, 4700, 10000]), R2 = pk(r, [1000, 2200, 4700, 10000, 22000]), Vo = Vin * R2 / (R1 + R2);
      return { q: 'Voltage divider: ' + Vin + ' V goes into R1 = ' + f(R1) + ' Ω (top) then R2 = ' + f(R2) + ' Ω (bottom) to ground. What is Vout across R2, in V?', a: Vo, u: 'V',
        steps: [['Total resistance R1 + R2 = ' + f(R1) + ' + ' + f(R2), R1 + R2], ['Fraction across R2: R2 ÷ total', R2 / (R1 + R2)], ['Vout = ' + Vin + ' × ' + f(R2 / (R1 + R2)), Vo]],
        traps: [[Vin * R1 / (R1 + R2), 'You used the TOP resistor. Vout is measured across the bottom one, so it is R2 on top of the fraction.'], [Vin * R2 / R1, 'You divided by R1 only. The current flows through both, so divide by R1 + R2.']],
        tip: 'Vout = Vin × R2 / (R1 + R2). Bigger bottom resistor, bigger share of the voltage.' };
    }],
    ['pres', 'elec', function (r) {
      var V = pk(r, [5, 9, 12]), R = pk(r, [47, 68, 100, 150, 220, 470]), P = V * V / R;
      return { q: 'A ' + R + ' Ω resistor sits straight across a ' + V + ' V supply. How much power does it turn into heat, in W?', a: P, u: 'W',
        steps: [['Current I = V ÷ R = ' + V + ' ÷ ' + R, V / R], ['P = V × I = ' + V + ' × ' + f(V / R), P]],
        traps: [[V / R, 'That is the current (A), not the power. Power = V × I.'], [V * R, 'P = V × R is not a formula. Use P = V² ÷ R or P = V × I.'], [V * V * R, 'You multiplied by R. With a fixed voltage, P = V² ÷ R.']],
        tip: 'A normal small resistor is rated ¼ W. Anything above about 0.2 W needs a bigger one, or it cooks.' };
    }],
    ['rctau', 'elec', function (r) {
      var Rk = pk(r, [1, 2.2, 4.7, 10, 22, 47, 100]), Cu = pk(r, [1, 4.7, 10, 22, 47, 100, 220]), tau = Rk * 1000 * Cu / 1e6;
      return { q: 'An RC circuit has R = ' + f(Rk) + ' kΩ and C = ' + f(Cu) + ' µF. What is the time constant τ, in seconds?', a: tau, u: 's',
        steps: [['R in ohms: ' + f(Rk) + ' × 1000', Rk * 1000], ['C in farads: ' + f(Cu) + ' ÷ 1,000,000', Cu / 1e6], ['τ = R × C', tau]],
        traps: [[Rk * Cu, 'You multiplied kΩ × µF without changing units. k = ×1000 and µ = ÷1,000,000, so kΩ × µF = milliseconds.']],
        tip: 'Shortcut: kΩ × µF gives milliseconds. 10 kΩ × 100 µF = 1000 ms = 1 s.' };
    }],
    ['rpar', 'elec', function (r) {
      var R1 = pk(r, [100, 220, 330, 470, 1000, 2200]), R2 = pk(r, [100, 220, 470, 680, 1000, 4700]), Rp = R1 * R2 / (R1 + R2);
      return { q: 'Two resistors, ' + R1 + ' Ω and ' + R2 + ' Ω, are in PARALLEL. What is the total resistance, in Ω?', a: Rp, u: 'Ω',
        steps: [['Product R1 × R2', R1 * R2], ['Sum R1 + R2', R1 + R2], ['Product ÷ sum', Rp]],
        traps: [[R1 + R2, 'Adding is for SERIES. In parallel the current has two roads, so the total is smaller than either one.'], [(R1 + R2) / 2, 'The average is not right. Use product over sum: R1×R2 ÷ (R1+R2).']],
        tip: 'Check: parallel total is always smaller than the smallest resistor.' };
    }],
    ['n555', 'elec', function (r) {
      var R1 = pk(r, [1, 2.2, 4.7, 10]) * 1000, R2 = pk(r, [10, 22, 47, 68, 100]) * 1000, C = pk(r, [1, 4.7, 10]) / 1e6, fr = 1.44 / ((R1 + 2 * R2) * C);
      return { q: '555 blinker (astable): R1 = ' + f(R1 / 1000) + ' kΩ, R2 = ' + f(R2 / 1000) + ' kΩ, C = ' + f(C * 1e6) + ' µF. Using f = 1.44 ÷ ((R1 + 2·R2) × C), what is the frequency, in Hz?', a: fr, u: 'Hz',
        steps: [['R1 + 2 × R2 (in ohms)', R1 + 2 * R2], ['× C (in farads)', (R1 + 2 * R2) * C], ['1.44 ÷ that', fr]],
        traps: [[1.44 / ((R1 + R2) * C), 'You forgot the 2 in front of R2. The capacitor charges through R1 + R2 but empties through R2 only, so R2 counts twice.']],
        tip: 'Bigger C or bigger resistors, slower blink. This is your first KiCad ladder board!' };
    }],
    ['batt', 'elec', function (r) {
      var cap = pk(r, [500, 1000, 2000, 2500, 3000, 5000]), mA = pk(r, [15, 20, 40, 80, 120, 250]), h = cap * 0.8 / mA;
      return { q: 'A ' + cap + ' mAh battery runs an Arduino gadget that draws ' + mA + ' mA. If you only count on 80% of the label capacity, how many hours does it last?', a: h, u: 'h',
        steps: [['Usable capacity: ' + cap + ' × 0.8', cap * 0.8], ['Hours = mAh ÷ mA', h]],
        traps: [[cap / mA, 'You used 100% of the label. Real batteries give less (heat, age, cut-off voltage), so take 80%.'], [mA / cap, 'Upside down: hours = capacity ÷ current.']],
        tip: 'Sleep modes are where battery life is won: an Arduino can drop from 20 mA to well under 1 mA.' };
    }],
    ['vreg', 'elec', function (r) {
      var Vin = pk(r, [7, 9, 12]), Vo = pk(r, [3.3, 5]), I = pk(r, [0.1, 0.2, 0.3, 0.5]), P = (Vin - Vo) * I;
      return { q: 'A linear regulator turns ' + Vin + ' V into ' + Vo + ' V for a load of ' + f(I * 1000) + ' mA. How much power does the regulator burn as heat, in W?', a: P, u: 'W',
        steps: [['Voltage dropped: ' + Vin + ' − ' + Vo, Vin - Vo], ['× current in A (' + f(I) + ')', P]],
        traps: [[Vin * I, 'That is all the power going in. The regulator only burns the DROP (Vin − Vout) × I.'], [Vo * I, 'That is the power the load uses, not the heat in the regulator.']],
        tip: 'Over about 1 W a small regulator needs a heatsink or copper area on the PCB, or a buck converter instead.' };
    }],
    ['cenergy', 'elec', function (r) {
      var C = pk(r, [100, 470, 1000, 2200, 4700]), V = pk(r, [5, 12, 16, 25]), E = 0.5 * C / 1e6 * V * V;
      return { q: 'A ' + C + ' µF capacitor is charged to ' + V + ' V. How much energy does it store, in joules?', a: E, u: 'J',
        steps: [['C in farads', C / 1e6], ['V²', V * V], ['E = ½ × C × V²', E]],
        traps: [[C / 1e6 * V * V, 'You forgot the ½. E = ½CV².'], [0.5 * C * V * V, 'You left C in µF. Change it to farads first (÷ 1,000,000).'], [C / 1e6 * V, 'C × V is the charge (coulombs), not the energy.']],
        tip: 'Energy grows with V squared: double the voltage, four times the energy (and the bang).' };
    }],
    ['pullup', 'elec', function (r) {
      var V = pk(r, [3.3, 5]), R = pk(r, [4.7, 10, 47, 100]) * 1000, uA = V / R * 1e6;
      return { q: 'A button pulls a ' + f(R / 1000) + ' kΩ pull-up resistor to ground on a ' + V + ' V Arduino pin. How much current flows while pressed, in µA?', a: uA, u: 'µA',
        steps: [['I = V ÷ R (in A)', V / R], ['A to µA: × 1,000,000', uA]],
        traps: [[V / (R / 1000), 'You divided by kΩ as if it were ohms. ' + f(R / 1000) + ' kΩ = ' + f(R) + ' Ω.']],
        tip: 'Big pull-ups save battery, small ones resist noise. 10 kΩ is the usual middle.' };
    }],
    // PCB
    ['trace', 'pcb', function (r) {
      var w = pk(r, [0.15, 0.2, 0.25, 0.5, 1.0]), L = pk(r, [20, 50, 100, 150, 200]), t = 0.035, rho = 1.68e-8, A = w / 1000 * t / 1000, R = rho * L / 1000 / A;
      return { q: 'A PCB trace is ' + w + ' mm wide, ' + L + ' mm long, on 1 oz copper (35 µm thick). Copper resistivity ρ = 1.68×10⁻⁸ Ω·m. What is its resistance, in mΩ?', a: R * 1000, u: 'mΩ',
        steps: [['Cross-section area = width × thickness = ' + w + ' mm × 0.035 mm, in m²', A], ['Length in m', L / 1000], ['R = ρ × L ÷ A (Ω)', R], ['Ω to mΩ: × 1000', R * 1000]],
        traps: [[R, 'That is in ohms. The question wants milliohms (× 1000).']],
        tip: 'Wider or shorter traces, less resistance. Power traces get fat; signal traces can be thin.' };
    }],
    ['milmm', 'pcb', function (r) {
      var mil = pk(r, [6, 8, 10, 12, 15, 20, 25, 40, 50]);
      return { q: 'A fab says its smallest trace is ' + mil + ' mil. How many millimetres is that? (1 mil = 1/1000 inch, 1 inch = 25.4 mm)', a: mil * 0.0254, u: 'mm',
        steps: [['mil to inch: ÷ 1000', mil / 1000], ['inch to mm: × 25.4', mil * 0.0254]],
        traps: [[mil * 25.4, 'A mil is a thousandth of an inch, not an inch. Divide by 1000 too.'], [mil / 25.4, 'Upside down: inches to mm is × 25.4.']],
        tip: 'Handy anchors: 10 mil ≈ 0.25 mm, 100 mil = 2.54 mm (the classic pin header spacing).' };
    }],
    ['pcbcost', 'pcb', function (r) {
      var fab = pk(r, [2, 5, 8, 12]), ship = pk(r, [8, 15, 20, 25]), qty = pk(r, [5, 10, 20]), parts = pk(r, [1.5, 3, 4.2, 6]), each = (fab + ship) / qty + parts;
      return { q: 'Ordering ' + qty + ' boards costs $' + fab + ' for the PCBs plus $' + ship + ' shipping. Parts cost $' + parts + ' per board. What is the cost per finished board, in $?', a: each, u: '$',
        steps: [['Board + shipping: ' + fab + ' + ' + ship, fab + ship], ['Split over ' + qty + ' boards', (fab + ship) / qty], ['+ parts per board', each]],
        traps: [[fab / qty + parts, 'You forgot shipping. It is often the biggest part of a small order.'], [(fab + ship + parts) / qty, 'Parts are per board, so add them after dividing.']],
        tip: 'This is why makers batch orders: shipping spread over more boards gets cheap fast.' };
    }],
    ['tracedrop', 'pcb', function (r) {
      var mOhm = pk(r, [5, 10, 20, 40, 80]), I = pk(r, [0.5, 1, 2, 3]), mV = mOhm * I;
      return { q: 'A power trace has ' + mOhm + ' mΩ of resistance and carries ' + I + ' A. How much voltage does it lose, in mV?', a: mV, u: 'mV',
        steps: [['V = I × R with R in Ω: ' + I + ' × ' + f(mOhm / 1000), mOhm / 1000 * I], ['V to mV: × 1000', mV]],
        traps: [[mOhm / I, 'V = I × R, so multiply, don’t divide.']],
        tip: 'A few hundred mV lost on a 3.3 V rail can reset a microcontroller. Keep power traces short and wide.' };
    }],
    // Physics
    ['fall', 'phys', function (r) {
      var h = pk(r, [5, 10, 20, 45, 80, 125]), t = Math.sqrt(2 * h / 9.8);
      return { q: 'A stone is dropped from ' + h + ' m. Ignoring air, how long until it hits the ground, in s? (g = 9.8 m/s²)', a: t, u: 's',
        steps: [['From h = ½gt²: t² = 2h ÷ g', 2 * h / 9.8], ['t = √(that)', t]],
        traps: [[2 * h / 9.8, 'That is t², you forgot the square root.'], [h / 9.8, 'Missing the 2 and the root: h = ½gt² gives t = √(2h/g).'], [Math.sqrt(h / 9.8), 'You lost the 2. t = √(2h/g).']],
        tip: 'Free-fall distance grows with time squared: 4× the height only takes 2× the time.' };
    }],
    ['ke', 'phys', function (r) {
      var m = pk(r, [0.5, 2, 60, 70, 1200]), v = pk(r, [3, 5, 10, 15, 20]), E = 0.5 * m * v * v;
      return { q: 'Something of mass ' + m + ' kg moves at ' + v + ' m/s. What is its kinetic energy, in J?', a: E, u: 'J',
        steps: [['v²', v * v], ['× m', m * v * v], ['× ½', E]],
        traps: [[m * v * v, 'You forgot the ½. KE = ½mv².'], [0.5 * m * v, 'You forgot to square v. KE = ½mv².'], [m * v, 'That is momentum (kg·m/s), not energy.']],
        tip: 'Speed counts double: twice as fast is four times the energy. That is why speed limits matter.' };
    }],
    ['lambda', 'phys', function (r) {
      var fq = pk(r, [82.4, 110, 146.8, 196, 220, 440, 880]), v = 343, L = v / fq;
      return { q: 'Sound travels at 343 m/s. What is the wavelength of a ' + fq + ' Hz note, in m?', a: L, u: 'm',
        steps: [['v = f × λ, so λ = v ÷ f = 343 ÷ ' + fq, L]],
        traps: [[fq / v, 'Upside down: λ = v ÷ f.'], [v * fq, 'v = fλ means λ = v ÷ f, not v × f.']],
        tip: 'Your low E string (82.4 Hz) makes a sound wave over 4 m long!' };
    }],
    ['fret', 'music', function (r) {
      var L = pk(r, [628, 648, 650]), n = ri(r, 1, 12), d = L * (1 - Math.pow(2, -n / 12));
      return { q: 'A guitar has a ' + L + ' mm scale length (nut to saddle). How far from the nut is fret ' + n + ', in mm? Each fret shortens the string by the factor 2^(−1/12).', a: d, u: 'mm',
        steps: [['String left after fret ' + n + ': L × 2^(−' + n + '/12)', L * Math.pow(2, -n / 12)], ['Distance from nut = L − that', d]],
        traps: [[L * Math.pow(2, -n / 12), 'That is the distance from the fret to the saddle, the part that vibrates. Subtract it from L.'], [L * n / 12, 'Frets are not evenly spaced: each step is a ratio (×2^(−1/12)), not a fixed length.']],
        tip: 'Fret 12 lands exactly halfway: half the string, double the frequency, one octave up.' };
    }],
    ['force', 'phys', function (r) {
      var m = pk(r, [2, 5, 50, 70, 1000]), a = pk(r, [0.5, 2, 3, 9.8]), F = m * a, A = pk(r, [0.01, 0.02, 0.05]);
      return { q: 'A ' + m + ' kg mass is pushed with an acceleration of ' + a + ' m/s². The force is spread over ' + A + ' m². What pressure does it make, in Pa?', a: F / A, u: 'Pa',
        steps: [['F = m × a', F], ['P = F ÷ A', F / A]],
        traps: [[F, 'That is the force in newtons. Pressure divides it by the area.'], [F * A, 'P = F ÷ A, not F × A.']],
        tip: 'Same force, smaller area, more pressure: why a knife cuts and snowshoes don’t sink.' };
    }],
    ['ecost', 'phys', function (r) {
      var W = pk(r, [60, 150, 300, 800, 1500]), hrs = pk(r, [2, 4, 6, 8]), price = pk(r, [4, 4.5, 5]), kwh = W * hrs * 30 / 1000;
      return { q: 'A ' + W + ' W device runs ' + hrs + ' hours a day for 30 days. Electricity costs ' + price + ' baht per kWh. What is the bill for it, in baht?', a: kwh * price, u: '฿',
        steps: [['Watt-hours: ' + W + ' × ' + hrs + ' × 30', W * hrs * 30], ['to kWh: ÷ 1000', kwh], ['× ' + price + ' baht', kwh * price]],
        traps: [[W * hrs * 30 * price, 'You forgot to change Wh into kWh (÷ 1000).']],
        tip: 'Heaters, kettles and air-cons are the big ones: anything that makes heat or cold.' };
    }],
    // Chemistry
    ['moles', 'chem', function (r) {
      var c = pk(r, [['water H₂O', 18], ['table salt NaCl', 58.44], ['carbon dioxide CO₂', 44], ['glucose C₆H₁₂O₆', 180], ['baking soda NaHCO₃', 84]]), g = pk(r, [9, 18, 36, 50, 90, 100, 250]);
      return { q: 'How many moles are in ' + g + ' g of ' + c[0] + '? (molar mass ' + c[1] + ' g/mol)', a: g / c[1], u: 'mol',
        steps: [['moles = mass ÷ molar mass = ' + g + ' ÷ ' + c[1], g / c[1]]],
        traps: [[g * c[1], 'Divide, don’t multiply: mol = g ÷ (g/mol).'], [c[1] / g, 'Upside down: mass ÷ molar mass.']],
        tip: 'One mole = 6.02×10²³ particles. 18 g of water (one big sip) is one mole of molecules.' };
    }],
    ['molar', 'chem', function (r) {
      var g = pk(r, [5.844, 11.69, 29.22, 58.44]), mL = pk(r, [250, 500, 1000]), mol = g / 58.44, M = mol / (mL / 1000);
      return { q: 'You dissolve ' + g + ' g of salt (NaCl, 58.44 g/mol) and make ' + mL + ' mL of solution. What is the concentration, in mol/L?', a: M, u: 'mol/L',
        steps: [['moles = ' + g + ' ÷ 58.44', mol], ['litres = ' + mL + ' ÷ 1000', mL / 1000], ['mol ÷ L', M]],
        traps: [[mol / mL, 'You divided by mL. Concentration uses litres.'], [g / (mL / 1000), 'That is grams per litre. Change grams to moles first.']],
        tip: 'Molarity = moles per litre of the whole solution, not per litre of water added.' };
    }],
    ['dilute', 'chem', function (r) {
      var C1 = pk(r, [1, 2, 5, 12]), C2 = pk(r, [0.1, 0.25, 0.5]), V2 = pk(r, [100, 250, 500, 1000]), V1 = C2 * V2 / C1;
      return { q: 'You have a ' + C1 + ' mol/L stock solution and need ' + V2 + ' mL of ' + C2 + ' mol/L. How many mL of stock do you measure out (then top up with water)?', a: V1, u: 'mL',
        steps: [['C1·V1 = C2·V2, so V1 = C2 × V2 ÷ C1', V1]],
        traps: [[C1 * V2 / C2, 'Flipped: the strong stock needs a SMALL volume. V1 = C2·V2 ÷ C1.'], [V2 - C2 * V2 / C1, 'That is the water to add, not the stock.']],
        tip: 'Safety: add acid to water, never water to acid ("do as you oughta, add acid to water").' };
    }],
    ['gasstp', 'chem', function (r) {
      var mol = pk(r, [0.25, 0.5, 2, 3, 5]);
      return { q: 'At standard temperature and pressure, one mole of any gas fills about 22.4 L. How many litres do ' + mol + ' mol of gas fill?', a: mol * 22.4, u: 'L',
        steps: [['V = n × 22.4', mol * 22.4]], traps: [[22.4 / mol, 'Multiply: more moles, more litres.']],
        tip: 'From PV = nRT. Hot or low-pressure gas takes more room.' };
    }],
    ['pctmass', 'chem', function (r) {
      var c = pk(r, [['carbon in CO₂', 12, 44], ['oxygen in H₂O', 16, 18], ['sodium in NaCl', 22.99, 58.44], ['carbon in glucose (6 C)', 72, 180]]);
      return { q: 'What percent of the mass is ' + c[0] + '? (part ' + c[1] + ' g/mol of ' + c[2] + ' g/mol)', a: c[1] / c[2] * 100, u: '%',
        steps: [['part ÷ whole', c[1] / c[2]], ['× 100', c[1] / c[2] * 100]],
        traps: [[c[1] / c[2], 'Right ratio, but it needs × 100 to be a percent.']],
        tip: 'Salt is about 39% sodium: 5 g of salt is about 2 g of sodium, the daily limit.' };
    }],
    // Kitchen
    ['scale', 'kitchen', function (r) {
      var base = pk(r, [2, 4, 6]), want = pk(r, [3, 5, 8, 10, 12]), g = pk(r, [150, 200, 250, 300, 450]), out = g * want / base;
      return { q: 'A recipe for ' + base + ' people uses ' + g + ' g of flour. How much flour for ' + want + ' people, in g?', a: out, u: 'g',
        steps: [['Flour per person: ' + g + ' ÷ ' + base, g / base], ['× ' + want + ' people', out]],
        traps: [[g * base / want, 'Flipped the ratio: more people need MORE flour.'], [g + (want - base), 'Scaling multiplies, it doesn’t add.']],
        tip: 'Scale weights, not cups, and be careful scaling salt and baking powder up a lot.' };
    }],
    ['ftoc', 'kitchen', function (r) {
      var F = pk(r, [325, 350, 375, 400, 425, 450]), C = (F - 32) * 5 / 9;
      return { q: 'An American recipe says bake at ' + F + ' °F. What is that in °C?', a: C, u: '°C',
        steps: [['Subtract 32: ' + F + ' − 32', F - 32], ['× 5 ÷ 9', C]],
        traps: [[F * 5 / 9 - 32, 'Order matters: subtract 32 FIRST, then × 5/9.'], [(F - 32) * 9 / 5, 'That is °C → °F. Going to Celsius uses 5/9.']],
        tip: 'Quick guess: halve it and take away 15. 350 °F ≈ 160 °C (really 177).' };
    }],
    ['hydra', 'kitchen', function (r) {
      var flour = pk(r, [300, 400, 500, 750, 1000]), pct = pk(r, [60, 65, 70, 75, 80]);
      return { q: 'Baker’s percentage: a bread dough is ' + pct + '% hydration. With ' + flour + ' g of flour, how much water, in g?', a: flour * pct / 100, u: 'g',
        steps: [['Water = flour × ' + pct + '%', flour * pct / 100]],
        traps: [[flour / (pct / 100), 'Hydration is water ÷ flour, so water = flour × %.']],
        tip: 'Bakers measure everything as a percent of the flour. 70% is a nice, easy dough.' };
    }],
    ['serving', 'kitchen', function (r) {
      var cost = pk(r, [120, 180, 250, 340]), serv = pk(r, [3, 4, 6, 8]), out = pk(r, [60, 80, 120]);
      return { q: 'Cooking a pot of curry costs ' + cost + ' baht and makes ' + serv + ' servings. Eating out costs ' + out + ' baht a plate. How much do you save per serving, in baht?', a: out - cost / serv, u: '฿',
        steps: [['Cost per serving: ' + cost + ' ÷ ' + serv, cost / serv], ['Savings: ' + out + ' − that', out - cost / serv]],
        traps: [[cost / serv, 'That is the cost per home serving. Subtract it from the restaurant price.'], [out - cost, 'You compared one plate to the whole pot. Divide the pot by servings first.']],
        tip: 'Frog Bank fuel: cooking twice a week adds up fast.' };
    }],
    // Money
    ['compound', 'money', function (r) {
      var P = pk(r, [1000, 5000, 10000, 20000]), rate = pk(r, [3, 5, 7, 8, 10]), n = pk(r, [5, 10, 20, 30]), A = P * Math.pow(1 + rate / 100, n);
      return { q: 'You invest ' + f(P) + ' baht at ' + rate + '% a year, compounded yearly, and leave it for ' + n + ' years. How much do you have, in baht?', a: A, u: '฿',
        steps: [['Growth factor per year: 1 + ' + rate / 100, 1 + rate / 100], ['Raised to ' + n + ' years', Math.pow(1 + rate / 100, n)], ['× ' + f(P), A]],
        traps: [[P * (1 + rate / 100 * n), 'That is SIMPLE interest. Compound interest earns interest on the interest: P × (1 + r)ⁿ.'], [P * rate / 100 * n, 'That is only the simple interest, and it leaves out the starting money.']],
        tip: 'Rule of 72: 72 ÷ rate ≈ years to double. At 8%, about 9 years.' };
    }],
    ['goal', 'money', function (r) {
      var goal = pk(r, [5000, 12000, 20000, 45000]), per = pk(r, [500, 800, 1500, 2500]), have = pk(r, [0, 1000, 2000]);
      return { q: 'You want ' + f(goal) + ' baht for a new tool. You have ' + f(have) + ' and save ' + f(per) + ' a month. How many months until you can buy it? (round up to whole months)', a: Math.ceil((goal - have) / per), u: 'months',
        steps: [['Still needed: ' + f(goal) + ' − ' + f(have), goal - have], ['÷ ' + f(per) + ' per month', (goal - have) / per], ['Round UP (a part month still counts)', Math.ceil((goal - have) / per)]],
        traps: [[Math.ceil(goal / per), 'You forgot the money you already have.'], [Math.floor((goal - have) / per), 'Rounded down: you’d be a little short. Round up.']],
        tip: 'Joseph saved in the good years. Put the goal on a Storehouse barn.' };
    }],
    ['recover', 'money', function (r) {
      var buy = pk(r, [100, 150, 200, 250]), drop = pk(r, [20, 25, 40, 50]), now = buy * (1 - drop / 100), need = (buy / now - 1) * 100;
      return { q: 'A stock you bought at ' + buy + ' drops ' + drop + '%. What percent does it now have to RISE to get back to ' + buy + '?', a: need, u: '%',
        steps: [['Price now: ' + buy + ' × (1 − ' + drop / 100 + ')', now], ['Rise needed: ' + buy + ' ÷ ' + f(now) + ' − 1', buy / now - 1], ['× 100', need]],
        traps: [[drop, 'Losses and gains aren’t symmetric. A ' + drop + '% fall needs MORE than ' + drop + '% to recover, because the rise starts from a smaller number.']],
        tip: 'A 50% loss needs a 100% gain. This is why buying at a peak hurts so much.' };
    }],
    ['pctchg', 'money', function (r) {
      var a = pk(r, [20, 35, 40, 80, 120]), b = pk(r, [25, 30, 45, 60, 150]);
      return { q: 'A noodle bowl went from ' + a + ' baht to ' + b + ' baht. What is the percent change? (negative if it fell)', a: (b - a) / a * 100, u: '%',
        steps: [['Change: ' + b + ' − ' + a, b - a], ['÷ the OLD price ' + a, (b - a) / a], ['× 100', (b - a) / a * 100]],
        traps: [[(b - a) / b * 100, 'Divide by the OLD price (where you started), not the new one.']],
        tip: 'Percent change = (new − old) ÷ old.' };
    }],
    // Faith math
    ['tithe', 'faith', function (r) {
      var inc = pk(r, [8000, 12000, 15000, 25000, 32000]), give = pk(r, [10, 10, 12, 15]);
      return { q: 'Your monthly income is ' + f(inc) + ' baht and you give ' + give + '% (a tithe is 10%). How much do you give in a whole year, in baht?', a: inc * give / 100 * 12, u: '฿',
        steps: [['Per month: ' + f(inc) + ' × ' + give + '%', inc * give / 100], ['× 12 months', inc * give / 100 * 12]],
        traps: [[inc * give / 100, 'That is one month. The question asks for the whole year.']],
        tip: '“Each of you should give what you have decided in your heart to give, not reluctantly or under compulsion” (2 Corinthians 9:7).' };
    }],
    ['cubit', 'faith', function (r) {
      var c = pk(r, [['Noah’s Ark (Genesis 6:15)', 300, 50, 30], ['Solomon’s Temple (1 Kings 6:2)', 60, 20, 30], ['the Ark of the Covenant (Exodus 25:10)', 2.5, 1.5, 1.5], ['the bronze altar (Exodus 27:1)', 5, 5, 3]]), cu = 0.457, V = c[1] * c[2] * c[3] * cu * cu * cu;
      return { q: c[0] + ' was ' + c[1] + ' × ' + c[2] + ' × ' + c[3] + ' cubits. With 1 cubit ≈ 0.457 m (18 inches), what is its box volume, in m³?', a: V, u: 'm³',
        steps: [['Volume in cubic cubits', c[1] * c[2] * c[3]], ['One cubic cubit in m³: 0.457³', cu * cu * cu], ['Multiply', V]],
        traps: [[c[1] * c[2] * c[3] * cu, 'You converted only once. Volume has three lengths, so multiply by 0.457 three times (0.457³).']],
        tip: 'The Ark’s 6 : 1 length-to-width ratio is close to what modern ship builders use for stability.' };
    }],
    ['giving', 'faith', function (r) {
      var y1 = pk(r, [12000, 18000, 24000]), g = pk(r, [3, 5, 8]), n = pk(r, [10, 20, 30]), tot = y1 * (Math.pow(1 + g / 100, n) - 1) / (g / 100);
      return { q: 'You give ' + f(y1) + ' baht this year, and your giving grows ' + g + '% every year with your income. How much will you have given in total over ' + n + ' years, in baht? (sum = first × ((1+g)ⁿ − 1) ÷ g)', a: tot, u: '฿',
        steps: [['(1 + ' + g / 100 + ')^' + n, Math.pow(1 + g / 100, n)], ['minus 1, ÷ ' + g / 100, (Math.pow(1 + g / 100, n) - 1) / (g / 100)], ['× ' + f(y1), tot]],
        traps: [[y1 * n, 'That ignores the growth: each year is ' + g + '% bigger than the last.']],
        tip: 'Small growth over a lifetime turns into something big. Faithful in little, faithful in much (Luke 16:10).' };
    }],
    ['loaves', 'faith', function (r) {
      var b = pk(r, [2, 3, 4]), kg = b * 12, men = 5000;
      return { q: 'After Jesus fed 5,000 men, the disciples gathered 12 baskets of leftovers (Mark 6:43). If each basket held ' + b + ' kg, how many grams of leftovers is that per man?', a: kg * 1000 / men, u: 'g',
        steps: [['Total kg: 12 × ' + b, kg], ['to grams: × 1000', kg * 1000], ['÷ 5,000 men', kg * 1000 / men]],
        traps: [[kg / men, 'That is in kg. The question wants grams (× 1000).']],
        tip: 'From five loaves: more left over than they started with. God isn’t stingy.' };
    }],
    ['sabbath', 'faith', function (r) {
      var age = pk(r, [25, 28, 30, 35]), to = pk(r, [70, 75, 80]);
      return { q: 'If you keep one full day of Sabbath rest every week from age ' + age + ' to ' + to + ', about how many days of rest is that? (52 weeks a year)', a: (to - age) * 52, u: 'days',
        steps: [['Years: ' + to + ' − ' + age, to - age], ['× 52 Sabbaths a year', (to - age) * 52]], traps: [[(to - age) * 52 / 7, 'Every week has ONE Sabbath, so it is 52 a year, no ÷ 7.']],
        tip: 'That is about ' + f((to - age) * 52 / 365) + ' years of rest. “The Sabbath was made for man” (Mark 2:27).' };
    }],
    ['methu', 'faith', function (r) {
      var c = pk(r, [['Methuselah', 969], ['Noah', 950], ['Adam', 930], ['Enoch (before God took him)', 365]]);
      return { q: c[0] + ' lived ' + c[1] + ' years. About how many days is that? (use 365.25 days a year)', a: c[1] * 365.25, u: 'days',
        steps: [['Years × 365.25', c[1] * 365.25]], traps: [[c[1] * 365, 'Close! Use 365.25 to count leap years.']],
        tip: 'Psalm 90:12: “Teach us to number our days, that we may gain a heart of wisdom.”' };
    }],
    // How things are made
    ['print3d', 'make', function (r) {
      var cm3 = pk(r, [10, 25, 40, 80, 120]), flow = pk(r, [5, 8, 10, 15]), min = cm3 * 1000 / flow / 60;
      return { q: 'A 3D printer pushes out ' + flow + ' mm³ of plastic per second. A part needs ' + cm3 + ' cm³ of plastic. About how many minutes does it take?', a: min, u: 'min',
        steps: [['cm³ to mm³: × 1000', cm3 * 1000], ['÷ ' + flow + ' mm³/s = seconds', cm3 * 1000 / flow], ['÷ 60 = minutes', min]],
        traps: [[cm3 / flow / 60, 'You forgot that 1 cm³ = 1000 mm³.'], [cm3 * 1000 / flow, 'That is in seconds. Divide by 60.']],
        tip: 'Real prints take longer: travel moves, slow first layers, cooling. Infill % changes the plastic a lot.' };
    }],
    ['plank', 'make', function (r) {
      var wood = pk(r, [['teak', 650], ['pine', 500], ['oak', 750], ['rubberwood', 600]]), L = pk(r, [1, 1.2, 1.8, 2.4]), W = pk(r, [0.1, 0.15, 0.2]), T = pk(r, [0.02, 0.025, 0.04]), m = L * W * T * wood[1];
      return { q: 'A ' + wood[0] + ' plank is ' + L + ' m × ' + W + ' m × ' + T + ' m. ' + wood[0].charAt(0).toUpperCase() + wood[0].slice(1) + ' weighs about ' + wood[1] + ' kg per m³. How heavy is the plank, in kg?', a: m, u: 'kg',
        steps: [['Volume L × W × T (m³)', L * W * T], ['× density', m]], traps: [[L * W * T, 'That is the volume. Multiply by the density to get mass.']],
        tip: 'Wood density changes with moisture. Kiln-dried wood is lighter and moves less.' };
    }],
    ['mold', 'make', function (r) {
      var cyc = pk(r, [15, 20, 30, 45]), cav = pk(r, [1, 2, 4, 8]), hr = 3600 / cyc * cav;
      return { q: 'An injection-moulding machine has a ' + cyc + '-second cycle and a mould with ' + cav + ' cavities (parts per shot). How many parts per hour?', a: hr, u: 'parts',
        steps: [['Shots per hour: 3600 ÷ ' + cyc, 3600 / cyc], ['× ' + cav + ' parts per shot', hr]],
        traps: [[3600 / cyc, 'You forgot the cavities: every shot makes ' + cav + ' parts.']],
        tip: 'This is why plastic parts are cheap at scale and expensive to start: the mould itself can cost a fortune.' };
    }],
    // Marketing
    ['ctr', 'mkt', function (r) {
      var imp = pk(r, [2000, 5000, 12000, 40000]), cl = pk(r, [30, 60, 150, 400]);
      return { q: 'An ad was shown ' + f(imp) + ' times and clicked ' + cl + ' times. What is the click-through rate (CTR), in %?', a: cl / imp * 100, u: '%',
        steps: [['clicks ÷ impressions', cl / imp], ['× 100', cl / imp * 100]], traps: [[cl / imp, 'Right ratio, now × 100 for percent.'], [imp / cl, 'Upside down: clicks ÷ views.']],
        tip: 'A typical CTR is 1-2%. The first second of a TikTok is your "ad".' };
    }],
    ['engage', 'mkt', function (r) {
      var v = pk(r, [1200, 3500, 8000, 20000]), l = Math.round(v * pk(r, [0.03, 0.05, 0.08])), c = pk(r, [10, 25, 60]), s = pk(r, [5, 12, 30]);
      return { q: 'Your video got ' + f(v) + ' views, ' + l + ' likes, ' + c + ' comments and ' + s + ' shares. Engagement rate = (likes + comments + shares) ÷ views. What is it, in %?', a: (l + c + s) / v * 100, u: '%',
        steps: [['Total engagement: ' + l + ' + ' + c + ' + ' + s, l + c + s], ['÷ views', (l + c + s) / v], ['× 100', (l + c + s) / v * 100]],
        traps: [[l / v * 100, 'You only used likes. Add comments and shares too.']], tip: 'Shares and comments tell the algorithm far more than likes.' };
    }],
    ['roas', 'mkt', function (r) {
      var spend = pk(r, [300, 500, 1000, 2000]), sales = pk(r, [2, 4, 6, 10]), price = pk(r, [250, 390, 590]);
      return { q: 'You spend ' + spend + ' baht on ads and make ' + sales + ' sales at ' + price + ' baht each. What is the ROAS (revenue ÷ ad spend)? Answer as a plain number (like 2.5).', a: sales * price / spend, u: '×',
        steps: [['Revenue: ' + sales + ' × ' + price, sales * price], ['÷ ad spend', sales * price / spend]],
        traps: [[spend / (sales * price), 'Upside down: revenue ÷ spend.']], tip: 'ROAS above 1 isn’t profit yet: the product itself costs money too.' };
    }],
    ['convert', 'mkt', function (r) {
      var vis = pk(r, [500, 1200, 3000]), rate = pk(r, [1, 2, 2.5, 4]), price = pk(r, [150, 300, 500]);
      return { q: 'Your shop page gets ' + f(vis) + ' visitors a month and ' + rate + '% of them buy a ' + price + ' baht item. What is the monthly revenue, in baht?', a: vis * rate / 100 * price, u: '฿',
        steps: [['Buyers: ' + f(vis) + ' × ' + rate + '%', vis * rate / 100], ['× ' + price + ' baht', vis * rate / 100 * price]],
        traps: [[vis * rate * price, 'Percent means ÷ 100: ' + rate + '% = ' + rate / 100 + '.']], tip: 'Doubling the conversion rate is often easier than doubling the traffic.' };
    }],
    // Public speaking
    ['wpm', 'speak', function (r) {
      var min = pk(r, [3, 5, 7, 10, 15]), wpm = pk(r, [120, 130, 140, 150]);
      return { q: 'You speak at about ' + wpm + ' words per minute. How many words should a ' + min + '-minute talk script be?', a: min * wpm, u: 'words',
        steps: [['minutes × words per minute', min * wpm]], traps: [[wpm / min, 'Multiply: more minutes, more words.']],
        tip: 'Leave room for pauses. A pause after a big point is when people actually think.' };
    }],
    ['readtime', 'speak', function (r) {
      var words = pk(r, [450, 700, 900, 1300, 2000]), wpm = pk(r, [125, 140, 150]);
      return { q: 'Your sermon or class script has ' + words + ' words. At ' + wpm + ' words per minute, how many minutes will it take?', a: words / wpm, u: 'min',
        steps: [['words ÷ words per minute', words / wpm]], traps: [[words * wpm, 'Divide: words ÷ (words per minute) = minutes.']],
        tip: 'Nervous speakers speed up. Mark "BREATHE" in your notes.' };
    }],
    // History
    ['bcad', 'hist', function (r) {
      var c = pk(r, [['Herod the Great died (about)', 4, 'Jesus began his ministry (about)', 27], ['Rome’s Julius Caesar died', 44, 'Rome burned under Nero', 64], ['Pompey took Jerusalem', 63, 'the Temple was destroyed by Titus', 70], ['Alexander the Great died', 323, 'Paul wrote Romans (about)', 57]]), yrs = c[1] + c[3] - 1;
      return { q: c[0] + ' in ' + c[1] + ' BC. ' + c[2].charAt(0).toUpperCase() + c[2].slice(1) + ' in AD ' + c[3] + '. How many years apart? (careful: there is no year 0)', a: yrs, u: 'years',
        steps: [['BC years + AD years: ' + c[1] + ' + ' + c[3], c[1] + c[3]], ['minus 1, because 1 BC is followed straight by AD 1', yrs]],
        traps: [[c[1] + c[3], 'Almost! The calendar jumps from 1 BC to AD 1 with no year 0, so subtract 1.'], [Math.abs(c[3] - c[1]), 'BC counts DOWN to the turn, AD counts up from it, so add them.']],
        tip: 'The no-year-zero rule trips up historians too. Astronomers use a year 0 to dodge it.' };
    }],
    ['press', 'hist', function (r) {
      var pages = pk(r, [1282, 1286]), perday = pk(r, [2, 3, 4]), presses = pk(r, [4, 6]);
      return { q: 'Gutenberg’s Bible (c. 1455) had about ' + pages + ' pages. If each press printed ' + perday + ' different pages of type a day and ' + presses + ' presses worked at once, about how many days to set and print one full set of pages?', a: pages / (perday * presses), u: 'days',
        steps: [['Pages per day for the shop: ' + perday + ' × ' + presses, perday * presses], ['Days: ' + pages + ' ÷ that', pages / (perday * presses)]],
        traps: [[pages / perday, 'You used one press. All ' + presses + ' worked at the same time.']], tip: 'A hand-copied Bible took a scribe a year or more. Printing changed who could own Scripture.' };
    }],
    // Body
    ['hr', 'body', function (r) {
      var age = pk(r, [25, 28, 30, 35, 40]), p = pk(r, [60, 70, 80]);
      return { q: 'Estimated max heart rate = 220 − age. For age ' + age + ', what is ' + p + '% of max, in beats per minute?', a: (220 - age) * p / 100, u: 'bpm',
        steps: [['Max: 220 − ' + age, 220 - age], ['× ' + p + '%', (220 - age) * p / 100]],
        traps: [[220 * p / 100 - age, 'Subtract the age first, then take the percent.']], tip: 'Easy cardio (zone 2) is about 60-70%: you can still talk in full sentences.' };
    }],
    ['bmi', 'body', function (r) {
      var kg = pk(r, [55, 62, 70, 78, 85]), m = pk(r, [1.6, 1.68, 1.72, 1.78, 1.85]);
      return { q: 'BMI = mass ÷ height². What is the BMI for ' + kg + ' kg and ' + m + ' m?', a: kg / (m * m), u: '',
        steps: [['Height²: ' + m + ' × ' + m, m * m], ['Mass ÷ that', kg / (m * m)]],
        traps: [[kg / m, 'Square the height first.'], [kg / (m * 100) / (m * 100), 'Use metres, not centimetres.']], tip: 'BMI is rough: muscle weighs a lot. Waist size tells you more.' };
    }],
    ['water', 'body', function (r) {
      var kg = pk(r, [55, 62, 70, 80]), ml = pk(r, [30, 35]);
      return { q: 'A common guide is ' + ml + ' mL of water per kg of body weight per day. For ' + kg + ' kg, how many litres a day?', a: kg * ml / 1000, u: 'L',
        steps: [['mL: ' + kg + ' × ' + ml, kg * ml], ['to litres: ÷ 1000', kg * ml / 1000]], traps: [[kg * ml, 'That is in mL. Divide by 1000 for litres.']],
        tip: 'Hot Thai weather and workouts mean more. Pale yellow is the goal.' };
    }],
    // Music
    ['bpm', 'music', function (r) {
      var b = pk(r, [60, 80, 90, 100, 120, 140]), sub = pk(r, [['quarter note', 1], ['eighth note', 2], ['sixteenth note', 4]]);
      return { q: 'At ' + b + ' BPM, how long is one ' + sub[0] + ', in milliseconds?', a: 60000 / b / sub[1], u: 'ms',
        steps: [['One beat (quarter note): 60,000 ÷ ' + b, 60000 / b], ['÷ ' + sub[1] + ' for ' + sub[0] + 's', 60000 / b / sub[1]]],
        traps: [[60000 / b, 'That is one beat (a quarter note). Split it for smaller notes.'], [60 / b, 'That is in seconds. × 1000 for ms.']], tip: 'Delay pedals set to these times make echoes that lock to the groove.' };
    }],
    ['semitone', 'music', function (r) {
      var n = pk(r, [2, 3, 5, 7, 12, -5, -12]), fq = 440 * Math.pow(2, n / 12);
      return { q: 'Concert A is 440 Hz. What is the frequency of the note ' + Math.abs(n) + ' semitones ' + (n > 0 ? 'above' : 'below') + ' it, in Hz? (each semitone is × 2^(1/12))', a: fq, u: 'Hz',
        steps: [['Factor: 2^(' + n + '/12)', Math.pow(2, n / 12)], ['× 440', fq]],
        traps: [[440 + n * 440 / 12, 'Notes go up by RATIOS, not equal steps in Hz. Use 2^(n/12).']], tip: '7 semitones up (a fifth) is almost exactly × 1.5. That’s why power chords sound so solid.' };
    }]
  ];

  /* ---------- Daily: extra multiple-choice questions ----------
     [realm, question, options, right index, why, topic] (added after the old list) */
  var quiz = [
    ['M', 'What does a decoupling capacitor next to a chip’s power pin mainly do?', ['Stores energy for a power cut', 'Supplies quick bursts of current and soaks up noise right at the pin', 'Raises the voltage', 'Protects against static'], 1, 'Chips draw current in sharp spikes. A small cap (often 100 nF) right at the pin feeds those spikes so the supply line doesn’t wobble.', 'elec'],
    ['M', 'A diode lets current flow...', ['both ways equally', 'mostly one way only', 'only when it’s hot', 'only AC'], 1, 'Like a one-way valve. The stripe marks the cathode, the side current flows out of.', 'elec'],
    ['M', 'An N-channel MOSFET used as a low-side switch turns ON when...', ['the gate is pulled to ground', 'the gate is a few volts above the source', 'the drain is shorted', 'it gets warm'], 1, 'Gate voltage above source (past its threshold) opens the channel. Pick a "logic-level" MOSFET so 5 V or 3.3 V is enough.', 'elec'],
    ['M', 'Why put a flyback diode across a relay coil?', ['To make it click louder', 'To catch the voltage spike when the coil switches off', 'To save power', 'To make it switch faster'], 1, 'A coil fights sudden change. When you cut its current it kicks back a big spike that can kill the transistor. The diode gives that energy a safe loop.', 'elec'],
    ['M', 'What does PWM change to dim an LED?', ['the voltage level', 'how much of each cycle it is on (the duty cycle)', 'the LED colour', 'the resistor value'], 1, 'The pin flips fully on and off very fast. More on-time per cycle, brighter it looks.', 'elec'],
    ['C', 'In KiCad, what is a footprint?', ['The schematic symbol', 'The copper pads and outline a part leaves on the board', 'The 3D model', 'The netlist'], 1, 'Symbol = how it’s drawn in the schematic. Footprint = where its pads physically go on the PCB.', 'pcb'],
    ['C', 'What does DRC check in KiCad?', ['Spelling', 'Board rules like spacing, trace width and unconnected nets', 'Component prices', 'Simulation'], 1, 'Design Rule Check compares the layout to the fab’s rules. Zero errors before you order!', 'pcb'],
    ['C', 'What is ERC in KiCad?', ['Electrical Rules Check on the schematic', 'Error Repair Console', 'Etch Rate Check', 'External Routing'], 0, 'ERC catches schematic mistakes like two outputs tied together or a power pin with no source.', 'pcb'],
    ['C', 'What is a via?', ['A test point', 'A plated hole that connects copper between layers', 'A mounting hole', 'A type of resistor'], 1, 'Vias let a trace jump from the top layer to the bottom one.', 'pcb'],
    ['C', 'Why do many PCBs have a big copper "ground pour"?', ['It looks cool', 'It gives every part a short, low-noise path back to ground', 'It makes the board lighter', 'It replaces the solder mask'], 1, 'A solid ground plane keeps return currents short, cuts noise and spreads heat.', 'pcb'],
    ['C', 'Gerber files are...', ['3D models', 'the files a fab uses to make each layer of your board', 'parts lists', 'schematics'], 1, 'One Gerber per layer (copper, mask, silkscreen) plus a drill file. Zip them and upload to the fab.', 'pcb'],
    ['C', 'What is the silkscreen layer?', ['The copper', 'The printed white labels and outlines', 'The drill holes', 'The ground plane'], 1, 'Labels like R1, C3 and your logo. Put your name on your first board!', 'pcb'],
    ['C', 'What is a BOM?', ['Bill of Materials: the parts list', 'Board Outline Map', 'Basic Ohm Meter', 'Bottom Of Mask'], 0, 'Every part, its value, footprint and quantity. Fabs use it to assemble boards for you.', 'pcb'],
    ['M', 'What is the pH of pure water at room temperature?', ['0', '7', '10', '14'], 1, 'Neutral is 7. Lower is acidic (lemon ~2), higher is basic (soap ~10).', 'chem'],
    ['M', 'An atom’s element is decided by its number of...', ['neutrons', 'electrons', 'protons', 'bonds'], 2, 'Proton count = atomic number. 6 protons is always carbon.', 'chem'],
    ['M', 'Baking soda + vinegar fizzes because it makes...', ['oxygen', 'carbon dioxide', 'hydrogen', 'steam'], 1, 'An acid-base reaction releasing CO₂ gas, the same gas that makes cakes rise.', 'chem'],
    ['M', 'Rust is iron reacting with...', ['nitrogen', 'oxygen and water', 'salt only', 'light'], 1, 'Iron oxide. Salt water speeds it up, which is why coastal bikes rust fast.', 'chem'],
    ['M', 'Why does solder flux matter?', ['It adds colour', 'It cleans oxide off metal so solder can wet and bond', 'It cools the joint', 'It is the glue'], 1, 'Oxide keeps solder from sticking. Flux strips it while you heat, giving shiny joints.', 'chem'],
    ['C', 'Why do you rest a steak after cooking?', ['To cool it for safety', 'So juices settle back instead of running out when cut', 'To make it tender by drying', 'No reason'], 1, 'Hot muscle fibres squeeze juice out. A few minutes lets them relax and hold it.', 'kitchen'],
    ['C', 'The browning on seared meat and toast is called...', ['caramelisation only', 'the Maillard reaction', 'oxidation', 'fermentation'], 1, 'Amino acids + sugars + heat (above ~140 °C) make hundreds of flavour compounds. Wet food can’t get hot enough to brown, so pat it dry.', 'kitchen'],
    ['C', 'Why does salt in pasta water matter?', ['It boils faster', 'It seasons the pasta from inside', 'It stops sticking', 'It kills germs'], 1, 'The pasta absorbs the salty water. The boiling point barely changes.', 'kitchen'],
    ['C', 'Which knife grip gives the most control?', ['Finger on top of the spine', 'Pinch grip: thumb and finger on the blade', 'Fist around the handle', 'Two hands'], 1, 'Pinch the blade just ahead of the handle. Guide hand in a claw so fingertips stay tucked.', 'kitchen'],
    ['K', 'The best way to start a talk is usually...', ['"Um, so, I’m going to talk about..."', 'A story, question or surprising fact', 'An apology for being nervous', 'Reading the title slide'], 1, 'The first 30 seconds decide if people listen. Hook first, introduce yourself after.', 'speak'],
    ['K', 'The "rule of three" in speaking means...', ['talk for 3 minutes', 'group ideas in threes: people remember them', 'make 3 jokes', 'use 3 slides'], 1, '"Faith, hope and love." Three feels complete and sticks in memory.', 'speak'],
    ['K', 'What should you do with filler words like "um"?', ['Speak faster', 'Replace them with a short pause', 'Ignore it, they are fine', 'Memorise every word'], 1, 'A silent pause sounds confident. Record yourself once and count your ums.', 'speak'],
    ['K', 'A good slide has...', ['all your notes on it', 'one idea, few words, a big picture', 'small text so more fits', 'lots of animation'], 1, 'People read OR listen, not both. The slide supports you; you are the talk.', 'speak'],
    ['M', 'The printing press with movable metal type was developed in Europe by...', ['Leonardo da Vinci', 'Johannes Gutenberg', 'Martin Luther', 'Isaac Newton'], 1, 'Around 1440-1455. Within decades Bibles and ideas spread like never before.', 'hist'],
    ['M', 'The Dead Sea Scrolls (found 1947) matter because...', ['they are the oldest New Testament', 'they include Old Testament texts ~1,000 years older than copies we had', 'they are Egyptian', 'they are maps'], 1, 'The Isaiah scroll is almost the same as much later copies: careful copying across a thousand years.', 'hist'],
    ['M', 'The first transistor was built at Bell Labs in...', ['1897', '1947', '1969', '1984'], 1, 'By Bardeen, Brattain and Shockley. Every chip you use descends from it.', 'hist'],
    ['M', 'Thailand’s King Ramkhamhaeng is traditionally credited with...', ['building Bangkok', 'creating the Thai alphabet (1283)', 'ending the Ayutthaya kingdom', 'the first railway'], 1, 'The Ramkhamhaeng inscription is dated 1283, in Sukhothai.', 'hist'],
    ['C', 'How are most plastic toy parts made?', ['3D printing', 'Injection moulding', 'Hand carving', 'Laser cutting'], 1, 'Melted plastic is shot into a steel mould, cooled and popped out in seconds.', 'make'],
    ['C', 'How is glass mostly made?', ['Pressing ice', 'Melting sand (silica) with soda ash and lime', 'Cooling plastic', 'Baking clay'], 1, 'Around 1,500 °C. Float glass is poured onto molten tin to get it perfectly flat.', 'make'],
    ['C', 'Silicon chips start as...', ['melted glass bottles', 'a pure silicon crystal sliced into thin wafers', 'copper sheets', 'carbon fibre'], 1, 'A huge single crystal is grown, sliced into wafers, then patterned with light (photolithography) layer by layer.', 'make'],
    ['C', 'What does "CNC" mean?', ['Computer Numerical Control', 'Cut And Clean', 'Central Node Cable', 'Copper Nickel Chrome'], 0, 'A computer drives the tool along exact paths. A CNC router is a woodworker’s dream.', 'make'],
    ['C', 'Steel is iron mixed with a little...', ['carbon', 'gold', 'copper', 'plastic'], 0, 'Under 2% carbon makes iron much stronger. Heat-treating changes it again.', 'make'],
    ['T', 'In marketing, a "hook" is...', ['a fishing ad', 'the first moment that grabs attention', 'the price', 'a discount'], 1, 'On short video it’s the first 1-2 seconds. No hook, no watch time.', 'mkt'],
    ['T', 'What is a "target audience"?', ['Everyone', 'The specific people your product or video is for', 'Your competitors', 'Your friends'], 1, 'Talking to everyone reaches no one. "Thai physics students cramming for exams" is a real audience.', 'mkt'],
    ['T', 'Social proof means...', ['a fact-check', 'people trust what others already trust: reviews, testimonials, numbers', 'proof of identity', 'a lab test'], 1, 'Reviews and "500 students passed" convince better than claims you make about yourself.', 'mkt'],
    ['T', 'A call to action (CTA) is...', ['a phone number', 'the one clear thing you ask the viewer to do next', 'the logo', 'an advert break'], 1, '"Follow for part 2" or "Book a free lesson". One CTA, not five.', 'mkt'],
    ['F', 'Who wrote most of the New Testament letters?', ['Peter', 'Paul', 'John', 'James'], 1, 'Thirteen letters carry Paul’s name, from Romans to Philemon.', 'theo'],
    ['F', 'What does "gospel" mean?', ['law', 'good news', 'history', 'prayer'], 1, 'From the Greek euangelion: the good news of what God has done in Jesus.', 'theo'],
    ['F', 'Bezalel in Exodus 31 was filled with God’s Spirit to...', ['preach', 'craft: work in gold, silver, bronze, stone and wood', 'lead the army', 'write psalms'], 1, 'The first person in the Bible described as Spirit-filled was a maker. Craft is holy work.', 'theo'],
    ['F', 'The Sermon on the Mount is in...', ['Matthew 5-7', 'Genesis 1-3', 'Acts 2', 'Revelation 21'], 0, 'The Beatitudes, salt and light, the Lord’s Prayer, the wise builder on the rock.', 'theo'],
    ['F', 'Which book has the "Love is patient, love is kind" passage?', ['Romans', '1 Corinthians', 'Galatians', 'James'], 1, '1 Corinthians 13. Paul wrote it to a church that was gifted but fighting.', 'theo'],
    ['F', '"Grace" in the New Testament means...', ['a prayer before meals', 'God’s favour given freely, not earned', 'a rule', 'good manners'], 1, '"By grace you have been saved through faith... not by works" (Ephesians 2:8-9).', 'theo'],
    ['M', 'Sound travels fastest through...', ['air', 'water', 'steel', 'a vacuum'], 2, 'About 343 m/s in air, ~1,480 in water, ~5,900 in steel. In a vacuum it can’t travel at all.', 'phys'],
    ['M', 'Why does a guitar string sound higher when you press a fret?', ['It gets tighter', 'The vibrating length gets shorter', 'It gets thicker', 'The body resonates less'], 1, 'Shorter length, higher frequency. Half the length = one octave up.', 'music'],
    ['C', 'A major chord is built from the root plus...', ['a minor 3rd and a 5th', 'a major 3rd and a perfect 5th', 'a 2nd and a 4th', 'two octaves'], 1, 'C major = C, E, G. Swap E for E♭ and it turns minor (sad).', 'music'],
    ['T', 'An emergency fund is usually...', ['1 week of expenses', '3-6 months of expenses', 'all your savings in stocks', 'a credit card'], 1, 'It keeps a surprise bill from becoming debt or forcing you to sell investments at a low.', 'money'],
    ['T', 'Dollar-cost averaging means...', ['buying all at once at the top', 'investing a fixed amount on a regular schedule', 'selling when prices drop', 'trading every day'], 1, 'Fixed amount every month: you buy more when it’s cheap, less when it’s expensive, and avoid chasing peaks.', 'money'],
    ['B', 'Protein mainly helps your muscles...', ['store fat', 'repair and grow after training', 'hold water', 'make energy fast'], 1, 'Roughly 1.6 g per kg of body weight a day is plenty for most people building muscle.', 'body'],
    ['B', 'Sleep matters for learning because...', ['it doesn’t', 'your brain files the day’s memories while you sleep', 'you burn calories', 'it cools the brain'], 1, 'Deep and REM sleep replay and store what you learned. Study, then sleep on it.', 'body']
  ];

  /* ---------- Profound: think, write, then read ---------- [id, topic, question, explanation] */
  var deep = [
    ['p1', 'elec', 'Why does a voltage divider work, and when is it the WRONG tool?', 'The same current flows through both resistors (series), and each drops V = I × R, so the voltage splits in proportion to the resistances. Vout = Vin × R2/(R1+R2). It is great for READING things: a sensor or knob into an Arduino analog pin, or scaling 12 V down to read it with a 5 V pin. It is the wrong tool for POWERING things: the moment a load draws current from the middle, it becomes a resistor in parallel with R2 and drags Vout down, and the resistors waste power as heat. To power a 3.3 V part from 5 V, use a regulator.'],
    ['p2', 'elec', 'Why does almost every chip have a little 100 nF capacitor right next to its power pin? Why "right next to" it?', 'Digital chips switch in nanoseconds and pull current in sharp spikes. The power trace back to the supply has inductance (it resists quick changes), so during a spike the voltage at the pin sags and rings. That noise can reset the chip or leak into other parts. The small capacitor is a local tank that delivers those spikes instantly. It must be close, because the trace between cap and pin also has inductance: a few centimetres away and it can’t respond fast enough. Big caps (10 µF+) handle slower dips; small ceramic 100 nF ones handle the fast stuff, so you often see both.'],
    ['p3', 'theo', 'In Mark 5:43, after raising Jairus’s daughter, Jesus tells the parents to tell no one. Why would he hide a miracle?', 'Scholars call this the "Messianic secret" in Mark. Several reasons fit together: (1) Crowds wanted a wonder-worker or a political king who would fight Rome; Jesus didn’t want his mission defined by that before the cross showed what kind of Messiah he was (Mark 8:29-31). (2) Practically, fame was already making it hard to move and teach (Mark 1:45). (3) The timing belonged to the Father: the full story could only be told after the resurrection (Mark 9:9). Notice also his next words: "give her something to eat". Care for the girl came before publicity. Some of God’s best works are meant to be lived quietly first.'],
    ['p4', 'elec', 'Why does an LED need a resistor, but a light bulb doesn’t?', 'A bulb’s filament is a resistor itself, and its resistance rises as it heats, so it limits its own current. An LED is a diode: below its forward voltage almost no current flows, and just above it the current shoots up steeply. A tiny change in voltage (or temperature) means a huge change in current, so without something limiting it the LED burns out. The resistor sets the current: R = (Vsupply − Vf) ÷ I. High-power LEDs use constant-current drivers instead, which waste less power.'],
    ['p5', 'pcb', 'Why should a PCB ground be a big solid plane instead of thin traces?', 'Current always flows in a loop: out on the signal, back on ground. At high frequency the return current tries to run directly underneath its signal trace. A solid plane lets it do that, keeping loops tiny, which means less noise picked up and less noise radiated. Thin ground traces force long, winding return paths, and they have resistance and inductance, so "ground" ends up at slightly different voltages in different places. A plane also spreads heat. The classic mistake is cutting a slot in the plane under a fast signal.'],
    ['p6', 'pcb', 'When should you choose a 4-layer board instead of 2 layers?', 'Two layers are fine for slow, simple circuits (555 blinkers, Arduino shields). Move to four when you have fast signals (USB, fast SPI, anything with a crystal over a few MHz), a dense microcontroller that needs routing room, or noise/EMC trouble. The usual stack is signal / ground / power / signal: every signal sits right next to a solid plane, which gives clean return paths and a controlled impedance. It costs more, but often less than respinning a noisy 2-layer board.'],
    ['p7', 'phys', 'Why does the sky look blue, but sunsets look orange?', 'Sunlight holds all colours. Air molecules scatter short wavelengths (blue/violet) much more than long ones (Rayleigh scattering, about 1/λ⁴). At midday the scattered blue reaches you from every direction, so the whole sky glows blue (not violet, partly because our eyes are more sensitive to blue and some violet is absorbed high up). At sunset the light crosses much more air to reach you; most of the blue gets scattered away before it arrives, leaving reds and oranges.'],
    ['p8', 'phys', 'Why does a spinning top (or a moving bike) stay upright?', 'A spinning object has angular momentum, which points along its spin axis and resists changes in direction. When gravity tries to tip a top, the torque doesn’t tip it over; it makes the axis slowly circle (precession). A bike mostly stays up for a different reason: steering. When it leans, the front wheel turns into the lean (helped by the fork’s geometry, called trail) and brings the wheels back under you. Gyroscopic effects help a little. That’s why a stopped bike just falls over.'],
    ['p9', 'chem', 'Why does salt melt ice on roads, even below 0 °C?', 'Ice is always melting and refreezing a little at its surface. Dissolved salt particles get in the way of water molecules rejoining the crystal, so freezing slows while melting continues. The net effect is that the freezing point drops (freezing-point depression), roughly to −9 °C for typical road salt. It depends on the NUMBER of dissolved particles, not their type, which is why salts that split into more ions work better.'],
    ['p10', 'chem', 'Why does water boil at a lower temperature on a mountain?', 'Water boils when its vapour pressure equals the air pressure pressing down on it. Higher up, there is less air above you, so the pressure is lower and water reaches that point at a lower temperature (about 70 °C on top of Everest). Food cooks slower because the water can’t get hotter. A pressure cooker does the opposite: raising the pressure lets water reach about 120 °C.'],
    ['p11', 'theo', 'Why did Jesus speak in parables instead of just saying things plainly?', 'Parables do several things at once. They are memorable stories ordinary farmers and fishers could carry home. They invite you to think and find yourself in the story (are you the elder brother?). And Jesus says in Mark 4:11-12 that they both reveal and conceal: those hungry for truth lean in and ask, while those who aren’t, hear a nice story and walk away. A parable doesn’t force; it invites. It is also good teaching: concrete before abstract.'],
    ['p12', 'theo', 'Why do you think God let Joseph sit in prison for years before raising him up?', 'Genesis gives hints. Joseph started as a favoured, dreamy kid who told his brothers about his dreams of ruling them. Slavery and prison shaped his character: faithful in small things (Potiphar’s house, the prison), he learned management, Egyptian ways, and humility. Psalm 105:19 says "the word of the Lord tested him". In the end he can say "you meant evil against me, but God meant it for good" (Genesis 50:20). The waiting wasn’t wasted; it was training for the role. It also put him in the exact place where Pharaoh’s cupbearer would meet him.'],
    ['p13', 'theo', 'Jesus asked the man at the pool of Bethesda, "Do you want to be healed?" (John 5:6). Isn’t the answer obvious?', 'Maybe not. The man had been sick 38 years, and his answer is an excuse ("I have no one to put me in the pool"). Healing would change everything: his identity, his routine, maybe his income from begging, his excuses. Jesus’ question invites honesty about desire. Many of us say we want change but are comfortable with the familiar problem. It’s a good question to ask about our own habits too.'],
    ['p14', 'theo', 'Why might Jesus have chosen fishermen and a tax collector instead of scholars as disciples?', 'Rabbis normally picked the best students; Jesus picked ordinary workers, including people who would have hated each other (a tax collector working for Rome and Simon the Zealot, a revolutionary). It shows the kingdom is grace, not merit. It also showed power: when these "unschooled, ordinary men" spoke boldly, people "took note that they had been with Jesus" (Acts 4:13). Their working skills mattered too: patience, teamwork, and showing up before dawn.'],
    ['p15', 'speak', 'Why do stories persuade better than lists of facts?', 'Our brains track characters, goals and conflict naturally. A story makes the listener simulate it, feel tension, and want the ending, so attention stays high. Facts inside a story get attached to emotion and context, and are remembered much longer. That’s why Jesus told parables and why good teachers start with an example. Use facts to support the story, not replace it: one person’s story, then the number that shows it’s not just one person.'],
    ['p16', 'speak', 'Why do you get nervous before speaking, and what actually helps?', 'Your body treats being watched by a group as a threat: adrenaline, fast heart, shaky hands. It is the same body response as excitement. Things that help: practise out loud (not in your head) several times; know your first 30 seconds cold; slow breathing with a long exhale calms the nervous system; reframe it as "I’m excited"; focus on serving the audience instead of being judged. The nerves never fully go away, but they become fuel.'],
    ['p17', 'mkt', 'Why do some TikToks blow up while similar ones flop?', 'The algorithm tests each video on a small group, then shows it to more people if they watch it to the end, rewatch, share, comment or follow. So the first second (the hook) matters enormously: if people swipe away, it dies. After that it’s watch time and payoff: did it keep a promise made in the hook? Timing, trend sounds, and luck play a part, which is why consistency (many shots on goal) beats perfection.'],
    ['p18', 'mkt', 'Why do businesses give away free stuff (free trials, free lessons)?', 'People are wary of paying for something unknown. Free removes the risk, lets them experience the value, and builds trust and a sense of reciprocity (we like to return favours). It also lets the business show quality instead of claiming it. The catch: free must still be genuinely useful, and there must be a clear next step (a call to action). For tutoring, a free 20-minute trial lesson often converts better than any ad.'],
    ['p19', 'money', 'Why is it so tempting to buy a stock after it has already shot up, and why is that risky?', 'Seeing others make money triggers FOMO (fear of missing out) and the feeling that the trend will continue. But a big run-up often means the good news is already in the price, and late buyers become the ones left holding it when early buyers sell. Your brain also feels losses about twice as strongly as gains, so you hold losers too long. Defences: a written plan before buying, regular fixed-amount investing (dollar-cost averaging), and never buying because of hype.'],
    ['p20', 'money', 'Why does compound interest feel slow at first and then fast?', 'Each year you earn interest on the original money AND on the past interest. Early on, the interest-on-interest is tiny, so the line looks almost flat. But the growth is a percentage of a bigger and bigger number, so the line bends upward (exponential). The biggest factor is time, not amount: starting 10 years earlier often beats saving double later. Debt compounds the same way, against you.'],
    ['p21', 'hist', 'Why did the printing press matter so much for the Reformation?', 'Before it, books were hand-copied, rare and expensive, and mostly in Latin. Printing made pamphlets and Bibles cheap and fast. Luther’s writings spread across Germany in weeks, faster than anyone could stop them, and Bibles in everyday languages let ordinary people read Scripture for themselves and test what they were taught. Ideas that might once have died locally became a movement. Today’s internet is a similar shift.'],
    ['p22', 'hist', 'Why did the transistor change the world more than the vacuum tube?', 'Both can amplify and switch. But tubes are big, fragile, hot, power-hungry and burn out. Transistors are solid, tiny, cool and last decades. Crucially, they can be made in huge numbers on one piece of silicon (the integrated circuit), so the count doubled again and again (Moore’s law). That made computers go from room-sized to pocket-sized. A modern phone chip has billions of them.'],
    ['p23', 'make', 'Why are most products designed around how they’ll be manufactured?', 'Cost, speed and quality depend on the process. An injection-moulded part needs draft angles so it releases from the mould, even wall thickness so it cools evenly, and no undercuts. A PCB needs parts the fab can place. Designing for manufacturing (DFM) early avoids expensive redesigns. A part that’s easy to 3D print once can be very expensive to mass-produce, and the reverse.'],
    ['p24', 'make', 'Why do woodworkers worry about wood "movement"?', 'Wood is made of fibres that absorb and lose moisture with the humidity. It swells and shrinks a lot across the grain, but very little along it. If you glue a wide panel tight in a frame, it will crack or bow when the season changes. Good joinery lets panels float in grooves, and table tops are attached with clips that let them slide. In humid Thailand this matters even more.'],
    ['p25', 'kitchen', 'Why does bread rise, and why does kneading matter?', 'Yeast eats sugars in the flour and releases carbon dioxide gas. Kneading develops gluten: proteins (glutenin and gliadin) link into stretchy sheets that trap the gas like tiny balloons. Without gluten the gas escapes and the bread is flat and dense. Heat in the oven makes the gas expand once more (oven spring) and then sets the structure. Salt controls the yeast and strengthens gluten.'],
    ['p26', 'kitchen', 'Why does onion make you cry, and why does a sharp knife help?', 'Cutting breaks onion cells, which mixes enzymes with sulphur compounds and makes a gas that irritates your eyes and makes them water. A sharp knife slices cleanly through fewer cells, releasing less gas. A dull knife crushes more cells. Chilling the onion slows the reaction too.'],
    ['p27', 'body', 'Why do muscles grow from lifting, not just from using them?', 'Muscles adapt to the demand placed on them. Lifting near your limit creates mechanical tension and small damage in the fibres. During rest, with enough protein and sleep, your body repairs them a little stronger and bigger (progressive overload). Everyday use doesn’t challenge them enough to need that adaptation. That’s why you slowly add weight or reps, and why rest days matter as much as gym days.'],
    ['p28', 'body', 'Why is it harder to resist temptation when you’re tired or hungry?', 'Self-control relies on the prefrontal cortex, the planning part of the brain, which works worse when you’re sleep-deprived, stressed or hungry. Under strain the brain leans on habits and quick rewards. Practical wisdom: don’t plan to "be strong" at 1 AM; plan ahead instead (phone outside the room, food ready). Elijah’s first cure in 1 Kings 19 was sleep and food.'],
    ['p29', 'elec', 'Why do we use AC for power lines but DC for electronics?', 'Power lines lose energy as heat (P = I²R), so you want very high voltage and low current. AC can be stepped up and down simply with transformers, which made it win the early "war of the currents". Electronics need steady DC, so chargers rectify AC and regulate it. Today modern converters can also change DC voltages efficiently, so long-distance high-voltage DC lines exist too.'],
    ['p30', 'elec', 'Why does an Arduino input pin "float" without a pull-up or pull-down resistor?', 'An input pin has a very high resistance: it barely draws current, so it just reports whatever voltage is on the wire. If nothing connects it firmly to 5 V or ground, the pin picks up noise from nearby wires, your hand, even mains hum, and reads random HIGH and LOW. A pull-up resistor gently holds it HIGH until the button pulls it LOW. Arduino has built-in ones: pinMode(pin, INPUT_PULLUP).'],
    ['p31', 'pcb', 'Why do you put the crystal and its capacitors as close as possible to the microcontroller?', 'The crystal oscillator runs on tiny signals at MHz frequencies. Long traces add capacitance and pick up noise, which can shift the frequency or stop it from starting, and they act like antennas spraying noise into the rest of the board. Short traces, the load capacitors right next to the pins, and a ground plane underneath (with no other signals running through) keep it stable.'],
    ['p32', 'phys', 'Why does a guitar sound different from a piano playing the same note?', 'Both play the same fundamental frequency, but each instrument adds a different mix of overtones (harmonics) and a different attack and decay. A plucked string starts sharp and fades, a hammered piano string has its own pattern, and the body of each instrument shapes which overtones ring louder. This "fingerprint" is called timbre. Your guitar’s pickup position changes the overtones too: near the bridge sounds brighter.'],
    ['p33', 'theo', 'Why did Jesus wash the disciples’ feet (John 13), and why right before the cross?', 'Foot washing was a servant’s job. The Teacher doing it turned the world’s idea of greatness upside down: "I have given you an example" (13:15). Coming just before the cross, it pictures what he was about to do: humble himself completely to make people clean (Peter: "not just my feet but my hands and head!"). It also included Judas: Jesus served the one about to betray him.'],
    ['p34', 'theo', 'What does it mean that God "rested" on the seventh day? Does God get tired?', 'Not tired: Isaiah 40:28 says he never grows weary. The Hebrew "shabbat" means to stop or cease. God stopped because the work was complete and good, and he enjoyed it. The rest is a model for us: we are not machines, our worth isn’t our productivity, and stopping is an act of trust that God holds the world while we sleep. Jesus said the Sabbath was made for people, a gift not a burden.'],
    ['p35', 'theo', 'Why do you think Bezalel, a craftsman, is the first person the Bible says was filled with the Spirit of God (Exodus 31:3)?', 'It shows that making things with skill and beauty is spiritual work, not second-class compared to preaching. God gave Bezalel "skill, ability and knowledge in all kinds of crafts" to build a place where God would dwell with his people. Craft, design, metalwork and woodwork can be worship. For a maker, it means your bench can be an altar: excellence, honesty in materials, and making things that serve others.'],
    ['p36', 'chem', 'Why does a battery eventually go flat, even if you don’t use it?', 'A battery stores energy as a chemical difference between two electrodes. When you connect a circuit, the reaction runs and pushes electrons through your wire. Slowly, even unused, small side reactions and leakage let the chemistry run down (self-discharge). Heat speeds it up. Rechargeables reverse the reaction with a charger, but every cycle causes a little permanent damage, which is why phone batteries fade over years.'],
    ['p37', 'phys', 'Why is it colder at the top of a mountain, even though it’s closer to the sun?', 'The sun heats the GROUND, and the ground warms the air near it. Air rising up a mountain expands as the pressure drops, and expanding gas cools (about 6.5 °C per 1,000 m). Thin air also holds less heat and the night sky pulls more heat away. The few kilometres closer to the sun are nothing compared to the 150 million km distance.'],
    ['p38', 'hist', 'Why did Rome build roads so well, and how did that help the gospel spread?', 'Roads let Rome move armies, taxes and messages fast across the empire. They were layered (stones, gravel, paving), drained, and straight. Combined with the Pax Romana (relative peace) and a common language (Greek), they let Paul and other missionaries travel city to city and send letters. Galatians 4:4 says Jesus came "when the fullness of time had come"; many see the roads as part of that timing.'],
    ['p39', 'money', 'Why is a "small" daily habit like a 60-baht coffee a big deal over time?', '60 baht a day is about 22,000 baht a year. Invested at 7% for 30 years, a yearly 22,000 would grow to roughly 2 million baht. The point isn’t guilt about coffee; it’s that daily habits multiply by 365 and then compound. It works for good habits too: 20 minutes of study a day is 120 hours a year.'],
    ['p40', 'make', 'How does a guitar pickup turn string vibration into sound?', 'A magnetic pickup is magnets wrapped with thousands of turns of fine wire. The steel string sits in the magnet’s field and becomes magnetised. When it vibrates, it changes the magnetic field through the coil, and a changing field induces a small voltage (Faraday’s law). That tiny AC signal matches the string’s motion; the amp makes it big. This is why nylon strings don’t work with magnetic pickups.'],
    ['p41', 'speak', 'Why does pausing make a speaker seem more confident?', 'A pause shows you’re not rushing to fill silence, which reads as calm and in control. It also gives the audience time to absorb the last point, and creates anticipation for the next. Nervous speakers fill every gap with "um" or speed up. Planned pauses after a key sentence, before a punchline, or after a question make people lean in.'],
    ['p42', 'elec', 'Why does a capacitor block DC but let AC through?', 'A capacitor is two plates with an insulator between them, so no current can actually cross. With DC, charge piles up on the plates until the cap’s voltage matches the source, then current stops. With AC, the voltage keeps reversing, so the cap keeps charging and discharging: current flows back and forth in the wires as if it passed through. Higher frequency, easier it passes (lower reactance). That’s why caps are used to block DC between audio stages and to filter noise.'],
    ['p43', 'body', 'Why does a short walk after eating help your body?', 'After a meal, blood sugar rises. Working muscles take sugar out of the blood without needing much insulin. Even 10-15 minutes of easy walking blunts the spike, helps digestion and improves energy and sleep. It’s a tiny habit with a big effect, especially after big rice meals.'],
    ['p44', 'theo', 'Why do you think the Bible includes the failures of its heroes (David, Peter, Elijah)?', 'Propaganda hides its heroes’ failures; the Bible puts them in plain sight. It shows the real hero is God, who is faithful when people aren’t. It gives hope: David’s sin and repentance (Psalm 51), Peter’s denial and restoration (John 21), Elijah’s burnout and God’s gentle care (1 Kings 19). Failure isn’t the end of your story with God. It also makes the Bible more believable as history.'],
    ['p45', 'kitchen', 'Why does sugar turn brown and taste different when you cook it?', 'Heating sugar above about 160 °C breaks its molecules apart and they recombine into hundreds of new compounds: some bitter, some nutty, some buttery. That’s caramelisation. Colour and flavour deepen the longer and hotter it cooks, until it burns. Different from the Maillard reaction, which needs proteins too (toast, seared meat).'],
    ['p46', 'chem', 'Why do metals conduct electricity but plastic doesn’t?', 'In metals, the outer electrons aren’t tied to any one atom; they form a "sea" of electrons free to drift when a voltage pushes them. In plastics, electrons are locked tightly in bonds between atoms, so there’s nothing free to carry charge. Semiconductors like silicon sit in between, and adding tiny amounts of other elements (doping) lets us control exactly how they conduct: the basis of every transistor.'],
    ['p47', 'pcb', 'Why do PCB designers avoid 90-degree corners in traces?', 'For most hobby boards, it barely matters electrically. The old reasons: sharp inside corners could trap etching chemicals (acid traps) and over-etch, and at very high frequencies a sharp corner slightly changes the trace’s impedance. Using 45° corners is cheap good practice, looks clean, and keeps traces a little shorter. Knowing WHY a rule exists helps you know when it really matters.'],
    ['p48', 'mkt', 'Why does a clear niche ("physics help for Thai high schoolers") grow faster than "I post about everything"?', 'The algorithm and people both need to know who a channel is for. A niche makes your videos easy to recommend to the right audience, makes viewers think "this is for me", and makes them follow because they expect more of the same. Once you own a niche, you can widen it. Going broad first makes you compete with everyone.']
  ];

  /* ---------- Bezalel's Bench: the KiCad board ladder ----------
     [id, name, what you'll learn, steps[], reward {xp, g, gems}] */
  var ladder = [
    ['b1', 'First Light', 'KiCad basics: schematic, footprints, one board.', ['Draw an LED + resistor + 2-pin header in the schematic', 'Run ERC with zero errors', 'Assign footprints to every symbol', 'Lay out the board with a rounded outline', 'Run DRC with zero errors', 'Look at it in the 3D viewer and screenshot it'], { xp: 120, g: 150, gems: 2 }],
    ['b2', 'Jericho Blinker', 'A 555 astable: two LEDs that blink in turn.', ['Schematic: 555 timer, R1, R2, C, two LEDs, power header', 'Work out the blink rate with f = 1.44 ÷ ((R1+2R2)C)', 'Put a 100 nF decoupling cap right at pin 8', 'Route it with a ground pour on the bottom', 'DRC zero errors', 'Add your name and the date on the silkscreen'], { xp: 180, g: 220, gems: 3 }],
    ['b3', 'Gideon’s Trumpet', 'Transistor switch: Arduino drives a buzzer or relay.', ['Draw an NPN or logic-level MOSFET switch from an Arduino pin', 'Add a flyback diode across the coil', 'Choose the base or gate resistor (write the math in a text note)', 'Use fat traces for the load current', 'DRC zero errors'], { xp: 220, g: 260, gems: 3 }],
    ['b4', 'Still Waters Regulator', 'A clean power supply board.', ['Barrel jack or screw terminal input with a reverse-polarity diode', 'A 5 V or 3.3 V regulator with input and output caps from its datasheet', 'Work out the regulator heat (Vin − Vout) × I', 'Add a power LED and test points', 'Copper area for heat sinking under the regulator', 'DRC zero errors'], { xp: 260, g: 320, gems: 4 }],
    ['b5', 'Ark of Signals', 'Make your own footprint and symbol.', ['Pick a part with no library footprint (or pretend)', 'Read its datasheet drawing and build the footprint in the Footprint Editor', 'Make a matching symbol', 'Check pad numbers match pin numbers', 'Use it in a small test board and pass DRC'], { xp: 260, g: 320, gems: 4 }],
    ['b6', 'Nehemiah Wall', 'Order a real board and build it.', ['Generate Gerbers and drill files', 'Check them in KiCad’s Gerber viewer', 'Upload to a fab and order (JLCPCB, PCBWay, ...)', 'Solder every part when it arrives', 'Power it up and measure the voltages with a multimeter', 'Photograph your first real board!'], { xp: 400, g: 500, gems: 8 }],
    ['b7', 'Bezalel’s Brain', 'A minimal microcontroller board (ATmega328P or ESP32).', ['Microcontroller with decoupling caps on every power pin', 'Crystal + load caps right next to the chip (or the module’s own)', 'Reset button with pull-up, power LED', 'Programming header (ISP or USB-serial)', 'Ground plane, short crystal traces', 'DRC zero errors, then flash a blink sketch on the real board'], { xp: 500, g: 650, gems: 10 }],
    ['b8', 'Teacher’s Lab Shield', 'A sensor shield for your physics class.', ['Pick 2-3 sensors useful in class (temperature, light, distance, motion)', 'Voltage dividers or level shifting where needed', 'Clear silkscreen labels students can read', 'Order, build and test with a class demo', 'Write a one-page how-to for students'], { xp: 600, g: 800, gems: 12 }],
    ['b9', 'David’s Harp', 'A guitar effect pedal PCB (boost or fuzz).', ['Choose a simple, open circuit (a clean boost is a great start)', 'Audio input/output jacks, footswitch, 9 V jack with polarity protection', 'Keep the audio path short and away from the LED/switch wiring', 'Order, build, and play your guitar through it', 'Record a short TikTok demo'], { xp: 800, g: 1000, gems: 15 }]
  ];

  /* ---------- update 61: Obsession, deep dives in many skills (Bezalel's Bench grew up) ----------
     Each track works like the KiCad ladder: one rung at a time, tick every step, then finish the rung.
     { id, name, ico, realm, topic, blurb, rungs: [[id, name, what you'll get, steps[]]] }. Rewards grow by rung (see game.js obRw).
     Append only: rung ids are saved in S.bench.done, so never rename or reorder an id. */
  var tracks = [
    { id: 'kicad', name: 'KiCad & PCB', ico: 'chip', realm: 'C', topic: 'pcb', blurb: 'From your first LED board to your own guitar pedal.', rungs: ladder },
    { id: 'yt', name: 'AI YouTube Channel', ico: 'scroll', realm: 'T', topic: 'mkt', blurb: 'A faceless or face-on channel built with AI tools, from idea to a channel that grows.', rungs: [
      ['yt1', 'The Calling', 'Pick a niche you can make 100 videos about.', ['Write 3 niche ideas and who each one helps', 'Find 5 channels in each niche and note what their top videos have in common', 'Pick one niche and write why in one sentence', 'Write 20 video titles for it']],
      ['yt2', 'Workshop Tools', 'Your AI toolchain, tested.', ['Pick a script tool (Claude, ChatGPT ...) and write one script with it', 'Pick a voice: your own mic or an AI voice. Record 30 seconds', 'Pick a visual tool (stock clips, AI images, screen capture) and make 3 shots', 'Pick an editor (CapCut, DaVinci ...) and cut a 30-second test']],
      ['yt3', 'First Fruits', 'Video 1, published. Done beats perfect.', ['Script a 3-5 minute video with a hook in the first 10 seconds', 'Record or generate the voice', 'Edit with captions and B-roll', 'Make a thumbnail with 3 words or fewer', 'Publish it']],
      ['yt4', 'Seven Loaves', 'Seven videos and a weekly rhythm.', ['Pick your upload day and put it in your calendar', 'Make a reusable template (intro, outro, caption style)', 'Publish videos 2 to 4', 'Publish videos 5 to 7', 'Write down which video took the least time and why']],
      ['yt5', 'Reading the Signs', 'Learn from YouTube Studio.', ['Look at click-through rate and average view duration for every video', 'Find the moment people leave in your best video', 'Remake one thumbnail and one title, then compare after a week', 'Write 3 rules for your next videos']],
      ['yt6', 'Shorts Harvest', 'Shorts that feed the long videos.', ['Cut 5 Shorts from your existing videos', 'Write a one-line hook for each', 'Publish all 5 over one week', 'Note which Short sent people to a long video']],
      ['yt7', 'The First Hundred', '100 subscribers and a real audience.', ['Reply to every comment for a month', 'Make one video answering a viewer question', 'Collaborate or comment usefully on 5 bigger channels in your niche', 'Reach 100 subscribers']],
      ['yt8', 'Faithful Steward', 'Monetization basics, the honest way.', ['Read YouTube’s Partner Program rules and write the requirements', 'Add one honest affiliate or tutoring link where it fits', 'Make a simple spreadsheet of time spent vs views', 'Plan the next 12 videos']]
    ] },
    { id: 'health', name: 'Health Rebuild', ico: 'shield', realm: 'B', topic: 'body', blurb: 'Sleep, food, strength and checkups: a body that serves you for decades.', rungs: [
      ['hl1', 'Know the Starting Line', 'Measure before you change.', ['Weigh in and measure your waist', 'Write your average bedtime and wake time for 7 days', 'Count push-ups, squats and plank seconds in one go', 'Take a front and side photo (only for you)']],
      ['hl2', 'Sabbath Sleep', 'Sleep as a foundation.', ['Pick a fixed wake time and keep it for 7 days', 'No screens 30 minutes before bed for 7 days', 'Make the room dark and cool', 'Write how you feel on day 7 vs day 1']],
      ['hl3', 'Daniel’s Plate', 'Eat simply and on purpose (Daniel 1:12).', ['Track everything you eat for 3 days, no judging', 'Add a vegetable to two meals a day for a week', 'Swap sugary drinks for water for a week', 'Cook 3 simple healthy meals yourself']],
      ['hl4', 'Steps of the Pilgrim', 'A walking habit.', ['Find your average daily steps', 'Add 2,000 steps a day for a week', 'Take one 45-minute walk without your phone', 'Hit your new step goal 5 days out of 7']],
      ['hl5', 'Strength Foundation', 'A simple strength plan in your balcony gym.', ['Write a 3-day plan: push, pull, legs', 'Do it for 2 weeks and log every set', 'Add weight or reps to every exercise once', 'Re-test push-ups, squats and plank']],
      ['hl6', 'Temple Checkup', 'Know your numbers (1 Corinthians 6:19).', ['Book a basic health check (blood pressure, blood test)', 'Write down your numbers and what they mean', 'Pick one number to improve and a plan for it', 'Book the next checkup date']],
      ['hl7', 'Ninety Days Faithful', 'Make it who you are.', ['Keep sleep, steps and strength going for 30 days', 'Repeat the starting-line measurements', 'Write what changed in your energy and mood', 'Pick the next 90-day goal']]
    ] },
    { id: 'guitar', name: 'Guitar Mastery', ico: 'music', realm: 'C', topic: 'music', blurb: 'From riffs to writing and recording your own songs.', rungs: [
      ['gt1', 'Tuned Strings', 'Clean basics.', ['Play every open chord cleanly with a metronome at 60 BPM', 'Change between G, C, D and Em in time for 2 minutes', 'Learn the notes on the low E and A strings', 'Record yourself and listen back once']],
      ['gt2', 'David’s Rhythm', 'Rhythm that grooves.', ['Learn 4 strumming patterns', 'Play a full song from start to end in time', 'Learn palm muting and play a muted rhythm', 'Play along with a drum track for 5 minutes']],
      ['gt3', 'The Pentatonic Path', 'Your first scale, everywhere.', ['Learn the 5 positions of the minor pentatonic', 'Play them all over the neck in one key', 'Learn bends, slides and hammer-ons', 'Improvise over a backing track for 3 minutes']],
      ['gt4', 'Know Your Fretboard', 'Theory that helps you play.', ['Learn the major scale and how chords come from it', 'Find any note on any string in 3 seconds', 'Play I-IV-V-vi in 3 keys', 'Work out one song by ear']],
      ['gt5', 'New Song', 'Write your own song.', ['Write a chord progression you love', 'Write a melody or riff over it', 'Write lyrics (a psalm, a story, a prayer)', 'Play the whole song for one person']],
      ['gt6', 'Psalm Recorded', 'Record it properly.', ['Record guitar to a click track', 'Add a second part (bass, lead or harmony)', 'Mix it so every part is clear', 'Share it (TikTok or with a friend)']]
    ] },
    { id: 'wood', name: 'Woodworking', ico: 'hammer', realm: 'C', topic: 'make', blurb: 'Joseph’s trade: from a straight cut to furniture you are proud of.', rungs: [
      ['wd1', 'Joseph’s Basics', 'Safe, square, straight.', ['Learn the safety rules for every tool you own and write them down', 'Make 5 straight cuts and check them with a square', 'Sharpen one chisel or plane blade', 'Build a simple box with butt joints']],
      ['wd2', 'Measure Twice', 'Plans and cut lists.', ['Draw a small project with every measurement', 'Write a cut list and a shopping list', 'Build it from your plan', 'Write what you would change']],
      ['wd3', 'Strong Joints', 'Joinery that holds.', ['Practise a dado or rabbet joint', 'Practise a half-lap joint', 'Try a mortise and tenon (or a dowel joint)', 'Build a small frame with your best joint']],
      ['wd4', 'Finished Well', 'Sanding and finishing.', ['Sand a board through the grits properly', 'Test 2 finishes on scrap', 'Finish a project with your favourite one', 'Photograph it in good light']],
      ['wd5', 'The Bench', 'Build the Bench you have been planning.', ['Final drawing with every dimension', 'Buy the wood and hardware', 'Cut and dry-fit everything', 'Glue up, finish, and sit on it']],
      ['wd6', 'Gift of the Hands', 'Make something for someone.', ['Pick a person and a useful gift', 'Design it for them', 'Build and finish it', 'Give it to them']]
    ] },
    { id: 'arduino', name: 'Arduino Inventor', ico: 'chip', realm: 'M', topic: 'elec', blurb: 'Gadgets that sense, think and move: from Blink to your own invention.', rungs: [
      ['ar1', 'Let There Be Blink', 'The basics, solid.', ['Blink an LED with your own timing pattern', 'Read a button and debounce it', 'Read a potentiometer and print values to Serial', 'Fade an LED with PWM']],
      ['ar2', 'Senses', 'Sensors.', ['Read a temperature sensor and print °C', 'Measure distance with an ultrasonic sensor', 'Read light with an LDR in a voltage divider', 'Show one reading on an LCD or OLED']],
      ['ar3', 'Motion', 'Motors and servos.', ['Sweep a servo', 'Drive a DC motor with a transistor or driver board', 'Control motor speed with a potentiometer', 'Build something that moves when a sensor says so']],
      ['ar4', 'Wireless Tongues', 'ESP32 and the internet.', ['Connect an ESP32 to WiFi', 'Serve a tiny web page that shows a sensor value', 'Control an LED from your phone', 'Log readings to a Google Sheet']],
      ['ar5', 'Classroom Wonder', 'A demo for your physics class.', ['Pick a physics idea to demo (pendulum, free fall, cooling)', 'Build the sensor rig', 'Graph the data and compare with the formula', 'Use it in a real lesson']],
      ['ar6', 'Your Invention', 'Solve a real problem.', ['Write the problem in one sentence', 'Sketch and prototype a solution', 'Put it in an enclosure', 'Use it for a week and improve one thing']]
    ] },
    { id: 'tutor', name: 'Tutoring Business', ico: 'coin', realm: 'T', topic: 'mkt', blurb: 'Turn your teaching gift into steady, honest income.', rungs: [
      ['tu1', 'The Offer', 'Know what you sell.', ['Write who you help, with what, and the result they get', 'Set a price after checking 5 other tutors', 'Write a one-paragraph promo', 'Make a simple sign-up form or contact link']],
      ['tu2', 'First Students', 'Real students.', ['Tell 10 people about your tutoring', 'Post your promo in 2 places parents or students see', 'Run one trial lesson', 'Get your first paying student']],
      ['tu3', 'Lesson System', 'Great lessons every time.', ['Make a lesson template (warm-up, teach, practise, check)', 'Build a bank of 30 practice problems with answers', 'Track each student’s progress in a sheet', 'Ask one student for feedback']],
      ['tu4', 'Word of Mouth', 'Testimonials and referrals.', ['Collect 3 testimonials', 'Offer a thank-you for referrals', 'Share one student success story (with permission)', 'Reach 5 regular students']],
      ['tu5', 'Scale Up', 'Groups or online.', ['Run one small group session', 'Record one short teaching video', 'Make one paid resource (worksheet pack or mini course)', 'Review income vs hours and set the next goal']]
    ] },
    { id: 'bible', name: 'Bible Deep Dive', ico: 'cross', realm: 'F', topic: 'theo', blurb: 'Study the Word like a scholar and a disciple.', rungs: [
      ['bi1', 'One Book, Slowly', 'Read a whole book well.', ['Pick one short book (James, Philippians, Jonah ...)', 'Read it all in one sitting', 'Read it again, a chapter a day, writing one line per chapter', 'Write the big idea in one sentence']],
      ['bi2', 'Inductive Study', 'Observe, interpret, apply.', ['Learn the observe-interpret-apply method', 'Do it on one passage with pen and paper', 'Check your interpretation with a study Bible or commentary', 'Write one specific way to apply it this week']],
      ['bi3', 'Word Study', 'The original languages.', ['Pick 3 key words in a passage', 'Look up the Hebrew or Greek with a free tool (Blue Letter Bible)', 'Write how each word deepens the meaning', 'Teach one word study to someone']],
      ['bi4', 'Hidden in the Heart', 'Memorize a passage (Psalm 119:11).', ['Pick a passage of 8-12 verses', 'Learn 2 verses a week', 'Say the whole passage from memory', 'Write it out from memory with no mistakes']],
      ['bi5', 'The Big Story', 'The whole Bible as one story.', ['Read a Bible overview (or watch BibleProject videos) for each section', 'Draw a timeline from Creation to Revelation', 'Mark where 10 books fit on it', 'Explain the gospel from the whole story in 5 minutes']],
      ['bi6', 'Teach It', 'Lead a study.', ['Prepare a 30-minute study on one passage', 'Write 5 discussion questions', 'Lead it with friends, family or a small group', 'Write what you learned from teaching it']]
    ] },
    { id: 'speak', name: 'Public Speaking', ico: 'bell', realm: 'K', topic: 'speak', blurb: 'Speak with clarity and courage, in class, on camera and on stage.', rungs: [
      ['sp1', 'Find Your Voice', 'Hear yourself.', ['Record a 2-minute talk about anything', 'Count your filler words', 'Re-record with half the fillers', 'Write 3 things you want to improve']],
      ['sp2', 'Structure', 'Talks people can follow.', ['Learn one structure (problem-solution, story-point-ask)', 'Write a 3-minute talk with it', 'Practise it 3 times out loud', 'Give it to one person and ask what they remember']],
      ['sp3', 'Stories', 'Stories that stick.', ['Write 3 short stories from your own life', 'Tell each one in under a minute', 'Use one in a lesson or conversation', 'Note how people reacted']],
      ['sp4', 'Body and Voice', 'Presence.', ['Practise pausing for 2 seconds instead of saying "um"', 'Record a talk on video and watch your hands and eyes', 'Practise varying speed and volume', 'Give a talk standing, no notes']],
      ['sp5', 'In Front of a Crowd', 'A real audience.', ['Find a chance to speak (church, school, club, Toastmasters)', 'Prepare and rehearse 5 times', 'Give the talk', 'Ask 2 people for honest feedback']]
    ] },
    { id: 'invest', name: 'Wise Investor', ico: 'coin', realm: 'T', topic: 'money', blurb: 'Learn before you invest: paper trading and study only until you are truly ready.', rungs: [
      ['iv1', 'Joseph’s Storehouse', 'Foundations first (Genesis 41).', ['Write your monthly income and expenses', 'Build or plan a 3-month emergency fund', 'List any debts and their interest rates', 'Write your money goals for 1, 5 and 20 years']],
      ['iv2', 'How Markets Work', 'The basics.', ['Learn what stocks, bonds and index funds are', 'Learn compound interest and work out 3 examples', 'Learn why buying at peaks hurts (and what dollar-cost averaging is)', 'Explain all of it to someone in 5 minutes']],
      ['iv3', 'Paper Portfolio', 'Practise with pretend money.', ['Open a paper-trading account or a spreadsheet portfolio', 'Write a simple rule for buying and selling before you start', 'Follow your rule for 4 weeks', 'Review: did you follow your rule?']],
      ['iv4', 'Read the Numbers', 'Company basics.', ['Learn revenue, profit, P/E and debt', 'Read one company’s annual report summary', 'Compare two companies in the same field', 'Write which one you would pick and why']],
      ['iv5', 'Patient Steward', 'A long-term plan.', ['Write an investing plan with rules you can keep in a crash', 'Keep paper trading for 3 months', 'Compare your results with a simple index fund', 'Decide with a wise person whether you are ready for real money']]
    ] },
    { id: 'cook', name: 'Kitchen Craft', ico: 'flame', realm: 'C', topic: 'kitchen', blurb: 'Cook real food for yourself and the people you love.', rungs: [
      ['ck1', 'Knife and Fire', 'Basics.', ['Learn to hold a knife and dice an onion', 'Cook rice perfectly 3 times', 'Fry an egg 3 ways', 'Make one simple stir-fry']],
      ['ck2', 'Five Meals', 'A small repertoire.', ['Pick 5 healthy meals you like', 'Cook each one twice', 'Write the recipe in your own words', 'Cook one without looking']],
      ['ck3', 'Flavour', 'Salt, acid, fat, heat.', ['Learn how salt, acid, fat and heat change food', 'Fix a bland dish using them', 'Make one sauce from scratch', 'Taste and adjust every dish for a week']],
      ['ck4', 'Meal Prep', 'Save time and money.', ['Plan a week of meals', 'Shop with a list and a budget', 'Prep 3 days of meals in one session', 'Write how much you saved vs eating out']],
      ['ck5', 'The Feast', 'Cook for others (Luke 14:13).', ['Plan a 3-dish meal', 'Cook it for family or friends', 'Invite someone who needs a good meal', 'Write what you would change next time']]
    ] }
  ];

  // teach-back: ways to teach one Profound answer each week
  var teach = ['Explain it out loud to your phone camera in 2 minutes. Watch it back once.', 'Explain it to a family member or friend over a meal.', 'Teach it at the start of a class as a "thinking question" for your students.', 'Explain it to the wall, standing up, like a sermon. No notes.', 'Draw it on paper as you explain it, like a whiteboard lesson.', 'Explain it in Thai, then in English.'];

  return { TOPICS: TOPICS, calc: calc, quiz: quiz, deep: deep, ladder: ladder, tracks: tracks, teach: teach, fmt: f };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = WQ_STUDY;
