/* Audio Pong 2: everything around the matches. */
'use strict';
const AP = globalThis.AP || (globalThis.AP = {}); Object.assign(AP, { save, held });
const clip=(id,fallback)=>L[id]?id:fallback;
const V_OF = p => Object.keys(L).filter(k => k.startsWith(p) && !FOES.some(f => k.startsWith(f.id + '_')));
const calm = async (tune = 'u_menu', at = null, v = .4) => { C = null; hud(); PB.setRoom(.5, .22, 5000); await more([tune, at].filter(Boolean)); place(at); music(tune, v); };

// ---------------------------------------------------------------- a menu made of sound. items: [line, function or value]
async function menu(items, o = {}) {
  let i=o.at||0,currentRead=0;const menuLife=life;mode(o.mode || 'menu');
  const read = () => { const ticket=++currentRead,id=typeof items[i][0]==='function'?items[i][0]():items[i][0];if(cur&&!cur.dead)cur.stop(.04);PB.get(id).then(()=>{if(ticket!==currentRead||life!==menuLife)return;bark(id);cur=[...PB.srcs].find(s=>s.id===id&&!s.dead);}).catch(()=>{});$('cap').textContent=L[id]?.[1]||'';};
  lastAsk = read; read();
  for (;;) {
    const k = await ask(['L', 'R', 'A', 'U']);
    if (k === 'L' || k === 'R') { i = (i + (k === 'R' ? 1 : -1) + items.length) % items.length; fx('move', { x: k === 'R' ? .8 : -.8, z: -.7, g: .5, rate: .8 + .5 * i / items.length }); read(); }
    else if (k === 'U') { fx('back', { g: .5 }); if (cur) cur.stop(.04); lastAsk = null;currentRead++; return o.back ? ['back', i] : ['none', i]; }
    else { const r = items[i][1]; fx(r === 'locked' ? 'no' : 'ok', { g: .5 }); if (r === 'locked') { bark('m_lock'); continue; } if (typeof r === 'function') { const again = await r(); if (again !== false) { read(); continue; } } if (cur) cur.stop(.04); lastAsk = null;currentRead++; return [r, i]; }
  }
}
async function mainMenu() {
  await calm(); await warm(FX().concat(V_OF('m_'), V_OF('s_')), true);
  if (!save.seen) { save.seen=1;store();mode('skip');await say('m_how',{gap:0}); }
  let at = 0;
  for (;;) {
    await calm(); const p = save.prog;
    const [r,i]=await menu([[p?'m_cont':'m_tour','tour'],...(L.m_quick?[['m_quick','quick']]:[]),['m_school','school'],...(L.m_practice?[['m_practice','practice'],['m_advanced','advancedSchool'],['m_cal','calibrate']]:[]), ['m_end', 'endless'], ['m_wall', 'wall'], ['m_ball', 'ball'], ['m_house', 'house'], ...(AP.hasOnline&&L.m_online?[['m_online','online']]:[]), ['m_two', 'duo'], ['m_shop', 'shop'], ['m_cab', 'cab'], ['m_set', 'set']], { at }); at = i;
    if (r === 'none') continue;
    if(r==='online')return AP.openOnline();
    if(r==='quick')await quick();if(r==='practice')await practice();if(r==='advancedSchool')await advancedSchool();if(r==='calibrate')await calibrate();if (r === 'tour') await tour(); if (r === 'school') { const [kind]=await menu([[clip('m_practice','t3'),'practice'],[clip('m_advanced','t13'),'advanced'],['m_back','back']],{back:1});if(kind==='practice')await school();if(kind==='advanced')await advancedSchool(); } if (r === 'endless') await endless(); if (r === 'wall') await wall(); if (r === 'ball') await vent(); if (r === 'house') await house(); if (r === 'duo') await duo(); if (r === 'shop') await shop(); if (r === 'cab') await cabinet(); if (r === 'set') await settings();
    await giveTrophies(); await warm(FX().concat(V_OF('m_'), V_OF('s_')), true);
  }
}
async function settings() {
  const cyc = (k, n) => () => { save[k] = (save[k] + 1) % n; store(); if (k === 'mus') PB.musOn(save.mus); if (k === 'gfx') document.body.dataset.gfx = save.gfx; };
  await menu([[() => ['s_easy', 's_norm', 's_hard'][save.diff], cyc('diff', 3)], [() => save.mus ? 's_mus1' : 's_mus0', cyc('mus', 2)], [() => save.com ? 's_comon' : 's_comoff', cyc('com', 2)], [() => save.old ? 's_oldon' : 's_oldoff', cyc('old', 2)], [() => ['s_gfx1', 's_gfx2', 's_gfx3'][save.gfx], cyc('gfx', 3)],
    ['s_wipe', async () => { save.prog = 0; save.met = {}; store(); await say('s_wiped'); }], ['m_back', 'back']], { back: 1 });
}
async function cabinet() { const got = TRO.filter(k => save.tro[k]); await warm(['z0', 'z1', 'z_n', ...got.map(k => 'z_' + k)]); if (!got.length) return say('z_n'); await say('z0', { gap: 0 }); await num(got.length); await say('z1'); await menu([...got.map(k => ['z_' + k, () => {}]), ['m_back', 'back']], { back: 1 }); }

