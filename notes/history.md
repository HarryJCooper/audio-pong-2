# How this version came about

**First version, 26 December 2026.** Written from scratch as a web game after researching the original: every mode except online play, 727 sounds, computer voices. The voices were then redone with the model used for Pitch Black episode 2, three takes of 595 lines.

**Review and improvement, 26 December.** A second pass played it, measured it, and changed five things:

1. A guide that predicts where the ball will really land, not a straight line.
2. A protected channel for the ball, so speech, music and crowd get out of its way.
3. A choice of 3D sound, separate volume controls, and a left and right check.
4. A shorter opening where you hit a ball almost at once.
5. Three learnable stages for every opponent.

The same pass traced every sound to its source and replaced 24 whose source could not be proved. See [../rights/ORIGINAL_BUILD_AUDIT.md](../rights/ORIGINAL_BUILD_AUDIT.md) for what was found. What was done about it:

- 17 arena and hoof sounds from the Moodist library were replaced with new mixes of documented CC0 recordings.
- Five crowd sounds made with stock voices were replaced with designed voices and CC0 applause.
- Two effects cut from the Emperor's voice were remade from his current voice.
- Colin's lost line was restored, after a beep with the same name had hidden it.
- Everything else was kept: the 13 tunes, the original effects and all the voices.

**Online matches, 26 December.** Built on the improved version and put online the same day. Single-player rules were checked to be unchanged.

**iPhone app, 26 December.** The same game in a native wrapper, with fixes for interruptions and unplugged headphones.

**Version 2.1.0, 27 December.** A long round of improvements made separately, starting from 2.0.0, then checked and brought together here with online matches:

- Real footsteps, new racket sounds, a goose with six calls, and more than 40 small sounds that make each of the eleven arenas a room.
- Dusklight FM: win a match in the Open and hear your deciding shot again, in its own arena.
- The school teaches aiming, an early practice ball can be repeated, and the title page has six sounds to try.
- Pausing holds the game exactly where it was, and it comes back quickly after a call. The app's own fixes moved into the game.
- While paused or in the background, no voice is sent or played in an online match, and a muted microphone stays muted.
- Saved progress can be moved to another browser.
- Colin adapts to how you play and remembers long rallies. After losing in the Open you can practise the shot that beat you. Two-player cues are balanced between the ears.
- A new page layout, text for the important sounds, and a much smaller first download.

**Version 2.2.0, 28 December.** The swing is off for now, so the basic game is getting in the way of the ball, as in classic pong. This applies to every mode, online and two-player matches included.

- No swing button, no heartbeat and no sharp "now" sparkle. The guide still clicks and sparkles until just before the ball arrives, and Left and Right are bigger.
- Paddle School teaches a return and then aiming. Lines that mentioned swinging are played in part, or replaced by another recording, so nothing was recorded again.
- Nan's brick and the fifty-smashes trophy are hidden. Anything already bought or won is kept in the save.
- Opponents were not changed. In simulated matches they are about as hard as before. Online, the ball now keeps getting faster in a long rally, because there are no smashes to end one.
- Keyboard focus stays on the game itself during play, so it is not lost when the middle button goes.

**Version 2.3.0, 28 December.** Playable by touch without looking. Before this, about half the phone screen did nothing during play, a thumb could not slide from Left to Right, the title was silent, and a screen reader press could not hold a button.

- **In a match**, hold anywhere on the left half of the screen to slide left, or anywhere on the right half to slide right. A thumb that crosses the middle changes direction at once, and one that stays down keeps working from serve to serve. Flick up for the special, flick down for the score. Two fingers tapped together pause, and again to carry on.
- **In every menu**, flick left or right to browse, double tap to choose, flick up to go back, flick down to hear it again. Recorded lines that mention the middle button still make sense: it is the double tap.
- **The title, settings, pause and online pages speak**, from the first touch on the web and from opening in the app. Arrow keys read them too.
- **Each gesture is explained aloud once**, with the game held still. Pause has "What do I do here?", and the settings can explain everything again, turn the speech off, or go back to on-screen buttons.
- **Two players**: each has the half of the phone nearest to them. Two fingers pause only if one player used both.
- **A soft knock** marks the middle of the court as you cross it. It is made in code, not a recording.
- **VoiceOver and switches**: in play, pressing Left or Right starts the slide and pressing it again stops it. In the iPhone app, touches go straight to the game during play even with VoiceOver on. Safari does not allow that, and the page says so.

