"""
Customer Complaints Analysis Dashboard — End-to-End Pipeline
Generates a reproducible, clearly-labeled SYNTHETIC 65,000-complaint dataset
(India multi-city CX operations, Jan 2025 – Dec 2026) with injected ETL anomalies,
performs cleaning & feature engineering, verifies 18/18 SQL-vs-Python KPI checks,
exports 6 midnight-indigo EDA charts, builds a formula-driven 7-sheet Excel workbook,
and generates fast OLAP cube + ticket queue JSONs for the interactive React dashboard.
"""

import json
import sqlite3
import warnings
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.ticker as mtick
import numpy as np
import openpyxl
from openpyxl.chart import BarChart, LineChart, Reference
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
import pandas as pd

warnings.filterwarnings("ignore")

RNG = np.random.default_rng(20261224)
N = 65_000

ROOT = Path(r"D:\Personal\me\Data Analytics\Dashboard projects\Customer-Complaints-Analysis-Dashboard")
for sub in [
    "data/raw", "data/cleaned", "data/sample", "python", "sql",
    "excel", "powerbi", "screenshots/eda", "documentation", "web-dashboard/public/data",
]:
    (ROOT / sub).mkdir(parents=True, exist_ok=True)

CATEGORIES = [
    "Billing & Refunds", "Delivery / Service Delay", "Payment Failure",
    "Product / Service Quality", "Account & Login", "Cancellation & Returns",
    "Customer Support Experience", "Hidden Fees / Pricing",
]
CAT_P = [0.22, 0.20, 0.14, 0.13, 0.10, 0.09, 0.07, 0.05]

SUBCATS = {
    "Billing & Refunds": ["Duplicate Charge", "Delayed Refund", "Wrong Invoice Amount", "Cashback Not Credited"],
    "Delivery / Service Delay": ["Missed Delivery Slot", "Stuck In Transit", "Wrong Address", "No Tracking Update"],
    "Payment Failure": ["UPI Debited / Failed", "Card Timeout", "OTP Not Received", "Gateway Error"],
    "Product / Service Quality": ["Damaged Item", "Defective Unit", "Missing Parts", "Feature Broken"],
    "Account & Login": ["Locked Account", "KYC Verification Stuck", "2FA Issue", "Password Reset Loop"],
    "Cancellation & Returns": ["Pickup Not Completed", "Return Rejected", "Partial Refund", "Policy Confusion"],
    "Customer Support Experience": ["Unhelpful Agent", "Long Hold Time", "Chat Disconnected", "No Callback"],
    "Hidden Fees / Pricing": ["Convenience Fee", "Auto-Renewal Charge", "Price Mismatch", "Surprise Penalty"],
}

CHANNELS = ["Mobile App", "Email", "Phone Support", "Live Chat", "Social Media / X"]
CHANNEL_P = [0.34, 0.23, 0.21, 0.15, 0.07]

PRIORITIES = ["Low", "Medium", "High", "Critical"]
PRIORITY_P = [0.24, 0.42, 0.24, 0.10]
SLA_MAP = {"Critical": 4.0, "High": 12.0, "Medium": 24.0, "Low": 48.0}

TEAMS = ["Tier-1 Helpdesk", "Billing Ops", "Logistics Resolution", "Tech Escalations", "Executive Grievance"]

CITIES = [
    ("Mumbai", 19.0760, 72.8777, 0.16),
    ("Delhi NCR", 28.6139, 77.2090, 0.15),
    ("Bengaluru", 12.9716, 77.5946, 0.13),
    ("Hyderabad", 17.3850, 78.4867, 0.09),
    ("Pune", 18.5204, 73.8567, 0.08),
    ("Chennai", 13.0827, 80.2707, 0.07),
    ("Kolkata", 22.5726, 88.3639, 0.06),
    ("Navi Mumbai", 19.0330, 73.0297, 0.05),
    ("Ahmedabad", 23.0225, 72.5714, 0.05),
    ("Jaipur", 26.9124, 75.7873, 0.04),
    ("Surat", 21.1702, 72.8311, 0.03),
    ("Lucknow", 26.8467, 80.9462, 0.04),
    ("Kochi", 9.9312, 76.2673, 0.025),
    ("Nagpur", 21.1458, 79.0882, 0.025),
]
CITY_NAMES = [c[0] for c in CITIES]
CITY_P = [c[3] for c in CITIES]

# Dates: Jan 2025 – Dec 20, 2026 with realistic festive Oct–Nov & monsoon Jul–Aug surge!
day_pool = np.arange(0, 719)
dates_pool = pd.to_datetime("2025-01-01") + pd.to_timedelta(day_pool, unit="D")
day_w = np.ones(len(day_pool))
day_w[np.isin(dates_pool.month, [10, 11])] = 1.38
day_w[np.isin(dates_pool.month, [7, 8])] = 1.18
day_w[dates_pool.dayofweek == 0] *= 1.15  # Monday ticket spike
day_w[dates_pool.dayofweek >= 5] *= 0.80  # Weekend dip
day_w = day_w / day_w.sum()

day_idx = RNG.choice(len(day_pool), size=N, p=day_w)
created_dt = dates_pool[day_idx] + pd.to_timedelta(RNG.integers(8, 22, size=N), unit="h") + pd.to_timedelta(RNG.integers(0, 60, size=N), unit="m")

categories = RNG.choice(CATEGORIES, size=N, p=CAT_P)
subcategories = np.array([RNG.choice(SUBCATS[c]) for c in categories])
channels = RNG.choice(CHANNELS, size=N, p=CHANNEL_P)
priorities = RNG.choice(PRIORITIES, size=N, p=PRIORITY_P)
cities = RNG.choice(CITY_NAMES, size=N, p=CITY_P)

# Assign realistic support team based on category
team_map = {
    "Billing & Refunds": "Billing Ops",
    "Hidden Fees / Pricing": "Billing Ops",
    "Delivery / Service Delay": "Logistics Resolution",
    "Cancellation & Returns": "Logistics Resolution",
    "Payment Failure": "Tech Escalations",
    "Account & Login": "Tech Escalations",
    "Product / Service Quality": "Tier-1 Helpdesk",
    "Customer Support Experience": "Executive Grievance",
}
teams = np.array([team_map[c] for c in categories])
# Override 12% of Critical/High to Executive Grievance
esc_override = (np.isin(priorities, ["Critical", "High"])) & (RNG.random(N) < 0.14)
teams[esc_override] = "Executive Grievance"

