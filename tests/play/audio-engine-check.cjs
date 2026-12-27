const {chromium,firefox}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../../site');
const server=http.createServer((req,res)=>{if(req.url==='/court/ping'){res.setHeader('Content-Type','application/json');return res.end('{}');}/* no match server here */const u=new URL(req.url,'http://localhost');if(u.pathname==='/check'){res.setHeader('Content-Type','text/html');res.end('<button onclick="PB.start()">Begin</button><script src="/data.js"></script><script src="/hrtf-renderer.js"></script><script src="/engine.js"></script>');return;}const f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.mp3')?'audio/mpeg':'application/octet-stream');fs.createReadStream(f).pipe(res);});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port,report={};for(const [name,kind] of [['chrome',chromium],['firefox',firefox]]){let browser;try{
browser=await kind.launch(name==='chrome'?{headless:true,channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']}:{headless:true});const page=await browser.newPage();let errors=[],warnings=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='warning')warnings.push(m.text())});await page.goto('http://127.0.0.1:'+port+'/check');await page.click('button');await page.waitForFunction(()=>PB.ctx?.state==='running');
const result=await page.evaluate(async()=>{
 await PB.getPack('main');const names=['roll','m_wel','a_sch','u_menu','step','b_sch','q_paus','thud0'];const decodes=Object.fromEntries(await Promise.all(names.map(async n=>[n,(await PB.get(n))?.duration||null])));
 const sr=PB.ctx.sampleRate, out={sampleRate:sr,decodes,decoderStats:PB.audioDecodeStats(),mp3WebCodecs:typeof AudioDecoder!=='undefined'&&await AudioDecoder.isConfigSupported({codec:'mp3',sampleRate:44100,numberOfChannels:1}).then(x=>x.supported).catch(()=>false)};
 const energy=a=>a.reduce((v,x)=>v+x*x,0), peak=a=>Math.max(...a.map(Math.abs));
 // Actual user-provided spatial ball cue, routed through each renderer.
 if(decodes.b_sch){out.profiles={};const data=await PB.get('b_sch');
 for(const rate of [44100,48000])for(const id of ['native','D1','D2']){
  await PBHRTF.select(id,rate);const samples=[];
  for(const [side,x,y,z] of [['left',-1,0,-.3],['right',1,0,-.3],['front',0,0,-1],['above',0,1,0],['back',0,0,1]]){
   const c=new OfflineAudioContext(2,Math.ceil(rate*.4),rate);const s=c.createBufferSource();s.buffer=data;const p=PBHRTF.create(c)||c.createPanner();if(!p.profile){p.panningModel='HRTF';p.rolloffFactor=0;}s.connect(p.input||p);p.connect(c.destination);p.setPosition(x,y,z);s.start();const b=await c.startRendering(),l=b.getChannelData(0),r=b.getChannelData(1);
   samples.push({side,ildDb:10*Math.log10(energy(l)/energy(r)),peak:Math.max(peak(l),peak(r)),energyL:energy(l),energyR:energy(r)});
  }out.profiles[id+'-'+rate]=samples;
 }
 await PBHRTF.select('native',sr);
 }
 // Capture real engine's post-limiter output with a silent script processor tap.
 if(Object.values(decodes).every(Boolean)){
 PB.setRoom(.35,.15,4000);PB.setMix({speech:1,environment:1,effects:1,music:1,master:1});PB.musVol(1,.01);PB.musOn(1);
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const capture=async(n,o,priority,mixes={})=>{
  PB.cancel();await sleep(100);PB.setMix({speech:1,environment:1,effects:1,music:1,master:1,...mixes});PB.setRallyPriority(priority);await sleep(420);
  const proc=PB.ctx.createScriptProcessor(2048,2,2);let l=0,r=0,len=0;
  proc.onaudioprocess=e=>{const a=e.inputBuffer.getChannelData(0),b=e.inputBuffer.getChannelData(1);l+=energy(a);r+=energy(b);len+=a.length;};
  PB.end.connect(proc);proc.connect(PB.ctx.destination);
  const s=PB.play(n,{g:.2,wet:0,...o});await sleep(640);s.stop(.01);PB.end.disconnect(proc);proc.disconnect();return {bus:s.bus,level:10*Math.log10((l+r)/(2*len)),leftRight:10*Math.log10(l/r),samples:len,profile:s.pan?.profile||'native'};
 };
 out.mix={};for(const [n,o] of [['m_wel',{mode:'self'}],['a_sch',{mode:'bed',loop:true,top:true}],['u_menu',{mode:'music',loop:true,top:true}],['roll',{mode:'world',x:-1.5,z:-1,loop:true,top:true}]]){
   out.mix[n]={normal:await capture(n,o,0),ducked:await capture(n,o,1),muted:await capture(n,o,0,{[n==='roll'?'effects':n==='m_wel'?'speech':n==='a_sch'?'environment':'music']:0})};
 }
 await PBHRTF.select('D1',sr);out.measuredEngine=await capture('roll',{mode:'world',x:-1.5,z:-1,loop:true,top:true},0);
 PB.setMix({speech:.73});out.saved=JSON.parse(localStorage.getItem('audio-pong-2-mix-v1'));PB.setMix({speech:1});PB.cancel();
 }
 return out;
});report[name]={...result,errors,warnings};
assert.ok(Object.values(result.decodes).every(Boolean),'missing representative clip');
assert.equal(errors.length,0);
for(const [profile,rows] of Object.entries(result.profiles||{})){
 if(name==='firefox'&&profile.startsWith('native-')&&rows.every(x=>x.peak===0)){assert.ok(result.mix.roll.normal.leftRight>3,'Firefox realtime native direction failed');continue;}
 const l=rows.find(x=>x.side==='left'),r=rows.find(x=>x.side==='right');assert.ok(l.ildDb>3&&r.ildDb< -3,profile+' directional failure');
 assert.ok(rows.every(x=>Number.isFinite(x.peak)&&x.peak>0),profile+' silence');
}
const levels=result.mix;for(const n of ['m_wel','a_sch','u_menu'])assert.ok(levels[n].normal.level-levels[n].ducked.level>9,n+' insufficient ducking');
assert.ok(Math.abs(levels.roll.normal.level-levels.roll.ducked.level)<1.5,'cue ducking');
for(const [n,a] of Object.entries(levels))assert.ok(!Number.isFinite(a.muted.level)||a.muted.level< -120,n+' not muted');
assert.equal(result.measuredEngine.profile,'D1');assert.ok(result.measuredEngine.leftRight>3);
assert.equal(result.saved.speech,.73);
console.log(name,JSON.stringify({decodes:result.decodes,sampleRate:result.sampleRate,mix:result.mix,measuredEngine:result.measuredEngine,errors,warnings}));
}catch(e){report[name]={error:String(e)};console.error(name,e)}finally{await browser?.close();fs.writeFileSync(path.join(__dirname,'audio-engine-check.json'),JSON.stringify(report,null,2))}}
})().finally(()=>server.close());
