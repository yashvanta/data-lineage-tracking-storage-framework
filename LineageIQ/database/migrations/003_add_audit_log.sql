-- Migration 003: Audit log + views — MySQL Version
USE lineage_db;

CREATE TABLE IF NOT EXISTS audit_log (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    entity_type VARCHAR(50)  NOT NULL,
    entity_id   CHAR(36)     NOT NULL,
    action      ENUM('CREATE','UPDATE','DELETE','RUN') NOT NULL,
    changed_by  VARCHAR(255),
    changed_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    old_values  JSON,
    new_values  JSON,
    ip_address  VARCHAR(45),
    notes       TEXT,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_audit_entity     ON audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_changed_at ON audit_log(changed_at DESC);

CREATE OR REPLACE VIEW v_lineage_graph AS
SELECT e.id AS edge_id, e.edge_type, e.confidence,
    sa.id AS source_id, sa.asset_name AS source_name, sa.asset_type AS source_type, sa.schema_name AS source_layer,
    ta.id AS target_id, ta.asset_name AS target_name, ta.asset_type AS target_type, ta.schema_name AS target_layer,
    t.id AS transform_id, t.transform_name, t.transform_type, t.tool_used, e.created_at
FROM lineage_edges e
JOIN data_assets sa ON e.source_asset_id = sa.id
JOIN data_assets ta ON e.target_asset_id = ta.id
LEFT JOIN transformations t ON e.transformation_id = t.id
WHERE e.is_active = 1;

CREATE OR REPLACE VIEW v_asset_lineage_summary AS
SELECT a.id, a.asset_name, a.asset_type, a.schema_name, a.owner, a.classification,
    COUNT(DISTINCT ein.id)  AS upstream_count,
    COUNT(DISTINCT eout.id) AS downstream_count
FROM data_assets a
LEFT JOIN lineage_edges ein  ON ein.target_asset_id  = a.id AND ein.is_active = 1
LEFT JOIN lineage_edges eout ON eout.source_asset_id = a.id AND eout.is_active = 1
WHERE a.is_active = 1
GROUP BY a.id, a.asset_name, a.asset_type, a.schema_name, a.owner, a.classification;