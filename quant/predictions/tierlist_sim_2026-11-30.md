# Simulated tier list, Nov 30 2026: Budapest / Manila decks (AI level 8)

Every deck against every other deck: 23 decks, 40 games per matchup with seats mirrored and shared seeds, 10,120 games, AI level 8.

**Decks.** 12 legends use their best-placed list from the Budapest Showdown (28 Nov 2026, 545 players, top 32 from riftatlas.com): Ornn (1st), Irelia (2nd), Master Yi (3rd), Nasus (6th), Akali (9th), Kai'Sa (10th), Kennen (12th), Riven (13th), Evelynn (19th), Sett (23rd), Vex (24th), LeBlanc (25th). Mordekaiser and Jayce keep their earlier lists: their Budapest lists rely on 6-7 cards the engine doesn't simulate yet. Other legends (Volibear, Rengar, Fiora, Azir, Rek'Sai, Ezreal, Seraphine, Orianna, Sett Kingpin) weren't in the Budapest top 32 and keep their earlier lists. Manila decklists weren't reachable.

**Engine updates for these lists.** New cards simulated: The Good Stuff, Elnuk Herd, Power Nexus, Nasus, Ascended, Retreat, Brittle Steel, Get Excited!, Akali, Deadly Weapon, Momentary Companion, Stalwart Goatherd, Sneaky Deckhand, Hunters' Circle, Clocktower Guardian. Baron Nashor now adds the Baron Pit battlefield and enters there; units can move to the Pit from anywhere. Still unsimulated: Ziggs, Explosive (in Riven).

**Real results** are post-ban: win rate over Budapest + Manila combined (riftbound.gg's tournament report, quant/data/postban_bud_mnl_2026-11.json). Sim vs real: Spearman about 0.5 across the 22 decks with real data, mean absolute error about 12 points. Against the pre-ban data with the pre-ban decks this was about 0.0-0.3.

Tiers by average win rate vs the whole field: S 65%+, A 55-65%, B 45-55%, C 38-45%, D under 38%.

| Tier | Deck | List | Sim WR | 95% CI | Real WR post-ban (matches) |
|---|---|---|---|---|---|
| S | volibear | Convergence IV 116th of 272 · post-ban | 76.1% | 73.2-78.8% | no data |
| S | masteryi | Budapest Showdown 3rd of 545 · post-ban | 73.2% | 70.2-76.0% | 62% (112) |
| S | settkingpin | Stuttgart Regional 23rd of 315 | 70.2% | 67.1-73.2% | 60% (93) |
| S | rengar | LDXP Sacramento 8th of 755 · post-ban | 69.7% | 66.5-72.6% | 55% (365) |
| S | fiora | Convergence IV 115th of 272 | 69.4% | 66.3-72.4% | 38% (16) |
| S | evelynn | Budapest Showdown 19th of 545 · post-ban | 67.4% | 64.2-70.4% | 52% (401) |
| S | sett | Budapest Showdown 23rd of 545 · post-ban | 65.9% | 62.7-69.0% | 60% (93) |
| A | leblanc | Budapest Showdown 25th of 545 · post-ban | 58.6% | 55.4-61.8% | 51% (317) |
| A | kaisa | Budapest Showdown 10th of 545 · post-ban | 58.1% | 54.8-61.3% | 58% (265) |
| A | riven | Budapest Showdown 13th of 545 · post-ban | 55.9% | 52.6-59.2% | 53% (262) |
| A | vex | Budapest Showdown 24th of 545 · post-ban | 55.6% | 52.3-58.8% | 57% (428) |
| B | ornn | Budapest Showdown 1st of 545 · post-ban | 52.3% | 49.0-55.6% | 61% (87) |
| C | mordekaiser | LDXP Sacramento 89th of 755 | 44.3% | 41.1-47.6% | 48% (255) |
| C | kennen | Budapest Showdown 12th of 545 · post-ban | 42.4% | 39.2-45.7% | 59% (222) |
| C | reksai | Singapore RQ 30th | 40.5% | 37.3-43.7% | 47% (104) |
| C | azir | MFG's $2k Top 8 (Nov 22) | 38.4% | 35.3-41.7% | 59% (129) |
| C | nasus | Budapest Showdown 6th of 545 · post-ban | 38.4% | 35.3-41.7% | 53% (345) |
| D | irelia | Budapest Showdown 2nd of 545 · post-ban | 36.6% | 33.5-39.8% | 60% (180) |
| D | orianna | LDXP Sacramento 132nd of 755 · post-ban | 34.3% | 31.3-37.5% | 44% (273) |
| D | akali | Budapest Showdown 9th of 545 · post-ban | 29.5% | 26.6-32.6% | 51% (193) |
| D | seraphine | LDXP Sacramento 106th of 755 | 28.0% | 25.1-31.0% | 30% (167) |
| D | jayce | LDXP Sacramento 191st of 755 · post-ban | 24.2% | 21.5-27.1% | 41% (114) |
| D | ezreal | Convergence IV 6th of 272 | 21.0% | 18.5-23.8% | 45% (51) |

**Fixes since the first Budapest run (same day).** The Good Stuff drew twice (its text was both parsed and scripted); now it draws once. Deploy gear goes to a battlefield you hold when possible. Boots of Swiftness grant [Ganking] (our card text was cut short). Ready Ganking units at a battlefield can attack another battlefield. Irelia's legend readies chosen units on your turn during fights too. Duplicate "dies" log lines are fixed. Irelia 28.6% -> 36.6%.

**Read with care.** Volibear has no post-ban data (it wasn't in the Budapest top 32 or the riftbound.gg table) and uses a pre-ban Convergence IV list. Fiora has 16 real post-ban matches and also uses an old list. Akali plays all its cards but stays low: the sim still undervalues tempo decks against big units. Lillia, Diana and Kha'Zix aren't in the sim yet.
