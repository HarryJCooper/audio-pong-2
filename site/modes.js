/* Audio Pong 2: everything around the matches. */
'use strict';
const AP = globalThis.AP || (globalThis.AP = {}); Object.assign(AP, { save, held, captions, paused:false, walkAway:PB.places?.walkAway });
AP.showCurrentCaption=()=>{
  if($('game').hidden)return;
  if(AP.describeChoice)AP.describeChoice();
  else caption(null,lastCaption);
  if(AP.paused&&lastReview)$('ruleText').textContent=lastReview;
};
const clip=(id,fallback)=>L[id]?id:fallback;
const V_OF = p => Object.keys(L).filter(k => k.startsWith(p) && !FOES.some(f => k.startsWith(f.id + '_')));
const calm = async (tune = 'u_menu', at = null, v = .4) => { C = null; hud(); PB.setRoom(.5, .22, 5000); await more([tune, at].filter(Boolean)); place(at); music(tune, v); };

// ---------------------------------------------------------------- a menu made of sound. items: [line, function or value]
async function menu(items,o={}){
  let i=Math.min(items.length-1,o.at||0),currentRead=0;
  const menuLife=life;
  const show=()=>mode(o.mode||'menu',o.labels);
  const silence=()=>{
    ++currentRead;
    if(cur&&!cur.dead)cur.stop(.04);
    cur=lastAsk=null;
  };
  const read=()=>{
    silence();
    const ticket=currentRead,id=typeof items[i][0]==='function'?items[i][0]():items[i][0];
    lastAsk=read;
    o.change?.(i);
    $('menuPosition').textContent=(i+1)+' / '+items.length;
    // The coach names each drill. Save the remaining instructions
    // until the player chooses to take the lesson.
    const prompt=id==='t7'?{slice:1.38,words:'Four in a row, then.'}:
      id==='t13'?{slice:1.34,words:'Now aiming.'}:undefined;
    lastCaption=prompt?.words||L[id]?.[1]||'';
    $('cap').textContent=captions()?lastCaption:'';
    $('mid').scrollTop=0;
    PB.get(id).then(()=>{
      if(ticket!==currentRead||menuLife!==life)return;
      bark(id,prompt);
      cur=[...PB.srcs].find(s=>s.id===id&&!s.dead);
    }).catch(()=>{});
  };
  show();read();
  for(;;){
    const k=await ask(['L','R','A','U']);
    if(k==='L'||k==='R'){
      i=(i+(k==='R'?1:-1)+items.length)%items.length;
      fx('move',{x:k==='R'?.8:-.8,z:-.7,g:.5,rate:.8+.5*i/items.length});
      read();
      continue;
    }
    silence();
    $('menuPosition').textContent='';
    if(k==='U'){fx('back',{g:.5});return o.back?['back',i]:['none',i];}
    const r=items[i][1];
    fx(r==='locked'?'no':'ok',{g:.5});
    if(r==='locked'){await say('m_lock',{gap:0});read();continue;}
    if(typeof r==='function'){
      const again=await r();
      if(menuLife!==life)throw new Stop();
      if(again!==false){show();read();continue;}
    }
    return [r,i];
  }
}
async function mainMenu() {
  await calm(); await warm(FX('menu').concat(V_OF('m_').filter(k=>k!=='m_drill'&&(k!=='m_online'||AP.hasOnline)),V_OF('s_'),'u_menu'), true);
  if (!save.seen) { save.seen=1;store();mode('skip');if(!AP.teachesMenus?.())await say('m_how',{gap:0}); }
  let at = 0;
  for (;;) {
    await calm(); const p = save.prog;
    const [r,i]=await menu([[p?'m_cont':'m_tour','tour'],...(L.m_quick?[['m_quick','quick']]:[]),['m_school','school'],...(L.m_practice?[['m_practice','practice'],['m_advanced','advancedSchool'],['m_cal','calibrate']]:[]),...(L.m_ears&&globalThis.PBEars&&PB.inEngine()?[['m_ears','ears']]:[]), ['m_end', 'endless'], ['m_wall', 'wall'], ['m_ball', 'ball'], ['m_house', 'house'], ...(AP.hasOnline&&L.m_online?[['m_online','online']]:[]), ['m_two', 'duo'], ['m_shop', 'shop'], ['m_cab', 'cab'], ['m_set', 'set']], { at, labels:['Left','Choose','Right','Title'] }); at = i;
    if (r === 'none') return showTitle();
    if(r==='online')return AP.openOnline();
    if(r==='quick')await quick();if(r==='practice')await practice();if(r==='advancedSchool')await advancedSchool();if(r==='calibrate')await calibrate();if(r==='ears')await findEars();if (r === 'tour') await tour(); if(r==='school')await schoolMenu(); if (r === 'endless') await endless(); if (r === 'wall') await wall(); if (r === 'ball') await vent(); if (r === 'house') await house(); if (r === 'duo') await duo(); if (r === 'shop') await shop(); if (r === 'cab') await cabinet(); if (r === 'set') await settings();
    await giveTrophies(); await warm(FX('menu').concat(V_OF('m_').filter(k=>k!=='m_drill'&&(k!=='m_online'||AP.hasOnline)),V_OF('s_'),'u_menu'), true);
  }
}
// One active question and one set of keys. Stop its source when answering,
// replaying or leaving, including a selection made during the first option.
async function spokenChoice(lines,{layout='pick',labels,keys=['L','R'],guard,caption}={}) {
  const rows=lines.map(row=>typeof row==='string'?{id:row}:row);
  // A delayed broadcast must never hold up the controls or a new match.
  // Still require all the actual answers and their instructions.
  await warm(rows.filter(row=>!row.delay).map(row=>row.id));
  for(const row of rows)if(row.delay)PB.get(row.id).catch(()=>{});
  mode(layout,labels);
  let choice=null,replay=false,reading=true,source=null;
  let firstRead=true;
  const repeatQuestion=()=>{replay=true;return true;};
  const listen=k=>{
    if(choice)return;
    if(k==='A'&&!keys.includes('A'))return repeatQuestion();
    if(keys.includes(k)&&!(reading&&k===guard))choice=k;
  };
  onTap=listen;
  AP.onRepeat=repeatQuestion;
  const answered=()=>choice||replay;
  try {
    while(!choice){
      replay=false;
      reading=true;
      AP.describeChoice=null;
      if(guard)$('k'+guard).disabled=true;
      for(const {id,delay,...options} of rows){
        if(delay&&!firstRead)continue;
        if(delay&&(await until(answered,delay)||!PB.has(id)))break;
        const duration=bark(id,options);
        source=[...PB.srcs].find(s=>s.id===id&&!s.dead);
        await until(answered,duration+.04);
        if(answered()){
          source?.stop(.035);
          break;
        }
      }
      firstRead=false;
      if(!answered()){
        reading=false;
        if(guard)$('k'+guard).disabled=false;
        AP.describeChoice=caption;
        if(captions()&&caption)caption();
        await until(answered);
      }
    }
    return choice;
  } finally {
    source?.stop(.035);
    if(onTap===listen)onTap=null;
    if(AP.onRepeat===repeatQuestion)AP.onRepeat=null;
    if(AP.describeChoice===caption)AP.describeChoice=null;
  }
}
function restartOpen(reteach=false) {
  save.prog=0;
  delete save.openStage;
  delete save.rematch;
  delete save.colinDeal;
  save.replyMood={};
  save.openScores={};
  save.openReturns={};
  save.openHeard={};
  if(reteach){
    for(const {id} of FOES)delete save.met[id];
    delete save.met.openIntro;
    delete save.met.ins;
  }
  store();
}
async function settings() {
  const cyc=(k,n)=>()=>{
    save[k]=(save[k]+1)%n;
    store();
    if(k==='mus')PB.musOn(save.mus);
    if(k==='gfx')document.body.dataset.gfx=save.gfx;
  };
  const restart=async()=>{
    // Never interpret the original press (or a double press) as consent.
    // Both choices have spoken names. The default simply returns.
    const [choice]=await menu([['m_back','back'],['s_wipe','restart']],{back:1});
    if(choice!=='restart')return;
    restartOpen(true);
    mode('skip');
    await say('s_wiped');
  };
  await menu([
    [()=>['s_easy','s_norm','s_hard'][save.diff],cyc('diff',3)],
    [()=>save.mus?'s_mus1':'s_mus0',cyc('mus',2)],
    [()=>save.com?'s_comon':'s_comoff',cyc('com',2)],
    [()=>save.old?'s_oldon':'s_oldoff',cyc('old',2)],
    [()=>['s_gfx1','s_gfx2','s_gfx3'][save.gfx],cyc('gfx',3)],
    ['s_wipe',restart],['m_back','back']
  ],{back:1});
}
async function cabinet(recent=[]){
  const got=TRO.filter(k=>save.tro[k]);
  // Enter from a result to hear the new awards first. From the main
  // menu, leave the radio and the familiar order untouched.
  const entry=k=>['z_'+k,()=>{}];
  const rows=recent.filter(k=>got.includes(k)).map(entry);
  if(save.best)rows.push(['radio_id',()=>PB.fm.browse()]);
  rows.push(...got.filter(k=>!recent.includes(k)).map(entry));
  await warm(['z0','z1','z_n',...rows.map(([k])=>k)]);
  if(!rows.length)return say('z_n');
  mode('skip');
  if(got.length){
    await say('z0',{gap:0});
    await num(got.length);
    await say('z1');
  }
  await menu([...rows,['m_back','back']],{back:1});
}

// ---------------------------------------------------------------- Nan's shop
async function shop() {
  await warm([...FX('menu'),...V_OF('sh'),...V_OF('su_'),...numbers,'bis','m_back'],true);
  await calm('u_shop','a_shop',.4);
  mode('skip');
  PB.setRoom(.35,.25,4000);
  fx('doorb',{x:1,z:-1,g:.5});
  await wait(.5);
  if(!save.met.shop){
    await say('sh1','sh_how');
    save.met.shop=1;store();
  }else{
    // Nan remembers a sale. Visiting her to listen costs nothing.
    const bought=save.sp.length>1||['w','g','s','e','f'].some(k=>save.up[k]);
    await say('sh2',{
      slice:bought?3.01:1.35,
      words:bought?"Back again? You'll have me out of stock.":'Back again?'
    });
  }
  const amount=async(id,n)=>{await say(id,{gap:0});await num(n);await say('bis');};
  await amount('sh_have',save.bis);
  const shelf=[
    ['sh_w','w'],['sh_g','g'],['sh_s','s'],['sh_e','e'],['sh_f','f'],
    ['su_n','nan'],['su_t','tues'],['su_b','trom'],['su_g','goose'],['m_back','back']
  ];
  let at=0;
  // Nan's ear trumpet only changes the alignment sparkle. Don't take
  // payment for it when the player has turned that sound off, even
  // if they changed assistance while listening to the price.
  // Her brick only helps a swing, so it stays off the shelf without one.
  const available=key=>key==='s'?PONG_SWING:key!=='e'||save.assist!=='off';
  for(;;){
    const catalog=shelf.filter(([,key])=>available(key));
    const [key,i]=await menu(catalog,{mode:'shop',back:1,at,labels:['Left','Choose','Right','Leave']});
    if(key==='back')break;
    at=i;
    if(!available(key)){fx('no',{g:.45});continue;}
    mode('skip');
    const special=key.length>1;
    const level=save.up[key]||0;
    if(!special&&level>=(key==='e'?1:3)){await say('sh_max');continue;}
    if(special&&save.eq===key){await say('sh_own');continue;}
    const price=special?(save.sp.includes(key)?0:15):key==='e'?15:[8,14,22][level];
    if(price){
      if(save.bis<price){
        await amount('sh_cost',price);
        fx('no',{g:.4});
        await say('sh_no');
        continue;
      }
      // Nan gives an audible quote before any spend. Up or either direction
      // is available throughout. Only a fresh press after the quote can buy.
      const choice=await spokenChoice(['sh_cost',...numberLines(price),'bis'],{
        layout:'shop',labels:['Left','Buy '+price,'Right','Leave'],
        keys:['L','A','R','U'],guard:'A',
        caption:()=>{
          $('menuPosition').textContent=save.bis+' biscuits';
          $('cap').textContent=L[catalog[i][0]][1]+' · '+price+' biscuits';
        }
      });
      if(choice==='U')break;
      if(choice!=='A'){
        at=(at+(choice==='R'?1:-1)+catalog.length)%catalog.length;
        continue;
      }
      if(!available(key)){fx('no',{g:.45});continue;}
      save.bis-=price;
      fx('till',{g:.7});
    }
    mode('skip');
    if(special){
      if(!save.sp.includes(key))save.sp.push(key);
      save.eq=key;
      store();
      fx('stamp',{g:.5});
      await say('sh_eq');
    }else{
      save.up[key]=level+1;
      store();
      // Filler and goose fat both rub in. A brick doesn't.
      await say(key==='w'||key==='g'?'sh_yes2':'sh_yes');
    }
    if(price)await amount('sh_have',save.bis);
  }
  mode('skip');
  await say('sh_bye');
  fx('crash',{x:1.5,z:-.5,g:.35});
  fx('cat',{x:2,z:-.5,g:.5});
  await wait(.8);
}