**Version 2.4.0, 28 December.** You aim with the part of the paddle the ball hits, as in classic pong. Before, you held a direction as it landed.

- The middle sends the ball straight back, and nearer an edge sends it further to that side. The same contact always gives the same angle. This applies to every mode, online and two-player matches included.
- The sparkle that says you are lined up now sits where the ball will meet you, from your left edge to your right, a little lower on the left and higher on the right. The hit comes from the same place, and is brighter nearer an edge. In two-player matches, where each player has one ear, the sparkle's pitch says it.
- In The Wall, halfway to an edge aims one column over and the edge aims two.
- Two coach lines were recorded again to explain it, `t_place` and `t_spin`, and the sheep lesson plays the part of its line that is still true.
- Opponents were not changed. In simulated matches they are about as hard as before.

The files in `rights/` other than `check_release.py`, and `tests/evidence/`, are records of that work. The build scripts among them expect folders from the computer they ran on, and some names in them refer to files that were not kept. `rights/audit-evidence/lines.json` lists the exact words and voice description used for each original line.

**Version 2.6.0, 28 December.** Streamer mode, so that people watching can see what the player is hearing. It is off until you switch it on, on the title page or the pause menu. A first version of it, 2.5.0, drew the game as a cartoon. It was replaced before it was released.

- Nothing is drawn. Every sound puts light where it happens, as strong as it is loud at that instant. The ball is a moving light, both paddles are low glows, the crowd comes in from the sides, and the walls are where the light stops.
- When the ball goes silent, it goes dark.
- Every opponent has their own colour of air, and one quiet line of text says what the current trick does.
- "Close your eyes for the best experience" stays on screen the whole time.
- Nothing about play, sound or the controls changed.

**Version 2.7.0, 28 December.** Every arena is now its own place, pushed past real life. Before this each had an echo setting, but in seven of the eleven arenas the echo of your own hit was about 40 dB under it, which nobody would hear.

- Each arena is worked out from its size and materials, and everything in it is heard through it. A timber barn open on to a valley. A tiny tiled café whose cups rattle. An arcade full of twanging springs. A steel garage that goes brrr. A sewer pipe that sends each hit back as a falling whistle. A cathedral that rings for eight seconds. A road between two blast walls, with separate slaps of echo. A boardroom with no echo at all. A small bedroom, with the crowd behind the door. A marble throne room where every hit comes back and a staircase chirps. The inside of a giant rubber ball, where sound circles your head.
- Some change how a match feels. The cathedral rings louder as a rally goes on. When you win a point in the bedroom, somebody opens the door. Colin's arena turns into the farm, the arcade, the cathedral or the garage as he borrows each trick.
- The ball itself stays dry and in the same place, and the echo falls back as it lands. Settings have a Room echo volume.
- Play starts sooner. The first serve of the Open comes after about 23 seconds instead of a minute: insults wait for the first point, and the story for the second. Colin's deal and the wall's introduction are split up too.
- An opponent's voice stays nearer the middle between points.

**Version 2.7.1, 28 December.** The voices are clearer over the arenas, and the arenas are further apart in size.

- In 2.7.0 a tenth of the talk was hard to make out, most often the first line on arrival, because the arena and the crowd started just before it. Now the arena starts, the crowd cheers and settles, and then the opponent speaks. While anybody talks, the background, the crowd's echo and the echo of the last point all drop under the words, and the cathedral, throne room and road answer voices less than they answer the ball.
- In recorded first meetings with all eleven opponents, stretches of talk that were hard to hear went from 13 of 128 to 7 of 140. Two of those seven are rally sounds that the measurement took for talking.
- The lengths of the echoes were bunched together. Now they run from nothing in the boardroom, through about half a second in the bedroom and the arcade, just under one in Colin's ball, one in the café, and two in the garage, the barn and the sewer, to four in the throne room and nearly eight in the cathedral. The arcade had rung for two and a half, because of its springs.
- The Farmer's voice sat well to the left. Every opponent is now within about 1.5 dB of the middle.

