/* Audio Pong 2 by touch. There is no button to find: the left half of the screen
   slides left and the right half slides right, wherever the finger lands.
   Every other screen uses the same few gestures, and each is explained aloud once.
   The buttons stay on the page for screen readers, switches and a mouse. */
'use strict';
{
const game=$('game'),home=$('home'),online=$('online');
const enabled=k=>!$('k'+k).disabled;
const name=k=>$('k'+k).firstChild.textContent;
const COURT=/^(game|wall|ball)$/;
let screen='none',assisted=false,latched=null,lesson=null,lastSkip=0;
let taught=new Set();
try{taught=new Set(JSON.parse(localStorage.getItem('eyesfree.taught')||'[]'));}catch{}
const gestures=()=>!EF.buttons&&!assisted;
const active=()=>!game.hidden&&!AP.paused;

// ------------------------------------------------------------------ which gestures belong to this screen
const shared=" When a voice mentions the middle button, that is a double tap. When it says up, flick up.";
const SAY={
  court:'Hold the left half of the screen to slide left. Hold the right half to slide right. Lift your finger to stop. You can change sides without lifting.',
  bounce:'Tap anywhere to bounce.',
  menu:'Flick left or right to browse. Double tap to choose. Flick up to go back. Flick down to hear it again.'+shared,
  pick:'Tap the left half of the screen for left. Tap the right half for right. Flick down to hear it again.',
  next:'Tap the left, the middle or the right of the screen. Flick down to hear it again.',
  talk:'Flick left to insult them. Flick right to boast. Tap when you are ready.',
  duo:'Put the phone flat between you, with one short end pointing at each player. Each of you has the half nearest to you. Hold the left or right of it to slide.'
};
/* The announcer who reads the menus has recorded all of these, in voices/readerlines.py.
   A changed sentence is spoken by the device until it is recorded. */
const UP={Special:'Flick up to use your special.',Back:'Flick up to go back.','Who is left?':'Flick up to hear who is left.'};
const upwards=()=>enabled('U')&&screen==='court'?UP[name('U')]||'Flick up for '+name('U').toLowerCase()+'.':'';
function kind(){
  if(!$('duo').hidden)return 'duo';
  const m=$('pad').dataset.m;
  if(COURT.test(m)){
    if(enabled('L')||enabled('R'))return 'court';
    return enabled('A')?'bounce':'skip';
  }
  if(m==='shop')return 'menu';
  if(m==='pick'&&enabled('A')&&!/repeat/i.test(name('A')))return 'next';
  return m||'skip';
}
const words=()=>screen==='court'?[SAY.court,upwards(),'Flick down for the score. Tap with two fingers to pause.'].filter(Boolean).join(' '):SAY[screen]||'';

// ------------------------------------------------------------------ lessons
// The game waits while a control is explained. An online match cannot wait.
const remember=()=>{try{localStorage.setItem('eyesfree.taught',JSON.stringify([...taught]));}catch{}};
let asked=0;
const playingOnline=()=>typeof net!=='undefined'&&!!net;
async function teach(){
  // Flicking up means something different on some courts, so that part is learned separately.
  const up=upwards(),ids=[screen,...(up?['up '+name('U')]:[])],text=taught.has(screen)?(taught.has(ids[1])?'':up):words();
  if(!text||lesson||!active()||PB.isFrozen())return;
  if(!EF.touched||!EF.spoken||!gestures())return;
  if(playingOnline()){
    // The other player will not wait, so everything is explained while both are chatting.
    if(screen!=='talk')return;
    const first=taught.has('court')?'':' In the match: '+SAY.court+' '+UP.Special;
    for(const id of ['talk','court','up Special'])taught.add(id);
    remember();EF.say(text+first);
    return;
  }
  // The voice is ready before the game is held, so holding it is never silent.
  const turn=++asked,now=screen;
  if(EF.deviceSilent&&!EF.recorded(text))return;
  await EF.ready(text);
  if(turn!==asked||lesson||!active()||screen!==now||PB.isFrozen()||document.hidden)return;
  const mine=lesson={ids};
  EF.dropFingers();PB.freezeGame();
  $('touchSay').textContent=text;
  await EF.say(text);
  if(EF.unheard)mine.ids=[];
  if(lesson===mine)await endLesson();
}
async function endLesson(){
  const mine=lesson;if(!mine||mine.ending)return;
  mine.ending=true;EF.hush();
  mine.ids.forEach(id=>taught.add(id));
  remember();
  try{await PB.resumeAudio(2100);}catch{}
  if(lesson!==mine)return;
  lesson=null;EF.dropFingers();
  if(active()&&!document.hidden){PB.thawGame();if(screen==='court')EF.pickUpFingers(true);}
}
function refresh(){
  screen=kind();
  game.dataset.touch=!gestures()?'buttons':screen;
  $('touchSay').textContent=words().replace(shared,'');
}
AP.onMode=()=>{
  // A thumb already holding a side keeps holding it from one serve to the next.
  if(kind()==='court'&&screen==='court'){refresh();teach();return;}
  EF.dropFingers();unlatch();refresh();
  if(screen!=='skip')teach();
  if(screen==='court'&&!lesson)EF.pickUpFingers();
};
// The first menu has a recorded lesson about buttons. By touch, ours replaces it.
AP.teachesMenus=()=>EF.touched&&EF.spoken&&gestures()&&!playingOnline();

// ------------------------------------------------------------------ the whole screen as one control
const hand=(k,on,id,player)=>AP.hand(id,k,on,player);
function act(k){
  if(!enabled(k)&&!(k==='U'&&screen==='skip'))return;
  const id=Symbol(k);
  hand(k,true,id);hand(k,false,id);
}
const again=()=>AP.repeat();
const none=()=>{};
const middle=()=>{const r=$('board').getBoundingClientRect();return r.y+r.height/2;};
const slide=(i,on,id)=>hand(i?'R':'L',on,id+':'+i);
const CONTROLS={
  court:{id:'court',zones:2,slides:true,press:none,zone:slide,
    quick(w){if(w==='up')act('U');else if(w==='down')AP.tellScore();else act('A');}},
  bounce:{id:'bounce',zones:1,press:none,zone(i,on,id){hand('A',on,id);}},
  skip:{id:'skip',press:none,
    // A double tap is one answer, not permission to skip the next line too.
    tap(){const t=performance.now();if(t-lastSkip>380)act('A');lastSkip=t;},
    flick(d){if(d==='up')act('U');else if(d==='down')again();}},
  menu:{id:'menu',press:none,tap(){again();},double(){act('A');},
    flick(d){if(d==='down')again();else act({left:'L',right:'R',up:'U'}[d]);}},
  pick:{id:'pick',zones:2,late:true,press:none,tap(p){act('LR'[p.zone]);},
    flick(d){if(d==='down')again();else if(d==='up')act('U');}},
  next:{id:'next',zones:3,late:true,press:none,tap(p){act('LAR'[p.zone]);},
    flick(d){if(d==='down')again();else if(d==='up')act('U');}},
  talk:{id:'talk',press:none,tap(){act('A');},flick(d){if(d==='left')act('L');else if(d==='right')act('R');}},
  // Two people, one phone. The far half is upside down, so its left is our right.
  duo:{id:'duo',zones:4,slides:true,press:none,
    zoneAt(x,y){const far=y<middle(),right=x>=innerWidth/2;return far?(right?0:1):(right?3:2);},
    zone(i,on,id){hand(i%2?1:-1,on,id+':'+i,i>>1);},
    // Two fingers only pause when one player used both.
    together:(a,b)=>(a.sy<middle())===(b.y<middle())}
};

// ------------------------------------------------------------------ the voice while you play
// From Play until the title page, the menu announcer reads the controls and the pause page.
// Any other line of the game can be read back whole, by whoever first said it.
const loudness=()=>{const m=PB.getMix();return Math.min(1,.8*(m.master??1)*(m.speech??1));};
EF.voices={
  on:()=>!game.hidden&&loudness()>0,
  lines(){
    const packed=new Set(Object.values(PB.index).flatMap(p=>Object.keys(p)));
    return Object.entries(PB.lines).filter(([id])=>packed.has(PB.cuts?.[id]?.from||id))
      .map(([id,[who,text]])=>[id,text,who==='men'||/^sc\d\d$/.test(id)])
      .sort((a,b)=>b[0].startsWith('rd_')-a[0].startsWith('rd_')||b[2]-a[2]);
  },
  load:id=>PB.voiceClip(id),level:loudness,
  ctx:()=>PB.ctx,out:()=>PB.end,frozen:()=>PB.isFrozen()
};
let ticked=0;
function centre(){
  // A soft low knock under your feet as you cross the middle of the court.
  const mix=PB.getMix(),v=.05*(mix.master??1)*(mix.effects??1),c=PB.ctx;
  if(!v||!c||c.state!=='running')return;
  const t=c.currentTime,o=c.createOscillator(),g=c.createGain();
  o.type='triangle';o.frequency.setValueAtTime(330,t);o.frequency.exponentialRampToValueAtTime(190,t+.045);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+.06);
  o.connect(g).connect(c.destination);o.start(t);o.stop(t+.07);
}
let was=null,court=null;
function watch(){
  const c=AP.C,x=c?.p?.x;
  if(c!==court||typeof x!=='number'){court=c;was=typeof x==='number'?x:null;}
  else if(was!==x){
    if(was!==null&&(was<0)!==(x<0)&&Math.abs(x-was)<.4&&c.live&&!AP.paused&&!PB.isFrozen()&&performance.now()-ticked>120){ticked=performance.now();centre();}
    was=x;
  }
  requestAnimationFrame(watch);
}
requestAnimationFrame(watch);

