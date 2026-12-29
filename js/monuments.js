// שכבת המבנים המונומנטליים על מפת כלי התכנון: נקודות וגבולות חלקות, וחלונית עם תמונה והסבר לכל אתר.
// המיקומים נוצרים ב-tools/convert_monuments.py. הטקסטים והתמונות ב-data/planning/ramla-monuments-info.json.
(() => {
  "use strict";
  const planner = window.__planner;
  if (!planner) return;
  const { map } = planner;
  const toggle = document.querySelector("#show-monuments");
  const legend = document.querySelector("#monuments-legend");
  const note = document.querySelector("#monuments-note");
  const PLAN = "#6A3D9A", TOURISM = "#0E8C7F";
  const colorOf = (p) => (p.category === "אתר מאתר התיירות" ? TOURISM : PLAN);
  const UNKNOWN = ["", "לא ידוע", "לא צוין"];

  map.createPane("monument-parcels").style.zIndex = 370; // מעל השכונות, מתחת לקווים
  map.createPane("monuments").style.zIndex = 460; // מעל הממצאים, מתחת לתחנות

  const popup = (p, info) => `<div class="pl-monument">
    ${info.image ? `<img src="${esc(info.image)}" width="${info.width}" height="${info.height}" alt="${esc(p.name)}">
    <p class="pl-monument-credit">תמונה: <bdi>${esc(info.credit)}</bdi></p>` : ""}
    <h4>${esc(p.name)}</h4>
    ${info.desc ? `<p>${esc(info.desc)}</p>` : ""}
    <p class="pl-find-meta">סוג: ${esc(p.type)}${UNKNOWN.includes(p.date) ? "" : `<br>תאריך: ${esc(p.date)}`}
    ${p.address ? `<br>כתובת: ${esc(p.address)}` : ""}${p.approx ? "<br>מיקום מקורב" : ""}<br>מקור: ${esc(p.source)}</p>
  </div>`;

  const load = (file) => fetch(`data/planning/${file}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });

  Promise.all(["ramla-monuments.geojson", "ramla-monument-parcels.geojson", "ramla-monuments-info.json"].map(load))
    .then(([points, parcels, info]) => {
      const layer = L.layerGroup();
      const size = { maxWidth: 280, minWidth: 240, maxHeight: 460 };
      const byNum = new Map(points.features.map((f) => [f.properties.num, f.properties]));
      // לחיצה על שטח החלקה פותחת את אותה חלונית כמו לחיצה על הנקודה
      L.geoJSON(parcels, {
        pane: "monument-parcels", renderer: L.svg({ pane: "monument-parcels" }),
        style: { color: PLAN, weight: 2, fillColor: PLAN, fillOpacity: 0.2 },
        onEachFeature: (f, area) => {
          const p = byNum.get(f.properties.num);
          if (p) area.bindTooltip(esc(p.name), { sticky: true }).bindPopup(popup(p, info[p.num] || {}), size);
        },
      }).addTo(layer);
      points.features.forEach((f) => {
        const p = f.properties, [lng, lat] = f.geometry.coordinates;
        const icon = L.divIcon({ className: "pl-monument-icon", html: `<span style="background:${colorOf(p)}"></span>`, iconSize: [20, 20] });
        L.marker([lat, lng], { pane: "monuments", icon })
          .on("add", (e) => e.target.getElement().setAttribute("aria-label", p.name))
          .bindTooltip(esc(p.name), { direction: "top", offset: [0, -10] })
          .bindPopup(popup(p, info[p.num] || {}), size)
          .addTo(layer);
      });
      legend.innerHTML = [["מונומנט לשימור בתכנית", PLAN], ["אתר מאתר התיירות", TOURISM]]
        .map(([name, color]) => `<li><span class="swatch pl-diamond" style="background:${color}"></span>${name}</li>`).join("");
      const update = () => {
        if (toggle.checked) layer.addTo(map);
        else layer.remove();
        legend.hidden = !toggle.checked;
      };
      toggle.onchange = update;
      toggle.disabled = false;
      update();
    })
    .catch(() => {
      note.hidden = false;
      note.textContent = "שכבת המבנים לא נטענה.";
    });
})();
