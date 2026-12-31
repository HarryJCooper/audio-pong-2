/* Audio Pong 2: sound engine. Every sound in the world has a place around your head, through an
   HRTF panner (what a real head and ears do to sound), a distance curve and a shared room. */
'use strict';
const PB = globalThis.PB || (globalThis.PB = {});
{
let ctx, master, music, musG, out, scored, scenery, doorway;
// The shared acoustic engine, once it is up. Without it everything below plays the way it did before. See arena.js.
let world=null,opening=null,bedSend=null;
const routes = {}, rooms = {}, warped = {};
const MIX_KEY = 'audio-pong-2-mix-v1';
const mixDefaults = {speech:1,music:1,environment:1,effects:1,echo:1,master:1};
const mix = {...mixDefaults};
try {const saved=JSON.parse(localStorage.getItem(MIX_KEY)); for(const k of Object.keys(mix)) if(Number.isFinite(saved?.[k])) mix[k]=Math.max(0,Math.min(1.5,saved[k]));}catch(_){}
// This is an estimate of audio output latency, never a test for a
// particular accessory. Keep it separate from progression and mix levels.
const timingKey='audio-pong-2-timing-v1';
const offsets=['auto','0','60','120','180','240'];
let timing='auto';
try{
  const saved=localStorage.getItem(timingKey);
  if(offsets.includes(saved))timing=saved;
}catch{}
function cueLead(){
  if(timing!=='auto')return Number(timing)/1000;
  const reported=ctx?.outputLatency;
  return Number.isFinite(reported)&&reported>.018?Math.min(.24,reported):0;
}
function setTiming(value){
  if(offsets.includes(value)){
    timing=value;
    try{localStorage.setItem(timingKey,value);}catch{}
  }
}
Object.assign(PB,{getTiming:()=>timing,setTiming,cueLead});
let rallyPriority=0;
/* What comes out of a mouth, a horn or a loudspeaker, and so mostly one way. */
const MOUTHS=/^(c_|baa|cat|chick|neigh|burp|gulp|wah|scream|whistle|trumpet|honk|room_radio)/;
const busNames=['speech','music','environment','effects','cue'];
// Cue identity is stable: in addition to explicit cue:true, preserve existing ball,
 // paddle, scoring, gap, gate and alignment sounds even in legacy game paths.
const cuePattern=/^(b_|roll$|scream2$|spark$|thud[0-9]*$|sock$|smash$|twack[s]?$|wallk$|bump$|brown$|rattle$|jingle$|hooves$|hum$|gearup$|geardn$|bell$|whistle$|brick[0-9]+$|note[0-9]+$|up$|down$|whoosh5$|hit[0-9]+$|swoosh[0-9]*$)/;
function busFor(n,o) {
  if(o.cue||o.bus==='cue')return 'cue';
  if(busNames.includes(o.bus))return o.bus;
  if(o.mode==='music')return 'music';
  if(PB.lines?.[n]||o.mode==='voice')return 'speech';
  if(o.mode==='bed'||/^c_(cheer|aww|boo|ooh|laugh)$/.test(n))return 'environment';
  return cuePattern.test(n)||o.mode==='ear'?'cue':'effects';
}
// A Map, not a WeakMap: Safari lets go of a volume that only the audio graph still uses, and its entry
// with it. These few belong to the main mixer, so they live as long as the game does.
const mixTargets=new Map();
function smoothed(param,n,seconds=.06) {
  if(mixTargets.get(param)===n)return;
  mixTargets.set(param,n);
  const t=ctx.currentTime,current=param.value;
  try{param.cancelAndHoldAtTime(t);}catch(_){param.cancelScheduledValues(t);param.setValueAtTime(current,t);}
  param.linearRampToValueAtTime(n,t+seconds); // exact mute, not an asymptotic near-zero
}
// Reserve space for spoken words, including the coach and the score.
// Crossfade only the continuous beds and the existing score. Room actions,
// movement, the ball and contact cues keep the same perspective and timing.
const speaking=new Set();
function speechSpace(){
  if(!ctx)return;
  const active=speaking.size>0&&mix.speech>0;
  smoothed(scored.gain,active?.3:1,active?.062:.58);
  smoothed(scenery.gain,active?.24:1,active?.062:.58);
  // What a cheer or a hit left ringing gives way to the words too.
  smoothed(hush.crowd.gain,active?.12:1,active?.07:.7);
  smoothed(hush.court.gain,active?.3:1,active?.09:.5);
  world?.level('environment',worldShare('environment'),active?.07:.7);
}
// How much of each kind of sound the arena rings with, in the shared engine.
const worldShare=id=>(mix[id]??mix.effects)*(id==='speech'?placed.talk*(1-.5*rallyPriority):id==='environment'?(1-.5*rallyPriority)*(speaking.size&&mix.speech>0?.4:1):1);
function applyMix(snap=false,prior=0) {
  if(!ctx)return;
  const target={speech:mix.speech*(1-.82*rallyPriority),music:mix.music*(1-.88*rallyPriority),environment:mix.environment*(1-(world&&PB.spaces.all[placed.id]?.engine?.dip||.78)*rallyPriority),effects:mix.effects*(1-.38*rallyPriority),cue:mix.effects};
  const set=(p,v)=>{if(snap){p.value=v;mixTargets.set(p,v);}else smoothed(p,v,rallyPriority>=prior?.075:.18);};
  for(const id of busNames)set(routes[id].gain,target[id]);
  set(out.gain,.85*mix.master);
  // The place falls back as the ball lands, so a long echo never covers it.
  if(rooms.court){
    set(rooms.court.wet.gain,placed.level*mix.echo*(1-.55*rallyPriority)*lift());
    for(const k of ['back','crowd'])set(rooms[k].wet.gain,placed.level*mix.echo*(1-.8*rallyPriority)*lift());
    for(const id of ['speech','environment','effects','cue'])
      for(const end of ['near','far'])set(rooms[id][end].gain,(mix[id]??mix.effects)*(id==='speech'?placed.talk:1));
  }
  if(world){
    set(rooms.world.wet.gain,placed.level*mix.echo*(1-.55*rallyPriority)*lift());
    for(const id of ['speech','environment','effects','cue'])world.level(id,worldShare(id),snap?.003:.09);
  }
  speechSpace();
}
// What the current place is, and how much louder a long rally has made it ring.
const hush={};
const placed={id:null,level:1,talk:1,swell:0,stir:0};
const lift=()=>Math.pow(10,placed.swell*placed.stir/20);
function setRallyPriority(v=0){if(!Number.isFinite(v))return rallyPriority;v=Math.max(0,Math.min(1,v));if(v===rallyPriority)return v;const old=rallyPriority;rallyPriority=v;applyMix(false,old);return v;}
function setMix(values={}){for(const k of Object.keys(mix))if(Number.isFinite(values[k]))mix[k]=Math.max(0,Math.min(1.5,values[k]));try{localStorage.setItem(MIX_KEY,JSON.stringify(mix))}catch(_){}applyMix();promptPlaying?.gain();PB.onMix?.();return {...mix};}

const raw = {}, buf = new Map(), waits = new Set(), srcs = new Set(), ticks = new Set(), packs = {};
let run = 0, last = 0, keep = new Set();
class Stop extends Error {}
class SoundFailure extends Error {}
// Gameplay follows an audio clock from which time spent in the menu is
// removed. Web Audio parameter deadlines still use the real device clock.
let lostTime=0,frozen=null,gate,holdSupported=false;
const now=()=>frozen?.time??(ctx.currentTime-lostTime);
const isFrozen=()=>frozen!==null;

// Some engines ignore a playback rate of zero. Test a tiny ramp offline,
// with no connection to the speakers. In those engines use suspend/resume.
async function supportsHold(){
  try{
    const ac=new OfflineAudioContext(1,4096,44100),source=ac.createBufferSource();
    const b=ac.createBuffer(1,4096,44100),p=b.getChannelData(0);
    for(let i=0;i<p.length;i++)p[i]=i/p.length;
    source.buffer=b;source.connect(ac.destination);
    source.playbackRate.setValueAtTime(0,1024/44100);
    source.playbackRate.setValueAtTime(1,3072/44100);source.start();
    const out=(await ac.startRendering()).getChannelData(0);
    holdSupported=Math.abs(out[3584]-.375)<.02;
  }catch{}
}
supportsHold();

function rampGate(value){
  const g=gate.gain,t=ctx.currentTime,at=g.value;
  g.cancelScheduledValues(t);g.setValueAtTime(at,t);g.linearRampToValueAtTime(value,t+.006);
}
function freezeGame(){
  if(!ctx||frozen)return;
  const at=ctx.currentTime;
  frozen={time:at-lostTime,hold:holdSupported};
  rampGate(0);
  if(frozen.hold){
    for(const s of srcs)s.hold(at);
  }else ctx.suspend().catch(()=>{});
}
function thawGame(){
  if(!ctx||!frozen)return;
  const at=ctx.currentTime;
  lostTime=at-frozen.time;
  if(frozen.hold)for(const s of srcs)s.release(at);
  last=frozen.time;
  frozen=null;
  // Time alone cannot tell a fresh delivery from one that drained
  // into a paused output queue. No wall clock or device information.
  PB.thawCount=(PB.thawCount||0)+1;
  rampGate(1);
}

// During a route change a browser may report 'running' before any samples
// move, or restart a clock without settling the old resume promise. Check
// the clock itself. Only ask the OS for an audio route when it is stalled.
function resumeAudio(ms=4000) {
  const at=ctx.currentTime,started=performance.now();
  let asked=false,reason=null;
  const wake=()=>{
    if(asked)return;
    asked=true;
    try { window.webkit?.messageHandlers?.playing?.postMessage(1); } catch {}
    try{ctx.resume().catch(e=>{reason=e;});}catch(e){reason=e;}
  };
  if(ctx.state!=='running')wake(); // keep the original user activation
  return new Promise((resolve,reject)=>{
    const check=()=>{
      if(ctx.state==='running'&&ctx.currentTime>at){resolve();return;}
      const elapsed=performance.now()-started;
      if(elapsed>=ms||ctx.state==='closed'){
        reject(reason||new Error('Audio clock did not restart'));return;
      }
      if(elapsed>=120||ctx.state!=='running')wake();
      setTimeout(check,elapsed<125?13:55);
    };
    check();
  });
}
/* The whole game runs on the audio clock, so a clock that stops without a pause is a frozen game.
   Counts only time the page is really drawing, then tells the game, which shows its pause menu. */
let clockSeen = -1, clockStill = 0, clockWall = 0;
function watchClock() {
  const w = performance.now(), step = Math.min(100, w - clockWall); clockWall = w;
  if (!ctx||isFrozen()||document.hidden) {clockStill=0;return;}
  if (ctx.currentTime !== clockSeen) { clockSeen = ctx.currentTime; clockStill = 0; return; }
  if ((clockStill += step) < 720) return;
  clockStill = 0; PB.onStall?.();
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const bags = new Map();                                   // pick without repeats until the bag is empty
function pick(a) { const k = a.join(); let b = bags.get(k); if (!b || !b.length) { b = [...a].sort(() => Math.random() - .5); if (b.length > 1 && b[b.length - 1] === (bags.get(k + '!'))) b.reverse(); bags.set(k, b); } const v = b.pop(); bags.set(k + '!', v); return v; }

// On a cold start some native HRTFs can consume the first sound while
// their filters initialise. Require actual samples from one native panner,
// in parallel with pack fetch and decoding. Nothing reaches the game mix
// or the speakers, and no microphone or route information is involved.
let spatialReady,nativePrime;
async function primeNative(){
  // Some engines output silence while loading. Others briefly pass
  // through mono. Require the left test tone in the nearer ear first.
  let source,pan,split,sink;
  const meters=[];
  try{
    pan=ctx.createPanner();pan.panningModel='HRTF';
    if(pan.positionZ){pan.positionX.value=-1;pan.positionZ.value=-.24;}
    else pan.setPosition(-1,0,-.24);
    split=ctx.createChannelSplitter(2);
    sink=ctx.createGain();sink.gain.value=0;sink.connect(ctx.destination);
    source=ctx.createOscillator();source.frequency.value=3471;
    source.connect(pan);pan.connect(split);
    for(let i=0;i<2;i++){
      const meter=ctx.createAnalyser();
      meter.fftSize=512;
      split.connect(meter,i);meter.connect(sink);
      meters.push(meter);
    }
    const signal=new Float32Array(512);
    const power=meter=>{
      meter.getFloatTimeDomainData(signal);
      let sum=0;
      for(const sample of signal)sum+=sample*sample;
      return sum;
    };
    let directional=0;
    const deadline=performance.now()+2300;
    source.start();source.stop(ctx.currentTime+2.4);
    while(performance.now()<deadline&&ctx.state!=='closed'){
      await new Promise(ok=>setTimeout(ok,16));
      const left=power(meters[0]),right=power(meters[1]);
      // A single partially filled analyser window can briefly appear
      // lopsided even though the fall-through signal is still mono.
      if(left>1&&right>1e-6&&left>right*1.7){
        if(++directional>=3)return;
      }else directional=0;
    }
  }catch{
    // Older WebViews may lack the analyser. Don't prevent play.
  }finally{
    try{source?.stop();}catch{}
    for(const node of [source,pan,split,...meters,sink])node?.disconnect();
  }
}
function connectAudio(){
  const live=resumeAudio();
  // A first tap can arrive during a call. If its context never started,
  // perform the spatial check on the first subsequent successful tap.
  const native=live.then(()=>nativePrime??=primeNative(),()=>{});
  spatialReady=typeof PBHRTF!=='undefined'&&PBHRTF.selected!=='native'
    ?PBHRTF.load(PBHRTF.selected,ctx.sampleRate).catch(()=>native)
    :native;
  if(PB.arenas&&!opening){
    opening=PB.arenas.open(ctx,{outs:{speech:routes.speech,cue:routes.cue,environment:warped.environment,effects:warped.effects,fitting:scenery},out:rooms.world.wet,
      profile:headNow()}).then(w=>{world=w;if(w){applyMix(true);if(placed.id!==null)goTo(placed.id);}},e=>console.warn('Acoustic engine:',e));
    // Wait for it before the first ball, but not for ever.
    spatialReady=Promise.all([spatialReady,Promise.race([opening,new Promise(ok=>setTimeout(ok,9000))])]);
  }
  return live;
}
/* The engine has stopped, or this phone can't keep up. Carry on with the sound the game had before. */
const goTo=id=>PB.spaces.all[id]?setSpace(id):setRoom(...id.split('|').map(Number));
const liveOnes=new Set();
function dropWorld(error){
  if(!world)return;
  console.warn('Acoustic engine:',error);PB.arenaFailed=String(error?.message||error);
  const w=world;world=null;
  bedSend.disconnect();bedSend.connect(rooms.environment.far);
  for(const s of srcs)if(s.at3d)s.stop(.02);else if(s.fittings){s.fittings=null;s.around();}
  for(const one of liveOnes)one.again();
  try{w.end();}catch{}
  const id=placed.id;placed.id=null;if(id!==null)goTo(id);
}
function start() {
  if (ctx) return connectAudio();
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  ctx = PB.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
  const g = (to, v = 1) => { const n = ctx.createGain(); n.gain.value = v; n.connect(to); return n; };
  const lim = ctx.createWaveShaper(), cv = new Float32Array(2049);              // rounds off peaks so nothing clips
  for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .6 ? a : .6 + .36 * Math.tanh((a - .6) / .36)); }
  lim.curve = cv; lim.connect(ctx.destination); PB.end = lim;
  gate = g(lim); out = PB.out = g(gate, .85); master = ctx.createDynamicsCompressor();
  // The priority cue bus bypasses the background compressor: dialogue or crowd
  // energy must not compress away an incoming ball. All sum at the safety limiter.
  master.threshold.value = -12; master.ratio.value = 4; master.attack.value = .004; master.release.value = .15; master.connect(out);
  for(const id of busNames) routes[id]=g(id==='cue'?out:master);
  // Scene fader and music toggle are independent of user music level and ducking.
  scored=g(routes.music);musG=g(scored);music=g(musG,.5);
  for(const id of ['environment','effects']) {const f=warped[id]=ctx.createBiquadFilter(); f.frequency.value=20000;f.connect(routes[id]);}
  scenery=g(warped.environment);
  // A crowd can be on the other side of a door.
  doorway=ctx.createBiquadFilter();doorway.frequency.value=20000;doorway.Q.value=.3;doorway.connect(scenery);
  /* The place you are in. Every sound is sent on from where it is: 'near' is your end and 'far' is theirs. spaces.js
     has worked out what comes back from each. Voices ring in 'behind' and crowds in 'around', so that
     both can fall away as the ball lands, and the crowd's under the voices. The volume controls act on what goes in, so a muted sound leaves no echo. */
  Object.assign(hush,{court:g(out),crowd:g(master)});
  rooms.court={wet:g(hush.court,0)};rooms.back={wet:g(master,0)};rooms.crowd={wet:g(hush.crowd,0)};
  rooms.world={wet:g(hush.court,0)};
  for(const [zone,to] of [['near','court'],['far','court'],['behind','back'],['around','crowd']]){
    const cv=rooms[zone]=ctx.createConvolver();cv.normalize=false;cv.connect(rooms[to].wet);
  }
  rooms.speech={near:g(rooms.behind),far:g(rooms.behind)};
  rooms.environment={near:g(rooms.around),far:g(rooms.around)};
  for(const id of ['effects','cue'])rooms[id]={near:g(rooms.near),far:g(rooms.far)};
  bedSend=g(rooms.environment.far,.3);scenery.connect(bedSend);
  applyMix(true);
  return connectAudio();
}
/* Move everything into a place from spaces.js. The last place fades out first, so its echo is not cut. */
const built=new Map();let moving=0;
function impulse(pair){
  const b=ctx.createBuffer(2,pair[0].length,ctx.sampleRate);
  pair.forEach((x,i)=>b.copyToChannel(x,i));
  return b;
}
function prepare(id){
  if(!PB.spaces.all[id])return null;
  if(world)try{return world.prepare(id);}catch(e){dropWorld(e);}
  const old=built.get(id);if(old)return old;
  const made={near:impulse(PB.spaces.build(id,'near',ctx.sampleRate)),far:impulse(PB.spaces.build(id,'far',ctx.sampleRate))};
  built.set(id,made);
  // Colin borrows four other places. Nothing needs more than that at once.
  if(built.size>5)built.delete(built.keys().next().value);
  return made;
}
// Places a match will move to while the ball is in play.
function visit(ids){
  if(world)try{world.visit(ids);return;}catch(e){dropWorld(e);}
  for(const id of ids)prepare(id);
}
function moveTo(id,made,{hangs,swell=0,door=0,talk=0}){
  if(placed.id===id)return;
  const first=placed.id===null,turn=++moving,t=ctx.currentTime;
  placed.id=id;PB.hangs=hangs;
  const enter=()=>{
    if(turn!==moving)return;
    rooms.near.buffer=made.near;rooms.far.buffer=rooms.behind.buffer=rooms.around.buffer=made.far;
    Object.assign(placed,{level:1,swell,stir:0,door,talk:Math.pow(10,talk/20)});
    doorway.frequency.setTargetAtTime(door||20000,ctx.currentTime,.02);
    applyMix();
  };
  if(first){enter();return;}
  placed.level=0;applyMix();setTimeout(enter,210);
}
/* The same, in the shared engine. The rooms stand side by side, so moving is only a matter of standing in another one. */
function stepInto(id,name,{swell=0,door=0,talk=0,wet=1}={}){
  if(world.place===id)return true;
  try{
    const r=world.goInto(name);
    world.place=id;moving++;
    bedSend.disconnect();bedSend.connect(world.way('environment',r));
    PB.hangs=Math.min(6,r.T[1]);
    Object.assign(placed,{id,level:wet,swell,stir:0,door,talk:Math.pow(10,talk/20)});
    doorway.frequency.setTargetAtTime(door||20000,ctx.currentTime,.02);
    applyMix();
    return true;
  }catch(e){placed.id=null;dropWorld(e);return false;}
}
function setSpace(id){
  const s=PB.spaces.all[id];
  if(world&&stepInto(id,id,{swell:s.swell,door:s.door,...s.engine}))return;
  moveTo(id,prepare(id),{hangs:Math.min(6,PB.spaces.seconds(s)[3]),swell:s.swell,door:s.door,talk:s.talk});
}
// Somebody opens the door, and shuts it again.
function door(secs=1.4){
  if(!placed.door||!ctx)return;
  const f=doorway.frequency,t=ctx.currentTime;
  f.cancelScheduledValues(t);f.setTargetAtTime(9000,t,.05);f.setTargetAtTime(placed.door,t+secs,.12);
}
// A long rally wakes some places up. 0 is still, 1 is as loud as it gets.
function stir(v){if(placed.swell&&v!==placed.stir){placed.stir=clamp(v,0,1);applyMix();}}
// A plain room by numbers, for menus and lessons.
function setRoom(secs,wet,dark=4000,size=.02) {
  const sr=ctx.sampleRate,key=[secs,wet,dark,size].join('|');
  if(world&&stepInto(key,'plain',{wet:Math.min(1.4,wet/.22)}))return;
  if(placed.id===key)return;
  const n=Math.floor(Math.max(.15,secs)*sr),b=ctx.createBuffer(2,n,sr),L=b.getChannelData(0),R=b.getChannelData(1),a=Math.exp(-2*Math.PI*dark/sr);
  let seed=2166136261;
  for(const ch of key)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
  const roomRandom=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  let l=0,r=0,e=0;
  for(let i=0;i<n;i++){const g=Math.pow(1-i/n,2)*Math.exp(-4.6*i/n)*Math.min(1,i/(size*sr*2));l=l*a+(1-a)*(roomRandom()*2-1);r=r*a+(1-a)*(roomRandom()*2-1);L[i]=l*g;R[i]=r*g;}
  for(let k=0;k<7;k++){const t=size*(1+k*.8+roomRandom()*.5),s=k%2?1:-1,g=.5*Math.pow(.72,k),i=Math.floor(t*sr),j=Math.floor((t+.0005*s)*sr);if(i<n)L[i]+=g*(s<0?1:.6);if(j<n&&j>0)R[j]+=g*(s>0?1:.6);}
  for(let i=0;i<n;i++)e+=L[i]*L[i]+R[i]*R[i];
  const g=wet*.6/Math.sqrt(e/2);for(let i=0;i<n;i++){L[i]*=g;R[i]*=g;}
  moveTo(key,{near:b,far:b},{hangs:secs});
}

