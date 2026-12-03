# Critterforge

Critterforge is Game 4 in The Rec Club. This branch is a development build. It adds a game tile to the existing clubhouse and a direct route at `#critterforge`. The live club continues to use its current branch.

## Play the development build

Serve the repository root with a static HTTP server and open `/#critterforge`. Choose **Practice on this device** to play with a local IndexedDB save. The game uses the club's existing sign-in when played with an account. Pick a starter, enter Briarstep Ruins, and tame your first recruit after battle.

## Source layout

- `content.mjs` defines elements, creatures, moves, dungeons, item sets and fusion outcomes.
- `creatures.mjs`, `combat.mjs` and `game.mjs` contain the deterministic simulation and progression rules.
- `art.mjs` draws the sprites from pixel grids. `audio.mjs` provides synthesized music and feedback.
- `save.mjs` stores device saves, synchronizes checkpoints and reads club snapshots.
- `ui.mjs` and `style.css` implement the hosted game interface.

Run the simulation and existing club regression suites from the repository root.

```sh
node --test critterforge/verify.mjs verify.mjs garden-check.mjs rtl/tests/functional.test.mjs
```

## Firebase and deployment

The draft uses the existing `micrommo-77c6e` project and the existing Firestore connection. It adds `cfSaves`, `cfPlayers`, `cfCredits`, and `cfDefenses` under `greenside/platform`. Private save chunks are scoped to their owner. The public-to-club profile carries only a player name, progress summary and opted-in creature builds. Live deployments need the updated Firestore rules alongside the GitHub Pages source. Verify the rules and the signed-in flows with two test accounts before publishing.

## Release status

The draft includes turn-based expeditions and resume, 30 base creatures, all 465 fusion recipes, 12 dungeon definitions, all five difficulty definitions, equipment and upgrades, the reserve, collection records, and the Arena and companion data flows. Hybrid sprites and movesets use shared parent design components. Individual hybrid art direction, endgame balancing, signed-in multiplayer verification, and device usability checks are still needed for the 1.0.0 release.
