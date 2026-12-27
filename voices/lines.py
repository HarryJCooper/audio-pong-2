"""Every spoken line. V: speaker -> (pitch in semitones, effect) added after recording; the voices themselves are in cast.py. L: id -> (speaker, text)."""
V={'men':(0, 'clean'),'coa':(0, 'clean'),'cli':(0, 'box'),'pam':(0, 'box'),'col':(0, 'clean'),'pad':(0, 'wood'),'nan':(0, 'clean'),'ann':(-2, 'hall'),'rad':(0, 'radio'),'far':(-1, 'clean'),'mau':(0, 'clean'),'sla':(0, 'clean'),'don':(0, 'clean'),'meg':(-3, 'bug'),'sis':(0, 'hall'),'n1':(0, 'mask'),'n2':(0, 'mask'),'dir':(0, 'clean'),'mum':(0, 'clean'),'emp':(0, 'hall'),'esc':(0, 'clean'),'gar':(0, 'clean'),'baz':(0, 'clean')}
L={}
def S(who,**k):
    for i,t in k.items(): L[i]=(who,t)
def D(who,p,**k): S(who,**{p+'_'+i:t for i,t in k.items()})

# ---------------------------------------------------------------- menu
S('men',
m_wel="Pitch Black. Audio Pong. Two. You are still the paddle.",
m_how="Left and right to browse. The middle button to choose.",
m_tour="The Dusklight Open. Eleven opponents. One paddle. No refunds.",
m_cont="Carry on with the Dusklight Open.",
m_school="Paddle School. Learn to be a paddle.",
m_end="Endless. Three lives, and it only gets worse.",
m_wall="The Wall. A wall. You hit it. It has feelings.",
m_ball="Be the ball. Fly down a corridor full of angry paddles.",
m_house="Silly rules. Pick an opponent, then ruin it.",
m_two="Two players, one pair of headphones. Take one ear each.",
m_shop="Nan's shop. Spend your biscuits.",
m_cab="Trophy cabinet.",
m_set="Settings.",
m_back="Back.",
m_lock="Locked. Win some matches first, sunshine.",
m_none="Nobody to play yet. Beat someone in the Open first.",
s_easy="Difficulty. Gentle. Like being hit by a cushion.",
s_norm="Difficulty. Standard. Like being hit by a chair.",
s_hard="Difficulty. Sharp. Like being hit by a cushion full of chairs.",
s_oldoff="Old rules, off. Lose, and you can try again.",
s_oldon="Old rules, on. Lose, and you go back to the very first opponent, like in twenty twenty.",
s_comon="Commentary, on.",s_comoff="Commentary, off. Clive has been told. He's taken it badly.",
s_gfx1="Graphics. Black.",s_gfx2="Graphics. Ultra black. You may hear your fans spin up.",s_gfx3="Graphics. Black, with ray tracing. There are no rays.",
s_mus1="Music, on.",s_mus0="Music, off.",
s_wipe="Start the Open again from the beginning. Trophies and biscuits are kept.",s_wiped="Done. You have beaten nobody. How does that feel?",
q_paus="Paused. Left to carry on. Right to quit to the menu.",
q_quit="Quitting. The paddle returns to its drawer.",
c_new="New best!",c_best="Your best is",c_score="You scored",
hp="Headphones on. This is a sound game. There is nothing to look at.",hl="This is left.",hr="This is right.",hq="If those were the wrong way round, turn your headphones round. Or your head. Not both.",
)
nums="zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
for i,n in enumerate(nums): L[f'n{i:02d}']=('men',n.capitalize()+'.')
for i,n in zip(range(20,100,10),"twenty thirty forty fifty sixty seventy eighty ninety".split()): L[f'n{i}']=('men',n.capitalize()+'.')
S('men',nh="hundred, and.",nhx="hundred.",bis="biscuits.")
# scores are said by Clive, yours first
W="Nil One Two Three Four Five".split()
for a in range(5):
    for b in range(5): L[f'sc{a}{b}']=('cli',(f"{W[a]} all." if a==b else f"{W[a]}, {W[b].lower()}.") if (a or b) else "Nil, nil.")