EF.surface(game,{
  handler(e){
    if(!active()||!gestures()||e.target.closest('#menu'))return null;
    if(lesson)return {id:'lesson',press:none,tap(){endLesson();}};
    const h=CONTROLS[screen]||CONTROLS.skip,top=e.target.closest('#top button');
    if(!top)return h;
    // Repeat, Score and Pause can still be tapped by anyone who sees them.
    // Holding a finger there still plays.
    return {...h,id:'top',wait:190,double:undefined,quick:undefined,tap(){if(!top.disabled)top.click();}};
  },
  both(what){
    if(what==='tap')AP.pause();
    else if(what==='down')again();
  },
  // A screen reader pressed a button, so buttons it is.
  button(b){
    if(!assisted){assisted=true;refresh();}
    if(!AP.assist(b))b.click();
  }
});

// ------------------------------------------------------------------ screen readers and switches
// They can press a button but not hold it. In play, one press starts the slide
// and the next press stops it.
function unlatch(){
  if(!latched)return;
  const l=latched;latched=null;
  hand(l.k,false,l.id,l.player);
  l.b.setAttribute('aria-pressed','false');
}
AP.unlatch=unlatch;
AP.assist=b=>{
  const player=b.dataset.p===undefined?undefined:+b.dataset.p;
  const k=player===undefined?b.id?.slice(1):+b.dataset.k;
  if(!active()||!(k==='L'||k==='R'||player!==undefined&&b.dataset.k!=='A'))return false;
  if(!['court','duo'].includes(kind())||AP.C?.calibrating)return false;
  const same=latched?.b===b;
  unlatch();
  if(!same){
    latched={b,k,player,id:Symbol('latch')};
    hand(k,true,latched.id,player);
    b.setAttribute('aria-pressed','true');
  }
  return true;
};

