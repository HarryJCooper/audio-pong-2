// A match on the live server: the app's copy (from localhost) hosts, a friend opens the invite link on the website.
const {chromium}=require('playwright');setTimeout(()=>{console.log('gave up');process.exit(2)},+process.env.MAX||280000);
const bot=good=>setInterval(()=>{const c=AP.C,md=document.querySelector('#pad').dataset.m,t=performance.now();
 if(c?.live&&c.balls){const v=c.balls.find(v=>v.vy<0&&!(v.wait>0));AP.release('L');AP.release('R');if(!v||!good)return;const a=c.aimInfo(v),e=a.x-c.p.x;if(Math.abs(e)>.055)AP.press(e<0?'L':'R');if(a.time<.15&&a.time>.01){AP.press('A');AP.release('A');}return;}
 if(t-(window.lt||0)<900)return;window.lt=t;AP.press('A');setTimeout(()=>AP.release('A'),60);},16);
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
const errs=[],mk=async n=>{const x=await b.newContext({viewport:{width:375,height:667}});const p=await x.newPage();p.on('pageerror',e=>errs.push(n+' '+e));p.on('console',c=>{if(/error|warning/.test(c.type()))errs.push(n+' '+c.text())});return p};
const h=await mk('app'),g=await mk('friend');const st=p=>p.evaluate(()=>({stat:document.getElementById('ostat').textContent,cap:document.getElementById('cap').textContent,score:AP.C?.score,wins:typeof net!=='undefined'&&net?.s?.wins,mic:typeof net!=='undefined'&&net?.v?.on,theirMic:typeof net!=='undefined'&&net?.theirMic,heard:typeof net!=='undefined'&&net?.v?.themT>0}));
await h.goto(process.env.APP||'http://localhost:54202/');await h.waitForSelector('#oopen:not([hidden])');console.log('app offers online; list item shown',await h.isVisible('#olist'));
await h.click('#oopen');await h.fill('#oname','Host');await h.selectOption('#ospeed','0');await h.click('#omake');await h.waitForFunction(()=>!document.getElementById('oroom').hidden,{},{timeout:60000});
const link=await h.inputValue('#olink');console.log('invite goes to',link.replace(/c=.*/,'c=<code>'),'| page address unchanged',!(await h.url()).includes('c='));await h.waitForTimeout(1500);console.log('host',JSON.stringify(await st(h)));
await g.goto(link);await g.waitForSelector('#online:not([hidden])');await g.waitForTimeout(1500);console.log('friend sees:',await g.textContent('#ohead'));await g.fill('#oname','Friend');await g.click('#omake');
await Promise.all([h,g].map(p=>p.waitForFunction(()=>!document.getElementById('game').hidden,{},{timeout:60000})));console.log('both in the game');
await h.evaluate(`(${bot})(true)`);await g.evaluate(`(${bot})(false)`);
await h.waitForFunction(()=>AP.C?.score&&AP.C.score[0]+AP.C.score[1]>=2,{},{timeout:120000});console.log('mid match',JSON.stringify(await st(h)),JSON.stringify(await st(g)));
await h.evaluate(()=>PB.onUnplug());await g.waitForFunction(()=>net.away===1,{},{timeout:9000});console.log('host unplugged: paused, friend told');await h.click('#resume');
await h.evaluate(()=>net.ws.close());await h.waitForFunction(()=>net.both,{},{timeout:30000});console.log('line dropped and came back');
await h.waitForFunction(()=>net.s.wins[0]+net.s.wins[1]>=1,{},{timeout:150000});console.log('match over',JSON.stringify((await st(h)).wins),JSON.stringify((await st(g)).wins));
await h.evaluate(()=>AP.pause());await h.click('#quit');await h.waitForTimeout(5000);console.log('after quit',await h.evaluate(()=>[net,document.getElementById('menu').hidden].join()),'friend:',(await st(g)).cap);
console.log('errors',errs);process.exit(0)})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
