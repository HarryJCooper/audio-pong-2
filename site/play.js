/* Audio Pong 2: turns the court into sound, and buttons into paddling. */
'use strict';
const { play, wait, until, clamp, rnd, pick, warm, more, Stop, now } = PB;
const $ = id => document.getElementById(id), L = PB.lines, seq = (p, n, a = 1) => Array.from({ length: n }, (_, i) => p + (i + a));

// ---------------------------------------------------------------- what is remembered between visits
const KEY = 'pitch-black-audio-pong-2-improved', ORIGINAL_KEY = 'pitch-black-audio-pong-2';
// Fork once. Old game and improved game then have independent progression/settings.
function readSave() { try { const current=localStorage.getItem(KEY); const raw=current===null?localStorage.getItem(ORIGINAL_KEY):current; const v=JSON.parse(raw); return v&&typeof v==='object'&&!Array.isArray(v)?v:{}; } catch (_) { return {}; } }
const save = Object.assign({ prog: 0, best: 0, bis: 0, up: {}, sp: ['goose'], eq: 'goose', tro: {}, n: {}, met: {}, diff: 1, old: 0, com: 1, mus: 1, gfx: 0, cap: 1, end: 0, wall: 0, school: 0, seen: 0, assist: 'guide', replyMood: {} }, readSave());
if(!['off','guide','full'].includes(save.assist))save.assist='guide';
if(!save.replyMood||typeof save.replyMood!=='object')save.replyMood={};
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
store();

// ---------------------------------------------------------------- hands
const held = { L: 0, R: 0 }, taps = []; let onTap = null, C = null, lastSide = 0;
const side = () => held.L && held.R ? lastSide : held.L ? -1 : held.R ? 1 : 0;
function press(k) {
  if (AP.paused) { if (k === 'L') resume(); if (k === 'R') quit(); return; }
  if (k === 'L' || k === 'R') { held[k] = 1; lastSide = k === 'L' ? -1 : 1; } if (C && C.live !== undefined) C.dir = side();
  if (k === 'H') return repeat(); if (k === 'S') return tellScore();
  if (onTap) onTap(k); else taps.push([k, now()]);
}
function release(k) { if (k in held) held[k] = 0; if (C) C.dir = side(); }
/* wait for one of these buttons */
function ask(keys, max) { taps.length = 0; let got = null; onTap = k => { if (keys.includes(k) && !got) got = k; }; return until(() => got, max).then(k => { onTap = null; return k; }); }

// ---------------------------------------------------------------- voices. Each speaker stands somewhere
const AT = { coa: [-.9, -.9], cli: [-2.2, 1.6, .8], pam: [2.2, 1.6, .8], nan: [.7, -1.2], ann: [0, -5, 3], col: [.2, -.8, -.3], gar: [0, -4], rad: [1.8, -.6, .4], esc: [0, -2], baz: [0, -4] };
const FOE = ['far', 'mau', 'sla', 'don', 'meg', 'sis', 'n1', 'n2', 'dir', 'mum', 'emp'];
let cur = null, lastAsk = null, talking = 0;
function where(who) { if (AT[who]) return AT[who]; if (who === 'mum') return [.5, 1.2]; const q = C ? (C.q.x - C.p.x) * 1.6 : 0; return [who === 'n2' ? q + 1.6 : who === 'n1' ? q - 1.6 : q, -3.2]; }
function caption(id) { const l = L[id]; if (l && save.cap) $('cap').textContent = l[1]; }
/* say a line now. Returns its length in seconds, without waiting */
function bark(id, o = {}) {
  // Routine live dialogue is a reaction, not a competing navigation layer.
  if(C?.live&&C._ears&&!o.scripted&&!o.safe) { C._ears.queue(id,o); return 0; }
  const l = L[id]; if (!l || !PB.has(id)) { if (l) PB.get(id); return 0; }
  const who = l[0], inHead = who === 'men' || who === 'pad', p = o.at || (inHead ? 0 : where(who)); if (!o.small) caption(id);
  const s = play(id, inHead && !o.at ? { mode: 'self', g: .95, bus:'speech' } : { mode: 'voice', bus:'speech', x: p[0], z: p[1], y: p[2] || 0, g: o.g || 1.25, ref: 4, wet: .3, rate: o.rate || 1 });
  s.id = id; return s.dur || 0;
}
/* say lines one after another. The middle button skips one */
async function say(...ids) {
  let o = {}; if (typeof ids[ids.length - 1] === 'object') o = ids.pop();
  for (const id of ids) {
    if (!L[id]) { console.warn('no line', id); continue; } await PB.get(id); talking++; let skip = false; if (!o.keep) { taps.length = 0; onTap = k => { if (k === 'A') skip = true; }; }
    const l = L[id], n = [...PB.srcs].length, d = bark(id, {...o,scripted:true}); cur = [...PB.srcs].find(s => s.id === id && !s.dead);
    try { await until(() => skip, d + (o.gap ?? .14)); } finally { talking=Math.max(0,talking-1); if (!o.keep) onTap = null; } if (skip && cur) cur.stop(.05);
  }
}
async function num(n) {
  const ids = []; if (n >= 100) { const h = Math.min(19, Math.floor(n / 100)); ids.push('n' + String(h).padStart(2, '0'), n % 100 ? 'nh' : 'nhx'); n %= 100; if (!n) return say(...ids, { gap: 0 }); }
  if (n < 20) ids.push('n' + String(n).padStart(2, '0')); else { ids.push('n' + Math.floor(n / 10) * 10); if (n % 10) ids.push('n0' + n % 10); } await say(...ids, { gap: -.12 });
}
function repeat() { if (lastAsk && !talking && !(C && C.live)) lastAsk(); }
function tellScore() { if (C && C.score && !C.duo) { const id = 'sc' + Math.min(4, C.score[0]) + Math.min(4, C.score[1]); bark(id, { at: AT.cli }); } }
const critical = new Set(['wallk','twack','twacks','thud0','thud1','thud2','swoosh','swoosh2','sock','smash','brown','spark','gearup','geardn','bump','bell','whistle','b_fake','b_sch','fury','coin','honk0','flap','slowup','slowdn','poof']);
const fx = (n, o = {}) => play(n, { mode: o.x === undefined ? 'self' : 'world', ...(critical.has(n)||n.startsWith('b_')?{cue:true}:{}), ...o });
const priority = p => PB.setRallyPriority?.(clamp(p,0,1));
let mus = null; function music(n, v = .5) { if (mus && mus.n === n && !mus.dead) return PB.musVol(v); if (mus) mus.stop(.6); PB.musVol(v, .05); mus = n && PB.has(n) ? play(n, { mode: 'music', loop: true, top: 1, g: 1 }) : null; }
let bed = null; function place(n, v = 1) { if (bed) bed.stop(.5); bed = n ? play(n, { mode: 'bed', loop: true, g: v }) : null; }

