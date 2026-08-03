// frontend/js/pages/assets.js
const AssetsPage = {
  async load() {
    const el = document.getElementById('page-assets');
    if (!el.querySelector('.section')) {
      el.innerHTML = `
        <div style="display:flex;gap:10px;margin-bottom:20px;flex-wrap:wrap">
          <select class="form-control" style="width:140px" id="af-type"  onchange="AssetsPage.load()">
            <option value="">All Types</option>
            <option value="table">Table</option><option value="view">View</option><option value="file">File</option>
            <option value="dataset">Dataset</option><option value="report">Report</option><option value="model">Model</option>
          </select>
          <select class="form-control" style="width:170px" id="af-class" onchange="AssetsPage.load()">
            <option value="">All Classifications</option>
            <option value="public">Public</option><option value="internal">Internal</option>
            <option value="confidential">Confidential</option><option value="restricted">Restricted</option>
          </select>
          <input class="form-control" style="width:220px" id="af-search" placeholder="Search assets…" oninput="AssetsPage.load()"/>
          <div style="margin-left:auto"><button class="btn btn-primary" onclick="Modal.openAsset()">+ New Asset</button></div>
        </div>
        <div class="section">
          <div class="section-header"><div class="section-title">Data Assets</div><span class="section-count" id="assets-count">0</span></div>
          <div class="table-wrap">
            <table><thead><tr><th>Asset</th><th>Type</th><th>Source</th><th>Classification</th><th>Size / Rows</th><th>↑ Up</th><th>↓ Down</th><th>Actions</th></tr></thead>
            <tbody id="assets-tbody"><tr><td colspan="8"><div class="loading">Loading…</div></td></tr></tbody></table>
          </div>
        </div>`;
    }
    const p = { type:document.getElementById('af-type')?.value||'', classification:document.getElementById('af-class')?.value||'', search:document.getElementById('af-search')?.value||'' };
    Object.keys(p).forEach(k => { if(!p[k]) delete p[k]; });
    const data = await Api.getAssets(p);
    if (!data) return;
    document.getElementById('assets-count').textContent = data.length;
    const tb = document.getElementById('assets-tbody');
    if (!data.length) { tb.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">⊞</div><p>No assets found</p></div></td></tr>`; return; }
    tb.innerHTML = data.map(a=>`
      <tr>
        <td onclick="Panel.showAsset('${a.id}')" style="cursor:pointer">
          <div class="asset-name">${a.asset_name}</div>
          <div class="asset-sub">${a.schema_name||''}${a.description?' · '+a.description.slice(0,50)+'…':''}</div>
        </td>
        <td>${Fmt.chip(a.asset_type)}</td>
        <td style="font-size:12px;color:var(--text3)">${a.source_name||'—'}</td>
        <td>${Fmt.chip(a.classification)}</td>
        <td class="mono">${Fmt.bytes(a.size_bytes)}<br><span style="color:var(--text3)">${Fmt.num(a.row_count)} rows</span></td>
        <td style="color:var(--accent2);font-weight:600;text-align:center">${a.upstream_count||0}</td>
        <td style="color:var(--accent);font-weight:600;text-align:center">${a.downstream_count||0}</td>
        <td><div style="display:flex;gap:4px">
          <button class="btn btn-ghost btn-sm" onclick="Panel.showAsset('${a.id}')">View</button>
          <button class="btn btn-ghost btn-sm" onclick="navigate('graph')">Trace</button>
        </div></td>
      </tr>`).join('');
  },
};