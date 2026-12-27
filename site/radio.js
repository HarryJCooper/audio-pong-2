// Dusklight FM. A local scorebook, never a recorder. Remember only a short
// list of game effects, their spatial positions and the order they played.
// The same clip IDs are used with today's mix and headphone settings.
'use strict';
{
  const strikes=new Set(['thud0','thud1','thud2','sock','smash','room_fabric']);
  const calls=new Set([
    ...strikes,'twack','twacks','wallk','swoosh','swoosh2',
    'step','wood','rug','steel','stepm','shuffle','squeak','bump',
    'baa1','baa2','baa3','honk0','honk1','honk2','gearup','geardn','coin','up'
  ]);
  const allowed=(id,n)=>calls.has(n)||n==='b_'+id;
  const hit=row=>strikes.has(row[1])&&(row[1]!=='sock'||row[5]===-72);
  const choices=n=>[n,...(PB.courtTakes[n]||[])];
  const list=key=>Object.hasOwn(PB.lines,key);
  const limit=6800;
  let clip=null;
  function clear(){
    clip=null;
    PB.fm.note=null;
  }
  function beginPoint(c,id){
    clear();
    clip={c,id,rows:[],pending:new Map()};
    PB.fm.note=note;
  }
  // JS rounds just-left-of-centre spatial values to -0. JSON writes
  // that as 0. Keep the same centre at capture, in memory and on disk.
  // Adding zero preserves NaN for the validation below.
  const cents=x=>Math.round(x*100)+0;
  function note(s,options){
    if(!clip||s.dead||s.loop)return;
    if(s.n==='down'){clear();return;}
    if(!allowed(clip.id,s.n))return;
    const {rows,pending}=clip;
    // Integer milliseconds, name, take, centimetres in the game room,
    // unprocessed level, pitch and balance. No identifiers or real clock.
    const at=Math.round(s.startedAt*1000);
    const row=[at,s.n,choices(s.n).indexOf(s.asset),
      cents(s.x),cents(s.y),cents(s.z),cents(options.g??1),cents(s.rate),cents(s.bal||0)];
    if(s.n==='smash'&&s.followThrough)row.push(1);
    // Only keep a live reference while a future cue can still be withdrawn.
    // An approaching shot can stop a goose call before it ever sounds.
    for(const [queued,src] of pending){
      if(src.cancelled||s.n==='up'&&src.startedAt>s.startedAt){
        const i=rows.indexOf(queued);
        if(i>=0)rows.splice(i,1);
        pending.delete(queued);
      }else if(src.startedAt<=PB.now())pending.delete(queued);
    }
    if(s.at&&s.startedAt>PB.now())pending.set(row,s);
    rows.push(row);
    while(rows.length>100||rows[0][0]<at-limit)rows.shift();
    if(s.n==='up')PB.fm.note=null;
  }
  function valid(id,rows){
    if(!Array.isArray(rows)||rows.length<2||rows.length>54)return false;
    let prev=-1;
    for(let i=0;i<rows.length;i++){
      const a=rows[i];
      if(!Array.isArray(a))return false;
      if(a.length!==9&&!(a.length===10&&a[1]==='smash'&&a[9]===1))return false;
      if(a.some((v,j)=>j!==1&&!Number.isSafeInteger(v)))return false;
      const [t,n,take,x,y,z,g,rate,bal]=a;
      if(t<prev||t>limit||(!i&&t!==0)||i>=8&&t-rows[i-8][0]<50)return false;
      if(!allowed(id,n)||!choices(n)[take]||(n==='up')!==(i===rows.length-1))return false;
      if(Math.abs(x)>450||Math.abs(y)>120||Math.abs(z)>450||g<1||g>125||
        rate<42||rate>280||Math.abs(bal)>86)return false;
      prev=t;
    }
    return rows.some(hit);
  }
  function restore(data,best){
    const result={};
    for(const {id} of FOES.slice(0,best)){
      const rows=data?.[id];
      if(valid(id,rows))result[id]=rows;
    }
    return result;
  }
  function savePoint(state,id){
    delete state.highlights[id];
    const point=clip;
    clear();
    if(!point||id!==point.id||point.c!==AP.C)return;
    const rows=point.rows.sort((a,b)=>a[0]-b[0]);
    let h=rows.length-1;
    while(h>=0&&!hit(rows[h]))h--;
    if(h<0)return;
    // Start just before the decisive contact. Include the real approach,
    // whether they swung early, smashed or let the ball rebound.
    const start=rows[h][0]-360;
    const extract=rows.filter(row=>row[0]>=start).slice(-54);
    const zero=extract[0][0];
    for(const row of extract)row[0]-=zero;
    if(valid(id,extract))state.highlights[id]=extract;
  }

  // Short broadcasts use the answer from the most recent win, never the
  // other answer, nor a reply from an unfinished rematch. A legacy save
  // with no known choice can still hear the rival and the location.
  const news={
    far:['r1'],mau:['r2'],sla:['r8'],don:['r7'],meg:['r3'],sis:['r5'],
    off:['r10'],dir:['r4'],mum:[],emp:['r9'],cln:['ci5','ci6']
  };
  function programme(id,state){
    const mood=state.wonMood[id],rows=state.highlights[id],known=mood===1.22||mood===.95;
    const hello=[id+'_hi',id==='cln'?'cln_turn':id+'_hi2'];
    const banter=[id+'_ins',id+(mood===1.22?'_cg':'_cb'),
      id+(mood===1.22?'_rg':'_rb'),id+(mood===1.22?'_rg2':'_rb2')];
    const intro=known?banter:hello;
    // Keep the introduction where both Officers need to identify themselves.
    if(known&&id==='off')intro.unshift(...hello);
    const booth=[];
    if(rows){
      const has=n=>rows.some(a=>a[1]===n);
      if(has('room_fabric'))booth.push('pp2');
      else if(has('honk0')||has('honk1')||has('honk2'))booth.push('cd');
      else if(has('smash'))booth.push(has('wallk')?'pp8':'cp1');
      else if(has('sock'))booth.push('pp2');
      else booth.push(has('wallk')?'cp4':'cp6');
    }
    return {intro:intro.filter(list),rows,booth,outro:[id+'_lose'],news:news[id]};
  }
  const label=(foe,section)=>{
    $('who').textContent=foe.at;
    $('menuPosition').textContent='Dusklight FM · '+section;
    $('mid').scrollTop=0;
  };

  // While listening, choosing another programme or turning back must
  // cancel even a slow download, a delayed bounce or a line still to come.
  async function listen(foe,names,announce){
    const scene=life,{id}=foe,item=programme(id,save);
    let next,skip=false,loading=true;
    const select=k=>{
      if(next)return;
      if(k==='A'){if(!loading)skip=true;return;}
      if(k==='U'||k==='R'||k==='L')next=k;
    };
    const restart=()=>{if(!next)next='again';return true;};
    mode('menu',['Previous','Skip line','Next','Back']);
    label(foe,'Loading');
    $('cap').textContent=captions()?foe.name:'';
    onTap=select;
    AP.onRepeat=restart;
    const playing=new Set();
    const stop=()=>{
      for(const s of playing)if(!s.dead)s.stop(.035);
      playing.clear();
    };
    async function part(title,seconds){
      label(foe,title);
      await until(()=>next||skip,seconds);
      if(skip||next)stop();
      skip=false;
    }
    async function lines(title,keys,options={}){
      for(const key of keys){
        if(next)return;
        const d=bark(key,{scripted:true,...options});
        const v=[...PB.srcs].find(s=>s.id===key&&!s.dead);
        if(v)playing.add(v);
        await part(title,d+.14);
      }
    }
    try{
      const clips=[
        ...names,'a_'+id,...PB.places.assets(id),
        ...item.intro,...item.outro,...item.news,...item.booth
      ];
      if(item.rows){
        clips.push('c_cheer');
        for(const [,n,i] of item.rows)clips.push(n,choices(n)[i]);
      }
      let error=null;
      warm(clips,true).then(()=>{loading=false;},e=>{error=e;loading=false;});
      await until(()=>next||!loading);
      if(next)return next;
      if(error)throw error;
      PB.setRoom(...ROOM[id]);
      place('a_'+id,id==='far'?.44:.64);
      PB.places.arrive(id,{again:true});
      if(announce)await lines('On air',['n_'+id]);
      await lines('Before the serve',item.intro);
      if(item.rows&&!next){
        const last=item.rows.at(-1)[0]/1000;
        const at=now()+.12;
        for(const [offset,n,i,x,y,z,g,rate,bal,follow] of item.rows){
          const s=play(n,{
            mode:n==='up'?'self':'world',take:choices(n)[i],
            x:x/100,y:y/100,z:z/100,g:g/100,rate:rate/100,
            ...(bal?{bal:bal/100}:{}),followThrough:!!follow,wet:.12,at:at+offset/1000
          });
          playing.add(s);
        }
        playing.add(fx('c_cheer',{mode:'bed',at:at+last,g:.20}));
        $('cap').textContent=captions()?'Your winning shot · '+foe.name:'';
        await part('Match point',last+.62);
        await lines('Courtside',item.booth);
      }
      await lines('After the match',item.outro);
      if(!next&&item.news.length){
        PB.places.leave(id);place(null);
        PB.setRoom(.48,.16,4400);
        PB.places.receiver(true);
        await part('Sign-off',.20);
        await lines('Sign-off',item.news);
      }
      return next||'done';
    }finally{
      stop();
      if(AP.onRepeat===restart)AP.onRepeat=null;
      if(onTap===select)onTap=null;
      if(scene===life){
        PB.places.leave();
        place(null);
        $('menuPosition').textContent='';
        $('cap').textContent='';
      }
    }
  }

  async function browse(direct=false){
    const completed=FOES.slice(0,save.best).reverse();
    if(!completed.length)return;
    C=null;hud();
    music(null);place(null);
    const names=['move','ok','back','m_back','radio_id',...PB.places.assets('studio'),...completed.map(f=>'n_'+f.id)];
    mode('skip');
    await warm(names,true);
    PB.setRoom(.48,.16,4400);
    PB.places.receiver();
    await wait(.195);
    if(direct)await say('radio_id',{gap:.06});
    let at=0;
    for(;;){
      PB.setRoom(.48,.16,4400);
      $('who').textContent='Dusklight FM';
      const entries=completed.map((f,i)=>['n_'+f.id,i]);
      const [choice]=await menu([...entries,['m_back','back']],{
        back:1,at,labels:['Previous','Listen','Next',direct?'Title':'Back'],
        change:i=>{$('who').textContent=completed[i]?.at||'Dusklight FM';}
      });
      if(choice==='back')break;
      at=choice;
      let next='first';
      do{
        if(next==='L'||next==='R'){
          at=(at+completed.length+(next==='L'?-1:1))%completed.length;
          fx('move',{x:next==='R'?.8:-.8,z:-.7,g:.4});
        }
        next=await listen(completed[at],names,next!=='first');
      }while(next==='again'||next==='L'||next==='R');
    }
    PB.places.leave();
    $('who').textContent='';
    if(direct)showTitle();
    else await calm();
  }
  PB.fm={restore,beginPoint,savePoint,clear,browse,programme};
}
