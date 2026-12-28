/* What Streamer mode draws for Audio Pong 2: the poster from the title page, moving.
   Everything here is read from the court and from the sounds as they start.
   Nobody in Dusklight can see, so nobody has their eyes open. Except the ball. */
'use strict';
{
const TAU=Math.PI*2,{clamp}=PB;
let g=ST.g;
const INK='#2a0b14',CREAM='#fff3e2',WOOD='#f0b35f',RED='#e2402b',GOLD='#ffcf4a';
let w,h,W,cx,hy,ny,t=0;

// ------------------------------------------------------------------ drawing
const paths=new Map();
const path=d=>{let p=paths.get(d);if(!p)paths.set(d,p=new Path2D(d));return p;};
const fill=(col,d)=>{g.fillStyle=col;g.fill(typeof d==='string'?path(d):d);};
const ink=(col,width,d)=>{g.strokeStyle=col;g.lineWidth=width;g.lineCap=g.lineJoin='round';g.stroke(path(d));};
const disc=(x,y,r,col)=>{g.beginPath();g.arc(x,y,Math.max(0,r),0,TAU);g.fillStyle=col;g.fill();};
const oval=(x,y,a,b,col,turn=0)=>{g.beginPath();g.ellipse(x,y,Math.max(0,a),Math.max(0,b),turn,0,TAU);g.fillStyle=col;g.fill();};
const box=(x,y,a,b,r,col)=>{g.beginPath();g.roundRect(x,y,a,b,r);if(col){g.fillStyle=col;g.fill();}};
const poly=(col,...p)=>{g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fillStyle=col;g.fill();};
const at=(x,y,s,fn,turn=0,sy=s)=>{g.save();g.translate(x,y);if(turn)g.rotate(turn);g.scale(s,sy);try{fn();}finally{g.restore();}};
const faded=(a,fn)=>{g.save();g.globalAlpha*=clamp(a,0,1);try{fn();}finally{g.restore();}};
const font=(px,plain)=>{g.font=plain?`700 ${px}px "Atkinson Hyperlegible",sans-serif`:`400 ${px}px "Dusklight Display",Impact,sans-serif`;};
function letters(text,x,y,px,col,turn=0,edge=INK){
  g.save();g.translate(x,y);g.rotate(turn);font(px);g.textAlign='center';g.textBaseline='middle';
  if(edge){g.strokeStyle=edge;g.lineWidth=px*.24;g.lineJoin='round';g.strokeText(text,0,0);}
  g.fillStyle=col;g.fillText(text,0,0);g.restore();
}
function wrap(text,width){
  const out=[''];
  for(const word of text.split(/\s+/)){
    const next=(out.at(-1)+' '+word).trim();
    if(out.at(-1)&&g.measureText(next).width>width)out.push(word);else out[out.length-1]=next;
  }
  return out;
}
// A speech bubble whose tail points at (tx,ty). The box stays on the screen.
function bubble(text,x,y,width,px,{tx=x,ty=y+99,col=CREAM,ink:words=INK,title}={}){
  font(px,true);
  const rows=wrap(text,width-px*1.6),high=(rows.length+(title?1.1:0))*px*1.22+px*1.2;
  const wide=Math.max(...rows.map(r=>g.measureText(r).width),title?px*5:0)+px*1.7;
  x=clamp(x,wide/2+8,w-wide/2-8);
  poly(col,x-px*.7,y+high/2-3,x+px*.7,y+high/2-3,x+(tx-x)*.55,y+high/2+Math.min(px*2.2,Math.max(8,(ty-y-high/2)*.6)));
  box(x-wide/2,y-high/2,wide,high,px*.8,col);
  g.fillStyle=words;g.textAlign='center';g.textBaseline='middle';
  let row=y-high/2+px*1.2;
  if(title){font(px*.95);g.fillText(title,x,row);row+=px*1.35;font(px,true);}
  for(const r of rows){g.fillText(r,x,row);row+=px*1.22;}
}

// ------------------------------------------------------------------ the court in perspective
const DEEP=2.5;
const near=y=>1/(1+DEEP*y);
const spot=(x,y,up=0)=>{const s=near(y);return [cx+x*W*s,hy+(ny-hy)*s-up*W*s,W*s];};
const hop=y=>.07+.24*Math.abs(Math.cos(Math.PI*clamp(y,0,1)));
function measure(){
  w=ST.w;h=ST.h;cx=w/2;
  hy=h*(h>w?.40:.36);ny=h-Math.max(h*(h>w?.27:.2),162);
  W=Math.min(w*.43,h*.62);
}

// ------------------------------------------------------------------ places. [sky, rays, dark, floor, table, name]
const PLACE={
  far:['#e0912f','#c9561f','#2b120a','#7a3f16','#66702a'],mau:['#e9849a','#c94a63','#331019','#8a4a3a','#b5784a'],
  sla:['#2b7f86','#c9301f','#0d1220','#1d2b45','#23516e'],don:['#d9713a','#6d4a3c','#1a1412','#43352f','#5b5a55'],
  meg:['#5e8a4a','#2f5a3c','#0b1a12','#1f3b2a','#2c5f4b'],sis:['#e8a53c','#6a2a5e','#170a1f','#331a3c','#5a2c5b'],
  off:['#3f6ea5','#c9301f','#0c1424','#22304a','#33507a'],dir:['#b9c4a8','#5d7d6d','#101a18','#3a4d46','#4c6d60'],
  mum:['#a98ad0','#e9849a','#1c1230','#4a3560','#6d4b84'],emp:['#c9301f','#f0b35f','#1a050c','#6b1220','#8f1a2a'],
  cln:['#c9301f','#ffcf4a','#12050a','#7c1518','#9c1f1a'],end:['#e0762f','#8c2a4a','#1c0812','#4a1a2a','#7a2f35'],
  wal:['#c96a3f','#8c3a2a','#1f0d0b','#4a221a','#6e352a'],sch:['#d9a03a','#c9301f','#22100c','#7a4a20','#9c6a2c'],
  shop:['#8fb06a','#e0912f','#1f1408','#5e3a1c','#7a4f26'],vent:['#7f97a5','#3b5260','#0a1216','#26363f','#33505c'],
  menu:['#c9301f','#270a13','#12050a','#7c1518','#9c1f1a']
};
const furniture={
  far(){for(const s of [-1,1]){fill('#6b3514',`M${s*300} 0V-330H${s*268}V0Z`);poly('#6b3514',s*268,-330,s*120,-420,s*150,-430,s*300,-345);
      for(let i=0;i<3;i++)box(s*225-55,-42-i*38,110,34,8,i%2?'#e0b04a':'#c9922f');}
    fill('#8f4a1c','M-330 -350L0 -500L330 -350L330 -322L0 -470L-330 -322Z');for(let i=-2;i<3;i++)box(i*62-7,-300,14,120,3,'#54290f');},
  mau(){for(let i=-4;i<4;i++)poly(i%2?CREAM:'#e2402b',i*82,-430,i*82+82,-430,i*82+74,-350,i*82+8,-350);
    box(-330,-290,660,12,4,'#8a4a3a');for(let i=-3;i<4;i++)if(i){box(i*86-20,-326,40,36,8,i%2?'#fff3e2':'#f7c373');ink('#fff3e2',5,`M${i*86+20} -318q16 8 0 18`);}
    box(-340,-90,680,90,6,'#7a3524');},
  sla(){for(const i of [-3,-2,-1,1,2,3]){const x=i*98,col=['#e2402b','#ffcf4a','#42b8a8'][Math.abs(i)%3];box(x-40,-260,80,260,10,'#18223c');box(x-34,-330+80,68,18,4,col);box(x-28,-214,56,52,6,col);poly('#0d1220',x-20,-205,x+22,-190,x-14,-172);box(x-36,-140,72,16,4,'#2f3f68');disc(x-12,-132,5,col);disc(x+12,-132,5,CREAM);}
    letters("SLATER'S",0,-370,50,'#ffcf4a',0,'#e2402b');},
  don(){box(-330,-150,250,96,34,'#b5432a');poly('#b5432a',-280,-140,-240,-212,-150,-212,-108,-140);poly('#d9c7b0',-262,-146,-232,-198,-196,-198,-196,-146);disc(-270,-46,34,'#120d0b');disc(-140,-46,34,'#120d0b');disc(-270,-46,14,'#8a817a');disc(-140,-46,14,'#8a817a');
    for(let i=0;i<4;i++){box(210,-52-i*48,110,44,20,'#26201d');box(228,-40-i*48,74,20,10,'#43352f');}
    box(-60,-420,390,14,3,'#43352f');for(let i=0;i<5;i++){const x=-20+i*70;ink('#b8aea4',9,`M${x} -406V-330`);disc(x,-322,14,'#b8aea4');disc(x,-322,6,'#1a1412');}},
  meg(){for(const r of [300,250]){g.beginPath();g.arc(0,-150,r,0,TAU);g.strokeStyle=r>260?'#3f6b4a':'#274a35';g.lineWidth=34;g.stroke();}
    for(let i=0;i<14;i++){const a=i/14*TAU;disc(Math.cos(a)*300,-150+Math.sin(a)*300,7,'#7ba568');}
    for(const s of [-1,1]){box(s*330-40,-280,80,44,6,'#4c7a56');fill('#8fc56e',`M${s*330-14} -238q-8 60 4 110q12 30 22 0q4 -60 0 -110Z`);}},
  sis(){for(const i of [-2,-1,0,1,2]){const x=i*140;fill('#3d1c4a',`M${x-46} -40V-290Q${x-44} -370 ${x} -410Q${x+44} -370 ${x+46} -290V-40Z`);fill(i%2?'#e8763c':'#ffb84a',`M${x-32} -60V-284Q${x-30} -346 ${x} -376Q${x+30} -346 ${x+32} -284V-60Z`);ink('#3d1c4a',7,`M${x} -376V-60M${x-32} -240H${x+32}M${x-32} -150H${x+32}`);}},
  off(){for(const y of [-300,-130])for(let i=-6;i<6;i++)poly(i%2?CREAM:RED,i*62+18,y,i*62+80,y,i*62+62,y+34,i*62,y+34);
    for(const s of [-1,1]){box(s*330-12,-330,24,330,4,'#1c2840');disc(s*330,-348,24,'#ffcf4a');}},
  dir(){for(const s of [-1,1])for(let i=0;i<2;i++){box(s*(130+i*110)-46,-360,92,220,4,'#dfe6cf');for(let k=0;k<7;k++)box(s*(130+i*110)-46,-352+k*30,92,5,0,'#8fa394');}
    ink('#5d7d6d',9,'M0 -430V-200M-60 -360H60M-40 -396H40M-30 -200L0 -330L30 -200');letters('LAMBTON ENERGY',0,-452,32,'#dfe6cf',0,'#101a18');box(-330,-70,150,70,4,'#6b4a34');box(190,-110,100,110,4,'#7d8f86');box(200,-100,80,28,3,'#a9b8ae');box(200,-60,80,28,3,'#a9b8ae');},
  mum(){box(-120,-400,240,190,8,'#241a45');disc(46,-340,34,'#ffe7a5');disc(60,-348,30,'#241a45');for(const [x,y] of [[-80,-370],[-40,-300],[-90,-260],[88,-250]])disc(x,y,3,CREAM);ink('#e9849a',10,'M0 -400V-210M-120 -304H120');
    poly('#e9849a',-150,-420,-90,-420,-150,-190);poly('#e9849a',150,-420,90,-420,150,-190);box(-340,-110,170,110,14,'#7a4b8a');box(-330,-140,70,44,14,CREAM);for(let i=0;i<7;i++)poly(['#ffcf4a','#e2402b','#42b8a8'][i%3],-330+i*96,-462,-280+i*96,-462,-305+i*96,-425);},
  emp(){for(const s of [-1,1])for(let i=0;i<2;i++){const x=s*(180+i*130);box(x-24,-420,48,420,4,'#4a0d18');box(x-34,-430,68,22,4,GOLD);box(x-34,-22,68,22,4,GOLD);}
    fill('#5d1130','M-110 0V-330Q0 -470 110 -330V0Z');ink(GOLD,8,'M-110 0V-330Q0 -470 110 -330V0');for(const s of [-1,1]){poly('#e2402b',s*225,-420,s*275,-420,s*275,-230,s*250,-262,s*225,-230);disc(s*250,-340,15,GOLD);}},
  end(){for(let i=0;i<9;i++)ink('#5a2436',7,`M${-360+i*90} -30V${-150-(i*53%90)}`);letters('∞',0,-330,150,'#8c2a4a',0,null);},
  wal(){},sch(){for(const s of [-1,1])for(let i=0;i<8;i++)box(s*250-70,-60-i*48,140,9,3,'#8a5220');for(const s of [-1,1])box(s*250-76,-430,12,430,3,'#6b3a14'),box(s*250+64,-430,12,430,3,'#6b3a14');
    ink('#e8c88a',9,'M-60 -460V-300M60 -460V-300');for(const s of [-1,1]){g.beginPath();g.arc(s*60,-278,22,0,TAU);g.strokeStyle=CREAM;g.lineWidth=8;g.stroke();}},
  cln(){furniture.emp();for(let i=0;i<9;i++)poly(['#ffcf4a','#fff3e2','#42b8a8'][i%3],-360+i*88,-470,-306+i*88,-470,-333+i*88,-430);},
  shop(){for(let r=0;r<3;r++){box(-340,-120-r*110,680,12,3,'#8a5a2a');for(let i=0;i<9;i++){const k=(i*7+r*5)%4,x=-306+i*76,y=-120-r*110;if(k===0)box(x-18,y-52,36,52,8,'#c9561f');if(k===1){box(x-15,y-40,30,40,4,CREAM);box(x-17,y-50,34,12,3,RED);}if(k===2)disc(x,y-20,20,WOOD);if(k===3)poly('#6f9a5a',x-20,y,x-12,y-46,x+12,y-46,x+20,y);}}},
  vent(){},menu(){}
};
const paint=(to,fn)=>{const was=g;g=to;g.setTransform(ST.d,0,0,ST.d,0,0);try{fn();}finally{g=was;}};
let painted='',back=document.createElement('canvas');
function scenery(id,{court=true}={}){
  const p=PLACE[id]||PLACE.menu,key=[id,court,w,h,ST.d].join();
  if(key!==painted){
    painted=key;
    back.width=ST.canvas.width;back.height=ST.canvas.height;
    paint(back.getContext('2d'),()=>{
      const y0=court?spot(0,1)[1]:h*.66,R=Math.hypot(w,h);
      poly(p[0],0,0,w,0,w,h,0,h);
      for(let i=0;i<14;i++){const a=i/14*TAU+.11;poly(p[1],cx,y0-h*.16,cx+Math.cos(a)*R,y0-h*.16+Math.sin(a)*R,cx+Math.cos(a+.2)*R,y0-h*.16+Math.sin(a+.2)*R);}
      const s=Math.min(h*.00135,w*.0016)*(court?1:1.15);
      disc(cx,y0-150*s,300*s,p[2]);
      g.save();g.beginPath();g.rect(0,0,w,y0+2);g.clip();at(cx,y0,s,()=>furniture[id]?.());g.restore();
      const edge=h*.018;
      g.beginPath();g.moveTo(-5,y0+edge);g.quadraticCurveTo(cx,y0-edge*1.5,w+5,y0+edge);g.lineTo(w+5,h+5);g.lineTo(-5,h+5);g.closePath();g.fillStyle=p[3];g.fill();
      if(court){
        const a=spot(-1.12,1),c=spot(1.12,1),d=spot(1.12,-.3),e=spot(-1.12,-.3);
        poly(p[4],a[0],a[1],c[0],c[1],d[0],d[1],e[0],e[1]);
        g.strokeStyle='#ffd9b8';g.lineWidth=Math.max(2,W*.012);g.beginPath();g.moveTo(e[0],e[1]);g.lineTo(a[0],a[1]);g.lineTo(c[0],c[1]);g.lineTo(d[0],d[1]);g.stroke();
        const m=spot(-1.12,.5),n=spot(1.12,.5);g.setLineDash([16,14]);g.beginPath();g.moveTo(m[0],m[1]);g.lineTo(n[0],n[1]);g.stroke();g.setLineDash([]);
      }
      const v=g.createRadialGradient(cx,h*.5,Math.min(w,h)*.42,cx,h*.5,Math.max(w,h)*.74);v.addColorStop(0,'#0000');v.addColorStop(1,'#12050ad0');g.fillStyle=v;g.fillRect(0,0,w,h);
      const top=g.createLinearGradient(0,0,0,h*.2);top.addColorStop(0,'#12050acc');top.addColorStop(1,'#12050a00');g.fillStyle=top;g.fillRect(0,0,w,h*.2);
    });
  }
  g.drawImage(back,0,0,w,h);
}

// ------------------------------------------------------------------ people. Feet at 0,0; about 270 tall
const shut=(x,y,r=11,col=INK)=>{for(const s of [-1,1])ink(col,4.5,`M${x+s*16-r} ${y}q${r} ${r*.8} ${r*2} 0`);};
const cross=(x,y,col=INK)=>ink(col,5,`M${x-28} ${y-6}L${x-6} ${y+2}M${x+28} ${y-6}L${x+6} ${y+2}`);
const mouth=(x,y,talk,r=13)=>talk>.05?(oval(x,y,r,3+talk*13,INK),oval(x,y+talk*7,r*.6,talk*5,RED)):ink(INK,4.5,`M${x-r} ${y}q${r} -6 ${r*2} 0`);
const BODY='M-74 0Q-84 -112 -34 -130H34Q84 -112 74 0Z';
function human(o,a){
  o.behind?.(a);
  fill(o.coat,BODY);o.front?.(a);
  oval(0,-168,o.fat||35,42,o.skin||'#f3c9a6');
  shut(0,-172);if(o.cross)cross(0,-188);
  o.face?.(a);mouth(0,-146,a.talk,o.lip||13);o.hat?.(a);
}
const bat=(x,y,turn,col=RED)=>at(x,y,1,()=>{box(-7,20,14,40,5,'#a35f27');oval(0,0,30,34,'#7d431a');oval(0,-2,27,31,col);},turn);
const WHO={
  far:{coat:'#4d6b3a',fat:38,behind(){},front(){fill('#c9561f','M-40 0V-92H40V0Z');ink('#c9561f',12,'M-34 -90L-44 -126M34 -90L44 -126');disc(-30,-84,6,GOLD);disc(30,-84,6,GOLD);},
    face(){fill('#e8d3b0','M-37 -164Q-34 -104 0 -100Q34 -104 37 -164Q18 -150 0 -154Q-18 -150 -37 -164Z');},hat(){oval(0,-196,72,15,'#e0b04a');fill('#e0b04a','M-38 -198Q-34 -244 0 -244Q34 -244 38 -198Z');fill('#c9561f','M-38 -204H38V-194H-38Z');}},
  mau:{coat:'#b5432a',fat:39,front(){fill(CREAM,'M-46 0Q-46 -84 -28 -96H28Q46 -84 46 0Z');box(-24,-62,48,30,8,'#f7dc6a');},face(){disc(-26,-152,8,'#e9849a');disc(26,-152,8,'#e9849a');},
    hat(){fill('#d9713a','M-42 -168Q-48 -220 0 -220Q48 -220 42 -168Q26 -200 0 -200Q-26 -200 -42 -168Z');disc(0,-228,22,'#d9713a');}},
  sla:{coat:'#1d8a86',cross:1,front(){fill('#0d1220','M-18 -130L0 -40L18 -130Z');poly(GOLD,-70,-104,-34,-128,-30,-112,-68,-86);poly(GOLD,70,-104,34,-128,30,-112,68,-86);},face(){ink(INK,5,'M-14 -128Q0 -118 14 -128');},
    hat(){fill('#2a0b14','M-38 -170Q-50 -230 14 -226Q56 -222 36 -168Q30 -196 4 -198Q-22 -198 -38 -170Z');box(-40,-184,80,16,7,'#e2402b');}},
  don:{coat:'#2f5a8c',fat:37,front(){fill('#244668','M-34 0V-84H34V0Z');box(-24,-70,48,24,4,CREAM);at(58,-60,1,()=>{ink('#b8aea4',9,'M0 40V-10');disc(0,-18,13,'#b8aea4');poly('#2f5a8c',-6,-36,6,-36,4,-18,-4,-18);},.3);},
    face(){fill('#6b3a14','M-28 -152Q-14 -168 0 -158Q14 -168 28 -152Q14 -146 0 -150Q-14 -146 -28 -152Z');},hat(){fill('#244668','M-40 -186Q-38 -228 0 -228Q38 -228 40 -186Z');fill('#244668','M-46 -190H30V-180H-46Z');}},
  sis:{coat:'#170a1f',cross:1,behind(){fill('#170a1f','M-54 -120Q-66 -226 0 -232Q66 -226 54 -120Z');},front(){fill(CREAM,'M-40 -130Q0 -84 40 -130Z');ink(GOLD,6,'M0 -92V-48M-14 -78H14');},
    hat(){fill(CREAM,'M-40 -164Q-44 -214 0 -214Q44 -214 40 -164Q32 -196 0 -196Q-32 -196 -40 -164Z');at(-88,-60,1,()=>{ink(GOLD,5,'M0 -54V-28');box(-16,-28,32,42,6,'#e8763c');disc(0,-8,9+Math.sin(t*9)*1.5,'#ffe7a5');ink(GOLD,4,'M-16 -28V14M16 -28V14');});}},
  off:{coat:'#22304a',cross:1,front(){for(let i=0;i<4;i++)disc(0,-108+i*28,5,GOLD);box(-60,-22,120,12,3,INK);letters('9',38,-92,24,GOLD,0,null);},hat(){fill('#22304a','M-52 -204Q-40 -240 0 -240Q40 -240 52 -204L38 -190H-38Z');box(-40,-198,80,12,4,INK);disc(0,-214,9,GOLD);}},
  dir:{coat:'#3a4d46',front(){fill(CREAM,'M-22 -130L0 -60L22 -130Z');poly(RED,-6,-126,6,-126,9,-76,0,-62,-9,-76);},face(){g.strokeStyle=INK;g.lineWidth=5;for(const s of [-1,1]){g.beginPath();g.arc(s*17,-170,14,0,TAU);g.stroke();}},hat(){fill('#8a817a','M-38 -172Q-44 -218 0 -216Q44 -218 38 -172Q34 -200 0 -202Q-34 -200 -38 -172Z');}},
  mum:{coat:'#c96a8a',front(){for(let i=0;i<4;i++)disc(0,-108+i*28,5,CREAM);ink(CREAM,7,'M-30 -128Q0 -100 30 -128');box(52,-54,50,42,8,'#6d4b84');ink('#6d4b84',6,'M60 -54Q77 -92 94 -54');},
    hat(){for(const [x,y] of [[-34,-190],[-22,-212],[0,-220],[22,-212],[34,-190]]){disc(x,y,15,'#a98ad0');ink('#e9849a',4,`M${x-9} ${y}h18`);}}},
  emp:{coat:'#5d1130',front(){fill(CREAM,'M-74 0Q-84 -112 -34 -130L-14 0ZM74 0Q84 -112 34 -130L14 0Z');for(const [x,y] of [[-52,-40],[-46,-80],[52,-40],[46,-80]])ink(INK,5,`M${x} ${y}v9`);},hat(){fill(GOLD,'M-38 -192L-46 -246L-20 -222L0 -258L20 -222L46 -246L38 -192Z');disc(0,-206,6,RED);disc(-22,-204,4,RED);disc(22,-204,4,RED);}},
  baz:{coat:'#e8a020',fat:39,front(){box(-74,-70,148,14,0,CREAM);box(-38,-128,12,128,0,CREAM);box(26,-128,12,128,0,CREAM);},face(){fill('#8a5a3a55','M-34 -156Q0 -112 34 -156Q20 -126 0 -126Q-20 -126 -34 -156Z');},hat(){fill('#6d5a4a','M-46 -188Q-40 -222 0 -222Q44 -222 40 -188Z');fill('#54443a','M-58 -190H20V-180H-58Z');}},
  coa:{coat:'#c9301f',front(){ink(CREAM,7,'M-52 0V-112M52 0V-112');ink(INK,4,'M-20 -130Q0 -84 20 -130');disc(0,-90,10,GOLD);},face(){fill(INK,'M-20 -154Q0 -168 20 -154Q0 -160 -20 -154Z');},hat(){box(-38,-206,76,16,7,CREAM);fill('#5a2a14','M-36 -204Q-30 -226 0 -226Q30 -226 36 -204Z');}},
  nan:{coat:'#6f9a5a',fat:36,front(){fill('#e9849a','M-80 -96Q0 -40 80 -96L40 -132H-40Z');for(let i=-3;i<4;i++)disc(i*20,-86+Math.abs(i)*-3,4,CREAM);},face(){g.strokeStyle=INK;g.lineWidth=4;for(const s of [-1,1]){g.beginPath();g.arc(s*17,-168,13,0,TAU);g.stroke();}},hat(){fill('#d9d2cc','M-42 -164Q-56 -224 0 -224Q56 -224 42 -164Q30 -196 0 -196Q-30 -196 -42 -164Z');disc(0,-230,20,'#d9d2cc');}},
  cli:{coat:INK,front(){fill(CREAM,'M-24 -130L0 -50L24 -130Z');poly(RED,0,-118,-22,-130,-22,-106);poly(RED,0,-118,22,-130,22,-106);},hat(){fill('#8a817a','M-36 -176Q-40 -216 0 -214Q40 -216 36 -176Q24 -200 0 -200Q-24 -200 -36 -176Z');}},
  pam:{coat:'#42808c',front(){ink(CREAM,6,'M-30 -128Q0 -96 30 -128');},hat(){fill(GOLD,'M-44 -150Q-58 -226 0 -224Q58 -226 44 -150Q36 -196 0 -200Q-36 -196 -44 -150Z');ink(INK,8,'M-40 -176Q-36 -232 0 -232Q36 -232 40 -176');oval(-41,-170,10,16,INK);oval(41,-170,10,16,INK);}},
  ann:{coat:'#c9301f',front(){fill(CREAM,'M-20 -130L0 -66L20 -130Z');for(let i=0;i<2;i++)disc(0,-52+i*26,5,GOLD);},hat(){box(-34,-262,68,62,4,INK);box(-54,-206,108,12,5,INK);box(-34,-220,68,12,0,RED);},
    face(a){at(30,-120,1,()=>{fill(GOLD,'M0 0L78 -44V44Z');box(-16,-10,20,20,4,INK);if(a.talk)for(let i=0;i<3;i++)ink(CREAM,5,`M${92+i*18} ${-24-i*10}Q${108+i*20} 0 ${92+i*18} ${24+i*10}`);},-.2);}}
};
const ALIAS={n1:'off',n2:'off'};
function person(id,x,y,s,a){
  a={talk:0,swing:0,lean:0,...a};
  const bob=Math.sin(t*2.2+(id.length*3+id.charCodeAt(1)))*3-a.talk*5;
  at(x,y,s,()=>{
    if(id==='col'||id==='esc'||id==='cln'){colin(a);return;}
    if(id==='pal'){at(0,-120,1,()=>plank(130,150,{talk:a.talk,col:['#a98ad0','#6d4b84'],down:80}));return;}
    if(id==='gar'){brick(0,-120,210,120,a.talk,0);return;}
    if(id==='rad'){radio(a.talk);return;}
    if(id==='pad'){at(0,-140,1,()=>plank(180,210,{talk:a.talk,down:90}));return;}
    human(WHO[ALIAS[id]||id]||WHO.cli,a);
    if(a.bat!==false)bat(88,-86+Math.sin(t*3)*3-a.swing*30,.35-a.swing*1.5);
  },a.lean,s*(1+bob/270));
}
function colin(a){
  ink(INK,13,'M-70 -110Q-112 -100 -104 -58M70 -110Q104 -110 96 -86');
  bat(98,-92-a.swing*30,.35-a.swing*1.5);
  ball(0,-110,82,{talk:a.talk});ink(INK,12,'M-28 -30V0M28 -30V0');
}
function radio(talk){box(-120,-150,240,150,22,'#c9561f');box(-106,-136,212,122,14,CREAM);disc(-54,-75,44,INK);disc(-54,-75,30+talk*9,'#c9561f');box(16,-122,76,30,5,INK);ink(GOLD,4,'M22 -100L88 -100');box(16+((t*14)%70),-120,4,26,1,RED);disc(36,-54,13,INK);disc(74,-54,13,INK);ink(INK,6,'M60 -150L120 -232');}
function brick(x,y,a,b,talk,n,glow){
  box(x-a/2,y-b/2,a,b,b*.12,glow?'#ffb46a':['#c9563a','#b5482f','#d4683f'][n%3]);
  g.save();g.translate(x,y);g.scale(b/110,b/110);
  box(-a*50/b+4,-46,a*100/b-8,12,5,'#ffffff30');shut(0,-10,13);mouth(0,20,talk,15);g.restore();
}
// The ball. It is called Colin, and it can see everything.
function ball(x,y,r,o={}){
  at(x,y,r/84,()=>{
    if(o.hollow){g.beginPath();g.arc(0,0,78,0,TAU);g.strokeStyle='#fff3e2';g.lineWidth=11;g.setLineDash([26,16]);g.stroke();g.setLineDash([]);
      box(-38,-34,26,14,3,CREAM);box(12,-34,26,14,3,CREAM);ink(CREAM,7,'M-24 24H24');return;}
    if(o.quiet){g.beginPath();g.arc(0,0,82,0,TAU);g.strokeStyle='#fff3e2aa';g.lineWidth=6;g.setLineDash([12,20]);g.stroke();g.setLineDash([]);shut(0,-14,15,CREAM);ink(CREAM,7,'M-3 20V44');disc(0,20,1,CREAM);return;}
    disc(0,0,84,o.second?'#ffb84a':o.emp?'#f3c9a6':CREAM);
    fill(o.second?'#e0912f':'#e8c2a4','M52 -66A84 84 0 1 1 -58 60A92 92 0 0 0 52 -66Z');
    const p=o.look||0,open=o.talk??.6;
    for(const s of [-1,1]){disc(s*27+p*8,-22,17,INK);disc(s*27+p*8-6,-28,5,'#fff');}
    if(o.emp){fill('#fff3e2','M-40 14Q0 -8 40 14Q20 26 0 16Q-20 26 -40 14Z');fill(GOLD,'M-46 -68L-58 -128L-26 -102L0 -142L26 -102L58 -128L46 -68Q0 -86 -46 -68Z');}
    ink(INK,7,'M-52 -54L-22 -60M52 -54L22 -60');
    oval(0,33,24,8+open*24,INK);oval(0,40+open*12,15,open*11,RED);
    if(o.sheep)ink(CREAM,9,'M-88 -40q-20 -20 0 -36');
  },o.turn||0);
}
// You. Width is exactly how much of the court you cover.
function plank(a,b,{talk=0,col=['#f7c373','#dd8f3f'],down=120,mad=0,hit=0}={}){
  const grip=a*.13;
  box(-grip,b*.4,grip*2,down+b*.1,grip*.6,'#a35f27');box(grip*.2,b*.4,grip*.8,down+b*.1,grip*.5,'#7d431a');
  const f=g.createLinearGradient(-a/2,0,a/2,0);f.addColorStop(0,col[0]);f.addColorStop(1,col[1]);
  box(-a/2,-b/2,a,b,Math.min(a,b)*.3,f);
  g.save();g.clip();ink('#9a56204d',a*.02,`M${-a*.3} ${-b/2}Q${-a*.4} 0 ${-a*.26} ${b/2}M${a*.3} ${-b/2}Q${a*.42} 0 ${a*.28} ${b/2}M${-a*.08} ${-b/2}Q${-a*.13} ${-b*.3} ${-a*.09} ${-b*.25}`);g.restore();
  const s=Math.min(a/240,b/250);
  g.save();g.translate(0,b*.02);g.scale(s,s);
  ink(INK,11,'M-74 -42Q-48 -20 -22 -42M22 -42Q48 -20 74 -42');ink(INK,10,`M-84 ${-88+mad*8}L-24 ${-74+mad*14}M84 ${-88+mad*8}L24 ${-74+mad*14}`);
  if(talk>.05)oval(0,38,40,10+talk*26,INK),oval(0,46+talk*10,26,talk*12,RED);
  else{box(-58,14,116,50,22,INK);fill(CREAM,'M-48 22H48V37H-48ZM-48 42H48V56H-48Z');ink(INK,4,'M-24 22V56M0 22V56M24 22V56');}
  g.restore();
}
function sheep(x,y,s,face,kick){at(x,y,s,()=>{
  for(const [a,b] of [[-34,0],[-14,1],[16,1],[34,0]])ink(INK,9,`M${a} -30L${a+Math.sin(t*9+b*3)*5+(kick&&a<-30?-30:0)} ${kick&&a<-30?-26:0}`);
  for(const [a,b,r] of [[-34,-52,24],[-10,-66,26],[18,-62,26],[36,-46,22],[0,-42,30]])disc(a,b,r,CREAM);
  oval(58,-66,17,22,INK,-.3);ink(CREAM,3,'M52 -70q5 4 10 0');oval(42,-78,12,6,INK,.5);},0,s);}
function goose(x,y,s,flap){at(x,y,s,()=>{fill(CREAM,'M-86 40Q-70 -26 14 -18Q26 -22 24 -60L20 -128Q20 -160 50 -160Q78 -160 76 -132L70 -40Q74 40 8 62Q-60 72 -104 26Z');
  at(-20,10,1,()=>fill('#e3bfa9','M-60 20Q-20 -20 34 4Q14 44 -30 42Z'),Math.sin(t*18)*flap);fill('#f0a02c','M20 -148L-34 -158L18 -130ZM22 -126L-22 -118L28 -114Z');disc(44,-140,6,INK);ink(INK,5,'M32 -156L54 -150');ink('#f0a02c',10,'M-16 62V96M26 58V96');});}
function cog(x,y,r,turn,col){at(x,y,r/50,()=>{for(let i=0;i<8;i++)at(0,0,1,()=>box(-9,-58,18,26,4,col),i/8*TAU);disc(0,0,42,col);disc(0,0,16,INK);},turn);}
function horse(x,y,s){at(x,y,s,()=>{for(const [a,p] of [[-70,0],[-46,2],[46,3],[70,1]])ink('#4a2a18',17,`M${a} -90L${a+Math.sin(t*12+p)*16} 0`);oval(0,-118,100,50,'#6b3a20');fill('#6b3a20','M62 -136L112 -232L150 -222L166 -186L128 -182L104 -96Z');fill('#2a0b14','M66 -150L106 -238L118 -230L84 -130Z');ink(INK,4,'M130 -208q6 4 12 0');});}

// ------------------------------------------------------------------ sounds become words and rings
const SAYS={thud0:'THOK',thud1:'THOCK',thud2:'THUNK',smash:'SMASH',sock:'FLUMP',wallk:'TONK',twack:'TWOCK',twacks:'WHACK!',baa1:'BAAA',baa2:'BAAAA',baa3:'BAA!',honk0:'HONK',honk1:'HONK!',honk2:'HOOONK',
  bell:'BONNNG',whistle:'PHWEEEP',gearup:'VROOM!',geardn:'CLUNK',coin:'KER-CHING',bump:'OOF',crate:'CRUNCH',crunch:'CRUMPET',poof:'POOF',neigh:'NEIGH!',trumpet:'PAAARP',wah:'WAH-WAAAH',scream:'AAAAARGH',
  doorb:'DING-DONG',till:'KER-CHING',crash:'CRASH',cat:'MROWWW',chick:'CHEEP',hit0:'BONK',whoosh5:'WHOOSH',brick0:'CRACK',brick1:'CRUNCH',brick2:'SMASH',stamp:'STAMP',jtro:'TA-DAAA',fury:'FURY!',slowdn:'SLOOOOW',slowup:'...OFF WE GO',drumroll:'DRRRRRR',move:null};
let words=[],rings=[],bits=[],yelps=[],seen=new WeakSet(),voice=null,voiced='',heard={},cheer=0,shake=0,swing=0,squash=0,kick=0,banner=null,cue=null,gate=null,lastScene='';
const word=(text,x,y,size,col=CREAM)=>{words.push({text,x,y,size,col,t:0,turn:(Math.random()-.5)*.36});if(words.length>7)words.shift();};
const ring=(x,y,r,col=CREAM,to=2.6,time=.55)=>{rings.push({x,y,r,col,to,time,t:0});if(rings.length>26)rings.shift();};
function confetti(n,cols){for(let i=0;i<n;i++)bits.push({x:Math.random()*w,y:-20-Math.random()*h*.5,vx:(Math.random()-.5)*60,vy:h*(.25+Math.random()*.4),a:Math.random()*6,col:cols[i%cols.length],t:0});if(bits.length>160)bits.splice(0,bits.length-160);}
const farPoint=c=>{const p=spot(c?.q?.x||0,1,.42);p[0]+=p[0]>cx?-p[2]*.62:p[2]*.62;return p;};
const mePoint=c=>{const p=spot(c?.p?.x||0,0,.3);p[0]+=(p[0]>cx?-1:1)*W*((c?.pw||.25)+.2);return p;};
const ballPoint=b=>spot(b.x,b.y,hop(b.y));
function place(s,c){
  const n=s.n;
  if(/^(thud|smash|sock|bump|crunch)/.test(n)&&(s.mode==='self'||s.z>-1.6))return mePoint(c);
  if(/^(twack|trumpet|neigh)/.test(n))return farPoint(c);
  if(/^(baa|gear|whistle|crate|poof)/.test(n))return n[0]==='b'?spot(c?.sheep?.x||0,.5,.4):spot(clamp((s.x||0)*.4,-.8,.8),.5,.36);
  if(/^honk/.test(n))return farPoint(c);
  if(s.mode==='self'||s.mode==='bed')return [cx,h*.3,W*.6];
  const d=Math.hypot(s.x,s.z)||1;
  return [clamp(cx+s.x/d*w*.34,w*.12,w*.88),s.z>.2?h*.62:h*.34,W*.5];
}
function listen(c){
  const now=PB.now();voice=null;
  for(const s of PB.srcs){
    if(s.dead||s.startedAt>now)continue;
    const line=PB.lines[s.n];
    if(line&&s.dur>.05){if(!voice||s.startedAt>=voice.s.startedAt)voice={s,who:line[0],id:s.n,text:line[1]};}
    if(seen.has(s))continue;seen.add(s);
    if(line){
      voiced=s.n;
      const side=/_c[gb]$/.exec(s.n);if(side)heard[s.x<0?0:1]=line[1];
      if(/^(col|esc)$/.test(line[0])&&c?.balls?.length&&line[1].length<34)yelps=[{text:line[1],t:0}];
      continue;
    }
    if(s.loop){continue;}
    if(/^b_/.test(s.n)){
      if(c?.balls?.length&&c._ears){
        let best=null,d=9;for(const b of c.balls)if(!!b.fake===(s.n==='b_fake')){const e=Math.abs(c._ears.spot(b.x,b.y).x-s.x);if(e<d){d=e;best=b;}}
        if(best){const p=ballPoint(best);ring(p[0],p[1],p[2]*.09,best.fake?'#fff3e277':best.id===1||best.bonus?'#ffb84a':CREAM,best.vy<0?2.9:2);}
      }else if(c?.duo&&c.calibrating||!c){const x=s.mode==='ear'?(s.earMerger&&s.pan==null?0:0):clamp(s.x||0,-1,1);ring(cx+x*w*.3,h*.5,W*.12,GOLD,4,.8);}
      continue;
    }
    if(/^c_(cheer|laugh|ooh)/.test(s.n))cheer=1;
    if(/^note/.test(s.n)){word('♪',spot(-.8+.4*+s.n[4],1,.7)[0],spot(0,1,.9)[1],W*.13,GOLD);continue;}
    if(s.n==='move'||s.n==='spark'){cue={n:s.n,x:s.x,t:0};continue;}
    const text=SAYS[s.n];
    if(!text)continue;
    const p=place(s,c),big=/^(scream|crash|bell|smash|jtro|coin)/.test(s.n)?1.35:1;
    word(text,p[0],p[1]-p[2]*.25,clamp(W*.13*big*(p[2]<W*.5?.8:1),17,64),/^(coin|till|fury|bell)/.test(s.n)?GOLD:/^(baa|honk|neigh)/.test(s.n)?CREAM:'#ff9a62');
  }
}
const old=Ears.prototype.on;
Ears.prototype.on=function(e,d){
  const out=old.call(this,e,d);
  if(ST.on)try{happened(this.c,e,d);}catch(err){console.error(err);}
  return out;
};
function happened(c,e,d){
  if(e==='hit'){squash=1;const p=spot(c.p.x,0,.25);shake=Math.max(shake,.35);for(let i=0;i<7;i++)bits.push({x:p[0]+(d.off||0)*c.pw*W,y:p[1],vx:(Math.random()-.5)*260+(d.off||0)*190,vy:-120-Math.random()*200,a:0,col:GOLD,t:.6,small:1});}
  if(e==='back')swing=1;
  if(e==='sheep')kick=1;
  if(e==='point'){
    const won=d.who===0;banner={text:won?'POINT!':'MISSED',col:won?GOLD:'#ff7855',t:0};
    if(won){cheer=1;confetti(d.over?120:36,[GOLD,CREAM,RED,'#42b8a8']);}else shake=1;
  }
  if(e==='special')banner={text:{goose:'RELEASE THE GOOSE',nan:'NAN HAS YOUR BACK',tues:'A LONG TUESDAY',trom:'TROMBONE OF POWER'}[d]||'SPECIAL',col:GOLD,t:0};
  if(e==='crate')banner={text:{wide:'WIDER!',slow:'SLOWER!',goose:'GOOSE!',two:'TWO BALLS!',bis:'BISCUITS!',egg:'AN EGG'}[d],col:CREAM,t:.3};
  if(e==='phase'&&d.name)banner={text:d.name.toUpperCase(),col:WOOD,t:-.4};
}
const showGate=AP.showGate;
AP.showGate=x=>{gate=x;return showGate?.(x);};
const talk=who=>voice&&(!who||who===voice.who||who==='off'&&/^n[12]$/.test(voice.who)||who==='cln'&&voice.who==='col')?.35+.65*Math.abs(Math.sin(t*11)*Math.sin(t*4.7+1)):0;

// ------------------------------------------------------------------ what is happening, for somebody new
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
function placard(text,x,y,px,col=GOLD){font(px);const a=g.measureText(text).width+px*1.3;box(x-a/2,y-px*.8,a,px*1.6,px*.35,INK);box(x-a/2+3,y-px*.8+3,a-6,px*1.6-6,px*.3,col);g.fillStyle=INK;g.textAlign='center';g.textBaseline='middle';g.fillText(text,x,y+1);}

// ------------------------------------------------------------------ scenes
const charScale=()=>Math.min(h*.00125,w*.00165);
function crowd(){
  const r=Math.min(w*.05,h*.075),n=h>w?3:5;
  for(const s of [-1,1])for(let i=0;i<n;i++){
    const x=cx+s*(w*.5-i*r*1.25+r*.2),up=Math.abs(Math.sin(t*(6+i%3)+i*2))*cheer*r*.7,y=ny+h*.05+i*h*.022-up;
    oval(x,y+r*1.6,r*1.05,r*1.5,'#1a060d');disc(x,y,r*.72,'#1a060d');
    if(cheer>.2&&i%2)ink('#1a060d',r*.34,`M${x-r*.6} ${y+r}L${x-r*1.1} ${y-r*.9}M${x+r*.6} ${y+r}L${x+r*1.1} ${y-r*.9}`);
  }
}
function reach(x,y,half,col){const a=spot(clamp(x-half,-1.12,1.12),y),b=spot(clamp(x+half,-1.12,1.12),y);g.strokeStyle=col;g.lineCap='round';g.lineWidth=Math.max(3,a[2]*.035);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();}
function gerald(c,s){
  const [,y]=spot(0,1),step=W*near(1)*.135,gx=c?.f?.gap?c.gap.x:9,open=.27;
  for(let x=-1.5;x<=1.5;x+=.135){
    const p=spot(x,1),wave=Math.sin(t*3+x*5)*step*.13,gone=Math.abs(x-gx)<open;
    if(!gone)for(const k of [-.3,.3])ink('#e0912f',Math.max(3,step*.13),`M${p[0]+k*step} ${y-step*1.3}L${p[0]+k*step+Math.sin(t*11+x*9+k)*step*.25} ${y}`);
    oval(p[0],y-step*1.9+wave,step*.72,step*.8,Math.round((x+2)*7.4)%2?'#8c3a2a':'#a84a30');
  }
  if(gx<2){const p=spot(gx,1);faded(.6+.4*Math.sin(t*8),()=>{g.strokeStyle=GOLD;g.lineWidth=4;g.setLineDash([9,8]);box(p[0]-open*p[2],y-step*1.2,open*2*p[2],step*1.2,8);g.stroke();g.setLineDash([]);});}
  at(cx,y-step*2.3,s*1.05,()=>{oval(0,-52,72,64,'#a84a30');ink('#a84a30',9,'M-30 -104Q-50 -150 -78 -152M30 -104Q50 -150 78 -152');disc(-78,-152,9,GOLD);disc(78,-152,9,GOLD);shut(0,-60,13);g.beginPath();g.arc(18,-60,20,0,TAU);g.strokeStyle=GOLD;g.lineWidth=5;g.stroke();ink(GOLD,3,'M36 -50L52 -14');mouth(0,-26,talk('meg'),17);poly(RED,0,8,-24,-6,-24,22);poly(RED,0,8,24,-6,24,22);});
}
function foe(id,c,s){
  const x=c?.q?.x||0,p=spot(x,1),a={talk:talk(id),swing};
  if(!id)return;
  if(id==='meg')return gerald(c,s);
  if(c?.f?.horse){horse(p[0],p[1],s*.95);p[1]-=118*s;}
  if(id==='off'){
    for(const [k,n] of [[-1,'n1'],[1,'n2']])person('off',p[0]+k*88*s,p[1],s*.92,{talk:voice?.who===n?talk(n):0,swing:k>0?swing:0,bat:k>0});
  }else person(id,p[0],p[1],s,a);
  if(c?.goose>0)for(let i=0;i<3;i++)goose(p[0]+Math.sin(t*5+i*2.1)*130*s,p[1]-120*s-Math.cos(t*4+i*2)*70*s,s*.62,.8);
}
function you(c){
  const x=c?.p?.x||0,half=c?.pw||.25,p=spot(x,0),a=Math.max(24,half*2*W),b=Math.min(a*1.05,h*.22)*(1-squash*.12);
  const slip=c?.f?.butter;
  if(slip)for(let i=0;i<4;i++)oval(p[0]-(c.p.v||0)*W*.1*i,p[1]+6,a*.42,h*.012,'#f7dc6a88');
  oval(p[0],p[1]+b*.2,a*.6,h*.014,'#12050a88');
  if(c?.fury>=100){const r=a*.78+Math.sin(t*9)*5;for(let i=0;i<9;i++){const q=i/9*TAU+t*.6;poly(i%2?'#ffcf4a':'#e2402b',p[0]+Math.cos(q-.2)*r*.72,p[1]-b*.2+Math.sin(q-.2)*b*.62,p[0]+Math.cos(q)*r*1.02,p[1]-b*.2+Math.sin(q)*b*.95,p[0]+Math.cos(q+.2)*r*.72,p[1]-b*.2+Math.sin(q+.2)*b*.62);}}
  if(c?.nan>0){at(p[0]+a*.8,p[1]+b*.2,charScale()*.9,()=>human(WHO.nan,{talk:0}));}
  at(p[0],p[1]-b*.36,1,()=>plank(a,b,{talk:talk('pad'),mad:c?.live?1:0,down:h*.2}),clamp((c?.p?.v||0)*.09,-.2,.2));
  if(c?.f?.flip)placard('← RIGHT · LEFT →',p[0],p[1]+b*.34,clamp(W*.06,13,28));
}
function court(c,id,far){
  const s=charScale(),f=c?.f||{},live=c?.live;
  if(f.butter)for(let i=0;i<6;i++){const p=spot(Math.sin(i*2.7)*.8,(i+.5)/6.5);oval(p[0],p[1],p[2]*.2,p[2]*.035,'#f7dc6a55');}
  foe(far,c,s);
  if(c&&far&&!c.wallMode&&far!=='meg')reach(c.q.x,1,Math.min(c.qw,1.12),'#fff3e2cc');
  if(c?.wallMode)bricks(c);
  if(f.gear){const p=spot(1.3,.5),q=spot(-1.3,.5),up=c.balls?.some(b=>b.geared>1)?9:3;cog(p[0],p[1]-p[2]*.1,p[2]*.17,t*up*.4,'#b8aea4');cog(q[0],q[1]-q[2]*.1,q[2]*.17,-t*up*.4,'#8a817a');faded(.5,()=>{g.strokeStyle='#b8aea4';g.lineWidth=3;g.setLineDash([5,9]);g.beginPath();g.moveTo(q[0],q[1]);g.lineTo(p[0],p[1]);g.stroke();g.setLineDash([]);});}
  if(f.sheep){const p=spot(c.sheep.x,.5);sheep(p[0],p[1]+p[2]*.03,p[2]*.0036,1,kick>.2);}
  if(c?.crate&&live){const p=spot(c.crate.x,.5,.05);at(p[0],p[1]+Math.sin(t*4)*4,p[2]*.0032,()=>{box(-40,-70,80,70,6,'#a35f27');box(-34,-64,68,58,4,WOOD);letters('?',0,-34,46,RED,0,null);});}
  // Where the real ball will land, and which part of you it will hit.
  const incoming=live?c.balls.filter(b=>!b.fake&&b.vy<0&&!(b.wait>0)):[];
  const first=incoming.map(b=>({b,i:c.aimInfo(b)})).sort((a,b)=>a.i.time-b.i.time)[0];
  if(first&&first.i.accurate){
    const quiet=first.b.mute&&first.b.y<.7&&first.b.y>.28,p=spot(first.i.x,0),ok=Math.abs(first.i.x-c.p.x)<c.pw,r=W*(.05+.12*clamp(first.i.time/2,0,1));
    if(!quiet){g.lineWidth=4;g.strokeStyle=ok?GOLD:CREAM;g.beginPath();g.ellipse(p[0],p[1],r,r*.32,0,0,TAU);g.stroke();oval(p[0],p[1],W*.03,W*.011,ok?GOLD:CREAM);}
  }
  // Far balls first, and a near one in front of you once it is there.
  const drawBall=b=>{
    const p=ballPoint(b),r=p[2]*.085*(b.bonus?.85:1),quiet=b.mute&&b.y<.7&&b.y>.28,ground=spot(b.x,b.y);
    if(b.wait>0)return;
    oval(ground[0],ground[1],r*.9,r*.24,'#12050a77');
    const fast=Math.abs(b.vy)>c.base*1.3;
    if(!quiet&&!b.fake)for(let i=5;i>0;i--){const y=b.y-b.vy*i*.035;if(y<0||y>1)continue;const q=ballPoint({x:b.x-b.vx*i*.035,y});if(Math.abs(b.x-b.vx*i*.035)>1)continue;disc(q[0],q[1],r*(1-i*.13),fast?(i%2?'#e2402b66':'#ffcf4a66'):'#fff3e21f');}
    ball(p[0],p[1],r,{hollow:b.fake,quiet,second:b.id===1||b.bonus,emp:far==='cln',look:Math.sign(b.vx),talk:b.vy<0?.45+.5*(1-b.y):.25,turn:f.drunk?Math.sin(t*6)*.5:0});
    if(f.drunk)for(let i=0;i<3;i++){const a=t*4+i*2.1;disc(p[0]+Math.cos(a)*r*1.3,p[1]-r*1.2+Math.sin(a)*r*.3,r*.12,GOLD);}
    if(!b.fake&&yelps[0]&&!b.said){const y=yelps[0];bubble(y.text,p[0]+r*2,p[1]-r*2.2,Math.min(260,w*.5),clamp(W*.05,13,22),{tx:p[0],ty:p[1]-r});}
  };
  const ordered=live?[...c.balls].sort((a,b)=>b.y-a.y):[];
  for(const b of ordered)if(b.y>.06)drawBall(b);
  you(c);
  for(const b of ordered)if(b.y<=.06)drawBall(b);
  if(c?.freeze>0&&live)for(const b of c.balls)if(b.plan?.frisk&&Math.abs(b.y-.5)<.08){const p=ballPoint(b);for(const k of [-1,1]){ink('#22304a',p[2]*.07,`M${p[0]+k*p[2]*.6} ${p[1]+p[2]*.1}L${p[0]+k*p[2]*(.15+.03*Math.sin(t*14*k))} ${p[1]}`);disc(p[0]+k*p[2]*(.15+.03*Math.sin(t*14*k)),p[1],p[2]*.045,'#f3c9a6');}placard('STAND STILL PLEASE',p[0],p[1]-p[2]*.38,clamp(W*.06,14,28),'#7fa8dc');}
  if(live&&c.balls.some(b=>b.mute&&b.y<.7&&b.y>.28)){g.fillStyle='#170a1f77';g.fillRect(0,0,w,h);letters('shhh',cx,hy-h*.02,clamp(W*.14,24,60),CREAM,-.06);}
  if(f.lie&&voice?.who==='mum'&&live){const m=/left/i.test(voice.text)?-1:/right/i.test(voice.text)?1:0;if(m){const p=spot(0,.3,.3);letters(m<0?'← LEFT, DEAR':'RIGHT, DEAR →',p[0]+m*W*.3,p[1],clamp(W*.09,18,44),'#ffb3cc',m*.05);}}
  if(c?.tues>0){g.fillStyle='#5a7fd033';g.fillRect(0,0,w,h);letters('TUESDAY',cx,h*.3,clamp(W*.12,22,56),'#b9ccff',Math.sin(t)*.05);}
  if(f.fast)for(let i=0;i<8;i++){const y=(i*97+t*900)%h;poly('#fff3e222',i%2?0:w,y,i%2?w*.12:w*.88,y+4,i%2?0:w,y+8);}
}
function bricks(c){
  const [,y]=spot(0,1),step=.4*W*near(1),b=step*.72,who=/^wl(\d)/.exec(voice?.id||''),said=/^wo/.test(voice?.id||'')?{wo1:0,wo8:1,wo3:2,wo5:3,wo6:4}[voice.id]:-1;
  for(let i=0;i<5;i++)for(let k=0;k<c.br[i];k++){
    const x=spot(-.8+i*.4,1)[0],me=who&&+who[1]-1===i||said===i;
    brick(x,y-b*.55-k*(b+3)-(me?Math.abs(Math.sin(t*10))*5:0),step-4,b,me&&k===c.br[i]-1?talk():0,i+k*2,me);
  }
}
function vent(c){
  const mx=cx-(c.x||0)*w*.09,my=h*.46,sq=Math.min(w*.62,h*.86);
  g.fillStyle='#0a1216';g.fillRect(0,0,w,h);
  const flow=(t*1.4)%1;
  for(let i=0;i<12;i++){
    const z=(i+1-flow)*.62,s=1/z,a=sq*1.12*s,b=sq*.62*s,x=cx+(mx-cx)*(1-s*.4);
    g.beginPath();g.roundRect(x-a,my-b,a*2,b*2,a*.12);
    g.fillStyle=(i+Math.floor(t*1.4))%2?'#2f4652':'#3f5a68';g.fill();
    g.strokeStyle='#8fb0bf';g.lineWidth=Math.max(1,a*.012);g.stroke();
    for(const k of [-1,1])for(const v of [-.8,0,.8])disc(x+k*a*.96,my+v*b,a*.012,'#8fb0bf');
    if(i===11){box(x-a*.8,my-b*.8,a*1.6,b*1.6,a*.1,'#0a1216');}
  }
  const G=gate;
  if(G&&c.live){
    const z=.62+(1-G.progress)*5,s=.62/z*1.55,py=my+sq*.1*s;
    for(const lane of [-1,0,1]){const p=cx+(lane*.84-c.x)*sq*.95*s;if(!G.lanes.includes(lane))faded(.22+.4*G.progress,()=>{g.strokeStyle=GOLD;g.lineWidth=4;g.setLineDash([8,9]);g.beginPath();g.ellipse(p,py,sq*.32*s,sq*.36*s,0,0,TAU);g.stroke();g.setLineDash([]);});}
    for(const lane of G.lanes){const p=cx+(lane*.84-c.x)*sq*.95*s;for(let k=0;k<3;k++){const q=(t*1.6+k/3)%1;g.strokeStyle='#ff9a62';g.globalAlpha=(1-q)*.45;g.lineWidth=3;g.beginPath();g.arc(p,py,sq*s*(.42+q*.3),0,TAU);g.stroke();g.globalAlpha=1;}at(p,py,1,()=>plank(sq*.74*s,sq*.78*s,{mad:1,talk:.5,down:sq*.5*s,col:lane<0?['#e2402b','#9c1f1a']:lane>0?['#ffcf4a','#d08a20']:['#f7c373','#dd8f3f']}),Math.sin(t*6+lane)*.06);}
  }
  const y=h*.63+Math.sin(t*5)*6;
  for(let i=0;i<5;i++)poly('#fff3e226',cx+(i-2)*34,y+30,cx+(i-2)*34+6,y+30,cx+(i-2)*52,h);
  ball(cx+(c.dir||0)*14,y,Math.min(w,h)*.085,{talk:Math.max(.6,talk('col')),turn:(c.dir||0)*.25,look:c.dir||0});
  g.lineWidth=1;
}
function duo(c){
  scenery('sla',{court:false});g.fillStyle='#12050ab0';g.fillRect(0,0,w,h);
  // Player one is at the top and hears the left ear. Player two is at the bottom.
  const tall=h>w,L=tall?h*.32:w*.36,A=tall?w*.36:Math.min(h*.24,w*.3),my=h*(tall?.48:.44);
  const p=(x,y)=>tall?[cx-x*A,my+(y-.5)*L*1.5]:[cx+(y-.5)*L*2,my+x*A];
  const a=p(-1.12,-.04),b=p(1.12,1.04);
  box(Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),14,'#23516e');g.strokeStyle='#ffd9b8';g.lineWidth=4;g.stroke();
  const m=p(-1.12,.5),n=p(1.12,.5);g.setLineDash([12,12]);g.beginPath();g.moveTo(m[0],m[1]);g.lineTo(n[0],n[1]);g.stroke();g.setLineDash([]);
  const aim=c.incoming?.();
  for(let i=0;i<2;i++){
    const x=i?-c.p[i].x:c.p[i].x,q=p(x,i),wide=c.w*2*A,turn=tall?(i?0:Math.PI):(i?-Math.PI/2:Math.PI/2);
    at(q[0],q[1],1,()=>{box(-wide/2,-9,wide,18,9,i?WOOD:'#a98ad0');at(0,wide*.42,1,()=>plank(wide*.62,wide*.6,{down:wide*.2,col:i?['#f7c373','#dd8f3f']:['#c9b0ea','#8a68b4'],mad:1}));},turn);
    const e=p(tall?.62:0,i?.93:.07);letters(i?'RIGHT EAR':'LEFT EAR',tall?e[0]:e[0]+(i?-1:1)*A*.42,e[1]+(tall?0:-A*.86),clamp(A*.13,14,28),i?WOOD:'#c9b0ea');
  }
  if(aim){const q=p(aim.player?-aim.x:aim.x,aim.player);g.strokeStyle=aim.aligned?GOLD:CREAM;g.lineWidth=4;g.beginPath();g.arc(q[0],q[1],A*(.08+.13*clamp(aim.seconds/2,0,1)),0,TAU);g.stroke();}
  if(c.live&&c.b){const q=p(c.b.x,c.b.y);ball(q[0],q[1],A*.12,{look:Math.sign(c.b.vx)});if(c.n!==duo.n){duo.n=c.n;if(c.n)word(['THOK','THOCK','THUNK'][c.n%3],q[0],q[1]-A*.3,A*.2);}}
}
// Menus, the shop, and everybody who talks between matches.
const ICON=id=>{
  if(!id)return ()=>pair();
  const f=/^n_(\w+)/.exec(id);if(f)return s=>f[1]==='meg'?at(0,60*s,1,()=>gerald(null,s)):f[1]==='off'?(person('off',-80*s,0,s*.9,{bat:false}),person('off',80*s,0,s*.9)):person(f[1]==='cln'?'col':f[1],0,0,s);
  if(/^z_/.test(id))return s=>at(0,0,s,()=>{ink(GOLD,16,'M-64 -210Q-120 -200 -96 -146Q-80 -120 -50 -118M64 -210Q120 -200 96 -146Q80 -120 50 -118');fill(GOLD,'M-70 -230H70Q70 -110 14 -96V-50H48V-24H-48V-50H-14V-96Q-70 -110 -70 -230Z');box(-64,-24,128,24,5,INK);shut(0,-180,12);mouth(0,-150,talk(),14);});
  if(/wall/.test(id))return s=>at(0,0,s,()=>{for(let r=0;r<3;r++)for(let i=0;i<3-(r%2);i++)brick((i-1+(r%2)*.5)*132,-38-r*78,126,72,r===1?talk():0,i+r);});
  if(/ball/.test(id)&&id!=='m_ball_')return s=>ball(0,-120*s,100*s,{talk:.5+talk()*.5});
  if(/two|duo|cal/.test(id))return s=>{at(-95*s,-140*s,1,()=>plank(150*s,170*s,{down:70*s,col:['#c9b0ea','#8a68b4']}),-.12);at(95*s,-140*s,1,()=>plank(150*s,170*s,{down:70*s,talk:talk()}),.12);};
  if(/shop|^sh|^su/.test(id))return s=>person('nan',0,0,s*1.05,{talk:talk('nan'),bat:false});
  if(/cab/.test(id))return ICON('z_');
  if(/school|practice|advanced|^t\d/.test(id))return s=>person('coa',0,0,s,{talk:talk('coa')});
  if(/tour|cont/.test(id))return s=>person('emp',0,0,s,{talk:talk('emp')});
  if(/end/.test(id))return s=>person('baz',0,0,s,{});
  if(/quick/.test(id))return s=>person('far',0,0,s,{});
  if(/house|^h\d|^h_/.test(id))return s=>{const y=-10*s,k=id.slice(2);if(k==='goose')goose(0,-40*s,s*1.2,.6);else if(k==='flip')at(0,-140*s,1,()=>plank(170*s,190*s,{down:70*s}),Math.PI);else if(k==='tiny')at(0,-90*s,1,()=>plank(70*s,80*s,{down:30*s}));else if(k==='two'){ball(-70*s,-120*s,60*s,{});ball(70*s,-120*s,60*s,{second:1});}else if(k==='col')ball(0,-120*s,95*s,{talk:1});else sheep(0,y,s*1.7,1,true);};
  if(/^s_/.test(id))return s=>{cog(-40*s,-120*s,80*s,t*.5,'#b8aea4');cog(76*s,-60*s,50*s,-t*.8,WOOD);};
  if(/radio/.test(id))return s=>at(0,0,s,()=>radio(talk()));
  return ()=>pair();
};
function pair(){const s=charScale()*1.1;at(-110*s,-130*s,1,()=>plank(180*s,220*s,{down:80*s,talk:talk()}),-.18);ball(120*s,-190*s+Math.sin(t*3)*12*s,62*s,{talk:.7});}
function parlour(id,m){
  const y=h*(h>w?.60:.70),s=charScale()*(h>w?1.45:1.7),who=voice?.who,menuing=m==='menu'||m==='shop';
  scenery(id,{court:false});
  let subject=null;
  if(id==='shop'){
    person('nan',cx+(menuing?-150*s:0),y,s,{talk:talk('nan'),bat:false});
    if(menuing)at(cx+120*s,y,1,()=>goods(voiced,s));
    return;
  }
  if(!menuing&&who&&who!=='men'&&(WHO[ALIAS[who]||who]||/^(col|esc|gar|rad|pad|meg)$/.test(who))){
    if(who==='meg')at(0,0,1,()=>gerald(null,s));
    else if(who!=='pad'&&who!=='ann'&&who!=='cli'&&who!=='rad'){person(who,cx+90*s,y,s,{talk:talk(who),bat:!/^(nan|pam)$/.test(who)});at(cx-120*s,y-80*s,1,()=>plank(120*s,140*s,{down:60*s}),-.08);}
    else person(who,cx,y,s,{talk:talk(who),bat:false});
    return;
  }
  subject=ICON(menuing||m==='skip'?voiced:null);
  at(cx,y,1,()=>subject(s));
}
const GOODS={sh_w:'WOOD FILLER',sh_g:'GOOSE FAT',sh_s:'A BRICK',sh_e:'EAR TRUMPET',sh_f:'FURY',su_n:'NAN',su_t:'TUESDAY',su_b:'TROMBONE',su_g:'GOOSE'};
let shelf='';
function goods(id,s){
  if(GOODS[id])shelf=id;const k=shelf;if(!k)return;
  box(-95*s,-30*s,190*s,30*s,5,'#8a5a2a');
  if(k==='su_g')goose(0,-110*s,s*.8,.4);else if(k==='su_n')person('nan',0,-30*s,s*.5,{bat:false});
  else if(k==='su_t'){box(-60*s,-160*s,120*s,130*s,8,CREAM);box(-60*s,-160*s,120*s,34*s,6,RED);letters('TUE',0,-78*s,42*s,INK,0,null);}
  else if(k==='su_b')at(0,-90*s,s,()=>{ink(GOLD,11,'M-90 0H60Q80 0 80 20Q80 40 60 40H-60');fill(GOLD,'M60 -14L110 -44V44L60 14Z');});
  else if(k==='sh_e')at(0,-90*s,s,()=>{ink(GOLD,12,'M-70 40Q-20 40 0 0');fill(GOLD,'M-10 10L50 -70L90 -20L14 26Z');});
  else at(0,-30*s,s,()=>{box(-44,-100,88,100,12,k==='sh_f'?RED:k==='sh_g'?CREAM:WOOD);box(-50,-118,100,24,6,INK);shut(0,-62,11);mouth(0,-34,0,12);});
  placard(GOODS[k],0,-215*s,24*s);
}
function insults(s){
  const wide=Math.min(w*.44,420),px=clamp(w*.022,14,23),y=h*(h>w?.52:.57);
  for(const i of [0,1])if(heard[i])bubble(heard[i],cx+(i?1:-1)*wide*.56,y,wide,px,{tx:cx+(i?40:-40),ty:ny,title:i?'RIGHT →':'← LEFT',col:voice&&/_c[gb]$/.test(voice.id)&&(voice.s.x<0?0:1)===i?GOLD:CREAM});
  else letters(i?'RIGHT →':'← LEFT',cx+(i?1:-1)*wide*.56,y,px*1.3,'#fff3e277');
}

