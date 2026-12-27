# Audio Pong 2 — commercial release provenance audit

**Scope:** the actual Claude project artifact exported 26 December 2026, 14:14 version. This is a source-evidence review, not a legal opinion or a completed release clearance. This audit made no game edits, no deployment, and did not fetch or reproduce external protected music.

## Executive decision

Preserve the original bespoke cast, score and distinctive ball/game sound language. The source recovered from the user’s Claude project explicitly documents the score and most cue recipes. There are **24 audio IDs requiring conservative action or further evidence**, plus one gameplay packaging bug:

| Indexed clips | Count | Recommended disposition |
|---|---:|---|
| Bespoke Qwen dialogue | 594 | Retain with render/model evidence; exact final selected take not independently proved for every line |
| CC0-based effects and authored music recipes | 80 | Retain with source/credit record; includes 13 original music arrangements and 6 library stings |
| Original procedural cues | 28 | Retain |
| Original Endless ball beep, collided with speech ID | 1 | Retain beep; restore Colin speech under distinct ID |
| Moodist recordings | 17 | Replace or prove per-file commercial license |
| Kokoro stock crowd voices | 5 | Replace or establish stock voice provenance |
| Derived emperor voice | 2 | Regenerate from authenticated bespoke Qwen emperor take |
| **Total indexed** | **727** | |

The 24 release-risk IDs are not all demonstrated copyright violations: the Moodist library advertises permissive sources, and Kokoro model uses permissive licensing. The issue is insufficient component-level provenance for the shipped recordings or stock voice embeddings. Conservative replacements minimize uncertainty.

## Exact artifact and verification

