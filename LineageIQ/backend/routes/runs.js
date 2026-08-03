// backend/routes/runs.js
const router = require('express').Router();
const { db }           = require('../db/pool');
const { asyncHandler } = require('../utils/helpers');
const { writeAudit }   = require('../middleware/audit');

router.get('/', asyncHandler(async (req, res) => {
  const { status, transformation_id } = req.query;
  const limit = parseInt(req.query.limit) || 50;
  let sql = `
    SELECT r.*, t.transform_name, t.transform_type, t.tool_used
    FROM lineage_runs r
    JOIN transformations t ON r.transformation_id = t.id
    WHERE 1=1`;
  const params = [];
  if (status)            { sql += ` AND r.run_status = ?`;        params.push(status); }
  if (transformation_id) { sql += ` AND r.transformation_id = ?`; params.push(transformation_id); }
  sql += ` ORDER BY r.created_at DESC LIMIT ${limit}`;
  const { rows } = await db(sql, params);
  res.json(rows);
}));

router.get('/stats', asyncHandler(async (req, res) => {
  const { rows } = await db(`
    SELECT run_status,
           COUNT(*) AS cnt,
           AVG(TIMESTAMPDIFF(SECOND, started_at, finished_at)) AS avg_secs,
           SUM(rows_processed) AS total_rows
    FROM lineage_runs
    WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
    GROUP BY run_status`);
  const stats = {};
  rows.forEach(row => {
    stats[row.run_status] = {
      count:      parseInt(row.cnt),
      avg_secs:   parseFloat(row.avg_secs) || 0,
      total_rows: parseInt(row.total_rows) || 0
    };
  });
  res.json(stats);
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const { rows } = await db(
    `SELECT r.*, t.transform_name, t.transform_type
     FROM lineage_runs r
     JOIN transformations t ON r.transformation_id = t.id
     WHERE r.id = ?`, [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Run not found' });
  res.json(rows[0]);
}));

router.post('/', asyncHandler(async (req, res) => {
  const { transformation_id, triggered_by, run_metadata } = req.body;
  if (!transformation_id) return res.status(400).json({ error: 'transformation_id is required' });
  const { rows: t } = await db(`SELECT id FROM transformations WHERE id = ?`, [transformation_id]);
  if (!t.length) return res.status(404).json({ error: 'Transformation not found' });
  const id = require('crypto').randomUUID();
  await db(
    `INSERT INTO lineage_runs (id, transformation_id, run_status, started_at, triggered_by, run_metadata)
     VALUES (?, ?, 'running', NOW(), ?, ?)`,
    [id, transformation_id, triggered_by || 'api', run_metadata ? JSON.stringify(run_metadata) : null]);
  const { rows } = await db(`SELECT * FROM lineage_runs WHERE id = ?`, [id]);
  await writeAudit({ entityType:'run', entityId:id, action:'RUN', changedBy:req.headers['x-user'], newValues:rows[0], ipAddress:req.ip });
  res.status(201).json(rows[0]);
}));

router.put('/:id/complete', asyncHandler(async (req, res) => {
  const { run_status, rows_processed, rows_written, error_message } = req.body;
  if (!run_status) return res.status(400).json({ error: 'run_status is required' });
  await db(
    `UPDATE lineage_runs SET run_status=?, finished_at=NOW(), rows_processed=?, rows_written=?, error_message=? WHERE id=?`,
    [run_status, rows_processed || 0, rows_written || 0, error_message || null, req.params.id]);
  const { rows } = await db(`SELECT * FROM lineage_runs WHERE id = ?`, [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Run not found' });
  res.json(rows[0]);
}));

module.exports = router;