// ---------------------------------------------------------------- Nan's shop
async function shop() {
  await warm([...V_OF('sh'), ...V_OF('su_'), ...V_OF('n'), 'bis']); await calm('u_shop', 'a_shop', .4); PB.setRoom(.35, .25, 4000); fx('doorb', { x: 1, z: -1, g: .5 }); await wait(.5); await say(save.met.shop ? 'sh2' : 'sh1'); if (!save.met.shop) { save.met.shop = 1; store(); await say('sh_how'); }
  const have = async () => { await say('sh_have', { gap: 0 }); await num(save.bis); await say('bis'); }; await have();
  const cost = k => k === 'e' ? 15 : [8, 14, 22][save.up[k] || 0], pay = c => { if (save.bis < c) { fx('no', { g: .4 }); return false; } save.bis -= c; store(); fx('till', { g: .7 }); return true; };
  const price = async c => { await say('sh_cost', { gap: 0 }); await num(c); await say('bis'); };
  const buy = k => async () => { const m = k === 'e' ? 1 : 3; if ((save.up[k] || 0) >= m) return say('sh_max'); await price(cost(k)); if (!pay(cost(k))) return say('sh_no'); save.up[k] = (save.up[k] || 0) + 1; store(); await say(pick(['sh_yes', 'sh_yes2'])); await have(); };
  const sp = k => async () => { if (!save.sp.includes(k)) { await price(15); if (!pay(15)) return say('sh_no'); save.sp.push(k); } save.eq = k; store(); fx('stamp', { g: .5 }); await say('sh_eq'); };
  await menu([['sh_w', buy('w')], ['sh_g', buy('g')], ['sh_s', buy('s')], ['sh_e', buy('e')], ['sh_f', buy('f')], ['su_n', sp('nan')], ['su_t', sp('tues')], ['su_b', sp('trom')], ['su_g', sp('goose')], ['m_back', 'back']], { mode: 'shop', back: 1 });
  await say('sh_bye'); fx('crash', { x: 1.5, z: -.5, g: .35 }); fx('cat', { x: 2, z: -.5, g: .5 }); await wait(.8);
}

