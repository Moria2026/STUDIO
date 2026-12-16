// אטלס ממצאים ארכיאולוגיים: טוען data/archaeology.geojson ומציג מפה, סינון ורשימה
const CLAY = "#B67B5B";   // אתרי חפירה
const BROWN = "#543B2B";  // סמוך לגבול
const MAGENTA = "#F037B0"; // נבחר / אמת המים

const map = L.map("map").setView([31.9275, 34.8700], 14);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(map);

const layers = {
  boundary: L.layerGroup().addTo(map),
  finds: L.layerGroup().addTo(map),
  edge: L.layerGroup().addTo(map),
  aqueduct: L.layerGroup().addTo(map),
};

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = (u) => (/^https?:\/\//.test(u) ? u : "");

let items = [];      // {p, marker}
let selected = null;

function markerStyle(p, active) {
  const edge = p.spatial === "סמוך לגבול";
  return {
    radius: active ? 11 : 8,
    color: "#FFFFFF", weight: 2.5,
    fillColor: active ? MAGENTA : edge ? BROWN : CLAY,
    fillOpacity: 1,
  };
}

function chips(arr, cls = "") {
  return arr.length ? `<div class="chips">${arr.map((t) => `<span class="chip ${cls}">${esc(t)}</span>`).join("")}</div>` : "";
}

function showInfo(p) {
  const link = safeUrl(p.url);
  $("find-info").innerHTML = `
    <h3>${esc(p.title)}</h3>
    ${chips(p.periods)}
    ${p.desc ? `<p style="margin:0 0 8px">${esc(p.desc)}</p>` : ""}
    <dl>
      <dt>שנת חפירה</dt><dd>${esc(p.year) || "לא צוין"}</dd>
      <dt>דוח</dt><dd>${esc(p.report)}</dd>
      ${p.authors ? `<dt>מחברים</dt><dd>${esc(p.authors)}</dd>` : ""}
      ${p.permit ? `<dt>רישיון</dt><dd dir="ltr" style="text-align:right">${esc(p.permit)}</dd>` : ""}
      <dt>מיקום</dt><dd>${esc(p.spatial)}${p.precision ? " · " + esc(p.precision) : ""}</dd>
    </dl>
    ${chips(p.types, "type")}
    ${link ? `<a class="btn secondary" href="${link}" target="_blank" rel="noopener">לדוח המקור</a>` : ""}`;
}

function select(it, fly) {
  if (selected) {
    selected.marker?.setStyle(markerStyle(selected.p, false));
    selected.card?.classList.remove("active");
  }
  selected = it;
  it.card?.classList.add("active");
  if (it.marker) {
    it.marker.setStyle(markerStyle(it.p, true)).bringToFront();
    if (fly) map.flyTo(it.marker.getLatLng(), Math.max(map.getZoom(), 16), { duration: 0.6 });
  }
  showInfo(it.p);
}

function fill(sel, values) {
  [...values].sort((a, b) => String(a).localeCompare(String(b), "he")).forEach((v) => {
    const o = document.createElement("option");
    o.value = o.textContent = v;
    sel.appendChild(o);
  });
}

function matches(p) {
  const q = $("q").value.trim().toLowerCase();
  if (q && !`${p.title} ${p.authors} ${p.desc} ${p.report}`.toLowerCase().includes(q)) return false;
  if ($("period").value && !p.periods.includes($("period").value)) return false;
  if ($("type").value && !p.types.includes($("type").value)) return false;
  if ($("year").value && p.year !== $("year").value) return false;
  return true;
}

function render() {
  const shown = items.filter((it) => matches(it.p));
  const list = $("list");
  list.innerHTML = "";
  Object.values(layers).forEach((g) => g.clearLayers());
  drawStatic();
  shown.forEach((it) => {
    list.appendChild(it.card);
    if (it.marker) (it.p.spatial === "סמוך לגבול" ? layers.edge : layers.finds).addLayer(it.marker);
  });
  const mapped = shown.filter((it) => it.marker).length;
  $("count").textContent = `(${shown.length} מתוך ${items.length})`;
  const unmapped = shown.length - mapped;
  $("unmapped-note").hidden = !unmapped;
  $("unmapped-note").textContent = `${unmapped} מהדוחות ברשימה אינם מופיעים על המפה, כי לא פורסם להם נ״צ.`;
  $("stats").innerHTML = `
    <div class="stat"><b>${shown.length}</b><span>דוחות</span></div>
    <div class="stat"><b>${mapped}</b><span>על המפה</span></div>
    <div class="stat"><b>${new Set(shown.flatMap((it) => it.p.periods)).size}</b><span>תקופות</span></div>`;
  if (selected && !shown.includes(selected)) {
    selected = null;
    $("find-info").innerHTML = `<h3>פרטי ממצא</h3><p style="color:var(--muted);margin:0">לחצו על נקודה במפה או על כרטיס ברשימה.</p>`;
  }
}

let staticFeatures = { boundary: null, aqueduct: [] };
function drawStatic() {
  if (staticFeatures.boundary) layers.boundary.addLayer(staticFeatures.boundary);
  staticFeatures.aqueduct.forEach((m) => layers.aqueduct.addLayer(m));
}

Promise.all([
  fetch("data/archaeology.geojson").then((r) => r.json()),
  fetch("data/ramla-boundary.geojson").then((r) => r.json()),
  fetch("data/ramla-aqueduct.geojson").then((r) => r.json()),
]).then(([finds, boundary, aq]) => {
  staticFeatures.boundary = L.geoJSON(boundary, {
    style: { color: BROWN, weight: 2, dashArray: "6 6", fillColor: "#CFB59B", fillOpacity: 0.12 },
    interactive: false,
  });
  staticFeatures.aqueduct = aq.features.map((f) => {
    const [lng, lat] = f.geometry.coordinates;
    const p = f.properties;
    return L.circleMarker([lat, lng], { radius: 7, color: "#FFFFFF", weight: 2.5, fillColor: MAGENTA, fillOpacity: 1 })
      .bindPopup(`<strong>${esc(p.title)}</strong><br>${esc(p.place)}<br><small>${esc(p.note)}</small>${safeUrl(p.url) ? `<br><a href="${safeUrl(p.url)}" target="_blank" rel="noopener">למקור</a>` : ""}`);
  });

  const periods = new Set(), types = new Set(), years = new Set();
  items = finds.features
    .map((f) => ({ p: f.properties, g: f.geometry }))
    .sort((a, b) => (b.p.year || "").localeCompare(a.p.year || "") || a.p.title.localeCompare(b.p.title, "he"))
    .map(({ p, g }) => {
      p.periods.forEach((x) => periods.add(x));
      p.types.forEach((x) => types.add(x));
      if (p.year) years.add(p.year);
      const it = { p, marker: null, card: null };
      if (g) {
        const [lng, lat] = g.coordinates;
        it.marker = L.circleMarker([lat, lng], markerStyle(p, false))
          .bindTooltip(p.title, { direction: "top", offset: [0, -8] })
          .on("click", () => { select(it, false); it.card.scrollIntoView({ block: "nearest", behavior: "smooth" }); });
      }
      const card = document.createElement("article");
      card.className = "card arch-card";
      card.tabIndex = 0;
      card.innerHTML = `
        <span class="year">${esc(p.year) || "ללא שנה"}</span>
        <h3>${esc(p.title)}</h3>
        <span class="meta">${esc(p.report)}</span>
        ${chips(p.periods)}
        ${it.marker ? "" : `<span class="unmapped">לא ממופה</span>`}`;
      card.addEventListener("click", () => select(it, true));
      card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(it, true); } });
      it.card = card;
      return it;
    });

  fill($("period"), periods);
  fill($("type"), types);
  [...years].sort().reverse().forEach((y) => { const o = document.createElement("option"); o.value = o.textContent = y; $("year").appendChild(o); });
  render();
  const pts = items.filter((it) => it.marker).map((it) => it.marker.getLatLng());
  if (pts.length) map.fitBounds(L.latLngBounds(pts), { padding: [30, 30] });
}).catch((err) => {
  console.error("שגיאה בטעינת נתוני הממצאים", err);
  $("stats").textContent = "לא ניתן לטעון את נתוני הממצאים.";
});

["q", "period", "type", "year"].forEach((id) => $(id).addEventListener("input", render));
$("reset").addEventListener("click", () => {
  ["q", "period", "type", "year"].forEach((id) => ($(id).value = ""));
  render();
});

document.querySelectorAll("[data-layer]").forEach((box) => {
  box.addEventListener("change", () => {
    const layer = layers[box.dataset.layer];
    box.checked ? layer.addTo(map) : map.removeLayer(layer);
  });
});
