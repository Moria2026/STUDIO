// חמש דרכי החדרת האור (לפי המצגת "אור אל תת הקרקע"), כל אחת עם הפרמטרים שלה.
(function (root) {
  'use strict';
  const DL = root.DL;
  const S = DL.station, L = S.L, LV = S.LEVELS;

  const range = (k, label, min, max, step, def, unit, show) => ({ k, label, min, max, step, def, unit: unit === undefined ? ' מ\'' : unit, show });
  const pick = (k, label, options, def, show) => ({ k, label, options, def, show });

  const COMMON = [
    range('pos', 'מיקום לאורך התחנה', 10, 140, 1, 75),
    pick('level', 'הפתח מגיע עד', { concourse: 'קונקורס', mezz: 'קומת ביניים', platform: 'רציף' }, 'platform'),
    range('soil', 'אדמה מעל גג התחנה', 0, 16.5, 0.5, 16.5),
    range('rWall', 'החזרת קירות', 0, 0.9, 0.05, 0.6, '%'),
    range('rFloor', 'החזרת רצפה', 0, 0.9, 0.05, 0.3, '%'),
    range('rCeil', 'החזרת תקרה', 0, 0.9, 0.05, 0.7, '%'),
  ];

  const top = { slit: p => p.type === 'slit', oculus: p => p.type === 'oculus', strips: p => p.type === 'strips', grid: p => p.type === 'grid' };

  const METHODS = {
    trench: {
      name: '1. עמק / חצר פתוחה', cases: 'Ewha, Chichu',
      params: [
        range('W', 'רוחב העמק', 3, 22, 0.5, 10),
        range('len', 'אורך העמק', 5, 120, 1, 40),
        pick('glaze', 'דפנות בקומות', { glass: 'מזוגגות', open: 'פתוחות' }, 'glass'),
        range('T', 'מעבר אור בזיגוג', 0.3, 0.9, 0.05, 0.75, '%', p => p.glaze === 'glass'),
      ],
    },
    glass: {
      name: '2. גג זכוכית', cases: 'Canary Wharf, Southwark, הלובר',
      params: [
        range('W', 'רוחב הפתח', 3, 22, 0.5, 10),
        range('len', 'אורך הפתח', 3, 60, 1, 20),
        pick('shape', 'צורת הגג', { flat: 'שטוח', vault: 'קמרון', pyramid: 'פירמידה' }, 'vault'),
        range('h', 'גובה הקמרון / הפירמידה', 1, 12, 0.5, 4, ' מ\'', p => p.shape !== 'flat'),
        range('T', 'מעבר אור בזכוכית', 0.3, 0.92, 0.02, 0.76, '%'),
        range('frame', 'מרווח בין פרופילים', 0, 4, 0.25, 2),
      ],
    },
    cone: {
      name: '3. באר / חרוט', cases: 'Toledo',
      params: [
        range('top', 'קוטר בפני הקרקע', 2, 20, 0.5, 12),
        range('bot', 'קוטר בתחתית', 2, 10, 0.5, 6),
        pick('finish', 'ציפוי', { matte: 'מט (לפי החזרת הקירות)', mirror: 'מחזיר (כמו מראה)' }, 'matte'),
        range('rM', 'החזרת הציפוי', 0.5, 0.95, 0.05, 0.85, '%', p => p.finish === 'mirror'),
      ],
    },
    mesh: {
      name: '4. צוהר ורשת מחזירה', cases: 'Fulton Center',
      params: [
        range('D', 'קוטר הצוהר והפיר', 4, 20, 0.5, 10),
        range('mTop', 'ראש הרשת מתחת לרחוב', 0, 14, 0.5, 4),
        range('mH', 'גובה הרשת', 4, 24, 1, 16),
        range('taper', 'קוטר תחתון ביחס לעליון', 0.3, 1, 0.05, 0.6, '%'),
        range('open', 'אחוז החירור', 0, 0.8, 0.05, 0.3, '%'),
        range('rM', 'החזרת האלומיניום', 0.5, 0.95, 0.05, 0.85, '%'),
        range('rough', 'פיזור (0 = מראה)', 0, 0.6, 0.05, 0.15, ''),
      ],
    },
    top: {
      name: '5. פתחים מלמעלה', cases: 'קימבל, ברודר קלאוס, Teshima, ואלס, חמאם',
      params: [
        pick('type', 'סוג הפתח', { slit: 'חריץ עם מחזיר (קימבל)', oculus: 'פתח יחיד (ברודר קלאוס, Teshima)', strips: 'פסי אור (ואלס)', grid: 'רשת פתחים (חמאם)' }, 'slit'),
        range('sw', 'רוחב החריץ', 0.3, 4, 0.1, 1.2, ' מ\'', top.slit),
        range('sl', 'אורך החריץ', 5, 120, 1, 60, ' מ\'', top.slit),
        pick('refl', 'מחזיר מתחת לחריץ', { yes: 'כן', no: 'לא' }, 'yes', top.slit),
        range('od', 'קוטר הפתח', 0.5, 10, 0.25, 4, ' מ\'', top.oculus),
        range('gw', 'רוחב כל פס', 0.08, 1, 0.02, 0.2, ' מ\'', top.strips),
        range('gn', 'מספר פסים', 1, 8, 1, 5, '', top.strips),
        range('gs', 'מרווח בין פסים', 1, 10, 0.5, 4, ' מ\'', top.strips),
        range('gl', 'אורך כל פס', 3, 10, 0.5, 8, ' מ\'', top.strips),
        range('hd', 'קוטר כל פתח', 0.2, 1.5, 0.05, 0.4, ' מ\'', top.grid),
        range('rows', 'מספר שורות', 1, 5, 1, 3, '', top.grid),
        range('per', 'פתחים בשורה', 2, 40, 1, 16, '', top.grid),
        range('hs', 'מרווח בין פתחים', 1, 5, 0.25, 2, ' מ\'', top.grid),
      ],
    },
  };

  const defaults = key => Object.fromEntries(COMMON.concat(METHODS[key].params).map(d => [d.k, d.def]));

  // רוחב מרבי של פתח בתקרה: מתחת לקונקורס צריך לעבור בין המנהרות
  const maxWidth = lv => lv === 'concourse' ? 2 * L.halfIn - 0.3 : 10;

  // התקרות שהפתח חוצה בדרך מהרחוב למפלס שנבחר
  function slabs(level) {
    const out = [{ z0: LV.concourse.top, z1: L.roof, below: 'concourse' }];
    if (level !== 'concourse') out.push({ z0: LV.mezz.top, z1: L.concourse, below: 'mezz' });
    if (level === 'platform') out.push({ z0: LV.platform.top, z1: L.mezz, below: 'platform' });
    return out;
  }

  function build(key, p) {
    const regions = S.regions(), obstacles = S.obstacles(), portals = [];
    const ground = Math.max(L.roof + 0.05, L.street - (16.5 - p.soil));
    const canopy = { shape: -1, T: 1, h: 0, frame: 0 };
    let grid = null, area = 0;
    const cy = p.pos;
    const box = (min, max) => regions.push({ type: 'box', min, max });
    // פתח מלבני: פיר מהגג עד הרחוב, וחורים בתקרות עד המפלס שנבחר
    const rectShaft = (cx, y, hx, hy) => {
      box([cx - hx, y - hy, L.roof - 0.01], [cx + hx, y + hy, ground]);
      for (const s of slabs(p.level)) {
        const m = maxWidth(s.below) / 2;
        const a = Math.max(cx - hx, -m), b = Math.min(cx + hx, m);
        if (b - a > 0.01) box([a, y - hy, s.z0 - 0.01], [b, y + hy, s.z1 + 0.01]);
      }
      portals.push({ shape: 'rect', cx, cy: y, hx, hy });
      area += 4 * hx * hy;
    };
    const roundShaft = (rb, rt, mirror) => {
      regions.push({ type: 'cone', x: 0, y: cy, z0: L.roof - 0.01, z1: ground, r0: rb, r1: rt, mirror });
      for (const s of slabs(p.level)) {
        const r = Math.min(rb, maxWidth(s.below) / 2);
        regions.push({ type: 'cone', x: 0, y: cy, z0: s.z0 - 0.01, z1: s.z1 + 0.01, r0: r, r1: r, mirror });
      }
      portals.push({ shape: 'disk', cx: 0, cy, hx: rt, hy: rt });
      area += Math.PI * rt * rt;
    };

    if (key === 'trench') {
      rectShaft(0, cy, p.W / 2, p.len / 2);
      if (p.glaze === 'glass') {
        for (const s of slabs(p.level)) {
          const lv = LV[s.below], half = Math.min(p.W, maxWidth(s.below)) / 2;
          for (const x of [-half, half]) {
            obstacles.push({ type: 'box', mat: 'glass', param: p.T, min: [x - 0.03, cy - p.len / 2, lv.z + 0.02], max: [x + 0.03, cy + p.len / 2, lv.top - 0.02] });
          }
        }
      }
    } else if (key === 'glass') {
      rectShaft(0, cy, p.W / 2, p.len / 2);
      canopy.shape = { flat: 0, vault: 1, pyramid: 2 }[p.shape];
      canopy.T = p.T; canopy.h = p.shape === 'flat' ? 0 : p.h; canopy.frame = p.frame;
    } else if (key === 'cone') {
      roundShaft(p.bot / 2, p.top / 2, p.finish === 'mirror' ? p.rM : 0);
    } else if (key === 'mesh') {
      const r = p.D / 2;
      roundShaft(r, r, 0);
      const z1 = ground - p.mTop, z0 = Math.max(z1 - p.mH, LV[p.level].z + 3);
      if (z1 > z0) obstacles.push({ type: 'mesh', x: 0, y: cy, z0, z1, r0: r * p.taper * 0.97, r1: r * 0.97, open: p.open, rho: p.rM, rough: p.rough });
    } else if (p.type === 'slit') {
      rectShaft(0, cy, p.sw / 2, p.sl / 2);
      if (p.refl === 'yes') {
        const z = LV.concourse.top - 0.9, half = p.sw * 0.8;
        obstacles.push({ type: 'box', mat: 'perforated', param: 0.2, color: [0.8, 0.8, 0.8], min: [-half, cy - p.sl / 2, z], max: [half, cy + p.sl / 2, z + 0.05] });
      }
    } else if (p.type === 'oculus') {
      roundShaft(p.od / 2, p.od / 2, 0);
    } else if (p.type === 'strips') {
      for (let i = 0; i < p.gn; i++) rectShaft(0, cy + (i - (p.gn - 1) / 2) * p.gs, p.gl / 2, p.gw / 2);
    } else {
      const r = Math.min(p.hd / 2, p.hs * 0.45), nx = p.rows, ny = p.per;
      grid = { x0: -nx * p.hs / 2, y0: cy - ny * p.hs / 2, s: p.hs, nx, ny, r };
      const zs = [[L.roof - 0.01, ground]].concat(slabs(p.level).map(s => [s.z0 - 0.01, s.z1 + 0.01]));
      for (const [z0, z1] of zs) regions.push({ type: 'grid', x0: grid.x0, y0: grid.y0, s: p.hs, nx, ny, r, z0, z1 });
      area += nx * ny * Math.PI * r * r;
    }

    return { regions, obstacles, portals, grid, canopy, ground, area, albedo: { wall: p.rWall, floor: p.rFloor, ceil: p.rCeil } };
  }

  DL.methods = { METHODS, COMMON, defaults, build, maxWidth };
})(window);
