/* Wells Fargo deep dive charts: plain SVG sized to the container, redrawn on resize.
   Wells Fargo alone = blue circle; combined bank = filled blue square; coral only for a value worse than a threshold or than Wells Fargo alone. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', R = JSON.parse(document.getElementById('report-data').textContent);
  var cv = document.createElement('canvas').getContext('2d');
  function tw(s, z, w) { cv.font = (w || 400) + ' ' + (z || 14) + 'px "IBM Plex Sans", sans-serif'; return cv.measureText(s).width; }
  function el(t, a, p) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function tx(p, x, y, s, c, an) { var t = el('text', { x: x, y: y, 'class': c || '', 'text-anchor': an || 'start' }, p); t.textContent = s; return t; }
  function f(v, u) { if (v == null) return 'n/a'; if (u === 'b') return '$' + v.toFixed(v >= 100 ? 0 : 1) + 'B'; if (u === 'pp') return v.toFixed(1) + '%'; return v.toFixed(v >= 100 ? 0 : 1) + '%'; }
  function mk(g, kind, x, y, cls) { if (kind === 'sq') return el('rect', { x: x - 6, y: y - 6, width: 12, height: 12, 'class': 'mk ' + cls }, g);
    return el('circle', { cx: x, cy: y, r: 6, 'class': 'mk ' + cls }, g); }

  /* Range rows: label on its own line, then a bar from lo to hi, a filled square at the main value, and a line for Wells Fargo today. */
  function range(id, spec) {
    var h = document.getElementById(id); if (!h) return; h.innerHTML = '';
    var W = Math.max(280, h.clientWidth), rowH = 74, top = 34, H = top + spec.rows.length * rowH + 30;
    var s = el('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': spec.aria }, h);
    var max = spec.max || 0; spec.rows.forEach(function (r) { max = Math.max(max, r.hi, r.v, spec.line || 0); }); max *= 1.08;
    var x0 = 2, x1 = W - 8, X = function (v) { return x0 + Math.max(0, v) / max * (x1 - x0); };
    if (spec.line != null) { var lx = X(spec.line); el('line', { x1: lx, x2: lx, y1: 6, y2: H - 26, 'class': 'threshold' }, s);
      var lw = tw(spec.lineLabel, 14, 600), right = lx + 8 + lw < W; tx(s, right ? lx + 8 : lx - 8, 20, spec.lineLabel, 'tick-label', right ? 'start' : 'end'); }
    spec.rows.forEach(function (r, i) {
      var y = top + i * rowH + 40, g = el('g', { 'class': 'row', tabindex: 0 }, s);
      tx(g, x0, y - 17, r.label, 'rl');
      el('line', { x1: x0, x2: x1, y1: y, y2: y, 'class': 'grid' }, g);
      el('line', { x1: X(r.lo), x2: X(r.hi), y1: y, y2: y, 'class': 'interval' }, g);
      mk(g, 'sq', X(r.v), y, 'c fill' + (spec.worseAbove != null && r.v > spec.worseAbove ? ' w' : ''));
      tx(g, x0, y + 24, r.text, 'val');
    });
    tx(s, x0, H - 8, '0%', 'ax'); tx(s, x1, H - 8, f(max / 1.08 * 1.0, spec.unit), 'ax', 'end');
  }

  /* Paired bars: Wells Fargo alone vs combined (or two values) per row, values printed. */
  function bars(id, spec) {
    var h = document.getElementById(id); if (!h) return; h.innerHTML = '';
    var W = Math.max(280, h.clientWidth), rowH = 56, H = 6 + spec.rows.length * rowH;
    var s = el('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': spec.aria }, h);
    var max = spec.max || 0; spec.rows.forEach(function (r) { max = Math.max(max, r.v); });
    var valW = Math.max.apply(null, spec.rows.map(function (r) { return tw(f(r.v, spec.unit), 14, 600); })) + 10;
    var x0 = 2, x1 = W - valW - 4, X = function (v) { return x0 + Math.max(0, v) / max * (x1 - x0); };
    if (spec.line != null) { var lx = X(spec.line); el('line', { x1: lx, x2: lx, y1: 22, y2: H, 'class': 'threshold' }, s); }
    spec.rows.forEach(function (r, i) {
      var y = 6 + i * rowH, g = el('g', { 'class': 'row' + (r.mute ? ' mute' : '') }, s);
      tx(g, x0, y + 16, r.label, 'rl');
      el('rect', { x: x0, y: y + 24, width: Math.max(1, X(r.v) - x0), height: 18, rx: 2, 'class': 'bar ' + (r.cls || 'b') }, g);
      tx(g, X(r.v) + 6, y + 38, f(r.v, spec.unit), 'val');
    });
    if (spec.line != null) { var lx2 = X(spec.line), lab = spec.lineLabel, lw = tw(lab, 14, 600), right = lx2 + 6 + lw < W;
      tx(s, right ? lx2 + 6 : lx2 - 6, 14, lab, 'tick-label', right ? 'start' : 'end'); }
  }

  /* Two lines indexed to 100 at the first quarter. */
  function lines(id, spec) {
    var h = document.getElementById(id); if (!h) return; h.innerHTML = '';
    var W = Math.max(280, h.clientWidth), H = 240, l = 8, r = 8, t = 24, b = 30;
    var s = el('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': spec.aria }, h);
    var all = []; spec.series.forEach(function (x) { all = all.concat(x.v); });
    var lo = Math.min.apply(null, all.concat([100])) * 0.97, hi = Math.max.apply(null, all) * 1.03, nq = spec.series[0].v.length;
    var endW = Math.max.apply(null, spec.series.map(function (x) { return tw(x.label + ' ' + Math.round(x.v[x.v.length - 1]), 14, 600); }));
    var X = function (i) { return l + i / (nq - 1) * (W - l - r - Math.min(endW * 1.15 + 14, W * 0.5)); }, Y = function (v) { return t + (hi - v) / (hi - lo) * (H - t - b); };
    el('line', { x1: l, x2: X(nq - 1), y1: Y(100), y2: Y(100), 'class': 'threshold' }, s);
    spec.series.forEach(function (x) {
      el('path', { d: x.v.map(function (v, i) { return (i ? 'L' : 'M') + X(i) + ' ' + Y(v); }).join(''), 'class': 'ln ' + x.cls }, s);
      var li = x.v.length - 1; el('circle', { cx: X(li), cy: Y(x.v[li]), r: 4, 'class': 'mk c fill' }, s);
      tx(s, X(li) + 8, Y(x.v[li]) + 5, x.label + ' ' + Math.round(x.v[li]), 'pt halo');
    });
    tx(s, l, H - 8, spec.q[0], 'ax'); tx(s, X(nq - 1), H - 8, spec.q[spec.q.length - 1], 'ax', 'end');
  }

  /* Stacked share bars for the NDFI mix. */
  function stack(id, spec) {
    var h = document.getElementById(id); if (!h) return; h.innerHTML = '';
    var W = Math.max(280, h.clientWidth), rowH = 60, op = [1, .72, .5, .32, .18];
    var cols = W < 460 ? 1 : 2, lh = 24, legH = Math.ceil(spec.keys.length / cols) * lh + 8, H = legH + spec.rows.length * rowH + 4;
    var s = el('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': spec.aria }, h);
    spec.keys.forEach(function (k, j) { var cx = 2 + (j % cols) * (W / cols), cy = Math.floor(j / cols) * lh + 4;
      el('rect', { x: cx, y: cy + 2, width: 14, height: 14, fill: 'var(--color-secondary)', 'fill-opacity': op[j], stroke: 'var(--color-border)' }, s);
      tx(s, cx + 20, cy + 14, k, 'rl'); });
    spec.rows.forEach(function (r, i) {
      var y = legH + i * rowH, x = 2, tot = r.parts.reduce(function (a, b) { return a + b; }, 0);
      tx(s, 2, y + 16, r.label, 'rl');
      r.parts.forEach(function (p, j) { var w = p / tot * (W - 4);
        el('rect', { x: x, y: y + 24, width: Math.max(0, w - 1), height: 22, fill: 'var(--color-secondary)', 'fill-opacity': op[j] }, s);
        if (w > 40) tx(s, x + 5, y + 40, Math.round(p / tot * 100) + '%', j < 2 ? 'stk-on' : 'pt');
        x += w; });
    });
  }
  function draw() { (R.charts || []).forEach(function (c) { ({ range: range, bars: bars, lines: lines, stack: stack })[c.type](c.id, c); }); }
  var tm; window.addEventListener('resize', function () { clearTimeout(tm); tm = setTimeout(draw, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw); draw();
  var tg = document.getElementById('theme-toggle'); if (tg) tg.addEventListener('change', function () { setTimeout(draw, 0); });
})();
