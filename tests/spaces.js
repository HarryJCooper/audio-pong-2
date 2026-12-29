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
// The top of an echo has to die first. Air alone stops 8 kHz ringing much past 1.7 seconds, however big and hard the place is.
function top(x, sr, hz = 8000) {
  const w = 2 * Math.PI * hz / sr, al = Math.sin(w) / 2.8, a0 = 1 + al, y = Float64Array.from(x); let e = 0, n = y.length;
  for (let k = 0; k < 4; k++) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const v = y[i], z = (al * (v - x2) + 2 * Math.cos(w) * y1 - (1 - al) * y2) / a0; x2 = x1; x1 = v; y2 = y1; y1 = z; y[i] = z; } }
  const left = new Float64Array(n + 1); for (let i = n - 1; i >= 0; i--) left[i] = left[i + 1] + y[i] ** 2;
  const at = d => { let i = 0; while (i < n && left[i] > left[0] * 10 ** (-d / 10)) i++; return i / sr; }; return 3 * (at(25) - at(5));
}
for (const id of Object.keys(S.all)) for (const end of ['near', 'far']) if (!S.all[id].dead) {
  const long = top(S.build(id, end, 48000)[0], 48000); if (process.argv[2] === 'show') console.log(id, end, '8 kHz rings', long.toFixed(2), 's');
  assert(long < 1.9, id + ' ' + end + ' rings for ' + long.toFixed(2) + ' s at 8 kHz, longer than air allows');
}
// The same again for the shared engine's rooms, with our oddities added. This is what most people hear.
globalThis.location = { href: 'http://localhost/', search: '' }; globalThis.document = { currentScript: null };
globalThis.PB3D = {}; require('../site/pb3d/world.js'); require('../site/arena.js');
const fake = { sampleRate: 48000, createBuffer: (n, len) => { const d = [...Array(n)].map(() => new Float32Array(len)); return { length: len, getChannelData: i => d[i] }; } };
const space = new PBSpace.Space({ rooms: PB.arenas.rooms() }, 1), rings = {};
for (const r of space.rooms) {
  if (r.id === 'plain' || r.dead) continue; const b = PBWorld.ring(fake, r), [l, q] = S.build(r.id, 'near', 48000, r.open === true ? null : [b.getChannelData(0), b.getChannelData(1)]);
  let peak = 0; for (let i = 0; i < l.length; i++) { assert(Number.isFinite(l[i]) && Number.isFinite(q[i]), r.id); peak = Math.max(peak, Math.abs(l[i]), Math.abs(q[i])); }
  let worst = -99, at = 0; for (let hz = 63; hz < 9000; hz *= 1.26) { const g = gain(l, 48000, hz); if (g > worst) { worst = g; at = hz; } }
  const long = top(l, 48000); if (process.argv[2] === 'show') console.log('engine', r.id, 'peak', peak.toFixed(2), 'booms', worst.toFixed(1), 'at', at.toFixed(0), '8 kHz rings', long.toFixed(2), 's');
  assert(peak < .6, r.id + ' peaks in the engine at ' + peak); assert(worst < 11, r.id + ' booms in the engine by ' + worst.toFixed(1)); assert(long < 1.9, r.id + ' rings in the engine for ' + long.toFixed(2) + ' s at 8 kHz');
  assert(Math.abs(l[0]) < 1e-3 && Math.abs(l[l.length - 1]) < 1e-3, r.id + ' clicks in the engine');
  // The engine decides how loud a room is. What we add may only be a trace: Harry found the heavier rooms too much.
  const sum = (x, y) => { let e = 0; for (let i = 0; i < x.length; i++) e += x[i] ** 2 + y[i] ** 2; return 10 * Math.log10(e); }, more = sum(l, q) - sum(b.getChannelData(0), b.getChannelData(1));
  if (process.argv[2] === 'show') console.log('engine', r.id, 'louder than the plain room by', more.toFixed(1), 'dB');
  assert(more < 5.5, r.id + ' is ' + more.toFixed(1) + ' dB louder than the engine makes it');
}
console.log('spaces: ' + Object.keys(S.all).length + ' places, all in range');
