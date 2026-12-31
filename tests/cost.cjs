/* How much of one core each arena takes, by thread, with the same sounds at the same times.   node tests/cost.cjs URL [seconds] [arena ...]
   Run it with nothing else running. A cloud machine's own speed can change by half from one minute to the next, so compare two versions by turns, several times each. Audio is the thread that must never fall behind; page is the engine's sums and the game. */
const fs=require('fs'),pw=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const ticks=()=>{const o={};for(const p of fs.readdirSync('/proc')){if(!/^\d+$/.test(p))continue;try{if(!fs.readFileSync(`/proc/${p}/cmdline`,'utf8').includes('--type=renderer'))continue;for(const t of fs.readdirSync(`/proc/${p}/task`)){const s=fs.readFileSync(`/proc/${p}/task/${t}/stat`,'utf8'),n=s.slice(s.indexOf('(')+1,s.lastIndexOf(')')),f=s.slice(s.lastIndexOf(')')+2).split(' ');o[n+'/'+p+'/'+t]=+f[11]+ +f[12];}}catch{}}return o;};
(async()=>{const secs=+process.argv[3]||14,b=await pw.chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='warning')console.log('WARN',m.text().slice(0,200));});
  await p.goto(process.argv[2]);await p.waitForFunction(()=>window.AP?.startMode&&!document.querySelector('#begin').disabled,{},{timeout:60000});await p.click('#begin');await p.waitForFunction(()=>PB.ctx?.state==='running'&&PB.inEngine(),{},{timeout:60000});await p.waitForTimeout(2500);
  const ids=process.argv[4]?process.argv.slice(4):['far','mau','sla','don','meg','sis','off','dir','mum','emp','cln','wal','end','vent','sch'];
  for(const id of ids){
    await p.evaluate(async id=>{PB.cancel();await PB.warm(['thud0','twack','shuffle','c_cheer','b_sch','a_'+id,'far_hi'].filter(n=>Object.values(PB.index).some(o=>n in o)),true);PB.setSpace(id);if(('a_'+id) in Object.assign({},...Object.values(PB.index)))place('a_'+id,1);await PB.wait(3);
      window.go=true;const at=(gap,f)=>{let n=0;const h=setInterval(()=>{if(!go)return clearInterval(h);f(n++);},gap);};
      at(170,n=>{const y=(n%12)/12,x=Math.sin(n*.7)*.8;fx('b_sch',{x:x*1.8,z:-.4-6*(1-y),y:-.1,rate:1+y*.7,g:.8,wet:.04,cue:true});});at(1000,n=>fx(n%2?'thud0':'twack',{x:(n%3-1)*.6,z:n%2?-.72:-3.55,g:.9,wet:.2}));at(420,n=>fx('shuffle',{x:n%2?.2:-.2,y:-.87,z:-.3,g:.38,wet:.065}));at(5000,()=>fx('far_hi',{mode:'voice',x:0,z:-3.2,g:1.2,ref:4,wet:.3}));},id);
    await p.waitForTimeout(1500);const a=ticks(),t0=process.hrtime.bigint();await p.waitForTimeout(secs*1000);const z=ticks(),T=Number(process.hrtime.bigint()-t0)/1e9;await p.evaluate(()=>{go=false;});
    const g={audio:0,page:0,rest:0};for(const k in z){const d=(z[k]-(a[k]||0))/T;g[/audio/i.test(k)?'audio':/^(chrome|CrRendererMain|headless|chromium)/i.test(k)?'page':'rest']+=d;}
    console.log(id,'audio',g.audio.toFixed(1),'page',g.page.toFixed(1),'rest',g.rest.toFixed(1),process.env.NAMES?Object.entries(z).map(([k,v])=>[k,((v-(a[k]||0))/T).toFixed(1)]).filter(x=>x[1]>.3).join(' '):'');await p.waitForTimeout(700);
    if(process.env.ONLY)break;}
  await b.close();})();
