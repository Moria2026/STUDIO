// אחוז מהשנה (UDI), בקירוב: אור מפוזר = מקדם אור יום × אור השמיים בקובץ האקלים,
// ואור ישיר = גורם שנמדד ב-24 מיקומי שמש, בהשלמה ביניהם, × אור השמש בקובץ. זה לא Radiance.
(function (root) {
  'use strict';
  const DL = root.DL || (root.DL = {});
  const RAD = Math.PI / 180;
  const DECS = [-23.44, 0, 23.44];
  const HOURS = [-5.25, -3.75, -2.25, -0.75, 0.75, 2.25, 3.75, 5.25];    // solar hours from noon
  const CLOCK = 2;                                                       // Israel standard time, no summer time
  const FROM = 8, TO = 18;
  // lumens per watt, used only where the file has no illuminance (assumption)
  const EFF_DIRECT = 100, EFF_DIFFUSE = 120;

  // EPW text -> { lat, lon, tz, estimated, rows: [month, day, hour, directNormalLux, diffuseLux] }
  function parseEPW(text) {
    const lines = text.split(/\r?\n/);
    const head = lines[0].split(',');
    if (head[0] !== 'LOCATION') throw new Error('not an EPW file');
    const lat = Number(head[6]), lon = Number(head[7]), tz = Number(head[8]);
    let estimated = 0;
    const rows = [];
    for (const line of lines) {
      const f = line.split(',');
      if (f.length < 20 || !/^\d{4}$/.test(f[0])) continue;
      const lux = (value, watts, eff) => {
        const v = Number(value);
        if (v >= 0 && v < 999900 && !(v === 0 && Number(watts) > 20)) return v;
        estimated++;
        return Math.max(0, Number(watts)) * eff;
      };
      rows.push([Number(f[1]), Number(f[2]), Number(f[3]), Math.round(lux(f[17], f[14], EFF_DIRECT)), Math.round(lux(f[18], f[15], EFF_DIFFUSE))]);
    }
    if (rows.length !== 8760) throw new Error(`expected 8760 hours, found ${rows.length}`);
    return { lat, lon, tz, estimated, rows };
  }

  // sun direction in model axes (the station axis is turned from north); solar hours from noon
  function direction(lat, dec, hours) {
    const la = lat * RAD, de = dec * RAD, H = hours * 15 * RAD;
    const east = -Math.cos(de) * Math.sin(H), north = Math.cos(la) * Math.sin(de) - Math.sin(la) * Math.cos(de) * Math.cos(H);
    const up = Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H);
    return [east * 0.7806 - north * 0.6251, east * 0.6251 + north * 0.7806, up];
  }
  const positions = lat => DECS.flatMap(dec => HOURS.map(h => direction(lat, dec, h)));

  // the occupied hours of the year, each with its place among the 24 sun positions
  function occupied(climate) {
    const before = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
    const out = [];
    const slot = (list, v) => {
      const x = Math.max(list[0], Math.min(list[list.length - 1], v));
      let i = 0;
      while (i < list.length - 2 && x > list[i + 1]) i++;
      return [i, (x - list[i]) / (list[i + 1] - list[i])];
    };
    for (const [month, day, hour, direct, diffuse] of climate.rows) {
      const clock = ((hour - 0.5 - climate.tz + CLOCK) % 24 + 24) % 24;
      if (clock < FROM || clock >= TO) continue;
      const doy = before[month - 1] + day, B = 2 * Math.PI * (doy - 81) / 364;
      const eot = (9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B)) / 60;
      const solar = clock - CLOCK + climate.lon / 15 + eot - 12;
      const dec = 23.44 * Math.sin(2 * Math.PI * (284 + doy) / 365);
      const up = direction(climate.lat, dec, solar)[2];
      const [d, fd] = slot(DECS, dec), [h, fh] = slot(HOURS, solar), at = d * HOURS.length + h;
      out.push({ direct: up > 0 ? direct : 0, diffuse,
        mix: [[at, (1 - fd) * (1 - fh)], [at + 1, (1 - fd) * fh], [at + HOURS.length, fd * (1 - fh)], [at + HOURS.length + 1, fd * fh]] });
    }
    return out;
  }

  // df: daylight factor per sensor. sun: per position, per sensor, the share of the direct normal light.
  // fibres follow the sun, so for them df is already that share and there is no diffuse light.
  function udi(hours, df, sun, lo, hi, fibre) {
    return df.map((f, k) => {
      let inside = 0;
      for (const t of hours) {
        let e;
        if (fibre) e = f * t.direct;
        else {
          e = f * t.diffuse;
          if (t.direct > 0) for (const [p, w] of t.mix) e += w * sun[p][k] * t.direct;
        }
        if (e >= lo && e <= hi) inside++;
      }
      return inside / hours.length;
    });
  }

  DL.annual = { parseEPW, direction, positions, occupied, udi };
})(typeof window !== 'undefined' ? window : globalThis);
