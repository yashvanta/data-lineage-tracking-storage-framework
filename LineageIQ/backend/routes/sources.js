// backend/routes/sources.js
const router = require('express').Router();
const { db }           = require('../db/pool');
const { asyncHandler } = require('../utils/helpers');
const { writeAudit }   = require('../middleware/audit');

router.get('/', asyncHandler(async (req, res) => {
  const { rows } = await db(`
    SELECT s.*, COUNT(a.id) AS asset_count
    FROM data_sources s
    LEFT JOIN data_assets a ON a.source_id = s.id AND a.is_active = 1
    WHERE s.is_active = 1
    GROUP BY s.id
    ORDER BY s.source_name`);
  res.json(rows);
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const [src, assets] = await Promise.all([
    db(`SELECT * FROM data_sources WHERE id = ?`, [req.params.id]),
    db(`SELECT id, asset_name, asset_type, schema_name FROM data_assets WHERE source_id = ? AND is_active = 1 ORDER BY asset_name`, [req.params.id])
  ]);
  if (!src.rows.length) return res.status(404).json({ error: 'Source not found' });
  res.json({ ...src.rows[0], assets: assets.rows });
}));

router.post('/', asyncHandler(async (req, res) => {
  const { source_name, source_type, connection_uri, description, owner, tags } = req.body;
  if (!source_name) return res.status(400).json({ error: 'source_name is required' });
  if (!source_type) return res.status(400).json({ error: 'source_type is required' });
  const id = require('crypto').randomUUID();
  await db(
    `INSERT INTO data_sources (id, source_name, source_type, connection_uri, description, owner, tags)
     VALUES (?,?,?,?,?,?,?)`,
    [id, source_name, source_type, connection_uri, description, owner, JSON.stringify(tags||[])]);
  const { rows } = await db(`SELECT * FROM data_sources WHERE id = ?`, [id]);
  await writeAudit({ entityType:'source', entityId:id, action:'CREATE', changedBy:req.headers['x-user'], newValues:rows[0], ipAddress:req.ip });
  res.status(201).json(rows[0]);
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const { source_name, source_type, connection_uri, description, owner, tags } = req.body;
  await db(
    `UPDATE data_sources SET source_name=?, source_type=?, connection_uri=?, description=?, owner=?, tags=?, updated_at=NOW()
     WHERE id=?`,
    [source_name, source_type, connection_uri, description, owner, JSON.stringify(tags||[]), req.params.id]);
  const { rows } = await db(`SELECT * FROM data_sources WHERE id = ?`, [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Source not found' });
  await writeAudit({ entityType:'source', entityId:req.params.id, action:'UPDATE', changedBy:req.headers['x-user'], newValues:rows[0], ipAddress:req.ip });
  res.json(rows[0]);
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  await db(`UPDATE data_sources SET is_active = 0, updated_at = NOW() WHERE id = ?`, [req.params.id]);
  await writeAudit({ entityType:'source', entityId:req.params.id, action:'DELETE', changedBy:req.headers['x-user'], ipAddress:req.ip });
  res.json({ message: 'Source deactivated' });
}));

module.exports = router;