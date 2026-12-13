# WANTED 3.3 playtest notes

## What changed

The old collision rule checked whether two centers were closer than 0.58 tile at the end of a tick. In a reproducible level 30 intersection pass, the closest sampled distance was 0.629 tile. The taxi overlapped a patrol car and took no damage.

Version 3.3 follows two rounded vehicle bodies through each movement step, checking both positions at the same instant. Each body is 0.96 tile long and 0.50 tile wide, inset from the painted body. The test follows the car's rendered angle through the turn, the two legs of a corner and the steering assist that corrects a late turn. A tunnel transition uses the short path around the map. A police respawn cannot hit the taxi along the teleport path.

The intersection now costs one heart. A second regression case checks a collision that lasts for only part of a turn. Increase the following distance slightly, and the taxi escapes cleanly. The independent dense-sampling test matched all 3,000 generated pairs of moving and rotating cars, including 1,019 contacts and 1,981 misses. The test also follows each leg of a turn through a junction. See `collision.cjs` for the cases and numerical tolerances.

## Tuning decisions

- The early game keeps its initial three hearts, prices, speed, target percentages and supply of power-ups. Ranks and purchases reset with each fresh run.
- Starting at level 9, each section has four HOT bolts. The old fifth and sixth bolts have become lines. Keeping their original candidate positions preserves cash routes across versions.
- HOT time tapers smoothly from 5.5 base seconds in level 1 to 3.8 at level 20, about 3.55 at level 30 and eventually approaches 2.7 in endless play. A fully upgraded battery still adds two seconds. The stronger garage reserve still gives a six-second start.
- The white-line quota reaches 68% in level 20, eases to 64% when the fourth section arrives at 21, rises to 74% at 30 and approaches 82% in endless play. There is one garage after the last section.
- A complete set of parts still costs $29,800. With every available bundle, the wallet earns $27,700 through level 17 and $29,800 through level 18, before spending. At 80%, 60% and 40% cumulative collection, the full set becomes affordable at levels 22, 28 and 40. These thresholds include all parts but exclude post-build perks.
- The map comparison covered 3,965 sections across 1,000 levels. Every road, spawn, exit, return gate, police start and bundle location matched the previous release.

## Before and after

The results come from simulated play. Human driving times and completion rates will vary. Each build ran six route seeds for each of three driving profiles, stopping at arrest or after level 60. The table includes only the same profile, seed and level when both builds completed it. Time covers driving, excluding menus, garage visits and cinematics. HOT percentage is the share of driving ticks starting in HOT. Protected time counts HOT or temporary immunity once, excluding unused shield charges. Hits count hearts lost before extra hearts are awarded.

| Levels | Matched clears | Seconds 3.2 → 3.3 | HOT 3.2 → 3.3 | Protected 3.2 → 3.3 | Hits per level 3.2 → 3.3 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1–5 | 90 | 26 → 26 | 29% → 28% | 38% → 37% | 0.1 → 0.2 |
| 6–10 | 90 | 51 → 51 | 37% → 38% | 46% → 48% | 0.8 → 1.0 |
| 11–15 | 89 | 69 → 70 | 46% → 45% | 56% → 56% | 1.8 → 2.0 |
| 16–20 | 85 | 68 → 73 | 58% → 52% | 68% → 64% | 1.9 → 2.6 |
| 21–25 | 85 | 88 → 92 | 67% → 56% | 76% → 70% | 2.5 → 3.9 |
| 26–30 | 76 | 87 → 93 | 72% → 57% | 80% → 73% | 2.4 → 4.5 |
| 31–40 | 141 | 89 → 97 | 72% → 55% | 82% → 72% | 2.0 → 4.7 |
| 41–60 | 237 | 91 → 101 | 73% → 53% | 82% → 72% | 1.8 → 5.1 |

All 18 drivers in 3.2 cleared level 60. In 3.3, 17 cleared level 25, 15 cleared level 30, and 11 cleared level 60. Drivers choose their turns at full simulation speed. The rush, mixed and cash-focused profiles look ahead two, four and six tiles respectively. These profiles vary in avoidance as well as cash collection.

In a separate 3.3 comparison, all three profiles looked four tiles ahead for police. The six drivers targeting all cash finished buying upgrades at levels 18–19. The mixed drivers finished at levels 24–26. Three rush drivers got the full build at levels 26–27, and three were arrested before completing it. Two rush, three mixed and two cash-focused runs cleared 60. The sample is small. It supports the tradeoff between getting upgrades sooner and taking longer routes. It does not establish a single best strategy.

## Try it in the browser

Turn on Test Mode, choose level 21 and select Maxed. Press C to see the contact outlines. Take a turn across a patrol's path once the SAFE countdown expires. Try the same turn during HOT or SAFE. A shield should block one hit at a time, and the protection countdown should pause when you pause the game.

## Reproduce

Run these from the 3.3 source directory. The comparison uses a copy of the original 3.2 engine in a sibling directory. The collision and current-build tests run on their own.

```sh
node collision.cjs
node simulate.cjs engine.js 6 60 v33.json
node simulate.cjs engine.js 6 60 controlled.json --same-lookahead
node simulate.cjs ../wanted-v3.2/engine.js 6 60 v32.json
node progression.cjs ../wanted-v3.2/engine.js v32.json v33.json
```

The simulator's end-of-run table counts all attempts, including partial levels. The comparison script uses matched clears for the table above.
