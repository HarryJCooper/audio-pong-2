// Isolated deterministic physics/skill QA. No audio or DOM changes.
'use strict';
const assert=require('node:assert/strict'), Court=require('../../site/court.js'), {FOES}=require('../../site/foes.js');
function rng(seed) { return ()=>{ seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296; }; }
const fold=x=>{x=((x+1)%4+4)%4;return x<2?x-1:3-x;};
const cases=[{}, {sheep:1}, {gear:1}, {drunk:1}, {sheep:1,gear:1}, {frisk:1}, {drunk:1,gear:1}, {drunk:1,sheep:1}];
const totals={oldX:0,newX:0,oldTime:0,newTime:0,oldAligned:0,newAligned:0,newMax:0,maxTime:0,uncertain:0,arrivals:0};
const per={};
for(let i=0;i<4000;i++){
  const f=cases[i%cases.length],random=rng(719+i*9173), c=new Court({rand:random,f,T:1.5+random()*2,crates:false});
  c.q.x=random()*1.9-.95;c.serve(false);
  const b=c.balls[0];b.vx=(random()*4.2-2.1)*Math.abs(b.vy);b.wait=i%13===0?.4:0;
  c.tues=i%11===0?1+random()*2:0;c.freeze=i%17===0?.35:0;
  c.sheep.x=random()*1.6-.8;c.sheep.d=random()>.5?1:-1;
  c.p.x=2*random()-1;
  const oldT=b.y/-b.vy,old=fold(b.x+b.vx*oldT),predict=c.predictIntercept(b),snapshot=JSON.stringify(b),rngBefore=JSON.stringify(c.sheep);
  assert.deepEqual(c.predictIntercept(b),predict,'prediction must be stable');
  assert.equal(JSON.stringify(b),snapshot); assert.equal(JSON.stringify(c.sheep),rngBefore);
  let actual,at=0;c.atYou=ball=>{actual=ball.x;at=c.t;c.live=false;};
  const frame=.009+(i%7)*.001;
  for(let t=0;t<12&&c.live;t+=frame)c.step(frame);
  assert(Number.isFinite(actual),'arrival must complete');
  const oldErr=Math.abs(old-actual),newErr=Math.abs(predict.x-actual);
  totals.oldX+=oldErr;totals.newX+=newErr;totals.oldTime+=Math.abs(oldT-at);totals.newTime+=Math.abs(predict.time-at);
  totals.oldAligned+=((Math.abs(old-c.p.x)<=c.pw)===(Math.abs(actual-c.p.x)<=c.pw));totals.newAligned+=((predict.clearance>=0)===(Math.abs(actual-c.p.x)<=c.pw));
  totals.newMax=Math.max(totals.newMax,newErr);totals.maxTime=Math.max(totals.maxTime,Math.abs(predict.time-at));totals.uncertain+=predict.uncertain;totals.arrivals++;
  const k=Object.keys(f).join('+')||'standard',stat=per[k]||={n:0,baseline:0,prediction:0,max:0};stat.n++;stat.baseline+=oldErr;stat.prediction+=newErr;stat.max=Math.max(stat.max,newErr);
}
const n=totals.arrivals;
for(const s of Object.values(per)) {s.baseline/=s.n;s.prediction/=s.n;}
assert(totals.newX<totals.oldX*.25,'prediction should improve landing substantially');
assert(totals.newTime<totals.oldTime*.25,'prediction should improve arrival time substantially');
assert(totals.newAligned/n>.98,'prediction should correctly classify alignment over 98% of serves');
const bosses=[];
for(const F of FOES){
  const random=rng(27), events=[], c=new Court({rand:random,f:F.f,opp:F.opp,T:F.T,to:F.to||3,foeId:F.id,phases:F.phases,say:(e,d)=>events.push([e,d]),crates:false});
  for(const score of [[0,0],[Math.ceil(c.to/3),0],[Math.ceil(2*c.to/3),0]]) {c.score=score;c.serve(false);assert(c.live);const q=c.aimInfo();assert(Number.isFinite(q.time));assert(q.clearance<=c.pw);}
  assert.equal(events.filter(x=>x[0]==='phase').length,3,F.id+' phases');
  // Aim at the actual incoming landing and play a few controlled returns.
  for(let i=0;i<20;i++){const b=c.balls.find(k=>!k.fake&&k.vy<0);if(!b){c.serve(false);continue;}const aim=c.aimInfo(b);c.p.x=aim.x;let old=c.hits;while(c.live&&c.hits===old&&c.t<100){c.p.x=c.aimInfo(b).x;c.step(.0125);}if(c.t>=100)break;}
  bosses.push({id:F.id,phases:events.filter(x=>x[0]==='phase').map(x=>x[1].name),hits:c.hits,tells:[...new Set(events.filter(x=>x[0]==='tell').map(x=>x[1].kind))]});
}
const events=[],c=new Court({rand:rng(89),say:(e,d)=>events.push([e,d]),crates:false});
c.serve(false);
for(let i=0;i<3;i++){const b={x:.03,y:0,vy:-.4,vx:0,t:0,id:0};c.p.x=.03-c.pw*.6;c.balls=[b];c.atYou(b);}
assert.equal(c.cleanStreak,3);assert.equal(c.bestCleanStreak,3);assert(events.some(x=>x[0]==='placement'));assert(c.fury>21);
// Where it meets the paddle is the only thing that aims it: not the direction held, and not chance.
{const leave=(off,dir,f={})=>{const c=new Court({crates:false,f});c.serve(false);const b={x:0,y:0,vy:-.4,vx:.3,t:0,id:0};c.p.x=-off*c.pw;c.dir=dir;c.balls=[b];c.atYou(b);return b.vx/b.vy;};
 assert.equal(Math.abs(leave(0,1)),0);let last=-9;for(const off of [-1,-.6,-.2,0,.2,.6,1]){const a=leave(off,-1);assert(a>last);last=a;assert.equal(a,leave(off,1));assert.equal(a,leave(off,1,{flip:1}));assert(Math.abs(a+leave(-off,0))<1e-9);}assert(last>1);}