**Version 2.8.0, 28 December.** The game reads itself out in its own voice.

- From Play onwards, the match announcer reads the touch controls, the choices and the pause page. The phone's voice only says what has no recording. All 51 lines are recorded and even in loudness. A transcriber checked them, and nobody has listened to them yet.
- In the iPhone app, VoiceOver hands every touch to the game from Play onwards, so it doesn't talk over a match.
- The game never waits in silence. If a voice doesn't start within about two seconds, play goes on.

**Version 2.9.0, 28 December.** The echoes die away like real rooms.

- Harry heard too much high in the heavy echoes of another of our games, and a sound check found the same here. The throne room rang for nearly four seconds at 8 kHz, and air alone stops that at about 1.7. Every arena's highs now die first, as in 37 recordings of real rooms. The cathedral still rings for eight seconds in the middle, the throne room for four.
- The garage's brrr between its walls was strong enough on a single hit to sound like a fault, so it is far gentler. So is the circling in Colin's rubber ball. The café's cups are duller, and the sewer's whistle loses its top on the way.
- `tests/spaces.js` now fails if any arena rings at 8 kHz for longer than air allows.
- On the iPhone, the sound starts again by itself when iOS stops the game's audio clock.
- Checked on a recording of a full match: no arena's echo is brighter than a real room's, none flutters, and 7 of 191 stretches of speech are hard to hear, from 19 of 224. Nobody has listened to it yet.

**Version 2.10.0, 29 December, never installed anywhere.** The game moves into the shared acoustic engine.

- Harry: "The ball should be part of the simulation." The ball, its bounces and hits, feet, voices and a friend's microphone are now sources in the engine our other games use (version 2.9), so each new version of it can improve this game too. The arenas keep their odd features.
- A ball that is only true to life was hard to place, because echo comes back from every side. So inside the engine the far ear gets less of it, it grows a little more as it comes, and it keeps about a third of its own echo. Hits and bounces keep all of theirs.
- You now walk from wall to wall as you cross the court, and the echo of the nearer wall comes sooner.
- The Farmer's barn has wind in its boards, because a check found it the easiest to confuse with your mother's bedroom, and the bedroom has a stronger echo of its own.
- Each arena's background comes from places in the room, such as the kettle on the counter and the fire in the throne room, and stays put while you walk. Crowds are behind you, except at your mother's, where they are at the door.
- The sound of 2.9.0 is still there underneath. It takes over by itself if the engine can't run, and `?oldsound` in the address asks for it.
- Every echo has 3 dB less at the top, and the café's less still, because Harry found the echoes too bright.
- Played by bots against all eleven, twice online with voices, a pause and a dropped line: no errors, and 8 of 128 stretches of speech hard to hear. On test rallies the ball leans at least as far to each side as in 2.9.0 in every arena. Nobody has listened to it yet, and it has not been tried on an iPhone.

**Version 2.10.1, 29 December.** Engine 2.11, and lanes that are easier to tell apart.

- Walls throw back slightly different echoes along their length, as real ones do, and big arenas keep the treble of a real room their size. The ball still leans at least as far to each side as in 2.9.0 in every arena.
- Voices in the cathedral set off less of its echo, so the first line on arrival is easier to follow.
- The rubber ball rings a little longer, because the new engine brought it close to the café. They are still the two arenas easiest to confuse by echo alone.
- The sound check found the last step out to the far left and right narrower than in 2.9.0 in some arenas. Now the lean is saved mostly for that step, and the ball has less echo the further it is to one side. On test rallies every step between five lanes is wider than in 2.9.0, in all eleven arenas, the squash court and the underpass.
- During a rally the background falls by 6 dB rather than 13 in Slater's, the squash court, the Lantern House, Lambton Energy and the throne room, which had become hard to recognise in the middle of a match (`dip` in `spaces.js`).
- With the browser's processor held to about a sixth, the engine first gives up its second echoes and then hands over to the older sound, about eight seconds in, and the match goes on. With about a quarter it stays in the engine with fewer echoes (`tests/slow-phone.cjs`).
- An independent check told the exact lane 98 to 100% of the time, but recognised places 70% of the time, against 75% for the sound of 2.9.0. Your mother's bedroom, the sewer and the cathedral are the hardest.