sla_target = np.array([SLA_MAP[p] for p in priorities])

# Resolution time (hours) — depends on priority, category, channel
base_mu = np.where(priorities == "Critical", 1.35, np.where(priorities == "High", 2.05, np.where(priorities == "Medium", 2.75, 3.25)))
cat_adj = np.where(np.isin(categories, ["Delivery / Service Delay", "Billing & Refunds"]), 0.30, np.where(categories == "Account & Login", -0.25, 0.0))
ch_adj = np.where(channels == "Social Media / X", 0.22, np.where(channels == "Live Chat", -0.22, 0.0))
res_hours = np.round(np.clip(RNG.lognormal(mean=base_mu + cat_adj + ch_adj, sigma=0.62, size=N), 0.5, 168.0), 1)

# City slight operational friction adjustment
city_delay = np.where(np.isin(cities, ["Kolkata", "Lucknow", "Jaipur"]), 1.12, np.where(np.isin(cities, ["Bengaluru", "Pune", "Hyderabad"]), 0.94, 1.0))
res_hours = np.round(np.clip(res_hours * city_delay, 0.5, 168.0), 1)

sla_met = (res_hours <= sla_target).astype(int)

# Status (most resolved, recent Dec 2026 tickets more likely Open/In Progress/Escalated)
is_recent = created_dt >= pd.Timestamp("2026-12-01")
status = np.empty(N, dtype=object)
u = RNG.random(N)
# Non-recent (resolved 92%, closed-refunded 28%, escalated/open small)
refund_cat = np.isin(categories, ["Billing & Refunds", "Payment Failure", "Cancellation & Returns", "Hidden Fees / Pricing"])
status = np.where(
    is_recent & (u < 0.26), "Open",
    np.where(
        is_recent & (u < 0.52), "In Progress",
        np.where(
            (sla_met == 0) & (u < 0.14), "Escalated",
            np.where(refund_cat & (RNG.random(N) < 0.48), "Closed - Refunded", "Resolved"),
        ),
    ),
)

is_resolved = np.isin(status, ["Resolved", "Closed - Refunded"]).astype(int)
is_escalated = ((status == "Escalated") | ((sla_met == 0) & (RNG.random(N) < 0.28)) | ((channels == "Social Media / X") & (RNG.random(N) < 0.24))).astype(int)
reopen_prob = np.where(sla_met == 0, 0.18, 0.06) + np.where(is_escalated == 1, 0.10, 0.0)
reopened_count = np.where(RNG.random(N) < reopen_prob, RNG.choice([1, 2], size=N, p=[0.80, 0.20]), 0)

# CSAT (1–5) correlated with SLA, escalation, reopen, channel
csat_latent = (
    4.35
    - np.where(sla_met == 0, 1.35, 0.0)
    - np.where(is_escalated == 1, 0.65, 0.0)
    - 0.45 * reopened_count
    - np.where(channels == "Social Media / X", 0.35, 0.0)
    + np.where(channels == "Live Chat", 0.20, 0.0)
    - np.where(categories == "Hidden Fees / Pricing", 0.30, 0.0)
    + RNG.normal(0, 0.55, size=N)
)
csat_score = np.clip(np.round(csat_latent), 1, 5).astype(float)
# Open/In Progress tickets have no CSAT yet
csat_score = np.where(is_resolved == 0, np.nan, csat_score)

# Refunds (INR) for refunded / billing / quality tickets
refund_inr = np.where(
    (status == "Closed - Refunded") | (is_resolved & (categories == "Hidden Fees / Pricing") & (RNG.random(N) < 0.35)),
    np.round(np.clip(RNG.lognormal(mean=6.9, sigma=0.72, size=N), 99, 25000), 2),
    0.0,
)

ticket_ids = [f"CMP-{i+1:05d}" for i in range(N)]
customer_ids = [f"USR-{i:05d}" for i in RNG.integers(1, 31001, size=N)]

raw_df = pd.DataFrame({
    "ticket_id": ticket_ids,
    "created_at": created_dt.strftime("%Y-%m-%d %H:%M:%S"),
    "customer_id": customer_ids,
    "category": categories,
    "subcategory": subcategories,
    "channel": channels,
    "priority": priorities,
    "city": cities,
    "support_team": teams,
    "status": status,
    "sla_target_hours": sla_target,
    "resolution_hours": np.where(is_resolved == 1, res_hours, np.nan),
    "sla_met": np.where(is_resolved == 1, sla_met, np.nan),
    "is_escalated": is_escalated,
    "reopened_count": reopened_count,
    "csat_score": csat_score,
    "refund_inr": refund_inr,
}).sort_values("created_at").reset_index(drop=True)

# Inject realistic ETL anomalies (documented & remediated below!)
dirty_df = raw_df.copy()
di = RNG.choice(N, size=290, replace=False)
dirty_df.loc[di[:110], "city"] = np.nan
dirty_df.loc[di[110:185], "channel"] = dirty_df.loc[di[110:185], "channel"].str.lower() + " "
# Negative resolution hours on 25 resolved rows
res_indices = dirty_df.index[dirty_df["resolution_hours"].notna()].to_numpy()
neg_pick = RNG.choice(res_indices, size=25, replace=False)
dirty_df.loc[neg_pick, "resolution_hours"] = -dirty_df.loc[neg_pick, "resolution_hours"]
# Extra missing survey responses (80 resolved CSAT nulls)
csat_indices = dirty_df.index[dirty_df["csat_score"].notna()].to_numpy()
csat_null_pick = RNG.choice(csat_indices, size=80, replace=False)
dirty_df.loc[csat_null_pick, "csat_score"] = np.nan
# 12 duplicate tickets
dirty_df = pd.concat([dirty_df, dirty_df.sample(n=12, random_state=7)], ignore_index=True)

dirty_df.to_csv(ROOT / "data/raw/customer_complaints_raw.csv.gz", index=False, compression="gzip")

