// backend/routes/search.js
const router = require('express').Router();
const { db }           = require('../db/pool');
const { asyncHandler } = require('../utils/helpers');

router.get('/', asyncHandler(async (req, res) => {
  const { q } = req.query;
  if (!q || q.trim().length < 2) return res.json({ assets:[], transformations:[], sources:[], total:0 });
  const term = `%${q.trim()}%`;
  const [assets, transforms, sources] = await Promise.all([
    db(`SELECT id,asset_name,asset_type,schema_name,description,owner,classification FROM data_assets WHERE is_active AND (asset_name ILIKE $1 OR description ILIKE $1) ORDER BY asset_name LIMIT 10`, [term]),
    db(`SELECT id,transform_name,transform_type,description,tool_used,owner FROM transformations WHERE transform_name ILIKE $1 OR description ILIKE $1 ORDER BY transform_name LIMIT 10`, [term]),
    db(`SELECT id,source_name,source_type,description,owner FROM data_sources WHERE is_active AND (source_name ILIKE $1 OR description ILIKE $1) LIMIT 5`, [term]),
  ]);
  res.json({ assets:assets.rows, transformations:transforms.rows, sources:sources.rows, total:assets.rows.length+transforms.rows.length+sources.rows.length });
}));

module.exports = router;