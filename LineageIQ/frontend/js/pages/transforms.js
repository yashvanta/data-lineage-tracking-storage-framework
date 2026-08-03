// frontend/js/pages/transforms.js
const TransformsPage = {
  async load() {
    const el = document.getElementById('page-transforms');
    el.innerHTML = `
      <div class="section">
        <div class="section-header"><div class="section-title">Transformations</div><span class="section-count" id="tf-count">0</span><div class="section-actions"><button class="btn btn-primary btn-sm" onclick="Modal.openTransform()">+ New Transform</button></div></div>
        <div class="table-wrap">
          <table><thead><tr><th>Name</th><th>Type</th><th>Tool</th><th>Schedule</th><th>Edges</th><th>Last Run</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody id="tf-tbody"><tr><td colspan="8"><div class="loading">Loading…</div></td></tr></tbody></table>
        </div>
      </div>`;
    const data = await Api.getTransforms();
    if (!data) return;
    document.getElementById('tf-count').textContent = data.length;
    const tb = document.getElementById('tf-tbody');
    if (!data.length) { tb.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">⟳</div><p>No transformations</p></div></td></tr>`; return; }
    tb.innerHTML = data.map(t=>`
      <tr>
        <td onclick="Panel.showTransform('${t.id}')" style="cursor:pointer">
          <div class="asset-name">${t.transform_name}</div>
          <div class="asset-sub">${t.description?t.description.slice(0,55)+'…':''}</div>
        </td>
        <td>${Fmt.chip(t.transform_type)}</td>
        <td style="font-size:12px">${t.tool_used||'—'}</td>
        <td><span class="mono" style="font-size:11px;color:var(--text3)">${t.schedule||'—'}</span></td>
        <td style="text-align:center;font-weight:600;color:var(--accent2)">${t.lineage_edge_count||0}</td>
        <td style="font-size:12px;color:var(--text3)">${Fmt.date(t.last_run_at)}</td>
        <td>${t.last_run_status?Fmt.status(t.last_run_status):'—'}</td>
        <td><div style="display:flex;gap:4px">
          <button class="btn btn-ghost btn-sm" onclick="Panel.showTransform('${t.id}')">View</button>
          <button class="btn btn-primary btn-sm" onclick="TransformsPage.run('${t.id}','${t.transform_name}')">▷ Run</button>
        </div></td>
      </tr>`).join('');
  },
  async run(id, name) {
    const r = await Api.startRun({ transformation_id:id, triggered_by:'dashboard' });
    if (r?.id) { Toast.success(`Run started: ${name}`); setTimeout(()=>TransformsPage.load(), 800); }
    else Toast.error('Failed to start run');
  },
};