// ---------------------------------------------------------------- short, playable coaching; deeper techniques are optional.
async function practiceSession(kind='intro') {
  C=null; hud(); mode('skip'); await warm([...FX(),...V_OF('t'),'b_sch','a_sch','hp','hl','hr','hq'],true);
  await calm('u_shop','a_sch',.1);mode('game');
  const events={},c=newCourt({T:2.6,w:.34,smashWin:.22,assist:save.assist||'guide',f:{},opp:{w:3,spd:1.1,err:0,smash:0,mean:0},furyRate:0,crates:false,say:(e,d)=>on(e,d)});
  c.board=0;const ears=new Ears(c,{skin:'sch'});
  function on(e,d){if(e!=='fury')ears.on(e,d);events[e]=d||true;if(e==='hit')events.returned=true;if(e==='point'&&d.who===1)events.missed=true;}
  const sayLive=async(...ids)=>{hands(c);await say(...ids,{keep:1,gap:0});};
  const topic=text=>{c.label=text;hud();};
  const clear=()=>{for(const k in events)delete events[k];};
  async function feed({x=c.p.x,vx=0,y=.88,T=2.6,follow=false}={}){
    clear();hands(c);c.T=T;c.cool=0;c.lastHit=null;c.q.x=x;c.serve(false);
    const b=c.balls[0];Object.assign(b,{x,y,vx,vy:-1/T});await until(()=>events.returned||events.missed,6);
    if(events.returned){await wait(.13);if(follow)await until(()=>events.back||events.point,3);}
    c.live=false;c.balls=[];onTap=null;const out={...events,landing:events.hit?.b?c.land(events.hit.b,1):null};await wait(.15);return out;
  }
  async function feedback(e,smash=false){const msg=e.missed||!e.returned?'t8b2':smash?(e.smash?'t12g':e.hit?.early?'t12w':'t12n'):'t8g';mode('skip');await say(msg,{gap:0});mode('game');}
  let returned=false,smash=false;
  try{
    if(kind==='intro'||kind==='school'){
      topic('Slide left and right');let left=0,right=0;const slide=dt=>{if(c.p.v<-.35)left+=dt;if(c.p.v>.35)right+=dt;};PB.ticks.add(slide);try{await sayLive('t3');await until(()=>left>.15&&right>.15,2.5);}finally{PB.ticks.delete(slide);}if(left>.15&&right>.15)fx('ok',{g:.32});
      topic('Return: follow the beeps until they sparkle');
      if(kind==='intro'&&L.t_quick){await sayLive('t_quick');fx('b_sch',{x:0,z:-1.2,g:.75,cue:true});fx('spark',{x:0,z:-1,g:.5,cue:true});await wait(.3);}else{await sayLive('t5');const demo=sayLive('t6');await wait(.9);fx('b_sch',{x:0,z:-1.2,g:.75,cue:true});fx('spark',{x:0,z:-1,g:.5,cue:true});await demo;}
      topic('Return the ball');const e=await feed({x:clamp(c.p.x+(c.p.x>.15?-.35:.35),-.65,.65),T:2.7});returned=!!e.returned;
      if(kind==='school'){await feedback(e);if(L.t_guide)await sayLive('t_guide');}
      topic('Smash: swing as the ball arrives');if(kind!=='intro'||!L.t_quick)await sayLive('t9');else if(L.t_urgent&&save.assist!=='off')await sayLive('t_urgent');
      const m=await feed({x:c.p.x,T:2.35});smash=!!m.smash;
      if(kind==='school'){await feedback(m,true);if(L.t_urgent)await sayLive('t_urgent');if(!smash){await sayLive('t10');const r=await feed({x:c.p.x,T:2.4});smash=!!r.smash;await feedback(r,true);}}
    }else{
      topic('Advanced Paddle School');if(!save.met.advancedIntro){await sayLive('t1','t2');save.met.advancedIntro=1;store();}topic('Timed smash');await sayLive('t9','t10');
      for(let i=0;i<2;i++){const m=await feed({x:c.p.x,T:i?1.95:2.6});smash=smash||!!m.smash;await feedback(m,true);}
      topic('Bank reading: listen to the ball ricochet off the wall, then return it');await sayLive(clip('t_bank','t5'),'t7b');
      for(const sign of [-1,1]){const b=await feed({x:sign*.72,vx:sign*.92,T:2.7});returned=returned||!!b.returned;await feedback(b);}
      topic('Directional placement and spin: steer as the ball touches your paddle');await sayLive('t13',clip('t_spin','t14'));
      // Real placement lesson: the sheep is spatially anchored to one half. The
      // outgoing ball follows the actual court steering and wall-reflection physics.
      for(const sign of [-1,1]){
        const p=ears.far(sign*.66,2.5);fx('baa1',{...p,g:1});const e=await feed({x:c.p.x,T:2.6});
        if(e.returned&&e.landing!=null){const avoids=Math.sign(e.landing)!==sign||Math.abs(e.landing)<.25;mode('skip');await say(avoids?'t15g':'t15b',{gap:0});mode('game');}
        else await feedback(e);
      }
      topic('Special power: press Special when fury lights up');await sayLive('t16');
      const eq=save.eq;save.eq='goose';try{c.fury=100;hud();fx('fury',{g:.55});clear();hands(c);c.serve(false);await until(()=>events.special||events.point,5);c.live=false;c.balls=[];if(events.special){mode('skip');await say('t17',{gap:0});}}finally{save.eq=eq;}
    }
  }finally{ears.end();c.live=false;c.balls=[];if(C===c){C=null;onTap=null;hud();mode('skip');}}
  // Intro never holds up the Open. Certificates still require a real return and smash.
  if(kind!=='intro'&&returned&&smash){await say('t18',{gap:0});if(!save.school){save.school=1;earn(5);}trophy('school');store();}
  if(kind==='intro'){save.intro=1;store();}
  return {returned,smash};
}
async function school(){return practiceSession('school');}
async function advancedSchool(){return practiceSession('advanced');}
async function practice(){return practiceSession('school');}
async function quick(){
  let again=true;do{await match(0,{quick:true,again,house:1,to:3,mute:1,f:{sheep:0}});await calm('u_menu',null,.25);mode('next');const line='k_ret';lastAsk=()=>bark(line);bark(line);cur=[...PB.srcs].find(x=>x.id===line&&!x.dead);const key=await ask(['L','R','A']);if(cur)cur.stop(.04);lastAsk=null;if(key==='R')await shop();if(key==='A')return;again=true;}while(true);
}
// ---------------------------------------------------------------- the Open
const TALE = { 4: 'cs2', 5: 'cs3', 6: 'cs4', 7: 'cs5', 8: 'cs6', 9: 'cs7' };
async function tour() {
  if (save.prog >= FOES.length) { save.prog = 0; store(); }
  mode('skip'); await warm([...V_OF('i'), ...V_OF('k_'), ...V_OF('r')]);
  if (!save.prog && !save.met.openIntro) { music(null); fx('drumroll', { g: .4 }); await wait(1); await say('i1'); fx('c_cheer', { mode: 'bed', g: .5 }); if (save.com) await say('ci1', 'ci2', 'ci3', 'ci4'); await say('i2', 'i3'); if (save.com) await say('ci5', 'ci6');save.met.openIntro=1;store(); }
  let again = false;
  for (;;) {
    const i = save.prog, win = await match(i, { again }); await warm([...V_OF('k_'), ...V_OF('r'), ...V_OF('co'), ...V_OF('cs')]);
    let msg = 'k_nxt';
    if (win) {
      again = false; earn(FOES[i].pay); if (i === 0) trophy('first'); if (i === 8) trophy('mum'); if (i === 9) trophy('emp'); save.prog = i + 1; save.best = Math.max(save.best, save.prog); store();
      if (i === 9) { await say('emp_lose2'); await giveTrophies(); }
      else if (i === 10) { await giveTrophies(); return ending(); }
      else {
        await say(pick(seq('k_win', 3))); await giveTrophies(); await calm('u_menu', null, .2); mode('skip');
        if (i === 2) { await say('co1', 'co2', 'co3', 'co4'); await wall({ bonus: 1 }); await say('cs1'); }
        if (i === 7) { await vent({ bonus: 1 }); }
        if (TALE[i + 1]) await say(TALE[i + 1]);
        fx('move', { x: 1.8, z: -.6, g: .3, rate: .5 }); await say(pick(seq('r', 10)));
      }
    } else { again = true; if (save.old) { save.prog = 0; store(); again = false; await say('k_old'); } else { await say(pick(seq('k_lose', 3))); msg = 'k_ret'; } }
    for (;;) {
      await calm('u_menu', null, .3); mode('next'); lastAsk = () => bark(msg); onTap = null; bark(msg);cur=[...PB.srcs].find(x=>x.id===msg&&!x.dead);const k=await ask(['L','R','A']);if(cur)cur.stop(.05); lastAsk = null; fx('ok', { g: .4 });
      if (k === 'R') { await shop(); await warm(V_OF('k_')); continue; } if (k === 'A') return; break;
    }
  }
}
async function ending() {
  mode('skip'); await Promise.all([PB.getPack('mum'), PB.getPack('cln')]); await warm([...V_OF('f'), 'fp1', 'fp2', 'fp3', 'fw1', 'fw2', 'fw3', 'fx']); await calm('u_mum', 'a_cln', .3); fx('scream', { x: 1, z: -2, g: .4 }); await wait(1); await say('f1'); fx('stamp', { x: 0, z: -1.5, g: 1 }); await wait(.7); await say('f2', 'f3'); mode('pick'); lastAsk = () => bark('f4'); const t = say('f4', { keep: 1 }).catch(() => {}); let k; do k = await ask(['L', 'R', 'A']); while (k === 'A' && (bark('f4'), 1)); if (cur) cur.stop(.05); await t; lastAsk = null; mode('skip');
  if (k === 'L') { fx('slowup', { g: .5 }); await wait(1.3); fx('crash', { x: 1, z: -1, g: .3 }); await say('fp1', 'fp2'); music('u_shop', .35); for (let i = 0; i < 6; i++) { fx('step', { x: i * .5, z: -.5 - i, g: .8 }); await wait(.45); if (i === 3) fx('bump', { x: 2, z: -3, g: .9 }); } await say('fp3'); trophy('person'); }
  else {
    await say('fw1', 'fw2'); music(null); for (let i = 0; i < 9; i++) { const p = Math.sin(i * 1.3) * .8; for (let j = 0; j < 4; j++) { fx('b_sch', { x: p * j / 2, z: -3 + j * .6, rate: .9 + j * .2, g: .6 }); await wait(.16); } fx(i % 2 ? 'twack' : 'thud1', { x: p, z: -1, g: .9 }); if (i === 4) bark('fx', { at: [p, -1] }); await wait(i === 4 ? 1.8 : .1); } music('u_mum', .35); await say('fw3'); trophy('plank');
  }
  await calm('u_menu', 'a_cln', .5); fx('c_cheer', { mode: 'bed', g: .6 }); await say('fz1', 'fz2', 'fz3'); await giveTrophies(); save.prog = 0; store(); await wait(1);
}

