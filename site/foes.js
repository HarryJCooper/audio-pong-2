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
    { name: 'The grazing lesson', rule: "Listen for the sheep, and hit it the other way.", err: 1.12, bank: .13 },
    { name: 'The flock wakes', rule: "If it clips a sheep, listen for where it lands.", err: 1, mean: 1.15, bank: .22 },
    { name: 'The last pasture', rule: "Nice and steady. Get it past the sheep.", err: .9, spd: 1.04, bank: .3 }
  ],
  mau: [
    { name: 'Fresh butter', rule: "Let go early. You'll slide on the butter.", bank:.15 },
    { name: 'Greasy counter', rule: "She's sending it away from you now. Get moving early.", mean:1.25, bank:.24 },
    { name: 'The final spread', rule: "Stop early, then pick your spot.", err:.91, spd:1.05, bank:.32 }
  ],
  sla: [
    { name: 'Credit one', rule: "Every third shot, he buys himself a turbo.", smash:.85, bank:.2 },
    { name: 'Bonus credit', rule: "Hear that coin? Here comes a fast one.", mean:1.15, smash:1.15, bank:.33 },
    { name: 'Last credit', rule: "He's stood on one side. Hit it to the other.", err:.9, spd:1.04, smash:1.25 }
  ],
  don: [
    { name: 'First gear', rule: "Listen out. It changes gear halfway.", bank:.16 },
    { name: 'Second gear', rule: "Hear that clunk? It's changed speed.", mean:1.12, bank:.25 },
    { name: 'Motorway speed', rule: "Don't rush. Wait and hear where it's landing.", spd:1.05, err:.9, bank:.35 }
  ],
  meg: [
    { name: 'Mind the gap', rule: "Hear that rattle? That's the gap. Hit it there.", bank:.1 },
    { name: 'A wiggling target', rule: "His gap's moved. Listen for it again.", mean:1.15, bank:.25 },
    { name: 'The last segment', rule: "Same again. Straight through the gap.", spd:1.04, err:.92, bank:.35 }
  ],
  sis: [
    { name: 'Matins', rule: "When the bell goes, the ball goes quiet. Remember where it was heading.", bank:.18 },
    { name: 'Vespers', rule: "It'll go quiet more often now. Hold your nerve.", mean:1.17, bank:.28 },
    { name: 'Compline', rule: "Get to where it's landing, and stay there.", spd:1.05, err:.92, bank:.35 }
  ],
  off: [
    { name: 'Routine check', rule: "Two balls. Get the nearest one first.", bank:.12 },
    { name: 'Extra paperwork', rule: "Hear a whistle? They're searching it. Wait.", mean:1.1, bank:.21 },
    { name: 'Final inspection', rule: "When they stop it, stay where you are. It's coming back.", err:.94, spd:1.03, bank:.26 }
  ],
  dir: [
    { name: 'Consultant one', rule: "The hollow ones are fake. Go for the real one.", bank:.18 },
    { name: 'Cost-cutting', rule: "Two fakes now. Ignore the pair of them.", mean:1.1, bank:.3 },
    { name: 'The hostile takeover', rule: "Never mind the consultants. Where's the ball?", spd:1.04, err:.91, bank:.39 }
  ],
  mum: [
    { name: 'A friendly hint', rule: "Your mum might be fibbing. Trust the ball.", bank:.23 },
    { name: 'Mother knows best', rule: "Don't listen to your mum. Listen to the ball.", mean:1.12, bank:.34 },
    { name: 'Bedtime', rule: "Never mind what she says. You pick where it goes.", err:.92, spd:1.04, bank:.4 }
  ],
  emp: [
    { name: 'The opening decree', rule: "Learn where he likes to hit it, before he starts changing the rules.", bank:.23 },
    { name: 'The royal decrees', rule: "Listen to what he says. Left might be right.", mean:1.08, bank:.32 },
    { name: 'Royal cavalry', rule: "That horse is quick. Hit it where he isn't.", err:.94, spd:1.03, bank:.36 }
  ],
  cln: [
    { name: 'The final final', rule: "He keeps changing it. Listen for what's next.", bank:.23 },
    { name: 'Colin changes his mind', rule: "New trick. Get used to it, then have a go at him.", mean:1.08, bank:.33 },
    { name: 'Absolutely final', rule: "Get in its way, then hit it where he isn't.", err:.93, spd:1.03, bank:.37 }
  ]
};
for (const foe of globalThis.FOES) foe.phases = ap2phases[foe.id];
// These are habits, never corrections to a ball that's already moving.
// A player can learn them by ear, then play against what the rival expects.
// The court still bounds travel, handles banks and announces actual effects.
function rivalShot(c,b,stroke){
  const {foeId:id,f,phaseStage:stage,p,q}=c;
  const fromCentre=Math.sign(p.x)||1;
  const prev=c.lastTarget;
  const cross=-fromCentre;
  const edge=(sign,near=.36,far=.82)=>sign*c.r(near,far);
  const favour=c.rand();
  const turn=(c.exchanges||0)+1;
  const opening=turn===1;
  const soft=c.level===0;
  let {target,bank,hush}=stroke;
  // Their recovery is audible in the same shoes as their ordinary chase.
  // Pick a defensive position before seeing where the next shot goes.
  const side=Math.sign(b.x)||cross;
  c.guardX=0;
  switch(id){
    case 'far':
      // A slow, clean first exchange. Later the Farmer plays down
      // the side Brenda has just left open.
      if(opening){
        const near=c.sheep.x>0?-1:1;
        target=edge(near,.43,.61);
        bank=false;
      }
      else if(favour<.53)target=edge(c.sheep.x>0?-1:1,.31,.76);
      c.guardX=c.sheep.x>0?-.37:.37;
      break;
    case 'mau':
      // Where the paddle is sliding to is an invitation to wrong-foot it.
      if(stage>0&&favour<.56)target=edge(Math.abs(p.v)>.45?-Math.sign(p.v):cross,.32,soft?.64:.76);
      break;
    case 'sla':
      // Set up the corner with a slow feed. Spend a coin down the line.
      c.guardX=side*(stroke.turbo?.56:.39);
      if(stroke.turbo){target=edge(Math.sign(q.x)||cross,.46,.84);bank=false;}
      else if(favour<.54)target=edge(cross,.33,.77);
      break;
    case 'don':
      // Leave a clear, straight test of the gearbox before adding banks.
      if(opening){bank=false;target=edge(cross,.33,.66);}
      if(favour<.64&&c.lastGear!==undefined)b.plan.gearUp=!c.lastGear;
      c.lastGear=b.plan.gearUp;
      c.guardX=side*(c.lastGear?.34:.13);
      break;
    case 'meg':
      // Gerald's legs shift his weight. Half his shots land on the side
      // of the opening he just covered. The gap itself has moved on.
      if(favour<.48)target=edge(c.gap.x>0?1:-1,.27,.65);
      break;
    case 'sis':
      // A plain shot, then the bell. No second hush without an audible
      // answer in between. The first quiet ball goes straight.
      hush=!c.lastHush&&(turn===2||!opening&&hush);
      if(hush&&(!c.heardHush||soft))bank=false;
      if(hush)c.heardHush=true;
      c.lastHush=hush;
      if(hush)c.guardX=q.x;
      break;
    case 'off':
      // Nine on the left prefers the low ball, Nine on the right the high.
      if(favour<.64)target=edge(b.id===1?1:-1,.26,.69);
      break;
    case 'dir':
      // A conservative real shot, with the assistants free to run wide.
      if(favour<.56)target=edge(cross,.22,.64);
      // Cover the line only after seeing it twice.
      if(c.lastLane===side)c.guardX=.41*side;
      c.lastLane=side;
      break;
    case 'mum':
      // She knows the corner you keep returning to. The advice remains
      // independent of whether the ball really goes back there.
      if(prev!==undefined&&favour<.40){target=prev;bank=false;}
      c.guardX=side*.44;
      break;
    case 'emp':
      // An arbitrary decree, the exact same placement. Only the listener's
      // response has to change. A mounted Emperor aims further out.
      if(f.flip&&prev!==undefined&&c.rally<=1){target=prev;bank=false;}
      else if(f.horse&&favour<.67)target=edge(cross,.48,.91);
      c.guardX=f.horse?side*.51:0;
      break;
    case 'cln':
      // Colin's learned from the player, too. Give a deliberate placement
      // straight back down its line. He can still be beaten to the corner.
      if(stroke.placed&&favour<.75){target=b.x*.80;bank=false;}
      else if(favour<.36)target=edge(cross,.36,.84);
      if(f.hush&&c.rally<=1){hush=true;bank=false;}
      if(stroke.placed)c.favouredSide=side;
      c.guardX=hush?q.x:(c.favouredSide||0)*.38;
      break;
  }
  c.exchanges=turn;
  return {target,bank,hush};
}

/* Gentle, Standard, Sharp */
globalThis.DIFF = [
  { T: 1.3, w: .32, err: 1.2, smashWin: .23 },
  { T: 1, w: .25, err: 1, smashWin: .18 },
  { T: .78, w: .21, err: .704, smashWin: .13 },
];
if (typeof module !== 'undefined') module.exports = { FOES: globalThis.FOES, DIFF: globalThis.DIFF, rivalShot };
