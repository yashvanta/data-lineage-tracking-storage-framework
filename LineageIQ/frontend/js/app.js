// frontend/js/app.js
const PAGE_META = {
  dashboard: { title:'Dashboard',       crumb:'Overview' },
  graph:     { title:'Lineage Graph',   crumb:'Visual Explorer' },
  assets:    { title:'Data Assets',     crumb:'Catalog' },
  sources:   { title:'Data Sources',    crumb:'Catalog' },
  transforms:{ title:'Transformations', crumb:'Catalog' },
  runs:      { title:'Run History',     crumb:'Operations' },
  quality:   { title:'Data Quality',    crumb:'Operations' },
  audit:     { title:'Audit Log',       crumb:'Operations' },
};

function navigate(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`page-${page}`)?.classList.add('active');
  document.querySelector(`[onclick="navigate('${page}')"]`)?.classList.add('active');
  const m = PAGE_META[page] || {};
  document.getElementById('topbar-title').textContent = m.title || page;
  document.getElementById('topbar-crumb').textContent = m.crumb || page;
  ({ dashboard:()=>Dashboard.load(), graph:()=>Graph.load(), assets:()=>AssetsPage.load(),
     sources:()=>SourcesPage.load(), transforms:()=>TransformsPage.load(), runs:()=>RunsPage.load(),
     quality:()=>QualityPage.load(), audit:()=>AuditPage.load() })[page]?.();
}

const Fmt = {
  date(d) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric'})+' '+
           new Date(d).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'});
  },
  duration(s,e) {
    if (!s||!e) return '—';
    const sec = Math.round((new Date(e)-new Date(s))/1000);
    return sec<60 ? `${sec}s` : `${Math.floor(sec/60)}m ${sec%60}s`;
  },
  bytes(b) {
    if (!b) return '—';
    if (b>1e9) return (b/1e9).toFixed(1)+' GB';
    if (b>1e6) return (b/1e6).toFixed(1)+' MB';
    return (b/1024).toFixed(0)+' KB';
  },
  num(n)  { return (n===null||n===undefined) ? '—' : Number(n).toLocaleString(); },
  chip(v) { return v ? `<span class="chip chip-${v}">${v}</span>` : '—'; },
  status(s){ return s ? `<span class="run-status ${s}">${s}</span>` : '—'; },
};

let _st;
async function globalSearch(q) {
  clearTimeout(_st);
  const box = document.getElementById('search-results');
  if (!q||q.length<2) { box.style.display='none'; return; }
  _st = setTimeout(async () => {
    const d = await Api.search(q);
    if (!d||!d.total) { box.style.display='none'; return; }
    let h = '';
    if (d.assets.length) {
      h += `<div style="font-size:10px;font-weight:600;text-transform:uppercase;color:var(--text3);padding:4px 0 6px">Assets</div>`;
      h += d.assets.map(a=>`<div onclick="Panel.showAsset('${a.id}');closeSearch()" style="display:flex;align-items:center;gap:10px;padding:8px;border-radius:6px;cursor:pointer">${Fmt.chip(a.asset_type)}<div><div style="font-size:13px;font-weight:500">${a.asset_name}</div><div style="font-size:11px;color:var(--text3)">${a.owner||''}</div></div></div>`).join('');
    }
    if (d.transformations.length) {
      h += `<div style="font-size:10px;font-weight:600;text-transform:uppercase;color:var(--text3);padding:8px 0 6px;border-top:1px solid var(--border);margin-top:4px">Transformations</div>`;
      h += d.transformations.map(t=>`<div onclick="Panel.showTransform('${t.id}');closeSearch()" style="display:flex;align-items:center;gap:10px;padding:8px;border-radius:6px;cursor:pointer">${Fmt.chip(t.transform_type)}<div style="font-size:13px;font-weight:500">${t.transform_name}</div></div>`).join('');
    }
    box.innerHTML = h; box.style.display = 'block';
  }, 280);
}
function closeSearch() {
  document.getElementById('search-results').style.display='none';
  document.getElementById('global-search').value='';
}
document.addEventListener('click', e => {
  if (!e.target.closest('.search-wrap')) document.getElementById('search-results').style.display='none';
});
document.querySelectorAll('.modal-overlay').forEach(el =>
  el.addEventListener('click', e => { if (e.target===el) el.classList.remove('open'); })
);

navigate('dashboard');