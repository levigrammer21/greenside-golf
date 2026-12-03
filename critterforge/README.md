# Critterforge 1.0.0

Critterforge is Game 4 in The Rec Club. It opens from the club's game picker or the `#critterforge` route.

## Play

Choose Cinderkit, Rillfin, or Flintlet and follow the old trail into Briarstep Ruins. Your first victory unlocks a guaranteed taming attempt. After recruiting a party, adjust its two front and three rear positions in the Sanctuary. Choose a skill and target in battle, or turn on auto combat. Dungeon rooms, rewards, and midway battles survive a reload.

Explore twelve dungeons on five difficulties. Use the Blacksmith to equip or improve loot and the Essence Altar to train past level milestones. Two mature unfused creatures can be combined at the Fusion Shrine. Each pairing is fixed and hidden until discovered. Fusion returns the parents' gear and produces a permanently Fused creature. The Creature Reserve produces rewards for up to twelve hours away.

Sign in with your Rec Club account to use cloud saves, the Arena, and other members' companion and leaderboard snapshots. Practice mode stores a separate device save. The Arena can use an independent offensive formation and a saved defense. Companion borrowing uses accepted Rec Club friendships. The owner can be offline.

## Content and source

- `content.mjs` and `hybrids.mjs` list 30 original creatures, 435 named hybrids, 465 pairing outcomes, and twelve dungeon bosses.
- `art.mjs` draws the creature sprites from authored pixel shapes and distinct parent anatomy. The scenery and twelve boss portraits are shipped WebP assets.
- `creatures.mjs`, `combat.mjs`, and `game.mjs` implement the local game simulation.
- `world.mjs`, `ui.mjs`, `style.css`, and `audio.mjs` cover the town, encounters, menus, and sound.
- `save.mjs` keeps local saves in IndexedDB and syncs changed Firestore documents in versioned transactions. Creature actions play locally. Cloud writes occur at checkpoints.
- `verify.mjs` and `test/cloud.mjs` cover content, combat, progression, save integrity, and account permissions.

## Verify

From the repository root, run the four game suites.

```sh
node --test critterforge/verify.mjs verify.mjs garden-check.mjs rtl/tests/functional.test.mjs
```

To run the two-account cloud test, install the test dependencies and use the Firebase CLI with a local demo project. The test creates accounts exclusively inside the emulator.

```sh
npm install --prefix critterforge/test
npx firebase-tools emulators:exec --project demo-critterforge --only auth,firestore "node --test critterforge/test/cloud.mjs"
```

The cloud test verifies cross-device save loading and conflict recovery, offline companion use, duplicate-credit protection, asynchronous Arena results, leaderboard updates, and isolation of player records. The simulation checks all registered combat moves and fusion outcomes, level 100, and all sixty dungeon and difficulty combinations with a prepared team.

Serve the repository through HTTP for browser QA. On mobile, open the club and choose **Practice on this device**. Confirm the new game tile, dungeon path controls, creature details, and reload recovery.

## Publish to the existing Rec Club

The frontend uses the club's current GitHub Pages workflow. Use the existing Firebase project `micrommo-77c6e`. The game requires permission to create its own documents under `greenside/platform`.

1. In the Firebase console, open **Firestore Database → Rules** for `micrommo-77c6e`.
2. Copy the four contiguous Critterforge matches in the repository's [firestore.rules](../firestore.rules), starting at `match /cfSaves/{uid}` and ending at `match /cfDefenses/{uid}/results/{matchId}`. Place them within the already deployed `match /greenside/platform` block. This preserves the live Football worker UID and the rules for existing games.
3. Publish the rules and verify that they appear in the Firebase console.
4. Merge the release pull request into `main`. Wait for the existing GitHub Pages deployment to finish.
5. From the live club, sign in using a Rec Club account, open **Critterforge**, and confirm **Connected to Rec Club cloud saves** in Settings.

The games are client-simulated for a small group of trusted members. Ranked results and progression are account-scoped. The game does not attempt to provide authoritative anti-cheat or real-time multiplayer.
