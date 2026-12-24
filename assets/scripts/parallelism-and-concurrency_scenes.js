/*
 * cpu-sim.js - interactive CPU scheduling scenes for The First Nine, block 6.
 *
 * A small, simplified model of CFS bandwidth control:
 *   - N CPUs, a cgroup with an optional quota per 100 ms period or an optional cpuset;
 *   - OS threads that want CPU (CPU-bound threads or threads that serve requests);
 *   - fair choice of who runs (least runtime first) with a fixed time slice.
 * The model is for teaching. It is not a kernel simulator.
 *
 * Usage in Markdown:
 *   <div class="cpu-sim" data-scene="quota"></div>
 * Scenes: half, modes, ideal, quota, gomaxprocs, families, where, little.
 * Uses rough.js (window.rough) for the hand-drawn look when it is loaded,
 * and falls back to plain SVG otherwise.
 */
(function () {
  'use strict';

  // ------------------------------------------------------------------ i18n
  // Labels are short. The cells above a scene are basic terms and stay English on both pages.
  // Everything said as a phrase (modes, titles, lanes, the line under the scene, buttons) follows the page language.
  var I18N = {
    en: {
      conc: 'concurrency', par: 'parallelism', run: 'running', util: 'limit used', where: 'queue',
      q_none: 'none', q_runqueue: 'run queue', q_throttle: 'throttled', q_runtime: 'Go sched', q_pool: 'pool', q_app: 'in the app',
      play: 'play', pause: 'pause', restart: 'restart', ms: 'ms', time: 'time',
      throttled: 'throttled', lane_kernel: 'waiting in kernel', lane_runtime: 'Go scheduler queue', lane_pool: 'pool queue', lane_app: 'waiting in the app',
      no_quota: 'no limit', thread: 'thread', os_thread: 'color = OS thread',
      jobs_done: 'jobs done', slowest: 'slowest', th1: 'thread 1:', ran: 'ran', waited: 'waited',
      ops_done: 'ops done', last_op: 'last op took', op_done: 'op done', tput: 'throughput', op_lat: 'avg latency', ops_unit: 'ops/s',
      m_none: 'no limits', m_cpuset: '2 cores', m_quota: 'limits: 2',
      burst: '+1 job', threads: 'threads', quota: 'limits', gomaxprocs: 'GOMAXPROCS', cpus: 'CPUs',
      m_cores: 'real cores', m_limits: 'limits',
      ev_none: 'No queue.',
      ev_runqueue: 'More threads than cores: run queue.',
      ev_throttle: 'Limit used up at {x} ms. Throttled until {y} ms.',
      ev_runtime: 'Goroutines wait in the Go scheduler. The kernel sees no queue.',
      kernel_empty: 'empty: the kernel sees no queue',
      ev_pool: 'Pool busy: jobs wait in the pool.',
      ev_app: 'Jobs wait in the app. The kernel sees no queue.',
      w_200: '200 threads', w_8: '8 threads', w_2: '2 threads',
      ev_arrive: '{n} jobs at once.',
      ev_alldone: 'All done at {t} ms.',
      ev_faster: 'All done at {t} ms, {saved} ms faster than with 2 threads.',
      ev_start: '\u00a0',
      left_title: '1:1 · Jetty, 200 threads', left2_title: '1:1 · Jetty, 2 threads', right_title: 'M:N · Go, GOMAXPROCS=2',
      first_done: 'first', lane_done: 'jobs done',
      lim: 'limited by', lim_none: 'nothing', lim_cores: '{n} cores', lim_quota: 'limits: {q}', lim_rt: 'GOMAXPROCS={g}', lim_both: 'GOMAXPROCS = limits',
      l_little: '{c} threads = {r} ops/s × {w} s',
      k_run: 'runs on CPU', k_thr: 'throttled', k_rq: 'waits for a core',
      t_limits: 'limits: {c} CPU · {k} free cores', t_core: '1 real core, no limits: the threads take turns on it', t_cores: '{c} real cores, no limits',
      reduced: 'Reduced motion: final state shown.'
    }
  };
  I18N.ru = {
    play: 'пуск', pause: 'пауза', restart: 'заново', ms: 'мс', time: 'время',
    throttled: 'троттлинг', lane_kernel: 'ждут в kernel', lane_runtime: 'очередь планировщика Go', lane_pool: 'очередь пула', lane_app: 'ждут в приложении',
    thread: 'поток', os_thread: 'цвет = поток',
    jobs_done: 'готово задач', slowest: 'самая долгая', th1: 'поток 1:', ran: 'работал', waited: 'ждал',
    ops_done: 'операций', last_op: 'последняя шла', op_done: 'готово',
    m_none: 'без лимитов', m_cpuset: '2 ядра',
    burst: '+1 задача', threads: 'потоки', quota: 'лимит', cpus: 'CPU',
    m_cores: 'реальные ядра', m_limits: 'лимиты',
    ev_none: 'Очереди нет.',
    ev_runqueue: 'Потоков больше, чем ядер: ждут в runqueue.',
    ev_throttle: 'Лимит кончился на {x} мс. Троттлинг до {y} мс.',
    ev_runtime: 'Горутины ждут в планировщике Go. Kernel очереди не видит.',
    kernel_empty: 'пусто: kernel очереди не видит',
    ev_pool: 'Пул занят: задачи ждут в пуле.',
    ev_app: 'Задачи ждут в приложении. Kernel очереди не видит.',
    w_200: '200 потоков', w_8: '8 потоков', w_2: '2 потока',
    ev_arrive: '{n} задач разом.',
    ev_alldone: 'Всё готово к {t} мс.',
    ev_faster: 'Всё готово за {t} мс. На {saved} мс быстрее, чем с двумя потоками.',
    left_title: '1:1 · Jetty, 200 потоков', left2_title: '1:1 · Jetty, 2 потока',
    first_done: 'первая', lane_done: 'готово задач',
    l_little: 'конкурентность {c} = {r} операций/с × {w} с',
    k_run: 'работает на CPU', k_thr: 'троттлинг', k_rq: 'ждёт ядро',
    t_limits: 'limits: {c} CPU · свободных ядер: {k}', t_core: '1 реальное ядро, без лимитов: потоки работают по очереди', t_cores: 'реальных ядер: {c}, без лимитов',
    reduced: 'Анимация выключена: показан последний кадр.'
  };
  // what RU does not override stays as in EN (GOMAXPROCS, limits: 2, the Go title)
  Object.keys(I18N.en).forEach(function (k) { if (!(k in I18N.ru)) I18N.ru[k] = I18N.en[k]; });
  function fmt(s, o) { return s.replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); }

  var PALETTE = ['#3fbf83', '#4a90e2', '#e0973a', '#9b6fe0', '#e05f8f', '#2fb3b3', '#8bb83a', '#d9743a', '#5c6bc0', '#c2a03a'];
  var RED = '#e5484d';
  var AMBER = '#e0973a';
  // On a light page the colored words get a darker shade of the same color, about 4.5:1 on the page, so they read like
  // the rest of the text. Lines and fills keep the bright color. On a dark page nothing changes.
  var INK = { '#e05f8f': '#a7476b', '#8bb83a': '#567223', '#d9743a': '#a0552a', '#5c6bc0': '#5563b2', '#c2a03a': '#7c6625', '#e5484d': '#bb3b3f', '#4a90e2': '#366aa7', '#3fbf83': '#277651', '#e0973a': '#8d5f24', '#9b6fe0': '#7a57b0', '#2fb3b3': '#1e7474' };
  function lightPage() {
    // the theme attribute first: right after a switch the background may still be in its transition
    var sc = document.body.getAttribute('data-md-color-scheme');
    if (sc) return sc !== 'slate';
    var m = (getComputedStyle(document.body).backgroundColor || '').match(/\d+(\.\d+)?/g);
    return !m || (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255 > 0.5;
  }
  function ink(c) { return c && INK[String(c).toLowerCase()] && lightPage() ? INK[String(c).toLowerCase()] : c; }

  // ------------------------------------------------------------------ rng
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function poisson(rate, from, to, seed) {
    var r = mulberry32(seed), out = [], t = from;
    for (;;) {
      t += -Math.log(1 - r()) / rate * 1000;
      if (t >= to) return out;
      out.push(Math.round(t * 2) / 2);
    }
  }

  // ------------------------------------------------------------------ model
  /*
   * cfg = {
   *   cpus, duration, dt, period, quota (CPUs or null), cpuset (cores or null),
   *   slice (ms), migrateEvery (ms or 0), seed,
   *   workload: { type: 'threads', threads: [{from, to}] }
   *          | { type: 'requests', osThreads, arrivals: [ms], work: ms, queue: 'runtime'|'pool' }
   *          | { type: 'requests', osThreads, closed: n, work: ms, queue: 'runtime' }
   *            (n goroutines, each starts its next op of `work` ms as soon as the last one is done)
   *          | { type: 'loop', n, work: ms }  (n threads, each runs CPU-only ops of `work` ms back to back)
   * }
   */
  function simulate(cfg) {
    var dt = cfg.dt || 0.5;
    var steps = Math.round(cfg.duration / dt);
    var period = cfg.period || 100;
    var avail = cfg.cpuset ? Math.min(cfg.cpuset, cfg.cpus) : cfg.cpus;
    var budget = cfg.quota != null ? cfg.quota * period : Infinity;
    // parallelism is the expected value, not a live one: the CPUs this group has.
    // Real cores if they are limited, else the CPU limit (quota), else all cores. It does not change while the scene plays.
    var par = cfg.quota != null ? Math.min(avail, cfg.quota) : avail;
    var slice = cfg.slice || 4;
    var rnd = mulberry32(cfg.seed || 7);
    var wl = cfg.workload;
    var threads = [], reqs = [], queue = [], nextArr = 0, i, j;
    var arrivals = [];
    if (wl.type === 'requests') {
      if (wl.closed) for (i = 0; i < wl.closed; i++) arrivals.push(0);
      else arrivals = wl.arrivals.slice().sort(function (a, b) { return a - b; });
    }
    var nThreads = wl.type === 'threads' ? wl.threads.length : (wl.type === 'loop' ? wl.n : wl.osThreads);
    for (i = 0; i < nThreads; i++) {
      threads.push({ id: i, runtime: 0, cpu: -1, lastCpu: -1, slice: 0, req: null, opStart: 0, opDone: 0,
        from: wl.type === 'threads' ? wl.threads[i].from : 0,
        to: wl.type === 'threads' ? wl.threads[i].to : 0 });
    }
    var frames = [], events = [], lat = [];
    var used = 0, throttledNow = false, periodFlag = false;
    var c = { nr_periods: 0, nr_throttled: 0, throttled_ms: 0, usage_ms: 0, rq_wait_ms: 0, thr_wall_ms: 0, r0: 0, w0: 0 };
    var lastWhere = null, runs = [];

    function wants(th, t) {
      if (wl.type === 'threads') return t >= th.from && t < th.to;
      if (wl.type === 'loop') return true;
      return th.req !== null;
    }
    function assign(th, t) {
      if (th.req === null && queue.length) { th.req = queue.shift(); th.req.start = t; }
    }

    for (var s = 0; s < steps; s++) {
      var t = s * dt;
      if (Math.abs(t % period) < 1e-9) { used = 0; throttledNow = false; periodFlag = false; c.nr_periods++; }
      var usedAtStart = used, doneAtStart = lat.length;

      // arrivals
      var arrivedNow = 0;
      while (nextArr < arrivals.length && arrivals[nextArr] <= t + 1e-9) {
        var rq = { arr: arrivals[nextArr], need: wl.work, done: 0, fin: null, start: null };
        reqs.push(rq); queue.push(rq); nextArr++; arrivedNow++;
      }
      if (arrivedNow >= 5 && !wl.closed) events.push({ t: t, key: 'ev_arrive', o: { n: arrivedNow } });
      if (wl.type === 'requests') for (i = 0; i < threads.length; i++) assign(threads[i], t);

      var runnable = threads.filter(function (th) { return wants(th, t); });
      var running = [];
      if (runnable.length && used >= budget - 1e-9) {
        if (!throttledNow) {
          throttledNow = true;
          if (!periodFlag) { c.nr_throttled++; periodFlag = true; }
          var pstart = Math.floor(t / period + 1e-9) * period;
          events.push({ t: t, key: 'ev_throttle', o: { x: fmtNum(t), y: fmtNum(pstart + period) } });
        }
        c.throttled_ms += Math.min(runnable.length, cfg.cpus) * dt;
        c.thr_wall_ms += dt;
        runnable.forEach(function (th) { th.slice = 0; th.cpu = -1; });
      } else {
        var slots = avail;
        if (budget !== Infinity) slots = Math.min(slots, Math.ceil((budget - used) / dt - 1e-9));
        // keep threads that still have slice left
        var keep = runnable.filter(function (th) { return th.slice > 1e-9 && th.cpu >= 0; });
        keep.sort(function (a, b) { return a.runtime - b.runtime || a.id - b.id; });
        running = keep.slice(0, slots);
        var rest = runnable.filter(function (th) { return running.indexOf(th) < 0; });
        rest.sort(function (a, b) { return a.runtime - b.runtime || a.id - b.id; });
        for (i = 0; i < rest.length && running.length < slots; i++) { rest[i].slice = slice; running.push(rest[i]); }
        runnable.forEach(function (th) { if (running.indexOf(th) < 0) { th.slice = 0; th.cpu = -1; } });
        // cpu placement (routing): the core the thread ran on before, if it is free, else any free core
        var allowed = []; for (i = 0; i < avail; i++) allowed.push(i);
        if (!cfg.cpuset) { allowed = []; for (i = 0; i < cfg.cpus; i++) allowed.push(i); }
        var taken = {};
        running.forEach(function (th) { if (th.cpu >= 0 && !taken[th.cpu]) taken[th.cpu] = true; else th.cpu = -1; });
        running.forEach(function (th) {
          if (th.cpu >= 0) return;
          var k = th.lastCpu;
          if (k < 0 || taken[k] || allowed.indexOf(k) < 0) {
            var free = allowed.filter(function (q) { return !taken[q]; });
            k = free[Math.floor(rnd() * free.length)];
          }
          th.cpu = k; th.lastCpu = k; taken[k] = true;
        });
        // core moves: now and then one running thread lands on another free core.
        // In the kernel this is routing: a thread sleeps for a moment and gets a new core when it wakes up.
        if (cfg.migrateEvery && t > 0 && Math.abs(t % cfg.migrateEvery) < 1e-9 && running.length) {
          var free2 = allowed.filter(function (q) { return !taken[q]; });
          if (free2.length) {
            var mv = running[Math.floor(rnd() * running.length)], to = free2[Math.floor(rnd() * free2.length)];
            delete taken[mv.cpu]; mv.cpu = to; mv.lastCpu = to; taken[to] = true;
          }
        }
        c.rq_wait_ms += (runnable.length - running.length) * dt;
      }

      // run
      running.forEach(function (th) {
        th.runtime += dt; th.slice -= dt; used += dt; c.usage_ms += dt;
        if (wl.type === 'loop') {
          th.opDone += dt;
          if (th.opDone >= wl.work - 1e-9) {
            lat.push({ fin: t + dt, v: t + dt - th.opStart, id: th.id });
            th.opStart = t + dt; th.opDone = 0;
          }
        }
        if (th.req) {
          th.req.done += dt;
          if (th.req.done >= th.req.need - 1e-9) {
            th.req.fin = t + dt; lat.push({ fin: t + dt, v: t + dt - th.req.arr });
            th.req = null; th.slice = 0;
            if (wl.closed) { var nx = { arr: t + dt, need: wl.work, done: 0, fin: null, start: null }; reqs.push(nx); queue.push(nx); }
          }
        }
      });

      if (threads.length && wants(threads[0], t)) { c.w0 += dt; if (running.indexOf(threads[0]) >= 0) c.r0 += dt; }
      // concurrency as the kernel sees it: OS threads that want CPU right now.
      // Work that waits inside the runtime is not here, it is in rq (the runtime queue).
      var where = 'none';
      if (throttledNow && runnable.length) where = 'throttle';
      else if (runnable.length > running.length) where = 'runqueue';
      else if (queue.length) where = wl.queue || 'runtime';
      if (where !== lastWhere) runs.push({ t: t, where: where });
      lastWhere = where;

      frames.push({
        t: t,
        run: running.map(function (th) { return [th.id, th.cpu]; }),
        conc: runnable.length,
        nrun: running.length,
        util: budget === Infinity ? null : Math.min(1, (cfg.stopWhenDone ? usedAtStart : used) / budget),
        where: where,
        kq: runnable.length - running.length,
        rq: queue.length,
        c: { nr_periods: c.nr_periods, nr_throttled: c.nr_throttled, throttled_ms: c.throttled_ms, usage_ms: c.usage_ms, rq_wait_ms: c.rq_wait_ms,
          thr_wall_ms: c.thr_wall_ms, r0: c.r0, w0: c.w0 },
        nlat: cfg.stopWhenDone ? doneAtStart : lat.length
      });
      if (cfg.stopWhenDone && lat.length === arrivals.length) {
        // The last response can land exactly on the right edge, after the last CPU slice.
        frames.push({ t: t + dt, run: [], conc: 0, nrun: 0, util: used / budget,
          where: 'none', kq: 0, rq: 0, c: c, nlat: lat.length });
        break;
      }
    }
    // captions: keep only states that last at least 3 ms, so the text does not flicker
    var lastKey = null;
    runs.forEach(function (r, idx) {
      var end = idx + 1 < runs.length ? runs[idx + 1].t : cfg.duration;
      if (r.where === 'throttle') { lastKey = null; return; }
      if (end - r.t < 3 && idx > 0) return;
      var key = 'ev_' + r.where;
      if (key !== lastKey) events.push({ t: r.t, key: key, o: {} });
      lastKey = key;
    });
    if (wl.type === 'requests' && !wl.closed && reqs.length && reqs.every(function (r) { return r.fin !== null; })) {
      var last = Math.max.apply(null, reqs.map(function (r) { return r.fin; }));
      events.push({ t: last, key: 'ev_alldone', o: { t: fmtNum(last) } });
    }
    events.sort(function (a, b) { return a.t - b.t; });
    return { cfg: cfg, dt: dt, par: par, frames: frames, events: events, lat: lat, total: reqs.length,
      finish: cfg.stopWhenDone && last != null ? last : cfg.duration };
  }
  function fmtNum(x) { return (Math.round(x * 10) / 10).toString(); }

  function segments(res) {
    var segs = [], open = {}, cpus = res.cfg.cpus, dt = res.dt;
    res.frames.forEach(function (f, idx) {
      var now = {};
      f.run.forEach(function (p) { now[p[1]] = p[0]; });
      for (var k = 0; k < cpus; k++) {
        var cur = open[k];
        if (cur && (now[k] === undefined || now[k] !== cur.id)) { segs.push(cur); delete open[k]; cur = null; }
        if (!open[k] && now[k] !== undefined) open[k] = { cpu: k, id: now[k], t0: f.t, t1: f.t + dt };
        else if (open[k]) open[k].t1 = f.t + dt;
      }
    });
    Object.keys(open).forEach(function (k) { segs.push(open[k]); });
    var thr = [], cur = null;
    res.frames.forEach(function (f) {
      if (f.where === 'throttle') { if (!cur) cur = { t0: f.t, t1: f.t + dt }; else cur.t1 = f.t + dt; }
      else if (cur) { thr.push(cur); cur = null; }
    });
    if (cur) thr.push(cur);
    return { segs: segs, thr: thr };
  }

  // ------------------------------------------------------------------ drawing
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function Pen(svg) {
    this.svg = svg;
    this.rc = window.rough ? window.rough.svg(svg) : null;
  }
  Pen.prototype.rect = function (g, x, y, w, h, o) {
    o = o || {};
    if (this.rc) {
      g.appendChild(this.rc.rectangle(x, y, w, h, {
        seed: o.seed || 1, roughness: o.roughness != null ? o.roughness : 0.8, bowing: 0.6,
        stroke: o.stroke || 'none', strokeWidth: o.sw || 1,
        fill: o.fill, fillStyle: o.fillStyle || 'hachure', hachureGap: o.gap || 4, fillWeight: o.fw || 1.2
      }));
    } else {
      el('rect', { x: x, y: y, width: Math.max(0, w), height: h, fill: o.fill || 'none',
        'fill-opacity': o.fillStyle === 'solid' ? 1 : 0.55, stroke: o.stroke || 'none' }, g);
    }
  };
  Pen.prototype.line = function (g, x1, y1, x2, y2, o) {
    o = o || {};
    if (this.rc && !o.plain) {
      g.appendChild(this.rc.line(x1, y1, x2, y2, { seed: o.seed || 2, roughness: 0.6, stroke: o.stroke, strokeWidth: o.sw || 1, strokeLineDash: o.dash }));
    } else {
      el('line', { x1: x1, y1: y1, x2: x2, y2: y2, stroke: o.stroke, 'stroke-width': o.sw || 1, 'stroke-dasharray': o.dash ? o.dash.join(' ') : '' }, g);
    }
  };
  Pen.prototype.ellipse = function (g, cx, cy, w, h, o) {
    if (this.rc) g.appendChild(this.rc.ellipse(cx, cy, w, h, { stroke: o.stroke, strokeWidth: 1.2, roughness: 0.8, seed: o.seed || 4 }));
    else el('ellipse', { cx: cx, cy: cy, rx: w / 2, ry: h / 2, fill: 'none', stroke: o.stroke }, g);
  };
  Pen.prototype.poly = function (g, pts, o) {
    if (pts.length < 3) return;
    if (this.rc) {
      g.appendChild(this.rc.polygon(pts, { seed: o.seed || 3, roughness: 0.4, stroke: 'none', fill: o.fill, fillStyle: 'hachure', hachureGap: 3.5 }));
    } else {
      el('polygon', { points: pts.map(function (p) { return p.join(','); }).join(' '), fill: o.fill, 'fill-opacity': 0.5, stroke: 'none' }, g);
    }
    // the top edge is a plain line, so a flat lane does not wobble
    el('polyline', { points: pts.slice(1, -1).map(function (p) { return p.join(','); }).join(' '), fill: 'none', stroke: o.stroke, 'stroke-width': 1.2 }, g);
  };
  // on a phone (a narrow viewBox) every word on a scene is at least 12 px: the viewBox follows the real width there,
  // so 12 units are 12 px, and sizes under 12 go up to 12
  function text(g, x, y, s, o) {
    o = o || {};
    var svg = g && (g.ownerSVGElement || (g.tagName === 'svg' ? g : null)), vb = svg && svg.viewBox && svg.viewBox.baseVal ? svg.viewBox.baseVal.width : 960;
    var size = o.size || 12;
    if (vb && vb < 600) size = Math.max(12, size);
    var t = el('text', { x: x, y: y, 'font-size': size, fill: ink(o.fill), 'text-anchor': o.anchor || 'start',
      'font-family': 'var(--md-code-font-family, monospace)', 'dominant-baseline': 'middle' }, g);
    t.textContent = s;
    return t;
  }
  function themeColors() {
    var cs = getComputedStyle(document.querySelector('.md-typeset') || document.body);
    var fg = cs.getPropertyValue('--md-default-fg-color').trim() || '#1d242c';
    var muted = cs.getPropertyValue('--md-default-fg-color--light').trim() || '#6b7684';
    return { fg: fg, muted: muted };
  }

  // ------------------------------------------------------------------ chart
  var uid = 0;
  function Chart(host, res, L, opts) {
    this.host = host; this.res = res; this.L = L; this.opts = opts || {};
    this.id = 'cs' + (++uid);
    this.build();
  }
  Chart.prototype.build = function () {
    var res = this.res, cfg = res.cfg, L = this.L, col = themeColors();
    // viewBox follows the real width, so text keeps a readable size on phones and on desktop
    var VB = Math.round(Math.max(300, Math.min(960, this.host.clientWidth || 960)));
    this.VB = VB;
    var loop = cfg.workload.type === 'loop';
    // on a phone the cpu rows are a bit lower, so the chart and its caption fit on one screen
    var narrow = VB < 600;
    var x0 = 82, x1 = VB - 10, W = x1 - x0, rowH = cfg.cpus > 8 ? 14 : (narrow ? 16 : 20), gap = cfg.cpus > 8 ? 4 : (narrow ? 4 : 5);
    var top = loop ? 52 : 30, rowsH = cfg.cpus * (rowH + gap);
    var hasRt = cfg.workload.type === 'requests';
    var laneH = 34, laneY1 = top + rowsH + 44, laneY2 = laneY1 + laneH + 28, showDone = !!cfg.showDone;
    var laneY3 = (hasRt ? laneY2 : laneY1) + laneH + 28;
    var H = (showDone ? laneY3 + laneH : (hasRt ? laneY2 + laneH : laneY1 + laneH)) + 10;
    this.geo = { x0: x0, x1: x1, W: W, top: top, rowH: rowH, gap: gap, H: H };
    var sx = function (t) { return x0 + t / cfg.duration * W; };
    this.sx = sx;

    this.host.innerHTML = '';
    var svg = el('svg', { viewBox: '0 0 ' + VB + ' ' + H, role: 'img', 'aria-label': this.opts.label || '' });
    svg.classList.add('cpu-sim__svg');
    this.host.appendChild(svg);
    var pen = new Pen(svg);
    var defs = el('defs', {}, svg);
    var clip = el('clipPath', { id: this.id + 'c' }, defs);
    this.clipRect = el('rect', { x: 0, y: 0, width: x0, height: H }, clip);

    var axis = el('g', {}, svg);
    // top band: throttling; the Little's law scene adds a band with finished ops
    text(axis, 4, 15, L.throttled, { fill: RED, size: 12 });
    if (loop) text(axis, 4, 37, L.op_done, { fill: col.muted, size: 12 });
    // cpu rows
    for (var k = 0; k < cfg.cpus; k++) {
      var y = top + k * (rowH + gap);
      text(axis, 4, y + rowH / 2, 'cpu ' + k, { fill: col.muted, size: 12 });
      var off = cfg.cpuset && k >= cfg.cpuset;
      pen.rect(axis, x0, y, W, rowH, { stroke: col.muted, sw: 0.6, fill: off ? col.muted : 'none', fillStyle: 'cross-hatch', gap: 7, fw: 0.4, seed: 10 + k, roughness: 0.4 });
    }
    // period lines
    // on a narrow chart only every second time label is written, so the labels do not overlap
    var step = cfg.tick || cfg.period, every = W / (cfg.duration / step) < 56 ? 2 : 1;
    for (var p = 0, n = 0; p <= cfg.duration; p += step, n++) {
      pen.line(axis, sx(p), 6, sx(p), top + rowsH, { stroke: col.muted, dash: [4, 4], seed: 50 + p, plain: true });
      // the last label is right-aligned, so the label just before it is skipped when the two would touch
      var lbw = function (v) { return (String(v).length + 3) * 7.2; };
      var hitsLast = p < cfg.duration && sx(p) + lbw(p) / 2 > x1 - lbw(cfg.duration) - 4;
      if ((n % every === 0 && !hitsLast) || p === cfg.duration) text(axis, sx(p), top + rowsH + 10, p + ' ' + L.ms, { fill: col.muted, size: 12, anchor: p === 0 ? 'start' : (p === cfg.duration ? 'end' : 'middle') });
    }
    // lanes
    var lanes = [{ y: laneY1, key: 'kq', label: L.lane_kernel, color: RED }];
    if (hasRt) lanes.push({ y: laneY2, key: 'rq', label: cfg.workload.queue === 'pool' ? L.lane_pool : (cfg.workload.queue === 'app' ? L.lane_app : L.lane_runtime), color: AMBER });
    // finished jobs grow from 0 to all of them: it shows when the results come out
    if (showDone) lanes.push({ y: laneY3, key: 'nlat', label: L.lane_done, color: PALETTE[0], max: res.total });
    var maxQ = 1;
    res.frames.forEach(function (f) { maxQ = Math.max(maxQ, f.kq, hasRt ? f.rq : 0); });
    this.maxQ = maxQ;
    // each lane title carries its value under the playhead: a flat band of 6 out of 10 is hard to read by height alone
    this.lanes = lanes;
    lanes.forEach(function (ln, li) {
      ln.title = text(axis, x0, ln.y - 10, ln.label, { fill: ln.color, size: 12 });
      pen.line(axis, x0, ln.y + laneH, x1, ln.y + laneH, { stroke: col.muted, sw: 0.6, plain: true });
      text(axis, x0 - 6, ln.y + 2, String(ln.max || maxQ), { fill: col.muted, size: 11, anchor: 'end' });
      text(axis, x0 - 6, ln.y + laneH, '0', { fill: col.muted, size: 11, anchor: 'end' });
    });
    // a runtime queue with an empty kernel lane is the whole point: say it on the chart
    if (hasRt && res.frames.every(function (f) { return f.kq === 0; }) && res.frames.some(function (f) { return f.rq > 0; })) {
      text(axis, x0 + W / 2, laneY1 + laneH / 2, L.kernel_empty, { fill: col.muted, size: 12, anchor: 'middle' });
    }

    // data (clipped)
    var data = el('g', { 'clip-path': 'url(#' + this.id + 'c)' }, svg);
    var sg = segments(res);
    sg.thr.forEach(function (r, i) {
      pen.rect(data, sx(r.t0), 6, sx(r.t1) - sx(r.t0), 16, { fill: RED, fillStyle: 'cross-hatch', gap: 4, seed: 100 + i, stroke: RED, sw: 0.8 });
      pen.rect(data, sx(r.t0), top, sx(r.t1) - sx(r.t0), rowsH - gap, { fill: RED, fillStyle: 'hachure', gap: 9, fw: 0.5, seed: 200 + i });
    });
    sg.segs.forEach(function (s, i) {
      var y = top + s.cpu * (rowH + gap) + 2, w = Math.max(1.2, sx(s.t1) - sx(s.t0)), color = PALETTE[s.id % PALETTE.length];
      // thin slices are plain rects: a sketchy outline on a 2 px slice is just noise
      if (w < 6) el('rect', { x: sx(s.t0), y: y, width: w, height: rowH - 4, fill: color }, data);
      else pen.rect(data, sx(s.t0), y, w, rowH - 4, { fill: color, fillStyle: 'solid', stroke: color, seed: 300 + i, roughness: 0.6 });
    });
    // finished ops: ops that finish together are one dot with their count.
    // On parallel cores they finish at the same moment, on one shared core one after another, a slice apart.
    // Both are one batch, so both get one dot, and 10 ops look the same however the CPU was shared.
    if (loop) {
      var batches = [], near = (cfg.slice || 4) + res.dt;
      res.lat.forEach(function (x) {
        var b = batches[batches.length - 1];
        if (b && x.fin - b.last <= near && x.fin - b.first < cfg.workload.work) {
          b.last = x.fin; b.n++; if (b.id !== x.id) b.id = -1;
        } else batches.push({ first: x.fin, last: x.fin, n: 1, id: x.id });
      });
      // a batch at the very end of the chart stays whole instead of half cut off; when that pushes it onto
      // the batch before it, that one steps left too, so two dots never cover each other
      var rad = function (b) { return b.n === 1 ? 3.5 : 9.5; }, xs = batches.map(function (b) { return sx(b.last); });
      for (var bi = xs.length - 1; bi >= 0; bi--) {
        xs[bi] = Math.min(xs[bi], x1 - rad(batches[bi]));
        if (bi < xs.length - 1) xs[bi] = Math.min(xs[bi], xs[bi + 1] - rad(batches[bi]) - rad(batches[bi + 1]) - 6);
      }
      batches.forEach(function (b, bi) {
        var cx = xs[bi], fill = b.id < 0 ? '#59636e' : PALETTE[b.id % PALETTE.length];
        if (b.n === 1) { el('circle', { cx: cx, cy: 37, r: 3.5, fill: fill, stroke: col.fg, 'stroke-width': 0.5 }, data); return; }
        // the count is 12 px on a phone too (the scene is scaled to about 0.9 there)
        el('circle', { cx: cx, cy: 37, r: 9.5, fill: fill, stroke: col.fg, 'stroke-width': 0.5 }, data);
        text(data, cx, 37.5, String(b.n), { fill: '#fff', size: 13.5, anchor: 'middle' });
      });
    }
    var self = this;
    lanes.forEach(function (ln, li) {
      var pts = [[x0, ln.y + laneH]], step = Math.max(1, Math.round(1 / res.dt));
      for (var fi = 0; fi < res.frames.length; fi += step) {
        var f = res.frames[fi];
        pts.push([sx(f.t), ln.y + laneH - f[ln.key] / (ln.max || maxQ) * laneH]);
      }
      pts.push([sx(res.finish), ln.y + laneH - res.frames[res.frames.length - 1][ln.key] / (ln.max || maxQ) * laneH]);
      pts.push([sx(res.finish), ln.y + laneH]);
      pen.poly(data, pts, { fill: ln.color, stroke: ln.color, seed: 900 + li });
    });

    this.head = el('line', { x1: x0, y1: 4, x2: x0, y2: H - 6, stroke: col.fg, 'stroke-width': 1.4 }, svg);
    if (cfg.stopWhenDone) {
      var end = sx(res.finish), green = PALETTE[0];
      var mark = this.finishMark = el('g', { visibility: 'hidden' }, svg);
      el('circle', { cx: end, cy: laneY3, r: 4, fill: green, stroke: col.fg }, mark);
      text(mark, end + (res.saved ? 7 : -7), laneY3 - 10, fmtNum(res.finish) + ' ' + L.ms,
        { anchor: res.saved ? 'start' : 'end', fill: col.fg, size: 13 });
      if (res.saved) {
        var right = sx(res.finish + res.saved), bracketY = laneY3 + 23;
        el('path', { d: 'M' + end + ' ' + (bracketY - 6) + 'v6H' + right + 'v-6',
          fill: 'none', stroke: ink(green), 'stroke-width': 1.5 }, mark);
        text(mark, (end + right) / 2, bracketY - 11, '−' + fmtNum(res.saved) + ' ' + L.ms,
          { anchor: 'middle', fill: green, size: 14 });
      }
    }
  };
  Chart.prototype.seek = function (t) {
    var x = this.sx(t);
    this.clipRect.setAttribute('width', x);
    this.head.setAttribute('x1', x); this.head.setAttribute('x2', x);
    if (this.finishMark) this.finishMark.setAttribute('visibility', t >= this.res.finish ? 'visible' : 'hidden');
    if (!this.lanes) return;
    // Keep the pre-turnover value for loops, but count the final response of a finite burst.
    var f = frameAt(this.res, this.res.cfg.stopWhenDone ? t : Math.min(t, this.res.cfg.duration * 0.97));
    if (f) this.lanes.forEach(function (ln) { ln.title.textContent = ln.label + ': ' + f[ln.key]; });
  };

  // ------------------------------------------------------------------ thread chart
  // The Little's law scene: one row per thread instead of one row per core, over one op (1000 ms).
  // Green: the thread runs. Red hatch: throttled by the quota. Grey hatch: waits for a free core. Dot: its op is done.
  // With a quota all rows run together and wait together; on one core they run one after another, like stairs.
  function threadSegments(res, n) {
    var out = [], open = [];
    res.frames.forEach(function (f) {
      var on = {};
      f.run.forEach(function (p) { on[p[0]] = true; });
      for (var id = 0; id < n; id++) {
        var kind = on[id] ? 'run' : (f.where === 'throttle' ? 'thr' : 'rq'), cur = open[id];
        if (cur && cur.kind === kind) { cur.t1 = f.t + res.dt; continue; }
        if (cur) out.push(cur);
        open[id] = { id: id, kind: kind, t0: f.t, t1: f.t + res.dt };
      }
    });
    open.forEach(function (c) { if (c) out.push(c); });
    return out;
  }
  function ThreadChart(host, res, L, opts) {
    this.host = host; this.res = res; this.L = L; this.opts = opts || {};
    this.id = 'ct' + (++uid);
    this.build();
  }
  ThreadChart.prototype.build = function () {
    var res = this.res, cfg = res.cfg, L = this.L, col = themeColors();
    var VB = Math.round(Math.max(300, Math.min(960, this.host.clientWidth || 960)));
    var n = cfg.workload.n, x0 = 72, x1 = VB - 10, W = x1 - x0, rowH = 16, gap = 5, top = 24;
    var rowsH = n * (rowH + gap) - gap, H = top + rowsH + 26;
    var sx = function (t) { return x0 + t / cfg.duration * W; };
    this.sx = sx;
    this.host.innerHTML = '';
    var svg = el('svg', { viewBox: '0 0 ' + VB + ' ' + H, role: 'img', 'aria-label': this.opts.label || '' });
    svg.classList.add('cpu-sim__svg');
    this.host.appendChild(svg);
    var pen = new Pen(svg);
    var clip = el('clipPath', { id: this.id + 'c' }, el('defs', {}, svg));
    this.clipRect = el('rect', { x: 0, y: 0, width: x0, height: H }, clip);

    var axis = el('g', {}, svg);
    // rows are threads, not cores: each row says so, unlike the core rows of the other scenes
    // which case plays now, so the story reads without the controls
    var title = cfg.cpuset ? (cfg.cpuset === 1 ? L.t_core : fmt(L.t_cores, { c: cfg.cpuset })) : fmt(L.t_limits, { c: cfg.quota, k: cfg.cpus });
    text(axis, x1, 10, title, { fill: col.fg, size: 12, anchor: 'end' });
    for (var k = 0; k < n; k++) {
      var y = top + k * (rowH + gap);
      text(axis, x0 - 8, y + rowH / 2, L.thread + ' ' + (k + 1), { fill: col.muted, size: 12, anchor: 'end' });
      el('rect', { x: x0, y: y, width: W, height: rowH, fill: 'none', stroke: col.muted, 'stroke-width': 0.5, 'stroke-opacity': 0.7 }, axis);
    }
    // a dashed line every period, a time label every 500 ms
    for (var p = 0; p <= cfg.duration; p += cfg.period) {
      pen.line(axis, sx(p), top - 4, sx(p), top + rowsH + 4, { stroke: col.muted, dash: [3, 4], sw: 0.7, plain: true });
      if (p % 500 === 0) text(axis, sx(p), top + rowsH + 16, p + ' ' + L.ms, { fill: col.muted, size: 12, anchor: p === 0 ? 'start' : (p === cfg.duration ? 'end' : 'middle') });
    }

    var data = el('g', { 'clip-path': 'url(#' + this.id + 'c)' }, svg);
    threadSegments(res, n).forEach(function (s, i) {
      var y = top + s.id * (rowH + gap), x = sx(s.t0), w = sx(s.t1) - x;
      if (s.kind === 'run') el('rect', { x: x, y: y + 1, width: Math.max(1.5, w), height: rowH - 2, fill: PALETTE[0] }, data);
      else pen.rect(data, x, y + 2, w, rowH - 4, { fill: s.kind === 'thr' ? RED : col.muted, fillStyle: 'hachure', gap: 3.5, fw: 0.9, seed: 400 + i, roughness: 0.3 });
    });
    res.lat.forEach(function (x) {
      if (x.id >= n) return;
      var cx = Math.min(sx(x.fin), x1 - 4.5);
      el('circle', { cx: cx, cy: top + x.id * (rowH + gap) + rowH / 2, r: 4, fill: col.fg, stroke: PALETTE[0], 'stroke-width': 1.2 }, data);
    });
    this.head = el('line', { x1: x0, y1: top - 6, x2: x0, y2: top + rowsH + 6, stroke: col.fg, 'stroke-width': 1.4 }, svg);
  };
  ThreadChart.prototype.seek = Chart.prototype.seek;
  function threadLegend(L) {
    var d = document.createElement('div'); d.className = 'cpu-sim__legend';
    [['cpu-sim__key--run', L.k_run], ['cpu-sim__key--thr', L.k_thr], ['cpu-sim__key--rq', L.k_rq], ['cpu-sim__key--done', L.op_done]].forEach(function (k) {
      var s = document.createElement('span'), i = document.createElement('i');
      i.className = k[0]; s.appendChild(i); s.appendChild(document.createTextNode(k[1]));
      d.appendChild(s);
    });
    return d;
  }

  // ------------------------------------------------------------------ widget shell
  function hud(L, parent, keys) {
    var box = document.createElement('div'); box.className = 'cpu-sim__hud';
    var cells = {};
    (keys || ['conc', 'par', 'run', 'util', 'where']).forEach(function (k) {
      var d = document.createElement('div'); d.className = 'cpu-sim__cell cpu-sim__cell--' + k;
      d.innerHTML = '<span class="cpu-sim__label"></span><span class="cpu-sim__value">-</span>';
      d.firstChild.textContent = L[k];
      box.appendChild(d); cells[k] = d.lastChild;
    });
    parent.appendChild(box);
    return cells;
  }
  function frameAt(res, t) {
    var i = Math.min(res.frames.length - 1, Math.max(0, Math.floor(t / res.dt + 1e-9)));
    return res.frames[i];
  }
  function updHud(cells, res, t, L) {
    var f = frameAt(res, t);
    cells.conc.textContent = f.conc;
    cells.par.textContent = fmtNum(res.par);
    if (cells.run) cells.run.textContent = f.nrun;
    if (cells.util) cells.util.textContent = f.util == null ? L.no_quota : Math.round(f.util * 100) + '%';
    if (cells.where) {
      cells.where.textContent = L['q_' + f.where];
      cells.where.parentNode.setAttribute('data-where', f.where);
    }
    if (cells.lim) cells.lim.textContent = limiter(res.cfg, L);
    if (cells.tput) {
      var lw = littleNums(res);
      cells.tput.textContent = fmtNum(lw.tput) + ' ' + L.ops_unit;
      cells.op_lat.textContent = Math.round(lw.lat) + ' ' + L.ms;
    }
  }
  // what limits the work: cores, the quota, or the runtime with fewer threads than the quota
  function limiter(cfg, L) {
    var wl = cfg.workload, n = wl.type === 'threads' ? wl.threads.length : (wl.osThreads || wl.n);
    if (cfg.cpuset) return fmt(L.lim_cores, { n: cfg.cpuset });
    if (cfg.quota == null) return L.lim_none;
    if (n > cfg.quota) return fmt(L.lim_quota, { q: cfg.quota });
    if (wl.type === 'requests' && n < cfg.quota) return fmt(L.lim_rt, { g: n });
    return wl.type === 'requests' ? L.lim_both : L.lim_none;
  }
  // steady state of the closed loop: every thread runs ops of `work` ms CPU back to back
  function littleNums(res) {
    var cfg = res.cfg, wl = cfg.workload;
    var cap = cfg.quota != null ? cfg.quota : (cfg.cpuset || cfg.cpus), run = Math.min(wl.n, cap);
    return { tput: run * 1000 / wl.work, lat: wl.n * wl.work / run };
  }
  // Counter values are padded to a fixed width, so the line does not shift while the numbers grow.
  function pad(s, w) { s = String(s); while (s.length < w) s = ' ' + s; return s; }
  function counterParts(res, f, L) {
    var c = f.c, wl = res.cfg.workload, R = Math.round;
    if (wl.type === 'threads') return [[L.th1 + ' ' + L.ran, R(c.r0) + ' ' + L.ms], [L.waited, R(c.w0 - c.r0) + ' ' + L.ms]];
    if (res._lw == null) res._lw = String(R(res.lat.reduce(function (m, x) { return Math.max(m, x.v); }, 0))).length;
    if (wl.type === 'loop' || wl.closed) {
      var last = f.nlat ? res.lat[f.nlat - 1].v : null;
      return [[L.ops_done, String(f.nlat)], [L.last_op, last == null ? '-' : pad(R(last), res._lw) + ' ' + L.ms]];
    }
    if (!res._pm) { var m = 0; res._pm = res.lat.map(function (x) { m = Math.max(m, x.v); return m; }); }
    var slow = f.nlat ? res._pm[f.nlat - 1] : null, first = f.nlat ? res.lat[0].v : null;
    return [[L.jobs_done, pad(f.nlat, String(res.total).length) + '/' + res.total], [L.first_done, first == null ? '-' : pad(R(first), res._lw) + ' ' + L.ms],
      [L.slowest, slow == null ? '-' : pad(R(slow), res._lw) + ' ' + L.ms]];
  }
  function counters(res, t, L) {
    // all counters only grow, so the last frame has the widest values
    if (!res._cw) res._cw = counterParts(res, res.frames[res.frames.length - 1], L).map(function (p) { return p[1].length; });
    return counterParts(res, frameAt(res, t), L).map(function (p, i) { return p[0] + ' ' + pad(p[1], res._cw[i]); }).join(' · ');
  }
  function caption(res, t, L) {
    var ev = null;
    for (var i = 0; i < res.events.length; i++) { if (res.events[i].t <= t + 1e-9) ev = res.events[i]; else break; }
    if (res.cfg.workload.type === 'loop') {
      var lw = littleNums(res);
      // up to 3 decimals, so the law still adds up: 10 = 40 ops/s × 0.25 s
      return fmt(L.l_little, { c: res.cfg.workload.n, r: fmtNum(lw.tput), w: String(+(lw.lat / 1000).toFixed(3)) }).replace(/^1 threads/, '1 thread');
    }
    if (res.saved && t >= res.finish) return fmt(L.ev_faster, { t: fmtNum(res.finish), saved: fmtNum(res.saved) });
    return ev ? fmt(L[ev.key], ev.o) : L.ev_start;
  }
  function legend(res, L) {
    var d = document.createElement('div'); d.className = 'cpu-sim__legend';
    var wl = res.cfg.workload;
    if (wl.type === 'threads') {
      wl.threads.forEach(function (th, i) {
        var s = document.createElement('span');
        s.innerHTML = '<i style="background:' + PALETTE[i % PALETTE.length] + '"></i>';
        s.appendChild(document.createTextNode(L.thread + ' ' + (i + 1)));
        d.appendChild(s);
      });
    } else {
      d.textContent = L.os_thread;
    }
    return d;
  }

  // one run of a scene takes 6 seconds; a chapter of a longer story is shorter and holds its last frame
  var RUN = 6000, CH_RUN = 3000, CH_HOLD = 1000;
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function box(parent, cls, tag) { var d = document.createElement(tag || 'div'); if (cls) d.className = cls; parent.appendChild(d); return d; }

  // Player: play, restart, a time slider and a clock. Time runs in milliseconds of the story.
  function Player(root, L, onSeek, clock) {
    var bar = box(root, 'cpu-sim__player');
    var btn = box(bar, 'cpu-sim__btn', 'button'); btn.type = 'button';
    var rst = box(bar, 'cpu-sim__btn cpu-sim__btn--ghost', 'button'); rst.type = 'button'; rst.textContent = L.restart;
    var rng = box(bar, 'cpu-sim__time', 'input'); rng.type = 'range'; rng.min = 0; rng.step = 'any';
    rng.setAttribute('aria-label', L.time);
    var lab = box(bar, 'cpu-sim__clock', 'span');
    var self = this;
    this.L = L; this.t = 0; this.playing = false; this.duration = 1; this.onSeek = onSeek; this.clock = clock;
    this.btn = btn; this.rng = rng; this.lab = lab; this.touched = false; this.beforePlay = null; this.run = 0;
    btn.addEventListener('click', function () {
      self.touched = true;
      if (self.playing) self.pause(); else { if (self.beforePlay) self.beforePlay(); self.play(); }
    });
    rst.addEventListener('click', function () { self.touched = true; if (self.beforePlay) self.beforePlay(); self.seek(0); self.play(); });
    // read the value first: pause() repaints the slider with the old time
    rng.addEventListener('input', function () { var v = +rng.value; self.touched = true; self.pause(); self.seek(v); });
    root.addEventListener('change', function () { self.touched = true; });
  }
  Player.prototype.setDuration = function (d) { this.duration = d; this.rng.max = d; };
  Player.prototype.paint = function () {
    this.btn.textContent = this.playing ? this.L.pause : this.L.play;
    this.rng.value = this.t;
    this.lab.textContent = this.clock(this.t);
  };
  Player.prototype.seek = function (t) { this.t = Math.max(0, Math.min(this.duration, t)); this.onSeek(this.t); this.paint(); };
  Player.prototype.play = function () {
    if (this.t >= this.duration - 1e-9) this.t = 0;
    this.playing = true; this.paint();
    // a new run stops the old animation loop, so a second play() never doubles the speed
    var self = this, last = null, run = ++this.run;
    function tick(ts) {
      if (!self.playing || self.run !== run) return;
      if (last != null) self.seek(self.t + (ts - last));
      last = ts;
      if (self.t >= self.duration - 1e-9) { self.pause(); return; }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  };
  Player.prototype.pause = function () { this.playing = false; this.paint(); };
  // fixed width clock in simulated ms: a changing width would resize the time slider next to it
  function simClock(t, d, L) { return pad(Math.floor(t + 1e-9), String(d).length) + ' / ' + d + ' ' + L.ms; }

  // ------------------------------------------------------------------ controls
  // every control returns a setter, so the story can move it while it plays
  function radio(parent, name, items, value, onChange) {
    var b = box(parent, 'cpu-sim__ctl cpu-sim__ctl--radio'), inputs = [];
    items.forEach(function (it) {
      var lab = document.createElement('label');
      var inp = document.createElement('input'); inp.type = 'radio'; inp.name = name; inp.value = it[0];
      if (it[0] === value) inp.checked = true;
      inp.addEventListener('change', function () { if (inp.checked) onChange(it[0]); });
      lab.appendChild(inp); lab.appendChild(document.createTextNode(it[1]));
      b.appendChild(lab); inputs.push(inp);
    });
    return function (v) { inputs.forEach(function (inp) { var on = inp.value === String(v); if (inp.checked !== on) inp.checked = on; }); };
  }
  function slider(parent, label, min, max, value, onChange) {
    var lab = box(parent, 'cpu-sim__ctl cpu-sim__ctl--slider', 'label');
    var span = document.createElement('span');
    var inp = document.createElement('input'); inp.type = 'range'; inp.min = min; inp.max = max; inp.step = 1; inp.value = value;
    var out = document.createElement('b'); out.textContent = value;
    span.textContent = label + ' ';
    inp.addEventListener('input', function () { out.textContent = inp.value; onChange(+inp.value); });
    lab.appendChild(span); lab.appendChild(out); lab.appendChild(inp);
    return function (v) { if (+inp.value !== v) { inp.value = v; out.textContent = v; } };
  }
  function toggle(parent, label, onChange) {
    var lab = box(parent, 'cpu-sim__ctl cpu-sim__ctl--toggle', 'label');
    var inp = document.createElement('input'); inp.type = 'checkbox';
    inp.addEventListener('change', function () { onChange(inp.checked); });
    lab.appendChild(inp); lab.appendChild(document.createTextNode(label));
    return function (v) { if (inp.checked !== !!v) inp.checked = !!v; };
  }
  // a story of n chapters, each sets part of the state
  function chapters(sets) {
    return sets.map(function (set, i) { return { set: set, run: CH_RUN, hold: i < sets.length - 1 ? CH_HOLD : 0 }; });
  }

  // ------------------------------------------------------------------ scenes
  function cpuBound(n, from, to) { var a = []; for (var i = 0; i < n; i++) a.push({ from: from, to: to }); return a; }

  var SCENES = {
    half: {
      state: {},
      cfg: function () {
        return { cpus: 1, duration: 300, period: 100, slice: 4, seed: 2, quota: 0.5, workload: { type: 'threads', threads: cpuBound(1, 0, 300) } };
      },
      controls: function () { return function () {}; }
    },
    // no limits, then 2 cores, then limits: 2
    modes: {
      state: { mode: 'none' },
      story: chapters([{ mode: 'none' }, { mode: 'cpuset' }, { mode: 'quota' }]),
      hud: ['conc', 'par', 'run', 'util', 'where', 'lim'],
      cfg: function (s) {
        return { cpus: 8, duration: 300, period: 100, slice: 4, seed: 3, migrateEvery: 100,
          // '2 cores': the machine simply has two cores, the other rows are greyed out
          quota: s.mode === 'quota' ? 2 : null, cpuset: s.mode === 'cpuset' ? 2 : null,
          workload: { type: 'threads', threads: cpuBound(4, 0, 300) } };
      },
      controls: function (ctl, L, user) {
        var m = radio(ctl, 'm' + (++uid), [['none', L.m_none], ['cpuset', L.m_cpuset], ['quota', L.m_quota]], 'none', function (v) { user({ mode: v }); });
        return function (s) { m(s.mode); };
      }
    },
    // where the work waits: the same burst of 40 jobs under limits: 2, only the number of OS threads changes.
    // 200 threads: the queue is in the kernel (throttling, PSI). 2 threads: the queue is in the app, the kernel sees none. 8: both.
    where: {
      state: { n: '200' },
      story: chapters([{ n: '200' }, { n: '8' }, { n: '2' }]),
      hud: ['conc', 'par', 'run', 'util', 'where'],
      cfg: function (s) {
        var n = +s.n, arr = []; for (var i = 0; i < 40; i++) arr.push(0);
        return { cpus: 8, duration: 200, stopWhenDone: true, period: 100, slice: 4, seed: 13, quota: 2, migrateEvery: n > 8 ? 0 : 50, showDone: true,
          workload: { type: 'requests', osThreads: n, arrivals: arr, work: 10, queue: 'app' } };
      },
      controls: function (ctl, L, user) {
        var r = radio(ctl, 'w' + (++uid), [['200', L.w_200], ['8', L.w_8], ['2', L.w_2]], '200', function (v) { user({ n: v }); });
        return function (s) { r(s.n); };
      }
    },
    // two busy threads fill limits: 2 exactly, then a third job comes for 100 ms
    ideal: {
      state: { burst: false },
      story: chapters([{ burst: false }, { burst: true }]),
      cfg: function (s) {
        var th = cpuBound(2, 0, 300);
        if (s.burst) th.push({ from: 120, to: 220 });
        return { cpus: 8, duration: 300, period: 100, slice: 4, seed: 5, quota: 2, migrateEvery: 50, workload: { type: 'threads', threads: th } };
      },
      controls: function (ctl, L, user) {
        var b = toggle(ctl, L.burst, function (v) { user({ burst: v }); });
        return function (s) { b(s.burst); };
      }
    },
    // four threads on limits: 2, then as many threads as CPUs in the quota
    quota: {
      state: { n: 4, q: 2 },
      story: chapters([{ n: 4, q: 2 }, { n: 2, q: 2 }]),
      cfg: function (s) {
        return { cpus: 8, duration: 300, period: 100, slice: 4, seed: 9, quota: s.q, migrateEvery: 50, workload: { type: 'threads', threads: cpuBound(s.n, 0, 300) } };
      },
      controls: function (ctl, L, user) {
        var n = slider(ctl, L.threads, 1, 8, 4, function (v) { user({ n: v }); });
        var q = slider(ctl, L.quota, 1, 4, 2, function (v) { user({ q: v }); });
        return function (s) { n(s.n); q(s.q); };
      }
    },
    // GOMAXPROCS 1, then 2, then 4 with limits: 2
    gomaxprocs: {
      state: { g: 1 },
      story: chapters([{ g: 1 }, { g: 2 }, { g: 4 }]),
      hud: ['conc', 'par', 'run', 'util', 'where', 'lim'],
      cfg: function (s) {
        return { cpus: 4, duration: 2000, period: 100, tick: 500, slice: 4, seed: 11, quota: 2, migrateEvery: 250,
          workload: { type: 'requests', osThreads: s.g, closed: 10, work: 100, queue: 'runtime' } };
      },
      controls: function (ctl, L, user) {
        var g = slider(ctl, L.gomaxprocs, 1, 4, 1, function (v) { user({ g: v }); });
        return function (s) { g(s.g); };
      }
    },
    // limits: 1, then one real core (same numbers, other waiting), then 10 CPUs; the order of the article's list
    little: {
      // 'cores': only c cores really exist; 'limits': 10 free cores and a quota of c CPUs
      state: { n: 10, c: 1, mode: 'limits' },
      story: chapters([{ mode: 'limits', c: 1 }, { mode: 'cores', c: 1 }, { mode: 'limits', c: 10 }]),
      // rows are cores, as in the other scenes: with one real core the threads take turns on one row
      hud: ['conc', 'par', 'tput', 'op_lat'],
      cfg: function (s) {
        return { cpus: 10, cpuset: s.mode === 'cores' ? s.c : null, quota: s.mode === 'limits' ? s.c : null,
          duration: 1000, period: 100, tick: 500, slice: 10, seed: 19, workload: { type: 'loop', n: s.n, work: 100 } };
      },
      controls: function (ctl, L, user) {
        var m = radio(ctl, 'm' + (++uid), [['limits', L.m_limits], ['cores', L.m_cores]], 'limits', function (v) { user({ mode: v }); });
        var n = slider(ctl, L.threads, 1, 10, 10, function (v) { user({ n: v }); });
        var c = slider(ctl, L.cpus, 1, 10, 1, function (v) { user({ c: v }); });
        return function (s) { m(s.mode); n(s.n); c(s.c); };
      }
    }
  };

  // A scene plays by itself as a story: a list of chapters, each one simulation run with its own state.
  // The controls follow the story. When the reader changes one, the story stops and one run with the reader's numbers plays.
  function mountSingle(root, scene, L, reduced) {
    var def = SCENES[scene];
    var cells = hud(L, root, def.hud);
    var host = box(root, 'cpu-sim__chart');
    var leg = box(root, '');
    var cnt = box(root, 'cpu-sim__counters');
    var cap = box(root, 'cpu-sim__caption', 'p');
    var ctl = box(root, 'cpu-sim__controls');
    var plan = [], built = null, s = clone(def.state), res, chart, player, cache = {};
    function sim(st) { var k = JSON.stringify(st); return cache[k] || (cache[k] = simulate(def.cfg(st))); }
    function setPlan(chs, base) {
      var st = clone(base), t = 0;
      plan = chs.map(function (c) {
        for (var k in c.set) st[k] = c.set[k];
        if (scene === 'where') {
          var burst = sim(st);
          burst.saved = sim({ n: '2' }).finish - burst.finish;
          // Same pixels and playback time per simulated ms in every chapter.
          c = clone(c);
          c.run *= burst.finish / burst.cfg.duration;
        }
        var item = { c: c, t0: t, start: clone(st) };
        t += c.run + (c.hold || 0);
        return item;
      });
      built = null;
      return t;
    }
    function locate(T) {
      var k = plan.length - 1;
      while (k > 0 && T < plan[k].t0) k--;
      return { it: plan[k], p: Math.max(0, Math.min(1, (T - plan[k].t0) / plan[k].c.run)) };
    }
    var sync = def.controls(ctl, L, function (changes) {
      player.touched = true;
      var cur = clone(s);
      for (var k in changes) cur[k] = changes[k];
      player.setDuration(setPlan([{ set: {}, run: RUN }], cur));
      if (!reduced) { player.seek(0); player.play(); } else player.seek(player.duration);
    });
    function seek(T) {
      var x = locate(T);
      s = clone(x.it.start);
      if (built !== x.it) {
        built = x.it; res = sim(s);
        chart = def.view === 'threads' ? new ThreadChart(host, res, L, { label: scene }) : new Chart(host, res, L, { label: scene });
        var nl = def.view === 'threads' ? threadLegend(L) : legend(res, L); root.replaceChild(nl, leg); leg = nl;
      }
      var t = x.p * res.finish;
      chart.seek(t); updHud(cells, res, t, L);
      // the thread view shows finished ops on the rows, so it needs no counter line
      cnt.textContent = def.view === 'threads' ? '' : counters(res, t, L); cap.textContent = caption(res, t, L);
      sync(s);
    }
    player = new Player(root, L, seek, function (T) { var x = locate(T), d = sim(x.it.start).finish; return simClock(x.p * d, d, L); });
    player.setDuration(setPlan(def.story || [{ set: {}, run: RUN }], def.state));
    // the caption and the hud values keep the height of their tallest text in the whole story,
    // so the scene never changes its height while it plays
    function reserve() {
      var parts = [cap].concat([].slice.call(root.querySelectorAll('.cpu-sim__hud .cpu-sim__value')).concat([cnt]));
      parts.forEach(function (e) { e.style.minHeight = ''; });
      var max = parts.map(function () { return 0; });
      plan.forEach(function (it) {
        for (var i = 0; i <= 16; i++) {
          seek(it.t0 + it.c.run * i / 16);
          parts.forEach(function (e, j) { max[j] = Math.max(max[j], Math.ceil(e.getBoundingClientRect().height)); });
        }
      });
      parts.forEach(function (e, j) { if (max[j]) e.style.minHeight = max[j] + 'px'; });
      built = null;
    }
    reserve();
    player.seek(reduced ? player.duration : 0);
    return { player: player, rerender: function () { built = null; if (!player.touched) reserve(); player.seek(player.t); } };
  }

  // Two chapters: first a pool of 200 threads next to Go, then the same pool with 2 threads.
  // With 2 threads the pool looks like Go: the difference is how many OS threads do the work, not the language.
  function mountFamilies(root, L, reduced) {
    var arr = []; for (var i = 0; i < 40; i++) arr.push(0);
    var pool = function (n, seed) { return { cpus: 8, duration: 300, period: 100, slice: 4, seed: seed, quota: 2, migrateEvery: n > 8 ? 0 : 50, showDone: true, workload: { type: 'requests', osThreads: n, arrivals: arr, work: 10, queue: 'pool' } }; };
    var LEFT = [{ title: L.left_title, cfg: pool(200, 13) }, { title: L.left2_title, cfg: pool(2, 23) }];
    var sides = [
      LEFT[0],
      { title: L.right_title, cfg: { cpus: 8, duration: 300, period: 100, slice: 4, seed: 17, quota: 2, migrateEvery: 50, showDone: true, workload: { type: 'requests', osThreads: 2, arrivals: arr, work: 10, queue: 'runtime' } } }
    ];
    var grid = document.createElement('div'); grid.className = 'cpu-sim__pair'; root.appendChild(grid);
    var parts = sides.map(function (sd) {
      var col = document.createElement('div'); col.className = 'cpu-sim__side';
      var h = document.createElement('div'); h.className = 'cpu-sim__side-title'; h.textContent = sd.title; col.appendChild(h);
      var cells = hud(L, col);
      var host = document.createElement('div'); host.className = 'cpu-sim__chart'; col.appendChild(host);
      var cnt = document.createElement('div'); cnt.className = 'cpu-sim__counters'; col.appendChild(cnt);
      // each side gets its own caption, so "all done" is never about the wrong chart
      var cap = document.createElement('p'); cap.className = 'cpu-sim__caption'; col.appendChild(cap);
      grid.appendChild(col);
      var res = simulate(sd.cfg);
      return { res: res, cells: cells, host: host, cnt: cnt, cap: cap, h: h, chart: new Chart(host, res, L, { label: sd.title }) };
    });
    // the left side switches between the two pools; the results are cached
    var leftRes = [parts[0].res, null], chapter = 0;
    function useLeft(k) {
      if (k === chapter) return;
      chapter = k;
      if (!leftRes[k]) leftRes[k] = simulate(LEFT[k].cfg);
      var p = parts[0];
      p.res = leftRes[k]; p.h.textContent = LEFT[k].title;
      p.chart = new Chart(p.host, p.res, L, { label: LEFT[k].title });
    }
    // T is the story time: chapter 1, a hold, then chapter 2; each chapter plays 300 ms of the model
    var CH = 4500, HOLD = 1500;
    function local(T) { return T < CH + HOLD ? Math.min(T, CH) : T - CH - HOLD; }
    function seek(T) {
      useLeft(T < CH + HOLD ? 0 : 1);
      var t = local(T) / CH * 300;
      parts.forEach(function (p) {
        p.chart.seek(t); updHud(p.cells, p.res, t, L);
        p.cnt.textContent = counters(p.res, t, L); p.cap.textContent = caption(p.res, t, L);
      });
    }
    var player = new Player(root, L, seek, function (T) { return simClock(local(T) / CH * 300, 300, L); });
    player.setDuration(2 * CH + HOLD);
    player.seek(reduced ? 2 * CH + HOLD : 0);
    return { player: player, rerender: function () { parts.forEach(function (p) { p.chart = new Chart(p.host, p.res, L, {}); }); player.seek(player.t); } };
  }

  // ------------------------------------------------------------------ annotated code
  /*
   * <div class="cpu-annot"> holds pairs of <pre><code> and <ol>. Every <li> is a note:
   * data-line="N" or "N-M" (1-based line in the code), data-mark="text on that line", data-color="red".
   * Without JS the reader sees the plain code and the list. With JS the notes move next to the code
   * and get hand-drawn arrows. On narrow screens they stay under the code with numbers.
   */
  var BLUE = '#3d7fd6';
  function mountAnnot(root) {
    if (root.__annot) return;
    var blocks = [];
    Array.prototype.forEach.call(root.querySelectorAll('pre'), function (pre) {
      var ol = pre.nextElementSibling;
      if (!ol || ol.tagName !== 'OL') return;
      var row = document.createElement('div'); row.className = 'cpu-annot__row';
      pre.parentNode.insertBefore(row, pre);
      row.appendChild(pre);
      var side = document.createElement('div'); side.className = 'cpu-annot__notes';
      row.appendChild(side);
      var notes = Array.prototype.map.call(ol.children, function (li, i) {
        var d = document.createElement('div'); d.className = 'cpu-annot__note';
        d.innerHTML = li.innerHTML;
        d.setAttribute('data-n', i + 1);
        var red = li.getAttribute('data-color') === 'red';
        if (red) d.classList.add('cpu-annot__note--red');
        side.appendChild(d);
        var ln = (li.getAttribute('data-line') || '1').split('-');
        return { el: d, l0: +ln[0], l1: +(ln[1] || ln[0]), mark: li.getAttribute('data-mark'), color: red ? RED : BLUE, n: i + 1 };
      });
      ol.parentNode.removeChild(ol);
      blocks.push({ row: row, pre: pre, code: pre.querySelector('code') || pre, side: side, notes: notes });
    });
    if (!blocks.length) return;
    root.classList.add('cpu-annot--ready');
    var svg = el('svg', {}); svg.classList.add('cpu-annot__svg'); root.appendChild(svg);

    // rect of a piece of text inside <code>, relative to the root
    function textRect(code, line, mark, base) {
      var node = code.firstChild;
      if (!node || node.nodeType !== 3) return null;
      var lines = node.data.split('\n'), off = 0;
      for (var i = 0; i < line - 1 && i < lines.length; i++) off += lines[i].length + 1;
      var str = lines[line - 1] || '';
      var at = mark ? str.indexOf(mark) : str.search(/\S/);
      if (at < 0) at = 0;
      var len = mark ? mark.length : str.replace(/\s+$/, '').length - at;
      var r = document.createRange();
      r.setStart(node, off + at); r.setEnd(node, off + at + Math.max(1, len));
      var rs = r.getClientRects(); if (!rs.length) return null;
      var q = rs[0], e = rs[rs.length - 1];
      return { l: q.left - base.left, r: q.right - base.left, t: q.top - base.top, b: q.bottom - base.top,
        er: e.right - base.left, ey: (e.top + e.bottom) / 2 - base.top };
    }
    function arrow(pen, g, x1, y1, x2, y2, color, seed) {
      var cx = (x1 + x2) / 2, cy = (y1 + y2) / 2 - 4;
      if (pen.rc) g.appendChild(pen.rc.path('M ' + x1 + ' ' + y1 + ' Q ' + cx + ' ' + cy + ' ' + x2 + ' ' + y2,
        { stroke: color, strokeWidth: 1.2, roughness: 0.7, seed: seed, strokeLineDash: [5, 4], disableMultiStroke: true }));
      else el('path', { d: 'M ' + x1 + ' ' + y1 + ' Q ' + cx + ' ' + cy + ' ' + x2 + ' ' + y2, stroke: color, fill: 'none', 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }, g);
      var a = Math.atan2(y2 - cy, x2 - cx), k = 8;
      [0.45, -0.45].forEach(function (d, i) {
        pen.line(g, x2, y2, x2 - k * Math.cos(a + d), y2 - k * Math.sin(a + d), { stroke: color, sw: 1.3, seed: seed + i + 1 });
      });
    }
    function layout() {
      var base = root.getBoundingClientRect();
      var narrow = root.clientWidth < 640;
      root.classList.toggle('cpu-annot--narrow', narrow);
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      blocks.forEach(function (b) { b.side.style.minHeight = ''; b.notes.forEach(function (n) { n.el.style.top = ''; }); });
      var pen = new Pen(svg), g = el('g', {}, svg);
      blocks.forEach(function (b, bi) {
        var pr = b.pre.getBoundingClientRect(), sr = b.side.getBoundingClientRect();
        var preR = pr.right - base.left, prevBottom = -Infinity, sideTop = sr.top - base.top;
        b.notes.forEach(function (n, i) {
          var seed = 500 + bi * 50 + i * 5;
          var a = textRect(b.code, n.l0, n.mark, base);
          if (!a) return;
          var target;
          if (n.l1 > n.l0) {
            // a range of lines: a curly bracket to the right of the longest one
            var right = a.r, bottom = a.b;
            for (var ln = n.l0; ln <= n.l1; ln++) { var q = textRect(b.code, ln, null, base); if (q) { right = Math.max(right, q.r); bottom = Math.max(bottom, q.b); } }
            var bx = Math.min(right + 10, preR - 8), my = (a.t + bottom) / 2;
            if (pen.rc) g.appendChild(pen.rc.path('M ' + bx + ' ' + a.t + ' Q ' + (bx + 7) + ' ' + a.t + ' ' + (bx + 7) + ' ' + (my - 4) +
              ' L ' + (bx + 12) + ' ' + my + ' L ' + (bx + 7) + ' ' + (my + 4) + ' Q ' + (bx + 7) + ' ' + bottom + ' ' + bx + ' ' + bottom,
              { stroke: n.color, strokeWidth: 1.2, roughness: 0.6, seed: seed }));
            target = { x: bx + 14, y: my };
          } else {
            pen.rect(g, a.l - 3, a.t - 1, a.r - a.l + 6, a.b - a.t + 2, { stroke: n.color, sw: 1.2, roughness: 1.1, seed: seed });
            // arrows end after the last character of the line, so they never cross the code
            var end = textRect(b.code, n.l0, null, base) || a;
            target = { x: Math.max(end.er, a.r) + 6, y: end.ey };
          }
          if (narrow) {
            // number badge right after the mark
            var cx = Math.min(target.x + 10, preR - 12), cy = target.y;
            pen.ellipse(g, cx, cy, 18, 18, { stroke: n.color, seed: seed + 3 });
            text(g, cx, cy + 1, String(n.n), { fill: n.color, size: 11, anchor: 'middle' });
            return;
          }
          var h = n.el.offsetHeight;
          var top = Math.max(target.y - sideTop - h / 2, prevBottom + 6);
          n.el.style.top = top + 'px';
          prevBottom = top + h;
          var nr = n.el.getBoundingClientRect();
          arrow(pen, g, nr.left - base.left - 6, nr.top - base.top + h / 2, target.x, target.y, n.color, seed + 2);
        });
        if (!narrow) b.side.style.minHeight = Math.max(0, prevBottom) + 'px';
      });
      svg.setAttribute('width', root.clientWidth); svg.setAttribute('height', root.scrollHeight);
      svg.setAttribute('viewBox', '0 0 ' + root.clientWidth + ' ' + root.scrollHeight);
      // remember the size of every code block, so a resize callback can tell a real change from an echo
      blocks.forEach(function (b) { b.w = b.pre.offsetWidth; b.h = b.pre.offsetHeight; });
    }
    root.__annot = { rerender: layout };
    layout();
    var relayTimer = null;
    function relayout() { clearTimeout(relayTimer); relayTimer = setTimeout(layout, 100); }
    // notes use a hand-drawn font: lay out again once it is there
    if (document.fonts && document.fonts.load) {
      document.fonts.load('20px "TL9 Hand"', 'Квота quota').then(layout, function () {});
    }
    // The code text can move after the first layout: Material adds a copy button to every <pre> later,
    // and a late code font or style can rewrap the lines. Watch each <pre>, not the root: layout()
    // changes the root height, but it does not change a <pre> (only the narrow switch can, and the
    // size check below stops that second round).
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout, function () {});
    window.addEventListener('load', relayout);
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () {
        var changed = blocks.some(function (b) {
          return Math.abs(b.pre.offsetWidth - b.w) > 0.5 || Math.abs(b.pre.offsetHeight - b.h) > 0.5;
        });
        if (changed) relayout();
      });
      blocks.forEach(function (b) { ro.observe(b.pre); });
    }
    if (window.MutationObserver) {
      var mo = new MutationObserver(relayout);
      blocks.forEach(function (b) { mo.observe(b.pre, { childList: true }); });
    }
    var lastW = root.clientWidth, timer = null;
    window.addEventListener('resize', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { if (Math.abs(root.clientWidth - lastW) > 10) { lastW = root.clientWidth; layout(); } }, 150);
    });
  }

  // ------------------------------------------------------------------ boot
  function mount(root) {
    if (root.__cpuSim) return;
    var L = /^ru/.test(document.documentElement.lang || '') ? I18N.ru : I18N.en;
    var scene = root.getAttribute('data-scene');
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.innerHTML = '';
    root.classList.add('cpu-sim--ready');
    var w;
    if (scene === 'families') w = mountFamilies(root, L, reduced);
    else if (SCENES[scene]) w = mountSingle(root, scene, L, reduced);
    else return;
    if (reduced && w.player) { var n = document.createElement('p'); n.className = 'cpu-sim__note'; n.textContent = L.reduced; root.appendChild(n); }
    root.__cpuSim = w;
    var lastW = root.clientWidth, timer = null;
    window.addEventListener('resize', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (Math.abs(root.clientWidth - lastW) > 40) { lastW = root.clientWidth; w.rerender(); }
      }, 200);
    });
    if (!reduced && w.player && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting && !w.started) {
            w.started = true; io.disconnect();
            if (!w.player.touched && !w.player.playing) w.player.play();
          }
        });
      }, { threshold: 0.5 });
      io.observe(root);
    }
  }
  // rough.js gives the Excalidraw-like look. It is loaded only on pages that have scenes.
  // rough.js lies next to this script (assets/scripts/rough.js), so the scenes do not depend on a CDN
  var ROUGH_URL = (function () {
    var s = typeof document !== 'undefined' && document.currentScript;
    return (s && s.src ? s.src.replace(/[^\/?#]*([?#].*)?$/, '') : '') + 'rough.js';
  })();
  function boot() {
    var roots = document.querySelectorAll('.cpu-sim[data-scene]');
    if (!roots.length && !document.querySelector('.cpu-annot')) return;
    if (window.rough) { start(roots); return; }
    var s = document.createElement('script');
    s.src = ROUGH_URL; s.async = true;
    var done = false;
    var go = function () { if (!done) { done = true; start(roots); } };
    s.onload = go; s.onerror = go;
    setTimeout(go, 4000);
    document.head.appendChild(s);
  }
  function start(roots) {
    Array.prototype.forEach.call(roots, mount);
    Array.prototype.forEach.call(document.querySelectorAll('.cpu-annot'), mountAnnot);
    // re-render on light/dark switch
    var target = document.body;
    if (window.MutationObserver) {
      new MutationObserver(function () {
        Array.prototype.forEach.call(roots, function (r) { if (r.__cpuSim) r.__cpuSim.rerender(); });
      }).observe(target, { attributes: true, attributeFilter: ['data-md-color-scheme'] });
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { simulate: simulate, segments: segments, poisson: poisson };
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