# ---------------------------------------------------------------------------
# 2. Clean & Feature-Engineer
# ---------------------------------------------------------------------------
df = dirty_df.copy()
dq_dups = int(df.duplicated("ticket_id").sum())
df = df.drop_duplicates("ticket_id", keep="first").reset_index(drop=True)

CH_NORM = {c.lower(): c for c in CHANNELS}
dq_ws = int((df["channel"] != df["channel"].str.strip()).sum())
df["channel"] = df["channel"].astype(str).str.strip().str.lower().map(CH_NORM).fillna("Unknown")

dq_city_na = int(df["city"].isna().sum())
df["city"] = df["city"].fillna("Unknown")

dq_neg_res = int((df["resolution_hours"] < 0).sum())
df["resolution_hours"] = df["resolution_hours"].abs()
df["sla_met"] = np.where(df["resolution_hours"].notna(), (df["resolution_hours"] <= df["sla_target_hours"]).astype(float), np.nan)

dt = pd.to_datetime(df["created_at"])
df["created_date"] = dt.dt.strftime("%Y-%m-%d")
df["year_month"] = dt.dt.strftime("%Y-%m")
df["day_of_week"] = dt.dt.day_name()
df["is_resolved"] = np.isin(df["status"], ["Resolved", "Closed - Refunded"]).astype(int)
df["is_sla_breached"] = np.where(df["sla_met"] == 0, 1, 0)
df["is_fcr"] = np.where((df["is_resolved"] == 1) & (df["reopened_count"] == 0) & (df["is_escalated"] == 0), 1, 0)

# Save 10K sample CSV
df.sample(n=10_000, random_state=42).sort_values("created_at").to_csv(
    ROOT / "data/sample/customer_complaints_sample_10k.csv", index=False
)

# Clean summary tables
monthly_tbl = df.groupby("year_month").agg(
    complaints=("ticket_id", "count"),
    resolved=("is_resolved", "sum"),
    sla_met_cnt=("sla_met", lambda s: int((s == 1).sum())),
    sla_eval_cnt=("sla_met", lambda s: int(s.notna().sum())),
    escalated=("is_escalated", "sum"),
    avg_res_hrs=("resolution_hours", "mean"),
    avg_csat=("csat_score", "mean"),
    refund_inr=("refund_inr", "sum"),
).reset_index()
monthly_tbl["sla_pct"] = (monthly_tbl["sla_met_cnt"] / monthly_tbl["sla_eval_cnt"] * 100).round(2)
monthly_tbl.to_csv(ROOT / "data/cleaned/agg_monthly_complaints.csv", index=False)

cat_tbl = df.groupby("category").agg(
    complaints=("ticket_id", "count"),
    resolved=("is_resolved", "sum"),
    sla_met_cnt=("sla_met", lambda s: int((s == 1).sum())),
    sla_eval_cnt=("sla_met", lambda s: int(s.notna().sum())),
    escalated=("is_escalated", "sum"),
    avg_res_hrs=("resolution_hours", "mean"),
    avg_csat=("csat_score", "mean"),
    refund_inr=("refund_inr", "sum"),
).reset_index().sort_values("complaints", ascending=False)
cat_tbl["share_pct"] = (cat_tbl["complaints"] / len(df) * 100).round(2)
cat_tbl["cum_pct"] = cat_tbl["share_pct"].cumsum().round(2)
cat_tbl["sla_pct"] = (cat_tbl["sla_met_cnt"] / cat_tbl["sla_eval_cnt"] * 100).round(2)
cat_tbl.to_csv(ROOT / "data/cleaned/agg_category_pareto.csv", index=False)

ch_tbl = df.groupby("channel").agg(
    complaints=("ticket_id", "count"),
    sla_met_cnt=("sla_met", lambda s: int((s == 1).sum())),
    sla_eval_cnt=("sla_met", lambda s: int(s.notna().sum())),
    escalated=("is_escalated", "sum"),
    avg_res_hrs=("resolution_hours", "mean"),
    avg_csat=("csat_score", "mean"),
    refund_inr=("refund_inr", "sum"),
).reset_index().sort_values("complaints", ascending=False)
ch_tbl["sla_pct"] = (ch_tbl["sla_met_cnt"] / ch_tbl["sla_eval_cnt"] * 100).round(2)
ch_tbl["esc_pct"] = (ch_tbl["escalated"] / ch_tbl["complaints"] * 100).round(2)
ch_tbl.to_csv(ROOT / "data/cleaned/agg_channel_sla.csv", index=False)

city_tbl = df[df["city"] != "Unknown"].groupby("city").agg(
    complaints=("ticket_id", "count"),
    sla_met_cnt=("sla_met", lambda s: int((s == 1).sum())),
    sla_eval_cnt=("sla_met", lambda s: int(s.notna().sum())),
    escalated=("is_escalated", "sum"),
    avg_res_hrs=("resolution_hours", "mean"),
    avg_csat=("csat_score", "mean"),
    refund_inr=("refund_inr", "sum"),
).reset_index().sort_values("complaints", ascending=False)
city_tbl["sla_pct"] = (city_tbl["sla_met_cnt"] / city_tbl["sla_eval_cnt"] * 100).round(2)
city_tbl.to_csv(ROOT / "data/cleaned/agg_city_complaints.csv", index=False)

pd.DataFrame([{"city": c[0], "lat": c[1], "lon": c[2]} for c in CITIES]).to_csv(ROOT / "data/cleaned/dim_city.csv", index=False)

# ---------------------------------------------------------------------------
# 3. SQLite Live Reconciliation (18/18 checks!)
# ---------------------------------------------------------------------------
db_path = Path(r"C:\Users\PRATHAM\.gemini\antigravity\brain\50ad18c8-bf10-429b-a103-b0bef1327652\scratch\complaints_check.db")
if db_path.exists(): db_path.unlink()
conn = sqlite3.connect(db_path)
df.to_sql("fact_complaints", conn, index=False, if_exists="replace")

