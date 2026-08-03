const RunsPage = {
  async load() {
    const el = document.getElementById('page-runs');
    if (!el) return;
    el.innerHTML = `
      <div style="display:flex;gap:10px;margin-bottom:20px;align-items:center">
        <select class="form-control" style="width:170px" id="rf-status">
          <option value="">All Statuses</option>
          <option value="success">Success</option>
          <option value="failed">Failed</option>
          <option value="running">Running</option>
          <option value="skipped">Skipped</option>
        </select>
        <button class="btn btn-ghost btn-sm" onclick="RunsPage.filter()">Filter</button>
        <div style="margin-left:auto">
          <button class="btn btn-ghost btn-sm" onclick="RunsPage.load()">↺ Refresh</button>
        </div>
      </div>
      <div class="section">
        <div class="section-header">
          <div class="section-title">Run History</div>
          <span class="section-count" id="runs-count">0</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Transformation</th>
                <th>Type</th>
                <th>Status</th>
                <th>Started</th>
                <th>Duration</th>
                <th>Rows In</th>
                <th>Rows Out</th>
                <th>Triggered By</th>
              </tr>
            </thead>
            <tbody id="runs-tbody">
              <tr><td colspan="8"><div class="loading">Loading...</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>`;
    await RunsPage.fetchAndRender('');
  },

  async filter() {
    const status = document.getElementById('rf-status')?.value || '';
    await RunsPage.fetchAndRender(status);
  },

  async fetchAndRender(status) {
    const tb = document.getElementById('runs-tbody');
    if (tb) tb.innerHTML = `<tr><td colspan="8"><div class="loading">Loading...</div></td></tr>`;

    let url = 'http://localhost:3001/api/runs?limit=100';
    if (status) url += '&status=' + status;

    let data = null;
    try {
      const res = await fetch(url);
      data = await res.json();
    } catch(e) {
      if (tb) tb.innerHTML = `<tr><td colspan="8"><div class="empty-state"><p>Cannot connect to backend. Make sure npm start is running.</p></div></td></tr>`;
      return;
    }

    if (!Array.isArray(data)) {
      if (tb) tb.innerHTML = `<tr><td colspan="8"><div class="empty-state"><p>No data returned from API</p></div></td></tr>`;
      return;
    }

    const countEl = document.getElementById('runs-count');
    if (countEl) countEl.textContent = data.length;

    const running = data.filter(r => r.run_status === 'running').length;
    const badge = document.getElementById('badge-running');
    if (badge) { badge.style.display = running > 0 ? '' : 'none'; badge.textContent = running; }

    if (!data.length) {
      if (tb) tb.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">▷</div><p>No runs found</p></div></td></tr>`;
      return;
    }

    const statusBadge = (s) => {
      const map = {
        success: 'background:rgba(0,255,157,.1);color:#00ff9d',
        failed:  'background:rgba(255,71,87,.1);color:#ff4757',
        running: 'background:rgba(0,212,255,.1);color:#00d4ff',
        skipped: 'background:rgba(74,85,104,.3);color:#8892a4',
        pending: 'background:rgba(255,149,0,.1);color:#ff9500'
      };
      return `<span style="display:inline-flex;align-items:center;font-size:11px;font-weight:600;padding:3px 10px;border-radius:4px;${map[s]||''}">${s}</span>`;
    };

    const fmtDate = (d) => {
      if (!d) return '—';
      const dt = new Date(d);
      return dt.toLocaleDateString('en-US',{month:'short',day:'numeric'}) + ' ' + dt.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'});
    };

    const fmtDur = (s, e) => {
      if (!s || !e) return '—';
      const sec = Math.round((new Date(e) - new Date(s)) / 1000);
      if (sec < 60) return sec + 's';
      return Math.floor(sec/60) + 'm ' + (sec%60) + 's';
    };

    const fmtNum = (n) => {
      if (n === null || n === undefined || n === 0) return '—';
      return Number(n).toLocaleString();
    };

    const chip = (v) => {
      if (!v) return '—';
      const map = { etl:'#00d4ff', dbt:'#ff9500', python:'#00ff9d', spark:'#ff4757', sql:'#7b5cf0', stored_proc:'#7b5cf0', api_call:'#00ff9d' };
      const c = map[v] || '#8892a4';
      return `<span style="font-size:11px;font-weight:500;padding:3px 8px;border-radius:4px;background:${c}20;border:1px solid ${c}40;color:${c}">${v}</span>`;
    };

    if (tb) {
      tb.innerHTML = data.map(r => `
        <tr>
          <td>
            <div style="font-weight:600;color:#e8eaf0">${r.transform_name || '—'}</div>
            <div style="font-size:11px;color:#4a5568;font-family:monospace">${(r.id||'').slice(0,8)}…</div>
          </td>
          <td>${chip(r.transform_type)}</td>
          <td>${statusBadge(r.run_status)}</td>
          <td style="font-size:12px;color:#8892a4">${fmtDate(r.started_at)}</td>
          <td style="font-family:monospace;font-size:12px">${fmtDur(r.started_at, r.finished_at)}</td>
          <td style="font-family:monospace;font-size:12px">${fmtNum(r.rows_processed)}</td>
          <td style="font-family:monospace;font-size:12px">${fmtNum(r.rows_written)}</td>
          <td style="font-size:12px;color:#8892a4">${r.triggered_by || '—'}</td>
        </tr>`).join('');
    }
  }
};