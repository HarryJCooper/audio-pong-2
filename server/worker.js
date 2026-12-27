/* Audio Pong 2 online. The Worker serves the game and hands each invite link to its own Room.
   A Room holds two seats, keeps the score, and passes shots and voice between the two players.
   It never records voice: sound goes in one socket and straight out of the other. */
import { DurableObject } from 'cloudflare:workers';

const CODE = /^[a-hjkmnp-z2-9]{10}$/, PLAIN = new Set(['b', 'u', 'x', 'h', 'f', 'p', 'm']);
const RULES = new Set(['', 'goose', 'tiny', 'fast', 'drunk', 'hush', 'flip', 'butter', 'sheep', 'col']);
const FOES = new Set(['far', 'mau', 'sla', 'don', 'meg', 'sis', 'off', 'dir', 'mum', 'emp', 'cln']);
const APP = /^(capacitor|ionic|app|pitchblack|https?):\/\/localhost(:\d+)?$|^null$/;
const DAY = 86400000, KEEP = 90 * DAY, AWAY = 2 * 60000, TO = 5, MAX_VOICE = 4096, MAX_TEXT = 2048;
const fresh = () => ({ seats: [null, null], score: [0, 0], wins: [0, 0], phase: 'gap', n: 1, serve: 1, ready: [0, 0], arena: 'sla', rule: '', speed: 1, matches: 0, sessions: 0, played: 0 });
const cleanName = s => String(s ?? '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 20);
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': '*' } });

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/court/ping') return json({ ok: 1 });
    if (u.pathname === '/court/stats') return json(await env.STATS.getByName('all').read());
    const m = u.pathname.match(/^\/court\/([^/]+)$/);
    if (m) {
      if (!CODE.test(m[1])) return json({ error: 'bad code' }, 404);
      const room = env.ROOM.getByName(m[1]);
      if (req.headers.get('Upgrade') !== 'websocket') return json(await room.peek());
      const from = req.headers.get('Origin') || '';   // this site, or the phone app's own page
      if (!APP.test(from) && from !== u.origin) return json({ error: 'wrong site' }, 403);
      return room.fetch(req);
    }
    return env.ASSETS.fetch(req);
  }
};