// ---------------------------------------------------------------- endless
async function endless() {
  await PB.getPack('end'); C = null; hud(); mode('skip'); await warm([...FX(), ...V_OF('x'), 'a_end', 'b_end', ...V_OF('n'), 'c_new', 'c_best', 'c_score', ...seq('o', 12), 'su_sv', 'k_streak'], true); music(null); place('a_end'); PB.setRoom(...ROOM.end); if(!save.met.endlessIntro){await say('x1','x_hi');save.met.endlessIntro=1;store();} mode('game');
  const D = DIFF[save.diff], RULES = [['x_far', { sheep: 1 }], ['x_mau', { butter: 1 }], ['x_sla', { turbo: 1 }], ['x_don', { gear: 1 }], ['x_sis', { hush: 1 }], ['x_dir', { decoy: 1 }], ['x_tiny', { tiny: 1 }], ['x_mad', { drunk: 1 }], ['x_two', { two: 1 }]]; let lives = 3, hits = 0, last = null, next = 8, plain = true;
  const c = newCourt({ T: 2.4 * D.T, f: {}, opp: { w: 3, spd: 1.2, err: .1, smash: .06, mean: .4 }, say: (e, d) => on(e, d) }); c.board = 0; const label = () => c.label = hits + ' hits, ' + lives + (lives === 1 ? ' life' : ' lives'); label();
  const ears = new Ears(c, { skin: 'end', ow: 1, spark: save.up.e ? 2 : 1 });
  function on(e, d) { ears.on(e, d); if (e === 'point') { last = d; } if (e === 'hit') { hits++; label(); c.T = Math.max(1.05, 2.4 * Math.pow(.99, hits)) * D.T; if (hits >= 40) trophy('endless'); if (hits % 15 === 0) bark(pick(seq('x_b', 4)));
    if (hits >= next) { next = hits + 8; plain = !plain; if (plain) { c.f = {}; c.ai.w = 3; bark('x_none'); } else { const [id, f] = pick2(RULES); c.f = { ...f }; bark(id); if (f.butter) fx('butter', { g: .6 }); } if (!c.f.two && c.balls.length > 1) c.balls = c.balls.filter(b => b.fake || b === d.b); } } }
  const pick2 = a => a[Math.floor(Math.random() * a.length)];
  while (lives) { last = null; if (c.f.two) c.f = {}; hands(c); c.serve(false); await until(() => last); onTap = null; if (last.who === 1) { lives--; label(); fx('c_aww', { mode: 'bed', g: .4 }); await wait(.7); if (lives) await say(lives === 1 ? 'x_last' : 'x_life'); } }
  ears.end(); C = null; mode('skip'); await say('x_over', 'c_score'); await num(hits); if (hits > save.end) { save.end = hits; await say('c_new'); fx('c_cheer', { mode: 'bed', g: .5 }); } else { await say('c_best'); await num(save.end); } earn(Math.floor(hits / 5)); hud(); await wait(.6);
}

