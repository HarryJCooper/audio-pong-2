/* Audio Pong 2 inside the shared acoustic engine (pb3d/world.js, the one episode 2 and Hush use).

   Everything that has a place on the court goes through it: the ball, its bounces and hits, feet, voices, the guide.
   The engine works out how loud and how dull each one is from where it is, plays it through a measured head, sends its
   first echoes back from the real walls, and rings the room. The walls stay put while you walk, so they close in
   on the side you run to.

   A ball that is only true to life is hard to follow, so four things are pushed, all of them inside the engine:
     LOUD   how strongly a sound grows as it comes, on top of the engine's own fall with distance
     LEAN   how much quieter a sound to one side gets in the other ear, in dB, on top of what the head itself does. That
            hardly changes past 60 degrees, so CURVE saves most of the lean for the last step out to the side
     ASIDE  how much less of its echo the ball has when it is right out to one side, where the echo would fill the far ear
     PASS   how much a moving sound's pitch bends
     CLEAR  how much of its own echo the ball keeps. Echo comes from every side, so with all of it the ball is hard to place.
            Hits and bounces keep all of theirs, and those say where you are. A small bright place can ask for less
   Backgrounds and crowds sit in the room too: BED and CROWD are how loud, and spaces.js says where.
   The odd things a place does (cups, springs, circling echoes) are worked out in spaces.js and put into the engine's room.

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
  boards: 'wood', machines: { soak: [.15, .12, .15], stop: [8, 20, 34] }, marble: 'stone', steel: 'metal', bedding: 'cloth',
  hay: { soak: [.6, .75, .9], stop: [8, 18, 30] }, rubber: { soak: [.03, .06, .3], stop: [10, 22, 40] }, wedges: 'cloth', open: 'sky'
};
const made = m => MADE[m] || m;
/* The engine stretches how long a place rings, more the longer it is. This finds what to ask for, to end up at secs. */
const ask = secs => .7 * Math.pow(Math.min(5.5, secs) / .7, 1 / 1.42);
const PLAIN = 'plain';
function rooms() {
  const all = {}, ids = Object.keys(PB.spaces.all);
  [...ids, PLAIN].forEach((id, i) => {
    const s = PB.spaces.all[id] || { size: [6, 3, 8], you: 3, side: 'plaster', roof: 'plaster', floor: 'carpet', secs: [0, 0, 0, .45] }, [w, h, d] = s.size, z = i * APART;
    all[id] = { x: [-w / 2, w / 2], z: [z + s.you - d, z + s.you], high: h, wall: made(s.side), floor: made(s.floor), roof: made(s.roof), longest: 5, home: z,
      ...(s.dead ? { dead: true } : {}), ...(s.side === 'open' ? { open: true } : { secs: ask(PB.spaces.all[id] ? PB.spaces.seconds({ ...s, ...s.engine })[3] : s.secs[3]) }) };
  });
  return all;
}

