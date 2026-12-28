/* Everything read out by touch during play has to have a recording. Lists what does not.
     node tests/voices.cjs            what a player hears today
     node tests/voices.cjs --script   as if every line in voices/readerlines.py were recorded
   Needs Playwright, and a server: GAME_URL (http://127.0.0.1:8787). */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),path=require('path'),{execFileSync}=require('child_process');
const script=process.argv.includes('--script');
const lines=JSON.parse(execFileSync('python3',['-c','import json;from readerlines import N;print(json.dumps(N))'],{cwd:path.join(__dirname,'../voices')}));
(async()=>{
  const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),p=await b.newPage({viewport:{width:390,height:844},hasTouch:true}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  if(script)await p.route('**/data.js',async r=>{
    const a=await r.fetch();
    // One real clip stands in for each missing one. Only the words matter here.
    await r.fulfill({response:a,body:await a.text()+`\n;{const n=${JSON.stringify(lines)};PB.cuts0={};for(const k in n)if(!PB.lines[k]){PB.lines[k]=n[k];PB.cuts0[k]={from:'hl',spans:[[0]]};}}`});
  });
  if(script)await p.route('**/no-swing.js',async r=>{const a=await r.fetch();await r.fulfill({response:a,body:await a.text()+'\n;PB.cuts={...PB.cuts,...PB.cuts0};'});});
  await p.goto(process.env.GAME_URL||'http://127.0.0.1:8787');await p.waitForTimeout(600);
  const lessons=await p.evaluate(()=>{window.usedLines=new Set();return AP.touch.fixed.filter(t=>{const r=EF.recorded(t);r?.forEach(x=>usedLines.add(x));return !r;});});
  await p.evaluate(()=>{for(const x of ['court','skip','up Special'])AP.touch.taught.add(x);document.querySelector('[data-mode-start=quick]').click();});
  await p.waitForFunction(()=>AP.C?.score,null,{timeout:20000});await p.waitForTimeout(800);
  const walked=await p.evaluate(async()=>{
    const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],title=[];let said='',count=0;
    const note=()=>{if(EF.said!==said){said=EF.said;count++;const r=EF.recorded(said);if(r)r.forEach(x=>usedLines.add(x));else bad.push(said);}};
    EF.touched=true;AP.pause();await sleep(250);EF.page.open(true);note();title.push(said);
    for(let i=0;i<8;i++){
      EF.page.step(1);note();
      if(/section$/.test(EF.page.now())){
        EF.page.choose();await sleep(20);note();
        for(let j=0;j<18;j++){EF.page.step(1);note();const el=document.querySelector('.ef-at');
          if(el?.matches('input[type=range]')){EF.page.choose();note();EF.page.step(1);note();EF.page.step(-1);note();EF.page.choose();note();}
          if(el?.matches('select')&&!('profile' in el.dataset)){EF.page.choose();note();for(let n=0;n<el.length;n++){EF.page.step(1);note();}EF.page.choose();note();}
          if(el?.matches('input[type=checkbox]')&&!el.matches('[data-eyes]')){EF.page.choose();note();EF.page.choose();note();}}
        EF.page.back();note();
      }
    }
    document.getElementById('how').click();note();await sleep(700);
    return {bad:[...new Set(bad)],title,count,by:EF.saidBy,unused:Object.keys(PB.lines).filter(k=>k.startsWith('rd_')&&!usedLines.has(k))};
  });
  console.log(JSON.stringify({unrecorded:lessons,onPausePage:walked.bad,title:walked.title,notReached:script?walked.unused:undefined,spoken:walked.count,by:walked.by,errors},null,1));
  await b.close();
  process.exit(errors.length||(script&&(lessons.length||walked.bad.length))?1:0);
})();
