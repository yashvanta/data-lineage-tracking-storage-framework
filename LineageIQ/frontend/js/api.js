// frontend/js/api.js
const API = 'http://localhost:3001/api';

const Api = {
  async _fetch(path, opts = {}) {
    try {
      const res = await fetch(API + path, {
        headers: { 'Content-Type': 'application/json', ...opts.headers },
        ...opts
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');
      return data;
    } catch (err) {
      console.error(`[API] ${path}:`, err.message);
      return null;
    }
  },

  getStats:           ()        => Api._fetch('/stats'),
  getAssets:          (p={})    => Api._fetch('/assets?'       + new URLSearchParams(p)),
  getAsset:           (id)      => Api._fetch(`/assets/${id}`),
  createAsset:        (b)       => Api._fetch('/assets',           { method:'POST', body:JSON.stringify(b) }),
  updateAsset:        (id,b)    => Api._fetch(`/assets/${id}`,     { method:'PUT',  body:JSON.stringify(b) }),
  deleteAsset:        (id)      => Api._fetch(`/assets/${id}`,     { method:'DELETE' }),

  getSources:         ()        => Api._fetch('/sources'),
  getSource:          (id)      => Api._fetch(`/sources/${id}`),
  createSource:       (b)       => Api._fetch('/sources',          { method:'POST', body:JSON.stringify(b) }),

  getTransforms:      ()        => Api._fetch('/transformations'),
  getTransform:       (id)      => Api._fetch(`/transformations/${id}`),
  createTransform:    (b)       => Api._fetch('/transformations',  { method:'POST', body:JSON.stringify(b) }),

  getLineageGraph:    ()        => Api._fetch('/lineage/graph'),
  getUpstream:        (id,d)    => Api._fetch(`/lineage/upstream/${id}${d?'?depth='+d:''}`),
  getDownstream:      (id,d)    => Api._fetch(`/lineage/downstream/${id}${d?'?depth='+d:''}`),
  getImpact:          (id)      => Api._fetch(`/lineage/impact/${id}`),
  createEdge:         (b)       => Api._fetch('/lineage',          { method:'POST', body:JSON.stringify(b) }),
  deleteEdge:         (id)      => Api._fetch(`/lineage/${id}`,    { method:'DELETE' }),

  getRuns:            (p={})    => Api._fetch('/runs?'         + new URLSearchParams(p)),
  getRunStats:        ()        => Api._fetch('/runs/stats'),
  startRun:           (b)       => Api._fetch('/runs',             { method:'POST', body:JSON.stringify(b) }),
  completeRun:        (id,b)    => Api._fetch(`/runs/${id}/complete`,{ method:'PUT', body:JSON.stringify(b) }),

  getQuality:         (p={})    => Api._fetch('/quality?'      + new URLSearchParams(p)),
  getQualitySummary:  ()        => Api._fetch('/quality/summary'),

  getAudit:           (p={})    => Api._fetch('/audit?'        + new URLSearchParams(p)),

  search:             (q)       => Api._fetch(`/search?q=${encodeURIComponent(q)}`),
};