# Changing voices and sounds

## Look at, or replace, one sound

```sh
python3 tools/clips.py list sheep                 # find it
python3 tools/clips.py unpack                     # every sound as its own mp3, in work/clips
python3 tools/clips.py replace far_hi new.wav "Recorded by me, 2027"
python3 rights/check_release.py
```

`replace` rewrites the pack, the index and the rights record. Say truthfully where a sound came from: the last part is its public record. If the words change, change them in `site/data.js` too, or the caption will be wrong.

## Voices

Each character is a written description for Qwen3-TTS VoiceDesign, in `voices/cast.py`. No voice is a copy of anybody. `render.py` needs an Apple silicon Mac, with `pip install mlx-audio scipy`.

```sh
python3 voices/make-list.py online     # or: game. Writes voices/lines.json
python3 voices/render.py 3             # three takes of each, into voices/takes. Add ids to do only those
```

Three takes of all 595 original lines took about 35 minutes. Always make several: the model sometimes changes accent, adds a word or trails off.

**Online lines** (`voices/newlines.py`): put the chosen, trimmed takes in one folder as `<id>.wav`, then run `sounds/pack_online.py <folder>` and `sounds/register.py`. The current ones are in `voices/online/`. A line with no recording becomes a short silence with a caption, so you can write first and record later.

**Touch controls and the pause page** (`voices/readerlines.py`): `make-list.py reader`, render, then `sounds/pack_reader.py <folder>`, which packs `reader.mp3` and records the rights. From Play until the title page, `eyes-free.js` looks for recordings that say exactly the words it is about to speak, joining several if it has to. If there are none, the device's own voice says them, so change a sentence in `site/touch.js` and here together.

All 51 are recorded, from eight takes each and up to 32 of the hardest, finished as `finish.py` does. `pack_reader.py` brings each to the older lines' loudness, measured on the speech alone. A transcriber checked them, and on the longer lines the voice measures as close to the announcer's as the older lines do to each other. Nobody has listened to them yet.

**The original script** (`voices/lines.py`, 595 lines): copy the takes to `work/wav/takes/`, then

1. `pick.py score 0 1` listens to every take with speech recognition, and compares voices. It needs `sherpa-onnx`, with the Whisper base.en model in `work/dl/asr/` and a speaker model at `work/dl/spk/spk.onnx`.
2. `pick.py choose` picks right words first, then the most typical voice. `picks.json` holds choices made by hand.
3. `finish.py` trims, shortens long gaps, evens the loudness and adds effects: a radio, a wooden body, a hall, a guard's mask, a megapede.

The 48 guide and stage lines added later are only in `site/data.js`, with their prompts in `rights/guideplus-manifest.json`. The coach's 33 stage tips and the two guide lines were written again and recorded on 29 December 2026, four takes each. See `rights/coachtips-manifest.json`.

## Effects and music

`sounds/sfx.py` made the effects and all 13 tunes, which are one melody in thirteen hats. It mixes synthesis with CC0 recordings from the npm package `game-sound-effects` (into `work/dl/npm/`) and Sonic Pi's `etc/samples` (into `work/dl/sonic-pi/`).

It is here as a record, not as a one-command rebuild. Its arenas used the Moodist library and its crowd used stock voices, and both were later **replaced** because their sources could not be proved one by one. The replacements came from `rights/clearance-environment-build.py` and `rights/clearance-crowd-build.py`. `sounds/pack.py` packs into `work/game`, not into `site/`, so it cannot overwrite the newer version. Use `tools/clips.py` for changes.

The 2.1.0 effects are edits of recordings and generated sounds. `site/rights/release-asset-register.json` gives the exact cut, speed and filter for each, and `court-sources.json` and `places-sources.json` beside it list the sources with checksums. The scripts that made them were not kept. Nine short lines, such as "Press up.", are cuts from longer ones and are marked that way.

## Traps

- Encode with an mp3 length header (`-write_xing 1`), as the tools do, or loops click.
- Do not reuse a sound's name for a line. `b_end` was once both, and Colin's speech was replaced by a beep.
- For the measured heads, use the Zenodo release of SADIE II. Some other copies carry a non-commercial notice.
