/* Records a short real rally in each arena, one after another. node tests/spaces-tour.cjs URL OUT   writes OUT.f32 and OUT.json */
const fs=require('fs'),path=require('path'),pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [,,url='http://127.0.0.1:8787/',out='tour',...only]=process.argv;
(async()=>{
  const b=await pw.chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
  const p=await b.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='warning')errors.push(m.text());});
  const fd=fs.openSync(out+'.f32','w');await p.exposeBinding('chunk',(_,x)=>{fs.writeSync(fd,Buffer.from(x,'base64'));});
  await p.addInitScript({path:path.join(__dirname,'capture.js')});
  await p.goto(url);await p.evaluate(()=>{const met=Object.fromEntries(FOES.map(f=>[f.id,1]));localStorage.setItem('pitch-black-audio-pong-2-improved',JSON.stringify({seen:1,school:1,met}));});await p.reload();
  await p.click('#begin');await p.waitForFunction(()=>window.AP&&PB.ctx?.state==='running'&&AP.onTap&&document.querySelector('#pad').dataset.m==='menu',{},{timeout:180000});
  const rows=await p.evaluate(async only=>{
    const rows=[],nap=ms=>new Promise(r=>setTimeout(r,ms)),ids=only.length?only:FOES.map(f=>f.id);await capReady;
    for(const id of ids){
      const i=FOES.findIndex(f=>f.id===id),last=id==='cln';let ended=false;
      const row={id,at:PB.ctx.currentTime-capAt};rows.push(row);
      AP.go(async()=>{
        PB.setSpace(id);await PB.getPack(id);await PB.warm(['a_'+id,id+'_in',id+'_hi'],true);place('a_'+id,.8);await PB.wait(.5);await say(id+'_in');if(id!=='cln')await say(id+'_hi');
        await AP.modes.match(i,{quick:!last,again:true,mute:1,to:last?3:1});ended=true;
      });
      let since=0,t0=performance.now();
      while(!ended&&performance.now()-t0<150000){
        const c=AP.C;
        if(c?.live&&c.balls){
          since||=performance.now();const long=performance.now()-since>(last?6500:11000);
          const ball=c.balls.filter(v=>!v.fake&&v.vy<0&&!(v.wait>0)).map(v=>[v,c.aimInfo(v)]).sort((a,b)=>a[1].time-b[1].time)[0];
          let steer=0;if(ball){const [,a]=ball,goal=c.f.gap?c.gap.x:-c.q.x||1,lean=Math.max(-.6,Math.min(.6,(goal-a.x)/1.2))*c.pw,want=long?-Math.sign(a.x||1)*.8:a.x-lean,err=want-c.p.x;steer=Math.abs(err)<.055?0:Math.sign(err)*(c.f.flip?-1:1);}
          AP[steer<0?'press':'release']('L');AP[steer>0?'press':'release']('R');
        }else{since=0;AP.release('L');AP.release('R');}
        await nap(30);
      }
      row.end=PB.ctx.currentTime-capAt;row.score=AP.C?.score;PB.cancel();place(null);await nap(900);
    }
    await nap(1200);return rows;
  },only);
  fs.writeFileSync(out+'.json',JSON.stringify(rows));console.log(JSON.stringify(rows),errors.length?errors:'no errors');await b.close();process.exit(errors.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