# ---------------------------------------------------------------- Paddle School
S('coa',
t1="You came back! I knew it. Last time I told you to breathe paddle. Sleep paddle. Be the paddle.",
t2="Well, you took it too far, and now you're a paddle. Legally. Medically. There's a form.",
t3="So. Let's see if you still work. Hold left to slide left. Hold right to slide right. Go on, have a slide about.",
t4="Lovely. Hear that squeak? That's you. We've stopped trying to fix it.",
t5="Now. The ball goes beep. Beeps on your left, slide left. Beeps on your right, slide right.",
t6="When it sparkles, like this, you're lined up. Stay there and the ball bounces off your face. You don't need to press anything.",
t7="Four in a row, then. Line up. Let it hit you. That's basically the job.",
t7b="The faster and higher the beeps, the closer it is.",
t8g="Yes! Right in the face!",t8g2="Beautiful. No survivors.",t8g3="That's it! Be furniture!",
t8b="Missed. It's all right, the beeps show you which side. Chase them until they sparkle.",
t8b2="Not quite. Slide towards the beeps.",
t9="Next. Swing! Press the middle button just as the ball reaches you, and you'll smash it.",
t10="Swing too early and you'll just hit it like a damp sock. Wait for the beeps to go frantic, then swing.",
t11="Three smashes, please. Take your time. Nobody's watching. Nobody can.",
t12g="Smash! Did you hear that? I felt that in my knees!",t12w="Too early. Damp sock. Wait a bit longer.",t12n="It bounced off you, but you didn't swing. Press the middle button as it arrives.",
t13="Now aiming. You can hear your opponent shuffling about at the far end. Hit it where they aren't.",
t14="Hold left or right as the ball hits you, and it goes that way. I've put a sheep on one side. Hit it to the other side. Mind the sheep.",
t15g="Clean past the wool! That's aiming!",t15b="You hit the sheep. She's fine. She's disappointed.",
t16="Last thing. Play well and you fill up with fury. When you hear this, press up, or the special button, and something stupid happens. Try it now.",
t17="That's a goose. The goose is on your side. The goose is on nobody's side. But it runs at them, not you.",
t18="You've passed. Here's your certificate. It's a biscuit. In you go. By the night, paddle.",
t0="Paddle School. Press the middle button to skip anything I say. Everyone else does.",
)
# coach between matches
S('coa',
k_lose1="Unlucky. You were brilliant right up until you weren't.",k_lose2="Shake it off. You're a paddle. You've got no bones to break.",k_lose3="In my day, one loss and you went back to the farm. Then somebody wrote in.",
k_old="Old rules. Back to the farm with you. You asked for this.",
k_ret="Left to go again. Right to visit Nan's shop. Middle to give up and go home.",
k_nxt="Left for the next match. Right for Nan's shop. Middle to stop here.",
k_choose="Insults! He who laughs first misses the ball. Listen to both comebacks. Then press left or right to say it.",
k_win1="Get in! Drink some varnish, you've earned it.",k_win2="That's my paddle! That's my beautiful plank!",k_win3="I'd shake your hand, but, you know. Handle.",
k_streak="Three smashes in a row! You're frightening me, and I like it!",
k_fury="Fury's full! Press special!",
)

