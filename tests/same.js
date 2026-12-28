globalThis.PONG_SWING=globalThis.PONG_STEER=true; // the old court had the swing and aimed by direction, so compare with both on
const A=require('./court.old.js'),B=require('../site/court.js');const {FOES}=require('../site/foes.js');
const mul=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
let bad=0;for(const F of FOES)for(let k=0;k<20;k++){const run=C=>{const log=[];const c=new C({T:F.T,f:F.f,phases:F.phases,opp:F.opp,rand:mul(k),to:3,say:(e,d)=>log.push(e)});let q=0,m=true;while(Math.max(...c.score)<3&&q++<200){c.serve(m);let i=0;while(c.live&&i++<9000){const n=c.predictIntercept();c.dir=Math.abs(n.x-c.p.x)<.05?0:Math.sign(n.x-c.p.x);if(n.time<.1&&i%3==0)c.swing();c.step(1/60);}m=!m;}return log.join()+c.score+c.p.x+c.q.x;};if(run(A)!==run(B)){bad++;console.log('DIFF',F.id,k);}}
console.log('different runs',bad);
