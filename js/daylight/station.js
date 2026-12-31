// תחנת רמלה מרכז: גאומטריה. מידות: תת"ל 101/א חתך 1-1 והמודל בריינו (build.py). מטרים.
// צירים: x לרוחב (0 = ציר התחנה, חיובי = דרום-מזרח), y לאורך (0..150, חיובי = צפון-מזרח), z = רום מוחלט.
(function (root) {
  'use strict';
  const DL = root.DL || (root.DL = {});

  const L = {
    bottom: 33.38, rail: 35.28, platform: 36.43, mezz: 43.48, concourse: 50.43, roof: 58.53, street: 75,
    len: 150, halfOut: 13.15, halfIn: 12.15, slab: 0.7, roofSlab: 1.0,
    island: 5.2, track: 7, tubeR: 3.5, tubeZ: 38.5,
  };
  L.bed = L.rail - 0.17;

  // מפלס לתצוגה: ביחס לרחוב שמעל התחנה (0.00). החישובים נשארים ברום מוחלט.
  DL.levelText = (z, street) => '\u2066' + (z - street < -0.005 ? '-' : '') + Math.abs(z - street).toFixed(2) + '\u2069';

  const LEVELS = {
    concourse: { name: 'קונקורס', z: L.concourse, top: L.roof - L.roofSlab, halfWalk: 11 },
    mezz: { name: 'קומת ביניים', z: L.mezz, top: L.concourse - L.slab, halfWalk: 11 },
    platform: { name: 'רציף', z: L.platform, top: L.mezz - L.slab, halfWalk: 4.8 },
  };

  // אזורי אוויר. התקרות הן הרווח שבין האזורים, ופתח בתקרה הוא אזור אוויר קטן שמחבר ביניהם.
  const box = (min, max, extra) => Object.assign({ type: 'box', min, max }, extra);
  // פתחי המדרגות הנעות (סכמטי, לפי build.py, ממורכזים באורך 150)
  const VOIDS = { concourse: [[39, 57], [93, 111]], mezz: [[44, 63], [87, 106]] };
  const ESCALATORS = [[39, 63], [111, 87]];   // [y למעלה, y למטה]

  function regions() {
    const w = L.halfIn, r = [];
    r.push(box([-w, 0, L.concourse], [w, L.len, LEVELS.concourse.top]));
    r.push(box([-w, 0, L.mezz], [w, L.len, LEVELS.mezz.top]));
    r.push(box([-w, 0, L.platform], [w, L.len, LEVELS.platform.top]));
    for (const s of [-1, 1]) {   // שקעי המסילה
      r.push(box([Math.min(s * L.island, s * w), 0, L.bed], [Math.max(s * L.island, s * w), L.len, L.platform]));
    }
    for (const [a, b] of VOIDS.concourse) r.push(box([-2.6, a, LEVELS.mezz.top], [2.6, b, L.concourse]));
    for (const [a, b] of VOIDS.mezz) r.push(box([-2.6, a, LEVELS.platform.top], [2.6, b, L.mezz]));
    for (const x of [-L.track, L.track]) {   // מנהרות מעבר לתחנה
      r.push({ type: 'tube', x, z: L.tubeZ, r: L.tubeR, y0: -50, y1: 0.01 });
      r.push({ type: 'tube', x, z: L.tubeZ, r: L.tubeR, y0: L.len - 0.01, y1: L.len + 50 });
    }
    return r;
  }

  const CONCRETE = [0.55, 0.53, 0.5], PINK = [0.55, 0.13, 0.4], DARK = [0.14, 0.12, 0.13], SKIN = [0.3, 0.2, 0.2];

  function obstacles() {
    const o = [];
    const ob = (min, max, color, slope) => o.push({ type: 'box', min, max, color, slope: slope || 0 });
    for (const s of [-1, 1]) {
      for (const d of [-0.72, 0.72]) ob([s * L.track + d - 0.07, 0, L.bed], [s * L.track + d + 0.07, L.len, L.rail], DARK);
      ob([s * L.island - 0.18, 0, L.platform - 0.25], [s * L.island + 0.18, L.len, L.platform + 0.02], PINK); // שפת רציף
    }
    // רכבת במסילה הצפון-מערבית
    ob([-L.track - 1.4, 62, L.rail + 0.55], [-L.track + 1.4, 120, L.rail + 3.75], PINK);
    // מדרגות נעות: קונקורס → רציף (30 מעלות)
    for (const [ya, yb] of ESCALATORS) {
      const y0 = Math.min(ya, yb), y1 = Math.max(ya, yb);
      const z0 = ya < yb ? L.concourse : L.platform, z1 = ya < yb ? L.platform : L.concourse;
      const m = (z1 - z0) / (y1 - y0);
      ob([-2.3, y0, z0 - 0.8], [2.3, y1, z0], CONCRETE, m);
      for (const x of [-2.3, 2.2]) ob([x, y0, z0], [x + 0.1, y1, z0 + 1.0], PINK, m);
    }
    // אנשים לקנה מידה (1.7 מ')
    const people = [[-3.4, 20, 'platform'], [3.8, 66, 'platform'], [-3.8, 82, 'platform'], [2.8, 124, 'platform'],
                    [-6, 30, 'concourse'], [5, 68, 'concourse'], [-3, 80, 'concourse'], [6.5, 122, 'concourse'],
                    [-7, 74, 'mezz'], [7, 40, 'mezz']];
    for (const [x, y, lv] of people) {
      const z = LEVELS[lv].z;
      ob([x - 0.22, y - 0.14, z], [x + 0.22, y + 0.14, z + 1.45], SKIN);
      ob([x - 0.13, y - 0.13, z + 1.47], [x + 0.13, y + 0.13, z + 1.72], SKIN);
    }
    return o;
  }

  // חיישנים למספרים: רשתות רצפה וקו הליכה בגובה העין
  function sensors(walkLevel) {
    const s = [];
    const grid = (key, z, halfX, nx, ny) => {
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        s.push({ set: key, p: [-halfX + (i + 0.5) * 2 * halfX / nx, (j + 0.5) * L.len / ny, z + 0.05], n: [0, 0, 1] });
      }
    };
    // לא מודדים מעל פתחי המדרגות הנעות, ששם אין רצפה
    grid('concourse', L.concourse, L.halfIn, 8, 40);
    grid('platform', L.platform, L.island - 0.4, 4, 40);
    const z = LEVELS[walkLevel].z + 1.6;
    for (let j = 0; j < 48; j++) s.push({ set: 'eye', s: (j + 0.5) * L.len / 48, p: [-3.2, (j + 0.5) * L.len / 48, z], n: [0, 1, 0] });
    return s.filter(q => q.set !== 'concourse' || !(Math.abs(q.p[0]) < 2.6 && VOIDS.concourse.some(([a, b]) => q.p[1] > a && q.p[1] < b)));
  }

  DL.station = { L, LEVELS, VOIDS, regions, obstacles, sensors };
})(window);
