// חתך התפזרות האור: מודדים בכל נקודת אוויר בחתך אור משישה כיוונים.
// צבע = הממוצע (אחוז מהאור בחוץ, שמיים מעוננים). חץ = לאן האור זורם (ההפרש בין כיוונים נגדיים).
(function (root) {
  'use strict';
  const DL = root.DL;
  const { L } = DL.station;
  const W = 640, H = 440, SCALE = 8.8, Z0 = 31, CELL = 0.75, PX = 2;
  const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const STOPS = [[0, [34, 24, 18]], [0.3, [84, 59, 43]], [0.55, [182, 123, 91]], [0.78, [207, 181, 155]], [1, [255, 250, 225]]];
  const LO = Math.log10(0.0001), HI = Math.log10(0.5);

  function color(v) {
    const t = Math.max(0, Math.min(1, (Math.log10(Math.max(v, 1e-6)) - LO) / (HI - LO)));
    let i = 1;
    while (i < STOPS.length - 1 && t > STOPS[i][0]) i++;
    const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], f = (t - a) / (b - a);
    return ca.map((c, k) => Math.round(c + (cb[k] - c) * f));
  }

  function inRegion(r, x, y, z) {
    if (r.type === 'box') return x >= r.min[0] && x <= r.max[0] && y >= r.min[1] && y <= r.max[1] && z >= r.min[2] && z <= r.max[2];
    if (r.type === 'cone') return z >= r.z0 && z <= r.z1 && Math.hypot(x - r.x, y - r.y) <= r.r0 + (r.r1 - r.r0) * (z - r.z0) / (r.z1 - r.z0);
    if (r.type === 'tube') return y >= r.y0 && y <= r.y1 && Math.hypot(x - r.x, z - r.z) <= r.r;
    if (z < r.z0 || z > r.z1) return false;
    const i = Math.floor((x - r.x0) / r.s), j = Math.floor((y - r.y0) / r.s);
    return i >= 0 && j >= 0 && i < r.nx && j < r.ny && Math.hypot(x - r.x0 - (i + 0.5) * r.s, y - r.y0 - (j + 0.5) * r.s) <= r.r;
  }
  const inBox = (o, x, y, z) => {
    const w = z - (o.slope || 0) * (y - o.min[1]);
    return x >= o.min[0] && x <= o.max[0] && y >= o.min[1] && y <= o.max[1] && w >= o.min[2] && w <= o.max[2];
  };

  // the plane of the section. axis 'y': cross section at y = at.  axis 'x': long section at x = at.
  // where the cross section passes: through a row of holes or an opening, not between them
  function centreOf(scene, params) {
    let centre = params.pos;
    if (scene.grid) centre = scene.grid.y0 + (Math.floor(scene.grid.ny / 2) + 0.5) * scene.grid.s;
    else if (scene.portals.length > 1) centre = scene.portals.reduce((a, p) => Math.abs(p.cy - params.pos) < Math.abs(a - params.pos) ? p.cy : a, scene.portals[0].cy);
    return centre;
  }
  function frame(scene, params, axis, offset) {
    const centre = centreOf(scene, params);
    const cross = axis === 'y', at = cross ? centre + offset : offset * 0.2;
    const mid = cross ? 0 : params.pos;
    const world = (a, z) => cross ? [a, at, z] : [at, a, z];
    return { cross, at, mid, a0: mid - W / SCALE / 2, world };
  }
  const air = (scene, p) => p[2] <= scene.ground && scene.regions.some(r => inRegion(r, ...p));
  const solidThing = (scene, p) => scene.obstacles.some(o => o.type === 'box' && inBox(o, ...p));

  function plan(scene, params, axis, offset) {
    const f = frame(scene, params, axis, offset);
    const na = Math.ceil(W / SCALE / CELL), nz = Math.ceil(H / SCALE / CELL);
    const cells = [], sensors = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < na; i++) {
      const p = f.world(f.a0 + (i + 0.5) * CELL, Z0 + (j + 0.5) * CELL);
      if (!air(scene, p) || solidThing(scene, p)) continue;
      cells.push({ i, j });
      for (const n of DIRS) sensors.push({ p, n });
    }
    return { f, na, nz, cells, sensors };
  }

  // values: irradiance per sensor, six per cell
  function draw(canvas, scene, plan_, values) {
    const { f, na, nz, cells } = plan_;
    const grid = new Array(na * nz).fill(null);
    cells.forEach((c, k) => {
      const e = values.slice(k * 6, k * 6 + 6);
      const mean = e.reduce((a, b) => a + b, 0) / 6;
      const along = f.cross ? e[0] - e[1] : e[2] - e[3];
      grid[c.j * na + c.i] = { mean, va: along / 2, vz: (e[4] - e[5]) / 2 };
    });
    const near = (i, j) => {
      for (const [di, dj] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const g = i + di >= 0 && i + di < na && j + dj >= 0 && j + dj < nz && grid[(j + dj) * na + i + di];
        if (g) return g;
      }
      return null;
    };

    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(W, H);
    for (let py = 0; py < H; py += PX) for (let px = 0; px < W; px += PX) {
      const a = f.a0 + (px + PX / 2) / SCALE, z = Z0 + (H - py - PX / 2) / SCALE;
      const p = f.world(a, z);
      let c;
      if (z > scene.ground) c = [250, 249, 246];
      else if (scene.obstacles.some(o => o.type === 'box' && o.mat !== 'glass' && inBox(o, ...p))) c = [20, 14, 16];
      else if (air(scene, p)) {
        const g = near(Math.floor((a - f.a0) / CELL), Math.floor((z - Z0) / CELL));
        c = g ? color(g.mean) : [34, 24, 18];
      } else {
        const x = p[0], y = p[1];
        const shell = Math.abs(x) <= L.halfOut && z >= L.bottom - 1.5 && z <= L.roof && y >= -1 && y <= L.len + 1;
        c = shell ? [120, 112, 110] : [226, 218, 208];
      }
      for (let dy = 0; dy < PX; dy++) for (let dx = 0; dx < PX; dx++) {
        const k = ((py + dy) * W + px + dx) * 4;
        img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    const X = a => (a - f.a0) * SCALE, Y = z => H - (z - Z0) * SCALE;
    const line = (pts, col, width) => {
      ctx.strokeStyle = col; ctx.lineWidth = width; ctx.beginPath();
      pts.forEach(([a, z], i) => i ? ctx.lineTo(X(a), Y(z)) : ctx.moveTo(X(a), Y(z)));
      ctx.stroke();
    };

    // flow arrows, every 3 m
    const STEP = 4;
    for (let j = 1; j < nz; j += STEP) for (let i = 1; i < na; i += STEP) {
      const g = grid[j * na + i];
      if (!g || g.mean < 0.0002) continue;
      const va = -g.va, vz = -g.vz, len = Math.hypot(va, vz);
      const k = Math.min(1, len / g.mean) * 2.6;          // metres: long = light with a clear direction
      if (k < 0.35) continue;
      const a = f.a0 + (i + 0.5) * CELL, z = Z0 + (j + 0.5) * CELL;
      const ua = va / len, uz = vz / len, tip = [a + ua * k / 2, z + uz * k / 2], tail = [a - ua * k / 2, z - uz * k / 2];
      const col = color(g.mean), dark = col[0] * 0.3 + col[1] * 0.6 + col[2] * 0.1 > 140;
      const ink = dark ? '#221812' : '#FFFFFF';
      line([tail, tip], ink, 1.4);
      line([[tip[0] - ua * 0.6 - uz * 0.35, tip[1] - uz * 0.6 + ua * 0.35], tip, [tip[0] - ua * 0.6 + uz * 0.35, tip[1] - uz * 0.6 - ua * 0.35]], ink, 1.4);
    }

    // sky arrows into the openings
    const openings = [];
    let run = null;
    for (let a = f.a0; a <= f.a0 + W / SCALE; a += 0.1) {
      const open = air(scene, f.world(a, scene.ground - 0.02));
      if (open && !run) run = [a, a]; else if (open) run[1] = a; else if (run) { openings.push(run); run = null; }
    }
    for (const [a, b] of openings) {
      for (const t of b - a > 4 ? [0.2, 0.5, 0.8] : [0.5]) {
        const x = a + (b - a) * t, z = scene.ground + 1;
        line([[x, z + 3], [x, z]], '#2E78C8', 2);
        line([[x - 0.5, z + 0.8], [x, z], [x + 0.5, z + 0.8]], '#2E78C8', 2);
      }
    }
    // mesh reflector and glass
    for (const o of scene.obstacles) {
      if (o.type === 'mesh') {
        const cross = f.cross ? f.at - o.y : f.at, mid = f.cross ? o.x : o.y;
        for (const s of [-1, 1]) {
          const pts = [[o.z0, o.r0], [o.z1, o.r1]].map(([z, r]) => [mid + s * Math.sqrt(Math.max(0, r * r - cross * cross)), z]);
          ctx.setLineDash([4, 3]); line(pts, '#2E78C8', 2); ctx.setLineDash([]);
        }
      } else if (o.mat === 'glass' && f.cross && f.at >= o.min[1] && f.at <= o.max[1]) {
        line([[o.min[0], o.min[2]], [o.min[0], o.max[2]]], '#2E78C8', 1.5);
      }
    }
    if (scene.canopy.shape >= 0) for (const r of scene.portals) {
      if (f.cross && (f.at < r.cy - r.hy || f.at > r.cy + r.hy)) continue;
      const g = scene.ground, hh = scene.canopy.h, shape = scene.canopy.shape;
      const c = f.cross ? r.cx : r.cy, half = f.cross ? r.hx : r.hy;
      const pts = !f.cross ? [[c - half, g], [c - half + (shape === 2 ? r.hy : 0), g + hh], [c + half - (shape === 2 ? r.hy : 0), g + hh], [c + half, g]]
        : shape === 1 ? Array.from({ length: 21 }, (_, i) => { const u = i / 10 - 1; return [c + u * half, g + hh * (1 - u * u)]; })
          : [[c - half, g], [c, g + hh], [c + half, g]];
      line(pts, '#2E78C8', 2);
    }
    for (const l of scene.lamps || []) {                       // fibre exits
      const c = f.cross ? l.x : l.y;
      if (!f.cross || Math.abs(f.at - l.y) <= l.r) line([[c - l.r, l.z], [c + l.r, l.z]], '#2E78C8', 4);
    }
    line([[f.a0, scene.ground], [f.a0 + W / SCALE, scene.ground]], 'rgba(0,0,0,.5)', 1);
    if (f.cross) for (const x of [-L.track, L.track]) {
      line(Array.from({ length: 33 }, (_, i) => [x + L.tubeR * Math.cos(i / 16 * Math.PI), L.tubeZ + L.tubeR * Math.sin(i / 16 * Math.PI)]), 'rgba(255,255,255,.55)', 1);
    }

    // labels
    ctx.direction = 'rtl'; ctx.font = '14px SouthWest, system-ui, sans-serif'; ctx.textAlign = 'left';
    const tag = (text, x, y) => {
      const w = ctx.measureText(text).width;
      ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.fillRect(x - 3, y - 12, w + 6, 16);
      ctx.fillStyle = '#000'; ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.fillText(text, x + w, y);
    };
    for (const [name, z] of [['רחוב', scene.ground], ['קונקורס', L.concourse], ['ביניים', L.mezz], ['רציף', L.platform]]) tag(`${name} +${z.toFixed(2)}`, 8, Y(z) - 2);
    // value at eye height under the opening
    const centreA = f.cross ? 0 : f.mid;
    for (const z of [L.concourse, L.mezz, L.platform]) {
      const g = near(Math.floor((centreA - 3.6 - f.a0) / CELL), Math.floor((z + 1.6 - Z0) / CELL));
      if (g) tag((100 * g.mean).toFixed(g.mean < 0.00995 ? 2 : 1) + '%', W - 66, Y(z) - 6);
    }
    if (plan_.fibre) tag('% מאור השמש הישיר, ביום בהיר', 8, 38);
    tag(f.cross ? `חתך לרוחב, ${Math.round(f.at)} מ' מתחילת התחנה` : 'חתך לאורך התחנה', 8, 18);
    // scale
    for (let i = 0; i < 180; i++) {
      const c = color(Math.pow(10, LO + (HI - LO) * i / 179));
      ctx.fillStyle = `rgb(${c})`; ctx.fillRect(W - 190 + i, H - 30, 1, 10);
    }
    ctx.direction = 'ltr'; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.font = '11px system-ui';
    for (const v of [0.0001, 0.001, 0.01, 0.1, 0.5]) ctx.fillText(+(v * 100).toFixed(2) + '%', W - 190 + (Math.log10(v) - LO) / (HI - LO) * 179, H - 8);
  }

  DL.section = { plan, draw, centre: centreOf, air };
})(window);
