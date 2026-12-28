/* Records a few set sounds in every arena, so that spaces-check.py can measure what each place does to them.
   node tests/spaces-record.cjs URL OUT [arena ...]     writes OUT.f32 (48 kHz stereo) and OUT.json */
const fs=require('fs');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [,,url='http://127.0.0.1:8787/',out='spaces',...only]=process.argv;
(async()=>{
  const b=await pw.chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
  const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>console.log(m.text()));
  const fd=fs.openSync(out+'.f32','w');
  await p.exposeBinding('chunk',(_,x)=>{fs.writeSync(fd,Buffer.from(x,'base64'));});
  await p.addInitScript({path:require('path').join(__dirname,'capture.js')});
  await p.goto(url);await p.waitForFunction(()=>window.AP?.startMode&&!document.querySelector('#begin').disabled,{},{timeout:60000});
  // ECHO=0 records the same sounds with no place round them.
  if(process.env.ECHO)await p.evaluate(v=>PB.setMix({echo:+v}),process.env.ECHO);
  const rows=await p.evaluate(async only=>{
    const log=[],ids=only.length?only:['far','mau','sla','don','meg','sis','off','dir','mum','emp','cln','wal','end','vent','sch'];
    PB.arenaTest=1;await PB.start();await capReady;await PB.get('move');for(let i=0;i<90&&PB.inEngine&&!PB.inEngine();i++)await new Promise(r=>setTimeout(r,100));if(PB.inEngine)console.log(PB.inEngine()?'shared engine':'old sound');await new Promise(r=>setTimeout(r,400));
    const lag=PB.ctx.currentTime-PB.now();
    const say=Object.fromEntries(['far','mau','sla','don','meg','sis','off','dir','mum','emp','cln'].map(k=>[k,k+'_hi']));
    for(const id of ids){
      await PB.warm(['thud0','twack','shuffle','wallk','c_cheer','b_sch','b_'+id,'a_'+id,...(say[id]?[say[id]]:[])].filter(n=>Object.values(PB.index).some(o=>n in o)),true);
      if(PB.setSpace)PB.setSpace(id);else PB.setRoom(...(ROOM[id]||[1.4,.4,3500,.01]));
      await PB.wait(1.2);
      let t=PB.now()+.1;const mark=(what,secs,x)=>{log.push({id,what,x,at:t+lag,secs});t+=secs;};
      // Each sound is made just before it is due, as in play. The shared engine only keeps so many at once.
      const soon=()=>PB.until(()=>PB.now()>t-.12);
      const go=async(n,o,what,secs)=>{await soon();fx(n,{...o,at:t});mark(what,secs,o.x);};
      await go('thud0',{x:0,z:-.72,y:-.11,g:.84,wet:.09,take:'thud0'},'hit',5);
      await go('twack',{x:0,z:-3.55,g:1.07,wet:.26,take:'twack'},'far hit',5);
      await go('c_cheer',{mode:'bed',g:.4},'crowd',5);
      await go('shuffle',{x:-.19,y:-.87,z:-.38,g:.38,wet:.065,take:'shuffle'},'step',2);
      if(say[id])await go(say[id],{mode:'voice',x:0,z:-3.2,g:1.25,ref:4,wet:.3},'voice',10);
      // The same incoming ball everywhere, down five lanes, from the far end to the paddle.
      const ears=new Ears(newCourt({say:()=>{}}),{skin:'sch'});C=null;
      for(const x of [-.8,-.4,0,.4,.8]){
        await soon();const from=t;let y=1,dt=0;const pings=[];
        while(y>.04){const q=ears.spot(x,y),at=from+dt;await PB.until(()=>PB.now()>at-.06);fx('b_sch',{...q,rate:1.75-.85*y,g:.72+.3*Math.min(1,Math.abs(q.o)),wet:.04,cue:true,at});pings.push(+dt.toFixed(3));const gap=.085+.26*y;dt+=gap;y-=gap/2.2;}
        log.push({id,what:'ball',x,at:t+lag,secs:2.6,pings});t+=2.6;
      }
      ears.end?.();
      await PB.until(()=>PB.now()>t+.05);
      place('a_'+id,1);t=PB.now()+3.7;mark('background',4);await PB.until(()=>PB.now()>t);place(null);await PB.wait(1);
    }
    await new Promise(r=>setTimeout(r,1500));
    return log.map(r=>({...r,at:+(r.at-capAt).toFixed(4)}));
  },only);
  fs.writeFileSync(out+'.json',JSON.stringify(rows));await b.close();
  console.log(rows.length,'marks');process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
