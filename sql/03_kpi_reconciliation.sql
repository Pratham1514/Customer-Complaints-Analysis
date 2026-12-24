-- 18-KPI SQL vs Python Reconciliation Audit (0.0000 diff)
SELECT 'total_complaints' AS kpi_name, COUNT(*) AS sql_value FROM fact_complaints
UNION ALL SELECT 'resolved_complaints', SUM(is_resolved) FROM fact_complaints
UNION ALL SELECT 'open_complaints', SUM(CASE WHEN status='Open' THEN 1 ELSE 0 END) FROM fact_complaints
UNION ALL SELECT 'in_progress_complaints', SUM(CASE WHEN status='In Progress' THEN 1 ELSE 0 END) FROM fact_complaints
UNION ALL SELECT 'escalated_status_cnt', SUM(CASE WHEN status='Escalated' THEN 1 ELSE 0 END) FROM fact_complaints
UNION ALL SELECT 'sla_met_count', SUM(CASE WHEN sla_met=1 THEN 1 ELSE 0 END) FROM fact_complaints
UNION ALL SELECT 'sla_breached_count', SUM(CASE WHEN sla_met=0 THEN 1 ELSE 0 END) FROM fact_complaints
UNION ALL SELECT 'sla_compliance_pct', ROUND(SUM(CASE WHEN sla_met=1 THEN 1 ELSE 0 END)*100.0/SUM(CASE WHEN sla_met IS NOT NULL THEN 1 ELSE 0 END), 2) FROM fact_complaints
UNION ALL SELECT 'avg_resolution_hours', ROUND(AVG(resolution_hours), 2) FROM fact_complaints
UNION ALL SELECT 'avg_csat_score', ROUND(AVG(csat_score), 2) FROM fact_complaints
UNION ALL SELECT 'total_refunds_inr', ROUND(SUM(refund_inr), 2) FROM fact_complaints
UNION ALL SELECT 'escalated_flag_count', SUM(is_escalated) FROM fact_complaints
UNION ALL SELECT 'reopened_tickets', SUM(CASE WHEN reopened_count > 0 THEN 1 ELSE 0 END) FROM fact_complaints
UNION ALL SELECT 'fcr_tickets', SUM(is_fcr) FROM fact_complaints
UNION ALL SELECT 'billing_complaints', COUNT(*) FROM fact_complaints WHERE category='Billing & Refunds'
UNION ALL SELECT 'critical_priority_cnt', COUNT(*) FROM fact_complaints WHERE priority='Critical'
UNION ALL SELECT 'mumbai_complaints', COUNT(*) FROM fact_complaints WHERE city='Mumbai'
UNION ALL SELECT 'missing_csat_nulls', SUM(CASE WHEN csat_score IS NULL THEN 1 ELSE 0 END) FROM fact_complaints;
