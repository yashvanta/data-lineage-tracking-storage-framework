// backend/routes/lineage.js
const router = require('express').Router();
const { db }           = require('../db/pool');
const { asyncHandler } = require('../utils/helpers');
const { writeAudit }   = require('../middleware/audit');

// GET /api/lineage
router.get('/', asyncHandler(async (req, res) => {
  res.json((await db(`SELECT * FROM v_lineage_graph ORDER BY created_at DESC`)).rows);
}));

// GET /api/lineage/graph  — D3 nodes + links
router.get('/graph', asyncHandler(async (req, res) => {
  const [assets, edges] = await Promise.all([
    db(`SELECT id,asset_name,asset_type,schema_name,owner,classification FROM data_assets WHERE is_active`),
    db(`SELECT * FROM v_lineage_graph`)
  ]);
  res.json({
    nodes: assets.rows.map(a => ({ id:a.id, label:a.asset_name, type:a.asset_type, layer:a.schema_name, owner:a.owner, class:a.classification })),
    links: edges.rows.map(e => ({ id:e.edge_id, source:e.source_id, target:e.target_id, label:e.transform_name||e.edge_type, edgeType:e.edge_type, confidence:parseFloat(e.confidence) }))
  });
}));

// GET /api/lineage/upstream/:assetId
router.get('/upstream/:assetId', asyncHandler(async (req, res) => {
  const depth = Math.min(parseInt(req.query.depth) || 5, 10);
  const r = await db(`
    WITH RECURSIVE upstream AS (
      SELECT e.source_asset_id AS asset_id, sa.asset_name, sa.asset_type, sa.schema_name,
             t.transform_name, e.edge_type, e.confidence, 1 AS depth,
             ARRAY[e.source_asset_id::TEXT] AS visited
      FROM lineage_edges e
      JOIN data_assets sa ON e.source_asset_id=sa.id
      LEFT JOIN transformations t ON e.transformation_id=t.id
      WHERE e.target_asset_id=$1 AND e.is_active
      UNION ALL
      SELECT e.source_asset_id, sa.asset_name, sa.asset_type, sa.schema_name,
             t.transform_name, e.edge_type, e.confidence, u.depth+1,
             u.visited || e.source_asset_id::TEXT
      FROM lineage_edges e
      JOIN upstream u ON e.target_asset_id=u.asset_id
      JOIN data_assets sa ON e.source_asset_id=sa.id
      LEFT JOIN transformations t ON e.transformation_id=t.id
      WHERE e.is_active AND u.depth<$2 AND NOT(e.source_asset_id::TEXT=ANY(u.visited))
    )
    SELECT DISTINCT ON (asset_id) * FROM upstream ORDER BY asset_id, depth
  `, [req.params.assetId, depth]);
  res.json(r.rows);
}));

// GET /api/lineage/downstream/:assetId
router.get('/downstream/:assetId', asyncHandler(async (req, res) => {
  const depth = Math.min(parseInt(req.query.depth) || 5, 10);
  const r = await db(`
    WITH RECURSIVE downstream AS (
      SELECT e.target_asset_id AS asset_id, ta.asset_name, ta.asset_type, ta.schema_name,
             t.transform_name, e.edge_type, e.confidence, 1 AS depth,
             ARRAY[e.target_asset_id::TEXT] AS visited
      FROM lineage_edges e
      JOIN data_assets ta ON e.target_asset_id=ta.id
      LEFT JOIN transformations t ON e.transformation_id=t.id
      WHERE e.source_asset_id=$1 AND e.is_active
      UNION ALL
      SELECT e.target_asset_id, ta.asset_name, ta.asset_type, ta.schema_name,
             t.transform_name, e.edge_type, e.confidence, d.depth+1,
             d.visited || e.target_asset_id::TEXT
      FROM lineage_edges e
      JOIN downstream d ON e.source_asset_id=d.asset_id
      JOIN data_assets ta ON e.target_asset_id=ta.id
      LEFT JOIN transformations t ON e.transformation_id=t.id
      WHERE e.is_active AND d.depth<$2 AND NOT(e.target_asset_id::TEXT=ANY(d.visited))
    )
    SELECT DISTINCT ON (asset_id) * FROM downstream ORDER BY asset_id, depth
  `, [req.params.assetId, depth]);
  res.json(r.rows);
}));

// GET /api/lineage/impact/:assetId
router.get('/impact/:assetId', asyncHandler(async (req, res) => {
  const r = await db(`
    WITH RECURSIVE impact AS (
      SELECT e.target_asset_id AS asset_id, ta.asset_name, ta.asset_type, ta.owner, 1 AS depth
      FROM lineage_edges e JOIN data_assets ta ON e.target_asset_id=ta.id
      WHERE e.source_asset_id=$1 AND e.is_active
      UNION ALL
      SELECT e.target_asset_id, ta.asset_name, ta.asset_type, ta.owner, i.depth+1
      FROM lineage_edges e JOIN impact i ON e.source_asset_id=i.asset_id JOIN data_assets ta ON e.target_asset_id=ta.id
      WHERE e.is_active AND i.depth < 10
    )
    SELECT DISTINCT ON (asset_id) * FROM impact ORDER BY asset_id, depth
  `, [req.params.assetId]);
  res.json({ impacted_assets: r.rows, total: r.rows.length });
}));

// POST /api/lineage
router.post('/', asyncHandler(async (req, res) => {
  const { source_asset_id, target_asset_id, transformation_id, edge_type, column_mappings, confidence } = req.body;
  if (!source_asset_id || !target_asset_id) return res.status(400).json({ error: 'source_asset_id and target_asset_id are required' });
  const r = await db(
    `INSERT INTO lineage_edges (source_asset_id,target_asset_id,transformation_id,edge_type,column_mappings,confidence) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [source_asset_id, target_asset_id, transformation_id||null, edge_type||'derived', JSON.stringify(column_mappings||[]), confidence||1.0]);
  await writeAudit({ entityType:'edge', entityId:r.rows[0].id, action:'CREATE', changedBy:req.headers['x-user'], newValues:r.rows[0], ipAddress:req.ip });
  res.status(201).json(r.rows[0]);
}));

// DELETE /api/lineage/:id
router.delete('/:id', asyncHandler(async (req, res) => {
  await db(`UPDATE lineage_edges SET is_active=FALSE WHERE id=$1`, [req.params.id]);
  await writeAudit({ entityType:'edge', entityId:req.params.id, action:'DELETE', changedBy:req.headers['x-user'], ipAddress:req.ip });
  res.json({ message: 'Edge removed' });
}));

module.exports = router;