/* Personal mix, measured profiles and a playable listening guide.
 * No microphone or device list. Screen wake is always opt-in. */
'use strict';
(()=>{
 const groups=[...document.querySelectorAll('.sound-settings')];
 const labels={
   master:'Master volume',speech:'Speech & commentary',music:'Music',
   environment:'Environment & crowd',effects:'Game effects',echo:'Room echo'
 };
 const titles={native:'Standard',D1:'Measured Neumann KU100, as Standard was until version 2.12',D2:'Measured KEMAR'};
 const PROFILE_KEY='audio-pong-2-improved.profile';
 const PHONE_KEY='audio-pong-2-improved.phone';
 const canVibrate=typeof navigator.vibrate==='function';
 const canWake=location.protocol!=='pitchblack:'&&typeof navigator.wakeLock?.request==='function';
 let keepScreen=false;
 AP.vibration=true;
 AP.cueText=false;
 const cue=$('cueText');
 function showPulse(label){
   const text=AP.cueText?label:'';
   if(cue.textContent===text)return;
   cue.textContent=text;
   cue.dataset.cue=text==='Left'||text==='Right'||text==='Swing'?text:'';
 }
 AP.showPulse=showPulse;
 AP.showGate=gate=>{
   if(!gate||!AP.cueText){showPulse('');return;}
   const where=x=>x<-.37?'left':x>.37?'right':'centre';
   const hums=gate.lanes.map(where).join(' + ');
   showPulse('Hum'+(gate.lanes.length===2?'s':'')+' '+hums+' · You '+where(gate.x));
 };
 try{
   const prefs=JSON.parse(localStorage.getItem(PHONE_KEY));
   keepScreen=prefs?.keepScreen===true;
   AP.vibration=prefs?.vibrate!==false;
   AP.cueText=prefs?.cueText===true;
 }catch{}

 // A lock belongs to a visible, unpaused game. Even if the promise
 // resolves late, pause, cancel and pagehide must release the old lock.
 let lock,request,away=false;
 function wakeStatus(msg=''){
   for(const el of document.querySelectorAll('[data-wake-status]')){
     el.textContent=msg;
     el.hidden=!msg;
   }
 }
 const release=sentinel=>{try{sentinel?.release()?.catch(()=>{});}catch{}};
 function dropLock(){
   request=null;
   if(lock){
     const old=lock;
     lock=null;
     release(old);
   }
 }
 async function updateLock(){
   if(!canWake||!keepScreen||document.hidden||away||$('game').hidden||AP.paused){
     dropLock();
     return;
   }
   if(request||lock)return;
   const ticket=request=Symbol();
   try{
     const taken=await navigator.wakeLock.request('screen');
     if(request!==ticket){release(taken);return;}
     lock=taken;
     wakeStatus();
     taken.addEventListener('release',()=>{
       if(taken!==lock)return;
       lock=null;
       wakeStatus('Your device released the screen lock. Pause and resume to try again.');
     },{once:true});
   }catch{
     if(ticket===request)wakeStatus('Your device did not keep the screen awake. Check power saving or screen timeout.');
   }finally{
     if(request===ticket)request=null;
   }
 }
 if(canWake){
   const observer=new MutationObserver(updateLock);
   for(const id of ['game','menu'])observer.observe($(id),{attributes:true,attributeFilter:['hidden']});
   document.addEventListener('visibilitychange',updateLock);
   window.addEventListener('pagehide',()=>{away=true;dropLock();});
   window.addEventListener('pageshow',()=>{away=false;updateLock();});
 }
 function phoneOption(key,title){
   const label=document.createElement('label'),box=document.createElement('input');
   label.className='wide cap-switch';
   box.type='checkbox';
   box.dataset[key]='';
   label.append(box,title);
   return label;
 }
 const menuButtons=[...document.querySelectorAll('#begin,[data-mode-start],[data-listen],#oopen')];
 let activeProfile='native',pending=false;
 const launchLock=()=>{
   for(const b of menuButtons)b.disabled=pending||!!AP.opening;
   for(const el of document.querySelectorAll('#home [data-profile]'))el.disabled=pending||!!AP.opening;
 };
 AP.launchLock=launchLock;

 function setStatus(s){
   for(const g of groups)g.querySelector('[data-profile-status]').textContent=s;
 }
 function selectControl(title,key,items){
   const label=document.createElement('label'),text=document.createElement('span');
   label.className='wide';
   text.textContent=title;
   const el=document.createElement('select');
   el.dataset[key]='';
   el.setAttribute('aria-label',title);
   for(const [value,title] of Object.entries(items))el.add(new Option(title,value));
   label.append(text,el);
   return label;
 }
 function controls(g,i){
   const frag=document.createDocumentFragment();
   for(const [key,name] of Object.entries(labels)){
     const lab=document.createElement('label'),title=document.createElement('span');
     const out=document.createElement('output'),input=document.createElement('input');
     title.textContent=name;
     input.type='range';
     input.min='0';input.max='150';input.step='5';
     input.dataset.mix=key;
     input.id='mix-'+i+'-'+key;
     input.setAttribute('aria-label',name);
     out.setAttribute('for',input.id);
     out.dataset.mixOut=key;
     lab.append(title,out,input);
     frag.append(lab);
   }
   frag.append(selectControl('Aim assistance','assist',{
     guide:'Predictive guide',full:'Extra assistance',off:'No predictive assistance'
   }));
   frag.append(selectControl('Headphone profile','profile',titles));
   const status=document.createElement('p');
   status.dataset.profileStatus='';
   status.setAttribute('role','status');
   status.textContent=titles.native+' selected.';
   frag.append(status);
   const advance=selectControl(PONG_SWING?'Earlier swing cues':'Headphone delay','timing',{
     auto:'Automatic',0:'Off',60:'60 ms',120:'120 ms',180:'180 ms',240:'240 ms'
   });
   const timingSelect=advance.querySelector('select');
   timingSelect.prepend(timingSelect.querySelector('[value=auto]'));
   const help=document.createElement('p');
   help.id='timingHelp'+i;
   help.textContent='Automatic uses the output delay your browser reports. '+(PONG_SWING
     ?'If your swings sound late on wireless headphones, try 120 ms. This only moves the heartbeat and sharp swing cue.'
     :'If the guide sounds run into the hit on wireless headphones, try 120 ms. This only clears other sounds out of the way sooner.');
   advance.querySelector('select').setAttribute('aria-describedby',help.id);
   frag.append(advance,help);
   const mixNote=document.createElement('p');
   mixNote.dataset.mixNote='';
   mixNote.setAttribute('role','status');
   mixNote.id='mixNote'+i;
   mixNote.hidden=true;
   frag.append(mixNote);
   if(i){
     const cap=document.createElement('label');
     cap.className='wide cap-switch';
     cap.innerHTML='<input type="checkbox" data-captions>Show captions while playing';
     frag.append(cap);
   }
   const cueLabel=phoneOption('cueText','Show solo ball cues as text');
   const about=document.createElement('p');
   about.id='cueHelp'+i;
   about.textContent='Follows the clicks, sparkles and tunnel hums. With aim assistance off, it shows the beeps instead.';
   cueLabel.firstChild.setAttribute('aria-describedby',about.id);
   frag.append(cueLabel,about);
   if(canVibrate)frag.append(phoneOption('vibrate','Vibrate for hits and points'));
   if(canWake){
     const note=document.createElement('p');
     note.dataset.wakeStatus='';
     note.hidden=true;
     note.setAttribute('role','status');
     frag.append(phoneOption('keepScreen','Keep screen awake during play'),note);
   }
   const reset=document.createElement('button');
   reset.type='button';
   reset.dataset.resetMix='';
   reset.textContent='Reset volumes';
   reset.onclick=()=>PB.setMix({master:1,speech:1,music:1,environment:1,effects:1,echo:1});
   frag.append(reset);
   g.append(frag);
 }
 let reading;
 function refresh(){
   $('game').toggleAttribute('data-cue-text',AP.cueText);
   const mix=PB.getMix();
   const quiet=!mix.master||!mix.speech;
   const notice=$('soundNotice');
   const mute=!mix.master?'Master volume is muted.':!mix.effects?'Game effects are muted.':'';
   const warning=mute?mute+' Raise the volume to hear the ball.'+(AP.cueText?'':' Solo ball cues can also appear as text.'):'';
   const words=[warning,quiet?'Captions stay on while voices are muted.':''].filter(Boolean).join(' ');
   if(notice.querySelector('p').textContent!==warning)notice.querySelector('p').textContent=warning;
   notice.hidden=!mute;
   // Announce text only if the game cannot speak it. Keep the user's
   // original caption preference when the voice becomes audible again.
   for(const id of ['cap','ruleText'])$(id).setAttribute('aria-live',quiet?'polite':'off');
   if(reading!==AP.captions()){
     reading=AP.captions();
     if(reading)AP.showCurrentCaption?.();
     else $('cap').textContent=$('ruleText').textContent='';
   }
   for(const g of groups){
     for(const k of Object.keys(labels)){
       const n=Math.round((mix[k]??1)*100);
       const slider=g.querySelector('[data-mix='+k+']');
       slider.value=n;
       slider.setAttribute('aria-valuetext',n+'%');
       g.querySelector('[data-mix-out='+k+']').value=n+'%';
     }
     g.querySelector('[data-assist]').value=AP.save.assist;
     g.querySelector('[data-profile]').value=activeProfile;
     g.querySelector('[data-profile]').disabled=pending||!!AP.opening;
     g.querySelector('[data-timing]').value=PB.getTiming();
     g.querySelector('[data-cue-text]').checked=AP.cueText;
     if(canVibrate)g.querySelector('[data-vibrate]').checked=AP.vibration;
     if(canWake)g.querySelector('[data-keep-screen]').checked=keepScreen;
     const caption=g.querySelector('[data-captions]')||$('caps');
     const note=g.querySelector('[data-mix-note]');
     if(note.textContent!==words)note.textContent=words;
     note.hidden=!words;
     caption.checked=reading;
     caption.disabled=quiet;
     if(quiet)caption.setAttribute('aria-describedby',note.id);
     else caption.removeAttribute('aria-describedby');
   }
 }
 // What the player found by listening is worn whenever Standard is chosen, so its name says so.
 AP.woreEars=async()=>{
   if(activeProfile!=='native')await profile('native');
   nameEars();
 };
 function nameEars(){
   const mine=globalThis.PBEars?.saved().profile;
   titles.native=mine==null?'Standard':'The ears you found';
   for(const g of groups)g.querySelector('[data-profile] option[value=native]').textContent=titles.native;
   if(activeProfile==='native')setStatus(titles.native+' selected.');
 }
 async function profile(id){
   if(pending||AP.opening)return;
   pending=true;
   stopPreview();
   launchLock();
   if(!$('home').hidden)$('ready').textContent='Loading '+titles[id]+'…';
   refresh();setStatus('Loading '+titles[id]+'…');
   try{
     if(id!=='native'){
       const rates=PB.ctx?[PB.ctx.sampleRate]:[48000,44100];
       await Promise.all(rates.map(rate=>PBHRTF.load(id,rate)));
     }
     await PBHRTF.select(id,PB.ctx?.sampleRate||48000);
     PB.fitHead();
     activeProfile=id;
     try{localStorage.setItem(PROFILE_KEY,id);}catch{}
     setStatus(titles[id]+' selected.');
   }catch{
     await PBHRTF.select('native');
     PB.fitHead();
     activeProfile='native';
     setStatus('The measured profile did not load. The standard one is ready to use.');
   }finally{
     pending=false;
     launchLock();
     if(!$('home').hidden)$('ready').textContent='';
     refresh();
   }
 }

 // The game's actual cue assets, levels and positions. The title only
 // auditions sounds. It never creates a court, spends money or writes a win.
 const sides=(sign,delay=0)=>[
   [delay,'b_sch',{x:1.35*sign,z:-.72,bal:.47*sign,g:.69,rate:.97}],
   [delay+.26,'b_sch',{x:1.02*sign,z:-.89,bal:.28*sign,g:.73,rate:1.18}],
   [delay+.52,'b_sch',{x:.66*sign,z:-.9,bal:.15*sign,g:.68,rate:1.39}]
 ];
 const lessons={
   stereo:['Listen left, then right.',()=>[...sides(-1),...sides(1,1.22)]],
   guide:['A short tap left, then a longer slide right. Release when you hear the soft sparkle.',()=>[
     [0,'move',{...courtPosition(-.32),g:.39,rate:.75,wet:.02,cue:true}],
     [.28,'spark',{x:0,z:-1.1,g:.38,rate:1.05,wet:.025,cue:true}],
     [1.13,'move',{...courtPosition(1.02),g:.39,rate:1.2,wet:.02,cue:true}],
     [1.51,'move',{...courtPosition(.55),g:.39,rate:1.2,wet:.02,cue:true}],
     [1.82,'spark',{x:0,z:-1.1,g:.38,rate:1.05,wet:.025,cue:true}]
   ]],
   smash:['Heartbeat, sharp sparkle, swing. A clean smash sends the ball away.',()=>[
     [0,'b_sch',{x:0,z:-2.3,g:.72,rate:1.15}],
     [.27,'b_sch',{x:0,z:-1.9,g:.72,rate:1.3}],
     [.49,'b_sch',{x:0,z:-1.7,g:.72,rate:1.44}],
     [.62,'heart',{mode:'self',g:.34,rate:2.18,slice:.45}],
     [.69,'b_sch',{x:0,z:-1.48,g:.7,rate:1.59}],
     [.85,'spark',{x:0,z:-.7,g:.57,rate:1.8}],
     [.96,'swoosh',{x:.22,z:-.4,y:-.14,g:.53}],
     [1.02,'smash',{x:0,z:-.78,y:-.09,g:1.10}],
     [1.16,'b_sch',{x:.3,z:-1.6,g:.4,rate:.72}],
     [1.48,'b_sch',{x:.6,z:-2.4,g:.4,rate:.72}]
   ]],
   feet:['Your shoes are close. The opponent is moving on the far side of the court.',()=>[
     ...[0,.23,.46].map((dt,i)=>[dt,'shuffle',{x:i%2?.19:-.19,y:-.87,z:-.38,g:.38}]),
     [.68,'squeak',{x:-.18,y:-.8,z:-.42,g:.31}],
     ...[1.08,1.37,1.66,1.98].map((dt,i)=>[dt,'wood',{x:i*1.15-1.65,z:-3.2,y:-.86,g:.65}])
   ]],
   hits:[PONG_SWING?'Your return, their reply, then your smash.':'The middle of the paddle, then its left side, then its right. The ball leaves the same way.',()=>[
     ...(PONG_SWING?[
       [0,'thud0',{x:-.24,z:-.72,y:-.11,g:.84}],
       [.6,'twack',{x:1.65,z:-3.1,g:1.08}]
     ]:[0,-.85,.85].flatMap((off,i)=>[
       [i*1.3,'thud0',{x:Math.sin(off*1.15)*.85,z:-Math.cos(off*1.15)*.85,y:-.11,g:.84,rate:.94+.3*Math.abs(off)}],
       ...[.25,.55].map(dt=>[i*1.3+dt,'b_sch',{x:off*dt*2.6,z:-1-dt*2,g:.4,rate:.72}])
     ])),
     ...(PONG_SWING?[
       [1.13,'swoosh',{x:.23,z:-.45,g:.56}],
       [1.24,'smash',{x:.2,z:-.78,y:-.09,g:1.10}]
     ]:[])
   ]],
   bounce:['A wall bounce can send the ball across to the other ear.',()=>[
     [0,'b_far',{x:-.75,z:-2.4,g:.67,rate:.96}],
     [.28,'b_far',{x:-1.44,z:-1.8,bal:-.42,g:.72,rate:1.12}],
     [.49,'wallk',{x:-1.6,z:-.12,bal:-.75,g:.66}],
     [.64,'b_far',{x:-1.25,z:-1.45,bal:-.35,g:.76,rate:1.27}],
     [.86,'b_far',{x:-.28,z:-1.25,g:.74,rate:1.42}],
     [1.04,'b_far',{x:.56,z:-1.14,bal:.35,g:.77,rate:1.57}],
     [1.19,'b_far',{x:.98,z:-.32,bal:.61,g:.78,rate:1.67}]
   ]]
 };
 let preview=null;
 function stopPreview(){
   const was=preview;
   if(!was)return;
   preview=null;
   for(const s of was.sources)s.stop(.025);
   clearTimeout(was.timer);
   was.button.setAttribute('aria-pressed','false');
   $('listenStatus').textContent='';
   $('unmute').pause();
 }
 async function audition(button){
   if(pending||AP.opening||$('home').hidden)return;
   const same=button===preview?.button;
   stopPreview();if(same)return;
   const [title,events]=lessons[button.dataset.listen],plan=events();
   const row=preview={button,sources:[]};
   button.setAttribute('aria-pressed','true');
   $('listenStatus').textContent='Loading sounds…';
   try{
     keepAudioActive();
     await PB.start();
     const ids=plan.flatMap(([,name])=>[name,...(PB.courtTakes[name]||[])]);
     await PB.warm(ids);
     if(preview!==row||document.hidden||$('home').hidden)return;
     PB.setRoom(.5,.20,5000);
     const zero=PB.now()+.065;
     let duration=0;
     for(const [delay,n,opts] of plan){
       const s=PB.play(n,{wet:.08,...opts,at:zero+delay});
       if(s.dead)throw new Error('Missing demo clip');
       row.sources.push(s);
       duration=Math.max(duration,delay+s.dur);
     }
     const levels=PB.getMix();
     const note=!levels.master||!levels.effects?'Master or game effects volume is muted.':title;
     $('listenStatus').textContent=note;
     // The audio clock can lag wall time while the device changes
     // output. Do not cut off a demonstration's last pulse.
     const expires=performance.now()+10000;
     const finish=()=>{
       if(preview!==row)return;
       if(performance.now()>=expires){
         stopPreview();
         $('listenStatus').textContent='Sound stopped. Tap the example to listen again.';
         return;
       }
       const remaining=zero+duration+.16-PB.now();
       if(remaining>0){row.timer=setTimeout(finish,Math.min(350,remaining*1000+10));return;}
       stopPreview();
       $('listenStatus').textContent=note;
     };
     row.timer=setTimeout(finish,(duration+.23)*1000);
   }catch{
     if(preview===row){stopPreview();$('listenStatus').textContent='The sounds did not load. Try again.';}
   }
 }
 AP.stopPreview=stopPreview;
 for(const b of document.querySelectorAll('[data-listen]'))b.onclick=()=>audition(b);
 $('listenGuide').addEventListener('toggle',()=>{if(!$('listenGuide').open)stopPreview();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPreview();});
 window.addEventListener('pagehide',stopPreview);
 groups.forEach(controls);
 nameEars();
 PB.onMix=refresh;
 $('caps').addEventListener('change',refresh);
 $('adjustSound').onclick=()=>{
   const settings=$('home').querySelector('[data-audio-settings]');
   settings.open=true;
   const key=PB.getMix().master?'effects':'master';
   const input=settings.querySelector('[data-mix='+key+']');
   input.focus({preventScroll:true});
   input.scrollIntoView({block:'center'});
 };
 refresh();
 for(const g of groups){
   g.addEventListener('input',e=>{
     const el=e.target;
     if(el.dataset.mix)PB.setMix({[el.dataset.mix]:Number(el.value)/100});
   });
   g.addEventListener('change',e=>{
     const el=e.target;
     if(el.matches('[data-vibrate],[data-keep-screen],[data-cue-text]')){
       if(el.hasAttribute('data-cue-text')){
         AP.cueText=el.checked;
         AP.C?._ears?.clearText?.();
         showPulse('');
       }else if(el.hasAttribute('data-vibrate')){
         AP.vibration=el.checked;
         if(!el.checked)try{navigator.vibrate(0);}catch{}
       }else{
         keepScreen=el.checked;
         wakeStatus();
         updateLock();
       }
       try{localStorage.setItem(PHONE_KEY,JSON.stringify({keepScreen,vibrate:AP.vibration,cueText:AP.cueText}));}catch{}
       refresh();
     }else if(el.hasAttribute('data-assist')){
       AP.save.assist=el.value;store();
       if(AP.C&&'assist'in AP.C)AP.C.assist=el.value;
       AP.C?._ears?.clearText?.();
       showPulse('');
       if(AP.paused)AP.updatePauseRule();
       refresh();
     }else if(el.hasAttribute('data-profile'))profile(el.value);
     else if(el.hasAttribute('data-timing')){PB.setTiming(el.value);refresh();}
     else if(el.hasAttribute('data-captions')){
       $('caps').checked=el.checked;$('caps').dispatchEvent(new Event('change'));
     }
   });
   g.addEventListener('keydown',e=>{
     if(e.target.matches('input,select')&&e.key!=='Escape')e.stopPropagation();
   });
 }
 document.querySelectorAll('[data-mode-start]').forEach(el=>el.addEventListener('click',()=>{
   if(!pending&&AP.startMode)AP.startMode(el.dataset.modeStart);
 }));
 new MutationObserver(()=>{if(!$('menu').hidden)refresh()}).observe($('menu'),{attributes:true,attributeFilter:['hidden']});
 try{
   const saved=localStorage.getItem(PROFILE_KEY);
   if(saved==='D1'||saved==='D2')profile(saved);
 }catch{}
 window.render_game_to_text=()=>JSON.stringify({
   mode:$('game').hidden?'title':$('pad').dataset.m,paused:!!AP.paused,score:AP.C?.score||null,
   player:AP.C?.p||null,balls:AP.C?.balls?.map(x=>({x:x.x,y:x.y,vx:x.vx,vy:x.vy,id:x.id})),
   assist:AP.save?.assist,profile:PBHRTF.selected,caption:$('cap').textContent
 });
})();
