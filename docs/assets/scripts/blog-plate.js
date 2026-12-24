(function () {
  'use strict';
  var C = Math.cos(Math.PI / 6), S = 0.5, K = S / C;
  var INK = '#2b333d', PAPER = '#efe8dc', NS = 'http://www.w3.org/2000/svg';
  var ZONE = { infra: '#4a90e2', center: '#5f9a72', soft: '#3fbf83', biz: '#e0973a', client: '#9b6fe0', people: '#9a8f80', alert: '#b0267a' };
  var TH = 3.2, LOW_T = 2.8, LOW_G = 0.9;
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function f1(x) { return Math.round(x * 10) / 10; }
  var CAM_ISO = { a: Math.PI / 4, e: Math.atan(Math.SQRT1_2) }, CAM_TOP = { a: Math.PI / 2, e: Math.PI / 2 }, CAM = { a: CAM_ISO.a, e: CAM_ISO.e }, SCL = Math.SQRT2 * C;
  function camXY(u, v, h, cam) {
    var ca = Math.cos(cam.a), sa = Math.sin(cam.a), se = Math.sin(cam.e), ce = Math.cos(cam.e);
    return [SCL * (u * ca - v * sa), SCL * ((u * sa + v * ca) * se - (h || 0) * ce)];
  }
  function proj(k, ox, oy, cam) { cam = cam || CAM; return function (u, v, h) { var q = camXY(u, v, h, cam); return [ox + q[0] * k, oy + q[1] * k]; }; }
  function rr(b, r) {
    var pts = [], arcs = [[b.u1 - r, b.v0 + r, -90], [b.u1 - r, b.v1 - r, 0], [b.u0 + r, b.v1 - r, 90], [b.u0 + r, b.v0 + r, 180]];
    arcs.forEach(function (a) {
      for (var i = 0; i <= 6; i++) { var t = (a[2] + i * 15) * Math.PI / 180; pts.push([a[0] + r * Math.cos(t), a[1] + r * Math.sin(t)]); }
    });
    return pts;
  }
  function dp(points) { return 'M' + points.map(function (p) { return f1(p[0]) + ' ' + f1(p[1]); }).join('L') + 'Z'; }
  function Pen(svg) {
    var rc = window.rough ? window.rough.svg(svg) : null, seed = 7;
    return {
      path: function (g, dd, o) {
        if (!rc) return el('path', { d: dd, fill: o.fill || 'none', stroke: o.stroke || 'none', 'stroke-width': o.sw || 1 }, g);
        var n = rc.path(dd, { seed: ++seed, roughness: o.rough == null ? 0.5 : o.rough, bowing: 0.5, stroke: o.stroke || 'none', strokeWidth: o.sw || 1,
          fill: o.fill, fillStyle: o.fs || 'solid', hachureAngle: -41, hachureGap: o.gap || 5, fillWeight: 0.8, strokeLineDash: o.dash });
        g.appendChild(n); return n;
      },
      line: function (g, pts, o) {
        if (!rc) return el('polyline', { points: pts.join(' '), fill: 'none', stroke: o.stroke, 'stroke-width': o.sw, 'stroke-dasharray': o.dash ? o.dash.join(' ') : null }, g);
        var n = rc.linearPath(pts, { seed: ++seed, roughness: 0.35, bowing: 0.2, stroke: o.stroke, strokeWidth: o.sw, strokeLineDash: o.dash });
        g.appendChild(n); return n;
      }
    };
  }
  // a box: top face, the two front faces, the outline
  function prism(g, pen, P, b, o) {
    var r = o.r == null ? 1.6 : o.r, uv = rr(b, r);
    var top = uv.map(function (p) { return P(p[0], p[1], b.h1); }), bot = uv.map(function (p) { return P(p[0], p[1], b.h0); });
    var lo = 0, hi = 0;
    top.forEach(function (p, i) { if (p[0] < top[lo][0]) lo = i; if (p[0] > top[hi][0]) hi = i; });
    var gg = el('g', { 'class': o.cls || null, opacity: o.opacity }, g);
    var fo = o.fo == null ? null : o.fo;
    if (b.h1 > b.h0 && Math.cos(CAM.e) > 0.02) {
      var bs = pen.path(gg, dp(bot), { fill: o.side, stroke: o.stroke, sw: o.sw, dash: o.dash, rough: 0.3 });
      if (fo != null) bs.setAttribute('fill-opacity', fo);
      el('path', { d: dp([top[lo], top[hi], bot[hi], bot[lo]]), fill: o.side, 'fill-opacity': fo }, gg);
      pen.line(gg, [top[lo], bot[lo]], { stroke: o.stroke, sw: o.sw });
      pen.line(gg, [top[hi], bot[hi]], { stroke: o.stroke, sw: o.sw });
      var cu = b.u1 - r + r * 0.7071, cv = b.v1 - r + r * 0.7071;
      pen.line(gg, [P(cu, cv, b.h1), P(cu, cv, b.h0)], { stroke: o.stroke, sw: (o.sw || 1) * 0.8 });
    }
    var tf = pen.path(gg, dp(top), { fill: o.top || PAPER, stroke: 'none', rough: 0.2 });
    if (fo != null) tf.setAttribute('fill-opacity', fo);
    if (o.hatch) pen.path(gg, dp(top), { fill: o.hatch, fs: 'hachure', gap: o.gap || 5.5, rough: 0.6 }).classList.add('plate-grain');
    pen.path(gg, dp(top), { stroke: o.stroke, sw: o.sw || 1.3, dash: o.dash, rough: 0.5 });
    return gg;
  }
  function mainPlate(group, pen, project, box, color, palette) {
    return prism(group, pen, project, box, Object.assign({sw: 1.6, r: 6, gap: 6}, palette));
  }
  window.tl9Map = {mainPlate, Pen, proj, el, ZONE, TH, C, CAM_ISO};
})();
