# What is left, and ideas

## Known gaps

- Nobody has listened to all of it on headphones. Start with the menu, Paddle School and the Farmer.
- Online play has only been tested by bots. Try two real phones, on mobile data, both talking.
- Without headphones, an online player's microphone will pick up the game. Echo cancelling helps but has not been tried in a room.
- Tests written for 2.1.0 while it was being made were not kept. Version 2.1.0 was checked with the tests here, which cover the new parts only lightly: see [testing.md](testing.md).
- Changing or losing headphones no longer pauses the game, on purpose, because switching Bluetooth pairs kept interrupting people. If the sound really stops, the pause menu appears. Try it on a real phone.
- `tests/play/` covers the same ground more than once, because it grew during a review.

## Bringing the swing back

Set `PONG_SWING` to `true` at the top of `site/court.js`. That restores the swing in every mode, with its button, lessons, spoken lines, cues, brick and trophy. `node tests/sim.js 150 swing` compares the balance, and the tests in `tests/play/` that expect no smashes will need changing back. Both players online must run the same setting.

## Aiming by direction again

Set `PONG_STEER` to `true` in `site/court.js`. The old recordings of `t_place` and `t_spin` are in version 2.3.0. `node tests/sim.js 150 steer` compares the balance.

## Ideas

- Tilt control, which players of the first game asked for. The app is the best place for it.
- An app link, so an invite opens the app when it is installed.
- Take each new version of the shared acoustic engine: see [how-it-works.md](how-it-works.md).
- Put the arenas' recorded backgrounds into the engine as sounds with places of their own.
- Look at `/court/stats` after a few weeks. If pairs do not come back, improve what happens between matches before adding modes.
- More opponents. Add an entry to `foes.js`, an arena and a tune, and lines named after its id.
