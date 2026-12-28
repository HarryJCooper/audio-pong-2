/* What Streamer mode shows in Audio Pong 2: the match itself, as light.
   Nothing is drawn. Every sound that is playing puts light where it happens, as strong as it is loud at
   that instant. The ball is a light because it beeps, the paddles because they knock and talk, the crowd
   because it cheers, and the side walls are where the light stops. light.js spreads it, lets it hang for as
   long as the place echoes, and paints it. Nothing here changes the game. */
'use strict';
{
const g=ST.g,{clamp}=PB,WIDE=3.9,LONG=11,SIDE=4.7;
let w,h,t=0;
// The colour of the air on each court, and the tint of its light.
const PLACE={
  far:['#1a1006',[1,.62,.28]],mau:['#1a0a10',[1,.46,.56]],sla:['#07101c',[.42,.74,.95]],don:['#160e0b',[1,.6,.4]],meg:['#08140c',[.56,.9,.56]],
  sis:['#160a1a',[.92,.56,1]],off:['#080f1c',[.5,.7,1]],dir:['#0c1412',[.72,.95,.84]],mum:['#120c1e',[.76,.64,1]],emp:['#1c060a',[1,.36,.26]],
  cln:['#180809',[1,.46,.26]],end:['#180b10',[1,.56,.4]],wal:['#170b08',[1,.52,.32]],sch:['#180e08',[1,.7,.36]],shop:['#12120a',[.88,.9,.5]],vent:['#0a1216',[.6,.82,.95]],menu:['#16080c',[1,.52,.34]]
};
const air=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);
const COURT=[[-SIDE,SIDE,-LONG-2.4,2.6]],VENT=[[-4.4,4.4,-20,4]];COURT.id='court';VENT.id='vent';
const at=(x,y)=>[clamp(x,-1.15,1.15)*WIDE,-y*LONG];
let gate=null,where='',haze=0,flare=0;
const showGate=AP.showGate;
AP.showGate=x=>{gate=x;return showGate?.(x);};
// A clean hit sends one wave down the court. A point lost lets the light go.
const old=Ears.prototype.on;
let pushes=[];
Ears.prototype.on=function(e,d){
  const out=old.call(this,e,d),c=this.c;
  if(ST.on){
    if(e==='hit')pushes.push([...at(c.p.x+(d?.off||0)*c.pw,.02),.34]);
    else if(e==='back')pushes.push([...at(c.q?.x||0,.98),.24]);
    else if(e==='sheep')pushes.push([...at(c.sheep?.x||0,.5),.3]);
    else if(e==='point'&&d?.who===0)flare=1;
  }
  return out;
};
// A paddle is a low, wide glow. It brightens when it knocks or speaks.
function paddle(x,y,half,hue,a){const [X,Z]=at(x,y),r=half*WIDE;for(const k of [-.66,0,.66])LIGHT.emit(X+k*r,Z,.42,hue,a);}
// Where a sound belongs on the court.
function place(s,c,far){
  const n=s.n,line=PB.lines[n],who=line?.[0];
  if(c&&!c.duo&&!('bumps' in c)){
    if(who){
      if(/^(col|esc|pad)$/.test(who))return at(c.p?.x||0,-.06);
      if(/^(ann|cli|n1|n2|nan)$/.test(who)&&who!==far)return [clamp(s.x||0,-1,1)*3.4+(who==='cli'?2.4:who==='ann'?-2.4:0),-LONG*.52];
      return at(c.q?.x||0,1.03);
    }
    if(/^b_/.test(n)&&c.balls?.length&&c._ears){
      let best=null,d=9;for(const b of c.balls)if(!!b.fake===(n==='b_fake')){const e=Math.abs(c._ears.spot(b.x,b.y).x-s.x);if(e<d){d=e;best=b;}}
      if(best)return at(best.x,best.y);
    }
    if(/^(thud|smash|sock|bump|crunch|whoosh|step|up|down)/.test(n)&&(s.mode==='self'||(s.z??0)>-1.6))return at(c.p?.x||0,0);
    if(/^(twack|trumpet|neigh|honk)/.test(n))return at(c.q?.x||0,1);
    if(/^baa/.test(n))return at(c.sheep?.x||0,.5);
    if(/^wallk/.test(n))return [Math.sign(s.x||1)*(SIDE-.5),-clamp(Math.hypot(s.x,s.z)/4,.1,.9)*LONG];
  }
  if(s.mode==='ear')return [(s.earSide??(s.x||0))*3.4,-4];
  if(s.mode==='self')return [0,c?-LONG*.4:-3.4];
  const d=Math.hypot(s.x||0,s.z||0)||1,k=clamp(d*2.1,2.2,9);
  return [s.x/d*k,Math.min(1.5,(s.z||0)/d*k)-1.4];
}
const $=id=>document.getElementById(id);
ST.resize=()=>{w=ST.w;h=ST.h;};
ST.playing=()=>!AP.paused;
ST.changed=()=>{if(!captions())$('cap').textContent='';};
ST.draw=dt=>{
  t=ST.t;
  const c=C,now=PB.now(),bedId=bed&&!bed.dead?bed.n.slice(2):'',court=!!(c?.balls||c?.q)&&!c?.duo&&!('bumps' in (c||{})),vent=!!c&&'bumps' in c;
  const id=vent?'vent':court?(c.foeId||bedId||'sch'):bedId||'menu',[dark,tint]=PLACE[id]||PLACE.menu;
  const spot=[court?'court':vent?'vent':'open',id].join();if(spot!==where){where=spot;LIGHT.clear();pushes=[];}
  LIGHT.walls(court?COURT:vent?VENT:null);
  let low=0,cheer=0;
  for(const s of PB.srcs){
    const {level,tone,kick}=LIGHT.hear(s,now);if(level<.0004)continue;
    const loud=level*(s.vol?.gain.value??s.g??1);
    if(s.mode==='bed'||s.mode==='music'||s.loop&&s.n===bed?.n){low+=loud;continue;}
    if(/^c_/.test(s.n)){cheer+=loud;continue;}
    const voice=!!PB.lines[s.n],ball=/^b_/.test(s.n),[x,z]=place(s,c,id);
    // Under a lid or behind a wall: dimmer, redder, wider.
    const shut=s.lp?clamp(1-Math.log2(Math.max(300,s.lp.frequency.value)/300)/4,0,1):0;
    LIGHT.emit(x,z,(voice?.8:ball?.42:.5)+(1-tone)*.7+shut,LIGHT.hue(tone*(1-.4*shut)+(voice?.05:0),tint,voice?.3:.4),Math.pow(loud,.8)*(1-.6*shut)*(voice?30:ball?34:26),Math.min(.4,kick*(ball?1.4:1.8)));
  }
  // The crowd sits outside the side walls, so its light comes in along the edges.
  flare=Math.max(0,flare-dt*.5);cheer+=flare*.02;
  if(cheer>.002)for(let i=0;i<6;i++)LIGHT.emit((i%2?1:-1)*(court?SIDE-.35:6),-1.5-(i>>1)*3.6,1.1,LIGHT.hue(.45+.1*Math.sin(t*3+i*2),tint,.3),cheer*(7+3*Math.sin(t*(2.3+i*.4)+i)));
  let note='';
  if(court){
    const live=c.live;
    paddle(c.p?.x||0,-.01,c.pw||.25,[1,.62,.3],live?2.2:.8);
    if(!c.wallMode&&c.q)paddle(c.q.x,1.01,Math.min(c.qw||.25,1.1),tint,live?1.9:.7);
    if(c.fury>=100)LIGHT.emit(...at(c.p.x,-.02),1.5,[1,.3,.1],1.4+.6*Math.sin(t*5));
    // Between its beeps the ball is only an ember. When it goes silent it goes dark.
    if(live)for(const b of c.balls){if(b.wait>0||b.fake||b.mute&&b.y<.7&&b.y>.28)continue;const [x,z]=at(b.x,b.y);LIGHT.emit(x,z,.36,b.id===1||b.bonus?[1,.55,.22]:[1,.88,.7],5);}
    if(c.wallMode)for(let i=0;i<5;i++)if(c.br[i])LIGHT.emit(...at(-.8+i*.4,1),.62,tint,.6*c.br[i]);
    if(c.f?.sheep)LIGHT.emit(...at(c.sheep.x,.5),.7,[.9,.9,1],1.2);
    if(c.crate&&live)LIGHT.emit(...at(c.crate.x,.5),.5,[1,.75,.3],1.4+.6*Math.sin(t*4));
    if(c.f?.gap&&c.gap)for(let x=-1;x<=1.01;x+=.2)if(Math.abs(x-c.gap.x)>.27)LIGHT.emit(...at(x,1),.5,tint,.9+.3*Math.sin(t*7+x*9));
    note=c.label==='Colin and the paddle'?'One last game with Colin. No score.':explain(c,id);
    if(id==='sch')note=c.showGuard?'Listen for the coach’s last footstep, then hit the ball to the side they left open.':'Paddle School. '+note;
  }else if(vent){
    LIGHT.emit(0,0,.55,[1,.86,.66],4);
    if(gate&&c.live){const z=-1-(1-gate.progress)*14;for(const lane of gate.lanes)for(const k of [-.5,0,.5])LIGHT.emit((lane*.84-c.x)*3.6+k*1.6,z,.7,[1,.4,.18],1.2+gate.progress*2.4);}
    note='Now the player is the ball. Paddles hum from the left, the middle or the right. Fly through the gap.';
  }else if(c?.duo){
    // Player one hears the left ear and player two the right, so the two ends of the court are left and right.
    const p=(x,y)=>[(y-.5)*10,-4.5+x*3];
    for(let i=0;i<2;i++){const x=i?-c.p[i].x:c.p[i].x;for(const k of [-.7,0,.7])LIGHT.emit(...p(x+k*c.w,i),.4,i?[1,.66,.32]:[.7,.56,1],1.4);}
    if(c.live&&c.b)LIGHT.emit(...p(c.b.x,c.b.y),.42,[1,.9,.74],5);
    note=c.calibrating?'One pair of headphones between two people. A low beep means left, two high beeps mean right.':'Two players share one pair of headphones, one ear each.';
  }else{
    const m=$('pad').dataset.m;
    note=m==='pick'?'Pick the better insult. A good one puts the opponent off their game.':bedId==='shop'?'Nan’s shop. Biscuits buy upgrades.':m==='menu'?'Every menu in this game is spoken.':'';
  }
  for(const [x,z,k] of pushes)LIGHT.emit(x,z,.6,tint,1.2,k);pushes=[];
  haze+=(Math.min(1,low*5)-haze)*Math.min(1,dt*3);
  const hangs=clamp(PB.hangs||.6,.2,4),tall=h>w,last=tint.map(v=>.45+v*.75);
  LIGHT.draw(g,w,h,dt,{sharp:ST.sharp,plain:ST.plain,seed:id.charCodeAt(0)+id.charCodeAt(1),x:0,z:court?-5:vent?-4:-3.5,turn:0,last,glow:tint,back:court?(tall?14:8.2):8,up:court?(tall?9.5:6.4):5.2,tilt:court?(tall?.62:.62):.46,lens:tall?.8:1.05,horizon:court?.03:.05,fade:clamp(.24+hangs*.34,.3,1.5)*(court?.55:1),loose:court||c?.duo?.3:1,even:court?.35:0,air:air(dark).map(v=>v*(.6+haze*3)),tall:2.2});
  ST.note(note);
};
// The line under the picture, for somebody who has just arrived.
function explain(c,id){
  const f=c.f||{};
  if(c.rulePending)return 'New rule coming up.';
  if(c.freeze>0)return 'The Officers have stopped the ball to search it.';
  if(c.tues>0)return 'A Long Tuesday: everything slows down.';
  if(c.wallMode)return 'Break all fifteen bricks. The edge of the paddle aims further to that side.';
  if(f.lie)return 'Mother says which way to go. She is lying about half the time.';
  if(f.decoy)return 'Hollow beeps are fake balls. Only one of these is real.';
  if(f.hush)return 'When the bell rings the ball goes silent. The player has to remember where it was going.';
  if(f.two&&f.frisk)return 'Two balls, two pitches. A whistle means a search.';
  if(f.two)return 'Two balls at once. One beeps low, one beeps high.';
  if(f.flip)return 'By royal decree, left is right and right is left.';
  if(f.gap)return 'Gerald is a very long megapede. Aim for the rattling gap in his legs.';
  if(f.gear)return 'The gearbox in the middle speeds the ball up or slows it down.';
  if(f.turbo)return 'Every third return earns a coin, and a coin buys a very fast ball.';
  if(f.sheep)return 'The sheep in the middle kicks the ball sideways.';
  if(f.butter)return 'Buttered floor. The paddle keeps sliding.';
  if(f.horse)return 'The Emperor is on a horse now.';
  if(f.drunk)return 'The ball has had a few. It curves.';
  if(f.tiny)return 'Tiny paddles.';
  if(f.fast)return 'Fast ball.';
  if(id==='cln')return 'Colin borrows everybody else’s tricks. The Emperor is the ball.';
  if(c.hits<4)return 'The ball beeps where it really is. The player hears it coming and slides across to meet it.';
  return 'Where the ball hits the paddle decides where it goes next.';
}
// Watchers cannot hear who is speaking in stereo, so the words are always shown.
const showWords=captions;captions=()=>ST.on||showWords();AP.captions=captions;
ST.start();
}