// ---- loading. Sounds arrive in packs, one file per place, and are decoded when needed
// Keep complete packs or none. A partial response must never leave a
// collection of apparently valid, truncated sounds in the cache.
const completePacks=new Set();
const packOf=new Map();
// Colin borrows four other places, and the school's lines are kept under a longer name.
const roomsOf=p=>p==='cln'?[p,'far','sla','sis','don']:p==='school'?['sch']:PB.spaces.all[p]?[p]:[];
for(const [p,index] of Object.entries(PB.index))for(const n of Object.keys(index))packOf.set(n,p);
// A place's sounds, and its room worked out. A room that's slow to come makes its own echo, so it is never waited for long.
async function getPack(p) {
  const room=world&&roomsOf(p).length&&Promise.race([world.ready(roomsOf(p)).catch(()=>{}),new Promise(ok=>setTimeout(ok,6000))]);
  await loadPack(p);await room;
}
function loadPack(p) {
  if(!Object.hasOwn(PB.index,p))return Promise.reject(new Error('Unknown pack '+p));
  return packs[p] ||= (async () => {
    const entries=Object.entries(PB.index[p]);
    const expected=Math.max(...entries.map(([, [offset,length]])=>offset+length));
    for(let t=0;;t++){
      const control=new AbortController();
      const timeout=setTimeout(()=>control.abort(),18000);
      try{
        const r=await fetch('audio/'+p+'.mp3',{signal:control.signal,...(t?{cache:'reload'}:{})});
        if(!r.ok)throw new Error('Audio pack '+p+' returned '+r.status);
        const all=await r.arrayBuffer();
        if(all.byteLength!==expected)throw new Error('Incomplete sound pack '+p);
        for(const [n,[a,l]] of entries)raw[n]=all.slice(a,a+l);
        completePacks.add(p);
        return;
      }catch(e){
        if(t>=2){delete packs[p];throw new SoundFailure('Unavailable audio pack '+p);}
        await new Promise(r=>setTimeout(r,320*(t+1)));
      }finally{clearTimeout(timeout);}
    }
  })();
}
// Called by the native memory warning. Decoded sources retain their own
// AudioBuffer. Never withdraw compressed bytes from a running decoder.
function trimIdleCompressed(){
  let released=0;
  for(const p of completePacks){
    const names=Object.keys(PB.index[p]);
    if(p==='main'||names.some(n=>pendingDecodes.has(n))) continue;
    for(const n of names){released+=raw[n]?.byteLength||0;delete raw[n];}
    completePacks.delete(p);delete packs[p];
  }
  evictIdle(8);
  return released;
}
// Some Firefox builds stall (rather than reject) on independent MP3 clips.
// Native is preferred, with a bounded fallback to Apache-2.0 / CC0 minimp3-wasm.
// All clips are known local assets; gapless trimming is vital to game cue timing.
const decodeStats={native:0,fallback:0,failed:0,timeouts:0,aligned:0,peak:0};
let nativeStalled=false, nativeReady=false, nativeProbe, decoderReady, fallbackTail=Promise.resolve();
const pendingDecodes=new Map();
const bounded=(task,ms)=>new Promise((ok,no)=>{const timer=setTimeout(()=>no(new Error('native MP3 timeout')),ms);task.then(v=>{clearTimeout(timer);ok(v)},e=>{clearTimeout(timer);no(e)})});
function fallbackDecoder(){
  return decoderReady||=(async()=>{
    const [{Decoder},res]=await Promise.all([import('./mp3-decoder/minimp3-wasm.js'),fetch('mp3-decoder/decoder.opt.wasm')]);
    if(!res.ok)throw new Error('Local MP3 decoder missing');return {Decoder,module:await WebAssembly.compile(await res.arrayBuffer())};
  })().catch(e=>{decoderReady=null;throw e});
}
// Decoders differ on MP3 priming. Native gapless output is already
// correct. Some decoders return every audio frame, while minimp3 also
// decodes the Xing header frame. Use the file's own declared frame count,
// delay and padding. Never infer silence from a quiet consonant or breath.
function frameInfo(bytes){
  let h=0;
  if(bytes[0]===73&&bytes[1]===68&&bytes[2]===51&&bytes.length>=10){
    h=10+(bytes[6]<<21|bytes[7]<<14|bytes[8]<<7|bytes[9]);
  }
  if(h+4>bytes.length||bytes[h]!==255||(bytes[h+1]&224)!==224)return;
  const version=(bytes[h+1]>>3)&3;
  const hz=[44100,48000,32000][(bytes[h+2]>>2)&3]/[4,0,2,1][version];
  if(!Number.isFinite(hz)||hz<8000)return;
  const mpeg1=version===3,mono=(bytes[h+3]&192)===192,crc=(bytes[h+1]&1)===0;
  const samples=mpeg1?1152:576;
  let i=h+4+(crc?2:0)+(mpeg1?(mono?17:32):(mono?9:17));
  const text=(j,k)=>String.fromCharCode(...bytes.subarray(j,j+k));
  if(!['Info','Xing'].includes(text(i,4))||i+16>bytes.length)return;
  const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
  const flags=d.getUint32(i+4);
  if((flags&3)!==3||d.getUint32(i+12)+h!==bytes.length)return;
  const full=d.getUint32(i+8)*samples;
  i+=16+(flags&4?100:0)+(flags&8?4:0);
  if(i+24>bytes.length||!['LAME','Lavc','Lavf'].includes(text(i,4)))return;
  const delay=(bytes[i+21]<<4)|(bytes[i+22]>>4);
  const padding=((bytes[i+22]&15)<<8)|bytes[i+23];
  if(!delay||full<=delay+padding)return;
  return {hz,samples,full,padding,lead:delay+529,length:full-delay-padding};
}
function gaplessTrim(bytes,rate,frames,header=false){
  const meta=frameInfo(bytes);
  const unchanged={start:0,count:frames};
  if(!meta)return unchanged;
  const {hz,samples,full,padding,lead,length}=meta;
  const fromHeader=header?samples:0;
  // Three lossless excerpts end at a complete MP3 frame (no end padding).
  // Some native decoders then remove the 529 decoder samples but leave the
  // encoder delay. Match that exact output length before touching its lead.
  if(!header&&!padding&&lead>529&&Math.abs((full-529)*rate/hz-frames)<=2){
    const start=Math.round((lead-529)*rate/hz);
    if(start<frames)return {start,count:frames-start};
  }
  // Rounding a resample may shift length by one or two samples. Skip
  // anything else, including any native decoder which already trimmed.
  if(Math.abs((full+fromHeader)*rate/hz-frames)>2)return unchanged;
  const start=Math.round((lead+fromHeader)*rate/hz);
  // Direct frame copies with no recorded end padding keep every remaining
  // sample. In particular, never remove the end of an extracted word.
  const count=padding>=529?Math.min(Math.round(length*rate/hz),frames-start):frames-start;
  return count>0&&start>0?{start,count}:unchanged;
}
async function mp3Fallback(rawData){
  const turn=fallbackTail.then(async()=>{
    const {Decoder,module}=await fallbackDecoder(), bytes=new Uint8Array(rawData);
    const instance=await WebAssembly.instantiate(module),d=new Decoder(instance.exports,bytes);
    if(!Number.isFinite(d.duration)||d.duration<=0||d.duration>150)throw new Error('Invalid MP3 clip duration');
    const r=d.decode(d.duration+.1),rate=r.samplingRate,ch=r.numChannels;
    if(![1,2].includes(ch)||!Number.isFinite(rate)||rate<8000||rate>96000||!r.numSamples||r.numSamples!==r.pcm.length)throw new Error('Invalid MP3 decode');
    const {start,count}=gaplessTrim(bytes,rate,r.numSamples/ch,true), b=ctx.createBuffer(ch,count,rate);
    for(let k=0;k<ch;k++){const to=b.getChannelData(k);for(let j=0;j<count;j++){const i=(start+j)*ch+k;to[j]=i<r.pcm.length?r.pcm[i]/32768:0;}}
    return b;
  });
  // Queue one decode at a time, with a turn for UI/audio callbacks between clips.
  fallbackTail=turn.catch(()=>{}).then(()=>new Promise(r=>setTimeout(r,0)));
  return turn;
}
async function nativeDecode(n){
  const b=await bounded(new Promise((ok,no)=>ctx.decodeAudioData(raw[n].slice(0),ok,no)),2500);
  if(!b||!b.length)throw new Error('No decoded samples');
  // Music loops use the existing authored music treatment.
  if(n.startsWith('u_'))return b;
  const {start,count}=gaplessTrim(new Uint8Array(raw[n]),b.sampleRate,b.length);
  if(!start)return b;
  const aligned=ctx.createBuffer(b.numberOfChannels,count,b.sampleRate);
  for(let ch=0;ch<b.numberOfChannels;ch++){
    aligned.getChannelData(ch).set(b.getChannelData(ch).subarray(start,start+count));
  }
  decodeStats.aligned++;
  return aligned;
}
function nativeError(e){
  if(String(e.message).includes('timeout')){nativeStalled=true;decodeStats.timeouts++;}
}
// A cold court requests more than 180 clips. A single unbounded burst
// can exhaust a phone's media workers or time out dozens of good clips
// while they are queued. Start the timeout only once a slot is available.
const decoderSlots=6,decodeQueue=[];
let activeDecoders=0;
async function boundedNative(n){
  if(activeDecoders<decoderSlots){
    activeDecoders++;
    decodeStats.peak=Math.max(activeDecoders,decodeStats.peak);
  }else await new Promise(ok=>decodeQueue.push(ok));
  try{
    if(nativeStalled)return null;
    return await nativeDecode(n);
  }catch(e){
    nativeError(e);
    return null;
  }finally{
    const next=decodeQueue.shift();
    if(next)next();else activeDecoders--;
  }
}
// Part of a recording, or several parts joined. See no-swing.js.
function cutClip(b,spans){
  const hz=b.sampleRate,fade=Math.round(.006*hz);
  const parts=spans.map(([from,to])=>[Math.round(from*hz),Math.min(b.length,Math.round((to??b.duration)*hz))]);
  const made=ctx.createBuffer(b.numberOfChannels,parts.reduce((n,[a,z])=>n+z-a,0),hz);
  for(let ch=0;ch<b.numberOfChannels;ch++){
    const src=b.getChannelData(ch),dst=made.getChannelData(ch);
    let at=0;
    for(const [a,z] of parts){
      const n=z-a;
      for(let i=0;i<n;i++)dst[at+i]=src[a+i]*Math.min(1,(i+1)/fade,(n-i)/fade);
      at+=n;
    }
  }
  return made;
}
async function decode(n){
  const cut=PB.cuts?.[n];
  return cut?cutClip(await decodeWhole(cut.from||n),cut.spans):decodeWhole(n);
}
async function decodeWhole(n){
  if(!raw[n]){const pack=packOf.get(n);if(pack)await getPack(pack);if(!raw[n])throw new Error('no sound '+n);}
  // Probe one clip before warm() fans out. A stalling browser gets only one
  // abandoned native decode, instead of hundreds of stuck concurrent callbacks.
  if(!nativeReady&&!nativeStalled){
    if(nativeProbe)await nativeProbe;
    else {
      nativeProbe=boundedNative(n);
      const b=await nativeProbe;
      nativeProbe=null;
      if(b){nativeReady=true;decodeStats.native++;return b;}
      return decodeBackup(n);
    }
  }
  if(!nativeStalled){
    const b=await boundedNative(n);
    if(b){nativeReady=true;decodeStats.native++;return b;}
  }
  return decodeBackup(n);
}
async function decodeBackup(n){
  try{const b=await mp3Fallback(raw[n]);decodeStats.fallback++;return b;}
  catch(e){decodeStats.failed++;throw e;}
}
// reserve a small, independent LRU for newly requested clips. A large
// match already pins more than 170 items. The old global limit could
// discard the very sound that a caller had just awaited before playing.
function evictIdle(limit){
  if(buf.size<=limit)return;
  const discard=[];
  for(const k of buf.keys())if(k!=='q_paus'&&!keep.has(k)&&!pendingDecodes.has(k))discard.push(k);
  for(let i=0;i<discard.length-limit;i++)buf.delete(discard[i]);
}
function cacheInfo(){
  let bytes=0,compressed=0;
  for(const b of buf.values())bytes+=b.numberOfChannels*b.length*4;
  for(const b of Object.values(raw))compressed+=b.byteLength;
  return {loaded:buf.size,pinned:keep.size,pending:pendingDecodes.size,bytes,compressed};
}
async function get(n) {
  let b = buf.get(n); if (b) { buf.delete(n); buf.set(n, b); return b; }
  if(pendingDecodes.has(n))return pendingDecodes.get(n);
  const p=(async()=>{try{b=await decode(n);}catch(e){console.warn('Unable to decode '+n+': '+String(e.message||e));return null;}
    buf.set(n,b);if(buf.size>keep.size+40)evictIdle(28);return b;})();
  pendingDecodes.set(n,p);try{return await p;}finally{pendingDecodes.delete(n);}
}
// Place the pause announcement after the game gate. Keep a local WAV path
// for engines whose AudioContext must suspend to hold a source in place.
let promptPlaying=null,promptTicket=0;
function stopPrompt(){
  ++promptTicket;
  promptPlaying?.stop();
}
function promptLevel(){
  return Math.min(1,.8*mix.master*mix.speech);
}
// Render an optional score and lives as one utterance. A single stop
// cancels the whole request, even on browsers using the media-element
// fallback. The game clock must not advance to read a multi-part score.
function joinSpeech(parts){
  if(parts.length===1)return parts[0];
  const hz=ctx.sampleRate;
  const sizes=parts.map(b=>Math.round(b.duration*hz));
  const gap=Math.round(.055*hz);
  const length=sizes.reduce((x,n)=>x+n)+(parts.length-1)*gap;
  const speech=ctx.createBuffer(1,length,hz),dst=speech.getChannelData(0);
  let cursor=0;
  parts.forEach((b,i)=>{
    const src=b.getChannelData(0);
    if(b.sampleRate===hz)dst.set(src,cursor);
    else for(let k=0;k<sizes[i];k++){
      const pos=k*b.sampleRate/hz,a=Math.floor(pos),b1=Math.min(src.length-1,a+1);
      dst[cursor+k]=src[a]+(src[b1]-src[a])*(pos-a);
    }
    cursor+=sizes[i]+gap;
  });
  return speech;
}
async function announcePause(id='q_paus'){
  stopPrompt();
  const ids=Array.isArray(id)?id:[id];
  if(document.hidden||!frozen||!promptLevel()||!ids.length||ids.some(k=>!PB.lines[k]))return false;
  const ticket=promptTicket;
  // A paused scene cannot await PB.get(), which intentionally completes only
  // after unpausing. This private request is independent of game time.
  const parts=ids.map(k=>buf.get(k));
  for(let i=0;i<ids.length;i++){
    if(!parts[i])parts[i]=await get(ids[i]);
    if(!parts[i]||document.hidden||ticket!==promptTicket||!frozen||!promptLevel())return false;
  }
  const b=joinSpeech(parts);
  return new Promise(done=>{
    let source,level,url,audio;
    const row=promptPlaying={
      stop(){
        if(promptPlaying!==row)return;
        promptPlaying=null;
        if(audio){audio.pause();URL.revokeObjectURL(url);}
        if(source){try{source.stop();}catch{}source.disconnect();level.disconnect();}
        done(true);
      },
      gain(){
        if(level)level.gain.setTargetAtTime(promptLevel(),ctx.currentTime,.01);
        if(audio)audio.volume=promptLevel();
      }
    };
    if(frozen.hold){
      source=ctx.createBufferSource();level=ctx.createGain();
      source.buffer=b;level.gain.value=promptLevel();
      source.connect(level);level.connect(PB.end);
      source.onended=row.stop;source.start();
    }else{
      url=URL.createObjectURL(bufferWav(b));audio=new Audio(url);
      audio.onended=audio.onerror=row.stop;row.gain();audio.play().catch(row.stop);
    }
  });
}
PB.announcePause=announcePause;
PB.voiceClip=get;   // a decoded line, even while the game is held still
PB.stopPrompt=stopPrompt;

