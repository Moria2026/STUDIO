// תצוגת ניתוח: רשת ריבועים צבועה על שלוש הרצפות, מופרדות זו מעל זו.
(function (root) {
  'use strict';
  const DL = root.DL;
  const { L, LEVELS } = DL.station;
  const ORDER = ['concourse', 'mezz', 'platform'];
  const W = 1000, H = 1400, CELL = 1.5;

  // one sensor per square that has a floor under it
  function plan(scene) {
    const cells = [], sensors = [];
    for (const lv of ORDER) {
      const half = lv === 'platform' ? L.island : L.halfIn, z = LEVELS[lv].z;
      const nx = Math.round(2 * half / CELL), ny = Math.round(L.len / CELL), dx = 2 * half / nx, dy = L.len / ny;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const x = -half + (i + 0.5) * dx, y = (j + 0.5) * dy;
        if (DL.section.air(scene, [x, y, z - 0.2])) continue;        // an opening, not a floor
        cells.push({ lv, x0: x - dx / 2, x1: x + dx / 2, y0: y - dy / 2, y1: y + dy / 2 });
        sensors.push({ p: [x, y, z + 0.05], n: [0, 0, 1] });
      }
    }
    return { cells, sensors };
  }

  // share of squares and mean, in lux
  function stats(plan_, values, outdoor) {
    return Object.fromEntries(ORDER.map(lv => {
      const v = values.filter((_, k) => plan_.cells[k].lv === lv).map(q => q * outdoor);
      return [lv, { mean: v.reduce((a, b) => a + b, 0) / v.length, over100: v.filter(q => q >= 100).length / v.length,
        over300: v.filter(q => q >= 300).length / v.length }];
    }));
  }

  const lux = v => v >= 100 ? Math.round(v).toLocaleString('en') : v >= 10 ? v.toFixed(0) : v.toFixed(1);

  // o: { outdoor, max, title, subtitle }, or { udi: true, title, subtitle } when the values are shares of the year
  function draw(canvas, plan_, values, o) {
    const k = o.k || 1;
    canvas.width = W * k; canvas.height = H * k;
    const ctx = canvas.getContext('2d'), ink = DL.colors.ink;
    ctx.scale(k, k);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    const P = (lv, x, y, up) => [50 + y * 4.3 + (x + L.halfIn) * 9, 420 + ORDER.indexOf(lv) * 390 - y * 1.6 + (x + L.halfIn) * 7.5 - (up || 0)];
    const path = pts => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); };
    if (o.udi) o = Object.assign({}, o, { outdoor: 1, max: 1 });
    const s = stats(plan_, values, o.outdoor);
    const half_ = Object.fromEntries(ORDER.map(lv => {
      const v = values.filter((_, k) => plan_.cells[k].lv === lv);
      return [lv, v.filter(q => q >= 0.5).length / v.length];
    }));

    for (const lv of ORDER) {
      const half = lv === 'platform' ? L.island : L.halfIn;
      plan_.cells.forEach((c, k) => {
        if (c.lv !== lv) return;
        path([P(lv, c.x0, c.y0), P(lv, c.x0, c.y1), P(lv, c.x1, c.y1), P(lv, c.x1, c.y0)]); ctx.closePath();
        ctx.fillStyle = DL.colors.hex(values[k] * o.outdoor / o.max); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.6; ctx.stroke();
      });
      const corners = [[-half, 0], [-half, L.len], [half, L.len], [half, 0]];
      ctx.strokeStyle = ink; ctx.lineWidth = 1.2;
      path(corners.map(([x, y]) => P(lv, x, y))); ctx.closePath(); ctx.stroke();
      // thin frame of the room above the floor
      const tall = lv === 'concourse' ? 52 : 40;
      ctx.lineWidth = 0.5; ctx.strokeStyle = 'rgba(47,33,26,.45)';
      for (const [x, y] of corners) { path([P(lv, x, y), P(lv, x, y, tall)]); ctx.stroke(); }
      path(corners.map(([x, y]) => P(lv, x, y, tall))); ctx.closePath(); ctx.stroke();

      const y = 420 + ORDER.indexOf(lv) * 390;
      ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.fillStyle = ink;
      ctx.font = 'bold 30px SouthWest, system-ui, sans-serif';
      ctx.fillText(`${LEVELS[lv].name} · ממוצע ${o.udi ? Math.round(s[lv].mean * 100) + '% מהשעות' : lux(s[lv].mean) + ' לוקס'}`, W - 16, y - 274);
      ctx.font = '25px SouthWest, system-ui, sans-serif';
      ctx.fillText(o.udi ? `בתחום לפחות בחצי מהשעות: ${Math.round(half_[lv] * 100)}% מהשטח` : `מעל 100: ${Math.round(s[lv].over100 * 100)}% · מעל 300: ${Math.round(s[lv].over300 * 100)}%`, W - 16, y - 242);
    }

    ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.fillStyle = ink;
    ctx.font = 'bold 38px SouthWest, system-ui, sans-serif'; ctx.fillText(o.title, W - 16, 46);
    ctx.font = '25px SouthWest, system-ui, sans-serif'; ctx.fillText(o.subtitle, W - 16, 86);
    if (o.legend === false) return;          // one shared legend for all methods is on the page
    // stepped legend
    const n = DL.colors.ramp.length;
    ctx.direction = 'ltr'; ctx.textAlign = 'left'; ctx.font = '24px system-ui';
    ctx.fillStyle = ink; ctx.fillText(o.udi ? 'UDI' : 'lux', 16, 30);
    DL.colors.ramp.forEach((c, i) => {
      const y = 42 + (n - 1 - i) * 30;
      ctx.fillStyle = c; ctx.fillRect(16, y, 36, 30);
      ctx.fillStyle = ink; ctx.fillText((i === n - 1 ? '≥ ' : '') + (o.udi ? i * 100 / n + '%' : lux(o.max * i / n)), 62, y + 23);
    });
  }

  DL.analysis = { plan, draw, stats, ORDER };
})(window);
