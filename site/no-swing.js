/* What the game says and shows while swinging is off (PONG_SWING in court.js).
   Spoken lines keep their recordings. A cut plays part of one, in seconds, so nothing
   had to be recorded again and every line is whole when the swing comes back. */
'use strict';
if(PONG_SWING)document.documentElement.dataset.swing='';
else{
  const cuts={
    t_quick:{spans:[[0,4.84]],words:'Slide towards the ball until it sparkles. It returns automatically.'},
    aim_ok:{from:'t15g',spans:[[1.46]],words:"That's aiming!"},
    d3:{spans:[[0,1.845],[3.30]],words:'Player one uses A, D, or the top half of the screen. Player two uses the arrow keys, or the bottom half.'},
    cal_two:{spans:[[0,4.80]],words:'Each player will hear low, high, and lined-up sounds in their own ear.'},
    cal_press:{from:'k_choose',spans:[[4.76,6.06]],words:'Then press left or right.'},
    z1:{spans:[[0,.84]],words:'trophies.'},
    phase_sla_2:{from:'phase_emp_2',spans:[[1.42]],words:'Open the opposite corner.'},
    phase_don_2:{spans:[[0,1.20]],words:'Find the landing.'},
    phase_meg_2:{from:'phase_meg_0',spans:[[0]],words:'Aim through the rattling gap.'},
    phase_sis_2:{spans:[[0,1.40]],words:'Settle on the landing.'},
    phase_cln_2:{from:'phase_cln_1',spans:[[1.24]],words:'Place your return.'}
  };
  if(!PONG_STEER)cuts.t14={spans:[[3.92]],words:"I've put a sheep on one side. Hit it to the other side. Mind the sheep."};
  PB.cuts=cuts;
  for(const [id,c] of Object.entries(cuts))PB.lines[id]=[PB.lines[c.from||id][0],c.words];
  const rules={
    sla:'Use your clean returns to find an open corner.',
    don:'Predict the landing and be there before the ball.',
    meg:'A clean placed return finds the gap.',
    sis:'Settle on the landing sound and stay there.',
    cln:'Place your return when the landing is stable.'
  };
  for(const f of FOES)if(rules[f.id])f.phases[2].rule=rules[f.id];
}