/* Things that are always there, made here rather than recorded: wind in the gaps between boards. */
const make = {
  wind(ctx, hz) {
    const b = PBWorld.wire(ctx, hz, 8.3, 14), d = b.getChannelData(0), n = d.length;
    for (let i = 0; i < n; i++) { const t = 2 * Math.PI * i / n; d[i] *= .45 + .3 * Math.sin(t + hz) + .25 * Math.sin(3 * t); }
    return b;
  }
};
class Arena extends PBWorld.World {
  /* outs: where each kind of sound goes, so that the volume controls and the ducking still work. pb3d keeps four apart. */
  constructor(ctx, { outs, out }) {
    super(ctx, { out, push: 1 });
    this.outs = outs; this.gates = new Map(); this.levels = {}; this.kind = null; this.speed = 2; this.fps = 60; this.pass = PASS; this.clear = CLEAR;
    this.home = 0; this.walk = 0; this.seats = new Set(); this.loading = true;
    this.load({ rooms: rooms() });
    this.loading = false;
    this.listener(0, 0, 0);
    this.made = new Map();
    // pb3d keeps the echoes of the first four ways out apart, so they have to be these.
    for (const to of Object.values(outs).slice(0, 4)) { const n = PB3D.create(ctx); n.connect(to); n.disconnect(); }
  }
  /* what is always sounding in a place, for as long as its background plays */
  fittings(id, g) {
    return (PB.spaces.all[id]?.engine?.sounds || []).map(([what, x, y, z, loud, hz], i) => {
      const key = what + hz; if (!this.made.has(key)) this.made.set(key, make[what](this.ctx, hz));
      const n = this.ctx.createBufferSource(), v = this.ctx.createGain(); n.buffer = this.made.get(key); n.loop = true;
      const at = this.add(v, 'fitting', { x, y, z, ref: 1, wet: 0, echo: 0 });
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
      if (!one.on) return; one.on = false; this.seats.delete(one); const t = c.currentTime;
      for (const p of one.parts) { p.v.gain.setTargetAtTime(0, t, f / 3); setTimeout(() => { p.late?.disconnect(); p.at.end(); }, f * 1600 + 60); }
    };
    one.g = () => {}; this.seats.add(one); one.move(true); return one;
  }
  // Rooms are only worked out when somebody is about to go in.
  room(r) {
    if (this.loading) return null;
    let v = this.rooms.get(r);
    if (!v) { v = super.room(r); this.furnish(r, v); this.gates.set(r, {}); this.#few(r); }
    if (!this.kind) return v;
    const gates = this.gates.get(r);
    return { bus: gates[this.kind] ||= this.gate(this.kind, v.bus) };
  }
  /* the way into a place's echo for one kind of sound */
  way(kind, r) { const was = this.kind; this.kind = kind; try { return this.room(r).bus; } finally { this.kind = was; } }
  gate(kind, to) { const g = this.ctx.createGain(); g.gain.value = this.levels[kind] ?? 1; g.connect(to); return g; }
  furnish(r, v) {
    if (r.id === PLAIN || !v.conv.buffer) return;
    const s = PB.spaces.all[r.id]; if (s.dead) return;
    const b = v.conv.buffer, sr = this.ctx.sampleRate;
    const [l, q] = PB.spaces.build(r.id, 'near', sr, r.open ? null : [b.getChannelData(0), b.getChannelData(1)]);
    const n = this.ctx.createBuffer(2, l.length, sr); n.copyToChannel(l, 0); n.copyToChannel(q, 1); v.conv.buffer = n;
  }
  #few(now) {
    for (const [r, v] of this.rooms) { if (this.rooms.size <= 6) break; if (r === now || r === this.here || v.on || [...this.sources].some(s => s.sends.has(r))) continue; v.end(); this.rooms.delete(r); this.gates.delete(r); }
  }
  prepare(id) { const kind = this.kind; this.kind = null; const r = this.space.byId[id]; this.room(r); this.kind = kind; return r; }
  /* go into a place. What is playing comes along, and the last place's echo fades as this one's begins */
  enter(id) { const r = this.prepare(id); this.home = r.home; this.box = null; this.stand(); this.clear = PB.spaces.all[id]?.engine?.clear ?? CLEAR; this.spot = id; for (const q of this.seats) q.move(); return r; }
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
    return want / (s.ref / near);
  }
  /* sound: a node that is already playing. kind: speech, environment, effects or cue */
  add(sound, kind, o) {
    const was = this.kind, leaned = this.leaning;
    this.kind = kind;
    try {
      const first = { ref: o.ref, wet: o.wet, echo: o.echo, travel: o.travel || 0, plain: o.speech, g: 1, width: o.width || 0,
        ...(o.speech ? { facing: Math.atan2(-o.x, o.z || -.001) } : {}) };   // people talk to you, so the wall behind you gets most of it
      this.put(first, o); this.leaning = first.lean;
      const s = this.play(sound, first), update = s.update;
      s.update = function (snap) { const w = this.w, k = w.kind, l = w.leaning; w.kind = kind; w.leaning = this.lean; try { update.call(this, snap); } finally { w.kind = k; w.leaning = l; } };
      return s;
    } finally { this.kind = was; this.leaning = leaned; }
  }
  /* as in world.js, but each kind of sound leaves by its own way out, so its volume control still works, and one ear can be favoured */
  voice() {
    const to = this.outs[this.kind]; if (!to) return super.voice();
    const c = this.ctx, lp = c.createBiquadFilter(), mid = c.createBiquadFilter(), g = c.createGain(), pan = PB3D.create(c);
    if (!pan) throw new Error('The 3D sound has stopped');
    mid.type = 'highshelf'; mid.frequency.value = 600; lp.type = 'lowpass'; lp.Q.value = -3; lp.frequency.value = 20000;
    lp.connect(mid); mid.connect(g); g.connect(pan.input); pan.connect(to); this.voices++;
    const v = { lp, mid, g, pan };
    if (this.leaning !== undefined) {
      const split = c.createChannelSplitter(2), l = c.createGain(), r = c.createGain(), join = c.createChannelMerger(2);
      pan.output.disconnect(); pan.output.connect(split); split.connect(l, 0); split.connect(r, 1); l.connect(join, 0, 0); r.connect(join, 0, 1); join.connect(to);
      v.lean = { l, r, all: [split, l, r, join] };
    }
    return v;
  }
  drop(v, wait = 0) { super.drop(v, wait); if (v.lean) setTimeout(() => { for (const n of v.lean.all) n.disconnect(); }, wait + 260); }
  aim(v, at, g, loss, echo, first, y) { super.aim(v, at, g, loss, echo, first, y);
    if (!v.lean) return;
    const q = this.leaning || 0, off = LEAN * Math.abs(q) ** CURVE; this.set(v.lean.l.gain, PBSpace.db(q > 0 ? off : 0), first); this.set(v.lean.r.gain, PBSpace.db(q < 0 ? off : 0), first);
  }
  /* the late sound's share for each kind of sound */
  level(kind, v, secs) { this.levels[kind] = v; for (const g of this.gates.values()) if (g[kind]) g[kind].gain.setTargetAtTime(v, this.ctx.currentTime, secs / 3); }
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
  end() { for (const s of [...this.sources]) s.end(); for (const r of this.rooms.values()) r.end(); setTimeout(() => { this.late.disconnect(); this.out.disconnect(); }, 400); }
}
let off = false;
try { off = new URLSearchParams(location.search).has('oldsound'); } catch {}
/* start it. Gives nothing back if this device can't */
async function open(ctx, o) {
  if (off || !globalThis.PBWorld || !ctx.audioWorklet || !globalThis.WebAssembly) return null;
  const nowhere = ctx.createGain();
  await PBWorld.create(ctx, { out: nowhere, fit: { profile: o.profile } });   // loads the engine
  return new Arena(ctx, o);
}
PB.arenas = { open, rooms, version: globalThis.PBWorld?.version };
}