// ---------------------------------------------------------------- trophies
const TRO = Object.keys(L).filter(k => /^z_[a-z]+$/.test(k) && !['z_n', 'z_got'].includes(k)).map(k => k.slice(2)), won = [];
function trophy(k) { if (save.tro[k]) return; save.tro[k] = 1; store(); won.push(k); }
const count = (k, n = 1) => (save.n[k] = (save.n[k] || 0) + n);
async function giveTrophies() { while (won.length) { const k = won.shift(); await warm(['z_got', 'z_' + k]); fx('jtro', { g: .6 }); await wait(.5); await say('z_got', 'z_' + k); } }
function earn(n) { save.bis += n; count('bis', n); store(); hud(); }

// ---------------------------------------------------------------- the screen: a scoreboard nobody in Dusklight can see
const LABEL = { game: ['Left', 'Swing', 'Right', 'Special'], menu: ['Left', 'Choose', 'Right', 'Back'], pick: ['Left', 'Repeat', 'Right', ''], next: ['Left', 'Middle', 'Right', ''], skip: ['', 'Skip', '', ''], shop: ['Left', 'Buy', 'Right', 'Leave'], wall: ['Left', 'Swing', 'Right', 'Who is left?'], ball: ['Left', '', 'Right', ''] };
function mode(m) { const l = LABEL[m]; ['L', 'A', 'R', 'U'].forEach((k, i) => { const b = $('k' + k); b.firstChild.textContent = l[i]; b.disabled = !l[i]; }); $('pad').dataset.m = m; $('meter').style.width = '0'; }
function hud() {
  const s = C && C.score && C.board !== 0 ? C.score : null; $('sa').textContent = s ? s[0] : ''; $('sb').textContent = s ? s[1] : '';
  $('who').textContent = C && C.label || ''; $('meter').style.width = C && C.fury ? C.fury + '%' : '0'; $('kU').classList.toggle('hot', !!(C && C.fury >= 100));
}

