/* Does anything hold up a frame while the ball is in play? node tests/hitches.cjs URL [arena ...]
   Prints, for each arena, the engine's longest step and the longest task, before and during rallies. */
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright'),[,,url,...only]=process.argv;
(async()=>{
  const b=await pw.chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}),p=await b.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='warning')errors.push(m.text());});
  await p.goto(url);await p.evaluate(()=>{const met=Object.fromEntries(FOES.map(f=>[f.id,1]));localStorage.setItem('pitch-black-audio-pong-2-improved',JSON.stringify({seen:1,school:1,met}));});await p.reload();
  await p.evaluate(()=>{
    window.H={when:'opening',step:{},task:{}};const top=(o,k,v)=>{if(!(o[k]>=v))o[k]=Math.round(v*10)/10;};
    const W=PBWorld.World.prototype;for(const n of ['listener','frame','load']){const f=W[n];if(f)W[n]=function(...a){window.HW=this;const t=performance.now();try{return f.apply(this,a);}finally{top(H.step,H.when+' '+n,performance.now()-t);}};}
    new PerformanceObserver(l=>{for(const e of l.getEntries())top(H.task,H.when,e.duration);}).observe({entryTypes:['longtask']});
  });
  await p.click('#begin');await p.waitForFunction(()=>window.AP&&PB.ctx?.state==='running'&&PB.inEngine()&&AP.onTap&&document.querySelector('#pad').dataset.m==='menu',{},{timeout:120000});
  const out=await p.evaluate(async only=>{
    const nap=ms=>new Promise(r=>setTimeout(r,ms)),out={title:H};
    for(const id of only.length?only:FOES.map(f=>f.id)){
      const i=FOES.findIndex(f=>f.id===id);let done=false,heard=[];window.H={when:'before',step:{},task:{}};out[id]=H;AP.go(async()=>{await AP.modes.match(i,{quick:true,again:true,mute:1,to:id==='cln'?5:2});done=true;});
      const t0=performance.now();while(!done&&performance.now()-t0<170000){const c=AP.C;H.when=c?.live?'rally':'between';if(c?.live&&!heard[1])heard=[HW.here,HW.rooms.get(HW.here)?.conv?.buffer];const v=c?.live&&c.balls?.find(v=>!v.fake&&v.vy<0);if(v){const e=c.aimInfo(v).x-.3-c.p.x;AP[e<-.06?'press':'release']('L');AP[e>.06?'press':'release']('R');}await nap(25);}
      /* and is the place's own sound really in the room? An engine update once left it out without a word */
      const [r,b]=heard;if(b&&!r.dead){const plain=PBWorld.ring(PB.ctx,r).getChannelData(0),x=b.getChannelData(0);let d=0;for(let k=0;k<x.length;k++)d=Math.max(d,Math.abs(x[k]-(plain[k]||0)));H.own=d>1e-4;}
      H.score=AP.C?.score;PB.cancel();await nap(600);
    }return out;
  },only);
  for(const k in out)console.log(k,JSON.stringify(out[k]));console.log('errors',errors.length?errors:'none');await b.close();
})();
