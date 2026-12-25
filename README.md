# Below 10

A seven-card "get low and declare" card game for 2 to 6 players. The rules and design are in [BELOW10-SPEC.md](BELOW10-SPEC.md).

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
- `src/ui` — screens and themes

## Versions

Versions are `year.month.day.number`, kept in `VERSION`. Run `npm run bump` before every publish: it adds 1, and starts again at 01 on a new day.
