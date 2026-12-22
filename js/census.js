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
    old_difficulty_pct: { name: "בני 65+ עם קושי תפקודי", breaks: [40, 50, 60, 70], fmt: pct,
      note: "מתקשים מאוד או לא יכולים כלל, מתוך בני 65+ באזור. כשיש מעט קשישים באזור האחוז רגיש מאוד." },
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

  const load = (name) => fetch(`data/planning/ramla-${name}.geojson`)
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((data) => ({
      source: data.source,
      layer: L.geoJSON(data, { pane: "census", renderer })
        .bindTooltip((area) => tooltip[name](area.feature.properties), { sticky: true }),
    }));

  Promise.all([load("census"), load("socio")]).then(([census, socio]) => {
    const sets = { census, socio };
    select.insertAdjacentHTML("beforeend", Object.entries(MODES).map(([id, m]) => `<option value="${id}">${m.name}</option>`).join(""));
    select.disabled = false;
    select.onchange = () => {
      const id = select.value, mode = MODES[id];
      map.removeLayer(census.layer);
      map.removeLayer(socio.layer);
      legend.hidden = note.hidden = !mode;
      if (!mode) return;
      const set = sets[mode.data || "census"];
      set.layer.setStyle((f) => {
        const v = f.properties[id];
        return v == null
          ? { color: "#8C8B87", weight: 1, dashArray: "3 4", fillColor: "#8C8B87", fillOpacity: 0.05 }
          : { color: "#543B2B", weight: 1, dashArray: null, fillColor: COLORS[step(mode, v)], fillOpacity: 0.6 };
      }).addTo(map);
      legend.innerHTML = COLORS.map((c, i) => `<li><span class="swatch dot" style="background:${c}"></span>${rangeLabel(mode, i)}</li>`).join("");
      note.textContent = `${mode.note ? `${mode.note} ` : ""}מקור: ${set.source}.`;
    };
  }).catch(() => {
    note.hidden = false;
    note.textContent = "נתוני האוכלוסייה לא נטענו.";
  });
})();
