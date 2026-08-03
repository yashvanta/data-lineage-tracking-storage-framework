-- ================================================================
-- DATA LINEAGE TRACKING FRAMEWORK
-- File: database/schema.sql
-- MySQL Version
-- Run: mysql -u root -p lineage_db < database/schema.sql
-- ================================================================

CREATE DATABASE IF NOT EXISTS lineage_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE lineage_db;

-- ----------------------------------------------------------------
-- TABLE 1: data_sources
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS data_sources (
    id              CHAR(36)        NOT NULL DEFAULT (UUID()),
    source_name     VARCHAR(255)    NOT NULL,
    source_type     ENUM('database','api','file','stream','manual','external') NOT NULL,
    connection_uri  TEXT,
    description     TEXT,
    owner           VARCHAR(255),
    tags            JSON,
    is_active       TINYINT(1)      NOT NULL DEFAULT 1,
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_source_name (source_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------
-- TABLE 2: data_assets
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS data_assets (
    id              CHAR(36)        NOT NULL DEFAULT (UUID()),
    asset_name      VARCHAR(255)    NOT NULL,
    asset_type      ENUM('table','view','file','topic','dataset','report','model') NOT NULL,
    source_id       CHAR(36),
    schema_name     VARCHAR(255),
    description     TEXT,
    row_count       BIGINT,
    size_bytes      BIGINT,
    columns_def     JSON,
    tags            JSON,
    owner           VARCHAR(255),
    classification  ENUM('public','internal','confidential','restricted'),
    is_active       TINYINT(1)      NOT NULL DEFAULT 1,
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_assets_source FOREIGN KEY (source_id)
        REFERENCES data_sources(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------
-- TABLE 3: transformations
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS transformations (
    id              CHAR(36)        NOT NULL DEFAULT (UUID()),
    transform_name  VARCHAR(255)    NOT NULL,
    transform_type  ENUM('etl','elt','sql','python','spark','dbt','stored_proc','api_call') NOT NULL,
    description     TEXT,
    logic_code      LONGTEXT,
    tool_used       VARCHAR(100),
    owner           VARCHAR(255),
    schedule        VARCHAR(100),
    tags            JSON,
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------
-- TABLE 4: lineage_edges
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lineage_edges (
    id                CHAR(36)      NOT NULL DEFAULT (UUID()),
    source_asset_id   CHAR(36)      NOT NULL,
    target_asset_id   CHAR(36)      NOT NULL,
    transformation_id CHAR(36),
    edge_type         ENUM('derived','copied','merged','filtered','aggregated','joined','split') NOT NULL DEFAULT 'derived',
    column_mappings   JSON,
    confidence        DECIMAL(3,2)  NOT NULL DEFAULT 1.0,
    is_active         TINYINT(1)    NOT NULL DEFAULT 1,
    created_at        DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT chk_no_self_loop CHECK (source_asset_id != target_asset_id),
    CONSTRAINT chk_confidence   CHECK (confidence BETWEEN 0 AND 1),
    CONSTRAINT fk_edge_source   FOREIGN KEY (source_asset_id)   REFERENCES data_assets(id)    ON DELETE CASCADE,
    CONSTRAINT fk_edge_target   FOREIGN KEY (target_asset_id)   REFERENCES data_assets(id)    ON DELETE CASCADE,
    CONSTRAINT fk_edge_transform FOREIGN KEY (transformation_id) REFERENCES transformations(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------
-- TABLE 5: lineage_runs
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lineage_runs (
    id                CHAR(36)      NOT NULL DEFAULT (UUID()),
    transformation_id CHAR(36)      NOT NULL,
    run_status        ENUM('pending','running','success','failed','skipped') NOT NULL,
    started_at        DATETIME,
    finished_at       DATETIME,
    rows_processed    BIGINT,
    rows_written      BIGINT,
    error_message     TEXT,
    run_metadata      JSON,
    triggered_by      VARCHAR(255),
    created_at        DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_runs_transform FOREIGN KEY (transformation_id)
        REFERENCES transformations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------
-- TABLE 6: data_quality_checks
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS data_quality_checks (
    id              CHAR(36)        NOT NULL DEFAULT (UUID()),
    asset_id        CHAR(36)        NOT NULL,
    check_name      VARCHAR(255)    NOT NULL,
    check_type      ENUM('completeness','uniqueness','validity','accuracy','consistency','timeliness'),
    rule_expression TEXT,
    threshold       DECIMAL(5,2),
    last_run_at     DATETIME,
    last_run_status ENUM('pass','fail','warn','unknown'),
    last_score      DECIMAL(5,2),
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_quality_asset FOREIGN KEY (asset_id)
        REFERENCES data_assets(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------
-- TABLE 7: audit_log
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_log (
    id          BIGINT          NOT NULL AUTO_INCREMENT,
    entity_type VARCHAR(50)     NOT NULL,
    entity_id   CHAR(36)        NOT NULL,
    action      ENUM('CREATE','UPDATE','DELETE','RUN') NOT NULL,
    changed_by  VARCHAR(255),
    changed_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    old_values  JSON,
    new_values  JSON,
    ip_address  VARCHAR(45),
    notes       TEXT,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ================================================================
-- INDEXES
-- ================================================================
CREATE INDEX idx_edges_source     ON lineage_edges(source_asset_id);
CREATE INDEX idx_edges_target     ON lineage_edges(target_asset_id);
CREATE INDEX idx_edges_transform  ON lineage_edges(transformation_id);
CREATE INDEX idx_runs_transform   ON lineage_runs(transformation_id);
CREATE INDEX idx_runs_status      ON lineage_runs(run_status);
CREATE INDEX idx_runs_created     ON lineage_runs(created_at DESC);
CREATE INDEX idx_assets_source    ON data_assets(source_id);
CREATE INDEX idx_quality_asset    ON data_quality_checks(asset_id);
CREATE INDEX idx_audit_entity     ON audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_changed_at ON audit_log(changed_at DESC);

-- ================================================================
-- VIEW 1: v_lineage_graph
-- ================================================================
CREATE OR REPLACE VIEW v_lineage_graph AS
SELECT
    e.id              AS edge_id,
    e.edge_type,
    e.confidence,
    sa.id             AS source_id,
    sa.asset_name     AS source_name,
    sa.asset_type     AS source_type,
    sa.schema_name    AS source_layer,
    ta.id             AS target_id,
    ta.asset_name     AS target_name,
    ta.asset_type     AS target_type,
    ta.schema_name    AS target_layer,
    t.id              AS transform_id,
    t.transform_name,
    t.transform_type,
    t.tool_used,
    e.created_at
FROM  lineage_edges e
JOIN  data_assets sa ON e.source_asset_id = sa.id
JOIN  data_assets ta ON e.target_asset_id = ta.id
LEFT JOIN transformations t ON e.transformation_id = t.id
WHERE e.is_active = 1;

-- ================================================================
-- VIEW 2: v_asset_lineage_summary
-- ================================================================
CREATE OR REPLACE VIEW v_asset_lineage_summary AS
SELECT
    a.id,
    a.asset_name,
    a.asset_type,
    a.schema_name,
    a.owner,
    a.classification,
    COUNT(DISTINCT ein.id)  AS upstream_count,
    COUNT(DISTINCT eout.id) AS downstream_count,
    MAX(r.finished_at)      AS last_processed_at
FROM  data_assets a
LEFT JOIN lineage_edges ein  ON ein.target_asset_id  = a.id AND ein.is_active = 1
LEFT JOIN lineage_edges eout ON eout.source_asset_id = a.id AND eout.is_active = 1
LEFT JOIN transformations t  ON eout.transformation_id = t.id
LEFT JOIN lineage_runs r     ON r.transformation_id = t.id AND r.run_status = 'success'
WHERE a.is_active = 1
GROUP BY a.id, a.asset_name, a.asset_type, a.schema_name, a.owner, a.classification;