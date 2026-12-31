// בדיקת המנוע. מריצים בקונסול של light.html (שרת מקומי), או דרך DevTools.
// 1) פתח עגול, שמיים אחידים, בלי החזרות: DF מתחת למרכז = 1/(1+(2h/D)^2)
// 2) אולם תיבה עם באר: השוואה למנוע הקודם (light-engine.js)
await new Promise(res => { const s = document.createElement('script'); s.src = 'tools/daylight/light-engine.js'; s.onload = res; document.head.append(s); });
const tracer = DL.tracer.create();
function measure(scene, points, sky, bounces) {
  const set = tracer.sensorSet(points.map(p => ({ p, n: [0, 0, 1] })));
  const packed = tracer.pack(scene);
  for (let i = 0; i < 128; i++) tracer.step(set.buf, packed, { mode: 1, sky, bounces, spp: 32, sensors: set });
  const v = set.read(); set.free(); return v;
}
const base = { obstacles: [], grid: null, canopy: { shape: -1, T: 1, h: 0, frame: 0 } };
const out = { aperture: [], box: [] };
for (const ratio of [0.5, 1, 2, 3]) {
  const D = 8, h = D * ratio, z = 100;
  const scene = Object.assign({}, base, { regions: [{ type: 'cone', x: 0, y: 0, z0: z, z1: z + h, r0: D / 2, r1: D / 2 }],
    portals: [{ shape: 'disk', cx: 0, cy: 0, hx: D / 2, hy: D / 2 }], ground: z + h, albedo: { wall: 0, floor: 0, ceil: 0 } });
  const [v] = measure(scene, [[0, 0, z + 0.01]], 1, 1);
  out.aperture.push({ ratio, traced: +(100 * v).toFixed(1), formula: +(100 / (1 + 4 * ratio * ratio)).toFixed(1) });
}
{
  const z = 100, H = 7.5, depth = 4;
  const scene = Object.assign({}, base, { regions: [{ type: 'box', min: [0, 0, z], max: [9, 9, z + H] },
    { type: 'box', min: [2.5, 2.5, z + H - 0.01], max: [6.5, 6.5, z + H + depth] }],
    portals: [{ shape: 'rect', cx: 4.5, cy: 4.5, hx: 2, hy: 2 }], ground: z + H + depth, albedo: { wall: 0.7, floor: 0.3, ceil: 0.7 } });
  const pts = [[4.5, 4.5], [1.5, 4.5], [1.5, 1.5]];
  const v = measure(scene, pts.map(([x, y]) => [x, y, z + 0.001]), 0, 10);
  const p = { method: 'well', W: 9, L: 9, H, depth, openW: 4, openL: 4, rWall: 0.7, rFloor: 0.3, rCeil: 0.7, sky: 'overcast' };
  const g = Daylight.geometry(p);
  pts.forEach(([x, y], i) => {
    Daylight.seedReset();
    const ref = Daylight.factor(g, p, [x, y, 0], 2, 1, 0, 200000);
    out.box.push({ at: [x, y], traced: +(100 * v[i]).toFixed(2), oldEngine: +(100 * ref).toFixed(2) });
  });
}
out
