const P = require('/root/.claude/skills/codixel/core/pixel.js');
const W = +process.argv[2] || 320;
const out = [];
for (const k of ['day', 'dawn', 'dusk', 'night', 'map']) {
  const src = P.load('/tmp/cx/src/' + k + '.png');
  const q0 = P.quantize(src, 40, { dither: false });
  const small = P.resize(q0.buf, W, { mode: true });
  const q = P.quantize(small, 40, { palette: q0.palette, dither: false });
  const c = P.cleanup(q.buf, { tol: 20 });
  P.save(c, '/tmp/cx/' + k + '_' + W + '.png');
  out.push({ buf: c, label: k.toUpperCase(), scale: 2 });
}
P.save(P.sheet(out, { cols: 1 }), '/tmp/cx/sheet_' + W + '.png');
console.log('ok');
