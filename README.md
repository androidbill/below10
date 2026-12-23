# Below 10

A seven-card "get low and declare" card game for 2 to 6 players. The rules and design are in [BELOW10-SPEC.md](BELOW10-SPEC.md).

## Run it

```powershell
npm install
npm run dev
```

Then open http://localhost:5173. Without Firebase settings in `.env.local` the app runs in **test mode**: open two tabs, create a room in one and join it from the other.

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