// ---------------------------------------------------------------- the wall: fifteen bricks, five columns, one Gary
class Wall extends Court {
  constructor(o) { super(o); this.wallMode = true; this.build(); this.dry = 0; }
  build() { this.br = [3, 3, 3, 3, 3]; }
  get left() { return this.br.reduce((a, b) => a + b, 0); }
  atThem(b) {
    b.y = 1; b.t = 0; b.smash && this.say('punch', b); const w = this.left <= 3 ? .1 + Math.min(.2, this.dry * .03) : 0; let i = -1;
    for (let k = 0; k < 5; k++) { const cx = -.8 + k * .4; if (this.br[k] && Math.abs(b.x - cx) <= .2 + w && (i < 0 || Math.abs(b.x - cx) < Math.abs(b.x - (-.8 + i * .4)))) i = k; }
    b.vy = -this.base; b.vx = clamp(b.vx, -.9, .9) * .8 + this.r(-.25, .25); const n = b.smash ? 2 : 1; b.smash = false; this.rally++;
    if (i >= 0) { this.dry = 0; const m = Math.min(n, this.br[i]); this.br[i] -= m; this.say('brick', { i, m }); } else { this.dry++; this.say('blank', b); }
  }
  special() { this.say('shout'); return true; }
}
async function wall(o = {}) {
  await PB.getPack('wal'); C = null; hud(); mode('skip'); await warm([...FX(), ...V_OF('w'), 'a_wal', 'b_wal', ...seq('o', 12), ...V_OF('n'), 'c_new', 'c_best', 'c_score'], true); music(null); place('a_wal'); PB.setRoom(...ROOM.wal); if(!save.met.wallIntro){await say('w1','w2','w3','w4');save.met.wallIntro=1;store();} mode('wall');
  const D = DIFF[save.diff]; let lives = 3, tot = 0, last = null, lvl = 0, clr = 0, qt = 0;
  const c = C = new Wall({ T: 2.3 * D.T, w: D.w * 1.12, spd: 1.8, smashWin: D.smashWin, crates: false, f: {}, say: (e, d) => on(e, d) }); c.board = 0; const label = () => c.label = c.left + ' bricks, ' + lives + (lives === 1 ? ' life' : ' lives'); label();
  const ears = new Ears(c, { skin: 'wal', ow: .6, spark: save.up.e ? 2 : 1 });
  function on(e, d) {
    if (e === 'fury') return; ears.on(e, d); if (e === 'point') last = 1;
    if (e === 'brick') { tot += d.m; label(); const p = ears.far(-.8 + d.i * .4); fx('brick' + Math.floor(rnd(0, 3)), { ...p, g: .9 }); fx('note' + d.i, { ...p, g: .8 }); if (d.m > 1) fx('note' + d.i, { ...p, g: .5, rate: 1.5 }); if (now() > qt && Math.random() < .4) { qt = now() + 3; bark(pick(seq('wo', 8)), { at: [p.x, p.z] }); } if (!c.left) { clr = 1; c.live = false; c.balls = []; } }
    if (e === 'blank') fx('wallk', { ...ears.far(d.x), g: .7, rate: .7 });
    if (e === 'shout') { let t = 0; for (let k = 0; k < 5; k++) if (c.br[k]) { const p = ears.far(-.8 + k * .4, 2.5), id = 'wl' + (k + 1); setTimeout(() => { if (C === c) { fx('note' + k, { ...p, g: .5 }); bark(id, { at: [p.x, p.z], small: 1, g: 1 }); } }, t); t += 420; } }
  }
  for (;;) { last = clr = 0; hands(c); c.serve(true); await until(() => last || clr); onTap = null; if (clr) { fx('jwin', { g: .5 }); trophy('wall'); await wait(1); if (o.bonus) { await say('w_end'); break; } lvl++; c.build(); c.T *= .86; label(); await say('w_clr'); } else { lives--; label(); await wait(.8); if (!lives) { await say(o.bonus ? 'w_end' : 'w_drop'); break; } } }
  ears.end(); C = null; hud(); mode('skip'); earn(Math.ceil(tot / 3)); if (!o.bonus) { await say('c_score', { gap: 0 }); await num(tot); if (tot > save.wall) { save.wall = tot; store(); await say('c_new'); } else { await say('c_best', { gap: 0 }); await num(save.wall); } } await giveTrophies();
}

// ---------------------------------------------------------------- be the ball
async function vent(o = {}) {
  await PB.getPack('vent'); C = null; hud(); mode('skip'); await warm([...FX(), ...V_OF('b'), 'a_vent'], true); music(null); place('a_vent', 1); PB.setRoom(1.4, .4, 3500, .01); if(!save.met.ventIntro){await say('b1','b2','b3','bq');save.met.ventIntro=1;store();} mode('ball');
  const G = 20, D = DIFF[save.diff], me = C = { x: 0, dir: 0, label: 'You are the ball' }; let bumps = 0;
  const w = .33, wind = play('roll', { x: 0, z: 1, loop: true, g: .3 });
  for (let i = 0; i < G && bumps < 3; i++) {
    const T = Math.max(1.35, 2.6 - i * .065) * (.6 + .4 * D.T), two = i > 11 && i % 3 === 0, gs = two ? pick([[-.66, 0], [0, .66], [-.66, .66]]) : [i < 3 ? [-.6, .6, -.6][i] : pick([-.6, 0, .6, me.x > .2 ? .6 : -.6])]; me.label = 'You are the ball. ' + (G - i) + ' paddles to go'; hud();
    const hs = gs.map(x => play('hum', { loop: true, g: .1, x: 0, z: -8, rate: rnd(.85, 1.25) })); let y = 1; const t0 = now();
    const go = (dt, t) => { me.dir = side(); me.x = clamp(me.x + me.dir * 1.9 * dt, -1, 1); y = 1 - (t - t0) / T; if (AP.hook) AP.hook(me, dt, gs, w); gs.forEach((x, k) => { const a = clamp((x - me.x) * 1.35, -1.5, 1.5), r = 1 + Math.max(0, y) * 5; Object.assign(hs[k], { x: Math.sin(a) * r, z: -Math.cos(a) * r, g: .35 + .9 * (1 - Math.max(0, y)) }); hs[k].speed(1 + (1 - y) * .5); }); wind.x = me.dir * -.8; };
    PB.ticks.add(go); await until(() => y <= 0); PB.ticks.delete(go); const hit = gs.some(x => Math.abs(x - me.x) < w); hs.forEach(h => h.stop(.1));
    if (hit) { bumps++; fx('thud1', { g: .8 }); fx('hit0', { g: .5 }); buzz(100); if (bumps < 3) await say(pick(['bh1', 'bh2', 'bh3'])); } else { fx('whoosh5', { x: gs[0] > me.x ? 1 : -1, z: 0, g: .9, rate: 1.2 }); count('gates'); if (i % 4 === 2) bark(pick(seq('bg', 4))); if (i === 9) bark('b_fast'); await wait(.12); }
  }
  wind.stop(); mode('skip'); C = null; hud(); if (bumps < 3) { trophy('vent'); fx('jwin', { g: .5 }); earn(8); await say(clip('b_end_dialogue','bq')); } else await say('b_dead'); await giveTrophies();
}

