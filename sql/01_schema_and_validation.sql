-- ============================================================================
-- Customer Complaints Analysis | 01_schema_and_validation.sql
-- Dialect: MySQL 8.0+ (Synthetic 65,000-complaint CX operations dataset)
-- ============================================================================
CREATE DATABASE IF NOT EXISTS cx_complaints_analytics;
USE cx_complaints_analytics;

CREATE TABLE IF NOT EXISTS dim_city (
    city VARCHAR(60) PRIMARY KEY,
    lat  DECIMAL(8,4) NOT NULL,
    lon  DECIMAL(8,4) NOT NULL
);

CREATE TABLE IF NOT EXISTS fact_complaints (
    ticket_id         VARCHAR(16)   PRIMARY KEY,
    created_at        DATETIME      NOT NULL,
    created_date      DATE          NOT NULL,
    year_month        CHAR(7)       NOT NULL,
    day_of_week       VARCHAR(15)   NOT NULL,
    customer_id       VARCHAR(16)   NOT NULL,
    category          VARCHAR(40)   NOT NULL,
    subcategory       VARCHAR(45)   NOT NULL,
    channel           VARCHAR(30)   NOT NULL,
    priority          VARCHAR(15)   NOT NULL,
    city              VARCHAR(60)   NOT NULL,
    support_team      VARCHAR(35)   NOT NULL,
    status            VARCHAR(25)   NOT NULL,
    sla_target_hours  DECIMAL(5,1)  NOT NULL,
    resolution_hours  DECIMAL(6,1)  NULL,
    sla_met           TINYINT(1)    NULL,
    is_escalated      TINYINT(1)    NOT NULL,
    reopened_count    TINYINT       NOT NULL,
    csat_score        TINYINT       NULL,
    refund_inr        DECIMAL(10,2) NOT NULL,
    is_resolved       TINYINT(1)    NOT NULL,
    is_fcr            TINYINT(1)    NOT NULL
);

-- DQ Checks
SELECT COUNT(*) AS total_rows, COUNT(DISTINCT ticket_id) AS distinct_ids FROM fact_complaints;
SELECT SUM(CASE WHEN resolution_hours < 0 THEN 1 ELSE 0 END) AS neg_res_hrs,
       SUM(CASE WHEN city = 'Unknown' THEN 1 ELSE 0 END) AS unknown_city,
       SUM(CASE WHEN csat_score IS NULL THEN 1 ELSE 0 END) AS null_csat
FROM fact_complaints;