function wavBlob(n){return bufferWav(buf.get(n));}
function bufferWav(b){
  if(!b)return null;
  const ch=b.numberOfChannels,size=b.length*ch*2,ab=new ArrayBuffer(44+size),v=new DataView(ab);
  const tag=(o,z)=>{for(let i=0;i<4;i++)v.setUint8(o+i,z.charCodeAt(i));};
  tag(0,'RIFF');v.setUint32(4,36+size,true);tag(8,'WAVE');tag(12,'fmt ');v.setUint32(16,16,true);
  v.setUint16(20,1,true);v.setUint16(22,ch,true);v.setUint32(24,b.sampleRate,true);v.setUint32(28,b.sampleRate*ch*2,true);v.setUint16(32,ch*2,true);v.setUint16(34,16,true);
  tag(36,'data');v.setUint32(40,size,true);const chans=Array.from({length:ch},(_,i)=>b.getChannelData(i));
  for(let i=0;i<b.length;i++)for(let k=0;k<ch;k++){const x=Math.max(-1,Math.min(1,chans[k][i]));v.setInt16(44+(i*ch+k)*2,Math.round(x*(x<0?32768:32767)),true);}
  return new Blob([ab],{type:'audio/wav'});
}
const warm=(names,hold)=>{
  const scene=[...new Set(names)];
  if(hold){keep=new Set(scene);evictIdle(18);}
  return Promise.all([Promise.all(scene.map(get)),spatialReady]).then(([clips])=>{
    // A missing pack can silence every ball or the entire spoken menu.
    // Never send the player on court after an incomplete scene load.
    const gap=clips.indexOf(null);
    if(gap!==-1)throw new SoundFailure('Unavailable sound '+scene[gap]);
    return clips;
  });
};
const more=names=>{for(const n of names)keep.add(n);return warm(names);};