**Version 2.11.0, 29 December.** Places you can tell by ear alone.

- Four places were hard to recognise with nobody speaking, so each has a steady sound of its own, worked out in `arena.js` and placed in the room: a turning fan in your mother's bedroom, running water in the sewer, an organ note held down in the Lantern House, and the pump that keeps the rubber ball up.
- More of the Lantern House rings when the ball is hit, and the background stays louder during rallies in the bedroom, the sewer and the rubber ball.
- The crowd falls further away, with a short gap, before the opponent's last line.
- Engine 2.12.
- The music drops further while anybody speaks.

**Version 2.12.0, 29 December.** Engine 2.13, and places that are easier to tell apart.

- The Lantern House keeps more of its background and its organ note during a rally, where it was taken for the Director's silent boardroom.
- An independent check recognised places 82% of the time over a match (74% in 2.11.0) and 95% in rallies (91%).

**Version 2.13.0, 29 December.** Engine 2.16, a real person's head, and words with more room round them.

- The engine now uses the measured head of a real person instead of a dummy. In a model of 136 people it mixes up front and behind less often. The old head is still in the headphone profile menu, as Measured Neumann KU100, and anyone who had chosen a profile keeps it.
- Officers Nine and Nine's road is one of the engine's streets, and its two blast walls answer.
- Voices ring less in the throne room and in the rubber ball.
- The jingle comes just before an insult instead of over it, and a new rule waits for its stamp and the crowd to finish. The crowd's laugh stops before the next rule.
- An independent check found left and right as clear as before in all 15 places, and recognised places 78% of the time over a match (82% in 2.12.0) and 95% in rallies.

**Version 2.14.0, 29 December.** Engine 2.18.1, and rain.

- Light rain falls on Officers Nine and Nine's road. It patters on the tarmac and drums on the roof of their car, off to your right.
- The crowd gasps at a good comeback before the reply to it, not over it.
- An independent check told the lanes apart 98 to 100% of the time in all 15 places, and recognised places 77% of the time over a match and 94% in rallies. 7 of 219 stretches of speech were close to the background, three of them on the police road.

**Version 2.15.0, 29 December.** Find your ears, a coach who talks like one, and engine 2.26.1.

- The rain is about 2 dB quieter, so that the officers stand clear of it.
- Officers Nine and Nine speak about 1.6 dB louder. Their voices were always meant to be raised a little, but the setting had the wrong name and never reached them.
- The coach's 33 stage tips and the two lines about the guide sounds are new. The old ones read like a manual ("Attend to the nearer landing"), and some asked for a swing. Now he says what a coach would ("Two balls. Get the nearest one first"). The recordings are four takes each from the full Qwen voice model, picked by a speech recogniser and by likeness to his older lines. Nobody has listened to them yet.
- Three rooms have more of their own sound: drips that ring down the sewer, a louder fan in the bedroom, and a strip light buzzing in the Director's boardroom, where nothing else ever makes a noise.
- Three sounds are now real recordings, all CC0: Slater's coin, the bunch of keys, and the door you shoulder open at the end. They are as loud as the ones they replace, and listed in `rights/field-recordings.json`. Nobody has judged them by ear yet.
- Volumes no longer jump in Safari, which every iPhone uses. It forgets what is written on a volume unless something points to it, so `arena.js` and the mixer in `engine.js` now do. The fault was found in the shared engine first, and this fix hasn't been tried on a phone yet.
- "Find your ears", in the menu and on the title page. Footsteps walk round you and over your head, heard through two of three measured pairs of ears at a time, and the pair you pick most is worn in every match. The engine's `ears.js` runs the test and the menu's voice explains it, so it needs no screen. It fetches two more heads, 1.4 MB, only when it is used. Nobody has tried it yet.
- `tools/clips.py add` puts a new spoken line into a pack.
- The shared engine is 2.26.1. The ball is as easy to place with it, and it costs less to run.
- An independent check told the lanes apart 98 to 100% of the time in all 15 places. It recognised places 92% of the time in rallies and 67% over a match, down from 77%. Part of that drop came from how the check cut up its recording. 9 of 191 stretches of speech were hard to hear.
- `tools/clips.py replace` lost the touch and pause lines, because it dropped everything written after its own part of `data.js`. It keeps them now.

