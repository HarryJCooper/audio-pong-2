/* Audio Pong 2 online: two people, one link, and as much trash talk as they can carry.
   Whoever is about to be hit decides whether they were hit, so nobody loses a point to a slow connection.
   The journey time is hidden in the outgoing ball: it takes a little longer to cross on the hitter's side. */
'use strict';
const NET = { TO: 5, SPEEDS: [{ T: 2.75, w: .31, smashWin: .22 }, { T: 2.2, w: .26, smashWin: .18 }, { T: 1.75, w: .22, smashWin: .14 }], CODE: /^[a-hjkmnp-z2-9]{10}$/ };
const RULE = ['goose', 'tiny', 'fast', 'drunk', 'hush', 'flip', 'butter', 'sheep', 'col'];
const MOUTHS = FOES.map(f => [f.id, f.name]);
const num2 = (v, a, b, d = 0) => Number.isFinite(v) ? clamp(v, a, b) : d;
let net = null;
// The phone app carries the game inside it, so it sets AP_SERVER to the address of the website before this file loads.
const SERVER = globalThis.AP_OFFLINE?'':String(globalThis.AP_SERVER || new URL('.', location.href).href.replace(/[?#].*$/, '')).replace(/\/+$/, '');

// ---------------------------------------------------------------- the court: my half is real, their half is reported
class NetCourt extends Court {
  constructor(o) { super({ crates: false, topSpeed: PONG_SWING ? 1.5 : 2.1, ...o });   // two good players would rally for ever without smashes, so the ball keeps getting faster
    this.n = 0; this.goosed = 0; this.sentX = 9; this.sentT = 0; this.inHit = false; this.q.to = 0; }
  think(b) { b.guess = 0; }
  pace(b) { return b.stretch || 1; }
  them(s) { this.q.x += (clamp(this.q.to, -1, 1) - this.q.x) * Math.min(1, s * 14); }
  step(dt) {
    if (this.goosed > 0) this.goosed -= dt;
    super.step(dt); this.sentT += dt;
    if (Math.abs(this.p.x - this.sentX) > .02 && this.sentT > .12 || this.sentT > 2.5) { this.sentT = 0; this.sentX = this.p.x; this.link.send({ t: 'x', x: +this.p.x.toFixed(3), p: Math.round(this.link.ping) }); }
  }
  serve(mine) {
    if (mine) { super.serve(true); this.launch(this.balls[0]); return; }
    this.rally = 0; this.balls = []; this.live = true; this.freeze = 0; this.lastHit = null; this.say('serve', { mine });
  }
  slowdown(b) { const v = Math.abs(b.vy), m = b.plan?.gearUp === undefined ? 1 : b.plan.gearUp ? 1.4 : .7, t = .5 / v + .5 / (v * m); b.stretch = t / (t + this.link.trip()); }
  launch(b) {
    b.stretch = 1; this.slowdown(b); const r = v => +v.toFixed(4), m = { t: 'b', n: this.n, r: this.rally, x: r(b.x), vx: r(b.vx), vy: r(b.vy) };
    if (b.smash) m.s = 1; if (b.sure) m.z = 1; if (this.f.gear) m.g = b.plan.gearUp ? 1 : 0;
    if (this.f.sheep) m.w = [r(this.sheep.x), this.sheep.d, b.plan.sheepSign, r(b.plan.sheepFactor)];
    if (this.f.hush && this.rally > 1 && this.rand() < .45) m.h = 1;
    this.link.send(m);
  }
  atYou(b) {
    b.sure = false; b.mir = 1; b.mute = false; this.inHit = true; try { super.atYou(b); } finally { this.inHit = false; }
    if (this.live && b.vy > 0 && this.balls.includes(b)) this.launch(b);
  }
  power(b) { super.power(b); if (!this.inHit) { this.slowdown(b); this.link.send({ t: 'u', n: this.n, vy: +b.vy.toFixed(4) }); } }   // a swing a touch late still counts, so tell them it got faster
  atThem(b) { b.y = 1; b.wait = 1e9; }                       // it is with them now. Silence until they answer
  /* their shot, seen from this end of the table */
  take(m) {
    const vy = num2(Math.abs(m.vy), .15, 5, .5), b = { x: -num2(m.x, -1, 1), y: 1, vy: -vy, vx: -num2(m.vx, -8, 8), id: 0, t: 0, mir: -1, wait: 0, smash: !!m.s, sure: !!m.z, plan: {}, mute: !!m.h };
    this.rally = num2(m.r, 0, 500);
    if (this.f.gear) b.plan.gearUp = !!m.g;
    if (this.f.sheep && Array.isArray(m.w)) { this.sheep = { x: -num2(m.w[0], -1, 1), d: m.w[1] > 0 ? -1 : 1 }; b.plan.sheepSign = m.w[2] > 0 ? -1 : 1; b.plan.sheepFactor = num2(m.w[3], 0, 2, 1); }
    this.balls = [b]; this.say('back', { b, sm: b.smash, turbo: b.sure, hush: b.mute });
    if (b.smash || b.sure) this.say('tell', { kind: 'turbo', b, side: Math.sign(b.x) || 1, time: this.predictIntercept(b).time });
    if (b.mute) { this.say('hush', b); this.say('tell', { kind: 'hush', b, side: Math.sign(b.x) || 1, time: 0 }); }
    this.warn(b);
  }
  hurry(m) { const b = this.balls[0]; if (!b || b.vy >= 0 || b.smash) return; const k = clamp(num2(Math.abs(m.vy), .15, 6, 0) / Math.abs(b.vy), 1, 1.6); b.vy *= k; b.vx *= k; b.smash = true; }
  point(who, b) { super.point(who, b); if (who === 1) this.link.send({ t: 'miss', n: this.n, rally: this.rally }); }
  theyMissed() { if (this.live) super.point(0, this.balls[0] || { x: this.q.x }); }
  halt() { this.live = false; this.balls = []; }
  special(k) { const ok = super.special(k); if (ok) this.link.send({ t: 'f', k }); return ok; }
}

// ---------------------------------------------------------------- live voice
class Voice {
  constructor(link) { this.link = link; this.how = 'off'; this.want = false; this.on = false; this.muted = false; this.meT = this.themT = -9; }
  async ready() {
    if (!PB.ctx.audioWorklet) { this.dead=true;return; }
    return this.mod ||= PB.ctx.audioWorklet.addModule('voice-worklet.js').then(() => {
      if (this.dead) return;
       this.ear = new AudioWorkletNode(PB.ctx, 'ear', { numberOfInputs: 0, outputChannelCount: [1] }); this.spot = PB.liveVoice(this.ear); this.ear.port.onmessage = e => { this.speaking = !!e.data; this.themT = now(); }; }).catch(e => { console.warn('Live voice unavailable', e); this.dead = true; }); }
  hear(buf) { if (this.ear && !AP.paused && !document.hidden) { this.themT = now(); this.ear.port.postMessage(buf, [buf]); } }
  /* must first be called from a tap, so the browser can ask */
  async open() {
    if (this.dead) return false;
    this.want = true; if (this.stream || this.opening || this.dead) return !!this.stream; this.opening = true;
    let stream;
    try {
      await this.ready(); if (this.dead || !this.want) return false;
      try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch (e) {}
      // Everyone wears headphones, so echo cancelling is off: on phones it would flatten the game to mono.
      const ask = { echoCancellation: false, noiseSuppression: true, autoGainControl: true }; stream = await navigator.mediaDevices.getUserMedia({audio:ask});
      if (!this.want || this.dead) return false;
      const s = stream = await this.keepStereo(stream,ask);
      if (!this.want || this.dead) return false;
      const c = PB.ctx, src = c.createMediaStreamSource(s), f = (type, q) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = q; return n; }, hp = f('highpass', 90), lp = f('lowpass', 7000), mic = new AudioWorkletNode(c, 'mic', { numberOfOutputs: 1 }), z = c.createGain(); z.gain.value = 0;
      src.connect(hp); hp.connect(lp); lp.connect(mic); mic.connect(z); z.connect(c.destination); this.stream = s; this.nodes = [src, hp, lp, mic, z]; this.mic=mic;
      mic.port.onmessage = e => {
        if (!this.audible || this.mic!==mic || this.flushing) {
          if (e.data?.ready===this.flushing && this.mic===mic) this.flushing=0;
          return;
        }
        if (e.data instanceof ArrayBuffer) this.link.voice(e.data);
        else {
          if (e.data.on) this.meT=now();
          $('omic').classList.toggle('hot',!!e.data.on);
        }
      };
      s.getAudioTracks()[0].onended = () => this.shut(); this.on = true; this.enforcePrivacy(); return true;
    } catch (e) {
      this.why=e.name;
      console.warn('Microphone:', e.name);
      return false;
    } finally {
      this.opening=false;
      if (stream && stream!==this.stream) stream.getTracks().forEach(t=>t.stop());
      if (!this.stream && this.link===net) this.playback();
    }
  }
  /* A Bluetooth headset drops to telephone quality when its own microphone opens. A computer has another one, so use that. */
  async keepStereo(s, ask) {
    try {
      if (/Android|iPhone|iPad/.test(navigator.userAgent) || navigator.maxTouchPoints > 2) return s;
      const wireless = /airpods|bluetooth|hands-?free|buds|beats|headset|wh-|wf-/i, l = s.getAudioTracks()[0].label; if (!wireless.test(l)) return s;
      const d = (await navigator.mediaDevices.enumerateDevices()).find(d => d.kind === 'audioinput' && /built-?in|internal|macbook|imac|array/i.test(d.label)); if (!d) return s;
      const n = await navigator.mediaDevices.getUserMedia({ audio: { ...ask, deviceId: { exact: d.deviceId } } }); s.getTracks().forEach(t => t.stop()); return n;
    } catch (e) { return s; }
  }
  playback() { try { if (navigator.audioSession) navigator.audioSession.type='playback'; } catch {} }
  shut() {
    this.want=false;
    if (this.stream) {
      this.stream.getTracks().forEach(t=>{t.onended=null;t.stop();});
      this.mic.port.onmessage=null;
      this.nodes.forEach(n=>n.disconnect());
      this.stream=this.nodes=this.mic=null;
    }
    if (this.on) { this.on=false; this.tell(); }
    this.playback();
  }
  mute(v) { this.muted=v; this.enforcePrivacy(); }
  get audible() { return this.on && !this.muted && !this.dead && !AP.paused && !document.hidden; }
  enforcePrivacy() {
    // Capture silence without cycling the phone's audio route. Discard both
    // the worklet's partial packet and queued frames before unmuting.
    const enabled=this.audible;
    if (this.stream) this.stream.getTracks().forEach(t=>{t.enabled=enabled;});
    if (this.mic) {
      this.serial=(this.serial||0)+1;
      this.flushing=this.serial;
      this.mic.port.postMessage({enabled,reset:this.serial});
    }
    if (AP.paused || document.hidden) {
      this.ear?.port.postMessage({reset:true});
      this.speaking=false;
      this.meT=this.themT=-9;
    }
    if (!enabled) $('omic').classList.remove('hot');
    this.tell();
  }
  tell() { this.link.send({ t: 'm', on: this.audible ? 1 : 0 }); micButton(); }
  chatter(t) { return t - this.meT < .9 || this.speaking || t - this.themT < .6; }
  end() { this.dead=true; this.shut(); if (this.ear) { this.ear.disconnect(); this.spot.end(); this.ear = null; } }
}

// ---------------------------------------------------------------- the line to the room
const COURTS = 'audio-pong-2-courts';
const courts = () => { try { const v = JSON.parse(localStorage.getItem(COURTS)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } };
const keepCourt = (code, o) => { try { const v = courts(); v[code] = { ...v[code], ...o, at: Date.now() }; const ks = Object.keys(v).sort((a, b) => v[b].at - v[a].at).slice(0, 12); localStorage.setItem(COURTS, JSON.stringify(Object.fromEntries(ks.map(k => [k, v[k]])))); } catch (e) {} };
const secret = (n, abc) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => abc[b % abc.length]).join('');
class Net {
  constructor(code, me) {
    Object.assign(this, { code, me, epoch: 0, both: false, up: false, s: null, srv: null, pt: null, held: null, c: null, ping: 60, theirPing: 60, away: 0, theirMic: 0, tries: 0, dead: false, beat: null });
    this.token = courts()[code]?.token || secret(32, 'abcdefghijklmnopqrstuvwxyz234567'); this.v = new Voice(this); keepCourt(code, { token: this.token }); this.connect();
    this.timer = setInterval(() => this.pulse(), 2000);
  }
  connect() {
    if (this.dead) return; const w = this.ws = new WebSocket(SERVER.replace(/^http/, 'ws') + '/court/' + this.code); w.binaryType = 'arraybuffer'; this.seen = performance.now();
    w.onopen = () => w.send(JSON.stringify({ t: 'hi', token: this.token, ...this.me }));
    w.onmessage = e => { if (w !== this.ws) return; this.seen = performance.now(); if (e.data === 'pong') { if (this.beat) { const p = performance.now() - this.beat; this.ping += (p - this.ping) * (p > this.ping ? .5 : .2); this.beat = null; } return; } if (typeof e.data !== 'string') return this.v.hear(e.data); let m; try { m = JSON.parse(e.data); } catch (_) { return; } this.on(m); };
    w.onclose = e => { if (w !== this.ws) return; if (e.code === 4001 || e.code === 4002) { this.dead = true; this.full = e.code === 4001; this.taken = e.code === 4002; } this.drop(); };
  }
  drop() {
    if (this.up) { this.up = false; this.both = false; this.epoch++; this.c?.halt(); } this.ws = null; this.show?.();
    if (!this.dead) { clearTimeout(this.again); this.again = setTimeout(() => this.connect(), Math.min(8000, 400 * 2 ** this.tries++) * (.7 + Math.random() * .6)); }
  }
  pulse() {
    const w = this.ws, t = performance.now(), late = t - (this.pulsed || t) > 5000; this.pulsed = t; if (!w) return; if (late) { this.seen = t; this.beat = null; }   // a page in the background is woken rarely. That is not a lost line
    if (t - this.seen > 9000) { w.onclose = null; try { w.close(); } catch (e) {} this.drop(); return; }
    if (w.readyState === 1) { if (!this.beat) this.beat = performance.now(); w.send('ping'); }
  }
  send(o) { if (this.ws?.readyState === 1 && this.up) this.ws.send(JSON.stringify(o)); }
  voice(buf) { const w = this.ws; if (this.v.audible && !this.away && w?.readyState === 1 && this.both && w.bufferedAmount < 24000) w.send(buf); }
  trip() { return clamp((this.ping + this.theirPing) / 1000 + .03, .03, .9); }
  get them() { return this.s?.them?.name || 'Your friend'; }
  on(m) {
    const c = this.c;
    switch (m.t) {
      case 'state': { const was = this.both; this.up = true; this.tries = 0; this.s = m; this.both = !!m.both; this.epoch++; this.srv = this.held = null;
        const away=num2(m.away,0,2)|0;
        if (this.away!==away) { this.away=away; this.awayNews=true; }
        if (AP.paused || this.learning) this.send({t:'p',p:AP.paused?1:2});
        c?.halt(); if (m.them) keepCourt(this.code, { them: m.them.name, wins: m.wins, token: this.token }); if (this.both && !was) { this.v.tell(); this.arrived?.(); } this.gone = false; this.show?.(); break; }
      case 'gone': case 'left': this.both = false; this.gone = m.t === 'left'; this.epoch++; c?.halt(); this.show?.(); break;
      case 'serve': this.srv = m; if (this.s) this.s.let = 0; this.pt = this.held = null; break;
      case 'b': if (c && c.live && m.n === c.n) c.take(m); else this.held = m; break;
      case 'u': if (c && c.live && m.n === c.n) c.hurry(m); else if (this.held?.n === m.n) { const k = num2(Math.abs(m.vy), .15, 6, .5) / Math.abs(this.held.vy); this.held.vx *= k; this.held.vy = Math.abs(m.vy); this.held.s = 1; } break;
      case 'point': if (m.won) c?.theyMissed(); this.pt = m; Object.assign(this.s, { score: m.score, wins: m.wins, n: m.n, phase: m.over ? 'pick' : 'gap', picker: m.over && !m.won ? 1 : 0 }); if (c) c.score = [...m.score]; keepCourt(this.code, { wins: m.wins }); hud(); break;
      case 'x': if (c) c.q.to = -num2(m.x, -1, 1); this.theirPing = num2(m.p, 0, 900, 60); break;
      case 'h': if (typeof m.id === 'string' && heckles(this.s?.them?.mouth).all.includes(m.id)) shout(this, m.id, true); break;
      case 'f': if (c && ['goose', 'nan', 'tues', 'trom'].includes(m.k)) theirSpecial(c, m.k); break;
      case 'p': { const p = num2(m.p, 0, 2) | 0; if (p !== this.away) { this.away = p; this.awayNews = true; } this.show?.(); break; }
      case 'm': this.theirMic = m.on ? 1 : 0; this.show?.(); break;
      case 'full': this.full = this.dead = true; this.show?.(); break;
    }
  }
  leave() { if (this.gonebye) return; this.gonebye = true; this.send({ t: 'bye' }); this.dead = true; clearInterval(this.timer); clearTimeout(this.again); this.v.end(); const w = this.ws; this.ws = null; try { w?.close(); } catch (e) {} if (net === this) net = null; onlineButtons(false); }
}

// ---------------------------------------------------------------- shouting
const bagOf = {};
function heckles(id) { if (!FOES.some(f => f.id === id)) id = 'far'; return bagOf[id] ||= (() => { const h = r => Object.keys(L).filter(k => k.startsWith(id + '_') && r.test(k) && L[k][0] !== 'pad'); const rest = r => FOES.filter(f => f.id !== id).flatMap(f => Object.keys(L).filter(k => k.startsWith(f.id + '_') && r.test(k))), ins = [...h(/_ins$/), ...rest(/_ins$/)], boast = [...h(/_p\d$/), ...rest(/_p\d$/)]; return { ins, boast, all: [...ins, ...boast, ...h(/_(win|lose)$/)] }; })(); }
function shout(link, id, theirs) {
  const p = theirs ? [clamp(((link.c?.q.x || 0) - (link.c?.p.x || 0)) * 1.6, -3, 3), -3.2] : [0, -.7]; caption(id);
  PB.get(id).then(b => { if (b && net === link) bark(id, { at: p, g: theirs ? 1.35 : .5, scripted: true, small: 1 }); }).catch(() => {});
}
let heckT = -9; const own = { ins: [], boast: [] };
/* your own character first, then the rest of Dusklight joins in */
function heckle(kind) {
  if (!net || !net.both || !PB.ctx || now() - heckT < 2.2) return; heckT = now();
  const a = heckles(net.me.mouth)[kind], mine = a.filter(k => k.startsWith(net.me.mouth + '_') && !own[kind].includes(k)), id = mine.length ? pick(mine) : pick(a); own[kind].push(id); net.send({ t: 'h', id }); shout(net, id, false);
}
function theirSpecial(c, k) {
  const far = { at: [0, -3.4], g: 1, validFor:.55 };
  if (k === 'goose') { c.goosed = 6; bark('a_gs',far); c._ears?.releaseGoose('near'); $('cap').textContent = 'There is a goose on you. You are slower until it leaves.'; buzz(80); }
  else { bark({ nan: 'a_nan', tues: 'a_tu', trom: 'a_tb' }[k], far); if (k === 'trom') fx('wah', { x: 0, z: -3, g: .6 }); }
}

// ---------------------------------------------------------------- playing
LABEL.talk = ['Insult', 'Ready', 'Boast', ''];
const tellTalk = t => { $('cap').textContent = t; };
async function online() {
  const link = net; if (!link) return mainMenu(); onlineButtons(true);
  try {
    C = null; mode('skip'); hud(); music(null); place(null); $('cap').textContent = 'Setting the table';
    await warm([...FX('menu'), ...V_OF('on_'), ...V_OF('sc'), 'a_win', 'a_lose', 'k_fury', 'k_streak'], true);
    if (link.lesson) { link.lesson = 0; link.learning=true; link.send({ t: 'p', p: 2 }); await practiceSession('intro'); link.learning=false; link.send({ t: 'p', p: 0 }); }
    let greeted = false;
    for (;;) {
      if (!link.both) { await comeBack(link); continue; }
      if (link.s.phase === 'pick') { await choosing(link); continue; }
      if (!greeted) { greeted = true; mode('skip'); fx('doorb', { x: 1, z: -1, g: .4 }); tellTalk(link.them + ' is here.'); await wait(.4); await say(link.s.back ? 'on_old' : pick(['on_here', 'on_here2'])); if (!save.met.online) { save.met.online = 1; store(); await say('on_how', 'on_talk'); } }
      await duel(link);
    }
  } finally { link.leave(); if (C === link.c) C = null; }
}
/* they have gone, or I have */
async function comeBack(link) {
  C = null; hud(); mode('skip'); link.c?.halt(); await wait(.2); if (link.both) return;
  let said = null;
  for (;;) {
    const st = link.taken ? 'taken' : link.full ? 'full' : !link.up ? 'drop' : link.gone ? 'left' : 'gone';
    if (st !== said) {
      said = st;
      if (st === 'taken') { tellTalk('This court is open somewhere else, so it has stopped here.'); await wait(4); link.leave(); return mainMenu(); }
      if (st === 'full') { await say('on_full'); link.leave(); return mainMenu(); }
      if (st === 'drop') { if (!await until(() => link.both, 1.5)) await say('on_drop'); }
      if (st === 'gone') { tellTalk(link.them + ' has dropped out. Waiting for them.'); if (!await until(() => link.both || link.gone, 1.5)) await say('on_gone'); }
      if (st === 'left') { await say('on_left'); tellTalk(link.them + ' has gone home. The same link still works if they come back. Pause to leave.'); }
    }
    if (link.both) break; await until(() => link.both || (link.taken ? 'taken' : link.full ? 'full' : !link.up ? 'drop' : link.gone ? 'left' : 'gone') !== said); if (link.both) break;
  }
  fx('doorb', { x: 1, z: -1, g: .4 }); await say(said === 'drop' ? 'on_ok' : 'on_back');
}
/* between points: everybody talks, then both say they are ready */
async function banter(link, ep, long) {
  mode('talk'); taps.length = 0; let go = false; onTap = k => { if (k === 'L') heckle('ins'); if (k === 'R') heckle('boast'); if (k === 'A') go = true; }; const t0 = now();
  if (link.v.how === 'gaps') link.v.open(); PB.musVol(.2, .5);
  await until(() => { if (link.awayNews) awayNews(link); if (ep !== link.epoch) return true; if (link.away) return false; if (go) return true; const t = now() - t0; return t > 14 || t > (long ? 4 : 2) && now() - heckT > 2.4 && !link.v.chatter(now()); });
  onTap = null; if (link.v.how === 'gaps') link.v.shut();
}
function awayNews(link) { link.awayNews = false; if (link.away === 1) { tellTalk(link.them + ' has paused.'); bark('on_paus', { scripted: true }); } else { tellTalk(link.away === 2 ? link.them + ' is learning to be a paddle. Give them a minute.' : link.them + ' is back.'); if(!link.away) bark('on_back',{scripted:true,small:1}); } }
async function duel(link) {
  const s = link.s, A = FOES.find(f => f.id === s.arena) || FOES[2], id = A.id, my = link.me.mouth, their = s.them?.mouth || 'far', S = NET.SPEEDS[s.speed] || NET.SPEEDS[1], rule = s.rule;
  mode('skip'); $('cap').textContent = 'Loading ' + A.at; const packs = [...new Set([id, my, their])]; await Promise.all(packs.map(p => PB.getPack(p)));
  await warm([...FX('rally',id),...specialAudio(rule==='goose'?'goose':link.me.special), ...V_OF('on_'), ...V_OF('sc'), 'a_win', 'a_lose', 'k_fury', 'k_streak', 'n_' + id, ...(rule ? ['h_' + rule] : []), 'a_' + id, 'u_' + id, 'b_' + id, ...heckles(my).all.filter(k => k.startsWith(my)), ...heckles(their).all.filter(k => k.startsWith(their)), ...seq('o', 12)], true);
  PB.setRoom(...ROOM[id]); place('a_' + id, 1); music('u_' + id, .4); let last = null, ears;
  const c = link.c = new NetCourt({ link, T: S.T, w: S.w, spd: 1.7, smashWin: S.smashWin, to: NET.TO, f: rule && !['goose', 'col'].includes(rule) ? { [rule]: 1 } : {}, assist: save.assist, say: (e, d) => { if (ears) ears.on(e, d); if (e === 'point') last = d; } });
  c.score = [...s.score]; c.label = link.them === 'Your friend' ? 'You and your friend' : 'You and ' + link.them; if (rule === 'goose') { c.fury = 100; c.furyRate = 5; } C = c;
  ears = new Ears(c, { skin: id, steps: 'step', roll: 'roll', ow: rule === 'col' ? 5 : 1 });
  const extra = (dt, t) => { link.v.spot?.place(clamp((c.q.x - c.p.x) * 1.2, -2.6, 2.6), -2.6); if (link.awayNews && c.live) awayNews(link); }; PB.ticks.add(extra);
  try {
    hud(); if (!s.score[0] && !s.score[1]) { fx('jin', { g: .4 }); await say('n_' + id); tellTalk(A.at); if (rule) await say('h_' + rule); }
    let long = true;
    for (;;) {
      const ep = link.epoch, n = link.s.n; if (!link.both || link.s.phase === 'pick') return;
      if (link.s.let && !long) await say('on_let'); c.score = [...link.s.score]; hud();
      await banter(link, ep, long); long = false; if (ep !== link.epoch) continue;
      link.send({ t: 'ready', n }); mode('skip'); if (!link.away) tellTalk('Waiting for ' + link.them);
      await until(() => link.srv?.n === n || ep !== link.epoch || (link.awayNews && (awayNews(link), false))); if (ep !== link.epoch) continue;
      const mine = link.srv.mine; mode('game'); if (!save.met.goosewait) $('cap').textContent = mine ? 'You serve.' : link.them + ' serves.';
      c.dir = side(); taps.length = 0; onTap = k => { if (!c.live) return; if (k === 'A') c.swing(); if (k === 'U' && !c.special(rule === 'goose' ? 'goose' : link.me.special)) fx('no', { g: .3 }); };
      PB.musVol(0,.06); last = null; c.n = n; if (link.pt) { continue; } fx(mine ? pick(['thud0','thud1','thud2']) : 'twack',{...(mine?{x:0,z:-1}:ears.far(c.q.x,3.55)),g:mine?.74:1.05}); c.serve(mine); if (link.held?.n === n) { const h = link.held; link.held = null; c.take(h); }
      await until(() => link.pt || ep !== link.epoch); onTap = null; priority(0); PB.musVol(.25, .4);
      if (!link.pt) { c.halt(); continue; }
      const me = link.pt.won, over = link.pt.over; link.srv = null; c.score = [...link.pt.score]; hud(); fx(me ? 'c_cheer' : 'c_aww', { mode: 'bed', g: me ? .45 : .4 }); buzz(me ? 20 : 90); await wait(.4);
      if (over) { ears.end(); await finish(link, me); return; }
      if (save.com && Math.random() < .4) await say(pick(me ? ['on_you1', 'on_you2'] : ['on_them1', 'on_them2'])); await say('sc' + c.score[0] + c.score[1]);
      if (Math.max(...c.score) === NET.TO - 1 && save.com) await say(c.score[0] >= c.score[1] ? 'cm1' : 'cm2');
    }
  } finally { ears.end(); PB.ticks.delete(extra); onTap = null; }
}
async function finish(link, won) {
  mode('talk'); onTap = k => { if (k === 'L') heckle('ins'); if (k === 'R') heckle('boast'); }; const my = link.me.mouth, their = link.s.them?.mouth || 'far', w = link.s.wins, line = (id, end, theirs) => heckles(id).all.includes(id + end) ? say(id + end, { keep: 1, at: theirs ? [0, -3] : [0, -.8], g: theirs ? 1.3 : .8 }) : 0;
  if (link.v.how === 'gaps') link.v.open(); fx(won ? 'jwin' : 'jlose', { g: .6 }); fx(won ? 'c_cheer' : 'c_boo', { mode: 'bed', g: .5 }); PB.musVol(.35); await wait(1);
  await say(won ? 'on_win' : 'on_lose', { keep: 1 }); await line(won ? my : their, '_win', !won); await line(won ? their : my, '_lose', won);
  tellTalk('Matches: you ' + w[0] + ', ' + link.them + ' ' + w[1] + '.'); if (w[0] + w[1] > 1) await say(w[0] === w[1] ? 'on_s3' : w[0] > w[1] ? 'on_s1' : 'on_s2', { keep: 1 });
  tellTalk('Matches: you ' + w[0] + ', ' + link.them + ' ' + w[1] + '.'); count('online'); earn(won ? 8 : 4); link.c = null; onTap = null;
}
/* the loser chooses how to ruin the next one */
async function choosing(link) {
  C = null; hud(); PB.setRoom(.5, .22, 5000); place(null); await PB.get('u_menu'); music('u_menu', .25); if (link.v.how === 'gaps') link.v.open(); const s = link.s, still = () => link.s.phase === 'pick';
  if (s.picker) {
    await say('on_pick'); const [a] = await menu([['on_same', s.arena], ...FOES.filter(f => f.id !== s.arena).map(f => ['n_' + f.id, f.id])]); await say('on_pick2');
    const [r] = await menu([['on_none', ''], ...RULE.map(k => ['h_' + k, k])]); mode('skip'); await until(() => link.up); if (still()) link.send({ t: 'pick', arena: typeof a === 'string' && a !== 'none' ? a : s.arena, rule: RULE.includes(r) ? r : '' }); await until(() => !still(), 6);
  } else {
    await say('on_theirs'); mode('talk'); onTap = k => { if (k === 'L') heckle('ins'); if (k === 'R') heckle('boast'); }; const w = s.wins; tellTalk(link.them + ' is choosing the next match. You ' + w[0] + ', ' + link.them + ' ' + w[1] + '.');
    await until(() => !still() || !link.both || link.awayNews && (awayNews(link), false)); onTap = null;
  }
  if (link.v.how === 'gaps') link.v.shut();
}

// ---------------------------------------------------------------- buttons and keys that only matter online
function micButton() { const b = $('omic'); if (!net) return; const v = net.v; b.textContent = v.how === 'off' && !v.on ? 'Mic off' : v.muted ? 'Mic muted' : v.how === 'gaps' ? 'Mic in breaks' : 'Mic on'; b.setAttribute('aria-pressed', String(v.how !== 'off' && !v.muted)); if (v.muted || !v.on) b.classList.remove('hot'); }
function onlineButtons(on) { for (const b of document.querySelectorAll('.only-online')) b.hidden = !on; $('repeat').hidden = on; if (on) micButton(); }
async function toggleMic() {
  if (!net) return; const v = net.v;
  if (v.how === 'off') { v.how = 'on'; const ok = await v.open(); if (!ok) { v.how = 'off'; tellTalk('No microphone. Your browser may be blocking it. You can still throw insults.'); micButton(); return; } v.mute(false); } else v.mute(!v.muted);
  bark(v.muted ? 'on_mic0' : 'on_mic1', { scripted: true, small: 1 }); micButton();
}
$('omic').onclick = toggleMic; $('oheck').onclick = () => heckle('ins');
addEventListener('keydown', e => { if (!net || $('game').hidden || AP.paused || e.repeat || e.metaKey || e.ctrlKey || e.target?.matches?.('select,input')) return; const k = e.key.toLowerCase(); if (k === 'm') { e.preventDefault(); toggleMic(); } if (k === 't') { e.preventDefault(); heckle('ins'); } });
AP.onPause = p => {
  if (!net) return;
  net.v.enforcePrivacy();
  net.send({t:'p',p:p?1:net.learning?2:0});
};
AP.leaveMatch = () => net?.leave();
// The invitation and connection screens can own a microphone before the
// match exists. Backgrounding those screens must also stop transmission.
document.addEventListener('visibilitychange',()=>{if (!AP.paused) net?.v.enforcePrivacy();});

// ---------------------------------------------------------------- the invite page
{
  const url = new URL(location.href), given = (url.searchParams.get('c') || '').toLowerCase(), me = save.on && typeof save.on === 'object' ? save.on : save.on = {}, form = $('oform'), stat = t => { $('ostat').textContent = t; };
  let code = null, guest = false, busy = false, invitation=0, title = document.title;
  const fill = (sel, items, v) => { sel.replaceChildren(...items.map(([k, t]) => { const o = document.createElement('option'); o.value = k; o.textContent = t; return o; })); if (items.some(i => i[0] === v)) sel.value = v; };
  fill($('omouth'), MOUTHS, me.mouth || 'far'); fill($('oplace'), FOES.map(f => [f.id, f.at]), me.arena || 'sla'); fill($('ospeed'), [['0', 'Gentle'], ['1', 'Standard'], ['2', 'Sharp']], String(me.speed ?? 1));
  fill($('ospecial'), [['goose', 'The goose. It lands on them and slows them down'], ['nan', 'Nan. She catches one you miss'], ['tues', 'Long Tuesday. The ball slows down for you'], ['trom', 'The trombone. Your next shot is very fast']], me.special || 'goose');
  fill($('omicmode'), [['on', 'On all the time'], ['gaps', 'On between points only'], ['off', 'Off']], me.mic || 'on'); $('oname').value = me.name || '';
  const address = c => SERVER + '/?c=' + c, read = () => { Object.assign(me, { name: $('oname').value.trim().slice(0, 20), mouth: $('omouth').value, arena: $('oplace').value, speed: +$('ospeed').value, special: $('ospecial').value, mic: $('omicmode').value }); store(); return { name: me.name, mouth: me.mouth, arena: me.arena, speed: me.speed, special: me.special }; };
  const score = w => !w || !(w[0] + w[1]) ? 'nothing decided yet' : w[0] === w[1] ? `level at ${w[0]} each` : w[0] > w[1] ? `you lead ${w[0]} to ${w[1]}` : `they lead ${w[1]} to ${w[0]}`;
  function past() { const l = Object.entries(courts()).filter(([k, v]) => v.them && NET.CODE.test(k)).slice(0, 3); $('opast').hidden = !l.length || guest; $('opastlist').replaceChildren(...l.map(([k, v]) => { const li = document.createElement('li'), b = document.createElement('button'), s = document.createElement('span'); b.type = 'button'; b.textContent = 'Play ' + v.them + ' again'; s.textContent = score(v.wins); b.onclick = () => begin(k); li.append(b, s); return li; })); }
  function open() { ++invitation; AP.stopPreview?.(); $('online').hidden = false; $('oform').hidden = false; $('oroom').hidden = true; past(); $('ohead').focus({ preventScroll: false }); }
  AP.closeOnline=()=>{
    ++invitation;
    busy=false;
    stat('');
    net?.leave();
    code=null;
    $('online').hidden=true;
    document.title=title;
    if(!globalThis.AP_OFFLINE&&!globalThis.AP_SERVER&&new URL(location.href).searchParams.has('c')){
      const local=new URL(location.href);
      local.searchParams.delete('c');
      history.replaceState(null,'',local.href);
    }
    guest=false;
    dress();
  };
  function shut() { AP.closeOnline(); $('oopen').focus(); }
  function dress(name) { document.body.classList.toggle('guest', guest); $('ohead').textContent = guest ? (name ? name + ' has challenged you' : 'You have been challenged') : 'Play a friend online'; $('osay').textContent = guest ? 'It is table tennis you play with your ears, against ' + (name || 'your friend') + ', who can hear everything you say. Put your headphones on, right way round.' : 'Make a link, send it to a friend, and insult each other over table tennis you play by ear. They do not need an account.'; $('ohostonly').hidden = guest; $('omake').textContent = guest ? 'Join the match' : 'Make my link'; $('oprac').hidden = !guest; }
  /* a tap: start the sound, ask for the microphone, then sit down */
  async function begin(c, lesson) {
    if (busy||AP.opening||!AP.hasOnline||$('online').hidden||!$('game').hidden) return;
    busy = true; AP.stopPreview?.(); const who = read(); keepAudioActive(); stat('Loading sounds'); net?.leave();
    let st;
    try{st=PB.start();}catch{busy=false;stat('Audio could not start. Try again when sound is available.');return;}
    code = c || secret(10, 'abcdefghjkmnpqrstuvwxyz23456789'); const link = net = new Net(code, who); link.v.how = me.mic; link.lesson = lesson ? 1 : 0;
    const mic = me.mic === 'off' ? Promise.resolve(true) : link.v.open(); if (!globalThis.AP_SERVER) history.replaceState(null, '', address(code)); link.show = () => show(link); link.arrived = () => { if (net === link) here(link); };
    try {
      await Promise.all([st,PB.getPack('main'),PB.getPack('online')]);
      if(net!==link)return;
      if(!await PB.get('q_paus'))throw Error('No decoded audio');
    } catch {
      if(net!==link)return;
      busy = false; link.leave(); stat('The sounds did not load. Check your connection and try again.'); return;
    }
    if(net!==link)return;
    const heard = await mic;
    if(net!==link)return;
    if (!heard && me.mic !== 'off') { link.v.how = 'off'; link.nomic = true; } if (me.mic === 'gaps') link.v.shut(); link.v.ready(); busy = false;
    if (net !== link) return; link.loaded = true; $('oform').hidden = true; $('oroom').hidden = false; $('olink').value = address(code); $('oshare').hidden = !navigator.share; show(link); if (link.both) here(link); else if (!guest) { (navigator.share ? $('oshare') : $('ocopy')).focus(); more(['doorb', 'on_here', 'on_wait']).then(() => { if (net === link && !link.both) return say('on_wait'); }).catch(()=>{}); }
  }
  function show(link) {
    if (net !== link || $('home').hidden) return; const n = link.nomic ? ' Your microphone is not available, so you will only have insults.' : '';
    if (link.full) { stat('There are already two people on this court. Ask for a new link, or make your own.'); $('oroom').hidden = true; $('oform').hidden = false; link.leave(); return; }
    $('oinvite').hidden = link.both; if (!link.loaded) return; stat(link.both ? link.them + ' is here.' + n : link.up ? (link.s?.them ? 'Waiting for ' + link.them + ' to come back. The same link still works.' : 'Your court is ready. Send the link, then keep this page open. Your friend is not here yet.') + n : 'Connecting.');
  }
  function here(link) {
    if (!link.loaded || !$('game').hidden) return; document.title = link.them + ' is here'; show(link); fx('doorb', { x: 1, z: -1, g: .6 }); buzz(200);
    const start = () => { if (net !== link || !link.both || !$('game').hidden || document.hidden) return; document.title = title; $('oplay').hidden = true; $('home').hidden = true; $('game').hidden = false; PB.musOn(save.mus); $('game').focus({ preventScroll: true }); go(online); };
    const tryStart=async()=>{
      if (net!==link || document.hidden || !link.both || !$('game').hidden) return;
      try { await PB.resumeAudio(2100);start(); }
      catch {
        if (net!==link || !$('game').hidden) return;
        $('oplay').hidden=false;
        stat('Sound is unavailable. Choose Play when audio is ready.');
        $('oplay').focus();
      }
    };
    $('oplay').onclick=()=>{ $('unmute').play().catch(()=>{});tryStart(); };
    if (document.hidden) {
      $('oplay').hidden=false;
      document.addEventListener('visibilitychange',tryStart,{once:true});
    } else tryStart();
  }
  AP.openOnline = () => { PB.cancel(); life++; C = null; $('game').hidden = true; $('home').hidden = false; guest = false; dress(); open(); };
  $('oopen').onclick = () => { guest = false; dress(); open(); }; $('oback').onclick = shut; $('ostop').onclick = () => { net?.leave(); open(); stat(''); document.title = title; };
  form.onsubmit = e => { e.preventDefault(); begin(guest ? given : null); }; $('oprac').onclick = () => begin(given, true);
  $('ocopy').onclick = async () => { try { await navigator.clipboard.writeText($('olink').value); stat('Link copied. Send it to your friend, then keep this page open.'); } catch (e) { $('olink').focus(); $('olink').select(); stat('Select the link and copy it.'); } };
  $('oshare').onclick = () => navigator.share({ title: 'Pitch Black Audio Pong 2', text: (me.name || 'Somebody') + ' has challenged you to Audio Pong. Bring headphones and a thick skin.', url: $('olink').value }).catch(() => {});
  // Only offer this where the rooms exist. The same files also run on hosts that cannot do live play.
  const localNotice=()=>{
    $('localStatus').textContent=AP.hasOnline
      ? 'Stereo headphones work best.'
      : 'Online play unavailable. Share earbuds.';
  };
  if(globalThis.AP_OFFLINE)localNotice();
  let checking=false;
  const seek=()=>{
    if (globalThis.AP_OFFLINE || checking || AP.hasOnline || document.hidden) return;
    checking=true;
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),8000);
    fetch(SERVER+'/court/ping',{signal:abort.signal}).then(r => r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : null).then(async v => {
    if (!v?.ok) return; AP.hasOnline = true; localNotice(); document.querySelectorAll('.onlineHelp').forEach(el=>el.hidden=false); $('oopen').hidden = $('olist').hidden = false; if (!NET.CODE.test(given)||AP.opening||!$('game').hidden) return;
    const mine = courts()[given]; if (mine?.them) { guest = true; dress(mine.them); $('ohead').textContent = 'Play ' + mine.them + ' again'; open(); return; }
    guest = true; dress(); open();
    const id=invitation;
    const r = await fetch(SERVER + '/court/' + given).then(r => r.json()).catch(() => null);
    if(id!==invitation||!guest||$('online').hidden||!$('game').hidden)return;
    if (r) dress(r.name === 'Your friend' ? '' : r.name); if (mine) { $('ohead').textContent = 'Your court'; }
    }).catch(()=>{}).finally(()=>{checking=false;clearTimeout(timer);localNotice();});
  };
  seek();
  addEventListener('online',seek);
  document.addEventListener('visibilitychange',seek);
}
