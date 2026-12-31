// לשונית "אור יום": מצלמה, ממשק, שני חלונות להשוואה וטבלת מספרים.
(function () {
  'use strict';
  const DL = window.DL;
  const { L, LEVELS, sensors } = DL.station;
  const { METHODS, COMMON, defaults, build, maxWidth } = DL.methods;
  const KEYS = Object.keys(METHODS);
  const $ = id => document.getElementById(id);
  const GROUPS = [['מהמצגת (1–5)', KEYS.slice(0, 5)], ['לפי ניסויים ומקרים (6–10)', KEYS.slice(5)]];

  const tracer = DL.tracer.create();
  if (!tracer) { $('unsupported').hidden = false; $('app').hidden = true; return; }

  const params = Object.fromEntries(KEYS.map(k => [k, defaults(k)]));
  const view = {
    display: 'render', outdoor: 10000, luxMax: 500, cdMax: 1000, metric: 'lux', udiLo: 100, udiHi: 3000,
    layout: 'pair', mode: 'cut', level: 'platform', sky: 'overcast', season: 0, hour: 12, stops: 6, falseColor: false,
    walk: { x: -3.2, y: 50, yaw: 0, pitch: 0.12 },
    cut: { axis: 'y', offset: 0, az: 0.35, el: 0.16, zoom: 1 },
  };
  const FULL = [640, 440], LOW = [320, 220], TARGET = 700;
  let movedAt = 0;

  // ---------- panes ----------
  const panes = [...document.querySelectorAll('.pane')].map((el, i) => ({
    el, i, method: i ? 'cone' : 'glass', canvas: el.querySelector('canvas'), section: el.querySelector('.section'), note: el.querySelector('.pane-note'),
    controls: el.querySelector('.controls'), select: el.querySelector('.method'),
    scene: null, packed: null, full: tracer.buffer(...FULL), low: tracer.buffer(...LOW), dirty: true,
  }));

  // ---------- all five together: one small view per method, same camera ----------
  const tiles = KEYS.map((key, i) => {
    const group = GROUPS.find(g => g[1][0] === key);
    if (group) $('grid').insertAdjacentHTML('beforeend', `<h3 class="group-head">${group[0]}</h3>`);
    const el = document.createElement('figure');
    el.innerHTML = `<figcaption><span>${METHODS[key].name}</span> <span><button type="button" class="open">פרמטרים</button> <button type="button" data-save="png">PNG</button> <button type="button" data-save="csv">CSV רשת</button></span></figcaption>` +
      `<div class="visual"><canvas width="640" height="440" tabindex="0" aria-label="מודל התחנה: ${METHODS[key].name}"></canvas>` +
      `<canvas class="section" width="640" height="440" role="img" aria-label="חתך התפזרות האור: ${METHODS[key].name}"></canvas></div>`;
    $('grid').append(el);
    el.querySelector('.open').addEventListener('click', () => {       // open this method in window A
      panes[0].select.value = key;
      panes[0].select.dispatchEvent(new Event('change'));
      setLayout('pair');
      panes[0].el.scrollIntoView({ behavior: 'smooth' });
    });
    el.querySelectorAll('[data-save]').forEach(b => b.addEventListener('click', () => save(b.dataset.save, tiles[i])));
    return { el, method: key, canvas: el.querySelector('canvas'), section: el.querySelector('.section'), scene: null, packed: null,
             full: tracer.buffer(480, 330), low: tracer.buffer(240, 165), dirty: true };
  });
  const shown = () => view.layout === 'all' ? tiles : panes;
  let turn = 0;
  // only what is on the screen is computed and drawn
  const onScreen = p => { const r = p.el.getBoundingClientRect(); return r.width > 0 && r.bottom > -100 && r.top < innerHeight + 100; };

  // ---------- light-spread section next to every view ----------
  const sections = {};                       // method -> { sig, image }
  let sjob = null;
  const sectionAxis = key => METHODS[key].axis || view.cut.axis;     // some methods only read along the station
  const sectionSig = key => JSON.stringify([params[key], sectionAxis(key), view.cut.offset]);
  function paintSections() {
    for (const pane of shown()) {
      const ctx = pane.section.getContext('2d'), s = sections[pane.method];
      ctx.clearRect(0, 0, 640, 440);
      if (s) ctx.drawImage(s.image, 0, 0);
      if (!s || s.sig !== sectionSig(pane.method)) {
        ctx.fillStyle = '#543B2B'; ctx.font = '16px SouthWest, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.direction = 'rtl';
        ctx.fillText(`מחשב את החתך…${sjob && sjob.key === pane.method ? ' ' + Math.round(sjob.steps / 0.48) + '%' : ''}`, 320, 40);
      }
    }
  }
  function runSection() {
    if (sjob && sjob.sig !== sectionSig(sjob.key)) { sjob.set.free(); sjob = null; }
    if (!sjob) {
      const pane = shown().find(p => onScreen(p) && (!sections[p.method] || sections[p.method].sig !== sectionSig(p.method)));
      if (!pane || performance.now() < queueAt) return false;
      const key = pane.method, scene = build(key, params[key]);
      const plan = DL.section.plan(scene, params[key], sectionAxis(key), view.cut.offset);
      plan.fibre = METHODS[key].fibre;
      sjob = { key, sig: sectionSig(key), scene, offset: view.cut.offset, packed: tracer.pack(scene), plan, set: tracer.sensorSet(plan.sensors), steps: 0 };
      paintSections();
    }
    for (let i = 0; i < 2 && sjob.steps < 48; i++, sjob.steps++) {
      tracer.step(sjob.set.buf, sjob.packed, { mode: 1, sky: 0, bounces: 5, spp: 4, sensors: sjob.set });
    }
    if (sjob.steps % 16 === 8 || sjob.steps >= 48) {
      const image = (sections[sjob.key] && sections[sjob.key].image) || document.createElement('canvas');
      DL.section.draw(image, sjob.scene, sjob.plan, sjob.set.read());
      sections[sjob.key] = { sig: sjob.steps >= 48 ? sjob.sig : null, image };
      if (sjob.steps >= 48) { sjob.set.free(); sjob = null; }
      paintSections();
    }
    return true;
  }

  // ---------- analysis view: coloured squares on the three floors ----------
  const floors = {};                         // method -> { sig, plan, values }
  let fjob = null;
  const floorSig = key => JSON.stringify(params[key]);
  const floorCanvas = pane => {
    if (!pane.floors) {
      pane.floors = document.createElement('canvas');
      pane.floors.className = 'floors';
      pane.floors.setAttribute('role', 'img');
      pane.floors.width = 1000; pane.floors.height = 1400;
      pane.section.before(pane.floors);
    }
    return pane.floors;
  };
  // ---------- share of the year (UDI) ----------
  const udiOn = () => view.metric === 'udi' && !!DL.climate;
  const suns = {};                           // method -> { sig, values: per sun position }
  const results_udi = {};                    // method -> { sig, values }
  let yjob = null, hoursCache = null;
  const hoursOfYear = () => hoursCache && hoursCache.of === DL.climate ? hoursCache.list : (hoursCache = { of: DL.climate, list: DL.annual.occupied(DL.climate) }).list;
  const sunReady = key => METHODS[key].fibre || (suns[key] && suns[key].sig === floorSig(key));
  function udiOf(key) {                      // null until both parts are finished
    const f = floors[key];
    if (!f || f.sig !== floorSig(key) || !sunReady(key)) return null;
    const sig = JSON.stringify([f.sig, view.udiLo, view.udiHi]);
    if (!results_udi[key] || results_udi[key].sig !== sig) {
      results_udi[key] = { sig, values: DL.annual.udi(hoursOfYear(), f.values, METHODS[key].fibre ? null : suns[key].values, view.udiLo, view.udiHi, METHODS[key].fibre) };
    }
    return results_udi[key].values;
  }
  function sunJob(key) {
    const scene = build(key, params[key]), plan = DL.analysis.plan(scene);
    return { key, sig: floorSig(key), packed: tracer.pack(scene), set: tracer.sensorSet(plan.sensors), list: DL.annual.positions(DL.climate.lat), values: [], steps: 0 };
  }
  function sunStep(j) {                      // one sun position takes 16 steps
    const sun = j.list[j.values.length];
    if (sun[2] > 0.01) {
      tracer.step(j.set.buf, j.packed, { mode: 1, sky: 3, sun, bounces: 5, spp: 4, sensors: j.set });
      if (++j.steps < 16) return false;
      j.values.push(j.set.read().map(v => v / 6));            // 6 = the strength of the sun in the engine
    } else j.values.push(new Array(j.set.list.length).fill(0));
    j.steps = 0;
    j.set.buf.reset();
    return j.values.length === j.list.length;
  }
  function finishSun(j) { suns[j.key] = { sig: j.sig, values: j.values }; j.set.free(); }
  function runSun() {
    if (view.display !== 'analysis' || view.mode !== 'cut' || !udiOn()) return false;
    if (yjob && yjob.sig !== floorSig(yjob.key)) { yjob.set.free(); yjob = null; }
    if (!yjob) {
      const pane = shown().find(p => onScreen(p) && !sunReady(p.method));
      if (!pane || performance.now() < queueAt) return false;
      yjob = sunJob(pane.method);
      paintFloors();
    }
    for (let i = 0; i < 4; i++) {
      if (sunStep(yjob)) { finishSun(yjob); yjob = null; paintFloors(); break; }
      if (yjob.steps === 0 && yjob.values.length % 4 === 0) paintFloors();
    }
    return true;
  }
  const udiText = key => `הערכה · מ-${view.udiLo} עד ${view.udiHi.toLocaleString('en')} לוקס, בשעות 8 עד 18${METHODS[key].fibre ? ' · סיבים: שמש ישירה בלבד' : ''}`;

  const outdoorOf = key => METHODS[key].fibre ? 100000 : view.outdoor;
  const skyText = key => METHODS[key].fibre ? 'שמש ישירה ביום בהיר (הנחה: 100,000 לוקס)' : `שמיים מעוננים, ${view.outdoor.toLocaleString('en')} לוקס בחוץ (הנחה)`;
  function paintFloors() {
    if (view.display !== 'analysis' || view.mode !== 'cut') return;
    for (const pane of shown()) {
      const c = floorCanvas(pane), f = floors[pane.method], m = METHODS[pane.method];
      const stale = !f || f.sig !== floorSig(pane.method);
      c.setAttribute('aria-label', `רשת אור ברצפות: ${m.name}`);
      const state = stale ? ` · מחשב…${fjob && fjob.key === pane.method ? ' ' + Math.round(fjob.steps / 0.64) + '%' : ''}` : '';
      const year = udiOn() ? udiOf(pane.method) : null;
      if (udiOn() && f && !year) {
        const ctx = c.getContext('2d');
        c.width = 1000; c.height = 1400;
        ctx.fillStyle = DL.colors.ink; ctx.font = '28px SouthWest, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.direction = 'rtl';
        const part = yjob && yjob.key === pane.method ? ' ' + Math.round(100 * yjob.values.length / yjob.list.length) + '%' : '';
        ctx.fillText(`${m.name}: מחשב אחוז מהשנה…${part}`, c.width / 2, 60);
      } else if (year) {
        DL.analysis.draw(c, f.plan, year, { udi: true, title: m.name, subtitle: udiText(pane.method), legend: view.layout !== 'all' });
      } else if (f) {
        DL.analysis.draw(c, f.plan, f.values, {
          outdoor: outdoorOf(pane.method), max: view.luxMax, title: m.name + state, subtitle: skyText(pane.method), legend: view.layout !== 'all',
        });
      } else {
        const ctx = c.getContext('2d');
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.fillStyle = DL.colors.ink; ctx.font = '28px SouthWest, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.direction = 'rtl';
        ctx.fillText(`${m.name}: מחשב את רשת הרצפות…`, c.width / 2, 60);
      }
    }
  }
  function runFloors() {
    if (view.display !== 'analysis' || view.mode !== 'cut') return false;
    if (fjob && fjob.sig !== floorSig(fjob.key)) { fjob.set.free(); fjob = null; }
    if (!fjob) {
      const pane = shown().find(p => onScreen(p) && (!floors[p.method] || floors[p.method].sig !== floorSig(p.method)));
      if (!pane || performance.now() < queueAt) return false;
      const key = pane.method, scene = build(key, params[key]), plan = DL.analysis.plan(scene);
      fjob = { key, sig: floorSig(key), plan, packed: tracer.pack(scene), set: tracer.sensorSet(plan.sensors), steps: 0 };
    }
    for (let i = 0; i < 2 && fjob.steps < 64; i++, fjob.steps++) {
      tracer.step(fjob.set.buf, fjob.packed, { mode: 1, sky: 0, bounces: 5, spp: 4, sensors: fjob.set });
    }
    if (fjob.steps % 16 === 8 || fjob.steps >= 64) {
      floors[fjob.key] = { sig: fjob.steps >= 64 ? fjob.sig : null, plan: fjob.plan, values: fjob.set.read() };
      if (fjob.steps >= 64) { fjob.set.free(); fjob = null; }
      paintFloors();
    }
    return true;
  }

  // ---------- analysis at eye level: grey picture next to luminance ----------
  const eyeView = () => view.display === 'analysis' && view.mode === 'walk';
  function eyeCanvases(pane) {
    if (!pane.eye) {
      const box = document.createElement('div');
      box.className = 'eyes';
      pane.eye = ['תמונה אפורה', 'בהירות בצבע'].map(name => {
        const c = document.createElement('canvas');
        c.width = FULL[0]; c.height = FULL[1]; c.tabIndex = 0;
        c.setAttribute('aria-label', `${name}, מבט בגובה העין`);
        box.append(c); attach(c);
        return c;
      });
      pane.section.before(box);
      pane.dirty = true;
    }
    return pane.eye;
  }
  function drawEye(pane, buf, exposure, legend) {
    const [gray, lum] = eyeCanvases(pane), fibre = METHODS[pane.method].fibre;
    // fibres only work in direct sun (assumed 100,000 lux, 6 units in the engine); the rest under an overcast sky
    const scale = fibre ? 100000 / 6 : view.outdoor;
    const g = gray.getContext('2d'), c = lum.getContext('2d');
    g.drawImage(tracer.present(buf, exposure, { mode: 1 }), 0, 0, FULL[0], FULL[1]);
    c.drawImage(tracer.present(buf, exposure, { mode: 2, scale, max: view.cdMax }), 0, 0, FULL[0], FULL[1]);
    const tag = (ctx, text, x, y) => {
      ctx.font = '17px SouthWest, system-ui, sans-serif'; ctx.direction = 'rtl'; ctx.textAlign = 'right';
      const w = ctx.measureText(text).width;
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(x - w - 6, y - 17, w + 12, 23);
      ctx.fillStyle = DL.colors.ink; ctx.fillText(text, x, y);
    };
    const where = `${LEVELS[view.level].name} · ${Math.round(view.walk.y)} מ' מתחילת התחנה`;
    tag(g, METHODS[pane.method].name, FULL[0] - 14, 26);
    tag(g, where, FULL[0] - 14, FULL[1] - 14);
    tag(c, fibre ? 'שמש ישירה, 100,000 לוקס (הנחה)' : `מעונן, ${view.outdoor.toLocaleString('en')} לוקס בחוץ (הנחה)`, FULL[0] - 14, 26);
    if (view.layout === 'all' && !legend) return;
    const n = DL.colors.ramp.length;
    c.direction = 'ltr'; c.textAlign = 'left'; c.font = '14px system-ui';
    c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(8, 8, 86, n * 22 + 30);
    c.fillStyle = DL.colors.ink; c.fillText('cd/m²', 14, 26);
    for (let i = 0; i < n; i++) {
      const y = 34 + (n - 1 - i) * 22, from = view.cdMax * Math.pow(10, -3 * (1 - i / n));
      c.fillStyle = DL.colors.ramp[i]; c.fillRect(14, y, 22, 22);
      c.fillStyle = DL.colors.ink;
      c.fillText(i === 0 ? `< ${+(view.cdMax * Math.pow(10, -2.7)).toPrecision(2)}` : (i === n - 1 ? '≥ ' : '') + String(+from.toPrecision(2)), 42, y + 16);
    }
  }

  // ---------- numbers for all methods ----------
  const results = {}, queue = new Set(KEYS);
  let job = null, queueAt = 0;

  function startJob() {
    const key = queue.values().next().value;
    queue.delete(key);
    const scene = build(key, params[key]);
    job = { key, scene, packed: tracer.pack(scene), set: null, steps: 0 };
    // the same squares as the analysis view, so the table and the grid agree
    const grid = DL.analysis.plan(scene);
    job.set = tracer.sensorSet(grid.sensors.map((q, k) => Object.assign({ set: grid.cells[k].lv }, q)).concat(sensors(view.level).filter(q => q.set === 'eye')));
  }
  function runJob() {
    if (!job) { if (!queue.size || performance.now() < queueAt) return; startJob(); }
    for (let i = 0; i < 2 && job.steps < 64; i++, job.steps++) {
      tracer.step(job.set.buf, job.packed, { mode: 1, sky: 0, bounces: 5, spp: 4, sensors: job.set });
    }
    if (job.steps === 16 || job.steps >= 64) summarise(job);
    if (job.steps >= 64) { job.set.free(); job = null; }
    const done = KEYS.length - queue.size - (job ? 1 - job.steps / 64 : 0);
    $('progress').textContent = job || queue.size ? `מחשב מספרים… ${Math.round(100 * done / KEYS.length)}%${job ? ' (' + METHODS[job.key].name + ')' : ''}` : '';
    $('csvTable').disabled = !!(job || queue.size);
  }
  function summarise(j) {
    const v = j.set.read(), by = {};
    j.set.list.forEach((s, i) => (by[s.set] || (by[s.set] = [])).push({ v: v[i], s: s.s }));
    const stat = a => ({ mean: a.reduce((t, q) => t + q.v, 0) / a.length, max: Math.max(...a.map(q => q.v)),
                         lit: a.filter(q => q.v >= 0.02).length / a.length });
    results[j.key] = { concourse: stat(by.concourse), platform: stat(by.platform), eye: stat(by.eye), line: by.eye, area: j.scene.area, final: j.steps >= 64 };
    table(); chart();
  }
  const pct = v => (100 * v).toFixed(v < 0.0995 ? (v < 0.00995 ? 2 : 1) : 0) + '%';
  // [title, number to sort and colour by, text]
  const COLS = [
    ['קונקורס: ממוצע', r => r.concourse.mean, pct], ['קונקורס: שטח עם 2% ומעלה', r => r.concourse.lit, v => Math.round(v * 100) + '%'],
    ['רציף: ממוצע', r => r.platform.mean, pct], ['רציף: הנקודה הבהירה', r => r.platform.max, pct],
    ['רציף: שטח עם 2% ומעלה', r => r.platform.lit, v => Math.round(v * 100) + '%'],
    ['בגובה העין: ממוצע', r => r.eye.mean, pct], ['בגובה העין: שיא', r => r.eye.max, pct],
    ['פתח / איסוף ברחוב', r => r.area, v => Math.round(v) + ' מ"ר', 'plain'],
    ['רציף: לוקס לכל 100 מ"ר פתח', (r, k) => METHODS[k].fibre || !r.area ? null : r.platform.mean * view.outdoor / r.area * 100, v => v.toFixed(v < 10 ? 1 : 0)],
  ];
  let sort = null, saved = null;
  const value = (col, key) => results[key] ? COLS[col][1](results[key], key) : null;
  const short = key => saved && results[key] && results[key].area < 185;     // cannot open 200 m2
  function table() {
    const keys = [...KEYS];
    // fibres stay at the bottom: their numbers are not on the same scale
    if (sort) keys.sort((a, b) => !!METHODS[a].fibre - !!METHODS[b].fibre || sort.dir * ((value(sort.col, a) ?? -1) - (value(sort.col, b) ?? -1)));
    // colours compare the overcast methods with each other; fibres are measured against the sun
    const top = COLS.map((c, i) => Math.max(1e-9, ...KEYS.filter(k => !METHODS[k].fibre).map(k => value(i, k) || 0)));
    let html = '<tr><th><button type="button" data-sort="-1">שיטה</button></th>' + COLS.map((c, i) =>
      `<th aria-sort="${sort && sort.col === i ? (sort.dir < 0 ? 'descending' : 'ascending') : 'none'}"><button type="button" data-sort="${i}">${c[0]}${sort && sort.col === i ? (sort.dir < 0 ? ' ▼' : ' ▲') : ''}</button></th>`).join('') + '</tr>';
    for (const key of keys) {
      const on = panes.findIndex(p => p.method === key), fibre = METHODS[key].fibre;
      html += `<tr class="${on >= 0 ? 'on on' + on : ''}"><th>${METHODS[key].name}${fibre ? ' *' : ''}${on >= 0 ? ` <small>חלון ${on ? 'ב' : 'א'}</small>` : ''}${short(key) ? ' <small class="short">לא מגיע ל-200 מ"ר</small>' : ''}</th>` +
        COLS.map((c, i) => {
          if (!results[key]) return '<td>…</td>';
          const v = value(i, key);
          if (v === null) return '<td>—</td>';
          if (fibre || c[3]) return `<td>${c[2](v)}</td>`;
          const t = v / top[i];
          return `<td style="background:${DL.colors.hex(t)};color:${t < 0.6 ? '#fff' : DL.colors.ink}">${c[2](v)}</td>`;
        }).join('') + '</tr>';
    }
    $('compare').innerHTML = html;
  }

  // the same opening area for everyone, as far as each method can
  const OPEN200 = {
    trench: () => ({ W: 10, len: 20 }), glass: () => ({ W: 10, len: 20 }), cone: () => ({ top: 16 }), mesh: () => ({ D: 16 }),
    top: p => ({ slit: { sw: 2, sl: 100 }, oculus: { od: 10 }, strips: { gw: 1, gl: 10, gn: 8 }, grid: { rows: 4, per: 28, hd: 1.5, hs: 2 } })[p.type],
    shanghai: () => ({ type: 'spread', n: 6, w: 3.5, ratio: 2.75, gap: 15 }), mdlp: () => ({ D: 8 }),
    anidolic: () => ({ W: 9, h: 2.4, accept: 25 }), lowline: () => ({ dc: 8, n: 4 }), ntu: () => ({ db: 0.8, n: 400 }),
  };
  function apply(next) {
    KEYS.forEach(k => Object.assign(params[k], next(k)));
    KEYS.forEach(changed);
    panes.forEach(syncControls);
  }
  function open200() {
    if (!saved) saved = Object.fromEntries(KEYS.map(k => [k, Object.assign({}, params[k])]));
    $('restore').hidden = false;
    apply(k => OPEN200[k](params[k]));
  }
  function restore() {
    const back = saved;
    saved = null;
    $('restore').hidden = true;
    apply(k => back[k]);
  }

  // ---------- one shared legend when all methods are shown ----------
  function sharedLegend() {
    const eye = view.mode === 'walk', n = DL.colors.ramp.length;
    const year = !eye && udiOn();
    const label = i => year ? i * 100 / n + '%' : eye ? +(view.cdMax * Math.pow(10, -3 * (1 - i / n))).toPrecision(2) : Math.round(view.luxMax * i / n);
    $('sharedLegend').innerHTML = `<b>${eye ? 'cd/m²' : year ? 'אחוז מהשעות' : 'לוקס'}</b><span class="steps">` +
      DL.colors.ramp.map((c, i) => `<span><i style="background:${c}"></i>${i === n - 1 ? '≥' : ''}${i === 0 ? (year ? '0%' : 0) : label(i)}</span>`).join('') + '</span>';
  }

  // ---------- export ----------
  // finish a calculation now, so that the file never holds a half-computed picture
  function floorsOf(key) {
    const f = floors[key];
    if (f && f.sig === floorSig(key)) return f;
    const scene = build(key, params[key]), plan = DL.analysis.plan(scene), packed = tracer.pack(scene), set = tracer.sensorSet(plan.sensors);
    for (let i = 0; i < 64; i++) tracer.step(set.buf, packed, { mode: 1, sky: 0, bounces: 5, spp: 4, sensors: set });
    floors[key] = { sig: floorSig(key), plan, values: set.read() };
    set.free();
    return floors[key];
  }
  function sectionImage(key, zoom) {
    const scene = build(key, params[key]), plan = DL.section.plan(scene, params[key], sectionAxis(key), view.cut.offset);
    plan.fibre = METHODS[key].fibre;
    const packed = tracer.pack(scene), set = tracer.sensorSet(plan.sensors), image = document.createElement('canvas');
    for (let i = 0; i < 48; i++) tracer.step(set.buf, packed, { mode: 1, sky: 0, bounces: 5, spp: 4, sensors: set });
    DL.section.draw(image, scene, plan, set.read(), zoom);
    set.free();
    return image;
  }
  const paramText = key => METHODS[key].params.concat(COMMON).filter(d => !d.show || d.show(params[key])).map(d => {
    const v = params[key][d.k];
    return `${d.label}: ${d.options ? d.options[v] : d.unit === '%' ? Math.round(v * 100) + '%' : v + d.unit}`;
  }).join(' · ');
  const MODEL = 'מודל סכמטי של התחנה לפי תת"ל 101/א. אור בדגימת קרניים, בלי תאורה מלאכותית, לכלוך או ריהוט. לא נבדק מול Radiance או מדידה.';
  const day = () => new Date().toISOString().slice(0, 10);

  function exportPng(pane) {
    const key = pane.method, m = METHODS[key], grid = view.display === 'analysis' && view.mode === 'cut';
    let items, kind, sky;
    if (grid) {
      const f = floorsOf(key), c = document.createElement('canvas'), year = udiOn() ? yearOf(key) : null;
      DL.analysis.draw(c, f.plan, year || f.values, { udi: !!year, outdoor: outdoorOf(key), max: view.luxMax, title: '', subtitle: '', k: 1.5 });
      items = [{ canvas: c, width: 1500 }, { canvas: sectionImage(key, 2), width: 940 }];
      kind = year ? 'אחוז מהשנה (UDI), הערכה' : 'אור על הרצפות (לוקס)';
      sky = year ? `אחוז מהשעות ב-${udiText(key)}. אור מפוזר לפי מקדם אור היום, שמש ישירה ב-24 מיקומים. ${DL.climate.source}` : skyText(key);
    } else if (eyeView()) {
      if (!pane.eye || pane.dirty || Math.max(pane.full.frames, 0) < 100) return 'התמונה עוד מתחדדת, נסו שוב בעוד כמה שניות';
      drawEye(pane, pane.full, Math.pow(2, view.stops), true);       // the file needs its own legend
      items = pane.eye.map(c => ({ canvas: c, width: 1220 })).concat({ canvas: sectionImage(key, 2), width: 1220 });
      kind = 'בגובה העין: תמונה אפורה ובהירות (cd/m²)'; sky = skyText(key);
    } else {
      items = [{ canvas: pane.canvas, width: 1220 }, { canvas: sectionImage(key, 2), width: 1220 }];
      kind = 'הדמיה וחתך'; sky = view.sky === 'sun' ? 'ההדמיה: שמיים בהירים עם שמש (הערכה)' : 'שמיים מעוננים';
    }
    const blocks = [{ head: 'פרמטרים', text: paramText(key) },
      { head: 'הנחות', text: `${sky}. ${MODEL} בחתך הצבע הוא אחוז מהאור בחוץ, בסולם לוגריתמי.` }];
    if (m.src) blocks.push({ head: 'מקור והנחות השיטה', text: `${m.src} הנחה שלי: ${m.assume} ${m.url}` });
    DL.export.png(DL.export.page({ title: m.name, subtitle: `תחנת רמלה מרכז · ${kind}`, items, blocks }), `ramla-light-${key}-${day()}.png`);
    return '';
  }

  function yearOf(key) {                     // finish now, for the export
    floorsOf(key);
    if (!sunReady(key)) { const j = sunJob(key); while (!sunStep(j)); finishSun(j); }
    return udiOf(key);
  }

  function csvGrid(key) {
    const f = floorsOf(key), outdoor = outdoorOf(key);
    const rows = [['שיטה', 'מפלס', 'x (מ\')', 'y (מ\')', 'מקדם אור יום %', 'לוקס']];
    const year = DL.climate ? yearOf(key) : null;
    if (year) rows[0].push('UDI % (הערכה)');
    f.plan.cells.forEach((c, i) => rows.push([METHODS[key].name, LEVELS[c.lv].name, ((c.x0 + c.x1) / 2).toFixed(2), ((c.y0 + c.y1) / 2).toFixed(2),
      (100 * f.values[i]).toFixed(4), (f.values[i] * outdoor).toFixed(1)].concat(year ? [(100 * year[i]).toFixed(1)] : [])));
    if (year) rows.push([], ['UDI', udiText(key)], ['נתוני אקלים', DL.climate.source]);
    rows.push([], ['פרמטרים', paramText(key)], ['הנחות', `${skyText(key)}. ${MODEL}`]);
    DL.export.csv(rows, `ramla-grid-${key}-${day()}.csv`);
  }

  function csvTable() {
    const rows = [['שיטה'].concat(COLS.map(c => c[0]), 'פרמטרים')];
    for (const key of KEYS) {
      rows.push([METHODS[key].name].concat(COLS.map((c, i) => {
        const v = value(i, key);
        if (v === null) return '';
        return i === 7 ? v.toFixed(1) : i === 8 ? v.toFixed(2) : (100 * v).toFixed(3);
      }), paramText(key)));
    }
    rows.push([], ['יחידות', 'ערכי האור והשטח המואר באחוזים; פתח במ"ר; העמודה האחרונה בלוקס'],
      ['הנחות', `שמיים מעוננים, ${view.outdoor} לוקס בחוץ. ${MODEL} בשיטות הסיבים (9, 10) האחוז הוא מאור השמש הישיר, ואינו בר השוואה לאחרות.`]);
    DL.export.csv(rows, `ramla-methods-${day()}.csv`);
  }

  function save(kind, pane) {
    $('saveNote').textContent = '';
    const problem = kind === 'png' ? exportPng(pane) : csvGrid(pane.method);
    if (problem) $('saveNote').textContent = problem;
  }
  function chart() {
    const c = $('eyeChart'), ctx = c.getContext('2d'), w = c.width, h = c.height, l = 70, r = 45, t = 24, b = 46;
    ctx.clearRect(0, 0, w, h);
    const lines = panes.map(p => results[p.method] && results[p.method].line);
    const ymax = Math.max(0.005, ...lines.filter(Boolean).flat().map(q => q.v)) * 1.1;
    const X = s => l + s / L.len * (w - l - r), Y = v => h - b - v / ymax * (h - t - b);
    ctx.font = '20px SouthWest, system-ui, sans-serif'; ctx.fillStyle = '#543B2B'; ctx.strokeStyle = '#D6D5D1'; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const v = ymax * i / 4;
      ctx.beginPath(); ctx.moveTo(l, Y(v)); ctx.lineTo(w - r, Y(v)); ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillText(pct(v), l - 8, Y(v) + 6);
    }
    ctx.textAlign = 'center';
    for (let s = 0; s <= L.len; s += 25) ctx.fillText(s + ' מ\'', X(s), h - 16);
    lines.forEach((pts, i) => {
      if (!pts) return;
      ctx.strokeStyle = ctx.fillStyle = i ? '#F037B0' : '#543B2B'; ctx.lineWidth = 3; ctx.beginPath();
      pts.forEach((q, j) => j ? ctx.lineTo(X(q.s), Y(q.v)) : ctx.moveTo(X(q.s), Y(q.v)));
      ctx.stroke(); ctx.textAlign = 'right';
      ctx.fillText(`חלון ${i ? 'ב' : 'א'}: ${METHODS[panes[i].method].name}`, w - r, t + i * 24);
    });
  }

  // ---------- controls ----------
  function buildControls(pane) {
    const key = pane.method, p = params[key];
    pane.controls.innerHTML = '';
    pane.rows = [];
    let box = pane.controls;
    for (const d of METHODS[key].params.concat(COMMON)) {
      if (d === COMMON[0]) {
        pane.controls.insertAdjacentHTML('beforeend', '<details class="common"><summary>משותף: מיקום, עומק וחומרים</summary><div class="controls"></div></details>');
        box = pane.controls.querySelector('.common .controls');
      }
      const row = document.createElement('label'); row.className = 'ctl';
      row.innerHTML = `<span>${d.label}</span>`;
      let input, out = null;
      if (d.options) {
        input = document.createElement('select');
        for (const [v, n] of Object.entries(d.options)) input.add(new Option(n, v));
        row.append(input);
      } else {
        input = document.createElement('input');
        Object.assign(input, { type: 'range', min: d.min, max: d.max, step: d.step });
        out = document.createElement('output');
        row.append(input, out);
      }
      input.value = p[d.k];
      input.addEventListener('input', () => {
        p[d.k] = d.options ? input.value : Number(input.value);
        changed(key);
      });
      box.append(row);
      pane.rows.push({ d, row, input, out });
    }
  }
  function syncControls(pane) {
    const p = params[pane.method];
    for (const { d, row, input, out } of pane.rows) {
      input.value = p[d.k];
      row.hidden = !!d.show && !d.show(p);
      if (out) out.textContent = d.unit === '%' ? Math.round(p[d.k] * 100) + '%' : p[d.k] + d.unit;
    }
    const m = METHODS[pane.method];
    const notes = [m.cases ? 'תקדימים: ' + m.cases : ''];
    const width = pane.method === 'trench' || pane.method === 'glass' ? p.W : pane.method === 'cone' ? p.bot : pane.method === 'mesh' ? p.D : 0;
    if (width > maxWidth(p.level)) notes.push('מתחת לקונקורס הפתח בתקרה מוגבל ל-10 מ\', כדי לעבור בין המנהרות.');
    const open = !!pane.note.querySelector('details[open]');
    pane.note.textContent = notes.filter(Boolean).join(' · ');
    if (m.src) {
      const extra = m.fibre ? '<br><b>שימו לב:</b> בשמיים מעוננים אין כאן אור, כי ריכוז עובד רק בשמש ישירה. כדי לראות תמונה בוחרים "בהירים עם שמש". המספרים והחתך הם אחוז מאור השמש הישיר.' : '';
      pane.note.insertAdjacentHTML('beforeend', `<details class="src"${open ? ' open' : ''}><summary>מקור והנחות</summary><b>מהמקור:</b> ${m.src}<br><b>הנחה שלי:</b> ${m.assume} <a href="${m.url}" target="_blank" rel="noopener">למקור</a>${extra}</details>`);
    }
  }

  function rebuild(pane) {
    pane.scene = build(pane.method, params[pane.method]);
    pane.packed = tracer.pack(pane.scene);
    pane.dirty = true;
  }
  function changed(key) {
    for (const pane of panes) if (pane.method === key) { syncControls(pane); rebuild(pane); }
    tiles.filter(t => t.method === key).forEach(rebuild);
    queue.add(key); queueAt = performance.now() + 500;
    if (job && job.key === key) { job.set.free(); job = null; }
    delete results[key]; $('csvTable').disabled = true; table();
    movedAt = performance.now();
  }
  const redraw = () => { [...panes, ...tiles].forEach(p => { p.dirty = true; }); movedAt = performance.now(); };

  // ---------- camera ----------
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
  const scale = (a, k) => a.map(v => v * k);

  function camera(pane) {
    const aspect = FULL[1] / FULL[0];
    let eye, fwd, tan, cut = null;
    if (view.mode === 'walk') {
      const w = view.walk;
      eye = [w.x, w.y, LEVELS[view.level].z + 1.6];
      fwd = [Math.sin(w.yaw) * Math.cos(w.pitch), Math.cos(w.yaw) * Math.cos(w.pitch), Math.sin(w.pitch)];
      tan = Math.tan(40 * Math.PI / 180);
    } else {
      const c = view.cut, { az, el } = c;
      let target, dir, dist;
      if (c.axis === 'y') {
        const at = DL.section.centre(pane.scene, params[pane.method]) + c.offset;
        target = [0, at, 57]; dist = 108 * c.zoom;
        dir = [Math.sin(az) * Math.cos(el), -Math.cos(az) * Math.cos(el), Math.sin(el)];
        cut = { axis: 1, value: at };
      } else {
        target = [0, 75, 56]; dist = 200 * c.zoom;
        dir = [Math.cos(az) * Math.cos(el), Math.sin(az) * Math.cos(el), Math.sin(el)];
        cut = { axis: 2, value: c.offset * 0.2 };
      }
      eye = target.map((v, i) => v + dir[i] * dist);
      fwd = scale(dir, -1);
      tan = Math.tan(19 * Math.PI / 180);
    }
    if (cut) cut.hideGround = !$('soil').checked;
    const r = norm(cross(fwd, [0, 0, 1])), u = cross(r, fwd);
    return { eye, fwd, right: scale(r, tan), up: scale(u, tan * aspect), r, u, tan, aspect, cut };
  }

  function sunDir() {
    const rad = Math.PI / 180, lat = 31.93 * rad, dec = view.season * rad, H = (view.hour - 12) * 15 * rad;
    const east = -Math.cos(dec) * Math.sin(H), north = Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * Math.cos(dec) * Math.cos(H);
    const up = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H);
    return [east * 0.7806 - north * 0.6251, east * 0.6251 + north * 0.7806, up];
  }

  // ---------- drawing over the image: levels, tunnels, canopy ----------
  function overlay(ctx, pane, cam) {
    const [w, h] = FULL;
    const project = p => {
      const v = sub(p, cam.eye), z = dot(v, cam.fwd);
      return z <= 0.5 ? null : [w / 2 + dot(v, cam.r) / z / cam.tan * w / 2, h / 2 - dot(v, cam.u) / z / (cam.tan * cam.aspect) * h / 2];
    };
    const line = pts => {
      ctx.beginPath();
      pts.map(project).forEach((q, i) => q && (i ? ctx.lineTo(...q) : ctx.moveTo(...q)));
      ctx.stroke();
    };
    const label = (text, p, align) => {
      const q = project(p); if (!q) return;
      ctx.textAlign = align || 'right';
      const tw = ctx.measureText(text).width, x = align === 'left' ? q[0] : q[0] - tw;
      ctx.fillStyle = 'rgba(255,255,255,.82)'; ctx.fillRect(x - 3, q[1] - 11, tw + 6, 15);
      ctx.fillStyle = '#000'; ctx.fillText(text, q[0], q[1]);
    };
    ctx.font = '12px SouthWest, system-ui, sans-serif'; ctx.direction = 'rtl';
    if (view.mode === 'walk') {
      label(`${LEVELS[view.level].name} ${DL.levelText(LEVELS[view.level].z, pane.scene.ground)} · ${Math.round(view.walk.y)} מ' מתחילת התחנה`, null || [
        cam.eye[0] + cam.fwd[0] * 5 - cam.r[0] * cam.tan * 4.6 - cam.u[0] * cam.tan * cam.aspect * 4.6,
        cam.eye[1] + cam.fwd[1] * 5 - cam.r[1] * cam.tan * 4.6 - cam.u[1] * cam.tan * cam.aspect * 4.6,
        cam.eye[2] + cam.fwd[2] * 5 - cam.r[2] * cam.tan * 4.6 - cam.u[2] * cam.tan * cam.aspect * 4.6], 'left');
      return;
    }
    const s = pane.scene, p = params[pane.method], cross_ = view.cut.axis === 'y', at = cam.cut.value;
    const onCut = (a, z) => cross_ ? [a, at, z] : [at, a, z];
    const marks = [['רחוב', s.ground], ['גג התחנה', L.roof], ['קונקורס', L.concourse], ['קומת ביניים', L.mezz], ['רציף', L.platform], ['תחתית', L.bottom]];
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 0.8; ctx.setLineDash([4, 4]);
    for (const [name, z] of marks) {
      line(cross_ ? [onCut(-21, z), onCut(-13.2, z)] : [onCut(10, z), onCut(26, z)]);
      label(`${name} ${DL.levelText(z, s.ground)}`, onCut(cross_ ? -21 : 10, z), cross_ ? 'right' : 'left');
    }
    ctx.setLineDash([]);
    if (s.duct) {                                               // outline of the mirrored duct
      const d = s.duct;
      ctx.strokeStyle = '#2E78C8'; ctx.lineWidth = 1.2;
      for (const x of [-d.x, d.x]) line([[x, d.y0, d.z0], [x, d.y1, d.z0], [x, d.y1, d.z1], [x, d.y0, d.z1], [x, d.y0, d.z0]]);
      for (const y of [d.y0, d.y1]) for (const z of [d.z0, d.z1]) line([[-d.x, y, z], [d.x, y, z]]);
    }
    ctx.strokeStyle = '#2E78C8'; ctx.lineWidth = 3;
    for (const l of s.lamps || []) line(cross_ ? [[l.x - l.r, l.y, l.z], [l.x + l.r, l.y, l.z]] : [[0, l.y - l.r, l.z], [0, l.y + l.r, l.z]]);
    if (cross_) {
      ctx.strokeStyle = '#000'; ctx.lineWidth = 1.2;
      for (const x of [-L.track, L.track]) line(Array.from({ length: 33 }, (_, i) => onCut(x + L.tubeR * Math.cos(i / 16 * Math.PI), L.tubeZ + L.tubeR * Math.sin(i / 16 * Math.PI))));
      label(`עומק הרציף ${(s.ground - L.platform).toFixed(1)} מ'`, onCut(21, (s.ground + L.platform) / 2), 'right');
      ctx.strokeStyle = '#F037B0'; ctx.lineWidth = 1; line([onCut(17, s.ground), onCut(17, L.platform)]);
    }
    if (s.canopy.shape >= 0) for (const r of s.portals) {       // glass roof above street level
      const g = s.ground, hh = s.canopy.h;
      if (cross_ && Math.abs(at - r.cy) > r.hy + 1) continue;
      ctx.strokeStyle = '#2E78C8'; ctx.lineWidth = 1.6;
      if (cross_) {
        const y = Math.max(r.cy - r.hy, Math.min(at, r.cy + r.hy));
        if (s.canopy.shape === 1) line(Array.from({ length: 21 }, (_, i) => { const u = i / 10 - 1; return [r.cx + u * r.hx, y, g + hh * (1 - u * u)]; }));
        else line([[r.cx - r.hx, y, g], [r.cx, y, g + hh], [r.cx + r.hx, y, g]]);
      } else {
        const z = g + hh, inset = s.canopy.shape === 2 ? r.hy : 0;
        line([[0, r.cy - r.hy, g], [0, r.cy - r.hy + inset, z], [0, r.cy + r.hy - inset, z], [0, r.cy + r.hy, g]]);
      }
    }
    label(`${METHODS[pane.method].name} · ${p.level === 'platform' ? 'עד הרציף' : p.level === 'mezz' ? 'עד קומת הביניים' : 'עד הקונקורס'}`, onCut(0, s.ground + 16), 'right');
  }

  // ---------- render loop ----------
  function frame() {
    requestAnimationFrame(frame);
    if (tracer.lost()) { $('progress').textContent = 'כרטיס המסך איבד את החיבור. צריך לרענן את הדף.'; return; }
    const moving = performance.now() - movedAt < 180;
    const exposure = Math.pow(2, view.stops);
    const eye = eyeView();
    if (eye) shown().forEach(eyeCanvases);
    const list = view.display === 'analysis' && !eye ? [] : shown().filter(onScreen);
    turn = (turn + 1) % (list.length || 1);
    for (const [index, pane] of list.entries()) {
      // the views take turns while nothing moves, to stay responsive
      if (view.layout === 'all' && !moving && !pane.dirty && index !== turn) continue;
      const buf = moving ? pane.low : pane.full;
      if (pane.dirty) { pane.full.reset(); pane.low.reset(); pane.dirty = false; }
      if (!moving && buf.frames >= TARGET) continue;
      const cam = camera(pane);
      if (eye) {                              // the raw light, without the reading light or tone clipping
        const fibre = METHODS[pane.method].fibre;
        tracer.step(buf, pane.packed, { mode: 0, camera: cam, cut: null, sky: fibre ? 2 : 0, sun: fibre ? sunDir() : [0, 0, 1],
          exposure: 64, aux: 0, falseColor: false, bounces: moving ? 2 : 5 });
        drawEye(pane, buf, exposure);
        continue;
      }
      tracer.step(buf, pane.packed, {
        mode: 0, camera: cam, cut: cam.cut, sky: view.sky === 'sun' ? 2 : 0, sun: sunDir(), exposure,
        aux: view.mode === 'cut' && $('aux').checked && !view.falseColor ? 0.12 : 0,
        falseColor: view.falseColor, bounces: moving ? 2 : 5,
      });
      const ctx = pane.canvas.getContext('2d');
      ctx.drawImage(tracer.present(buf, exposure), 0, 0, FULL[0], FULL[1]);
      overlay(ctx, pane, cam);
    }
    if (!moving && !runFloors() && !runSun() && !runSection()) runJob();
  }

  // ---------- input ----------
  function step(forward, side) {
    const w = view.walk, half = LEVELS[view.level].halfWalk;
    w.x = Math.max(-half, Math.min(half, w.x + Math.sin(w.yaw) * forward + Math.cos(w.yaw) * side));
    w.y = Math.max(1, Math.min(L.len - 1, w.y + Math.cos(w.yaw) * forward - Math.sin(w.yaw) * side));
    redraw();
  }
  function attach(c) {
    let last = null;
    c.addEventListener('pointerdown', e => { last = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); c.focus({ preventScroll: true }); });
    c.addEventListener('pointerup', () => { last = null; });
    c.addEventListener('pointercancel', () => { last = null; });
    c.addEventListener('pointermove', e => {
      if (!last) return;
      const dx = e.clientX - last[0], dy = e.clientY - last[1];
      last = [e.clientX, e.clientY];
      if (view.mode === 'walk') {
        view.walk.yaw -= dx * 0.004;
        view.walk.pitch = Math.max(-1.3, Math.min(1.45, view.walk.pitch + dy * 0.004));
      } else {
        view.cut.az = Math.max(-1.1, Math.min(1.1, view.cut.az - dx * 0.006));
        view.cut.el = Math.max(-0.1, Math.min(1.2, view.cut.el + dy * 0.006));
      }
      redraw();
    });
    c.addEventListener('wheel', e => {
      if (view.mode !== 'cut') return;
      e.preventDefault();
      view.cut.zoom = Math.max(0.35, Math.min(2.2, view.cut.zoom * Math.exp(e.deltaY * 0.001)));
      redraw();
    }, { passive: false });
    c.addEventListener('keydown', e => {
      const m = { ArrowUp: [2, 0], KeyW: [2, 0], ArrowDown: [-2, 0], KeyS: [-2, 0], ArrowLeft: [0, -1], KeyA: [0, -1], ArrowRight: [0, 1], KeyD: [0, 1] }[e.code];
      if (m && view.mode === 'walk') { e.preventDefault(); step(...m); }
    });
  }
  [...panes, ...tiles].forEach(p => attach(p.canvas));
  function setLayout(layout) {
    view.layout = layout;
    syncBar(); redraw(); paintSections(); paintFloors();
  }
  document.querySelectorAll('[data-layout]').forEach(b => b.addEventListener('click', () => setLayout(b.dataset.layout)));
  for (const pane of panes) {
    for (const [label, keys] of GROUPS) {
      const group = document.createElement('optgroup');
      group.label = label;
      keys.forEach(k => group.append(new Option(METHODS[k].name, k)));
      pane.select.append(group);
    }
    pane.select.value = pane.method;
    pane.el.querySelectorAll('[data-save]').forEach(b => b.addEventListener('click', () => save(b.dataset.save, pane)));
    pane.select.addEventListener('change', () => {
      pane.method = pane.select.value;
      buildControls(pane); syncControls(pane); rebuild(pane); table(); chart(); paintSections(); paintFloors();
      movedAt = performance.now();
    });
  }
  document.querySelectorAll('[data-move]').forEach(b => b.addEventListener('click', () => step(...b.dataset.move.split(',').map(Number))));
  $('under').addEventListener('click', () => {
    Object.assign(view.walk, { x: -3.2, y: Math.max(1, params[shown()[0].method].pos - 16), yaw: 0.1, pitch: 0.42 });
    redraw();
  });

  function syncBar() {
    $('app').classList.toggle('analysis', view.display === 'analysis');
    $('app').classList.toggle('eye', eyeView());
    document.querySelector('[data-mode="cut"]').textContent = view.display === 'analysis' ? 'רשת ברצפה' : 'חתך';
    document.querySelectorAll('[data-display]').forEach(b => b.classList.toggle('active', b.dataset.display === view.display));
    document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('active', b.dataset.mode === view.mode));
    document.querySelectorAll('[data-layout]').forEach(b => b.classList.toggle('active', b.dataset.layout === view.layout));
    $('pair').hidden = view.layout !== 'pair';
    $('grid').hidden = view.layout !== 'all';
    document.querySelectorAll('[data-only]').forEach(e => { e.hidden = e.dataset.only !== view.mode || (view.display === 'analysis' && e.dataset.only === 'cut'); });
    document.querySelectorAll('.render-only').forEach(e => { e.hidden = view.display === 'analysis'; });
    document.querySelectorAll('.not-grid').forEach(e => { e.hidden = view.display === 'analysis' && view.mode === 'cut'; });
    document.querySelectorAll('.grid-only').forEach(e => { e.hidden = !(view.display === 'analysis' && view.mode === 'cut'); });
    document.querySelectorAll('.eye-only').forEach(e => { e.hidden = !eyeView(); });
    document.querySelectorAll('.analysis-only').forEach(e => { e.hidden = view.display !== 'analysis'; });
    const grid = view.display === 'analysis' && view.mode === 'cut';
    document.querySelectorAll('.udi-only').forEach(e => { e.hidden = !(grid && udiOn()); });
    document.querySelectorAll('.lux-only').forEach(e => { e.hidden = !(grid && !udiOn()); });
    if (DL.climate) $('noClimate').hidden = true;
    $('sharedLegend').hidden = !(view.display === 'analysis' && view.layout === 'all');
    sharedLegend();
    document.querySelectorAll('.sun-only').forEach(e => { e.hidden = view.display === 'analysis' || view.sky !== 'sun'; });
    const h = Math.floor(view.hour), m = Math.round((view.hour - h) * 60);
    $('hourOut').textContent = `${h}:${String(m).padStart(2, '0')}`;
  }
  document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { view.mode = b.dataset.mode; syncBar(); redraw(); paintFloors(); }));
  $('open200').addEventListener('click', open200);
  $('metric').querySelector('[value=udi]').disabled = !DL.climate;
  $('noClimate').hidden = !!DL.climate;
  for (const [id, key] of [['metric', 'metric'], ['udiLo', 'udiLo'], ['udiHi', 'udiHi']]) {
    $(id).addEventListener('change', e => { view[key] = key === 'metric' ? e.target.value : Number(e.target.value); syncBar(); paintFloors(); });
  }
  $('restore').addEventListener('click', restore);
  $('csvTable').addEventListener('click', csvTable);
  $('compare').addEventListener('click', e => {
    const b = e.target.closest('[data-sort]'); if (!b) return;
    const col = Number(b.dataset.sort);
    sort = col < 0 ? null : { col, dir: sort && sort.col === col ? -sort.dir : -1 };
    table();
  });
  const bind = (id, fn) => $(id).addEventListener('input', e => { fn(e.target); syncBar(); redraw(); });
  bind('level', t => {
    view.level = t.value;
    view.walk.x = Math.max(-LEVELS[t.value].halfWalk, Math.min(LEVELS[t.value].halfWalk, view.walk.x));
    KEYS.forEach(k => { queue.add(k); delete results[k]; });     // the eye line moves with the level
    if (job) { job.set.free(); job = null; }
    table();
  });
  bind('cutAxis', t => { view.cut.axis = t.value; view.cut.offset = 0; $('cutAt').value = 0; view.cut.az = t.value === 'y' ? 0.35 : 0.2; view.cut.zoom = 1; });
  bind('cutAt', t => { view.cut.offset = Number(t.value); });
  bind('sky', t => {                                        // the eye closes by two stops in sunlight
    view.stops += t.value === 'sun' ? -2 : 2; view.sky = t.value; $('stops').value = view.stops;
  });
  bind('season', t => { view.season = Number(t.value); });
  bind('hour', t => { view.hour = Number(t.value); });
  bind('stops', t => { view.stops = Number(t.value); });
  bind('falseColor', t => { view.falseColor = t.checked; $('legendBox').hidden = !t.checked; });
  bind('aux', () => {});
  bind('soil', () => {});
  document.querySelectorAll('[data-display]').forEach(b => b.addEventListener('click', () => {
    view.display = b.dataset.display; syncBar(); redraw(); paintSections(); paintFloors();
  }));
  $('outdoor').addEventListener('change', e => { view.outdoor = Number(e.target.value); paintFloors(); });
  $('luxMax').addEventListener('change', e => { view.luxMax = Number(e.target.value); syncBar(); paintFloors(); });
  $('outdoor').addEventListener('change', () => redraw());
  $('cdMax').addEventListener('change', e => { view.cdMax = Number(e.target.value); syncBar(); redraw(); });
  bind('eyeStops', t => { view.stops = Number(t.value); $('stops').value = t.value; });

  // legend
  const lg = $('legend').getContext('2d');
  const STOPS = [[0, '#221812'], [0.18, '#543B2B'], [0.4, '#B67B5B'], [0.7, '#CFB59B'], [1, '#FFFAE1']];
  const grad = lg.createLinearGradient(0, 0, 220, 0);
  STOPS.forEach(([t, c]) => grad.addColorStop(t, c));
  lg.fillStyle = grad; lg.fillRect(0, 0, 220, 14);
  lg.fillStyle = '#000'; lg.font = '12px system-ui';
  for (const v of [0, 0.01, 0.02, 0.05, 0.1, 0.25]) {
    lg.textAlign = v === 0 ? 'left' : v === 0.25 ? 'right' : 'center';
    lg.fillText(Math.round(v * 100) + (v === 0.25 ? '%+' : ''), Math.sqrt(v / 0.25) * 220, 27);
  }

  panes.forEach(p => { buildControls(p); syncControls(p); rebuild(p); });
  tiles.forEach(rebuild);
  syncBar(); table(); chart();
  DL.debug = { view, params, panes, results, tracer, floors, suns, syncBar, paintFloors, udiOf };
  frame();
})();
