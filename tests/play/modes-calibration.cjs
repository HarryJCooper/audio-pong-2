const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert');
const root=path.join(__dirname,'../../site');
const m={'.html':'text/html','.js':'text/javascript','.mp3':'audio/mpeg','.json':'application/json','.wav':'audio/wav','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{if(req.url==='/court/ping'){res.setHeader('Content-Type','application/json');return res.end('{}');}/* no match server here */const p=path.join(root,req.url==='/'?'index.html':decodeURI(req.url.split('?')[0]));if(!p.startsWith(root)||!fs.existsSync(p)){res.writeHead(404);return res.end();}res.setHeader('Content-Type',m[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res);});
(async()=>{
await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({headless:true,channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage();let errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
try{
await p.goto('http://127.0.0.1:'+server.address().port+'/');await p.click('[data-mode-start=calibrate]');let attempts=0,correct=0,wrongSolo=false;
let start=Date.now();while(Date.now()-start<30000){const s=await p.evaluate(()=>({mode:document.querySelector('#pad').dataset.m,head:[...PB.srcs].filter(x=>x.n==='b_sch'&&!x.dead).map(x=>x.x),ok:AP.save.calibrated,caption:document.querySelector('#cap').textContent}));if(s.ok){correct=2;break;}if(s.mode==='menu'&&s.head.length){const right=s.head[0]<0?'L':'R';await p.keyboard.press((!wrongSolo?(right==='L'?'R':'L'):right)==='L'?'ArrowLeft':'ArrowRight');if(!wrongSolo){wrongSolo=true;await p.waitForTimeout(400);assert(!(await p.evaluate(()=>AP.save.calibrated)),'wrong channel accepted');}attempts++;await p.waitForTimeout(800);}await p.waitForTimeout(100);}
assert(correct===2,'solo calibration did not pass: '+JSON.stringify(await p.evaluate(()=>({caption:document.querySelector('#cap').textContent,mode:document.querySelector('#pad').dataset.m,sounds:[...PB.srcs].map(x=>x.n),save:AP.save})))+' errors '+errs.join(';'));console.log('solo calibrated',attempts);
await p.reload();await p.click('[data-mode-start=duoCalibration]');start=Date.now();let wrongSent=false,lastId=-1;
while(Date.now()-start<40000){
const q=await p.evaluate(()=>({cal:!!AP.C?.calibrating,armed:!!AP.C?.calibrationArmed,label:AP.C?.label,confirmed:AP.save.duoCalibrated}));
if(q.confirmed)break;
if(q.cal&&q.armed){let i=q.label.includes('1')?0:1;if(!wrongSent){await p.keyboard.press(i===0?'ArrowLeft':'a');wrongSent=true;await p.waitForTimeout(400);assert((await p.evaluate(()=>AP.C?.label||'')).includes('Player 1'),'wrong ear advanced without confirmation');}else if(lastId!==i||Date.now()-start>2000){await p.keyboard.press(i===0?'d':'ArrowRight');lastId=i;}}
await p.waitForTimeout(90);
}
assert(await p.evaluate(()=>AP.save.duoCalibrated),'two player calibration incomplete');
console.log('duo calibrated actual correct ear presses, rejected wrong ear');assert.equal(errs.length,0,errs.join('\n'));console.log('PASS',{errs});
}finally{await b.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