# ---------------------------------------------------------------- commentary: two people who cannot see the match
S('cli',
ci1="Welcome to the Dusklight Open! I'm Clive.",ci3="We can't see a thing, Pam.",ci5="Thirty one years in broadcasting. Never seen a single ball.",
cp1="Oh, what a shot!",cp2="Magnificent! Was it us?",cp3="He's done it! Or she has. Or it was a door.",cp4="That's going in the highlights! Whatever it was!",cp5="I've dropped my sandwich!",cp6="Point to the plank!",cp7="Textbook! I've not read the textbook.",cp8="The crowd are on their feet! Or they're very tall!",
cq1="Oh dear. That sounded expensive.",cq2="Straight past! I assume!",cq3="Oof. The paddle was elsewhere, emotionally.",cq4="That's a miss, Pam. I'd know that silence anywhere.",cq5="Tragic. Pass the crisps.",cq6="The paddle has let itself down there.",
cr1="What a rally!",cr2="This is still going!",cr3="I need a wee, and I daren't move!",cr4="I've aged, Pam!",
cm1="Match point!",cm2="Match point against the paddle!",cd="Goodness me. A goose.",
)
S('pam',
ci2="And I'm Pam.",ci4="Nobody can, Clive. That's the whole thing about this place.",ci6="And yet here you are. Every day.",
pp1="Was it?",pp2="I heard a thud, and I was moved.",pp3="My cat could've got that. My cat's dead.",pp4="Lovely wrist action. For something with no wrists.",pp5="That's what I call carpentry.",pp6="I'd marry that paddle.",pp7="Somebody check on that ball.",pp8="Ten out of ten. Four for style.",
pq1="It's only a bit of wood, Clive. Be kind.",pq2="I've seen better defending from a colander.",pq3="Wrong side, love. The other wrong side.",pq4="And that's why you don't send a plank.",pq5="I'm not angry. I'm just loud.",pq6="It went that way. Tell the paddle it went that way.",
pr1="Make it stop!",pr2="Hit it! Hit it! No, the other one, hit it!",pr3="I've gone deaf in the good ear!",pr4="Is this legal?",
)
# ---------------------------------------------------------------- Colin the ball
S('col',
o1="Ow!",o2="Ow. Face.",o3="Again?",o4="Stop it!",o5="My back!",o6="Mind the ears!",o7="Oof!",o8="Not the wall!",o9="Whee! Ow.",o10="I've got a family!",o11="Bit harsh!",o12="Why?",
co1="Psst. Paddle. Down here. It's me. The ball.",co2="My name's Colin. You've hit me two hundred times and never asked.",co3="I'm not angry. I mean, I am. But I'm round, so it doesn't show.",
co4="Tell you what. You win this thing, you get me out. Deal? Bounce once for yes. Not on me!",
cs1="That last one tickled. The ones before it were assault.",
cs2="Do you know what I wanted to be, paddle? A balloon.",
cs3="I had a brother. Dave. He went over a fence. We don't talk about Dave.",
cs4="The nun apologised to me. After every shot. It didn't help.",
cs5="They frisked me, paddle. I'm a sphere. Where would I keep it?",
cs6="Something's wrong in that boardroom. I heard three of me in there. One of them was doing better than me.",
cs7="Listen. The Emperor's next. Whatever happens, I want you to know, I've really hated this.",
)
# ---------------------------------------------------------------- radio between matches
S('rad',
r1="Dusklight FM. The time is dark. The weather is dark. Traffic is bumping into itself.",
r2="Tonight on Dusklight FM, our cookery show, What Did I Just Eat.",
r3="Lost. One black cat. Last heard on the stairs. By me. Twice.",
r4="This hour is brought to you by Lambton Energy. Lambton. We know where you live. It was you who told us.",
r5="Speed dating at the Lantern House tonight. Bring someone you've already met. You won't know.",
r6="A correction. We said last night's sunset was beautiful. We have no evidence of this.",
r7="Mirrors. Half price. Every mirror must go. We don't know why we ordered them.",
r8="Sports news. The high jump was cancelled after everyone went under it.",
r9="Breaking news. The Emperor has never lost at pong. Anyone who remembers otherwise should report to the big door.",
r10="And finally, a man has been fined for painting. When asked what, he said, that's what I'd like to know.",
)
# ---------------------------------------------------------------- Nan's shop
S('nan',
sh1="Hello, my little plank! It's Nan. Come in, wipe your edge.",sh2="Back again? You'll have me out of stock. I've only got the five things.",
sh_how="Left and right to rummage. Middle to buy. Up to leave.",
sh_w="Wood filler. Makes you wider. We've all been there.",sh_g="Goose fat. Makes you faster. Don't tell the goose.",sh_s="A brick. For your smash. You just sort of hold it.",sh_e="Nan's ear trumpet. The sparkle starts sooner, so you know you're lined up.",
sh_f="Temper. Your fury fills up faster. It's just cold tea and the news.",
su_n="Special. Me! I'll stand behind you, and catch one if you miss it.",su_t="Special. Long Tuesday. Everything goes slow, except you.",su_b="Special. The trombone. Your next shot cannot be stopped. By anyone. By doctors.",su_g="Special. The goose. You've already got the goose. You can't get rid of the goose.",
sh_own="You've got that one, love.",sh_eq="Right you are. That's your special now.",sh_max="You've had all of that. Any more and you'd be a door.",sh_no="You can't afford that, sweetheart. Go and hit something.",sh_yes="Lovely. No refunds. No receipts. No witnesses.",sh_yes2="There you go. Rub it in well.",
sh_cost="That's",sh_have="You've got",sh_bye="Mind how you go. Mind the step. Oh. Everyone finds the step.",
su_sv="Got it! Off you pop, dear.",
)
S('ann',a_tb="Trombone!",a_tu="Long Tuesday!",a_nan="Substitution! Nan!",a_gs="Goose!",a_wide="Extra plank!",a_two="Two balls!",a_slow="Ball of cheese!",a_bis="Biscuits!",a_egg="Free egg!",
a_vs="Tonight!",a_win="The winner! The plank!",a_lose="The plank has fallen!")

