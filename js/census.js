// שכבות אוכלוסייה (למ"ס) על מפת כלי התכנון: צפיפות ואשכול חברתי-כלכלי לפי אזור סטטיסטי.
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
  const MODES = {
    density: { key: "density", breaks: [3000, 6000, 10000, 15000], labels: ["עד 3,000", "3,000–6,000", "6,000–10,000", "10,000–15,000", "מעל 15,000"] },
    cluster: { key: "cluster", breaks: [3, 4, 5, 6], labels: ["אשכול 2 ומטה", "אשכול 3", "אשכול 4", "אשכול 5", "אשכול 6 ומעלה"] },
  };
  const color = (mode, v) => COLORS[mode.breaks.filter((b) => v >= b).length];

  map.createPane("census").style.zIndex = 350; // מתחת לקווים ולתחנות

  fetch("data/planning/ramla-census.geojson").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((data) => {
    const layer = L.geoJSON(data, { pane: "census", renderer: L.svg({ pane: "census" }) })
      .bindTooltip((area) => {
        const p = area.feature.properties;
        return `<b>אזור סטטיסטי ${p.stat}</b><br>${num(p.pop)} תושבים · ${num(p.density)} לקמ״ר<br>אשכול חברתי-כלכלי ${p.cluster} מתוך 10<br>גיל 0–19: ${p.young_pct}% · 65 ומעלה: ${p.old_pct}%`;
      }, { sticky: true });

    select.disabled = false;
    select.onchange = () => {
      const mode = MODES[select.value];
      legend.hidden = note.hidden = !mode;
      if (!mode) return map.removeLayer(layer);
      layer.setStyle((f) => ({ color: "#543B2B", weight: 1, fillColor: color(mode, f.properties[mode.key]), fillOpacity: 0.55 }));
      layer.addTo(map);
      legend.innerHTML = mode.labels.map((l, i) => `<li><span class="swatch dot" style="background:${COLORS[i]}"></span>${l}</li>`).join("");
      note.textContent = `מקור: ${data.source}.${select.value === "density" ? " הצפיפות: תושבים לקמ״ר מכל שטח האזור, כולל תעשייה ושטחים פתוחים." : ""}`;
    };
  }).catch(() => {
    note.hidden = false;
    note.textContent = "נתוני האוכלוסייה לא נטענו.";
  });
})();
