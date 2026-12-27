/* Audio cue logic with actual Court projection and instrumented sources. */
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
let time=1, priority=0, events=[],srcs=new Set(),ticks=new Set();const store=new Map([['pitch-black-audio-pong-2',JSON.stringify({bis:7,seen:1})]]);
const el={textContent:'',style:{},classList:{toggle(){}}};
const PB={clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),rnd:(a,b)=>(a+b)/2,pick:a=>a[0],play(n,o={}){const s={n,g:1,mode:'world',...o,dur:.2,dead:false,stop(){this.dead=true;srcs.delete(this)},speed(r){this.rate=r}};srcs.add(s);events.push(s);return s;},wait:async()=>{},until:async()=>{},warm:async()=>{},more:async()=>{},get:async()=>({duration:.2}),has:()=>true,Stop:class extends Error{},now:()=>time,ticks,srcs,slow(){},musVol(){},setRallyPriority(v){priority=v}};
const s={PB,console,document:{getElementById:()=>el},navigator:{},AP:{},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},setTimeout};vm.createContext(s);
vm.runInContext(fs.readFileSync('data.js','utf8'),s);Object.assign(s.PB,PB);
for(const f of ['court.js','foes.js','play.js'])vm.runInContext(fs.readFileSync(f,'utf8'),s);
vm.runInContext('this.exports={Ears,save,bind:c=>{C=c}}',s);
const {Ears,save,bind}=s.exports;
assert.equal(save.assist,'guide');assert.equal(save.bis,7);assert.equal(JSON.parse(store.get('pitch-black-audio-pong-2')).assist,undefined);
function setup(b,assist='guide'){
 const c=new s.Court({T:2,w:.24,f:{},assist});c.live=true;c.balls=[b];c.step=()=>{};bind(c);return {c,e:new Ears(c)};
}
function shot(x,y,opts={}){return {id:0,x,y,vx:-.45,vy:-.5,t:0,wait:0,...opts}}
function frame(e,dt=.1){events=[];time+=.5;e.frame(dt,time);return events;}
{
 const b=shot(.45,.5),{e}=setup(b);
 let a=frame(e),raw=a.find(v=>v.n==='b_sch'),spark=a.find(v=>v.n==='spark');assert(raw&&spark);assert(raw.x>.4);assert.equal(spark.x,0);assert.equal(raw.cue,true);assert.equal(spark.cue,true);
 b.x=.15;b.y=.15;a=frame(e);assert(a.some(v=>v.n==='heart'));assert(priority>=.99);
 b.x=.05;b.y=.05;a=frame(e);assert(a.some(v=>v.n==='spark'&&v.rate>=1.7));assert(priority===1);
 a=frame(e);assert(!a.some(v=>v.n==='heart'||v.n==='spark'&&v.rate>=1.7));e.end();assert.equal(priority,0);
}
{
 const {e}=setup(shot(-.8,.4,{vx:0}));const a=frame(e);assert(a.some(v=>v.n==='move'&&v.x<0));assert(!a.some(v=>v.n==='spark'));e.end();
}
{
 const {e}=setup(shot(.8,.4,{vx:0}));const a=frame(e);assert(a.some(v=>v.n==='move'&&v.x>0));e.end();
}
{
 const {e}=setup(shot(.3,.4,{mute:true}));const a=frame(e);assert(!a.some(v=>v.n==='b_sch'||v.n==='spark'||v.n==='move'||v.n==='heart'));e.end();
}
{
 const {e}=setup(shot(.2,.1,{fake:true}));const a=frame(e);assert(a.some(v=>v.n==='b_fake'));assert(!a.some(v=>v.n==='spark'||v.n==='move'||v.n==='heart'));assert.equal(e.focusBall,null);e.end();
}
{
 const {e}=setup(shot(.1,.1),'off');const a=frame(e);assert(a.some(v=>v.n==='b_sch'));assert(!a.some(v=>v.n==='spark'||v.n==='move'||v.n==='heart'));e.end();
}
{
 const {e}=setup(shot(.1,.1),'full');const a=frame(e);assert(a.some(v=>v.n==='spark'));assert(a.some(v=>v.n==='heart'));e.end();
}
{
 const {c,e}=setup(shot(.2,.8));events=[];
 e.on('tell',{kind:'gear',b:c.balls[0],up:true,side:1,time:.4});
 assert(events.some(v=>v.n==='gearup'&&v.cue));
 e.on('hush',c.balls[0]);assert(events.some(v=>v.n==='bell'&&v.cue));
 e.on('tell',{kind:'fake',b:c.balls[0],side:1,time:.3});assert(events.some(v=>v.n==='b_fake'&&v.cue));
 e.on('tell',{kind:'lie',b:c.balls[0],side:-1,time:0});assert(events.some(v=>v.n==='rustle'&&v.cue));
 e.on('phase',{id:'sis',stage:1,name:'Silence',rule:'Remember the path'});assert(events.some(v=>v.n==='stamp'&&v.cue));
 e.on('clean',{streak:3,grade:'clean',quality:.95});assert(events.some(v=>v.n==='brown'&&v.cue));
 assert(!e.reactions.some(q=>q.id==='k_streak'),'clean streak is not three smashes');
 e.end();
}
console.log('PASS: save fork, actual ball pan, projected alignment, directional clicks, 400ms urgency, smash timing, hush, fake/off/full, priority cleanup.');
