/*
 * section-articles.js - the other articles of a section, next to the article: in the right column under the contents,
 * on a narrow screen in the menu drawer above the stack. The article of the block, the articles that are out, and one
 * box with a lock when more will come. A section with no other article gets nothing.
 * A box is lit while the reader is at the place its article grows from. A jump remembers the place in the article;
 * on the other side the box of the article brings the reader back to the same paragraph.
 * On the page about the series the boxes of the chosen section stand next to its plate.
 *
 * The data and the texts are in overrides/partials/series-floors.html, the drawing tools in series-floors.js.
 */
(function () {
  'use strict';
  var st = window.tl9Stack, nav = document.querySelector('nav.tl9-floors'), data = st && nav && st.read(nav);
  if (!data || !data.blocks.some(function (b) { return b.posts; })) return;
  var t = data.t.articles, own = nav.getAttribute('data-article'), section = data.blocks[(+nav.getAttribute('data-current') || 0) - 1];
  var NS = 'http://www.w3.org/2000/svg', KEY = 'tl9-back', wideTOC = matchMedia('(min-width: 60em)');
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function put(text, name) { return text.replace('{}', function () { return name; }); }
  function store(v) { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(KEY)); if (v) sessionStorage.setItem(KEY, JSON.stringify(v)); else sessionStorage.removeItem(KEY); } catch (e) { return null; } }
  function rr(x, y, w, h, r) { return 'M' + (x + r) + ' ' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r) + 'V' + (y + h - r) + 'Q' + (x + w) + ' ' + (y + h) + ' ' + (x + w - r) + ' ' + (y + h) + 'H' + (x + r) + 'Q' + x + ' ' + (y + h) + ' ' + x + ' ' + (y + h - r) + 'V' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Z'; }

  // ------------------------------------------------------------------ jump and return
  var art = document.querySelector('article.md-content__inner');
  function parts() { return Array.prototype.filter.call(art.children, function (e) { return e.offsetHeight > 0; }); }
  function remember() {
    var list = parts(), i = 0, head = '';
    while (i < list.length - 1 && list[i].getBoundingClientRect().bottom < 130) i++;
    list.slice(0, i + 1).forEach(function (e) { if (/^H[23]$/.test(e.tagName)) head = e.firstChild.textContent; });
    store({ page: section.href, i: i, off: list[i].getBoundingClientRect().top, head: head });
  }
  if (section && section.posts) document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'), to = a && a.getAttribute('href').replace(/[#?].*/, '');
    if (!a) return;
    if (!own && section.posts.some(function (p) { return p.slug + '.html' === to; })) remember();
    if (own && to === section.href && a.classList.contains('is-back')) { var s = store(); if (s) { s.go = 1; store(s); } }
  }, true);
  (function () {
    var s = store(); if (!s || !s.go || own || !section || s.page !== section.href) return;
    store(null); if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    var t0 = Date.now(), stop = false;
    ['wheel', 'touchstart', 'keydown'].forEach(function (n) { window.addEventListener(n, function () { stop = true; }, { once: true, passive: true }); });
    (function hold() {                                          // pictures and scenes above the place still get their height
      var e = parts()[s.i]; if (!e || stop) return;
      var d = e.getBoundingClientRect().top - s.off; if (Math.abs(d) > 1) window.scrollBy(0, d);
      if (Date.now() - t0 < 1500) requestAnimationFrame(hold);
    })();
  })();

  // ------------------------------------------------------------------ the boxes
  function ink(svg, w, h, draw) { svg.innerHTML = ''; svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h); draw(st.Pen(svg), svg); }
  function plan(f, all) {
    var box = make('nav', 'tl9-floors tl9-plan'), head = all ? put(t.section, f.name) : t.head; box.setAttribute('aria-label', head);
    box.appendChild(make('p', 'tl9-plan__head', head));
    var fl = make('div', 'tl9-plan__floor z-' + f.zone), slab = document.createElementNS(NS, 'svg'), rooms = [];
    slab.setAttribute('aria-hidden', 'true'); fl.appendChild(slab); box.appendChild(fl);
    function room(cls, href, title, sub) {
      var r = make(href ? 'a' : 'span', 'tl9-room ' + cls); if (href) r.href = href;
      var s = document.createElementNS(NS, 'svg'); s.setAttribute('aria-hidden', 'true'); r.appendChild(s);
      if (title) r.appendChild(make('b', null, title)); if (sub) r.appendChild(make('small', null, sub));
      fl.appendChild(r); rooms.push({ e: r, s: s, lock: cls === 'is-soon', here: /is-here/.test(cls) }); return r;
    }
    var here = !own && !all, s = own && store(), home = s && s.page === f.href;
    room('is-main' + (here ? ' is-here' : all ? '' : ' is-back'), here ? null : f.href, f.name, here ? t.here : all ? t.main : home && s.head ? put(t.back, s.head.trim()) : t.toArticle);
    f.posts.forEach(function (p) {
      var me = p.slug === own, r = room(me ? 'is-here' : '', me ? null : p.slug + '.html', p.title, me ? t.here : t.read);
      r.setAttribute('data-from', p.from); if (!me) r.appendChild(make('small', 'near', t.near));
    });
    if (f.more) { var l = room('is-soon'); l.setAttribute('role', 'img'); l.setAttribute('aria-label', t.soon); l.title = t.soon; }
    function draw() {
      var w = fl.clientWidth, h = fl.clientHeight; if (!w || !h) return;
      ink(slab, w, h, function (pen, g) {
        pen.path(g, rr(1, 8, w - 2, h - 9, 12), { f: 'side', fs: 'solid', s: 'c', sw: 1.2, rough: 0.5 });
        var top = rr(1, 1, w - 2, h - 9, 12);
        pen.path(g, top, { f: 'paper', fs: 'solid', rough: 0.3 }); pen.path(g, top, { f: 't', fs: 'solid', rough: 0.3 });
        pen.path(g, top, { f: 'c', gap: 6, rough: 0.6, cls: 'hatch' }); pen.path(g, top, { s: 'c', sw: 1.5 });
      });
      rooms.forEach(function (r) {
        var a = r.e.offsetWidth, b = r.e.offsetHeight;
        ink(r.s, a, b, function (pen, g) {
          var d = rr(1, 1, a - 2, b - 2, 7);
          pen.path(g, d, { f: 'paper', fs: 'solid', rough: 0.3 }); pen.path(g, d, { f: 't', fs: 'solid', rough: 0.3, cls: 'tint' });
          pen.path(g, d, { f: 'c', gap: 5.5, rough: 0.6, cls: 'fill' });
          pen.path(g, d, { s: r.lock ? 'c' : 'ink', sw: r.here ? 2.2 : 1.3, dash: r.lock ? [4, 3] : null, rough: 0.8 });
          if (r.lock) { r.s.setAttribute('class', 'z-lock'); st.icon(pen, st.el('g', { transform: 'translate(' + a / 2 + ' ' + (b / 2 - 0.5) + ')' }, g), 'lock', 0.95); }
        });
      });
    }
    if (window.ResizeObserver) new ResizeObserver(draw).observe(fl);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
    box.rooms = rooms; box.draw = draw; return box;
  }

  // ------------------------------------------------------------------ next to an article
  function follow(box) {                                         // a box lights up in the part of the article it grows from
    var heads = Array.prototype.slice.call(art.querySelectorAll('h2[id], h3[id]')), last = null;
    function sync() {
      var cur = '', line = Math.min(260, innerHeight * 0.4);
      heads.forEach(function (h) { if (h.getBoundingClientRect().top <= line) cur = h.id; });
      if (cur === last) return; last = cur;
      box.rooms.forEach(function (r) { var id = r.e.getAttribute('data-from'); r.e.classList.toggle('is-near', !!id && id === cur); });
    }
    addEventListener('scroll', sync, { passive: true }); sync();
  }
  function column() { return wideTOC.matches && document.querySelector('.md-sidebar--secondary .md-sidebar__inner'); }
  if (section && section.posts) document.addEventListener('tl9:stack', function () {
    var box = plan(section);
    function place() { var side = column(); if (side) side.appendChild(box); else nav.parentNode.insertBefore(box, nav); box.draw(); }
    place(); if (!own) follow(box);
    // the stack changes its place at the first width, the contents at the second
    [matchMedia('(min-width: 76.25em)'), wideTOC].forEach(function (m) { m.addEventListener('change', function () { setTimeout(place, 60); }); });
    var drawer = document.querySelector('input[data-md-toggle="drawer"]'); if (drawer) drawer.addEventListener('change', function () { setTimeout(box.draw, 30); });
  }, { once: true });

  // ------------------------------------------------------------------ the page about the series
  document.addEventListener('tl9:page', function (e) {           // every new width draws the stack again
    var host = e.detail.host, pic = e.detail.pic, rows = e.detail.rows, orbs = {}, now = 0, box = null, aim = 0, old = document.querySelector('.tl9-plan');
    if (old) old.remove();
    data.blocks.forEach(function (b) { if (b.posts) orbs[b.n] = st.orbit(pic, b.n, b, t.soon); });
    function choose(n) {
      if (n === now) return; now = n; if (box) box.remove(); box = null;
      rows.forEach(function (r) { r.style.visibility = ''; });
      Object.keys(orbs).forEach(function (k) { orbs[k].on(+k === n); });
      if (!n) return;
      box = plan(data.blocks[n - 1], true);
      var at = pic.els[n].a.getBoundingClientRect(), side = column();
      if (side) {                                                // next to the plate, under the contents
        side.appendChild(box); var wrap = side.closest('.md-sidebar__scrollwrap').getBoundingClientRect(), r = box.getBoundingClientRect();
        var free = wrap.bottom - r.bottom - 8, want = at.top + at.height / 2 - (r.top + r.height / 2);
        if (free > 0 && want > 0) box.style.marginTop = 'calc(1.4rem + ' + Math.round(Math.min(free, want)) + 'px)';
      } else {                                                   // no column: over the lines about the blocks
        var x = make('button', 'tl9-plan__x', '\u00d7'); x.type = 'button'; x.setAttribute('aria-label', t.close); x.addEventListener('click', function () { choose(0); }); box.appendChild(x);
        host.appendChild(box); var h = host.getBoundingClientRect();
        box.style.top = Math.max(0, Math.min(h.height - box.offsetHeight, at.top + at.height / 2 - h.top - box.offsetHeight / 2)) + 'px';
        var b = box.getBoundingClientRect(); rows.forEach(function (li) { var q = li.getBoundingClientRect(); if (q.bottom > b.top && q.top < b.bottom) li.style.visibility = 'hidden'; });
      }
      box.draw();
      orbs[n].dots.forEach(function (d, k) {
        var pair = [box.rooms[k + 1].e, d.node];
        pair.forEach(function (from, q) { from.onpointerenter = function () { pair[1 - q].classList.add('is-hl'); }; from.onpointerleave = function () { pair[1 - q].classList.remove('is-hl'); }; });
      });
    }
    data.blocks.forEach(function (b) {
      var n = orbs[b.n] ? b.n : 0;
      [pic.els[b.n].a, rows[b.n]].forEach(function (e) {
        // the way from a plate to its boxes crosses other plates: they wait for the pointer to stay
        e.addEventListener('pointerenter', function (ev) { clearTimeout(aim); if (ev.pointerType === 'mouse' && wideTOC.matches) aim = setTimeout(function () { choose(n); }, 110); });
        e.addEventListener('pointerleave', function () { clearTimeout(aim); });
        e.addEventListener('focusin', function () { if (wideTOC.matches) choose(n); });
        e.addEventListener('click', function (ev) { if (n && now !== n && !(ev.pointerType === 'mouse' && wideTOC.matches)) { ev.preventDefault(); choose(n); } });
      });
    });
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(function sway(ms) { if (!pic.svg.isConnected) return; if (now) orbs[now].put(ms); requestAnimationFrame(sway); });
  });
})();
