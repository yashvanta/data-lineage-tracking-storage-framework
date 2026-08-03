// backend/routes/audit.js
const router = require('express').Router();
const { db }           = require('../db/pool');
const { asyncHandler } = require('../utils/helpers');

router.get('/', asyncHandler(async (req, res) => {
  const { entity_type, entity_id, action, limit = 100 } = req.query;
  let sql = `SELECT * FROM audit_log WHERE 1=1`;
  const params = [];
  if (entity_type) { params.push(entity_type); sql += ` AND entity_type=$${params.length}`; }
  if (entity_id)   { params.push(entity_id);   sql += ` AND entity_id=$${params.length}`; }
  if (action)      { params.push(action);       sql += ` AND action=$${params.length}`; }
  params.push(parseInt(limit));
  sql += ` ORDER BY changed_at DESC LIMIT $${params.length}`;
  res.json((await db(sql, params)).rows);
}));

router.get('/entity/:id', asyncHandler(async (req, res) => {
  const r = await db(`SELECT * FROM audit_log WHERE entity_id=$1 ORDER BY changed_at DESC`, [req.params.id]);
  res.json(r.rows);
}));

module.exports = router;