/* Audio Pong 2: the court. Pure rules, no sound, so it can be tested without ears.
   x runs from -1 (left wall) to 1 (right wall). y runs from 0 (your face) to 1 (theirs).
   Everything that happens is announced with say(event, data); game.js turns that into sound. */
'use strict';
/* Swinging is off: the ball comes back when the paddle is in its way, as in classic pong.
   true brings back the timed swing, with its lessons, lines, shop item and trophy. */
globalThis.PONG_SWING ??= false;
/* Where the ball meets the paddle decides where it goes, as in classic pong: the middle sends it
   straight, nearer an edge sends it further to that side. true aims by the direction held instead. */
globalThis.PONG_STEER ??= false;
{
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r());
class Court {
  /* o.f holds the silly rules in force: sheep butter turbo gear gap hush two frisk decoy flip drunk tiny fast lie horse */
  constructor(o) {
    Object.assign(this, { T: 2, w: .24, spd: 1.7, to: 3, say() {}, rand: Math.random, f: {}, opp: {}, smashWin: .17, furyRate: 1, crates: true, assist: 'guide', phases: false, swings: PONG_SWING, steers: PONG_STEER, topSpeed: 1.5 }, o);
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
  get base() { return (1 / this.T) * (this.f.fast ? this.localRules ? 2 : 1.5 : 1) * (this.f.two ? .8 : 1) * Math.min(this.topSpeed, 1 + this.rally * .022) * (this.slow > 0 ? .62 : 1); }
  r(a, b) { return a + this.rand() * (b - a); }
  gain(n) {
    const was=this.fury;
    this.fury=clamp(was+n*this.furyRate,0,100);
    if(was<100&&this.fury>=100&&!(this.localRules&&(this.nan||this.trom)))
      this.say('fury');
  }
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
    if (this.f.frisk && b.vy < 0 && (!this.localRules || !b.bonus)) b.plan.frisk = this.rand() < (this.phaseStage > 0 ? .34 : .22);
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
    this.heldReturn=null;
    this.rally = 0; this.balls = []; this.live = true; this.crate = null; this.freeze = 0; this.lastHit = null;
    this.addServe(mine);
    if (this.f.two) this.addServe(!mine, this.T*.35);
    if (this.f.gap) this.moveGap();
    if(this.rivalShot&&mine&&this.f.gap){
      const b=this.balls[0];
      // The gap is Gerald's decision, not a free ace on a random serve.
      if(Math.abs(this.land(b,1)-this.gap.x)<.4)
        b.vx=((this.gap.x<0?.34:-.34)-b.x)*b.vy;
    }
    this.say('serve', { mine });
    const primary=this.balls[0];
    if(this.rivalShot&&!mine){
      if(primary.mute)this.bell(primary);
      if(this.f.decoy)this.decoys(primary);
    }
    for(const b of this.balls){
      if(b.fake)continue;
      this.warn(b);
      if(b.turbo)this.say('tell',{kind:'turbo',b,side:Math.sign(b.x)||1,time:this.predictIntercept(b).time});
      if(b.vy<0)this.observeFlight?.(b,{serve:true,turbo:b.turbo});
    }
  }
  addServe(fromPlayer,wait=0) {
    const b={
      x:fromPlayer?this.p.x:this.q.x,y:fromPlayer ? .001 : .999,
      vy:fromPlayer?this.base:-this.base,id:this.balls.length,t:0,wait
    };
    b.vx=this.r(-.5,.5)*Math.abs(b.vy);
    if(this.rivalShot&&fromPlayer){
      // A serve is automatic. Put it in play within reach of the actual
      // receiving paddle and let the listener earn the winning return.
      b.opening=true;
      const reach=Math.max(.15,this.ai.spd*(this.phase?.spd||1)*.76/this.base);
      const target=clamp(this.q.x+b.vx/b.vy*.48,this.q.x-reach,this.q.x+reach);
      b.vx=(clamp(target,-.91,.91)-b.x)*b.vy;
    }
    this.prepare(b);
    if(this.rivalShot&&!fromPlayer&&!this.f.two){
      // A successful player can win several rallies on the first hit.
      // Give each rival their own serve, so they can still demonstrate
      // the rule that has just been announced.
      const turbo=!!this.bankedTurbo;
      if(turbo){
        this.bankedTurbo=false;
        b.turbo=true;
        b.vy*=2;
      }
      this.aimReturn(b,{
        target:clamp(b.x+b.vx*b.y/-b.vy,-.9,.9),bank:false,
        hush:false,turbo,placed:false
      });
    }
    this.balls.push(b);
    if(fromPlayer)this.think(b);
    else if(this.localRules)this.releaseReturn(b);
    return b;
  }
  moveGap() {
    let x;
    for (let i = 0; i < 12; i++) { x = this.r(-.8, .8); if (Math.abs(x - this.gap.x) >= .4 && (!this.localRules || Math.abs(x-this.p.x)>.29)) break; }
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
  // In the Officers' match a search stops BOTH balls. Predict on their
  // shared travel clock. Long Tuesday stops with the two balls. A
  // search after this ball has landed cannot delay its arrival.
  searchIntercept(b,path) {
    const wait=Math.max(0,b.wait||0), flight=-b.y/b.vy, arrival=flight+wait;
    const fold=x=>{x=((x+1)%4+4)%4;return x<2?x-1:3-x;};
    const x=path?.x??fold(b.x+b.vx*flight), effects=[];
    const middle=path?.effects?.filter(e=>e.kind!=='frisk')||[];
    const searches=this.balls.filter(k=>!k.fake&&k.plan?.frisk&&k.vy<0&&k.y>.5)
      .map(k=>({k,at:(.5-k.y)/k.vy+Math.max(0,k.wait||0)}))
      .filter(p=>p.at<=arrival).sort((a,b)=>a.at-b.at);
    let stop=Math.max(0,this.freeze);
    // Six seconds of slow play cover three seconds of ordinary travel.
    const clock=travel=>stop+travel+Math.min(travel,Math.max(0,this.tues)*.5);
    for(const {k,at} of searches){
      if(k===b){
        const contact=path?.effects?.find(e=>e.kind==='frisk');
        effects.push({kind:'frisk',time:clock(at),x:contact?.x??fold(b.x+b.vx*(at-wait))});
      }
      stop+=1.6;
    }
    const time=clock(arrival);
    // A sheep and a search share one contact at the half-way line.
    for(const hit of middle){
      const own=effects.find(e=>e.kind==='frisk');
      effects.unshift(own?{...hit,time:own.time}:hit);
    }
    return {x,time,clearance:this.pw-Math.abs(x-this.p.x),accurate:true,uncertain:false,ballId:b.id,effects};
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
    const sharedClock=this.localRules&&this.f.frisk&&!this.f.gear&&end===0;
    if(sharedClock&&!this.f.drunk&&!this.f.sheep)return this.searchIntercept(b);
    const q = { ...b }, h = { ...this.sheep }, effects = [];
    const beforeMid = b.vy < 0 ? b.y > .5 : b.y < .5;
    const movingEffect = beforeMid && !b.fake && (this.f.sheep || this.f.gear || this.f.frisk || b.vy > 0 && this.crate);
    const sharedUncertain = !!(this.f.frisk && this.balls.some(k => k !== b && !k.fake && k.vy < 0 && k.plan?.frisk && k.y > .5));
    // Common flight has a closed form: no per-frame simulation needed.
    if ((!this.f.drunk || b.fake) && !movingEffect) {
      const d = Math.abs((end - b.y) / b.vy), movement = d + Math.max(0,b.wait || 0);
      const freeze=Math.max(0,this.freeze);
      const hold=this.heldReturn?.b===b ? b.wait : 0;
      const slow=Math.max(0,this.tues-(this.localRules?0:freeze+hold));
      const time=freeze+movement+Math.min(movement-hold,slow*.5);
      let x = ((b.x + b.vx*d + 1) % 4 + 4) % 4; x = x < 2 ? x - 1 : 3 - x;
      if(sharedClock)return this.searchIntercept(b,{x,effects});
      return {x,time,clearance:this.pw-Math.abs(x-this.p.x),accurate:!sharedUncertain,uncertain:sharedUncertain,ballId:b.id,effects};
    }
    let elapsed = 0, freeze = Math.max(0, this.freeze), tues = Math.max(0, this.tues), uncertain = false;
    while (elapsed < 45) {
      const dt = Math.min(.0125, Math.abs((end - q.y) / q.vy) / (tues > 0 ? .5 : 1) || .0125);
      elapsed += dt;
      if(this.localRules&&freeze>0){freeze-=dt;continue;}
      if(this.localRules&&this.heldReturn?.b===b&&q.wait>0){
        q.wait=Math.max(0,q.wait-dt);
        continue;
      }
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
    if(sharedClock&&!uncertain)return this.searchIntercept(b,{x:q.x,effects});
    // Another active ball may change the shared freeze or destroy the point.
    if (sharedUncertain) uncertain = true;
    const clearance = this.pw - Math.abs(q.x - this.p.x);
    return { x: q.x, time: elapsed, clearance, accurate: !uncertain, uncertain, ballId: b.id, effects };
  }
  // Decide the speed at release, before making a sound. Never steer a
  // moving ball. Leave a short first reaction and enough travel to reach
  // the shot. With two pitches the earlier return gets first claim on
  // the paddle. Ignore freezes, Tuesday and temporary width for this
  // calculation. They may end, and a search delays both arrivals equally.
  releaseTime(b) {
    if(b.fake||b.bonus||b.vy>=0)return;
    this.giveSpace(b);
    // Do not whistle over the other pitch's last approach. A player who
    // has already heard the smash cue should be able to act on it.
    if(b.plan?.frisk){
      const search=(b.y-.5)/-b.vy+Math.max(0,b.wait||0);
      for(const k of this.balls)if(k!==b&&!k.fake&&!k.bonus&&k.vy<0){
        const difference=k.y/-k.vy+Math.max(0,k.wait||0)-search;
        if(difference>-.22&&difference<.82)b.plan.frisk=false;
      }
    }
  }
  giveSpace(b) {
    const width=this.w*(this.assist==='full'?1.16:1)*(this.f.tiny ? .68 : 1);
    const reaction=this.f.butter ? .35 : .21;
    const speed=this.spd*(this.goosed>0 ? .55 : 1);
    const travel=k=>{
      let d=k.y;
      if(this.f.gear&&k.y>.5)d-=.5*(1-1/(k.plan?.gearUp?1.4:.7));
      return d/-k.vy;
    };
    const other=this.balls.find(k=>k!==b&&!k.fake&&!k.bonus&&k.vy<0);
    const from=other?this.land(other,0):this.p.x;
    const after=other?travel(other)+Math.max(0,other.wait||0):0;
    const wait=Math.max(0,b.wait||0);
    const need=distance=>after+Math.max(other ? .74 : 0,
      reaction+Math.max(0,distance-width*(other?1.05:.8))/speed)-wait;
    // A turbo coin promises twice the speed. If the corner would be
    // out of reach at that speed, choose a closer aim before the strike.
    if(!other&&!this.f.drunk&&!this.f.sheep&&!this.f.gear){
      const d=travel(b);
      const range=width*.8+Math.max(0,d+wait-reaction)*speed;
      if(range>=1+Math.abs(from))return;
      const x=this.land(b,0),target=clamp(x,from-range,from+range);
      if(x!==target){
        const raw=b.x+b.vx*d;
        let aim=raw>1?2-target:raw<-1?-2-target:target;
        if(Math.abs(aim-b.x)>2.4)aim=target;
        b.vx=(aim-b.x)/d;
      }
      return;
    }
    // A slower flight can change where a moving sheep or curved shot
    // lands. Bound those rare retries without moving a target in play.
    for(let attempt=0;attempt<4;attempt++){
      const d=travel(b);
      if(d>=need(1+Math.abs(from))-1e-6)return;
      const wanted=need(attempt===3?1+Math.abs(from):Math.abs(this.land(b,0)-from));
      if(wanted<=d+1e-6)return;
      b.vx*=d/wanted;b.vy*=d/wanted;
    }
  }
  aimInfo(b) {
    const p = this.predictIntercept(b, 0), error = p.x - this.p.x;
    const travel = Math.max(0, Math.abs(error) - this.pw);
    const reaction = this.f.butter ? .23 : .065;
    return { ...p, error, aligned: p.clearance >= 0, reachable: Number.isFinite(p.time) && travel <= Math.max(0,p.time - reaction) * this.spd * (this.localRules&&this.goosed>0 ? .55 : 1) };
  }
  land(b, y = 1) {
    return this.predictIntercept(b, y).x;
  }
  think(b) {
    const a=this.ai,phase=this.phase||{};
    const predicted=this.predictIntercept(b,1).x;
    let pressure=b.smash?1.55:1+(b.placement||0)*.24;
    if(this.rivalShot){
      // A flat, repeated smash is easier to read than a well placed one.
      const quality=b.placement||0;
      const distance=Math.min(1,Math.abs(predicted-this.q.x));
      const reach=quality*(.32+.68*distance);
      if(b.smash)pressure=(this.level===0?1.50:1.34)+.16*distance+reach*.58;
      else if(quality>.35)pressure=1+reach*.40;
      if(b.opening&&this.goose<=0)pressure=.48;
    }
    const e = a.err * (phase.err || 1) * this.mood * (1 + Math.min(15,this.rally) * .035) * pressure + (this.goose > 0 ? .55 : 0);
    b.guessError = gauss(this.rand) * e;
    if(b.opening&&this.rivalShot&&!b.sheep&&this.goose<=0)
      b.guessError=clamp(b.guessError,-this.qw*.84,this.qw*.84);
    b.guess = clamp(predicted + b.guessError, -1, 1);
  }
  swing() {
    if(!this.swings||this.cool>0||!this.live)return;
    this.cool=.28;
    const swingWindow=this.smashWin*(this.assist==='full'?1.18:1);
    let b=null,dt=Infinity,inWindow=false;
    // A free crate ball can cross the paddle just before the scoring
    // shot. If this press fits both, honour the scoring shot's full
    // timing window whichever one came first in the list.
    for(const k of this.balls){
      if(k.fake||k.vy>=0)continue;
      const {time}=this.predictIntercept(k);
      // A local guide can report the exact advance of one cue after
      // an abrupt timing change. It cannot move a ball or make a miss hit.
      const timely=time<=swingWindow||(this.swingAdjustment&&time<=swingWindow+
        clamp(this.swingAdjustment(k),0,.24));
      const scoring=this.localRules&&!k.bonus&&timely;
      if(this.localRules&&k.bonus&&b&&!b.bonus&&inWindow)continue;
      if(time<dt||scoring&&b?.bonus){b=k;dt=time;inWindow=timely;}
    }
    this.say('swing',b?dt:9);
    let hit=this.lastHit;
    const late=h=>h&&!h.b.smash&&(!this.localRules||h.canSmash)&&
      (this.t-h.t<.1||h.cueDelay&&this.t-h.t<.1+h.cueDelay&&
        h.b.vy>0&&this.balls.includes(h.b));
    if(late(hit?.scoring))hit=hit.scoring;
    const onTime=this.localRules&&b&&!b.bonus&&inWindow;
    if(late(hit)&&!(onTime&&(hit.b.bonus||this.t-hit.t>=.1))){
      if(this.localRules)this.streak=hit.streak;
      this.power(hit.b);
      // A later ordinary contact already broke this run of smashes.
      if(hit!==this.lastHit)this.streak=0;
      return;
    }
    if(!b)return;
    if(inWindow)b.arm='smash';
    else if(dt<.5)b.arm='early';
  }
  power(b) {
    b.vy *= 1.42; b.vx *= 1.42; b.smash = true; this.think(b); this.streak++; this.gain(18); this.say('smash', { b, streak: this.streak });
  }
  special(k) {
    if(this.fury<100||!this.live)return false;
    // Never charge twice for one rescue or unstoppable shot. A fresh
    // meter stays full and announces itself once the first is spent.
    if(this.localRules&&(this.nan||this.trom||!['goose','nan','trom','tues'].includes(k)))
      return false;
    this.fury=0;
    if(k==='nan')this.nan=1;
    if(k==='trom')this.trom=true;
    if(k==='goose'||k==='tues')this[k]=6+(this.localRules?Math.max(0,this[k]):0);
    if(k==='goose')for(const b of this.balls)if(b.vy>0&&!b.fake)this.think(b);
    this.say('special',k);
    return true;
  }
  step(dt) {
    // A listener who wants to hear the whole score and rule should get
    // the same remaining special and starting position as someone who skips.
    // Paddle School still allows free movement through spoken instruction.
    if(this.holdBetweenPoints&&!this.live)return;
    this.t += dt; this.cool -= dt;
    // A referee's search or Mum catching a ball gives the player time
    // to move. No temporary benefit runs down while play is stopped.
    const playTime=this.localRules&&(this.heldReturn||this.freeze>0)?0:dt;
    if(this.localRules&&this.goosed>0&&this.live)this.goosed=Math.max(0,this.goosed-playTime);
    const slowPart=Math.min(playTime,Math.max(0,this.tues));
    for(const k of ['goose','tues','wide','slow']){
      if(this[k]>0&&(this[k]-=playTime)<=0)this.say('ends',k);
    }
    // you
    const p = this.p, d = this.dir * (this.f.flip ? -1 : 1) * (this.goosed > 0 ? .55 : 1);
    if (this.f.butter) {
      // Maureen's short taps should carry, then settle before the player
      // needs a second change of direction. Online keeps its original slide.
      const accel=this.localRules?5:3.6;
      const drag=this.localRules?(d?1.4:5.8):(d ? .9 : 1.7);
      p.v=clamp((p.v+d*this.spd*accel*dt)*Math.exp(-dt*drag),-this.spd*1.15,this.spd*1.15);
    }
    else p.v += (d * this.spd - p.v) * Math.min(1, dt * 22);
    p.x += p.v * dt; if (Math.abs(p.x) > 1) { p.x = Math.sign(p.x); if (Math.abs(p.v) > .5) this.say('bump', p.x); p.v = this.f.butter ? -p.v * .3 : 0; }
    if (!this.live) return;
    // A real catch before an opponent's spoken return. Their hands stay at
    // the catch point. The player's paddle and the audio clock keep moving.
    // Long Tuesday can slow the next flight, never a spoken sentence.
    if(this.heldReturn){
      const back=this.heldReturn;
      back.b.wait=Math.max(0,back.b.wait-dt);
      if(back.b.wait===0){
        this.heldReturn=null;
        this.say('back',back);
        this.observeFlight?.(back.b,back);
        if(back.sm||back.turbo)this.say('tell',{kind:'turbo',b:back.b,side:Math.sign(back.b.x)||1,time:this.predictIntercept(back.b).time});
      }
      return;
    }
    if (this.freeze > 0) { if ((this.freeze -= dt) <= 0) this.say('unfreeze'); return; }
    let s=dt-slowPart*.5;
    // Freeze all contacts on the same instant. Half a frame of extra
    // travel used to decide whether the second ball would hit a sheep.
    const searchClock=this.localRules&&this.f.frisk;
    if(searchClock)for(const b of this.balls){
      if(b.fake||!b.plan?.frisk||b.vy>=0||b.y<=.5)continue;
      s=Math.min(s,(.5-b.y)/b.vy+Math.max(0,b.wait||0));
    }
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
      if (this.freeze > 0 && !searchClock || this.rulePending) return;
    }
  }
  /* the opponent's move. An online court replaces this */
  them(s) {
    let tgt = null; for (const b of this.balls) if (!b.fake && b.vy > 0 && !(b.wait > 0) && (!tgt || (1 - b.y) / b.vy < (1 - tgt.y) / tgt.vy)) tgt = b;
    const guard=this.rivalShot&&Number.isFinite(this.guardX)?this.guardX:this.q.x*.985;
    const a = this.ai, aim = tgt ? (this.f.drunk ? clamp(tgt.x + tgt.vx * .15, -1, 1) + (tgt.guess - this.land(tgt)) * .5 : tgt.guess) : guard;
    const sp = a.spd * (this.phase?.spd || 1) * (this.goose > 0 ? .5 : 1) * (2 - this.mood) * (this.f.horse ? 1.5 : 1), g = aim - this.q.x;
    this.q.x = clamp(this.q.x + clamp(g, -sp * s, sp * s), -1, 1);
  }
  pace(b) { return 1; }   // how fast this ball's clock runs. An online court hides the journey time here
  middle(b, sheep = this.sheep) {
    if (b.fake) return;
    if (this.f.sheep && Math.abs(b.x - sheep.x) < .2) { if(this.localRules)b.sheep=true; b.vx = (b.plan?.sheepSign ?? 1) * (b.plan?.sheepFactor ?? .9) * Math.abs(b.vy); if (b.vy > 0) this.think(b); this.say('sheep', b); }
    if (this.f.gear) { const up = b.plan?.gearUp ?? false, m = up ? 1.4 : .7; b.vy *= m; b.vx *= m; b.geared = m; if(b.vy>0)this.think(b); this.say('gear', { b, up }); }
    if (this.crate && b.vy > 0 && Math.abs(b.x - this.crate.x) < .27) { const c = this.crate; this.crate = null; this.open(c, b); }
    if (this.f.frisk && b.vy < 0 && b.plan?.frisk) { this.freeze = 1.6; this.say('freeze', b); }
  }
  open(c, b) {
    if (c.k === 'wide') this.wide = 14; if (c.k === 'slow') this.slow = 12;
    if(c.k==='goose'){this.goose=this.localRules?Math.max(6,this.goose):6;this.think(b);}
    if (c.k === 'two') { const n = { x: b.x, y: b.y, vy: b.vy * .8, vx: -b.vx - .3 * b.vy, id: 5, t: 0, bonus: true }; this.prepare(n); this.think(n); n.guess = clamp(n.guess + .5, -1, 1); this.balls.push(n); }
    this.say('crate', c.k);
  }
  returnAngle(offset,steer,quality) {
    // No chance in it: the same contact always gives the same angle.
    if(!this.steers)return clamp(offset,-1,1)*1.15;
    return clamp(offset,-1,1)*.42+steer*(.62+.38*quality)+this.r(-.12,.12)*(1-quality*.6);
  }
  atYou(b) {
    const off = b.x - this.p.x, pw = this.pw;
    if (b.fake) { this.kill(b); this.say('pop', b); return; }
    let nan = false;
    if (Math.abs(off) > pw) {
      if (b.bonus) { this.kill(b); this.say('pop', b); return; }
      if(this.nan<=0){this.point(1,b);return;}
      this.nan=0;
      nan=true;
      this.say('nan',b);
      if(this.localRules&&this.fury>=100)this.say('fury');
    }
    this.rally++; this.hits++;
    const arm = b.arm; b.arm = 0; b.y = 0; b.t = 0; b.mute = false; b.geared = 0; b.smash = false;
    const quality = nan ? 0 : clamp(1 - Math.abs(off) / pw, 0, 1);
    const clean = !nan && arm !== 'early' && quality >= (this.steers ? .42 : .15);
    this.cleanStreak = clean ? this.cleanStreak + 1 : 0;
    this.bestCleanStreak = Math.max(this.bestCleanStreak, this.cleanStreak);
    if (clean) this.gain(Math.min(5, 1 + this.cleanStreak));
    const steer = nan || !this.steers ? 0 : this.dir * (this.f.flip ? -1 : 1);
    // Directional placement has tangible reward. A controlled centre return can
    // aim for a far corner; a late edge save is less reliable.
    const aim = this.returnAngle(nan&&!this.steers?0:off/pw,steer,quality,arm==='smash');
    b.vy = this.base * (arm === 'early' ? .72 : 1);
    if(this.localRules)b.sheep=false;
    b.vx = aim * 1.05 * b.vy; b.placement = this.steers ? Math.abs(steer) * quality : nan ? 0 : Math.abs(off)/pw;
    if(this.trom&&(!this.localRules||!b.bonus)){
      // The bonus is free. Reserve paid power for a scoring ball, and
      // keep the player's chosen angle when giving it the extra speed.
      this.trom=false;
      b.sure=true;
      b.vy*=1.5;
      if(this.localRules)b.vx*=1.5;
      if(this.localRules&&this.fury>=100)this.say('fury');
    }
    this.prepare(b);
    this.think(b);
    const hit={t:this.t,b,streak:this.streak,canSmash:!nan&&arm!=='early'};
    // Keep the normal 100 ms follow-through unless a *specific* cue
    // was already too late to bring forward on a newly delayed output.
    if(!arm&&!nan&&!b.bonus&&this.swingAdjustment){
      const late=clamp(this.swingAdjustment(b,true),0,.24);
      if(late)hit.cueDelay=late;
    }
    // Preserve a scoring contact if a bonus follows a few frames
    // later. Keep at most one reference, even with repeated crates.
    if(this.localRules&&b.bonus){
      const last=this.lastHit?.b.bonus?this.lastHit.scoring:this.lastHit;
      if(last&&this.t-last.t<.1+(last.cueDelay||0))hit.scoring=last;
    }
    this.lastHit=hit;
    this.gain(7);
    const rulesBeforeHit = this.f;
    this.say('hit', { b, off: off / pw, smashing: arm === 'smash', early: arm === 'early', nan, sure: b.sure });
    // Endless may switch the rules in its hit callback. Commit a new flight
    // plan to that announced ruleset before the ball travels, never mid-flight.
    if (this.f !== rulesBeforeHit) { this.prepare(b); this.think(b); }
    if (clean) this.say('clean',{streak:this.cleanStreak,quality,grade:quality>=.78?'perfect':'clean'});
    if (this.steers ? steer && quality > .35 : b.placement > .5) this.say('placement', { x:this.predictIntercept(b,1).x, quality:this.steers?quality:b.placement, risk:Math.abs(off/pw) });
    if (arm === 'smash' && (!this.localRules || !nan)) this.power(b); else if (this.localRules || (!nan && arm !== 'early')) this.streak = 0;
    if (this.f.turbo && this.hits>(this.turboFrom||0) && (this.hits-(this.turboFrom||0))%3===0) { this.coin = true; this.say('coin'); }
    if (this.crates && !this.crate && this.rally > 2 && this.rand() < .3) { this.crate = { x: this.r(-.8, .8), k: ['wide', 'slow', 'goose', 'two', 'bis', 'bis', 'egg'][Math.floor(this.rand() * 7)] }; this.say('drop', this.crate); }
  }
  throughGap(b) {
    const placement=this.localRules&&b.smash&&b.placement>.35 ? .04 : 0;
    const opening=.27+(b.smash ? .06 : 0)+(this.goose>0 ? .2 : 0)+placement+
      (this.localRules?this.mood-1:1-this.mood)*.15;
    return Math.abs(b.x-this.gap.x)<=opening;
  }
  atThem(b) {
    let miss = this.f.gap ? this.throughGap(b) : Math.abs(b.x - this.q.x) > this.qw;
    if(this.localRules)b.gap=!!(this.f.gap&&miss);
    if (b.sure) miss = true;
    if (miss) { this.point(0, b); return; }
    const placed=b.placement>.35;
    if(this.rivalShot)b.opening=false;
    this.rally++; b.y = 1; b.t = 0; b.geared = 0; b.sure = false; b.smash = false;
    const sm = this.rand() < this.ai.smash * (this.phase?.smash || 1), turbo = this.coin; this.coin = false;
    b.vy = -this.base * (turbo ? this.localRules ? 2 : 1.55 : sm ? 1.28 : 1);
    const away=this.p.x>0?-1:1;
    const target=this.rand()<clamp(this.ai.mean*(this.phase?.mean||1),0,1)?
      away*this.r(.3,.95):this.r(-.9,.9);
    const bank=this.rand()<(this.phase?.bank??.3)&&!this.f.drunk;
    this.prepare(b);
    let hush=this.f.hush&&this.rand()<(this.phaseStage>0?.48:.28);
    this.aimReturn(b,{target,bank,hush,turbo,placed});
    hush=b.mute;
    const T=-1/b.vy;
    if (this.f.two && !this.localRules) for (const o of this.balls) if (o !== b && o.vy < 0 && !(o.wait > 0)) { const ta = o.y / -o.vy; if (Math.abs(ta - T) < .75) { const k = T / (ta + .75); b.vy *= k; b.vx *= k; } }
    if(this.localRules)this.releaseReturn(b);
    const back={b,sm,turbo,hush};
    if(this.f.lie&&this.advice&&this.balls.length===1){
      const side=Math.sign(this.land(b,0)-this.p.x)||1;
      const truth=this.rand()<.5;
      const hold=this.advice({b,truth,side:truth?side:-side});
      if(hold>0){
        b.wait=hold;
        this.heldReturn=back;
        return;
      }
    }
    this.say('back',back);
    if (sm || turbo) this.say('tell',{kind:'turbo',b,side:Math.sign(b.x)||1,time:this.predictIntercept(b).time});
    if(hush)this.bell(b);
    this.warn(b);
    if(this.f.decoy)this.decoys(b);
    if (this.f.lie && !this.advice) { const side = Math.sign(this.land(b, 0) - this.p.x) || 1, truth = this.rand() < .5; this.say('lie', { side: truth ? side : -side, truth }); this.say('tell',{kind:'lie',b,side:truth ? side : -side,time:0}); }
    if (this.f.gap) this.moveGap();
    this.observeFlight?.(b,back);
  }
  aimReturn(b,stroke) {
    const {target,bank,hush}=this.rivalShot&&!b.bonus?
      this.rivalShot(this,b,stroke):stroke;
    const T=-b.y/b.vy;
    const distance=bank?Math.sign(target-b.x)*2-target-b.x:target-b.x;
    b.vx=distance/T;
    if(Math.abs(b.vx*T)>2.4)b.vx=Math.sign(b.vx)*2.4/T;
    b.mute=hush;
  }
  releaseReturn(b) {
    this.releaseTime(b);
    if(this.rivalShot&&!b.bonus&&(this.f.lie||this.foeId==='emp'))
      this.lastTarget=this.land(b,0);
  }
  bell(b) {
    this.say('hush', b);
    this.say('tell',{kind:'hush',b,side:Math.sign(b.x)||1,time:0});
  }
  decoys(b) {
    for(const o of [...this.balls])if(o.fake)this.kill(o);
    let n=this.rand()<(this.phaseStage>0?.78:.65)?this.phaseStage>0&&this.rand()<.35?2:1:0;
    // The coach has just said "Two hollow decoys now." Demonstrate
    // the pair the first time the Director gets the ball in that phase.
    if(this.localRules&&this.foeId==='dir'&&this.phaseStage===1&&!this.directorPair){
      n=2;
      this.directorPair=true;
    }
    for(let i=0;i<n;i++)this.balls.push({
      x:b.x,y:1,vy:b.vy*this.r(.85,1.15),vx:this.r(-1.2,1.2)*-b.vy,
      fake:true,id:8+i,t:0
    });
    if(n){
      this.say('decoy',n);
      this.say('tell',{kind:'fake',b,side:Math.sign(b.x)||1,time:this.predictIntercept(b).time});
    }
  }
  kill(b) { const i = this.balls.indexOf(b); if (i >= 0) this.balls.splice(i, 1); }
  point(who, b) {
    if (b.bonus && who === 1) { this.kill(b); return; }
    if(who===1)this.observeMiss?.(b);
    if(this.holdBetweenPoints){this.cool=0;this.p.v=0;}
    if(this.rivalShot&&this.foeId==='sla'&&who===0&&this.coin&&this.score[who]+1<this.to)
      this.bankedTurbo=true;
    this.score[who]++; this.live = false; this.balls = []; this.crate = null; this.coin = false; this.gain(who ? 22 : 6); if (who) { this.streak = 0; this.cleanStreak = 0; }
    this.say('point', {
      who,x:b.x,rally:this.rally,over:this.score[who]>=this.to,smash:b.smash,
      ...(this.localRules?{
        placed:b.placement>.35,sheep:!!b.sheep,gap:!!b.gap,second:b.id===1&&!b.bonus
      }:{})
    });
  }
}
globalThis.Court = Court;
if (typeof module !== 'undefined') module.exports = Court;
}
