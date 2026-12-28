/* Two players at opposite ends of the same phone. Each paddle's x is
 * measured from its own left, the ball's x from the first player's left.
 * No audio or UI code here. The cue and collision use the same wall fold. */
'use strict';
{
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const view=(i,x)=>i?-x:x;
function reflect(x){
  const d=((x+1)%4+4)%4;
  return d<=2?d-1:3-d;
}
class Duo {
  constructor(say=()=>{},random=Math.random){
    this.say=say;
    this.random=random;
    this.duo=true;
    this.score=[0,0];
    this.p=[0,1].map(()=>({x:0,d:0,cool:0}));
    this.w=.27;
    this.T=2.3;
    this.speed=1.6;
    this.window=.2;
    this.live=false;
    this.arm=-1;
    this.leg=0;
  }
  serve(to){
    for(const p of this.p){p.x=0;p.cool=0;}
    this.b={x:0,y:.5,vx:(this.random()-.5)*.7,vy:(to?1:-1)/this.T};
    this.n=0;
    this.leg++;
    this.arm=-1;
    this.live=true;
  }
  incoming(){
    if(!this.live)return null;
    const b=this.b,player=b.vy>0?1:0;
    const seconds=Math.max(0,(player-b.y)/b.vy);
    const x=view(player,reflect(b.x+b.vx*seconds));
    const error=x-this.p[player].x;
    return {player,x,error,seconds,aligned:Math.abs(error)<this.w*.87,leg:this.leg};
  }
  swing(i){
    if(!globalThis.PONG_SWING||!this.live||this.p[i].cool>0)return;
    this.p[i].cool=.4;
    this.say('swing',i);
    const {player,seconds}=this.incoming();
    if(i===player&&seconds>0&&seconds<=this.window)this.arm=i;
  }
  step(dt){
    // Split exactly at contact, including on slow display frames. A late
    // frame must not let either paddle reach past the instant of impact.
    while(this.live&&dt>0){
      const b=this.b;
      const {player:i,seconds,x}=this.incoming();
      const span=Math.min(dt,seconds);
      for(const p of this.p){
        p.cool=Math.max(0,p.cool-span);
        p.x=clamp(p.x+p.d*this.speed*span,-1,1);
      }
      dt-=span;
      b.y+=b.vy*span;
      const next=b.x+b.vx*span;
      b.x=reflect(next);
      if(Math.abs(next)>1)b.vx*=-1;
      if(span<seconds)return;
      b.x=view(i,x);
      b.y=i;
      const p=this.p[i],off=x-p.x,smash=this.arm===i;
      this.arm=-1;
      if(Math.abs(off)>this.w){
        this.live=false;
        this.score[1-i]++;
        this.say('point',1-i);
        return;
      }
      this.n++;
      const slope=view(i,globalThis.PONG_STEER?off/this.w*.5+p.d*.7+(this.random()-.5)*.4:off/this.w*1.1);
      const target=view(1-i,reflect(b.x+slope));
      const distance=Math.abs(target-this.p[1-i].x);
      const normal=this.T/Math.min(2.3,1+this.n*.06)/(smash?1.4:1);
      // A hard shot can punish a late reaction. It must be possible to
      // cover the distance if the listener starts moving on the first cue.
      const flight=Math.max(normal,.24+Math.max(0,distance-this.w*.75)/this.speed);
      b.vy=(i?-1:1)/flight;
      b.vx=slope/flight;
      this.leg++;
      this.say('hit',[i,smash]);
    }
  }
}
globalThis.Duo=Duo;
if(typeof module!=='undefined')module.exports=Duo;
}