// ---------------------------------------------------------------- short, playable coaching; deeper techniques are optional.
async function practiceSession(kind='intro') {
  C=null; hud(); mode('skip');
  const intro=kind==='intro';
  // The first two lessons never spend fury. Decode the commentary and
  // goose instruction when the player chooses Advanced.
  const lesson=kind==='advanced'?[
    't1','t2','t_bank','t14','t15g','t15b','t16','t17','k_fury','a_gs'
  ]:[
    't3','t6','t_guide','t_urgent',...(intro?['t_quick']:['t7b','t10'])
  ];
  await warm([
    ...FX('practice'),'b_sch','a_sch',...lesson,'t5','t8g','t8b2','t9',
    ...(PONG_SWING?['t12g','t12w','t12n']:['t_place','t_spin','aim_ok']),...(!intro?['t18']:[])
  ],true);
  await calm(null,null,0);
  place('a_sch',.34);PB.setSpace('sch');
  const c=newCourt({T:2.6,w:.34,smashWin:.22,f:{},furyRate:0,crates:false,say:on});
  c.board=0;
  const ears=new Ears(c,{skin:'sch'});
  const guided=()=>c.assist!=='off';
  c.currentRule=()=>instruction(AP.coachLine,c.assist);
  const sparkle=()=>guided()&&fx('spark',{x:0,z:-1.1,g:.48,rate:1.05,wet:.025,cue:true});
  let events={}, replay=false, returned=false, smash=false;
  // Each drill has one destination. The far end is a target, not a rival.
  c.them=()=>{};
  c.atThem=b=>{events.landing=b.x;c.live=false;};
  function on(e,d) {
    events[e]=d||true;
    if(e==='hit')events.steered=c.steers?!!c.dir:Math.abs(d.off)>.3;
    if(e==='point')events.missed=true;
    if(e==='special'){
      c.live=false;
      if(talking)fx('ok',{g:.22});
      return;
    }
    if(e!=='fury')ears.on(e,d);
  }
  function topic(label,id) {
    c.label=label;
    AP.coachLine=id;
    hud();
  }
  // The game clock stops on pause. Demonstrate the sound at the actual
  // pause in the recorded sentence and cancel the demonstration on Skip.
  async function explain(id,{at,cue,press,special}={}) {
    mode('game',['Left','Skip','Right',special?'Special':'']);
    if(id==='t6'){at=1.68;cue=sparkle;}
    let done=false;
    const tick=()=>{
      if(!done&&cur?.id===id&&!cur.dead&&now()-cur.startedAt>=at){
        done=true;
        cue();
      }
    };
    if(cue)PB.ticks.add(tick);
    try { await say(id,{gap:.10,press}); }
    finally { if(cue)PB.ticks.delete(tick); }
  }
  // Feedback belongs in the gap after contact, never above an incoming ball.
  async function feedback(id) {
    mode('skip');
    await say(id,{gap:.08});
  }
  async function feed({x,vx=0,T=2.6,sheep=0}) {
    do {
      if(replay)await explain(c.currentRule());
      replay=false;
      events={};
      if(sheep){
        c.p.x=c.p.v=0;
        fx('baa1',{...ears.far(sheep*.7,2.5),g:1});
        await wait(1);
      }
      mode('game',['Left',HIT,'Right','']);
      hands(c);
      c.T=T;
      c.cool=c.cleanStreak=c.streak=0;
      c.serve(false);
      Object.assign(c.balls[0],{x,y:.88,vx,vy:-1/T});
      AP.onRepeat=()=>{
        if(!events.hit&&!events.missed){
          replay=true;
          c.live=false;
        }
        return true;
      };
      await until(()=>replay||events.hit||events.missed,6);
      if(events.hit){
        // Keep the court's ordinary late-swing window and real outbound physics.
        if(sheep)await until(()=>events.landing!=null,5);
        else await wait(.105+(c.lastHit?.cueDelay||0));
      }
      c.live=false;
      c.balls=[];
      onTap=null;
      AP.onRepeat=()=>true;
      await wait(events.missed ? .45 : .23);
    }while(replay);
    return events;
  }
  // Teach the sliding click while it can still help with the return.
  // The opening taster keeps this longer explanation on Repeat.
  let explainedGuide=false;
  async function explainGuide(){
    if(!guided()||!L.t_guide||explainedGuide)return;
    AP.coachLine='t_guide';
    if(intro)return;
    explainedGuide=true;
    await explain('t_guide');
  }
  // One automatic retry at most. Repeat on a live ball rehearses this exact
  // shot, with the same wall and target, without consuming an attempt.
  async function drill(shot,aim='return',tries=2) {
    let previous;
    for(let n=0;n<tries;n++){
      const e=await feed(shot);
      const ok=!!e.hit&&(aim==='smash'?!!e.smash:aim==='aim'?e.steered:true);
      const id=!e.hit?'t8b2':aim==='smash'?
        (e.smash?'t12g':e.swing?'t12w':'t12n'):aim==='aim'&&ok?'aim_ok':'t8g';
      if(id!==previous)await feedback(id);
      previous=id;
      if(ok)return true;
      if(n+1<tries){
        if(!e.hit){
          AP.coachLine=guided()&&L.t_guide?'t_guide':'t5';
          if(aim==='return')await explainGuide();
        }else if(aim==='smash'&&!intro){
          // A paddle that never swung needs a timing cue. Reserve the
          // warning about an early swing for someone who made one.
          const hint=guided()&&L.t_urgent?'t_urgent':e.swing?'t10':'t7b';
          AP.coachLine=hint;
          await explain(hint);
        }else if(aim==='aim'){
          const hint=!c.steers&&guided()?'t_spin':'t_place';
          AP.coachLine=hint;
          await explain(hint);
        }
      }
    }
    return false;
  }
  async function basics() {
    topic('Slide left and right','t3');
    let left=0,right=0;
    const slide=dt=>{if(c.p.v<-.35)left+=dt;if(c.p.v>.35)right+=dt;};
    PB.ticks.add(slide);
    try { await explain('t3'); }
    finally { PB.ticks.delete(slide); }
    if(left>.15&&right>.15)fx('ok',{g:.32});
    const guide=guided()&&intro&&L.t_quick?'t_quick':'t5';
    topic('Return the ball',guide);
    await explain(guide);
    if(guided()){
      if(guide==='t_quick'){
        sparkle();
        await wait(.4);
      }else{
        AP.coachLine='t6';
        await explain('t6');
      }
    }else if(!intro)await explain('t7b');
    // The first lesson requires a real slide, even with the widest assist.
    const offset=c.p.x>0?-.58:.58;
    returned=await drill({x:c.p.x+offset,T:2.7});
    if(!intro)await explainGuide();
    if(!PONG_SWING){
      topic('Aim your return','t_place');
      await explain('t_place');
      if(!c.steers&&!intro&&guided())await explain('t_spin');
      await drill({x:c.p.x,T:2.5},'aim');
      return;
    }
    const timing=guided()&&guide==='t_quick'&&L.t_urgent?'t_urgent':'t9';
    topic('Swing as the ball arrives',timing);
    await explain(timing);
    smash=await drill({x:c.p.x,T:2.35},'smash');
  }
  async function placement() {
    topic('Send the ball past the sheep','t14');
    if(!c.steers){
      await explain('t_place');
      if(guided())await explain('t_spin');
    }
    await explain('t14');
    for(const sheep of [-1,1]){
      const e=await feed({x:0,sheep});
      if(e.landing==null){await feedback('t8b2');continue;}
      // The sheep guards one half, including the centre line. Judge the
      // actual far-end bounce, including any banks, not the key pressed.
      const clear=e.landing*sheep<-.07;
      fx(clear?'twack':'baa2',{...ears.far(e.landing,3),g:.82});
      await wait(clear ? .36 : .84);
      await feedback(clear?'t15g':'t15b');
    }
  }
  async function specialLesson() {
    topic('Press Special when fury is full','t16');
    events={};
    const charge=()=>{c.live=true;c.fury=100;hud();fx('fury',{g:.5});};
    const press=k=>{if(k==='U'&&c.fury===100)c.special('goose');};
    await explain('t16',{at:4.1,cue:charge,press,special:true});
    if(!events.special){
      if(!c.fury)charge();
      AP.coachLine='k_fury';
      mode('game',['Left',HIT,'Right','Special']);
      c.serve(false);
      c.dir=side();
      onTap=k=>{if(k==='A')c.swing();else press(k);};
      await until(()=>events.special||events.point,5);
      c.live=false;
      c.balls=[];
      onTap=null;
    }
    if(events.special){
      // Give the goose its own space once the coach has finished.
      ears.on('special',events.special);
      await wait(1.3);
      await feedback('t17');
    }
  }
  async function advanced() {
    topic('Advanced Paddle School',PONG_SWING?'t9':'t5');
    if(!save.met.advancedIntro){
      await explain('t1');
      await explain('t2');
      save.met.advancedIntro=1;store();
    }
    if(PONG_SWING){
      topic('Timed smash','t9');
      await explain('t9');
      for(const T of [2.6,1.95])smash=await drill({x:c.p.x,T},'smash',1)||smash;
    }
    topic('Return a bank shot',clip('t_bank','t5'));
    await explain(AP.coachLine);
    for(const sign of [-1,1])returned=await drill({x:sign*.72,vx:sign*.92,T:2.7},'return',1)||returned;
    await placement();
    await specialLesson();
  }
  AP.onRepeat=()=>true;
  try {
    if(kind==='advanced')await advanced();
    else await basics();
  } finally {
    ears.end();
    c.live=false;
    c.balls=[];
    if(C===c){
      AP.coachLine=AP.onRepeat=null;
      C=null;onTap=null;hud();mode('skip');
    }
  }
  // Never hold up the Open. Award and save before the skippable ceremony.
  if(!intro&&returned&&(smash||!PONG_SWING)&&!save.school){
    save.school=1;
    earn(5);
    trophy('school');
    await say('t18',{gap:0});
  }
  if(intro){save.intro=1;store();}
  return {returned,smash};
}
async function schoolMenu(){
  const rows=[
    [clip('m_practice','t3'),'practice'],[clip('m_advanced','t13'),'advanced'],
    ['t7',async()=>{await fourReturns();await calm();}],
    ['t13',async()=>{await openCorner();await calm();}],
    ['m_back','back']
  ];
  await warm(rows.map(([n])=>n));
  const [kind]=await menu(rows,{back:1});
  if(kind==='practice')await school();
  if(kind==='advanced')await advancedSchool();
}
// Isolate the far player's recovery from the approach. The feed is
// straight at the paddle; the coach walks from the middle to cover one
// half. Hear the last footfall, then send the ball into the open half.
// Keep ordinary movement, placement, banks and the full smash window.
async function openCorner(){
  C=null;hud();mode('skip');
  const rules=['t13','t_place',...(!PONG_STEER&&save.assist!=='off'?['t_spin']:[])];
  await warm([...FX('practice'),'a_sch','b_sch',...rules,'t8b2','t8g2','t15g','t_urgent'],true);
  await calm(null,null,0);
  place('a_sch',.34);PB.setSpace('sch');
  AP.coachLine='t13';
  await say(...rules,{gap:.14});
  const first=Math.random()<.5?-1:1;
  let ears,result,leave=false,replay=false,explained=false;
  const c=newCourt({
    rehearsal:true,holdBetweenPoints:true,localRules:true,showGuard:true,
    T:2.45,w:.34,spd:1.7,smashWin:.22,furyRate:0,crates:false,
    opp:{w:.68,spd:.85,err:0,smash:0,mean:0},
    rivalShot:()=>({target:0,bank:false,hush:false}),
    say(e,d){
      ears.on(e,d);
      if(e==='back'){
        // A strike on the guarded half makes a real far-end contact.
        // Stop there rather than bringing a surprise second ball back.
        result=d.b.x*Math.sign(c.guardX)>.09?'blocked':'flat';
        c.live=false;
      }else if(e==='point')result=d.who?'miss':'clear';
    }
  });
  c.board=0;
  c.label='Aim for the open corner';
  c.currentRule=()=>rules;
  // Commit to that half, including the centre line. The normal court
  // judges the bounce itself, never the player's choice of direction.
  c.think=b=>{b.guess=c.guardX;};
  ears=new Ears(c,{skin:'sch',spark:save.up.e?2:1});
  try{
    AP.onRepeat=()=>{
      if(c.live){replay=true;c.live=false;}
      return true;
    };
    for(const guard of [first,-first]){
      for(let attempt=0;attempt<2;){
        c.live=false;
        c.balls=[];
        c.p.x=c.p.v=c.q.x=0;
        c.cool=0;
        c.guardX=.59*guard;
        result=null;
        // Let the previous contact finish and reset the footstep
        // origin while the court is still. A replay uses the same end.
        await wait(.25);
        if(replay){mode('skip');await say(...rules,{gap:.14});}
        replay=false;
        onTap=k=>{
          if(!c.live)return;
          if(k==='A')c.swing();
          if(k==='U'){leave=true;c.live=false;}
        };
        mode('game',['Left',HIT,'Right','Back']);
        c.dir=side();
        c.serve(false);
        hud();
        ears.on('back',{b:c.balls[0]});
        await until(()=>leave||replay||result);
        if(leave){fx('back',{g:.45});return;}
        if(replay)continue;
        attempt++;
        mode('skip');
        await wait(.46);
        if(result==='clear'){
          if(guard===first)await say('t8g2',{slice:.79,words:'Beautiful.'});
          else await say('t15g',{startAt:1.37,words:"That's aiming!"});
          break;
        }
        if(result==='blocked')
          await say('t13',{startAt:4.64,words:"Hit it where they aren't."});
        else if(result==='miss')await say('t8b2');
        else {
          // The direction must be held at contact. A late swing can add
          // power, but cannot change a ball already on its way back.
          if(c.swings&&!explained&&c.assist!=='off'){
            explained=true;
            fx('heart',{mode:'self',g:.34,rate:2.18,slice:.45,cue:true,wet:0});
            await wait(.37);
            await say('t_urgent',{slice:3.10,words:"A quick heartbeat means the ball's about to reach you."});
          }
          await say('t_place');
        }
      }
    }
  }finally{
    c.live=false;
    ears.end();
    if(C===c){
      onTap=AP.onRepeat=AP.coachLine=null;
      C=null;
      mode('skip');hud();
    }
  }
}
// A full rally before competition. The coach reaches a real return,
// including banks and smashes. The four feeds ask for a short slide,
// a reversal, a smaller correction, then a longer reach.
async function fourReturns(){
  C=null;hud();mode('skip');
  const rules=['t7','t5','t_guide'];
  await warm([...FX('practice'),'a_sch','b_sch',...rules,'t8b2',...seq('n0',5,0)],true);
  await calm(null,null,0);
  place('a_sch',.34);PB.setSpace('sch');
  AP.coachLine='t7';
  await say('t7',{gap:.26});
  const sign=Math.random()<.5?-1:1;
  const targets=[.52,-.42,.08,-.68].map(n=>n*sign);
  let ears,miss=false,leave=false;
  const c=newCourt({
    rehearsal:true,holdBetweenPoints:true,localRules:true,
    T:2.58,w:.32,smashWin:.22,furyRate:0,crates:false,
    opp:{w:.35,spd:1.9,err:0,smash:0,mean:0},
    rivalShot:c=>({target:targets[c.hits],bank:false,hush:false}),
    say:on
  });
  c.board=0;
  c.currentRule=()=>['t7',instruction('t_guide',c.assist)];
  c.scoreReview=()=>c.live?numberLines(c.hits):null;
  const label=()=>{c.label='Four in a row · '+c.hits+' of 4';hud();};
  ears=new Ears(c,{skin:'sch',spark:save.up.e?2:1});
  function on(e,d){
    ears.on(e,d);
    if(e==='point')miss=true;
    if(e==='hit'){
      label();
      // Call the count only on the outbound flight. Leave the sound
      // of contact and the coach's return free of words.
      const postpone=c.lastHit?.cueDelay||0;
      if(c.hits<4)ears.queue('n0'+c.hits,{earliest:now()+.28+postpone,validFor:.56+postpone});
    }
  }
  try{
    AP.onRepeat=reviewLiveRule;
    onTap=k=>{
      if(!c.live)return;
      if(k==='A')c.swing();
      if(k==='U')leave=true;
    };
    mode('game',['Left',HIT,'Right','Back']);
    c.dir=side();
    c.serve(false);
    label();
    ears.on('back',{b:c.balls[0]});
    await until(()=>leave||miss||c.hits===4);
    if(c.hits===4)await wait(.11+(c.lastHit?.cueDelay||0));
  }finally{
    c.live=false;
    ears.end();
    if(C===c){
      onTap=AP.onRepeat=AP.coachLine=null;
      C=null;
      mode('skip');hud();
    }
  }
  if(leave){fx('back',{g:.45});return;}
  await wait(.41);
  await say(miss?'t8b2':'n04',{gap:.24});
  if(!miss){fx('ok',{g:.42});await wait(.42);}
}
async function school(){return practiceSession('school');}
async function advancedSchool(){return practiceSession('advanced');}
async function practice(){return practiceSession('school');}
// A requested rule is heard while the ordinary pause dialog owns time.
function reviewLiveRule() {
  if(C?.live&&!AP.paused&&pauseLine()){
    pause('review');
    reviewRule().catch(()=>{});
  }
  return true;
}
// One optional return after a lost Open match. Capture plain game state in
// memory only, before any bank, gearbox, sheep, search or steering input.
// The original launch remains untouched through any number of repetitions.
function rememberFlight(c,b,back) {
  const copy=ball=>({...ball,plan:{...ball.plan},arm:0});
  const balls=c.balls.filter(k=>k.vy<0&&!k.bonus);
  return {
    id:c.foeId,f:{...c.f},T:c.T,w:c.w,spd:c.spd,smashWin:c.smashWin,mood:c.mood,
    x:c.p.x,v:c.p.v,q:c.q.x,sheep:{...c.sheep},gap:{...c.gap},stage:c.phaseStage,
    balls:balls.map(copy),focus:balls.indexOf(b),one:balls.filter(k=>!k.fake).length===1,
    tues:c.tues,wide:c.wide,goose:c.goose,slow:c.slow,rally:c.rally,
    sm:back.sm,turbo:back.turbo
  };
}
function rehearsalRule(shot,assist=save.assist){
  const {f}=shot,b=shot.balls[shot.focus];
  if(f.flip)return 'emp_g2';
  if(f.butter)return 'mau_h';
  if(f.two&&!shot.one)return 'phase_off_0';
  if(b.plan?.frisk)return 'phase_off_1';
  if(f.gear)return 'phase_don_1';
  if(f.decoy)return 'phase_dir_0';
  if(f.lie)return 'phase_mum_0';
  if(f.gap)return 'phase_meg_0';
  if(shot.turbo)return 'phase_sla_1';
  if(b.mute)return assist==='off'?'sis_h':'phase_sis_0';
  if(f.sheep)return 'far_h';
  if(Math.abs(b.x-b.vx*b.y/b.vy)>1)return 't_bank';
  return assist==='off'?'t7b':'t_guide';
}
async function rehearse(shot) {
  const {id}=shot,rule=rehearsalRule(shot);
  const name=FOES.find(f=>f.id===id).name;
  const feedback=['t8b2','t8g','t12g','t12w'];
  if(shot.f.gap)feedback.push('meg_l3','phase_meg_0','t_place');
  music(null);
  mode('skip');
  await warm([...FX('rally',id),'b_'+id,'a_'+id,rule,...feedback],true);
  PB.setSpace(id);
  place('a_'+id,id==='far'?.4:.58);
  let retry=false;
  do{
    retry=false;
    AP.coachLine=rehearsalRule(shot);
    AP.onRepeat=()=>true;
    mode('skip');
    $('who').textContent=name+' · Practice';
    await say(...(shot.f.gap?['t_place',rule]:[AP.coachLine]),{gap:.22});
    const c=newCourt({
      rehearsal:true,localRules:true,holdBetweenPoints:true,crates:false,furyRate:0,
      foeId:id,T:shot.T,w:shot.w,spd:shot.spd,smashWin:shot.smashWin,
      f:shot.f,say:on
    });
    c.board=0;
    c.label=name+' · Practice';
    c.currentRule=()=>shot.f.gap?['t_place',rule]:rehearsalRule(shot,c.assist);
    c.p.x=shot.x;
    c.p.v=shot.v;
    c.mood=shot.mood;
    c.q.x=shot.q;
    c.sheep={...shot.sheep};
    c.gap={...shot.gap};
    c.rally=shot.rally;
    c.phaseStage=shot.stage;
    c.slow=shot.slow;
    c.tues=shot.tues;
    c.wide=shot.wide;
    c.goose=shot.goose;
    c.balls=shot.balls.map(b=>({...b,plan:{...b.plan}}));
    const focus=c.balls[shot.focus];
    let remaining=c.balls.filter(b=>!b.fake).length;
    let arrived=null,missed=false,smash=false,early=false,gap=null;
    c.them=()=>{};
    c.atThem=b=>{
      if(c.f.gap){
        gap=c.throughGap(b);
        fx('twack',{...ears.far(b.x,3.55),g:.70});
        c.live=false;
      }
      c.kill(b);
    };
    const ears=new Ears(c,{
      skin:id,steps:id==='meg'?'stepm':'step',spark:save.up.e?2:1,
      roll:id==='cln'?'scream2':'roll'
    });
    function on(e,d){
      if(e==='point')missed=true;
      if(e==='hit'){
        if(--remaining===0)arrived=c.t;
        early=d.early;
        smash=false;
      }
      if(e==='smash')smash=true;
      ears.on(e,d);
    }
    try{
      // In a match the coin comes on our previous stroke. Give the
      // warning its own space again, before a double-speed replay.
      if(shot.turbo){
        fx('coin',{...ears.far(c.q.x),g:.78});
        await wait(.78);
      }
      mode('game',['Left',HIT,'Right','']);
      hud();
      c.live=true;
      if(c.tues>0)PB.slow(true);
      c.dir=side();
      onTap=k=>{if(k==='A'&&c.live)c.swing();};
      AP.onRepeat=()=>{
        if(!missed&&(arrived===null||c.f.gap&&gap===null))retry=true;
        return true;
      };
      ears.on('back',{b:focus,sm:shot.sm,turbo:shot.turbo});
      if(shot.sm||shot.turbo)ears.on('tell',{kind:'turbo',b:focus});
      if(focus.mute)c.bell(focus);
      if(c.balls.some(b=>b.fake)){
        ears.on('decoy');
        ears.on('tell',{kind:'fake',b:focus});
      }
      for(const b of c.balls)if(b.y>.5)c.warn(b);
      const finished=()=>c.f.gap?gap!==null:arrived!==null&&c.t-arrived>.12+(c.lastHit?.cueDelay||0);
      await until(()=>retry||missed||finished(),24);
      if(!retry){
        c.live=false;
        onTap=null;
        AP.onRepeat=()=>true;
        mode('skip');
        await wait(.33);
        const reply=missed||arrived===null?'t8b2':
          c.f.gap?(gap?'meg_l3':'phase_meg_0'):smash?'t12g':early?'t12w':'t8g';
        await say(reply,{gap:.13});
      }
    }finally{
      c.live=false;
      ears.end();
      if(C===c){
        C=null;
        onTap=AP.onRepeat=AP.coachLine=null;
        hud();
      }
    }
  }while(retry);
}
async function afterMatch(retry,radio=[],shot=null) {
  // Awards were saved on contact. Let people play on, stay for the
  // result or browse the cabinet. A missed shot keeps its practice key.
  const recent=won.splice(0);
  const extra=shot?'m_drill':recent.length?'m_cab':null;
  const prompt=retry?'k_ret':'k_nxt';
  const labels=[retry?'Play again':'Next match','Menu','Nan’s shop',
    shot?'Practice':recent.length?'Trophies':''];
  const keys=extra?['L','A','R','U']:['L','A','R'];
  const promptLines=extra?[prompt,extra,'k_up']:[prompt];
  const updates=[];
  if(recent.length)updates.push('z_got',...recent.map(k=>'z_'+k));
  if(save.com)updates.push(...radio);
  for(;;){
    await calm('u_menu',null,.25);
    const rows=[...promptLines];
    // H repeats the choices alone. Any key can interrupt the headlines,
    // even if the player comes back here from the shop or the cabinet.
    rows.push(...updates.splice(0).map((id,i)=>({id,delay:i ? .15 : 1.75})));
    const key=await spokenChoice(rows,{layout:'next',keys,labels,
      caption:()=>{$('cap').textContent=promptLines.map(id=>L[id][1]).join(' ');}
    });
    fx('ok',{g:.35});
    if(key==='U'){
      if(shot)await rehearse(shot);
      else await cabinet(recent);
      continue;
    }
    if(key!=='R')return key==='L';
    await shop();
  }
}
async function quick(){
  do {
    await match(0,{quick:true,house:1,to:3,mute:1,f:{sheep:0}});
  }while(await afterMatch(true));
}

