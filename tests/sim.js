// plays thousands of matches with an imperfect listener: hears late, hears roughly, moves clumsily
const Court = require('../site/court.js'), { FOES, DIFF } = require('../site/foes.js');
const skill = { poor: { lag: .42, n: .16, sm: .1, aim: .1 }, ok: { lag: .3, n: .1, sm: .35, aim: .4 }, good: { lag: .2, n: .06, sm: .7, aim: .75 } };
function match(F, D, S, mood = 1) {
  let last; const c = new Court({ T: F.T * D.T, w: D.w, smashWin: D.smashWin, to: F.to || 3, f: { ...F.f }, opp: { ...F.opp, err: F.opp.err * D.err }, say: (e, d) => { if (e === 'point') last = d; if (e === 'decoy') foolT = .4 } }); c.mood = mood;
  let foolT = 0, t = 0, rallies = 0, pts = 0, q = [], play = 0, mine = false, cap = 0;
  while (Math.max(...c.score) < c.to && t < 1500) {
    if (!c.live) { if (last) { rallies += last.rally; pts++; last = 0; } if (F.id === 'emp' && c.score[0] + c.score[1] >= 2) c.f.horse = 1; c.serve(pts % 2 === 0); q = []; }
    const dt = 1 / 60; let b = null; for (const k of c.balls) if (!k.fake && k.vy < 0 && !(k.wait > 0) && (!b || k.y / -k.vy < b.y / -b.vy)) b = k;
    if (b && b.mute && b.y > .28 && b.y < .7) b = null; else if (b) { q.push([t, b.x + (b.n ??= 0), b]); }
    if (b && Math.random() < .08) b.n = (Math.random() - .5) * 2 * S.n * (b.y + .3) * 1.6;
    while (q.length > 1 && q[1][0] < t - S.lag) q.shift();
    const h = q.length && q[0][0] <= t - S.lag ? q[0] : null; foolT -= dt;
    c.dir = 0;
    if (h && b) { const lead = h[1] + (b.vx || 0) * S.lag * .7, off = Math.max(-1, Math.min(1, lead)) - c.p.x; if (Math.abs(off) > c.pw * .5) c.dir = Math.sign(off); if (c.f.flip) c.dir *= -1;
      const tt = b.y / -b.vy; if (tt < .09 && Math.abs(b.x - c.p.x) < c.pw && Math.random() < S.aim * .3) c.dir = c.f.gap ? Math.sign(c.gap.x - b.x) : (c.q.x > 0 ? -1 : 1);
      if (tt < .12 + Math.random() * .1 && !b.tried) { b.tried = 1; if (Math.random() < S.sm) c.swing(); } } else if (!b) for (const k of c.balls) k.tried = 0;
    if (c.fury >= 100 && Math.random() < .02) c.special('goose');
    c.step(dt); t += dt; if (c.live) play += dt;
  }
  return { w: c.score[0] > c.score[1], play, r: rallies / pts, pts };
}
const N = +process.argv[2] || 200;
for (const [dn, di] of [['gentle', 0], ['standard', 1], ['sharp', 2]]) { console.log('\n' + dn); for (const F of FOES) { let s = F.id.padEnd(5); for (const k in skill) { let w = 0, p = 0, r = 0; for (let i = 0; i < N; i++) { const m = match(F, DIFF[di], skill[k]); w += m.w; p += m.play; r += m.r; } s += `${k} ${String(Math.round(100 * w / N)).padStart(3)}% ${Math.round(p / N)}s r${(r / N).toFixed(1)}   `; } console.log(s); } }