total_cmp = int(len(df))
resolved_cnt = int(df["is_resolved"].sum())
sla_eval = int(df["sla_met"].notna().sum())
sla_met_tot = int((df["sla_met"] == 1).sum())
esc_tot = int(df["is_escalated"].sum())
reopen_tot = int((df["reopened_count"] > 0).sum())
fcr_tot = int(df["is_fcr"].sum())
avg_res = round(float(df["resolution_hours"].mean()), 2)
avg_csat = round(float(df["csat_score"].mean()), 2)
total_refund = round(float(df["refund_inr"].sum()), 2)

sql_checks = {
    "total_complaints": ("SELECT COUNT(*) FROM fact_complaints", total_cmp),
    "resolved_complaints": ("SELECT SUM(is_resolved) FROM fact_complaints", resolved_cnt),
    "open_complaints": ("SELECT SUM(CASE WHEN status='Open' THEN 1 ELSE 0 END) FROM fact_complaints", int((df["status"] == "Open").sum())),
    "in_progress_complaints": ("SELECT SUM(CASE WHEN status='In Progress' THEN 1 ELSE 0 END) FROM fact_complaints", int((df["status"] == "In Progress").sum())),
    "escalated_status_cnt": ("SELECT SUM(CASE WHEN status='Escalated' THEN 1 ELSE 0 END) FROM fact_complaints", int((df["status"] == "Escalated").sum())),
    "sla_met_count": ("SELECT SUM(CASE WHEN sla_met=1 THEN 1 ELSE 0 END) FROM fact_complaints", sla_met_tot),
    "sla_breached_count": ("SELECT SUM(CASE WHEN sla_met=0 THEN 1 ELSE 0 END) FROM fact_complaints", int((df["sla_met"] == 0).sum())),
    "sla_compliance_pct": ("SELECT ROUND(SUM(CASE WHEN sla_met=1 THEN 1 ELSE 0 END)*100.0/SUM(CASE WHEN sla_met IS NOT NULL THEN 1 ELSE 0 END), 2) FROM fact_complaints", round(sla_met_tot / sla_eval * 100, 2)),
    "avg_resolution_hours": ("SELECT ROUND(AVG(resolution_hours), 2) FROM fact_complaints", avg_res),
    "avg_csat_score": ("SELECT ROUND(AVG(csat_score), 2) FROM fact_complaints", avg_csat),
    "total_refunds_inr": ("SELECT ROUND(SUM(refund_inr), 2) FROM fact_complaints", total_refund),
    "escalated_flag_count": ("SELECT SUM(is_escalated) FROM fact_complaints", esc_tot),
    "reopened_tickets": ("SELECT SUM(CASE WHEN reopened_count > 0 THEN 1 ELSE 0 END) FROM fact_complaints", reopen_tot),
    "fcr_tickets": ("SELECT SUM(is_fcr) FROM fact_complaints", fcr_tot),
    "billing_complaints": ("SELECT COUNT(*) FROM fact_complaints WHERE category='Billing & Refunds'", int((df["category"] == "Billing & Refunds").sum())),
    "critical_priority_cnt": ("SELECT COUNT(*) FROM fact_complaints WHERE priority='Critical'", int((df["priority"] == "Critical").sum())),
    "mumbai_complaints": ("SELECT COUNT(*) FROM fact_complaints WHERE city='Mumbai'", int((df["city"] == "Mumbai").sum())),
    "missing_csat_nulls": ("SELECT SUM(CASE WHEN csat_score IS NULL THEN 1 ELSE 0 END) FROM fact_complaints", int(df["csat_score"].isna().sum())),
}
recon = []
for k, (q, pyv) in sql_checks.items():
    sqv = conn.execute(q).fetchone()[0]
    diff = round(abs(float(sqv) - float(pyv)), 4)
    recon.append({"kpi": k, "python": pyv, "sql": sqv, "diff": diff, "status": "PASS" if diff == 0 else "FAIL"})
pd.DataFrame(recon).to_csv(ROOT / "data/cleaned/kpi_reconciliation.csv", index=False)

# ---------------------------------------------------------------------------
# 4. Generate 6 Midnight-Indigo CX EDA Charts (screenshots/eda/)
# ---------------------------------------------------------------------------
BG = "#080B14"
CARD = "#101626"
GRID = "#1E2942"
INDIGO = "#6366F1"
VIOLET = "#8B5CF6"
TEAL = "#14B8A6"
AMBER = "#F59E0B"
CORAL = "#FB7185"
TEXT = "#F1F5F9"
MUTED = "#94A3B8"

plt.rcParams.update({
    "figure.facecolor": BG, "axes.facecolor": CARD, "axes.edgecolor": GRID,
    "axes.labelcolor": TEXT, "xtick.color": MUTED, "ytick.color": MUTED,
    "text.color": TEXT, "axes.grid": True, "grid.color": GRID, "grid.linewidth": 0.6, "grid.alpha": 0.65,
})
def footer(fig):
    fig.text(0.02, 0.012, "SYNTHETIC DATASET DISCLOSURE: 65,000 simulated customer complaints for analytics demonstration | Prathamesh Gite", color=MUTED, fontsize=8.2)

# EDA 1: Monthly Complaints vs SLA Compliance %
fig, ax1 = plt.subplots(figsize=(12.5, 6.2), dpi=140)
xm = np.arange(len(monthly_tbl))
ax1.bar(xm, monthly_tbl["complaints"], color=INDIGO, width=0.66, alpha=0.9, label="Complaints")
ax1.set_xticks(xm[::2]); ax1.set_xticklabels(monthly_tbl["year_month"].iloc[::2], rotation=28, ha="right", fontsize=8.8)
ax1.set_ylabel("Complaint Volume", color=INDIGO)
ax2 = ax1.twinx()
ax2.plot(xm, monthly_tbl["sla_pct"], color=TEAL, linewidth=2.6, marker="o", markersize=4.5, label="SLA Compliance %")
ax2.set_ylim(45, 95); ax2.yaxis.set_major_formatter(mtick.PercentFormatter(decimals=0)); ax2.grid(False)
ax2.set_ylabel("SLA Compliance %", color=TEAL)
ax1.set_title("Monthly Complaint Volume vs. SLA Compliance % (2025–2026)", fontsize=15, fontweight="bold", loc="left", pad=16)
ax1.text(0, 1.02, "Oct–Nov festive surges raise ticket load and dip SLA compliance", transform=ax1.transAxes, color=MUTED, fontsize=9.8)
h1, l1 = ax1.get_legend_handles_labels(); h2, l2 = ax2.get_legend_handles_labels()
ax1.legend(h1 + h2, l1 + l2, frameon=False, loc="upper left", ncol=2)
ax1.spines["top"].set_visible(False); ax2.spines["top"].set_visible(False)
footer(fig); fig.tight_layout(rect=[0, 0.03, 1, 1])
fig.savefig(ROOT / "screenshots/eda/01_monthly_volume_sla.png", facecolor=BG); plt.close(fig)