// ---------------------------------------------------------------- the Open
const TALE = {3:'cs1',4:'cs2',5:'cs3',6:'cs4',7:'cs5',8:'cs6',9:'cs7'};
function recordOpenResult(i,win) {
  // The point is final before the announcer speaks. A pause, tab close or
  // network failure during the celebration must never undo a result or
  // hand out a second payment for the same win.
  if(save.prog!==i||save.openStage)return;
  if(!win){
    if(save.old)restartOpen();
    else {save.rematch=FOES[i].id;store();}
    return;
  }
  delete save.rematch;
  save.prog=i+1;
  save.best=Math.max(save.best,save.prog);
  save.wonMood[FOES[i].id]=save.replyMood[FOES[i].id]||1;
  PB.fm?.savePoint(save,FOES[i].id);
  save.openStage=({2:'wall',7:'vent',9:'epilogue',10:'finale'})[i]||'aside';
  earn(FOES[i].pay);
  if(i===0)trophy('first');
  if(i===8)trophy('mum');
  if(i===9)trophy('emp');
}
function nextOpenScene(stage) {
  if(stage)save.openStage=stage;
  else delete save.openStage;
  store();
}
function colinBounce() {
  fx('b_sch',{x:.2,z:-.85,g:.54,rate:1.12});
  fx('thud1',{x:.2,z:-.52,g:.72,at:now()+.19});
}
async function meetColin() {
  const name=colinHits(save)>=200?'co2':'co_name';
  await more(['co1',name,'co4','thud1','b_sch']);
  // He says the rest after you have played the wall. Two halves are lighter than one speech.
  await say('co1',name);
  // A deliberate bounce answers once. Repeat restarts the invitation
  // and grants the full response time again, even after the voice ends.
  mode('game',['','Bounce','','']);
  let bounced=false,replay=false,source;
  const bounce=k=>{
    if(k!=='A'||bounced||replay)return;
    bounced=true;
    save.colinDeal=1;
    store();
    colinBounce();
  };
  const repeatDeal=()=>{if(!bounced)replay=true;return true;};
  onTap=bounce;
  AP.onRepeat=repeatDeal;
  try {
    do {
      replay=false;
      const duration=bark('co4',{scripted:true});
      source=[...PB.srcs].find(s=>s.id==='co4'&&!s.dead);
      await until(()=>replay,duration);
      if(!replay&&!bounced)await until(()=>replay||bounced,5);
      if(replay)source?.stop(.035);
    }while(replay);
    if(bounced)await wait(.4);
    else {save.colinDeal=0;store();}
  }finally{
    if(onTap===bounce)onTap=null;
    if(AP.onRepeat===repeatDeal)AP.onRepeat=null;
  }
}
async function openInterlude() {
  mode('skip');
  await calm('u_menu',null,.19);
  if(save.openStage==='epilogue'){
    await say('emp_lose2');
    nextOpenScene();
    return;
  }
  const complete=()=>nextOpenScene('aside');
  if(save.openStage==='wall'){
    if(save.colinDeal===undefined)await meetColin();
    await wall({bonus:true,complete});
  }
  if(save.openStage==='vent')await vent({bonus:true,complete});
  const aside=TALE[save.prog];
  if(aside==='cs1'&&save.colinDeal!==undefined&&!save.met.colin){
    await say('co3');
    save.met.colin=1;
  }
  // Don't claim a search or two fake voices that never happened. Existing
  // saves predate that memory and retain the original story.
  if(aside&&!(aside==='cs5'&&save.openHeard.search===0)&&
      !(aside==='cs6'&&save.openHeard.voices===0)){
    await say(aside);
    if(aside==='cs3')save.openHeard.dave=1;
  }
  nextOpenScene();
}
async function tour() {
  mode('skip');
  let arriving=true;
  if(!save.prog&&!save.met.openIntro&&!save.rematch){
    music(null);
    await warm([...FX('intro'),'i1'],true);
    fx('drumroll',{g:.4});await wait(1);
    await say('i1');
    fx('c_cheer',{mode:'bed',g:.46});

  }
  for(;;){
    if(save.prog===FOES.length)return ending();
    if(save.openStage){
      await openInterlude();
      // An optional broadcast from the city you're about to enter. The
      // sponsor gets the hour just as the player leaves the checkpoint.
      const radio=({
        1:['ci1','ci2'],2:['ci3','ci4'],3:[pick(['r2','r3'])],4:['ci5','ci6'],
        5:['r5'],6:['r10'],7:['r4'],8:['r6'],9:['r9']
      })[save.prog]||[];
      if(!await afterMatch(false,radio))return;
    }
    const i=save.prog,retry=save.rematch===FOES[i].id;
    let shot=null;
    const win=await match(i,{
      again:retry,resume:retry&&arriving,
      onMiss:save.old?null:flight=>{shot=flight;},
      tournament:true,
      onResult:won=>recordOpenResult(i,won)
    });
    arriving=false;
    mode('skip');
    if(win){
      if(retry&&i<9&&!save.met.comeback){
        save.met.comeback=1;
        store();
        await say('k_win2');
      }
    }else{
      if(save.old)await say('k_old');
      else if(!save.met.firstLoss){
        save.met.firstLoss=1;
        store();
        await say('k_lose2');
      }
      if(!await afterMatch(!save.old,[],shot))return;
    }
  }
}
// One last game with Colin. No score, no sudden test to pass. A straight
// return comes back to the last paddle position. Steering, banks and a timed
// smash still change the actual flight. A miss simply ends the exchange.
async function colinRally() {
  music(null);
  place('a_sla',.3);
  PB.setSpace('sla');
  PB.places?.arrive('sla',{coda:true});
  mode('game',['Left',HIT,'Right','']);
  let turns=0,ears;
  const c=newCourt({
    T:1.63,w:.34,smashWin:.22,crates:false,furyRate:0,
    say:(event,data)=>{if(event!=='point')ears.on(event,data);}
  });
  c.board=0;c.label='Colin and the paddle';
  c.them=()=>{};
  c.atThem=b=>{
    c.q.x=b.x;
    b.y=1;b.t=0;b.smash=false;b.vy=-1/c.T;
    b.vx=(c.p.x-b.x)/c.T;
    ears.on('back',{b});
    if(++turns===3)c.live=false;
  };
  ears=new Ears(c,{skin:'sch'});
  AP.coachLine=PONG_SWING?'t9':'t7b';
  AP.onRepeat=reviewLiveRule;
  hands(c);
  try {
    c.serve(false);
    Object.assign(c.balls[0],{x:c.p.x,vx:0});
    await until(()=>!c.live);
    c.balls=[];
    await wait(.28);
  } finally {
    PB.places?.leave('sla');
    ears.end();
    if(C===c){AP.coachLine=AP.onRepeat=null;C=null;onTap=null;hud();mode('skip');}
  }
  if(c.hits)await say('fx',{at:[.25,-1]});
}
async function ending() {
  mode('skip');
  await warm([
    ...FX('final'),...FX('practice'),'u_shop','b_sch',PONG_SWING?'t9':'t7b','a_sla',...V_OF('f'),
    ...(PB.places?.assets('sla')||[]),...(PB.places?.assets('ending')||[])
  ],true);
  await calm('u_mum','a_cln',.3);
  if(!['person','plank','credits'].includes(save.openStage)){
    fx('scream',{x:1,z:-2,g:.4});
    await wait(1);
    await say(save.openReturns.cln===400?'f1':'f_form');
    fx('stamp',{x:0,z:-1.5,g:1});
    await wait(.7);
    await say('f2','f3');
    const key=await spokenChoice(['f4'],{labels:['Person','Repeat','Paddle','']});
    nextOpenScene(key==='L'?'person':'plank');
    mode('skip');
    await wait(.14);
  }
  if(save.openStage==='person'){
    fx('slowup',{g:.5});
    await wait(1.3);
    fx('crash',{x:1,z:-1,g:.3});
    await say('fp1','fp2');
    if(save.colinDeal){colinBounce();await wait(.68);}
    music('u_shop',.35);
    if(AP.walkAway)await AP.walkAway();
    else for(let i=0;i<6;i++){
      const lead=i%2===0;
      fx('step',{x:i*.43+(lead?-.14:.14),y:-1,z:-.5-i*.78,rate:lead ? .95 : 1.04,g:.8});
      await wait(i===3 ? .74 : lead ? .44 : .49);
      if(i===3){fx('bump',{x:2,z:-3,g:.75});await wait(.42);}
    }
    await say('fp3');
    trophy('person');
    nextOpenScene('credits');
  }else if(save.openStage==='plank'){
    if(save.colinDeal){colinBounce();await wait(.68);}
    await say('fw1','fw2');
    await colinRally();
    PB.places?.outside();
    await say('fw3');
    PB.places?.leave('outside');
    trophy('plank');
    nextOpenScene('credits');
  }
  await calm('u_menu','a_cln',.4);
  fx('c_cheer',{mode:'bed',g:.5});
  if(save.com)await say('fz1','fz2');
  await say('fz3');
  restartOpen();
  await giveTrophies();
  await wait(.6);
}

