/* Every place in spaces.js: does the sum come out, at the level it asks for, and the same every time? */
const assert = require('node:assert/strict'), S = require('../site/spaces.js');
globalThis.window = globalThis; const { FOES } = require('../site/foes.js');
for (const f of FOES) assert(S.all[f.id], f.id + ' has no place of its own');
for (const id of Object.keys(S.all)) for (const end of ['near', 'far']) for (const sr of [44100, 48000]) {
  const [l, r] = S.build(id, end, sr), again = S.build(id, end, sr); let top = 0, e = 0;
  for (let i = 0; i < l.length; i++) { assert(Number.isFinite(l[i]) && Number.isFinite(r[i]), id); assert(l[i] === again[0][i]); top = Math.max(top, Math.abs(l[i]), Math.abs(r[i])); e += l[i] ** 2 + r[i] ** 2; }
  assert(l.length <= 6 * sr + 1); assert(top < .6, id + ' ' + end + ' peaks at ' + top);
  if (S.all[id].dead) assert.equal(e, 0); else assert(e > .02 && e < 12, id + ' ' + end + ' energy ' + e);
  assert(Math.abs(l[0]) < 1e-3 && Math.abs(l[l.length - 1]) < 1e-3, id + ' clicks');
}
// How much a steady rumble or hum gains, in third octaves. Too much, and the rolling ball sets the place booming.
function gain(x, sr, hz) {
  const w = 2 * Math.PI * hz / sr, al = Math.sin(w) / (2 * 4.3), a0 = 1 + al; let x1 = 0, x2 = 0, y1 = 0, y2 = 0, e = 0;
  for (let i = 0; i < x.length + sr / 10; i++) { const v = x[i] || 0, y = (al * (v - x2) + 2 * Math.cos(w) * y1 - (1 - al) * y2) / a0; x2 = x1; x1 = v; y2 = y1; y1 = y; e += y * y; }
  return 10 * Math.log10(e * sr / (Math.PI * hz / 4.3) + 1e-9);                    // against the width of the band
}
for (const id of Object.keys(S.all)) for (const end of ['near', 'far']) {
  const [l] = S.build(id, end, 48000); let worst = -99, at = 0; for (let hz = 63; hz < 9000; hz *= 1.26) { const g = gain(l, 48000, hz); if (g > worst) { worst = g; at = hz; } }
  if (process.argv[2] === 'show') console.log(id, end, worst.toFixed(1), 'dB at', at.toFixed(0), 'Hz'); assert(worst < 11, id + ' ' + end + ' booms by ' + worst.toFixed(1) + ' dB at ' + at.toFixed(0) + ' Hz');
}
console.log('spaces: ' + Object.keys(S.all).length + ' places, all in range');
