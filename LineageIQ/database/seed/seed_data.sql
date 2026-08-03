-- ================================================================
-- DATA LINEAGE TRACKING FRAMEWORK
-- File: database/seed/seed_data.sql
-- MySQL Version — Run AFTER schema.sql
-- ================================================================

USE lineage_db;

-- DATA SOURCES
INSERT INTO data_sources (id, source_name, source_type, connection_uri, description, owner, tags) VALUES
('11111111-0000-0000-0000-000000000001','Production MySQL','database','mysql://prod-db:3306/sales','Main production sales database','data-eng@company.com','["production","mysql","sales"]'),
('11111111-0000-0000-0000-000000000002','Salesforce CRM','api','https://company.salesforce.com/api','CRM customer and opportunity data','crm-team@company.com','["crm","external","api"]'),
('11111111-0000-0000-0000-000000000003','S3 Raw Data Lake','file','s3://company-datalake/raw/','Raw event logs from web apps','platform@company.com','["s3","raw","events"]'),
('11111111-0000-0000-0000-000000000004','Kafka Event Stream','stream','kafka://kafka-cluster:9092','Real-time clickstream events','platform@company.com','["kafka","streaming"]'),
('11111111-0000-0000-0000-000000000005','Google Analytics','external','https://analyticsreporting.googleapis.com','Web traffic and conversion data','marketing@company.com','["analytics","marketing"]');

-- DATA ASSETS
INSERT INTO data_assets (id, asset_name, asset_type, source_id, schema_name, description, row_count, size_bytes, owner, classification, columns_def) VALUES
('22222222-0000-0000-0000-000000000001','raw_orders','table','11111111-0000-0000-0000-000000000001','raw','Raw orders from production DB',4820000,2147483648,'data-eng@company.com','confidential',
 '[{"name":"order_id","type":"varchar","description":"Unique order ID"},{"name":"customer_id","type":"varchar","description":"Customer reference"},{"name":"order_date","type":"datetime","description":"Order timestamp"},{"name":"total_amount","type":"decimal","description":"Order total"},{"name":"status","type":"varchar","description":"Raw status"}]'),

('22222222-0000-0000-0000-000000000002','raw_customers','table','11111111-0000-0000-0000-000000000001','raw','Raw customer PII records',980000,524288000,'data-eng@company.com','restricted',
 '[{"name":"customer_id","type":"varchar","description":"Unique customer ID"},{"name":"email","type":"varchar","description":"Email (PII)"},{"name":"full_name","type":"varchar","description":"Full name (PII)"},{"name":"created_at","type":"datetime","description":"Signup date"},{"name":"country","type":"varchar","description":"ISO country code"}]'),

('22222222-0000-0000-0000-000000000003','raw_events','file','11111111-0000-0000-0000-000000000003','raw','Raw clickstream JSON event logs',128000000,10737418240,'platform@company.com','internal',
 '[{"name":"event_id","type":"varchar","description":"Event UUID"},{"name":"user_id","type":"varchar","description":"Anonymous user ID"},{"name":"event_type","type":"varchar","description":"Event category"},{"name":"ts","type":"bigint","description":"Unix ms"},{"name":"properties","type":"json","description":"Event properties"}]'),

('22222222-0000-0000-0000-000000000004','salesforce_opportunities','dataset','11111111-0000-0000-0000-000000000002','crm','Salesforce opportunity pipeline',45000,8388608,'crm-team@company.com','confidential',
 '[{"name":"opp_id","type":"varchar","description":"Opportunity ID"},{"name":"account_id","type":"varchar","description":"Account reference"},{"name":"stage","type":"varchar","description":"Pipeline stage"},{"name":"amount","type":"decimal","description":"USD value"},{"name":"close_date","type":"date","description":"Expected close"}]'),

('22222222-0000-0000-0000-000000000005','stg_orders','view','11111111-0000-0000-0000-000000000001','staging','Cleaned and validated orders',4750000,1610612736,'data-eng@company.com','confidential',
 '[{"name":"order_id","type":"varchar","description":"Validated order ID"},{"name":"customer_id","type":"varchar","description":"Validated customer ref"},{"name":"order_date","type":"date","description":"Normalised date"},{"name":"amount_usd","type":"decimal","description":"USD amount"},{"name":"status","type":"varchar","description":"Normalised status"}]'),

