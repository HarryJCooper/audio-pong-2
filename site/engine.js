/* Audio Pong 2: sound engine. Every sound in the world has a place around your head, through an
   HRTF panner (what a real head and ears do to sound), a distance curve and a shared room. */
'use strict';
const PB = globalThis.PB || (globalThis.PB = {});
{
let ctx, master, music, musG, out;
const routes = {}, rooms = {}, warped = {};
const MIX_KEY = 'audio-pong-2-mix-v1';
const mixDefaults = {speech:1,music:1,environment:1,effects:1,master:1};
const mix = {...mixDefaults};
try {const saved=JSON.parse(localStorage.getItem(MIX_KEY)); for(const k of Object.keys(mix)) if(Number.isFinite(saved?.[k])) mix[k]=Math.max(0,Math.min(1.5,saved[k]));}catch(_){}
let rallyPriority=0;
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
const mixTargets=new WeakMap();
function smoothed(param,n,seconds=.06) {
  if(mixTargets.get(param)===n)return;
  mixTargets.set(param,n);
  const t=ctx.currentTime,current=param.value;
  try{param.cancelAndHoldAtTime(t);}catch(_){param.cancelScheduledValues(t);param.setValueAtTime(current,t);}
  param.linearRampToValueAtTime(n,t+seconds); // exact mute, not an asymptotic near-zero
}
function applyMix(snap=false,prior=0) {
  if(!ctx)return;
  const target={speech:mix.speech*(1-.82*rallyPriority),music:mix.music*(1-.88*rallyPriority),environment:mix.environment*(1-.78*rallyPriority),effects:mix.effects*(1-.38*rallyPriority),cue:mix.effects};
  const set=(p,v)=>{if(snap){p.value=v;mixTargets.set(p,v);}else smoothed(p,v,rallyPriority>=prior?.075:.18);};
  for(const id of busNames)set(routes[id].gain,target[id]);
  set(out.gain,.85*mix.master);
}
function setRallyPriority(v=0){if(!Number.isFinite(v))return rallyPriority;v=Math.max(0,Math.min(1,v));if(v===rallyPriority)return v;const old=rallyPriority;rallyPriority=v;applyMix(false,old);return v;}
function setMix(values={}){for(const k of Object.keys(mix))if(Number.isFinite(values[k]))mix[k]=Math.max(0,Math.min(1.5,values[k]));try{localStorage.setItem(MIX_KEY,JSON.stringify(mix))}catch(_){}applyMix();return {...mix};}

const raw = {}, buf = new Map(), waits = new Set(), srcs = new Set(), ticks = new Set(), packs = {};
let run = 0, last = 0, keep = new Set();
class Stop extends Error {}
const now = () => ctx.currentTime, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const bags = new Map();                                   // pick without repeats until the bag is empty
function pick(a) { const k = a.join(); let b = bags.get(k); if (!b || !b.length) { b = [...a].sort(() => Math.random() - .5); if (b.length > 1 && b[b.length - 1] === (bags.get(k + '!'))) b.reverse(); bags.set(k, b); } const v = b.pop(); bags.set(k + '!', v); return v; }

function start() {
  if (ctx) return ctx.resume();
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  ctx = PB.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
  ctx.addEventListener('statechange', () => { if (ctx.state !== 'running') PB.onCut?.(); });
  const g = (to, v = 1) => { const n = ctx.createGain(); n.gain.value = v; n.connect(to); return n; };
  const lim = ctx.createWaveShaper(), cv = new Float32Array(2049);              // rounds off peaks so nothing clips
  for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .6 ? a : .6 + .36 * Math.tanh((a - .6) / .36)); }
  lim.curve = cv; lim.connect(ctx.destination); PB.end = lim;
  out = PB.out = g(lim, .85); master = ctx.createDynamicsCompressor();
  // The priority cue bus bypasses the background compressor: dialogue or crowd
  // energy must not compress away an incoming ball. All sum at the safety limiter.
  master.threshold.value = -12; master.ratio.value = 4; master.attack.value = .004; master.release.value = .15; master.connect(out);
  for(const id of busNames) routes[id]=g(id==='cue'?out:master);
  // Scene fader and music toggle are independent of user music level and ducking.
  musG=g(routes.music,1); music=g(musG,.5);
  for(const id of ['environment','effects']) {const f=warped[id]=ctx.createBiquadFilter(); f.frequency.value=20000;f.connect(routes[id]);}
  // Keep each wet send within its original mix bus: muting/ducking a sound
  // must also mute/duck its tail. A common generated IR is shared across buses.
  for(const id of ['speech','environment','effects','cue']){
    const input=ctx.createGain(), cv=ctx.createConvolver(), wet=g(routes[id],.3);
    input.connect(cv);cv.connect(wet);rooms[id]={input,cv,wet};
  }
  applyMix(true);
  // A measured profile selected before context creation must load at the actual device rate.
  if(typeof PBHRTF!=='undefined'&&PBHRTF.selected!=='native')PBHRTF.load(PBHRTF.selected,ctx.sampleRate).catch(e=>console.warn('Measured HRTF unavailable',e));
  return ctx.resume();
}
function setRoom(secs, wet, dark = 4000, size = .02) {    // early echoes that reach one ear first, then a tail that differs in each ear
  const sr = ctx.sampleRate, n = Math.floor(Math.max(.15, secs) * sr), b = ctx.createBuffer(2, n, sr), L = b.getChannelData(0), R = b.getChannelData(1), a = Math.exp(-2 * Math.PI * dark / sr);
  let l = 0, r = 0;
  for (let i = 0; i < n; i++) { const e = Math.pow(1 - i / n, 2) * Math.exp(-4.6 * i / n) * Math.min(1, i / (size * sr * 2)); l = l * a + (1 - a) * (Math.random() * 2 - 1); r = r * a + (1 - a) * (Math.random() * 2 - 1); L[i] = l * e; R[i] = r * e; }
  for (let k = 0; k < 7; k++) { const t = size * (1 + k * .8 + Math.random() * .5), s = k % 2 ? 1 : -1, g = .5 * Math.pow(.72, k), i = Math.floor(t * sr), j = Math.floor((t + .0005 * s) * sr); if (i < n) L[i] += g * (s < 0 ? 1 : .6); if (j < n && j > 0) R[j] += g * (s > 0 ? 1 : .6); }
  for(const r of Object.values(rooms)){r.cv.buffer=b;r.wet.gain.value=wet;}
}

