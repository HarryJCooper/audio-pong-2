/* Audio Pong 2: what each place does to a sound.

   Every arena is described as a room: its size, what it is made of, and where you and your opponent
   stand in it. From that we work out what comes back to your two ears after a sound, once for a sound
   at your end and once for a sound at theirs, and the sound engine runs everything through the result.
   Then everything is pushed past real life, so that no two places can be mistaken for each other.

   Nothing in this file touches the direct sound. That always reaches you first, dry and from the right
   direction, so the ball is as easy to follow in a cathedral as in a cupboard. */
'use strict';
{
const PB = globalThis.PB || (globalThis.PB = {});
const AIR = 343, BANDS = [125, 250, 500, 1000, 2000, 4000, 8000], TAU = Math.PI * 2;
// How much of each band a surface soaks up, from 0 to 1.
const SOAK = {
  stone:    [.01, .01, .015, .02, .02, .03, .04],
  marble:   [.01, .01, .01, .01, .02, .02, .03],
  brick:    [.02, .02, .03, .04, .05, .06, .08],
  concrete: [.01, .01, .02, .02, .02, .03, .04],
  tile:     [.01, .01, .01, .02, .02, .02, .03],
  steel:    [.12, .08, .05, .04, .04, .05, .06],
  boards:   [.25, .18, .12, .10, .10, .10, .12],
  plaster:  [.20, .14, .08, .06, .06, .06, .07],
  carpet:   [.05, .10, .25, .40, .55, .65, .70],
  hay:      [.30, .45, .60, .75, .85, .90, .90],
  bedding:  [.25, .35, .50, .65, .70, .75, .75],
  machines: [.20, .15, .14, .12, .12, .14, .18],
  rubber:   [.03, .03, .04, .05, .10, .25, .45],
  wedges:   [.97, .99, .99, .99, .99, .99, .99],
  open:     [1, 1, 1, 1, 1, 1, 1]
};
/* size: width, height, length in metres. you: how far you stand from the end wall behind you.
   gap: metres to the opponent. full: square metres of extra soft things. secs: how long each band rings,
   where we push it past what the walls would do. near, far: how loudly the place answers a sound at each end, in dB against the sound itself.
   talk: how much less of it speech gets, where the words would drown.
   engine: what changes in the shared engine. up is how much louder the place rings there, in dB.
   dip: how far the background falls while the ball is in play, .78 if it isn't given.
   clear: how much of its echo the ball keeps there. dull: how much of the top is left, for small hard places. bed: where the place's recording comes from, right, up and behind, and crowd: where the people are.
   sounds: things that are always there, each with where it is from your ears (right, up, behind), how loud, and its pitch.
   The rest are the odd things that a few of the places do, each with its level against the plain room. */
const SPACES = {
  far: { name: 'a timber barn full of hay, with its big doors open on to a valley',
    size: [11, 6.5, 19], you: 5, gap: 7, side: 'boards', roof: 'boards', floor: 'hay', back: 'hay', front: 'open', full: 45,
    near: -8.5, far: -7.5, ring: [[142, .22, 0], [205, .16, -3]], slaps: [-3, [.55, 0, -.5, 1800], [.86, -6, .6, 1100]], engine: { slaps: [-5, [.55, 0, -.5, 1500], [.86, -9, .6, 900]], bed: [[-4.5, .2, -8], [4.6, -.6, 2.5]], crowd: [2.5, .4, 4], up: -2, sounds: [['wind', -3.6, 1.8, -5, .8, 262], ['wind', 4.4, 2.2, 1.5, .5, 349]] } },
  mau: { name: 'a tiny tiled café where every shelf is stacked with cups',
    size: [5, 2.5, 7.5], you: 2, gap: 4, side: 'tile', roof: 'plaster', floor: 'tile', back: 'tile', front: 'tile', full: 12, secs: [.5, .7, .9, 1.05, 1, .8, .5],
    near: -5, far: -3, talk: -4, cups: -5, engine: { bed: [[2.1, -.2, -1.4], [-2, -.5, 1.1]], crowd: [-1, .2, 1.6], up: 3, clear: .2, cups: -11, dull: .4, secs: [.35, .45, .58, .72, .66, .45, .26] } },
  sla: { name: 'a low arcade of pinball machines, with their springs twanging',
    size: [10, 2.6, 16], you: 5, gap: 6, side: 'machines', roof: 'plaster', floor: 'carpet', back: 'machines', front: 'machines', full: 60, secs: [.32, .3, .26, .22, .18, .15, .12],
    near: -9, far: -8, springs: 4, talk: -2, engine: { dip: .5, bed: [[-4.4, -.3, -3], [4.4, -.3, 2]], crowd: [0, .2, 3], up: 3 } },
  don: { name: 'a corrugated steel garage that rattles between its walls',
    size: [6.2, 4, 12], you: 3.5, gap: 6, side: 'steel', roof: 'steel', floor: 'concrete', back: 'steel', front: 'steel', full: 14, secs: [1.4, 1.7, 2, 2, 1.7, 1.2, .7],
    near: -3.5, far: -1, talk: -4, flutter: [0, 6.2, .7], ring: [[331, 1.2, -1], [517, 1, -2], [874, .8, -3]], engine: { clear: .28, bed: [[-2.7, -.5, 1.5], [2.7, 0, -3.5]], crowd: [0, .2, 2.8], flutter: [-6, 6.2, .7] } },
  meg: { name: 'a brick sewer pipe that goes on for ever',
    size: [3, 3, 120], you: 40, gap: 7, side: 'brick', roof: 'brick', floor: 'concrete', back: 'open', front: 'open', full: 3, secs: [4.2, 3.9, 3.4, 2.9, 2.2, 1.3, .7],
    near: -10.5, far: -7.5, talk: -10, zing: [4, 38, 3], ring: [[57, 2.4, 0], [115, 2.1, 0], [171, 1.8, -2]], engine: { dip: .5, sounds: [['stream', .6, -1.4, -2.2, 1.3], ['drip', -.9, -1.2, -4, 1.1, 0, 1]], bed: [[-1.2, 1.1, -7], [1.1, -1.4, 4]], crowd: [0, .4, 9] } },
  sis: { name: 'a stone cathedral with a lantern tower',
    size: [24, 26, 62], you: 16, gap: 8, side: 'stone', roof: 'stone', floor: 'stone', back: 'stone', front: 'stone', full: 30, secs: [10, 9.5, 8.6, 7.2, 4.6, 2.3, 1],
    near: -8, far: -8, talk: -10, late: .03, swell: 5, engine: { clear: .6, sounds: [['organ', 5, 3, -13, 7, 146.8]], dip: .2, talk: -17, bed: [[-9, 0, -12], [8, 0, 8]], crowd: [0, 1, 9], up: 1 } },
  off: { name: 'a wet road between two blast walls, with nothing overhead',
    size: [30, 40, 90], you: 40, gap: 8, side: 'open', roof: 'open', floor: 'concrete', back: 'open', front: 'open', full: 0, secs: [.25, .25, .25, .2, .2, .15, .1],
    near: -8, far: -8, talk: -10, slaps: [12, [.235, 0, -.6, 6000], [.41, -2, .6, 4800], [.7, -6, -.7, 3600]], engine: { street: 9, sounds: [['rain', 5.5, -.4, -4.5, 1.75, 'metal'], ['rain', -4, -1.5, -1.5, .87, 'concrete'], ['rain', 1.5, -1.5, 3, .64, 'concrete']], bed: [[-3, 1.6, 1], [12, -1, -5]], crowd: [2, .3, 6] } },
  dir: { name: 'a boardroom so padded that nothing comes back at all',
    size: [9, 3, 14], you: 4, gap: 6, side: 'wedges', roof: 'wedges', floor: 'wedges', back: 'wedges', front: 'wedges', full: 60, dead: 1, near: 0, far: 0, engine: { dip: .5, sounds: [['strip', -1.2, 1.3, -1.6, .5]], bed: [[-4, -.6, -2.5], [3.8, -.6, 2]], crowd: [0, .1, 3] } },
  mum: { name: 'a little bedroom, with everybody else on the other side of the door',
    size: [2.7, 2.3, 3.6], you: 1.1, gap: 2, side: 'plaster', roof: 'plaster', floor: 'carpet', back: 'bedding', front: 'boards', full: 6, secs: [.5, .5, .42, .3, .18, .12, .08],
    near: -9, far: -9, talk: -5, ring: [[127, .5, 0], [191, .45, 2], [254, .4, 2], [318, .3, 1]], door: 420, engine: { dip: .5, sounds: [['fan', .9, .1, .7, .75]], bed: [[-1.1, .1, .6]], crowd: [1.1, 0, -2.2], up: 18, clear: .15, talk: -9, secs: [1.05, .95, .68, .47, .26, .15, .09] } },
  emp: { name: 'a marble throne room, so long that everything you do comes back and bows',
    size: [34, 22, 76], you: 10, gap: 9, side: 'marble', roof: 'marble', floor: 'marble', back: 'marble', front: 'marble', full: 260, secs: [4.6, 5, 5.2, 5, 3.8, 2.3, 1.1],
    near: -5, far: -2.5, talk: -12, slaps: [3, [.38, 0, 0, 5500], [.76, -5, 0, 2500], [1.14, -10, 0, 1400], [1.52, -15, 0, 900]], stairs: [-1, .2], engine: { dip: .5, talk: -17, bed: [[13, -.8, -4], [-12, 0, 4]], crowd: [0, 1, 7], up: -3, clear: .25, slaps: [1, [.38, 0, 0, 2000], [.76, -5, 0, 1000], [1.14, -10, 0, 600], [1.52, -15, 0, 450]], stairs: [-9, .2] } },
  cln: { name: 'the inside of a giant rubber ball',
    size: [9, 9, 9], you: 2.5, gap: 5, side: 'rubber', roof: 'rubber', floor: 'rubber', back: 'rubber', front: 'rubber', full: 0, secs: [1.3, 1.2, .95, .65, .42, .26, .13],
    near: -9, far: -6, talk: -7, whirl: [1, 9, .6], ring: [[88, 1, 2], [133, .9, 2], [177, .8, 2], [262, .6, 0]], engine: { dip: .5, sounds: [['pump', 1.5, .6, 2, 1.4]], bed: [[-4, 1.5, 1], [4, .5, -2]], crowd: [0, 1.5, 2], up: 5, clear: .15, talk: -15, secs: [2.5, 2.3, 1.9, 1.44, .75, .36, .15], whirl: [2, 9, .66] } },
  wal: { name: 'a bare concrete squash court',
    size: [6.4, 5.8, 9.8], you: 3, gap: 5, side: 'concrete', roof: 'concrete', floor: 'boards', back: 'concrete', front: 'concrete', full: 40, secs: [1.2, 1.2, 1.2, 1.15, 1, .8, .5], near: -4, far: -3, flutter: [-5, 9.8, .65], engine: { dip: .5 } },
  end: { name: 'an underpass, with the traffic going over',
    size: [5, 3.2, 40], you: 14, gap: 7, side: 'concrete', roof: 'concrete', floor: 'concrete', back: 'open', front: 'open', full: 12, secs: [5, 4.8, 4.2, 3.2, 2.2, 1.3, .7],
    near: -4, far: -2, ring: [[54, 3, 0], [107, 2.4, 0]] },
  vent: { name: 'a thin metal air duct',
    size: [.9, .7, 30], you: 9, gap: 6, side: 'steel', roof: 'steel', floor: 'steel', back: 'open', front: 'open', full: .6, secs: [1.6, 1.6, 1.4, 1.2, 1, .8, .5],
    near: -5, far: -3, zing: [-2, 21, .8], ring: [[190, .8, 2], [245, .7, 1], [381, .5, 0]] },
  sch: { name: 'a school gym',
    size: [9, 4.5, 14], you: 4, gap: 7, side: 'plaster', roof: 'plaster', floor: 'boards', back: 'boards', front: 'boards', full: 45, secs: [.8, .95, 1.05, 1.05, .95, .75, .45], near: -9, far: -7 }
};
const dB = v => Math.pow(10, v / 20);
const seconds = s => {                                   // how long each band takes to die away by 60 dB
  if (s.secs) return s.secs;
  const [w, h, d] = s.size, V = w * h * d, S = 2 * (w * h + w * d + h * d);
  return BANDS.map((_, b) => {
    const A = 2 * h * d * SOAK[s.side][b] + w * d * (SOAK[s.roof][b] + SOAK[s.floor][b]) + w * h * (SOAK[s.back][b] + SOAK[s.front][b]) + s.full * .8;
    const mean = Math.min(.985, A / S), air = [.0001, .0003, .0006, .001, .002, .006, .02][b];
    return .161 * V / (-S * Math.log(1 - mean) + 4 * air * V);
  });
};
// A plain head: the far ear hears a side sound later, and duller.
const SHADE = [.4, .8, 2, 4, 6.5, 9, 12];
function ears(x, y, z) {
  const r = Math.hypot(x, y, z) || .01, side = x / r, a = Math.asin(Math.max(-1, Math.min(1, side)));
  const late = .0875 / AIR * (a + Math.sin(a)), behind = z > 0 ? z / r : 0;
  return { late, side, behind };
}
// Four gentle filters in a row keep one band of a signal. With fewer, the long middle leaks into the highs and rings there too.
function band(x, from, to, hz, sr) {
  const w = TAU * Math.min(hz, sr * .45) / sr, al = Math.sin(w) / (2 * .95), a0 = 1 + al, b0 = al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0;
  for (let twice = 0; twice < 2; twice++) for (let i = from, x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0; i < to; i++) {
    const v = x[i], y = b0 * (v - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = v;
    const z = b0 * (y - y2) - a1 * z1 - a2 * z2; y2 = y1; y1 = y; z2 = z1; z1 = z; x[i] = z;
  }
}
/* In the shared engine a sound falls away with distance as it does in life while the room stays as loud, so the far end is
   already the more echoing one. This sets the room under both ends. */
const LATE = -9;
/* What comes back from one short click, at both ears. where: 'near' (your end) or 'far' (theirs).
   Level 1 is as loud as the click itself. room: the plain room as the shared engine works it out, left and right. Then only the
   place's own oddities are added to it here. */
function build(id, where, sr, room) {
  const s = room === undefined ? SPACES[id] : { ...SPACES[id], ...SPACES[id].engine }, T = seconds(s), far = where === 'far', [w, h, d] = s.size, out = dB(room !== undefined ? (s.near + s.far) / 2 + LATE + (s.up || 0) : far ? s.far : s.near);
  const me = [w * .47, Math.min(1.6, h * .5), d - s.you], src = far ? [me[0], me[1], Math.max(.3, me[2] - s.gap)] : [me[0], me[1] - .1, me[2] - .75];
  const r0 = Math.hypot(src[0] - me[0], src[1] - me[1], src[2] - me[2]);
  const longest = Math.min(6, Math.max(.12, room ? room[0].length / sr : 0, ...(room ? [] : T.map(t => t * .95)), ...(s.slaps || []).slice(1).map(e => e[0] + .3), s.zing ? 1.5 : 0, s.springs ? .4 : 0));
  const N = Math.ceil(longest * sr), L = new Float32Array(N), R = new Float32Array(N), start = Math.round(.0012 * sr);
  let seed = 2166136261; for (const ch of id + where) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0;
  const rnd = () => { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return seed / 4294967296; };
  const put = (B, t, v) => { const p = t * sr, i = Math.floor(p), f = p - i; if (i >= 0 && i < B.length - 1) { B[i] += v * (1 - f); B[i + 1] += v * f; } };
  // ---- first echoes: every wall is a mirror with another you behind it
  const V = w * h * d, S = 2 * (w * h + w * d + h * d), mix = Math.min(.09, Math.max(.012, .0022 * Math.sqrt(V))) + (s.late || 0);
  const reach = r0 + AIR * Math.min(.1, mix * 1.6), echoes = [];
  if (!s.dead && !room) {
    const nx = Math.min(9, Math.ceil(reach / (2 * w)) + 1), ny = Math.min(9, Math.ceil(reach / (2 * h)) + 1), nz = Math.min(5, Math.ceil(reach / (2 * d)) + 1);
    for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) for (let k = -nz; k <= nz; k++) for (let q = 0; q < 8; q++) {
      const a = q & 1, b = q >> 1 & 1, c = q >> 2, x = (a ? -src[0] : src[0]) + 2 * i * w - me[0], y = (b ? -src[1] : src[1]) + 2 * j * h - me[1], z = (c ? -src[2] : src[2]) + 2 * k * d - me[2];
      if (!i && !j && !k && !q) continue; const r = Math.hypot(x, y, z); if (r > reach) continue;
      echoes.push({ x, y, z, r, n: [Math.abs(i - a) + Math.abs(i), Math.abs(j - b), Math.abs(j), Math.abs(k - c), Math.abs(k)] });
    }
    echoes.sort((a, b) => a.r - b.r); if (echoes.length > 900) echoes.length = 900;
  }
  const root = k => SOAK[k].map(a => Math.sqrt(Math.max(0, 1 - a))), side = root(s.side), floor = root(s.floor), roof = root(s.roof), front = root(s.front), back = root(s.back);
  // The bass outlasts the rest, but may not drown it: no band gets much more than the middle one.
  const rise = T.map(() => 16 * Math.PI * Math.max(r0, 2.5) ** 2 * Math.exp(-.161 * V / (S * T[3])) / (S * (1 - Math.exp(-.161 * V / (S * T[3])))));
  if (room) { L.set(room[0].subarray(0, N)); R.set(room[1].subarray(0, N)); }
  else for (let b = 0; b < 7; b++) {
    const end = Math.min(N, Math.ceil(Math.max(mix * 2 + .05, T[b] * 1.05) * sr)), l = new Float32Array(end), r = new Float32Array(end);
    for (const e of echoes) {
      const g = r0 / e.r * side[b] ** e.n[0] * floor[b] ** e.n[1] * roof[b] ** e.n[2] * front[b] ** e.n[3] * back[b] ** e.n[4]; if (g < .0008) continue;
      const q = ears(e.x, e.y, e.z), t = (e.r - r0) / AIR, soft = dB(-3 * q.behind * b / 6), fl = dB(-SHADE[b] * Math.max(0, q.side)), fr = dB(-SHADE[b] * Math.max(0, -q.side));
      put(l, t + Math.max(0, q.late) + .0012, g * soft * fl); put(r, t + Math.max(0, -q.late) + .0012, g * soft * fr);
    }
    if (!s.dead) {                                       // then the room itself, once the echoes are too many to count
      const alpha = 1 - Math.exp(-.161 * V / (S * T[b])), energy = Math.min(rise[b] * 1.6, 16 * Math.PI * Math.max(r0, 2.5) ** 2 * (1 - alpha) / (S * alpha)), k = 6.91 / (T[b] * sr);
      const from = Math.floor(mix * .55 * sr), full = Math.floor(mix * 1.25 * sr), amp = Math.sqrt(energy * 2 * k * 3), same = b < 2 ? .75 : b === 2 ? .35 : 0, u = Math.sqrt(1 - same * same);
      for (let i = from; i < end; i++) { const c = rnd() * 2 - 1, v = rnd() * 2 - 1, g = amp * Math.exp(-k * i) * Math.min(1, (i - from) / (full - from)); l[i] += c * g; r[i] += (c * same + v * u) * g; }
    }
    band(l, 0, end, BANDS[b], sr); band(r, 0, end, BANDS[b], sr);
    for (let i = 0; i < end; i++) { L[i] += l[i]; R[i] += r[i]; }
  }
  // Set the plain room to one level, so that the odd things can be weighed against it.
  const power = (l, r) => { let e = 0, p = 0, q = 0; for (let i = 1; i < N; i++) { p = l[i] - l[i - 1] * .97; q = r[i] - r[i - 1] * .97; e += (l[i] * l[i] + r[i] * r[i]) * .12 + p * p + q * q; } return e; };
  const level = (l, r, want) => { const e = power(l, r), g = e > 0 ? want / Math.sqrt(e) : 0; for (let i = 0; i < N; i++) { l[i] *= g; r[i] *= g; } };
  level(L, R, 1);
  let A = L, B = R;
  // A row of echoes adds up to a drone at the bottom. Take that out.
  const clean = x => { const k = Math.exp(-TAU * 260 / sr); for (let n = 0; n < 2; n++) for (let i = 0, p = 0, y = 0; i < N; i++) { const v = x[i]; y = k * (y + v - p); p = v; x[i] = y; } };
  const odd = (amount, make) => { A = new Float32Array(N); B = new Float32Array(N); make(); clean(A); clean(B); level(A, B, dB(amount)); for (let i = 0; i < N; i++) { L[i] += A[i]; R[i] += B[i]; } };
  // A dulled click, from one side, smeared by a rough wall.
  const slap = (at, g, pan, hz, rough = 90) => {
    const n = Math.ceil(.03 * sr), a = Math.exp(-TAU * hz / sr), gl = g * dB(-9 * Math.max(0, pan)), gr = g * dB(-9 * Math.max(0, -pan)), i0 = Math.round(at * sr), lag = Math.round(.0007 * pan * sr); let y = 0, u = 0;
    for (let i = 0; i < n; i++) { u = u * a + (1 - a) * (i ? (rnd() * 2 - 1) * .32 * Math.exp(-i * rough * 1.4 / sr) : 1); y = y * a + (1 - a) * u; const p = i0 + i; if (p + 60 < N) { A[p + Math.max(0, lag)] += y * gl; B[p + Math.max(0, -lag)] += y * gr; } }
  };
  const tone = (hz, secs, g, at = .002, pan = 0) => {
    const i0 = Math.round(at * sr), k = 6.91 / (secs * sr), wv = TAU * hz / sr, p = rnd() * TAU, n = Math.min(N - i0, Math.ceil(secs * 1.1 * sr));
    for (let i = 0; i < n; i++) { const e = g * Math.exp(-k * i) * Math.min(1, i / (sr * .002)); A[i0 + i] += Math.sin(wv * i + p) * e * (1 - Math.max(0, pan) * .8); B[i0 + i] += Math.sin(wv * i + p + .5) * e * (1 + Math.min(0, pan) * .8); }
  };
  if (s.slaps) odd(s.slaps[0], () => { for (const [at, g, pan, hz] of s.slaps.slice(1)) slap(at, dB(g), pan, hz); });
  if (s.flutter) odd(s.flutter[0], () => {                // two hard walls facing: brrrr
    const [, gap, keep] = s.flutter, step = gap / AIR;
    for (let k = 1, g = 1; k * step < longest && g > .01; k++, g *= keep) slap(k * step, g, k % 2 ? .9 : -.9, 5200 - Math.min(3400, k * 90), 500);
  });
  if (s.springs !== undefined) odd(s.springs, () => {     // each trip along a spring spreads out into a boing
    for (const [T0, pan, top] of [[.025, -.7, 3900], [.034, .7, 3300]]) for (let k = 1; k <= 5; k++) {
      const t0 = T0 * k; let ph = 0;
      for (let i = Math.ceil(t0 * sr) + 1; i < N; i++) {
        const u = t0 * sr / i, f = top * Math.sqrt(1 - u * u); if (f > top * .97) break; if (f < 80) continue;
        ph += TAU * f / sr; const v = Math.sin(ph) * .5 ** k * u * Math.sqrt(top * top / (i * f)) * Math.min(1, (f - 80) / 200); A[i] += v * (pan < 0 ? 1 : .35); B[i] += v * (pan > 0 ? 1 : .35);
      }
    }
  });
  if (s.zing) odd(s.zing[0], () => {                      // a pipe carries the top first: a falling whistle comes back, duller the further it has been
    const [, run, wide] = s.zing, fc = 200 / wide;
    const dies = f => { const o = Math.max(0, Math.min(6, Math.log2(f / 125))), i = Math.min(5, Math.floor(o)); return T[i] + (T[i + 1] - T[i]) * (o - i); };
    for (let k = 1; k <= 3; k++) {
      const t0 = 2 * run * k / AIR; let ph = 0;
      for (let i = Math.ceil(t0 * sr) + 1; i < N; i++) {
        const t = i / sr, u = (t - t0) / (t0 * .9), f = fc / Math.sqrt(1 - (t0 / t) ** 2); if (f > 6000) continue; if (u > 1) break;
        ph += TAU * f / sr; const v = Math.sin(ph) * dB(-5 * (k - 1) - 60 * t / dies(f)) * Math.sqrt(f * (t0 / t) ** 2 / (t * (1 - (t0 / t) ** 2))) * f ** -.4 * (1 - u) ** .5; A[i] += v * (k % 2 ? 1 : .55); B[i] += v * (k % 2 ? .55 : 1);
      }
    }
  });
  if (s.cups !== undefined) odd(s.cups, () => {           // the crockery joins in
    for (let i = 0; i < 26; i++) { const at = i < 9 ? .004 + rnd() * .02 : .04 + rnd() * rnd() * .45, hz = 1500 * 3.2 ** rnd(); tone(hz, (.12 + rnd() * .36) * Math.min(1, 2200 / hz), dB((i < 9 ? -2 : -4 - at * 14) - 5 * Math.log2(hz / 1500)), at, rnd() * 2 - 1); }
  });
  if (s.stairs) odd(s.stairs[0], () => {                  // four hundred steps, each a little further off: a chirp
    for (let k = 0, t = s.stairs[1]; k < 110; k++) { t += .00126 + .00086 * k / 90; put(A, t, 1 - k / 130); put(B, t + .0004, .8 * (1 - k / 130)); }
    // The steps are a long way off, and that much air takes the top away.
    if (room !== undefined) for (const x of [A, B]) for (let i = 0, y = 0, u = 0, a = 1 - Math.exp(-TAU * 3500 / sr); i < N; i++) { u += a * (x[i] - u); y += a * (u - y); x[i] = y; }
  });
  if (s.whirl) odd(s.whirl[0], () => {                    // sound creeps round the inside of a curve, past one ear and then the other
    const [, radius, keep] = s.whirl, lap = TAU * radius / AIR;
    for (let k = 1, g = 1; k * lap / 4 < longest && g > .01; k++, g *= keep) slap(k * lap / 4, g, [0, 1, 0, -1][k % 4], 2400 * .82 ** (k - 1), 90);
  });
  // The engine's rooms are as bright as the brightest real ones. Ours are heard far more often, so the top comes down by 3 dB.
  if (room !== undefined) for (const x of [L, R]) for (let i = 0, y = 0, a = 1 - Math.exp(-TAU * 3600 / sr); i < N; i++) { y += a * (x[i] - y); x[i] = y + (x[i] - y) * .66 * (s.dull ?? 1); }
  if (!s.dead) level(L, R, out);
  // The notes a place hums. Their level is what a steady rumble at that pitch would get, or they would swallow the ball.
  A = L; B = R; for (const [hz, secs, g] of s.ring || []) tone(hz, secs, dB(g) * 13.8 / (secs * sr));
  // A short fade in and out.
  const tail = Math.round(.05 * sr);
  for (let i = 0; i < N; i++) { const g = Math.min(1, i / start) * Math.min(1, (N - i) / tail); L[i] *= g; R[i] *= g; }
  return [L, R];
}
PB.spaces = { all: SPACES, build, seconds, bands: BANDS };
if (typeof module !== 'undefined') module.exports = PB.spaces;
}
