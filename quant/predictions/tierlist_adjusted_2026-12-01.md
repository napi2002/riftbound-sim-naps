# Tier list, 2026-12-01 (adjusted to real results)

23 decks, round robin at AI level 8 (10,120 games, engine 3fee7a7-dirty). Real results: post-ban: Budapest Showdown + Riftbound Showdown Manila, 28-29 Nov 2026 (riftbound.gg report).

Raw simulator vs real: Spearman 0.45, mean absolute error 11.9 points. Adjusted (each deck predicted by a model fitted to the others): Spearman 0.61, error 4.6 points.

The adjustment corrects two measured biases of the simulator: its win rates are spread much wider than real ones, and it overrates decks built on big units. Weighted ridge regression of real win rate on simulated win rate, unit share and average unit Might (quant/adjust_tierlist.py). Tiers by adjusted win rate: S 58%+, A 53-58%, B 48-53%, C 43-48%, D below 43%.

| Tier | Deck | List | Adjusted | Simulated | Real post-ban (matches) |
|---|---|---|---|---|---|
| S | Master Yi | Budapest Showdown 3rd of 545 · post-ban | 61.0% | 71.4% | 62% (112) |
| S | Ornn | Budapest Showdown 1st of 545 · post-ban | 58.5% | 50.8% | 61% (87) |
| S | Fiora | Convergence IV 115th of 272 | 58.1% | 69.0% | 38% (16) |
| A | Sett (Kingpin) | Stuttgart Regional 23rd of 315 | 58.0% | 68.6% | 60% (93) |
| A | Evelynn | Budapest Showdown 19th of 545 · post-ban | 57.5% | 63.7% | 52% (401) |
| A | Sett | Budapest Showdown 23rd of 545 · post-ban | 57.3% | 63.9% | 60% (93) |
| A | Kai'Sa | Budapest Showdown 10th of 545 · post-ban | 56.5% | 63.3% | 58% (265) |
| A | Azir | MFG's $2k Top 8 (Nov 22) | 55.9% | 35.7% | 59% (129) |
| A | Irelia | Budapest Showdown 2nd of 545 · post-ban | 55.8% | 37.2% | 60% (180) |
| A | Volibear | Convergence IV 116th of 272 · post-ban | 55.5% | 75.8% | no data |
| A | Rengar | LDXP Sacramento 8th of 755 · post-ban | 55.4% | 67.8% | 55% (365) |
| A | Riven | Budapest Showdown 13th of 545 · post-ban | 53.7% | 54.5% | 53% (262) |
| B | Nasus | Budapest Showdown 6th of 545 · post-ban | 52.6% | 44.3% | 53% (345) |
| B | Rek'Sai | Singapore RQ 30th | 52.3% | 44.2% | 47% (104) |
| B | Vex | Budapest Showdown 24th of 545 · post-ban | 52.2% | 53.5% | 57% (428) |
| B | Kennen | Budapest Showdown 12th of 545 · post-ban | 51.2% | 40.8% | 59% (222) |
| B | Mordekaiser | LDXP Sacramento 89th of 755 | 49.6% | 53.2% | 48% (255) |
| B | Akali | Budapest Showdown 9th of 545 · post-ban | 49.5% | 35.0% | 51% (193) |
| B | LeBlanc | Budapest Showdown 25th of 545 · post-ban | 49.5% | 57.0% | 51% (317) |
| C | Seraphine | LDXP Sacramento 106th of 755 | 46.1% | 26.4% | 30% (167) |
| C | Orianna | LDXP Sacramento 132nd of 755 · post-ban | 45.8% | 32.2% | 44% (273) |
| C | Ezreal | Convergence IV 6th of 272 | 45.7% | 19.9% | 45% (51) |
| D | Jayce | LDXP Sacramento 191st of 755 · post-ban | 40.4% | 21.8% | 41% (114) |

Fiora's real number rests on 16 matches and Volibear has no post-ban data, so their tiers are the model's guess.