// ---- loading. Sounds arrive in packs, one file per place, and are decoded when needed
function getPack(p) {
  return packs[p] ||= (async () => {
    for (let t = 0; ; t++) try {
      const r = await fetch('audio/' + p + '.mp3'); if (!r.ok) throw new Error(r.status); const all = await r.arrayBuffer();
      for (const n in PB.index[p]) { const [a, l] = PB.index[p][n]; raw[n] = all.slice(a, a + l); } return;
    } catch (e) { if (t > 2) { delete packs[p]; throw e; } await new Promise(r => setTimeout(r, 500 * (t + 1))); }
  })();
}
// Some Firefox builds stall (rather than reject) on independent MP3 clips.
// Native is preferred, with a bounded fallback to Apache-2.0 / CC0 minimp3-wasm.
// All clips are known local assets; gapless trimming is vital to game cue timing.
const decodeStats={native:0,fallback:0,failed:0,timeouts:0};
let nativeStalled=false, nativeReady=false, nativeProbe, decoderReady, fallbackTail=Promise.resolve();
const pendingDecodes=new Map();
const bounded=(task,ms)=>new Promise((ok,no)=>{const timer=setTimeout(()=>no(new Error('native MP3 timeout')),ms);task.then(v=>{clearTimeout(timer);ok(v)},e=>{clearTimeout(timer);no(e)})});
function fallbackDecoder(){
  return decoderReady||=(async()=>{
    const [{Decoder},res]=await Promise.all([import('./mp3-decoder/minimp3-wasm.js'),fetch('mp3-decoder/decoder.opt.wasm')]);
    if(!res.ok)throw new Error('Local MP3 decoder missing');return {Decoder,module:await WebAssembly.compile(await res.arrayBuffer())};
  })().catch(e=>{decoderReady=null;throw e});
}
function gaplessTrim(bytes,rate,frames){
  // LAME/Lavc Info/Xing header, skipping optional flags (frames/bytes/toc/quality).
  let h=0;if(bytes[0]===73&&bytes[1]===68&&bytes[2]===51&&bytes.length>=10)h=10+(bytes[6]<<21|bytes[7]<<14|bytes[8]<<7|bytes[9]);
  if(bytes[h]!==255||(bytes[h+1]&224)!==224)return {start:0,count:frames};
  const mpeg1=(bytes[h+1]&24)===24,mono=(bytes[h+3]&192)===192,crc=(bytes[h+1]&1)===0;
  let i=h+4+(crc?2:0)+(mpeg1?(mono?17:32):(mono?9:17));const text=(j,k)=>String.fromCharCode(...bytes.subarray(j,j+k));
  if(text(i,4)!=='Info'&&text(i,4)!=='Xing')return {start:0,count:frames};
  if(i+8>bytes.length)return {start:0,count:frames};
  const flags=(bytes[i+4]<<24)|(bytes[i+5]<<16)|(bytes[i+6]<<8)|bytes[i+7];i+=8;
  for(const [flag,n] of [[1,4],[2,4],[4,100],[8,4]])if(flags&flag)i+=n;
  if(i+24>bytes.length||!['LAME','Lavc','Lavf'].includes(text(i,4)))return {start:0,count:frames};
  const delay=(bytes[i+21]<<4)|(bytes[i+22]>>4),padding=((bytes[i+22]&15)<<8)|bytes[i+23],headerFrame=mpeg1?1152:576;
  const start=headerFrame+delay+529,count=frames-headerFrame-delay-padding;
  return count>0&&start<frames&&count<=frames?{start,count}:{start:0,count:frames};
}
async function mp3Fallback(rawData){
  const turn=fallbackTail.then(async()=>{
    const {Decoder,module}=await fallbackDecoder(), bytes=new Uint8Array(rawData);
    const instance=await WebAssembly.instantiate(module),d=new Decoder(instance.exports,bytes);
    if(!Number.isFinite(d.duration)||d.duration<=0||d.duration>150)throw new Error('Invalid MP3 clip duration');
    const r=d.decode(d.duration+.1),rate=r.samplingRate,ch=r.numChannels;
    if(![1,2].includes(ch)||!Number.isFinite(rate)||rate<8000||rate>96000||!r.numSamples||r.numSamples!==r.pcm.length)throw new Error('Invalid MP3 decode');
    const {start,count}=gaplessTrim(bytes,rate,r.numSamples/ch), b=ctx.createBuffer(ch,count,rate);
    for(let k=0;k<ch;k++){const to=b.getChannelData(k);for(let j=0;j<count;j++){const i=(start+j)*ch+k;to[j]=i<r.pcm.length?r.pcm[i]/32768:0;}}
    return b;
  });
  // Queue one decode at a time, with a turn for UI/audio callbacks between clips.
  fallbackTail=turn.catch(()=>{}).then(()=>new Promise(r=>setTimeout(r,0)));
  return turn;
}
async function nativeDecode(n){
  const b=await bounded(new Promise((ok,no)=>ctx.decodeAudioData(raw[n].slice(0),ok,no)),2500);
  if(!b||!b.length)throw new Error('No decoded samples');return b;
}
function nativeError(e){
  if(String(e.message).includes('timeout')){nativeStalled=true;decodeStats.timeouts++;}
}
async function decode(n){
  if(!raw[n]){const pack=Object.keys(PB.index).find(p=>Object.prototype.hasOwnProperty.call(PB.index[p],n));if(pack)await getPack(pack);if(!raw[n])throw new Error('no sound '+n);}
  // Probe one clip before warm() fans out. A stalling browser gets only one
  // abandoned native decode, instead of hundreds of stuck concurrent callbacks.
  let probed=false;
  if(!nativeReady&&!nativeStalled){
    if(nativeProbe){try{await nativeProbe}catch(_){}}
    else {
      probed=true;nativeProbe=nativeDecode(n);
      try{const b=await nativeProbe;nativeReady=true;decodeStats.native++;return b;}
      catch(e){nativeError(e);}finally{nativeProbe=null;}
    }
  }
  if(!probed&&!nativeStalled)try{
    const b=await nativeDecode(n);nativeReady=true;decodeStats.native++;return b;
  }catch(e){nativeError(e);}
  try{const b=await mp3Fallback(raw[n]);decodeStats.fallback++;return b;}
  catch(e){decodeStats.failed++;throw e;}
}
async function get(n) {
  let b = buf.get(n); if (b) { buf.delete(n); buf.set(n, b); return b; }
  if(pendingDecodes.has(n))return pendingDecodes.get(n);
  const p=(async()=>{try{b=await decode(n);}catch(e){console.warn('Unable to decode '+n+': '+String(e.message||e));return null;}
    buf.set(n,b);if(buf.size>170)for(const k of buf.keys()){if(k!=='q_paus'&&!keep.has(k)){buf.delete(k);if(buf.size<=150)break;}}return b;})();
  pendingDecodes.set(n,p);try{return await p;}finally{pendingDecodes.delete(n);}
}
// A paused menu can play a cached narration via HTMLAudio without the suspended
// game context or a browser's broken native MP3 decoder. No network or transcoder.
function wavBlob(n){
  const b=buf.get(n);if(!b)return null;
  const ch=b.numberOfChannels,size=b.length*ch*2,ab=new ArrayBuffer(44+size),v=new DataView(ab);
  const tag=(o,z)=>{for(let i=0;i<4;i++)v.setUint8(o+i,z.charCodeAt(i));};
  tag(0,'RIFF');v.setUint32(4,36+size,true);tag(8,'WAVE');tag(12,'fmt ');v.setUint32(16,16,true);
  v.setUint16(20,1,true);v.setUint16(22,ch,true);v.setUint32(24,b.sampleRate,true);v.setUint32(28,b.sampleRate*ch*2,true);v.setUint16(32,ch*2,true);v.setUint16(34,16,true);
  tag(36,'data');v.setUint32(40,size,true);const chans=Array.from({length:ch},(_,i)=>b.getChannelData(i));
  for(let i=0;i<b.length;i++)for(let k=0;k<ch;k++){const x=Math.max(-1,Math.min(1,chans[k][i]));v.setInt16(44+(i*ch+k)*2,Math.round(x*(x<0?32768:32767)),true);}
  return new Blob([ab],{type:'audio/wav'});
}
const warm = (names, hold) => { if (hold) keep = new Set(names); return Promise.all(names.map(get)); };
const more = names => { for (const n of names) keep.add(n); return Promise.all(names.map(get)); };