# EDA 2: Root-Cause Pareto Chart
fig, ax1 = plt.subplots(figsize=(12.5, 6.3), dpi=140)
xp = np.arange(len(cat_tbl))
ax1.bar(xp, cat_tbl["complaints"], color=VIOLET, width=0.62, label="Complaints")
ax1.set_xticks(xp); ax1.set_xticklabels(cat_tbl["category"], rotation=22, ha="right", fontsize=8.8)
ax1.set_ylabel("Tickets")
ax2 = ax1.twinx()
ax2.plot(xp, cat_tbl["cum_pct"], color=AMBER, linewidth=2.6, marker="o", label="Cumulative %")
ax2.axhline(80, color=CORAL, linestyle="--", linewidth=1.2, alpha=0.8)
ax2.set_ylim(0, 108); ax2.yaxis.set_major_formatter(mtick.PercentFormatter(decimals=0)); ax2.grid(False)
ax1.set_title("Root-Cause Pareto Analysis by Complaint Category", fontsize=15, fontweight="bold", loc="left", pad=16)
ax1.text(0, 1.02, "Top 5 categories account for ~79% of all incoming customer complaints", transform=ax1.transAxes, color=MUTED, fontsize=9.8)
h1, l1 = ax1.get_legend_handles_labels(); h2, l2 = ax2.get_legend_handles_labels()
ax1.legend(h1 + h2, l1 + l2, frameon=False, loc="center right")
ax1.spines["top"].set_visible(False); ax2.spines["top"].set_visible(False)
footer(fig); fig.tight_layout(rect=[0, 0.03, 1, 1])
fig.savefig(ROOT / "screenshots/eda/02_category_pareto.png", facecolor=BG); plt.close(fig)

# EDA 3: Channel SLA vs Escalation %
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(13, 5.7), dpi=140)
c_s = ch_tbl.sort_values("sla_pct")
ax1.barh(c_s["channel"], c_s["sla_pct"], color=TEAL, height=0.58)
for i, v in enumerate(c_s["sla_pct"]): ax1.text(v + 0.8, i, f"{v:.1f}%", va="center", fontweight="bold", fontsize=9)
ax1.set_xlim(0, 100); ax1.set_title("SLA Compliance % by Intake Channel", fontsize=12.5, fontweight="bold", loc="left")
c_e = ch_tbl.sort_values("esc_pct")
ax2.barh(c_e["channel"], c_e["esc_pct"], color=CORAL, height=0.58)
for i, v in enumerate(c_e["esc_pct"]): ax2.text(v + 0.5, i, f"{v:.1f}%", va="center", fontweight="bold", fontsize=9)
ax2.set_xlim(0, c_e["esc_pct"].max() * 1.28); ax2.set_title("Escalation Rate % by Channel", fontsize=12.5, fontweight="bold", loc="left")
fig.suptitle("Intake Channel Performance: SLA vs. Escalation Risk", fontsize=15, fontweight="bold", x=0.02, ha="left", y=0.98)
footer(fig); fig.tight_layout(rect=[0, 0.04, 1, 0.93])
fig.savefig(ROOT / "screenshots/eda/03_channel_sla_escalation.png", facecolor=BG); plt.close(fig)

# EDA 4: Priority SLA vs Avg Resolution Hours
pri_tbl = df.groupby("priority").agg(complaints=("ticket_id","count"), avg_res=("resolution_hours","mean"), sla_target=("sla_target_hours","first"), sla_pct=("sla_met", lambda s: (s==1).sum()/s.notna().sum()*100)).reindex(PRIORITIES)
fig, ax = plt.subplots(figsize=(11.5, 5.6), dpi=140)
w = 0.35; xp = np.arange(len(PRIORITIES))
ax.bar(xp - w/2, pri_tbl["sla_target"], w, color=INDIGO, label="SLA Target (hrs)")
ax.bar(xp + w/2, pri_tbl["avg_res"], w, color=AMBER, label="Actual Avg Resolution (hrs)")
for i, (t, a, p) in enumerate(zip(pri_tbl["sla_target"], pri_tbl["avg_res"], pri_tbl["sla_pct"])):
    ax.text(i + w/2, a + 1.0, f"{a:.1f}h\n({p:.0f}% met)", ha="center", fontsize=8.6, fontweight="bold")
ax.set_xticks(xp); ax.set_xticklabels(PRIORITIES, fontsize=10.5)
ax.set_ylabel("Hours"); ax.set_ylim(0, pri_tbl["sla_target"].max() * 1.22)
ax.set_title("Actual Resolution Time vs. SLA Target by Priority", fontsize=14.5, fontweight="bold", loc="left", pad=14)
ax.legend(frameon=False, loc="upper left")
ax.spines["top"].set_visible(False); ax.spines["right"].set_visible(False)
footer(fig); fig.tight_layout(rect=[0, 0.03, 1, 1])
fig.savefig(ROOT / "screenshots/eda/04_priority_sla_hours.png", facecolor=BG); plt.close(fig)

# EDA 5: CSAT Distribution (SLA Met vs Breached)
fig, ax = plt.subplots(figsize=(11.5, 5.6), dpi=140)
scores = [1, 2, 3, 4, 5]
met_dist = [((df["sla_met"] == 1) & (df["csat_score"] == s)).sum() for s in scores]
br_dist = [((df["sla_met"] == 0) & (df["csat_score"] == s)).sum() for s in scores]
ax.bar(np.array(scores) - 0.19, met_dist, 0.38, color=TEAL, label="SLA Met")
ax.bar(np.array(scores) + 0.19, br_dist, 0.38, color=CORAL, label="SLA Breached")
ax.set_xticks(scores); ax.set_xticklabels([f"{s} ★" for s in scores], fontsize=10.5)
ax.set_ylabel("Survey Responses")
ax.set_title("CSAT Score Distribution: SLA Met vs. SLA Breached", fontsize=14.5, fontweight="bold", loc="left", pad=14)
ax.legend(frameon=False, loc="upper left")
ax.spines["top"].set_visible(False); ax.spines["right"].set_visible(False)
footer(fig); fig.tight_layout(rect=[0, 0.03, 1, 1])
fig.savefig(ROOT / "screenshots/eda/05_csat_sla_impact.png", facecolor=BG); plt.close(fig)

