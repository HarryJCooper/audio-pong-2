# How it works

The page loads its scripts in this order: `data.js`, `court.js`, `duo.js`, `foes.js`, `no-swing.js`, `hrtf-renderer.js`, `engine.js`, `radio.js`, `play.js`, `places.js`, `modes.js`, `audio-settings.js`, `online.js`, `progress.js`, `eyes-free.js`, `touch.js`. Two globals hold nearly everything: `PB` is the sound engine and the script, and `AP` is the game.

## The court (`court.js`)

Position and rules only. `x` runs from -1 to 1 across the court; `y` is 1 at their end and 0 at yours, and `T` is the seconds a ball takes to cross. `f` switches on tricks: `sheep`, `gear`, `butter`, `hush`, `decoy`, `lie`, `two`, `frisk`, `flip`, `drunk`, `tiny`, `fast`. It reports events through `say(event, data)`, and `play.js` turns those into sound.

`predictIntercept` runs the same motion forward to find where the ball will land, including bounces, sheep and gear changes. The guide click uses it. In 4,000 simulated serves the older straight-line guess was wrong by 0.109 on average and 331 ms, and this one by almost nothing and 6 ms.

## Sound (`engine.js`)

- Everything is timed by the audio clock, so if the sound stops the game stops. `PB.onStall` tries to wake it, then shows the pause menu.
- The ball has its own channel that skips the compressor. Speech, music and background drop as the ball arrives.
- Direction uses the browser's own 3D sound by default. Players can choose one of two measured heads in settings.
- `PB.play(name, options)` plays a sound, `PB.wait` waits on the audio clock, and `PB.cancel` stops the current scene. Anything still waiting after a cancel throws `PB.Stop`, which `AP.go` swallows. `PB.freezeGame` and `PB.thawGame` hold every sound where it is during a pause. Load sounds through `PB.getPack`, `PB.get` and `PB.warm`, so a scene that was quit while loading stays quit.

## The script (`data.js`)

`PB.lines` is `{ id: [speaker, words] }`, and `PB.index` is `{ pack: { id: [first byte, length] } }`. Each pack is several complete mp3 files joined together, and is fetched when a mode first needs it, so the title page only waits for `main`. Line names carry meaning: `far_hi` greets you at the Farmer's, `phase_far_1` announces his second stage. Captions come from the same table, so every line is also readable.

`PB.cuts` (in `no-swing.js`) plays part of a recording under a line's name. `engine.js` applies it when the sound is decoded, so everything else sees an ordinary clip.

## Balance

`foes.js` holds each opponent's paddle width, speed, error and temper. `node tests/sim.js` plays thousands of matches with a pretend player and prints how hard each one is, with the same rules as a real match. Run it after changing those numbers.

## Saved progress

In the browser, under `pitch-black-audio-pong-2-improved`. Past online courts are saved too. `progress.js` downloads it as a file and reads one back, after checking it. Nothing about progress is sent anywhere.