// ------------------------------------------------------------------ title, online page and pause as spoken menus
function pausedTitle(){
  const plain='Paused. '+$('pausedScore').textContent.replace(/·/g,',').replace(/–/g,'to')+'.';
  if(!EF.voices.on())return plain;
  const [who]=$('pausedScore').textContent.split('·'),name=who.trim()+'.';
  const ids=[AP.scoreLine()].flat().filter(Boolean);
  return ['Paused.',EF.recorded(name)?name:'',...ids.map(id=>PB.lines[id][1])].filter(Boolean).join(' ');
}
EF.pages({
  root:()=>game.hidden&&!home.hidden?(online.hidden?home:online):AP.paused&&!$('menu').hidden?$('menu'):null,
  title:r=>r===home?'Pitch Black. Audio Pong 2.':
    r===online?'Play a friend online. '+$('osay').textContent:
    r.id==='menu'?pausedTitle()+($('stall').hidden?'':' '+$('stall').textContent):
    (r.querySelector('h2')?.textContent||'')+'. '+[...r.querySelectorAll('p')].map(p=>p.textContent).join(' '),
  // Small print has no recording. It can be read from the title page.
  skip:(el,depth)=>$('menu').contains(el)?[...el.querySelectorAll('p')]:depth?[]:el===home?[...online.querySelectorAll('button,input,select')]:[],
  // What each stop on the pause page is called there.
  spoken(el){
    if(el.matches('details'))return 'Sound and accessibility settings';
    const n=this.name(el);if(!n)return '';
    if(el.matches('input[type=checkbox]'))return n+', '+(el.checked?'on':'off');
    if(el.matches('select'))return n+', '+(this.option(el)||el.selectedOptions[0]?.textContent);
    return el.matches('input[type=range]')?n+', '+EF.outOfTen(el):n;
  },
  name(el){
    const d=el.dataset,has=k=>k in d;
    return ({master:'Master volume',speech:'Voices',music:'Music',environment:'Crowd and surroundings',effects:'Game sounds',echo:'Echo'})[d.mix]
      ||({spoken:'Speak menus and explain new controls',buttons:'On-screen buttons instead of gestures'})[d.eyes]
      ||(has('streamer')?'Streamer mode. Light on the screen, for people watching.':has('assist')?'Aim assistance':has('profile')?'Headphone sound':has('timing')?'Headphone delay':
        has('captions')?'Captions':has('cueText')?'Show the ball sounds as text':has('vibrate')?'Vibrate for hits and points':has('keepScreen')?'Keep the screen awake':'');
  },
  option(el){
    const v=el.value;
    if('timing' in el.dataset)return ({auto:'Automatic',0:'Off',60:'Sixty milliseconds',120:'One hundred and twenty milliseconds',180:'One hundred and eighty milliseconds',240:'Two hundred and forty milliseconds'})[v];
    if('profile' in el.dataset)return ['The browser’s own','Measured, one','Measured, two'][el.selectedIndex];
    return ({guide:'Normal',full:'Extra',off:'None'})[v];
  },
  close(r){
    if(r.id==='menu'){AP.resume();return true;}
    if(r===online&&$('oroom').hidden){$('oback').click();return true;}
    return false;
  },
  both(){if(AP.paused)AP.resume();},
  // The game says these itself, out loud.
  quiet:s=>/^(ready|openingStatus)$/.test(s.id)&&/^Loading/.test(s.textContent),
  noisy:el=>el.matches('[data-mode-start],#begin,#resume,#quit,#hearRule,#hearScore,#how,[data-listen],#oplay'),
  scroller:()=>AP.paused?$('menu'):document.scrollingElement,
  keys:()=>game.hidden
});
const NOTHING='Nothing to do here but listen. Tap to skip a line.';
$('how').onclick=()=>{
  const t=words()||NOTHING;
  $('howSaid').textContent=t.replace(shared,'');EF.say(t);
};

