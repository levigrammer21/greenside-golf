# Road to the League

Road to the League uses The Rec Club’s existing Firebase Authentication and Firestore Spark project. GitHub Pages hosts the game at `#road-to-the-league`. Netlify Free serves the authoritative football API and runs the scheduled worker.

## Deploy on Firebase Spark and Netlify Free

1. Use the approved Netlify Free account to provision a dedicated Netlify project. The default public API URL is `https://therecclub-rtl.netlify.app/.netlify/functions/rtl-api`. If that name is taken, set the deployed URL in `rtl/backend-config.mjs` before releasing Pages. The Netlify project serves only the football API and its scheduled tasks.
2. Create a dedicated Firebase Auth email/password user. From the checkout, `node rtl/create-worker.mjs /private/path/rtl-worker.env` makes the login and writes its runtime settings with file mode 0600. The normal output is the worker UID. Keep the settings file private. Import the four `RTL_*` values into the dedicated Netlify project and remove the local copy after verification. Netlify's CLI displays imported values by default, so suppress its output if you use `env:import`.
3. In [The Rec Club Firebase Console](https://console.firebase.google.com/project/micrommo-77c6e/overview), open **Cloud Shell** under the project owner’s Google account and authorize the session. [Google Cloud Shell](https://shell.cloud.google.com/) also works. Use either a PC or a mobile browser’s desktop view. Run:

   ```bash
   rtl_checkout="$(mktemp -d)/therecclub"
   git clone https://github.com/levigrammer21/therecclub.git "$rtl_checkout" &&
   cd "$rtl_checkout" &&
   bash rtl/deploy.sh YOUR_WORKER_UID
   ```

   The command reads the live rules and patches the football match and dedicated worker exclusion. It retains the rest of the current source. It publishes Firestore rules and indexes only. If the live rules have changed shape or another football worker has been set, the command requests review before it overwrites anything. Use the worker UID, which is an identifier. The worker password and entropy remain secret.
4. In [Firestore Indexes](https://console.firebase.google.com/project/micrommo-77c6e/firestore/indexes), wait for the new composite indexes to finish building. Deploy the dedicated Netlify project with `netlify deploy --prod --build` using the configuration checked into `netlify.toml`. Use the Free plan. The scheduler runs every five minutes and dispatches the authenticated background worker. In Netlify’s Functions view, run the scheduler once and check that the background invocation completes. A manual run recovers queued work using the saved league state.
5. Once the backend is verified, merge the GitHub pull request. GitHub Pages still deploys from `main`. Open [The Rec Club](https://levigrammer21.github.io/therecclub/) on a phone and sign in. Found a franchise, confirm its 53-player roster, then play a practice exhibition and open the result. Check that Greenside Golf and Backyard Bounty open.

The three Netlify functions are `rtl-api`, `rtl-scheduler` and `rtl-worker-background`. The API verifies each Firebase ID token against Google’s public certificates and reads the manager’s existing Rec Club profile as that manager. Firestore accepts writes to the football namespace from the dedicated worker UID. The worker uses the existing Firebase sign-in provider and has no Google Cloud service-account key. Its UID is excluded from permissions shared by other Rec Club games.

## Runtime and persisted records

- The web app authenticates through the existing `store.mjs`. `rtlApi` revalidates the associated Rec Club profile. No browser writes are permitted to RTL’s game records.
- Firestore stores isolated collections under `rtl/v1`. Active players and depth charts are bounded by the roster; reserve copies, training, reports, ledger, transfers, standings and packs have independent documents. The catalog is calculated on demand from identity IDs. The catalog digest is tested so an update cannot silently rename or rerate an identity.
- Official kickoff times are Central time. Monday through Thursday at 8 p.m. are regular games. Saturday at noon is the first playoff round, including survival games. Saturday and Sunday at 8 p.m. are semifinals and championship. Equal playoff finish bands are resolved by regular season seed.
- The server blocks official input edits once that franchise’s fixture is due, stores the simulation seed and input snapshot, then commits stats, money and game results together. The Firestore adapter checks the version of every read document in the atomic commit and retries conflicts. Fixture state, input locks, a scheduler lease and reward outcome markers support safe retry. Match events are stored in bounded groups under `eventChunks`.
- Regular-season tiebreakers are win percentage, considered among equal records. Head-to-head is the tied teams’ win totals against each other if they all met. If the tie group is incomplete, head-to-head is omitted. Next comes average opponent win percentage, point differential limited to ±21 per game and franchise ID ascending.
- Market fees round up to the nearest whole dollar. Founding players can be sold after three completed sessions. Players in training or listed on the market cannot take the field. If depth does not cover a role, the simulator rates available out-of-position players, then uses replacement-level emergency participants.

## Recruiting

- The pack shop charges franchise cash for three cards. A club may buy a pack from its current league or any lower league. Every card uses the existing rarity table for the pack’s league.
- Each completed league gets its own pool of unique prospects from the same rarity table. All three rounds follow final placement, with the champion picking first every round. A promoted or relegated club drafts in the league it just finished.
- Human clubs get up to 20 minutes per turn. The draft closes Monday at 7 p.m. Central. When time expires, the worker picks the highest available prospect in the manager’s saved queue, or the highest-rated prospect remaining. NPC selections take prospects off the board immediately. Human selections go to the reserve collection.

## Validation

```bash
npm ci --prefix rtl
node --test verify.mjs garden-check.mjs rtl/tests/functional.test.mjs
node rtl/tests/balance.mjs 10000
node rtl/tests/ecosystem.mjs 52
node rtl/tests/ecosystem.mjs 52 --market
node rtl/tests/spark-budget.mjs
npx --yes firebase-tools@15.37.0 emulators:exec --only firestore,auth --project demo-rtl 'node rtl/tests/emulator.mjs'
```

The Firebase emulator checks token-derived identity, the existing profile requirement, the dedicated worker’s rules, compressed Firestore records, conflicting commits, concurrent challenge creation, and the scheduler-to-worker authorization. After deploying, check that the production worker persists the launch week and initial NPC franchises in the Spark project.

## Files

| Added or modified | Purpose |
| --- | --- |
| `rtl/catalog.mjs`, `rtl/engine.mjs`, `rtl/league.mjs` | Player generation, football simulation, competition and balance |
| `rtl/repository.mjs`, `rtl/service.mjs`, `rtl/spark-store.mjs` | Server persistence, transactions, scheduled processing and account gates |
| `rtl/ui.mjs`, `rtl/style.css`, `rtl/art.mjs`, `img/rtl-stadium.webp` | Football screens, original modular portraits and logos, stadium artwork |
| `rtl/package.json`, `rtl/package-lock.json` | Firebase emulator test dependencies |
| `netlify.toml`, `rtl/netlify-runtime.mjs`, `rtl/functions/*`, `rtl/host/index.html`, `rtl/backend-config.mjs` | Free HTTPS runtime, public API address and unattended jobs |
| `rtl/deploy.sh`, `rtl/spark-rules.mjs`, `rtl/create-worker.mjs` | Authorize the scoped Firestore writer on Spark |
| `rtl/tests/*`, `rtl/BALANCE.md`, `rtl/CHANGELOG.md` | Validation, results and release notes |
| `app.mjs`, `club.mjs`, `index.html`, `sw.js` | Shared hub route, football tile, cached web assets |
| `firebase.json`, `firestore.rules`, `firestore.indexes.json`, `.gitignore` | Scoped deployment, football rules, indexes and local tooling ignores |