// ---------------------------------------------------------------- silly rules
async function house() {
  await warm([...V_OF('h_'), 'h1', 'h2', ...V_OF('n_')]); await say('h1'); const [r] = await menu([...FOES.slice(0, Math.max(1, save.best)).map((f, i) => ['n_' + f.id, i]), ['m_back', 'back']], { back: 1 }); if (typeof r !== 'number') return;
  const on = {}, keys = ['goose', 'two', 'tiny', 'fast', 'drunk', 'hush', 'flip', 'butter', 'sheep', 'col']; await say('h2'); $('kU').firstChild.textContent = 'Start';
  await menu([...keys.map(k => ['h_' + k, async () => { on[k] = !on[k]; fx(on[k] ? 'coin' : 'back', { g: .4 }); await say(on[k] ? 'h_on' : 'h_off'); }])], { back: 1 });
  const win = await match(r, { house: 1, f: on, mute: 1 }); earn(win ? 5 : 1);
}

// ---------------------------------------------------------------- headphone and ear-specific calibration
async function calibrate(){
  C=null;hud();music(null);place(null);await warm([...FX(),'hp','hl','hr','hq','b_sch',...['cal_pick','cal_good','cal_bad','m_cal'].filter(k=>L[k])],true);
  PB.setRoom(.3,.08,5500);mode('skip');await say('hp',{gap:0});
  const order=Math.random()<.5?[-1,1]:[1,-1];let passed=0;
  for(const expected of order){
    for(;;){
      mode('menu');$('kA').firstChild.textContent='Repeat tone';$('cap').textContent='Which side? Left or right. Middle repeats. Back exits.';
      if(L.cal_pick)await say('cal_pick',{gap:0});mode('menu');$('kA').firstChild.textContent='Repeat tone';
      const tone=()=>fx('b_sch',{mode:'world',x:expected*1.6,z:-.25,g:1,wet:0,cue:true});lastAsk=tone;tone();let next=now()+.85;const pulse=(dt,t)=>{if(t>=next){tone();next=t+.85;}};PB.ticks.add(pulse);
      let k;try{k=await ask(['L','R','A','U']);}finally{PB.ticks.delete(pulse);lastAsk=null;}if(k==='U')return false;if(k==='A')continue;
      if((k==='L'?-1:1)===expected){fx('ok',{g:.4});passed++;break;}
      mode('skip');await say(clip('cal_bad','hq'),{gap:0});
    }
  }
  if(passed===2){save.calibrated=1;store();mode('skip');if(L.cal_good)await say('cal_good',{gap:0});return true;}
  return false;
}
async function duoCalibration(existing=null){
  await Promise.all([PB.getPack('mau'),PB.getPack('sla')]);await warm([...FX(),'b_mau','b_sla','d1','d2','d3',...['cal_two','cal_try','cal_done'].filter(k=>L[k])],true);
  C=null;mode('skip');music(null);place(null);if(L.cal_two)await say('d2','d3','cal_two',{gap:0});else await say('d1','d2','d3',{gap:0});
  const c=existing||new Duo(()=>{});C=c;c.calibrating=true;c.label='Two-player calibration';$('duo').hidden=false;$('pad').hidden=true;hud();
  try{
    for(let i=0;i<2;i++){
      for(;;){
        c.calibrationInput=null;c.calibrationArmed=false;c.label='Player '+(i+1)+' · listen for low, high, then sparkle; swing confirms';hud();
        const pan=i?1:-1,beep=i?'b_sla':'b_mau';
        fx(beep,{mode:'ear',pan,rate:.68,g:.85});await wait(.5);fx(beep,{mode:'ear',pan,rate:1.5,g:.85});await wait(.5);fx(beep,{mode:'ear',pan,rate:1,g:.8});fx('spark',{mode:'ear',pan,g:.5});c.calibrationArmed=true;
        // Only the actual designated player's swing is accepted. No input injection.
        const got=await until(()=>c.calibrationInput!==null?String(c.calibrationInput):false,12);
        if(got===String(i)){fx('ok',{mode:'ear',pan,g:.6});break;}
        if(L.cal_try)await say('cal_try',{keep:1,gap:0});else fx('no',{mode:'ear',pan,g:.5});
      }
    }
    save.duoCalibrated=1;store();
  }finally{c.calibrating=false;c.calibrationInput=null;C=null;$('duo').hidden=true;$('pad').hidden=false;hud();mode('skip');}
  if(L.cal_done)await say('cal_done',{gap:0});return true;
}