// ---------------------------------------------------------------- endless
const lifeLines=['x_last','status_two','status_three'];
const scoreWithLives=(score,lives)=>lives>0?['c_score',...numberLines(score),lifeLines[lives-1]]:null;
const endlessRules=[
  ['x_far','sheep','phase_far_0'],['x_mau','butter','phase_mau_0'],
  ['x_sla','turbo','phase_sla_0'],['x_don','gear','phase_don_1'],
  ['x_sis','hush','phase_sis_1'],['x_dir','decoy','phase_dir_0'],
  ['x_tiny','tiny','h_tiny'],['x_mad','drunk','h_drunk'],['x_two','two','phase_off_0']
];
function nextEndlessRule(c){
  if(c.rule)return null;
  if(!c.deck.length)c.deck=[...endlessRules];
  const pool=c.deck.filter(rule=>rule!==c.previousRule);
  const next=pool[Math.floor(c.rand()*pool.length)];
  c.deck.splice(c.deck.indexOf(next),1);
  c.previousRule=next;
  return next;
}
async function endless(){
  C=null;hud();mode('skip');
  await PB.getPack('end');
  await warm([
    ...FX(),...specialAudio(save.eq),...V_OF('x'),...lifeLines,'a_end','b_end',...numbers,
    'c_new','c_best','c_score',...seq('o',12),'k_streak','k_fury'
  ],true);
  music(null);
  place('a_end',.82);
  PB.setSpace('end');
  if(!save.met.endlessIntro){
    await say('x1','x_hi');
    save.met.endlessIntro=1;store();
  }
  const D=DIFF[save.diff];
  let lives=3,last=null;
  const c=newCourt({
    localRules:true,holdBetweenPoints:true,T:2.4*D.T,f:{},deck:[],
    opp:{w:3,spd:1.2,err:.1,smash:.06,mean:.4},say:on
  });
  c.board=0;
  c.scoreReview=()=>scoreWithLives(c.hits,lives);
  c.currentRule=()=>c.rule?.[2]||instruction('t_quick',c.assist);
  AP.onRepeat=reviewLiveRule;
  const label=()=>{
    c.label=c.hits+(c.hits===1?' hit, ':' hits, ')+lives+(lives===1?' life':' lives');
    hud();
  };
  label();
  const ears=new Ears(c,{skin:'end',ow:.5,spark:save.up.e?2:1});
  // Baz normally covers the whole court. Let a goose chase him off his
  // mark for a few shots, so this special can buy an actual breather.
  c.atThem=b=>{
    c.ai.w=c.goose>0 ? .30 : 3;
    Court.prototype.atThem.call(c,b);
  };
  function on(e,d){
    ears.on(e,d);
    if(e==='point')last=d;
    if(e!=='hit')return;
    label();
    c.T=Math.max(1.52,2.4*Math.pow(.99,c.hits))*D.T;
    if(c.hits>=40)trophy('endless');
    if(c.hits%8===0){
      // The eighth return is still the player's shot. Keep its direction,
      // clear the retiring pitches and plan only the new return rule.
      c.rule=nextEndlessRule(c);
      c.f=c.rule?{[c.rule[1]]:1}:{};
      c.coin=false;
      c.turboFrom=c.hits;
      c.balls=[d.b];
      d.b.bonus=false;
      d.b.id=0;
      c.rulePending=d.b;
    }else if(c.hits===15){
      ears.queue('x_b2',{at:[0,-3.6],g:1.18,validFor:.48});
    }
  }
  async function announce(){
    // The ordinary just-late smash window still belongs to this return.
    // After that, pressing the same key can only skip the announcement.
    await wait(.11+(c.lastHit?.cueDelay||0));
    const release=holdCourt(c,ears);
    c.lastHit=null;
    onTap=null;
    mode('skip');
    await wait(.10);
    // Baz has worked forty returns without a break. Leave the next
    // rule last so that it is the one thing the listener needs to retain.
    if(c.hits===40||c.hits===96)await say(c.hits===40?'x_b1':'x_b4',{gap:.16});
    const line=c.rule?.[0]||'x_none';
    await say(line,{gap:.12,at:[0,-1.2]});
    if(c.f.butter)fx('butter',{g:.42});
    if(c.f.two){
      // Pair the current outbound shot with a second, high-pitched
      // approach. A lost life still serves both until the next switch.
      c.addServe(false,.25);
    }
    c.rulePending=null;
    mode('game');
    release();
  }
  try{
    while(lives){
      mode('game');
      last=null;
      hands(c);
      c.serve(false);
      while(!last){
        await until(()=>last||c.rulePending);
        if(c.rulePending)await announce();
      }
      onTap=null;
      mode('skip');
      if(last.who===1){
        lives--;label();
        fx('c_aww',{mode:'bed',g:.32});
        if(!lives)break;
        await wait(.65);
        await say(lives===1?'x_last':'x_life');
      }else await wait(.4);
    }
  }finally{
    ears.end();
    if(C===c){onTap=null;AP.onRepeat=null;C=null;hud();}
  }
  const best=c.hits>save.end;
  if(best)save.end=c.hits;
  earn(Math.floor(c.hits/5));
  await wait(.65);
  await say('x_over','c_score');
  await num(c.hits);
  if(best){await say('c_new');fx('c_cheer',{mode:'bed',g:.5});}
  else {await say('c_best');await num(save.end);}
  await wait(.6);
}

