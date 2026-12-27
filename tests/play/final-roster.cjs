/* Real headed audio graph, headless Chromium UI, actual paddle controls. */
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('playwright');
const url=process.env.URL||'http://127.0.0.1:8787/';
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
 const p=await b.newPage(),errors=[],warnings=[],results=[];
 p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push({message:m.text(),url:m.location().url});if(m.type()==='warning')warnings.push(m.text());});
 try{
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.evaluate(()=>{localStorage.removeItem('pitch-black-audio-pong-2-improved');localStorage.setItem('pitch-black-audio-pong-2',JSON.stringify({seen:1,school:1,bis:33,met:{far:1,don:1,sis:1,off:1,dir:1,mum:1,emp:1}}))});await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.AP?.save&&localStorage.getItem('pitch-black-audio-pong-2-improved')!==null,{},{timeout:60000});
 const saves=await p.evaluate(()=>({old:JSON.parse(localStorage.getItem('pitch-black-audio-pong-2')),fresh:JSON.parse(localStorage.getItem('pitch-black-audio-pong-2-improved'))}));assert.equal(saves.fresh.assist,'guide');assert.equal(saves.fresh.bis,33);assert.equal(saves.old.assist,undefined);
 await p.click('#begin');await p.waitForFunction(()=>window.AP&&PB.ctx?.state==='running'&&AP.onTap&&document.querySelector('#pad').dataset.m==='menu',{}, {timeout:180000});
 for(const idx of (process.env.FOES?process.env.FOES.split(',').map(Number):[0,1,2,3,4,5,6,7,8,9,10])){
  const stats=await p.evaluate(async i=>{
   AP.go(()=>AP.modes.match(i,{again:true,to:i>=9?5:3,mute:1}));
   const t0=performance.now(),out={foe:i,active:false,states:0,points:[],critical:0,priorityHigh:0,realBeep:0,guide:0,urgent:0,smashCue:0,actualPan:0,decoyGuide:false,speechOverlap:0,maxRally:0,pointBreaks:[],sources:[],phases:[]};
   let lastScore='',previousLive=false,stopAt=null;const names=new Set(),ids=new WeakSet();
   while(performance.now()-t0<100000){
    const c=AP.C;const m=document.querySelector('#pad').dataset.m,ss=[...PB.srcs].filter(s=>!s.dead);for(const s of ss){names.add(s.n);}
    if(c?.live&&c.balls){
      out.active=true;out.states++;out.maxRally=Math.max(out.maxRally,c.rally);if(!out.phases.includes(c.phaseStage))out.phases.push(c.phaseStage);
      if(!previousLive&&stopAt!==null){out.pointBreaks.push(Math.round((performance.now()-stopAt)/10)/100);stopAt=null;}
      const real=c.balls.filter(v=>!v.fake&&v.vy<0&&!(v.wait>0)).map(v=>[v,c.aimInfo(v)]).sort((a,b)=>a[1].time-b[1].time);
      const ball=real[0],ears=c._ears;
      for(const s of ss){
       if(!ids.has(s)){ids.add(s);if(s.n==='move'&&s.mode!=='music')out.guide++;if(s.n==='heart')out.urgent++;if(s.n==='spark'&&s.rate>=1.7)out.smashCue++;if(/^b_(?!fake)/.test(s.n))out.realBeep++;}
      }
      for(const v of c.balls){const r=ears?.rolls.get(v); if(r&&!v.fake){const p=ears.spot(v.x,v.y);if(Math.abs(p.x-r.x)<.07&&Math.abs(p.z-r.z)<.07)out.actualPan++;}}
      if(ears?.focusBall?.fake)out.decoyGuide=true;
      if(ball){
       const [v,a]=ball,err=a.x-c.p.x;
       if(a.time<.4&&c.freeze<=0){out.critical++;if(PB.getRallyPriority()>=.89)out.priorityHigh++;if(ss.some(s=>s.mode==='voice'&&s.bus!=='cue'))out.speechOverlap++;}
       const steer=Math.abs(err)<.055?0:Math.sign(err)*(c.f.flip?-1:1);
       if(steer<0){AP.release('R');AP.press('L');}else if(steer>0){AP.release('L');AP.press('R');}else{AP.release('L');AP.release('R');}
       if(a.time<Math.min(.15,c.smashWin*.86)&&a.time>.01&&Math.abs(err)<c.pw*.9)AP.press('A');
       if(c.fury>=100)AP.press('U');
      }else{AP.release('L');AP.release('R');}
      if(c.score.join(':')!==lastScore){lastScore=c.score.join(':');out.points.push(c.score.slice());}
      previousLive=true;
    }else{
      if(previousLive){stopAt=performance.now();previousLive=false;if(c?.score&&lastScore!==c.score.join(':')){lastScore=c.score.join(':');out.points.push(c.score.slice());}}
      AP.release('L');AP.release('R');
      if(m==='skip'&&!c?.balls)AP.press('A');
      if(m==='pick')AP.press('L');
      if(out.active&&(!c||Math.max(...c.score)>=c.to))break;
    }
    await new Promise(r=>setTimeout(r,45));
   }
   out.sources=[...names];return out;
  },idx);
  results.push(stats);console.log(JSON.stringify(stats)); 
 }
 const receipt={results,errors,warnings:warnings.slice(0,50)};fs.writeFileSync(process.env.OUT||'tests/final-roster.json',JSON.stringify(receipt,null,2));
 assert.equal(errors.length,0,JSON.stringify(errors));assert.equal(warnings.filter(s=>/Unable to decode|missing sound|no sound/i.test(s)).length,0,JSON.stringify(warnings));assert(results.every(r=>r.active&&r.realBeep>0&&r.actualPan>0&&!r.decoyGuide&&r.points.some(p=>Math.max(...p)>=(r.foe>=9?5:3))));assert(results.every(r=>r.phases.includes(0)&&r.phases.includes(1)&&r.phases.includes(2)&&r.urgent>0&&r.priorityHigh===r.critical));assert(results.every(r=>[0,1,2].every(n=>r.sources.includes('phase_'+['far','mau','sla','don','meg','sis','off','dir','mum','emp','cln'][r.foe]+'_'+n))));console.log('PASS');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