// ---------------------------------------------------------------- the ears: draws a court in sound
class Ears {
  /* skin: which beep. foe: which voice sits at the far end */
  constructor(c, o = {}) {
    Object.assign(this, { c, skin: 'sch', roll: 'roll', steps: 'step', spark: 1, ow: 0, ows: seq('o', 12) }, o); this.t = 0; this.nb = new Map(); this.rolls = new Map(); this.sq = null; this.qx = 0; this.owT = 0; this.busy = 0; this.guides=new Map(); this.reactions=[]; this.recent=new Map(); this.speech=null; this.tellT=new Map(); this.focusBall=null; c._ears=this;
    this.tick = (dt, t) => this.frame(dt, t); PB.ticks.add(this.tick);
  }
  /* The trick from the first game, turned up: a real court is so long and thin that the ball is always "roughly in front".
     So the angle is stretched. A paddle's width out is already well to the side, and two is right beside your ear. */
  spot(x, y) { const o = x - this.c.p.x, a = Math.sign(o) * Math.min(1, Math.pow(Math.abs(o) / 1.05, .72)) * 1.55, r = 1 + y * 2.4; return { x: Math.sin(a) * r, z: -Math.cos(a) * r, o, bal: clamp(o / 1.3, -.85, .85) }; }   // bal: leans the sound further over, so how far matters as well as which side
  far(x, r = 4.2) { const a = clamp((x - this.c.p.x) * .75, -1.35, 1.35); return { x: Math.sin(a) * r, z: -Math.cos(a) * r }; }
  loopAt(k, n, p, g, urgent=false) { let s = this.rolls.get(k); if (!s || s.dead) { if (!PB.has(n)) return; s = play(n, { loop: true, g, ...(urgent?{cue:true}:{}), ...p }); this.rolls.set(k, s); } s.x = p.x; s.z = p.z; s.bal = p.bal; s.g = g; return s; }
  drop(k) { const s = this.rolls.get(k); if (s) { s.stop(.06); this.rolls.delete(k); } }
  // A projection is a separate auditory marker. The real ball's beep and roll
  // never pan to the projection, so the listener can still track bounce/curve.
  incoming() {
    const c=this.c;
    return c.live?c.balls.filter(b=>!b.fake&&b.vy<0&&!(b.wait>0)).map(b=>({b,info:c.aimInfo?.(b)||{x:c.land(b,0),time:b.y/-b.vy,error:c.land(b,0)-c.p.x,aligned:Math.abs(c.land(b,0)-c.p.x)<c.pw*.90,accurate:true}})).sort((a,b)=>a.info.time-b.info.time):[];
  }
  queue(id,o={}) {
    if(!id||!L[id]||this.reactions.some(q=>q.id===id)||(this.recent.get(id)||-99)+6>now())return;
    const q={id,o,expires:now()+8,duration:Infinity};this.reactions.push(q);if(this.reactions.length>5)this.reactions.shift();
    PB.get(id).then(b=>{q.duration=b?b.duration/(o.rate||1):Infinity;}).catch(()=>{});
  }
  react(t,incoming) {
    this.reactions=this.reactions.filter(q=>q.expires>t);
    const first=incoming[0], c=this.c;
    const outbound=c.balls.filter(b=>!b.fake&&!(b.wait>0)&&b.vy>0);
    const safe=first?Math.max(0,first.info.time-.70):(outbound.length?Math.min(...outbound.map(b=>(1-b.y)/b.vy))+.2:0);
    if(this.speech&&!this.speech.dead&&safe<.10){this.speech.stop(.06);this.speech=null;}
    if(this.fairnessSpeech&&!this.fairnessSpeech.dead||this.speech&&!this.speech.dead||talking||!c.live||c.freeze>0)return;
    const i=this.reactions.findIndex(q=>q.duration+.1<safe);
    if(i<0)return;
    const q=this.reactions.splice(i,1)[0];this.recent.set(q.id,t);
    bark(q.id,{...q.o,safe:true});if(q.id==='k_fury'){save.met.fury=1;store();}this.speech=[...PB.srcs].find(s=>s.id===q.id&&!s.dead);
  }
  guide(b,info,t,quiet) {
    const c=this.c,assist=c.assist||save.assist;
    let state=this.guides.get(b);if(!state){state={aligned:false,next:0,lastIn:false,urgent:false,smash:false};this.guides.set(b,state);}
    if(!state.lastIn){state.next=0;state.aligned=false;state.urgent=false;state.smash=false;}
    state.lastIn=true;
    const e=info.x-c.p.x, accurate=info.accurate!==false&&!info.uncertain;
    // Hysteresis preserves an alignment tone while sliding/physics makes
    // tiny boundary fluctuations. A sheep crossing or unknown deflection is not a promise.
    state.aligned=accurate&&Math.abs(e)<c.pw*(state.aligned?.98:this.spark>1?.94:.84);
    if(assist==='off'||quiet||c.freeze>0)return;
    if(accurate&&t>=state.next){
      state.next=t+(assist==='full'||this.spark>1?.22:state.aligned?.32:.48);
      if(state.aligned)fx('spark',{x:0,z:-1.1,g:assist==='full'?.52:.45,rate:1.05,wet:.025,cue:true});
      else {const q=this.spot(info.x,0);fx('move',{...q,g:assist==='full'?.36:.27,rate:e<0?.75:1.2,wet:.02,cue:true});}
    }
    if(info.time<=.40&&!state.urgent){state.urgent=true;fx('heart',{mode:'self',g:.37,rate:1.9,cue:true,wet:0});}
    if(info.time<=Math.max(.12,c.smashWin)&&!state.smash){
      state.smash=true;
      const pos=state.aligned?{x:0,z:-.7}:this.spot(accurate?info.x:b.x,0);
      fx('spark',{...pos,g:.61,rate:1.8,cue:true,wet:0});
    }
  }
  frame(dt, t) {
    const c = this.c; if (AP.hook) AP.hook(c, dt); c.step(dt); hudTick();
    const incoming=this.incoming(), first=incoming[0];
    priority(first&&c.freeze<=0?clamp((.85-first.info.time)/.45,0,1):0);
    if(first&&first.info.time<=.46&&this.fairnessSpeech&&!this.fairnessSpeech.dead){this.fairnessSpeech.stop(.04);this.fairnessSpeech=null;}
    // Tell/panning remain attached to the actual ball, including double-ball rounds.
    this.focusBall=first?.b||null;this.react(t,incoming);
    if (Math.abs(c.p.v) > .35) { const s = this.loopAt('sq', 'squeak', { x: 0, z: -.6 }, .16); if (s) s.speed(.8 + Math.abs(c.p.v) * .25); } else this.drop('sq');
    if (c.live && !c.wallMode && Math.abs(c.q.x - this.qx) > .17) { this.qx = c.q.x; const p = this.far(c.q.x); fx(c.f.horse || c.goose > 0 ? 'stepm' : this.steps, { ...p, g: .5, rate: rnd(.85, 1.15) }); }
    const seen = new Set();
    if (c.live) for (const b of c.balls) {
      if (b.wait > 0) continue; seen.add(b);
      const p = this.spot(b.x, b.y), inb = b.vy < 0, quiet = b.mute && b.y < .7 && b.y > .28, o = Math.abs(p.o), w = c.pw;
      const roll = this.loopAt(b, this.roll, p, quiet || b.fake ? 0 : (this.roll === 'scream2' ? .4 : .3) * (inb ? 1 : .55), !b.fake); if (roll) roll.speed((inb ? 1.35 - .6 * b.y : .7) * (c.tues > 0 ? .55 : 1));
      if (t >= (this.nb.get(b) || 0) && !quiet && c.freeze <= 0) {
        const gap = inb ? .085 + .26 * b.y : .3 + .06 * b.y; this.nb.set(b, t + gap * (c.tues > 0 ? 1.5 : 1));
        const hi = b.id === 1 || b.bonus ? 1.5 : 1, r = (inb ? 1.75 - .85 * b.y : .72) * hi * (c.f.two && b.id === 0 ? .85 : 1);
        fx(b.fake ? 'b_fake' : 'b_' + this.skin, { ...p, rate: r, g: (b.fake ? .40 : inb ? .72 + .3 * Math.min(1, o) : .4), wet: .10,cue:!b.fake,...(b.fake?{bus:'effects'}:{}) });
        // The guide pulses on a separate clock, not each raw beep.
      }
      if(b===this.focusBall&&this.spark)this.guide(b,first.info,t,quiet);
      else if(!inb&&this.guides.has(b))this.guides.get(b).lastIn=false;
    }
    for (const b of this.guides.keys())if(!seen.has(b))this.guides.delete(b);
    for (const k of this.rolls.keys()) if (typeof k === 'object' && !seen.has(k)) { this.drop(k); this.nb.delete(k); }
    if (c.f.gap && c.live) this.loopAt('gap', 'rattle', this.far(c.gap.x, 3), .75); else this.drop('gap');
    if (c.crate && c.live) this.loopAt('crate', 'jingle', this.far(c.crate.x, 2.4), .3); else this.drop('crate');
    if (c.f.horse && c.live) this.loopAt('horse', 'hooves', this.far(c.q.x), .6); else this.drop('horse');
    if (c.goose > 0 && c.live) { if (t > (this.honkT || 0)) { this.honkT = t + rnd(.3, .8); fx('honk' + Math.floor(rnd(0, 3)), { ...this.far(c.q.x + rnd(-.3, .3), 3.4), g: .8, rate: rnd(.85, 1.2) }); } }
    if (c.f.sheep && c.live && t > (this.baaT || 0)) { this.baaT = t + 2.6; fx('baa' + Math.ceil(rnd(0, 3)), { ...this.far(c.sheep.x, 2.4), g: .5 }); }
  }
  ouch(b, p = .22) { const t = now(); if (this.ow && t > this.owT && Math.random() < p * this.ow) { const id = pick(this.ows); this.owT = t + 2.2; const s = this.spot(b.x, b.y); bark(id, { at: [s.x, s.z], small: 1, g: 1 }); } }
  /* sounds that every match shares */
  on(e, d) {
    const c = this.c;
    if(e==='tell'&&d){
      const t=now(), k=d.kind, b=d.b, p=b?this.spot(b.x,b.y):this.far(c.q.x);
      if((this.tellT.get(k)||-99)+.24<=t){
        this.tellT.set(k,t);
        // Existing unmistakable cues are repeated only when the event occurs,
        // while predicted changes are announced early enough to respond.
        if(k==='gear') fx(d.up?'gearup':'geardn',{...p,g:.72,rate:.82,cue:true});
        if(k==='sheep') fx('baa1',{...this.far(c.sheep.x,2.4),g:.78,rate:.94,cue:true});
        if(k==='frisk') fx('rustle',{...p,g:.52,rate:.95,cue:true});
        if(k==='fake') fx('b_fake',{...p,g:.48,rate:.74,cue:true});
        if(k==='lie') fx('rustle',{x:.52,z:1.2,g:.44,cue:true}); // never discloses truth
        // The existing heavy return (twacks) already tells you a fast shot has launched.
        if(save.cap){const hints={hush:'Bell: memorise the incoming path.',fake:'Hollow beeps are decoys.',lie:'Trust the actual ball and projected guide, not Mother.',gear:d.up?'Gearbox: speeding up.':'Gearbox: slowing down.',sheep:'Sheep: prepare for a possible deflection.',frisk:'Search ahead: wait if the ball stops.',turbo:'Fast return: get lined up early.'};if(hints[k])$('cap').textContent=hints[k];}
      }
    }
    if(e==='phase'&&d){
      if(this.phaseKey!==d.id+'-'+d.stage){this.phaseKey=d.id+'-'+d.stage;fx('stamp',{x:0,z:-2,g:.64,cue:true});if(save.cap)$('cap').textContent=[d.name,d.rule].filter(Boolean).join(' — ');}
    }
    if(e==='clean'&&d){
      if(d.streak>0&&d.streak%3===0){fx('brown',{x:0,z:-.8,g:.7,rate:1.18,cue:true});}
      else if(d.grade==='perfect'){fx('ok',{x:0,z:-1,g:.22,rate:1.42,cue:true});}
    }
    if(e==='placement'&&d&&d.quality>=.75)fx('ok',{...this.far(d.x,3),g:.23,rate:1.15,wet:.05,cue:true});
    if (e === 'swing') { fx(Math.random() < .5 ? 'swoosh' : 'swoosh2', { g: .5, rate: rnd(.95, 1.15) }); }
    if (e === 'hit') { fx(d.early ? 'sock' : 'thud' + Math.floor(rnd(0, 3)), { x: d.off * .7, z: -.8, g: 1.05, rate: 1 - .12 * Math.abs(d.off) }); if (d.nan) { bark('su_sv'); } if (d.sure) fx('brown', { x: 0, z: -1.5, g: .9 }); this.ouch(d.b); }
    if (e === 'smash') { fx('smash', { x: 0, z: -.9, g: 1.1 }); buzz(35); this.ouch(d.b, .7); count('smash'); if (save.n.smash >= 50) trophy('smash'); if (d.streak === 3) bark('k_streak'); }
    if (e === 'back') { fx(d.sm || d.turbo ? 'twacks' : 'twack', { ...this.far(c.q.x), g: .95 }); this.ouch(d.b, .15); }
    if (e === 'wall') { fx('wallk', { ...this.spot(d.x, d.y), g: d.fake ? .2 : .7 }); }
    if (e === 'bump') fx('bump', { x: d * 1.2, z: -.3, g: .7 });
    if (e === 'fury') { fx('fury', { g: .55 }); if (!save.met.fury) this.queue('k_fury',{g:1.1}); }
    if (e === 'sheep') { fx('baa' + Math.ceil(rnd(0, 3)), { ...this.far(c.sheep.x, 2), g: 1.1, rate: 1.2,cue:true }); fx('sock', { ...this.far(c.sheep.x, 2), g: .6 }); }
    if (e === 'coin') fx('coin', { ...this.far(c.q.x), g: .9 });
    if (e === 'gear') fx(d.up ? 'gearup' : 'geardn', { ...this.spot(d.b.x, .5), g: .9 });
    if (e === 'hush') { fx('bell', { x: 0, z: -4, y: 3, g: .9, wet: .65, cue:true }); }
    if (e === 'decoy') fx('suits', { x: 0, z: -4, g: .5,cue:true });
    if (e === 'freeze') fx('whistle', { x: -1, z: -2, g: .6 });
    if (e === 'pop') fx('poof', { ...this.spot(d.x, 0), g: .5 });
    if (e === 'drop') fx('crate', { ...this.far(d.x, 2.4), g: .35, rate: 1.4 });
    if (e === 'crate') { fx('crate', { x: 0, z: -2, g: .8 }); const v = { wide: 'a_wide', slow: 'a_slow', goose: 'a_gs', two: 'a_two', bis: 'a_bis', egg: 'a_egg' }[d]; bark(v); if (d === 'bis') { earn(3); fx('crunch', { g: .5 }); } if (d === 'egg') { fx('chick', { x: 0, z: -2, g: .8 }); earn(1); } }
    if (e === 'special') { count(d); if (d === 'goose') { bark('a_gs'); fx('flap', { x: 0, z: -1.5, g: .9 }); fx('honk0', { x: 0, z: -.8, g: 1 }); if (save.n.goose >= 10) trophy('goose'); } if (d === 'nan') bark('a_nan'); if (d === 'tues') { bark('a_tu'); fx('slowdn', { g: .5 }); PB.slow(true); } if (d === 'trom') { bark('a_tb'); fx('wah', { g: .6 }); } buzz(60); }
    if (e === 'ends' && d === 'tues') { PB.slow(false); fx('slowup', { g: .4 }); }
    if (e === 'point') { priority(0);if(this.fairnessSpeech&&!this.fairnessSpeech.dead)this.fairnessSpeech.stop(.04);this.fairnessSpeech=null;if(this.speech&&!this.speech.dead)this.speech.stop(.04);this.speech=null; PB.slow(false); fx(d.who ? 'down' : 'up', { g: .5 }); if (d.rally >= 20) trophy('rally'); }
  }
  end() { priority(0);this.reactions.length=0;if(this.fairnessSpeech&&!this.fairnessSpeech.dead)this.fairnessSpeech.stop(.04);if(this.speech&&!this.speech.dead)this.speech.stop(.05);delete this.c._ears;PB.ticks.delete(this.tick); for (const k of [...this.rolls.keys()]) this.drop(k); PB.slow(false); }
}
let hudT = 0; function hudTick() { const t = now(); if (t - hudT > .15) { hudT = t; hud(); } }
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
function newCourt(o) {
  const D = DIFF[save.diff], u = save.up, c = new Court({ T: 2.2 * D.T, w: D.w * (1 + .1 * (u.w || 0)), spd: 1.7 * (1 + .1 * (u.g || 0)), smashWin: D.smashWin * (1 + .12 * (u.s || 0)), furyRate: 1 + .25 * (u.f || 0), ...o, f: { ...(o.f || {}) }, assist:o.assist||save.assist }); c.dir = side(); return C = c;
}
/* buttons during play */
function hands(c) { c.dir=side(); taps.length = 0; onTap = k => { if (!c.live) return; if (k === 'A') c.swing(); if (k === 'U') { if (!c.special(save.eq)) fx('no', { g: .3 }); } }; }

