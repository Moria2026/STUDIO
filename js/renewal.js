// שכבת מתחמי ההתחדשות העירונית על מפת כלי התכנון: גבולות, שמות וחלונית עם פרטי התכנית.
// הנתונים נוצרים ב-tools/convert_renewal.py. הצבע וסוגי הקו לפי העיצוב ב-QGIS.
(() => {
  "use strict";
  const planner = window.__planner;
  if (!planner) return;
  const { map } = planner;
  const toggle = document.querySelector("#show-renewal");
  const legend = document.querySelector("#renewal-legend");
  const note = document.querySelector("#renewal-note");
  const COLOR = "#00843D", APPROVED = "מאושרת";
  const LABEL_ZOOM = 15; // בזום רחוק יותר השמות עולים זה על זה
  const num = (v) => v.toLocaleString("he-IL");

  map.createPane("renewal").style.zIndex = 365; // מעל השכונות, מתחת למבנים, לקווים ולתחנות
  const renderer = L.svg({ pane: "renewal" });

  const popup = (p) => `<div class="pl-find">
    <h4>${esc(p.name)}</h4>
    <p>${esc(p.plan_name)}</p>
    <p class="pl-renewal-status">תכנית ${esc(p.status)}</p>
    <p>יח״ד קיימות: <b>${num(p.units_existing)}</b><br>סה״כ יח״ד בתכנית: <b>${num(p.units_total)}</b><br>שטח: ${num(Math.round(p.area_dunam))} דונם</p>
    <p class="pl-find-meta">מספר תכנית: <bdi>${esc(p.plan_num)}</bdi><br>שלב: ${esc(p.stage)}
    ${p.published ? `<br>פרסום ברשומות: ${esc(p.published)}` : ""}<br>${esc(p.source)}. נכון ל-${esc(p.retrieved)}.
    <br>מספרי יח״ד במרשם עשויים להיות שונים מהוראות התכנית.</p>
    <a href="${esc(p.link)}" target="_blank" rel="noopener">לתכנית באתר מבא״ת</a>
  </div>`;

  fetch("data/planning/ramla-renewal.geojson")
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((data) => {
      const layer = L.geoJSON(data, {
        pane: "renewal", renderer, bubblingMouseEvents: false,
        style: (f) => ({ color: COLOR, weight: 3, dashArray: f.properties.status === APPROVED ? null : "8 6", fillColor: COLOR, fillOpacity: 0.12 }),
        onEachFeature: (f, area) => {
          const [lng, lat] = f.properties.label;
          area.getCenter = () => L.latLng(lat, lng); // השם בתוך המתחם, גם כשהצורה קעורה או מחולקת
          area.bindTooltip(esc(f.properties.name), { permanent: true, direction: "center", className: "pl-neighborhood pl-renewal-label" })
            .bindPopup(popup(f.properties), { maxWidth: 280, minWidth: 220, maxHeight: 420 });
        },
      });
      legend.innerHTML = [["תכנית מאושרת", "solid"], ["תכנית בתכנון", "dashed"]]
        .map(([name, line]) => `<li><span class="pl-renewal-swatch" style="border-style:${line}"></span>${name}</li>`).join("");
      const labels = () => map.getContainer().classList.toggle("no-renewal-labels", map.getZoom() < LABEL_ZOOM);
      map.on("zoomend", labels);
      labels();
      const update = () => {
        if (toggle.checked) layer.addTo(map);
        else layer.remove();
        legend.hidden = note.hidden = !toggle.checked;
      };
      toggle.onchange = update;
      toggle.disabled = false;
      update();
    })
    .catch(() => {
      note.hidden = false;
      note.textContent = "שכבת ההתחדשות העירונית לא נטענה.";
    });
})();
