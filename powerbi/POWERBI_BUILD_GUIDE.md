# Power BI Build Guide — Customer Complaints Analysis Dashboard

## 1. Data & Theme
Import `data/raw/customer_complaints_raw.csv.gz` (decompressed) + `data/cleaned/dim_city.csv` and relate `fact_complaints[city]` → `dim_city[city]` (`* → 1`). Apply `powerbi/cx_indigo_theme.json`.

## 2. Core DAX Measures
```dax
Total Complaints = COUNTROWS(fact_complaints)
Resolved Tickets = CALCULATE([Total Complaints], fact_complaints[is_resolved] = 1)
Resolution Rate % = DIVIDE([Resolved Tickets], [Total Complaints], 0)
SLA Met = CALCULATE([Total Complaints], fact_complaints[sla_met] = 1)
SLA Breached = CALCULATE([Total Complaints], fact_complaints[sla_met] = 0)
SLA Compliance % = DIVIDE([SLA Met], [SLA Met] + [SLA Breached], 0)
Avg Resolution (hrs) = AVERAGE(fact_complaints[resolution_hours])
Avg CSAT = AVERAGE(fact_complaints[csat_score])
Escalation Rate % = DIVIDE(SUM(fact_complaints[is_escalated]), [Total Complaints], 0)
FCR % = DIVIDE(SUM(fact_complaints[is_fcr]), [Resolved Tickets], 0)
Total Refunds (INR) = SUM(fact_complaints[refund_inr])
```
