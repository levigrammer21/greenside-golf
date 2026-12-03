# The Rec Club

[Play The Rec Club](https://levigrammer21.github.io/therecclub/). The club includes Greenside Golf, Backyard Bounty, Road to the League, and Critterforge. Golf includes exhibition, a property workshop, 32-event professional seasons, and asynchronous careers and leagues.

## Backyard Bounty

Open **Garden → Patch Notes** to read each Backyard Bounty release from 4.0.0 onward.

Use **Back** at the top of a menu to return to the previous screen. **Storage** holds seeds and harvests outside your active inventory. Lock items from their details to protect them from being used or sold. **Farm Stand → Manage harvests** lets you select multiple stacks, including mutated crops, to sell or move. The seed-splicing screen shows all four genes for both parents and for the resulting seeds.

Tap an empty bed on the walkable map to choose a seed. Tap a ripe plant to see its size, mutations and value, then harvest it or lock it against bulk picking. The bed buttons open the same menus. Drag to pan and pinch to zoom. On a keyboard, focus the map and use arrow keys or WASD. The **Controls** button lists these shortcuts in game.

**Light on the Creek** begins after your first interaction in the garden. The music note toggles the soundtrack separately from the speaker for sound effects.

Each player starts with one bed and can buy the next bed individually. Sell produce, fill rotating farm stand orders, claim goals, or collect sales from the Player Shop. Buy seeds and eggs, improve a bed with compost, or decorate the garden. The Breeding Board in the Greenhouse has starter lessons and three weekly orders. Seed and breeding companions improve the chance of an extra seed. Pick a crop and use **Make Seed** in the Basket to turn one picked crop into two or three seeds.

Crops and eggs advance while you’re away. Open the Weather Guide from the weather badge. While you’re in the garden, each weather window can add a mutation even to a ripe plant. Mutations can stack. The Weather Guide previews the next two windows. Mark a ripe bed **Leave for the Storm** to protect it from bulk pickup. A return summary highlights newly ripe crops and ready eggs. Open the Pet Lodge for egg odds and the collection panel. Each hatch has an independent 1% chance of a shiny variant. Up to six pets can be outside, and the follower provides its perk.

Open the **Barnyard** from the map or garden tools to buy animals, collect products, and breed adults of the same species. Open **Manage herd** to compare traits and sale prices, protect favorites with Keep, and review sales of selected livestock. The creek dock has a timing-based fishing game with eighteen species, personal catch records, and shared leaderboards for both weight extremes. Sell your catches and animal products or turn them in at **Town Orders**.

Open **Sell seeds** in the Seed Tin or Seed Shed. Use the spare-common shortcut to keep the best plain seed of each crop, or select seeds by crop. The planting menu lists every seed and its mutations. Toggle sound effects with the speaker button on the map. Apply fertilizer from a growing crop’s details for a higher mutation chance on that harvest. Hire farmhands in the Garden or Barnyard tools and pay hourly wages while your garden is open. Pause any hand from the Farmhands panel, and choose which pens the breeder can work in.

The **County Fair** runs in four-week seasons with crop, livestock, and fishing events. Hit a weekly target for a personal ribbon. Your best three weeks count toward shared standings. After judging ends, claim your award and choose up to three to show on your farm. Open the **Breeding Book** in the Barnyard to found a line at generation 3 and 90 quality, or contribute goods and coins to restore the **Creek Mill** together.

Open **Garden Designer** to place newly unlocked beds and move beds, paths, and decorations on the grid. You can also store decorations and paths for reuse. Put harvested specimens in **Showcase Beds** to preserve their size, coloring, and mutations for visitors. The **Tackle Shop** sells bait and stronger rods. Difficult fish need multiple timed pulls, and order progress appears as you gather matching items.

The Pet Lodge has three incubator slots. The first is included, and the second and third are coin upgrades. **Christmas in the Creek** runs through December 30, 2026, Central time. Earn Jingle Bells from daily errands and redeem them for seasonal seeds, decorations, or Snowglobe Eggs. Redeemed items stay in your inventory after the market closes.

Use **Find a crop**, **Starred only**, or the **Compare** buttons in the Seed Tin to manage seed lines. Sell directly after splicing or from a seed comparison. During the Christmas event, snow, candy squalls, and rare Santa flyovers can give planted crops holiday mutations while you play.

Browse Rec Club accounts in **Friends**. Open the weekly **Club Order** from Friends or the Farm Stand. Each contributor can claim a reward once the shared order is filled. The **Player Shop** buys and sells seeds and pets with coins, with a 10% fee on player sales. The **Crop Records** screen ranks the best single harvest value per crop. The current season starts at `/greenside/platform/gardenSeasons/long-haul-2026`. The first season's progress remains in its original documents.

The **Stalk Market** is in the Farm Stand. Three stocks change price every 15 minutes. Orders use game coins and charge a 6% fee on each purchase and sale. The **Fertilizer Hand** is in Farmhands. Assign a fertilizer to each bed you want treated. The hand buys one dose per growing cycle at the regular price while your garden is open. The Seed Shed marks seasonal seeds, bred lines, and mutations as **Unique** when you sell. Plain rare seeds have a **Seed Shed rotation** label.

## Critterforge

Choose **Critterforge** in The Rec Club to recruit a party, explore Hearthcross’s twelve dungeons, and discover fusions. Two level-30 creatures can fuse into one permanent offspring. The Sanctuary tracks your creatures, the Library records discoveries, and the Arena uses saved formations from other Rec Club members. Practice mode saves locally. Your Rec Club account unlocks cloud sync, companions, and the Arena.

[Critterforge play, testing, and release guide](./critterforge/README.md)

## Publish from your phone

1. Extract the ZIP and create a GitHub repository. Upload the contents of the ZIP to the repository root. Keep the images inside `img/`.
2. In your repository, open **Settings → Pages**. Choose **Deploy from a branch**, select `main` and **/(root)**, then save.
3. Open the Pages URL GitHub provides. The root page is `index.html`. There is no build step.
4. In the [existing Firebase project](https://console.firebase.google.com/project/micrommo-77c6e/settings/general), open **Authentication → Settings → Authorized domains**. Add the hostname from your Pages URL, such as `your-username.github.io`. For a custom domain, add its hostname as well. The authorized domain field takes the hostname without the repository path.
5. Verify sign-in with two accounts. Use one to create a multiplayer career and the second to join by invite code. The commissioner opens the first event when both golfers are in the lobby.

[GitHub Pages deployment instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [Firebase Google sign-in instructions](https://firebase.google.com/docs/auth/web/google-signin)

## Firebase

The project display name is **The Rec Club**. The registered web app is **Greenside Golf**. The project ID is `micrommo-77c6e`. Email/password and Google are enabled in Authentication.

Cloud data lives under `/greenside/platform`. The client uses the web app configuration in `store.mjs`. The web configuration identifies the project. Firestore Security Rules enforce access. Existing Firebase sign-in accounts can create a Rec Club username using their existing credentials.

The Greenside rules are already published on this project. For future updates, replace the `match /greenside/platform { ... }` block inside the existing database-level rules. A clean project can use the entire `firestore.rules` file. Firestore’s automatic single-field indexes are sufficient for the shipped queries. `firestore.indexes.json` lists the custom index requirements.

[Firestore rules structure](https://firebase.google.com/docs/firestore/security/rules-structure)

## Play

- Select a club from the bag or use the plus and minus buttons.
- Start on your golfer or ball and drag backward, directly on the course. Aim opposite the drag. The guide shows the flight, landing spread and roll. The cup is ringed while you aim. The tree risk estimate shows how often the selected shot may clip a branch.
- Use wedges to tighten the landing spread and limit roll on short approaches. A shot that rolls through the cup drops in.
- On the green, pull back until the guide reaches the cup and time your release as it sways across the opening. Longer putts sway farther to the side. Tap your golfer inside tap-in range.
- The keyboard also supports arrow keys for power, Enter to strike and Escape to cancel while the course canvas has focus.
- A completed shot saves on the device before the animation. Signed-in rounds sync to Firebase when connected. Local practice saves belong to that device and browser.
- Previous layouts stay available to saved rounds and events. Front-nine, back-nine and eighteen-hole records are separate. Practice and picked-up exhibition rounds are ineligible for official records.

## Greenside courses

Open the full-course map during a round or select a hole from the course overview. All three courses offer front-nine, back-nine and full rounds.

- **Lakeside Country Club** follows wooded ridges, a creek valley and the lake.
- **Cypress Coast Golf Links** runs past Pacific bluffs, tight greens and a finishing hole along the surf.
- **Aurora Headlands** plays across exposed Arctic links, with beach bunkers and a par-three carry to a skerry.

## Build a course

Create up to three properties under **My Courses**. Choose a terrain brush and paint with one finger. Pinch to zoom or use the Map tool to pan. Add a tee and cup under **Holes**, set par and check the publishing preview. Nine through seventeen valid holes can open as a selected nine-hole layout. Eighteen valid holes open the full layout. A published eighteen-hole property can be your featured course.

Publish a separate snapshot for each revision. Save private drafts while friends play a published version. Gameplay changes receive a new record category. Course name changes and decorative items that leave the playing surface and obstructions intact retain the existing category.

## Compete

- **Professional tour.** Twenty-four regular events, four majors, three playoffs and the Tour Championship. The field starts at sixteen. Majors and selected regular events use a cut after round two. In multiplayer, real friends remain in the field.
- **Stroke play.** Lowest eligible total wins. First-place stroke ties use final nine, six, three and one-hole countback, with exact ties shared.
- **Match play.** Each entrant plays every other entrant hole by hole. A match win earns one point and a tied match earns half a point.
- **Stableford.** Net par earns two points, net birdie earns three, net bogey earns one and net double bogey or worse earns zero.
- **Team scramble.** Each teammate submits one shot from the same lie. The round waits for all active teammates. A holed shot wins, followed by the closest no-penalty finish. Two teams are assigned by alternating join order. Scramble team results count toward league standings.
- **Handicap option.** A field snapshot uses the best 40% of each golfer’s last 20 eligible rounds, scaled to 18 holes. Strokes are distributed in publication order.
- **Private group.** Firebase Auth gates community and competition data. Share competition invite codes with your group. The client simulates golf and trusts the scores submitted by signed-in participants.

## Local checks

Serve the extracted files over HTTP for browser testing. On a computer with Python, run `python3 -m http.server 8080` from this folder and open `http://localhost:8080`. Choose **Practice on this device** for Lakeside Country Club, the workshop and local solo tour. Run `node --test verify.mjs garden-check.mjs` with Node 20 or newer for the golf and garden checks. See [TESTING.md](TESTING.md) for the tested release scenarios.
