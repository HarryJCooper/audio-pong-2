/* Local progress transfer for the web build. Files contain earned game
 * events, not audio, web addresses, player names, invitations or device
 * preferences. A file never touches storage until a player confirms. */
'use strict';
(()=>{
 const panel=$('transfer');
 if(!panel||location.protocol==='pitchblack:'||!window.File?.prototype.text||
    !window.URL?.createObjectURL||!$('reviewFile').showModal)return;
 const format='audio-pong-2.open',version=1,limit=64*1024;
 const ids=FOES.map(f=>f.id);
 const powers=['goose','nan','tues','trom'];
 const counters=['wins','bis','smash','wit','gates',...powers];
 const encounters=[...ids,'advancedIntro','comeback','endlessIntro','firstLoss',
   'fury','ins','openIntro','shop','ventIntro','wallAim','wallIntro','wallNotes','colin'];
 const numbers=['prog','best','bis','end','wall','diff','old','school','intro','seen'];
 const optional=['rematch','openStage','colinDeal'];
 const tables={
   up:['w','g','s','f','e'],tro:TRO,n:counters,met:encounters,
   replyMood:ids,wonMood:ids,openScores:ids,openReturns:ids,
   openHeard:['dave','search','voices'],highlights:ids
 };
 const fields=[...numbers,...optional,...Object.keys(tables),'eq','sp'];
 const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const check=ok=>{if(!ok)throw Error('Invalid Open file');};
 const only=(value,keys)=>record(value)&&Object.keys(value).every(k=>keys.includes(k));
 const filtered=(obj,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(obj,k)).map(k=>[k,obj[k]]));
 const copied=obj=>JSON.parse(JSON.stringify(obj));
 function snapshot(){
   const current=restoreSave(copied(save));
   const data=filtered(current,fields);
   data.intro=+!!save.intro;
   for(const [key,names] of Object.entries(tables))data[key]=filtered(current[key],names);
   return data;
 }
 function validate(file){
   check(only(file,['format','version','progress'])&&file.format===format&&file.version===version);
   const d=file.progress;
   check(only(d,fields));
   const count=(n,max=999999999)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
   for(const key of numbers){
     const max=({prog:11,best:11,diff:2,old:1,school:1,intro:1,seen:1})[key];
     check(count(d[key],max));
   }
   check(d.prog<=d.best);
   check(Array.isArray(d.sp)&&d.sp.length>0&&d.sp.length<=powers.length&&d.sp[0]==='goose');
   check(d.sp.every(k=>powers.includes(k))&&new Set(d.sp).size===d.sp.length&&d.sp.includes(d.eq));
   for(const [key,names] of Object.entries(tables))check(only(d[key],names));
   for(const [k,v] of Object.entries(d.up))check(count(v,k==='e'?1:3));
   for(const v of Object.values(d.n))check(count(v));
   for(const map of [d.tro,d.met,d.openHeard])for(const v of Object.values(map))check(count(v,1));
   // Answering the rival saves the current match before the first
   // serve. Old Rules also keep this marker until an actual loss.
   if(Object.hasOwn(d,'rematch'))check(ids[d.prog]===d.rematch&&!d.openStage);
   if(Object.hasOwn(d,'openStage'))check(typeof d.openStage==='string');
   if(Object.hasOwn(d,'colinDeal'))check(count(d.colinDeal,1));
   // Run the game's own fixed-shape checks, including the exact allowed
   // samples, event positions, levels and spacing in every radio replay.
   // The normal loader repairs old saves. An import must need no repairs.
   const restored=restoreSave(copied(d));
   for(const k of optional)check(restored[k]===d[k]);
   for(const k of ['replyMood','wonMood','openScores','openReturns','openHeard','highlights']){
     const a=d[k],b=restored[k];
     check(Object.keys(a).length===Object.keys(b).length);
     for(const id of Object.keys(a))check(Object.hasOwn(b,id));
   }
   return d;
 }
 const local=()=>!$('home').hidden&&$('game').hidden&&$('online').hidden&&!AP.opening;
 const status=$('fileStatus'),dialog=$('reviewFile'),choose=$('progressFile');
 const unavailable='Open the title screen and close any online match before moving progress.';
 let pending=null,ticket=0;
 const clear=()=>{
   pending=null;
   ticket++;
   choose.value='';
   if(dialog.open)dialog.close();
 };
 function summary(d){
   const side=({wall:'The Wall',vent:'Be the ball',credits:'Credits'})[d.openStage];
   const who=side||(d.prog===FOES.length?'The Final Final':FOES[d.prog].name);
   const skill=['Gentle','Standard','Sharp'][d.diff];
   const n=Object.values(d.tro).filter(Boolean).length;
   const broadcasts=Object.keys(d.highlights).length;
   return [who,skill+(d.old?' with old rules':''),d.prog+' of 11 won this Open',
     n+(n===1?' trophy':' trophies'),d.bis+(d.bis===1?' biscuit':' biscuits'),
     broadcasts+(broadcasts===1?' FM replay':' FM replays')].join(' · ');
 }
 $('exportProgress').onclick=()=>{
   if(!local()){status.textContent=unavailable;return;}
   try{
     const file={format,version,progress:snapshot()};
     validate(file);
     const data=new Blob([JSON.stringify(file)],{type:'application/json'});
     check(data.size<=limit);
     const link=document.createElement('a');
     link.download='Audio-Pong-2-'+new Date().toISOString().slice(0,10)+'.json';
     const url=link.href=URL.createObjectURL(data);
     setTimeout(()=>URL.revokeObjectURL(url),30000);
     document.body.append(link);
     link.click();
     link.remove();
     status.textContent='Backup ready. Keep the JSON file to restore this progress.';
   }catch{
     status.textContent='Could not prepare this backup. Your current progress is unchanged.';
   }
 };
 choose.onchange=async()=>{
   const file=choose.files[0];
   clear();
   if(!file)return;
   if(!local()){status.textContent=unavailable;return;}
   const me=ticket;
   let d;
   status.textContent='Checking file…';
   try{
     check(file.size>0&&file.size<=limit);
     d=validate(JSON.parse(await file.text()));
   }catch{
     if(me===ticket)status.textContent='Choose a valid Audio Pong 2 backup. Nothing was changed.';
     return;
   }
   if(me!==ticket||!local())return;
   if(unreadable){
     status.textContent='This browser has an unreadable save. Use a different browser to protect it.';
     return;
   }
   pending={data:d,stored:lastWritten,live:JSON.stringify(save)};
   $('hereProgress').textContent=summary(save);
   $('nextProgress').textContent=summary(d);
   status.textContent='';
   dialog.showModal();
   $('reviewSummary').scrollTop=0;
   $('keepProgress').focus();
 };
 $('keepProgress').onclick=()=>{
   clear();
   status.textContent='Kept the current game.';
 };
 dialog.addEventListener('cancel',e=>{e.preventDefault();$('keepProgress').click();});
 $('useProgress').onclick=()=>{
   const file=pending;
   clear();
   if(!file||!local()){status.textContent=unavailable;return;}
   try{
     if(unreadable||file.stored!==localStorage.getItem(KEY)||
        file.stored!==lastWritten||file.live!==JSON.stringify(save)){
       status.textContent='Progress changed while the file was open. Nothing was replaced. Check the current game first.';
       return;
     }
     // Only the known progress properties change. Keep the local
     // microphone preferences, calibration and accessibility options.
     const next={...save};
     for(const key of fields)delete next[key];
     Object.assign(next,file.data);
     next.met={...filtered(save.met,['online','goosewait']),...next.met};
     next.n={...filtered(save.n,['online']),...next.n};
     const text=JSON.stringify(next);
     localStorage.setItem(KEY,text);
     lastWritten=text;
     for(const key of fields)delete save[key];
     Object.assign(save,next);
   }catch{
     status.textContent='This browser could not save the backup. Nothing was replaced.';
     return;
   }
   won.length=0;
   saveMessage('');
   refreshTitle();
   status.textContent='Restored. '+summary(save);
   status.focus();
 };
 panel.addEventListener('toggle',()=>{if(!panel.open)clear();});
 window.addEventListener('pagehide',clear);
 new MutationObserver(()=>{if(!local())clear();}).observe($('game'),{attributes:true,attributeFilter:['hidden']});
 panel.hidden=false;
})();