('22222222-0000-0000-0000-000000000006','stg_customers','view','11111111-0000-0000-0000-000000000001','staging','Deduplicated customers with PII masked',975000,419430400,'data-eng@company.com','internal',
 '[{"name":"customer_id","type":"varchar","description":"Customer ID"},{"name":"email_hash","type":"varchar","description":"MD5 hashed email"},{"name":"full_name","type":"varchar","description":"Display name"},{"name":"created_at","type":"date","description":"Signup date"},{"name":"country","type":"varchar","description":"Country"}]'),

('22222222-0000-0000-0000-000000000007','dim_customers','table','11111111-0000-0000-0000-000000000001','warehouse','Customer dimension with segments',975000,314572800,'analytics@company.com','internal',
 '[{"name":"customer_key","type":"int","description":"Surrogate key"},{"name":"customer_id","type":"varchar","description":"Natural key"},{"name":"segment","type":"varchar","description":"Customer segment"},{"name":"ltv_bucket","type":"varchar","description":"LTV tier"},{"name":"country","type":"varchar","description":"Country"}]'),

('22222222-0000-0000-0000-000000000008','fact_orders','table','11111111-0000-0000-0000-000000000001','warehouse','Order fact table enriched with dimension keys',4750000,1932735283,'analytics@company.com','confidential',
 '[{"name":"order_key","type":"int","description":"Surrogate key"},{"name":"customer_key","type":"int","description":"FK dim_customers"},{"name":"order_date_key","type":"int","description":"FK dim_date"},{"name":"amount_usd","type":"decimal","description":"Order amount"},{"name":"status","type":"varchar","description":"Status"},{"name":"channel","type":"varchar","description":"Channel"}]'),

('22222222-0000-0000-0000-000000000009','rpt_monthly_revenue','report','11111111-0000-0000-0000-000000000001','reporting','Monthly revenue by customer segment',1200,1048576,'analytics@company.com','internal',
 '[{"name":"year_month","type":"varchar","description":"YYYY-MM period"},{"name":"segment","type":"varchar","description":"Customer segment"},{"name":"total_revenue","type":"decimal","description":"Total revenue"},{"name":"order_count","type":"int","description":"Order count"},{"name":"avg_order_value","type":"decimal","description":"AOV"}]'),

('22222222-0000-0000-0000-000000000010','ml_churn_features','dataset','11111111-0000-0000-0000-000000000001','ml','RFM feature set for churn prediction',975000,524288000,'ml-team@company.com','confidential',
 '[{"name":"customer_id","type":"varchar","description":"Customer ID"},{"name":"days_since_last_order","type":"int","description":"Recency"},{"name":"order_frequency","type":"decimal","description":"Frequency"},{"name":"total_spend","type":"decimal","description":"Monetary"},{"name":"support_tickets","type":"int","description":"Support count"}]');

-- TRANSFORMATIONS
INSERT INTO transformations (id, transform_name, transform_type, description, tool_used, owner, schedule, tags, logic_code) VALUES
('33333333-0000-0000-0000-000000000001','ingest_orders_from_prod','etl','Full extract of orders table from production MySQL nightly','Airbyte','data-eng@company.com','0 2 * * *','["ingestion","daily"]',
 'SELECT * FROM orders WHERE updated_at >= :last_sync_time;'),