// ---------------------------------------------------------------- the wall: fifteen bricks, five columns, one Gary
const brickX=i=>-.8+i*.4;
class Wall extends Court {
  constructor(o) { super(o); this.wallMode=true; this.build(); }
  build() { this.br=[3,3,3,3,3];this.dry=0; }
  get left() { return this.br.reduce((a,b)=>a+b,0); }
  returnAngle(offset,steer,quality,smash){
    // With no direction held the recovery rebound comes back square.
    // A deliberate nudge still moves about one column, two for a smash.
    // By contact, halfway to an edge is one column over and the edge is two.
    if(!this.steers)return clamp(offset,-1,1)*.80;
    if(this.dry<2&&!steer)return super.returnAngle(offset,steer,quality);
    return clamp(offset,-1,1)*.105+steer*(smash ? .76 : .38);
  }
  atThem(b) {
    b.y=1;b.t=0;
    if(b.smash)this.say('punch',b);
    // A graze helps with the last few bricks. Don't collapse a column
    // across the room just because the listener has missed several times.
    const edge=this.left<=3 ? .30 : .20;
    const columns=[0,1,2,3,4].filter(i=>this.br[i])
      .sort((i,j)=>Math.abs(b.x-brickX(i))-Math.abs(b.x-brickX(j)));
    const i=columns[0],hit=Math.abs(b.x-brickX(i))<=edge+1e-8;
    const n=b.smash?2:1;
    b.vy=-this.base;
    b.vx=clamp(b.vx,-.9,.9)*.8+this.r(-.25,.25);
    b.smash=false;
    this.rally++;
    if(hit){
      this.dry=0;
      const m=Math.min(n,this.br[i]);
      this.br[i]-=m;
      this.releaseTime(b);
      this.say('brick',{i,m});
    }else{
      this.dry++;
      // A missed column is still a bare-wall impact. After two, rebound
      // towards a surviving neighbour, so a square return can get there.
      // Once the rebound is heard it follows exactly the same forecast.
      if(this.dry>=2)b.vx=(brickX(i)-b.x)*-b.vy;
      this.releaseTime(b);
      this.say('blank',{x:b.x,hint:this.dry>=2?i:null});
    }
  }
  special() { if(!this.live)return false;this.say('shout');return true; }
}

// A player-requested listening break or an unavoidable new rule has its
// own quiet turn. Suspend only the court. A normal Pause, Quit or tab
// interruption still belongs to the game clock and cancels the scene.
function holdCourt(c,ears) {
  PB.ticks.delete(ears.tick);
  c.live=false;
  priority(0);
  ears.reactions.length=0;
  if(ears.speech&&!ears.speech.dead)ears.speech.stop(.05);
  ears.speech=null;
  for(const state of ears.guides.values())ears.stopGuide(state);
  for(const k of [...ears.rolls.keys()])ears.drop(k);
  return ()=>{
    if(C!==c)return;
    c.live=true;
    for(const b of c.balls)ears.nb.delete(b);
    PB.ticks.add(ears.tick);
    hands(c);
  };
}

async function wall(o={}) {
  C=null;hud();mode('skip');
  await PB.getPack('wal');
  await warm([...FX('wall'),...V_OF('w'),'a_wal','b_wal',...numbers,'c_new','c_best','c_score',
    'k_streak','t_place',...lifeLines],true);
  music(null);
  place('a_wal');
  PB.setSpace('wal');
  if(!save.met.wallIntro){
    // The rest waits until the player has had a go. See the end of a life below.
    await say('w1','w2');
    save.met.wallIntro=1;
    store();
  }
  const D=DIFF[save.diff];
  let lives=3,tot=0,last=false,clear=false,scan=false,nextVoice=0;
  const c=C=new Wall({
    localRules:true,holdBetweenPoints:true,T:2.3*D.T,w:D.w*1.12,spd:1.8,smashWin:D.smashWin,
    crates:false,furyRate:0,assist:save.assist,say:on
  });
  c.board=0;
  c.scoreReview=()=>scoreWithLives(tot,lives);
  c.currentRule=()=>c.dry>=2?'t_place':'w4';
  AP.onRepeat=reviewLiveRule;
  const label=()=>{
    c.label=c.left+(c.left===1?' brick, ':' bricks, ')+lives+(lives===1?' life':' lives');
    hud();
  };
  label();
  const ears=new Ears(c,{skin:'wal',ow:0,spark:save.up.e?2:1});
  const residents=['wo1','wo8','wo3','wo5','wo6'];
  const spoken=new Set();
  function on(e,d) {
    ears.on(e,d);
    if(e==='point')last=true;
    if(e==='brick'){
      tot+=d.m;
      label();
      const p=ears.far(brickX(d.i));
      fx('brick'+Math.floor(rnd(0,3)),{...p,g:.9});
      fx('note'+d.i,{...p,g:.8});
      if(d.m>1)fx('note'+d.i,{...p,g:.5,rate:1.5,at:now()+.10});
      if(!c.left){
        clear=true;c.live=false;c.balls=[];
      }else if(now()>=nextVoice&&!spoken.has(d.i)){
        // Keep the speaker's home in one column. The load-bearing brick
        // only protests when the whole central column comes down.
        const line=residents[d.i];
        if(d.i!==2||!c.br[2]){
          spoken.add(d.i);
          nextVoice=now()+6;
          ears.queue(line,{at:[p.x,p.z],g:1.15,validFor:.35});
        }
      }
    }
    if(e==='blank'){
      fx('wallk',{...ears.far(d.x),g:.7,rate:.7});
      if(d.hint!==null)fx('note'+d.hint,{...ears.far(brickX(d.hint)),at:now()+.18,g:.54});
    }
    if(e==='shout'){
      scan=true;
      c.listening=true;
      c.live=false;
    }
  }
  async function rollCall(){
    const release=holdCourt(c,ears);
    let done=false;
    const leave=k=>{if(k==='A'||k==='U')done=true;};
    onTap=leave;
    mode('skip',['','Continue','','']);
    try{
      await until(()=>done,.12);
      for(let i=0;i<c.br.length&&!done;i++)if(c.br[i]){
        const p=ears.far(brickX(i),2.5),line='wl'+(i+1);
        fx('note'+i,{...p,g:.56});
        await until(()=>done,.12);
        if(done)break;
        const words=L[line][1]+' · '+c.br.map(n=>n||'–').join('   ');
        const duration=bark(line,{at:[p.x,p.z],g:1.12,scripted:true,words});
        const voice=[...PB.srcs].find(s=>s.id===line&&!s.dead);
        await until(()=>done,Math.max(.18,duration)+.07);
        if(done&&voice&&!voice.dead)voice.stop(.04);
      }
      await wait(.12);
    }finally{
      if(onTap===leave)onTap=null;
    }
    scan=false;c.listening=false;
    mode('wall');
    release();
  }
  try{
    for(;;){
      last=clear=false;
      mode('wall');
      hands(c);
      c.serve(true);
      while(!last&&!clear){
        await until(()=>last||clear||scan);
        if(scan)await rollCall();
      }
      onTap=null;
      mode('skip');
      if(clear){
        fx('jwin',{g:.5});
        trophy('wall');
        if(o.bonus)break;
        await wait(1);
        c.build();
        c.T=Math.max(1.6*D.T,c.T*.86);
        label();
        await say('w_clr');
      }else{
        lives--;label();
        if(!lives)break;
        await wait(.8);
        if(!save.met.wallAim){
          await say('t_place');
          save.met.wallAim=1;store();
        }else if(!save.met.wallNotes){
          await say('w3','w4');
          save.met.wallNotes=1;store();
        }
      }
    }
  }finally{
    ears.end();
    if(C===c){AP.onRepeat=null;onTap=null;C=null;hud();}
  }
  const best=tot>save.wall;
  if(!o.bonus&&best)save.wall=tot;
  o.complete?.();
  earn(Math.ceil(tot/3));
  await wait(clear?1:.8);
  await say(o.bonus?'w_end':'w_drop');
  if(!o.bonus){
    await say('c_score',{gap:0});
    await num(tot);
    if(best)await say('c_new');
    else {await say('c_best',{gap:0});await num(save.wall);}
    await giveTrophies();
  }
}

