/* Physical business between lines in the Open. Every object stays in its
   own part of the room. These sounds are never instructions. */
'use strict';
{
  const spaces={
    far:'gate latch hinge',
    mau:'saucer tea spoon bag',
    sla:'slide button keys',
    don:'turn loose motor pass',
    meg:'wet0 wet1 wet2 wet3 seep paper',
    sis:'match flame hymnal shut',
    off:'paper pass stamp latch',
    dir:'paper pass stamp type rip flame',
    mum:'boards fabric paper bowl',
    emp:'links pass write hinge',
    cln:'strap tight links',
    studio:'radio dial',
    ending:'shoe0 shoe1 shoe2 shoe3 shoe4 shoe5 check knock rain road'
  };
  const assets=id=>spaces[id]?.split(' ').map(k=>'room_'+k)||[];
  let scene=null,exchange=null;
  const active=()=>globalThis.AP?.C?.live;
  const seen=new WeakSet();

  function leave(id){
    if(!scene||id&&scene.id!==id)return;
    PB.ticks.delete(tick);
    silence(.095);
    if(!scene.coda||!id)exchange=null;
    scene=null;
  }
  function silence(fade){
    for(const {sound} of scene.sources)if(!sound.dead)sound.stop(fade);
    scene.sources.clear();
  }
  function start(id,opts={}){
    leave();
    scene={id,...opts,sources:new Set(),owner:null};
    PB.ticks.add(tick);
  }
  function tick(dt,t){
    if(!scene)return;
    if(scene.coda){
      for(const s of PB.srcs)remember(s);
      return;
    }
    if(active()){
      if(scene.sources.size)silence(.045);
      return;
    }
    for(const row of scene.sources){
      const {sound,owner,to,x,z}=row;
      if(sound.dead){scene.sources.delete(row);continue;}
      if(row.short&&t>=sound.startedAt+.22){
        sound.stop(.08);
        scene.sources.delete(row);
        continue;
      }
      // Skipping a spoken line withdraws its unfinished action too.
      if(owner?.dead&&t<owner.startedAt+owner.dur-.055){
        sound.stop(.04);
        scene.sources.delete(row);
        continue;
      }
      if(to){
        const u=PB.clamp((t-sound.startedAt)/sound.dur,0,1);
        sound.x=x+(to[0]-x)*u;
        sound.z=z+(to[1]-z)*u;
      }
    }
  }
  function detail(name,delay,x,z,g,opts={}){
    const n=opts.id||'room_'+name;
    if(!scene||active()||!PB.has(n))return;
    const {to,id,short,...patch}=opts;
    const sound=PB.play(n,{
      x,z,y:-.35,g,wet:.20,ref:3.3,bus:'environment',at:PB.now()+delay,...patch
    });
    scene.sources.add({sound,x,z,to,owner:scene.owner,short});
    return sound;
  }

  // Take an impression of the last exchange, not a recording of the player.
  // Keep only clip names, timing and take numbers. It lives for one sentence.
  function remember(s){
    if(!scene?.coda||s.dead||seen.has(s)||s.startedAt>PB.now())return;
    seen.add(s);
    if(s.n==='b_sch'){
      exchange.tones.push({at:s.startedAt,rate:s.rate});
      if(exchange.tones.length>2)exchange.tones.shift();
    }else if(/^(thud[012]|smash|sock)$/.test(s.n)){
      exchange.contact={name:s.n,rate:s.rate,take:s.asset,at:s.startedAt,tones:exchange.tones.slice()};
      exchange.tones=[];
    }
  }
  function receiver(dial=false){
    if(active())return;
    start('studio');
    detail(dial?'dial':'radio',0,1.74,-.61,dial?.29:.38,{y:.32,wet:.12});
  }
  function outside(){
    const heard=exchange?.contact;
    start('outside');
    // Cross the threshold. The arcade is now behind glass, to the right.
    if(typeof bed!=='undefined'&&bed?.n==='a_sla')bed.fade(.095,.4);
    detail('rain',.02,-2.3,-2.1,.12,{y:1.15});
    detail('road',.05,-5,2,.15,{to:[6,1.2],wet:.04,y:-.75});
    detail('rain',4.02,-2.1,-2,.10,{rate:.86,y:1.15});
    if(!heard)return;
    const pane={cut:1750,wet:.12,y:.15};
    const at=6.08;
    for(const [i,tone] of heard.tones.entries()){
      const t=at-(heard.at-tone.at)-.09*(heard.tones.length-i);
      if(t>4.5)detail(null,t,2.6,-3.7,.26,{...pane,id:'b_sch',rate:tone.rate});
    }
    detail(null,at,2.65,-3.7,1.05,{...pane,id:heard.name,rate:heard.rate,take:heard.take});
  }
  function arrive(id,opts={}){
    start(id,opts);
    if(opts.coda){exchange={tones:[]};return;}
    if(opts.quick||opts.house)return;
    if(!opts.again)return; // The first arrival follows the lines below.
    // On a rematch the opponent is already there. No additional wait.
    const returnTo={
      far:['latch',-2,-2],mau:['spoon',1.7,-2],sla:['button',-2,-2],
      don:['loose',1.7,-2],meg:['seep',-2,-3.4],sis:['hymnal',1.8,-3],
      off:['pass',-1.8,-3],dir:['type',-1.45,-2],mum:['fabric',.67,1.45],
      emp:['links',.88,-3.2],cln:['tight',-.8,-2.4]
    }[id];
    if(returnTo)detail(returnTo[0],.025,returnTo[1],returnTo[2],.25);
  }

  // One short interruption to the crowd at most. Give the spoken score the
  // whole front of the room. No new gesture on the final or deciding point.
  function rest(id,{win,over,score}){
    if(!scene||scene.id!==id||over||scene.quick||scene.house)return;
    const total=score[0]+score[1];
    if(total!==2)return;
    const changes={
      mau:[win?'spoon':'saucer',1.95],sla:['button',-2.3],
      meg:[win?'wet3':'wet0',win?2.3:-2.3],off:['pass',win?-1.75:1.75],
      dir:[win?'pass':'stamp',-1.55],mum:['fabric',.79],cln:[win?'tight':'strap',-.5]
    }[id];
    if(changes)detail(changes[0],.025,changes[1],id==='mum'?1.45:-2.45,.19,{wet:.09,short:true});
  }

  // Times are relative to the onset of a real source. A skipped line
  // cannot start these actions later, over a rule, a choice or a serve.
  function trigger(line,voice){
    if(!scene||active()||scene.quick||scene.house||scene.id!==line.split('_')[0]||voice.dead)return;
    scene.owner=voice;
    try{
      switch(line){
      case 'far_in':detail('gate',.53,-2.85,-2.9,.27,{to:[-3.6,-1.7]});break;
      case 'far_hi':detail('hinge',1.99,-3.25,-1.8,.28);break;
      case 'far_lose':detail('latch',3.26,-3.1,-1.8,.34);break;
      case 'far_win':detail('gate',1.6,-3.15,-1.85,.21,{to:[-2.6,-3]});break;
      case 'mau_in':detail('saucer',1.39,1.86,-1.9,.35);break;
      case 'mau_hi':
        detail('tea',.42,1.7,-1.95,.34);
        detail('spoon',3.34,1.7,-1.95,.25);
        break;
      case 'mau_win':detail('bag',2.53,2.11,-2.1,.28,{to:[1.47,-1.58]});break;
      case 'mau_lose':detail('saucer',2.33,1.81,-1.92,.32,{to:[.98,-1.48]});break;
      case 'sla_hi':detail('button',1.51,-2.26,-2.26,.28);break;
      case 'sla_rg':detail('slide',.88,-2.25,-2.1,.29);break;
      case 'sla_rb':detail('button',.83,-2.26,-2.26,.29);break;
      case 'sla_lose':detail('keys',1.67,-1.96,-2.16,.32,{to:[-.4,-1.1]});break;
      case 'don_in':detail('turn',.9,1.85,-2.5,.24);break;
      case 'don_hi':detail('loose',2.4,2.2,-2.75,.24);break;
      case 'don_lose':detail('motor',1.44,2.3,-3.65,.41,{y:-.9});break;
      case 'don_win':detail('pass',1.21,1.88,-2.4,.3,{to:[.43,-.91]});break;
      case 'meg_in':detail('seep',.53,-2.12,-3.2,.22,{y:.6});break;
      case 'meg_hi':
      case 'meg_rg':
      case 'meg_lose':
        for(let i=0;i<4;i++){
          const sign=line==='meg_rg'?-1:1;
          const x=sign*(-1.87+i*.91);
          detail('wet'+i,(line==='meg_hi'?5.63:1.29)+i*.15,x,-3.36,.24,{y:-1.24});
        }
        break;
      case 'meg_win':detail('paper',4.21,.84,-2.4,.29);break;
      case 'sis_in':detail('match',1.62,2.26,-1.76,.29);break;
      case 'sis_hi':detail('hymnal',3.38,.65,-2.55,.28);break;
      case 'sis_lose':detail('shut',1.47,.65,-2.55,.26);break;
      case 'sis_win':detail('flame',.83,2.26,-1.76,.24);break;
      case 'off_hi':detail('pass',.26,-1.64,-3,.3);break;
      case 'off_hi2':detail('pass',.57,1.64,-3,.3);break;
      case 'off_ins':detail('paper',.26,-1.77,-3.2,.33);break;
      case 'off_lose':detail('latch',3.26,2.51,-2.92,.37);break;
      case 'off_win':detail('stamp',2.25,-1.67,-2.8,.27);break;
      case 'dir_in':detail('type',1.61,-1.5,-1.94,.29);break;
      case 'dir_hi':detail('paper',1.86,-1.51,-1.95,.32);break;
      case 'dir_rg':detail('rip',2.36,-1.42,-2.1,.3);break;
      case 'dir_rb':detail('pass',.64,-1.54,-2.1,.27);break;
      case 'dir_lose':detail('stamp',1.23,-1.45,-2.2,.28);break;
      case 'dir_win':detail('flame',1.92,-1.58,-2.1,.23);break;
      case 'mum_in':detail('boards',1.75,1.1,1.8,.22,{y:-1.06});break;
      case 'mum_hi':detail('fabric',.77,.53,1.24,.32);break;
      case 'mum_rg':detail('paper',1.13,.47,1.1,.36,{to:[.82,.5]});break;
      case 'mum_win':detail('bowl',2.04,.78,1.23,.37,{to:[.86,.24]});break;
      case 'emp_hi':detail('links',1.17,.63,-3.11,.26);break;
      case 'emp_hi2':detail('pass',2.01,-1.36,-2.65,.32);break;
      case 'emp_rg':detail('links',1.12,.52,-3.13,.26,{y:.44});break;
      case 'emp_lose':detail('write',5.9,-1.3,-2.55,.28);break;
      case 'emp_win':detail('hinge',2.75,2.66,-2.86,.31);break;
      case 'cln_hi':detail('strap',2.88,.58,-1.2,.28);break;
      case 'cln_hi2':detail('tight',2.25,-.61,-1.13,.26);break;
      case 'cln_turn':detail('tight',0,-.61,-1.13,.15,{rate:1.14});break;
      case 'cln_q2':detail('links',1.81,.76,-2.3,.32,{to:[1.32,-1.5]});break;
      case 'cln_lose':detail('strap',1.5,.67,-1.6,.28);break;
      }
    }finally{scene.owner=null;}
  }

  async function walkAway(){
    start('ending');
    // The crowd stays behind in the arena. A short hall outside gives
    // individual footfalls room before the new door catches a shoulder.
    if(typeof bed!=='undefined'&&bed?.n==='a_cln')bed.fade(.16,.62);
    PB.musVol(.145,.29);
    PB.setRoom(.73,.29,4100,.019);
    // Left heel, then right. A hesitant weight transfer gets easier until
    // a shoulder meets the door. The next stance is short and wider.
    const path=[
      [0,-.17,-.51,.84],[.63,.23,-1.02,.82],[1.14,.35,-1.65,.84],
      [1.61,.91,-2.26,.76],[2.66,1.22,-2.54,.74],[3.17,1.76,-3.28,.8]
    ];
    path.forEach(([t,x,z,g],i)=>detail('shoe'+i,t,x,z,g,{y:-1.19,ref:1.74,wet:.21}));
    detail('knock',2.05,1.39,-2.68,.86,{y:-.23,ref:2.1});
    detail('check',2.19,1.15,-2.59,.52,{y:-1.19,to:[1.33,-2.28]});
    try{await PB.wait(3.79);}
    finally{
      if(scene?.id==='ending'){
        PB.musVol(.27,.58);
        leave('ending');
      }
    }
  }
  PB.places={arrive,assets,trigger,rest,leave,walkAway,outside,receiver};
}
