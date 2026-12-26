# Boxing Day Challenge 2026

Family prediction game at `spanalytics.xyz/boxing-day`. 20 questions, 70 points.

| File | What it does |
|---|---|
| `engine.js` | The questions, feed readers, scoring, tie-breaks. Shared by the page and the updater |
| `app.js`, `store.js`, `index.html`, `style.css` | The page |
| `config.js` | Firebase project and where live data is read from |
| `tools/update.mjs` | Refreshes `live.json`. Run by `.github/workflows/boxing-day.yml` |
| `overrides.json` | Manual corrections |
| `firestore-rules.txt` | Goes inside the Firestore rules of the Spin XI project |

## Where results come from
Football, NBA, NHL and cricket are read from ESPN by each open page every 30 seconds. Runners,
non-runners and racing results come from Sporting Life through the GitHub Action, every 2 minutes
from noon to 17:00 on Boxing Day (GitHub caches the file for up to 5 minutes). A finishing order that is not
yet weighed in shows as live points. Live points count in the totals and the order straight away.

Match odds come from the ESPN feed (DraftKings), converted to the nearest usual fraction, and stop updating at kick-off.
NBA games
that feed hasn't priced use Polymarket until it has. Racing prices come from Sporting Life. Odds never affect the scoring.

## Hiding and locking
Firestore's own clock enforces it: cards close at 12:00 on
26 December, and nobody can read a card through the site before then. Until
noon a card can be changed only by a request that quotes the 20 picks it holds now, which only the device
that entered it has. After noon nothing changes.
The project owner can still see or delete cards in the Firebase console.

## Correcting a result
Edit `overrides.json` on GitHub and commit to `main`. Examples:

    { "q20": { "s": "final", "val": 2.5, "text": "2 ½ lengths" } }
    { "q12": { "s": "final", "val": "AUS" } }
    { "q3":  { "s": "void" } }

`val` is H/D/A for football, AUS/NZL or Y/N for cricket, the team code in `engine.js` for NBA and NHL,
and a number for 19 and 20. `{ "s": "void" }` pays nobody and lowers the maximum. Remove the entry to undo it.

## Afterwards
Delete `.github/workflows/boxing-day.yml` and the `boxing-day-data` branch.