// ---------------------------------------------------------------- be the ball
function ventRoute(){
  // The first few bends teach both sides and the centre. Build the route
  // before Colin enters. None of the paddles follows the listener.
  const turns=[-1,1,-1,0,1,0];
  const fill=()=>{
    const lanes=[-1,0,1];
    while(lanes.length){
      const choices=lanes.filter(x=>turns.at(-1)!==x);
      const lane=pick(choices.length?choices:lanes);
      turns.push(lane);
      lanes.splice(lanes.indexOf(lane),1);
    }
  };
  while(turns.length<20)fill();
  const side=Math.random()<.5?-1:1;
  return turns.slice(0,20).map((lane,i)=>{
    if(i===12)return [-1,1];
    if(i===15)return [0,side];
    if(i===18)return [0,-side];
    return [lane];
  });
}
async function vent(o={}) {
  C=null;hud();mode('skip');
  await PB.getPack('vent');
  await warm([...FX('vent'),...V_OF('b').filter(k=>k!=='bis'),'a_vent','c_score',...lifeLines,
    ...Array.from({length:21},(_,n)=>numberLines(n)[0])],true);
  music(null);
  place('a_vent',.78);
  PB.setSpace('vent');
  if(!save.met.ventIntro){
    await say('b1','b2','b3','bq');
    save.met.ventIntro=1;
    store();
  }
  const D=DIFF[save.diff],route=ventRoute(),w=.44;
  const me=C={x:0,dir:0,label:'You are the ball',live:false,board:0,bumps:0,passed:0};
  me.scoreReview=()=>scoreWithLives(me.passed,3-me.bumps);
  const wind=play('roll',{x:0,z:1,loop:true,g:.22});
  const reactions=new Set();
  AP.onRepeat=reviewLiveRule;
  AP.coachLine='b2';
  const comment=async line=>{
    if(!line||reactions.has(line)||!PB.getMix().speech)return;
    reactions.add(line);
    mode('skip');
    wind.g=.10;
    await say(line,{gap:.18});
    wind.g=.22;
  };
  try{
    for(let i=0;i<route.length&&me.bumps<3;i++){
      const lanes=route[i],gs=lanes.map(n=>n*.84),pair=lanes.length===2;
      const T=Math.max(pair?1.74:1.40,2.6-i*.065)*(.6+.4*D.T);
      mode('ball');
      me.label='You are the ball. '+(route.length-i)+' to go. '+me.bumps+' of 3 bumps.';
      me.currentRule=()=>lanes.includes(0)?['b2','b3']:'b2';
      me.live=true;hud();
      // A stable pitch for each lane survives the approach. Set the very
      // first sample in the correct direction, even after a long pause.
      const position=(x,progress)=>{
        const delta=x-me.x;
        const a=clamp(delta*1.52,-1.5,1.5),distance=6-5*progress;
        return {x:Math.sin(a)*distance,z:-Math.cos(a)*distance,
          bal:clamp(delta*.58,-.68,.68),g:(.56+.68*progress)*(pair ? .82 : 1)};
      };
      const rates=lanes.map(n=>n<0 ? .77 : n>0 ? 1.29 : 1);
      const hums=gs.map((x,k)=>play('hum',{...position(x,0),loop:true,rate:rates[k],wet:.09,cue:true}));
      const t0=now();
      let progress=0;
      AP.showGate?.({lanes,x:me.x,progress});
      const go=(dt,t)=>{
        me.dir=side();
        // The outer hum must stay on its own side even when the player
        // hugs the duct. Holding one side forever used to clear all 20.
        me.x=clamp(me.x+me.dir*1.85*dt,-.76,.76);
        progress=clamp((t-t0)/T,0,1);
        AP.hook?.(me,dt,gs,w);
        if(progress>0)AP.showGate?.({lanes,x:me.x,progress});
        hums.forEach((h,k)=>{
          Object.assign(h,position(gs[k],progress));
          h.speed(rates[k]*(1+progress*.22));
        });
        wind.x=me.dir*-.62;
      };
      PB.ticks.add(go);
      try{
        await until(()=>progress>=1);
      }finally{
        PB.ticks.delete(go);
        for(const h of hums)h.stop(.08);
        AP.showGate?.(null);
        wind.x=0;
        me.live=false;
      }
      const nearest=gs.reduce((a,b)=>Math.abs(a-me.x)<Math.abs(b-me.x)?a:b);
      const distance=Math.abs(nearest-me.x);
      if(distance<w){
        me.bumps++;
        fx('thud1',{g:.8});
        fx('hit0',{g:.45});
        buzz(100);
        if(me.bumps<3){
          await wait(.21);
          await comment(me.bumps===1?'bh1':'bh2');
        }
      }else{
        const threaded=pair&&gs[0]*gs[1]<0;
        for(const x of threaded?gs:[nearest]){
          fx('whoosh5',{x:x>me.x?1:-1,z:0,g:threaded ? .58 : .86,rate:threaded&&x<0?1:1.2});
        }
        me.passed++;
        count('gates');
        await wait(.17);
        // Let the complete reaction finish before the next obstacle.
        // “Through the gap” only belongs to a real pair on either side.
        if(i===9)await comment('b_fast');
        else if(threaded)await comment('bg3');
        else if(i===5&&!reactions.has('bg1'))await comment('bg4');
        else if(i<5&&distance<w+.16)await comment('bg1');
      }
    }
  }finally{
    wind.stop();
    if(C===me){AP.onRepeat=AP.coachLine=null;C=null;hud();mode('skip');}
  }
  o.complete?.();
  if(me.bumps<3){
    trophy('vent');
    fx('jwin',{g:.5});
    earn(8);
    await say(clip('b_end_dialogue','bq'));
  }else{
    store();
    await say('b_dead');
  }
  if(!o.bonus)await giveTrophies();
}

// ---------------------------------------------------------------- silly rules
const houseKeys=['goose','two','tiny','fast','drunk','hush','flip','butter','sheep','col'];
function houseRules(id,f){
  const builtin={
    far:['sheep','phase_far_0'],mau:['butter','phase_mau_0'],
    sla:['turbo','phase_sla_0'],don:['gear','phase_don_1'],
    meg:['gap','phase_meg_0'],sis:['hush','sis_h'],off:['frisk','off_h'],
    dir:['decoy','phase_dir_0'],mum:['lie','phase_mum_0']
  }[id];
  const lines=[];
  if(builtin&&f[builtin[0]])lines.push(builtin[1]);
  for(const key of houseKeys){
    if(!f[key]||key===builtin?.[0]||(key==='two'&&id==='off'&&f.frisk))continue;
    lines.push('h_'+key);
  }
  if(!lines.length)lines.push(instruction('t_quick'));
  return lines;
}
async function house(){
  await warm([...FX('menu'),...V_OF('h_'),'h1','h2',...V_OF('n_'),'m_back','coin'],true);
  let at=0;
  for(;;){
    mode('skip');
    await say('h1');
    const available=FOES.slice(0,Math.max(1,save.best));
    const [r,i]=await menu([...available.map((f,j)=>['n_'+f.id,j]),['m_back','back']],{back:1,at});
    if(typeof r!=='number')return;
    at=i;
    const F=FOES[r],on={...F.f},layout=['Left','Toggle','Right','Start'];
    mode('skip');
    await say('h2');
    let ix=0,start=false,changed=false;
    for(;;){
      const key=houseKeys[ix];
      const rows=key?['h_'+key,on[key]?'h_on':'h_off']:['m_back'];
      const selected=houseKeys.filter(k=>on[k]);
      const order=changed?[...rows].reverse():rows;
      changed=false;
      const text=()=>{
        $('cap').textContent=rows.map(id=>L[id][1]).join(' ');
      };
      $('menuPosition').textContent=(ix+1)+' / '+(houseKeys.length+1)+' · '+selected.length+' on';
      const choice=await spokenChoice(order,{
        layout:'menu',keys:['L','R','A','U'],caption:text,
        labels:key?layout:['Left','Back','Right','Start']
      });
      if(choice==='U'){
        start=true;
        fx('ok',{g:.45});
        break;
      }
      if(choice==='A'){
        if(!key){fx('back',{g:.5});break;}
        on[key]=!on[key];
        changed=true;
        if(key==='two'&&!on.two)on.frisk=0;
        else if(key==='two'&&F.f.frisk)on.frisk=1;
        fx(on[key]?'coin':'back',{g:.36});
      }else{
        const n=houseKeys.length+1;
        ix=(ix+(choice==='L'?-1:1)+n)%n;
        fx('move',{x:choice==='L' ? -.8 : .8,z:-.7,g:.48,rate:.8+.5*ix/n});
      }
    }
    if(!start)continue;
    // The Open's rules, trophies for clearing it and equipment remain
    // independent. A replay keeps these exact house rules.
    let replay=false;
    do{
      await match(r,{house:true,f:on,again:true,mute:true,replay,
        onResult:win=>earn(win?5:1)});
      replay=true;
    }while(await afterMatch(true));
    return;
  }
}

// ---------------------------------------------------------------- headphone and ear-specific calibration
async function calibrate(){
  C=null;
  hud();
  mode('skip');
  music(null);
  place(null);
  await warm([...FX('menu'),'hp','b_sch','cal_pick','cal_good','cal_bad'],true);
  PB.setRoom(.3,.08,5500);
  await say('hp',{gap:0});
  const order=Math.random()<.5?[-1,1]:[1,-1];
  AP.coachLine='cal_pick';
  try{
    for(const expected of order){
      for(;;){
        mode('skip');
        await say('cal_pick',{gap:0});
        mode('menu',['Left','Repeat tone','Right','Back']);
        let chosen=false,source,next;
        const tone=()=>{
          source?.stop(.025);
          source=fx('b_sch',{mode:'world',x:expected*1.6,z:-.25,g:.85,wet:0,cue:true});
          next=now()+1.05;
        };
        lastAsk=tone;
        const pulse=(dt,t)=>{if(t>=next)tone();};
        PB.ticks.add(pulse);
        tone();
        try{
          while(!chosen){
            const k=await ask(['L','R','A','U']);
            if(k==='U')return false;
            if(k==='A')tone();
            else chosen=k;
          }
        }finally{
          PB.ticks.delete(pulse);
          source?.stop(.04);
          if(lastAsk===tone)lastAsk=null;
        }
        if((chosen==='L'?-1:1)===expected){
          fx('ok',{g:.36});
          await wait(.34);
          break;
        }
        mode('skip');
        await say('cal_bad',{gap:0});
      }
    }
    save.calibrated=1;
    store();
    mode('skip');
    await say('cal_good',{gap:0});
    return true;
  }finally{
    if(AP.coachLine==='cal_pick')AP.coachLine=null;
  }
}

// Everybody tells near from far, and front from behind, by the shape of their own ears. Three rounds, two
// pairs of measured ears in each, and the pair that wins is worn in every match from then on.
async function findEars(){
  C=null;
  hud();
  mode('skip');
  music(null);
  place(null);
  await warm([...FX('menu'),...V_OF('ears_')],true);
  let test=null;
  if(PB.inEngine()&&globalThis.PBEars)
    try{test=await PBEars.find(PB.ctx,{out:PB.earOut()});}catch{test=null;}
  if(!test){await say('ears_none',{gap:0});return false;}
  AP.coachLine='ears_how';
  try{
    await say('ears_how',{gap:0});
    while(!test.done){
      const heard=new Set();
      let on=0;
      const wear=async i=>{on=i;heard.add(i);await test.play(i);};
      mode('menu',['First ears','These ones','Second ears','Back']);
      const again=()=>{wear(on);};
      lastAsk=again;
      try{
        await wear(0);
        for(;;){
          const k=await ask(['L','R','A','U']);
          if(k==='U')return false;
          if(k!=='A')await wear(k==='R'?1:0);
          // Nobody can choose between two pairs having heard one.
          else if(heard.size<2)await wear(1-on);
          else break;
        }
      }finally{if(lastAsk===again)lastAsk=null;test.stop();}
      test.choose(on);
      fx('ok',{g:.36});
      mode('skip');
      await wait(.34);
      if(!test.done)await say(test.round===test.of?'ears_last':'ears_next',{gap:0});
    }
    await AP.woreEars?.();
    await say('ears_done',{gap:0});
    return true;
  }finally{
    if(!test.done){test.cancel();PB.fitHead();}
    if(AP.coachLine==='ears_how')AP.coachLine=null;
  }
}