/* mode: world (placed), voice (placed, not slowed or filtered), self (inside your head), bed (stereo place), music, ear (one ear only: pan -1 or 1) */
class Src {
  constructor(n, o = {}) {
    Object.assign(this, { n, x: 0, z: -1, y: 0, g: 1, ref: 2.5, mode: 'world', wet: .25, rate: 1, loop: false }, o);
    const b = buf.get(n); if (!b) { this.dead = true; this.dur = 0; if (raw[n]) get(n); else console.warn('missing sound', n); return; }
    this.dur = b.duration / this.rate;
    const s = this.s = ctx.createBufferSource(), P = PB.loops[n]; s.buffer = b; s.playbackRate.value = this.rate;
    if (this.loop) { s.loop = true; if (P) { s.loopStart = .12; s.loopEnd = .12 + P; } }
    const v = this.vol = ctx.createGain(); v.gain.value = this.g;
    this.bus=busFor(n,this);const target=routes[this.bus], positioned=this.mode==='world'||this.mode==='bed';
    const to=positioned&&warped[this.bus]?warped[this.bus]:target;
    if (this.mode === 'self') { s.connect(v); v.connect(target); }
    else if (this.mode === 'bed') { s.connect(v); v.connect(to); }
    else if (this.mode === 'music') { s.connect(v); v.connect(music); }
    else if (this.mode === 'ear') { s.connect(v); const m = ctx.createChannelMerger(2); v.channelCount = 1; v.channelCountMode = 'explicit'; v.connect(m, 0, this.pan < 0 ? 0 : 1); m.connect(target); this.earMerger=m; this.pan = null; }
    else {
      this.lp = ctx.createBiquadFilter(); this.lp.Q.value = .3;
      const measured=typeof PBHRTF!=='undefined'?PBHRTF.create(ctx):null;
      const p=this.pan=measured||ctx.createPanner();
      if(!measured){p.panningModel='HRTF';p.distanceModel='linear';p.rolloffFactor=0;}
      s.connect(this.lp);this.lp.connect(v);v.connect(measured?p.input:p);
      let output=p;
      if (this.bal !== undefined && ctx.createStereoPanner) { this.lean = ctx.createStereoPanner(); this.lean.pan.value = this.bal; p.connect(this.lean);output=this.lean; }
      output.connect(to);
      const r=rooms[this.bus];if(r){this.send=ctx.createGain();this.send.gain.value=this.bus==='cue'?Math.min(.16,this.wet):this.wet;output.connect(this.send);this.send.connect(r.input);}
      this.place(true);
    }
    s.start(o.at || 0, this.loop && P ? .12+Math.random()*P*(o.top?0:1) : 0);
    s.onended = () => { this.dead = true; srcs.delete(this); for(const node of [s,v,this.lp,this.pan,this.lean,this.send,this.earMerger])try{node?.disconnect()}catch(e){} };
    srcs.add(this);
  }
  place(snap) {
    if (!this.pan || this.dead) return;
    const d = Math.hypot(this.x, this.z, this.y), a = Math.atan2(this.x, -this.z), back = clamp((Math.abs(a) - 1.6) / 1.4, 0, 1);
    const g = this.g * this.ref / (this.ref + Math.max(0, d - 1)) * (1 - .18 * back), f = clamp(20000 / (1 + d * .035) * (1 - .6 * back), 180, 20000);
    const m = Math.max(d, .35), k = m < 1 ? 1 / m : 1, t = now(), set = (ap, v) => { if (snap) ap.value = v; else ap.setTargetAtTime(v, t, .02); }, p = this.pan, Z = this.z * k || -.001;
    if (p.positionX) { set(p.positionX, this.x * k); set(p.positionY, this.y * k); set(p.positionZ, Z); } else p.setPosition(this.x * k, this.y * k, Z);
    set(this.vol.gain, g); if (this.lean && !snap) set(this.lean.pan, this.bal); set(this.lp.frequency, this.cut ? Math.min(this.cut, f) : f);
  }
  stop(f = .08) { if (!this.s || this.dead) return; const t = now(); this.dead = true; srcs.delete(this); try { this.vol.gain.cancelScheduledValues(t); this.vol.gain.setTargetAtTime(0, t, f / 3); this.s.stop(t + f * 1.6 + .02); } catch (e) {} }
  fade(g, s = .5) { this.g = g; if (!this.pan && this.vol) this.vol.gain.setTargetAtTime(g, now(), s / 3); }
  speed(r, s = .05) { this.s && this.s.playbackRate.setTargetAtTime(r, now(), s); }
}
const play = (n, o) => new Src(n, o);

