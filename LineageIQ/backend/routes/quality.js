// backend/routes/quality.js
const router = require('express').Router();
const { db }           = require('../db/pool');
const { asyncHandler } = require('../utils/helpers');

router.get('/', asyncHandler(async (req, res) => {
  const { asset_id, status } = req.query;
  let sql = `SELECT q.*, a.asset_name, a.asset_type, a.schema_name
             FROM data_quality_checks q JOIN data_assets a ON q.asset_id = a.id WHERE 1=1`;
  const params = [];
  if (asset_id) { params.push(asset_id); sql += ` AND q.asset_id = ?`; }
  if (status)   { params.push(status);   sql += ` AND q.last_run_status = ?`; }
  sql += ` ORDER BY q.last_run_at DESC`;
  const { rows } = await db(sql, params);
  res.json(rows);
}));

router.get('/summary', asyncHandler(async (req, res) => {
  const { rows } = await db(
    `SELECT last_run_status AS status, COUNT(*) AS cnt, AVG(last_score) AS avg_score
     FROM data_quality_checks GROUP BY last_run_status`);
  const s = {};
  rows.forEach(row => { s[row.status||'unknown'] = { count:parseInt(row.cnt), avg_score:parseFloat(row.avg_score)||0 }; });
  res.json(s);
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const { rows } = await db(
    `SELECT q.*, a.asset_name, a.asset_type FROM data_quality_checks q
     JOIN data_assets a ON q.asset_id = a.id WHERE q.id = ?`, [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Check not found' });
  res.json(rows[0]);
}));

router.post('/', asyncHandler(async (req, res) => {
  const { asset_id, check_name, check_type, rule_expression, threshold } = req.body;
  if (!asset_id || !check_name) return res.status(400).json({ error: 'asset_id and check_name are required' });
  const id = require('crypto').randomUUID();
  await db(
    `INSERT INTO data_quality_checks (id, asset_id, check_name, check_type, rule_expression, threshold)
     VALUES (?,?,?,?,?,?)`,
    [id, asset_id, check_name, check_type, rule_expression, threshold]);
  const { rows } = await db(`SELECT * FROM data_quality_checks WHERE id = ?`, [id]);
  res.status(201).json(rows[0]);
}));

router.put('/:id/result', asyncHandler(async (req, res) => {
  const { last_run_status, last_score } = req.body;
  await db(
    `UPDATE data_quality_checks SET last_run_at=NOW(), last_run_status=?, last_score=? WHERE id=?`,
    [last_run_status, last_score, req.params.id]);
  const { rows } = await db(`SELECT * FROM data_quality_checks WHERE id = ?`, [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Check not found' });
  res.json(rows[0]);
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  await db(`DELETE FROM data_quality_checks WHERE id = ?`, [req.params.id]);
  res.json({ message: 'Deleted' });
}));

module.exports = router;