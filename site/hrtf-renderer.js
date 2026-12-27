/* Measured SADIE II HRIRs (University of York, Apache-2.0).
 * A mono point source is filtered into left/right at a measured direction;
 * independently measured directional responses, no stereo-pan approximation.
 * Crossfade between two native optimized convolution paths; never mutate a live FIR.
 */
'use strict';
const PBHRTF=(()=>{
  const bank=new Map(), pending=new Map(), byContext=new WeakMap();
  let manifestPromise, selected='native', revision=0;
  const info={native:'Browser HRTF (original)',D1:'Measured Neumann KU100',D2:'Measured KEMAR'};
  const normAngle=a=>(a%360+360)%360;
  function index(x,y,z){
    // SOFA +azimuth is listener-left. WebAudio +x is listener-right; -z ahead.
    const az=normAngle(Math.atan2(-x,-z)*180/Math.PI), el=Math.atan2(y,Math.hypot(x,z))*180/Math.PI;
    const ai=Math.round(az/5)%72, ei=Math.max(0,Math.min(12,Math.round((el+90)/15)));
    return ei*72+ai;
  }
  async function fetchChart(path,kind){
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),8500);
    try{
      const r=await fetch(path,{signal:controller.signal});
      if(!r.ok)throw new Error('HRTF unavailable');
      return await r[kind]();
    }finally{clearTimeout(timeout);}
  }
  async function load(id,sr){
    if(id==='native')return null;
    if(!info[id])throw new Error('Unknown HRTF profile');
    const rate=sr===44100?44100:48000, k=id+'-'+rate;
    if(bank.has(k))return bank.get(k);
    if(pending.has(k))return pending.get(k);
    const p=(async()=>{
      manifestPromise ||= fetchChart('hrtf/manifest.json','json').catch(e=>{manifestPromise=null;throw e});
      const m=await manifestPromise, cfg=m.profiles[id].formats[rate];
      const bytes=await fetchChart('hrtf/'+cfg.file,'arrayBuffer');if(bytes.byteLength!==cfg.bytes)throw new Error('HRTF pack size mismatch');
      if(window.crypto?.subtle){const dig=await crypto.subtle.digest('SHA-256',bytes);const hex=Array.from(new Uint8Array(dig),b=>b.toString(16).padStart(2,'0')).join('');if(hex!==cfg.sha256)throw new Error('HRTF pack checksum mismatch')}
      const ds={id,rate,taps:cfg.taps,scale:cfg.scale,data:new DataView(bytes)};bank.set(k,ds);return ds;
    })();
    pending.set(k,p);try{return await p}finally{pending.delete(k)}
  }
  async function select(id,sr=48000){const r=++revision;await load(id,sr);if(r===revision)selected=id;return selected}
  function available(ctx){return bank.get(selected+'-'+(ctx.sampleRate===44100?44100:48000))}
  function response(ctx,ds,i){
    let cache=byContext.get(ctx);if(!cache){cache=new Map();byContext.set(ctx,cache)}
    const key=ds.id+'/'+i;if(cache.has(key))return cache.get(key);
    const sr=ctx.sampleRate, n=Math.ceil(ds.taps*sr/ds.rate), b=ctx.createBuffer(2,n,sr);
    for(let ch=0;ch<2;ch++){
      const out=b.getChannelData(ch), base=(i*2+ch)*ds.taps*2;
      const coeff=j=>(j<0||j>=ds.taps)?0:ds.data.getInt16(base+j*2,true)*ds.scale;
      if(sr===ds.rate){for(let j=0;j<n;j++)out[j]=coeff(j)}
      else for(let j=0;j<n;j++){const t=j*ds.rate/sr,k=Math.floor(t),f=t-k;out[j]=(coeff(k)*(1-f)+coeff(k+1)*f)*ds.rate/sr}
    }
    // Cap cached AudioBuffers; active convolvers retain their own references.
    if(cache.size>=512)cache.delete(cache.keys().next().value);cache.set(key,b);return b;
  }
  class Node{
    constructor(ctx,ds){
      this.ctx=ctx;this.ds=ds;this.input=ctx.createGain();this.input.channelCount=1;this.input.channelCountMode='explicit';this.input.channelInterpretation='speakers';this.output=ctx.createGain();this.output.channelCount=2;this.output.channelCountMode='explicit';
      // One gain per chart preserves interaural differences and distance.
      // Matched by K-weighted median over speech, ball and court sounds
      // at left, centre and right in three engines (tests/profile.cjs).
      this.output.gain.value=ds.id==='D1'?.66:.59;
      this.cv=[ctx.createConvolver(),ctx.createConvolver()];this.g=[ctx.createGain(),ctx.createGain()];
      this.cv.forEach((c,i)=>{c.normalize=false;this.input.connect(c);c.connect(this.g[i]);this.g[i].connect(this.output);this.g[i].gain.value=0});
      this.active=0;this.last=-1;this.nextAt=0;this.profile=ds.id;this.dead=false;
    }
    connect(...arg){return this.output.connect(...arg)}
    disconnect(){this.dead=true;for(const n of [this.input,this.output,...this.cv,...this.g])try{n.disconnect()}catch(e){}}
    setPosition(x,y,z){
      if(this.dead)return;const i=index(x,y,z), t=this.ctx.currentTime;
      if(i===this.last)return;
      if(this.last<0){this.cv[0].buffer=response(this.ctx,this.ds,i);this.g[0].gain.value=1;this.last=i;return}
      if(t<this.nextAt)return; // next animation frame catches the latest direction.
      const a=this.active,b=1-a;this.cv[b].buffer=response(this.ctx,this.ds,i);
      // Linear crossfade avoids doubling identical correlated signals.
      for(const [j,v] of [[a,0],[b,1]]){const g=this.g[j].gain;g.cancelScheduledValues(t);g.setValueAtTime(j===a?1:0,t);g.linearRampToValueAtTime(v,t+.035)}
      this.active=b;this.last=i;this.nextAt=t+.04;
    }
  }
  function create(ctx){const ds=available(ctx);return ds?new Node(ctx,ds):null}
  return {info,load,select,create,index,get selected(){return selected},response,available};
})();
globalThis.PBHRTF=PBHRTF;
