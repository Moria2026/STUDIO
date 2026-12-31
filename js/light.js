// לשונית "אור יום": שני חללים תת-קרקעיים, פרמטרים, תלת-ממד והשוואה
(function () {
  'use strict';
  const D = window.Daylight;

  const METHODS = { glass: 'גג זכוכית (בלי עומק)', well: 'באר', mirror: 'באר עם החזרה', court: 'עמק (חצר צדדית)' };
  const PARAMS = [
    { k: 'method', label: 'דרך הכנסת האור' },
    { k: 'W', label: 'רוחב החלל', min: 4, max: 24, step: 0.5, unit: 'מ\'' },
    { k: 'L', label: 'אורך החלל', min: 4, max: 24, step: 0.5, unit: 'מ\'' },
    { k: 'H', label: 'גובה החלל', min: 3, max: 15, step: 0.5, unit: 'מ\'' },
    { k: 'depth', label: 'עומק אדמה מעל', min: 0, max: 25, step: 0.5, unit: 'מ\'', only: ['well', 'mirror', 'court'] },
    { k: 'openW', label: 'רוחב הפתח', min: 0.5, max: 12, step: 0.5, unit: 'מ\'', only: ['glass', 'well', 'mirror'] },
    { k: 'openL', label: 'אורך הפתח', min: 0.5, max: 24, step: 0.5, unit: 'מ\'', only: ['glass', 'well', 'mirror'] },
    { k: 'courtL', label: 'אורך החצר', min: 1, max: 24, step: 0.5, unit: 'מ\'', only: ['court'] },
    { k: 'courtW', label: 'רוחב החצר', min: 1, max: 12, step: 0.5, unit: 'מ\'', only: ['court'] },
    { k: 'winH', label: 'גובה הפתח בדופן', min: 1, max: 15, step: 0.5, unit: 'מ\'', only: ['court'] },
    { k: 'rWall', label: 'החזרת קירות', min: 0, max: 0.9, step: 0.05, pct: true },
    { k: 'rFloor', label: 'החזרת רצפה', min: 0, max: 0.9, step: 0.05, pct: true },
    { k: 'rCeil', label: 'החזרת תקרה', min: 0, max: 0.9, step: 0.05, pct: true },
    { k: 'rMirror', label: 'החזרת ציפוי הבאר', min: 0.5, max: 0.95, step: 0.05, pct: true, only: ['mirror'] },
  ];
  const BASE = { method: 'well', W: 9, L: 9, H: 7.5, depth: 4, openW: 4, openL: 4, courtW: 2, courtL: 8, winH: 6.5,
                 rWall: 0.7, rFloor: 0.3, rCeil: 0.7, rMirror: 0.85 };

  const view = { az: -0.65, el: 0.5 };
  let sky = 'overcast';
  let walk = 'y+';
  const EYE_POINTS = 17;

  // ---------- color scale ----------
  const STOPS = [[0, [34, 24, 18]], [0.18, [84, 59, 43]], [0.4, [182, 123, 91]], [0.7, [207, 181, 155]], [1, [255, 250, 225]]];
  const MAXDF = 0.25;
  function color(v) {
    const t = Math.sqrt(Math.min(v, MAXDF) / MAXDF);
    let i = 1;
    while (i < STOPS.length - 1 && t > STOPS[i][0]) i++;
    const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], f = (t - a) / (b - a);
    return `rgb(${ca.map((c, j) => Math.round(c + (cb[j] - c) * f)).join(',')})`;
  }
  const pct = v => (100 * v).toFixed(v < 0.095 ? 1 : 0) + '%';

  // ---------- one space ----------
  function Space(el, initial) {
    const s = { p: Object.assign({}, initial), el, canvas: el.querySelector('.view'), status: el.querySelector('.status'),
                rows: {}, model: null, job: 0 };
    const box = el.querySelector('.controls');
    for (const d of PARAMS) {
      const row = document.createElement('label');
      row.className = 'ctl';
      row.innerHTML = `<span>${d.label}</span>`;
      let input, out = null;
      if (d.k === 'method') {
        input = document.createElement('select');
        for (const [v, n] of Object.entries(METHODS)) input.add(new Option(n, v));
        row.append(input);
      } else {
        input = document.createElement('input');
        Object.assign(input, { type: 'range', min: d.min, max: d.max, step: d.step });
        out = document.createElement('output');
        row.append(input, out);
      }
      input.value = s.p[d.k];
      input.addEventListener('input', () => {
        s.p[d.k] = d.k === 'method' ? input.value : Number(input.value);
        refresh(s);
      });
      box.append(row);
      s.rows[d.k] = { row, input, out, d };
    }
    drag(s.canvas);
    return s;
  }

  function syncControls(s) {
    for (const { row, input, out, d } of Object.values(s.rows)) {
      input.value = s.p[d.k];
      row.hidden = !!d.only && !d.only.includes(s.p.method);
      if (out) out.textContent = d.pct ? Math.round(s.p[d.k] * 100) + '%' : s.p[d.k] + ' ' + d.unit;
    }
  }

  // ---------- computation in small slices, coarse first ----------
  function compute(s) {
    const job = ++s.job;
    const p = Object.assign({ sky }, s.p);
    const model = D.patches(p, Math.max(0.75, Math.max(p.W, p.L) / 14));
    const list = model.list;
    let pass = 0, i = 0;
    const passes = [{ floor: 80, other: 30 }, { floor: 2000, other: 900 }];
    list.forEach(q => { q.v = 0; });
    model.eye = D.eyePath(p, walk, EYE_POINTS);
    model.eye.forEach(q => { q.v = 0; });
    s.status.textContent = 'מחשב…';

    function slice() {
      if (job !== s.job) return;
      const t0 = performance.now();
      while (i < list.length && performance.now() - t0 < 40) {
        const q = list[i];
        D.seedReset(); // same random rays for every patch and both spaces: fair comparison
        q.v = D.factor(model.g, p, q.c, q.axis, q.n, q.box, q.floor ? passes[pass].floor : passes[pass].other);
        i++;
      }
      if (i >= list.length) {
        for (const e of model.eye) {
          D.seedReset();
          e.v = D.factor(model.g, p, e.pt, e.axis, e.n, 0, passes[pass].floor * 3);
        }
        s.model = model;
        s.final = pass === passes.length - 1;
        draw(s);
        report();
        if (s.final) { s.status.textContent = ''; return; }
        pass++; i = 0;
        s.status.textContent = 'משפר דיוק…';
      }
      setTimeout(slice, 0);
    }
    slice();
  }

  // ---------- 3D drawing ----------
  function draw(s) {
    if (!s.model) return;
    const ctx = s.canvas.getContext('2d'), cw = s.canvas.width, ch = s.canvas.height;
    ctx.clearRect(0, 0, cw, ch);
    const { g, list } = s.model, p = s.p;
    const min = [0, 0, 0], max = [p.W, p.L, g.ground];
    g.boxes.forEach(b => b.min.forEach((v, k) => { min[k] = Math.min(min[k], v); }));
    const mid = min.map((v, k) => (v + max[k]) / 2);
    const ca = Math.cos(view.az), sa = Math.sin(view.az), ce = Math.cos(view.el), se = Math.sin(view.el);
    // screen right, screen up, towards camera
    const R = [ca, sa, 0], U = [-sa * se, ca * se, ce], F = [sa * ce, -ca * ce, se];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const rel = q => [q[0] - mid[0], q[1] - mid[1], q[2] - mid[2]];
    // same scale in both spaces, so sizes can be compared
    const span = Math.max(...spaces.map(o => Math.hypot(o.p.W + (o.p.method === 'court' ? o.p.courtW : 0), o.p.L,
      (o.p.H + (o.p.method === 'glass' ? 0 : o.p.depth)) * 1.1)));
    const k = Math.min(cw, ch) / span * 0.98;
    const P = q => { const r = rel(q); return [cw / 2 + dot(r, R) * k, ch / 2 - dot(r, U) * k]; };
    const path = pts => { ctx.beginPath(); pts.forEach((q, i) => { const [x, y] = P(q); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); };

    const visible = list.filter(q => q.n * F[q.axis] > 0).sort((a, b) => dot(rel(a.c), F) - dot(rel(b.c), F));
    for (const q of visible) {
      path(q.pts); ctx.closePath();
      ctx.fillStyle = ctx.strokeStyle = color(q.v);
      ctx.lineWidth = 1.2; ctx.fill(); ctx.stroke();
    }

    // wireframe of the volumes and the ground line
    ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1.2;
    for (const b of g.boxes) {
      const c = i => [i & 1 ? b.max[0] : b.min[0], i & 2 ? b.max[1] : b.min[1], i & 4 ? b.max[2] : b.min[2]];
      for (let i = 0; i < 8; i++) for (const bit of [1, 2, 4]) if (!(i & bit)) { path([c(i), c(i | bit)]); ctx.stroke(); }
    }
    ctx.setLineDash([8, 7]); ctx.strokeStyle = '#8C8B87';
    const z = g.ground, x0 = min[0] - 1, x1 = p.W + 1, y1 = p.L + 1;
    path([[x0, -1, z], [x1, -1, z], [x1, y1, z], [x0, y1, z], [x0, -1, z]]); ctx.stroke();
    ctx.setLineDash([]);

    // the walking line at eye height, with an arrow in the walking direction
    const [e0, e1] = [s.model.eye[0].pt, s.model.eye[s.model.eye.length - 1].pt];
    ctx.strokeStyle = ctx.fillStyle = '#2E78C8'; ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]); path([e0, e1]); ctx.stroke(); ctx.setLineDash([]);
    const [ax, ay] = P(e0), [bx, by] = P(e1), ang = Math.atan2(by - ay, bx - ax);
    ctx.beginPath(); ctx.moveTo(bx, by);
    for (const side of [-0.45, 0.45]) ctx.lineTo(bx - 22 * Math.cos(ang + side), by - 22 * Math.sin(ang + side));
    ctx.fill();

    // a 1.7 m person on the floor, for scale
    const at = [p.W * 0.3, p.L * 0.35];
    ctx.strokeStyle = '#F037B0'; ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(3, 0.35 * k); path([[...at, 0], [...at, 1.4]]); ctx.stroke();
    ctx.lineWidth = Math.max(4, 0.4 * k); path([[...at, 1.65], [...at, 1.66]]); ctx.stroke();
    ctx.lineCap = 'butt';

    ctx.fillStyle = '#543B2B'; ctx.font = '26px SouthWest, system-ui, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('קו מקווקו: פני הקרקע', cw - 12, ch - 14);
  }

  function drag(canvas) {
    let last = null;
    canvas.addEventListener('pointerdown', e => { last = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointerup', () => { last = null; });
    canvas.addEventListener('pointercancel', () => { last = null; });
    canvas.addEventListener('pointermove', e => {
      if (!last) return;
      view.az -= (e.clientX - last[0]) * 0.008;
      view.el = Math.min(1.4, Math.max(0.05, view.el + (e.clientY - last[1]) * 0.008));
      last = [e.clientX, e.clientY];
      spaces.forEach(draw);
    });
  }

  // ---------- comparison ----------
  function stats(s) {
    const f = s.model.list.filter(q => q.floor);
    const area = f.reduce((a, q) => a + q.area, 0);
    const mean = f.reduce((a, q) => a + q.v * q.area, 0) / area;
    const min = Math.min(...f.map(q => q.v)), max = Math.max(...f.map(q => q.v));
    const lit = f.reduce((a, q) => a + (q.v >= 0.02 ? q.area : 0), 0) / area;
    const p = s.p;
    const ground = p.method === 'court' ? p.courtW * Math.min(p.courtL, p.L) : Math.min(p.openW, p.W) * Math.min(p.openL, p.L);
    const eye = s.model.eye, top = eye.reduce((m, e) => e.v > m.v ? e : m);
    const low = Math.min(...eye.map(e => e.v));
    return { mean, min, max, lit, ground, floor: area, per: mean / ground,
             eyeMean: eye.reduce((a, e) => a + e.v, 0) / eye.length, eyeMax: top.v, eyeAt: top.s,
             contrast: low > 0.0005 ? top.v / low : NaN };
  }

  function report() {
    if (spaces.some(s => !s.model)) return;
    const [a, b] = spaces.map(stats);
    const rows = [
      ['ממוצע ברצפה', 'mean', pct], ['הנקודה הבהירה ברצפה', 'max', pct], ['הנקודה החשוכה ברצפה', 'min', pct],
      ['שטח רצפה עם 2% ומעלה', 'lit', v => Math.round(v * 100) + '%'],
      ['שטח שנתפס בפני הקרקע', 'ground', v => v.toFixed(1) + ' מ"ר'],
      ['ממוצע לכל 10 מ"ר קרקע', 'per', v => pct(v * 10)],
      ['בגובה העין: ממוצע לאורך ההליכה', 'eyeMean', pct],
      ['בגובה העין: הנקודה הבהירה', 'eyeMax', pct],
      ['בגובה העין: מטרים עד הנקודה הבהירה', 'eyeAt', v => v.toFixed(1) + ' מ\'', false],
      ['בגובה העין: הבהיר פי כמה מהחשוך', 'contrast', v => Number.isFinite(v) ? '×' + v.toFixed(1) : '—', false],
    ];
    const changed = PARAMS.filter(d => (!d.only || d.only.includes(spaces[0].p.method) || d.only.includes(spaces[1].p.method))
      && spaces[0].p[d.k] !== spaces[1].p[d.k]);
    PARAMS.forEach(d => spaces.forEach(s => s.rows[d.k].row.classList.toggle('differs', changed.includes(d))));
    let html = '<tr><th></th><th>חלל א</th><th>חלל ב</th><th>ב לעומת א</th></tr>';
    for (const [label, k, fmt, compare = true] of rows) {
      const ratio = compare && a[k] > 0.0005 ? '×' + (b[k] / a[k]).toFixed(2) : '—';
      html += `<tr><th>${label}</th><td>${fmt(a[k])}</td><td>${fmt(b[k])}</td><td dir="ltr">${ratio}</td></tr>`;
    }
    const names = changed.map(d => d.label);
    const sideways = spaces.filter(s => s.p.method === 'court').length === 1;
    const note = sideways ? 'עמק מול פתח עליון: משתנים גם כיוון הפתח, צורתו וגודלו, ולכן ההפרש הוא בין שתי שיטות שלמות.' : !names.length ? 'שני החללים זהים.' : names.length === 1 ? `משתנה רק: ${names[0]}.`
      : `משתנים ${names.length} פרמטרים יחד (${names.join(', ')}), ולכן אי אפשר לייחס את ההפרש לאחד מהם.`;
    document.getElementById('compare').innerHTML = `<caption>${note}</caption>` + html;
    profile();
  }

  function profile() {
    const floorLines = spaces.map(s => {
      const floor = s.model.list.filter(q => q.floor);
      const ys = [...new Set(floor.map(q => q.c[1]))];
      const y = ys.reduce((m, v) => Math.abs(v - s.p.L / 2) < Math.abs(m - s.p.L / 2) ? v : m);
      return floor.filter(q => q.c[1] === y).map(q => [q.c[0], q.v]).sort((u, v) => u[0] - v[0]);
    });
    chart('profile', floorLines, Math.max(...spaces.map(s => s.p.W)), '0 = הדופן שבצד החצר');
    chart('eye', spaces.map(s => s.model.eye.map(e => [e.s, e.v])),
      Math.max(...spaces.map(s => walk[0] === 'x' ? s.p.W : s.p.L)), '0 = תחילת ההליכה');
  }

  function chart(id, lines, xmax, footer) {
    const c = document.getElementById(id), ctx = c.getContext('2d');
    const w = c.width, h = c.height, l = 70, r = 20, t = 20, b = 46;
    ctx.clearRect(0, 0, w, h);
    const ymax = Math.max(0.02, ...lines.flat().map(q => q[1])) * 1.1;
    const X = x => l + x / xmax * (w - l - r), Y = v => h - b - v / ymax * (h - t - b);
    ctx.font = '20px SouthWest, system-ui, sans-serif'; ctx.fillStyle = '#543B2B'; ctx.strokeStyle = '#D6D5D1'; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const v = ymax * i / 4;
      ctx.beginPath(); ctx.moveTo(l, Y(v)); ctx.lineTo(w - r, Y(v)); ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillText((100 * v).toFixed(1) + '%', l - 8, Y(v) + 6);
    }
    ctx.textAlign = 'center';
    for (let x = 0; x <= xmax; x += Math.ceil(xmax / 8)) ctx.fillText(x + ' מ\'', X(x), h - 18);
    lines.forEach((pts, i) => {
      ctx.strokeStyle = ctx.fillStyle = i ? '#F037B0' : '#543B2B';
      ctx.lineWidth = 4; ctx.beginPath();
      pts.forEach(([x, v], j) => j ? ctx.lineTo(X(x), Y(v)) : ctx.moveTo(X(x), Y(v)));
      ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillText(i ? 'חלל ב' : 'חלל א', w - r, t + 14 + i * 24);
    });
    ctx.fillStyle = '#8C8B87'; ctx.textAlign = 'left'; ctx.fillText(footer, l, h - 2);
  }

  function refresh(s) {
    syncControls(s);
    compute(s);
  }

  // ---------- start ----------
  const [elA, elB] = document.querySelectorAll('.space');
  const spaces = [];
  spaces.push(Space(elA, Object.assign({}, BASE, { method: 'glass' })), Space(elB, Object.assign({}, BASE)));

  document.getElementById('sky').addEventListener('change', e => { sky = e.target.value; spaces.forEach(compute); });
  document.getElementById('walk').addEventListener('change', e => { walk = e.target.value; spaces.forEach(compute); });
  document.getElementById('copy').addEventListener('click', () => { spaces[1].p = Object.assign({}, spaces[0].p); refresh(spaces[1]); });

  const lg = document.getElementById('legend').getContext('2d');
  for (let x = 0; x < 220; x++) { lg.fillStyle = color(MAXDF * Math.pow(x / 219, 2)); lg.fillRect(x, 0, 1, 14); }
  lg.fillStyle = '#000'; lg.font = '12px system-ui';
  for (const v of [0, 0.01, 0.02, 0.05, 0.1, 0.25]) {
    const x = Math.sqrt(v / MAXDF) * 219;
    lg.textAlign = v === 0 ? 'left' : v === MAXDF ? 'right' : 'center';
    lg.fillText(Math.round(v * 100) + (v === MAXDF ? '%+' : ''), x, 27);
  }

  spaces.forEach(refresh);
})();
