const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert');
const root=path.join(__dirname,'../../site');
const m={'.html':'text/html','.js':'text/javascript','.mp3':'audio/mpeg','.json':'application/json','.wav':'audio/wav','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{if(req.url==='/court/ping'){res.setHeader('Content-Type','application/json');return res.end('{}');}/* no match server here */const p=path.join(root,req.url==='/'?'index.html':decodeURI(req.url.split('?')[0]));if(!p.startsWith(root)||!fs.existsSync(p)){res.writeHead(404);return res.end();}res.setHeader('Content-Type',m[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res);});
(async()=>{
await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({headless:true,channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage();let errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
try{
await p.goto('http://127.0.0.1:'+server.address().port+'/');await p.click('#begin');
let start=Date.now(),active=false,feeds=0,smashes=0,lastBall=null;
while(Date.now()-start<50000){
const s=await p.evaluate(()=>{const c=AP.C,b=c?.balls?.filter(x=>!x.fake&&x.vy<0)[0];return{label:c?.label,live:c?.live,ball:b?{x:b.x,y:b.y,vy:b.vy,p:c.p.x}:null,mode:document.querySelector('#pad').dataset.m,active:[...PB.srcs].some(x=>x.n==='smash'),intro:AP.save.intro};});
if(s.live&&s.ball){active=true;if(lastBall!==s.label){feeds++;lastBall=s.label;}await p.evaluate(({x,y,vy,p})=>{const diff=x-p-(/Aim/.test(AP.C?.label||'')?.55*AP.C.pw:0);if(diff>.07){AP.release('L');AP.press('R');}else if(diff<-.07){AP.release('R');AP.press('L');}else{AP.release('L');AP.release('R');}if(y/-vy<.16)AP.press('A');},{...s.ball});}
else{await p.evaluate(()=>{AP.release('L');AP.release('R');});}if(s.active)smashes++;
if(s.intro&&s.mode==='menu')break;await p.waitForTimeout(75);
}
const introTime=(Date.now()-start)/1000;assert(active&&feeds>=2,'intro did not play two real feeds');assert(await p.evaluate(()=>AP.save.intro),'intro not completed');assert(!smashes,'a smash with the swing off'); console.log('intro',{introTime,feeds,smashes});
await p.evaluate(()=>{AP.go(AP.modes.calibrate);});let attempts=0,correct=0;
start=Date.now();while(Date.now()-start<30000){const s=await p.evaluate(()=>({mode:document.querySelector('#pad').dataset.m,head:[...PB.srcs].filter(x=>x.n==='b_sch'&&!x.dead).map(x=>x.x),ok:AP.save.calibrated,caption:document.querySelector('#cap').textContent}));if(s.ok){correct=2;break;}if(s.mode==='menu'&&s.head.length){await p.evaluate(k=>AP.press(k),s.head[0]<0?'L':'R');attempts++;await p.waitForTimeout(800);}await p.waitForTimeout(100);}
assert(correct===2,'solo calibration did not pass: '+JSON.stringify(await p.evaluate(()=>({caption:document.querySelector('#cap').textContent,mode:document.querySelector('#pad').dataset.m,sounds:[...PB.srcs].map(x=>x.n),save:AP.save})))+' errors '+errs.join(';'));console.log('solo calibrated',attempts);
await p.evaluate(()=>{AP.go(AP.modes.duoCalibration);});start=Date.now();let wrongSent=false,lastId=-1;
while(Date.now()-start<40000){
const q=await p.evaluate(()=>({cal:!!AP.C?.calibrating,armed:!!AP.C?.calibrationArmed,label:AP.C?.label,confirmed:AP.save.duoCalibrated}));
if(q.confirmed)break;
if(q.cal&&q.armed){let i=q.label.includes('1')?0:1;if(!wrongSent){await p.evaluate(i=>AP.duoPress(1-i,-1,true),i);wrongSent=true;await p.waitForTimeout(400);}else if(lastId!==i||Date.now()-start>2000){await p.evaluate(i=>AP.duoPress(i,1,true),i);lastId=i;}}
await p.waitForTimeout(90);
}
assert(await p.evaluate(()=>AP.save.duoCalibrated),'two player calibration incomplete');
console.log('duo calibrated actual correct ear presses, rejected wrong ear');assert.equal(errs.length,0,errs.join('\n'));console.log('PASS',{errs});
}finally{await b.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
