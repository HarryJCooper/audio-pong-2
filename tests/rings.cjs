/* Does every place ring for as long as it should, through the game's own code?   node tests/rings.cjs URL
   The engine has several ways into a room, and a sound sent by the wrong one is cut off after .4 s without a word.
   A click goes in as a hit does (world.add) and as a background does (world.way), and the fall from .2 to .6 s and beyond is compared with
   the length the engine means the room to have. */
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
  const b=await pw.chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
  await p.goto(process.argv[2]);await p.evaluate(()=>{const f=PBWorld.World.prototype.listener;PBWorld.World.prototype.listener=function(...a){if(this.goInto)window.W=this;return f.apply(this,a);};});
  await p.click('#begin');await p.waitForFunction(()=>window.W&&PB.ctx?.state==='running'&&PB.inEngine(),{},{timeout:90000});
  const out=await p.evaluate(async()=>{
    PB.cancel();const c=PB.ctx,sr=c.sampleRate,nap=ms=>new Promise(r=>setTimeout(r,ms)),rows=[];await nap(1500);
    const tap=c.createScriptProcessor(4096,2,1),got=[];let on=false;PB.end.connect(tap);tap.connect(c.destination);
    tap.onaudioprocess=e=>{if(on)got.push([e.inputBuffer.getChannelData(0).slice(),e.inputBuffer.getChannelData(1).slice()]);};
    const click=c.createBuffer(1,Math.round(.004*sr),sr),d=click.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=.9*Math.sin(2*Math.PI*1000*i/sr)*Math.sin(Math.PI*i/d.length);
    for(const id of Object.keys(PB.spaces.all)){if(PB.spaces.all[id].dead)continue;await W.ready?.([id]);PB.setSpace(id);await nap(900);
      const r=W.space.byId[id],T=(r.T.length>3?r.T[3]:r.T[1]),row={id,should:+T.toFixed(2)};
      for(const how of ['hit','bed']){
        got.length=0;on=true;await nap(150);const n=c.createBufferSource();n.buffer=click;
        if(how==='hit'){const v=c.createGain();n.connect(v);const s=W.add(v,'effects',{x:0,y:0,z:-3,ref:1,wet:1.3,echo:0});n.onended=()=>setTimeout(()=>s.end(),300);}else n.connect(W.way('environment',r));
        n.start();await nap(Math.min(3000,900+T*600));on=false;
        const N=got.length*4096,x=new Float32Array(N),y=new Float32Array(N);got.forEach(([l,q],i)=>{x.set(l,i*4096);y.set(q,i*4096);});
        let top=0,at=0;for(let i=0;i<N;i++){const v=Math.abs(x[i])+Math.abs(y[i]);if(v>top){top=v;at=i;}}
        const e=(a,z)=>{let q=0;for(let i=Math.round(at+a*sr);i<at+z*sr&&i<N;i++)q+=x[i]**2+y[i]**2;return 10*Math.log10(q/(z-a)+1e-16);};
        /* two stretches on either side of .4 s, no further apart than the room can be heard for */
        const g=Math.min(.35,T*.3),fall=e(.2,.35)-e(.2+g+.1,.35+g+.1);row[how]=+(60*(g+.1)/fall).toFixed(2);row[how+' loud']=+e(0,1.5).toFixed(1);
        await nap(400);
      }
      rows.push(row);
    }return rows;
  });
  let bad=0;for(const r of out){const wrong=r.should>.6&&['hit','bed'].some(k=>!(r[k]>.6*r.should));bad+=wrong;console.log(r.id.padEnd(5),'should',r.should,'s, as a hit',r.hit,'s, as a background',r.bed,'s',wrong?'CUT SHORT':'');}
  console.log(bad?bad+' places are cut short':'every place rings in full');await b.close();process.exit(bad?1:0);
})();
