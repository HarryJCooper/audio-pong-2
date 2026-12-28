const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert');
const root=path.join(__dirname,'../../site');
const m={'.html':'text/html','.js':'text/javascript','.mp3':'audio/mpeg','.json':'application/json','.wav':'audio/wav','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{if(req.url==='/court/ping'){res.setHeader('Content-Type','application/json');return res.end('{}');}/* no match server here */const p=path.join(root,req.url==='/'?'index.html':decodeURI(req.url.split('?')[0]));if(!p.startsWith(root)||!fs.existsSync(p)){res.writeHead(404);return res.end();}res.setHeader('Content-Type',m[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res);});
(async()=>{
await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({headless:true,channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage();let errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
try{
await p.goto('http://127.0.0.1:'+server.address().port+'/');await p.click('[data-mode-start=advancedSchool]');
const start=Date.now(),seen=new Set();let live=0,smashes=0,banks=0,specials=0;
while(Date.now()-start<120000){const q=await p.evaluate(()=>{const c=AP.C,b=c?.balls?.filter(x=>!x.fake&&x.vy<0)[0];return {live:c?.live,label:c?.label,mode:document.querySelector('#pad').dataset.m,ball:b?{x:c.land(b,0),y:b.y,vy:b.vy,p:c.p.x}:null,fury:c?.fury,src:[...PB.srcs].map(s=>s.n)};});
if(q.live&&q.ball){live++;seen.add(q.label);await p.evaluate(({ball,fury})=>{const c=AP.C,side=window.SIDE||1;const dx=ball.x-ball.p-(/sheep|Aim/.test(c.label||'')?.6*c.pw*side:0);if(dx>.045){AP.release('L');AP.press('R');}else if(dx<-.045){AP.release('R');AP.press('L');}else{AP.release('L');AP.release('R');}if(ball.y/-ball.vy<.145)AP.press('A');if(fury>=100)AP.press('U');},{ball:q.ball,fury:q.fury});}
else await p.evaluate(()=>{AP.release('L');AP.release('R');});
if(q.src.includes('smash'))smashes++;if(q.src.includes('wallk'))banks++;if(q.src.some(s=>s.startsWith('honk')))specials++;
if(live&&q.mode==='menu'&&!q.label)break;await p.waitForTimeout(75);}
console.log({elapsed:(Date.now()-start)/1000,seen:[...seen],live,smashes,banks,specials,errors:errs});assert(seen.size>=3,'missing real advanced lessons');assert(!smashes,'a smash with the swing off');assert(await p.evaluate(()=>AP.save.school),'school not passed');assert(!errs.length,errs.join(';'));
}finally{await b.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
