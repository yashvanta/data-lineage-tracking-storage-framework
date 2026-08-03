// frontend/js/pages/audit.js
const AuditPage = {
  async load() {
    const el = document.getElementById('page-audit');
    if (!el.querySelector('.section')) {
      el.innerHTML = `
        <div style="display:flex;gap:10px;margin-bottom:20px">
          <select class="form-control" style="width:180px" id="aud-type"   onchange="AuditPage.load()">
            <option value="">All Entities</option>
            <option value="asset">Asset</option><option value="transformation">Transformation</option>
            <option value="edge">Edge</option><option value="run">Run</option><option value="source">Source</option>
          </select>
          <select class="form-control" style="width:160px" id="aud-action" onchange="AuditPage.load()">
            <option value="">All Actions</option>
            <option value="CREATE">CREATE</option><option value="UPDATE">UPDATE</option>
            <option value="DELETE">DELETE</option><option value="RUN">RUN</option>
          </select>
          <div style="margin-left:auto"><button class="btn btn-ghost btn-sm" onclick="AuditPage.load()">↺ Refresh</button></div>
        </div>
        <div class="section">
          <div class="section-header"><div class="section-title">Audit Log</div><span class="section-count" id="aud-count">0</span></div>
          <div class="table-wrap">
            <table><thead><tr><th>Entity</th><th>Action</th><th>Changed By</th><th>Timestamp</th><th>IP</th><th>Notes</th></tr></thead>
            <tbody id="aud-tbody"><tr><td colspan="6"><div class="loading">Loading…</div></td></tr></tbody></table>
          </div>
        </div>`;
    }
    const p = { limit:100 };
    const type   = document.getElementById('aud-type')?.value;
    const action = document.getElementById('aud-action')?.value;
    if (type)   p.entity_type = type;
    if (action) p.action      = action;
    const data = await Api.getAudit(p);
    if (!data) return;
    document.getElementById('aud-count').textContent = data.length;
    const tb = document.getElementById('aud-tbody');
    if (!data.length) { tb.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">≡</div><p>No records</p></div></td></tr>`; return; }
    const AC = { CREATE:'var(--accent3)', UPDATE:'var(--warn)', DELETE:'var(--danger)', RUN:'var(--accent2)' };
    tb.innerHTML = data.map(a=>`
      <tr>
        <td><div class="asset-name">${a.entity_type}</div><div class="asset-sub mono">${a.entity_id.slice(0,12)}…</div></td>
        <td><span style="color:${AC[a.action]||'var(--text)'};font-weight:600">${a.action}</span></td>
        <td style="font-size:12px">${a.changed_by||'—'}</td>
        <td style="font-size:12px">${Fmt.date(a.changed_at)}</td>
        <td class="mono" style="color:var(--text3)">${a.ip_address||'—'}</td>
        <td style="font-size:12px;color:var(--text3)">${a.notes||'—'}</td>
      </tr>`).join('');
  },
};