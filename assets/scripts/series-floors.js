/*
 * series-floors.js - the map of The First Nine Guide as a stack of floors.
 *
 * It is a bookmark. Folded, it is a small pile of plates with the current block pulled out a little: quiet, nothing
 * moves, reading next to it is easy. On hover (or a click, or a tap) the pile grows and the plates move apart:
 * a grey plate "what is the series about" on top, then nine floors in four zones (development, deployment, the
 * bridge to the OS, the OS). The name of a block is written on the side of its plate, the icon lies on top.
 * The grey plate carries the name of the stack on its top face (texts: "series"), so two series are two stacks.
 * When the stack opens, a request falls from floor to floor once, and the line under the name of the series says
 * where the request can wait on that floor. Then everything stands still. At the very top of a page the stack
 * stands open by itself. Lower it folds: it opens under the pointer and folds again when the pointer leaves or
 * the page scrolls. Nothing pins it.
 *
 * On a wide screen the bookmark replaces the list of the series in the left column.
 *
 * On a narrow screen the stack lives in the menu drawer, on the level of the series, instead of the list. The folded
 * pile stands next to the title of the article. When the reader starts to scroll, it flies behind the left edge of
 * the screen and stays there as one narrow corner; at the top of the page it flies back. A tap on the pile, or a
 * slide to the right from the edge, pulls the drawer out, a slide to the left pushes it back.
 *
 * On the page about the series the same stack is the page: it opens in the text column at full height, with the
 * axis on the left and a line about every block on the right. On a wide screen it flies there from the left column.
 *
 * A block that is not published yet is a grey plate with a dashed outline and a lock on top; its name stays on the
 * side when the topic is known. The partial lists the blocks that have a page on the site (data-live), so a plate
 * comes alive by itself when its article is published. A new block needs four things: its entry in the partial
 * (name, note, href, zone) for both languages and its icon in icon() below. The other articles of a section are
 * dots on an orbit around its plate (orbit() below) and boxes next to the article (section-articles.js).
 *
 * Markup comes from overrides/partials/series-floors.html: <nav class="tl9-floors" data-current="7"> with the texts
 * in a JSON script inside. Drawing: rough.js, the same copy the site frames use. The look follows the scenes of
 * blocks 6-9. Without rough.js nothing is drawn and the usual list stays.
 */
