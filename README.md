# Customer Complaints & CX Operations Analytics Dashboard

![Python](https://img.shields.io/badge/Python-3.13-3776AB?logo=python&logoColor=white)
![SQL](https://img.shields.io/badge/SQL-MySQL%208.0-4479A1?logo=mysql&logoColor=white)
![Power BI](https://img.shields.io/badge/Power%20BI-DAX%20%26%20Theme-F2C811?logo=powerbi&logoColor=black)
![Excel](https://img.shields.io/badge/Excel-Formulas%20%26%20Charts-217346?logo=microsoftexcel&logoColor=white)
![React](https://img.shields.io/badge/Web%20Dashboard-React%20%2B%20Vite%20%2B%20Recharts-6366F1?logo=react&logoColor=white)

An end-to-end **CX Operations & Customer Complaints Analytics** project analyzing **65,000 complaints** across **14 Indian metro cities, 8 categories, 5 intake channels, and 5 support teams** (`Jan 2025 – Dec 2026`). Includes a reproducible synthetic generator, ETL audit, **18/18 SQL-vs-Python reconciliation (`0.0000` diff)**, **6-sheet formula-driven Excel workbook**, **Power BI Indigo theme & DAX guide**, **6 dark-indigo EDA charts**, and a **mobile-responsive React + Recharts interactive web console** (QA-verified at `390×844`, `768×1024`, and `1440×900`) with an **official 36-state India Map**, **Root-Cause Pareto Chart**, **Channel SLA Scorecard**, and **Ticket Explorer Modal**.

> **Synthetic Dataset Disclosure:** This portfolio project uses a **synthetic practice dataset** created solely for analytics demonstration. All `65,000` complaints, customer IDs, support teams, SLA targets, resolution times, CSAT scores, and refund amounts are simulated and do not represent any real company.

---

## Interactive Web Dashboard Previews

| CX Executive Overview | SLA & Team Operations | Ticket Explorer |
|---|---|---|
| ![CX Overview](screenshots/web_01_cx_overview.png) | ![SLA Operations](screenshots/web_02_sla_operations.png) | ![Ticket Explorer](screenshots/web_03_ticket_explorer.png) |

**Mobile Responsive (`390×844` / `768×1024` / `1440×900`):** Single-row compact tab navigation, non-sticky mobile filter grid, unclipped Pareto & monthly charts, fixed-height Donut, and touch-friendly horizontal table scrolling.

---

## Headline KPIs (Reconciled Python = SQL, `0.0000` Diff)

| KPI | Value | Context |
|---|---|---|
| **Total Complaints** | **65,000** | `Jan 2025 – Dec 2026` (`1.36 MB` compressed raw CSV) |
| **Resolved Tickets** | **61,511 (94.6%)** | First-Contact Resolution: **`83.3%`** |
| **SLA Compliance** | **73.42%** | Avg Resolution Time: **`19.54 hrs`** |
| **Avg CSAT** | **3.86 / 5** | Drops sharply on SLA-breached tickets |
| **Escalation Rate** | **12.67%** | Reopen Rate: **`10.88%`** |
| **Total Refunds Issued** | **₹1.98 Cr** | `Billing & Refunds` accounts for **`₹82.03 L`** |
| **Top Root-Cause** | **Billing & Refunds** | `14,316` tickets (`22.0%` share, `63.7%` SLA) |
| **Worst Channel** | **Social Media / X** | `59.9%` SLA · **`35.7%` escalation** · **`3.15★` CSAT** |

---

## EDA Charts (`screenshots/eda/`)

| Monthly Volume vs SLA | Root-Cause Pareto |
|---|---|
| ![Monthly](screenshots/eda/01_monthly_volume_sla.png) | ![Pareto](screenshots/eda/02_category_pareto.png) |

| Channel SLA & Escalation | Priority SLA Target vs Actual |
|---|---|
| ![Channels](screenshots/eda/03_channel_sla_escalation.png) | ![Priority](screenshots/eda/04_priority_sla_hours.png) |

| CSAT Impact of SLA | Refund Cost by Category |
|---|---|
| ![CSAT](screenshots/eda/05_csat_sla_impact.png) | ![Refunds](screenshots/eda/06_refund_cost_category.png) |

---

## Quick Start
```bash
cd web-dashboard
npm install
npm run dev
```
Regenerate dataset, Excel, charts & audits: `python python/generate_synthetic_data.py`

## Author
**Prathamesh Gite** — Data Analyst | Software Engineer @ Lionbridge Technologies  
Portfolio: [prathameshgite-da.vercel.app](https://prathameshgite-da.vercel.app) · GitHub: [@Pratham1514](https://github.com/Pratham1514) · LinkedIn: [Prathamesh Gite](https://www.linkedin.com/in/prathamesh-gite-927949383/)
