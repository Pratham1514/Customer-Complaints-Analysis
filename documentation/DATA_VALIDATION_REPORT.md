# Data Validation & KPI Reconciliation Report

## Raw ETL Anomalies Remediated
| Anomaly | Count | Action |
|---|---|---|
| Duplicate `ticket_id` rows | `12` | Deduplicated keeping first (`65,012 → 65,000`) |
| Lowercase / trailing whitespace in `channel` | `75` | Normalized to canonical Title Case |
| Missing `city` values | `110` | Standardized to `'Unknown'` (retained in SQL totals; excluded from city map/cube) |
| Negative `resolution_hours` | `25` | Fixed via absolute value + recomputed `sla_met` |
| Unsubmitted `csat_score` surveys | `80+` | Kept `NULL` (never imputed to avoid biasing averages) |

## SQL vs. Python Reconciliation (`18 / 18` PASS — `0.0000` Diff)
- `total_complaints`: **`65,000`** (`PASS`)
- `resolved_complaints`: **`61,511`** (`94.6%`, `PASS`)
- `sla_compliance_pct`: **`73.42%`** (`PASS`)
- `avg_resolution_hours`: **`19.54 hrs`** (`PASS`)
- `avg_csat_score`: **`3.86 / 5`** (`PASS`)
- `total_refunds_inr`: **`₹1,98,33,001.04`** (`PASS`)
- Full audit stored in `data/cleaned/kpi_reconciliation.csv`.
