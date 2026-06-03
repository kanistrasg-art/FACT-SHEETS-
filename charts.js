/* charts.js — restrained institutional SVG charts for the Monterock fact-sheet deck.
   Navy / gold / steel palette. No gradients, no rounded chartjunk. */
(function () {
  const C = {
    ink: '#0A1628', gold: '#C9A84C', goldLt: '#D4B96A', steel: '#2D5C8A',
    blue: '#4A6B8A', slate: '#6B7D92', taupe: '#8B7D6B', line: '#DED7CC',
    lineSoft: '#ECE7DF', fg3: '#6B7D92', cream: '#F5F2EE',
  };
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in (a || {})) e.setAttribute(k, a[k]); return e; };
  const fmtM = v => '€' + (v).toFixed(v < 10 ? 1 : 0) + 'M';

  /* Multi-series line chart with a soft area under the primary series.
     opts: {labels:[], series:[{name,color,data,area?}], h, max} */
  function lineChart(host, opts) {
    host.innerHTML = '';
    const W = host.clientWidth || 720, H = opts.h || 300;
    const padL = 50, padR = 16, padT = 18, padB = 34;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const labels = opts.labels;
    const allVals = opts.series.flatMap(s => s.data);
    const max = opts.max || Math.ceil(Math.max(...allVals) / 10) * 10;
    const x = i => padL + (labels.length === 1 ? plotW / 2 : (plotW * i) / (labels.length - 1));
    const y = v => padT + plotH - (v / max) * plotH;
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', height: H, 'font-family': 'var(--font-sans)' });

    // gridlines + y labels
    const ticks = 4;
    for (let t = 0; t <= ticks; t++) {
      const val = (max / ticks) * t;
      const yy = y(val);
      svg.appendChild(el('line', { x1: padL, y1: yy, x2: W - padR, y2: yy, stroke: t === 0 ? C.line : C.lineSoft, 'stroke-width': 1 }));
      const lb = el('text', { x: padL - 10, y: yy + 4, 'text-anchor': 'end', 'font-size': 12.5, fill: C.fg3 });
      lb.textContent = '€' + val + 'M';
      svg.appendChild(lb);
    }
    // x labels
    labels.forEach((l, i) => {
      const tx = el('text', { x: x(i), y: H - 12, 'text-anchor': 'middle', 'font-size': 12.5, fill: C.fg3 });
      tx.textContent = l; svg.appendChild(tx);
    });
    // area + lines
    opts.series.forEach(s => {
      if (s.area) {
        let d = `M ${x(0)} ${y(s.data[0])}`;
        s.data.forEach((v, i) => { if (i) d += ` L ${x(i)} ${y(v)}`; });
        d += ` L ${x(labels.length - 1)} ${y(0)} L ${x(0)} ${y(0)} Z`;
        svg.appendChild(el('path', { d, fill: s.color, 'fill-opacity': 0.08, stroke: 'none' }));
      }
    });
    opts.series.forEach(s => {
      let d = `M ${x(0)} ${y(s.data[0])}`;
      s.data.forEach((v, i) => { if (i) d += ` L ${x(i)} ${y(v)}`; });
      svg.appendChild(el('path', { d, fill: 'none', stroke: s.color, 'stroke-width': s.width || 2.5, 'stroke-linejoin': 'round' }));
      s.data.forEach((v, i) => svg.appendChild(el('circle', { cx: x(i), cy: y(v), r: 3, fill: '#fff', stroke: s.color, 'stroke-width': 2 })));
    });
    host.appendChild(svg);
  }

  /* Horizontal 100% stacked bar — revenue mix. segs:[{name,value,color}] */
  function stackBar(host, segs, opts) {
    opts = opts || {};
    host.innerHTML = '';
    const total = segs.reduce((a, s) => a + s.value, 0);
    const W = host.clientWidth || 520, barH = opts.barH || 34;
    const svg = el('svg', { viewBox: `0 0 ${W} ${barH}`, width: '100%', height: barH });
    let xx = 0;
    segs.forEach(s => {
      const w = (s.value / total) * W;
      svg.appendChild(el('rect', { x: xx, y: 0, width: Math.max(w - 1.5, 0), height: barH, fill: s.color }));
      if (w > 46) {
        const pct = Math.round((s.value / total) * 100);
        const t = el('text', { x: xx + w / 2, y: barH / 2 + 4.5, 'text-anchor': 'middle', 'font-size': 12.5, fill: '#fff', 'font-weight': 700 });
        t.textContent = pct + '%'; svg.appendChild(t);
      }
      xx += w;
    });
    host.appendChild(svg);
  }

  /* Vertical bars (e.g. construction phasing or sales by year). bars:[{label,value}] */
  function colChart(host, bars, opts) {
    opts = opts || {};
    host.innerHTML = '';
    const W = host.clientWidth || 520, H = opts.h || 220;
    const padT = 22, padB = 28, padL = 4, padR = 4;
    const plotH = H - padT - padB;
    const max = opts.max || Math.max(...bars.map(b => b.value));
    const n = bars.length;
    const slot = (W - padL - padR) / n;
    const bw = Math.min(slot * 0.56, opts.barW || 56);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', height: H, 'font-family': 'var(--font-sans)' });
    svg.appendChild(el('line', { x1: padL, y1: padT + plotH, x2: W - padR, y2: padT + plotH, stroke: C.line, 'stroke-width': 1 }));
    bars.forEach((b, i) => {
      const cx = padL + slot * i + slot / 2;
      const h = max ? (b.value / max) * plotH : 0;
      const yy = padT + plotH - h;
      svg.appendChild(el('rect', { x: cx - bw / 2, y: yy, width: bw, height: h, fill: b.color || C.steel }));
      if (b.value && opts.valueFmt) {
        const t = el('text', { x: cx, y: yy - 7, 'text-anchor': 'middle', 'font-size': 12.5, fill: C.ink, 'font-weight': 700 });
        t.textContent = opts.valueFmt(b.value); svg.appendChild(t);
      }
      const lb = el('text', { x: cx, y: H - 9, 'text-anchor': 'middle', 'font-size': 12.5, fill: C.fg3 });
      lb.textContent = b.label; svg.appendChild(lb);
    });
    host.appendChild(svg);
  }

  /* Simple donut for a single share (e.g. residences fund X% of cost). */
  function donut(host, pct, opts) {
    opts = opts || {};
    host.innerHTML = '';
    const S = opts.size || 150, r = S / 2 - 12, cx = S / 2, cy = S / 2, circ = 2 * Math.PI * r;
    const svg = el('svg', { viewBox: `0 0 ${S} ${S}`, width: S, height: S, 'font-family': 'var(--font-sans)' });
    svg.appendChild(el('circle', { cx, cy, r, fill: 'none', stroke: C.lineSoft, 'stroke-width': 14 }));
    const arc = el('circle', { cx, cy, r, fill: 'none', stroke: opts.color || C.gold, 'stroke-width': 14, 'stroke-dasharray': `${circ * pct / 100} ${circ}`, transform: `rotate(-90 ${cx} ${cy})`, 'stroke-linecap': 'butt' });
    svg.appendChild(arc);
    const t = el('text', { x: cx, y: cy + 2, 'text-anchor': 'middle', 'font-size': 30, fill: C.ink, 'font-weight': 700, 'font-family': 'var(--font-display)' });
    t.textContent = pct + '%';
    const t2 = el('text', { x: cx, y: cy + 22, 'text-anchor': 'middle', 'font-size': 11.5, fill: C.slate });
    t2.textContent = opts.caption || '';
    svg.appendChild(t); if (opts.caption) svg.appendChild(t2);
    host.appendChild(svg);
  }

  window.MRCharts = { lineChart, stackBar, colChart, donut, C };
})();
