const {chromium,firefox}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');const root=path.join(__dirname,'../../site');
const server=http.createServer((req,res)=>{if(req.url==='/court/ping'){res.setHeader('Content-Type','application/json');return res.end('{}');}/* no match server here */const u=new URL(req.url,'http://localhost');if(u.pathname==='/check'){res.setHeader('Content-Type','text/html');res.end('<button onclick="PB.start()">Begin</button><script src="/data.js"></script><script src="/engine.js"></script>');return;}const f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',f.endsWith('.js')?'application/javascript':f.endsWith('.mp3')?'audio/mpeg':f.endsWith('.wasm')?'application/wasm':'application/octet-stream');fs.createReadStream(f).pipe(res);});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let report={};for(const [name,kind] of [['firefox',firefox],['chromeForcedFallback',chromium]]){
let b;try{b=await kind.launch(name==='firefox'?{headless:true}:{headless:true,channel:'chrome'});let p=await b.newPage();p.on('pageerror',e=>console.error(name,e));p.on('console',m=>{if(m.type()==='warning')console.log(name,m.text())});await p.goto('http://127.0.0.1:'+server.address().port+'/check');await p.click('button');await p.waitForFunction(()=>PB.ctx?.state==='running',null,{timeout:10000});console.log(name,'started');
const result=await p.evaluate(async force=>{
 if(force)PB.ctx.decodeAudioData=(_b,_ok,no)=>{const e=new Error('Forced native reject for fallback test');no(e);};
 const t=performance.now();await PB.getPack('main');const names=['roll','m_wel','a_sch','u_menu','step','b_sch','q_paus','thud0'];
 const values=await Promise.all(names.map(async n=>{const b=await PB.get(n);return [n,b?{duration:b.duration,rate:b.sampleRate,channels:b.numberOfChannels,peak:b.getChannelData(0).reduce((m,x)=>Math.max(m,Math.abs(x)),0)}:null]}));
 const ms=performance.now()-t;
 const wav=PB.wavBlob('q_paus'),wv=new DataView(await wav.arrayBuffer()),tag=(a)=>String.fromCharCode(...new Uint8Array(wv.buffer,a,4));
 const wavProof={type:wav.type,tag:tag(0),format:tag(8),rate:wv.getUint32(24,true),duration:wv.getUint32(40,true)/(wv.getUint32(24,true)*wv.getUint16(22,true)*2)};
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),gather=async x=>{
 const proc=PB.ctx.createScriptProcessor(2048,2,2);let L=0,R=0;proc.onaudioprocess=e=>{L+=e.inputBuffer.getChannelData(0).reduce((s,v)=>s+v*v,0);R+=e.inputBuffer.getChannelData(1).reduce((s,v)=>s+v*v,0);};
 PB.end.connect(proc);proc.connect(PB.ctx.destination);const s=PB.play('roll',{g:.3,x,z:-1,loop:true,top:true,wet:0});await wait(750);s.stop(.01);PB.end.disconnect(proc);proc.disconnect();await wait(100);return 10*Math.log10(L/R);
 };const left=await gather(-1.5),right=await gather(1.5);
 return {ms,stats:PB.audioDecodeStats(),decodes:Object.fromEntries(values),wavProof,realtimeNative:{left,right}};
},name!=='firefox');console.log(name,JSON.stringify(result));assert.ok(Object.values(result.decodes).every(x=>x&&x.peak>0));assert.ok(Math.abs(result.decodes.roll.duration-1.5)<.001&&Math.abs(result.decodes.b_sch.duration-.13)<.001);assert.equal(result.stats.failed,0);assert.ok(result.realtimeNative.left>3&&result.realtimeNative.right< -3);assert.ok(result.wavProof.tag==='RIFF'&&result.wavProof.format==='WAVE'&&Math.abs(result.wavProof.duration-result.decodes.q_paus.duration)<.001);report[name]=result;
}catch(e){report[name]={error:String(e)};console.error(e)}finally{await b?.close();fs.writeFileSync(path.join(__dirname,'firefox-decode-check.json'),JSON.stringify(report,null,2));}}
})().finally(()=>server.close());
