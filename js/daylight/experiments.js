// שיטות 6-10: ניסויים ומקרים שנמדדו, בהתאמה למידות תחנת רמלה מרכז.
// בכל שיטה: src = מה נלקח מהמקור, assume = מה הנחה שלי, url = המקור.
(function (root) {
  'use strict';
  const DL = root.DL;
  const S = DL.station, L = S.L, LV = S.LEVELS;
  const { METHODS } = DL.methods;
  const baseBuild = DL.methods.build;

  const range = (k, label, min, max, step, def, unit, show) => ({ k, label, min, max, step, def, unit: unit === undefined ? ' מ\'' : unit, show });
  const pick = (k, label, options, def, show) => ({ k, label, options, def, show });
  const spread = p => p.type === 'spread';

  Object.assign(METHODS, {
    shanghai: {
      name: '6. צוהרים כמו בשנחאי',
      src: 'שתי תחנות בשנחאי (Liu ואחרים 2025): צוהר 28×5.2 מ\' ו-82×10 מ\'. במצב המפוזר: 6 פתחים, יחס אורך-רוחב 2.5 עד 3, שיפוע 15 מעלות.',
      assume: 'רוחב הפתחים המפוזרים, המרווח ביניהם ומעבר הזכוכית. שם 3 עד 8 מ\' אדמה, כאן 16.5 מ\'.',
      url: 'https://www.mdpi.com/2075-5309/15/11/1926',
      params: [
        pick('type', 'פריסה', { spread: 'מפוזר', a: 'צוהר 28×5.2 מ\' (תחנה A)', b: 'צוהר 82×10 מ\' (תחנה B)' }, 'spread'),
        range('n', 'מספר פתחים', 2, 8, 1, 6, '', spread),
        range('w', 'רוחב כל פתח', 1.5, 5, 0.25, 3, ' מ\'', spread),
        range('ratio', 'יחס אורך לרוחב', 1, 4, 0.25, 2.75, '', spread),
        range('gap', 'מרווח בין מרכזי הפתחים', 6, 20, 1, 15, ' מ\'', spread),
        pick('shape', 'צורת הגג', { gable: 'דו-שיפועי', flat: 'שטוח', vault: 'מקושת' }, 'gable'),
        range('angle', 'זווית הגג', 5, 40, 1, 15, '°', p => p.shape !== 'flat'),
        range('T', 'מעבר אור בזכוכית', 0.3, 0.92, 0.02, 0.76, '%'),
      ],
    },
    mdlp: {
      name: '7. צינור אור כפול',
      src: 'ניסוי פסקארה (מודל 1:2): שני צינורות זה בתוך זה. הפנימי מאיר את הקומה התחתונה, והאור שברווח את הקומה שמעליה, שם הצינור החיצוני פתוח ויש מדף אור.',
      assume: 'הקטרים, ההחזרה, וצינור מחזיר דרך האדמה. הצינור החיצוני השקוף לא מצויר.',
      url: 'https://solarlits.com/article/JD-2022-00015',
      params: [
        range('D', 'קוטר הצינור החיצוני', 2, 8, 0.5, 5),
        range('d', 'קוטר הצינור הפנימי', 1, 6, 0.5, 2.5),
        range('rM', 'החזרת הציפוי', 0.5, 0.98, 0.01, 0.92, '%'),
        pick('shelf', 'מדף אור', { yes: 'כן', no: 'לא' }, 'yes'),
      ],
    },
    anidolic: {
      name: '8. מחזיר אנידולי ותעלה', axis: 'x',
      src: 'EPFL, תקרה אנידולית (1996): אספן מעוקל, תעלת אלומיניום בתקרה (החזרה 0.93), ופיזור בקצה התעלה.',
      assume: 'עקומת האספן (CPC תקני, לא העקומה של EPFL), הצבתו בראש פיר מהרחוב במקום בחזית, מידות התעלה, ובלי זיגוג.',
      url: 'https://www.epfl.ch/labs/leso/research/domains/daylight_perception/anidolics/',
      params: [
        range('W', 'רוחב הפיר והתעלה', 2, 9, 0.5, 6),
        range('h', 'גובה התעלה', 0.6, 2.4, 0.1, 1.5),
        range('accept', 'זווית הקליטה של האספן', 25, 60, 1, 40, '°'),
        range('len', 'אורך התעלה', 3, 30, 1, 10),
        range('out', 'אורך פתח היציאה', 1, 8, 0.5, 3),
        range('rM', 'החזרת האלומיניום', 0.5, 0.95, 0.01, 0.93, '%'),
      ],
    },
    lowline: {
      name: '9. צלחת עוקבת שמש וסיבים', fibre: true,
      src: 'Lowline Lab, ניו יורק: צלחת פרבולית עם הליוסטט, צרור סיבים אופטיים, וצלחת פיזור בחלל.',
      assume: 'כל המידות, מספר הצלחות ונצילות המערכת (אינם במקורות). הסיבים אינם מדומים: האור יוצא מהצלחת לפי חישוב שטח × נצילות.',
      url: 'https://en.wikipedia.org/wiki/Lowline_(park)',
      params: [
        range('dc', 'קוטר צלחת האיסוף', 1, 10, 0.5, 3),
        range('n', 'מספר צלחות', 1, 8, 1, 4, ''),
        range('eta', 'נצילות המערכת', 0.05, 0.7, 0.05, 0.35, '%'),
        range('dd', 'קוטר צלחת הפיזור', 0.5, 6, 0.5, 3),
        range('gap', 'מרווח בין נקודות האור', 4, 18, 1, 10),
      ],
    },
    ntu: {
      name: '10. כדורי אקריל וסיבים', fibre: true,
      src: 'NTU סינגפור (2021): כדור אקרילי כעדשה, סיב פלסטי אחד שעוקב אחרי השמש, בדיקה במחסן חשוך.',
      assume: 'קוטר הכדור, מספר ההתקנים והנצילות (אינם בהודעה). הסיבים אינם מדומים: האור מתחלק ל-8 נקודות לפי חישוב.',
      url: 'https://www.ntu.edu.sg/news/detail/ntu-singapore-scientists-design-smart-device-to-harvest-daylight',
      params: [
        range('db', 'קוטר הכדור', 0.1, 1, 0.05, 0.4),
        range('n', 'מספר התקנים ברחוב', 1, 400, 1, 100, ''),
        range('eta', 'נצילות המערכת', 0.05, 0.6, 0.05, 0.2, '%'),
        range('gap', 'מרווח בין נקודות האור', 4, 18, 1, 9),
      ],
    },
  });

  const order = ['concourse', 'mezz', 'platform'];
  const slabBetween = lv => ({ concourse: [LV.concourse.top, L.roof], mezz: [LV.mezz.top, L.concourse], platform: [LV.platform.top, L.mezz] })[lv];
  const limit = lv => lv === 'concourse' ? 2 * L.halfIn - 0.3 : 10;

  function scene(p) {
    const s = { regions: S.regions(), obstacles: S.obstacles(), portals: [], lamps: [], lampL: 0, grid: null, area: 0,
      canopy: { shape: -1, T: 1, h: 0, frame: 0 }, ground: Math.max(L.roof + 0.05, L.street - (16.5 - p.soil)),
      albedo: { wall: p.rWall, floor: p.rFloor, ceil: p.rCeil } };
    s.box = (min, max, mirror) => s.regions.push({ type: 'box', min, max, mirror });
    s.mirrorBox = (min, max, rho, slope) => s.obstacles.push({ type: 'box', mat: 'mirror', color: [rho, rho, rho], slope: slope || 0, min, max });
    return s;
  }

  function shanghai(p) {
    const s = scene(p);
    const openings = [];
    if (p.type === 'spread') {
      for (let i = 0; i < p.n; i++) openings.push({ cy: p.pos + (i - (p.n - 1) / 2) * p.gap, W: p.w, len: Math.min(p.w * p.ratio, p.gap - 0.5) });
    } else openings.push(p.type === 'a' ? { cy: p.pos, W: 5.2, len: 28 } : { cy: p.pos, W: 10, len: 82 });
    for (const o of openings) {
      const hx = o.W / 2, hy = o.len / 2;
      s.box([-hx, o.cy - hy, L.roof - 0.01], [hx, o.cy + hy, s.ground]);
      for (const lv of order) {
        const [z0, z1] = slabBetween(lv), m = Math.min(hx, limit(lv) / 2);
        s.box([-m, o.cy - hy, z0 - 0.01], [m, o.cy + hy, z1 + 0.01]);
        if (lv === p.level) break;
      }
      s.portals.push({ shape: 'rect', cx: 0, cy: o.cy, hx, hy });
      s.area += 4 * hx * hy;
    }
    const flat = p.shape === 'flat';
    s.canopy = { shape: { flat: 0, vault: 1, gable: 3 }[p.shape], T: p.T, frame: 2,
      h: flat ? 0 : openings[0].W / 2 * Math.tan(p.angle * Math.PI / 180) };
    return s;
  }

  function mdlp(p) {
    const s = scene(p);
    const lower = p.level === 'concourse' ? 'mezz' : p.level, upper = order[order.indexOf(lower) - 1];
    const R = p.D / 2, r = Math.min(p.d, p.D - 0.5) / 2, y = p.pos;
    const tube = (rad, z0, z1) => s.regions.push({ type: 'cone', x: 0, y, z0, z1, r0: rad, r1: rad, mirror: p.rM });
    const pipe = (rad, z0, z1) => s.obstacles.push({ type: 'mesh', x: 0, y, z0, z1, r0: rad, r1: rad, open: 0, rho: p.rM, rough: 0.01 });
    tube(R, L.roof - 0.01, s.ground);
    for (const lv of order) {
      const [z0, z1] = slabBetween(lv);
      tube(lv === lower ? r : R, z0 - 0.01, z1 + 0.01);
      if (lv === lower) break;
      if (lv !== upper) pipe(R * 0.995, LV[lv].z, LV[lv].top);          // outer pipe stays closed above the upper floor
    }
    pipe(r * 0.99, LV[lower].top - 0.2, s.ground);
    if (p.shelf === 'yes') {
      const a = R * 1.25, z = LV[upper].top - 0.9;
      for (const [x0, x1, y0, y1] of [[-a, -r, -a, a], [r, a, -a, a], [-r, r, -a, -r], [-r, r, r, a]]) {
        s.obstacles.push({ type: 'box', color: [0.85, 0.85, 0.85], slope: 0, min: [x0, y + y0, z], max: [x1, y + y1, z + 0.06] });
      }
    }
    s.portals.push({ shape: 'disk', cx: 0, cy: y, hx: R, hy: R });
    s.area = Math.PI * R * R;
    return s;
  }

  function anidolic(p) {
    const s = scene(p);
    const W = Math.min(p.W, limit(p.level) - 0.3), x = W / 2, a1 = p.h / 2, y = p.pos;
    const th = p.accept * Math.PI / 180, a = a1 / Math.sin(th), H = (a + a1) / Math.tan(th);
    const zTop = LV[p.level].top, zBot = zTop - p.h, y0 = y - a1, y1 = y + a1, end = y + p.len;
    const t = 0.06;
    // shaft: curved collector at street level, straight mirrored shaft below it
    s.box([-x, y - a, s.ground - H], [x, y + a, s.ground], p.rM);
    s.box([-x, y0, L.roof - 0.01], [x, y1, Math.max(L.roof + 0.02, s.ground - H)], p.rM);
    const f = a1 * (1 + Math.sin(th)), pts = [];
    for (let i = 0; i <= 5; i++) {
      const phi = (Math.PI / 2 + th) - (Math.PI / 2 - th) * i / 5;
      pts.push([2 * f * Math.sin(phi - th) / (1 - Math.cos(phi)) - a1, s.ground - H + 2 * f * Math.cos(phi - th) / (1 - Math.cos(phi))]);
    }
    for (let i = 0; i < 5; i++) {
      const [u0, z0] = pts[i], [u1, z1] = pts[i + 1];
      if (u1 - u0 < 0.003) continue;
      const m = (z1 - z0) / (u1 - u0);
      s.mirrorBox([-x, y + u0, z0 - t / 2], [x, y + u1, z0 + t / 2], p.rM, m);
      s.mirrorBox([-x, y - u1, z1 - t / 2], [x, y - u0, z1 + t / 2], p.rM, -m);
    }
    // through the slabs and halls above the duct
    for (const lv of order) {
      const [z0, z1] = slabBetween(lv);
      s.box([-x, y0, z0 - 0.01], [x, y1, z1 + 0.01], p.rM);
      if (lv === p.level) break;
      for (const wx of [-x - t, x]) s.mirrorBox([wx, y0, LV[lv].z], [wx + t, y1, LV[lv].top], p.rM);
      for (const wy of [y0 - t, y1]) s.mirrorBox([-x, wy, LV[lv].z], [x, wy + t, LV[lv].top], p.rM);
    }
    // duct under the ceiling: 45 degree turn, mirrored box, opening in its floor at the far end
    s.mirrorBox([-x, y0, zTop - t], [x, y1, zTop], p.rM, -1);
    for (const wx of [-x - t, x]) s.mirrorBox([wx, y0 - t, zBot], [wx + t, end, zTop], p.rM);
    s.mirrorBox([-x, y0 - t, zBot], [x, y0, zTop], p.rM);
    s.mirrorBox([-x, y0, zBot - t], [x, Math.max(y1, end - p.out), zBot], p.rM);
    s.mirrorBox([-x, y1, zTop - t], [x, end, zTop], p.rM);
    s.mirrorBox([-x, end, zBot - t], [x, end + t, zTop], p.rM);
    s.duct = { x, y0, y1: end, z0: zBot, z1: zTop };
    s.portals.push({ shape: 'rect', cx: 0, cy: y, hx: x, hy: a });
    s.area = 4 * x * a;
    return s;
  }

  // fibres: no openings. lampL = radiance of every exit disk, as a fraction of the direct normal sun
  function fibres(p, count, collected, diameter) {
    const s = scene(p), r = diameter / 2, z = LV[p.level].top - 0.35;
    for (let i = 0; i < count; i++) s.lamps.push({ x: 0, y: p.pos + (i - (count - 1) / 2) * p.gap, z, r });
    s.lampL = collected * p.eta / (Math.PI * count * Math.PI * r * r);
    s.area = collected;
    return s;
  }

  const BUILD = {
    shanghai, mdlp, anidolic,
    lowline: p => fibres(p, p.n, p.n * Math.PI * p.dc * p.dc / 4, p.dd),
    ntu: p => fibres(p, 8, p.n * Math.PI * p.db * p.db / 4, 0.35),
  };

  DL.methods.build = (key, p) => BUILD[key] ? BUILD[key](p) : baseBuild(key, p);
})(window);
