# Below 10: game and app spec (draft 3, 23 December 2026)

A seven-card "get low and declare" card game, built as a progressive web app (PWA).

Items marked **(proposed)** are my suggestions, not rules you have chosen.

## 1. Rules

### Cards and players
- 2 to 6 players, one 52-card deck, no jokers.
- Ace is 1 point, 2 to 10 are face value, Jack, Queen and King are 10.

### Setup
- Deal 7 cards to each player.
- The rest form a face-down deck. Turn its top card face up to start the discard pile.
- **(proposed)** A random player starts the first round, then the start moves clockwise.

### A turn
1. **Declare** (optional): if your hand totals 9 or less, you may declare before drawing.
2. **Draw**: otherwise take the top card of the deck or of the discard pile.
3. **Throw**: discard one card, or several of the same rank. You cannot throw back the single card you just took from the discard pile.

- **(proposed)** When throwing several cards, you choose which one ends up on top.
- If the deck runs out, shuffle the discard pile (except its top card) to make a new deck.

### Ending a round
- On a declare, all hands are revealed.
- The declarer wins only if every other total is higher.
- If anyone ties or beats the declarer, the declarer loses and the lowest hand wins. Players tied for lowest share the win.
- A player with no cards has 0 and declares at the start of their next turn.
- If nobody declares after 12 turns each, the lowest hand wins.

### Scoring a match
- After each round, every player adds their hand total to their score.
- A beaten declarer adds 10 more.
- A score of 50 or more eliminates the player.
- The last player left wins.
- **(proposed)** If everyone left reaches 50 in the same round, the lowest score wins; equal scores share the win.

## 2. Version 1 scope
**Online multiplayer with rooms.**
- A player opens the PWA and types their name. No account or password.
- The host creates a room and gets a join code and a link to share.
- Others join with the code or link. The host starts the game when 2 to 6 players are in.
- Each player plays on their own device.

**(proposed)**
- Turns have a 30-second timer. If it runs out, the game draws from the deck and throws the highest card. It never declares for you.
- A player who drops can rejoin the same seat.
- No ads.
- Playing online needs an internet connection.

**House rules** (chosen before a game, all free; Runs, Winner scores 0, Zero declare, Last chance and Double down start on)
- Decks: 1 (up to 6 players) or 2 (104 cards, up to 8; five or more of a kind can go together).
- Runs: also throw 3 or more in a row of one suit. Ace is low; no wrapping. The highest card lands on top.
- Flip-flop jokers: 4 jokers (also with 2 decks). One, two, three or four held count -1, +4, -6, +8. A hand never counts below 0. Jokers go together but are not wild.

**Room codes** are everyday five-letter words. A room more than a day old can be cleared by any player of the app, so its word can be used again.

**Tablets** show the phone layout scaled up (up to 1.75 times).

**Reactions.** Eighteen emoji buttons, in three rows, during a game; a tap floats that emoji, with the sender's name, on everyone's screen. Your own points are shown, centred, above the emoji buttons.

**Turn timer.** In online rooms the host picks 30, 45 (default) or 60 seconds a turn. Bot games have no timer.

**Feel.** Call-outs for pairs, triples and runs; CAUGHT! and OUT! moments; a shuffled deal; totals that count up; a chime and buzz on your turn; ticking in the last 5 seconds; a warning glow near the match total; optional music.

**Keeping score.** Awards at the end of a game, a series score across rematches, stats and win streaks on each phone, avatars, and bots that react.

**Stats and achievements.** Each phone keeps its own figures, split into games with people and against bots, head-to-head records, and twelve achievements. A finished game can be shared as a picture.

**Table.** Seats are shuffled for every new game and rematch (the Daily Deal shuffles the same way for everyone). Players sit round a felt table; J, Q, K and jokers have their own emblems.

**Scoring settings** (on unless switched off)
- Winner scores 0: a winning declare adds nothing.
- Last chance: after a declare, everyone else gets one more turn (no further declares), then the hands are compared. The declare is shouted at the table as it happens.
- Zero declare: declaring at 0 and winning gives everyone else 10 points on top of their hand.

**End of a game:** the winner's name is shouted on screen for 2 seconds, with a trumpet call and confetti.

**Match total.** A match puts a player out once they reach the total: 50 by default, or any number from 1 to 999.

**Solo play against bots** (added after the first release)
- 1 to 5 bots (7 with two decks) at Easy, Medium or Hard, for a match or a single round.
- No turn timer. The game is saved on the device and works offline.
- Easy throws its highest card and declares as soon as it can. Medium throws its biggest set, takes useful pile cards and declares at 6 or less. Hard also watches what others pick up and declares only when it is unlikely to be caught.
- Bots see only what a person in their seat would see.

