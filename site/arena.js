/* Audio Pong 2 inside the shared acoustic engine (pb3d/world.js, the one episode 2 and Hush use).

   Everything that has a place on the court goes through it: the ball, its bounces and hits, feet, voices, the guide.
   The engine works out how loud and how dull each one is from where it is, plays it through a measured head, sends its
   first echoes back from the real walls, and rings the room. The walls stay put while you walk, so they close in
   on the side you run to.

   The rooms are as they would be in life: how loud they answer, how long they ring and how big they are (push: 0). A ball that is
   only true to life is hard to follow, so these are still pushed, for the sounds of the court alone and never for the room:
     LOUD   how strongly a sound grows as it comes, on top of the engine's own fall with distance
     LEAN   how much quieter a sound to one side gets in the other ear, in dB, on top of what the head itself does. That
            hardly changes past 60 degrees, so CURVE saves most of the lean for the last step out to the side
     ASIDE  how much less of its echo the ball has when it is right out to one side, where the echo would fill the far ear
     PASS   how much a moving sound's pitch bends
     CLEAR  how much of its own echo the ball keeps. Echo comes from every side, so with all of it the ball is hard to place.
            Hits, bounces, steps and voices keep all of theirs, as loud as in life, and those say where you are.
            A small bright place leaves the ball less, because there the echo is louder than the ball
   Backgrounds and crowds sit in the room too: BED and CROWD are how loud, and spaces.js says where.
   Nothing is added to the engine's rooms: most were traced through a detailed model of the place. spaces.js holds the odd things for the older sound.

   To take a newer engine: node take.cjs GAME/site/pb3d VERSION, in the engine's own repository, then
   npm run check, the recordings in tests/, and listen. If the engine can't start, or a phone can't keep up, the
   game goes back to the sound it had before, in engine.js, by itself. ?oldsound in the address does the same. */
'use strict';
{
const PB = globalThis.PB || (globalThis.PB = {});
const LOUD = .62, LEAN = 31, CURVE = 1.64, ASIDE = .75, PASS = 2, CLEAR = .36, EAR = 1.6, APART = 400, BED = .75, CROWD = 1.2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* What the engine calls the surfaces in spaces.js. The numbers are the share soaked up at 250 Hz, 1 kHz and 4 kHz. */
const MADE = {
  pillars: { soak: [.05, .06, .1], stop: [12, 25, 44], rough: .85 },   // a stone wall with columns and chapels along it, which breaks up what it sends back
  boards: 'wood', machines: { soak: [.15, .12, .15], stop: [8, 20, 34] }, marble: 'stone', steel: 'metal', bedding: 'cloth',
  hay: { soak: [.6, .75, .9], stop: [8, 18, 30] }, rubber: { soak: [.2, .14, .3], stop: [10, 22, 40] }, wedges: 'cloth', open: 'sky'
};
const made = m => MADE[m] || m;
/* Rooms whose echo was traced ahead of time through a detailed model of the place, in the engine's repository: pb3d/echoes-pong.
   The rest, and any whose file can't be had, make their own from their size and walls. */
const TRACED = new Set(['mau', 'sla', 'don', 'meg', 'sis', 'mum', 'emp', 'cln', 'wal', 'end', 'sch', 'plain']);
const PLAIN = 'plain';
function rooms() {
  const all = {}, ids = Object.keys(PB.spaces.all);
  [...ids, PLAIN].forEach((id, i) => {
    const s = PB.spaces.all[id] || { size: [6, 3, 8], you: 3, side: 'plaster', roof: 'plaster', floor: 'carpet' }, [w, h, d] = s.size, z = i * APART;
    const off = s.engine?.off || 0;
    all[id] = { x: [-w / 2 - off, w / 2 - off], z: [z + s.you - d, z + s.you], high: h, wall: made(s.engine?.wall || s.side), floor: made(s.floor), roof: made(s.roof), longest: 5, home: z,
      ...(s.dead ? { dead: true } : {}), ...(s.engine?.street ? { open: 'street', high: s.engine.street, wall: 'concrete' } : s.side === 'open' ? { open: true } : {}), ...(TRACED.has(id) ? { echo: id } : {}),
      // an end that is open sends nothing back. Needs engine 2.49 or later
      ...(s.side !== 'open' && (s.back === 'open' || s.front === 'open') ? { ends: { front: s.front === 'open', back: s.back === 'open' } } : {}) };
  });
  return all;
}

/* Things that are always there, made here rather than recorded, so that a place can be told by them alone. Each is a loop
   with no seam: a filter goes round twice, and a note fits the loop a whole number of times. */
/* Safari forgets what is written on a volume or a filter's pitch, such as where it is heading, unless something still points to it. So the node does. As in world.js */
const held = n => { n.held = [n.gain, n.frequency]; return n; };
const loop = (ctx, secs, fill) => { const sr = ctx.sampleRate, n = Math.round(secs * sr), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0); let q = 7; fill(d, n, sr, () => { q = (Math.imul(1664525, q) + 1013904223) >>> 0; return q / 2147483648 - 1; });
  let e = 0; for (const v of d) e += v * v; e = .1 / Math.sqrt(e / n); for (let i = 0; i < n; i++) d[i] *= e; return b; };
