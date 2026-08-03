-- Migration 001: Core tables — MySQL Version
USE lineage_db;

CREATE TABLE IF NOT EXISTS data_sources (
    id             CHAR(36)     NOT NULL DEFAULT (UUID()),
    source_name    VARCHAR(255) NOT NULL,
    source_type    ENUM('database','api','file','stream','manual','external') NOT NULL,
    connection_uri TEXT, description TEXT, owner VARCHAR(255), tags JSON,
    is_active      TINYINT(1)   NOT NULL DEFAULT 1,
    created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_source_name (source_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS data_assets (
    id             CHAR(36)     NOT NULL DEFAULT (UUID()),
    asset_name     VARCHAR(255) NOT NULL,
    asset_type     ENUM('table','view','file','topic','dataset','report','model') NOT NULL,
    source_id      CHAR(36),
    schema_name    VARCHAR(255), description TEXT,
    row_count      BIGINT, size_bytes BIGINT, columns_def JSON, tags JSON,
    owner          VARCHAR(255),
    classification ENUM('public','internal','confidential','restricted'),
    is_active      TINYINT(1)   NOT NULL DEFAULT 1,
    created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_assets_source FOREIGN KEY (source_id) REFERENCES data_sources(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS transformations (
    id             CHAR(36)     NOT NULL DEFAULT (UUID()),
    transform_name VARCHAR(255) NOT NULL,
    transform_type ENUM('etl','elt','sql','python','spark','dbt','stored_proc','api_call') NOT NULL,
    description TEXT, logic_code LONGTEXT, tool_used VARCHAR(100),
    owner VARCHAR(255), schedule VARCHAR(100), tags JSON,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS lineage_edges (
    id                CHAR(36)     NOT NULL DEFAULT (UUID()),
    source_asset_id   CHAR(36)     NOT NULL,
    target_asset_id   CHAR(36)     NOT NULL,
    transformation_id CHAR(36),
    edge_type         ENUM('derived','copied','merged','filtered','aggregated','joined','split') NOT NULL DEFAULT 'derived',
    column_mappings   JSON,
    confidence        DECIMAL(3,2) NOT NULL DEFAULT 1.0,
    is_active         TINYINT(1)   NOT NULL DEFAULT 1,
    created_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_edge_source    FOREIGN KEY (source_asset_id)   REFERENCES data_assets(id)    ON DELETE CASCADE,
    CONSTRAINT fk_edge_target    FOREIGN KEY (target_asset_id)   REFERENCES data_assets(id)    ON DELETE CASCADE,
    CONSTRAINT fk_edge_transform FOREIGN KEY (transformation_id) REFERENCES transformations(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS lineage_runs (
    id                CHAR(36)     NOT NULL DEFAULT (UUID()),
    transformation_id CHAR(36)     NOT NULL,
    run_status        ENUM('pending','running','success','failed','skipped') NOT NULL,
    started_at DATETIME, finished_at DATETIME,
    rows_processed BIGINT, rows_written BIGINT, error_message TEXT,
    run_metadata JSON, triggered_by VARCHAR(255),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_runs_transform FOREIGN KEY (transformation_id) REFERENCES transformations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_edges_source   ON lineage_edges(source_asset_id);
CREATE INDEX idx_edges_target   ON lineage_edges(target_asset_id);
CREATE INDEX idx_runs_transform ON lineage_runs(transformation_id);
CREATE INDEX idx_assets_source  ON data_assets(source_id);