c.point(1,{x:0});assert.equal(c.cleanStreak,0);c.serve(false);c.fury=100;assert(c.special('nan'));
c.atYou({x:.98,y:0,vy:-.4,vx:0,t:0,id:0});assert(c.live);assert(events.some(x=>x[0]==='nan'));
const g=new Court({assist:'guide'}),full=new Court({assist:'full'});assert(full.pw>g.pw);
const d=new Court({f:{decoy:1},rand:()=>.1});d.serve(true);d.q.x=0;const ball=d.balls[0];ball.x=0;d.atThem(ball);assert(d.balls.some(b=>b.fake));assert.equal(d.aimInfo().ballId,ball.id);
const realScore=d.score.join(',');for(const fake of d.balls.filter(b=>b.fake))d.atYou(fake);assert.equal(d.score.join(','),realScore);
// Explicit incoming counters: deterministic shot plans, real telegraphs, no
// false scoring or hidden steering. The exact same effects fire in flight.
const counters={};
for(const [kind,f] of Object.entries({sheep:{sheep:1},gear:{gear:1},frisk:{frisk:1}})){
  const signal=[],c=new Court({f,rand:()=>.1,T:2,say:(e,d)=>signal.push([e,d]),crates:false});
  c.q.x=0;c.sheep.x=.28;c.sheep.d=-1;c.serve(false);const b=c.balls[0];b.vx=0;
  if(kind==='sheep')c.sheep.x=.28;
  const prediction=c.predictIntercept(b);assert(prediction.effects.some(e=>e.kind===kind));
  signal.length=0;c.warn(b);
  assert(signal.some(([e,d])=>e==='tell'&&d.kind===kind));
  let actual;
  c.atYou=ball=>{actual=ball.x;c.live=false;};
  while(c.live&&c.t<8)c.step(.0125);
  assert(Number.isFinite(actual));assert(Math.abs(actual-prediction.x)<1e-5);
  const actualName=kind==='frisk'?'freeze':kind;
  assert(signal.some(([e])=>e===actualName),'missing real '+kind+' effect');
  if(kind==='frisk')assert(signal.some(([e])=>e==='unfreeze'));
  counters[kind]=true;
}
const dual=new Court({f:{two:1,frisk:1},rand:()=>.1});dual.serve(false);
assert.equal(dual.balls.length,2);assert(dual.balls[1].wait>0);
const primary=dual.balls[0],extra={...primary,id:3, y:.7, plan:{frisk:true}};
dual.balls.push(extra);assert(dual.predictIntercept(primary).uncertain,'shared freeze uncertainty must be signalled');
counters.sharedFreeze=true;
const motherSignals=[],mother=new Court({f:{lie:1},rand:()=>.8,say:(e,d)=>motherSignals.push([e,d])});
mother.serve(true);const mb=mother.balls[0];mb.x=mother.q.x;mother.atThem(mb);
assert(motherSignals.some(([e,d])=>e==='lie'&&!d.truth));
assert(motherSignals.some(([e,d])=>e==='tell'&&d.kind==='lie'));
counters.mother=true;
const turboEvents=[],turbo=new Court({f:{turbo:1},rand:rng(72),say:(e,d)=>turboEvents.push([e,d])});
turbo.serve(false);
for(let i=0;i<3;i++){const b={x:0,y:0,vy:-.5,vx:0,t:0,id:0};turbo.balls=[b];turbo.p.x=0;turbo.atYou(b);}
assert(turbo.coin);assert(turboEvents.some(([e])=>e==='coin'));
const tb=turbo.balls[0];tb.x=turbo.q.x;turbo.atThem(tb);
assert(turboEvents.some(([e,d])=>e==='back'&&d.turbo));assert(turboEvents.some(([e,d])=>e==='tell'&&d.kind==='turbo'));
counters.turbo=true;
const boundary=new Court({f:{drunk:1}});for(const x of [-1,1]){const b={x,y:.8,vx:0,vy:-.5,t:0};boundary.flight(b,.1,()=>{});assert(Math.abs(b.x)<=1);}
counters.wallContact=true;
console.log(JSON.stringify({samples:n,meanAbsoluteX:{old:totals.oldX/n,new:totals.newX/n},meanAbsoluteTime:{old:totals.oldTime/n,new:totals.newTime/n},alignment:{old:totals.oldAligned/n,new:totals.newAligned/n},maxX:totals.newMax,maxTime:totals.maxTime,uncertain:totals.uncertain,per,bosses,counters,skill:{clean:3,fury:c.fury,placement:true,nan:true,decoysHarmless:true}},null,2));