- Original ZIP: `~/Downloads/pitch-black-audio-pong-2.zip`
- SHA-256: `276717ff62e9c45a4ca72649d43fa2215358250bd8de3bfd85ae81e674d090cc`
- Every ZIP file compared byte-for-byte with the extracted artifact. The index contains 727 unique IDs, valid boundaries and no overlap; all 727 slices decoded successfully using FFmpeg. Each per-ID exact compressed SHA-256, pack, offset, size and duration is saved in `asset-register.json` and CSV. Actual audio labels: 594 spoken lines, 133 non-dialogue effects (the metadata lists 595 spoken IDs because b_end collides).
- Source: Claude project **Pitch Black Sequel > Context > audio-pong-2/source/tools/**, exported original `sfx.py`, `pack.py`, `pick.py` and `finish.py` to `evidence/original-*.py`. These are screenshots/UI-visible user project source downloads, not code authored for this audit. Each recipe is cited at exact source line ranges in the register.
- One additional unindexed 1,152-byte gap at main.mp3 [4666032,4667184) is identical to indexed b_end, SHA-256 `ca5fad6d8fe8ba4eb131c7895a8a0139223f050ca943ea3efd3a2972e9b159bd`. It is a duplicate non-silent beep, not an undisclosed asset. Separate silent.mp3 is a generated silent source, decoding to RMS zero. Generator source confirms silence from FFmpeg anullsrc.
- The packing bug is explicit: encoding dialogue and effects to same basename MP3 path, then indexing both into the same key. Keep b_end solely for ball timbre, assign Colin's existing line distinct be_ball_end (and update its dialogue reference). Audit source source script is preserved.

## 1. Source-level sound and soundtrack evidence

The recovered source `original-sfx.py` lines 30–102 synthesizes click-first ball voices, cues and gimmicks, or mixes specific licensed Foley. Lines 114–165 implement the original music with procedural instruments, one authored theme varied across 13 tracks and named CC0 one-shot percussion and Foley, not downloaded song recordings. Retain all 13 u_* arrangements. Six short pre-existing CC0 library music stings jwin, jlose, jtro, jin, jins, jshop are separate and explicitly identified at line 96. `up`/`down` are original procedural first-game continuity cues.

- **Game Sound Effects package 0.2.6**: [official repository / license declaration](https://github.com/ChrisWu132/game-sfx#license). The README designates all audio CC0, with Kenney, OpenGameArt and FSD50K Freesound provenance, and code MIT. Local exact reference package from earlier audit preserved; 113 unique named MP3 components resolve, with SHA-256 verified and included in the register. The source Claude package revision was not pinned; this is a verified reference version, not proof every shipped derivative was bit-identical. For 35 effects, independent time-aligned waveform correlation ≥0.92 and ≥95% covered target energy corroborate one source ingredient. Mixed recipes can contain additional ingredients; the generator source supersedes mistaken single-match inference. Both straight origin and composed package metadata included when available. All package clips have package-wide CC0 declaration. Credits appreciated, not legally required under CC0.
- **Sonic Pi samples**: [official sample README](https://github.com/sonic-pi-net/sonic-pi/blob/dev/etc/samples/README.md) explicitly states samples are CC0 (Arovane donation and all other samples from Freesound). 14 unique component filenames incl percussion, impacts and musical drum kit samples resolve to a reference Git tree commit `68a38d07b8bd7e261e05649228f365635641b55c`; Git blob SHA1 retained. No remote audio files downloaded for this audit. Exact original source clone revision not identified; reference Git blobs not equivalent to shipped compressed asset hashes.

## 2. Moodist — 17 replacements

[Moodist README](https://github.com/remvze/moodist#license) distinguishes MIT code from audio assets attributed collectively to CC0 and Pixabay. Public repository catalog does not provide source-specific licenses for all clips. Pixabay's [license summary](https://pixabay.com/service/license-summary/) and [terms](https://pixabay.com/service/terms/) generally allow adaptation in commercial works but restrict standalone distribution and caution that third-party rights may apply. Not evidence that any specific clip is prohibited in the game; missing per-file original recording, author and license evidence makes the conservative replacement appropriate. Embedded public MP3 packs also increase importance of checking standalone asset redistribution restrictions. Moodist reference commit `11c0be2200116a3635880d600fd6953899cc51a3`; all 27 underlying files resolve with reference Git blob IDs.

| Game ID | Original Moodist paths (under public/sounds/, .mp3) |
|---|---|
| a_sch | animals/birds; nature/wind-in-trees |
| a_shop | things/clock; animals/cat-purring |
| hooves | animals/horse-gallop |
| a_far | animals/cows; animals/chickens; nature/wind-in-trees |
| a_mau | places/cafe; things/boiling-water |
| a_sla | places/crowded-bar (plus CC0 digital arcade cues) |
| a_don | places/construction-site; things/tuning-radio |
| a_meg | nature/droplets; transport/submarine |
| a_sis | places/church; nature/howling-wind |
| a_off | rain/rain-on-umbrella; urban/traffic |
| a_dir | places/office; places/laboratory |
| a_mum | rain/rain-on-window; things/clock |
| a_emp | nature/campfire; urban/crowd |
| a_cln | urban/crowd; urban/fireworks |
| a_wal | places/construction-site; nature/wind-in-trees |
| a_vent | transport/airplane; things/ceiling-fan |
| a_end | places/subway-station; nature/wind-in-trees |

Highest concerns are incidental speech/music in cafe, crowded bar, radio and crowd recordings. Replace with independently composed layers and verified-source Foley rather than fetching unknown source audio. Keep the original mix design/spatial role. Replace hooves with verified CC0 gallop or procedural rhythm.

## 3. Voice evidence and conservative fixes

Local user project `~/Code/output/audio-pong-2-voices` contains 1,785 original WAV takes (three per 595 labels), bespoke natural-language design prompts, exact matching dialogue/speaker, generation log and pinned [Qwen3-TTS VoiceDesign](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign) model (Apache 2.0) using MLX snapshot `5c390979e4b93af5f2932f90742ca99c7dd04687`. No requested celebrity cloning or known real voice identities in prompt manifest. All take SHA-256s are in register; original generator code/log preserved. Model's Apache 2.0 covers model/code permissions, not blanket assurance of output ownership, non-infringement or voice likeness rights. Retain with documented synthetic cast, preserve release approvals and applicable AI disclosure requirements.

101 dialogue clips independently have high-confidence unretimed waveform matches to local raw takes (≥.92 minimum across windows, ≤80-sample alignment span), and DTW spectral best take agrees for all those 101. Other clips may be significantly processed; recovered `finish.py` explicitly trims, shortens silence, changes pitch/tempo, and applies radio/box/wood/hall/mask/bug character effects and level adjustment. `pick.py` chooses using transcript comparison and speaker embeddings, and supports explicit picks overrides. This source explains reduced correlations, but no claim that every final encoded clip is independently fingerprint-proven. Keep raw takes and final selected manifest when available.

- `c_aww c_boo c_cheer c_laugh c_ooh`: original recipe uses [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) v1.0 ONNX + stock af/am/bf/bm voice vectors via [Kokoro ONNX](https://github.com/thewh1teagle/kokoro-onnx), 13 selected voices layered with pitch/tempo variation and artificial reverb. Model Apache 2.0 and wrapper MIT permissive, but exact stock embeddings authorship/identity and original model/vector bytes not established. Replace with bespoke, consent-safe voice-design actors. Keep CC0 applause-1 layer under cheer: source `game-sound-effects/opengameart/applause-1.mp3`, SHA-256 `2c2d431f6d94cc78f0514756bdbc09715df4ad302fa573221575ffd8031686c8`, source catalog large hall/church applause.
- `b_cln scream2`: original source cuts/granularly loops `wav/v/e1.wav` (emperor voice). Exact version used to render these effects could predate the bespoke recast. Regenerate using authenticated e1 Qwen take and original procedural treatment.
- `b_end`: no alternate dialogue currently plays at that label; three original bespoke Colin takes available. Restore voice at unique ID and preserve the existing beep.

## 4. Fonts, executable code and delivery obligations

- Atkinson Hyperlegible regular/bold v1.006, copyright 2020 Braille Institute of America, Inc., SIL OFL 1.1; Bowlby One regular v1.001, copyright 2011 Vernon Adams, SIL OFL 1.1 with Reserved Font Names. Font hashes and metadata in `evidence/font-metadata.json`. Both OFL texts saved separately. Distribute the license/copyright notices with fonts, do not sell fonts alone or claim reserved names for modified fonts. [SIL OFL](https://openfontlicense.org/).
- Original runtime is local JS/CSS/HTML, Web Audio native HRTF browser; no embedded ML model or third-party JS SDK identified. Python/FFmpeg/MLX/Kokoro/SciPy/ONNX were authoring tools, not shipped runtime dependencies. If distributing source/toolchain/model binaries later, separately inventory and distribute their applicable notices (Apache/MIT/etc); do not assume this runtime-only review covers a developer SDK distribution.
- Original ZIP did not include separate font license files. Add OFL notices and a third-party notices document naming package audio CC0, Sonic Pi samples CC0, Qwen model/source, and any retained/verified stock media. Update credits to remove Moodist/Kokoro if replaced, list final source provenance and synthetic voice disclosure. CC0 attribution voluntary; retain it for asset traceability.
- This is a technical evidence audit, not a warranty of commercial copyright clearance or counsel advice.

## Deliverable and rebuild gate

`asset-register.json` (full per-asset compressed hashes, dependencies, source provenance/reference hashes, voice candidates, evidence status), `asset-register.csv` (compact equivalent), `evidence/` (original scripts, licenses, source package manifest, waveform checks and exact artifact checks), `tools/compile_register.py` (repeatable classification). Candidate build must be audited anew: per-ID compressed hashes, exactly one index entry per voice/effect, no unindexed non-silent gaps, successful decode, updated source manifest, replacement recording provenance and notices, and actual representative headphone/accessible playthrough. Original artifact retained untouched.
