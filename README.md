# WANTED 3.4 — Neon Night

**[Play WANTED in a desktop browser](https://ferro-ai26.github.io/WANTED/)**

Drive a neon taxi through six districts, dodge patrols, and choose between the getaway and one last haul. Starting at level 26, Downtown burns for as long as you can keep driving.

For offline play, download the root `index.html` and open it directly in your browser. The game embeds the music, effects, graphics and code. It works offline. The two leaderboards save in the browser's local storage when available. Keep using the same browser profile and file location for the most reliable access to scores. A different download location can have a separate set of local scores.

## Top 20 leaderboards

On the [official game site](https://ferro-ai26.github.io/WANTED/), open **Leaderboards** to see the global Top 20. Anyone can browse the boards without signing in. Sharing a run creates an anonymous driver profile in this browser. Scores from [3.3](https://github.com/Ferro-ai26/WANTED/tree/v3.3.0) stay local. The offline and playtest files never connect to Supabase.

- **High Scores** ranks by points, then completed levels. **Most Wanted** ranks by completed levels, then points. Clear at least one level to enter Most Wanted. Both boards break further ties by shortest driving time, most takedowns and earliest result.
- Choose **Save & share** at the end of a normal run to compete using a nickname. Your two personal bests can come from different runs. Each record keeps the name you entered for that run. Your identity is tied to your browser profile. Clearing site data or closing a private session can remove access to that driver. Names are public and can be used by more than one player.
- Choose **Save locally only** to keep your run in this browser. Esc saves locally as ANON. If the network drops during sharing, use **Retry** on the results screen before starting another run. Local scores still work.
- In **Leaderboards**, use Left and Right to switch rankings, G and L for global and local, and Up, Down or Page keys to scroll. Your own global rank appears below the table even outside the Top 20. Reselect Global to refresh.

[Preview the global leaderboard with sample scores](docs/leaderboards-example.jpg)

## Driving

Tap an arrow or WASD. The taxi stays centered and keeps moving until blocked. Tap early to queue a turn or tap back to reverse. Press Esc to pause, M to mute and F for full screen.

- White lines build points and fill the exit goal. Each ten lines adds a multiplier up to ×5. A hit or combo timeout breaks the multiplier. Uninterrupted collection without losing a heart earns extra lives.
- Green bundles add $100 to the garage wallet. You can keep collecting after the exit opens.
- Orange bolts give temporary HOT speed and automatic fire. The clock beside the taxi shows seconds remaining to the next tenth. It turns red for the final 1.5 seconds. Each takedown within six seconds of the last raises the reward from 200 up to 1,000 points.
- Reach the white line goal in each section to unlock a green gate. The green gate leads to the next section or the final exit. Use the blue gate to go back. The pause screen shows lines and cash in every section. You visit the garage once per completed level.
- Escape for 500 points times the level. Losing no hearts adds the same amount. Every line and bundle in the level earns another 1,000 times the level. Orange bolts are optional.

## Close calls

The game checks the shape of both cars throughout each 60 Hz movement step. The rounded collision area sits just inside the bodywork. This includes rotation, queued turns, late corrections, reversals and the tunnel seam. Headlights, neon and trails are cosmetic.

- **SAFE** shows a cyan ring and a countdown in the footer. You can drive through police during the two-second starting window, a brief gate crossing, the three-second jail-card return and the protection period after a hit. Armor extends the last of these to 3.6 seconds.
- **HOT** takes priority on the display and allows contact without damage. SAFE time keeps counting down underneath it. A shield absorbs an otherwise damaging contact before a heart is spent.
- A pileup consumes at most one shield charge or one heart during the protection window. Protection counts down only when you drive.
- In Test Mode, press **C** while driving or ready to show the collision outlines. Press C again to hide them. Police outlines are red. The taxi outline is yellow when vulnerable, cyan during SAFE and orange during HOT.

## City routes

| Levels | District | Sections per level | Tiles per section | Available cash per level |
| --- | --- | ---: | --- | ---: |
| 1–5 | Downtown | 1 | 37 × 21 | $1,300 |
| 6–10 | Redline | 2 | 41 × 21 | $1,500 |
| 11–15 | Waterfront | 3 | 45 × 21 | $1,900 |
| 16–20 | Industrial | 3 | 45 × 21 | $2,100 |
| 21–25 | Midnight Heights | 4 | 45 × 21 | $2,100 |
| 26 onward | Downtown Inferno | 4 | 45 × 21 | $2,100 |

The same level and section always have the same streets, pickup locations and initial police positions. The routes, cash, and starting positions match version 3.2. Levels 1–8 have three HOT pickups per section. All subsequent levels have four. Surplus bolts from the older build are now white lines. The line goals rise more gradually as the taxi gets faster, with some relief per section when the fourth section opens. For the measurements and test setup, see [the balance report](BALANCE.md). Each return visit preserves your progress. After the skyline sequence at level 26, the city stays on fire for the rest of the run. Rooftop flames, smoke, embers and emergency lights are scenery. Police pressure continues to rise through better sight, coordination, sustained pursuit and quicker recoveries. There is no final level.

## Garage

Choose with Up and Down or click a row. Enter installs the selected upgrade. N starts the next level. After unlocking Kingpin, press V or click View upgrades to inspect the finished build. Cash, upgrades and hearts carry between levels and reset with a new run.

A standard run starts stock with three hearts. Each part has four tiers. You can buy multiple tiers at one stop, one at a time, as long as you can pay for the next one. The fraction and bars show the installed tier. The price on the right is for the next tier. Installing all 28 upgrades unlocks the Kingpin finish, extra hearts, a shield and a HOT start.

| Upgrade | Tier 1 | Tier 2 | Tier 3 | Tier 4 | At maximum |
| --- | ---: | ---: | ---: | ---: | --- |
| Engine | 300 | 700 | 1,200 | 2,100 | 20% faster |
| Firepower | 400 | 800 | 1,400 | 2,400 | 3 damage |
| Range | 200 | 500 | 1,000 | 1,700 | 17 tiles |
| HOT battery | 400 | 800 | 1,400 | 2,300 | 2 additional seconds |
| Armor | 400 | 850 | 1,450 | 2,500 | 3.6 seconds of protection |
| Combo system | 200 | 500 | 1,000 | 1,700 | 9 seconds |
| Cash magnet | 300 | 600 | 1,000 | 1,700 | 1.5 tiles |

Upgrades cost $29,800 in total. Each of the first five levels contains 13 bundles. Levels 6–10 contain 15, levels 11–15 contain 19, and later levels contain 21. Collecting every bundle lets you finish the upgrades after level 18. With cumulative collection rates of 80%, 60% and 40%, the first affordable levels are 22, 28 and 40.

## Kingpin shop

Install all 28 ranks to unlock the shop. The classic and gold finishes are interchangeable for free. Before level 26, an extra heart starts at $3,000 and rises by $1,000 per purchase up to $7,000. A one-hit shield costs $2,000 and a three-second HOT start costs $1,500.

Tier II becomes available in the garage before level 26, or as soon as you finish the upgrades in a later garage.

| Item | Cost | Effect |
| --- | ---: | --- |
| Extra hearts II | $5,000–$9,000 | Add two hearts up to seven. Price rises by $1,000 per purchase. One missing heart costs half the current pair price. |
| Shield II | $3,500 | Block two collisions before you lose a heart. |
| HOT reserve II | $2,500 | Start the next level with six seconds of HOT time. |
| Get Out of Jail Free | $7,500 | Carry one card until you use it after arrest. |
| Combo insurance | $1,500 | Protect one active line combo against a timeout or a nonfatal hit. You still lose a heart on an unshielded hit. |

A shield and insurance cover the whole upcoming level, including return trips, until their charges run out. They expire on level completion. Hearts and an unused card carry between levels.

## Arrest and return

When the last heart is lost, the arrest scene shows your wrecked taxi with its installed parts. Press Enter or Space after one second to skip, or let it play. With a card, choose Use card or End run with the mouse or arrow keys and Enter. The choice stays on screen until you decide.

Using the card returns the taxi to the center intersection of the current section with one heart. The streets, gates, pickups, police positions and damage, taxi upgrades, wallet and score persist. HOT time, projectiles, pursuit and streaks reset. Press an arrow or WASD when ready. Three seconds of protection begin when you start driving. Ending the run goes to record entry for qualifying scores. Voluntary retirement skips the arrest.

## Testing edition

The public build excludes the testing menu. In a separate testing build, turn on Test Mode from the main menu, enter a level, and choose Stock, Suggested or Maxed. Suggested spends 75% of the prior levels' cash under their normal tier rules. You can edit the taxi in the garage before the chosen level. Test Mode provides unlimited cash. All test results bypass both rankings. Turn off Test Mode to return to standard play. Reloading also turns it off.

For a quick test, select **26** and **Maxed**, then open the garage. Select Get Out of Jail Free and equip it for free. Use **Preview arrest** or P for an illustration preview that returns to the garage without using the card. Press N to start, drive, pause with Esc and choose **Test final hit** to try the real card decision. This test command discards shield charges and remaining hearts.

## Source and checks

From the repository root, run `node src/build.cjs` to rebuild the standalone Pages file. Pages serves the repository root on `main`. The browser scripts use Playwright with Chromium. The database tests use an isolated PostgreSQL instance through PGlite. Run these commands in the repository root with Node.js 22 or newer to prepare and check the release.

```sh
npm ci
npx playwright install --only-shell chromium
npm run build
npm test
npm run test:browser
node src/public-test.cjs
```

To check the testing edition and gameplay, run the following from the root.

```sh
cd src
node build.cjs --test
node check.cjs
node collision.cjs
node progression.cjs
node balance.cjs
node economy.cjs
node mechanics.cjs
node simulate.cjs
node inferno-test.cjs
node verify.cjs
node practice-test.cjs
node playtest.cjs
node inferno-browser.cjs
node collision-browser.cjs
```

The map checks generate 3,965 sections across 1,000 levels twice. Balance checks include full sweeps, backtracking and cash progression. The route simulation gives repeatable estimates of driving times. The Inferno checks cover shop prices and eligibility, consumable lifetimes, exact restoration of the current section, and score entry after each arrest choice. The browser tests use offline contexts and scripted scenarios to exercise upgrades, effects, transitions, controls and score isolation.

See [Leaderboard setup and release checks](supabase/README.md) for the shared service. The [original release](https://github.com/Ferro-ai26/WANTED/tree/original-pages-7eaa94a) is preserved in Git.
