/* Audio Pong 2: the court. Pure rules, no sound, so it can be tested without ears.
   x runs from -1 (left wall) to 1 (right wall). y runs from 0 (your face) to 1 (theirs).
   Everything that happens is announced with say(event, data); game.js turns that into sound. */
'use strict';
{
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r());
class Court {
  /* o.f holds the silly rules in force: sheep butter turbo gear gap hush two frisk decoy flip drunk tiny fast lie horse */
  constructor(o) {
    Object.assign(this, { T: 2, w: .24, spd: 1.7, to: 3, say() {}, rand: Math.random, f: {}, opp: {}, smashWin: .17, furyRate: 1, crates: true, assist: 'guide', phases: false }, o);
    this.f = { ...this.f };
    this.ai = Object.assign({ w: .24, spd: 1.2, err: .16, smash: .08, mean: .5 }, o.opp);
    this.p = { x: 0, v: 0 }; this.q = { x: 0, to: 0 };
    this.dir = 0; this.balls = []; this.score = [0, 0]; this.fury = this.fury || 0; this.mood = 1;
    this.t = 0; this.rally = 0; this.live = false; this.swingT = -9; this.cool = 0; this.freeze = 0;
    this.goose = 0; this.tues = 0; this.trom = false; this.nan = 0; this.wide = 0; this.slow = 0;
    this.sheep = { x: .5, d: -1 }; this.gap = { x: .5 }; this.hits = 0; this.crate = null; this.streak = 0; this.cleanStreak = 0; this.bestCleanStreak = 0; this.phaseStage = -1;
  }
  get pw() { return this.w * (this.assist === 'full' ? 1.16 : 1) * (this.f.tiny ? .68 : 1) * (this.wide > 0 ? 1.55 : 1); }
  get qw() { return this.ai.w * (this.f.tiny ? .68 : 1); }
  get base() { return (1 / this.T) * (this.f.fast ? 1.5 : 1) * (this.f.two ? .8 : 1) * Math.min(1.5, 1 + this.rally * .022) * (this.slow > 0 ? .62 : 1); }
  r(a, b) { return a + this.rand() * (b - a); }
  gain(n) { const was = this.fury; this.fury = clamp(this.fury + n * this.furyRate, 0, 100); if (was < 100 && this.fury >= 100) this.say('fury'); }
  updatePhase() {
    if (!Array.isArray(this.phases) || !this.phases.length) return;
    const points = this.score[0] + this.score[1], phaseOne=Math.max(1,Math.ceil(this.to/3)), phaseTwo=Math.max(phaseOne+1,Math.ceil(2*this.to/3)), stage=Math.min(this.phases.length-1, points>=phaseTwo?2:points>=phaseOne?1:0);
    if (stage !== this.phaseStage) {
      this.phaseStage = stage;
      const p = this.phases[stage]; this.phase = p;
      this.say('phase', { id: this.foeId, stage, name: p.name, rule: p.rule });
    }
  }
  prepare(b) {
    b.plan = {};
    if (this.f.sheep) {
      b.plan.sheepSign = this.rand() < .5 ? -1 : 1;
      b.plan.sheepFactor = this.r(.65, this.phaseStage > 0 ? 1.35 : 1.05);
    }
    if (this.f.gear) b.plan.gearUp = this.rand() < .5;
    if (this.f.frisk && b.vy < 0) b.plan.frisk = this.rand() < (this.phaseStage > 0 ? .34 : .22);
    return b;
  }
  warn(b) {
    if (b.fake || b.vy >= 0) return;
    const p = this.predictIntercept(b, 0);
    for (const hit of p.effects || []) {
      if (hit.kind === 'sheep' || hit.kind === 'gear' || hit.kind === 'frisk')
        this.say('tell', { ...hit, b, side: Math.sign(hit.x) || 1 });
    }
  }
  serve(mine) {
    this.updatePhase();
    this.rally = 0; this.balls = []; this.live = true; this.crate = null; this.freeze = 0; this.lastHit = null;
    const add = (fromPlayer, d = 0) => {
      const b = { x: fromPlayer ? this.p.x : this.q.x, y: fromPlayer ? .001 : .999, vy: fromPlayer ? this.base : -this.base, vx: 0, id: this.balls.length, t: 0, wait: d };
      b.vx = this.r(-.5, .5) * Math.abs(b.vy);
      this.prepare(b); this.balls.push(b); if (fromPlayer) this.think(b);
      return b;
    };
    add(mine); if (this.f.two) add(!mine, this.T * .35);
    if (this.f.gap) this.moveGap();
    this.say('serve', { mine }); for (const b of this.balls) this.warn(b);
  }
  moveGap() {
    let x;
    for (let i = 0; i < 12; i++) { x = this.r(-.8, .8); if (Math.abs(x - this.gap.x) >= .4) break; }
    if (Math.abs(x - this.gap.x) < .4) x = this.gap.x >= 0 ? -.65 : .65;
    this.gap.x = x; this.say('gap', x);
  }
  sheepStep(h, dt) {
    h.x += h.d * .28 * dt;
    if (Math.abs(h.x) > .85) { h.x = Math.sign(h.x) * (1.7 - Math.abs(h.x)); h.d *= -1; }
  }
  horizontal(b, span, wall) {
    let left = span, banks=0;
    while (left > 1e-9) {
      if(++banks>16){b.x=clamp(b.x,-1,1);b.vx=0;b.t+=left;return;}
      const k = 4.4, a = this.f.drunk && !b.fake ? 2.6 * Math.abs(b.vy) * (b.mir || 1) : 0, t0 = b.t;
      const position = s => b.x + b.vx*s + a/k*((Math.cos(k*t0)-Math.cos(k*(t0+s)))/k-s*Math.sin(k*t0));
      const velocity = s => b.vx + a/k*(Math.sin(k*(t0+s))-Math.sin(k*t0));
      const next = position(left);
      if (Math.abs(next) <= 1) { b.x = next; b.vx = velocity(left); b.t += left; return; }
      // Locate the moment of the bank, then integrate the remaining interval
      // with reflected velocity. This keeps sideways drift independent of dt.
      const side = Math.sign(next); let lo=0,hi=left;
      for(let i=0;i<22;i++){const m=(lo+hi)*.5;if(side*position(m)>1)hi=m;else lo=m;}
      const hit = hi; b.vx = -velocity(hit);b.x = side;b.t += hit;left -= hit;
      if(wall)wall(b);
      if(hit<1e-10 && Math.sign(b.vx)===side){b.vx=-Math.max(1e-6,Math.abs(b.vx))*side;left=Math.max(0,left-1e-8);}
    }
  }
  // Shared flight integrator. Vertical milestones are exact even when frames
  // span the halfway line; horizontal drifting uses the integral of the same
  // oscillator rather than frame-dependent acceleration.
  flight(b, dt, middle, wall) {
    const eps = 1e-8, total = dt;
    while (dt > eps && Math.abs(b.vy) > eps) {
      const direction = Math.sign(b.vy), end = direction < 0 ? 0 : 1;
      const beforeMid = direction < 0 ? b.y > .5 + eps : b.y < .5 - eps;
      const target = beforeMid ? .5 : end, span = Math.max(0, (target - b.y) / b.vy);
      const s = Math.min(dt, span);
      this.horizontal(b, s, wall);
      b.y += b.vy * s;
      dt -= s;
      if (span <= s + eps) {
        b.y = target;
        if (beforeMid) { if (middle && middle(b, total-dt) === false) break; }
        else return true;
      }
    }
    return false;
  }
  // No random calls, mutation, audio events, or hidden steering. Plan the
  // actual gimmick outcomes when a shot launches, then simulate that shot
  // with exactly the same wall/gear/drift rules used by the real flight.
  predictIntercept(b, y = 0) {
    if (!b) {
      let best = null;
      for (const k of this.balls) if (!k.fake && k.vy < 0) { const p = this.predictIntercept(k, y); if (!best || p.time < best.time) best = p; }
      return best || { x: this.p.x, time: Infinity, clearance: 0, accurate: false, uncertain: false, ballId: null, effects: [] };
    }
    const end = b.vy < 0 ? 0 : 1;
    if (y !== end || !b.vy) return { x: b.x, time: Infinity, clearance: this.pw - Math.abs(b.x - this.p.x), accurate: false, uncertain: true, ballId: b.id, effects: [] };
    const q = { ...b }, h = { ...this.sheep }, effects = [];
    const beforeMid = b.vy < 0 ? b.y > .5 : b.y < .5;
    const movingEffect = beforeMid && !b.fake && (this.f.sheep || this.f.gear || this.f.frisk || b.vy > 0 && this.crate);
    const sharedUncertain = !!(this.f.frisk && this.balls.some(k => k !== b && !k.fake && k.vy < 0 && k.plan?.frisk && k.y > .5));
    // Common flight has a closed form: no per-frame simulation needed.
    if ((!this.f.drunk || b.fake) && !movingEffect) {
      const d = Math.abs((end - b.y) / b.vy), movement = d + Math.max(0,b.wait || 0);
      const freeze = Math.max(0,this.freeze), slow = Math.max(0,this.tues-freeze);
      const time = freeze + movement + Math.min(movement,slow*.5);
      let x = ((b.x + b.vx*d + 1) % 4 + 4) % 4; x = x < 2 ? x - 1 : 3 - x;
      return {x,time,clearance:this.pw-Math.abs(x-this.p.x),accurate:!sharedUncertain,uncertain:sharedUncertain,ballId:b.id,effects};
    }
    let elapsed = 0, freeze = Math.max(0, this.freeze), tues = Math.max(0, this.tues), uncertain = false;
    while (elapsed < 45) {
      const dt = Math.min(.0125, Math.abs((end - q.y) / q.vy) / (tues > 0 ? .5 : 1) || .0125);
      elapsed += dt;
      const slowPart = Math.min(dt, tues); tues = Math.max(0, tues - dt);
      let s = dt - slowPart * .5;
      if (freeze > 0) { freeze -= dt; continue; }
      const hs={...h}, s0=s;
      if (this.f.sheep) this.sheepStep(h, s);
      if (q.wait > 0) { const w = Math.min(s, q.wait); q.wait -= w; s -= w; }
      if (s <= 1e-8) continue;
      const arrived = this.flight(q, s, (ball,used) => {
        if(this.f.sheep)this.sheepStep(hs,s0-s+used);
        if (!ball.fake && this.f.sheep && Math.abs(ball.x - hs.x) < .2) {
          effects.push({ kind: 'sheep', x: ball.x, time: elapsed });
          if (ball.plan?.sheepSign !== undefined) ball.vx = ball.plan.sheepSign * ball.plan.sheepFactor * Math.abs(ball.vy);
          else uncertain = true;
        }
        if (!ball.fake && this.f.gear) {
          if (ball.plan?.gearUp === undefined) uncertain = true;
          else { const m = ball.plan.gearUp ? 1.4 : .7; ball.vy *= m; ball.vx *= m; effects.push({kind: 'gear', x: ball.x, up: ball.plan.gearUp, time: elapsed}); }
        }
        if (!ball.fake && this.f.frisk && ball.vy < 0 && ball.plan?.frisk) {
          effects.push({kind:'frisk', x:ball.x,time:elapsed}); freeze = 1.6; return false;
        }
        if (ball.vy > 0 && this.crate && Math.abs(ball.x - this.crate.x) < .27) uncertain = true;
      });
      if (arrived) break;
    }
    // Another active ball may change the shared freeze or destroy the point.
    if (sharedUncertain) uncertain = true;
    const clearance = this.pw - Math.abs(q.x - this.p.x);
    return { x: q.x, time: elapsed, clearance, accurate: !uncertain, uncertain, ballId: b.id, effects };
  }
  aimInfo(b) {
    const p = this.predictIntercept(b, 0), error = p.x - this.p.x;
    const travel = Math.max(0, Math.abs(error) - this.pw);
    const reaction = this.f.butter ? .23 : .065;
    return { ...p, error, aligned: p.clearance >= 0, reachable: Number.isFinite(p.time) && travel <= Math.max(0,p.time - reaction) * this.spd };
  }
  land(b, y = 1) {
    return this.predictIntercept(b, y).x;
  }
  think(b) {
    const a = this.ai, phase = this.phase || {}, pressure = b.smash ? 1.55 : 1 + (b.placement || 0) * .24;
    const e = a.err * (phase.err || 1) * this.mood * (1 + Math.min(15,this.rally) * .035) * pressure + (this.goose > 0 ? .55 : 0);
    const predicted = this.predictIntercept(b, 1).x;
    b.guessError = gauss(this.rand) * e;
    b.guess = clamp(predicted + b.guessError, -1, 1);
  }
  swing() {
    if (this.cool > 0 || !this.live) return; this.cool = .28;
    let b = null, dt = Infinity; for (const k of this.balls) if (!k.fake && k.vy < 0) { const p = this.predictIntercept(k); if (p.time < dt) { b = k; dt = p.time; } }
    if (!b) dt = 9; this.say('swing', dt);
    if (this.lastHit && this.t - this.lastHit.t < .1 && !this.lastHit.b.smash) { this.power(this.lastHit.b); return; }   // a touch late still counts
    if (!b) return;
    if (dt <= this.smashWin * (this.assist === 'full' ? 1.18 : 1)) b.arm = 'smash'; else if (dt < .5) b.arm = 'early';
  }
  power(b) {
    b.vy *= 1.42; b.vx *= 1.42; b.smash = true; this.think(b); this.streak++; this.gain(18); this.say('smash', { b, streak: this.streak });
  }
  special(k) {
    if (this.fury < 100 || !this.live) return false; this.fury = 0;
    if (k === 'goose') { this.goose = 6; for (const b of this.balls) if (b.vy > 0 && !b.fake) this.think(b); }
    if (k === 'nan') this.nan = 1; if (k === 'tues') this.tues = 6; if (k === 'trom') this.trom = true;
    this.say('special', k); return true;
  }
  step(dt) {
    this.t += dt; this.cool -= dt;
    const slowPart = Math.min(dt,Math.max(0,this.tues));
    for (const k of ['goose', 'tues', 'wide', 'slow']) if (this[k] > 0 && (this[k] -= dt) <= 0) this.say('ends', k);
    // you
    const p = this.p, d = this.dir * (this.f.flip ? -1 : 1) * (this.goosed > 0 ? .55 : 1);
    if (this.f.butter) { p.v += d * this.spd * 3.6 * dt; p.v *= Math.exp(-dt * (d ? .9 : 1.7)); p.v = clamp(p.v, -this.spd * 1.15, this.spd * 1.15); }
    else p.v += (d * this.spd - p.v) * Math.min(1, dt * 22);
    p.x += p.v * dt; if (Math.abs(p.x) > 1) { p.x = Math.sign(p.x); if (Math.abs(p.v) > .5) this.say('bump', p.x); p.v = this.f.butter ? -p.v * .3 : 0; }
    if (!this.live) return;
    if (this.freeze > 0) { if ((this.freeze -= dt) <= 0) this.say('unfreeze'); return; }
    const s = dt - slowPart * .5;
    // the sheep
    const hs={...this.sheep};
    if (this.f.sheep) this.sheepStep(this.sheep, s);
    this.them(s);
    // balls
    for (const b of [...this.balls]) {
      if (!this.live) return;
      let remain = s * this.pace(b);
      if (b.wait > 0) { const d = Math.min(remain,b.wait); b.wait -= d; remain -= d; }
      if (remain <= 0) continue;
      const landed = this.flight(b, remain, (ball,used) => { const h={...hs};if(this.f.sheep)this.sheepStep(h,s-remain+used);this.middle(ball,h); if (this.freeze > 0) return false; }, ball => this.say('wall', ball));
      if (landed) { if (b.vy < 0) this.atYou(b); else this.atThem(b); }
      if (this.freeze > 0) return;
    }
  }
  /* the opponent's move. An online court replaces this */
  them(s) {
    let tgt = null; for (const b of this.balls) if (!b.fake && b.vy > 0 && !(b.wait > 0) && (!tgt || (1 - b.y) / b.vy < (1 - tgt.y) / tgt.vy)) tgt = b;
    const a = this.ai, aim = tgt ? (this.f.drunk ? clamp(tgt.x + tgt.vx * .15, -1, 1) + (tgt.guess - this.land(tgt)) * .5 : tgt.guess) : this.q.x * .985;
    const sp = a.spd * (this.phase?.spd || 1) * (this.goose > 0 ? .5 : 1) * (2 - this.mood) * (this.f.horse ? 1.5 : 1), g = aim - this.q.x;
    this.q.x = clamp(this.q.x + clamp(g, -sp * s, sp * s), -1, 1);
  }
  pace(b) { return 1; }   // how fast this ball's clock runs. An online court hides the journey time here
  middle(b, sheep = this.sheep) {
    if (b.fake) return;
    if (this.f.sheep && Math.abs(b.x - sheep.x) < .2) { b.vx = (b.plan?.sheepSign ?? 1) * (b.plan?.sheepFactor ?? .9) * Math.abs(b.vy); if (b.vy > 0) this.think(b); this.say('sheep', b); }
    if (this.f.gear) { const up = b.plan?.gearUp ?? false, m = up ? 1.4 : .7; b.vy *= m; b.vx *= m; b.geared = m; if(b.vy>0)this.think(b); this.say('gear', { b, up }); }
    if (this.crate && b.vy > 0 && Math.abs(b.x - this.crate.x) < .27) { const c = this.crate; this.crate = null; this.open(c, b); }
    if (this.f.frisk && b.vy < 0 && b.plan?.frisk) { this.freeze = 1.6; this.say('freeze', b); }
  }
  open(c, b) {
    if (c.k === 'wide') this.wide = 14; if (c.k === 'slow') this.slow = 12;
    if (c.k === 'goose') { this.goose = 6; this.think(b); }
    if (c.k === 'two') { const n = { x: b.x, y: b.y, vy: b.vy * .8, vx: -b.vx - .3 * b.vy, id: 5, t: 0, bonus: true }; this.prepare(n); this.think(n); n.guess = clamp(n.guess + .5, -1, 1); this.balls.push(n); }
    this.say('crate', c.k);
  }
  atYou(b) {
    const off = b.x - this.p.x, pw = this.pw;
    if (b.fake) { this.kill(b); this.say('pop', b); return; }
    let nan = false;
    if (Math.abs(off) > pw) {
      if (b.bonus) { this.kill(b); this.say('pop', b); return; }
      if (this.nan > 0) { this.nan = 0; nan = true; this.say('nan', b); } else { this.point(1, b); return; }
    }
    this.rally++; this.hits++;
    const arm = b.arm; b.arm = 0; b.y = 0; b.t = 0; b.mute = false; b.geared = 0; b.smash = false;
    const quality = nan ? 0 : clamp(1 - Math.abs(off) / pw, 0, 1);
    const clean = !nan && arm !== 'early' && quality >= .42;
    this.cleanStreak = clean ? this.cleanStreak + 1 : 0;
    this.bestCleanStreak = Math.max(this.bestCleanStreak, this.cleanStreak);
    if (clean) this.gain(Math.min(5, 1 + this.cleanStreak));
    const steer = nan ? 0 : this.dir * (this.f.flip ? -1 : 1);
    // Directional placement has tangible reward. A controlled centre return can
    // aim for a far corner; a late edge save is less reliable.
    const aim = clamp(off / pw, -1, 1) * .42 + steer * (.62 + .38 * quality) + this.r(-.12,.12) * (1-quality*.6);
    b.vy = this.base * (arm === 'early' ? .72 : 1);
    b.vx = aim * 1.05 * b.vy; b.placement = Math.abs(steer) * quality;
    if (this.trom) { this.trom = false; b.sure = true; b.vy *= 1.5; }
    this.prepare(b); this.think(b); this.lastHit = { t: this.t, b }; this.gain(7);
    const rulesBeforeHit = this.f;
    this.say('hit', { b, off: off / pw, early: arm === 'early', nan, sure: b.sure });
    // Endless may switch the rules in its hit callback. Commit a new flight
    // plan to that announced ruleset before the ball travels, never mid-flight.
    if (this.f !== rulesBeforeHit) { this.prepare(b); this.think(b); }
    if (clean) this.say('clean',{streak:this.cleanStreak,quality,grade:quality>=.78?'perfect':'clean'});
    if (steer && quality > .35) this.say('placement', { x:this.predictIntercept(b,1).x, quality, risk:Math.abs(off/pw) });
    if (arm === 'smash') this.power(b); else if (!nan && arm !== 'early') this.streak = 0;
    if (this.f.turbo && this.hits % 3 === 0) { this.coin = true; this.say('coin'); }
    if (this.crates && !this.crate && this.rally > 2 && this.rand() < .3) { this.crate = { x: this.r(-.8, .8), k: ['wide', 'slow', 'goose', 'two', 'bis', 'bis', 'egg'][Math.floor(this.rand() * 7)] }; this.say('drop', this.crate); }
  }
  atThem(b) {
    let miss = this.f.gap ? Math.abs(b.x - this.gap.x) <= .27 + (b.smash ? .06 : 0) + (this.goose > 0 ? .2 : 0) + (2 - this.mood - 1) * .15 : Math.abs(b.x - this.q.x) > this.qw;
    if (b.sure) miss = true;
    if (miss) { this.point(0, b); return; }
    this.rally++; b.y = 1; b.t = 0; b.geared = 0; b.sure = false; b.smash = false;
    const sm = this.rand() < this.ai.smash * (this.phase?.smash || 1), turbo = this.coin; this.coin = false;
    b.vy = -this.base * (turbo ? 1.55 : sm ? 1.28 : 1);
    const away = this.p.x > 0 ? -1 : 1, x = this.rand() < clamp(this.ai.mean * (this.phase?.mean || 1), 0, 1) ? away * this.r(.3, .95) : this.r(-.9, .9);
    let T = -1 / b.vy; b.vx = (x - b.x) / T; if (this.rand() < (this.phase?.bank ?? .3) && !this.f.drunk) b.vx = (Math.sign(x - b.x) * 2 - x - b.x + 0) / T;   // off the wall, sometimes
    if (Math.abs(b.vx * T) > 2.4) b.vx = Math.sign(b.vx) * 2.4 / T;
    if (this.f.two) for (const o of this.balls) if (o !== b && o.vy < 0 && !(o.wait > 0)) { const ta = o.y / -o.vy; if (Math.abs(ta - T) < .75) { const k = T / (ta + .75); b.vy *= k; b.vx *= k; } }
    this.prepare(b);
    const hush = this.f.hush && this.rand() < (this.phaseStage > 0 ? .48 : .28); b.mute = hush; this.say('back', { b, sm, turbo, hush });
    if (sm || turbo) this.say('tell',{kind:'turbo',b,side:Math.sign(b.x)||1,time:this.predictIntercept(b).time});
    if (hush) { this.say('hush', b); this.say('tell',{kind:'hush',b,side:Math.sign(b.x)||1,time:0}); }
    this.warn(b);
    if (this.f.decoy) { for (const o of [...this.balls]) if (o.fake) this.kill(o); const n = this.rand() < (this.phaseStage > 0 ? .78 : .65) ? this.phaseStage > 0 && this.rand() < .35 ? 2 : 1 : 0; for (let i = 0; i < n; i++) this.balls.push({ x: b.x, y: 1, vy: b.vy * this.r(.85, 1.15), vx: this.r(-1.2, 1.2) * -b.vy, fake: true, id: 8 + i, t: 0 }); if (n) { this.say('decoy', n); this.say('tell', {kind:'fake',b,side:Math.sign(b.x)||1,time:this.predictIntercept(b).time}); } }
    if (this.f.lie) { const side = Math.sign(this.land(b, 0) - this.p.x) || 1, truth = this.rand() < .5; this.say('lie', { side: truth ? side : -side, truth }); this.say('tell',{kind:'lie',b,side:truth ? side : -side,time:0}); }
    if (this.f.gap) this.moveGap();
  }
  kill(b) { const i = this.balls.indexOf(b); if (i >= 0) this.balls.splice(i, 1); }
  point(who, b) {
    if (b.bonus && who === 1) { this.kill(b); return; }
    this.score[who]++; this.live = false; this.balls = []; this.crate = null; this.coin = false; this.gain(who ? 22 : 6); if (who) { this.streak = 0; this.cleanStreak = 0; }
    this.say('point', { who, x: b.x, rally: this.rally, over: this.score[who] >= this.to, smash: b.smash });
  }
}
globalThis.Court = Court;
if (typeof module !== 'undefined') module.exports = Court;
}