**Version 2.16.0, 29 December.** Everything in the game was checked against what its listener has asked for: words somebody would really say, sounds that are what they claim to be.

- Four sounds were heard as something else by a sound recogniser (LAION CLAP, a tool only, nothing of it is in the game) and are now real recordings, all CC0: Nan's till, which passed for breaking glass, the goose's wings, the officers searching you, and the Director's consultants arriving. They are listed in `rights/field-recordings.json`. Nobody has judged them by ear yet.
- Three instructions that read like a manual have new words, recorded in the same voices: the shot off the wall in practice, and the two players' ear check, which also got shorter.
- The announcer's opening line was up to 5 dB quieter in the big rooms than in the small ones, and half lost in the throne room. Six arenas now lift it (`hall` in `play.js`). Whole matches in five of them then had no stretch of speech that was hard to hear, out of 59.
- The shared engine is 2.34. On this game's rooms it gives the same levels as 2.26.3.
- The engine works the rooms out one at a time while the title page is up, and before Colin's match it steps once into the four places he borrows, so nothing has to be worked out while the ball is in play. `tests/hitches.cjs` measures it: in all eleven arenas no task of 50 ms or more fell in a rally, and the engine's longest step was 10 ms.
- An independent check told the lanes apart 98 to 100% of the time in all 15 settings. It recognised places 97% of the time in rallies and 70% over a match. 8 of 192 stretches of speech were flagged as hard to hear. The consultants arriving is still the least clear of the four new sounds.

**Version 2.17.0, 29 December.** The shared engine is 2.37: a voice straight ahead is doubled less between matching walls, loudness no longer steps at a doorway, and moving about costs it about a third of what it did.

- Its walls are now a few per cent uneven, so the ball was measured again. Neighbouring lanes are at least 3.6 dB further apart than in 2.9.0 in all eleven arenas, and a ball straight ahead stays within 1.1 dB of the middle.
- In whole matches 2 of 137 stretches of speech were hard to hear. In rallies the engine's longest step was 3.2 ms, and no task took 50 ms or more.
- An independent check told every lane apart in all 15 settings. It recognised places 97% of the time in rallies and 71% over a match. The bedroom is the hardest to recognise over a match, at 23%. 6 of 197 stretches of speech were hard to hear.

**Version 2.18.0, 30 December.** Lighter, subtler rooms. Harry had found the shared engine's reverb "a bit heavy" and not "nuanced enough" in another game.

- Up to 2.15.0 this game made most rooms 2 to 15 dB louder than the engine's own and added echoes on top. The engine in 2.16.0 began to hand a room's sound over later, which left all of that out of 2.16.0 and 2.17.0 without a word. It is back in place, but only as a trace: a room may be at most 5.5 dB louder than the engine makes it, and `tests/spaces.js` holds it to that. `tests/hitches.cjs` now says in `own` whether a place's own sound really is in the room (the cathedral has nothing added, so it says false).
- The sewer, bedroom, throne room, rubber ball and underpass ring for a shorter time. The garage and the squash court have lost their flutter, and most of the hummed notes are gone or much quieter.
- Neighbouring lanes are at least 3.5 dB further apart than in 2.9.0 in all eleven arenas. In whole matches the places were recognised 95% of the time, against 96% for 2.17.0, and none of 127 stretches of speech was hard to hear.
- An independent check told the lanes apart 98 to 100% of the time in all 15 settings. It recognised places 96% of the time in rallies and 71% over a match. 3 of 195 stretches of speech were hard to hear. Nobody has listened to it yet.

