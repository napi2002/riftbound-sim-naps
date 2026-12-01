# Tier list, 2026-12-01 (adjusted to real results)

23 decks, round robin at AI level 8 (10,120 games, engine 8a4599c). Real results: post-ban: Budapest Showdown + Riftbound Showdown Manila, 28-29 Nov 2026 (riftbound.gg report).

Raw simulator vs real: Spearman 0.43, mean absolute error 11.5 points. Adjusted (each deck predicted by a model fitted to the others): Spearman 0.63, error 4.9 points.

The adjustment corrects two measured biases of the simulator: its win rates are spread much wider than real ones, and it overrates decks built on big units (quant/adjust_tierlist.py). Tiers by adjusted win rate: S 58%+, A 53-58%, B 48-53%, C 43-48%, D below 43%. Includes the Ezreal fixes of Dec 1.

| Tier | Deck | List | Adjusted | Simulated | Real post-ban (matches) |
|---|---|---|---|---|---|
| S | Master Yi | Budapest Showdown 3rd of 545 · post-ban | 60.7% | 70.2% | 62% (112) |
| S | Kai'Sa | Budapest Showdown 10th of 545 · post-ban | 58.7% | 69.7% | 58% (265) |
| S | Ornn | Budapest Showdown 1st of 545 · post-ban | 58.4% | 49.8% | 61% (87) |
| A | Fiora | Convergence IV 115th of 272 | 57.7% | 67.7% | 38% (16) |
| A | Sett (Kingpin) | Stuttgart Regional 23rd of 315 | 57.7% | 67.4% | 60% (93) |
| A | Sett | Budapest Showdown 23rd of 545 · post-ban | 57.3% | 63.3% | 60% (93) |
| A | Evelynn | Budapest Showdown 19th of 545 · post-ban | 56.8% | 61.8% | 52% (401) |
| A | Irelia | Budapest Showdown 2nd of 545 · post-ban | 55.7% | 36.2% | 60% (180) |
| A | Azir | MFG's $2k Top 8 (Nov 22) | 55.3% | 34.4% | 59% (129) |
| A | Rengar | LDXP Sacramento 8th of 755 · post-ban | 55.2% | 66.8% | 55% (365) |
| A | Volibear | Convergence IV 116th of 272 · post-ban | 54.8% | 75.7% | no data |
| A | Riven | Budapest Showdown 13th of 545 · post-ban | 53.1% | 53.0% | 53% (262) |
| B | Nasus | Budapest Showdown 6th of 545 · post-ban | 52.3% | 43.9% | 53% (345) |
| B | Vex | Budapest Showdown 24th of 545 · post-ban | 52.1% | 53.3% | 57% (428) |
| B | Rek'Sai | Singapore RQ 30th | 52.0% | 42.4% | 47% (104) |
| B | Kennen | Budapest Showdown 12th of 545 · post-ban | 51.0% | 39.7% | 59% (222) |
| B | Akali | Budapest Showdown 9th of 545 · post-ban | 49.5% | 34.8% | 51% (193) |
| B | Mordekaiser | LDXP Sacramento 89th of 755 | 49.5% | 52.3% | 48% (255) |
| B | LeBlanc | Budapest Showdown 25th of 545 · post-ban | 49.3% | 56.5% | 51% (317) |
| B | Ezreal | Convergence IV 6th of 272 | 48.1% | 26.6% | 45% (51) |
| C | Orianna | LDXP Sacramento 132nd of 755 · post-ban | 47.0% | 36.1% | 44% (273) |
| C | Seraphine | LDXP Sacramento 106th of 755 | 46.3% | 26.7% | 30% (167) |
| D | Jayce | LDXP Sacramento 191st of 755 · post-ban | 39.0% | 21.8% | 41% (114) |

Fiora's real number rests on 16 matches and Volibear has no post-ban data, so their tiers are the model's guess.
