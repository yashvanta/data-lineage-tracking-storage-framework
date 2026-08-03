// frontend/js/graph.js
const LAYER_COLORS = { raw:'#ff9500', staging:'#7b5cf0', warehouse:'#00d4ff', reporting:'#00ff9d', ml:'#ff6b9d', crm:'#ff4757' };
const DEFAULT_CLR  = '#8892a4';
const TYPE_ICONS   = { table:'⊞', view:'◫', file:'▣', dataset:'◈', report:'≡', model:'⬡', topic:'◉' };
const TYPE_R       = { table:18, view:15, file:14, dataset:16, report:13, model:17, topic:14 };

const Graph = {
  _zoom: null,

  async load() {
    const el = document.getElementById('page-graph');
    el.innerHTML = `
      <div class="section" style="border-radius:0;margin:0;border-left:0;border-right:0;border-top:0">
        <div class="graph-toolbar">
          <div class="section-title">Lineage Graph</div>
          <span class="section-count" id="graph-edge-count">—</span>
          <div id="layer-legend" style="display:flex;gap:8px;flex-wrap:wrap"></div>
          <div style="margin-left:auto;display:flex;gap:8px">
            <button class="btn btn-ghost btn-sm" onclick="Graph.resetZoom()">⊙ Reset</button>
            <button class="btn btn-ghost btn-sm" onclick="Graph.load()">↺ Refresh</button>
          </div>
        </div>
        <div class="graph-container">
          <svg class="lineage-graph" id="lineage-svg"></svg>
        </div>
      </div>`;

    const data = await Api.getLineageGraph();
    if (!data) return;
    document.getElementById('graph-edge-count').textContent = `${data.links.length} edges`;

    const layers = [...new Set(data.nodes.map(n=>n.layer).filter(Boolean))];
    document.getElementById('layer-legend').innerHTML = layers.map(l=>
      `<div class="layer-badge"><div class="layer-dot" style="background:${LAYER_COLORS[l]||DEFAULT_CLR}"></div>${l}</div>`).join('');

    Graph.render(data);
  },

  render(data) {
    const svg = d3.select('#lineage-svg');
    svg.selectAll('*').remove();
    const W = document.getElementById('lineage-svg').clientWidth  || 900;
    const H = document.getElementById('lineage-svg').clientHeight || 560;
    const g = svg.append('g');

    const zoom = d3.zoom().scaleExtent([0.1,3]).on('zoom', e => g.attr('transform', e.transform));
    svg.call(zoom);
    Graph._zoom = zoom;

    const defs = svg.append('defs');
    [...Object.entries(LAYER_COLORS), ['default', DEFAULT_CLR]].forEach(([k, c]) => {
      defs.append('marker').attr('id',`arr-${k}`).attr('viewBox','0 -5 10 10')
          .attr('refX',24).attr('refY',0).attr('markerWidth',6).attr('markerHeight',6).attr('orient','auto')
          .append('path').attr('d','M0,-5L10,0L0,5').attr('fill',c).attr('opacity',0.7);
    });

    const clr = n => LAYER_COLORS[n?.layer] || DEFAULT_CLR;

    const sim = d3.forceSimulation(data.nodes)
      .force('link',      d3.forceLink(data.links).id(d=>d.id).distance(150).strength(0.5))
      .force('charge',    d3.forceManyBody().strength(-500))
      .force('center',    d3.forceCenter(W/2, H/2))
      .force('collision', d3.forceCollide(46));

    const linkEl = g.append('g').selectAll('path').data(data.links).enter().append('path')
      .attr('class','edge-path')
      .attr('stroke', d => { const s = data.nodes.find(n=>n.id===(d.source.id||d.source)); return clr(s); })
      .attr('marker-end', d => {
        const s = data.nodes.find(n=>n.id===(d.source.id||d.source));
        const c = clr(s); const k = Object.keys(LAYER_COLORS).find(k=>LAYER_COLORS[k]===c)||'default';
        return `url(#arr-${k})`;
      });

    const edgeLbl = g.append('g').selectAll('text').data(data.links).enter().append('text')
      .attr('font-size',9).attr('fill','var(--text3)').attr('text-anchor','middle').attr('dy',-4)
      .text(d=>d.edgeType);

    const nodeEl = g.append('g').selectAll('g').data(data.nodes).enter().append('g').attr('class','node')
      .call(d3.drag()
        .on('start',(e,d)=>{ if(!e.active) sim.alphaTarget(0.3).restart(); d.fx=d.x; d.fy=d.y; })
        .on('drag', (e,d)=>{ d.fx=e.x; d.fy=e.y; })
        .on('end',  (e,d)=>{ if(!e.active) sim.alphaTarget(0); d.fx=null; d.fy=null; }))
      .on('click', (e,d) => Panel.showAsset(d.id));

    nodeEl.append('circle')
      .attr('r',    d => TYPE_R[d.type]||15)
      .attr('fill', d => clr(d)+'20')
      .attr('stroke',d => clr(d))
      .attr('filter',d=>`drop-shadow(0 0 6px ${clr(d)})`);

    nodeEl.append('text').attr('text-anchor','middle').attr('dominant-baseline','central')
      .attr('fill',d=>clr(d)).attr('font-size',12).text(d=>TYPE_ICONS[d.type]||'◈');

    nodeEl.append('text')
      .attr('dy',  d=>(TYPE_R[d.type]||15)+13).attr('text-anchor','middle')
      .attr('fill',d=>clr(d)).attr('font-size',10)
      .text(d=>d.label.length>18 ? d.label.slice(0,16)+'…' : d.label);

    sim.on('tick', () => {
      linkEl.attr('d', d => {
        const sx=d.source.x,sy=d.source.y,tx=d.target.x,ty=d.target.y;
        const dr = Math.sqrt((tx-sx)**2+(ty-sy)**2)*1.6;
        return `M${sx},${sy}A${dr},${dr} 0 0,1 ${tx},${ty}`;
      });
      edgeLbl.attr('transform',d=>`translate(${(d.source.x+d.target.x)/2},${(d.source.y+d.target.y)/2})`);
      nodeEl.attr('transform',d=>`translate(${d.x},${d.y})`);
    });
  },

  resetZoom() {
    d3.select('#lineage-svg').transition().duration(500).call(Graph._zoom.transform, d3.zoomIdentity);
  },
};