// Two courts joined by a delayed wire: does the ball land in the same place at both ends, for every silly rule?
global.PB={lines:{},index:{main:{}}};const fs=require('fs'),vm=require('vm');const Court=require('../site/court.js');
const src=fs.readFileSync(__dirname+'/../site/online.js','utf8');const cls=src.slice(src.indexOf('class NetCourt'),src.indexOf('// ---------------------------------------------------------------- live voice'));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num2=(v,a,b,d=0)=>Number.isFinite(v)?clamp(v,a,b):d;const NetCourt=eval('('+cls+')');
for(const rule of ['','tiny','fast','drunk','hush','flip','butter','sheep','gear'])for(const lag of [.02,.25]){
  let t=0,wire=[],worst=0,hits=0,pts=0,mism=0,hold=[];const C=[0,1].map(i=>{const link={ping:lag*1000,trip:()=>lag*2,send:m=>wire.push([t+lag,1-i,JSON.parse(JSON.stringify(m))])};return new NetCourt({link,T:2.2,w:.26,smashWin:.18,to:9999,f:rule?{[rule]:1}:{},say:(e,d)=>{if(e==='hit')hits++;if(e==='smash')smash++;}});});
  let smash=0,n=0,want=[0,0];const start=i=>{n++;for(const c of C)c.n=n;C[1-i].serve(false);C[i].serve(true);};start(0);
  const land=[];for(let k=0;k<400000&&hits<1500;k++){const dt=1/60;t+=dt;
    wire=wire.filter(([at,to,m])=>{if(at>t)return true;const c=C[to];if(m.t==='b'&&m.n===c.n&&c.live){const o=C[1-to].balls[0];c.take(m);if(o){const p=C[1-to].predictIntercept(o,1).x,q=c.predictIntercept(c.balls[0],0);if(o.wait<1){const e=Math.abs(-p-q.x);if(rule!=='sheep')worst=Math.max(worst,e);}}}
      if(m.t==='u'&&m.n===c.n)c.hurry(m);if(m.t==='x')c.q.to=-m.x;if(m.t==='miss'){c.theyMissed();pts++;again=t+1;who=1-to;}return false;});
    if(global.again&&t>again){again=0;wire=[];start(who);}
    C.forEach(c=>{const b=c.balls[0];if(c.live&&b&&b.vy<0){const p=c.predictIntercept(b);const s=c.f.flip?-1:1;let d=Math.abs(p.x-c.p.x)<.05?0:Math.sign(p.x-c.p.x);if(c.f.butter&&Math.abs(p.x-c.p.x)<Math.abs(c.p.v)*.5)d=-Math.sign(c.p.v)*(Math.abs(c.p.v)>.3);if(p.time<.06)d=Math.sin(k)>0?1:-1;c.dir=d*s;if(p.time<.1&&Math.random()<.2)c.swing();}else c.dir=0;c.step(dt);});}
  console.log((rule||'none').padEnd(7),'lag',lag,'hits',hits,'points',pts,'smashes',smash,'worst landing difference',worst.toFixed(4));
}
