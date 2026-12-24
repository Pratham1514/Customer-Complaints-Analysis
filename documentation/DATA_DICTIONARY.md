# Data Dictionary — Customer Complaints Analysis

> **Synthetic Dataset Disclosure:** All `65,000` complaints, customer IDs, support teams, SLA targets, resolution times, CSAT scores, and refund amounts are simulated solely for analytics demonstration.

## Primary Table: `fact_complaints` (`65,000` cleaned rows)
- `ticket_id` (`CMP-00001`–`CMP-65000`), `created_at` (`2025-01-01` to `2026-12-20`), `customer_id`
- `category` (8 categories), `subcategory` (32 sub-issues)
- `channel` (`Mobile App`, `Email`, `Phone Support`, `Live Chat`, `Social Media / X`)
- `priority` (`Low`: 48h, `Medium`: 24h, `High`: 12h, `Critical`: 4h)
- `city` (14 Indian metros; `110` missing standardized to `'Unknown'`)
- `support_team` (`Tier-1 Helpdesk`, `Billing Ops`, `Logistics Resolution`, `Tech Escalations`, `Executive Grievance`)
- `status` (`Resolved`, `Closed - Refunded`, `Open`, `In Progress`, `Escalated`)
- `sla_target_hours`, `resolution_hours`, `sla_met` (`1/0/NULL`), `is_escalated`, `reopened_count`, `is_fcr`
- `csat_score` (`1–5`, `NULL` for unresolved or unsubmitted surveys)
- `refund_inr` (compensation / refunds issued)
