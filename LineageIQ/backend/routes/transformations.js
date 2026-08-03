// backend/routes/transformations.js
const router = require('express').Router();
const { db }           = require('../db/pool');
const { asyncHandler } = require('../utils/helpers');
const { writeAudit }   = require('../middleware/audit');

router.get('/', asyncHandler(async (req, res) => {
  const r = await db(`
    SELECT t.*,
      COUNT(DISTINCT e.id) AS lineage_edge_count,
      MAX(r.finished_at)   AS last_run_at,
      (SELECT run_status FROM lineage_runs r2 WHERE r2.transformation_id=t.id ORDER BY created_at DESC LIMIT 1) AS last_run_status
    FROM transformations t
    LEFT JOIN lineage_edges e ON e.transformation_id=t.id AND e.is_active
    LEFT JOIN lineage_runs  r ON r.transformation_id=t.id AND r.run_status='success'
    GROUP BY t.id ORDER BY t.transform_name`);
  res.json(r.rows);
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const [t, runs] = await Promise.all([
    db(`SELECT * FROM transformations WHERE id=$1`, [req.params.id]),
    db(`SELECT * FROM lineage_runs WHERE transformation_id=$1 ORDER BY created_at DESC LIMIT 20`, [req.params.id])
  ]);
  if (!t.rows.length) return res.status(404).json({ error: 'Not found' });
  res.json({ ...t.rows[0], runs: runs.rows });
}));

router.post('/', asyncHandler(async (req, res) => {
  const { transform_name, transform_type, description, logic_code, tool_used, owner, schedule, tags } = req.body;
  if (!transform_name) return res.status(400).json({ error: 'transform_name is required' });
  if (!transform_type) return res.status(400).json({ error: 'transform_type is required' });
  const r = await db(
    `INSERT INTO transformations (transform_name,transform_type,description,logic_code,tool_used,owner,schedule,tags) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [transform_name, transform_type, description, logic_code, tool_used, owner, schedule, tags||[]]);
  await writeAudit({ entityType:'transformation', entityId:r.rows[0].id, action:'CREATE', changedBy:req.headers['x-user'], newValues:r.rows[0], ipAddress:req.ip });
  res.status(201).json(r.rows[0]);
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const { transform_name, transform_type, description, logic_code, tool_used, owner, schedule, tags } = req.body;
  const r = await db(
    `UPDATE transformations SET transform_name=$1,transform_type=$2,description=$3,logic_code=$4,tool_used=$5,owner=$6,schedule=$7,tags=$8,updated_at=NOW() WHERE id=$9 RETURNING *`,
    [transform_name, transform_type, description, logic_code, tool_used, owner, schedule, tags, req.params.id]);
  if (!r.rows.length) return res.status(404).json({ error: 'Not found' });
  res.json(r.rows[0]);
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  await db(`DELETE FROM transformations WHERE id=$1`, [req.params.id]);
  await writeAudit({ entityType:'transformation', entityId:req.params.id, action:'DELETE', changedBy:req.headers['x-user'], ipAddress:req.ip });
  res.json({ message: 'Deleted' });
}));

module.exports = router;