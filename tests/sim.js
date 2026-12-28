// Plays thousands of matches with an imperfect listener, using the same rules as a real match.
// node tests/sim.js [matches] [swing] [steer]   add either to compare with the timed swing, or with aiming by the direction held
globalThis.PONG_SWING=process.argv.includes('swing');globalThis.PONG_STEER=process.argv.includes('steer');
const Court=require('../site/court.js'),{FOES,DIFF,rivalShot}=require('../site/foes.js');
const skill={poor:{lag:.42,n:.16,sm:.1,aim:.1},ok:{lag:.3,n:.1,sm:.35,aim:.4},good:{lag:.2,n:.06,sm:.7,aim:.75}};
const N=+process.argv[2]||150;
function match(F,D,S,lv){let last;const c=new Court({localRules:true,T:F.T*D.T,w:D.w,smashWin:D.smashWin,to:F.to||3,foeId:F.id,phases:F.phases,f:{...F.f},opp:{...F.opp,err:F.opp.err*D.err},say:(e,d)=>{if(e==='point')last=d;if(e==='special')sp++}});let sp=0;
c.rivalShot=rivalShot;c.level=lv;let t=0,q=[],pts=0,ra=0,play=0,long=0;
while(Math.max(...c.score)<c.to&&t<1500){if(!c.live){if(last){ra+=last.rally;long=Math.max(long,last.rally);pts++;last=0}if(F.id==='emp'&&c.score[0]+c.score[1]>=2)c.f.horse=1;c.serve(pts%2===0);q=[]}
const dt=1/60;let b=null;for(const k of c.balls)if(!k.fake&&k.vy<0&&!(k.wait>0)&&(!b||k.y/-k.vy<b.y/-b.vy))b=k;
if(b&&b.mute&&b.y>.28&&b.y<.7)b=null;
c.dir=0;if(b){if(b.key!==b.vy){b.key=b.vy;b.n=(Math.random()-.5)*2*S.n*1.9;b.t0=t;b.tried=0;b.aim=Math.random()<S.aim}
 if(t-b.t0>S.lag){const l=c.land(b,0),want=PONG_STEER||!b.aim?0:Math.sign(c.f.gap?c.gap.x-l:-c.q.x||1)*.6*c.pw;const off=Math.max(-1,Math.min(1,l+b.n*(b.y+.25)))-want-c.p.x;if(Math.abs(off)>c.pw*(want?.25:.5))c.dir=Math.sign(off);if(c.f.flip)c.dir*=-1}
 const tt=b.y/-b.vy;if(PONG_STEER&&tt<.07&&b.aim&&Math.abs(b.x-c.p.x)<c.pw)c.dir=c.f.gap?Math.sign(c.gap.x-b.x):(c.q.x>0?-1:1);
 if(tt<.12+Math.random()*.1&&!b.tried){b.tried=1;if(Math.random()<S.sm)c.swing()}}
if(c.fury>=100&&Math.random()<.02)c.special('goose');c.step(dt);t+=dt;if(c.live)play+=dt}
ra+=last?last.rally:0;pts++;return{w:c.score[0]>c.score[1],play,r:ra/pts,sp,long}}
for(const di of[0,1,2]){console.log(['gentle','standard','sharp'][di]);for(const F of FOES){let s=F.id.padEnd(4);for(const k in skill){let w=0,p=0,r=0,sp=0,l=0;for(let i=0;i<N;i++){const m=match(F,DIFF[di],skill[k],di);w+=m.w;p+=m.play;r+=m.r;sp+=m.sp;l=Math.max(l,m.long)}s+=`| ${k} ${(100*w/N).toFixed(0).padStart(3)}% ${(p/N).toFixed(0).padStart(3)}s r${(r/N).toFixed(1)} sp${(sp/N).toFixed(1)} mx${l} `}console.log(s)}}
