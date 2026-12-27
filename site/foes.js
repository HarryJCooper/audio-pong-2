/* Who you play, in order. T is seconds for the ball to cross. f lists the silly rules each one brings. */
'use strict';
globalThis.FOES = [
  { id: 'far', name: 'The Farmer', at: 'The Barn', T: 2.35, f: { sheep: 1 }, opp: { w: .23, spd: .8, err: .176, smash: 0, mean: .2 }, pay: 6 },
  { id: 'mau', name: 'Maureen', at: 'The Cosy Bean Café', T: 2.3, f: { butter: 1 }, opp: { w: .23, spd: .85, err: .167, smash: .04, mean: .25 }, pay: 7 },
  { id: 'sla', name: 'Slater', at: 'The Arcade', T: 2.25, f: { turbo: 1 }, opp: { w: .24, spd: .95, err: .167, smash: .05, mean: .35 }, pay: 8 },
  { id: 'don', name: 'Donnie', at: 'The Garage', T: 2.2, f: { gear: 1 }, opp: { w: .24, spd: 1, err: .163, smash: .06, mean: .4 }, pay: 9 },
  { id: 'meg', name: 'Gerald the megapede', at: 'The Sewer', T: 2.15, f: { gap: 1 }, opp: { w: 1, spd: 1, err: .088, smash: .08, mean: .5 }, pay: 10 },
  { id: 'sis', name: 'Sister Perpetua', at: 'The Lantern House', T: 2.1, f: { hush: 1 }, opp: { w: .25, spd: 1.05, err: .158, smash: .08, mean: .4 }, pay: 11 },
  { id: 'off', name: 'Officers Nine and Nine', at: 'The Checkpoint', T: 2.3, f: { two: 1, frisk: 1 }, opp: { w: .28, spd: 1.35, err: .150, smash: 0, mean: .3 }, pay: 12 },
  { id: 'dir', name: 'The Director', at: 'Lambton Energy', T: 2.0, f: { decoy: 1 }, opp: { w: .25, spd: 1.15, err: .154, smash: .08, mean: .5 }, pay: 13 },
  { id: 'mum', name: 'Your mother', at: 'Your Old Bedroom', T: 1.9, f: { lie: 1 }, opp: { w: .26, spd: 1.2, err: .154, smash: .1, mean: .55 }, pay: 14 },
  { id: 'emp', name: 'The Emperor', at: 'The Throne Room', T: 1.85, to: 5, f: {}, opp: { w: .26, spd: 1.25, err: .150, smash: .12, mean: .55 }, pay: 20 },
  { id: 'cln', name: 'Colin', at: 'The Final Final', T: 1.8, to: 5, f: {}, opp: { w: .26, spd: 1.3, err: .150, smash: .12, mean: .55 }, pay: 30 },
];
/* A phase is a new tactical demand, announced at a point boundary. Difficulty
   knobs are modest and explicit; no hidden rules change mid-flight. The Emperor
   and Colin keep the original spoken rule changes in the match script. */
