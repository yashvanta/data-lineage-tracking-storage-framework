// frontend/js/pages/quality.js
const QualityPage = {
  async load() {
    const el = document.getElementById('page-quality');
    el.innerHTML = `
      <div class="section">
        <div class="section-header"><div class="section-title">Data Quality Checks</div><span class="section-count" id="q-count">0</span></div>
        <div class="table-wrap">
          <table><thead><tr><th>Asset</th><th>Check</th><th>Type</th><th>Score</th><th>Status</th><th>Last Run</th></tr></thead>
          <tbody id="q-tbody"><tr><td colspan="6"><div class="loading">Loading…</div></td></tr></tbody></table>
        </div>
      </div>`;
    const data = await Api.getQuality();
    if (!data) return;
    document.getElementById('q-count').textContent = data.length;
    const tb = document.getElementById('q-tbody');
    if (!data.length) { tb.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">✓</div><p>No checks found</p></div></td></tr>`; return; }
    tb.innerHTML = data.map(q=>`
      <tr>
        <td><div class="asset-name">${q.asset_name}</div><div class="asset-sub">${Fmt.chip(q.asset_type)}</div></td>
        <td style="font-weight:500">${q.check_name}</td>
        <td>${Fmt.chip(q.check_type)}</td>
        <td style="min-width:140px">
          <div class="quality-score">
            <div class="score-bar"><div class="score-fill ${q.last_run_status||'unknown'}" style="width:${q.last_score||0}%"></div></div>
            <span class="mono" style="width:36px;text-align:right">${q.last_score??'—'}%</span>
          </div>
        </td>
        <td>${q.last_run_status?Fmt.status(q.last_run_status):'—'}</td>
        <td style="font-size:12px;color:var(--text3)">${Fmt.date(q.last_run_at)}</td>
      </tr>`).join('');
  },
};