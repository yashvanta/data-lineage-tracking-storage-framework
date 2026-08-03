// backend/routes/assets.js
const router = require('express').Router();
const { db }           = require('../db/pool');
const { asyncHandler } = require('../utils/helpers');
const { writeAudit }   = require('../middleware/audit');

router.get('/', asyncHandler(async (req, res) => {
  const { search, type, classification, source_id } = req.query;
  let sql = `
    SELECT a.id, a.asset_name, a.asset_type, a.source_id, a.schema_name,
           a.description, a.row_count, a.size_bytes, a.columns_def AS columns,
           a.tags, a.owner, a.classification, a.is_active, a.created_at, a.updated_at,
           s.source_name, s.source_type,
           COUNT(DISTINCT ein.id)  AS upstream_count,
           COUNT(DISTINCT eout.id) AS downstream_count
    FROM data_assets a
    LEFT JOIN data_sources  s    ON a.source_id       = s.id
    LEFT JOIN lineage_edges ein  ON ein.target_asset_id  = a.id AND ein.is_active = 1
    LEFT JOIN lineage_edges eout ON eout.source_asset_id = a.id AND eout.is_active = 1
    WHERE a.is_active = 1`;
  const params = [];
  if (search)         { params.push(`%${search}%`);  sql += ` AND (a.asset_name LIKE ? OR a.description LIKE ?)`; params.push(`%${search}%`); }
  if (type)           { params.push(type);            sql += ` AND a.asset_type = ?`; }
  if (classification) { params.push(classification); sql += ` AND a.classification = ?`; }
  if (source_id)      { params.push(source_id);      sql += ` AND a.source_id = ?`; }
  sql += ` GROUP BY a.id, s.source_name, s.source_type ORDER BY a.asset_name`;
  const { rows } = await db(sql, params);
  res.json(rows);
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const { rows } = await db(
    `SELECT a.*, a.columns_def AS columns, s.source_name, s.source_type
     FROM data_assets a
     LEFT JOIN data_sources s ON a.source_id = s.id WHERE a.id = ?`, [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Asset not found' });
  res.json(rows[0]);
}));

router.post('/', asyncHandler(async (req, res) => {
  const { asset_name, asset_type, source_id, schema_name, description, owner, classification, columns, tags, row_count, size_bytes } = req.body;
  if (!asset_name) return res.status(400).json({ error: 'asset_name is required' });
  if (!asset_type) return res.status(400).json({ error: 'asset_type is required' });
  const id = require('crypto').randomUUID();
  await db(
    `INSERT INTO data_assets (id, asset_name, asset_type, source_id, schema_name, description, owner, classification, columns_def, tags, row_count, size_bytes)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    [id, asset_name, asset_type, source_id||null, schema_name, description, owner, classification,
     JSON.stringify(columns||[]), JSON.stringify(tags||[]), row_count||null, size_bytes||null]);
  const { rows } = await db(`SELECT * FROM data_assets WHERE id = ?`, [id]);
  await writeAudit({ entityType:'asset', entityId:id, action:'CREATE', changedBy:req.headers['x-user'], newValues:rows[0], ipAddress:req.ip });
  res.status(201).json(rows[0]);
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const { asset_name, description, owner, classification, tags, schema_name } = req.body;
  await db(
    `UPDATE data_assets SET asset_name=?,description=?,owner=?,classification=?,tags=?,schema_name=?,updated_at=NOW()
     WHERE id=?`,
    [asset_name, description, owner, classification, JSON.stringify(tags||[]), schema_name, req.params.id]);
  const { rows } = await db(`SELECT * FROM data_assets WHERE id = ?`, [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Asset not found' });
  res.json(rows[0]);
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const { rows } = await db(`SELECT id, asset_name FROM data_assets WHERE id = ?`, [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Asset not found' });
  await db(`UPDATE data_assets SET is_active=0, updated_at=NOW() WHERE id=?`, [req.params.id]);
  await writeAudit({ entityType:'asset', entityId:req.params.id, action:'DELETE', changedBy:req.headers['x-user'], ipAddress:req.ip });
  res.json({ message: 'Asset deactivated', id: req.params.id });
}));

module.exports = router;