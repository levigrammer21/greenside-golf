# Road to the League

Road to the League uses The Rec Club’s existing Firebase identities. The hub loads football on demand at `#road-to-the-league`. Staff operations and match runs use Firebase Functions in `us-central1`. The three deployed functions are `rtlApi`, `rtlTick` and `rtlRecover`. The source retains GitHub Pages hosting.

## Deployment from a phone or PC

1. Open [The Rec Club in Firebase](https://console.firebase.google.com/project/micrommo-77c6e/overview) using the project owner’s account. In **Usage and billing**, confirm the existing project is on Blaze or link the billing account already approved for this work.
2. Open **Cloud Shell** from the terminal icon in Firebase or [Google Cloud Shell](https://shell.cloud.google.com/). On a phone, use landscape or your browser’s desktop site setting. Accept the Cloud Shell authorization prompt.
3. Paste this block. Each command runs in Cloud Shell and leaves Google credentials in your account.

   ```bash
   rtl_checkout="$(mktemp -d)/therecclub"
   git clone --branch road-to-the-league https://github.com/levigrammer21/therecclub.git "$rtl_checkout" &&
   cd "$rtl_checkout" &&
   bash rtl/deploy.sh
   ```

   If Firebase reports an IAM or API error, share its error text without credentials. The Google account running the deployment needs permission to deploy second-generation functions, enable Firebase-managed APIs, manage Cloud Scheduler and Secret Manager, and create Firestore indexes. Review any existing indexes individually if the CLI asks about deleting them. The script avoids deployment of the shared Firestore rules. The repository’s rules add an explicit denial for `/rtl/**`, already denied under the current default-deny rules. Confirm the live rules have no broad recursive grant before launch. If live rules were edited outside the repository, preserve those edits when applying the explicit RTL rule.
4. In [Firestore Indexes](https://console.firebase.google.com/project/micrommo-77c6e/firestore/indexes), wait for the new indexes to finish building. In [Cloud Scheduler](https://console.cloud.google.com/cloudscheduler?project=micrommo-77c6e), run `firebase-schedule-rtlTick-us-central1` once, then check its latest execution and the Functions log. Future jobs run every five minutes with retries. If a run is interrupted, use **Force a job run** again. An account with the `rtlAdmin` custom claim can also invoke `rtlRecover`.
5. After the backend and rules are verified, merge the GitHub pull request. Pages still deploys from root on `main`. Open [The Rec Club](https://levigrammer21.github.io/therecclub/) on your phone and sign in. Found a franchise, check that it has 53 players, play a practice exhibition and open its report. Confirm Greenside Golf and Backyard Bounty still load. Signed-in testing uses a real Rec Club account and creates a permanent franchise.

## Runtime and persisted records

- The web app authenticates through the existing `store.mjs`. `rtlApi` revalidates the associated Rec Club profile. No browser writes are permitted to RTL’s game records.
- Firestore stores isolated collections under `rtl/v1`. Active players and depth charts are bounded by the roster; reserve copies, training, reports, ledger, transfers, standings and packs have independent documents. The catalog is calculated on demand from identity IDs. The catalog digest is tested so an update cannot silently rename or rerate an identity.
- Official kickoff times are Central time. Monday through Thursday at 8 p.m. are regular games. Saturday at noon is the first playoff round, including survival games. Saturday and Sunday at 8 p.m. are semifinals and championship. Equal playoff finish bands are resolved by regular season seed.
- The server blocks official input edits once that franchise’s fixture is due, stores the simulation seed and input snapshot, then commits stats, money and game results together. Fixture state, input locks, a scheduler lease and reward outcome markers support safe retry. Match events are stored in bounded groups under `eventChunks`.
- Regular-season tiebreakers are win percentage, considered among equal records. Head-to-head is the tied teams’ win totals against each other if they all met. If the tie group is incomplete, head-to-head is omitted. Next comes average opponent win percentage, point differential limited to ±21 per game and franchise ID ascending.
- Market fees round up to the nearest whole dollar. Founding players can be sold after three completed sessions. Players in training or listed on the market cannot take the field. If depth does not cover a role, the simulator rates available out-of-position players, then uses replacement-level emergency participants.

## Validation

```bash
npm ci --prefix rtl
node --test verify.mjs garden-check.mjs rtl/tests/functional.test.mjs
node rtl/tests/balance.mjs 10000
node rtl/tests/ecosystem.mjs 52
node rtl/tests/ecosystem.mjs 52 --market
npx --yes firebase-tools@15.37.0 emulators:exec --only firestore,auth --project demo-rtl 'node rtl/tests/emulator.mjs'
```

The Auth/Firestore emulator verifies token-derived identity, Rec Club profile requirements, direct-write protections and authoritative transactions. It runs the callable’s handler directly so Auth and Firestore work in CI environments that disallow the Functions emulator’s Unix socket. Production validation still needs the real Cloud Scheduler and the deployed HTTPS callable.

## Files

| Added or modified | Purpose |
| --- | --- |
| `rtl/catalog.mjs`, `rtl/engine.mjs`, `rtl/league.mjs` | Player generation, football simulation, competition and balance |
| `rtl/repository.mjs`, `rtl/service.mjs`, `rtl/firebase.mjs` | Server persistence, transactions, scheduled processing and account gates |
| `rtl/ui.mjs`, `rtl/style.css`, `rtl/art.mjs`, `img/rtl-stadium.webp` | Football screens, original modular portraits and logos, stadium artwork |
| `rtl/package.json`, `rtl/package-lock.json`, `rtl/deploy.sh` | Firebase Functions dependencies and deployment |
| `rtl/tests/*`, `rtl/BALANCE.md`, `rtl/CHANGELOG.md` | Validation, results and release notes |
| `app.mjs`, `club.mjs`, `index.html`, `sw.js` | Shared hub route, football tile, cached web assets |
| `firebase.json`, `firestore.rules`, `firestore.indexes.json`, `.gitignore` | Scoped deployment, football rules, indexes and local tooling ignores |