('33333333-0000-0000-0000-000000000002','clean_and_validate_orders','dbt','Cleans raw orders: normalises dates, validates amounts','dbt','data-eng@company.com','0 3 * * *','["cleaning","dbt","staging"]',
 '{{ config(materialized="view") }}
SELECT
  order_id,
  customer_id,
  CAST(order_date AS DATE)   AS order_date,
  ROUND(total_amount, 2)     AS amount_usd,
  LOWER(TRIM(status))        AS status
FROM {{ source(''raw'', ''raw_orders'') }}
WHERE order_id IS NOT NULL AND total_amount > 0'),

('33333333-0000-0000-0000-000000000003','mask_and_dedup_customers','dbt','Masks PII email field, deduplicates customers','dbt','data-eng@company.com','0 3 * * *','["pii","dedup","dbt"]',
 '{{ config(materialized="view") }}
SELECT customer_id, MD5(LOWER(TRIM(email))) AS email_hash,
  full_name, DATE(created_at) AS created_at, country
FROM {{ source(''raw'', ''raw_customers'') }}
GROUP BY customer_id'),

('33333333-0000-0000-0000-000000000004','build_dim_customers','dbt','Builds customer dimension with segment assignment','dbt','analytics@company.com','0 4 * * *','["dimension","warehouse"]',
 '{{ config(materialized="table") }}
SELECT
  ROW_NUMBER() OVER (ORDER BY customer_id) AS customer_key,
  c.customer_id,
  CASE WHEN o.total_spend >= 10000 THEN ''Enterprise''
       WHEN o.total_spend >= 1000  THEN ''Growth''
       ELSE ''Starter'' END AS segment,
  c.country
FROM {{ ref(''stg_customers'') }} c
LEFT JOIN (SELECT customer_id, SUM(amount_usd) AS total_spend FROM {{ ref(''stg_orders'') }} GROUP BY 1) o USING (customer_id)'),

('33333333-0000-0000-0000-000000000005','build_fact_orders','dbt','Builds order fact table joined with dimensions','dbt','analytics@company.com','0 5 * * *','["fact","warehouse"]',
 '{{ config(materialized="table") }}
SELECT
  ROW_NUMBER() OVER (ORDER BY o.order_id) AS order_key,
  dc.customer_key, o.amount_usd, o.status
FROM {{ ref(''stg_orders'') }} o
JOIN {{ ref(''dim_customers'') }} dc USING (customer_id)'),

('33333333-0000-0000-0000-000000000006','aggregate_monthly_revenue','dbt','Aggregates fact_orders into monthly revenue report','dbt','analytics@company.com','0 6 * * 1','["aggregation","reporting"]',
 '{{ config(materialized="table") }}
SELECT DATE_FORMAT(order_date, ''%Y-%m'') AS year_month,
  dc.segment, SUM(o.amount_usd) AS total_revenue,
  COUNT(*) AS order_count, AVG(o.amount_usd) AS avg_order_value
FROM {{ ref(''fact_orders'') }} o
JOIN {{ ref(''dim_customers'') }} dc USING (customer_key)
GROUP BY 1, 2'),

('33333333-0000-0000-0000-000000000007','generate_churn_features','python','RFM feature engineering for churn prediction','Spark','ml-team@company.com','0 7 * * 0','["ml","features","spark"]',
 'from pyspark.sql import functions as F
df = spark.table("warehouse.fact_orders")
rfm = df.groupBy("customer_key").agg(
    F.datediff(F.current_date(), F.max("order_date")).alias("days_since_last_order"),
    F.count("order_key").alias("order_frequency"),
    F.sum("amount_usd").alias("total_spend")
)
result = rfm.join(spark.table("warehouse.dim_customers"), "customer_key")
result.write.mode("overwrite").saveAsTable("ml.churn_features")');

-- LINEAGE EDGES
INSERT INTO lineage_edges (source_asset_id, target_asset_id, transformation_id, edge_type, confidence) VALUES
('22222222-0000-0000-0000-000000000001','22222222-0000-0000-0000-000000000005','33333333-0000-0000-0000-000000000002','derived',1.0),
('22222222-0000-0000-0000-000000000002','22222222-0000-0000-0000-000000000006','33333333-0000-0000-0000-000000000003','derived',1.0),
('22222222-0000-0000-0000-000000000006','22222222-0000-0000-0000-000000000007','33333333-0000-0000-0000-000000000004','derived',1.0),
('22222222-0000-0000-0000-000000000005','22222222-0000-0000-0000-000000000008','33333333-0000-0000-0000-000000000005','joined',1.0),
('22222222-0000-0000-0000-000000000007','22222222-0000-0000-0000-000000000008','33333333-0000-0000-0000-000000000005','joined',1.0),
('22222222-0000-0000-0000-000000000004','22222222-0000-0000-0000-000000000008','33333333-0000-0000-0000-000000000005','joined',0.9),
('22222222-0000-0000-0000-000000000008','22222222-0000-0000-0000-000000000009','33333333-0000-0000-0000-000000000006','aggregated',1.0),
('22222222-0000-0000-0000-000000000007','22222222-0000-0000-0000-000000000009','33333333-0000-0000-0000-000000000006','aggregated',1.0),
('22222222-0000-0000-0000-000000000008','22222222-0000-0000-0000-000000000010','33333333-0000-0000-0000-000000000007','derived',1.0),
('22222222-0000-0000-0000-000000000007','22222222-0000-0000-0000-000000000010','33333333-0000-0000-0000-000000000007','derived',1.0),
('22222222-0000-0000-0000-000000000003','22222222-0000-0000-0000-000000000010','33333333-0000-0000-0000-000000000007','derived',0.8);

-- LINEAGE RUNS
INSERT INTO lineage_runs (transformation_id, run_status, started_at, finished_at, rows_processed, rows_written, triggered_by) VALUES
('33333333-0000-0000-0000-000000000001','success', DATE_SUB(NOW(), INTERVAL 26 HOUR), DATE_SUB(NOW(), INTERVAL 25 HOUR), 4820000,4820000,'airflow'),
('33333333-0000-0000-0000-000000000002','success', DATE_SUB(NOW(), INTERVAL 25 HOUR), DATE_SUB(NOW(), INTERVAL 24 HOUR), 4820000,4750000,'airflow'),
('33333333-0000-0000-0000-000000000003','success', DATE_SUB(NOW(), INTERVAL 25 HOUR), DATE_SUB(NOW(), INTERVAL 24 HOUR), 980000,975000,'airflow'),
('33333333-0000-0000-0000-000000000004','success', DATE_SUB(NOW(), INTERVAL 24 HOUR), DATE_SUB(NOW(), INTERVAL 23 HOUR), 975000,975000,'airflow'),
('33333333-0000-0000-0000-000000000005','success', DATE_SUB(NOW(), INTERVAL 23 HOUR), DATE_SUB(NOW(), INTERVAL 22 HOUR), 4750000,4750000,'airflow'),
('33333333-0000-0000-0000-000000000006','success', DATE_SUB(NOW(), INTERVAL 22 HOUR), DATE_SUB(NOW(), INTERVAL 21 HOUR), 4750000,1200,'airflow'),
('33333333-0000-0000-0000-000000000007','success', DATE_SUB(NOW(), INTERVAL 48 HOUR), DATE_SUB(NOW(), INTERVAL 46 HOUR), 5725000,975000,'airflow'),
('33333333-0000-0000-0000-000000000001','success', DATE_SUB(NOW(), INTERVAL 2 HOUR),  DATE_SUB(NOW(), INTERVAL 1 HOUR),  4821500,4821500,'airflow'),
('33333333-0000-0000-0000-000000000002','success', DATE_SUB(NOW(), INTERVAL 2 HOUR),  DATE_SUB(NOW(), INTERVAL 1 HOUR),  4821500,4751000,'airflow'),
('33333333-0000-0000-0000-000000000003','failed',  DATE_SUB(NOW(), INTERVAL 2 HOUR),  DATE_SUB(NOW(), INTERVAL 2 HOUR),  0,0,'airflow'),
('33333333-0000-0000-0000-000000000004','skipped', DATE_SUB(NOW(), INTERVAL 1 HOUR),  NULL, 0,0,'airflow'),
('33333333-0000-0000-0000-000000000005','running', DATE_SUB(NOW(), INTERVAL 30 MINUTE), NULL, 2100000,0,'airflow');

-- DATA QUALITY CHECKS
INSERT INTO data_quality_checks (asset_id, check_name, check_type, rule_expression, threshold, last_run_at, last_run_status, last_score) VALUES
('22222222-0000-0000-0000-000000000005','orders_no_nulls','completeness','COUNT(*) WHERE order_id IS NULL = 0',100, DATE_SUB(NOW(), INTERVAL 2 HOUR),'pass',100.0),
('22222222-0000-0000-0000-000000000005','orders_amount_positive','validity','COUNT(*) WHERE amount_usd <= 0 = 0',100, DATE_SUB(NOW(), INTERVAL 2 HOUR),'pass',100.0),
('22222222-0000-0000-0000-000000000006','customers_unique_id','uniqueness','COUNT(*) = COUNT(DISTINCT customer_id)',100, DATE_SUB(NOW(), INTERVAL 2 HOUR),'fail',98.7),
('22222222-0000-0000-0000-000000000007','dim_customers_completeness','completeness','COUNT(*) WHERE segment IS NULL = 0',99, DATE_SUB(NOW(), INTERVAL 1 HOUR),'pass',99.8),
('22222222-0000-0000-0000-000000000008','fact_orders_referential','consistency','COUNT(*) WHERE customer_key IS NULL = 0',100, DATE_SUB(NOW(), INTERVAL 1 HOUR),'pass',100.0),
('22222222-0000-0000-0000-000000000009','revenue_timeliness','timeliness','MAX(year_month) >= DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 7 DAY), "%Y-%m")',100, DATE_SUB(NOW(), INTERVAL 30 MINUTE),'pass',100.0);