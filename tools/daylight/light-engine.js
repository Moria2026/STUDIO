// Monte Carlo daylight factor for an underground hall. Units: metres. No dependencies.
(function (root) {
  'use strict';
  const EPS = 1e-6;

  // p: {method:'glass'|'well'|'mirror'|'court', W, L, H, depth, openW, openL, courtW, winH, rWall, rFloor, rCeil, rMirror, sky}
  function geometry(p) {
    const ground = p.H + (p.method === 'glass' ? 0 : p.depth);
    const hall = { id: 'hall', min: [0, 0, 0], max: [p.W, p.L, p.H] };
    const boxes = [hall];
    if (p.method === 'court') {
      const len = Math.min(p.courtL, p.L), y0 = (p.L - len) / 2;
      const winH = Math.min(p.winH, p.H);
      boxes.push({ id: 'court', min: [-p.courtW, y0, 0], max: [0, y0 + len, ground], sky: true });
      return { boxes, ground, win: { y0, y1: y0 + len, z0: 0, z1: winH } };
    }
    const a = Math.min(p.openW, p.W), b = Math.min(p.openL, p.L);
    const x0 = (p.W - a) / 2, y0 = (p.L - b) / 2;
    const d = p.method === 'glass' ? 0.001 : Math.max(p.depth, 0.001);
    boxes.push({ id: 'shaft', min: [x0, y0, p.H], max: [x0 + a, y0 + b, p.H + d], sky: true });
    return { boxes, ground, win: null };
  }

  function inside(box, q) {
    for (let i = 0; i < 3; i++) if (q[i] < box.min[i] - EPS / 2 || q[i] > box.max[i] + EPS / 2) return false;
    return true;
  }

  // may a ray pass from box a into box b through point q?
  function passes(g, a, b, q) {
    if (g.win && (a.id === 'court' || b.id === 'court')) return q[2] <= g.win.z1 && q[2] >= g.win.z0;
    return true;
  }

  let seed = 1;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

  // cosine-weighted direction around axis-aligned normal (axis, sign)
  function cosineDir(axis, sign) {
    const u = rnd(), v = 2 * Math.PI * rnd(), r = Math.sqrt(u);
    const d = [0, 0, 0];
    d[axis] = sign * Math.sqrt(1 - u);
    d[(axis + 1) % 3] = r * Math.cos(v);
    d[(axis + 2) % 3] = r * Math.sin(v);
    return d;
  }

  function trace(g, p, origin, dir, boxIndex) {
    let o = origin.slice(), d = dir, box = g.boxes[boxIndex], power = 1;
    for (let bounce = 0, steps = 0; bounce < 12 && steps < 60; steps++) {
      let t = Infinity, axis = 0, sign = 0;
      for (let i = 0; i < 3; i++) {
        if (Math.abs(d[i]) < 1e-12) continue;
        const face = d[i] > 0 ? box.max[i] : box.min[i];
        const ti = (face - o[i]) / d[i];
        if (ti < t) { t = ti; axis = i; sign = d[i] > 0 ? 1 : -1; }
      }
      const q = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
      const probe = q.slice(); probe[axis] += sign * EPS * 10;
      const next = g.boxes.find(b => b !== box && inside(b, probe) && passes(g, box, b, q));
      if (next) { box = next; o = probe; continue; }
      if (box.sky && axis === 2 && sign > 0) {
        const s = d[2];
        return power * (p.sky === 'uniform' ? 1 : 3 * (1 + 2 * s) / 7);
      }
      const mirror = p.method === 'mirror' && box.id === 'shaft' && axis !== 2;
      let rho;
      if (mirror) rho = p.rMirror;
      else if (axis === 2) rho = sign < 0 ? p.rFloor : p.rCeil;
      else rho = p.rWall;
      power *= rho;
      bounce++;
      if (power < 0.01) return 0;
      o = q; o[axis] -= sign * EPS * 10;
      if (mirror) { d = d.slice(); d[axis] = -d[axis]; }
      else d = cosineDir(axis, -sign);
    }
    return 0;
  }

  // daylight factor (fraction of unobstructed horizontal sky illuminance) at a surface point
  function factor(g, p, point, axis, normalSign, boxIndex, rays) {
    const o = point.slice(); o[axis] += normalSign * EPS * 10;
    let sum = 0;
    for (let i = 0; i < rays; i++) sum += trace(g, p, o, cosineDir(axis, normalSign), boxIndex);
    return sum / rays;
  }

  // surface patches for drawing. Each: {pts:[4 corners], c:centre, axis, n (inward sign), box, floor}
  function patches(p, cell) {
    const g = geometry(p), out = [];
    function face(bi, axis, side, floorFlag) {
      const b = g.boxes[bi], u = (axis + 1) % 3, v = (axis + 2) % 3;
      const w = side > 0 ? b.max[axis] : b.min[axis];
      const nu = Math.max(1, Math.round((b.max[u] - b.min[u]) / cell));
      const nv = Math.max(1, Math.round((b.max[v] - b.min[v]) / cell));
      const du = (b.max[u] - b.min[u]) / nu, dv = (b.max[v] - b.min[v]) / nv;
      if (du < 1e-2 || dv < 1e-2) return;
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const mk = (s, t) => { const q = [0, 0, 0]; q[axis] = w; q[u] = b.min[u] + s * du; q[v] = b.min[v] + t * dv; return q; };
        const c = mk(i + 0.5, j + 0.5);
        const probe = c.slice(); probe[axis] += side * 1e-4;
        if (g.boxes.some((o, k) => k !== bi && inside(o, probe) && passes(g, b, o, c))) continue; // open
        out.push({ pts: [mk(i, j), mk(i + 1, j), mk(i + 1, j + 1), mk(i, j + 1)], c, axis, n: -side, box: bi,
                   floor: floorFlag && bi === 0, area: du * dv });
      }
    }
    g.boxes.forEach((b, bi) => {
      for (let axis = 0; axis < 3; axis++) for (const side of [-1, 1]) {
        if (b.sky && axis === 2 && side > 0) continue;                  // sky
        if (b.id === 'shaft' && axis === 2) continue;                   // shaft bottom is the hall ceiling hole
        face(bi, axis, side, axis === 2 && side < 0);
      }
    });
    return { g, list: out };
  }

  // eye points along the centre line. dir: 'y+', 'y-', 'x+', 'x-' = the way the walker goes and looks.
  // Each: {s: metres walked, pt, axis, n}; factor(pt, axis, n, 0) gives the vertical daylight factor at the eye.
  function eyePath(p, dir, count) {
    const axis = dir[0] === 'x' ? 0 : 1, n = dir[1] === '+' ? 1 : -1;
    const len = axis ? p.L : p.W, z = Math.min(1.6, p.H - 0.1);
    return Array.from({ length: count }, (_, i) => {
      const s = 0.5 + i * (len - 1) / (count - 1), a = n > 0 ? s : len - s;
      return { s, axis, n, pt: axis ? [p.W / 2, a, z] : [a, p.L / 2, z] };
    });
  }

  function seedReset() { seed = 12345; }

  root.Daylight = { geometry, patches, factor, eyePath, seedReset };
})(typeof module !== 'undefined' ? module.exports : window);