/* Only counts, never names, voices or who played whom. */
export class Stats extends DurableObject {
  add(k) { this.ctx.storage.kv.put(k, (this.ctx.storage.kv.get(k) || 0) + 1); }
  read() { const g = k => this.ctx.storage.kv.get(k) || 0; return { pairs: g('pairs'), matches: g('matches'), rematches: g('rematches'), pairs_back_for_a_second_session: g('second'), sessions: g('sessions') }; }
}

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.r = ctx.storage.kv.get('r') || fresh();
    this.rate = new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  save() { this.ctx.storage.kv.put('r', this.r); }
  count(k) { this.ctx.waitUntil(this.env.STATS.getByName('all').add(k).catch(() => {})); }
  sock(i) { return this.ctx.getWebSockets().find(w => w.readyState === 1 && w.deserializeAttachment()?.seat === i); }
  send(i, o) { const w = this.sock(i); if (w) try { w.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch (e) {} }
  both() { return !!(this.sock(0) && this.sock(1)); }
  peek() { const s = this.r.seats; return { name: s[0]?.name || '', exists: !!s[0], taken: !!(s[0] && s[1]), matches: this.r.matches }; }

  async fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server); server.serializeAttachment({ seat: -1 });
    return new Response(null, { status: 101, webSocket: client });
  }
  // A socket has no seat until it says who it is.
  seatOf(ws) { return ws.deserializeAttachment()?.seat ?? -1; }
  sit(m) {
    const r = this.r, now = Date.now(), t = String(m.token || '');
    if (t.length < 16 || t.length > 64) return -1;
    let i = r.seats.findIndex(s => s && s.token === t);
    if (i < 0) i = r.seats.findIndex(s => !s);
    if (i < 0) i = r.seats.findIndex((s, k) => !this.sock(k) && now - s.seen > AWAY);   // someone back on a different phone
    return i;
  }
  hello(ws, m) {
    const r = this.r, i = this.sit(m); if (i < 0) { ws.send('{"t":"full"}'); ws.close(4001, 'full'); return; }
    const old = this.sock(i), first = !r.seats[i], other = 1 - i;
    ws.serializeAttachment({ seat: i });
    if (old && old !== ws) { old.serializeAttachment({ seat: -1 }); try { old.close(4002, 'replaced'); } catch (e) {} }
    r.seats[i] = { token: String(m.token), name: cleanName(m.name) || 'Your friend', mouth: FOES.has(m.mouth) ? m.mouth : 'far', seen: Date.now() };
    if (i === 0 && first) { if (FOES.has(m.arena)) r.arena = m.arena; if ([0, 1, 2].includes(m.speed)) r.speed = m.speed; }
    this.halt(); let back = false;
    if (this.both()) {
      if (Date.now() - r.played > 3 * 3600000) { back = r.sessions > 0 && r.matches > 0; r.sessions++; this.count('sessions'); if (r.sessions === 1) this.count('pairs'); if (r.sessions === 2) this.count('second'); }
      r.played = Date.now();
    }
    this.save(); this.ctx.storage.setAlarm(Date.now() + KEEP);
    this.state(i, back); if (this.sock(other)) this.state(other, back);
  }
  halt() { const r = this.r; if (r.phase === 'play') { r.phase = 'gap'; r.n++; r.let = 1; } r.ready = [0, 0]; }   // a point cut short is played again
  state(i, back) {
    const r = this.r, o = 1 - i, s = r.seats[o], f = a => i ? [a[1], a[0]] : [a[0], a[1]];
    this.send(i, { t: 'state', seat: i, both: this.both(), them: s ? { name: s.name, mouth: s.mouth } : null, score: f(r.score), wins: f(r.wins), phase: r.phase, n: r.n, arena: r.arena, rule: r.rule, speed: r.speed, matches: r.matches, let: r.let || 0, back: !!back, picker: r.phase === 'pick' ? (r.loser === i ? 1 : 0) : 0 });
  }
  slow(ws) { const n = Date.now(), b = this.rate.get(ws) || { n, v: 120 }; b.v = Math.min(120, b.v + (n - b.n) * .06); b.n = n; this.rate.set(ws, b); return --b.v < 0; }

  webSocketMessage(ws, raw) {
    if (this.slow(ws)) { ws.close(4003, 'too fast'); return this.gone(ws); }
    const i = this.seatOf(ws), r = this.r;
    if (typeof raw !== 'string') { if (i >= 0 && raw.byteLength <= MAX_VOICE) { const w = this.sock(1 - i); if (w) try { w.send(raw); } catch (e) {} } return; }
    if (raw.length > MAX_TEXT) return; let m; try { m = JSON.parse(raw); } catch (e) { return; } if (!m || typeof m !== 'object') return;
    if (m.t === 'hi') { if (i < 0) this.hello(ws, m); return; }
    if (i < 0) return; const o = 1 - i;
    if (PLAIN.has(m.t)) { if ((m.t === 'b' || m.t === 'u') && (r.phase !== 'play' || m.n !== r.n)) return; return this.send(o, raw); }
    if (m.t === 'miss' && r.phase === 'play' && m.n === r.n) {
      r.score[o]++; r.n++; r.serve = i; r.ready = [0, 0]; r.let = 0; r.played = Date.now(); const over = r.score[o] >= TO; r.phase = over ? 'pick' : 'gap';
      if (over) { r.wins[o]++; r.matches++; r.loser = i; this.count('matches'); if (r.matches > 1) this.count('rematches'); }
      this.save(); for (const k of [0, 1]) this.send(k, { t: 'point', won: k === o, n: r.n, over, score: k ? [r.score[1], r.score[0]] : r.score, wins: k ? [r.wins[1], r.wins[0]] : r.wins, rally: Math.min(999, m.rally | 0) }); return;
    }
    if (m.t === 'ready' && r.phase === 'gap' && m.n === r.n) { r.ready[i] = 1; if (r.ready[0] && r.ready[1] && this.both()) { r.phase = 'play'; r.let = 0; this.save(); for (const k of [0, 1]) this.send(k, { t: 'serve', n: r.n, mine: r.serve === k }); } return; }
    if (m.t === 'pick' && r.phase === 'pick' && r.loser === i) {
      if (FOES.has(m.arena)) r.arena = m.arena; r.rule = RULES.has(m.rule) ? m.rule : ''; r.score = [0, 0]; r.phase = 'gap'; r.n++; r.serve = i; r.ready = [0, 0]; r.let = 0; this.save(); this.state(0); this.state(1); return;
    }
    if (m.t === 'bye') { this.send(o, { t: 'left' }); ws.close(1000, 'bye'); this.gone(ws, true); }
  }
  gone(ws, quiet) {
    const i = this.seatOf(ws); this.rate.delete(ws); if (i < 0) return;
    ws.serializeAttachment({ seat: -1 }); if (this.r.seats[i]) this.r.seats[i].seen = Date.now(); this.halt(); this.save(); if (!quiet) this.send(1 - i, { t: 'gone' });
  }
  webSocketClose(ws) { this.gone(ws); }
  webSocketError(ws) { this.gone(ws); }
  async alarm() { if (this.ctx.getWebSockets().length) return this.ctx.storage.setAlarm(Date.now() + KEEP); await this.ctx.storage.deleteAll(); this.r = fresh(); }
}
