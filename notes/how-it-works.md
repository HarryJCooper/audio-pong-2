# How it works

The page loads its scripts in this order: `data.js`, `court.js`, `duo.js`, `foes.js`, `no-swing.js`, `hrtf-renderer.js`, `spaces.js`, `pb3d/pb3d.js`, `pb3d/world.js`, `pb3d/rain.js`, `arena.js`, `engine.js`, `radio.js`, `play.js`, `places.js`, `modes.js`, `audio-settings.js`, `online.js`, `progress.js`, `eyes-free.js`, `touch.js`, `streamer.js`, `light.js`, `stage.js`. Two globals hold nearly everything: `PB` is the sound engine and the script, and `AP` is the game.

## The court (`court.js`)

Position and rules only. `x` runs from -1 to 1 across the court; `y` is 1 at their end and 0 at yours, and `T` is the seconds a ball takes to cross. `f` switches on tricks: `sheep`, `gear`, `butter`, `hush`, `decoy`, `lie`, `two`, `frisk`, `flip`, `drunk`, `tiny`, `fast`. It reports events through `say(event, data)`, and `play.js` turns those into sound.

`predictIntercept` runs the same motion forward to find where the ball will land, including bounces, sheep and gear changes. The guide click uses it. In 4,000 simulated serves the older straight-line guess was wrong by 0.109 on average and 331 ms, and this one by almost nothing and 6 ms.

## Sound (`engine.js`)

- Everything is timed by the audio clock, so if the sound stops the game stops. `PB.onStall` tries to wake it, then shows the pause menu.
- The ball has its own channel that skips the compressor. Speech, music and background drop as the ball arrives.
- Direction comes from the shared acoustic engine, below, with one of two measured heads. When the engine is off, it is the browser's own 3D sound, or the head chosen in settings.
- `PB.play(name, options)` plays a sound, `PB.wait` waits on the audio clock, and `PB.cancel` stops the current scene. Anything still waiting after a cancel throws `PB.Stop`, which `AP.go` swallows. `PB.freezeGame` and `PB.thawGame` hold every sound where it is during a pause. Load sounds through `PB.getPack`, `PB.get` and `PB.warm`, so a scene that was quit while loading stays quit.

## The shared acoustic engine (`arena.js` and `pb3d/`)

Everything with a place on the court is a source in the Purple Jam Audio Machine, the engine our other games use: the ball, its bounces and hits, feet, voices, a friend's microphone online, and the guide. The engine works out how loud and dull each one is, plays it through a measured head, sends first echoes back from the real walls, and rings the room. From 2.21 rooms answer as loudly and for as long as they would in life (`push: 0`), and every hit, step and voice sets them off in full. Only the rolling ball keeps less. Music, menus and the voice inside your head stay outside it. An arena's recorded background comes from two places in the room and its crowd from another, and both set off the room too.

- Each arena is a room in one world, 400 metres from the next. Going to another arena is standing in another room, so nothing playing is cut off.
- You walk from wall to wall as you cross the court, so the wall you run towards comes closer in the echo.
- `spaces.js` gives each room its size, materials and length. The engine makes the echo, and nothing is added to it. `engine: {…}` on a place changes something for the engine alone: `clear` how much of its echo the rolling ball keeps, `bed` and `crowd` where the background and the people are, `tame` how much softer hits and steps are if the usual rule doesn't suit (see `tame()` in `arena.js`), and `sounds` things that are always there, such as the wind in the barn.
- Eleven places, and the plain room used for anything else, were traced ahead of time through a detailed model of the place, with its furniture: `pb3d/echoes-pong`, under 3 MB, one file a room. The barn, the police road, the boardroom and the air duct make their own echo from their walls, and so does any room whose file can't be had. Only the first room is waited for. The others arrive behind the title page, or with the sounds of the match that needs them.
- What is pushed past real life so the ball is easy to follow is at the top of `arena.js`: `LOUD`, `LEAN`, `CURVE`, `ASIDE`, `PASS` and `CLEAR`. Change those rather than taking the ball out of the engine.
- Each kind of sound leaves the engine by its own way out, so the volume settings and the ducking work as before. pb3d keeps only four of those apart.
- If the engine can't start, stops, or the phone can't keep up, the older sound described in the next section takes over by itself, in the middle of a rally if need be. `?oldsound` in the address asks for it, which is how to compare the two.
- To take a newer engine, run `node take.cjs GAME/site/pb3d VERSION` in the engine's repository, then `npm run check` and the recordings in [testing.md](testing.md). Then copy the traced rooms, `pb3d/echoes-pong.json` and `pb3d/echoes-pong/`, from the same version, and add them to `ENGINE.txt`: `take.cjs` leaves them out, and an older engine plays newer files as noise. Don't edit the files in `site/pb3d/`: `ENGINE.txt` lists what they should be, and the check compares them. The game carries only the three measured heads it uses (D1, D2 and H3), so delete the others from `site/pb3d/heads/`.

