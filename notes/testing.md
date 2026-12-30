# Testing

Start the game first with `npm start`, which serves http://127.0.0.1:8787/. Browser tests use Google Chrome. The Python ones need `pip install playwright numpy`.

| Test | What it covers |
|---|---|
| `npm run check` | The next four |
| `node tests/same.js` | Single-player rules match the version before online play was added (`court.old.js`) |
| `node tests/voicetest.js` | A tone survives the microphone, network and speaker code at 48 and 44.1 kHz |
| `node tests/play/court-prediction.cjs` | 4,000 serves: does the guide point at the right place? Plus stages and counters |
| `python3 rights/check_release.py` | All 920 sounds decode, match their checksum, and have a known source |
| `node tests/rules.js` | The ball lands in the same place at both ends, for every silly rule and two delays |
| `node tests/spaces.js` | Every place comes out at a safe level, without clicks, and the same each time |
| `node tests/hitches.cjs URL` | Waits in rallies, and whether each arena uses its traced room. Run it with nothing else running |
| `node tests/rings.cjs URL` | Every place rings for its full time, played through the game's own code |
| `node tests/clash.cjs URL OLD_URL` | A new engine uses no name the game has given to something of its own |
| `node tests/cost.cjs URL 9` | How much of one processor core each arena takes, with the same sounds in each. Nothing else may be running |
| `node tests/long.cjs URL 300` | Hold-ups in rallies over five minutes of matches, and how many 3D players were made |
| `python3 tests/back.py OUT` | Single echoes that could be taken for a second hit, in a recording from spaces-record.cjs |
| `node tests/spaces-record.cjs URL OUT` then `python3 tests/spaces-check.py --dry DRY OUT` | How loud and long each arena's echo is, which arenas are easily confused, and whether the ball still comes from the right side. Record `DRY` with `ECHO=0` in the boardroom, `dir`. Add `?oldsound` to the URL to hear the game without the shared engine |
| `node tests/spaces-tour.cjs URL OUT` | A short real rally in every arena, recorded. With `FULL=1`, the whole first meeting with everything they say, and a list of every sound that started, for finding what buries a line |
| `node tests/sim.js` | How hard each opponent is |
| `node tests/slow-phone.cjs URL 6 34 [arena]` | A match with the page's process running 6 ms in every 40, to see the older sound take over |
| `python3 tests/pair.py URL URL 60 [case]` | Two browsers play online. Cases: `drop`, `reload`, `pause`, `quit`, `third` |
| `python3 tests/extra.py` | Copying a link, practising while waiting, refusing the microphone, microphone between points only |
| `python3 tests/slow.py 8788 8787 80 60` | A bad connection on port 8788. Give `pair.py` that address |
| `python3 tests/cut.py` | Sound cut off mid-game, and quitting while loading |
| `python3 tests/run.py jobs.json` | A bot plays any mode. A job is `["wall", "AP.startMode('wall')", 60]` |
| `node tests/play/full-roster.cjs` | All eleven opponents, with the mix checked near every landing |
| `node tests/play/modes-*.cjs`, `play-*.cjs` | The opening, advanced school, two-player check, cues, rallies |
| `tests/app/` | The app's version: interruptions, quitting, an online match |

For the app's version in a browser:

```sh
PONG_SERVER=http://localhost:8787 ios/copy-web.sh work/app
python3 -m http.server 54202 --directory work/app
node tests/app/online-pair.cjs
node tests/app/interruption.cjs http://127.0.0.1:54202/
```

Without a match server (`npm run solo`), the browser console shows one 404 for `/court/ping`. That is the game finding out that online play is not available.

To play with the touch controls and nothing else, put `HANDS=touch` in front of `full-roster.cjs` or `run.py`. `tests/touch-hands.js` turns the bot's presses into fingers on glass.

`node tests/voices.cjs` lists any words read out during play that have no recording. With `--script` it pretends every line in `voices/readerlines.py` has been recorded, so a changed sentence shows up before anyone records it.

## Results so far

For 2.7.0, in Chrome:

