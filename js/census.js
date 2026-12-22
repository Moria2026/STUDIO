// שכבות אוכלוסייה (למ"ס) על מפת כלי התכנון, לפי אזור סטטיסטי. הנתונים נוצרים ב-tools/fetch_cbs.py.
(() => {
  "use strict";
  const planner = window.__planner;
  if (!planner) return;
  const { map } = planner;
  const $ = (s) => document.querySelector(s);
  const select = $("#census-layer"), legend = $("#census-legend"), note = $("#census-note");

  // מהבהיר לכהה, בצבעי האתר
  const COLORS = ["#F1E7DC", "#CFB59B", "#C69C6A", "#B67B5B", "#543B2B"];
  const num = (v) => v.toLocaleString("he-IL");
  const pct = (v) => `${v}%`;
  // breaks: הגבול התחתון של כל דרגה, חוץ מהראשונה
  const MODES = {
    density: { name: "צפיפות (תושבים לקמ״ר)", breaks: [5000, 10000, 15000, 20000], fmt: num,
      note: "אוכלוסייה מחולקת בכל שטח האזור, כולל שטחים פתוחים." },
    young_pct: { name: "בני 0–19", breaks: [27, 30, 33, 36], fmt: pct },
    old_pct: { name: "בני 65 ומעלה", breaks: [8, 11, 14, 17], fmt: pct },
    nocar_pct: { name: "משקי בית בלי רכב", breaks: [15, 25, 33, 40], fmt: pct },
    parking_pct: { name: "משקי בית עם חניה", breaks: [35, 50, 65, 80], fmt: pct },
    rent_pct: { name: "משקי בית בשכירות", breaks: [15, 20, 28, 40], fmt: pct },
    household_size: { name: "נפשות ממוצע למשק בית", breaks: [2.8, 3.1, 3.4, 3.8], fmt: num },
    cluster: { name: "אשכול חברתי-כלכלי (1–10)", breaks: [3, 4, 5, 6], fmt: num, data: "socio" },
  };
  const step = (mode, v) => mode.breaks.filter((b) => v >= b).length;
  const rangeLabel = ({ breaks, fmt, data }, i) => {
    if (data === "socio") return i === 0 ? "2 ומטה" : i === breaks.length ? `${breaks[i - 1]} ומעלה` : fmt(breaks[i - 1]);
    if (i === 0) return `פחות מ-${fmt(breaks[0])}`;
    if (i === breaks.length) return `${fmt(breaks[i - 1])} ומעלה`;
    return `${fmt(breaks[i - 1])} עד ${fmt(breaks[i])}`;
  };
  const show = (v, fmt = num) => (v == null ? "אין נתון" : fmt(v));
  const tooltip = {
    census: (p) => p.pop == null ? `<b>אזור סטטיסטי ${p.stat}</b><br>אין נתוני מפקד (אזור תעשייה או שטח פתוח)` :
      `<b>אזור סטטיסטי ${p.stat}</b><br>${num(p.pop)} תושבים · ${num(p.density)} לקמ״ר<br>` +
      `גיל 0–19: ${show(p.young_pct, pct)} · 65+: ${show(p.old_pct, pct)}<br>` +
      `בלי רכב: ${show(p.nocar_pct, pct)} · בשכירות: ${show(p.rent_pct, pct)}`,
    socio: (p) => `<b>אזור סטטיסטי ${p.stat} (חלוקת 2011)</b><br>אשכול חברתי-כלכלי ${p.cluster} מתוך 10`,
  };

  map.createPane("census").style.zIndex = 350; // מתחת לקווים ולתחנות
  const renderer = L.svg({ pane: "census" });

  // ---------- תצוגת גריד ----------
  const CELL_M = 100;
  const inRing = (x, y, ring) => ring.reduce((inside, [x1, y1], i) => {
    const [x2, y2] = ring[(i + ring.length - 1) % ring.length];
    return (y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !inside : inside;
  }, false);
  const contains = (g, x, y) => (g.type === "MultiPolygon" ? g.coordinates : [g.coordinates])
    .some(([outer, ...holes]) => inRing(x, y, outer) && !holes.some((h) => inRing(x, y, h)));

  // ריבועים של 100 מטר; כל ריבוע מקבל את הנתונים של האזור שבו נמצא מרכזו
  function toGrid(data) {
    const all = data.features.flatMap((f) => (f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates]).flatMap((p) => p[0]));
    const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
    const west = Math.min(...xs), south = Math.min(...ys), east = Math.max(...xs), north = Math.max(...ys);
    const dy = CELL_M / 111195, dx = dy / Math.cos((((south + north) / 2) * Math.PI) / 180);
    const cells = [];
    for (let x = west; x < east; x += dx) {
      for (let y = south; y < north; y += dy) {
        const area = data.features.find((f) => contains(f.geometry, x + dx / 2, y + dy / 2));
        if (!area) continue;
        cells.push({ type: "Feature", properties: area.properties,
          geometry: { type: "Polygon", coordinates: [[[x, y], [x + dx, y], [x + dx, y + dy], [x, y + dy], [x, y]]] } });
      }
    }
    return { type: "FeatureCollection", features: cells };
  }

  const load = (name) => fetch(`data/planning/ramla-${name}.geojson`)
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((data) => {
      const draw = (d) => L.geoJSON(d, { pane: "census", renderer })
        .bindTooltip((area) => tooltip[name](area.feature.properties), { sticky: true });
      let grid; // נבנה רק כשמבקשים
      return { source: data.source, areas: draw(data), grid: () => (grid ||= draw(toGrid(data))) };
    });

  Promise.all([load("census"), load("socio")]).then(([census, socio]) => {
    const sets = { census, socio };
    select.insertAdjacentHTML("beforeend", Object.entries(MODES).map(([id, m]) => `<option value="${id}">${m.name}</option>`).join(""));
    select.disabled = false;
    const views = [...document.querySelectorAll('input[name="census-view"]')];
    let shown = null;
    const update = () => {
      const id = select.value, mode = MODES[id];
      if (shown) map.removeLayer(shown);
      shown = null;
      legend.hidden = note.hidden = !mode;
      if (!mode) return;
      const set = sets[mode.data || "census"];
      const grid = views.find((v) => v.checked).value === "grid";
      shown = grid ? set.grid() : set.areas;
      shown.setStyle((f) => {
        const v = f.properties[id];
        const line = grid ? { color: "#fff", weight: 0.5, dashArray: null } : { color: "#543B2B", weight: 1, dashArray: null };
        return v == null
          ? { ...line, color: "#8C8B87", dashArray: grid ? null : "3 4", fillColor: "#8C8B87", fillOpacity: grid ? 0.2 : 0.05 }
          : { ...line, fillColor: COLORS[step(mode, v)], fillOpacity: 0.65 };
      }).addTo(map);
      legend.innerHTML = COLORS.map((c, i) => `<li><span class="swatch dot" style="background:${c}"></span>${rangeLabel(mode, i)}</li>`).join("");
      const gridNote = grid ? "הגריד הוא צורת תצוגה: הנתון הוא של אזור שלם, לא של ריבוע. " : "";
      note.textContent = `${gridNote}${mode.note ? `${mode.note} ` : ""}מקור: ${set.source}.`;
    };
    select.onchange = update;
    views.forEach((v) => (v.onchange = update));
  }).catch(() => {
    note.hidden = false;
    note.textContent = "נתוני האוכלוסייה לא נטענו.";
  });
})();