// With touch, the paused page speaks for itself. The recorded line names keys.
AP.speaksPause=()=>EF.touched&&EF.spoken&&gestures()&&(!EF.voiceOver||EF.direct);
// VoiceOver hands over for the whole game, unless this player wants its buttons.
const handover=()=>EF.playing(!game.hidden&&!EF.buttons&&(EF.spoken||!AP.paused));
let state='';
function follow(){
  const now=!game.hidden?(AP.paused?'paused':'play'):online.hidden?'home':'online';
  if(now===state)return;
  const before=state;state=now;
  handover();
  if(now==='play'){
    EF.page.leave();EF.hush();
    if(before==='paused')setTimeout(()=>teach(),80);
    return;
  }
  lesson=null;EF.dropFingers();unlatch();
  if(!before||!EF.touched||!EF.spoken||EF.voiceOver&&!EF.direct)return;
  if(now==='paused'&&AP.pausedFor==='review'){
    // The score or the rule is being read. Take over once it has finished.
    EF.page.open(false);
    return;
  }
  EF.page.open(true);
}
AP.onReviewed=()=>{
  if(state==='paused'&&AP.pausedFor==='review'&&AP.speaksPause()){AP.pausedFor='';EF.page.open(true);}
};
// The two-player board comes and goes without a new set of controls.
new MutationObserver(()=>{if(kind()!==screen)AP.onMode();}).observe($('duo'),{attributes:true,attributeFilter:['hidden']});
const see=new MutationObserver(follow);
for(const el of [game,home,online,$('menu')])see.observe(el,{attributes:true,attributeFilter:['hidden']});

for(const b of document.querySelectorAll('[data-eyes]')){
  const k=b.dataset.eyes;b.checked=EF[k];
  b.onchange=()=>{
    EF.set(k,b.checked);handover();if(k==='buttons'&&!b.checked)assisted=false;
    for(const o of document.querySelectorAll('[data-eyes='+k+']'))o.checked=b.checked;
    refresh();
  };
}
$('relearn').onclick=()=>{
  taught.clear();try{localStorage.removeItem('eyesfree.taught');}catch{}
  $('relearnSaid').textContent='Each control will be explained again.';
};
document.querySelectorAll('[data-web-only]').forEach(n=>n.hidden=EF.inApp);
refresh();follow();
// The app may speak before anyone has touched it. A web page may not.
let greeted=false;
EF.onVoiceOver=on=>{if(!on&&EF.inApp&&!greeted&&state==='home'){greeted=true;EF.touched=true;EF.page.open(false);EF.page.announce();}};
addEventListener('pointerup',()=>{greeted=true;},{once:true});
addEventListener('pagehide',()=>EF.hush());
document.addEventListener('visibilitychange',()=>{if(document.hidden)EF.hush();});
AP.touch={screen:()=>screen,taught,lesson:()=>lesson,words,
  fixed:[...Object.values(SAY),...Object.values(UP),SAY.talk+' In the match: '+SAY.court+' '+UP.Special,'Flick down for the score. Tap with two fingers to pause.',NOTHING,'This is the top.']};
}
