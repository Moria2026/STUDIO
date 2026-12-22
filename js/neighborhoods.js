// שכבת השכונות של רמלה על מפת כלי התכנון: גבולות ושמות. הנתונים נוצרים ב-tools/convert_neighborhoods.py.
(() => {
  "use strict";
  const planner = window.__planner;
  if (!planner) return;
  const { map } = planner;
  const toggle = document.querySelector("#show-neighborhoods");
  const note = document.querySelector("#neighborhoods-note");
  const LABEL_ZOOM = 14; // בזום רחוק יותר השמות עולים זה על זה

  map.createPane("neighborhoods").style.zIndex = 360; // מעל שכבת האוכלוסייה, מתחת לקווים ולתחנות
  const renderer = L.svg({ pane: "neighborhoods" });

  fetch("data/planning/ramla-neighborhoods.geojson")
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((data) => {
      const layer = L.geoJSON(data, {
        pane: "neighborhoods", renderer, interactive: false, // לא מסתיר את המידע של שכבות האוכלוסייה
        style: { color: "#1D1D1B", weight: 2, fill: false },
        onEachFeature: (f, area) => area.bindTooltip(f.properties.name, { permanent: true, direction: "center", className: "pl-neighborhood" }),
      });
      const labels = () => map.getContainer().classList.toggle("no-neighborhood-labels", map.getZoom() < LABEL_ZOOM);
      map.on("zoomend", labels);
      labels();
      const update = () => {
        if (toggle.checked) layer.addTo(map);
        else layer.remove();
        note.hidden = !toggle.checked;
      };
      toggle.onchange = update;
      toggle.disabled = false;
      update();
    })
    .catch(() => {
      note.hidden = false;
      note.textContent = "שכבת השכונות לא נטענה.";
    });
})();