(function () {
  'use strict';
  var HERE = ((document.currentScript && document.currentScript.src) || '').replace(/[^\/]*$/, '');
  var NS = 'http://www.w3.org/2000/svg';
  var C = 0.866, S = 0.4, K = S / C;            // plane axes on the screen; K is the slope of a plate edge
  var W = 210, CX = 98, S0 = 46, T = 15, STEP = 44, ZGAP = 6, TOPGAP = 10;
  var FOLD_WIDE = 0.44, MINW = 172;

  // placeholder colors that rough.js writes into attributes; tag() turns them into classes, so states are CSS
  var PH = { c: '#000001', ink: '#000002', soft: '#000003', cd: '#000005', t: '#000011', paper: '#000013', side: '#000014' };
  var PHR = {}; Object.keys(PH).forEach(function (k) { PHR[PH[k]] = k; });

  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function f1(v) { return Math.round(v * 10) / 10; }
  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 2147483647; return h || 1; }
  function iso(cx, cy, u, v) { return [f1(cx + (u - v) * C), f1(cy + (u + v) * S)]; }
  function isoRR(cx, cy, s, r) {
    function P(u, v) { var p = iso(cx, cy, u, v); return p[0] + ' ' + p[1]; }
    return 'M' + P(-s + r, -s) + 'L' + P(s - r, -s) + 'Q' + P(s, -s) + ' ' + P(s, -s + r) + 'L' + P(s, s - r) + 'Q' + P(s, s) + ' ' + P(s - r, s) +
      'L' + P(-s + r, s) + 'Q' + P(-s, s) + ' ' + P(-s, s - r) + 'L' + P(-s, -s + r) + 'Q' + P(-s, -s) + ' ' + P(-s + r, -s) + 'Z';
  }

  function Pen(svg) {
    var rc = window.rough.svg(svg), count = 0;
    function opts(o, key) {
      var r = { seed: hash(key + ':' + (count++)), roughness: o.rough == null ? 0.7 : o.rough, bowing: 0.6,
        stroke: o.s ? PH[o.s] : 'none', strokeWidth: o.sw || 1.2, preserveVertices: true };
      if (o.f) { r.fill = PH[o.f]; r.fillStyle = o.fs || 'hachure'; r.hachureGap = o.gap || 5; r.fillWeight = 0.9; r.hachureAngle = -41; }
      if (o.dash) { r.strokeLineDash = o.dash; r.disableMultiStroke = true; }
      if (o.single) r.disableMultiStroke = true;
      return r;
    }
    function put(node, parent, cls) {
      var ps = node.querySelectorAll('path');
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i], s = p.getAttribute('stroke'), f = p.getAttribute('fill');
        if (s && PHR[s]) { p.removeAttribute('stroke'); p.classList.add('s-' + PHR[s]); }
        if (f && PHR[f]) { p.removeAttribute('fill'); p.classList.add('f-' + PHR[f]); }
      }
      if (cls) node.setAttribute('class', cls);
      parent.appendChild(node); return node;
    }
    return {
      path: function (parent, d, o) { return put(rc.path(d, opts(o, d)), parent, o.cls); },
      line: function (parent, x1, y1, x2, y2, o) { return put(rc.line(x1, y1, x2, y2, opts(o, 'l' + x1 + y1 + x2 + y2)), parent, o.cls); },
      ellipse: function (parent, cx, cy, w, h, o) { return put(rc.ellipse(cx, cy, w, h, opts(o, 'e' + cx + cy + w)), parent, o.cls); }
    };
  }
  function text(parent, x, y, str, size, cls, anchor) {
    var t = el('text', { x: x, y: y, 'font-size': size, 'class': cls || null, 'text-anchor': anchor || null }, parent);
    t.textContent = str; return t;
  }

  // icons in a 24 x 24 box around (0, 0); they lie on the top of a plate
  function icon(pen, g, n, s) {
    function X(v) { return f1(v * s); }
    var o = { s: 'cd', sw: 1.5, rough: 0.5 }, of = { s: 'cd', sw: 1.5, rough: 0.5, f: 'side', fs: 'solid' };
    function rect(x, y, w, h, oo) { pen.path(g, 'M' + X(x) + ' ' + X(y) + 'h' + X(w) + 'v' + X(h) + 'h' + X(-w) + 'Z', oo); }
    if (n === 'lock') {
      rect(-6, -1.5, 12, 9.5, of);
      pen.path(g, 'M' + X(-3.6) + ' ' + X(-1.5) + 'V' + X(-5) + 'A' + X(3.6) + ' ' + X(3.6) + ' 0 0 1 ' + X(3.6) + ' ' + X(-5) + 'V' + X(-1.5), o);
    } else if (n === 0) text(g, 0, X(7), '?', 21 * s, 't-cd b', 'middle');
    else if (n === 1) text(g, 0, X(5), 'f()', 14.5 * s, 't-cd b', 'middle');
    else if (n === 2) {
      pen.path(g, 'M' + X(8) + ' ' + X(-2) + 'A' + X(8) + ' ' + X(8) + ' 0 1 0 ' + X(5) + ' ' + X(6.5), o);
      pen.path(g, 'M' + X(8.6) + ' ' + X(-8.5) + 'L' + X(8.2) + ' ' + X(-1.6) + 'L' + X(2) + ' ' + X(-3.6), o);
      pen.ellipse(g, 0, 0, X(4.5), X(4.5), of);
    } else if (n === 3) { rect(-9, -9, 18, 5, of); rect(-9, -2.5, 18, 5, o); rect(-9, 4, 18, 5, of); }
    else if (n === 4) { rect(-10, -6.5, 20, 13, of); [-5, 0, 5].forEach(function (v) { pen.line(g, X(v), X(-4), X(v), X(4), o); }); }
    else if (n === 5) {
      pen.path(g, 'M' + X(-10) + ' ' + X(3) + 'Q0 ' + X(-12) + ' ' + X(10) + ' ' + X(3), o);
      pen.line(g, X(-11), X(3.5), X(11), X(3.5), o);
      [-5.5, 0, 5.5].forEach(function (v) { pen.line(g, X(v), X(3.5), X(v), X(v === 0 ? -4 : -1.5), { s: 'cd', sw: 1.1, rough: 0.4 }); });
      pen.line(g, X(-8), X(3.5), X(-8), X(8), o); pen.line(g, X(8), X(3.5), X(8), X(8), o);
    } else if (n === 6) {
      rect(-6, -6, 12, 12, of);
      [-3.5, 0, 3.5].forEach(function (v) {
        pen.line(g, X(v), X(-6), X(v), X(-9.5), o); pen.line(g, X(v), X(6), X(v), X(9.5), o);
        pen.line(g, X(-6), X(v), X(-9.5), X(v), o); pen.line(g, X(6), X(v), X(9.5), X(v), o);
      });
    } else if (n === 7) {
      rect(-10, -5.5, 20, 9, o);
      [-7, -2.2, 2.6].forEach(function (v) { rect(v, -3.5, 3.6, 5, { s: 'cd', sw: 1, rough: 0.4, f: 'side', fs: 'solid' }); });
      [-8, -4.8, -1.6, 1.6, 4.8, 8].forEach(function (v) { pen.line(g, X(v), X(3.5), X(v), X(7), { s: 'cd', sw: 1.1, rough: 0.3 }); });
    } else if (n === 8) {
      pen.path(g, 'M' + X(-8) + ' ' + X(-5) + 'V' + X(5.5) + 'Q0 ' + X(10.5) + ' ' + X(8) + ' ' + X(5.5) + 'V' + X(-5), of);
      pen.ellipse(g, 0, X(-5), X(16), X(6), of);
      pen.path(g, 'M' + X(-8) + ' ' + X(0.5) + 'Q0 ' + X(5) + ' ' + X(8) + ' ' + X(0.5), { s: 'cd', sw: 1, rough: 0.4 });
    } else if (n === 9) {
      pen.line(g, 0, X(-6), X(-7.5), X(6), o); pen.line(g, 0, X(-6), X(7.5), X(6), o); pen.line(g, X(-7.5), X(6), X(7.5), X(6), o);
      [[0, -6], [-7.5, 6], [7.5, 6]].forEach(function (p) { pen.ellipse(g, X(p[0]), X(p[1]), X(6), X(6), of); });
    }
  }

  // The stack itself: ten plates, the axis with the zones and the request. g: { W, CX, step, zgap, topgap, axis }.
  function picture(stage, floors, blocks, cur, t, g) {
    var W = g.W, CX = g.CX, ys = [], y = 8 + 2 * S0 * S, prev = null;
    floors.forEach(function (b, i) {
      if (i === 1) y += g.step + g.topgap; else if (i > 1) y += g.step + (prev !== b.zone ? g.zgap : 0);
      ys.push(f1(y)); prev = b.zone;
    });
    var H = Math.ceil(ys[blocks.length] + 2 * S0 * S + T + 6), HF = Math.ceil(ys[0] + blocks.length * T + 2 * S0 * S + T + 6);
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'false' }, null);
    stage.appendChild(svg);
    var pen = Pen(svg), xr = f1((2 * S0 - 5) * C), els = [];

    // the axis with the zone names: on the right of the bookmark, on the left of the stack on the page about the series
    var axis = el('g', { 'class': 'axis' }, svg), left = g.axis === 'left', ax = f1(left ? CX - 2 * S0 * C - 10 : CX + 2 * S0 * C + 10), tick = left ? 5 : -5;
    ['app', 'deploy', 'bridge', 'os'].forEach(function (z) {
      var ns = blocks.filter(function (b) { return b.zone === z; }).map(function (b) { return b.n; });
      if (!ns.length || g.overview) return;
      var y0 = ys[ns[0]] - 4, y1 = ys[ns[ns.length - 1]] + T + 4, zg = el('g', { 'class': 'z-' + z }, axis);
      pen.path(zg, 'M' + (ax + tick) + ' ' + y0 + 'H' + ax + 'V' + y1 + 'H' + (ax + tick), { s: 'c', sw: 1.3, rough: 0.6, single: true });
      text(zg, 0, 0, t.zones[z], 9.5, 't-cd b', 'middle').setAttribute('transform', 'translate(' + (left ? ax - 6 : ax + 12) + ' ' + f1((y0 + y1) / 2) + ') rotate(-90)');
    });

    for (var i = blocks.length; i >= 0; i--) {              // lower plates first: the upper ones overlap them
      var b = floors[i], cy = ys[i];
      var a = el(g.overview ? 'g' : 'a', { href: !g.overview && b.live ? b.href : null, 'class': 'floor ' + (b.live ? 'z-' + b.zone : 'z-lock is-locked') + (b.n === cur && cur ? ' is-here' : ''),
        'aria-label': (b.n ? b.n + ' ' : '') + (b.name || '') + (b.n ? ': ' + (b.live ? b.note : t.soon) : ''), 'aria-disabled': b.live ? null : 'true' }, null);
      if (b.n === cur && cur) a.setAttribute('aria-current', 'page');
      var fold = el('g', { 'class': 'fold' }, a), slide = el('g', { 'class': 'slide' }, fold), dip = el('g', { 'class': 'dip' }, slide);
      fold.style.setProperty('--dy', f1(ys[0] + i * T - cy) + 'px'); fold.style.setProperty('--i', i);
      // on the map a building is one body: the faces of the plates meet exactly, a seam is one thin line
      var one = g.overview, rad = one ? 6 : 10, top = isoRR(CX, cy, S0, rad), bot = isoRR(CX, cy + T, S0, rad);
      var wide = one ? f1((2 * S0 - 0.5 * rad) * C) : xr;
      if (one) pen.path(dip, bot, { f: 'side', fs: 'solid', rough: 0 });
      pen.path(dip, bot, one ? { s: 'c', sw: 0.9, rough: 0.25, single: true, cls: 'side' } : { f: 'side', fs: 'solid', s: 'c', sw: 1.2, rough: 0.6, cls: 'side' });
      el('path', { d: 'M' + (CX - wide) + ' ' + cy + 'H' + (CX + wide) + 'V' + (cy + T) + 'H' + (CX - wide) + 'Z', 'class': 'f-side' }, dip);
      pen.path(dip, top, { f: 'paper', fs: 'solid', rough: one ? 0 : 0.3 });
      pen.path(dip, top, { f: 't', fs: 'solid', rough: one ? 0 : 0.3, cls: 'tint' });
      pen.path(dip, top, { f: 'c', gap: b.n ? 5.5 : 9, rough: 0.6, cls: 'fill' });   // the top plate is seen small, its hachure is wider
      pen.path(dip, top, { s: 'c', sw: one ? 1.1 : b.live ? 1.5 : 1.3, rough: one ? 0.25 : 0.7, single: one, dash: b.live || one && i ? null : [4, 3], cls: 'edge' });
      pen.line(dip, CX - wide, cy + 0.5, CX - wide, cy + T, { s: 'c', sw: one ? 1 : 1.2, rough: one ? 0.1 : 0.3, single: true });
      pen.line(dip, CX + wide, cy + 0.5, CX + wide, cy + T, { s: 'c', sw: one ? 1 : 1.2, rough: one ? 0.1 : 0.3, single: true });
      pen.line(dip, CX, cy + 2 * S0 * S - 1.5, CX, cy + 2 * S0 * S + T - 1, { s: 'c', sw: 1, rough: 0.3, single: true, cls: 'rib' });
      pen.path(dip, isoRR(CX, cy, S0 + 4, 13), { s: 'ink', sw: 1.6, rough: 0.9, cls: 'here' });
      // the icon lies on the front corner of the plate, the part the plate above never covers
      var p = iso(CX, cy, 28, 28), ig = el('g', { 'class': 'ic', transform: 'matrix(' + C + ' ' + (-S) + ' ' + C + ' ' + S + ' ' + p[0] + ' ' + p[1] + ')' }, dip);
      icon(pen, el('g', { 'class': 'ic__in' }, ig), b.live ? (b.icon || b.n) : 'lock', 1.3);
      // the top plate carries the name of the stack. It lies on the plate along the front right edge, in two lines:
      // the last word goes to the second line, so the letters stay large
      if (b.top) {
        var cut = b.top.lastIndexOf(' '), rows = cut > 0 ? [b.top.slice(0, cut), b.top.slice(cut + 1)] : [b.top];
        var ts = Math.min(12.5, 76 / (Math.max(rows[0].length, (rows[1] || '').length) * 0.6));
        rows.forEach(function (row, q) {
          var tp = iso(CX, cy, rows.length > 1 ? (q ? 11 : -4) : 4, 0);
          var tg = el('g', { 'class': 'txt', transform: 'matrix(' + C + ' ' + (-S) + ' ' + C + ' ' + S + ' ' + f1(tp[0]) + ' ' + f1(tp[1]) + ')' }, dip);
          text(tg, 0, 0, row, f1(ts), 'b', 'middle');
        });
      }
      // the name on the front right side: only a vertical shear, the letters stay upright
      var fs = Math.min(10.7, 66 / (Math.max(1, (b.name || '').length) * 0.6)), fy = cy + 2 * S0 * S;
      var tr = el('g', { 'class': 'txt', transform: 'matrix(1 ' + (-K) + ' 0 1 ' + (CX + 7) + ' ' + f1(fy - 7 * K + T - 4.6) + ')' }, dip);
      if (b.name) text(tr, 0, 0, b.name, f1(fs), 'b');
      if (b.n) {
        var tl = el('g', { 'class': 'txt', transform: 'matrix(1 ' + K + ' 0 1 ' + f1(CX - S0 * C) + ' ' + f1(cy + S0 * S + T - 4.4) + ')' }, dip);
        text(tl, 0, 0, String(b.n), 11.5, 'b', 'middle');
      }
      svg.appendChild(a);
      els[i] = { a: a, stop: [f1(CX - 29.4), f1(cy + 10.4)] };
    }
    // the request: a red dot with a ring and a short tail
    var tok = el('g', { 'class': 'tok' }, svg), tail = [], hist = [];
    for (var j = 0; j < 4; j++) tail.push(el('circle', { r: 3.4 - j * 0.7, 'class': 'f-req', opacity: 0.32 - j * 0.07 }, tok));
    var ring = el('circle', { r: 6, 'class': 'ring' }, tok), dot = el('circle', { r: 4.6, 'class': 'f-req' }, tok), core = el('circle', { r: 1.6, 'class': 'f-paper' }, tok);
    function place(x, y) {
      hist.unshift([x, y]); if (hist.length > 13) hist.pop();
      [ring, dot, core].forEach(function (c) { c.setAttribute('cx', x); c.setAttribute('cy', y); });
      tail.forEach(function (c, q) { var h = hist[Math.min(hist.length - 1, (q + 1) * 3)]; c.setAttribute('cx', h[0]); c.setAttribute('cy', h[1]); });
    }
    return { svg: svg, els: els, ys: ys, CX: CX, H: H, HF: HF, tok: tok, place: place, hist: hist };
  }

  // The data of the partial: the texts are in the first script, the blocks that have a page (number: title) in the
  // second, the other articles of the sections in the third. Without the second one every block counts as published.
  function read(root) {
    function json(name) { try { return JSON.parse(root.querySelector('script' + name).textContent); } catch (e) { return null; } }
    var data = json(':not([class])'), pages = json('.tl9-floors__pages'), more = json('.tl9-floors__articles') || {};
    if (data) data.blocks.forEach(function (b) {
      b.live = !pages || pages[b.n] != null; b.title = pages && pages[b.n];
      if (more[b.n]) { b.posts = more[b.n].posts; b.more = more[b.n].more; }
    });
    return data;
  }

  // A section with other articles has an orbit around its plate, one dot per article. A filled dot is an article, the
  // hollow one says that more will come. The dots keep to the front of the orbit, where no plate hides them, and sway a little.
  function orbit(pic, i, b, soon) {
    var RX = 90, RY = 46, X = pic.CX + 9, cy = pic.ys[i] + T / 2, turn = Math.PI / 180, a = pic.els[i].a;
    var list = b.more ? b.posts.concat({}) : b.posts, n = list.length, reach = n === 1 ? 0 : n === 2 ? 100 : n === 3 ? 124 : 150;
    var back = el('g', { 'class': 'orb z-' + b.zone }), front = el('g', { 'class': 'orb z-' + b.zone });
    a.before(back); a.after(front);
    [[back, 1], [front, 0]].forEach(function (h) { el('path', { 'class': 'orbit', d: 'M' + (X - RX) + ' ' + cy + 'A' + RX + ' ' + RY + ' 0 0 ' + h[1] + ' ' + (X + RX) + ' ' + cy }, h[0]); });
    var dots = list.map(function (p, k) {
      var g = el(p.slug ? 'a' : 'g', { 'class': p.slug ? 'is-out' : 'is-soon', href: p.slug ? p.slug + '.html' : null, tabindex: p.slug ? '-1' : null, role: p.slug ? null : 'img', 'aria-label': p.title || soon }, front);
      el('circle', { r: 11, 'class': 'hit' }, g); el('circle', { r: p.slug ? 5.4 : 4.8, 'class': 'dot' }, g);
      return { node: g, home: (n === 1 ? 138 : 90 + reach / 2 - k * reach / (n - 1)) * turn, phase: k * 2.3 };
    });
    function put(now) {
      dots.forEach(function (d) {
        var q = d.home + Math.sin(now / 1400 + d.phase) * 5 * turn;
        d.node.setAttribute('transform', 'translate(' + (X + RX * Math.cos(q)).toFixed(2) + ' ' + (cy + RY * Math.sin(q)).toFixed(2) + ')');
      });
    }
    put(0);
    return { dots: dots, put: put, on: function (v) { back.classList.toggle('is-here', v); front.classList.toggle('is-here', v); } };
  }

  window.tl9Stack = {W: W, CX: CX, T: T, slope: K, picture: picture, read: read, orbit: orbit, Pen: Pen, icon: icon, el: el};
  function build(nav) {
    var data = read(nav);
    if (!data) return;
    var cur = +nav.getAttribute('data-current') || 0, t = data.t, blocks = data.blocks;
    var slot = nav.parentNode, pageHost = document.querySelector('.tl9-floors-page-slot');
    // floors[0] is the grey plate about the series
    var series = t.series || 'The First Nine';
    var floors = [{ n: 0, zone: 'meta', name: t.about, top: series, note: t.motto, href: data.home }].concat(blocks);
    floors[0].live = true;
    // another article of the section: the plate of the section is lit, but the reader is not on the page of the block
    var slug = nav.getAttribute('data-article'), post = slug && ((blocks[cur - 1] || {}).posts || []).filter(function (p) { return p.slug === slug; })[0];

    // ---------------------------------------------------------------- markup
    var toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = 'tl9-floors__toggle';
    toggle.setAttribute('aria-expanded', 'false');
    var where = post ? t.here + ': ' + post.title : cur ? t.block + ' ' + cur + ' ' + t.of + ' 9 · ' + blocks[cur - 1].name : t.nine;
    toggle.innerHTML = '<span class="tl9-floors__title"></span><span class="tl9-floors__where"></span><span class="tl9-floors__x" aria-hidden="true">×</span>';
    toggle.querySelector('.tl9-floors__title').textContent = series;
    toggle.querySelector('.tl9-floors__where').textContent = where;
    toggle.setAttribute('aria-label', t.open);
    var cap = toggle.querySelector('.tl9-floors__where');
    var stage = document.createElement('div'); stage.className = 'tl9-floors__stage';
    // the motto of the series is on top, right under the name: the bottom of an open stack can be below the screen
    var motto = document.createElement('p'); motto.className = 'tl9-floors__motto'; motto.textContent = t.motto;
    nav.appendChild(toggle); nav.appendChild(motto); nav.appendChild(stage);

    // ---------------------------------------------------------------- the picture
    var pic = picture(stage, floors, blocks, cur, t, { W: W, CX: CX, step: STEP, zgap: ZGAP, topgap: TOPGAP, axis: 'right' });
    if (post) pic.els[cur].a.setAttribute('aria-current', 'true');
    var els = pic.els, H = pic.H, HF = pic.HF, tok = pic.tok, place = pic.place, hist = pic.hist;

    // ---------------------------------------------------------------- caption
    var lit = 0, hover = -1;
    function caption(i) {
      var b = floors[i];
      if (i === cur && !lit && hover < 0) cap.textContent = where;          // nothing happens: where the reader is
      else {
        cap.innerHTML = '<b></b> <span></span>';
        cap.firstChild.textContent = i ? (i === cur && !post ? t.here + ': ' : '') + b.n + ' ' + (b.name || '') : t.about;
        cap.lastChild.textContent = !i ? t.aboutHint : b.live ? b.note : t.soon;
      }
      cap.classList.remove('is-swap'); void cap.offsetWidth; cap.classList.add('is-swap');
    }
    function setLit(n) {
      for (var q = 1; q <= 9; q++) {
        els[q].a.classList.toggle('is-lit', q === n);
        if (n && q < n) els[q].a.classList.add('is-seen');
        if (!n) els[q].a.classList.remove('is-seen');
      }
      lit = n;
    }
    floors.forEach(function (b, i) {
      els[i].a.addEventListener('mouseenter', function () { hover = i; caption(i); });
      els[i].a.addEventListener('focus', function () { hover = i; caption(i); });
      els[i].a.addEventListener('mouseleave', function () { hover = -1; caption(lit || cur); });
    });
    caption(cur);

    // ---------------------------------------------------------------- the story: once per opening
    var run = 0, reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function wait(ms, id) { return new Promise(function (res) { setTimeout(function () { res(id === run); }, ms); }); }
    function fall(from, to, ms, id) {
      return new Promise(function (res) {
        var t0 = performance.now();
        (function tick(now) {
          if (id !== run) return res(false);
          var k = Math.min(1, (now - t0) / ms), e = k * k;
          place(from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e);
          if (k >= 1) return res(true);
          requestAnimationFrame(tick);
        })(t0);
      });
    }
    async function story() {
      var id = ++run;
      setLit(0); tok.style.opacity = 0;
      if (reduce) return;
      if (!(await wait(750, id))) return;
      var at = els[0].stop; hist.length = 0; place(at[0], at[1]); tok.style.opacity = 1;
      if (!(await wait(260, id))) return;
      for (var n = 1; n <= 9 && floors[n].live; n++) {
        if (!(await fall(at, els[n].stop, 280, id))) return;
        at = els[n].stop; setLit(n); if (hover < 0) caption(n);
        if (!(await wait(330, id))) return;
      }
      if (!(await fall(at, [at[0], at[1] + 40], 300, id))) return;
      tok.style.opacity = 0;
      if (!(await wait(900, id))) return;
      setLit(0); if (hover < 0) caption(cur);
    }
    function stopStory() { run++; setLit(0); tok.style.opacity = 0; caption(cur); }

    // ---------------------------------------------------------------- open, close
    var wide = window.matchMedia('(min-width: 76.25em)'), canHover = window.matchMedia('(hover: hover)');
    // Reading next to an open stack is hard, so nothing pins it: below the top of the page it folds when the pointer
    // leaves and when the page scrolls.
    var openT = 0, closeT = 0, opened = false;
    function atTop() { return window.scrollY < 8; }
    // The plates are drawn from the bottom one up, so the order in the document is not the order on the screen.
    // The floors get one tab stop (the current block), and the arrow keys walk them from top to bottom.
    function links(on) { els.forEach(function (f, i) { if (floors[i].live) f.a.setAttribute('tabindex', on && i === cur ? '0' : '-1'); }); }
    stage.addEventListener('keydown', function (e) {
      var i = -1; els.forEach(function (f, q) { if (f.a === document.activeElement) i = q; });
      if (i < 0) return;
      var last = 9; while (last > 0 && !floors[last].live) last--;        // locked plates are not links, the arrows stop before them
      var to = e.key === 'ArrowDown' ? Math.min(last, i + 1) : e.key === 'ArrowUp' ? Math.max(0, i - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? last : -1;
      if (to < 0 || !floors[to].live) return;
      e.preventDefault(); els[to].a.focus();
    });
    function open(quiet) {
      clearTimeout(openT); clearTimeout(closeT); openT = 0; if (opened) return; opened = true;
      nav.setAttribute('data-state', 'open'); toggle.setAttribute('aria-expanded', 'true'); toggle.setAttribute('aria-label', t.close);
      links(true); if (!quiet) story();
    }
    function close() {
      clearTimeout(openT); clearTimeout(closeT); openT = 0; if (!opened) return; opened = false;
      nav.setAttribute('data-state', 'closed'); toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', t.open);
      links(false); stopStory();
    }

    // ---------------------------------------------------------------- narrow screens: the menu drawer and the corners
    var sidebar = document.querySelector('.md-sidebar--primary'), drawer = document.querySelector('input[data-md-toggle="drawer"]');
    var level = null, levelToggle = null;
    if (sidebar) blocks.some(function (b) {                      // the level of the drawer that lists the series
      var a = sidebar.querySelector('nav.md-nav[data-md-level="1"] a[href$="' + b.href + '"]');
      if (a) { level = a.closest('nav.md-nav[data-md-level="1"]'); levelToggle = level.parentNode.querySelector('input.md-nav__toggle'); }
      return !!a;
    });
    function drawerOpen(on) {
      if (!drawer) return;
      if (on && levelToggle) levelToggle.checked = true;        // the drawer shows the series, not the top menu
      drawer.checked = on; drawer.dispatchEvent(new Event('change', { bubbles: true }));
    }
    // On a narrow screen the folded pile stands on the left, in front of the series line above the title. When the
    // reader starts to scroll, it slips down behind the left edge of the screen and stays there as one narrow corner;
    // back at the top of the page it comes home. A page without the series line has no home: the pile is at the edge. A tap on it, or a slide to the right when it is at the edge, opens the drawer.
    var tab = document.createElement('button'); tab.type = 'button'; tab.className = 'tl9-floors tl9-floors-tab';
    tab.setAttribute('data-state', 'closed'); tab.setAttribute('aria-label', t.open);
    var TW = 240, TK = 0.26, tstage = document.createElement('span'); tstage.className = 'tl9-floors__stage'; tab.appendChild(tstage);
    var tp = picture(tstage, floors, blocks, cur, t, { W: W, CX: CX, step: STEP, zgap: ZGAP, topgap: TOPGAP, axis: 'right' });
    tp.els.forEach(function (f) { f.a.removeAttribute('href'); f.a.setAttribute('tabindex', '-1'); f.a.removeAttribute('aria-label'); });
    tp.svg.setAttribute('aria-hidden', 'true');
    var tabW = f1(TW * TK), tabH = f1(TW * HF / W * TK), pileRight = f1((CX + 2 * S0 * C + 9) / W * TW * TK);
    tab.style.setProperty('--w', TW + 'px'); tab.style.setProperty('--k', TK); tab.style.setProperty('--h-closed', tabH + 'px');
    slot.style.setProperty('--slot-w', tabW + 'px'); slot.style.setProperty('--slot-h', tabH + 'px');
    slot.appendChild(tab);
    // the pile stands on the series line and reaches up into the empty band above it, so the title keeps its full width
    var line = slot.parentNode && slot.parentNode.querySelector('.tl9-series'), homeless = !line;
    if (line) { slot.classList.add('is-ready'); slot.style.setProperty('--slot-up', f1(Math.min(0, (line.getBoundingClientRect().height || 22) - tabH)) + 'px'); }
    var docked = false, flight = null, SHOWN = 13;             // how many pixels of the pile stay in view at the edge
    function tr(q) { return 'translate(' + f1(q.x) + 'px,' + f1(q.y) + 'px)'; }
    function edge() { return { x: SHOWN - pileRight, y: Math.round(window.innerHeight * 0.44 - tabH / 2) }; }
    function home() { var r = slot.getBoundingClientRect(); return { x: r.left, y: r.top }; }
    function fix(q) { if (tab.parentNode !== document.body) document.body.appendChild(tab); tab.classList.add('is-fixed'); tab.style.transform = tr(q); }
    function land() {                                            // after a flight: stay at the edge, or go back into the page
      flight = null;
      if (docked) { fix(edge()); tab.classList.add('is-docked'); }
      else { tab.classList.remove('is-fixed', 'is-docked'); tab.style.transform = ''; slot.appendChild(tab); }
    }
    function dock(on, instant) {
      if (on === docked) return;
      var r = tab.getBoundingClientRect(), a = { x: r.left, y: r.top }, b = on ? edge() : home();
      docked = on;
      if (flight) { flight.onfinish = null; flight.cancel(); }
      tab.classList.remove('is-docked'); fix(a);
      if (instant || reduce || !tab.animate) return land();
      // the way is a shallow arc: the pile dips, leans into the turn and settles with a small overshoot
      var mid = { x: Math.max(a.x, b.x) + 20, y: a.y + (b.y - a.y) * 0.55 }, over = { x: b.x + (on ? -9 : 0), y: b.y + (on ? 0 : -6) };
      flight = tab.animate([
        { transform: tr(a) + ' rotate(0deg)', offset: 0 },
        { transform: tr(mid) + ' rotate(' + (on ? -10 : 8) + 'deg)', offset: 0.5 },
        { transform: tr(over) + ' rotate(0deg)', offset: 0.86 },
        { transform: tr(b) + ' rotate(0deg)', offset: 1 }
      ], { duration: 560, easing: 'cubic-bezier(.45, .05, .25, 1)' });
      flight.onfinish = land;
    }
    function follow() { if (!wide.matches) dock(homeless || window.scrollY > 28 ? true : window.scrollY < 8 ? false : docked); }
    window.addEventListener('scroll', follow, { passive: true });
    window.addEventListener('resize', function () { if (!wide.matches && docked && !flight) fix(edge()); });
    function syncNarrow() {
      if (wide.matches) return;
      var on = !!(drawer && drawer.checked);
      tab.classList.toggle('is-off', on);
      if (on) open(); else close();
    }
    if (drawer) drawer.addEventListener('change', syncNarrow);
    // a tap opens the drawer; a slide to the right pulls it out with the finger
    var drag = null, eat = false;
    function sw() { return sidebar ? sidebar.offsetWidth : 242; }
    tab.addEventListener('pointerdown', function (e) {
      if (wide.matches || !sidebar || !docked) return;
      drag = { x: e.clientX, on: false }; try { tab.setPointerCapture(e.pointerId); } catch (er) {}
    });
    tab.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (!drag.on && dx > 8) { drag.on = true; if (levelToggle) levelToggle.checked = true; sidebar.style.transition = 'none'; tab.classList.add('is-off'); open(true); }
      if (drag.on) sidebar.style.transform = 'translateX(' + Math.max(0, Math.min(sw(), dx + 24)) + 'px)';
    });
    function tabUp(e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, was = drag.on; drag = null;
      if (!was) return;
      // the click that may follow a slide is not a tap; it is forgotten after a moment, so the next real tap works
      eat = true; setTimeout(function () { eat = false; }, 350); sidebar.style.transition = ''; sidebar.style.transform = '';
      if (dx > 56) { opened = false; drawerOpen(true); } else { tab.classList.remove('is-off'); close(); }
    }
    tab.addEventListener('pointerup', tabUp); tab.addEventListener('pointercancel', tabUp);
    tab.addEventListener('click', function () { if (eat) { eat = false; return; } drawerOpen(true); });
    // a slide to the left on the open drawer pushes it back
    var back = null;
    if (sidebar) {
      sidebar.addEventListener('pointerdown', function (e) { if (!wide.matches && drawer && drawer.checked) back = { x: e.clientX, y: e.clientY, on: false }; });
      sidebar.addEventListener('pointermove', function (e) {
        if (!back) return;
        var dx = e.clientX - back.x, dy = e.clientY - back.y;
        if (!back.on) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { back = null; return; } if (dx < -10) { back.on = true; sidebar.style.transition = 'none'; } }
        if (back.on) sidebar.style.transform = 'translateX(' + Math.max(0, Math.min(sw(), sw() + dx)) + 'px)';
      });
      var backUp = function (e) {
        if (!back) return;
        var dx = e.clientX - back.x, was = back.on; back = null;
        if (!was) return;
        sidebar.style.transition = ''; sidebar.style.transform = '';
        if (dx < -56) drawerOpen(false);
      };
      sidebar.addEventListener('pointerup', backUp); sidebar.addEventListener('pointercancel', backUp);
      sidebar.addEventListener('click', function (e) { if (back && back.on) e.preventDefault(); }, true);
    }

    // ---------------------------------------------------------------- place and size
    function measure() {
      var w, k = 1;
      if (wide.matches) {
        // as wide as the column, but not taller than the screen: above the stack are the name, the two-line
        // place for the live line and the motto
        var room = window.innerHeight - Math.max(0, nav.getBoundingClientRect().top) - 72 - motto.scrollHeight - 22;
        w = Math.round(Math.max(MINW, Math.min(nav.clientWidth, room * W / H))); k = FOLD_WIDE;
      } else w = Math.min(214, (sidebar ? sidebar.offsetWidth : 242) - 28);    // in the drawer the stack is always at full size
      if (!w) return;
      nav.style.setProperty('--w', w + 'px'); nav.style.setProperty('--k', k);
      nav.style.setProperty('--h-open', f1(w * H / W) + 'px'); nav.style.setProperty('--h-closed', f1(w * (k === 1 ? H : HF) / W * k) + 'px');
    }
    function placeNav() {
      var inner = document.querySelector('.md-sidebar--primary .md-sidebar__inner');
      close();
      if (wide.matches) { if (docked) dock(false, true); } else dock(homeless || window.scrollY > 28, true);
      document.documentElement.classList.toggle('tl9-floors-wide', wide.matches && !!inner);
      nav.hidden = !!(wide.matches && pageHost);              // on the page about the series the stack is in the page itself
      if (nav.hidden) slot.appendChild(nav);
      else if (wide.matches && inner) inner.insertBefore(nav, inner.firstChild);
      else if (level) { level.insertBefore(nav, level.querySelector('.md-nav__list')); level.classList.add('tl9-floors-level'); }
      else slot.appendChild(nav);
      measure();
      if (wide.matches) { if (atTop() && !nav.hidden) open(); else close(); } else syncNarrow();
    }
    // Wide screens. At the very top of the page the stack stands open: it is part of the first screen. When the
    // reader scrolls down it folds, back at the top it opens again. Lower on the page it opens under the pointer
    // and folds when the pointer leaves or the page scrolls.
    //   shut: folded by hand (a click, Escape) with the pointer still on it: it stays folded until the pointer leaves;
    //   hold: folded by a scroll with the pointer still on it: only a real move of the pointer opens it again;
    //   quiet: the page is scrolling, the pointer did not come to the stack by itself.
    var shut = false, hold = null, quiet = 0, ptr = null, lastY = window.scrollY, wasTop = atTop();
    function wantOpen(e) {
      if (!wide.matches || !canHover.matches) return;
      ptr = { x: e.clientX, y: e.clientY }; clearTimeout(closeT);
      if (opened || openT || shut) return;
      if (Date.now() < quiet) { hold = ptr; return; }
      if (hold) { if (Math.abs(ptr.x - hold.x) + Math.abs(ptr.y - hold.y) < 8) return; hold = null; }
      openT = setTimeout(function () { openT = 0; open(); }, 140);
    }
    nav.addEventListener('mouseenter', wantOpen); nav.addEventListener('mousemove', wantOpen);
    nav.addEventListener('mouseleave', function () {
      shut = false; hold = null; ptr = null; clearTimeout(openT); openT = 0;
      if (!wide.matches || !canHover.matches) return;
      clearTimeout(closeT);
      if (!atTop()) closeT = setTimeout(close, 520);          // at the top the stack stays open
    });
    window.addEventListener('scroll', function () {
      if (!wide.matches || nav.hidden) return;
      var y = window.scrollY;
      if (atTop()) { lastY = y; if (!wasTop) { wasTop = true; shut = false; hold = null; open(true); } return; }   // back at the top
      wasTop = false;
      if (Math.abs(y - lastY) < 6) return; lastY = y;
      quiet = Date.now() + 300; clearTimeout(openT); openT = 0;
      if (ptr) hold = ptr;                                       // the pointer rests on the stack while the page scrolls
      if (opened && !nav.querySelector(':focus-visible')) close();   // a reader who walks the floors with the keyboard keeps them
    }, { passive: true });
    toggle.addEventListener('click', function () {
      if (!wide.matches) return;
      if (opened) { shut = canHover.matches && nav.matches(':hover'); close(); } else open();
    });
    stage.addEventListener('click', function (e) { if (wide.matches && !opened) { e.preventDefault(); open(); } });
    nav.addEventListener('focusin', function (e) { if (wide.matches && e.target !== toggle) open(); });
    nav.addEventListener('focusout', function (e) { if (wide.matches && opened && !atTop() && !nav.contains(e.relatedTarget) && !nav.matches(':hover')) close(); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !opened) return;
      if (wide.matches) { shut = nav.matches(':hover'); close(); toggle.focus({ preventScroll: true }); } else drawerOpen(false);
    });
    if (wide.addEventListener) wide.addEventListener('change', placeNav); else wide.addListener(placeNav);
    window.addEventListener('resize', measure);
    links(false);
    nav.classList.add('is-ready');
    placeNav();
    document.dispatchEvent(new Event('tl9:stack'));              // section-articles.js stands next to the drawn stack
    if (pageHost) buildPage(pageHost, floors, blocks, t);
  }

  // The page about the series: the stack moves from the left column into the page and opens there.
  function buildPage(host, floors, blocks, t) {
    var wide = window.matchMedia('(min-width: 76.25em)'), reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var lastW = 0, run = 0;
    function render() {
      var w = host.clientWidth; if (!w) return;
      lastW = w; run++;
      var roomy = w >= 560, sw = roomy ? 236 : 132, PW = 190, k = sw / PW;
      host.innerHTML = ''; host.className = 'tl9-floors tl9-floors-page' + (roomy ? ' is-roomy' : '');
      host.style.setProperty('--w', sw + 'px'); host.style.setProperty('--k', FOLD_WIDE);
      // the lines about the blocks first: the tallest one sets how far apart the plates stand
      var rows = document.createElement('div'); rows.className = 'tl9-floors__rows'; host.appendChild(rows);
      var lis = floors.map(function (b) {
        var li = document.createElement('div'), a = document.createElement(b.n && b.live ? 'a' : 'div');
        li.className = (b.live ? 'z-' + b.zone : 'z-lock is-locked'); a.className = 'tl9-floors__row';
        if (b.n && b.live) a.href = b.href;
        var name = document.createElement('b'); name.textContent = (b.n ? b.n + ' ' : '') + (b.name || '');
        var long = document.createElement('span'); long.className = 'is-long'; long.textContent = b.n ? (b.text || b.note) : t.motto;
        var short = document.createElement('span'); short.className = 'is-short'; short.textContent = b.n ? b.note : t.motto;
        a.appendChild(name); a.appendChild(long); a.appendChild(short);
        if (b.n) { var sm = document.createElement('small'); sm.textContent = b.live ? (b.title || '') : t.soon; a.appendChild(sm); }
        li.appendChild(a); rows.appendChild(li); return li;
      });
      var tall = 0; lis.forEach(function (li) { tall = Math.max(tall, li.offsetHeight); });
      // plates stand fully apart (a plate with its side is about 89 units tall), further when the text needs it
      var step = Math.max(90, Math.ceil((tall + 14) / k)), stage = document.createElement('div');
      stage.className = 'tl9-floors__stage'; host.insertBefore(stage, rows);
      var pic = picture(stage, floors, blocks, 0, t, { W: PW, CX: 104, step: step, zgap: 8, topgap: 0, axis: 'left' });
      host.style.setProperty('--h-open', f1(sw * pic.H / PW) + 'px'); host.style.setProperty('--h-closed', f1(sw * pic.H / PW) + 'px');
      lis.forEach(function (li, i) {
        li.style.top = f1((pic.ys[i] + T / 2) * k) + 'px'; li.style.setProperty('--i', i);
        var f = pic.els[i].a;
        li.addEventListener('mouseenter', function () { f.classList.add('is-hl'); });
        li.addEventListener('mouseleave', function () { f.classList.remove('is-hl'); });
        f.addEventListener('mouseenter', function () { li.classList.add('is-hl'); });
        f.addEventListener('mouseleave', function () { li.classList.remove('is-hl'); });
        if (!i) f.removeAttribute('href');                       // the grey plate is this very page
      });
      rows.classList.add('is-placed');
      document.dispatchEvent(new CustomEvent('tl9:page', { detail: { host: host, pic: pic, rows: lis } }));
      // the request falls through the published floors once
      var id = run;
      function wait(ms) { return new Promise(function (res) { setTimeout(function () { res(id === run); }, ms); }); }
      function fall(from, to, ms) {
        return new Promise(function (res) {
          var t0 = performance.now();
          (function tick(now) {
            if (id !== run) return res(false);
            var q = Math.min(1, (now - t0) / ms), e = q * q;
            pic.place(from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e);
            if (q >= 1) return res(true);
            requestAnimationFrame(tick);
          })(t0);
        });
      }
      function lit(n) {
        for (var q = 1; q <= 9; q++) {
          pic.els[q].a.classList.toggle('is-lit', q === n); lis[q].classList.toggle('is-lit', q === n);
          if (n && q < n) pic.els[q].a.classList.add('is-seen'); if (!n) pic.els[q].a.classList.remove('is-seen');
        }
      }
      async function story() {
        if (!(await wait(900))) return;
        var at = pic.els[0].stop; pic.hist.length = 0; pic.place(at[0], at[1]); pic.tok.style.opacity = 1;
        for (var n = 1; n <= 9 && floors[n].live; n++) {
          if (!(await fall(at, pic.els[n].stop, 300 + step))) return;
          at = pic.els[n].stop; lit(n);
          if (!(await wait(330))) return;
        }
        if (!(await fall(at, [at[0], at[1] + 40], 300))) return;
        pic.tok.style.opacity = 0;
        if (!(await wait(900))) return;
        lit(0);
      }
      // On a wide screen the stack starts as the folded pile in the left column and flies into the page.
      var inner = document.querySelector('.md-sidebar--primary .md-sidebar__inner');
      if (reduce) { host.setAttribute('data-state', 'open'); return; }
      host.setAttribute('data-state', 'closed');
      if (wide.matches && inner) {
        var from = inner.getBoundingClientRect(), to = stage.getBoundingClientRect();
        stage.style.setProperty('--lx', f1(from.left - to.left) + 'px'); stage.style.setProperty('--ly', f1(Math.max(from.top, 0) + 46 - to.top) + 'px');
      }
      requestAnimationFrame(function () { requestAnimationFrame(function () { if (id !== run) return; host.setAttribute('data-state', 'open'); story(); }); });
    }
    var rt = 0;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (Math.abs(host.clientWidth - lastW) > 24) render(); }, 200); });
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(render);
  }

  function start() { var navs = document.querySelectorAll('nav.tl9-floors:not(.is-ready)'); for (var i = 0; i < navs.length; i++) build(navs[i]); }
  function boot() {
    if (!document.querySelector('nav.tl9-floors')) return;
    if (window.rough) return start();
    var s = document.querySelector('script[data-rough]');
    if (!s) { s = document.createElement('script'); s.src = HERE + 'rough.js'; s.setAttribute('data-rough', '1'); document.head.appendChild(s); }
    s.addEventListener('load', start);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