// A single recording in both channels avoids one player having a louder
// ball. The direction is legible through pitch and rhythm in one ear.
const ear=(i,id,options)=>fx(id,{mode:'ear',pan:i?1:-1,...options});
function duoTone(i,side){
  if(side<0)return [ear(i,'b_sch',{g:.66,rate:.68})];
  if(side>0)return [
    ear(i,'b_sch',{g:.62,rate:1.5}),
    ear(i,'b_sch',{g:.48,rate:1.5,at:now()+.087})
  ];
  return [ear(i,'b_sch',{g:.58,rate:1})];
}
function duoBoard(c,show){
  resetHands();
  C=show?c:null;
  $('duo').hidden=!show;
  $('pad').hidden=show;
  if(show)$('cap').textContent='';
  else mode('skip');
  hud();
}
const calibrationLines=PONG_SWING?['cal_two']:['cal_ears'];
async function duoCalibration(){
  music(null);
  place(null);
  mode('skip');
  C=null;
  await warm([...FX('duo'),'b_sch','d2','d3',...calibrationLines,'cal_press','cal_try','cal_done'],true);
  await say('d2','d3',...calibrationLines,{gap:0});
  const c=new Duo();
  c.calibrating=true;
  c.board=0;
  c.currentRule=()=>calibrationLines;
  duoBoard(c,true);
  try{
    for(let i=0;i<2;i++){
      for(;;){
        c.calibrationInput=null;
        c.calibrationArmed=false;
        c.label='Player '+(i+1)+' · '+(i?'right':'left')+' ear';
        hud();
        $('cap').textContent=captions()?'One low beep means left. Two high beeps mean right. '+(PONG_SWING?'Swing at the sparkle.':'Then press Left or Right.'):'';
        duoTone(i,-1);
        await wait(.56);
        duoTone(i,1);
        await wait(.56);
        duoTone(i,0);
        ear(i,'spark',{g:.42});
        c.calibrationArmed=true;
        let again=false;
        AP.onRepeat=()=>{again=true;return true;};
        try{
          await until(()=>again||c.calibrationInput!==null,12);
        }finally{
          AP.onRepeat=null;
          c.calibrationArmed=false;
        }
        if(again)continue;
        if(c.calibrationInput===i){
          ear(i,'ok',{g:.42});
          await wait(.48);
          break;
        }
        await say('cal_try',...(PONG_SWING?[]:['cal_press']),{keep:1,gap:0});
      }
    }
    save.duoCalibrated=1;
    store();
  }finally{
    c.calibrating=false;
    c.calibrationInput=null;
    if(C===c)duoBoard(c,false);
  }
  await say('cal_done',{gap:0});
  return true;
}

// One private timing cue in the receiver's ear. Once the shot turns round,
// cancel any pending second beep, even on an early return or late frame.
class DuoGuide {
  constructor(){this.leg=-1;this.sources=[];}
  stop(){
    for(const s of this.sources)s.stop(.018);
    this.sources=[];
    this.leg=-1;
  }
  frame(c,t){
    const aim=c.incoming();
    if(!aim){this.stop();return;}
    const {player:i,aligned,error,seconds,leg}=aim;
    const remaining=seconds-PB.cueLead();
    const side=aligned?0:Math.sign(error);
    if(this.leg!==leg){
      this.stop();
      this.leg=leg;
      this.next=0;
      this.side=null;
      this.last=-1;
      this.warning=false;
      this.sharp=false;
      this.step=0;
    }
    this.sources=this.sources.filter(s=>!s.dead);
    if(this.side!==null&&side!==this.side){
      for(const s of this.sources)if(s.startedAt>t)s.stop(.009);
    }
    if(PONG_SWING&&remaining<=.40&&!this.warning){
      this.warning=true;
      if(remaining>.24)this.sources.push(ear(i,'heart',{g:.31,rate:2.18,slice:.45,cue:true}));
    }
    if(PONG_SWING&&remaining<=.18&&!this.sharp){
      this.sharp=true;
      if(aligned)this.sources.push(ear(i,'spark',{g:.54,rate:1.8}));
      else this.sources.push(...duoTone(i,side));
      return;
    }
    if(remaining<(PONG_SWING?.32:.16)||t-this.last<.115)return;
    // The part of the paddle under the ball, by the sparkle's pitch: low goes left, high goes right.
    const part=PONG_STEER||!aligned?0:Math.max(-1,Math.min(1,error/c.w)),step=Math.round(part*2);
    if(t>=this.next||this.side!==side||this.step!==step){
      this.sources.push(...duoTone(i,side));
      if(aligned&&(this.side!==0||this.step!==step))this.sources.push(ear(i,'spark',{g:.41,rate:1+.25*part}));
      this.step=step;
      this.last=t;
      this.side=side;
      this.next=t+.152+.17*Math.min(1,seconds/2);
    }
  }
}

async function duo(){
  mode('skip');
  C=null;
  music(null);
  place(null);
  if(!save.duoCalibrated)await duoCalibration();
  await warm([...FX('duo'),'b_sch','d2','d4','d_l','d_r','d_wl','d_wr',...Object.keys(PB.index.scores).filter(k=>/^sc\d\d$/.test(k))],true);
  await say('d4',{gap:0});
  const guide=new DuoGuide();
  let winner=null;
  const c=new Duo((event,d)=>{
    if(event==='swing')ear(d,'swoosh',{g:.5});
    if(event==='hit'){
      guide.stop();
      ear(d[0],d[1]?'smash':'thud0',{g:d[1]?.95:.81});
    }
    if(event==='point'){
      guide.stop();
      winner=d;
      ear(d,'up',{g:.46});
      ear(1-d,'down',{g:.46});
    }
  });
  c.currentRule=()=>'d2';
  c.label='Left ear · Right ear';
  const repeatDuo=()=>{
    if(c.live){
      pause('review');
      reviewRule();
    }
    return true;
  };
  AP.onRepeat=repeatDuo;
  const tick=(dt,t)=>{c.step(dt);guide.frame(c,t);hudTick();};
  duoBoard(c,true);
  PB.ticks.add(tick);
  let to=0;
  try{
    while(Math.max(...c.score)<5){
      winner=null;
      $('cap').textContent='';
      c.serve(to);
      await until(()=>winner!==null);
      hud();
      to=1-winner;
      await wait(.57);
      await say(winner?'d_r':'d_l',{gap:.06});
      if(Math.max(...c.score)<5)await say('sc'+c.score.join(''),{gap:.22,centred:true});
    }
  }finally{
    if(AP.onRepeat===repeatDuo)AP.onRepeat=null;
    PB.ticks.delete(tick);
    guide.stop();
    if(C===c)duoBoard(c,false);
  }
  fx('jwin',{g:.6});
  await wait(.8);
  await say(c.score[0]>c.score[1]?'d_wl':'d_wr');
}
function duoPress(i,k,down){
  const c=C;
  if(AP.paused||!c?.duo)return;
  if(c.calibrating){
    if((k==='A'||!PONG_SWING)&&down&&c.calibrationArmed&&c.calibrationInput===null)c.calibrationInput=i;
    return;
  }
  if(k==='A'){
    if(down)c.swing(i);
    return;
  }
  if(down)c.p[i].d=k;
  else if(c.p[i].d===k)c.p[i].d=0;
}

// ---------------------------------------------------------------- starting, pausing, stopping
let life=0, pauseFocus=null, resuming=0, nextAttempt=0, quitting=false,lastReview='';
function pauseLine(){
  const id=typeof C?.currentRule==='function'?C.currentRule():AP.coachLine;
  if(Array.isArray(id))return id.length&&id.every(k=>L[k])?id:null;
  return id&&L[id]?id:null;
}
AP.updatePauseRule=()=>{
  PB.stopPrompt();
  $('hearRule').hidden=!pauseLine();
  lastReview=$('ruleText').textContent='';
};
const promptReads=new WeakMap();
function pausedCaption(id){
  if(!Array.isArray(id))return L[id][1];
  const words=[];
  let prev;
  for(const k of id){
    const spoken=k==='nh'?'hundred and':L[k][1];
    const number=/^n(?:\d\d|hx?)$/.test(k);
    if(number&&prev){
      const join=/^n[2-9]0$/.test(prev)&&/^n0[1-9]$/.test(k)?'-':' ';
      words[words.length-1]=words.at(-1).replace(/\.$/,'')+join+spoken.toLowerCase();
    }else words.push(spoken);
    prev=k;
  }
  return words.join(' ');
}
async function pauseRead(id,button){
  if(!AP.paused||!id)return;
  const ticket=Symbol();
  promptReads.set(button,ticket);
  button.setAttribute('aria-busy','true');
  lastReview=pausedCaption(id);
  $('ruleText').textContent=captions()?lastReview:'';
  try{await PB.announcePause(id);}
  finally{
    if(promptReads.get(button)===ticket){
      promptReads.delete(button);
      button.removeAttribute('aria-busy');
      AP.onReviewed?.();
    }
  }
}
const reviewRule=()=>pauseRead(pauseLine(),$('hearRule'));
const reviewScore=()=>pauseRead(scoreLine(),$('hearScore'));
function keepAudioActive(){
  if (location.protocol!=='pitchblack:') $('unmute').play()?.catch(()=>{});
}
const pausedControls = ['top','board','pad','duo'];
function resetHands(){
  AP.clearInput?.();
  held.L=held.R=0;
  taps.length=0;
  if (C?.duo) C.p.forEach(p=>p.d=0);
  if (C && 'dir' in C) C.dir=0;
  for (const b of document.querySelectorAll('#game button.on')) b.classList.remove('on');
}
function showPause(visible) {
  for (const id of pausedControls) $(id).inert=visible;
  $('menu').hidden=!visible;
  if (visible) {
    const c=C;
    const subject=c?.label||$('who').textContent||'';
    const score=c?.board!==0&&!c?.scoreHidden&&c?.score?c.score.join(' – '):'';
    $('pausedScore').textContent=[subject,score].filter(Boolean).join('  ·  ');
    $('hearScore').hidden=!scoreLine();
    $('hearRule').hidden=!pauseLine();
    lastReview=$('ruleText').textContent='';
    $('menu').scrollTop=0;
    $('resume').focus({preventScroll:true});
  } else {
    $('stall').hidden=true;
    for(const d of $('menu').querySelectorAll('details')){d.open=false;d.scrollTop=0;}
  }
}
function refreshTitle(){
  $('startHint').textContent=save.intro||save.seen?'Spoken menu':'Learn the controls';
  $('fm').hidden=!save.best;
  $('fmRecord').textContent=save.best===1?'Meet your first rival again':'Revisit '+save.best+' Open victories';
  const button=document.querySelector('[data-mode-start=tour]');
  const side=save.openStage==='wall'?'The Wall':save.openStage==='vent'?'Be the ball':'';
  const next=side||(save.prog===FOES.length?'The Final Final':save.prog>0&&FOES[save.prog]?.name);
  button.textContent=next?'Continue Open':'Dusklight Open';
  if(next)button.setAttribute('aria-label','Continue Open — '+next);
  else button.removeAttribute('aria-label');
  $('record').textContent=next?'Next up · '+next+' · '+save.bis+(save.bis===1?' biscuit':' biscuits'):'';
}
function showTitle(){
  ++life;
  lastCaption='';
  AP.describeChoice=null;
  PB.stopPrompt();
  PB.cancel();
  resetHands();
  onTap=lastAsk=cur=C=mus=bed=null;
  AP.coachLine=AP.onRepeat=null;
  talking=0;
  $('unmute').pause();
  $('game').hidden=true;
  $('home').hidden=false;
  $('menuPosition').textContent=$('cap').textContent='';
  AP.closeOnline?.();
  refreshTitle();
  $('begin').focus({preventScroll:true});
  scrollTo(0,0);
}
async function go(fn) {
  AP.coachLine=AP.onRepeat=null;
  lastCaption='';
  AP.describeChoice=null;
  PB.cancel();
  const me=++life;
  resetHands();
  onTap=lastAsk=cur=C=mus=bed=null;
  talking=0;
  $('duo').hidden=true;
  $('score').hidden=true;
  $('pad').hidden=false;
  try {
    // Even the transition belongs to this scene. A quick Pause / Quit during
    // a fetch must not start the old court later beneath the menu.
    await wait(.06);
    if (me !== life) return;
    await fn();
    while (me === life) await mainMenu();
  } catch (e) {
    if (e instanceof Stop || me !== life) return;
    // The spoken menu may itself be the missing pack. Return to a title
    // that needs no network and do not restart a failed load in a loop.
    if(!(e instanceof PB.SoundFailure))console.error(e);
    if(AP.paused)await wait(0).catch(()=>{});
    if(me!==life)return;
    showTitle();
    $('ready').textContent=e instanceof PB.SoundFailure
      ?'Some sounds did not load. Check your connection and choose a game again.'
      :'The game stopped. Please try again.';
    $('ready').scrollIntoView({block:'nearest'});
  }
}
function pause(reason='manual') {
  if (AP.paused || $('game').hidden || !PB.ctx) return;
  pauseFocus=document.activeElement===$('pause')?$('game'):document.activeElement;
  AP.paused=true;
  AP.pausedFor=reason;
  PB.freezeGame();
  $('unmute').pause();
  AP.onPause?.(true);
  resetHands();
  $('stall').hidden=reason!=='interrupted';
  $('stall').textContent='Sound stopped. Choose Carry on when audio is available.';
  showPause(true);
  if (reason==='manual'&&!AP.speaksPause?.()) PB.announcePause();
}
function cancelAttempt(){
  resuming=0;
  $('resume').removeAttribute('aria-busy');
  $('resume').textContent='Carry on';
}
function holdBackground(){
  cancelAttempt();
  PB.stopPrompt();
  $('unmute').pause();
  pause('background');
}
async function resume() {
  if (!AP.paused || resuming || quitting || document.hidden) return false;
  PB.stopPrompt();
  keepAudioActive();
  const id=resuming=++nextAttempt;
  $('resume').setAttribute('aria-busy','true');
  $('resume').textContent='Resuming…';
  try {
    await PB.resumeAudio(2100);
  } catch {
    if (id===resuming) {
      $('unmute').pause();
      cancelAttempt();
      $('stall').textContent='Sound is still unavailable. Try Carry on again, or return to the menu.';
      $('stall').hidden=false;
    }
    return false;
  }
  if (id!==resuming || document.hidden || !AP.paused) return false;
  cancelAttempt();
  PB.thawGame();
  AP.paused=false;
  AP.onPause?.(false);
  showPause(false);
  const target=pauseFocus?.isConnected&&!pauseFocus.disabled&&!pauseFocus.closest('[hidden]')
    ? pauseFocus:C?.duo?$('pause'):$('game');
  target.focus({preventScroll:true});
  return true;
}
async function quit() {
  if ($('game').hidden || quitting) return;
  quitting=true;
  cancelAttempt();
  PB.stopPrompt();
  PB.cancel();
  resetHands();
  const me=++life;
  AP.leaveMatch?.();
  keepAudioActive();
  $('stall').textContent='Returning to the menu…';
  $('stall').hidden=false;
  try {
    await PB.resumeAudio(1800);
  } catch {
    // Audio can stay locked through an entire phone call. This is an exit,
    // so the title must still be reachable without a live AudioContext.
    if (me===life) location.reload();
    return;
  }
  quitting=false;
  if (life!==me) return;
  PB.thawGame();
  AP.paused=false;
  showPause(false);
  hud();
  mode('skip');
  $('game').focus({preventScroll:true});
  go(async()=>{await PB.get('q_quit');await say('q_quit');});
  if (document.hidden) holdBackground();
}
// A device may switch without stopping the clock. Only a sustained loss
// of samples and leaving the page need protection from a lost rally.
let recovering=false;
PB.onStall=async()=>{
  if ($('game').hidden || AP.paused || document.hidden || recovering || quitting) return;
  const at=PB.now(),scene=life;
  recovering=true;
  try { await PB.resumeAudio(1950); }
  catch {
    if (!document.hidden && !AP.paused && scene===life && !quitting && PB.now()===at) pause('interrupted');
  } finally { recovering=false; }
};
Object.assign(AP, { go, pause, resume, quit, press, release, repeat, tellScore, scoreLine, duoPress, modes: { match, tour, school, quick, practice, advancedSchool, calibrate, findEars, duoCalibration, endless, wall, vent, house, duo, shop, ending, mainMenu, cabinet, settings } });
Object.defineProperties(AP, { C: { get: () => C }, onTap: { get: () => onTap }, talking: { get: () => talking } });