## 3. Screens
| Screen | Contents |
|---|---|
| Home | Player, Continue, The Tour, Play with friends, Quick game |
| Tour | The eight tables, their stars and locks |
| Friends | Join with a code, or create a room |
| Lobby | Join code, share link, players in the room, match or single round, Start (host only) |
| Table | Your hand with its running total, other players with card counts and scores, deck, discard pile, turn timer, Declare button |
| Round result | All hands, totals, who won, penalty, running scores |
| Match result | Final standings, play again with the same room |
| How to play | The rules in our own words |
| Menu (top right) | Sound, music, table and cards, how to play, record, leave game |

**Table behaviour**
- Draw first (tap the deck or pile), then select cards and tap Throw.
- Only cards of the same rank can be selected together.
- Declare is enabled only at the start of your turn with 9 or less.

## Look and progression
- A card-club look: felt table with a wooden rim, gold details, Fraunces and Outfit type (bundled, so they work offline).
- All art is our own vector work: card faces and court figures, twelve characters, eight card backs and icons.
- Eight table felts. Felts and backs open with levels; each device remembers its own choice.
- **XP and levels.** Every finished game pays XP, with extra for winning, good declares, catches and the first win of the day.
- **The Tour.** Eight tables against set opponents and rules, opened one at a time. Up to three stars each: win; win without being caught; finish on half the match total or less.
- Computer players have short lines of chatter.
- Effects respect the device's reduced-motion setting.

## Coming back for more
- **Daily Deal.** Cards are dealt from the day number, so everyone gets the same ones. Hard bots, a rule twist that changes daily, three rounds, lowest score wins, one try. Each round is marked won, lost or caught, for sharing. Day 1 is 27 December 2026.
- **Double down** (house rule, on unless switched off). A declarer may double: if it comes off everyone else adds 10; if caught the penalty is 20.
- **The Gauntlet.** Seven fights against bots. After each win, pick one of three perks: long reach, thick skin, cushion, head start, sleight of hand, fresh hand, sneak a look, marked deck. One loss ends the run.
- **Bosses.** Three more Tour tables, each against one opponent with an advantage.
- **Missions and streak.** Three missions a day, 60 XP each. A streak counts days with a finished game and forgives one missed day.
- **Reveal and highlights.** The declarer's hand turns over first, then the rest from highest to lowest, with a drum roll before the last. Close calls get a headline that can be shared.
- **Collection.** Card faces, victory effects and three characters are earned by levels, streaks, Daily wins, bosses and the Gauntlet.
- **Friends' league.** Weekly and all-time wins, kept on each device from the games it took part in.

## At the table with friends
- **Throwables.** Tap a player to throw a tomato, egg, shoe and more at their seat.
- **Rivalries.** Each phone counts who has caught whom, shown in the lobby and after a catch.
- **Forfeit and crown.** The host can name what last place has to do. The last winner wears a crown.
- **Knockout night.** Match after match; last place drops out and watches until a champion is left.
- **Recap.** Tonight's awards, to share.
- **Renaming.** The room's creator can rename any player.
- **One screen.** Home, round results and the win screen never scroll.

## 4. Backend and hosting
- **Firebase Anonymous Authentication:** gives each device an identity without a sign-up.
- **Cloud Firestore or Realtime Database (proposed: Realtime Database):** holds rooms and game state, and shows who is connected.
- **Hosting (proposed: Firebase Hosting):** same project as the backend, with the code kept in a GitHub repository. GitHub Pages would also work, since it only has to serve the app files.
- **Security rules:** each player can read only their own hand until a declare.

**Who deals and checks moves**
| Option | Cost | Trade-off |
|---|---|---|
| **Host device deals (chosen)** | Free Spark plan | A host who knows developer tools could see cards; the game pauses if the host drops |
| Cloud Functions deal | Needs the pay-as-you-go Blaze plan and a billing card | Fairer, and does not depend on the host |

## 5. PWA basics
- **(proposed)** TypeScript, React and Vite.
- Web app manifest (name "Below 10", icons, standalone display) and a service worker that caches the app files.
- Installable. It checks for a newer version on opening and while in use, and updates itself.
- Menu: Sound, Music, Vibration, Table & cards, How to play, My record, Install app, Share, Refresh, About.
- The version number is shown under About.
- Sounds for the deal, a throw, a pair or three of a kind, a declare, the end of a round and the end of a game.
- When a game ends, players vote to play again (shown as names and a count) or return to the main menu. The host can start with those who are ready. If the host leaves, the game ends.
- Phone-first, portrait layout that also works on desktop.
- Game rules kept separate from the screens and covered by tests, so dealing can later move to a server.
- Readable suits and ranks, large tap targets, keyboard support.

## 6. Identity
The name is **Below 10**, with its own artwork, characters, wording and sounds. The rules follow the seven-card style described at undertengame.com; that site claims "UnderTen" as a trademark, so none of its name, art or text is used.

## 7. Open questions
None for now.
