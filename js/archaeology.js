// אטלס ממצאים ארכיאולוגיים: טוען data/archaeology.geojson ומציג מפה, סינון ורשימה
const BROWN = "#543B2B";  // מסגרת: סמוך לגבול
const MAGENTA = "#F037B0"; // נבחר / אמת המים

// קבוצות תקופות לפי סדר כרונולוגי; צבע הנקודה נקבע לפי התקופה הקדומה ביותר בממצא
const GROUPS = [
  { name: "פרהיסטוריה עד הלניסטית", color: "#543B2B", periods: ["פרהיסטורית", "ברונזה וברזל", "הלניסטית"] },
  { name: "רומית וביזנטית", color: "#B67B5B", periods: ["רומית", "ביזנטית"] },
  { name: "אסלאמית קדומה", color: "#D4A63A", periods: ["אומיית", "עבאסית", "אסלאמית קדומה", "פאטמית"] },
  { name: "צלבנית וממלוכית", color: "#5E7C8A", periods: ["צלבנית / איובית", "ממלוכית"] },
  { name: "עות׳מאנית ומנדטורית", color: "#7C8B4F", periods: ["עות׳מאנית", "מנדטורית"] },
  { name: "ללא תקופה מזוהה", color: "#8C8B87", periods: [] },
];
const ORDER = GROUPS.flatMap((g) => g.periods);
function groupOf(p) {
  const first = [...p.periods].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b))[0];
  return GROUPS.find((g) => g.periods.includes(first)) || GROUPS[GROUPS.length - 1];
}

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
    color: active ? "#FFFFFF" : edge ? BROWN : "#FFFFFF",
    weight: edge && !active ? 3 : 2.5,
    fillColor: active ? MAGENTA : groupOf(p).color,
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

const active = { period: new Set(), type: new Set() };

function buildChips(container, key, values, counts, order) {
  const list = order ? order.filter((v) => values.has(v)) : [...values].sort((a, b) => a.localeCompare(b, "he"));
  list.forEach((v) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "fchip";
    b.setAttribute("aria-pressed", "false");
    b.innerHTML = `${esc(v)} <small>${counts[v]}</small>`;
    b.addEventListener("click", () => {
      const on = !active[key].has(v);
      on ? active[key].add(v) : active[key].delete(v);
      b.setAttribute("aria-pressed", on);
      render();
    });
    container.appendChild(b);
  });
}

function anyOf(set, arr) {
  return !set.size || arr.some((x) => set.has(x));
}

function matches(p) {
  const q = $("q").value.trim().toLowerCase();
  if (q && !`${p.title} ${p.authors} ${p.desc} ${p.report}`.toLowerCase().includes(q)) return false;
  if (!anyOf(active.period, p.periods) || !anyOf(active.type, p.types)) return false;
  if ($("year").value && p.year !== $("year").value) return false;
  return true;
}

function hasFilters() {
  return $("q").value.trim() || active.period.size || active.type.size || $("year").value;
}

function resetFilters() {
  $("q").value = "";
  $("year").value = "";
  active.period.clear();
  active.type.clear();
  document.querySelectorAll(".fchip").forEach((b) => b.setAttribute("aria-pressed", "false"));
  render();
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
  $("stats").innerHTML = `מוצגים <b>${shown.length}</b> דוחות מתוך ${items.length} · <b>${mapped}</b> מהם על המפה`;
  $("reset").hidden = !hasFilters();
  const n = active.period.size + active.type.size;
  $("fcount").hidden = !n;
  $("fcount").textContent = n;
  $("empty").hidden = shown.length > 0;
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

  const pc = {}, tc = {};
  items.forEach((it) => {
    it.p.periods.forEach((x) => (pc[x] = (pc[x] || 0) + 1));
    it.p.types.forEach((x) => (tc[x] = (tc[x] || 0) + 1));
  });
  buildChips($("period-chips"), "period", periods, pc, ORDER);
  buildChips($("type-chips"), "type", types, tc);
  [...years].sort().reverse().forEach((y) => { const o = document.createElement("option"); o.value = o.textContent = y; $("year").appendChild(o); });
  render();
  const pts = items.filter((it) => it.marker).map((it) => it.marker.getLatLng());
  if (pts.length) map.fitBounds(L.latLngBounds(pts), { padding: [30, 30] });
}).catch((err) => {
  console.error("שגיאה בטעינת נתוני הממצאים", err);
  $("stats").textContent = "לא ניתן לטעון את נתוני הממצאים.";
});

["q", "year"].forEach((id) => $(id).addEventListener("input", render));
$("reset").addEventListener("click", resetFilters);
$("reset2").addEventListener("click", resetFilters);

// מקרא צבעים
$("legend").innerHTML = GROUPS.map((g) => `<li><span class="swatch dot" style="background:${g.color}"></span>${esc(g.name)}</li>`).join("");

document.querySelectorAll("[data-layer]").forEach((box) => {
  box.addEventListener("change", () => {
    const layer = layers[box.dataset.layer];
    box.checked ? layer.addTo(map) : map.removeLayer(layer);
  });
});