ST.resize=()=>{measure();painted='';};
ST.playing=()=>!AP.paused;
ST.changed=()=>{words=[];rings=[];bits=[];if(!captions())$('cap').textContent='';};
ST.draw=dt=>{
  t=ST.t;
  const c=C,m=$('pad').dataset.m,bedId=bed&&!bed.dead?bed.n.slice(2):'';
  listen(c);
  for(const k of [()=>swing=Math.max(0,swing-dt*3.5),()=>squash=Math.max(0,squash-dt*6),()=>kick=Math.max(0,kick-dt*2),()=>shake=Math.max(0,shake-dt*3.5),()=>cheer=Math.max(0,cheer-dt*.45)])k();
  if(m!=='pick')heard={};
  g.save();
  if(shake&&!ST.still)g.translate(Math.sin(t*61)*shake*W*.014,Math.cos(t*53)*shake*W*.014);
  let note='';
  if(c?.duo){duo(c);note=c.calibrating?'One pair of headphones between two people. A low beep means left, two high beeps mean right.':'Two players share one pair of headphones, one ear each.';}
  else if(c&&'bumps' in c){vent(c);note='Now the player is the ball. Paddles hum from the left, the middle or the right. Fly through the gap.';}
  else if(c?.balls||c?.q){
    const solo=c.label==='Colin and the paddle',id=c.foeId||bedId||'sch';
    scenery(PLACE[id]?id:'menu');
    const far=c.link?'pal':solo||c.wallMode?null:id==='sch'?'coa':id==='end'?'baz':WHO[id]||id==='meg'||id==='cln'?id:'coa';
    crowd();court(c,id,far);note=solo?'One last game with Colin. No score.':explain(c,id);
    if(id==='sch')note=c.showGuard?'Listen for the coach’s last footstep, then hit the ball to the side they left open.':'Paddle School. '+note;
  }else if(PLACE[bedId]&&!['shop','menu','vent'].includes(bedId)&&(WHO[bedId]||/^(meg|cln|sch|end|wal)$/.test(bedId))&&(m==='pick'||voice&&m==='skip'&&(voice.who===bedId||/^(pad|ann|cli|n1|n2|coa|gar|baz)$/.test(voice.who)||bedId==='cln'))){
    scenery(bedId);crowd();
    const far={sch:'coa',end:'baz',wal:null}[bedId];
    if(bedId==='wal')bricks({br:[3,3,3,3,3]});
    foe(far===undefined?bedId:far,null,charScale());you(null);
    if(voice&&/^(ann|cli)$/.test(voice.who))person(voice.who,h>w?w*.2:w*.16,ny,charScale(),{talk:talk(voice.who),bat:false});
    if(m==='pick'){insults();note='Pick the better insult. A good one puts the opponent off their game.';}
  }else{
    parlour(PLACE[bedId]?bedId:'menu',m);
    note=bedId==='shop'?'Nan’s shop. Biscuits buy upgrades.':m==='menu'?'Every menu in this game is spoken.':'';
  }
  for(const r of rings)r.t+=dt/r.time;rings=rings.filter(r=>r.t<1);
  for(const r of rings){g.globalAlpha=(1-r.t)*.8;g.strokeStyle=r.col;g.lineWidth=Math.max(1.5,r.r*.16*(1-r.t));g.beginPath();g.arc(r.x,r.y,r.r*(1+(r.to-1)*Math.sqrt(r.t)),0,TAU);g.stroke();}
  g.globalAlpha=1;
  for(const b of bits){b.t+=dt*(b.small?2:.3);b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=(b.small?700:0)*dt;b.a+=dt*5;g.save();g.translate(b.x,b.y);g.rotate(b.a);const q=b.small?5:9;g.fillStyle=b.col;g.fillRect(-q/2,-q/2*Math.abs(Math.cos(b.a)),q,q*Math.abs(Math.cos(b.a))+1);g.restore();}
  bits=bits.filter(b=>b.t<1.5&&b.y<h+20);
  for(const o of words){o.t+=dt*1.25;const pop=o.t<.12?.5+o.t*5:1.1-Math.min(.1,(o.t-.12)*.6);faded(o.t>.7?(1-o.t)/.3:1,()=>letters(o.text,clamp(o.x,o.size*o.text.length*.36+6,w-o.size*o.text.length*.36-6),Math.max(h*.2,o.y-o.t*W*.16),o.size*pop,o.col,o.turn));}
  words=words.filter(o=>o.t<1);
  for(const y of yelps)y.t+=dt;yelps=yelps.filter(y=>y.t<.9);
  g.restore();
  if(banner){banner.t+=dt*.75;if(banner.t>=1)banner=null;else if(banner.t>0){const k=banner.t<.15?banner.t/.15:1,size=Math.min(w/(banner.text.length*.72),h*.105);faded(banner.t>.75?(1-banner.t)*4:1,()=>letters(banner.text,cx,h*(h>w?.34:.30),size*(.6+.4*k),banner.col,-.04));}}
  ST.note(note);
};
// Watchers cannot hear who is speaking in stereo, so the words are always shown.
const showWords=captions;captions=()=>ST.on||showWords();AP.captions=captions;
ST.start();
}
