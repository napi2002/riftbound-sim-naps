# Exploratory results

Run 2026-12-28T16:51Z · engine `e4157fd` (engine-freeze-v1, frozen 2026-10-27T11:59:47Z) · 10 snapshot(s), 5 in the holdout · **exploratory: uses pre-freeze data, not Holm-corrected**

| Hypothesis | Status | Effect | p | Holm p | 95% CI | Pass |
|---|---|---|---|---|---|---|
| H1 deck ranking (Spearman ρ) | tested | 0.566 | 0.045 | — | [-0.157, 0.949] | — |
| H2 matchups vs Bradley–Terry (log-loss gain) | tested | -0.053 | 0.992 | — | [-0.107, -0.009] | — |
| H3 replicator dynamics (β) | tested | -0.030 | 0.660 | — | — | — |
| H4 exploitability trend (MK S) | insufficient data: 2 non-overlapping snapshots in set RAD (4 needed) | | | | | |
| H5 card ablation vs inclusion (ρ) | tested | 0.043 | 0.304 | — | [-0.112, 0.190] | — |
