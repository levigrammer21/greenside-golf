# Release verification

## Automated golf model

`node --test verify.mjs garden-check.mjs` covers the golf release and the shared Rec Club app.

| Area | Verified |
|---|---|
| Starter layouts | All three courses have 18 legal tees and cups and short transitions between holes. The test also covers the original layouts available to saved rounds. |
| Shots | Club carry and dispersion, full and partial wedges, cup capture between roll updates, Lakeside 18 tree risk and clearance, lie effects, water relief, out of bounds, putting pace and tap-ins. |
| Rounds | Deterministic shot outcomes and completed nine- and eighteen-hole scoring fixtures. |
| Publishing | Eight-hole rejection, nine-hole publication, selection and order for fifteen-hole drafts, eighteen-hole publication, and cosmetic versus gameplay record categories. |
| Solo tour | Persistent fifteen-pro field, cuts, all 32 events, champion, history and the start of season two. |
| Multiplayer | Two-player gate, fourteen persistent NPCs, frozen conditions and deterministic NPC cards, duplicate submission rejection. |
| Leagues | Working stroke, match and Stableford scoring. Two scramble teams completed nine holes with asynchronous teammate shots. |

## Browser and Firebase emulator

- At a 390 px phone viewport, exercised golfer-origin pullback, idle preview hiding, cancellation, the whole-course map, shot release, round reload and resume, terrain and elevation painting, tree placement, undo and redo, draft reload, hole validation and playtest.
- With two separate Chromium sessions, exercised account creation, sign-out and sign-in, username setup, friend requests, course publishing and lookup, featuring, course revision history, record notifications, private-account access denial and saved golfer progression.
- One human score left the next round locked. The second opened it. A simultaneous pair of submissions advanced the shared event once. A duplicate submission left standings unchanged.
- Official player records and notifications survived reload and duplicate save attempts. The course revision reopened using its original version.

## Live Firebase and launch checks

- Confirmed the live project and Google sign-in display name are **The Rec Club**. The web app nickname is **Greenside Golf**.
- Confirmed the email/password and Google sign-in providers were enabled. Published and verified the live Greenside rules.
- The production GitHub Pages URL and its authorized Firebase hostname depend on the repository you publish. Live Google OAuth and a complete round on a physical phone are launch checks.
- The alternate league formats were verified at the scoring and round-state level. A full hosted four-person scramble remains a launch check.
