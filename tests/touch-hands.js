// Turns the bots' button presses into fingers on glass, so whole matches are
// played with the touch controls and nothing else. Load it before the page (HANDS=touch).
(()=>{
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),game=()=>document.getElementById('game');
 let next=10;const down=new Map();
 const stats=window.touchStats={holds:0,taps:0,flicks:0,doubles:0,lost:{}};
 const send=(type,id,x,y)=>{
  const el=type==='pointerdown'?document.elementFromPoint(x,y)||game():game();
  el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',button:0,clientX:x,clientY:y}));
 };
 const tapAt=async(x,y)=>{const id=next++;send('pointerdown',id,x,y);await wait(45);send('pointerup',id,x,y);};
 const flick=async(dx,dy)=>{stats.flicks++;const id=next++,x=innerWidth*.72,y=innerHeight*.6;send('pointerdown',id,x,y);await wait(20);send('pointermove',id,x+dx*55,y+dy*55);await wait(20);send('pointerup',id,x+dx*95,y+dy*95);};
 let busy=false;
 async function once(k){
  if(busy)return;busy=true;
  const W=innerWidth,H=innerHeight,s=AP.touch.screen();
  try{
   if(k==='U')return await flick(0,-1);
   if(s==='menu'){if(k!=='A')return await flick(k==='R'?1:-1,0);stats.doubles++;await tapAt(W*.4,H*.5);await wait(80);return await tapAt(W*.42,H*.5);}
   if(s==='talk'&&k!=='A')return await flick(k==='R'?1:-1,0);
   stats.taps++;
   if(s==='pick'||s==='next')return await tapAt(W*({L:.2,A:.5,R:.8}[k]),H*.7);
   if(s==='court'){if(document.getElementById('kA').disabled)return;stats.doubles++;await tapAt(W*.8,H*.6);await wait(70);return await tapAt(W*.8,H*.6);}
   return await tapAt(W*.5,H*.6);
  }finally{busy=false;}
 }
 function install(){
  AP.press=k=>{
   EF.touched=true;
   if(AP.touch.screen()==='court'&&(k==='L'||k==='R')){
    if(down.has(k))return;
    const id=next++,x=innerWidth*(k==='L'?.13:.87),y=innerHeight*(.2+.7*Math.random());
    down.set(k,[id,x,y]);stats.holds++;send('pointerdown',id,x,y);return;
   }
   if('LRAU'.includes(k))once(k);else stats.lost[k]=1;
  };
  AP.release=k=>{const f=down.get(k);if(f){down.delete(k);send('pointerup',...f);}};
 }
 addEventListener('load',()=>{if(window.AP?.touch)install();else throw Error('touch.js did not load');});
})();