- `npm run check` passes, and now covers the places too. `full-roster.cjs` beat all eleven opponents, the last three with Streamer mode on.
- Endless, The Wall, the vent, the advanced drills, the first match of the Open and part of an online match were played by bots with no page errors.
- The same ball was sent down five lanes in every arena. Left and right came out within about 3 dB of a dry room everywhere, and the ball stood above the echo of the balls before it.
- Echo by itself now separates every pair of arenas but one, the garage and the rubber ball, by at least two steps an ear can tell. Before, most of the drier ones were the same.
- Not judged by ear yet, and not tried on a phone. Voices have more echo under them than before, which is the thing to listen for.

For 2.6.0, in Chrome:

- `npm run check` passes. No rule or sound changed.
- `full-roster.cjs` beat all eleven opponents with Streamer mode on.
- Without a graphics chip, the light switches to plain soft glows after a few seconds. The game then runs at 60 frames a second, never more than 4 ms late, with 0.2 ms of drawing a frame.
- Matches were looked at on a wide screen and on a phone-sized one, upright and sideways.
- Not tried on a real phone, or in a real stream.

For 2.4.0, in Chrome:

- `npm run check` passes. `court-prediction.cjs` now also checks that only the contact point decides the angle.
- `full-roster.cjs` beat all eleven opponents by aiming with the paddle, two of them again by touch (`HANDS=touch`).
- The lessons, the aiming drill, both headphone checks and a whole online match pass with no page errors. A bot played the Open, Quick match, Endless, The Wall and a two-player match.
- Not checked by ear: whether the sparkle's position is clear enough to aim with.

For 2.3.0, in Chrome:

- With touch only: `full-roster.cjs` beat all eleven opponents, and a bot played the Open, Endless, The Wall, the vent, the advanced drills and the ending. The title, settings, pause, spoken menu, shop, quitting and a two-player match were driven with real browser touches at iPhone size, upright and sideways.
- With keys, a mouse and assistive clicks: sliding, stopping, changing side and pausing. `npm run check`, `modes-browser.cjs` and `modes-advanced.cjs` pass, and two browsers played online.
- Not tried: a real iPhone, VoiceOver itself, TalkBack, or anyone who is blind. Ask three to five blind players before relying on it.

For 2.2.0, in Chrome:

- `npm run check` passes (`same.js` runs with the swing turned on), and `rules.js` lands the ball in the same place at both ends to within 0.0007.
- `full-roster.cjs` beat all eleven opponents through every stage. The bot still pressed the middle button at every landing, and nothing happened.
- The opening, Paddle School, the advanced drills and both headphone checks pass. A bot played the Open, Quick match, Endless, The Wall, the vent, the ending, the shop, the cabinet and a two-player match with no page errors.
- A whole online match, with the app's copy hosting, including a pause, a dropped line and a quit.
- Shortened lines were checked by a speech recogniser, not by ear. Firefox and Safari's engine were not repeated.

For 2.1.0, in Chrome:

- `npm run check` and `rules.js` pass, so the ball behaves exactly as in 2.0.0, and online players land it in the same place.
- Whole online matches, with the app's copy hosting: voice both ways, a pause, a dropped line and a quit.
- A bot played Quick match, the Open, Endless, The Wall, the vent, the ending, the shop, the cabinet and Silly rules with no page errors. The opening, the advanced drills and both headphone checks pass.
- Progress saved in 2.0.0 loads, and opens Dusklight FM.
- `full-roster.cjs` beat all eleven opponents through every stage, with no speech over a close ball.
- Not repeated for 2.1.0: Firefox and Safari's engine.

For 2.0.0:

- All eleven opponents completed by a bot using the real controls, every stage reached, no page errors. Receipts are in `tests/evidence/`.
- Every sound decodes in Chrome, Safari's engine and Firefox (Firefox needed the built-in decoder for one).
- Online: whole matches between two Chrome windows, on a fast line and with about 330 ms of delay, with drops, reloads, pauses and refused microphones.
- The live server answered in about 31 ms, and accepted the app's address.

## Not checked by anyone yet

- **By ear.** The tests measure levels and positions. They cannot say whether it is fun, funny or comfortable.
- A real online match on two phones, with real microphones.
- Safari for online matches.
- How the difficulty feels to someone who has never played. The bots know where the ball is.