// A scene that was quit while it was still loading must stop there, not carry on underneath the menu.
function ours(p) { const r = run, q = p.then(v => { if (r !== run) throw new Stop(); return v; }); q.catch(() => {}); return q; }

// ---- time: scenes wait on the audio clock, so pausing the sound pauses everything
const wait = s => { const r = run; return new Promise((ok, no) => waits.add({ t: now() + s, ok: () => run === r ? ok() : no(new Stop()), r })); };
const until = (fn, max = 1e9) => { const r = run; return new Promise((ok, no) => waits.add({ fn, t: now() + max, ok: v => run === r ? ok(v) : no(new Stop()), r })); };
function frame() {
  if (!ctx || ctx.state !== 'running') return;
  const t = now(); let dt = Math.min(.12, t - last); if (dt <= 0) return; last = t;
  for (const f of [...ticks]) f(dt, t);
  for (const s of srcs) s.place();
  for (const w of [...waits]) { if (w.r !== run) { waits.delete(w); w.ok(); continue; } const hit = w.fn ? w.fn() : false; if (hit || t >= w.t) { waits.delete(w); w.ok(hit); } }
}
const loopF = () => { requestAnimationFrame(loopF); frame(); }; requestAnimationFrame(loopF);
function cancel() { run++; ticks.clear(); for (const s of [...srcs]) s.stop(.2); if (ctx) for(const f of Object.values(warped)) f.frequency.setTargetAtTime(20000,now(),.02); setRallyPriority(0); for (const w of [...waits]) { waits.delete(w); w.ok(); } }
/* somebody talking right now, placed in the room. It ducks with the rest of the speech when a ball is close */
function liveVoice(node){
  const g=ctx.createGain(),p=ctx.createPanner(),s=ctx.createGain();g.gain.value=2.2;s.gain.value=.2;p.panningModel='HRTF';p.distanceModel='linear';p.rolloffFactor=0;
  node.connect(g);g.connect(p);p.connect(routes.speech);p.connect(s);s.connect(rooms.speech.input);
  const place=(x,z)=>{if(p.positionX){p.positionX.setTargetAtTime(x,now(),.05);p.positionZ.setTargetAtTime(z,now(),.05);}else p.setPosition(x,0,z);};place(0,-2.6);
  return {place,gain:g.gain,end(){for(const n of [g,p,s])n.disconnect();}};
}
Object.assign(PB, { liveVoice, start, setRoom, getPack: p => ours(getPack(p)), get: n => ours(get(n)), warm: (n, h) => ours(warm(n, h)), more: n => ours(more(n)), play, wait, until, cancel, Stop, clamp, rnd, pick, ticks, srcs, now, raw, frame, has: n => buf.has(n),
  setMix, getMix:()=>({...mix}), wavBlob, audioDecodeStats:()=>({...decodeStats}), setRallyPriority, getRallyPriority:()=>rallyPriority, busFor,
  slow: on => {for(const f of Object.values(warped))f.frequency.setTargetAtTime(on ? 2400 : 20000,now(),.1);}, musVol: (v, s = .5) => music?.gain.setTargetAtTime(v, now(), Math.max(.003,s/3)), musOn: v => { if(musG)musG.gain.value = v; } });
}
