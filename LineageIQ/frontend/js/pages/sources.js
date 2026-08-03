// frontend/js/pages/sources.js
const SourcesPage = {
  async load() {
    const el = document.getElementById('page-sources');
    el.innerHTML = `
      <div class="section">
        <div class="section-header"><div class="section-title">Data Sources</div><span class="section-count" id="src-count">0</span><div class="section-actions"><button class="btn btn-primary btn-sm" onclick="Toast.info('Add Source modal — extend with Modal pattern')">+ Add Source</button></div></div>
        <div class="table-wrap">
          <table><thead><tr><th>Source</th><th>Type</th><th>Connection URI</th><th>Assets</th><th>Owner</th><th>Status</th></tr></thead>
          <tbody id="src-tbody"><tr><td colspan="6"><div class="loading">Loading…</div></td></tr></tbody></table>
        </div>
      </div>`;
    const data = await Api.getSources();
    if (!data) return;
    document.getElementById('src-count').textContent = data.length;
    const tb = document.getElementById('src-tbody');
    if (!data.length) { tb.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">◉</div><p>No sources</p></div></td></tr>`; return; }
    tb.innerHTML = data.map(s=>`
      <tr>
        <td><div class="asset-name">${s.source_name}</div><div class="asset-sub">${s.description||''}</div></td>
        <td>${Fmt.chip(s.source_type)}</td>
        <td><span class="mono" style="color:var(--text3)">${(s.connection_uri||'').slice(0,50)}${(s.connection_uri?.length||0)>50?'…':''}</span></td>
        <td style="font-weight:600;color:var(--accent);text-align:center">${s.asset_count||0}</td>
        <td style="font-size:12px;color:var(--text3)">${s.owner||'—'}</td>
        <td><span class="run-status ${s.is_active?'success':'failed'}">${s.is_active?'active':'inactive'}</span></td>
      </tr>`).join('');
  },
};