**Version 2.19.0, 30 December.** Rooms traced through detailed models, on engine 2.41. An earlier build with this number (238b3a9, on 2.39.1) was held back before it reached anybody: after the first third of a second its rooms sounded inside your head.

- Eleven of the fifteen places now ring as a detailed model of them does, shelves of cups, tyres and all. They were traced ahead of time by the engine's own tools. The barn, the police road, the boardroom and the air duct still make their echo from their walls.
- Nothing of the game's own is added to any room now: no slaps, springs, whistles or hummed notes, and no ring lengths set by hand. The older sound (`?oldsound`) keeps all of them and is the same to the last bit.
- In a big room a sound close by now rings differently from one far off. In the sewer and the underpass that made near sounds ring up to 10 dB louder than in 2.18.0 and blurred the ball, so `wet` turns those two rooms down.
- The ball and footsteps sound all ways, where a voice throws little treble behind it, so rooms answer them a little brighter (`round`).
- `tests/rings.cjs` plays a click through the game's own code in every place and checks that it rings for its full time. The engine has several ways into a room, and one of them used to cut a sound off after .4 s without a word.
- Rain, running water and other sounds made by the game are made ahead, where the police road used to hold the page up for a third of a second.
- The traced rooms are under 3 MB. Only the first is waited for. The rest arrive behind the title page.
- Neighbouring lanes are at least 2.8 dB further apart than in 2.9.0 in all eleven arenas.
- Those made sounds also wait until no ball is in play. Rain takes a fifth of a second to make, and in a match started at once it stopped the page in mid rally.
- Over two rounds of whole matches our own check recognised the place 92% of the time, and 3 of 246 stretches of speech were hard to hear. No rally in any of the eleven matches had a wait in it. Nobody has listened to it yet.

**Version 2.20.0, 30 December.** Calmer big arenas, on engine 2.43, which sounds like 2.42 and costs far less to run.

- The longer a traced room rings, the quieter its ring. A hit in the garage or the ending gets about 8 dB less back than in 2.19.0, the bare wall and the rubber ball 6, the café 4, the school 5, and the cathedral, sewer, arcade, throne room and bedroom 1 to 2. The barn, the police road and the air duct are the same as before.
- A sound is answered by what stands around the spot where it is made, so a hit in a corner sounds different from one in the open middle.
- On a slow line the school now waits for its traced room. It could start without it.
- Neighbouring lanes are at least 2.6 dB further apart than in 2.9.0 in all eleven arenas. No rally in any of the eleven matches had a wait in it.
- Over a round of whole matches our own check recognised the place 95% of the time, and 6 of 131 stretches of speech were hard to hear. Nobody has listened to it yet.

**Version 2.21.0, 30 December.** Rooms that ring as they would in life, and arenas told apart by their size, walls and backgrounds, on engine 2.47.1.