// ---------------------------------------------------------------- two players, one pair of headphones, one ear each
class Duo {
  constructor(say) { this.p = [{ x: 0, d: 0, cool: 0 }, { x: 0, d: 0, cool: 0 }]; this.score = [0, 0]; this.say = say; this.duo = true; this.w = .27; this.T = 2.3; this.live = false; }
  serve(to) { this.b = { x: 0, y: .5, vx: rnd(-.35, .35), vy: (to ? 1 : -1) / this.T }; this.n = 0; this.live = true; }
  swing(i) { const p = this.p[i]; if (p.cool > 0 || !this.live) return; p.cool = .4; this.say('swing', i); const dt = i ? (1 - this.b.y) / this.b.vy : this.b.y / -this.b.vy; if (dt > 0 && dt < .2) this.arm = 1; }
  step(dt) {
    this.p.forEach((p, i) => { p.cool -= dt; p.x = clamp(p.x + (AP.duo ? AP.duo[i] : p.d) * 1.6 * dt, -1, 1); }); if (!this.live) return; const b = this.b; b.x += b.vx * dt; b.y += b.vy * dt; if (Math.abs(b.x) > 1) { b.x = Math.sign(b.x) * (2 - Math.abs(b.x)); b.vx *= -1; }
    const i = b.vy > 0 ? 1 : 0; if (i ? b.y >= 1 : b.y <= 0) { const p = this.p[i], off = b.x - p.x; if (Math.abs(off) > this.w) { this.live = false; this.score[1 - i]++; this.say('point', 1 - i); return; } this.n++; const v = Math.min(2.3, 1 + this.n * .06) / this.T * (this.arm ? 1.4 : 1); b.y = i; b.vy = i ? -v : v; b.vx = (off / this.w * .5 + p.d * .7 + rnd(-.2, .2)) * v; this.say('hit', [i, this.arm]); this.arm = 0; }
  }
}
async function duo() {
  mode('skip'); C = null; music(null); await Promise.all([PB.getPack('mau'), PB.getPack('sla')]); await warm([...V_OF('d'), ...FX(), 'b_mau', 'b_sla', 'a_sch']); place('a_sch', .5);if(!save.duoCalibrated){await duoCalibration();place('a_sch',.5);}await say('d4',{gap:0});let pt=null;
  const c = C = new Duo((e, d) => { if (e === 'swing') fx('swoosh', { mode: 'ear', pan: d ? 1 : -1, g: .5 }); if (e === 'hit') fx(d[1] ? 'smash' : 'thud0', { mode: 'ear', pan: d[0] ? 1 : -1, g: .8 }); if (e === 'point') { pt = d; fx('up', { mode: 'ear', pan: d ? 1 : -1, g: .5 }); fx('down', { mode: 'ear', pan: d ? -1 : 1, g: .5 }); } }); c.label = 'Left ear, right ear'; $('duo').hidden = false; $('pad').hidden = true; let nb = 0;
  const tick = (dt, t) => { c.step(dt); hudTick(); if (!c.live || t < nb) return; const b = c.b, i = b.vy > 0 ? 1 : 0, y = i ? 1 - b.y : b.y, off = b.x - c.p[i].x, ok = Math.abs(off) < c.w * .9, pan = i ? 1 : -1; nb = t + .09 + .24 * y; fx(i ? 'b_sla' : 'b_mau', { mode: 'ear', pan, g: .75, rate: ok ? 1 : off < 0 ? clamp(.78 + off * .22, .5, .78) : clamp(1.35 + off * .4, 1.35, 2) }); if (ok) fx('spark', { mode: 'ear', pan, g: .3 }); };
  PB.ticks.add(tick); let to = 0; try { while (Math.max(...c.score) < 5) { pt = null; c.serve(to); await until(() => pt !== null); hud(); to = 1 - pt; await wait(.6); await say(pt ? 'd_r' : 'd_l'); } } finally { PB.ticks.delete(tick); $('duo').hidden = true; $('pad').hidden = false; }
  const w = c.score[0] > c.score[1]; C = null; hud(); mode('skip'); fx('jwin', { g: .6 }); await wait(.8); await say(w ? 'd_wl' : 'd_wr');
}
function duoPress(i, k, down) { if(AP.paused)return;const c = C; if (!c || !c.duo) return; const p=c.p[i];if(c.calibrating){if(k==='A'&&down&&c.calibrationArmed)c.calibrationInput=i;return;}if (k === 'A') { if (down) c.swing(i); return; } if (down) p.d = k; else if (p.d === k) p.d = 0; }