{ // the page
  // A finger, a held key and a switch activation have separate lifetimes.
  // Releasing one must not cancel another on the same side or strand a
  // paddle at an end stop. The most recently pressed side wins a tie.
  const actions=new Map(), buttons=new Map();
  const action=(token,k,down,player=-1)=>{
    const key=player+'-'+k;
    if(down){
      if(AP.paused||actions.has(token)||$('game').hidden)return;
      const button=buttons.get(key);
      if(button&&((button.disabled&&!(k==='U'&&onTap&&$('pad').dataset.m==='skip'))||button.closest('[hidden]')))return;
      actions.set(token,{k,player,key,button});
      button?.classList.add('on');
      if(player<0)press(k);else duoPress(player,k,true);
      return;
    }
    const old=actions.get(token);
    if(!old)return;
    actions.delete(token);
    if([...actions.values()].some(v=>v.key===old.key))return;
    old.button?.classList.remove('on');
    if(old.player<0)release(old.k);
    else{
      duoPress(old.player,old.k,false);
      if(old.k!=='A'){
        const still=[...actions.values()].find(v=>v.player===old.player&&v.k!==old.k&&v.k!=='A');
        if(still)duoPress(still.player,still.k,true);
      }
    }
  };
  const clear=()=>resetHands();
  AP.clearInput=()=>{actions.clear();AP.unlatch?.();};
  // touch.js turns fingers anywhere on the screen into the same actions.
  AP.hand=action;
  function padButton(b,k,player=-1){
    buttons.set(player+'-'+k,b);
    b.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      e.preventDefault();
      try{b.setPointerCapture(e.pointerId);}catch{}
      action('p'+e.pointerId,k,true,player);
    });
    const up=e=>action('p'+e.pointerId,null,false);
    for(const name of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,up);
    // VoiceOver, TalkBack, switches and native keyboard activation issue a
    // click with no pointing device. A short step still needs a key release.
    b.addEventListener('click',e=>{
      if(e.detail!==0||AP.paused||AP.assist?.(b))return;
      const id=Symbol();
      action(id,k,true,player);
      setTimeout(()=>action(id,null,false),k==='L'||k==='R'||typeof k==='number'?195:60);
    });
  }
  for(const k of ['L','R','A','U'])padButton($('k'+k),k);
  for(const b of document.querySelectorAll('#duo button')){
    padButton(b,b.dataset.k==='A'?'A':+b.dataset.k,+b.dataset.p);
  }
  // Pointer capture may be unavailable on older phones.
  for(const evt of ['pointerup','pointercancel'])addEventListener(evt,e=>action('p'+e.pointerId,null,false));
  const KEYS={ArrowLeft:'L',a:'L',ArrowRight:'R',d:'R',' ':'A',Enter:'A',ArrowUp:'U',w:'U',h:'H',s:'S',ArrowDown:'S'};
  const D1={a:-1,d:1,w:'A'},D2={ArrowLeft:-1,ArrowRight:1,ArrowUp:'A'};
  const of=e=>e.key.length===1?e.key.toLowerCase():e.key;
  addEventListener('keydown',e=>{
    if($('game').hidden||e.metaKey||e.ctrlKey||e.altKey||e.defaultPrevented)return;
    const k=of(e);
    if(k==='Escape'){
      e.preventDefault();
      if(!e.repeat)AP.paused?resume():pause();
      return;
    }
    if(e.target?.closest?.('[data-audio-settings]')||e.target?.matches?.('select,input,textarea'))return;
    if(AP.paused){
      if(['Tab','Enter',' '].includes(k))return;
      if(k in KEYS){
        e.preventDefault();
        if(!e.repeat){
          if(KEYS[k]==='L'||KEYS[k]==='R')press(KEYS[k]);
          if(KEYS[k]==='H')reviewRule();
          if(KEYS[k]==='S')reviewScore();
        }
      }
      return;
    }
    // Space normally activates a focused button on keyup. Swing on the
    // downbeat even with keyboard focus on the paddle after a pause.
    if((k==='Enter'||k===' ')&&e.target?.closest?.('button')&&e.target!==$('kA'))return;
    const token='k'+(e.code||k);
    if(C?.duo&&(k in D1||k in D2)){
      e.preventDefault();
      if(!e.repeat)action(token,D1[k]??D2[k],true,k in D1?0:1);
      return;
    }
    const v=KEYS[k];
    if(!v)return;
    e.preventDefault();
    if(!e.repeat)action(token,v,true);
  });
  addEventListener('keyup',e=>action('k'+(e.code||of(e)),null,false));
  addEventListener('blur',clear);
  document.addEventListener('visibilitychange',()=>{if (document.hidden) holdBackground();});
  addEventListener('pagehide',holdBackground);
  for(const b of document.querySelectorAll('#top button')){
    b.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')e.preventDefault();});
    b.addEventListener('click',e=>{
      if(e.detail>0&&!AP.paused&&b.id!=='pause'&&!C?.duo)$('game').focus({preventScroll:true});
    });
  }
  $('hearRule').onclick=reviewRule;
  $('hearScore').onclick=reviewScore;
  $('pause').onclick = () => pause(); $('resume').onclick = resume; $('quit').onclick = quit; $('repeat').onclick = repeat; $('score').onclick = tellScore; $('caps').checked = !!save.cap; $('caps').onchange = e => { save.cap = +e.target.checked; store(); }; document.body.dataset.gfx = save.gfx;
  $('home').addEventListener('contextmenu', () => {}); $('game').addEventListener('contextmenu', e => e.preventDefault());
  // Load just the first scene in parallel with the main pack. A slow or
  // interrupted transfer should always leave the player a way back.
  const firstPacks=name=>{
    if(name==='intro')name=save.seen||save.intro?'mainMenu':'practice';
    if(name==='practice'||name==='school')return ['school','guideplus'];
    if(name==='advancedSchool')return ['school','guideplus','commentary'];
    if(name==='tour'){
      if(save.prog===FOES.length||save.openStage)return [];
      return save.prog||save.met.openIntro?['tour',FOES[save.prog].id]:['tour'];
    }
    return ({
      quick:['far','commentary'],calibrate:['school','guideplus'],ears:['guideplus'],
      duo:['school','duo','guideplus'],duoCalibration:['school','duo','guideplus'],
      mainMenu:['club']
    })[name]||[];
  };
  function finishOpening(back,message=''){
    const job=AP.opening;
    if(!job)return;
    AP.opening=null;
    clearTimeout(job.timer);
    AP.launchLock?.();
    if($('preparing').open)$('preparing').close();
    job.button.removeAttribute('aria-busy');
    $('ready').textContent=message;
    if(back){
      $('unmute').pause();
      job.button.focus({preventScroll:true});
      if(message)$('ready').scrollIntoView({block:'nearest'});
    }
  }
  $('stopOpening').onclick=()=>finishOpening(true);
  $('preparing').oncancel=e=>{e.preventDefault();finishOpening(true);};
  async function startMode(name='intro'){
    if(AP.opening||!$('game').hidden||$('begin').disabled)return;
    if(!$('online').hidden)AP.closeOnline?.();
    AP.stopPreview?.();
    const button=[...document.querySelectorAll('[data-mode-start]')].find(b=>b.dataset.modeStart===name)||$('begin');
    const job=AP.opening={button};
    AP.launchLock?.();
    button.setAttribute('aria-busy','true');
    $('ready').textContent='Loading sounds…';
    job.timer=setTimeout(()=>{
      if(AP.opening!==job||!$('preparing').showModal)return;
      $('openingMode').textContent=name==='intro'?'Play':name==='radio'?'Dusklight FM':button.firstChild.textContent;
      $('preparing').showModal();
      $('stopOpening').focus({preventScroll:true});
    },480);
    let connected=false;
    try{
      keepAudioActive();
      const active=PB.start().then(()=>{connected=true;});
      await Promise.all([active,PB.getPack('main'),...firstPacks(name).map(p=>PB.getPack(p))]);
      if(AP.opening!==job)return;
      if(!await PB.get('q_paus'))throw Error('No decoded audio');
    }catch{
      if(AP.opening===job)finishOpening(true,connected?'The sounds did not load. Check your connection and try again.':'Audio could not start. Close other audio or calls and try again.');
      return;
    }
    if(AP.opening!==job)return;
    finishOpening(false);
    $('ready').textContent='';$('home').hidden=true;$('game').hidden=false;PB.musOn(save.mus);$('game').focus({preventScroll:true});
    const map={radio:()=>PB.fm.browse(true),quick,practice,advancedSchool,calibrate,ears:findEars,duoCalibration,duo,tour,endless,wall,vent,house,school,mainMenu};
    go(async()=>{if(name==='intro'){if(!save.intro&&!save.seen)await practiceSession('intro');}else if(map[name])await map[name]();});
    if (document.hidden) holdBackground();
  }
  AP.startMode=startMode;
  refreshTitle();
  $('begin').onclick=()=>startMode('intro');
}