## The places (`spaces.js`)

Every arena is a described room: its size, what it is made of, where the two of you stand. The engine above uses the description. Without the engine, the game works out what comes back to each ear after a click, once for your end and once for theirs, and runs every sound that is in the arena through the result: hits, ball, footsteps, crowd, voices and the arena's own background.

- What follows is for the older sound only. The sum: up to 900 first echoes from the walls, then a ringing whose length in seven bands comes from size and materials. `secs` pushes that length past real life. Each arena also has its own oddity, such as `springs` or `zing`.
- Highs die first, as they do in real rooms. When you set `secs`, 4 kHz should ring for about .7 of the middle in a room of one to two seconds and .5 in a bigger one, and 8 kHz for about .5 and .3. Air alone stops 8 kHz ringing much past 1.7 seconds. An echo that repeats at one fixed spacing (`flutter`, `whirl`) sounds like a fault if it is strong on a single hit.
- A sound further away sends more of itself by way of the walls. `wet: 0` keeps a sound out of the place: use it only for things that are not there, such as the guide. Music and the voices inside your head never go in.
- The direct sound is never touched. As the ball lands the echo falls back by about 7 dB, and voices and crowd fall further. While somebody speaks, the arena's background, the crowd's echo and the echo of the last hit all drop under the words (`speechSpace` in `engine.js`).
- `ring` levels are what a steady hum at that pitch gets. Keep them under about 5, or the rolling ball sets the room booming.
- `door` puts the crowd and the announcer behind a door. It opens when you win a point. `swell` makes a place ring louder as a rally goes on. Colin's arena turns into the place he learned each trick.
- The Room echo volume in settings turns it all down, for anyone who finds it hard to hear through.

To add a place, add it to `SPACES` under the arena's id, then record and compare it: see [testing.md](testing.md).

## The script (`data.js`)

`PB.lines` is `{ id: [speaker, words] }`, and `PB.index` is `{ pack: { id: [first byte, length] } }`. Each pack is several complete mp3 files joined together, and is fetched when a mode first needs it, so the title page only waits for `main`. Line names carry meaning: `far_hi` greets you at the Farmer's, `phase_far_1` announces his second stage. Captions come from the same table, so every line is also readable.

`PB.cuts` (in `no-swing.js`) plays part of a recording under a line's name. `engine.js` applies it when the sound is decoded, so everything else sees an ordinary clip.

## Balance

`foes.js` holds each opponent's paddle width, speed, error and temper. `node tests/sim.js` plays thousands of matches with a pretend player and prints how hard each one is, with the same rules as a real match. Run it after changing those numbers.

## Saved progress

In the browser, under `pitch-black-audio-pong-2-improved`. Past online courts are saved too. `progress.js` downloads it as a file and reads one back, after checking it. Nothing about progress is sent anywhere.

## Streamer mode (`streamer.js`, `light.js`, `stage.js`)

The sound as light, for people watching a stream. The game is still played by ear, so nothing in it depends on the picture.

- `streamer.js` is the switch, the canvas and the line about closing your eyes. `light.js` holds a map of the ground that light spreads over, stops at walls and fades from, and paints it through mist with WebGL. Both files are the same in Pitch Black 2.
- `stage.js` only reads. Each frame it goes through the sounds now playing, `PB.srcs`, asks `LIGHT.hear` how loud and how high each is, and puts light where it belongs on the court. `LIGHT.hear` looks at the samples in the recording at the point it has reached, so nothing is added to the sound's path.
- The ball keeps a small light between its beeps, so that a rally can be followed. It loses it when it is silent.
- While it is off, no frame is drawn. If drawing ever fails it stops, and the game carries on. Without WebGL it falls back to plain soft glows.
- On a slow device the picture gets softer rather than the frames slower.
- Captions are always shown, and "Close your eyes for the best experience" stays on screen on every page.
- By touch, the whole screen is still the control. The buttons are hidden from view but keep their places.
- The canvas is hidden from screen readers. The switch is an ordinary checkbox, so the spoken pages read it out.

A new sound lights up by itself. A new opponent can have a colour in `PLACE`, and a new trick needs a line in `explain`.
