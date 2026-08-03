// frontend/js/components/panel.js
const Panel = {
  open()  { document.getElementById('detail-panel').classList.add('open'); },
  close() { document.getElementById('detail-panel').classList.remove('open'); },

  _title(t,s='') {
    document.getElementById('panel-title').textContent    = t;
    document.getElementById('panel-subtitle').textContent = s;
  },
  _body(h) { document.getElementById('panel-body').innerHTML = h; },
  _tabs(tabs) {
    document.getElementById('panel-tabs').innerHTML = tabs
      .map((t,i) => `<div class="tab${t.active?' active':''}" onclick="${t.fn}">${t.label}</div>`).join('');
  },
  _activeTab(i) {
    document.querySelectorAll('#panel-tabs .tab').forEach((t,j) => t.classList.toggle('active', j===i));
  },

  async showAsset(id) {
    Panel.open();
    Panel._title('Loading…');
    Panel._body('<div class="loading">Fetching…</div>');
    const [asset, up, down] = await Promise.all([Api.getAsset(id), Api.getUpstream(id), Api.getDownstream(id)]);
    if (!asset) { Panel._body('<div class="empty-state"><p>Asset not found</p></div>'); return; }
    Panel._title(asset.asset_name, `${asset.asset_type} · ${asset.schema_name||'—'}`);
    const uStr = JSON.stringify(up||[]).replace(/'/g,"\\'"), dStr = JSON.stringify(down||[]).replace(/'/g,"\\'"), aStr = JSON.stringify(asset).replace(/'/g,"\\'"), cStr = JSON.stringify(asset.columns||[]).replace(/'/g,"\\'");
    Panel._tabs([
      { label:'Info',     active:true, fn:`Panel._assetInfo('${id}')` },
      { label:`Lineage (${(up||[]).length}↑ / ${(down||[]).length}↓)`, fn:`Panel._assetLineage('${id}')` },
      { label:'Schema',   fn:`Panel._assetSchema('${id}')` },
    ]);
    Panel._showAssetInfo(asset, up||[], down||[]);
  },

  _showAssetInfo(asset, up, down) {
    Panel._body(`
      <div class="info-row"><span class="info-key">ID</span><span class="info-val mono" style="font-size:11px">${asset.id}</span></div>
      <div class="info-row"><span class="info-key">Type</span><span class="info-val">${Fmt.chip(asset.asset_type)}</span></div>
      <div class="info-row"><span class="info-key">Source</span><span class="info-val">${asset.source_name||'—'}</span></div>
      <div class="info-row"><span class="info-key">Schema</span><span class="info-val">${asset.schema_name||'—'}</span></div>
      <div class="info-row"><span class="info-key">Classification</span><span class="info-val">${Fmt.chip(asset.classification)}</span></div>
      <div class="info-row"><span class="info-key">Owner</span><span class="info-val">${asset.owner||'—'}</span></div>
      <div class="info-row"><span class="info-key">Rows</span><span class="info-val mono">${Fmt.num(asset.row_count)}</span></div>
      <div class="info-row"><span class="info-key">Size</span><span class="info-val mono">${Fmt.bytes(asset.size_bytes)}</span></div>
      <div class="info-row"><span class="info-key">Upstream</span><span class="info-val" style="color:var(--accent2);font-weight:600">${up.length} sources</span></div>
      <div class="info-row"><span class="info-key">Downstream</span><span class="info-val" style="color:var(--accent);font-weight:600">${down.length} consumers</span></div>
      <div class="info-row"><span class="info-key">Created</span><span class="info-val">${Fmt.date(asset.created_at)}</span></div>
      <div class="info-row"><span class="info-key">Description</span><span class="info-val" style="color:var(--text3)">${asset.description||'—'}</span></div>`);
  },

  _assetData: {},
  async _assetInfo(id) {
    Panel._activeTab(0);
    if (!Panel._assetData[id]) return;
    const {asset,up,down} = Panel._assetData[id];
    Panel._showAssetInfo(asset,up,down);
  },
  async _assetLineage(id) {
    Panel._activeTab(1);
    const d = Panel._assetData[id];
    if (!d) { const [up,dn] = await Promise.all([Api.getUpstream(id),Api.getDownstream(id)]); Panel._assetData[id] = {...(Panel._assetData[id]||{}),up,down:dn}; }
    const {up,down} = Panel._assetData[id]||{up:[],down:[]};
    let h = '';
    if (up?.length) {
      h += `<div style="font-size:11px;font-weight:600;text-transform:uppercase;color:var(--text3);margin-bottom:8px">↑ Upstream (${up.length})</div>`;
      h += up.map(u=>`<div onclick="Panel.showAsset('${u.asset_id}')" style="display:flex;align-items:center;gap:8px;padding:8px;background:var(--bg3);border-radius:6px;margin-bottom:6px;cursor:pointer">${Fmt.chip(u.asset_type)}<span style="font-weight:500;font-size:13px">${u.asset_name}</span><span style="margin-left:auto;font-size:11px;color:var(--text3)">depth ${u.depth}</span></div>`).join('');
    }
    if (down?.length) {
      h += `<div style="font-size:11px;font-weight:600;text-transform:uppercase;color:var(--text3);margin:16px 0 8px">↓ Downstream (${down.length})</div>`;
      h += down.map(d=>`<div onclick="Panel.showAsset('${d.asset_id}')" style="display:flex;align-items:center;gap:8px;padding:8px;background:var(--bg3);border-radius:6px;margin-bottom:6px;cursor:pointer">${Fmt.chip(d.asset_type)}<span style="font-weight:500;font-size:13px">${d.asset_name}</span><span style="margin-left:auto;font-size:11px;color:var(--text3)">depth ${d.depth}</span></div>`).join('');
    }
    if (!h) h = `<div class="empty-state"><div class="empty-icon">⬡</div><p>No lineage connections</p></div>`;
    Panel._body(h);
  },
  async _assetSchema(id) {
    Panel._activeTab(2);
    const asset = Panel._assetData[id]?.asset || await Api.getAsset(id);
    const cols  = asset?.columns || [];
    if (!cols.length) { Panel._body(`<div class="empty-state"><div class="empty-icon">≡</div><p>No schema defined</p></div>`); return; }
    Panel._body(`<table style="width:100%;font-size:12px;border-collapse:collapse">
      <thead><tr>
        <th style="text-align:left;padding:6px 0;color:var(--text3);font-size:10px;text-transform:uppercase;border-bottom:1px solid var(--border)">Column</th>
        <th style="text-align:left;padding:6px 4px;color:var(--text3);font-size:10px;text-transform:uppercase;border-bottom:1px solid var(--border)">Type</th>
        <th style="text-align:left;padding:6px 0;color:var(--text3);font-size:10px;text-transform:uppercase;border-bottom:1px solid var(--border)">Description</th>
      </tr></thead><tbody>
      ${cols.map(c=>`<tr>
        <td style="padding:7px 0;font-family:'JetBrains Mono';color:var(--accent);border-bottom:1px solid var(--border)">${c.name}</td>
        <td style="padding:7px 4px;color:var(--accent2);font-family:'JetBrains Mono';border-bottom:1px solid var(--border)">${c.type}</td>
        <td style="padding:7px 0;color:var(--text3);border-bottom:1px solid var(--border)">${c.description||''}</td>
      </tr>`).join('')}
      </tbody></table>`);
  },

  async showAsset(id) {
    Panel.open();
    Panel._title('Loading…');
    Panel._body('<div class="loading">Fetching…</div>');
    const [asset,up,down] = await Promise.all([Api.getAsset(id),Api.getUpstream(id),Api.getDownstream(id)]);
    if (!asset) { Panel._body('<div class="empty-state"><p>Not found</p></div>'); return; }
    Panel._assetData[id] = { asset, up:up||[], down:down||[] };
    Panel._title(asset.asset_name, `${asset.asset_type} · ${asset.schema_name||'—'}`);
    Panel._tabs([
      { label:'Info',     active:true, fn:`Panel._assetInfo('${id}')` },
      { label:`Lineage (${(up||[]).length}↑/${(down||[]).length}↓)`, fn:`Panel._assetLineage('${id}')` },
      { label:'Schema',   fn:`Panel._assetSchema('${id}')` },
    ]);
    Panel._showAssetInfo(asset, up||[], down||[]);
  },

  async showTransform(id) {
    Panel.open();
    Panel._title('Loading…');
    Panel._body('<div class="loading">Fetching…</div>');
    const data = await Api.getTransform(id);
    if (!data) { Panel._body('<div class="empty-state"><p>Not found</p></div>'); return; }
    Panel._title(data.transform_name, `${data.transform_type} · ${data.tool_used||''}`);
    Panel._tabs([
      { label:'Details', active:true, fn:`Panel._tInfo('${id}')` },
      { label:`Runs (${(data.runs||[]).length})`, fn:`Panel._tRuns('${id}')` },
    ]);
    Panel._transformData = Panel._transformData||{};
    Panel._transformData[id] = data;
    Panel._showTInfo(data);
  },
  _showTInfo(d) {
    Panel._body(`
      <div class="info-row"><span class="info-key">Type</span><span class="info-val">${Fmt.chip(d.transform_type)}</span></div>
      <div class="info-row"><span class="info-key">Tool</span><span class="info-val">${d.tool_used||'—'}</span></div>
      <div class="info-row"><span class="info-key">Owner</span><span class="info-val">${d.owner||'—'}</span></div>
      <div class="info-row"><span class="info-key">Schedule</span><span class="info-val mono">${d.schedule||'—'}</span></div>
      <div class="info-row"><span class="info-key">Edges</span><span class="info-val">${d.lineage_edge_count||0}</span></div>
      <div class="info-row"><span class="info-key">Description</span><span class="info-val" style="color:var(--text3)">${d.description||'—'}</span></div>
      ${d.logic_code?`<div style="margin-top:16px"><div style="font-size:11px;font-weight:600;color:var(--text3);text-transform:uppercase;margin-bottom:8px">Logic / Code</div><div class="code-block">${d.logic_code.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</div></div>`:''}
    `);
  },
  _tInfo(id) { Panel._activeTab(0); const d=Panel._transformData?.[id]; if(d) Panel._showTInfo(d); },
  _tRuns(id) {
    Panel._activeTab(1);
    const runs = Panel._transformData?.[id]?.runs||[];
    if (!runs.length) { Panel._body(`<div class="empty-state"><div class="empty-icon">▷</div><p>No runs yet</p></div>`); return; }
    Panel._body(runs.map(r=>`<div style="padding:10px;background:var(--bg3);border-radius:8px;margin-bottom:8px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">${Fmt.status(r.run_status)}<span style="font-size:11px;color:var(--text3)">${Fmt.date(r.started_at)}</span></div>
      <div style="font-size:11px;color:var(--text3)">${Fmt.duration(r.started_at,r.finished_at)} · ${Fmt.num(r.rows_processed)} rows</div>
      ${r.error_message?`<div style="margin-top:6px;font-size:11px;color:var(--danger);background:rgba(255,71,87,.08);padding:6px;border-radius:4px">${r.error_message}</div>`:''}
    </div>`).join(''));
  },
};