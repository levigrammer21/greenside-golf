# Road to the League validation

The main football run used 10,000 deterministic games across ten scenarios. Each scenario ran 1,000 games. Another 1,800 pairs compared specific tactical changes with the same seeds. The test validates both teams’ scores against the event log, 11 distinct players per fielded side, legal play clock and down, possession time and terminal game state. Same-seed tactical pairs can diverge after an early play changes a drive.

| Tactical comparison | Baseline | Changed |
| --- | ---: | ---: |
| Rushing yards allowed by pass-oriented or run-oriented defense | 269.5 | 92.8 |
| Passing yards allowed by run-oriented defense or coverage personnel | 399.3 | 275.2 |
| Sacks with light or heavy blitzing | 3.76 | 4.41 |
| Opponent completion rate with light or heavy blitzing | 45.3% | 46.3% |
| Sacks allowed with weak or strong pass protection | 5.09 | 2.15 |
| Tackles broken by ordinary or specialist backs | 10.3 | 19.8 |
| Passing yards with baseline or enhanced receivers | 335.8 | 520.1 |
| Passing yards against high or low recognition on a play-action test | 282.9 | 412.0 |
| Points with depleted or full depth chart | 0.98 | 16.57 |

Offensive and defensive tactics have measurable tradeoffs. The large receiver and fatigue effects above compare extreme ability and personnel configurations. Those effects should be revisited with human coaching and free-agent decisions in the live league.

## Game production

| Measure | Result |
| --- | ---: |
| Points per team | 22.2 |
| Gross passing yards per team | 231.4 |
| Rushing yards per team | 118.5 |
| Net offensive yards per team | 337.1 |
| Completion rate | 53.1% |
| Turnovers per game | 2.55 |
| Sacks per game | 4.25 |
| Penalties per game | 7.09 |
| Recorded offensive plays per game | 137.2 |
| Overtime | 3.5% |
| 55 OVR wins against the 70 OVR opponent in the tested tactical matchup | 4 of 1,000 |

Situational fatigue, incomplete passes and special teams keep scoring variable. The underdog result confirms an upset can happen with this setup and shows that the tested 15-point talent gap remains steep.

## Simulated year

The 52-season offline run exercised the actual scheduling, rewards, league movements, NPC training, retirement from NPC lineups, reserve listings, and currency transactions. It completed 11,904 official games, 832 promotions, 832 relegations, 411 market sales at an average of $1,363.51, 1,662 NPC training starts and 2,390 NPC replacement signings. Each upper league retained 16 clubs. High School gained additional beginner clubs as needed.

| Season | Avg. NPC OVR | NPC 10th–90th pct. | High School NPC avg. | High School NPCs ≤58 | Modeled human OVR |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 72.22 | 57–86 | 58.38 | 8 | 55–56 |
| 4 | 72.42 | 58–86 | 57.92 | 8 | 57 |
| 12 | 71.83 | 58–85 | 58.75 | 9 | 59 |
| 26 | 71.23 | 59–84 | 59.96 | 8 | 61–62 |
| 39 | 70.97 | 59–83 | 60.18 | 8 | 61–66 |
| 52 | 71.00 | 59–83 | 61.00 | 6 | 61–68 |

The four baseline human agents promoted earned reserve players, trained selectively and sold surplus copies. Three finished in Division III and one in High School. Their official win rates ranged from 43.6% to 50.0%.

A second 52-season run let one manager play two paid exhibitions per week and spend its earnings on up to two market upgrades per week. It reached 61 OVR at week 4, 71 at week 8, 79 at week 26 and 86 at week 52, finishing in Pro with a 163–126 lifetime record. This shows a route to the illustrative year-one target with targeted market recruiting. It also indicates that early roster growth can outpace the suggested curve when many quality NPC listings are available. The second run produced 11,748 official games and 448 sales averaging $1,376.56, with eight beginner High School NPCs after week 52.

NPC balances grew from about $0.91M across 76 teams to $17.18M across 94 teams. This measures the cash source from match earnings under the model. The model cannot estimate live asking-price inflation with organic human trading. No extra NPC currency was issued for promotions. NPCs pay for training, purchases and replacements. NPC training and roster turnover preserve a range of different-strength teams instead of changing ratings before games.

A separate sample of 468,750 reward pulls per league generated 8 Generational players in High School, 44 in DIII, 242 in DII, 497 in DI and 1,403 in Pro. Each published rarity distribution sums exactly to 100%. The four modeled human teams received 865 total cards, including one Elite and no Legendary or Generational cards.

## Release validation

The repository tests cover the catalog digest, roster capacity and duplicates, training, ownership, concurrent purchases, range-limited prices, Central time and DST, challenges, idempotent payouts, reward packs, missed jobs and simultaneous league movements. Existing Greenside Golf and Backyard Bounty suites also pass. Local Firebase Auth and Firestore emulator tests cover the original account gate, protected Firestore paths, official match snapshots and report storage.

Mobile QA exercised franchise creation, 53-player roster, exhibition play, a box score and pack opening. The initial screens fit 360, 390 and 430 CSS-pixel iframe widths. Production verification requires the live Firebase Spark rules and indexes, a Netlify production deployment, a successful scheduled run, and signing in to the deployed Pages app.

## Spark workload estimate

The free-hosting build groups founding and NPC-scouted player stats by their original franchise and roster group in annual documents. Player profiles combine those yearly records with older individual documents. The same copy keeps its history after a transfer. League leaderboards and complete play-by-play reports retain their existing format.

A full inaugural week with eight human franchises and 80 NPCs produced 227 games. The Monday launch and kickoff used 1,354 modeled reads and 1,273 modeled mutations, down from 4,223 and 4,143. The two Saturday playoff windows used 1,411 reads and 1,149 mutations, down from 4,436 and 4,120. The test counts document reads, query responses, and changed documents, including deletes. Production index reads, retries, other games, and player activity add to those totals.

The week’s game reports, snapshots, and event chunks occupied about 4.25 MB of estimated document storage before indexing. This sample projects about 221 MB of those game records after 52 similar weeks. The measured idle tick used seven reads and zero mutations while waiting for a human draft pick. Firestore storage and usage are shared by all three Rec Club games.