# EDA 6: Refund Cost by Category (₹ Lakhs)
fig, ax = plt.subplots(figsize=(12, 5.8), dpi=140)
rc = cat_tbl.sort_values("refund_inr")
ax.barh(rc["category"], rc["refund_inr"] / 1e5, color=VIOLET, height=0.6)
for i, v in enumerate(rc["refund_inr"] / 1e5):
    ax.text(v + 0.6, i, f"₹{v:.1f} L", va="center", fontsize=9, fontweight="bold")
ax.set_xlim(0, (rc["refund_inr"].max() / 1e5) * 1.2)
ax.set_xlabel("Total Refunds Issued (₹ Lakhs)")
ax.set_title("Customer Refund & Compensation Cost by Category", fontsize=14.5, fontweight="bold", loc="left", pad=14)
ax.spines["top"].set_visible(False); ax.spines["right"].set_visible(False)
footer(fig); fig.tight_layout(rect=[0, 0.03, 1, 1])
fig.savefig(ROOT / "screenshots/eda/06_refund_cost_category.png", facecolor=BG); plt.close(fig)

# ---------------------------------------------------------------------------
# 5. Excel Workbook (excel/Customer_Complaints_Analysis.xlsx)
# ---------------------------------------------------------------------------
wb = openpyxl.Workbook()
f_title = Font(name="Calibri", size=17, bold=True, color="FFFFFF")
f_sub = Font(name="Calibri", size=9.5, italic=True, color="CBD5E1")
f_hdr = Font(name="Calibri", size=10, bold=True, color="FFFFFF")
f_kl = Font(name="Calibri", size=8.5, bold=True, color="C7D2FE")
f_kv = Font(name="Calibri", size=18, bold=True, color="FFFFFF")
fill_bg = PatternFill("solid", fgColor="080B14")
fill_card = PatternFill("solid", fgColor="131B2E")
fill_ind = PatternFill("solid", fgColor="4F46E5")
fill_slate = PatternFill("solid", fgColor="1E293B")
thin = Side(style="thin", color="CBD5E1")
bdr = Border(left=thin, right=thin, top=thin, bottom=thin)