const hush = (d, n, sr, rnd, lo, hi) => { const w = Float32Array.from({ length: n }, rnd), a = 1 - Math.exp(-2 * Math.PI * hi / sr), c = 1 - Math.exp(-2 * Math.PI * lo / sr); let y = 0, z = 0, l = 0; for (let k = 0; k < 2 * n; k++) { const i = k % n; y += a * (w[i] - y); z += a * (y - z); l += c * (z - l); d[i] = z - l; } };
const even = d => { let e = 0; for (const v of d) e += v * v; e = 1 / Math.sqrt(e / d.length); for (let i = 0; i < d.length; i++) d[i] *= e; };
const make = {
  // an electric fan on a shelf, turning its head from side to side
  fan(ctx) { return loop(ctx, 7.2, (d, n, sr, rnd) => { hush(d, n, sr, rnd, 250, 1500); let top = 0; for (const v of d) top += v * v; top = Math.sqrt(top / n);
    for (let i = 0; i < n; i++) { const t = i / n, face = .5 + .5 * Math.cos(2 * Math.PI * t), blade = 2 * Math.PI * 209 * t * 4; d[i] = d[i] / top * (.45 + .55 * face) * (1 + .3 * Math.sin(blade)) + .5 * Math.sin(blade) + .2 * Math.sin(2 * blade); } }); },
  // water running along the bottom of a pipe: hundreds of small bubbles, each a note that rises as it closes
  stream(ctx) { return loop(ctx, 9.1, (d, n, sr, rnd) => { for (let k = 0; k < 560; k++) { const at = Math.floor((rnd() + 1) / 2 * n), hz = 330 * 5 ** ((rnd() + 1) / 2), secs = 9 / hz + .012, g = (.3 + .7 * Math.abs(rnd())) * (500 / hz) ** .5, len = Math.min(n, Math.round(secs * 5 * sr));
    // a rising note without a sine for every sample: it turns by a step, and the step turns too. Five times as quick, which matters if a ball is about to be served
    const a = 2 * Math.PI * hz / sr, b = .1 / secs / sr * a, fade = Math.exp(-1 / secs / sr), cb = Math.cos(b), sb = Math.sin(b); let x = 1, y = 0, u = Math.cos(a), v = Math.sin(a), e = g;
    for (let i = 0; i < len; i++) { let q = x * u - y * v; y = x * v + y * u; x = q; q = u * cb - v * sb; v = u * sb + v * cb; u = q; d[(at + i) % n] += e * y * (i < 40 ? i / 40 : 1); e *= fade; } } }); },
  // drops falling from the roof into the water, never evenly, each one ringing down the pipe
  drip(ctx) { return loop(ctx, 11.3, (d, n, sr) => { for (const [t, hz, g] of [[.4, 760, 1], [2.1, 980, .7], [2.6, 700, .5], [5.2, 860, 1], [7.3, 640, .8], [8.05, 1040, .5], [10.1, 740, .9]]) { let ph = 0; const at = Math.round(t * sr);
    for (let i = 0; i < .16 * sr; i++) { const u = i / sr; ph += 2 * Math.PI * hz * (1 + 5 * u) / sr; d[(at + i) % n] += g * Math.sin(ph) * Math.exp(-u / .024) * Math.min(1, i / 60); } } }); },
  // a strip light that nobody has reported: twice the mains, and the buzz above it
  strip(ctx) { return loop(ctx, 5, (d, n, sr, rnd) => { hush(d, n, sr, rnd, 1500, 5000); for (let i = 0; i < n; i++) { const t = i / sr, b = 2 * Math.PI * 100 * t; d[i] *= 1.6 * Math.max(0, Math.sin(b)) ** 6;
    for (const [m, g] of [[1, .5], [2, .5], [3, .35], [4, .3], [6, .2], [8, .15], [11, .08]]) d[i] += g * .3 * Math.sin(m * b + m * m) * (1 + .15 * Math.sin(2 * Math.PI * .6 * t)); } }); },
  // machines that nobody is playing, still trying to be played: a thin hiss from the backs of the sets, and now and then a few notes of each one's own tune
  games(ctx, key) { return loop(ctx, 12.3, (d, n, sr, rnd) => { hush(d, n, sr, rnd, 7000, 14000); even(d);
    const tune = key > 250 ? [0, 4, 7, 12, 7, 12, 16] : [12, 10, 7, 5, 3, 0], step = key > 250 ? .085 : .12, len = Math.round(step * .9 * sr);
    for (const from of key > 250 ? [.7, 3.9, 5.2, 9.6] : [2.2, 6.8, 8.1, 11.2]) tune.forEach((t, k) => { const hz = key * 2 ** (t / 12), at = Math.round((from + k * step) * sr);
      for (let i = 0; i < len; i++) { const p = 2 * Math.PI * hz * i / sr, up = Math.min(1, i / 60, (len - i) / 200); d[(at + i) % n] += .55 * up * (Math.sin(p) + Math.sin(3 * p) / 3 + Math.sin(5 * p) / 5); } }); }); },
  // air conditioning for people who never open a window: a low push of air, and the fan that does the pushing
  duct(ctx) { return loop(ctx, 8.7, (d, n, sr, rnd) => { hush(d, n, sr, rnd, 70, 330); even(d); const turns = Math.round(97 * 8.7), slow = Math.round(.35 * 8.7);
    for (let i = 0; i < n; i++) { const t = i / n; d[i] *= 1 + .12 * Math.sin(2 * Math.PI * slow * t); d[i] += .35 * Math.sin(2 * Math.PI * turns * t) + .2 * Math.sin(4 * Math.PI * turns * t); } }); },
  // one pipe of an organ and the fifth above it, left sounding by a weight on the key
  organ(ctx, hz) { return loop(ctx, 8, (d, n, sr, rnd) => { hush(d, n, sr, rnd, 400, 1600); for (let i = 0; i < n; i++) d[i] *= .15;
    for (const [m, g] of [[1, 1], [1.5, .55], [2, .45], [3, .22], [4, .1]]) for (const off of [0, 3]) { const turns = Math.round(hz * m * 8) + off; for (let i = 0; i < n; i++) d[i] += g * .5 * Math.sin(2 * Math.PI * turns * i / n + off); } }); },
  // a pump keeping the rubber ball up: a motor that never stops, a slow breath in, a slower one out, and the skin creaking at the top
  pump(ctx) { return loop(ctx, 4.6, (d, n, sr, rnd) => { hush(d, n, sr, rnd, 60, 380); let top = 0; for (const v of d) top += v * v; top = Math.sqrt(top / n);
    for (let i = 0; i < n; i++) { const t = i / n, a = t < .4 ? Math.sin(Math.PI * t / .4) ** 1.5 : .6 * Math.sin(Math.PI * (t - .4) / .6) ** 1.5; const hum = 2 * Math.PI * Math.round(58 * 4.6) * t; d[i] = d[i] * (.45 + .75 * a) / top + .3 * Math.sin(hum) + .3 * Math.sin(2 * hum) + .12 * Math.sin(3 * hum); }
    let ph = 0; for (let i = Math.round(.36 * n), z = Math.round(.47 * n), a = i; i < z; i++) { const u = (i - a) / (z - a); ph += 2 * Math.PI * (210 + 130 * u + 25 * Math.sin(u * 40)) / sr; d[i] += .8 * Math.sin(Math.PI * u) * (Math.sin(ph) + .5 * Math.sin(2 * ph) + .3 * Math.sin(3 * ph)); } }); },
  // rain on one kind of surface, from the engine
  rain(ctx, what) { return PBRain.patter(ctx, what, 0).far; },
  wind(ctx, hz) {
    const b = PBWorld.wire(ctx, hz, 8.3, 14), d = b.getChannelData(0), n = d.length;
    for (let i = 0; i < n; i++) { const t = 2 * Math.PI * i / n; d[i] *= .45 + .3 * Math.sin(t + hz) + .25 * Math.sin(3 * t); }
    return b;
  }
};
class Arena extends PBWorld.World {
  /* outs: where each kind of sound goes, so that the volume controls and the ducking still work. pb3d keeps four apart. */
  constructor(ctx, { outs, out, wasm }) {
    super(ctx, { out, push: 0, barriers: 0, wasm });
    this.outs = outs; this.inlets = new Map(); this.levels = {}; this.kind = null; this.speed = 2; this.fps = 60; this.pass = PASS; this.clear = CLEAR;
    this.home = 0; this.walk = 0; this.beds = new Set(); this.made = new Map();
    // pb3d keeps the echoes of the first four ways out apart, so they have to be these.
    for (const to of Object.values(outs).slice(0, 4)) { const n = PB3D.create(ctx); n.connect(to); n.disconnect(); }
  }
  // Only the first rooms are waited for. The rest are fetched and worked out behind the title page, a bit at a time, or as soon as a match asks for one.
  async open() {
    this.all = rooms(); this.done = new Map();
    try { await PBWorld.echoes(new URL('pb3d/echoes-pong', document.baseURI).href); } catch (e) { console.warn('Traced rooms:', e); }
    this.loading = true; this.load({ rooms: this.all }); this.loading = false;
    await this.ready(['far', PLAIN]);
    this.listener(0, 0, 0);
    (async () => { for (const id in this.all) if (!this.over) await this.ready([id]); })().catch(e => console.warn('Rooms:', e));
    return this;
  }
  /* a breath, and not while a ball is in play: rain alone takes a fifth of a second to make */
  async calm() { do await new Promise(ok => setTimeout(ok, 5)); while (globalThis.AP?.C?.live && document.querySelector('#pad')?.dataset.m === 'game' && !this.over && await new Promise(ok => setTimeout(ok, 95, true))); }
  /* have these rooms' echoes here and worked out. A room somebody is in already keeps the sound it has. */
  ready(ids) {
    return Promise.all(ids.filter(id => this.all[id]).map(id => {
      if (!this.done.has(id)) this.done.set(id, this.calm().then(() => super.prepare({ rooms: { [id]: this.all[id] } })).then(async () => {
        for (const [what, , , , , hz] of PB.spaces.all[id]?.engine?.sounds || []) {
          await this.calm();
          // rain takes a fifth of a second or more, so the engine makes it a piece at a time, as if a room had a roof of this
          if (what === 'rain' && globalThis.PBRain?.ready) await PBRain.ready(this.ctx, { rooms: [{ top: hz }], props: [] }, .1, () => this.calm());
          if (!this.over) this.homemade(what, hz);
        }
        const r = this.space.byId[id], v = this.rooms.get(r);
        if (v && r !== this.here && !v.on && ![...this.sources].some(s => s.sends.has(r))) { v.end(); this.rooms.delete(r); }
      }));
      return this.done.get(id);
    }));
  }
  /* one of the sounds made here. Rain on a road takes a tenth of a second or more, so ready() makes them ahead */
  homemade(what, hz) { const key = what + hz; if (!this.made.has(key)) this.made.set(key, make[what](this.ctx, hz)); return this.made.get(key); }
  /* what is always sounding in a place, for as long as its background plays */
  fittings(id, g) {
    return (PB.spaces.all[id]?.engine?.sounds || []).map(([what, x, y, z, loud, hz, wet = 0]) => {
      const n = this.ctx.createBufferSource(), v = this.ctx.createGain(); n.buffer = this.homemade(what, hz); n.loop = true;
      const at = this.add(v, 'fitting', { x, y, z, ref: 1, wet, echo: 0 });
      Object.defineProperty(at, 'cull', { get: () => false, set() {} });
      n.connect(v); v.gain.value = g * loud; n.start();
      return { stop: f => { const t = this.ctx.currentTime; v.gain.setTargetAtTime(0, t, f / 3); n.stop(t + f * 1.6); n.onended = () => at.end(); }, g: q => v.gain.setTargetAtTime(q * loud, this.ctx.currentTime, .1) };
    });
  }
  /* a recording of the place, or a crowd in it, coming from somewhere in the room rather than from all round your head.
     A background is played from two spots, the second one some seconds behind, so that they are two different things. */
  seat(sound, crowd) {
    const c = this.ctx, spots = crowd ? 1 : 2, one = { parts: [], on: true };
    for (let i = 0; i < spots; i++) {
      const v = c.createGain(), late = i ? c.createDelay(4) : null; v.gain.value = 0;
      if (late) { late.delayTime.value = 3.1; sound.connect(late); late.connect(v); } else sound.connect(v);
      one.parts.push({ v, late, at: this.add(v, 'fitting', { x: i ? 1 : -1, y: 0, z: 0, ref: 1, wet: 0, echo: 0, width: crowd ? .9 : .35 }) });
      // With a lot going on the engine leaves out the quietest sounds. The place itself is not one to leave out.
      Object.defineProperty(one.parts[i].at, 'cull', { get: () => false, set() {} });
    }
    one.move = (snap) => { if (!one.on) return; one.parts.forEach((p, i) => {
      const all = PB.spaces.all[this.spot] || {}, set = all.engine || {}, [w, , d] = all.size || [6, 3, 8], back = all.you || 3;
      const [x, y, z] = crowd ? set.crowd || [0, .6, back * .6] : (set.bed || [[-w * .4, 0, -Math.min(6, (d - back) * .4)], [w * .4, 0, back * .5]])[i] || [0, 0, 0];
      this.put(p.at, { x: x - (this.ear.x || 0), y, z, ref: 1 });
      const len = Math.max(.45, Math.hypot(p.at.x, p.at.z - this.ear.z, y)), g = (crowd ? CROWD : set.bed?.length === 1 ? i ? 0 : BED * 1.4 : BED) * len;
      if (snap) p.v.gain.value = g; else p.v.gain.setTargetAtTime(g, c.currentTime, .05);
    }); };
    one.stop = f => {
      if (!one.on) return; one.on = false; this.beds.delete(one); const t = c.currentTime;
      for (const p of one.parts) { p.v.gain.setTargetAtTime(0, t, f / 3); setTimeout(() => { p.late?.disconnect(); p.at.end(); }, f * 1600 + 60); }
    };
    one.g = () => {}; this.beds.add(one); one.move(true); return one;
  }
  /* The engine can play a small room's deep notes apart from its ring. That puts nine more parts behind every sound, in every place, and
     the browser clears finished parts away thousands at a time, for up to a fifth of a second, also in a rally. So not here, for now. */
  sound() {}
  // Rooms are only worked out when somebody is about to go in.
  room(r) {
    if (this.loading) return null;
    let v = this.rooms.get(r);
    if (!v) { v = super.room(r); this.#few(r); }
    return v;
  }
  /* the way into a place's echo for one kind of sound that comes from all over it, so by the way in that the engine keeps for what is far off */
  way(kind, r) {
    const g = held(this.ctx.createGain()); g.gain.value = this.levels[kind] ?? 1; this.room(r).take({ wait: g }, [0, 0, 1, 0]);
    this.inlets.get(kind)?.disconnect(); this.inlets.set(kind, g); return g;
  }
  #few(now) {
    for (const [r, v] of this.rooms) { if (this.rooms.size <= 6) break; if (r === now || r === this.here || v.on || [...this.sources].some(s => s.sends.has(r))) continue; v.end(); this.rooms.delete(r); }
  }
  /* The first step into a place costs the most, up to a few frames. Take it now, in places a match will move to later. */
  visit(ids) { const { home, walk } = this; for (const id of ids) { this.home = this.prepare(id).home; this.stand(0); } this.home = home; this.stand(walk); }
  prepare(id) { const r = this.space.byId[id]; this.room(r); return r; }
  /* A hit or a step sets the whole room ringing, as in life, and in a small hard room that ring would hide the ball as it sets off.
     So the sound itself is softer there, by up to 9 dB, and never the ring alone. How strongly a room rings comes from the engine. */
  tame() {
    const r = this.here, own = PB.spaces.all[this.spot]?.engine?.tame; if (own) return own; if (!r?.E) return 1;
    return 10 ** (-clamp((10 * Math.log10((r.E[0] + r.E[1]) / 2 + 1e-9) + 4) * .75, 0, 9) / 20);
  }
  /* go into a place. What is playing comes along, and the last place's echo fades as this one's begins */
  goInto(id) { const r = this.prepare(id); this.home = r.home; this.box = null; this.stand(); this.clear = PB.spaces.all[id]?.engine?.clear ?? CLEAR; this.spot = id; for (const q of this.beds) q.move(); return r; }
  /* the player walks from wall to wall as they cross the court. x from -1 to 1 */
  stand(x = this.walk) {
    this.walk = x;
    const r = this.here && this.space.at(0, this.home), half = r ? Math.max(0, (r.x[1] - r.x[0]) / 2 - .7) : 0;
    this.listener(Math.round(clamp(x, -1, 1) * Math.min(3.2, half) * 20) / 20, this.home, 0);
  }
  /* put a game sound, whose x, y and z are metres from your ears, into the place */
  put(s, o) {
    const e = this.ear, r = this.here, d = Math.hypot(o.x, o.z) || .001;
    // A little room is smaller than the court played in it. Past the wall, only the loudness goes on changing.
    const lim = Math.min(o.x ? ((o.x > 0 ? r.x[1] - e.x : e.x - r.x[0]) - .15) * d / Math.abs(o.x) : 99, o.z ? ((o.z > 0 ? r.z[1] - e.z : e.z - r.z[0]) - .15) * d / Math.abs(o.z) : 99);
    const k = Math.min(1, Math.max(.3, lim) / d);
    s.x = e.x + o.x * k; s.z = e.z + (o.z || -.001) * k; s.y = EAR + (o.y || 0); s.lean = o.bal;
    if (s.travel && o.bal !== undefined) { s.full ??= [s.wet, s.echo]; const k = 1 - ASIDE * Math.min(1, Math.abs(o.bal) / .65); s.wet = s.full[0] * k; s.echo = s.full[1] * k; }
    const len = d * k, near = Math.max(.45, .35 * s.ref, len), want = o.speech
      // Words fall away more gently than the ball does, or nobody would hear the announcer.
      ? s.ref / (s.ref + Math.max(0, d - 1))
      : LOUD * s.ref / Math.max(.45, .35 * s.ref, d);
    return want / (s.ref / near) * (s.hard ? this.tame() : 1);
  }
  /* sound: a node that is already playing. kind: speech, environment, effects or cue */
  add(sound, kind, o) {
    const was = this.kind, leaned = this.leaning;
    this.kind = kind;
    try {
      const first = { ref: o.ref, wet: o.wet, echo: o.echo, travel: o.travel || 0, plain: o.speech, g: 1, kind, round: !!o.round, width: o.width || 0, clip: o.clip,
        ...(o.speech ? { facing: Math.atan2(-o.x, o.z || -.001) } : {}) };   // people talk to you, so the wall behind you gets most of it
      this.put(first, o); this.leaning = first.lean;
      const s = this.play(sound, first), update = s.update;
      s.update = function (snap) { const w = this.w, k = w.kind, l = w.leaning; w.kind = kind; w.leaning = this.lean; try { update.call(this, snap); } finally { w.kind = k; w.leaning = l; } };
      return s;
    } finally { this.kind = was; this.leaning = leaned; }
  }
  /* as in world.js, but each kind of sound leaves by its own way out, so its volume control still works, and one ear can be favoured */
  voice(to, wall) {
    to = this.outs[this.kind] || to || this.out;
    if (this.leaning === undefined) return super.voice(to, wall);
    // From 2.48 the engine uses a finished sound's parts again, if they lead to the same place. So what does the leaning is part of the way out, and is found again with them.
    const lean = this.spare?.find(o => o.to.lean?.to === to && !o.wall === !wall)?.to.lean || this.#lean(to);
    for (const n of [lean.l, lean.r]) { n.gain.cancelScheduledValues(this.ctx.currentTime); n.gain.want = undefined; }
    const v = super.voice(lean.all[0], wall); v.lean = lean; return v;
  }
  #lean(to) {
    const c = this.ctx, split = c.createChannelSplitter(2), l = held(c.createGain()), r = held(c.createGain()), join = c.createChannelMerger(2);
    split.connect(l, 0); split.connect(r, 1); l.connect(join, 0, 0); r.connect(join, 0, 1); join.connect(to);
    return split.lean = { to, l, r, all: [split, l, r, join] };
  }
  drop(v, wait = 0) {
    const kept = this.resting; super.drop(v, wait);
    if (v.lean && !(this.resting > kept)) setTimeout(() => { for (const n of v.lean.all) n.disconnect(); }, wait + 260);
  }
  aim(v, at, g, loss, echo, first, y) { super.aim(v, at, g, loss, echo, first, y);
    if (!v.lean) return;
    const q = this.leaning || 0, off = LEAN * Math.abs(q) ** CURVE; this.set(v.lean.l.gain, PBSpace.db(q > 0 ? off : 0), first); this.set(v.lean.r.gain, PBSpace.db(q < 0 ? off : 0), first);
  }
  /* the late sound's share for each kind of sound */
  level(kind, v, secs) { this.levels[kind] = v; this.amount(kind, v); this.inlets.get(kind)?.gain.setTargetAtTime(v, this.ctx.currentTime, secs / 3); }
  /* the audio clock falling behind the real one means the phone can't keep up. First the second echoes go, then the engine */
  keepUp() {
    const c = this.ctx, t = performance.now() / 1000, a = c.currentTime, m = this.clock;
    if (PB.arenaTest || !m || c.state !== 'running' || t - m.last > .4) { this.clock = { t, a, last: t, late: 0 }; return; }
    m.last = t; if (t - m.t < 2) return;
    m.late = t - m.t - (a - m.a) > .06 ? m.late + 1 : 0; m.t = t; m.a = a;
    if (m.late < 2) return;
    m.late = 0; if (--this.speed) this.setLight(true); else throw new Error('this device cannot keep up');
  }
  /* the place goes on ringing under a crowd or a hum as well as under single sounds */
  rings(busy) { busy.add(this.here); super.rings(busy, true); }
  end() { this.over = true; for (const s of [...this.sources]) s.end(); for (const r of this.rooms.values()) r.end(); setTimeout(() => { this.late.disconnect(); this.out.disconnect(); }, 400); }
}
let off = false;
try { off = new URLSearchParams(location.search).has('oldsound'); } catch {}
/* start it. Gives nothing back if this device can't */
async function open(ctx, o) {
  if (off || !globalThis.PBWorld || !ctx.audioWorklet || !globalThis.WebAssembly) return null;
  const nowhere = ctx.createGain();
  // Loads the engine. `wasm` is its player for a room's echo. It sounds the same as the browser's own parts, costs less, and leaves fewer of them to clear away.
  const { wasm } = await PBWorld.create(ctx, { out: nowhere, fit: { profile: o.profile } });
  return new Arena(ctx, { ...o, wasm }).open();
}
PB.arenas = { open, rooms, version: globalThis.PBWorld?.version };
}
