-- Migration 002: Data quality checks — MySQL Version
USE lineage_db;

CREATE TABLE IF NOT EXISTS data_quality_checks (
    id              CHAR(36)     NOT NULL DEFAULT (UUID()),
    asset_id        CHAR(36)     NOT NULL,
    check_name      VARCHAR(255) NOT NULL,
    check_type      ENUM('completeness','uniqueness','validity','accuracy','consistency','timeliness'),
    rule_expression TEXT,
    threshold       DECIMAL(5,2),
    last_run_at     DATETIME,
    last_run_status ENUM('pass','fail','warn','unknown'),
    last_score      DECIMAL(5,2),
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_quality_asset FOREIGN KEY (asset_id)
        REFERENCES data_assets(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_quality_asset  ON data_quality_checks(asset_id);
CREATE INDEX idx_quality_status ON data_quality_checks(last_run_status);