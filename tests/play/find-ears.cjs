// Find your ears, played through by keyboard: every round needs both pairs heard, the pick is kept and worn, and leaving half way changes nothing.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('assert');
(async()=>{
const url=process.argv[2]||'http://127.0.0.1:8802/',b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>/warn|error/.test(m.type())&&!/404/.test(m.text())&&errs.push(m.text()));
const cap=()=>p.evaluate(()=>document.querySelector('#cap').textContent),menu=()=>p.waitForFunction(()=>document.querySelector('#pad').dataset.m==='menu'&&AP.coachLine==='ears_how',{},{timeout:40000});
const fit=()=>p.evaluate(()=>localStorage.getItem('pb3d.fit')),press=async k=>{await p.keyboard.press(k);await p.waitForTimeout(700)};
await p.goto(url);await p.click('[data-mode-start=ears]');await menu();console.log('first words:',await cap());
await press('ArrowUp');await p.waitForTimeout(800);assert.equal(await fit(),null,'leaving half way kept something');console.log('left half way, nothing changed');
await p.reload();await p.click('[data-mode-start=ears]');
for(let r=1;r<=3;r++){await menu();await p.waitForTimeout(900);
  // the middle before both are heard plays the other pair and doesn't choose
  await press('Space');assert.equal(await p.evaluate(()=>document.querySelector('#pad').dataset.m),'menu','chose having heard one pair');
  await press('ArrowLeft');await press('ArrowRight');const labels=await p.evaluate(()=>[...document.querySelectorAll('#pad button')].map(x=>x.textContent.trim()).join('|'));if(r===1)console.log('buttons:',labels);
  await p.keyboard.press('Space');await p.waitForFunction(()=>document.querySelector('#pad').dataset.m!=='menu',{},{timeout:5000});console.log('round',r,'then:',(await p.waitForTimeout(900),await cap()));}
await p.waitForFunction(()=>localStorage.getItem('pb3d.fit'),{},{timeout:9000});const f=await fit(),q=JSON.parse(f)[2];assert([8,9,4].includes(q));
await p.waitForTimeout(5000);const label=await p.evaluate(()=>document.querySelector('[data-profile] option[value=native]').textContent);assert.equal(label,'The ears you found');
await p.reload();const seen=[];await p.exposeFunction('sawHead',x=>seen.push(x));await p.evaluate(()=>{const o=PBArenaOpen=PB.arenas.open;PB.arenas.open=(c,w)=>{sawHead(w.profile);return o.call(PB.arenas,c,w)}});
await p.click('#begin');await p.waitForFunction(()=>PB.inEngine(),{},{timeout:30000});assert.deepEqual(seen,[q],'the next visit wore other ears');
assert.deepEqual(errs,[]);console.log('kept',f,'and worn on the next visit. No errors');await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