// ---------------------------------------------------------------- a match
const VO = {};                                             // every line of an opponent, sorted
for (const f of FOES) { const own = Object.keys(L).filter(k => k.startsWith(f.id + '_')), g = r => own.filter(k => r.test(k)); VO[f.id] = { all: own, p: g(/_p\d$/), l: g(/_l\d$/) }; }
const COM = [...seq('cp', 8), ...seq('pp', 8), ...seq('cq', 6), ...seq('pq', 6), ...seq('cr', 4), ...seq('pr', 4), 'cm1', 'cm2'];
const FX = () => Object.keys(PB.index.main).filter(k => !L[k] && !/^(a_(?!tb|tu|nan|gs|wide|two|slow|bis|egg)|u_)/.test(k));
const ROOM = { far: [.9, .25, 3000], mau: [.5, .3, 5000], sla: [.7, .3, 5000], don: [1, .35, 5500], meg: [2.6, .45, 2600], sis: [4.2, .5, 3500], off: [.35, .15, 5000], dir: [.6, .3, 7000], mum: [.35, .25, 3500], emp: [3, .45, 4000], cln: [2, .35, 5000], wal: [.6, .3, 4000], end: [1.6, .35, 4500], sch: [.5, .2, 5000] };
async function match(i, o = {}) {
  const F = FOES[i], id = F.id, D = DIFF[save.diff], V = VO[id], again = o.again||o.quick, lines = [...V.all, ...V.p, ...V.l, ...COM, ...Object.keys(L).filter(k=>k.startsWith('phase_'+id+'_')), ...seq('o', 12), ...(id === 'cln' ? seq('e', 12) : [])];
  mode('skip'); C = null; hud(); $('cap').textContent = F.at; music(null); place(null); await PB.getPack(id); await warm([...FX(), 'a_' + id, 'u_' + id, 'b_' + id, ...lines], true); PB.setRoom(...ROOM[id]);
  place('a_' + id, 1); music('u_' + id, .55); if (!o.mute) PB.getPack((FOES[i + 1] || FOES[0]).id).catch(() => {});
  if (!again) { fx('jin', { g: .5 }); fx('c_cheer', { mode: 'bed', g: .35 }); await say(id + '_in'); if (id === 'cln') { await say('cln_hi', 'cln_hi2', 'cln_q1', 'cln_q2', 'cln_q3'); } else await say(...[id + '_hi', id + '_hi2'].filter(k => L[k])); }
  if (!o.quick && (!save.met[id] || !again && !o.house)) { save.met[id] = 1; store(); await say(id + '_h'); }
  // insults
  let mood = !o.house&&again?(save.replyMood[id]||1):1; if (!o.house&&!again&&!o.quick) {
    PB.musVol(.25); fx('jins', { g: .4 }); await say(id + '_ins'); if (!save.met.ins) { save.met.ins = 1; store(); await say('k_choose'); }
    const good = Math.random() < .5 ? 'L' : 'R', a = good === 'L' ? '_cg' : '_cb', b = good === 'L' ? '_cb' : '_cg';
    mode('pick'); const read = lastAsk = async () => { $('cap').innerHTML = ''; const q = (k, t) => { const e = document.createElement('p'), s = document.createElement('b'); s.textContent = k + ' '; e.append(s, L[id + t][1]); $('cap').append(e); }; await say(id + a, { at: [-1.4, -.2], keep: 1, g: 1.4 }); if (!got) await say(id + b, { at: [1.4, -.2], keep: 1, g: 1.4 }); if (save.cap) { $('cap').textContent = ''; q('Left:', a); q('Right:', b); } };
    let got = null; onTap = k => { if (k === 'L' || k === 'R') got = got || k; if (k === 'A' && !talking) read().catch(() => {}); };
    read().catch(() => {}); await until(() => got); onTap = null; lastAsk = null; if (cur) cur.stop(.05); await until(() => !talking, 6); mode('skip');
    if (got === good) { mood = 1.22; fx('c_ooh', { mode: 'bed', g: .5 }); count('wit'); if (save.n.wit >= 5) trophy('wit'); await say(...[id + '_rg', id + '_rg2'].filter(k => L[k])); fx('c_laugh', { mode: 'bed', g: .4 }); }
    else { mood = .95; await say(id + '_rb'); fx('c_laugh', { mode: 'bed', g: .35 }); }
    save.replyMood[id]=mood;store();
  }
  // play
  mode('game'); const f = { ...F.f, ...(o.f || {}) }; let last = null, sheepHit = 0, laughT = 0;
  let ears;const earlyEvents=[];
  const c = newCourt({ T: F.T * D.T, to: o.to || F.to || 3, f, foeId:id, phases:o.house||o.quick?false:F.phases, scriptedRules:!o.house&&!o.quick&&(id==='emp'||id==='cln'), assist:o.assist||save.assist, opp: { ...F.opp, err: F.opp.err * D.err }, say: (e,d)=>ears?on(e,d):earlyEvents.push([e,d]) });
  c.mood = mood; c.label = F.name; if (mood > 1.1) c.fury = 50; if (o.f && o.f.goose) { c.fury = 100; c.furyRate = 5; } if (f.gap && id !== 'meg') c.ai.w = 1;
  ears = new Ears(c, { skin: id, spark: save.up.e ? 2 : save.diff === 2 ? 1 : 1, steps: id === 'meg' ? 'stepm' : 'step', roll: id === 'cln' ? 'scream2' : 'roll', ow: f.col ? 5 : id === 'cln' ? 2.4 : 1, ows: id === 'cln' ? seq('e', 12) : seq('o', 12) });
  const quip = (k, gap = 3.5) => { const t = now(); if (t < laughT || !L[k]) return; laughT = t + gap; bark(k, { g: id === 'mum' || gap === 0 ? 1.15 : .85 }); };
  function on(e, d) {
    ears.on(e, d);
    if (e === 'sheep') { sheepHit++; if (Math.random() < .4) quip('far_g' + (Math.random() < .5 ? 1 : 2), 6); }
    if (e === 'coin' && id === 'sla') quip(pick(['sla_g1', 'sla_g2']), 5);
    if (e === 'gear' && id === 'don' && Math.random() < .35) quip(d.up ? 'don_g1' : 'don_g2', 6);
    if (e === 'gap' && id === 'meg' && Math.random() < .3) quip(pick(['meg_g1', 'meg_g2']), 7);
    if (e === 'hush' && id === 'sis') quip(pick(['sis_g1', 'sis_g2']), 4);
    if (e === 'decoy' && id === 'dir' && Math.random() < .4) quip(pick(['dir_g1', 'dir_g2']), 7);
    if (e === 'freeze') { quip(pick(['off_g1', 'off_g2']), 0); fx('rustle', { x: 0, z: -1.6, g: .7 }); }
    if (e === 'unfreeze') quip('off_g3', 0);
    if (e === 'lie' && id === 'mum') {
      // Her deception must be delivered with the shot, never queued until
      // the point is over. It is speech, not a protected directional ball cue.
      if(now()>laughT){
        laughT=now()+1.2;
        if(ears.speech&&!ears.speech.dead)ears.speech.stop(.04);
        if(ears.fairnessSpeech&&!ears.fairnessSpeech.dead)ears.fairnessSpeech.stop(.04);
        const k=d.side<0?'mum_g3':'mum_g4';
        bark(k,{g:1.03,safe:true,rate:1.12});
        ears.fairnessSpeech=[...PB.srcs].find(s=>s.id===k&&!s.dead);
        if(Math.random()<.16)ears.queue('mum_g5',{g:.85});
      }
    }
    if (e === 'back' && id === 'emp' && Math.random() < .16) { fx('trumpet', { x: rnd(-2, 2), z: -3, g: .6 }); quip('emp_g1', 8); }
    if (e === 'back' && c.rally === 12 && save.com) { bark(pick([...seq('cr', 4), ...seq('pr', 4)]), { g: .9 }); fx('c_ooh', { mode: 'bed', g: .3 }); }
    if (e === 'special' && d === 'goose' && save.com && Math.random() < .3) ears.queue('cd');
    if (e === 'point') last = d;
  }
  for(const [e,d] of earlyEvents)on(e,d);
  let mine = true; PB.musVol(.05, 1);
  // At most one routine quip after the score, only if the whole joke fits.
  // Scripted rule changes, major introductions and endings keep their full lines.
  async function pointLine(k,deadline) {
    if(!L[k])return false;
    const b=await PB.get(k);if(!b||now()+b.duration+.04>deadline)return false;
    await say(k,{gap:.03});return true;
  }
  for (;;) {
    // the last two bring their own programme
    const n = c.score[0] + c.score[1];
    const oldPhase=c.phaseStage;c.updatePhase?.();
    if(c.phaseStage!==oldPhase&&c.phaseStage>=0){
      const phaseLine='phase_'+id+'_'+c.phaseStage;
      if(L[phaseLine])await say(phaseLine);
    }
    if (id === 'emp' && !o.house) {
      if (n === 2) { await say('emp_g2'); c.f.flip = 1; } if (n === 3) { await say('emp_g4'); c.f.flip = 0; }
      if (n === 4) { await say('emp_g3'); fx('neigh', { x: 1, z: -3 }); c.f.horse = 1; await wait(.6); } if (n === 6) { c.f.horse = 0; await say('emp_g2'); c.f.flip = 1; } if (n === 7) { await say('emp_g4'); c.f.flip = 0; c.f.horse = 1; }
    }
    if (id === 'cln' && !o.house && n) { const k = ['sheep', 'turbo', 'hush', 'gear'][(n - 1) % 4]; for (const z of ['sheep', 'turbo', 'hush', 'gear']) c.f[z] = 0; c.f[k] = 1; await say('cln_g' + ((n - 1) % 4 + 1)); }
    hands(c); PB.musVol(.05, .6); last = null; await wait(.15); fx('thud0', { ...(mine ? { x: 0, z: -1 } : ears.far(c.q.x)), g: .7 }); c.serve(mine); await until(() => last); onTap = null; hud(); PB.musVol(.3, .3);
    const me = last.who === 0, over = last.over, deadline=now()+2.8; priority(0); fx(me ? 'c_cheer' : 'c_aww', { mode: 'bed', g: me ? .5 : .42 }); buzz(me ? 20 : 90); await wait(.45);
    if (over) break;
    if(c.score[0]<5&&c.score[1]<5)await pointLine('sc'+c.score[0]+c.score[1],deadline);
    if(!o.quick&&now()<deadline-.25){
      const v=me?V.l:V.p;
      const isMatchPoint=Math.max(...c.score)===c.to-1;
      const candidates=save.com&&isMatchPoint?[c.score[0]>=c.score[1]?'cm1':'cm2']:save.com&&Math.random()<.6?(me?seq('cp',8).concat(seq('pp',8)):seq('cq',6).concat(seq('pq',6))):v;
      // A long quip is not truncated mid-sentence. Brief reactive lines may
      // use spare time; expired live comments are discarded before serve.
      for(const k of [...new Set([...(candidates.length?[pick(candidates)]:[]),...ears.reactions.filter(q=>q.expires>now()).map(q=>q.id)])]){
        if((ears.recent.get(k)||-99)+6>now())continue;
        if(await pointLine(k,deadline)){if(k==='k_fury'){save.met.fury=1;store();}ears.recent.set(k,now());ears.reactions=ears.reactions.filter(q=>q.id!==k);break;}
      }
    }
    ears.reactions=ears.reactions.filter(q=>q.expires>now()&&q.duration<1.4);
    mine = !me;
  }
  ears.end(); const win = c.score[0] > c.score[1]; mode('skip'); fx(win ? 'jwin' : 'jlose', { g: .6 }); PB.musVol(.45); fx(win ? 'c_cheer' : 'c_boo', { mode: 'bed', g: .5 }); await wait(1.1);
  await say(win ? 'a_win' : 'a_lose'); if(!o.quick){if (win) { await say(id + '_lose'); } else await say(id + '_win');}
  if (win&&!o.quick) { count('wins'); if (c.score[1] === 0) trophy('clean'); if (id === 'far' && !sheepHit && !o.house) trophy('veg'); if (save.old && !o.house) trophy('old'); }
  C = null; hud(); return win;
}
