# What is left, and ideas

## Known gaps

- Nobody has listened to all of it on headphones. Start with the menu, Paddle School and the Farmer.
- Online play has only been tested by bots. Try two real phones, on mobile data, both talking.
- Without headphones, an online player's microphone will pick up the game. Echo cancelling helps but has not been tried in a room.
- The app's fixes live in `ios/app.patch`. Most would also help the website: noticing a frozen audio clock, never waiting for ever on `resume()`, and looking for the server again after losing signal. Moving them into `site/` would shrink the patch.
- `tests/play/` covers the same ground more than once, because it grew during a review.

## Ideas

- Tilt control, which players of the first game asked for. The app is the best place for it.
- An app link, so an invite opens the app when it is installed.
- A better 3D sound renderer. The game has one place to plug it in, `site/hrtf-renderer.js`.
- Look at `/court/stats` after a few weeks. If pairs do not come back, improve what happens between matches before adding modes.
- More opponents. Add an entry to `foes.js`, an arena and a tune, and lines named after its id.