// ---------------------------------------------------------------- starting, pausing, stopping
let life=0,qa=null,pauseFocus=null;
async function go(fn) { PB.cancel(); const me=++life;held.L=held.R=0;onTap = null; lastAsk = null; talking = 0; cur = null; C = null; mus = bed = null; $('duo').hidden = true; $('pad').hidden = false; taps.length = 0; AP.paused = false; await new Promise(r => setTimeout(r, 60)); try { await fn(); while (me === life) await mainMenu(); } catch (e) { if (!(e instanceof Stop)) { console.error(e); if (me === life) { $('cap').textContent = 'Something broke. It was probably the goose. Going back to the menu.'; setTimeout(() => me === life && go(mainMenu), 1500); } } } }
function pause() { if (AP.paused || $('game').hidden || !PB.ctx) return; pauseFocus=document.activeElement;AP.paused=true;AP.onPause?.(true);held.L=held.R=0;if(C?.duo)C.p.forEach(p=>p.d=0);if (C && 'dir' in C) C.dir = 0; PB.ctx.suspend(); $('menu').hidden = false; $('resume').focus(); try { const blob=PB.wavBlob('q_paus')||new Blob([PB.raw.q_paus],{type:'audio/mpeg'});qa=new Audio(URL.createObjectURL(blob));const mix=PB.getMix();qa.volume=Math.min(1,mix.speech*mix.master);qa.onended=()=>URL.revokeObjectURL(qa.src);qa.play().catch(()=>{}); } catch (e) {} }
/* A call, an alarm or Siri can stop the sound without asking. Every scene waits on the sound, so show the pause menu. */
let cutT=0;PB.onCut=()=>{clearTimeout(cutT);cutT=setTimeout(()=>{if(PB.ctx.state==='running'||AP.paused||$('game').hidden)return;pause();$('cap').textContent='The sound was interrupted.';},400);};
function resume() { if (qa) qa.pause(); AP.paused = false; AP.onPause?.(false); $('menu').hidden=true;PB.ctx.resume().catch(()=>{});PB.onCut();if(pauseFocus?.isConnected&&!pauseFocus.disabled)pauseFocus.focus({preventScroll:true});else $('kA').focus({preventScroll:true});}
function quit() { if (qa) qa.pause(); $('menu').hidden = true; AP.paused = false; PB.ctx.resume(); go(async () => { await PB.get('q_quit'); await say('q_quit'); }); }
Object.assign(AP, { go, pause, resume, quit, press, release, duoPress, modes: { match, tour, school, quick, practice, advancedSchool, calibrate, duoCalibration, endless, wall, vent, house, duo, shop, ending, mainMenu, cabinet, settings } });
Object.defineProperties(AP, { C: { get: () => C }, onTap: { get: () => onTap }, talking: { get: () => talking } });

{ // the page
  const kids = [['L', 'kL'], ['R', 'kR'], ['A', 'kA'], ['U', 'kU']];
  for (const [k, id] of kids) { const b = $(id); let ptr = null; b.addEventListener('pointerdown', e => { e.preventDefault(); ptr = e.pointerId; try { b.setPointerCapture(ptr); } catch (_) {} b.classList.add('on'); press(k); }); const up = e => { if (e.pointerId !== ptr) return; ptr = null; b.classList.remove('on'); release(k); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up); b.addEventListener('click', e => { if (e.detail === 0) { press(k); setTimeout(() => release(k), 260); } }); }
  document.querySelectorAll('#duo button').forEach(b => { const i = +b.dataset.p, k = b.dataset.k === 'A' ? 'A' : +b.dataset.k; b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch(_){}b.classList.add('on');duoPress(i,k,true);});for(const n of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,()=>{b.classList.remove('on');duoPress(i,k,false);});b.addEventListener('click',e=>{if(e.detail===0){duoPress(i,k,true);setTimeout(()=>duoPress(i,k,false),260);}}); });
  const KEYS = { ArrowLeft: 'L', a: 'L', ArrowRight: 'R', d: 'R', ' ': 'A', Enter: 'A', ArrowUp: 'U', w: 'U', h: 'H', s: 'S', ArrowDown: 'S' }, D1 = { a: -1, d: 1, w: 'A' }, D2 = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 'A' }, of = e => e.key.length === 1 ? e.key.toLowerCase() : e.key;
  addEventListener('keydown', e => { if ($('game').hidden || e.metaKey || e.ctrlKey) return; const k = of(e); if (k === 'Escape') { e.preventDefault(); AP.paused ? resume() : pause(); return; } if (AP.paused && (k === 'Enter' || k === ' ' || k === 'Tab')) return; if(e.target?.closest?.('[data-audio-settings]')||e.target?.matches?.('select,input,textarea')||((k==='Enter'||k===' ')&&e.target?.closest?.('button')))return;if (C && C.duo) { if (!e.repeat && k in D1) duoPress(0, D1[k], true); if (!e.repeat && k in D2) duoPress(1, D2[k], true); if (k in D1 || k in D2) { e.preventDefault(); return; } } const v = KEYS[k]; if (!v) return; e.preventDefault(); if (!e.repeat) press(v); });
  addEventListener('keyup', e => { const k = of(e); if (C && C.duo) { if (k in D1) duoPress(0, D1[k], false); if (k in D2) duoPress(1, D2[k], false); } const v = KEYS[k]; if (v) release(v); });
  addEventListener('blur',()=>{release('L');release('R');if(C?.duo)C.p.forEach(p=>p.d=0);}); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  $('pause').onclick = pause; $('resume').onclick = resume; $('quit').onclick = quit; $('repeat').onclick = repeat; $('score').onclick = tellScore; $('caps').checked = !!save.cap; $('caps').onchange = e => { save.cap = +e.target.checked; store(); }; document.body.dataset.gfx = save.gfx;
  $('home').addEventListener('contextmenu', () => {}); $('game').addEventListener('contextmenu', e => e.preventDefault());
  let starting=false;
  async function startMode(name='intro'){
    if(starting)return;starting=true;const b=$('begin');b.disabled=true;
    $('unmute').play().catch(()=>{});const st=PB.start();$('ready').textContent='Loading sounds';
    try{await st;await PB.getPack('main');await PB.get('q_paus');}
    catch(e){$('ready').textContent='The sounds did not load. Check your connection and press Play again.';return;}
    finally{starting=false;b.disabled=false;}
    $('ready').textContent='';$('home').hidden=true;$('game').hidden=false;PB.musOn(save.mus);$('kA').focus({preventScroll:true});
    const map={quick,practice,advancedSchool,calibrate,duoCalibration,duo,tour,endless,wall,vent,house,school,mainMenu};
    go(async()=>{if(name==='intro'){if(!save.intro&&!save.seen)await practiceSession('intro');}else if(map[name])await map[name]();});
  }
  AP.startMode=startMode;
  $('begin').onclick=()=>startMode('intro');
}
