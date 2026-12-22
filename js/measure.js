// סרגל מדידה: מרחק בקו ישר ומרחק הליכה לפי הדרכים, בין נקודות שמסמנים על מפת כלי התכנון.
// מסלולי ההליכה מגיעים משירות OSRM להולכי רגל של FOSSGIS (נתוני OpenStreetMap).
(() => {
  "use strict";
  const planner = window.__planner;
  if (!planner) return;
  const { map, lines } = planner;

  const ROUTE_URL = "https://routing.openstreetmap.de/routed-foot/route/v1/foot/";
  const WALK_M_PER_MIN = 75; // 4.5 קמ"ש
  const SNAP_PX = 15; // היצמדות לתחנה
  const GAP_MS = 1100; // תנאי השירות: לכל היותר בקשה אחת בשנייה
  const STRAIGHT = "#1d1d1b", WALK = "#1668c7";
  const LETTERS = "אבגדהוזחטיכלמנסעפצקרשת";

  const $ = (s) => document.querySelector(s);
  const mapEl = map.getContainer();
  const btn = $("#btn-ruler"), undoBtn = $("#btn-ruler-undo"), clearBtn = $("#btn-ruler-clear");
  const out = $("#ruler-result");

  map.createPane("measure").style.zIndex = 620; // מעל התחנות
  map.createPane("measure-labels").style.zIndex = 645;
  map.createPane("measure-points").style.zIndex = 660;
  const renderer = L.svg({ pane: "measure" });
  const drawn = L.layerGroup().addTo(map); // קווים ותוויות
  const pointLayer = L.layerGroup().addTo(map);

  let active = false;
  let following = false; // קו "גומיה" שעוקב אחרי העכבר
  let points = []; // { ll: L.LatLng, station: שם או null, marker }
  const routes = new Map(); // מפתח קטע -> { status: "wait"|"ok"|"fail", ... }
  const queue = [];
  let busy = false;
  const rubber = L.polyline([], { renderer, pane: "measure", color: STRAIGHT, weight: 2, dashArray: "4 4", interactive: false });
  let rubberLabel = null;

  const fmt = (m) => `${Math.round(m).toLocaleString("he-IL")} מ׳`;
  const minutes = (m) => `${Math.max(1, Math.round(m / WALK_M_PER_MIN))} דק׳`;
  const letter = (i) => LETTERS[i] || String(i + 1);
  const key = (a, b) => [a.lat, a.lng, b.lat, b.lng].map((v) => v.toFixed(6)).join(",");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  // ---------- מסלול הליכה ----------
  function want(a, b) {
    const k = key(a, b);
    let r = routes.get(k);
    if (!r) {
      r = { status: "wait" };
      routes.set(k, r);
      queue.push({ k, a, b, r });
      pump();
    }
    return r;
  }

  async function pump() {
    if (busy) return;
    busy = true;
    while (queue.length) {
      const { k, a, b, r } = queue.shift();
      // קטע שכבר לא מוצג (נוקה או נגרר) לא נשלח לשירות
      if (!segments().some(([p, q]) => key(p.ll, q.ll) === k)) { routes.delete(k); continue; }
      try {
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), 15000);
        const res = await fetch(`${ROUTE_URL}${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`, { signal: ctl.signal });
        const data = await res.json();
        clearTimeout(timer);
        if (data.code !== "Ok") throw new Error(data.code);
        const path = data.routes[0].geometry.coordinates.map(([lng, lat]) => L.latLng(lat, lng));
        const [wa, wb] = data.waypoints.map((w) => L.latLng(w.location[1], w.location[0]));
        // הקטע מהנקודה שסומנה עד הדרך הקרובה נספר גם הוא
        const gapA = map.distance(a, wa), gapB = map.distance(b, wb);
        Object.assign(r, { status: "ok", path, wa, wb, gapA, gapB, dist: data.routes[0].distance + gapA + gapB });
      } catch (e) {
        r.status = "fail";
      }
      render();
      await new Promise((done) => setTimeout(done, GAP_MS));
    }
    busy = false;
  }

  // ---------- ציור ----------
  const segments = () => points.slice(1).map((p, i) => [points[i], p]);

  function line(latlngs, style) {
    L.polyline(latlngs, Object.assign({ renderer, pane: "measure", interactive: false }, style)).addTo(drawn);
  }

  function label(at, text, cls) {
    return L.marker(at, {
      pane: "measure-labels", interactive: false, keyboard: false,
      icon: L.divIcon({ className: "pl-ruler-label " + cls, html: `<span>${text}</span>`, iconSize: [0, 0] }),
    });
  }

  function middle(path) {
    let total = 0;
    const d = path.slice(1).map((p, i) => { const x = map.distance(path[i], p); total += x; return x; });
    let half = total / 2;
    for (let i = 0; i < d.length; i++) {
      if (half <= d[i] && d[i]) {
        const t = half / d[i], a = path[i], b = path[i + 1];
        return L.latLng(a.lat + (b.lat - a.lat) * t, a.lng + (b.lng - a.lng) * t);
      }
      half -= d[i];
    }
    return path[0];
  }

  function render() {
    drawn.clearLayers();
    let straight = 0, walk = 0, waiting = 0, failed = 0, far = false;
    const rows = segments().map(([a, b], i) => {
      const d = map.distance(a.ll, b.ll);
      const r = want(a.ll, b.ll);
      straight += d;
      line([a.ll, b.ll], { color: "#fff", weight: 6, opacity: 0.8 });
      line([a.ll, b.ll], { color: STRAIGHT, weight: 3 });
      label(middle([a.ll, b.ll]), fmt(d), "straight").addTo(drawn);
      let walkText = "מחשב…";
      if (r.status === "ok") {
        walk += r.dist;
        if (Math.max(r.gapA, r.gapB) > 100) far = true;
        line(r.path, { color: "#fff", weight: 8, opacity: 0.85 });
        line(r.path, { color: WALK, weight: 4, dashArray: "8 6" });
        line([a.ll, r.wa], { color: WALK, weight: 3, dashArray: "2 6" });
        line([r.wb, b.ll], { color: WALK, weight: 3, dashArray: "2 6" });
        label(middle(r.path), `🚶 ${fmt(r.dist)}`, "walk").addTo(drawn);
        walkText = `${fmt(r.dist)} · ${minutes(r.dist)}`;
      } else if (r.status === "fail") {
        failed++;
        walkText = "לא זמין";
      } else waiting++;
      const name = (p, j) => letter(j) + (p.station ? ` (${esc(p.station)})` : "");
      return `<li><b>${name(a, i)} ← ${name(b, i + 1)}</b><span class="straight">קו ישר: ${fmt(d)}</span><span class="walk">בהליכה: ${walkText}</span></li>`;
    });

    undoBtn.disabled = clearBtn.disabled = !points.length;
    if (!rows.length) {
      out.innerHTML = !active ? "" : points.length ? "<p>לחצו על נקודה ב׳.</p>" : "<p>לחצו על נקודה א׳ במפה.</p>";
      return;
    }
    const total = waiting ? "מחשב…" : failed ? "לא זמין" : `${fmt(walk)} · ${minutes(walk)}`;
    out.innerHTML = `<p class="pl-ruler-total"><span class="straight">קו ישר: <b>${fmt(straight)}</b></span><span class="walk">בהליכה: <b>${total}</b></span></p>`
      + (rows.length > 1 ? `<ol>${rows.join("")}</ol>` : "")
      + (failed ? '<p>שירות המסלולים לא ענה, ולכן מוצג רק הקו הישר. <button type="button" id="btn-ruler-retry">ניסיון נוסף</button></p>' : "")
      + (far ? "<p>אחת הנקודות רחוקה מדרך ממופה. הקטע המנוקד עד הדרך נספר בקו ישר.</p>" : "");
    const retry = $("#btn-ruler-retry");
    if (retry) retry.onclick = () => { routes.forEach((r, k) => { if (r.status === "fail") routes.delete(k); }); render(); };
  }

  // ---------- נקודות ----------
  function snap(ll) {
    const at = map.latLngToContainerPoint(ll);
    let best = null, bestD = SNAP_PX;
    lines.forEach((l) => l.stations.forEach((s) => {
      if (!map.hasLayer(s.marker)) return;
      const d = at.distanceTo(map.latLngToContainerPoint(s.marker.getLatLng()));
      if (d <= bestD) { best = s; bestD = d; }
    }));
    return best ? { ll: best.marker.getLatLng(), station: best.name } : { ll, station: null };
  }

  function addPoint(ll) {
    const p = snap(ll);
    p.marker = L.marker(p.ll, {
      pane: "measure-points", draggable: true,
      icon: L.divIcon({ className: "", html: `<div class="pl-ruler-point">${letter(points.length)}</div>`, iconSize: [22, 22], iconAnchor: [11, 11] }),
    }).addTo(pointLayer);
    p.marker.on("click", () => { if (p === points[points.length - 1]) stopFollowing(); });
    p.marker.on("dragstart", () => { stopFollowing(); drawn.clearLayers(); });
    p.marker.on("dragend", () => {
      const s = snap(p.marker.getLatLng());
      p.ll = s.ll;
      p.station = s.station;
      p.marker.setLatLng(s.ll);
      render();
    });
    points.push(p);
    following = true;
    render();
  }

  function stopFollowing() {
    following = false;
    rubber.remove();
    rubberLabel?.remove();
    rubberLabel = null;
  }

  function undo() {
    stopFollowing();
    const p = points.pop();
    if (p) p.marker.remove();
    following = active && points.length > 0;
    render();
  }

  function clear() {
    stopFollowing();
    points = [];
    pointLayer.clearLayers();
    render();
  }

  function setActive(on) {
    if (on === active) return;
    active = on;
    btn.classList.toggle("on", on);
    btn.setAttribute("aria-pressed", on);
    if (on) {
      map.closePopup();
      document.dispatchEvent(new CustomEvent("planner:measure-on"));
    } else stopFollowing();
    mapEl.classList.toggle("measuring", on);
    render();
  }

  map.on("click", (e) => { if (active) addPoint(e.latlng); });
  map.on("mousemove", (e) => {
    if (!active || !following || !points.length) return;
    const from = points[points.length - 1].ll;
    rubber.setLatLngs([from, e.latlng]).addTo(map);
    rubberLabel?.remove();
    rubberLabel = label(e.latlng, fmt(map.distance(from, e.latlng)), "cursor").addTo(map);
  });
  mapEl.addEventListener("mouseleave", () => { rubber.remove(); rubberLabel?.remove(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setActive(false); });
  // הפעלת כלי עריכה מכבה את הסרגל (המדידה נשארת על המפה)
  ["#btn-add", "#btn-edit-route", "#btn-pencil"].forEach((s) => $(s).addEventListener("click", () => setActive(false)));
  btn.onclick = () => setActive(!active);
  undoBtn.onclick = undo;
  clearBtn.onclick = clear;
})();
