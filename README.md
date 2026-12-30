# Audio Pong 2

A game of tennis you play entirely by ear. You are the paddle. The ball beeps where it really is around your head, you slide left or right to meet it, and everybody is rude to you.

There are eleven opponents with voices, tricks and arenas of their own, plus a school, four side games, a shop, trophies, two players sharing one pair of headphones, and online matches where you send a friend a link and trash-talk each other. It is the sequel to Purple Jam's *Pitch Black: Audio Pong* (2020).

The game is plain JavaScript with no build step. This is version 2.22.0. It can be played on a phone without looking: hold anywhere on the left or right half of the screen to slide, and every menu speaks. You return the ball just by being in its way; the timed swing is switched off for now. Streamer mode, on the title page and the pause menu, turns the sound into light for people watching. [notes/history.md](notes/history.md) says what changed.

## Play it

Wear headphones.

```sh
npm run solo      # needs only Python 3. Everything except online matches
```

For online matches too, with the match server running on your computer:

```sh
npm install       # once
npm start
```

Either way, open http://127.0.0.1:8787/. Opening `index.html` as a file does not work, because the sounds load over HTTP. To try an online match alone, make a court in one window and open its invite link in a private window.

## Where things are

| Path | What |
|---|---|
| `site/` | The game. Everything in here is public once deployed |
| `site/play.js`, `modes.js`, `foes.js` | Matches, menus and modes, and the opponents' settings |
| `site/court.js` | Ball and paddle physics. No sound, no screen, so it runs in Node |
| `site/engine.js`, `hrtf-renderer.js`, `hrtf/` | Sound: positions, mixing, loading, measured ears |
| `site/online.js`, `voice-worklet.js` | Online matches and live voice |
| `site/no-swing.js` | What the game says and shows while the swing is off |
| `site/eyes-free.js` | Speech, whole-screen gestures and spoken menus. The same file is in Pitch Black 2, so change both |
| `site/touch.js` | Which gesture does what on each screen of this game, and the spoken lessons |
| `site/stage.js` | Streamer mode: every opponent, trick and menu, drawn |
| `site/streamer.js` | Its switch and its screen. The same file is in Pitch Black 2, so change both |
| `site/data.js`, `site/audio/` | Every line, and the 920 sounds, joined into packs |
| `site/places.js`, `radio.js`, `duo.js`, `progress.js` | Room sounds, Dusklight FM, two-player cues, and moving saved progress |
| `site/court.css` | How the page looks |
| `server/` | The match server, a Cloudflare Worker |
| `voices/` | The script, the voice descriptions, and the tools that record them |
| `sounds/`, `tools/clips.py` | How the effects and music were made, and how to change a sound |
| `ios/` | The iPhone app |
| `tests/` | Playthrough bots, physics checks and online tests |
| `rights/` | Where every sound came from |
| `CREDITS.md` | Credits and licences |

## The notes

| Read | For |
|---|---|
| [notes/design.md](notes/design.md) | What the game is, how the original played, what players asked for, and the story choices |
| [notes/how-it-works.md](notes/how-it-works.md) | How a match, the sound and the script fit together |
| [notes/online.md](notes/online.md) | How online matches hide the delay, and how voice and privacy work |
| [notes/voices-and-sounds.md](notes/voices-and-sounds.md) | How to add or change a line, a voice or a sound |
| [notes/testing.md](notes/testing.md) | Every test, what it covers, and what nobody has checked yet |
| [notes/what-next.md](notes/what-next.md) | Known gaps and ideas |
| [notes/history.md](notes/history.md) | How this version came about, and the review that shaped it |

## Change it

```sh
npm run check     # about 20 seconds. Physics, voice, and every sound against its rights record. Needs ffmpeg
```

- Browser tests need Google Chrome. See [notes/testing.md](notes/testing.md).
- Every new sound needs an entry in `site/rights/release-asset-register.json`. `tools/clips.py replace` writes it for you.
- Do not rename the saved-progress key `pitch-black-audio-pong-2-improved`, or players lose their biscuits.

## Put it online

Needs a Cloudflare account. The free plan is enough.

```sh
npx wrangler login
npm run deploy
```

Wrangler prints the address. To use a different one, change `name` in `server/wrangler.jsonc`. Changing the name after launch starts an empty server, so old invite links stop working.

## Put it on an iPhone

See [ios/README.md](ios/README.md). Needs a Mac with Xcode and an Apple developer team.

## Not included

- The three recorded takes of every line, and the voice model. The finished lines are in `site/audio/`.
- The downloaded sound libraries. [notes/voices-and-sounds.md](notes/voices-and-sounds.md) says where to get them.
- The address of the live site.