/* mode: world (placed), voice (placed, not slowed or filtered), self (inside your head), bed (stereo place), music, ear (one ear only: pan -1 or 1) */
// Measured with tests/profile.cjs and tests/beacons.py on the actual
// output graph. Match the school's median level without losing the
// difference in timbre. The crown and Colin get bright at higher rates.
const ballDB={
  b_sla:[-1.8,-2.6,-3.2],b_far:[1.4,1.1,.2],b_mau:[1.9,1.5,.8],
  b_emp:[1.8,1.6,1],b_meg:[1.1,1.1,1.1],b_dir:[0,-2.1,-3.6],
  b_cln:[-1,-3.3,-7.4],b_wal:[-1.3,-1.3,-1.3],b_fake:[-2,-2,-2]
};
function adjustedBallLevel(n,rate){
  const levels=ballDB[n];
  if(!levels)return 1;
  const [a,b,c]=levels;
  const db=rate<1.37?a+(b-a)*clamp((rate-.9)/.47,0,1):b+(c-b)*clamp((rate-1.37)/.33,0,1);
  return Math.pow(10,db/20);
}
// Derived in memory only. The room, pitch, pause cursor and selected take
// stay identical to the source. Use playback-relative time so the whole
// envelope, including a held note, survives a manual pause.
const envelopes=new WeakMap();
function contour(source,follow){
  const cached=envelopes.get(source);
  if(cached)return cached;
  const hz=source.sampleRate;
  const b=ctx.createBuffer(source.numberOfChannels,source.length,hz);
  for(let ch=0;ch<b.numberOfChannels;ch++){
    const input=source.getChannelData(ch),out=b.getChannelData(ch);
    for(let i=0;i<out.length;i++){
      const t=i/hz;
      // The paddle transient is at 6–14 ms. The shoe and air follow.
      // Leave the chime's up/down sweep intact, then make space before
      // the first spoken consonant at 450 ms after the point.
      const gain=follow ? clamp((t-.016)/.017,0,1) :
        1-.92*clamp((t-.302)/.138,0,1);
      out[i]=input[i]*gain;
    }
  }
  envelopes.set(source,b);
  return b;
}
class Src {
  constructor(n, o = {}) {
    Object.assign(this, { n, x: 0, z: -1, y: 0, g: 1, ref: 2.5, mode: 'world', wet: .25, rate: 1, loop: false }, o);
    // Keep the cue ID stable for the mixer, tests and controls. Resolve
    // distinct recorded takes only when a game contact actually occurs.
    const choices=PB.courtTakes[n];
    const takes=choices?[n,...choices].filter(id=>buf.has(id)):null;
    this.asset=o.take&&takes?.includes(o.take)?o.take:takes?.length?pick(takes):n;
    const b = buf.get(this.asset); if (!b) { this.dead = true; this.dur = 0; if (packOf.has(n)) get(n); else console.warn('missing sound', n); return; }
    this.dur = b.duration / this.rate;
    this.startedAt = Math.max(now(),this.at||0);
    const s=this.s=ctx.createBufferSource(),P=PB.loops[n];
    if(n==='smash'&&o.followThrough)s.buffer=contour(b,true);
    else if(n==='up'||n==='down')s.buffer=contour(b,false);
    else s.buffer=b;
    s.playbackRate.value=this.rate;
    this.g*=adjustedBallLevel(n,this.rate);
    // These three original synthesised cues have a strong DC offset.
    // Reject it below audible bass, before panning or summing channels.
    let signal=s;
    if(n==='b_sla'||n==='up'||n==='down'){
      signal=this.filter=ctx.createBiquadFilter();
      signal.type='highpass';
      signal.frequency.value=24;
      signal.Q.value=-3;
      s.connect(signal);
    }
    if (this.loop) { s.loop = true; if (P) { s.loopStart = .12; s.loopEnd = .12 + P; } }
    const v = this.vol = ctx.createGain(); v.gain.value = this.g;
    this.bus=busFor(n,this);const target=routes[this.bus], positioned=this.mode==='world'||this.mode==='bed';
    const to=positioned&&warped[this.bus]?warped[this.bus]:target;
    if (this.mode === 'self') { signal.connect(v); v.connect(target); }
    else if (this.mode === 'bed') {
      s.connect(v);const crowd=n.startsWith('c_'),bed=n.startsWith('a_');
      this.around=()=>v.connect(this.bus!=='environment'?to:crowd?doorway:scenery);
      if(world&&this.bus==='environment'&&(crowd||bed))try{this.fittings=[...(bed?world.fittings(n.slice(2),this.g):[]),world.seat(v,crowd)];}catch(e){this.fittings=null;dropWorld(e);}
      if(!this.fittings)this.around();
    }
    else if (this.mode === 'music') { s.connect(v); v.connect(music); }
    else if (this.mode === 'ear') { signal.connect(v); const m = ctx.createChannelMerger(2); v.channelCount = 1; v.channelCountMode = 'explicit'; v.connect(m, 0, this.pan < 0 ? 0 : 1); m.connect(target); this.earMerger=m; this.earSide = this.pan < 0 ? -1 : 1; this.pan = null; }
    else if(world&&this.join(signal,v)){}
    else {
      this.lp = ctx.createBiquadFilter(); this.lp.Q.value = .3;
      const measured=typeof PBHRTF!=='undefined'?PBHRTF.create(ctx):null;
      const p=this.pan=measured||ctx.createPanner();
      if(!measured){p.panningModel='HRTF';p.distanceModel='linear';p.rolloffFactor=0;}
      signal.connect(this.lp);this.lp.connect(v);v.connect(measured?p.input:p);
      let output=p;
      if (this.bal !== undefined && ctx.createStereoPanner) { this.lean = ctx.createStereoPanner(); this.lean.pan.value = this.bal; p.connect(this.lean);output=this.lean; }
      output.connect(to);
      const r=rooms[this.bus];
      // wet 0 is a sound that is not in the place at all, such as the guide.
      if(r&&this.wet>.025){this.send=ctx.createGain();this.sendFar=ctx.createGain();output.connect(this.send);output.connect(this.sendFar);this.send.connect(r.near);this.sendFar.connect(r.far);}
      this.place(true);
    }
    if (frozen?.hold) this.hold(ctx.currentTime);
    const start=o.at?ctx.currentTime+Math.max(0,o.at-now()):0;
    const offset=this.loop&&P ? .12+Math.random()*P*(o.top?0:1):0;
    if(!this.loop&&(o.slice||o.startAt)){
      // Coach feedback can use just the applicable sentence from a
      // longer recording. Both offsets are in original clip seconds.
      const from=clamp(o.startAt||0,0,b.duration);
      const seconds=Math.min(b.duration-from,o.slice||b.duration);
      this.dur=seconds/this.rate;
      s.start(start,from,seconds);
    }else s.start(start,offset);
    if(this.bus==='speech'&&PB.lines[n]){
      speaking.add(this);
      speechSpace();
    }
    s.onended = () => { this.dead = true; this.at3d?.end(); srcs.delete(this); if(speaking.delete(this))speechSpace(); for(const node of [s,v,this.filter,this.lp,this.pan,this.lean,this.send,this.sendFar,this.earMerger])try{node?.disconnect()}catch(e){} };
    srcs.add(this);
  }
  /* Out into the arena, where the shared engine does the rest. False if it can't. */
  join(signal,v){
    try{
      const lp=this.lp=ctx.createBiquadFilter();lp.Q.value=-3;lp.frequency.value=this.cut||20000;
      signal.connect(lp);lp.connect(v);
      // wet 0 is a sound that is not in the place at all, such as the guide.
      const speech=this.bus==='speech',ball=this.n==='roll'||this.n.startsWith('b_');
      const share=this.wet>.025?ball?world.clear:1:0;
      this.at3d=world.add(v,this.bus,{x:this.x,y:this.y,z:this.z,bal:this.bal,ref:this.ref,speech,wet:share*(speech?.36:1),echo:Math.min(1,share*mix.echo),travel:ball?world.pass:0,clip:this.s.buffer,
        // A mouth throws little treble behind it. Everything else sounds all ways, so the room answers it brighter.
        round:!speech&&!MOUTHS.test(this.n)});
      this.at3d.hard=share===1&&(this.bus==='effects'||this.bus==='cue');
      this.place(true);
      return true;
    }catch(e){
      this.at3d=null;dropWorld(e);
      for(const n of [signal,this.lp,v])try{n.disconnect();}catch{}
      return false;
    }
  }
  hold(t){
    if(this.dead||this.heldRate!==undefined)return;
    const r=this.s.playbackRate;
    this.heldRate=r.value||this.targetRate||this.rate;
    r.cancelScheduledValues(t);
    r.setValueAtTime(0,t);
  }
  release(t){
    if(this.dead||this.heldRate===undefined)return;
    // A latch or other source scheduled just ahead of the pause must
    // still wait the rest of that interval before becoming audible.
    const start=t+Math.max(0,(this.at||0)-now()),r=this.s.playbackRate;
    r.cancelScheduledValues(t);
    r.setValueAtTime(this.heldRate,start);
    r.setTargetAtTime(this.targetRate??this.rate,start,.025);
    delete this.heldRate;
  }
  place(snap) {
    if (this.at3d&&!this.dead&&world) {
      const g=this.g*world.put(this.at3d,{x:this.x,y:this.y,z:this.z,bal:this.bal,speech:this.bus==='speech'}),t=ctx.currentTime;
      if(snap)this.vol.gain.value=g;else this.vol.gain.setTargetAtTime(g,t,.02);
      if(this.cut)this.lp.frequency.setTargetAtTime(this.cut,t,.02);
      return;
    }
    if (!this.pan || this.dead) return;
    const d = Math.hypot(this.x, this.z, this.y), a = Math.atan2(this.x, -this.z), back = clamp((Math.abs(a) - 1.6) / 1.4, 0, 1);
    const g = this.g * this.ref / (this.ref + Math.max(0, d - 1)) * (1 - .18 * back), f = clamp(20000 / (1 + d * .035) * (1 - .6 * back), 180, 20000);
    const m = Math.max(d, .35), k = m < 1 ? 1 / m : 1, t = ctx.currentTime, set = (ap, v) => { if (snap) ap.value = v; else ap.setTargetAtTime(v, t, .02); }, p = this.pan, Z = this.z * k || -.001;
    if (p.positionX) { set(p.positionX, this.x * k); set(p.positionY, this.y * k); set(p.positionZ, Z); } else p.setPosition(this.x * k, this.y * k, Z);
    if (this.send && (snap || this.loop)) {
      // Further off, less comes straight to you and more comes by way of the walls.
      const share = Math.min(1.3, .4 + this.wet * 3), away = clamp((d - 1) / 2.5, 0, 1), words = this.bus === 'speech' ? .36 : 1;
      set(this.send.gain, share * words * Math.cos(away * Math.PI / 2)); set(this.sendFar.gain, share * words * Math.sin(away * Math.PI / 2));
    }
    set(this.vol.gain, g); if (this.lean && !snap) set(this.lean.pan, this.bal); set(this.lp.frequency, this.cut ? Math.min(this.cut, f) : f);
  }
  stop(f=.08){
    if(!this.s||this.dead)return;
    const t=ctx.currentTime;
    this.dead=true;
    srcs.delete(this);
    if(speaking.delete(this))speechSpace();
    for(const q of this.fittings||[])try{q.stop(f);}catch{}
    try{
      this.vol.gain.cancelScheduledValues(t);
      if(this.startedAt>now()){
        this.cancelled=true;
        // No tail to fade. A release envelope could otherwise make an
        // obsolete timing cue audible during its first few milliseconds.
        this.vol.gain.setValueAtTime(0,t);
        this.s.stop(t);
      }else{
        this.vol.gain.setTargetAtTime(0,t,f/3);
        this.s.stop(t+f*1.6+.02);
      }
    }catch{}
  }
  fade(g, s = .5) { this.g = g; for(const f of this.fittings||[])f.g(g); if (!this.pan && !this.at3d && this.vol) this.vol.gain.setTargetAtTime(g, ctx.currentTime, s / 3); }
  speed(r, s = .05) {
    if (!this.s || this.dead || r===this.targetRate) return;
    this.targetRate=r;
    if (this.heldRate===undefined) this.s.playbackRate.setTargetAtTime(r,ctx.currentTime,s);
  }
}
const play = (n, o) => new Src(n, o);

