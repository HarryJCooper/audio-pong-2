// plays by pressing the same buttons a person would, on a listener's delay
window.BOT = (skill = .85) => {
  const tap = (k, ms = 60) => { AP.press(k); setTimeout(() => AP.release(k), ms); }; window.LOG = [];
  const hist = []; let T = 0;
  AP.hook = (c, dt, gs, w) => {
    T += dt; const set = d => { for (const [k, v] of [['L', -1], ['R', 1]]) if (d === v && !AP.held[k]) AP.press(k); else if (d !== v && AP.held[k]) AP.release(k); };
    if (gs) { let best = 0, m = -1; for (let x = -1; x <= 1; x += .05) { const g = Math.min(...gs.map(q => Math.abs(q - x))) - Math.abs(x - c.x) * .1; if (g > m) { m = g; best = x; } } const o = best - c.x; return set(Math.abs(o) > .06 && Math.random() < skill + .1 ? Math.sign(o) : 0); }
    if (c.duo) return; if (!c.live) return set(0);
    let b = null; for (const k of c.balls) if (!k.fake && k.vy < 0 && !(k.wait > 0) && (!b || k.y / -k.vy < b.y / -b.vy)) b = k;
    if (!b) return set(0); if (b.key !== b.vy) { b.key = b.vy; b.off = (Math.random() - .5) * (1 - skill) * 1.5; b.tried = 0; }
    hist.push([T, b]); const land = b.y < .75 ? c.land(b, 0) : b.x, goal = c.wallMode ? -.8 + .4 * c.br.findIndex(v => v) : c.f.gap ? c.gap.x : -c.q.x || 1;
    // Aim with the part of the paddle the ball will hit.
    const lean = c.steers || b.y > .75 ? 0 : Math.max(-.6, Math.min(.6, (goal - land) / 1.2)) * c.pw;
    const tgt = Math.max(-1, Math.min(1, land + b.off)) - lean, o = tgt - c.p.x; const tt = b.y / -b.vy; let d = Math.abs(o) > c.pw * (c.steers ? .45 : .2) ? Math.sign(o) : 0; if (c.f.butter && Math.abs(o) < Math.abs(c.p.v) * .5) d = -Math.sign(c.p.v) * (Math.abs(c.p.v) > .3);
    if (c.steers && tt < .06) { const want = c.wallMode ? -.8 + .4 * c.br.findIndex(v => v) : c.f.gap ? c.gap.x : -c.q.x || 1; d = Math.sign(want - b.x); }
    set(d * (c.f.flip ? -1 : 1)); if (tt < .1 && !b.tried) { b.tried = 1; if (Math.random() < skill) tap('A'); } if (c.fury >= 100 && !c.wallMode && Math.random() < .02) tap('U');
  };
  setInterval(() => { if (AP.paused) return; const c = AP.C; const m = document.getElementById('pad').dataset.m;
    if (AP.onTap && !(c && c.live)) { if (m === 'pick' && !AP.talking) tap(window.FORCE || Math.random() < .5 ? 'L' : 'R'); else if (m === 'next' && !AP.talking) tap(window.NEXT || 'L'); else if (window.SKIP && m === 'skip') tap('A'); } }, 350);
};
