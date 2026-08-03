// backend/server.js
require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const { testConnection, db } = require('./db/pool');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json({ limit: '10mb' }));
app.use((req, _res, next) => { console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`); next(); });

// Health
app.get('/health', async (_req, res) => {
  try { await db('SELECT 1'); res.json({ status:'ok', db:'connected', ts:new Date().toISOString() }); }
  catch { res.status(503).json({ status:'error', db:'disconnected' }); }
});

// Dashboard stats
app.get('/api/stats', async (_req, res, next) => {
  try {
    const [assets, transforms, edges, runs, quality] = await Promise.all([
      db(`SELECT COUNT(*) AS cnt FROM data_assets WHERE is_active = 1`),
      db(`SELECT COUNT(*) AS cnt FROM transformations`),
      db(`SELECT COUNT(*) AS cnt FROM lineage_edges WHERE is_active = 1`),
      db(`SELECT run_status, COUNT(*) AS cnt FROM lineage_runs WHERE created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR) GROUP BY run_status`),
      db(`SELECT last_run_status, COUNT(*) AS cnt FROM data_quality_checks GROUP BY last_run_status`),
    ]);
    const runStats = {}, qualStats = {};
    runs.rows.forEach(r     => { runStats[r.run_status]                   = parseInt(r.cnt); });
    quality.rows.forEach(q  => { qualStats[q.last_run_status||'unknown']  = parseInt(q.cnt); });
    res.json({
      totalAssets:     parseInt(assets.rows[0].cnt),
      totalTransforms: parseInt(transforms.rows[0].cnt),
      totalEdges:      parseInt(edges.rows[0].cnt),
      runsLast24h:     runStats,
      qualitySummary:  qualStats,
    });
  } catch (err) { next(err); }
});

// Routes
app.use('/api/assets',          require('./routes/assets'));
app.use('/api/sources',         require('./routes/sources'));
app.use('/api/transformations', require('./routes/transformations'));
app.use('/api/lineage',         require('./routes/lineage'));
app.use('/api/runs',            require('./routes/runs'));
app.use('/api/quality',         require('./routes/quality'));
app.use('/api/audit',           require('./routes/audit'));
app.use('/api/search',          require('./routes/search'));

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3001;
app.listen(PORT, async () => {
  console.log(`\n🔗  Data Lineage API`);
  console.log(`    http://localhost:${PORT}`);
  console.log(`    ENV: ${process.env.NODE_ENV || 'development'}\n`);
  await testConnection();
});

module.exports = app;