- Nothing about a room is exaggerated any more: how loud it answers and how long it rings are the engine's figures for real life (`push: 0`). Small hard places come up most: the garage, the bedroom and the air duct by about 12 dB, the café by 8. The biggest stone rooms hardly change, and ring a little shorter. The sewer is no longer turned down, and the cathedral no longer swells in a long rally.
- Every hit, bounce, step and voice sets the room off in full. Before, that depended on the sound, and voices were held back. Only the rolling ball keeps less, so that you can still place it. How the ball leans to one side, grows and bends in pitch as it comes is still exaggerated on purpose.
- Slater's recorded background had almost the same tone as Colin's. Slater's now has two machines that nobody is playing, hissing and trying out their own tunes. Colin's air pump has a motor that never stops. The Director's boardroom has air conditioning, and Gerald's sewer has more water in it.
- In small hard rooms the ring of a hit then covered the ball for its first fifth to third of a second. So hits and steps themselves are softer there, by up to 9 dB, worked out from how strongly the engine says the room rings. The ring isn't touched. The ball is about as clear of the hit as in 2.20.0, and 4 to 6 dB less so at the garage, where it still stands 6 dB above it.
- Engine 2.47.1: closer to measurements of real doorways and corridors, the low notes small rooms have, and short sounds that set off a quiet room at once. It has methods called `sound` and `enter` and a property called `seats`, so ours are now `homemade`, `goInto` and `beds`. When taking an engine, check that no name in `Arena` is new in `World`.
- The sewer's running water takes a fifth as long to make, which had held up the first ball of the last match by 180 ms.
- The announcer is 2 dB louder when naming an arena, over the last of the menu music and the cheer.
- Every step between neighbouring lanes is within about 1 dB of 2.20.0, and in whole matches the ball stands out from everything else about as well. Over two rounds of those our own check recognised the place 91% of the time, and 5 of 245 stretches of speech were hard to hear. No wait in a rally was over 65 ms. Nobody has listened to it yet.

**Version 2.22.0, 30 December.** Truer rooms and no hold-ups in long games, on engine 2.48.

- The twelve traced rooms are worked out again with bare walls as they are in life, and nothing forces how long they ring. Most then rang two to three times too long. One reason was that the model walled up ends that are open in the game: the underpass and the sewer. Those are open now, and so are the back of the wall court and half the garage door.
- The rest are furnished until they ring as a real place of that kind does: customers, coats and padded benches in the café, curtains and customers at Slater's, children and coats in the gym, side tunnels in the sewer, curtains and clothes in the bedroom, people and tapestries in the cathedral and the throne room. What is in each is in [places-pong.json](places-pong.json). The café rings for .7 s, the garage 1.4, the cathedral and the throne room about 5. If a room rings too long, change what is in it or its size, never the echo.
- The giant ball's rubber soaks up more bass, because a blown-up skin lets it through. That is an estimate, not a measurement.
- Hits at the garage are another 3 dB softer. With the shorter ring, the ball stands 9 to 10 dB clear of a hit .1 s after it, where 2.21.0 had 6.
- Hits inside the giant ball are softer too, for the same reason.
- The rolling ball at Slater's keeps less of the echo, now that the arcade has more.
- `voice` in `arena.js` lets the engine use a finished sound's parts again. What leans the ball to one side belongs to the way out and is used again with them. `tests/long.cjs` counts what is made anew: 84 players in five minutes of matches instead of 1,804.
- The engine now has a `ways` of its own, so ours is `inlets`. `tests/clash.cjs` finds names of that kind too.
- `tests/cost.cjs` measures how much of a processor core each arena takes: 35% on average in a trial on a cloud machine, 32% in 2.21.0.
- Every step between neighbouring lanes is at least 3 dB wider than in 2.9.0. Over two rounds of whole matches our own check recognised the place 91% of the time, 7 of 246 stretches of speech were hard to hear, and the ball stood out from everything else about as well as in 2.20.0. The longest wait in a rally was 90 ms, inside the browser. Nobody has listened to it yet.

**Version 2.23.0, 31 December.** A mended cathedral, no more freezes in a rally, and less computing, on engine 2.58.