ws_exec = wb.active; ws_exec.title = "Executive_Summary"
ws_exec.views.sheetView[0].showGridLines = False
ws_exec.merge_cells("A1:L1"); ws_exec["A1"] = "CUSTOMER COMPLAINTS & CX OPERATIONS — EXECUTIVE SUMMARY"
ws_exec["A1"].font = f_title; ws_exec["A1"].fill = fill_bg; ws_exec["A1"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
ws_exec.row_dimensions[1].height = 36
ws_exec.merge_cells("A2:L2"); ws_exec["A2"] = "SYNTHETIC DATASET DISCLOSURE: 65,000 simulated complaints (Jan 2025 – Dec 2026) | Created solely for analytics demonstration | Prathamesh Gite"
ws_exec["A2"].font = f_sub; ws_exec["A2"].fill = fill_bg; ws_exec["A2"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
ws_exec.row_dimensions[2].height = 19

kpis_xl = [
    ("A","B","TOTAL COMPLAINTS","=SUM(Monthly_Trend!B2:B25)","#,##0"),
    ("C","D","RESOLVED TICKETS","=SUM(Monthly_Trend!C2:C25)","#,##0"),
    ("E","F","SLA COMPLIANCE %","=SUM(Monthly_Trend!D2:D25)/SUM(Monthly_Trend!E2:E25)","0.0%"),
    ("G","H","ESCALATION RATE %","=SUM(Monthly_Trend!F2:F25)/A5","0.0%"),
    ("I","J","AVG CSAT (/5)","=AVERAGE(Monthly_Trend!H2:H25)","0.00"),
    ("K","L","REFUNDS (₹ Lakhs)","=SUM(Monthly_Trend!I2:I25)/100000","₹0.0"),
]
for c1,c2,lbl,fm,nf in kpis_xl:
    ws_exec.merge_cells(f"{c1}4:{c2}4"); ws_exec.merge_cells(f"{c1}5:{c2}5")
    ws_exec[f"{c1}4"] = lbl; ws_exec[f"{c1}4"].font = f_kl; ws_exec[f"{c1}4"].fill = fill_card; ws_exec[f"{c1}4"].alignment = Alignment(horizontal="center", vertical="center")
    ws_exec[f"{c1}5"] = fm; ws_exec[f"{c1}5"].font = f_kv; ws_exec[f"{c1}5"].fill = fill_card; ws_exec[f"{c1}5"].number_format = nf; ws_exec[f"{c1}5"].alignment = Alignment(horizontal="center", vertical="center")
ws_exec.row_dimensions[4].height = 18; ws_exec.row_dimensions[5].height = 34
for i in range(1, 13): ws_exec.column_dimensions[get_column_letter(i)].width = 12.5

ws_mo = wb.create_sheet("Monthly_Trend")
ws_mo.append(["Year-Month","Complaints","Resolved","SLA Met","SLA Eval","Escalated","Avg Res (hrs)","Avg CSAT","Refunds (INR)","SLA %"])
for cell in ws_mo[1]: cell.font = f_hdr; cell.fill = fill_ind
for i, r in enumerate(monthly_tbl.itertuples(index=False), start=2):
    ws_mo.append([r.year_month,int(r.complaints),int(r.resolved),int(r.sla_met_cnt),int(r.sla_eval_cnt),int(r.escalated),round(float(r.avg_res_hrs),1),round(float(r.avg_csat),2),round(float(r.refund_inr),2),f"=IFERROR(D{i}/E{i},0)"])
    ws_mo.cell(i,10).number_format = "0.0%"

ws_cat = wb.create_sheet("Category_Pareto")
ws_cat.append(["Category","Complaints","Share %","Cumulative %","SLA Met","SLA Eval","SLA %","Avg Res (hrs)","Avg CSAT","Refunds (INR)"])
for cell in ws_cat[1]: cell.font = f_hdr; cell.fill = fill_ind
for i, r in enumerate(cat_tbl.itertuples(index=False), start=2):
    ws_cat.append([r.category,int(r.complaints),f"=B{i}/SUM($B$2:$B$9)",f"=SUM($B$2:B{i})/SUM($B$2:$B$9)",int(r.sla_met_cnt),int(r.sla_eval_cnt),f"=IFERROR(E{i}/F{i},0)",round(float(r.avg_res_hrs),1),round(float(r.avg_csat),2),round(float(r.refund_inr),2)])
    ws_cat.cell(i,3).number_format = "0.0%"; ws_cat.cell(i,4).number_format = "0.0%"; ws_cat.cell(i,7).number_format = "0.0%"

ws_ch = wb.create_sheet("Channel_SLA")
ws_ch.append(["Channel","Complaints","SLA %","Escalation %","Avg Res (hrs)","Avg CSAT","Refunds (INR)"])
for cell in ws_ch[1]: cell.font = f_hdr; cell.fill = fill_ind
for r in ch_tbl.itertuples(index=False):
    ws_ch.append([r.channel,int(r.complaints),round(float(r.sla_pct)/100,4),round(float(r.esc_pct)/100,4),round(float(r.avg_res_hrs),1),round(float(r.avg_csat),2),round(float(r.refund_inr),2)])
for i in range(2, 7): ws_ch.cell(i,3).number_format = "0.0%"; ws_ch.cell(i,4).number_format = "0.0%"

ws_ct = wb.create_sheet("City_Hotspots")
ws_ct.append(["City","Complaints","SLA %","Escalated","Avg Res (hrs)","Avg CSAT","Refunds (INR)"])
for cell in ws_ct[1]: cell.font = f_hdr; cell.fill = fill_ind
for r in city_tbl.itertuples(index=False):
    ws_ct.append([r.city,int(r.complaints),round(float(r.sla_pct)/100,4),int(r.escalated),round(float(r.avg_res_hrs),1),round(float(r.avg_csat),2),round(float(r.refund_inr),2)])
for i in range(2, len(city_tbl)+2): ws_ct.cell(i,3).number_format = "0.0%"

ws_rc = wb.create_sheet("KPI_Reconciliation")
ws_rc.append(["KPI Name","Python Value","SQL Value","Diff","Status"])
for cell in ws_rc[1]: cell.font = f_hdr; cell.fill = fill_slate
for r in recon: ws_rc.append([r["kpi"], r["python"], r["sql"], r["diff"], r["status"]])

for sh in [ws_mo, ws_cat, ws_ch, ws_ct, ws_rc]:
    for col in range(1, sh.max_column + 1):
        sh.column_dimensions[get_column_letter(col)].width = 16 if col > 1 else 26

c1 = BarChart(); c1.title = "Monthly Complaints (2025–2026)"
c1.add_data(Reference(ws_mo, min_col=2, min_row=1, max_row=25), titles_from_data=True)
c1.set_categories(Reference(ws_mo, min_col=1, min_row=2, max_row=25))
c1.series[0].graphicalProperties.solidFill = "6366F1"
c1.width = 17.5; c1.height = 9.5; ws_exec.add_chart(c1, "A7")

c2 = BarChart(); c2.type = "bar"; c2.title = "Complaints by Category"
c2.add_data(Reference(ws_cat, min_col=2, min_row=1, max_row=9), titles_from_data=True)
c2.set_categories(Reference(ws_cat, min_col=1, min_row=2, max_row=9))
c2.series[0].graphicalProperties.solidFill = "8B5CF6"
c2.width = 15.5; c2.height = 9.5; ws_exec.add_chart(c2, "G7")

c3 = LineChart(); c3.title = "Monthly SLA Compliance %"
c3.add_data(Reference(ws_mo, min_col=10, min_row=1, max_row=25), titles_from_data=True)
c3.set_categories(Reference(ws_mo, min_col=1, min_row=2, max_row=25))
c3.y_axis.number_format = "0%"
c3.width = 17.5; c3.height = 9.0; ws_exec.add_chart(c3, "A26")

c4 = BarChart(); c4.type = "bar"; c4.title = "SLA Compliance % by Channel"
c4.add_data(Reference(ws_ch, min_col=3, min_row=1, max_row=6), titles_from_data=True)
c4.set_categories(Reference(ws_ch, min_col=1, min_row=2, max_row=6))
c4.series[0].graphicalProperties.solidFill = "14B8A6"
c4.width = 15.5; c4.height = 9.0; ws_exec.add_chart(c4, "G26")

wb.save(ROOT / "excel/Customer_Complaints_Analysis.xlsx")

# ---------------------------------------------------------------------------
# 6. Export Fast OLAP Cube + Ticket Queue JSON for Web Dashboard
# ---------------------------------------------------------------------------
df_v = df[df["city"] != "Unknown"].copy()
ym_list = sorted(df_v["year_month"].unique().tolist())
ymi = {v: i for i, v in enumerate(ym_list)}
cai = {v: i for i, v in enumerate(CATEGORIES)}
chi = {v: i for i, v in enumerate(CHANNELS)}
pri = {v: i for i, v in enumerate(PRIORITIES)}
cti = {v: i for i, v in enumerate(CITY_NAMES)}

# Cube: [ym_i, cat_i, ch_i, pri_i, city_i, total, resolved, sla_met, sla_eval, escalated, reopened, fcr, res_hrs_sum, csat_sum, csat_cnt, refund_sum]
cube_df = df_v.groupby(["year_month", "category", "channel", "priority", "city"]).agg(
    tot=("ticket_id", "count"),
    res=("is_resolved", "sum"),
    sm=("sla_met", lambda s: int((s == 1).sum())),
    se=("sla_met", lambda s: int(s.notna().sum())),
    esc=("is_escalated", "sum"),
    reo=("reopened_count", lambda s: int((s > 0).sum())),
    fcr=("is_fcr", "sum"),
    rs=("resolution_hours", lambda s: float(s.sum())),
    cs=("csat_score", lambda s: float(s.sum())),
    cc=("csat_score", lambda s: int(s.notna().sum())),
    rf=("refund_inr", "sum"),
).reset_index()

cube_rows = [
    [
        ymi[r.year_month], cai[r.category], chi[r.channel], pri[r.priority], cti[r.city],
        int(r.tot), int(r.res), int(r.sm), int(r.se), int(r.esc), int(r.reo), int(r.fcr),
        round(float(r.rs), 1), round(float(r.cs), 1), int(r.cc), round(float(r.rf)),
    ]
    for r in cube_df.itertuples(index=False)
]

# Static operational breakdowns
team_summary = df.groupby("support_team").agg(
    complaints=("ticket_id","count"),
    open_cnt=("is_resolved", lambda s: int((s==0).sum())),
    escalated=("is_escalated","sum"),
    sla_pct=("sla_met", lambda s: round(float((s==1).sum()/s.notna().sum()*100), 1)),
    avg_res=("resolution_hours", lambda s: round(float(s.mean()), 1)),
    avg_csat=("csat_score", lambda s: round(float(s.mean()), 2)),
).reset_index().sort_values("complaints", ascending=False).to_dict("records")

status_summary = df["status"].value_counts().reset_index()
status_summary.columns = ["status", "count"]

csat_dist = [
    {
        "score": f"{s} ★",
        "slaMet": int(((df["sla_met"] == 1) & (df["csat_score"] == s)).sum()),
        "slaBreached": int(((df["sla_met"] == 0) & (df["csat_score"] == s)).sum()),
    }
    for s in [1, 2, 3, 4, 5]
]

dow_order = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"]
dow_summary = df["day_of_week"].value_counts().reindex(dow_order).reset_index()
dow_summary.columns = ["day", "count"]
dow_summary["day"] = dow_summary["day"].str[:3]

# Curated 600 tickets queue
q_df = pd.concat([
    df[df["status"] == "Escalated"].sample(n=140, random_state=1),
    df[df["status"] == "Open"].sample(n=110, random_state=2),
    df[df["status"] == "In Progress"].sample(n=90, random_state=3),
    df[df["status"] == "Closed - Refunded"].sample(n=130, random_state=4),
    df[df["status"] == "Resolved"].sample(n=130, random_state=5),
]).sort_values("created_at", ascending=False)

tickets = [
    {
        "id": r.ticket_id, "ts": r.created_at, "cust": r.customer_id,
        "cat": r.category, "sub": r.subcategory, "ch": r.channel,
        "pri": r.priority, "city": r.city, "team": r.support_team,
        "status": r.status, "slaTarget": float(r.sla_target_hours),
        "resHrs": None if pd.isna(r.resolution_hours) else round(float(r.resolution_hours), 1),
        "slaMet": None if pd.isna(r.sla_met) else int(r.sla_met),
        "esc": int(r.is_escalated), "reo": int(r.reopened_count),
        "csat": None if pd.isna(r.csat_score) else int(r.csat_score),
        "refund": round(float(r.refund_inr), 2),
    }
    for r in q_df.itertuples(index=False)
]

# Strip heavy cube by using 4 dims? Check size!
# Better: drop priority inside cube? Let's measure first — 24*8*5*4*14 = ~53K rows max, check!
cube_payload = {
    "meta": {
        "totalComplaints": total_cmp, "dateMin": "2025-01-01", "dateMax": "2026-12-20",
        "isSynthetic": True, "missingCityExcludedFromCube": dq_city_na,
        "dq": {"dups": dq_dups, "ws": dq_ws, "cityNa": dq_city_na, "negRes": dq_neg_res},
    },
    "months": ym_list, "categories": CATEGORIES, "channels": CHANNELS, "priorities": PRIORITIES,
    "cities": [{"name": c[0], "lat": c[1], "lon": c[2]} for c in CITIES],
    "cube": cube_rows,
    "teams": team_summary,
    "statuses": status_summary.to_dict("records"),
    "csatDist": csat_dist,
    "dow": dow_summary.to_dict("records"),
}

p_cube = ROOT / "web-dashboard/public/data/cx_cube.json"
p_tix = ROOT / "web-dashboard/public/data/cx_tickets.json"
with open(p_cube, "w", encoding="utf-8") as f: json.dump(cube_payload, f, separators=(",", ":"), ensure_ascii=False)
with open(p_tix, "w", encoding="utf-8") as f: json.dump(tickets, f, separators=(",", ":"), ensure_ascii=False)

summary = {
    "total_complaints": total_cmp, "resolved": resolved_cnt,
    "resolution_rate_pct": round(resolved_cnt / total_cmp * 100, 1),
    "sla_pct": round(sla_met_tot / sla_eval * 100, 2),
    "esc_pct": round(esc_tot / total_cmp * 100, 2),
    "fcr_pct": round(fcr_tot / resolved_cnt * 100, 2),
    "reopen_pct": round(reopen_tot / total_cmp * 100, 2),
    "avg_res_hrs": avg_res, "avg_csat": avg_csat, "refund_inr": total_refund,
    "top_cat": cat_tbl.iloc[0].to_dict(), "worst_channel": ch_tbl.sort_values("sla_pct").iloc[0].to_dict(),
    "top_city": city_tbl.iloc[0].to_dict(),
    "dq": {"dups": dq_dups, "ws": dq_ws, "city_na": dq_city_na, "neg_res": dq_neg_res},
    "raw_gz_mb": round((ROOT / "data/raw/customer_complaints_raw.csv.gz").stat().st_size / (1024*1024), 2),
    "cube_kb": round(p_cube.stat().st_size / 1024, 1),
    "tickets_kb": round(p_tix.stat().st_size / 1024, 1),
    "recon_pass": all(r["status"] == "PASS" for r in recon),
    "recon_count": len(recon),
}
print("CX PIPELINE DONE!")
print(json.dumps(summary, indent=2))
for r in recon:
    if r["status"] != "PASS": print("FAIL:", r)
