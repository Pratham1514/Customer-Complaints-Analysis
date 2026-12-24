-- ============================================================================
-- Customer Complaints Analysis | 02_cx_business_analysis.sql
-- Dialect: MySQL 8.0+ (CTEs & Window Functions)
-- ============================================================================

-- 1. Executive CX KPIs
SELECT COUNT(*) AS total_complaints,
       SUM(is_resolved) AS resolved,
       ROUND(SUM(is_resolved)*100.0/COUNT(*), 2) AS resolution_rate_pct,
       ROUND(SUM(CASE WHEN sla_met=1 THEN 1 ELSE 0 END)*100.0/NULLIF(SUM(CASE WHEN sla_met IS NOT NULL THEN 1 ELSE 0 END),0), 2) AS sla_compliance_pct,
       ROUND(AVG(resolution_hours), 2) AS avg_res_hours,
       ROUND(AVG(csat_score), 2) AS avg_csat,
       ROUND(SUM(is_escalated)*100.0/COUNT(*), 2) AS escalation_rate_pct,
       ROUND(SUM(refund_inr), 2) AS total_refunds_inr
FROM fact_complaints;

-- 2. Root-Cause Pareto (Category share + cumulative %)
WITH cat AS (
    SELECT category, COUNT(*) AS complaints, ROUND(SUM(refund_inr),2) AS refunds_inr
    FROM fact_complaints GROUP BY category
)
SELECT category, complaints,
       ROUND(complaints*100.0/SUM(complaints) OVER (), 2) AS share_pct,
       ROUND(SUM(complaints) OVER (ORDER BY complaints DESC)*100.0/SUM(complaints) OVER (), 2) AS cum_share_pct,
       refunds_inr
FROM cat ORDER BY complaints DESC;

-- 3. Channel SLA, Escalation & CSAT Comparison
SELECT channel, COUNT(*) AS tickets,
       ROUND(SUM(CASE WHEN sla_met=1 THEN 1 ELSE 0 END)*100.0/NULLIF(SUM(CASE WHEN sla_met IS NOT NULL THEN 1 ELSE 0 END),0), 2) AS sla_pct,
       ROUND(SUM(is_escalated)*100.0/COUNT(*), 2) AS escalation_pct,
       ROUND(AVG(resolution_hours), 2) AS avg_res_hrs,
       ROUND(AVG(csat_score), 2) AS avg_csat
FROM fact_complaints GROUP BY channel ORDER BY sla_pct DESC;

-- 4. Priority SLA Target vs Actual
SELECT priority, sla_target_hours, COUNT(*) AS tickets,
       ROUND(AVG(resolution_hours), 2) AS actual_avg_hrs,
       ROUND(SUM(CASE WHEN sla_met=1 THEN 1 ELSE 0 END)*100.0/NULLIF(SUM(CASE WHEN sla_met IS NOT NULL THEN 1 ELSE 0 END),0), 2) AS sla_pct
FROM fact_complaints GROUP BY priority, sla_target_hours ORDER BY sla_target_hours;

-- 5. Monthly Volume & MoM Change (LAG)
WITH m AS (
    SELECT year_month, COUNT(*) AS tickets,
           ROUND(SUM(CASE WHEN sla_met=1 THEN 1 ELSE 0 END)*100.0/NULLIF(SUM(CASE WHEN sla_met IS NOT NULL THEN 1 ELSE 0 END),0), 2) AS sla_pct
    FROM fact_complaints GROUP BY year_month
)
SELECT year_month, tickets, sla_pct,
       ROUND((tickets - LAG(tickets) OVER (ORDER BY year_month))*100.0/NULLIF(LAG(tickets) OVER (ORDER BY year_month),0), 2) AS mom_growth_pct
FROM m ORDER BY year_month;

-- 6. City Hotspot Ranking
SELECT city, COUNT(*) AS tickets,
       ROUND(SUM(CASE WHEN sla_met=1 THEN 1 ELSE 0 END)*100.0/NULLIF(SUM(CASE WHEN sla_met IS NOT NULL THEN 1 ELSE 0 END),0), 2) AS sla_pct,
       ROUND(AVG(csat_score), 2) AS avg_csat,
       ROUND(SUM(refund_inr), 2) AS refunds_inr
FROM fact_complaints WHERE city <> 'Unknown' GROUP BY city ORDER BY tickets DESC;
