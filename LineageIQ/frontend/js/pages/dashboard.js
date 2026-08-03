// frontend/js/pages/dashboard.js
const Dashboard = {
  async load() {
    const el = document.getElementById('page-dashboard');
    el.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-label">Total Assets</div><div class="stat-value" id="s-assets" style="color:var(--accent)">—</div><div class="stat-sub">data objects tracked</div><div class="stat-icon">◈</div></div>
        <div class="stat-card"><div class="stat-label">Transformations</div><div class="stat-value" id="s-transforms" style="color:var(--accent2)">—</div><div class="stat-sub">pipelines defined</div><div class="stat-icon">⟳</div></div>
        <div class="stat-card"><div class="stat-label">Lineage Edges</div><div class="stat-value" id="s-edges" style="color:var(--accent3)">—</div><div class="stat-sub">connections mapped</div><div class="stat-icon">⬡</div></div>
        <div class="stat-card"><div class="stat-label">Runs Today</div><div class="stat-value" id="s-runs" style="color:var(--warn)">—</div><div class="stat-sub">executions in 24h</div><div class="stat-icon">▷</div></div>
      </div>
      <div class="two-col">
        <div class="section">
          <div class="section-header"><div class="section-title">Recent Pipeline Runs</div><span class="section-count" id="dash-run-count">0</span><div class="section-actions"><button class="btn btn-ghost btn-sm" onclick="navigate('runs')">View All</button></div></div>
          <div id="dash-runs" style="padding:16px"><div class="loading">Loading…</div></div>
        </div>
        <div class="section">
          <div class="section-header"><div class="section-title">Data Quality</div><div class="section-actions"><button class="btn btn-ghost btn-sm" onclick="navigate('quality')">View All</button></div></div>
          <div id="dash-quality" style="padding:16px"><div class="loading">Loading…</div></div>
        </div>
      </div>
      <div class="section">
        <div class="section-header"><div class="section-title">Asset Overview</div><div class="section-actions"><button class="btn btn-ghost btn-sm" onclick="navigate('assets')">View All</button></div></div>
        <div class="table-wrap">
          <table><thead><tr><th>Asset</th><th>Type</th><th>Classification</th><th>Upstream</th><th>Downstream</th><th>Owner</th></tr></thead>
          <tbody id="dash-assets"><tr><td colspan="6"><div class="loading">Loading…</div></td></tr></tbody></table>
        </div>
      </div>`;

    const [stats, runs, quality, assets] = await Promise.all([
      Api.getStats(), Api.getRuns({limit:8}), Api.getQuality(), Api.getAssets()]);

    if (stats) {
      const rt = Object.values(stats.runsLast24h||{}).reduce((a,b)=>a+parseInt(b),0);
      document.getElementById('s-assets').textContent    = stats.totalAssets;
      document.getElementById('s-transforms').textContent= stats.totalTransforms;
      document.getElementById('s-edges').textContent     = stats.totalEdges;
      document.getElementById('s-runs').textContent      = rt;
    }

    if (runs) {
      document.getElementById('dash-run-count').textContent = runs.length;
      document.getElementById('dash-runs').innerHTML = runs.slice(0,7).map(r=>`
        <div class="tl-item">
          <div class="tl-dot ${r.run_status}"></div>
          <div class="tl-info">
            <div class="tl-name">${r.transform_name}</div>
            <div class="tl-meta">${Fmt.date(r.started_at)} · ${Fmt.duration(r.started_at,r.finished_at)} · ${Fmt.num(r.rows_processed)} rows</div>
          </div>
          ${Fmt.status(r.run_status)}
        </div>`).join('');
    }

    if (quality) {
      document.getElementById('dash-quality').innerHTML = quality.slice(0,6).map(q=>`
        <div style="margin-bottom:14px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
            <div><span style="font-size:13px;font-weight:500">${q.check_name}</span><span style="font-size:11px;color:var(--text3);margin-left:6px">${q.asset_name}</span></div>
            ${Fmt.status(q.last_run_status||'unknown')}
          </div>
          <div class="quality-score">
            <div class="score-bar"><div class="score-fill ${q.last_run_status}" style="width:${q.last_score||0}%"></div></div>
            <span style="font-size:11px;color:var(--text3);width:36px;text-align:right">${q.last_score||'—'}%</span>
          </div>
        </div>`).join('');
    }

    if (assets) {
      document.getElementById('dash-assets').innerHTML = assets.slice(0,8).map(a=>`
        <tr onclick="Panel.showAsset('${a.id}')" style="cursor:pointer">
          <td><div class="asset-name">${a.asset_name}</div><div class="asset-sub">${a.schema_name||'—'}</div></td>
          <td>${Fmt.chip(a.asset_type)}</td>
          <td>${Fmt.chip(a.classification)}</td>
          <td style="color:var(--accent2);font-weight:600;text-align:center">${a.upstream_count||0}</td>
          <td style="color:var(--accent);font-weight:600;text-align:center">${a.downstream_count||0}</td>
          <td style="font-size:12px;color:var(--text3)">${a.owner||'—'}</td>
        </tr>`).join('');
    }
    document.getElementById('last-refresh').textContent = new Date().toLocaleTimeString();
  },
};