// A scene that was quit while it was still loading must stop there, not carry on underneath the menu.
function ours(p) {
  const r=run;
  const q=p.then(async v=>{
    if (r!==run) throw new Stop();
    if (isFrozen()) await wait(0);
    if (r!==run) throw new Stop();
    return v;
  });
  q.catch(()=>{});
  return q;
}

// ---- time: scenes wait on the audio clock, so pausing the sound pauses everything
const wait = s => { const r = run; return new Promise((ok, no) => waits.add({ t: now() + s, ok: () => run === r ? ok() : no(new Stop()), r })); };
const until = (fn, max = 1e9) => { const r = run; return new Promise((ok, no) => waits.add({ fn, t: now() + max, ok: v => run === r ? ok(v) : no(new Stop()), r })); };
function frame() {
  if (!ctx || isFrozen() || ctx.state !== 'running') return;
  const t = now(); let dt = Math.min(.12, t - last); if (dt <= 0) return; last = t;
  for (const f of [...ticks]) f(dt, t);
  for (const s of srcs) s.place();
  if(world)try{for(const one of liveOnes)one.place();world.frame(dt);}catch(e){dropWorld(e);}
  for (const w of [...waits]) { if (w.r !== run) { waits.delete(w); w.ok(); continue; } const hit = w.fn ? w.fn() : false; if (hit || t >= w.t) { waits.delete(w); w.ok(hit); } }
}
const loopF = () => { requestAnimationFrame(loopF); watchClock(); frame(); }; requestAnimationFrame(loopF);
function cancel() { run++; PB.fm?.clear();PB.places?.leave(); ticks.clear(); for (const s of [...srcs]) s.stop(.2); if (ctx) for(const f of Object.values(warped)) f.frequency.setTargetAtTime(20000,ctx.currentTime,.02); setRallyPriority(0); for (const w of [...waits]) { waits.delete(w); w.ok(); } }
/* somebody talking right now, placed in the room. It ducks with the rest of the speech when a ball is close */
function liveVoice(node){
  const g=ctx.createGain();g.gain.value=2.2;node.connect(g);
  let p,send,v,at,x=0,z=-2.6;
  const one={
    join(){
      if(world)try{
        v=ctx.createGain();g.connect(v);at=world.add(v,'speech',{x,z,y:0,ref:2.5,speech:true,wet:.36,echo:.6});one.place();return;
      }catch(e){at=null;dropWorld(e);}
      p=ctx.createPanner();send=ctx.createGain();p.panningModel='HRTF';p.distanceModel='linear';p.rolloffFactor=0;
      g.connect(p);p.connect(routes.speech);p.connect(send);send.connect(rooms.speech.far);one.place();
    },
    place(){
      const t=ctx.currentTime;
      // As loud wherever they stand: a microphone is quieter than a recording as it is.
      if(at&&world)v.gain.setTargetAtTime(world.put(at,{x,z,y:0,speech:true})*(1.5+Math.hypot(x,z))/2.5,t,.05);
      else if(p?.positionX){p.positionX.setTargetAtTime(x,t,.05);p.positionZ.setTargetAtTime(z,t,.05);}
      else p?.setPosition(x,0,z);
    },
    again(){if(at){at=null;g.disconnect();one.join();}}
  };
  one.join();liveOnes.add(one);
  return {place(a,b){x=a;z=b;one.place();},gain:g.gain,end(){liveOnes.delete(one);at?.end();for(const n of [g,p,send,v])n?.disconnect();}};
}
// The chosen headphone profile, in the shared engine: a real person's head, or one of the two dummy heads if a player has picked it.
// The ears picked in the settings, or else the pair the player found by listening, or else the usual ones.
const headNow=()=>({D1:0,D2:1})[typeof PBHRTF==='undefined'?'':PBHRTF.selected]??(typeof PBEars==='undefined'?null:PBEars.saved().profile)??8;
const fitHead=()=>{if(world)PB3D.fit(ctx,{profile:headNow()}).catch(()=>{});};
Object.assign(PB, { fitHead, earOut: () => routes.effects, liveVoice, start, resumeAudio, freezeGame, thawGame, isFrozen, setRoom, setSpace, prepare, visit, door, stir, where:()=>placed.id, walk:x=>{if(world)try{world.stand(x);}catch(e){dropWorld(e);}}, inEngine:()=>!!world, getPack: p => ours(getPack(p)), get: n => ours(get(n)), warm: (n, h) => ours(warm(n, h)), more: n => ours(more(n)), play, wait, until, cancel, Stop, clamp, rnd, pick, ticks, srcs, now, raw, frame, has: n => buf.has(n),
  SoundFailure,trimIdleCompressed, cacheInfo, setMix, getMix:()=>({...mix}), wavBlob, audioDecodeStats:()=>({...decodeStats}), setRallyPriority, getRallyPriority:()=>rallyPriority, busFor,
  slow: on => {for(const f of Object.values(warped))f.frequency.setTargetAtTime(on ? 2400 : 20000,ctx.currentTime,.1);}, musVol: (v, s = .5) => {if(music) smoothed(music.gain,v,Math.max(.006,s));}, musOn: v => { if(musG)musG.gain.value = v; } });
}