const ap2phases = {
  far: [
    { name: 'The grazing lesson', rule: 'Listen to the sheep in the middle; return away from it.', err: 1.12, bank: .13 },
    { name: 'The flock wakes', rule: 'The sheep can deflect a ball more sharply. Follow the new landing sound.', err: 1, mean: 1.15, bank: .22 },
    { name: 'The last pasture', rule: 'Use a controlled return to place the ball beyond the sheep.', err: .9, spd: 1.04, bank: .3 }
  ],
  mau: [
    { name: 'Fresh butter', rule: 'Release the movement button early to stop drifting.', bank:.15 },
    { name: 'Greasy counter', rule: 'Maureen aims for the opposite side more often.', mean:1.25, bank:.24 },
    { name: 'The final spread', rule: 'Brake before the ball reaches you; placement beats frantic movement.', err:.91, spd:1.05, bank:.32 }
  ],
  sla: [
    { name: 'Credit one', rule: 'Every third return earns Slater a turbo coin.', smash:.85, bank:.2 },
    { name: 'Bonus credit', rule: 'Hear the coin and prepare for the next fast return.', mean:1.15, smash:1.15, bank:.33 },
    { name: 'Last credit', rule: 'Use your clean returns and save a smash for an open corner.', err:.9, spd:1.04, smash:1.25 }
  ],
  don: [
    { name: 'First gear', rule: 'Hear the gear change halfway down the table.', bank:.16 },
    { name: 'Second gear', rule: 'Allow for either faster or slower travel after the clunk.', mean:1.12, bank:.25 },
    { name: 'Motorway speed', rule: 'Predict the landing, then wait for the timing cue before smashing.', spd:1.05, err:.9, bank:.35 }
  ],
  meg: [
    { name: 'Mind the gap', rule: 'Aim the ball through the rattling gap.', bank:.1 },
    { name: 'A wiggling target', rule: 'Listen again each time the gap moves.', mean:1.15, bank:.25 },
    { name: 'The last segment', rule: 'A clean placed smash gives a larger opening.', spd:1.04, err:.92, bank:.35 }
  ],
  sis: [
    { name: 'Matins', rule: 'The bell warns you of a quiet return; trust its landing cue.', bank:.18 },
    { name: 'Vespers', rule: 'Quiet returns come more often. Locate the real ball.', mean:1.17, bank:.28 },
    { name: 'Compline', rule: 'Settle on the landing sound, then use a timed smash.', spd:1.05, err:.92, bank:.35 }
  ],
  off: [
    { name: 'Routine check', rule: 'Two balls, two pitches; attend to the nearer landing.', bank:.12 },
    { name: 'Extra paperwork', rule: 'A whistle warns of a temporary search. Resume when the sound returns.', mean:1.1, bank:.21 },
    { name: 'Final inspection', rule: 'Keep your place through a search; then check the next ball.', err:.94, spd:1.03, bank:.26 }
  ],
  dir: [
    { name: 'Consultant one', rule: 'Hollow fake balls cannot score. Follow the real ball.', bank:.18 },
    { name: 'Cost-cutting', rule: 'There may be two hollow decoys. Ignore both.', mean:1.1, bank:.3 },
    { name: 'The hostile takeover', rule: 'Trust the real landing cue, never a consultant.', spd:1.04, err:.91, bank:.39 }
  ],
  mum: [
    { name: 'A friendly hint', rule: 'Her advice may be wrong. Trust the ball.', bank:.23 },
    { name: 'Mother knows best', rule: 'Ignore her directions and listen for the real landing.', mean:1.12, bank:.34 },
    { name: 'Bedtime', rule: 'Pick your own return. Her voice is not a reliable guide.', err:.92, spd:1.04, bank:.4 }
  ],
  emp: [
    { name: 'The opening decree', rule: 'Learn his placement before the royal rules change.', bank:.23 },
    { name: 'The royal decrees', rule: 'Listen to each decree before moving; the controls may reverse.', mean:1.08, bank:.32 },
    { name: 'Royal cavalry', rule: 'The horse makes him quicker. Open the opposite corner.', err:.94, spd:1.03, bank:.36 }
  ],
  cln: [
    { name: 'The final final', rule: 'Listen for each announced rule change.', bank:.23 },
    { name: 'Colin changes his mind', rule: 'Adapt to the current rule, then place a clean return.', mean:1.08, bank:.33 },
    { name: 'Absolutely final', rule: 'Time a smash when the landing is stable.', err:.93, spd:1.03, bank:.37 }
  ]
};
for (const foe of globalThis.FOES) foe.phases = ap2phases[foe.id];
/* Gentle, Standard, Sharp */
globalThis.DIFF = [
  { T: 1.3, w: .32, err: 1.2, smashWin: .23 },
  { T: 1, w: .25, err: 1, smashWin: .18 },
  { T: .78, w: .21, err: .704, smashWin: .13 },
];
if (typeof module !== 'undefined') module.exports = { FOES: globalThis.FOES, DIFF: globalThis.DIFF };
