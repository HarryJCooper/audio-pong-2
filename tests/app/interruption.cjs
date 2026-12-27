const {chromium}=require('playwright');
const [ap,tag='app']=process.argv.slice(2); // interruption.cjs <address of the app's copy>
setTimeout(()=>{console.log(tag,'gave up after 55s');process.exit(2)},55000);
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
const st=p=>p.evaluate(()=>({audio:PB.ctx?.state,menu:!document.getElementById('menu').hidden,home:!document.getElementById('home').hidden,note:document.getElementById('stall')?!document.getElementById('stall').hidden:null}));
const say=(n,v)=>console.log(tag,n,JSON.stringify(v));
async function game(name,url,start){
 const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto(url);await start(p);await p.waitForTimeout(4000);say(name+' playing',await st(p));
 await p.evaluate(()=>PB.ctx.suspend());await p.waitForTimeout(3000);say(name+' 3s after interruption',await st(p));
 if((await st(p)).menu){await p.click('#resume');await p.waitForTimeout(3000);say(name+' after resume',await st(p));}
 // interruption still holding: resume never settles
 await p.evaluate(()=>{const c=PB.ctx;window.realResume=c.resume.bind(c);c.resume=()=>new Promise(()=>{});return c.suspend();});await p.waitForTimeout(3000);
 say(name+' held, 3s',await st(p));
 if((await st(p)).menu){await p.click('#resume');await p.waitForTimeout(700);say(name+' resume tapped too early',await st(p));await p.waitForTimeout(2500);say(name+' ...then',await st(p));
  await p.evaluate(()=>{PB.ctx.resume=window.realResume});await p.click('#resume');await p.waitForTimeout(2500);say(name+' call over, resume',await st(p));}
 else await p.evaluate(()=>document.getElementById('pause').click());
 await p.evaluate(()=>{PB.ctx.resume=()=>new Promise(()=>{});if(document.getElementById('menu').hidden)document.getElementById('pause').click();});await p.waitForTimeout(300);
 await p.click('#quit');await p.waitForTimeout(5000);say(name+' quit while held',await st(p));say(name+' errors',errs);}
await Promise.all([
 game('audiopong',ap,async p=>{await p.evaluate(()=>{AP.startMode('wall')});await p.waitForFunction(()=>!document.getElementById('game').hidden,{},{timeout:60000});})]);
process.exit(0);})().catch(e=>{console.error(tag,e);process.exit(1)});