# ---------------------------------------------------------------- opponents
# in: arena  hi: hello  ins: insult  cg/cb: your good and bad comeback  rg/rb: what they say to each
# p: they score  l: they lose a point  win/lose: the match  g: their trick  h: coach explains it
S('ann',far_in="The Barn! Against. The Farmer!",mau_in="The Cosy Bean Café! Against. Maureen!",sla_in="The Arcade! Against. Slater!",don_in="The Garage! Against. Donnie, the mechanic!",meg_in="The Sewer! Against. Oh, that's a lot of legs. Gerald!",
sis_in="The Lantern House! Against. Sister Perpetua!",off_in="The Checkpoint! Against. Security Force Nine! Both of him!",dir_in="Lambton Energy, floor minus forty! Against. The Director!",mum_in="Your Old Bedroom! Against. Your Mother!",emp_in="The Throne Room! Against. His Endless Darkness, his Royal Dimness. The Emperor!",cln_in="The Final Final! Against. The ball?")
D('far','far',hi="Oh, it's you again. The plank. You beat me in twenty twenty, and I lost the tractor.",ins="I've got fence posts with more personality than you.",
rg="That's. That's my whole life you just described.",rb="I like bread.",p1="That's going in the parish newsletter!",p2="Ha! Milked it!",p3="Moo, as they say. To you!",l1="Oh, turnips!",l2="Brenda, you were in my way!",l3="I blame the soil.",
win="The Farmer wins! Brenda, we're buying back the tractor!",lose="Beaten by a plank. Again. Take the sheep. Take them all. Please.",g1="Brenda's loose!",g2="Mind my sheep!",h="He's let his sheep wander about in the middle. Hit one and the ball bounces off somewhere daft. Listen for the baa.")
S('pad',far_cg="At least your fence posts stay when you talk to them.",far_cb="I like bread.")
D('mau','mau',hi="Sit down, love. Oh, you can't. Well, stand there, then. I've buttered the floor.",ins="I've scraped better things than you off the grill.",
rg="Ooh! You've a tongue like a cheese grater! I love it!",rb="It is, love. It's Wednesday every day. That's what's wrong with me.",p1="Two sugars, and a slap!",p2="Order up!",p3="That'll be four fifty!",l1="Oh, crumpets!",l2="My good elbow!",l3="Who put that there?",
win="That's you done, love. Do you want a bag for your dignity?",lose="Well! I'll be telling Sandra about this. Have a scone. It's from March.",g1="Fresh butter!",g2="Whoops! Mind the butter!",h="The floor's covered in butter. When you let go, you keep on sliding. Little taps, and stop early.")
S('pad',mau_cg="And you still served them to table six.",mau_cb="Is it Wednesday?")
D('sla','sla',hi="Welcome to my place, plank! House rules. I made them. I'm not telling you them.",ins="You're so flat, I nearly put a drink on you.",
rg="Oh, that's cold. That's cold! Who told you about the machine?",rb="What? No. What? Security!",p1="High score, baby!",p2="Insert coin to cry!",p3="Get wrecked, get varnished, get out!",l1="Lag! That was lag!",l2="The machine's broken! I broke it! But still!",l3="Best of nine!",
win="Game over, plank! Put your initials in the bin!",lose="Fine! Fine. You win a keyring. The big prizes are glued down.",g1="Turbo!",g2="Insert coin!",h="When you hear a coin drop, he's bought himself a turbo. The next ball comes at double speed. Get lined up early.")
S('pad',sla_cg="Your high score is still set by the cleaner.",sla_cb="I would like a drink.")
D('don','don',hi="All right, mate? What's the trouble? Oh dear. Oh dear, oh dear. Who made you, cowboys?",ins="I could fix you, but I'd have to order the parts, and the parts would be another paddle.",
rg="Four weeks! It's always four weeks! How did you know?",rb="Honk, he says. That's your problem, that is. It's meant to go beep.",p1="That'll cost you!",p2="There's your problem!",p3="Sucks through teeth. Nasty, that.",l1="That's your big end gone!",l2="I'll have to order that in.",l3="It was like that when I got here!",
win="All done. That's nine hundred, plus parts. The part was you.",lose="Fair play. I'll do you a free service. Bend over. Oh, you can't.",g1="Changing up!",g2="Changing down!",h="He's put a gearbox in the ball. It changes speed halfway down. Clunk going up is faster. Clunk going down is slower. Listen to the beeps, not your heart.")
S('pad',don_cg="You told the last one four weeks. That was a sandwich.",don_cb="Honk honk.")
D('meg','meg',hi="Good evening. Do forgive the smell. It's me. I'm Gerald. I've brought forty paddles. I hope that isn't rude.",ins="I don't wish to be unkind, but you have, and I counted twice, no legs.",
rg="Oh my word. The shoes. Nobody has ever understood about the shoes.",rb="I am. I'm mostly leg. Thank you for noticing.",p1="Terribly sorry!",p2="Oh, that was me! And me! And me!",p3="I do apologise, I've an awful lot of hands.",l1="Well struck, sir!",l2="Ow. Ow. Ow. Ow. Ow.",l3="I say! Right in the gap!",
win="What a lovely game. I'm so sorry I won. I've written you a card.",lose="Bravo! Forty handshakes. This will take a moment.",g1="Do excuse my gap.",g2="Mind the gap!",h="He covers nearly the whole end. But there's a gap in his legs, and it rattles. Listen for the rattle, and hit it there.")
S('pad',meg_cg="You must spend a fortune on shoes.",meg_cb="You are quite long.")
D('sis','sis',hi="Welcome, child of timber! We shall play in reverence. And then I shall destroy you.",ins="The light knows everything. And it says you're chipboard.",
rg="Three! It was three custard creams! How could you know?",rb="Amen. No. Wait.",p1="Hallelujah! In your face!",p2="Bless you! And good riddance!",p3="The Lord giveth, and I smacketh!",l1="Oh, bells!",l2="Forgive me! I nearly said bum!",l3="The light was in my eyes!",
win="Go in peace. Or pieces. I'm not fussy.",lose="Well played, my child. I'm going to go and kick a candle.",g1="Silence!",g2="Hush!",h="When the bell goes, everyone has to be quiet. Even the ball. It comes back at the last second. So remember where it was going.")
S('pad',sis_cg="Does it know who ate the communion biscuits?",sis_cb="Amen to that.")
S('n1',off_hi="Halt! I'm officer Nine.",off_ins="We've got a warrant for your arrest. It just says, plank.",off_rg="He has! He borrowed my truncheon in March!",off_rb="He's got a point, Nine.",off_p1="Resisting a rest!",off_p3="You're nicked! And splintered!",off_l2="Requesting backup!",off_win="You have the right to remain wooden.",off_g1="Stop right there, ball! Papers, please.",off_g3="Move along.")
S('n2',off_hi2="And I'm also officer Nine. It was cheaper.",off_rg2="I was going to give it back, Nine!",off_p2="Move along! Move along, into the bin!",off_l1="Oi! That's assault with a flat thing!",off_l3="Nine! That one was yours, Nine!",off_lose="We surrender. Which one of us gets to say it? Me? Oh, lovely. We surrender.",off_g2="Random ball inspection!")
S('coa',off_h="There's two of them, so there's two balls. One beeps high and one beeps low. Deal with whichever's nearest. And if they stop the ball for a search, wait for it.")
S('pad',off_cg="One of you is wearing the other one's trousers.",off_cb="I am a plank, officer.")
D('dir','dir',hi="Sit. Or lean. I've read your file. It's a receipt.",ins="We've run the numbers. You're not a paddle. You're an underperforming shelf.",
rg="Who told you about the ping pong table? That was confidential.",rb="Interesting. We're letting that comment go.",p1="Let's circle back to that.",p2="Per my last email.",p3="You've been restructured.",l1="That was a learning.",l2="I'll be taking that offline.",l3="Let's not minute that.",
win="We'll keep you on file. The file is a fire.",lose="Congratulations. You've been promoted to a problem.",g1="Deploy the consultants.",g2="More balls. Fewer results.",h="He's got fake balls. Consultants. They sound hollow, and they never sparkle. Only the real one can hurt you. Ignore the rest, like any consultant.")
S('pad',dir_cg="You put a ping pong table in the lobby instead of paying people.",dir_cb="I would like to speak to a manager.")
D('mum','mum',hi="Hello, darling. You've lost weight. And arms.",ins="I'm not disappointed, sweetheart. I always wanted a table.",
rg="Oh. You did keep the drawing. Now I've got something in my eye.",rb="Of course I'm proud, dear. I told everyone you'd died.",p1="That's for not ringing.",p2="Mummy's still got it.",p3="Wrap up warm, loser.",l1="Oh, well done, darling. Your cousin's faster.",l2="Lovely. Who's going to clean that up?",l3="I let you have that.",
win="Never mind. There's soup. There's always soup.",lose="My little plank. All grown up. Ring your grandmother. She runs a shop.",g1="It's on your left, darling.",g2="It's on your right, darling.",g3="Go left, sweetheart.",g4="Go right, sweetheart.",g5="Mother knows best!",h="Your mother's going to help. She'll tell you which way to go. Now, I'm not saying she lies. But trust the beeps.")
S('pad',mum_cg="I kept the drawing you did of me. I'm a rectangle. You knew.",mum_cb="Are you proud of me?")
D('emp','emp',hi="So. The plank returns. I have never lost at pong. I had it written down.",hi2="Beat me, and I shall sign your form, and you'll be a person again. Lose, and I shall have you made into a very small door.",ins="I have eaten soup with more backbone than you.",
rg="How dare you! The crown is not from a cracker! It's from a very good cracker!",rb="Yes. You will. Everyone stops for a wee. There are four hundred stairs.",p1="Bow! You can't! Ha!",p2="Royal flush!",p3="Put it on a stamp!",l1="That never happened! Write that down!",l2="Impossible!",l3="Off with its head! It hasn't got a head!",
win="I win! As I always have! Fetch the hinges!",g1="Trumpets!",g2="By royal decree! Left is now right!",g3="Bring me my horse!",g4="I un-decree it! Left is left again!",h="It's the Emperor. First to five. He's got rules, a horse, and no shame. If he decrees that left is right, then left is right. Until he changes his mind.",
lose="No. No! I have never lost! I've never lost, so this. This can't be. Oh. Oh, bother.",
lose2="Very well. I'll sign. But there's one more match on the card. Somebody else signed up. I thought it was a joke.")
S('pad',emp_cg="Your crown fell out of a cracker.",emp_cb="I need a wee first.")
# the final final
D('col','cln',hi="Hello, paddle. It's me. Colin. I got arms. A man in the market does them.",hi2="Two hundred and eleven times you've hit me in the face. My turn.",ins="I trusted you! You were the closest thing I had to a wall!",
rg="You remembered my name? Nobody's ever. Oh, that's not fair. That's not fair, I'm welling up.",rb="Is that a ball joke? Is that a ball joke, today?",p1="That's for Dave!",p2="How do you like it?",p3="I'm good at this! I've studied!",l1="I know that feeling!",l2="That's what you sound like! Thud! That's you!",l3="Fair. Fair shot.",
win="I won? I won! Again! Again! I want to do it again!",lose="All right. All right! You've still got it. I'm knackered. I'm so round.",
q1="Hang on. If I'm playing you, who's the ball?",q3="Oh, this is the best day of my life. Serve!",g1="I learned this one from the farmer!",g2="I learned this one from the arcade!",g3="I learned this one from the nun!",g4="I learned this one from the garage!")
S('pad',cln_cg="Your name is Colin, and you wanted to be a balloon.",cln_cb="You look well rounded.")
S('emp',cln_q2="Why is everybody looking at me? What are you doing? Put me down! I am the Emperor! I am the.")
S('coa',cln_h="I have never seen this before. Colin's got a paddle, and the Emperor is the ball. Just go where the screaming is. First to five!")
S('esc',e1="Aargh!",e2="Unhand me!",e3="I am the state!",e4="Not the royal nose!",e5="Treason!",e6="You'll hang! Ow!",e7="I'm going to be sick!",e8="Guards! Ow! Guards!",e9="My crown!",e10="Is this what it's like?",e11="I'm sorry! I'm sorry!",e12="Again? Again?")
# endings
S('emp',f1="I've been hit four hundred times. I have seen things. I haven't, but I've felt them. I'll sign. I'll sign everything.")
S('col',f2="You did it, paddle. You can be a person again. Arms. Legs. Taxes. Or. You could stay. With me. We'd be a double act.",f3="What's it going to be?",
fp1="Oh. Look at you. Well, nobody can. But you've got elbows and everything.",fp2="Send me a postcard. In large print. I'm a ball.",
fw1="You're staying? For me?",fw2="Right. You're the paddle. I'm the ball. But this time, we take turns.",fx="Ow. No, no. That one was lovely.")
S('men',f4="Left, to become a person. Right, to stay a paddle.")
S('coa',fp3="So that's that. You'd breathed paddle. You'd slept paddle. And you put it all down, and went home. You kept bumping into things, mind. Old habits.",fw3="They say if you stand outside the arcade in District Five at night, you can still hear them. Beep. Beep. Thud. Ow. Two idiots. Having the time of their lives.")
S('pam',fz1="Well, Clive. What did you think?")
S('cli',fz2="I didn't see a thing, Pam. Greatest day of my life.")
S('men',fz3="Pitch Black. Audio Pong. Two. Thank you for playing. Please return your paddle to an upright position.")
# opening
S('ann',i1="The Dusklight Open!")
S('coa',i2="Right. You're a plank, and that's my fault. The only person who can turn you back is the Emperor. He signs the forms.",i3="And he only sees champions. So you've got to win the Open. Eleven opponents, first to three. Try not to get splinters. In anyone.")

