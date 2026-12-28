# Below 10

A seven-card "get low and declare" card game for 2 to 6 players. The rules and design are in [BELOW10-SPEC.md](BELOW10-SPEC.md).

## What's in it

- **The Tour:** eight tables to win in order, each with its own opponents, rules and felt, and up to three stars.
- **Daily Deal:** the same cards and opponents for everyone, three rounds, one try, with a result to share.
- **The Gauntlet:** seven fights, a new perk after each win, and one loss ends the run.
- **Levels, missions and streaks:** games earn XP, which opens new card backs and table felts. Card faces, victory effects and characters are earned too.
- **Friends' league:** a weekly table of the games you play with other people.
- **Play with friends** by room code or link, and **quick games** against bots that work offline.

## Run it

```powershell
npm install
npm run dev
```

Then open http://localhost:5173. With Firebase settings in `.env.local` this uses the live database.

To try it without Firebase, run `npm run dev:test`, then create a room in one tab and join it from another.

```powershell
npm test
```

## Live game

https://androidbill.github.io/below10/

The app is hosted on GitHub Pages. Every push to `main` runs the tests and publishes it. The web app settings are stored as repository variables. Firebase (project `below10-d81f`, free plan) provides only sign-in and the game database.

To publish changed security rules:

```powershell
firebase deploy --only database
```

To check the live security rules:

```powershell
node --env-file=.env.local scripts/check-rules.mjs
```

## Layout

- `src/game` — rules, with tests
- `src/net` — rooms, host dealing, test-mode and Firebase storage
- `src/ui` — screens, effects, sound, levels and the tour
- `src/ui/art` — card faces, characters and icons, all drawn as vectors

## Versions

Versions are `year.month.day.number`, kept in `VERSION`. Run `npm run bump` before every publish: it adds 1, and starts again at 01 on a new day.
