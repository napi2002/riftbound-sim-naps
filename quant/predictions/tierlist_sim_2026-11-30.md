# Simulated tier list, Nov 30 2026: Budapest / Manila decks (AI level 8)

Every deck against every other deck: 23 decks, 40 games per matchup with seats mirrored and shared seeds, 10,120 games, AI level 8.

**Decks.** 12 legends use their best-placed list from the Budapest Showdown (28 Nov 2026, 545 players, top 32 from riftatlas.com): Ornn (1st), Irelia (2nd), Master Yi (3rd), Nasus (6th), Akali (9th), Kai'Sa (10th), Kennen (12th), Riven (13th), Evelynn (19th), Sett (23rd), Vex (24th), LeBlanc (25th). Mordekaiser and Jayce keep their earlier lists: their Budapest lists rely on 6-7 cards the engine doesn't simulate yet. Other legends (Volibear, Rengar, Fiora, Azir, Rek'Sai, Ezreal, Seraphine, Orianna, Sett Kingpin) weren't in the Budapest top 32 and keep their earlier lists. Manila decklists weren't reachable.

**Engine updates for these lists.** New cards simulated: The Good Stuff, Elnuk Herd, Power Nexus, Nasus, Ascended, Retreat, Brittle Steel, Get Excited!, Akali, Deadly Weapon, Momentary Companion, Stalwart Goatherd, Sneaky Deckhand, Hunters' Circle, Clocktower Guardian. Baron Nashor now adds the Baron Pit battlefield and enters there; units can move to the Pit from anywhere. Still unsimulated: Ziggs, Explosive (in Riven).

**Real results** are post-ban: win rate over Budapest + Manila combined (riftbound.gg's tournament report, quant/data/postban_bud_mnl_2026-11.json). Sim vs real: Spearman 0.49 across the 22 decks with real data, 0.62 for the 9 with 250+ matches, mean absolute error 11.4 points. Against the pre-ban data with the pre-ban decks this was about 0.0-0.3.

Tiers by average win rate vs the whole field: S 65%+, A 55-65%, B 45-55%, C 38-45%, D under 38%.

| Tier | Deck | List | Sim WR | 95% CI | Real WR post-ban (matches) |
|---|---|---|---|---|---|
| S | volibear | Convergence IV 116th of 272 · post-ban | 75.7% | 72.7-78.4% | - |
| S | masteryi | Budapest Showdown 3rd of 545 · post-ban | 71.7% | 68.6-74.6% | 62% (112) |
| S | settkingpin | Stuttgart Regional 23rd of 315 | 69.8% | 66.7-72.7% | 60% (93) |
| S | rengar | LDXP Sacramento 8th of 755 · post-ban | 69.5% | 66.4-72.5% | 55% (365) |
| S | evelynn | Budapest Showdown 19th of 545 · post-ban | 67.6% | 64.5-70.6% | 52% (401) |
| S | fiora | Convergence IV 115th of 272 | 67.0% | 63.9-70.1% | 38% (16) |
| A | sett | Budapest Showdown 23rd of 545 · post-ban | 63.2% | 59.9-66.3% | 60% (93) |
| A | kaisa | Budapest Showdown 10th of 545 · post-ban | 61.0% | 57.8-64.2% | 58% (265) |
| A | vex | Budapest Showdown 24th of 545 · post-ban | 56.6% | 53.3-59.8% | 57% (428) |
| A | leblanc | Budapest Showdown 25th of 545 · post-ban | 56.3% | 53.0-59.5% | 51% (317) |
| A | ornn | Budapest Showdown 1st of 545 · post-ban | 55.5% | 52.2-58.7% | 61% (87) |
| B | riven | Budapest Showdown 13th of 545 · post-ban | 51.9% | 48.6-55.2% | 53% (262) |
| B | kennen | Budapest Showdown 12th of 545 · post-ban | 46.1% | 42.9-49.4% | 59% (222) |
| B | mordekaiser | LDXP Sacramento 89th of 755 | 46.0% | 42.8-49.3% | 48% (255) |
| C | reksai | Singapore RQ 30th | 42.3% | 39.0-45.6% | 47% (104) |
| C | azir | MFG's $2k Top 8 (Nov 22) | 41.4% | 38.2-44.6% | 59% (129) |
| C | nasus | Budapest Showdown 6th of 545 · post-ban | 39.3% | 36.1-42.6% | 53% (345) |
| D | orianna | LDXP Sacramento 132nd of 755 · post-ban | 34.2% | 31.1-37.4% | 44% (273) |
| D | akali | Budapest Showdown 9th of 545 · post-ban | 32.0% | 29.0-35.2% | 51% (193) |
| D | irelia | Budapest Showdown 2nd of 545 · post-ban | 28.6% | 25.7-31.7% | 60% (180) |
| D | seraphine | LDXP Sacramento 106th of 755 | 28.6% | 25.7-31.7% | 30% (167) |
| D | jayce | LDXP Sacramento 191st of 755 · post-ban | 24.4% | 21.7-27.4% | 41% (114) |
| D | ezreal | Convergence IV 6th of 272 | 21.1% | 18.6-24.0% | 45% (51) |

Biggest gaps: Irelia (sim 29% vs real 60%), Azir (41 vs 59), Akali (32 vs 51), Nasus (39 vs 53), Kennen (46 vs 59) are underrated; Fiora (67 vs 38, only 16 real matches), Evelynn (68 vs 52) and Rengar (70 vs 55) are overrated. Lillia (54-62% real), Diana and Kha'Zix aren't in the sim yet.
