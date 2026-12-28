# Confirmatory results

Run 2026-12-28T16:51Z · engine `e4157fd` (engine-freeze-v1, frozen 2026-10-27T11:59:47Z) · 10 snapshot(s), 5 in the holdout

| Hypothesis | Status | Effect | p | Holm p | 95% CI | Pass |
|---|---|---|---|---|---|---|
| H1 deck ranking (Spearman ρ) | tested | -0.134 | 0.634 | 1.000 | [-0.835, 0.737] | ✗ |
| H2 matchups vs Bradley–Terry (log-loss gain) | insufficient data: 13 matchup cells with n >= 30 between mapped decks (20 required) | | | | | |
| H3 replicator dynamics (β) | insufficient data: 5 weekly snapshots (6 needed for the panel, 8+ for the walk-forward test) | | | | | |
| H4 exploitability trend (MK S) | insufficient data: 1 non-overlapping snapshots in set RAD (4 needed) | | | | | |
| H5 card ablation vs inclusion (ρ) | tested | 0.006 | 0.472 | 1.000 | [-0.155, 0.159] | ✗ |