# ---------------------------------------------------------------- the wall
S('gar',w1="Hello. I'm a wall. I'm Gary. There's fifteen of us in here, and we all live here.",w2="So, no hitting us, please. Oh, you're going to hit us. Righto.",
wo1="That's my kitchen!",wo2="Ow!",wo3="I was load bearing!",wo4="Tell my wife!",wo5="That was Keith!",wo6="Not the grouting!",wo7="Rude!",wo8="I only just moved in!",
w_clr="You've demolished us. Hang on. Lads! Again! From the top!",w_drop="You dropped it. The wall wins. Put that on my tombstone. I'm already stone. Handy.",w_end="And that's the end of that. We'll have the builders in by Christmas.",
w3="Every brick you hit has its own note. Low notes are on the left. High notes are on the right.",w4="Press up, and whoever's left will shout out where they are.",wl1="Here!",wl2="Me!",wl3="Oi!",wl4="Hello!",wl5="Over here!")
# ---------------------------------------------------------------- be the ball
S('col',b1="Right. Role reversal. You're the ball. I'm driving. I mean, I'm screaming.",b2="We're in the air vent. It's full of paddles. You'll hear them humming. Whatever side they're on, go to the other side.",b3="If it's humming in the middle, go to either side. Just, don't be where it is!",
bg1="Missed us!",bg2="Ha!",bg3="Through the gap!",bg4="I can feel the wind in my dimples!",bh1="Ow! See? See what it's like?",bh2="Right in the Colin!",bh3="The other way! The other way!",
b_fast="They're getting faster! Why are they getting faster?",b_end="We're out! I can smell chips! We did it! I'd hug you, but I've no arms. Yet.",b_dead="That's us. Flat as a pancake. You've got to feel for a ball.",bq="Three bumps and we're done, all right?")
# ---------------------------------------------------------------- endless
S('ann',x1="Endless! Three lives! No dignity!",x_far="Barn!",x_mau="Butter!",x_sla="Turbo!",x_don="Gearbox!",x_sis="Hush!",x_dir="Consultants!",x_two="Two balls!",x_tiny="Tiny plank!",x_mad="Drunk ball!",x_none="Back to normal!",x_life="Life lost!",x_last="Last life!",x_over="It's over!")
S('baz',x_hi="All right, I'm Baz. I'm the bloke they hire for the endless one. I don't get breaks. I don't get tired. I don't get paid.",x_b1="I could do this all day. I have to.",x_b2="Still here.",x_b3="My wife thinks I'm dead.",x_b4="What year is it?")
# ---------------------------------------------------------------- silly rules
S('men',h1="Silly rules. Who do you want to play?",h2="Now ruin it. Left and right to browse. Middle to switch a rule on or off. Up to start.",
h_goose="Everybody gets a goose.",h_two="Two balls.",h_tiny="Tiny paddles.",h_fast="Double speed.",h_drunk="The ball has been drinking.",h_hush="The ball goes quiet halfway.",h_flip="Left is right.",h_butter="Butter everywhere.",h_sheep="Sheep.",h_col="Colin will not stop talking.",
h_on="On.",h_off="Off.",
n_far="The Farmer.",n_mau="Maureen, from the café.",n_sla="Slater.",n_don="Donnie.",n_meg="Gerald the megapede.",n_sis="Sister Perpetua.",n_off="Officers Nine and Nine.",n_dir="The Director.",n_mum="Your mother.",n_emp="The Emperor.",n_cln="Colin.")
# ---------------------------------------------------------------- two players
S('men',d1="Two players. One of you takes the left ear. One of you takes the right ear. Try not to fall in love.",
d2="Left ear, you're player one. Your beeps are only in your ear. Low beeps mean go left. High beeps mean go right. A sparkle means you're lined up.",
d3="Player one uses A, D and W to swing, or the top half of the screen. Player two uses the arrow keys, or the bottom half.",
d4="First to five. Serve!",d_l="Point to the left ear!",d_r="Point to the right ear!",d_wl="The left ear wins! Right ear, buy the chips.",d_wr="The right ear wins! Left ear, think about what you've done.")
# ---------------------------------------------------------------- trophies
S('men',z0="You have",z1="trophies, out of sixteen.",z_n="No trophies. The cabinet contains a spider. The spider is winning.",z_got="Trophy!")
TR=dict(school="Certified Plank. Finish Paddle School.",first="Tractor Repossession. Beat the Farmer.",veg="Vegetarian. Beat the Farmer without touching a sheep.",clean="Clean Sheet. Win a match without losing a point.",wit="Silver Tongue. Win five insult rounds.",smash="Brick House. Fifty smashes.",
rally="Get A Room. A twenty hit rally.",goose="Goose Whisperer. Release ten geese.",mum="Rang Your Mother. Beat your mother.",emp="Regime Change. Beat the Emperor.",person="Real Boy. Become a person.",plank="Plank For Life. Stay a paddle.",
wall="Planning Permission. Clear the wall.",vent="Dimples In The Wind. Escape the vent.",endless="No Life. Forty hits in endless.",old="Letters To The Editor. Win a match with old rules on.")
for k,t in TR.items(): L['z_'+k]=('men',t)
if __name__=='__main__': print(len(L),sum(len(t[1]) for t in L.values()),'chars ~',round(sum(len(t[1]) for t in L.values())/15/60,1),'min')
