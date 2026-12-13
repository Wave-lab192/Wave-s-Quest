const P = require('/root/.claude/skills/codixel/core/pixel.js');
const EXT = 56, W = 320;
const ZEN = { day: [58, 118, 196], dawn: [96, 92, 150], dusk: [60, 48, 104], night: [8, 14, 34] };
const hex = c => c.map(v => Math.max(0, Math.min(255, Math.round(v))));
const rgb = c => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
const sheet = [];
for (const k of ['day', 'dawn', 'dusk', 'night']) {
  const art = P.load('/tmp/cx/' + k + '_320.png'), H = art.h;
  const out = new P.Buf(W, H + EXT);
  // seam colour per column: average of rows 0..5, blurred sideways
  const seam = [];
  for (let x = 0; x < W; x++) { let s = [0, 0, 0], n = 0; for (let y = 0; y < 6; y++) { const c = art.get(x, y); if (c >>> 24) { const r = rgb(c); s = s.map((v, i) => v + r[i]); n++; } } seam.push(n ? s.map(v => v / n) : ZEN[k]); }
  const blur = seam.map((_, x) => { let s = [0, 0, 0], n = 0; for (let d = -24; d <= 24; d++) { const c = seam[Math.max(0, Math.min(W - 1, x + d))]; s = s.map((v, i) => v + c[i]); n++; } return s.map(v => v / n); });
  const N = 5;
  for (let y = 0; y < EXT; y++) for (let x = 0; x < W; x++) {
    const v = y / (EXT - 1), step = P.band(v, N, x, y, 2);
    const t = step / (N - 1), z = ZEN[k], s = blur[x];
    out.pset(x, y, hex(z.map((zz, i) => zz + (s[i] - zz) * t)));
  }
  if (k === 'night') { const r = P.rng(7); for (let i = 0; i < 70; i++) { const x = Math.floor(r() * W), y = Math.floor(r() * (EXT - 4)); out.pset(x, y, r() < 0.2 ? [255,255,255] : [159,176,216]); } }
  out.sprite ? 0 : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = art.get(x, y); if (c) out.pset(x, y + EXT, c); }
  // pillar: find the column span of cloud/fire in the top art rows (bright pixels in the middle third)
  const lum = c => { const r = rgb(c); return 0.3 * r[0] + 0.59 * r[1] + 0.11 * r[2]; };
  let xs = [];
  for (let x = 130; x < 190; x++) { const c = art.get(x, 1); if (!c) continue; const r = rgb(c), L = lum(c); if (k === 'night' ? (r[0] > 150 && r[0] > r[2] + 60) : (L > (k === 'dusk' ? 120 : 175) && Math.abs(r[0] - r[2]) < 70)) xs.push(x); }
  if (xs.length) {
    const x0 = Math.min(...xs), x1 = Math.max(...xs), cx = (x0 + x1) / 2, hw = (x1 - x0) / 2 + 1;
    console.log(k, 'pillar', x0, x1);
    const FADE = k === 'night' ? 30 : k === 'dusk' ? 26 : 40, B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
    for (let up = 1; up <= FADE; up++) {
      const y = EXT - up, keep = Math.pow(1 - up / FADE, 0.9), src = Math.min(art.h - 1, (up - 1) % 30), taper = 1 - 0.45 * up / FADE;
      for (let x = Math.floor(cx - hw - 6); x <= Math.ceil(cx + hw + 6); x++) {
        const sx = Math.round(cx + (x - cx) / taper); const c = art.get(sx, src); if (!(c >>> 24)) continue;
        const r = rgb(c), L = lum(c), isP = k === 'night' ? (r[0] > 140 && r[0] > r[2] + 50) : (L > (k === 'dusk' ? 110 : 150) && Math.abs(r[0] - r[2]) < (k === 'dusk' ? 45 : 80));
        if (!isP) continue; if (B[y & 3][x & 3] / 16 >= keep) continue; out.pset(x, y, c);
      }
    }
  }
  P.save(out, '/tmp/cx/camp_' + k + '.png');
  sheet.push({ buf: out, label: k.toUpperCase(), scale: 2 });
}
P.save(P.sheet(sheet, { cols: 2 }), '/tmp/cx/camp_sheet.png'); console.log('ok');
