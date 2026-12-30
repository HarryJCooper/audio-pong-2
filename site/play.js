/* Audio Pong 2: turns the court into sound, and buttons into paddling. */
'use strict';
const { play, wait, until, clamp, rnd, pick, warm, more, Stop, now } = PB;
const $ = id => document.getElementById(id), L = PB.lines, seq = (p, n, a = 1) => Array.from({ length: n }, (_, i) => p + (i + a));

// ---------------------------------------------------------------- what is remembered between visits
const KEY = 'pitch-black-audio-pong-2-improved', ORIGINAL_KEY = 'pitch-black-audio-pong-2';
// Fork once. Old game and improved game then have independent progression/settings.
let lastWritten=null,unreadable=false,saveIssue='';
function saveMessage(text){
  if(text===saveIssue)return;
  saveIssue=text;
  if(typeof document!=='undefined'){
    for(const p of document.querySelectorAll?.('[data-save-issue]')||[]){
      if(p.textContent!==text)p.textContent=text;
      p.hidden=!text;
    }
  }
}
function readSave() {
  try{
    lastWritten=localStorage.getItem(KEY);
    const raw=lastWritten??localStorage.getItem(ORIGINAL_KEY);
    if(raw===null)return {};
    const v=JSON.parse(raw);
    if(v&&typeof v==='object'&&!Array.isArray(v))return v;
  }catch{}
  // Preserve an unreadable save. An older save is always read only.
  unreadable=lastWritten!==null;
  return {};
}
function restoreSave(data) {
  // Keep unknown fields from another version. Repair individual invalid fields
  // without losing the rest of a player's progress.
  const record=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
  const int=(n,fallback=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:fallback;
  const state={...data};
  state.prog=int(data.prog,0,FOES.length);
  state.best=Math.max(state.prog,int(data.best,0,FOES.length));
  for(const key of ['bis','end','wall'])state[key]=int(data[key]);
  for(const key of ['old','com','mus','cap','school','seen']){
    const fallback=+['com','mus','cap'].includes(key);
    state[key]=int(+data[key],fallback,1);
  }
  state.diff=int(data.diff,1,2);
  state.gfx=int(data.gfx,0,2);
  state.assist=['off','guide','full'].includes(data.assist)?data.assist:'guide';
  for(const key of ['up','tro','n','met','replyMood','wonMood'])state[key]=record(data[key]);
  for(const k of Object.keys(state.n))state.n[k]=int(state.n[k]);
  for(const k of ['w','g','s','f','e']){
    if(k in state.up)state.up[k]=int(state.up[k],0,k==='e'?1:3);
  }
  state.sp=[...new Set(['goose',...(Array.isArray(data.sp)?data.sp:[])])];
  state.eq=state.sp.includes(data.eq)&&['goose','nan','tues','trom'].includes(data.eq)?data.eq:'goose';
  for(const map of [state.replyMood,state.wonMood]){
    for(const id of Object.keys(map)){
      if(![1,.95,1.22].includes(map[id])||!FOES.some(f=>f.id===id))delete map[id];
    }
  }
  // A new Open clears current replies. Keep the actual replies from
  // completed matches for listening again, including in older saves.
  FOES.forEach(({id},i)=>{
    if(i>=state.best)delete state.wonMood[id];
    else if(!state.wonMood[id]&&i<state.prog&&state.replyMood[id])
      state.wonMood[id]=state.replyMood[id];
  });
  state.highlights=PB.fm?.restore(data.highlights,state.best)||{};
  // Only this Open's results matter when Colin chooses which of the
  // tricks he has been watching to try first. An older save can have
  // a complete tournament without these details.
  state.openScores={};
  state.openReturns={};
  for(const {id} of FOES.slice(0,state.prog+1)){
    const n=int(data.openScores?.[id],null,99);
    if(n!==null)state.openScores[id]=n;
    const hits=int(data.openReturns?.[id],null,99999);
    if(hits!==null)state.openReturns[id]=hits;
  }
  if(![0,1].includes(data.colinDeal)||state.prog<3)delete state.colinDeal;
  state.openHeard={};
  for(const [key,stage] of [['dave',5],['search',6],['voices',7]]){
    if(state.prog>=stage&&[0,1].includes(data.openHeard?.[key]))
      state.openHeard[key]=data.openHeard[key];
  }
  // The previous release left prog at eleven if the player quit after
  // beating Colin. In that case the next scene is still their choice.
  if(state.prog===FOES.length){
    if(!['person','plank','credits'].includes(state.openStage))state.openStage='finale';
  }else{
    const valid={wall:3,vent:8,epilogue:10};
    if(state.openStage==='aside'){
      if(!state.prog||state.prog>=10)delete state.openStage;
    }else if(valid[state.openStage]!==state.prog)delete state.openStage;
  }
  if(state.rematch!==FOES[state.prog]?.id)delete state.rematch;
  return state;
}
const save=restoreSave(readSave());
function store(){
  try{
    if(unreadable){
      saveMessage('The saved game could not be read. It is unchanged. Keep this tab open to keep playing.');
      return false;
    }
    if(localStorage.getItem(KEY)!==lastWritten){
      saveMessage('Another tab changed the saved game. Keep this tab open to keep this run.');
      return false;
    }
    const value=JSON.stringify(save);
    if(value!==lastWritten)localStorage.setItem(KEY,value);
    lastWritten=value;
    saveMessage('');
    return true;
  }catch{
    saveMessage('Progress is only in this tab. Keep it open to keep playing.');
    return false;
  }
}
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
const AT = { coa: [-.28, -1.15], cli: [-2.2, 1.6, .8], pam: [2.2, 1.6, .8], nan: [.7, -1.2], ann: [0, -5, 3], col: [.2, -.8, -.3], gar: [0, -4], rad: [1.8, -.6, .4], esc: [0, -2], baz: [0, -4] };
// Relative to the existing close voices. Mum is behind the listener,
// where the head model naturally loses presence. The announcer is high
// above the court. The Director and Gerald speak quietly at the far end.
const voiceGain={mum:1.42,ann:1.17,dir:1.18,meg:1.09,sis:1.2,n1:1.2,n2:1.2,don:1.1,emp:1.12};
// Some rooms swallow the announcer, so the opening is louder in them, as measured in the finished sound.
const hall={emp:1.4,dir:1.42,off:1.36,sis:1.25,sla:1.18,mum:1.12,meg:1.3};
const FOE = ['far', 'mau', 'sla', 'don', 'meg', 'sis', 'n1', 'n2', 'dir', 'mum', 'emp'];
let cur = null, lastAsk = null, talking = 0;
function where(who) { if (AT[who]) return AT[who]; if (who === 'mum') return [.5, 1.2]; const q = C ? (C.q.x - C.p.x) * (C.live ? .9 : .15) : 0; return [who === 'n2' ? q + 1.6 : who === 'n1' ? q - 1.6 : q, -3.2]; }
// Keep the saved caption preference even while a muted voice needs text.
function captions(){
  const mix=PB.getMix?.();
  return !!save.cap||mix?.speech===0||mix?.master===0;
}
let lastCaption='';
function caption(id,words){
  const text=words||L[id]?.[1];
  if(!text)return;
  lastCaption=text;
  if(!captions())return;
  const el=$('cap');
  if(el.textContent!==text){el.textContent=text;$('mid').scrollTop=0;}
}
/* say a line now. Returns its length in seconds, without waiting */
function bark(id, o = {}) {
  // Routine live dialogue is a reaction, not a competing navigation layer.
  if(C?.live&&C._ears&&!o.scripted&&!o.safe) { C._ears.queue(id,o); return 0; }
  const l = L[id]; if (!l || !PB.has(id)) { if (l) PB.get(id).catch(() => {}); return 0; }
  const who = l[0], inHead = o.centred || who === 'men' || who === 'pad', p = o.at || (inHead ? 0 : where(who));
  if(!o.small)caption(id,o.words);
  const position=inHead&&!o.at ? {mode:'self',g:.95}
    : {mode:'voice',x:p[0],z:p[1],y:p[2]||0,g:(o.g||1.25)*(voiceGain[who]||1),ref:4,wet:.3};
  // The announcer stays with the crowd when there is a door in the way.
  const muffled=who==='ann'&&PB.spaces.all[PB.where()]?.door?{cut:1500,g:position.g*1.35}:{};
  const s=play(id,{...position,...muffled,bus:'speech',rate:o.rate||1,slice:o.slice,startAt:o.startAt});
  s.id = id; PB.places?.trigger(id,s); return s.dur || 0;
}
/* say lines one after another. The middle button skips one */
async function say(...ids) {
  let o = {}; if (typeof ids[ids.length - 1] === 'object') o = ids.pop();
  for (const id of ids) {
    if (!L[id]) { console.warn('no line', id); continue; }
    if(!await PB.get(id))throw new PB.SoundFailure('Unavailable line '+id);
    talking++; let skip = false; if (!o.keep) { taps.length = 0; onTap = k => { o.press?.(k); if (k === 'A') skip = true; }; }
    const l = L[id], n = [...PB.srcs].length, d = bark(id, {...o,scripted:true}); cur = [...PB.srcs].find(s => s.id === id && !s.dead);
    try { await until(() => skip, d + (o.gap ?? .14)); } finally { talking=Math.max(0,talking-1); if (!o.keep) onTap = null; } if (skip && cur) cur.stop(.05);
  }
}
function numberLines(n) {
  const unit=x=>'n'+String(x).padStart(2,'0'),ids=[];
  // Past nineteen hundred the recorded vocabulary has no larger unit.
  // Read the digits exactly instead of inventing a smaller balance.
  if(n>=2000)return [...String(n)].map(unit);
  if(n>=100){
    ids.push(unit(Math.floor(n/100)),n%100?'nh':'nhx');
    n%=100;
    if(!n)return ids;
  }
  if(n<20)ids.push(unit(n));
  else {
    ids.push(unit(Math.floor(n/10)*10));
    if(n%10)ids.push(unit(n%10));
  }
  return ids;
}
async function num(n) { await say(...numberLines(n),{gap:0}); }
function repeat() {
  if(AP.onRepeat?.())return;
  if(talking||C?.live)return;
  if(lastAsk)lastAsk();
  else if(AP.coachLine) say(AP.coachLine,{gap:0,keep:1}).catch(()=>{});
}
function scoreLine(){
  if(typeof C?.scoreReview==='function'){
    const names=C.scoreReview();
    if(Array.isArray(names)&&names.length&&names.every(n=>L[n]))return names;
  }
  if(!C?.score||C.board===0||C.scoreHidden||C.score.length!==2)return null;
  const id='sc'+C.score.join('');
  return C.score.every(x=>Number.isInteger(x)&&x>=0&&x<5)&&L[id]?id:null;
}
function tellScore(){
  const id=scoreLine();
  if(!id)return;
  if(AP.paused)return reviewScore();
  // The 450 ms after a point and the short service gap also lead
  // straight into speech or movement. Hold them just like a live rally.
  if(Array.isArray(id)||C.localMatch||C.duo&&C.live){
    pause('review');
    return reviewScore();
  }
  if(C.duo||talking||[...PB.srcs].some(s=>s.id&&!s.dead))return;
  bark(id,{at:AT.cli});
}
const critical = new Set(['wallk','twack','twacks','thud0','thud1','thud2','swoosh','swoosh2','sock','smash','brown','spark','gearup','geardn','bump','bell','whistle','b_fake','b_sch','fury','coin','honk0','flap','slowup','slowdn','poof']);
function fx(n,o={}){
  const s=play(n,{mode:o.x===undefined?'self':'world',
    ...(critical.has(n)||n.startsWith('b_')?{cue:true}:{}),...o});
  PB.fm?.note?.(s,o);
  return s;
}
const priority = p => PB.setRallyPriority?.(clamp(p,0,1));
let mus = null; function music(n, v = .5) { if (mus && mus.n === n && !mus.dead) return PB.musVol(v); if (mus) mus.stop(.6); PB.musVol(v, .05); mus = n && PB.has(n) ? play(n, { mode: 'music', loop: true, top: 1, g: 1 }) : null; }
let bed = null; function place(n, v = 1) { if (bed) bed.stop(.5); bed = n ? play(n, { mode: 'bed', loop: true, g: v }) : null; }

// ---------------------------------------------------------------- trophies
const TRO = Object.keys(L).filter(k => /^z_[a-z]+$/.test(k) && !['z_n', 'z_got', ...(PONG_SWING ? [] : ['z_smash'])].includes(k)).map(k => k.slice(2)), won = [];
function trophy(k) { if (save.tro[k]) return; save.tro[k] = 1; store(); won.push(k); }
const count = (k, n = 1) => (save.n[k] = (save.n[k] || 0) + n);
async function giveTrophies() { while (won.length) { const k = won.shift(); await warm(['jtro','z_got', 'z_' + k]); fx('jtro', { g: .6 }); await wait(.5); await say('z_got', 'z_' + k); } }
function earn(n) { save.bis += n; count('bis', n); store(); hud(); }

// ---------------------------------------------------------------- the screen: a scoreboard nobody in Dusklight can see
const HIT = PONG_SWING ? 'Swing' : '';
const LABEL = { game: ['Left', HIT, 'Right', 'Special'], menu: ['Left', 'Choose', 'Right', 'Back'], pick: ['Left', 'Repeat', 'Right', ''], next: ['Left', 'Middle', 'Right', ''], skip: ['', 'Skip', '', ''], shop: ['Left', 'Buy', 'Right', 'Leave'], wall: ['Left', HIT, 'Right', 'Who is left?'], ball: ['Left', '', 'Right', ''] };
function mode(m,labels) {
  globalThis.AP?.showPulse?.('');
  const names=labels||LABEL[m];
  ['L','A','R','U'].forEach((k,i)=>{
    const b=$('k'+k);
    b.firstChild.textContent=names[i]||'';
    b.disabled=!names[i];
  });
  $('pad').dataset.m=m;
  $('meter').style.width='0';
  $('kU').classList.remove('hot');
  if(m!=='menu'&&m!=='shop')$('menuPosition').textContent='';
  $('mid').scrollTop=0;
  AP.onMode?.();
}
function canUsePower(c){
  return !!c&&c.fury>=100&&!(c.localRules&&(c.nan||c.trom));
}
function hud() {
  const s=C?.board!==0&&!C?.scoreHidden&&C?.score;
  const paint=(id,value)=>{const el=$(id),text=String(value);if(el.textContent!==text)el.textContent=text;};
  const showScore=!!scoreLine();
  if($('score').hidden===showScore)$('score').hidden=!showScore;
  paint('sa',s?s[0]:'');paint('sb',s?s[1]:'');
  paint('who',C?._ears?.guardLabel?.()||C?.label||'');
  $('meter').style.width=C?.fury?C.fury+'%':'0';
  $('kU').classList.toggle('hot',canUsePower(C));
}

// ---------------------------------------------------------------- the ears: draws a court in sound
// The listening guide and the real ball use exactly the same angular scale.
function courtPosition(o,y=0){
  const a=Math.sign(o)*Math.min(1,Math.pow(Math.abs(o)/1.05,.72))*1.55;
  const r=1+y*2.4;
  return {x:Math.sin(a)*r,z:-Math.cos(a)*r,o,bal:clamp(o/1.3,-.85,.85)};
}

// A timing cue submitted into a long output queue can arrive early or
// lose its attack when the queue suddenly shortens. Track just that cue
// until its own contact, without inspecting or listening for devices.
class SwingPulse {
  constructor(source,lead,previous,margin){
    this.source=source;
    this.sent=source.startedAt;
    this.lead=lead;
    this.previous=lead;
    this.resume=PB.thawCount||0;
    // If the reported delay *rose* after the heartbeat, the portion
    // we couldn't anticipate may arrive after physical contact.
    this.late=lead-previous>=.04?clamp(lead-margin,0,lead-previous):0;
    this.waiting=false;
    this.replaced=false;
  }
  // Responding to an early *audible* attack is still a timed swing.
  // Do not excuse pre-emptive presses before a plausible response.
  allowance(t,lead){
    const drop=this.lead-lead;
    if(drop<.040||t<this.sent+lead+.065||t>this.sent+this.lead+.25)return 0;
    return drop;
  }
  recover(t,lead,aligned,armed){
    if(this.replaced)return false;
    const age=t-this.sent;
    // First 35 ms contain the attack and most of the energy of the
    // sharp sparkle. A cut that *keeps* the attack needs no second cue.
    const drained=(PB.thawCount||0)!==this.resume;
    if(this.previous-lead>=.040&&age<this.previous&&(age>=lead+.035||drained)){
      this.waiting=true;
    }
    if(lead-this.lead>=.04&&age<this.lead+.03)this.late=Math.max(this.late,lead-this.lead);
    this.previous=lead;
    if(!this.waiting)return false;
    if(!aligned||armed||lead>=this.lead){
      this.waiting=false;
      return false;
    }
    if(age+lead+.002<this.lead)return false;
    this.replaced=true;
    // A queue cut can leave some delay in the new output. If the
    // replacement can't reach the intended instant, account for it
    // on this ball's follow-through only.
    const lag=age+lead-this.lead;
    if(lag>.035)this.late=Math.max(this.late,Math.min(.24,lag));
    if(!this.source.dead)this.source.stop(.009);
    return true;
  }
}
class Ears {
  /* skin: which beep. foe: which voice sits at the far end */
  constructor(c, o = {}) {
    Object.assign(this, { c, skin: 'sch', roll: 'roll', steps: 'step', spark: 1, ow: 0, ows: seq('o', 12) }, o); this.t = 0; this.nb = new Map(); this.rolls = new Map(); this.sq = null; this.qx = 0; this.owT = 0; this.busy = 0; this.guides=new Map(); this.reactions=[]; this.recent=new Map(); this.speech=null; this.tellT=new Map(); this.focusBall=null; c._ears=this;
    this.surface=surfaces[this.skin]||this.steps;
    this.lead=0;this.feedbackAt=-1;this.nextContact=new WeakMap();
    this.lastGuideAt=-1;
    this.struck=new WeakSet();
    if(c.swings&&!c.link&&!AP.net)c.swingAdjustment=(b,late)=>{
      if(this.focusBall!==b||c.freeze>0||c.rulePending||c.assist==='off'||b.arm)return 0;
      const pulse=this.guides.get(b)?.timing;
      if(!pulse)return 0;
      return late?pulse.late:pulse.allowance(now(),PB.cueLead?.()||0);
    };
    this.stride={x:c.p.x,dir:0,travel:0,last:-1,next:.036,left:false,stepAt:0,skidAt:0,bumpAt:-1,
      q:c.q.x,farTravel:0,farAt:0,farNext:.07};
    this.tick = (dt, t) => this.frame(dt, t); PB.ticks.add(this.tick);
  }
  /* The trick from the first game, turned up: a real court is so long and thin that the ball is always "roughly in front".
     So the angle is stretched. A paddle's width out is already well to the side, and two is right beside your ear. */
  spot(x, y) { return courtPosition(x-this.c.p.x,y); }
  far(x, r = 4.2) { const a = clamp((x - this.c.p.x) * .75, -1.35, 1.35); return { x: Math.sin(a) * r, z: -Math.cos(a) * r }; }
  loopAt(k, n, p, g, urgent=false) { let s = this.rolls.get(k); if (!s || s.dead) { if (!PB.has(n)) return; s = play(n, { loop: true, wet: .04, g, ...(urgent?{cue:true}:{}), ...p }); this.rolls.set(k, s); } s.x = p.x; s.z = p.z; s.bal = p.bal; s.g = g; return s; }
  drop(k) { const s = this.rolls.get(k); if (s) { s.stop(.06); this.rolls.delete(k); } }
  // A projection is a separate auditory marker. The real ball's beep and roll
  // never pan to the projection, so the listener can still track bounce/curve.
  incoming() {
    const c=this.c;
    if(!c.live)return [];
    const incoming=c.balls.filter(b=>!b.fake&&b.vy<0&&!(b.wait>0)).map(b=>{
      if(c.aimInfo)return {b,info:c.aimInfo(b)};
      const x=c.land(b,0),error=x-c.p.x;
      return {b,info:{x,error,time:b.y/-b.vy,aligned:Math.abs(error)<c.pw*.90,accurate:true}};
    }).sort((a,b)=>a.info.time-b.info.time);
    // Crate balls yield an extra shot but dropping one costs no point.
    // Guide to a bonus only if there is still time to reach the real shot.
    const bonus=incoming[0],primary=incoming.find(q=>!q.b.bonus);
    if(bonus?.b.bonus&&primary){
      const travel=Math.abs(primary.info.x-bonus.info.x)/Math.max(.1,c.spd);
      if(primary.info.time-bonus.info.time<travel+.40+this.lead){
        incoming.splice(incoming.indexOf(primary),1);
        incoming.unshift(primary);
      }
    }
    return incoming;
  }
  queue(id,o={}) {
    if(!id||!L[id]||this.reactions.some(q=>q.id===id)||(this.recent.get(id)||-99)+6>now())return;
    const q={id,o,expires:now()+(o.validFor??8),duration:Infinity};this.reactions.push(q);if(this.reactions.length>5)this.reactions.shift();
    PB.get(id).then(b=>{q.duration=b?Math.min(o.slice||Infinity,b.duration-(o.startAt||0))/(o.rate||1):Infinity;}).catch(()=>{});
  }
  quiet(){
    if(this.speech&&!this.speech.dead)this.speech.stop(.045);
    this.speech=null;
    this.reactions.length=0;
    this.silenceGoose();
  }
  react(t,incoming) {
    const first=incoming[0],c=this.c;
    // The coach describes a usable charge, not the one the player spent
    // while waiting for a safe gap in the rally.
    this.reactions=this.reactions.filter(q=>q.expires>t&&(q.id!=='k_fury'||canUsePower(c)));
    // The bell asks for a genuine hush. A search has its own speakers.
    // Don't carry a shout into either, or play it once the moment has gone.
    if(first?.b.mute||c.freeze>0||c.rulePending){this.quiet();return;}
    const outbound=c.balls.filter(b=>!b.fake&&!(b.wait>0)&&b.vy>0);
    const safe=first?Math.max(0,first.info.time-this.lead-.70):(outbound.length?Math.min(...outbound.map(b=>(1-b.y)/b.vy))+.2:0);
    if(this.speech&&!this.speech.dead&&safe<.10){this.speech.stop(.06);this.speech=null;}
    if(this.fairnessSpeech&&!this.fairnessSpeech.dead||this.speech&&!this.speech.dead||talking||!c.live||t<this.coinEnds)return;
    const i=this.reactions.findIndex(q=>(!q.o.earliest||t>=q.o.earliest)&&q.duration+.1<safe);
    if(i<0)return;
    const q=this.reactions.splice(i,1)[0];this.recent.set(q.id,t);
    bark(q.id,{...q.o,safe:true});if(q.id==='k_fury'){save.met.fury=1;store();}this.speech=[...PB.srcs].find(s=>s.id===q.id&&!s.dead);
  }
  stopGuide(state){
    const pending=state?.pending;
    if(!pending)return;
    if(!pending.dead)pending.stop(.018);
    if(this.lastGuideAt===pending.at)this.lastGuideAt=now()-.11;
    state.pending=null;
    state.next=0;
    state.side=null;
  }
  // Label the emitted sound only. A prediction must never reach the
  // text path on its own, especially during a hush or when assistance
  // is off. Wait for scheduled sounds and discard cancelled ones.
  pulse(source,label,limit=this.lead){
    if(!AP.cueText||AP.net||!source||source.dead)return;
    // Earlier swing cues compensate for headphone latency. Text has
    // no output delay of its own, so keep its natural physical timing.
    const timing=label==='Heartbeat'||label==='Swing';
    // Latency can jump after a device change while the ball is in flight.
    // Keep text at the natural warning time even if the sound was issued
    // too late to advance by the whole newly reported delay.
    const delay=timing?clamp(limit,0,this.lead):0;
    const at=source.startedAt+delay;
    (this.queuedText??=[]).push({source,label,at});
  }
  clearText(){
    this.queuedText=this.displayText=null;
    AP.showPulse?.('');
  }
  showPulse(t,quiet){
    if(!AP.cueText||AP.net||quiet||!this.c.live||this.c.freeze>0||this.c.rulePending){
      this.clearText();
      return;
    }
    if(this.queuedText?.length){
      this.queuedText=this.queuedText.filter(note=>{
        if(note.source.cancelled||note.source.dead&&note.source.startedAt>t)return false;
        if(note.at>t+.002)return true;
        this.displayText={label:note.label,until:t+.44};
        return false;
      });
    }
    if(this.displayText?.until<t)this.displayText=null;
    AP.showPulse?.(this.displayText?.label||'');
  }
  guide(b,info,t,quiet) {
    const c=this.c,assist=c.assist||save.assist;
    let state=this.guides.get(b);
    if(!state||!state.lastIn){
      state={aligned:false,next:0,lastIn:true,urgent:false,smash:false,side:null,pending:null};
      this.guides.set(b,state);
    }
    const error=info.x-c.p.x,accurate=info.accurate!==false&&!info.uncertain;
    const wasAligned=state.aligned;
    state.aligned=accurate&&Math.abs(error)<c.pw*(wasAligned?.98:this.spark>1?.94:.84);
    const side=state.aligned?0:Math.sign(error);
    // Which part of the paddle is under the ball, from -1 to 1. The ball will
    // leave to that side, so the sparkle sits there too. Any change is news.
    const part=c.steers||!state.aligned?0:clamp(error/c.pw,-1,1);
    const step=Math.round(part*2);
    // If the listener steps across the landing line before a queued cue
    // starts, withdraw it. Never announce the wrong side of a crossing.
    if(state.pending?.at<=t)state.pending=null;
    if(assist==='off'||quiet||c.freeze>0||!accurate){
      this.stopGuide(state);
      state.timing=null;
      state.side=null;
      return;
    }
    if(state.pending&&state.side!==side)this.stopGuide(state);
    // Align timing cues to output, without moving either player, widening
    // the court or panning the real ball to a future location.
    const remaining=info.time-this.lead;
    const smashAt=clamp(c.smashWin*(assist==='full'?1.18:1),.12,.23);
    const previous=state.lastLead??this.lead;
    state.lastLead=this.lead;
    if(state.smash){
      if(info.time>.035&&state.timing?.recover(t,this.lead,state.aligned,b.arm)){
        fx('spark',{x:0,z:-.7,g:.57,rate:1.8,cue:true,wet:0,replacement:true});
      }
      return;
    }
    const target=this.spot(info.x,0);
    // Leave the last moment to the ball itself. With swings, that is
    // where the heartbeat and the sharp sparkle go.
    const last=c.swings?smashAt+.14:.16;
    if(remaining<last)this.stopGuide(state);
    if(c.swings&&!state.urgent&&remaining<=.40){
      state.urgent=true;
      // First pair only. The second pair in this recording used to land
      // on top of the sharper final pulse and the racket.
      if(remaining>smashAt+.04){
        const signal=fx('heart',{mode:'self',g:.34,rate:2.18,slice:.45,cue:true,wet:0});
        this.pulse(signal,'Heartbeat',info.time-.40);
      }
    }
    if(c.swings&&remaining<=smashAt){
      if(info.time>.035){
        state.smash=true;
        const sound=state.aligned
          ?fx('spark',{x:0,z:-.7,g:.57,rate:1.8,cue:true,wet:0})
          :fx('move',{...target,g:.44,rate:error<0?.75:1.2,wet:0,cue:true});
        if(state.aligned&&!sound.dead&&!AP.net&&!c.link)
          state.timing=new SwingPulse(sound,this.lead,previous,info.time-smashAt);
        this.pulse(sound,state.aligned?'Swing':error<0?'Left':'Right',info.time-smashAt);
        this.lastGuideAt=t;
      }
      return;
    }
    if(remaining<last)return;
    // A live click or sparkle reads better in the gap between two real
    // beeps. Keep it immediate when the current rate leaves no clean gap.
    const untilBeep=(this.nb.get(b)||0)-t;
    const gap=.085+.26*b.y;
    const delay=untilBeep>gap-.055&&untilBeep>.16 ? .07 : 0;
    if(delay&&remaining-delay<last)return;
    // An arrival in the return zone is actionable immediately. Do not
    // wait for the previous horizontal click's half-second timer.
    if((t>=state.next||side!==state.side||step!==state.step)&&t-this.lastGuideAt>.10){
      const full=assist==='full'||this.spark>1;
      state.next=t+delay+(full?.24:state.aligned?.45:.38);
      this.lastGuideAt=t+delay;
      state.side=side;
      state.step=step;
      const sound=state.aligned
        ?fx('spark',{x:Math.sin(part)*1.1,z:-Math.cos(part)*1.1,g:full?.44:.35,rate:1.05*(1+.14*part),wet:.025,cue:true,at:t+delay})
        :fx('move',{...target,g:full?.41:.34,rate:error<0?.75:1.2,wet:.02,cue:true,at:t+delay});
      if(delay)state.pending=sound;
      this.pulse(sound,state.aligned?'Lined up'+(step?step<0?', left side':', right side':''):error<0?'Left':'Right');
    }
  }
  // Plant on travelled court distance, independently of display rate.
  // A foot needs space to land. Small steering corrections, lifting a
  // finger, or pushing into the end stop do not generate extra steps.
  movement(dt,t,arrival) {
    const c=this.c, gait=this.stride;
    const dx=c.p.x-gait.x, distance=Math.abs(dx), sign=Math.sign(dx);
    gait.x=c.p.x;
    if (distance>.001 && Math.abs(c.p.v)>.19) {
      const turn=gait.dir && sign!==gait.dir;
      if (!gait.dir || turn) {
        if (turn && gait.travel>.09 && t>=gait.skidAt) {
          this.slide(gait.dir,t,arrival);
        }
        gait.dir=sign;
        gait.travel=0;
        gait.next=.036;
      }
      gait.travel+=distance;
      gait.last=t;
      if (gait.travel>=gait.next && t>=gait.stepAt) {
        gait.stepAt=t+.145;
        gait.next=gait.travel+rnd(.35,.43);
        gait.left=!gait.left;
        const speed=clamp(Math.abs(c.p.v)/1.7,.38,1.25);
        fx('shuffle',{x:gait.left?-.19:.19,y:-.87,z:-.38,g:(.24+.14*speed)*(arrival<.38?.48:1),
          rate:.935+.075*speed+rnd(-.027,.027),wet:.065});
      }
    } else if (gait.dir && t-gait.last>.065) {
      if (gait.travel>.18 && t>=gait.skidAt && t-gait.bumpAt>.15) this.slide(gait.dir,t,arrival);
      gait.dir=0;gait.travel=0;
    }
    const travel=c.q.x-gait.q,dq=Math.abs(travel);
    gait.q=c.q.x;
    if(gait.plantedX!=null&&(dq||!c.live||c.freeze>0||c.rulePending||this.focusBall?.mute||
      c.balls.some(b=>b.vy>0&&!b.fake&&!(b.wait>0))))gait.plantedX=null;
    if (!c.live || c.wallMode || c.f.horse || c.freeze>0 || c.rulePending || this.focusBall?.mute) {
      gait.farTravel=0;gait.farNext=.07;gait.farSide=0;
      if(this.focusBall?.mute||c.freeze>0)gait.lastFar?.stop(.035);
      return;
    }
    // Hear a rival leave the strike and put their weight down on the
    // side they defend. Their feet follow real displacement, never the
    // intended target. A stationary rival or a silent pitch stays quiet.
    const rival=!!c.rivalShot,side=Math.sign(travel);
    // A full stride may end a fraction of an audio quantum short of
    // the target. Count its last step even if that fraction is tiny.
    if(!dq||dq<=.0004&&(!rival||c.q.x!==c.guardX))return;
    if(rival&&side!==gait.farSide){
      gait.farSide=side;
      gait.farTravel=0;
      gait.farNext=.065;
    }
    gait.farTravel+=dq;
    const defending=rival&&Number.isFinite(c.guardX)&&
      !c.balls.some(b=>!b.fake&&b.vy>0&&!(b.wait>0));
    const planted=defending&&Math.abs(c.q.x-c.guardX)<1e-6;
    // Let the last stride finish. A separate contact a few centimetres
    // short of the stop would mask the plant and report a stale position.
    if(defending&&!planted&&(c.guardX-c.q.x)*side<.165*dq/Math.max(.002,dt))return;
    if(t<gait.farAt||gait.farTravel<(planted?.058:gait.farNext))return;
    gait.farAt=t+(this.skin==='meg'?.135:.16);
    gait.farTravel=0;
    // Gerald's many short contacts, heavy workshop boots and Slater's
    // quick recovery have different spacing on their respective floors.
    const stride=rival?({meg:.15,don:.31,far:.29,sla:.215,emp:.32,off:.22}[this.skin]||.26):.26;
    gait.farNext=planted?.07:stride*rnd(.9,1.1);
    const speed=clamp(dq/Math.max(.002,dt),.48,1.4);
    const pos=this.far(c.q.x,3.75);
    if(rival)pos.bal=clamp((c.q.x-c.p.x)*.23,-.36,.36);
    const nearCoin=t<this.coinEnds;
    const weight=planted?.78:.49+.16*speed;
    const space=arrival<.55?.53:nearCoin?.66:1;
    gait.lastFar=fx(this.surface,{...pos,y:-.86,g:weight*space,wet:.18,
      rate:(planted?.91:.95+.052*speed)+rnd(-.03,.03)});
    if(c.showGuard&&planted&&!gait.lastFar.dead)gait.plantedX=c.q.x;
  }
  // The placement lesson labels a shoe that actually came to rest,
  // never the side a moving opponent intends to cover.
  guardLabel(){
    const x=this.stride.plantedX;
    if(!this.c.showGuard||!this.c.live||!Number.isFinite(x))return '';
    const mix=PB.getMix?.();
    if(!AP.cueText&&mix?.master!==0&&mix?.effects!==0)return '';
    return Math.abs(x)<.08?'Opponent in the centre':'Opponent on the '+(x<0?'left':'right');
  }
  slide(sign,t,arrival) {
    this.stride.skidAt=t+.26;
    fx('squeak',{x:sign*.18,y:-.8,z:-.42,wet:.06,rate:this.c.f.butter?.86:rnd(.96,1.04),g:arrival<.40?.16:.31});
  }
  // The bird crosses the table once, settling at the rival's feet.
  // For a bird sent by the other player the flight ends at our shoulder.
  releaseGoose(side='far'){
    const near=side==='near',arrival=(this.incoming()[0]?.info.time??Infinity)-this.lead;
    this.silenceGoose();
    this.honkT=now()+1.34;
    this.nextHonk=1;
    this.onShoulder=near;
    if(arrival<.75){this.honkT=now()+arrival+.16;return;}
    const p=this.far(this.c.q.x,3.2);
    this.wing=fx('flap',{...(near?p:{x:-.4,z:-.85}),y:.6,g:.44,rate:1.18,wet:.09,cue:false});
    this.honk=fx('honk0',{...(near?{x:.62,z:.52}:p),y:near?.09:-.54,g:near?.44:.74,
      rate:rnd(.95,1.03),wet:.11,at:now()+(arrival<1.23?.04:.22)});
    this.landing=now();
  }
  silenceGoose(){
    for(const s of [this.honk,this.wing])if(s&&!s.dead)s.stop(.055);
    this.honk=this.wing=null;
  }
  bird(t,arrival){
    const c=this.c;
    if(arrival<.67||c.freeze>0||c.rulePending){
      this.silenceGoose();
      return;
    }
    if(this.wing&&!this.wing.dead){
      const p=this.far(c.q.x,3.2),near=this.onShoulder;
      const u=clamp((t-this.landing)/.62,0,1),r=near?1-u:u;
      this.wing.x=(-.45+.87*near)*(1-r)+p.x*r;
      this.wing.z=(near?.5:-.85)*(1-r)+p.z*r;
      this.wing.y=(1-u)*.58-u*.26;
    }
    const near=c.goosed>0;
    if(!c.live||(!near&&!(c.goose>0))||t<(this.honkT||0)||arrival<1.06)return;
    if(this.speech&&!this.speech.dead||this.fairnessSpeech&&!this.fairnessSpeech.dead)return;
    const n=this.nextHonk??1;
    this.nextHonk=(n+1)%3;
    this.honkT=t+rnd(1.2,1.8);
    this.honk=fx('honk'+n,{
      ...(near?{x:.63,z:.46}:this.far(c.q.x+rnd(-.18,.18),3.43)),
      y:near?.1:-.8,g:near?.24:.46,rate:rnd(.94,1.03),wet:.11,cue:false
    });
  }
  frame(dt, t) {
    const c = this.c; if (AP.hook) AP.hook(c, dt); c.step(dt); hudTick();
    PB.walk(c.p.x);
    this.lead=PB.cueLead?.()||0;
    const incoming=this.incoming(), first=incoming[0];
    priority(first&&c.freeze<=0?clamp((.85+this.lead-first.info.time)/.45,0,1):0);
    if(first&&first.info.time<=.46+this.lead&&this.fairnessSpeech&&!this.fairnessSpeech.dead){this.fairnessSpeech.stop(.04);this.fairnessSpeech=null;}
    // Tell/panning remain attached to the actual ball, including double-ball rounds.
    if(this.focusBall!==first?.b){
      const previous=this.guides.get(this.focusBall);
      this.stopGuide(previous);
      if(previous)previous.timing=null;
      this.queuedText=this.displayText=null;
    }
    this.focusBall=first?.b||null;this.react(t,incoming);
    this.movement(dt,t,(first?.info.time??Infinity)-this.lead);
    const seen = new Set();
    if (c.live&&!c.rulePending) for (const b of c.balls) {
      if (b.wait > 0) continue; seen.add(b);
      const p = this.spot(b.x, b.y), inb = b.vy < 0, quiet = b.mute && b.y < .7 && b.y > .28, o = Math.abs(p.o), w = c.pw;
      const roll = this.loopAt(b, this.roll, p, quiet || b.fake ? 0 : (this.roll === 'scream2' ? .4 : .185) * (inb ? 1 : .55), !b.fake); if (roll) roll.speed((inb ? 1.35 - .6 * b.y : .7) * (c.tues > 0 ? .55 : 1));
      if (t >= (this.nb.get(b) || 0) && !quiet && c.freeze <= 0 && t>=(this.nextContact.get(b)||0)) {
        const gap = inb ? .085 + .26 * b.y : .3 + .06 * b.y; this.nb.set(b, t + gap * (c.tues > 0 ? 1.5 : 1));
        const hi = b.id === 1 || b.bonus ? 1.5 : 1, r = (inb ? 1.75 - .85 * b.y : .72) * hi * (c.f.two && b.id === 0 ? .85 : 1);
        const target=b===this.focusBall&&first.info.accurate&&!first.info.uncertain;
        const aligned=target&&Math.abs(first.info.x-c.p.x)<w*.84;
        const swing=clamp(c.smashWin*(c.assist==='full'?1.18:1),.12,.23);
        const nearCue=c.swings&&this.spark&&c.assist!=='off'&&aligned&&Math.abs(first.info.time-this.lead-swing)<.065;
        const secondary=b.bonus&&inb&&this.focusBall!==b;
        const level=b.fake?.40:secondary?.32:inb?.72+.3*Math.min(1,o):.4;
        const ping=fx(b.fake ? 'b_fake' : 'b_' + this.skin, { ...p, rate: r, g: level*(nearCue?.65:1), wet: .04,cue:!b.fake,...(b.fake?{bus:'effects'}:{}) });
        if(AP.cueText&&c.assist==='off'){
          const timbre=b.fake?'Hollow':r>1.48?'High beep':r<.88?'Low beep':'Beep';
          this.pulse(ping,timbre+' · '+(Math.abs(p.o)<.1?'centre':p.o<0?'left':'right'));
        }
        // The guide pulses on a separate clock, not each raw beep.
      }
      if(b===this.focusBall&&this.spark)this.guide(b,first.info,t,quiet);
      else if(!inb&&this.guides.has(b))this.guides.get(b).lastIn=false;
    }
    if(AP.cueText||this.displayText||this.queuedText){
      const b=first?.b;
      const silent=b?.mute&&b.y<.7&&b.y>.28;
      this.showPulse(t,silent);
    }
    for(const [b,state] of this.guides)if(!seen.has(b)){
      this.stopGuide(state);
      this.guides.delete(b);
    }
    for (const k of this.rolls.keys()) if (typeof k === 'object' && !seen.has(k)) { this.drop(k); this.nb.delete(k); }
    if (c.f.gap && c.live) this.loopAt('gap', 'rattle', this.far(c.gap.x, 3), .75); else this.drop('gap');
    if (c.crate && c.live) this.loopAt('crate', 'jingle', this.far(c.crate.x, 2.4), .3); else this.drop('crate');
    if (c.f.horse && c.live) this.loopAt('horse', 'hooves', this.far(c.q.x), .6); else this.drop('horse');
    if(!first?.b.mute)this.bird(t,(first?.info.time??Infinity)-this.lead);
    if(c.f.sheep&&c.live&&!first?.b.mute&&!c.rulePending&&t>(this.baaT||0)&&c.freeze<=0){
      const close=incoming.some(({info})=>info.time<this.lead+.88||
        info.effects?.some(e=>e.kind==='sheep'&&e.time<1));
      // The ambient sheep describes the location only. A sudden loud baa
      // belongs to a real deflection, with a clear interval either side.
      const crossing=c.balls.some(b=>!b.fake&&b.vy>0&&b.y<.66);
      if(!close&&!crossing){
        this.baaT=t+2.6;
        this.sheepVoice=fx(pick(['baa1','baa2','baa3']),{...this.far(c.sheep.x,2.4),g:.36});
      }
    }
  }
  ouch(b, p = .22) { const t = now(); if (this.ow && t > this.owT && Math.random() < p * this.ow) { const id = pick(this.ows); this.owT = t + 2.2; const s = this.spot(b.x, b.y); bark(id, { at: [s.x, s.z], small: 1, g: 1, validFor: .25 }); } }
  /* sounds that every match shares */
  on(e, d) {
    const c = this.c;
    // Third contact awards a real coin. Both the ordinary strike and
    // a late swing upgrade belong to that contact. Keep its clink clear
    // of incidental approval tones and the ball's comic yelp.
    const countInPhase=c.hits-(c.turboFrom||0);
    const earnsCoin=c.f.turbo&&countInPhase>0&&countInPhase%3===0;
    // Long Tuesday only runs during play. Clear the filter for a score
    // announcement, then bring it back with the next serve.
    if(e==='serve'&&c.tues>0)PB.slow(true);
    if(e==='tell'&&d){
      const t=now(), k=d.kind, b=d.b, p=b?this.spot(b.x,b.y):this.far(c.q.x);
      if((this.tellT.get(k)||-99)+.24<=t){
        this.tellT.set(k,t);
        // Existing unmistakable cues are repeated only when the event occurs,
        // while predicted changes are announced early enough to respond.
        if(k==='gear') fx(d.up?'gearup':'geardn',{...p,g:.72,rate:.82,cue:true});
        if(k==='sheep'){
          this.baaT=t+1.8;
          this.sheepVoice?.stop(.06);
          this.sheepVoice=fx('baa1',{...this.far(c.sheep.x,2.4),g:.65,rate:.94,cue:true});
        }
        if(k==='frisk') fx('rustle',{...p,g:.52,rate:.95,cue:true});
        if(k==='fake') fx('b_fake',{...p,g:.48,rate:.74,cue:true});
        if(k==='lie') fx('rustle',{x:.52,z:1.2,g:.44,cue:true}); // never discloses truth
        // The existing heavy return (twacks) already tells you a fast shot has launched.
        if(captions()){const hints={hush:'Bell: memorise the incoming path.',fake:'Hollow beeps are decoys.',lie:c.assist==='off'?'Trust the actual ball.':'Trust the actual ball and its guide.',gear:d.up?'Gearbox: speeding up.':'Gearbox: slowing down.',sheep:'Sheep: prepare for a possible deflection.',frisk:'Search ahead: wait if the ball stops.',turbo:'Fast return: get lined up early.'};if(hints[k])$('cap').textContent=hints[k];}
      }
    }
    if(e==='phase'&&d){
      if(this.phaseKey!==d.id+'-'+d.stage){this.phaseKey=d.id+'-'+d.stage;fx('stamp',{x:0,z:-2,g:.64,cue:true});if(captions())$('cap').textContent=[d.name,d.rule].filter(Boolean).join(' — ');}
    }
    if(!earnsCoin&&e==='clean'&&d&&d.streak>0&&d.streak%3===0){
      // A short, centred confirmation. The trombone belongs to its
      // special, not to every third clean return.
      this.feedbackAt=now();
      fx('ok',{mode:'self',g:.18,rate:1.45,at:now()+.115,cue:true});
    }
    if(!earnsCoin&&e==='placement'&&d&&d.quality>=.75&&now()-this.feedbackAt>.15){
      this.feedbackAt=now();
      fx('ok',{...this.far(d.x,3),g:.19,rate:1.15,wet:.05,at:now()+.105,cue:true});
    }
    if((e==='hit'||e==='smash'||e==='back')&&d?.b)this.nextContact.set(d.b,now()+.095);
    if (e==='swing') {
      const direction=Math.sign(c.p.v)||1;
      fx(pick(['swoosh','swoosh2']),{x:.22*direction,z:-.4,y:-.14,wet:.05,g:.56,rate:rnd(.97,1.04)});
    }
    if (e==='hit') {
      // A return starts immediately. A swing up to 100 ms later can
      // upgrade this very same contact, including on the next audio tick.
      this.struck.delete(d.b);
      if(d.nan){
        // This is a catch behind the player, on the side the ball went
        // past. The hand closes first, then the sleeve moves. Neither
        // the position nor the rate may depend on an unbounded miss.
        const x=Math.sign(d.off)*clamp(Math.abs(d.b.x-c.p.x)*1.4,.50,1.26);
        const p={x,y:-.13,z:.71,wet:.09};
        if(!d.smashing||c.localRules)fx('sock',{...p,g:.78,rate:.88});
        fx('room_fabric',{...p,g:.39,rate:1.46});
        this.reactions=this.reactions.filter(q=>q.id!=='a_nan');
        // The first sentence ends at 0.49 s. Stop during the breath
        // at 0.63 s, before “Off you pop” starts at 0.75 s.
        this.queue('su_sv',{slice:.63,words:L.su_sv[1].split('!')[0]+'!',
          at:[x,.91,.07],g:1.32,earliest:now()+.19,validFor:.42});
      }else if(!d.smashing){
        const s=fx(d.early?'sock':pick(['thud0','thud1','thud2']),{
          // You must hear which part of you it hit: that is where it is going.
          ...(c.steers?{x:d.off*.64,z:-.72,rate:1-.11*Math.abs(d.off)}
            :{x:Math.sin(d.off*1.15)*.85,z:-Math.cos(d.off*1.15)*.85,rate:.94+.3*Math.abs(d.off)}),
          y:-.11,g:.84,wet:.09
        });
        if(!s.dead)this.struck.add(d.b);
      }
      if(d.sure)fx('brown',{x:0,z:-1.5,g:.25,rate:1.3,at:now()+.12,wet:.06});
      if(!earnsCoin&&!d.nan)this.ouch(d.b);
    }
    if (e==='smash') {
      // If we already heard the ball, add the shoe and air behind the
      // smash, without hitting the paddle a second time.
      fx('smash',{
        x:clamp((d.b.x-c.p.x)*1.5,-.63,.63),z:-.78,y:-.09,g:1.10,wet:.16,
        followThrough:this.struck.delete(d.b)
      });
      buzz(35);
      if(!earnsCoin)this.ouch(d.b,.7);
      if(!c.rehearsal){
        count('smash');
        if(save.n.smash>=50)trophy('smash');
      }
      if(!c.rehearsal&&d.streak===3)bark('k_streak',{validFor:.55});
    }
    if (e === 'back') { fx(d.sm || d.turbo ? 'twacks' : 'twack', { ...this.far(c.q.x,3.55), g: d.sm || d.turbo ? 1.17:1.07,wet:.26 }); this.ouch(d.b, .15); }
    if (e === 'wall') { fx('wallk', { ...this.spot(d.x, d.y), g: d.fake ? .16 : .66 }); }
    if (e==='bump') {
      const t=now(),gait=this.stride;
      if (t-gait.bumpAt>.30) fx('bump',{x:d*.9,z:-.48,y:-.28,g:.53,wet:.09});
      gait.bumpAt=t;
    }
    if(e==='fury'&&canUsePower(c)){
      fx('fury',{g:.55});
      if(!save.met.fury)this.queue('k_fury',{g:1.1});
    }
    if(e==='sheep'){
      this.baaT=now()+1.8;
      this.sheepVoice?.stop(.04);
      this.sheepVoice=fx(pick(['baa1','baa2','baa3']),{...this.far(c.sheep.x,2),g:.85,rate:1.2,cue:true});
      fx('sock',{...this.far(c.sheep.x,2),g:.6});
    }
    if(e==='coin'){
      // The metal tick is 100 ms into this take. Its arcade chime
      // follows at 250 ms and falls below -65 dBFS by 800 ms.
      this.coinEnds=now()+.805;
      fx('coin',{...this.far(c.q.x),g:.78,rate:1.085,at:now()+.065,wet:.08});
    }
    if (e === 'gear') fx(d.up ? 'gearup' : 'geardn', { ...this.spot(d.b.x, .5), g: .9 });
    if(e==='hit'||e==='back')PB.stir(c.rally/14);
    if(e==='hush'||e==='freeze')this.quiet();
    if (e === 'hush') { fx('bell', { x: 0, z: -4, y: 3, g: .9, wet: .65, cue:true }); }
    if (e === 'decoy') fx('suits', { x: 0, z: -4, g: .5,cue:true });
    if (e === 'freeze') fx('whistle', { x: -1, z: -2, g: .6 });
    if (e === 'pop') fx('poof', { ...this.spot(d.x, 0), g: .5 });
    if (e === 'drop') fx('crate', { ...this.far(d.x, 2.4), g: .35, rate: 1.4 });
    if (e === 'crate') { fx('crate', { x: 0, z: -2, g: .8 }); const v = { wide: 'a_wide', slow: 'a_slow', goose: 'a_gs', two: 'a_two', bis: 'a_bis', egg: 'a_egg' }[d]; bark(v,{validFor:.55}); if(d==='goose')this.releaseGoose(); if (d === 'bis') { if (!c.rehearsal) earn(3); fx('crunch', { g: .5 }); } if (d === 'egg') { fx('chick', { x: 0, z: -2, g: .8 }); if (!c.rehearsal) earn(1); } }
    if (e === 'special') { if (!c.rehearsal) count(d); if (d === 'goose') { bark('a_gs',{validFor:.55}); this.releaseGoose(); if (!c.rehearsal && save.n.goose >= 10) trophy('goose'); } if (d === 'nan') bark('a_nan',{validFor:.55}); if (d === 'tues') { bark('a_tu',{validFor:.55}); fx('slowdn', { g: .5 }); PB.slow(true); } if (d === 'trom') { bark('a_tb',{validFor:.55}); fx('wah', { g: .6 }); } buzz(60); }
    if (e === 'ends' && d === 'tues') { PB.slow(false); fx('slowup', { g: .4 }); }
    if (e === 'point') { PB.stir(0);if(!d.who)PB.door();this.silenceGoose();this.reactions=this.reactions.filter(q=>!/^sc\d\d$/.test(q.id));priority(0);if(this.fairnessSpeech&&!this.fairnessSpeech.dead)this.fairnessSpeech.stop(.04);this.fairnessSpeech=null;if(this.speech&&!this.speech.dead)this.speech.stop(.04);this.speech=null; PB.slow(false); fx(d.who ? 'down' : 'up', { g: .5 }); if (!c.rehearsal && d.rally >= 20) trophy('rally'); }
  }
  end() {
    AP.showPulse?.('');
    this.silenceGoose();
    for(const state of this.guides.values())this.stopGuide(state);
    this.guides.clear();
    if(this.c._ears===this)delete this.c.swingAdjustment;
    priority(0);this.reactions.length=0;if(this.fairnessSpeech&&!this.fairnessSpeech.dead)this.fairnessSpeech.stop(.04);if(this.speech&&!this.speech.dead)this.speech.stop(.05);delete this.c._ears;PB.ticks.delete(this.tick); for (const k of [...this.rolls.keys()]) this.drop(k); PB.slow(false); }
}
let hudT = 0; function hudTick() { const t = now(); if (t - hudT > .15) { hudT = t; hud(); } }
const buzz = ms => {
  if(globalThis.AP?.vibration===false||globalThis.AP?.paused)return;
  try{navigator.vibrate?.(ms);}catch{}
};
function newCourt(o) {
  const D = DIFF[save.diff], u = save.up, c = new Court({ T: 2.2 * D.T, w: D.w * (1 + .1 * (u.w || 0)), spd: 1.7 * (1 + .1 * (u.g || 0)), smashWin: D.smashWin * (1 + .12 * (u.s || 0)), furyRate: 1 + .25 * (u.f || 0), ...o, f: { ...(o.f || {}) }, assist:o.assist||save.assist }); c.dir = side(); return C = c;
}
/* buttons during play */
function hands(c) { c.dir=side(); taps.length = 0; onTap = k => { if (!c.live) return; if (k === 'A') c.swing(); if (k === 'U') { if (!c.special(save.eq)) fx('no', { g: .3 }); } }; }

// ---------------------------------------------------------------- a match
const rivalLines=Object.fromEntries(FOES.map(({id})=>[
  id,Object.keys(L).filter(k=>k.startsWith(id+'_'))
]));
// Load the variation set for the actual court and keep the rest packed.
// UI clicks, pauses and the two-player calibration must work independently
// of which court happened to be loaded on the previous screen.
const surfaces={far:'wood',don:'steel',meg:'stepm',sis:'wood',off:'steel',mum:'rug',emp:'wood'};
const fxGroups={
  menu:'move ok no back jtro doorb stamp till crash cat',
  duo:'spark heart swoosh smash thud0 up down jwin',
  vent:'roll hum thud1 hit0 whoosh5 jwin',
  intro:'drumroll c_cheer',
  final:'scream slowup crash step bump twack thud1 c_cheer',
  wall:'brick0 brick1 brick2 note0 note1 note2 note3 note4',
  rally:'bell brown bump c_aww chick crunch jins c_boo c_cheer c_laugh c_ooh coin crate down flap fury geardn gearup heart honk0 honk1 honk2 jin jingle jlose jwin poof roll rustle shuffle slowdn slowup smash sock spark squeak suits swoosh swoosh2 thud0 thud1 thud2 twack twacks up wah wallk whistle',
  tricks:'baa1 baa2 baa3 b_fake butter hooves neigh rattle scream2 trumpet',
};
function FX(scene='rally',skin='sch'){
  const ids=[fxGroups.menu];
  if(scene!=='menu')ids.push(fxGroups[scene]);
  if(scene==='rally'||scene==='wall'||scene==='practice'){
    if(scene!=='rally')ids.push(fxGroups.rally);
    ids.push(fxGroups.tricks,surfaces[skin]||'step');
  }
  return [...new Set(ids.filter(Boolean).join(' ').split(' '))].flatMap(k=>[k,...(PB.courtTakes[k]||[])]);
}
const powerLines=Object.keys(PB.index.commentary).filter(k=>k.startsWith('a_'));
function specialAudio(eq){
  return eq==='nan'?[...powerLines,'su_sv','room_fabric']:powerLines;
}
const numbers=Object.keys(PB.index.scores).filter(k=>k.startsWith('n'));
// Colin was in every game. The four opponents he borrows from are the
// same in every Open, but which one he'll start with depends on the player.
// With a deal he gives you the opener you handled best. Otherwise he starts
// with the one that got through most often. He still announces every switch.
function colinOrder(state) {
  const opponents=['far','sla','sis','don'];
  const order=[0,1,2,3],scores=state.openScores;
  if(!opponents.every(k=>Number.isInteger(scores?.[k])))return order;
  // Clean sweeps still tell him something. Use how many returns the
  // player had to make as a tie-break only when all four are known.
  const returns=state.openReturns;
  const complete=opponents.every(k=>Number.isInteger(returns?.[k]));
  const rank=(a,b)=>scores[a]-scores[b]||(complete?returns[a]-returns[b]:0);
  return order.sort((a,b)=>rank(opponents[a],opponents[b])*(state.colinDeal?1:-1));
}
// Count only completed Open matches. In the final, the Emperor is the ball.
function colinHits(state){
  return FOES.slice(0,-1).reduce((n,{id})=>n+(state.openReturns?.[id]||0),0);
}
function rememberOpen(id,won,against,saw) {
  if(!won&&save.old)return; // restartOpen handles the reset.
  save.openReturns[id]=Math.min(99999,(save.openReturns[id]||0)+(saw.returns||0));
  if(['far','sla','sis','don'].includes(id))
    save.openScores[id]=Math.min(99,(save.openScores[id]||0)+against);
  if(id==='off'&&saw.search!==undefined)
    save.openHeard.search=+(save.openHeard.search||saw.search);
  if(id==='dir'&&saw.voices!==undefined)
    save.openHeard.voices=+(save.openHeard.voices||saw.voices);
}
// A single grounded reaction can replace a string of generic broadcast
// jokes. Each has a reason to be said now. Silence is a valid alternative.
function pointReply(id,d,play) {
  const won=d.who===0;
  switch(id){
    case 'far':
      if(!won)return play.sheep?'far_p2':null;
      return d.sheep?'far_l2':d.smash?'far_l3':null;
    case 'mau':
      if(!won)return play.bump?'mau_g2':'mau_p2';
      return d.smash?'mau_l2':d.placed?'mau_l3':null;
    case 'sla':
      if(!won)return play.turbo?'sla_p2':'sla_p1';
      return play.turbo||d.smash?'sla_l1':null;
    case 'don':
      if(!won)return play.gear?'don_p2':null;
      return play.gear?(play.mood>1?'don_l2':'don_l3'):null;
    case 'meg':
      if(!won)return 'meg_p1';
      return d.smash?'meg_l1':d.gap?'meg_l3':null;
    case 'sis':
      return won&&play.hush?'sis_l1':null;
    case 'off':
      if(!won)return play.search?'off_p1':null;
      return d.second?'off_l3':d.smash?'off_l2':null;
    case 'dir':
      if(!won)return play.decoys?'dir_p1':null;
      return play.decoys===2?'dir_g2':play.decoys?'dir_l3':null;
    case 'mum':
      if(!won)return play.mood<1?'mum_p1':'mum_p2';
      return play.misled?'mum_l3':null;
    case 'emp':
      if(!won)return play.flip?'emp_p3':null;
      return play.flip||play.horse||d.smash?'emp_l2':null;
    case 'cln':
      if(!won)return play.dave?'cln_p1':play.borrowed?'cln_p3':null;
      return d.smash||d.placed||play.deal?'cln_l3':null;
    default:return null;
  }
}
// Only teach cues the listener can actually hear. The raw ball retains
// its position, pitch and pulse even when the projected guide is off.
const byEar={
  t_quick:'t5',t6:'t5',t_spin:'t_place',t_guide:'t5',t_urgent:PONG_SWING?'t9':'t7b',dir_h:'phase_dir_0',
  phase_far_1:'t7b',phase_sis_0:'h_hush',phase_don_2:'t7b',...(PONG_SWING?{phase_cln_2:'t9'}:{})
};
function instruction(line,assist=save.assist){
  return assist==='off'&&byEar[line]||line;
}
async function match(i, o = {}) {
  const F=FOES[i],id=F.id,D=DIFF[save.diff],again=o.again||o.quick;
  const f={...F.f,...o.f},to=o.to||F.to||3;
  // Until the little conversation in the arcade he is just the odd, very
  // human noise from a ball. Later he is someone the player knows by name.
  // Keep "Colin will not stop talking" intact in the Silly rules.
  const yelps=id==='cln'?seq('e',12):f.col?seq('o',12):o.tournament&&save.prog>=3?
    ['o2','o3','o5','o6','o7','o11',...(save.openHeard.dave?['o10']:[])]:
    ['o1','o3','o5','o7'];
  // Quick starts without an opponent's story, replies or changing rules.
  // Keep any score the player could request, including during the final cheer.
  const scores=Object.keys(PB.index.scores).filter(k=>
    /^sc\d\d$/.test(k)&&+k[2]<=to&&+k[3]<=to&&!(+k[2]===to&&+k[3]===to));
  const lines=o.quick?[]:[
    ...rivalLines[id],'cm1','cm2','cr1','cr2',
    ...Object.keys(L).filter(k=>k.startsWith('phase_'+id+'_'))
  ];
  mode('skip');
  C=null;hud();
  $('cap').textContent=F.at;
  music(null);place(null);
  await PB.getPack(id);
  await warm([
    ...FX('rally',id),...(o.quick||o.house?[]:PB.places?.assets(id)||[]),
    ...specialAudio(f.goose?'goose':save.eq),'a_'+id,'u_'+id,'b_'+id,
    ...lines,...yelps,...scores,...(to===5?seq('n0',6,0):[]),
    'k_fury','k_streak','a_win','a_lose'
  ],true);
  if(id==='cln')PB.visit(['far','sla','sis','don']);
  PB.setSpace(id);
  place('a_' + id, {far:.58,mum:.9,sis:.6,cln:.6,dir:.6}[id]||.83);
  const familiar=o.tournament&&!again&&save.met[id]&&save.best>i;
  PB.places?.arrive(id,{again:again||familiar,quick:o.quick,house:o.house});
  music('u_' + id, .4); if (!o.mute) PB.getPack((FOES[i + 1] || FOES[0]).id).catch(() => {});
  if(o.resume||familiar){
    // Name the opponent on returning to a saved court. An immediate retry
    // still goes straight to the rule. A new season keeps the reply game.
    PB.musVol(.25);
    await say('n_'+id,{gap:.1});
    if(familiar&&id==='cln')await say('cln_turn');
  }else if(!again){
    // The place first, then the crowd, and nobody speaks until it has settled.
    await wait(.5);
    fx('jin',{g:.4});
    const crowd=fx('c_cheer',{mode:'bed',g:.22});
    await wait(.8);
    crowd.fade(.012,.5);
    PB.musVol(.15,.5);
    await wait(.8);
    await say(id+'_in',{g:1.6*(hall[id]||1)});
    const follow=id==='cln'&&(!o.tournament||colinHits(save)!==211)?'cln_turn':id+'_hi2';
    await say(...[id+'_hi',follow].filter(k=>L[k]));
    if(id==='cln')await say('cln_q1','cln_q2','cln_q3');
  }
  let mood=!o.house&&again?(save.replyMood[id]||1):1;
  const baseRule=instruction(id+'_h');
  const teach=!o.quick&&!o.house&&!save.met[id];
  if(teach){
    await say(baseRule);
    save.met[id]=1;
    store();
  }
  // play
  mode('game'); let last = null, sheepHit = 0, laughT = 0;
  let ears;const earlyEvents=[];
  const c = newCourt({ localRules:true, T: F.T * D.T, to,f, foeId:id, phases:o.house||o.quick?false:F.phases, scriptedRules:!o.house&&!o.quick&&(id==='emp'||id==='cln'), assist:o.assist||save.assist, opp: { ...F.opp, err: F.opp.err * D.err }, say: (e,d)=>ears?on(e,d):earlyEvents.push([e,d]) });
  c.mood = mood; c.label = F.name; if (mood > 1.1) c.fury = 50; if (o.f && o.f.goose) { c.fury = 100; c.furyRate = 5; } if (f.gap && id !== 'meg') c.ai.w = 1;
  const order=id==='cln'?colinOrder(save):null;
  const saw={search:false,voices:false,returns:0};
  let rally={};
  ears=new Ears(c,{
    skin:id, spark:save.up.e?2:1, steps:id==='meg'?'stepm':'step',
    roll:id==='cln'?'scream2':'roll', ow:f.col?5:id==='cln'?1.15:.38,
    ows:yelps
  });
  c.localMatch=true;
  if(o.tournament){
    c.rivalShot=rivalShot;
    c.level=save.diff;
  }
  c.holdBetweenPoints=true;
  if(o.onMiss){
    // Each real pitch has a separate launch. In the Checkpoint either of
    // them can decide the game. Remember that ball, not the last to launch.
    const flights=new WeakMap();
    c.observeFlight=(b,back)=>{
      if(!b.bonus&&!b.fake)flights.set(b,rememberFlight(c,b,back));
    };
    c.observeMiss=b=>{
      if(c.score[1]===c.to-1)o.onMiss(flights.get(b));
    };
  }
  if(o.house&&f.goose){
    // The agreed house special lasts one match. Nan is still equipped
    // afterwards if she was the player's choice.
    const special=c.special.bind(c);
    c.special=()=>special('goose');
  }
  AP.onRepeat=reviewLiveRule;
  AP.coachLine=o.quick?(PONG_SWING?'t9':'t5'):baseRule;
  c.currentRule=()=>{
    if(o.quick)return instruction('t_quick',c.assist);
    if(o.house)return houseRules(id,c.f);
    if(id==='dir')return instruction('dir_h',c.assist);
    if(!o.house&&id==='cln'){
      if(c.f.sheep)return 'far_h';
      if(c.f.turbo)return 'phase_sla_1';
      if(c.f.hush)return 'sis_h';
      if(c.f.gear)return 'don_h';
    }
    if(!o.house&&id==='emp'&&c.f.flip)return 'emp_g2';
    if(!o.house&&id==='emp'&&c.f.horse)return 'phase_emp_2';
    if(o.tournament&&c.phaseStage===2){
      if(id==='sla'||id==='far')return [baseRule,'t13'];
      if(id==='mau')return [baseRule,'t_place'];
    }
    return baseRule;
  };
  function quip(line) {
    if(o.quick||now()<laughT||!PB.has(line))return;
    laughT=now()+9;
    ears.queue(line,{g:.88,validFor:.26});
  }
  // A direction spoken during a fast return used to be cut off halfway
  // through a word. Once per rally Mum catches it first, offers her advice,
  // then strikes the ball. Truth and deception have exactly the same delay.
  let advised=false;
  if(id==='mum'&&!o.house){
    c.advice=({b,side,truth})=>{
      if(advised||!PB.getMix().speech)return 0;
      if(ears.speech&&!ears.speech.dead)return 0;
      const call=c.score[0]+c.score[1]===1;
      const line=call?(side<0?'mum_g1':'mum_g2'):(side<0?'mum_g3':'mum_g4');
      if(!PB.has(line))return 0;
      advised=true;
      rally.misled=!truth;
      ears.on('tell',{kind:'lie',b});
      const duration=bark(line,{g:1.14,rate:call?1.15:1,safe:true});
      ears.fairnessSpeech=[...PB.srcs].find(s=>s.id===line&&!s.dead);
      return duration ? 1.86 : 0;
    };
  }
  function on(e, d) {
    if(e==='serve'){
      advised=false;
      rally={mood,flip:c.f.flip,horse:c.f.horse,
        borrowed:c.f.gear||c.f.hush||c.f.turbo||c.f.sheep,
        dave:o.tournament&&save.openHeard.dave,deal:o.tournament&&save.colinDeal};
      if(id==='sla'&&c.balls[0]?.turbo)rally.turbo=true;
      if(id==='cln'&&!f.col){
        const points=c.score[0]+c.score[1];
        ears.ows=points<2?['e1','e2','e3','e5']:points<4?
          ['e4','e5','e8','e9']:['e7','e10','e11','e12'];
      }
    }
    ears.on(e,d);
    if(e==='sheep'){
      sheepHit++;
      rally.sheep=true;
      if(id==='far'&&d.vy>0)quip('far_g1');
    }
    if(e==='back'&&d.turbo)rally.turbo=true;
    if(e==='coin'&&id==='sla'&&!saw.coin){
      // Let the coin ring before Slater calls his first turbo.
      saw.coin=true;
      if(!o.quick&&now()>=laughT){
        laughT=now()+9;
        ears.queue('sla_g1',{g:.88,earliest:now()+.88,validFor:1.04});
      }
    }
    if(e==='bump')rally.bump=true;
    if(e==='gear'){
      rally.gear=true;
      if(id==='don'&&d.b.vy>0)quip(d.up?'don_g1':'don_g2');
    }
    if(e==='hush')rally.hush=true;
    if(e==='decoy'){
      rally.decoys=Math.max(rally.decoys||0,d);
      if(d===2)saw.voices=true;
    }
    if(e==='freeze'){
      rally.search=saw.search=true;
      // The two officers stop both balls together. Fit their words into
      // the actual stop. A late search order would contradict the whistle.
      fx('rustle',{x:0,z:-1.6,g:.55});
      if(id==='off'&&now()>=laughT&&(!ears.speech||ears.speech.dead)){
        const line='off_g2';
        bark(line,{g:1.1,rate:1.12,safe:true});
        ears.fairnessSpeech=[...PB.srcs].find(s=>s.id===line&&!s.dead);
        laughT=now()+20;
      }
    }
    if(e==='lie'&&id==='mum'&&o.house){
      // Remixed games can have two live threats. Only fit a call if
      // the whole sentence clears every actual arrival.
      const window=ears.incoming()[0]?.info.time||0;
      if(!advised&&window>2.6+ears.lead&&!(ears.speech&&!ears.speech.dead)){
        advised=true;
        const line=d.side<0?'mum_g3':'mum_g4';
        bark(line,{g:1.08,safe:true});
        ears.fairnessSpeech=[...PB.srcs].find(s=>s.id===line&&!s.dead);
      }
    }
    if(e==='back'&&id==='emp'&&Math.random()<.16){
      fx('trumpet',{x:rnd(-2,2),z:-3,g:.45});
      quip('emp_g1');
    }
    if(e==='hit'&&!d.nan&&!d.b.bonus)saw.returns++;
    if(e==='hit'&&c.rally>=12&&!rally.long&&save.com){
      rally.long=true;
      quip(c.rally>15?'cr2':'cr1');
      fx('c_ooh',{mode:'bed',g:.24});
    }
    if(e==='point'){
      last=d;
      if(d.over){
        const win=d.who===0;
        if(win&&!o.quick){
          count('wins');
          if(!c.score[1])trophy('clean');
          if(id==='far'&&!sheepHit&&!o.house)trophy('veg');
          if(save.old&&!o.house)trophy('old');
        }
        if(o.tournament)rememberOpen(id,win,c.score[1],saw);
        o.onResult?.(win);
        store();
      }
    }
  }
  for(const [e,d] of earlyEvents)on(e,d);
  let mine=true;
  PB.musVol(0,.1);
  // Keep the score alone in front. A phase or decree has priority over a
  // joke. Only whole, current reactions get the remaining space.
  const used=new Set();
  async function pointSpeech() {
    const me=last.who===0;
    PB.places?.rest(id,{win:me,over:last.over,score:[...c.score]});
    const n=c.score[0]+c.score[1];
    const matchPoint=Math.max(...c.score)===c.to-1;
    const firstFury=!save.met.fury&&canUsePower(c);
    const score='sc'+c.score[0]+c.score[1];
    const crowd=fx(me?'c_cheer':'c_aww',{mode:'bed',g:me ? .28 : .23});
    buzz(me?20:90);
    await wait(.45);
    crowd.fade(.03,.22);
    if(last.over&&!o.tournament)return;
    mode('skip');
    if(L[score])await say(score,{gap:.12,at:[0,-1.2],g:1.17});
    else if(last.over)await say(...c.score.flatMap(numberLines),{gap:.18});
    if(last.over)return;
    if(firstFury){
      await say('k_fury',{gap:.08});
      save.met.fury=1;
      store();
      return;
    }
    if(o.quick)return;
    const close=Math.min(...c.score)>=c.to-2;
    if(save.com&&matchPoint&&(close||c.score[1]>c.score[0])&&!used.has('matchPoint')){
      used.add('matchPoint');
      await say(c.score[0]>=c.score[1]?'cm1':'cm2',{gap:.09});
      return;
    }
    if(used.has('rival')||n===1&&!(o.house||again||insulted))return;
    const reply=pointReply(id,last,rally);
    if(reply&&PB.has(reply)){
      used.add('rival');
      await say(reply,{gap:.18});
    }
  }
  // The insult and both replies stay together, but they wait for the first point, so that
  // play starts sooner. So does the story, which waits for the second.
  let insulted=false;
  async function insults(){
    if(o.house||again||o.quick||insulted)return;
    insulted=true;
    PB.musVol(.25);
    mode('skip');
    fx('jins',{g:.4});
    // The jingle opens the insult. It doesn't play over it.
    await wait(.55);
    await say(id+'_ins');
    if(!save.met.ins){await say('k_choose');save.met.ins=1;store();}
    const good=Math.random()<.5?'L':'R';
    const answers=['L','R'].map((key,j)=>({
      id:id+(key===good?'_cg':'_cb'),
      at:[j?1.4:-1.4,-.2],g:1.4
    }));
    const caption=()=>{
      $('cap').textContent='';
      for(const [j,answer] of answers.entries()){
        const line=document.createElement('p'),key=document.createElement('b');
        key.textContent=j?'Right · ':'Left · ';
        line.append(key,L[answer.id][1]);
        $('cap').append(line);
      }
      $('mid').scrollTop=0;
    };
    const chosen=await spokenChoice(answers,{caption});
    mode('skip');
    mood=chosen===good?1.22:.95;
    save.replyMood[id]=mood;
    if(o.tournament)save.rematch=id;
    if(chosen===good){
      count('wit');
      if(save.n.wit>=5)trophy('wit');
    }
    store();
    await wait(.1);
    if(chosen===good){
      const gasp=fx('c_ooh',{mode:'bed',g:.5});
      await wait(.6);
      gasp.fade(.03,.4);
      await say(...[id+'_rg',id+'_rg2'].filter(k=>L[k]));
    }else await say(id+'_rb');
    const laugh=fx('c_laugh',{mode:'bed',g:.35});
    await wait(.7);
    laugh.fade(.03,.4);
    c.mood=mood;
    if(mood>1.1)c.fury=Math.max(c.fury,50);
    await wait(.3);
    PB.musVol(0,.1);
  }
  async function story(){
    if(!o.tournament||i||save.met.openIntro)return;
    mode('skip');
    await say('i2','i3');
    save.met.openIntro=1;
    store();
  }
  const teachRule=async line=>{
    line=instruction(line,c.assist);
    AP.coachLine=line;
    mode('skip');
    // Let the stamp and the last of the crowd go first.
    await wait(.35);
    await say(line,{gap:.1});
  };
  try {
    for(;;){
      const n=c.score[0]+c.score[1];
      if(n===1)await insults();
      if(n===2)await story();
      const oldPhase=c.phaseStage;
      c.updatePhase();
      // The last two opponents demonstrate their own rule changes.
      if(o.house&&!o.quick){
        if(n===0&&!o.replay){
          const rules=houseRules(id,c.f);
          // A rival's signature rule can still be in force even though
          // it has no switch in the list. Tell the player before serving.
          if(!houseKeys.some(k=>c.f[k])||Object.keys(F.f).some(k=>c.f[k]&&!houseKeys.includes(k)))
            await teachRule(rules[0]);
        }
        if(c.f.goose&&n===1){
          c.goosed=4;
          ears.releaseGoose('near');
          await wait(.66);
        }
      }else if(id==='emp'&&!o.house){
        if(!n&&!teach){
          await teachRule('phase_emp_0');
        }else if(n===2||n===6){
          c.f.horse=0;c.f.flip=1;
          await teachRule('emp_g2');
        }else if(n===3||n===7){
          c.f.flip=0;
          await teachRule('emp_g4');
          if(n===7){c.f.horse=1;fx('neigh',{x:1,z:-3});await wait(.6);}
        }else if(n===4){
          c.f.horse=1;
          await teachRule('emp_g3');
          fx('neigh',{x:1,z:-3});await wait(.6);
        }
      }else if(id==='cln'&&!o.house&&n){
        const tricks=['sheep','turbo','hush','gear'];
        const turn=order[(n-1)%tricks.length];
        tricks.forEach((key,i)=>c.f[key]=+(i===turn));
        // Colin borrows this rule for just one point. Let the listener
        // hear it even if it lasts only a single exchange.
        c.turboFrom=c.hits;
        // His arena turns into the place he learned it.
        PB.setSpace(['far','sla','sis','don'][turn]);
        c.coin=!!c.f.turbo&&mine;
        c.bankedTurbo=!!c.f.turbo&&!mine;
        await teachRule('cln_g'+(turn+1));
      }else if(c.phaseStage!==oldPhase&&c.phaseStage>=0){
        const line='phase_'+id+'_'+c.phaseStage;
        if(!(teach&&c.phaseStage===0)&&L[line])await teachRule(line);
      }
      mode('game');
      hands(c);
      PB.musVol(0,.1);
      last=null;
      await wait(.15);
      if((!mine&&c.bankedTurbo)||(mine&&c.coin)){
        fx('coin',{...ears.far(c.q.x),g:.78});
        await wait(.78);
      }
      if(o.tournament)PB.fm?.beginPoint(c,id);
      fx(mine?pick(['thud0','thud1','thud2']):'twack',{
        ...(mine?{x:0,z:-1}:ears.far(c.q.x,3.55)),g:mine ? .74 : 1.05
      });
      c.serve(mine);
      await until(()=>last);
      onTap=null;
      hud();
      priority(0);
      ears.reactions.length=0;
      await pointSpeech();
      if(last.over)break;
      mine=last.who===1;
    }
  } finally {
    ears.end();
    if(C===c){AP.onRepeat=AP.coachLine=null;onTap=null;}
  }
  const win=c.score[0]>c.score[1];
  C=null;
  mode('skip');
  fx(win?'jwin':'jlose',{g:.55});
  PB.musVol(.2,.22);
  const crowd=fx(win?'c_cheer':'c_boo',{mode:'bed',g:.34});
  await wait(.8);
  crowd.fade(.008,.5);
  await wait(.7);
  await say(win?'a_win':'a_lose');
  if(!o.quick)await say(id+(win?'_lose':'_win'),{gap:.35});
  PB.places?.leave(id);
  hud();
  return win;
}
