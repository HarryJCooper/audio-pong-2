# Online matches

One player makes a court and sends its link. The friend opens it in any browser, with no account. First to five. Between points there is time for an insult or a boast, by button or by microphone. The loser picks the next arena and one silly rule. The same link works again another day and keeps the overall score.

The question it was built to answer is whether pairs come back for a second session. `/court/stats` counts pairs, matches, rematches, and pairs that return three or more hours later. It stores no names.

## Hiding the delay

- The server (`server/worker.js`) runs one Room per link. It keeps the score, and passes shots and voice between the two players.
- **Whoever is about to be hit decides whether they hit it.** Nobody loses a point to lag on something they heard themselves reach.
- The ball slows a little on the hitter's side, to use up the time the message takes to cross. Tests with bots put the reply within 30 ms of the ball's arrival, normally just before it.
- Both ends run the same physics, so the ball lands in the same place for both. `tests/rules.js` checks every silly rule at 20 and 250 ms.
- If a line drops, the Room keeps the seat and the point is played again.

## Voice

16 kHz sound, compressed to 8 bits, sent through the same connection only while somebody is talking. About 0.3 s behind. It is never recorded or stored. It deliberately does not connect the two players directly, so neither can see the other's internet address. Players can turn the microphone off, or use it only between points.

## Limits and safety

- Two seats per link. A third person is told the court is full.
- Codes are 10 characters from an alphabet without lookalikes.
- Only the site itself, and the app's own local addresses, may connect.
- Names are cut to 20 characters and cleaned. Messages and voice packets have size limits.
- Rooms are deleted after 90 days without use.

## Using a different server

`window.AP_SERVER = 'https://...'` before `online.js` points the game at another address. The iPhone app does this. If `/court/ping` does not answer, the online option stays hidden and everything else works.