- In the cathedral a hit from the far end came back once, 62 ms later, like a faint second hit: the court lay in the middle, and both side walls answered at the same moment. The court now lies 3 m off the middle, and the walls are broken up by columns and chapels, as such walls are. The strongest single echo stands 7 dB out of the ring instead of 10. `tests/back.py` measures it.
- Now and then a rally froze for up to .3 s in Chrome. The browser was clearing away finished sound parts, up to 11,000 at once. The game had never handed the engine its own player for a room's echo (`wasm`), nor said which clip a sound plays (`clip`), so every sound had about twice the parts it needs. With both, the longest wait in a rally was 53 ms over two full runs, and five minutes of matches had none over 50.
- The audio thread takes about a quarter less computing than in 2.22.0: 34% of a processor core for 47% in three arenas, measured by turns on a cloud machine. It hasn't been measured on a phone.
- The engine can play a small room's deep notes apart from its ring. That is left out here (`sound` in `arena.js`), because in 2.58 it puts nine more parts behind every sound in every place.
- Rain is made a piece at a time, so a first match no longer waits for it. The other sounds made in the game still take up to .2 s each, between points, if a match starts within seconds of the title page.
- Rooms are now played exactly as loud as they were worked out. The bedroom's ring came up most, by about 1 dB, the café's and the garage's by a little less, and the others hardly moved. First echoes off the walls keep their treble, and no longer shake as you move. The arenas' echoes are still our own.
- The open ends of the sewer, the underpass, the air duct, the wall court and the barn now send nothing back to the first echoes either. 2.22.0 already said which they are, but its engine didn't know the word.
- Every step between neighbouring lanes is at least 2.5 dB wider than in 2.9.0, and at most 1.9 dB narrower than in 2.20.0. The ball stands about as clear of a hit's ring as in 2.22.0. Over two rounds of whole matches 7 of 266 stretches of speech were hard to hear, and our own check recognised the place 92% of the time. Nobody has listened to this version yet, and it hasn't been tried on a phone.

**Version 2.24.0, 31 December.** Small rooms have their own deep notes, on engine 2.62. 2.23.0 is commit 9150314 and passed its sound check.

- In a room of less than 150 cubic metres the lowest notes are now played one by one, as a real room of that shape has them: loud in some places and gone in others, by where you stand and where the sound is. 2.23.0 left them out, because they put nine more parts behind every sound. Engine 2.62 uses a finished sound's parts again, and gives the extra ones only to sounds in a small room.
- Rallies still don't freeze. In two runs against all eleven opponents the only waits over 50 ms, of 82 and 106 ms, came in the first quarter of a minute after the title page. That is the game making the arenas' own sounds. Five minutes of matches had none.
- It takes about 5% more computing than 2.23.0, and about a fifth less than 2.22.0. `tests/cost.cjs` now takes the names of arenas, so that versions can be compared by turns.
- Every step between neighbouring lanes is at least 2.8 dB wider than in 2.9.0, and at most 1.9 dB narrower than in 2.20.0. The ball stands as clear of a hit's ring as in 2.23.0, or clearer. Over two rounds of whole matches 7 of 268 stretches of speech were hard to hear, and our own check recognised the place 90% of the time. Nobody has listened to this version yet, and it hasn't been tried on a phone.

**Version 2.25.0, 31 December.** The echo follows the ball, on engine 2.71. 2.24.0 is commit 7a9a363 and passed its sound check.

- An arena's echo now changes with every few centimetres that you or the ball moves, as it does in a real room. Up to 2.24.0 the ball's echo changed in strength and side, but was otherwise the same wherever it was. In rooms that make up their own ring, the first hundredths of a second now reach both ears alike.
- Everything that isn't a mouth, a horn or a radio is now marked as sounding all ways (`MOUTHS` in `site/engine.js`): bats, bells, doors and bricks as well as the ball and the steps. The engine sends 1.5 dB less of the rest into a room.
- With that, hits covered the ball by about 1 dB more than in 2.24.0. So every hit and step is 1 dB softer (`EASE` in `site/arena.js`), and the ball stands as clear of them as before. The echo itself was not turned down.
- It takes about a seventh less computing than 2.24.0 (24.6% of a processor core against 28.7%, fifteen measurements each, by turns).
- There was no wait of over 50 ms in any rally against the eleven opponents. One of 122 ms came between two points, seven seconds after the title page. Five minutes of matches had none.
- Every step between neighbouring lanes is at least 2.6 dB wider than in 2.9.0, and at most 2.6 dB narrower than in 2.20.0 (1.9 in 2.24.0). The narrowest is in the Cosy Bean Café. Over two rounds of whole matches 8 of 261 stretches of speech were hard to hear, and our own check recognised the place 90% of the time. Nobody has listened to this version yet, and it hasn't been tried on a phone.
