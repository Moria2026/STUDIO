// כלי תכנון: תוואים ותחנות של רכבת ישראל, הרכבת הקלה, הקו החום והמטרו.
// הנתונים נטענים מ-data/planning/*.geojson (מומרים מ-QGIS בלי שינוי גיאומטריה).
// התוואי נגזר מהתחנות: קטע בין שתי תחנות שלא הוזזו נשאר זהה למקור,
// וקטע שליד תחנה שהוזזה או נוספה הופך לקו ישר בין התחנות הסמוכות.
(() => {
  "use strict";

  const SYSTEMS = [
    { id: "israel-rail", name: "רכבת ישראל", color: "#5E5D59", file: "data/planning/israel-rail.geojson" },
    { id: "metro", name: "מטרו", color: "#F037B0", file: "data/planning/metro.geojson" },
    { id: "brown-line", name: "הקו החום", color: "#543B2B", file: "data/planning/brown-line.geojson",
      note: "מקור: תת\"ל/72/ב, נספח תנוחה (מסמך רקע, לא מחייב)" },
  ];
  const $ = (s) => document.querySelector(s);
  const mapEl = $("#planner-map");
  if (!mapEl || typeof L === "undefined") return;

  const map = L.map(mapEl).setView([31.9275, 34.87], 13);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);

  // ---------- גאומטריה (קירוב מישורי, מספיק בקנה מידה של עיר) ----------
  const KX = Math.cos((31.93 * Math.PI) / 180);
  const toXY = (p) => [p[1] * KX, p[0]]; // p = [lat, lng]
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  // מיקום לאורך קו: אינדקס קטע + שבר (idx + t)
  function project(path, pt) {
    const P = toXY(pt);
    let best = { d: Infinity, pos: 0, pt: path[0] };
    for (let i = 0; i < path.length - 1; i++) {
      const A = toXY(path[i]), B = toXY(path[i + 1]);
      const dx = B[0] - A[0], dy = B[1] - A[1];
      const len2 = dx * dx + dy * dy;
      let t = len2 ? ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy) / len2 : 0;
      t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(P[0] - (A[0] + dx * t), P[1] - (A[1] + dy * t));
      if (d < best.d) best = { d, pos: i + t, pt: lerp(path[i], path[i + 1], t) };
    }
    return best;
  }
  function pointAt(path, pos) {
    const i = Math.min(Math.floor(pos), path.length - 2);
    return lerp(path[i], path[i + 1], pos - i);
  }
  function slice(path, a, b) {
    if (a > b) return slice(path, b, a).reverse();
    const out = [pointAt(path, a)];
    for (let i = Math.floor(a) + 1; i <= Math.floor(b) && i < path.length; i++) {
      if (i > a) out.push(path[i]);
    }
    out.push(pointAt(path, Math.min(b, path.length - 1)));
    return out;
  }

  // ---------- מצב ----------
  const lines = []; // { id, sys, name, group, orig, stations:[], layer, ... }
  const openGroups = new Set();
  const openSystems = new Set(); // רשימות הקווים סגורות כברירת מחדל
  let railOpen = false; // כרטיסיית "רכבות" סגורה כברירת מחדל
  let selected = null;
  let adding = false;
  let seq = 0;
  const closeEnough = (a, b) => Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;

  const groups = {};
  SYSTEMS.forEach((s) => {
    groups[s.id] = {
      origLines: L.layerGroup().addTo(map),
      lines: L.layerGroup().addTo(map),
      stations: L.layerGroup().addTo(map),
    };
  });

  function flattenLine(geom) {
    const parts = geom.type === "MultiLineString" ? geom.coordinates : [geom.coordinates];
    return parts.flat().map(([lng, lat]) => [lat, lng]);
  }

  // איחוד קטעי מקור צמודים של אותו מסדרון לקו רציף אחד (חיבור קצה-לקצה, בלי לשנות קודקודים)
  const TOL = 2e-5; // כ-2 מטר
  const sameEnd = (a, b) => Math.abs(a[0] - b[0]) < TOL && Math.abs(a[1] - b[1]) < TOL;
  function mergeChains(feats) {
    const byGroup = new Map();
    feats.forEach((f) => {
      const g = f.properties.group || f.properties.name || "";
      if (!byGroup.has(g)) byGroup.set(g, []);
      byGroup.get(g).push({ f, path: flattenLine(f.geometry) });
    });
    const out = [];
    byGroup.forEach((items, group) => {
      const chains = [];
      while (items.length) {
        const first = items.shift();
        const chain = { path: first.path.slice(), feats: [first.f] };
        let grew = true;
        while (grew) {
          grew = false;
          for (let i = 0; i < items.length; i++) {
            const q = items[i].path, head = chain.path[0], tail = chain.path[chain.path.length - 1];
            let np = null;
            if (sameEnd(tail, q[0])) np = chain.path.concat(q.slice(1));
            else if (sameEnd(tail, q[q.length - 1])) np = chain.path.concat(q.slice(0, -1).reverse());
            else if (sameEnd(head, q[q.length - 1])) np = q.concat(chain.path.slice(1));
            else if (sameEnd(head, q[0])) np = q.slice().reverse().concat(chain.path.slice(1));
            if (np) { chain.path = np; chain.feats.push(items[i].f); items.splice(i, 1); grew = true; break; }
          }
        }
        chains.push(chain);
      }
      chains.forEach((c, i) => {
        const pr = Object.assign({}, c.feats[0].properties, { group });
        ["ISACTIVE", "UPGRAD"].forEach((k) => {
          const v = [...new Set(c.feats.map((f) => f.properties[k]).filter(Boolean))];
          if (v.length) pr[k] = v.join(" / ");
        });
        pr.segments = c.feats.length;
        out.push({ name: chains.length > 1 ? `${group} (${i + 1})` : group, path: c.path, props: pr });
      });
    });
    return out;
  }

  function addLine(sys, name, path, props = {}) {
    const line = {
      id: `${sys.id}-${lines.length}`, sys, name, props, group: props.group || name, orig: path, custom: null, follow: true, stations: [], visible: true,
      layer: L.polyline(path, { color: sys.color, weight: 5, opacity: 0.9 }).addTo(groups[sys.id].lines),
      ghost: L.polyline(path, { color: sys.color, weight: 3, opacity: 0.55, dashArray: "6 8", interactive: false }),
    };
    line.layer.on("click", (e) => {
      if (pencil) return;
      if (editRoute && selected === line) { L.DomEvent.stopPropagation(e); insertVertex(line, e.latlng); } else selectLine(line);
    });
    const info = [name, props.ISACTIVE, props.UPGRAD].filter(Boolean).join(" · ");
    line.layer.bindTooltip(info, { sticky: true });
    lines.push(line);
    return line;
  }

  function addStation(line, name, latlng, extra = {}) {
    const pr = project(base(line), latlng);
    const st = {
      id: ++seq, name, line, latlng: latlng.slice(), origLatlng: extra.added ? null : latlng.slice(), ref: extra.added ? null : latlng.slice(),
      pos: pr.pos, proj: pr.pt, added: !!extra.added, marker: null, props: extra.props || {},
    };
    st.marker = L.marker(latlng, { draggable: false, icon: stationIcon(line.sys.color, !extra.added && (st.props.origin === "strategic" || st.props.status === "בבניה")), zIndexOffset: 500 })
      .bindTooltip(() => [st.name, st.props.status === "נוסעים" ? "קיימת" : st.props.status || (st.props.origin === "strategic" ? "מתוכננת" : "")].filter(Boolean).join(" · "), { direction: "top", offset: [0, -8] })
      .on("click", (e) => { L.DomEvent.stopPropagation(e); if (!adding && !pencil) openPopup(st); })
      .on("dragend", () => { remember(line); st.latlng = [st.marker.getLatLng().lat, st.marker.getLatLng().lng]; refresh(line); updateButtons(); })
      .addTo(groups[line.sys.id].stations);
    line.stations.push(st);
    return st;
  }

  function stationIcon(color, hollow) {
    return L.divIcon({
      className: "",
      html: `<div style="width:16px;height:16px;border-radius:50%;background:${hollow ? "#fff" : color};border:3px solid ${hollow ? color : "#fff"};box-shadow:0 0 0 1px #0006"></div>`,
      iconSize: [16, 16], iconAnchor: [8, 8],
    });
  }

  const base = (l) => l.custom || l.orig; // התוואי שעליו נשענים חיתוכי הקטעים (מקור או תוואי ערוך)
  // תחנה "הוזזה" ביחס לתוואי הנוכחי: לא תחנה חדשה ולא תחנה שעמדה במקומה בעת העריכה האחרונה
  const isMoved = (st) => !st.ref || !closeEnough(st.latlng, st.ref);
  // שונתה ביחס למקור QGIS (לייצוא ולסימון "שונה")
  const changedFromOrig = (st) => st.added || !closeEnough(st.latlng, st.origLatlng);

  // קטע ליד תחנה שהוזזה: משמרים את צורת המסילה (קשתות) ומסיטים אותה בהדרגה אל התחנה.
  // ההסטה דועכת לאורך עד BEND_M מטרים, ומתאפסת בתחנה השכנה שלא הוזזה.
  const BEND_M = 800;
  const M_LAT = 111320;
  function bend(bs, a, b) {
    const sl = slice(bs, a.pos, b.pos);
    const m = (p, q) => Math.hypot((q[0] - p[0]) * M_LAT, (q[1] - p[1]) * M_LAT * KX);
    const cum = [0];
    for (let i = 1; i < sl.length; i++) cum.push(cum[i - 1] + m(sl[i - 1], sl[i]));
    const total = cum[cum.length - 1];
    if (!total) return [a.pt, b.pt];
    const R = Math.min(BEND_M, total);
    const w = (d) => { const u = Math.min(1, d / R); return 1 - 3 * u * u + 2 * u * u * u; };
    return sl.map((pt, i) => {
      const wa = w(cum[i]), wb = w(total - cum[i]);
      return [pt[0] + a.d[0] * wa + b.d[0] * wb, pt[1] + a.d[1] * wa + b.d[1] * wb];
    });
  }

  // בניית התוואי מהתחנות
  function buildRoute(line) {
    const bs = base(line);
    const sts = line.stations.slice().sort((a, b) => a.pos - b.pos);
    const end = bs.length - 1;
    const anchors = [
      { pos: 0, pt: bs[0], moved: false, d: [0, 0] },
      ...sts.map((s) => ({ pos: s.pos, pt: isMoved(s) ? s.latlng : s.proj, moved: isMoved(s), d: isMoved(s) ? [s.latlng[0] - s.proj[0], s.latlng[1] - s.proj[1]] : [0, 0] })),
      { pos: end, pt: bs[end], moved: false, d: [0, 0] },
    ];
    let out = [];
    for (let i = 0; i < anchors.length - 1; i++) {
      const a = anchors[i], b = anchors[i + 1];
      const seg = a.moved || b.moved ? bend(bs, a, b) : slice(bs, a.pos, b.pos);
      out = out.concat(out.length ? seg.slice(1) : seg);
    }
    return out.filter((p, i) => i === 0 || !closeEnough(p, out[i - 1]));
  }

  // אחרי עריכת תוואי: מחשבים מחדש את מיקום התחנות על התוואי החדש
  function rebase(line, path) {
    line.custom = path;
    line.stations.forEach((s) => {
      s.ref = s.latlng.slice();
      const pr = project(path, s.latlng);
      s.pos = pr.pos;
      s.proj = pr.pt;
    });
  }

  function isDirty(line) {
    return line.stations.some(changedFromOrig) || line.removed.length > 0 || !!line.custom;
  }

  function refresh(line) {
    // כשהתוואי לא עוקב אחרי התחנות, הזזת תחנה לא משנה אותו
    line.layer.setLatLngs(line.follow ? buildRoute(line) : base(line));
    showHandles();
    renderPanel();
  }

  // ---------- חלונית וחלון קופץ ----------
  function openPopup(st) {
    const div = document.createElement("div");
    div.className = "pl-popup";
    div.innerHTML = `<label>שם התחנה<br><input type="text"></label><br><button type="button" data-a="ok">שמירה</button><button type="button" data-a="del">מחיקה</button>`;
    div.querySelector("input").value = st.name;
    div.querySelector('[data-a="ok"]').onclick = () => {
      const name = div.querySelector("input").value.trim();
      if (name && name !== st.name) { remember(st.line); st.name = name; updateButtons(); }
      map.closePopup();
    };
    div.querySelector('[data-a="del"]').onclick = () => {
      map.closePopup();
      remember(st.line);
      st.marker.remove();
      st.line.stations = st.line.stations.filter((x) => x !== st);
      if (!st.added) st.line.removed.push(st);
      refresh(st.line);
      updateButtons();
    };
    L.popup().setLatLng(st.marker.getLatLng()).setContent(div).openOn(map);
  }

  function selectLine(line) {
    selected = line;
    adding = false;
    cancelStroke();
    lines.forEach((l) => l.stations.forEach((s) => {
      const on = l === line;
      if (s.marker.dragging) on ? s.marker.dragging.enable() : s.marker.dragging.disable();
      s.marker.setOpacity(!line || on ? 1 : 0.55);
      if (on) s.marker.getElement()?.style.setProperty("cursor", "grab");
    }));
    lines.forEach((l) => l.layer.setStyle({ weight: l === line ? 8 : 5 }));
    updateButtons();
    renderPanel();
  }

  function updateButtons() {
    $("#btn-add").disabled = !selected;
    $("#btn-reset-line").disabled = !selected;
    $("#btn-edit-route").disabled = !selected;
    $("#btn-edit-route").classList.toggle("on", editRoute);
    $("#follow-stations").disabled = !selected;
    $("#follow-stations").checked = selected ? selected.follow : true;
    $("#btn-add").classList.toggle("on", adding);
    mapEl.classList.toggle("adding", adding);
    $("#btn-pencil").disabled = !selected;
    $("#btn-pencil").classList.toggle("on", pencil);
    $("#btn-pencil").setAttribute("aria-pressed", pencil);
    $("#btn-undo").disabled = !history.length;
    mapEl.classList.toggle("pencil", pencil);
    map.dragging[pencil ? "disable" : "enable"]();
    $("#planner-selected").textContent = selected ? `הקו הנבחר: ${selected.sys.name} · ${selected.name}` : "בחרו קו כדי לערוך אותו.";
    $("#planner-hint").textContent = pencil
      ? "ציירו בגרירה: מתחילים על הקו ומסיימים על הקו, ורק הקטע שביניהם מוחלף. ציור מקצה הקו החוצה מאריך אותו. להזזת המפה כבו את העיפרון."
      : adding
      ? "לחצו על המפה במקום התחנה החדשה. היא תיכנס לקו הנבחר במקום המתאים לפי הקרבה."
      : editRoute
        ? "גררו נקודה בקו כדי לעוות אותו. לחיצה על הקו מוסיפה נקודה, ולחיצה כפולה על נקודה מוחקת אותה."
        : "";
  }

  function resetLine(line) {
    history = history.filter((h) => h.line !== line);
    line.stations.filter((s) => s.added).forEach((s) => s.marker.remove());
    line.stations = line.stations.filter((s) => !s.added);
    line.removed.forEach((s) => { s.marker.addTo(groups[line.sys.id].stations); line.stations.push(s); });
    line.removed = [];
    line.custom = null;
    line.follow = true;
    line.stations.forEach((s) => {
      s.latlng = s.origLatlng.slice();
      s.ref = s.origLatlng.slice();
      s.name = s.origName;
      s.marker.setLatLng(s.latlng);
    });
    line.stations.forEach((s) => { const pr = project(line.orig, s.latlng); s.pos = pr.pos; s.proj = pr.pt; });
    line.layer.setLatLngs(line.orig);
    refresh(line);
    updateButtons();
  }

  // ---------- עריכת תוואי (קודקודים) ----------
  let editRoute = false;
  const vertexLayer = L.layerGroup().addTo(map);
  const curPath = (line) => line.layer.getLatLngs().map((p) => [p.lat, p.lng]);

  function commitRoute(line, path) {
    rebase(line, path);
    line.layer.setLatLngs(path);
    showHandles();
    renderPanel();
  }

  function insertVertex(line, ll) {
    const path = curPath(line);
    const pr = project(path, [ll.lat, ll.lng]);
    path.splice(Math.floor(pr.pos) + 1, 0, pr.pt);
    remember(line);
    commitRoute(line, path);
    updateButtons();
  }

  function showHandles() {
    vertexLayer.clearLayers();
    if (!editRoute || !selected) return;
    const path = curPath(selected);
    const view = map.getBounds().pad(0.1);
    let shown = 0;
    path.forEach((pt, i) => {
      if (shown > 500 || !view.contains(pt)) return;
      shown++;
      const m = L.marker(pt, {
        draggable: true, zIndexOffset: 800,
        icon: L.divIcon({ className: "", html: '<div class="pl-vertex"></div>', iconSize: [12, 12], iconAnchor: [6, 6] }),
      }).addTo(vertexLayer);
      m.bindTooltip("גררו להזזה · לחיצה כפולה למחיקה", { direction: "top", offset: [0, -6] });
      m.on("dragstart", () => remember(selected)); // לפני שהגרירה משנה את הקו
      m.on("drag", () => { path[i] = [m.getLatLng().lat, m.getLatLng().lng]; selected.layer.setLatLngs(path); });
      m.on("dragend", () => { commitRoute(selected, path); updateButtons(); });
      m.on("dblclick", (e) => {
        L.DomEvent.stopPropagation(e);
        if (path.length > 2) { remember(selected); path.splice(i, 1); commitRoute(selected, path); updateButtons(); }
      });
    });
  }
  map.on("moveend", showHandles);
  map.doubleClickZoom.disable();

  // ---------- עיפרון: שרטוט חופשי של קטע בתוואי ----------
  const SNAP_PX = 25;
  let pencil = false;
  let history = []; // מצב הקו לפני כל פעולת עריכה, לביטול
  let stroke = null; // { id, pts: [נקודות מסך], preview }
  const pointers = new Set();
  const px = (ll) => map.latLngToContainerPoint(ll);
  const pxDist = (a, b) => px(a).distanceTo(px(b));

  function say(text) {
    $("#planner-hint").textContent = text;
  }

  // מחזיר את התוואי החדש ואת גבולות הקטע שהוחלף (מיקומים על התוואי הישן), או הודעת שגיאה
  function reshape(path, draw) {
    const end = path.length - 1;
    const info = (pt) => {
      const pr = project(path, pt);
      const tip = pxDist(pt, path[0]) <= SNAP_PX ? 0 : pxDist(pt, path[end]) <= SNAP_PX ? end : null;
      return { on: pxDist(pt, pr.pt) <= SNAP_PX, pos: pr.pos, tip };
    };
    let pts = draw.slice(), a = info(pts[0]), b = info(pts[pts.length - 1]);
    if (!a.on) {
      if (!b.on) return { error: "הציור לא נגע בקו הנבחר. התחילו או סיימו על הקו." };
      pts.reverse();
      [a, b] = [b, a];
    }
    // כאן ההתחלה על הקו
    if (!b.on) {
      if (a.tip === null) return { error: "כדי להאריך את הקו התחילו לצייר בקצה שלו. כדי לשנות קטע, סיימו על הקו." };
      return a.tip === 0
        ? { path: pts.reverse().concat(path.slice(1)), from: 0, to: 0 }
        : { path: path.slice(0, -1).concat(pts), from: end, to: end };
    }
    if (a.tip !== null) a.pos = a.tip;
    if (b.tip !== null) b.pos = b.tip;
    if (a.pos > b.pos) { pts.reverse(); [a, b] = [b, a]; }
    if (b.pos - a.pos < 1e-9) return { error: "נקודת ההתחלה והסיום זהות. ציירו קטע ארוך יותר." };
    const head = slice(path, 0, a.pos), tail = slice(path, b.pos, end);
    const out = head.concat(pts, tail).filter((p, i, all) => i === 0 || !closeEnough(p, all[i - 1]));
    return { path: out, from: a.pos, to: b.pos };
  }

  function applyStroke(line, draw) {
    const path = curPath(line);
    const res = reshape(path, draw);
    if (res.error) return say(res.error);
    remember(line);
    // תחנות על הקטע שהוחלף (כולל קצה שהוארך) עוברות לתוואי החדש
    line.stations.forEach((s) => {
      const pos = project(path, s.latlng).pos;
      const inside = res.from === res.to ? false : pos > res.from && pos < res.to;
      if (!inside) return;
      s.latlng = project(draw, s.latlng).pt;
      s.marker.setLatLng(s.latlng);
    });
    commitRoute(line, res.path);
    updateButtons();
  }

  // צילום מצב של קו לפני פעולה: התוואי, רשימת התחנות ומה ששמור בכל תחנה
  function remember(line) {
    history.push({
      line, custom: line.custom, follow: line.follow, shown: curPath(line), removed: line.removed.slice(),
      stations: line.stations.map((s) => ({ s, name: s.name, latlng: s.latlng.slice(), ref: s.ref && s.ref.slice(), pos: s.pos, proj: s.proj })),
    });
  }

  function undo() {
    const h = history.pop();
    if (!h) return;
    map.closePopup();
    const kept = new Set(h.stations.map((x) => x.s));
    h.line.stations.filter((s) => !kept.has(s)).forEach((s) => s.marker.remove()); // נוספו אחרי הצילום
    const group = groups[h.line.sys.id];
    h.stations.filter(({ s }) => !h.line.stations.includes(s)).forEach(({ s }) => {
      s.marker.addTo(group.stations); // נמחקו אחרי הצילום
      s.marker.setOpacity(h.line === selected ? 1 : 0.55);
      if (s.marker.dragging) h.line === selected ? s.marker.dragging.enable() : s.marker.dragging.disable();
    });
    h.line.stations = h.stations.map(({ s, name, latlng, ref, pos, proj }) => {
      Object.assign(s, { name, latlng, ref, pos, proj });
      s.marker.setLatLng(latlng);
      return s;
    });
    h.line.removed = h.removed;
    h.line.custom = h.custom;
    h.line.follow = h.follow;
    h.line.layer.setLatLngs(h.shown);
    showHandles();
    renderPanel();
    updateButtons();
  }

  // לחיצה על קו אחר בזמן שהעיפרון פעיל בוחרת אותו
  function tapSelect(ll) {
    const at = [ll.lat, ll.lng];
    const dist = (l) => pxDist(at, project(curPath(l), at).pt);
    const near = lines.filter((l) => map.hasLayer(l.layer)).map((l) => ({ l, d: dist(l) }))
      .filter((x) => x.d <= 10).sort((a, b) => a.d - b.d);
    if (near.length && !near.some((x) => x.l === selected)) selectLine(near[0].l);
  }

  function cancelStroke() {
    stroke?.preview.remove();
    stroke = null;
  }
  const eventPoint = (e) => map.mouseEventToContainerPoint(e);

  mapEl.addEventListener("pointerdown", (e) => {
    pointers.add(e.pointerId);
    if (pointers.size > 1) return cancelStroke(); // שתי אצבעות: זום, לא ציור
    if (!pencil || !selected || e.button !== 0 || e.target.closest(".leaflet-control, .leaflet-popup")) return;
    e.preventDefault();
    map.closePopup();
    mapEl.setPointerCapture(e.pointerId);
    stroke = {
      id: e.pointerId, pts: [eventPoint(e)],
      preview: L.polyline([], { color: selected.sys.color, weight: 4, dashArray: "2 7", interactive: false }).addTo(map),
    };
  });
  mapEl.addEventListener("pointermove", (e) => {
    if (!stroke || e.pointerId !== stroke.id) return;
    const p = eventPoint(e);
    if (p.distanceTo(stroke.pts[stroke.pts.length - 1]) < 2) return;
    stroke.pts.push(p);
    stroke.preview.addLatLng(map.containerPointToLatLng(p));
  });
  const release = (e) => {
    pointers.delete(e.pointerId);
    if (!stroke || e.pointerId !== stroke.id) return;
    const pts = stroke.pts;
    cancelStroke();
    if (e.type === "pointercancel") return;
    if (pts.length < 3) return tapSelect(map.containerPointToLatLng(pts[0])); // לחיצה בלי גרירה
    const draw = L.LineUtil.simplify(pts, 1.5).map((p) => {
      const ll = map.containerPointToLatLng(p);
      return [ll.lat, ll.lng];
    });
    applyStroke(selected, draw);
  };
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  map.on("zoomstart", cancelStroke);

  // ---------- שכבת ממצאים ארכיאולוגיים ----------
  map.createPane("finds").style.zIndex = 450; // מעל הקווים, מתחת לתחנות
  const findsLayer = L.layerGroup(); // כבויה כברירת מחדל, מדליקים בתיבת הסימון
  const findsRenderer = L.svg({ pane: "finds" });

  const FIND_POPUP = { maxWidth: Math.min(300, mapEl.clientWidth - 70), maxHeight: Math.max(200, Math.min(480, mapEl.clientHeight - 70)) };
  // תמונה והסבר קצר לכל ממצא, לפי מזהה (לאמת המים לפי כתובת הדוח). נבנה ב-tools/fetch_find_media.py.
  // בלי הקובץ החלונות מציגים את שאר הנתונים כרגיל
  let findsMedia = {};
  fetch("data/finds-media.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((m) => { findsMedia = m; }).catch(() => {});
  function mediaHtml(key) {
    const m = findsMedia[key];
    if (!m) return "";
    const full = safeUrl(m.full || m.img);
    const pic = full && m.img
      ? `<figure class="pl-find-pic"><a href="${esc(full)}" target="_blank" rel="noopener" title="פתיחת התמונה"><img src="${esc(m.img)}" alt="${esc(m.caption)}"></a><figcaption>${esc(m.caption)}<span>${esc(m.credit)}</span></figcaption></figure>`
      : "";
    return `${pic}${m.text ? `<p>${esc(m.text)}</p>` : ""}${m.none ? '<p class="pl-find-meta">אין בדוח תמונה של הממצא.</p>' : ""}`;
  }

  function findDot(latlng, color, title, html, id) {
    L.circleMarker(latlng, { renderer: findsRenderer, pane: "finds", radius: 7, color: "#fff", weight: 2, fillColor: color, fillOpacity: 1, bubblingMouseEvents: false })
      .bindTooltip(esc(title), { direction: "top", offset: [0, -6] })
      .bindPopup(() => popupEl(html(), id), FIND_POPUP)
      .addTo(findsLayer);
  }
  const link = (url, label) => (safeUrl(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener">${label}</a>` : "");
  const points = (file) => fetch(file).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((g) => g.features.filter((f) => f.geometry));
  const latLngOf = (f) => [f.geometry.coordinates[1], f.geometry.coordinates[0]];

  Promise.all([points("data/archaeology.geojson"), points("data/ramla-aqueduct.geojson")]).then(([finds, aqueduct]) => {
    finds.forEach((f) => {
      const p = f.properties;
      findDot(latLngOf(f), groupOf(p).color, p.title, () => `<div class="pl-find">
        <h4>${esc(p.title)}</h4>
        ${mediaHtml(p.id)}
        ${p.periods.length ? `<p class="pl-find-periods">${p.periods.map(esc).join(" · ")}</p>` : ""}
        ${p.desc ? `<p>${esc(p.desc)}</p>` : ""}
        <p class="pl-find-meta">שנת חפירה: ${esc(p.year) || "לא צוין"}<br>דוח: ${esc(p.report)}${p.authors ? `<br>מחברים: ${esc(p.authors)}` : ""}${p.types.length ? `<br>סוג: ${p.types.map(esc).join(", ")}` : ""}</p>
        ${link(p.url, "לדוח המקור")}
      </div>`, String(p.id));
    });
    aqueduct.forEach((f) => {
      const p = f.properties;
      findDot(latLngOf(f), "#F037B0", p.title, () => `<div class="pl-find"><h4>${esc(p.title)}</h4>${mediaHtml(p.url)}<p>${esc(p.place)}</p><p class="pl-find-meta">${esc(p.note)}</p>${link(p.url, "למקור")}</div>`);
    });
  }).catch(() => {
    $("#show-finds").disabled = true;
    $("#show-finds").checked = false;
    $("#finds-legend").textContent = "נתוני הממצאים לא נטענו.";
  });

  $("#finds-legend").innerHTML = GROUPS.map((g) => `<li><span class="swatch dot" style="background:${g.color}"></span>${esc(g.name)}</li>`).join("")
    + '<li><span class="swatch dot" style="background:#F037B0"></span>אמת המים לרמלה</li>';
  $("#show-finds").onchange = (e) => {
    if (e.target.checked) findsLayer.addTo(map);
    else { map.closePopup(); map.removeLayer(findsLayer); }
    $("#finds-legend").hidden = !e.target.checked;
  };

  // ---------- שכבת ניתוח סוגי ממצאים ----------
  // כל נקודות הממצאים בחלוקה לסוגים, עם הדלקה וכיבוי לכל סוג. נקודה יכולה להיות בכמה סוגים,
  // והיא מוצגת אם אחד הסוגים שלה דלוק. נוספו 7 מאגרים מ-Toueg et al. 2025 (עתיקות 119).
  const TYPE_COLORS = {
    water: "#2F6DA8", pit: "#9C8A78", kiln: "#C0502E", burial: "#5B4A6B",
    road: "#3A3A38", channel: "#6FB1D6", building: "#D4A63A", finds: "#BDB7AC",
  };
  const KIND_NAMES = { cistern: "בור מים / מאגר", pool: "בריכה", well: "באר", pit: "בור ספיגה, שיקוע או אשפה" };
  map.createPane("types").style.zIndex = 455; // מעל נקודות הממצאים, מתחת לתחנות
  const typesLayer = L.layerGroup();
  const ringsLayer = L.layerGroup();
  const typesRenderer = L.svg({ pane: "types" });
  const typeOn = new Set();
  let typeCats = [], typeItems = [];

  // נקודות שסומנו כרלוונטיות, לפי מזהה הממצא. הרשימה משותפת לכל המבקרים (js/shared-marks.js),
  // ורק עורכות מחוברות יכולות לשנות אותה.
  const marked = new Set();
  let markedOnly = false;
  let store = null; // פעולות העריכה, אחרי שספריית Firebase נטענה
  let editor = false; // האם מחוברת עורכת
  const isMarked = (it) => marked.has(String(it.p.id));
  const markStatus = (text) => { $("#marks-status").textContent = text; $("#marks-status").hidden = !text; };
  // קבלת רשימה מעודכנת מהשרת וציור של מה שהשתנה בלבד
  function applyMarks(ids) {
    const next = new Set(ids.map(String));
    const changed = typeItems.filter((it) => next.has(String(it.p.id)) !== isMarked(it));
    marked.clear();
    next.forEach((id) => marked.add(id));
    const filtered = markedOnly; // ביטול הסימון האחרון מכבה את הסינון
    renderMarks();
    if (!changed.length) return;
    if (filtered || changed.some((it) => !it.p.cats.some((k) => typeOn.has(k)))) renderTypes();
    else changed.forEach(drawRing);
  }
  async function saveMarks(action, ids) {
    markStatus("שומר…");
    try {
      await store[action](ids);
      markStatus("נשמר לכל המבקרים.");
      return true;
    } catch (e) {
      markStatus(e.code === "permission-denied" ? "לחשבון הזה אין הרשאה לסמן. הסימון לא נשמר." : "השמירה נכשלה. בדקו את החיבור לאינטרנט ונסו שוב.");
      return false;
    }
  }
  // טבעת ורודה סביב נקודה מסומנת, בלי לצייר מחדש את הנקודה (כדי שהחלון הפתוח לא ייסגר)
  function drawRing(it) {
    it.ring?.remove();
    it.ring = null;
    if (!it.dot || !isMarked(it)) return;
    it.ring = L.circleMarker(it.ll, { renderer: typesRenderer, pane: "types", radius: it.dot.options.radius + 5, color: "#F037B0", weight: 4, fillOpacity: 0, bubblingMouseEvents: false })
      .on("click", () => it.dot?.openPopup()).addTo(ringsLayer).bringToBack(); // כל שטח הטבעת לחיץ, מתחת לנקודה עצמה
  }
  function renderMarks() {
    const items = typeItems.filter(isMarked);
    $("#marked-count").textContent = items.length;
    $("#marked-empty").hidden = items.length > 0 || !editor;
    $("#marked-clear").hidden = !editor;
    $("#marked-tools").hidden = !items.length;
    if (!items.length) markedOnly = $("#marked-only").checked = false;
    const list = $("#marked-list");
    list.innerHTML = "";
    items.forEach((it) => {
      const li = document.createElement("li");
      li.innerHTML = `<button type="button" class="pl-marked-go">${esc(it.p.title)}${it.p.report ? ` · ${esc(it.p.report)}` : ""}</button>${editor ? `<button type="button" class="pl-marked-x" aria-label="ביטול הסימון: ${esc(it.p.title)}" title="ביטול הסימון">✕</button>` : ""}`;
      li.querySelector(".pl-marked-go").onclick = () => {
        map.setView(it.ll, Math.max(map.getZoom(), 16), { animate: false });
        it.dot?.openPopup();
        mapEl.scrollIntoView({ block: "nearest" }); // במסך צר המפה נמצאת מעל התפריט
      };
      if (editor) li.querySelector(".pl-marked-x").onclick = () => { map.closePopup(); saveMarks("remove", [String(it.p.id)]); };
      list.appendChild(li);
    });
  }
  // חלון של ממצא, ולעורכת מחוברת גם כפתור סימון וביטול. משמש את שתי שכבות הממצאים
  function popupEl(html, id) {
    const el = document.createElement("div");
    el.innerHTML = html;
    el.querySelector(".pl-find-pic img")?.addEventListener("error", (e) => { // תמונה שלא נטענה לא משאירה מקום ריק
      const box = e.target.closest(".leaflet-popup-content");
      e.target.closest("figure").remove();
      if (box) { box.style.maxHeight = box.style.height; box.style.height = "auto"; }
    });
    if (!editor || !id) return el;
    const row = document.createElement("div");
    row.className = "pl-mark";
    row.innerHTML = '<button type="button"></button>';
    const btn = row.firstChild;
    const sync = () => {
      const on = marked.has(id);
      btn.textContent = on ? "ביטול הסימון" : "סימון כרלוונטי";
      btn.classList.toggle("on", on);
    };
    sync();
    btn.onclick = async () => {
      const add = !marked.has(id);
      btn.disabled = true;
      btn.textContent = "שומר…";
      const ok = await saveMarks(add ? "add" : "remove", [id]);
      btn.disabled = false;
      sync();
      if (!ok) btn.textContent = "לא נשמר. לנסות שוב";
      else if (add && !$("#show-types").checked) $("#show-types").click(); // כדי שהטבעת תיראה
    };
    el.querySelector(".pl-find").appendChild(row);
    return el;
  }
  const fmtDist = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)} ק״מ` : `${m} מ׳`);

  // רמת הוודאות של העומק (depth_certainty): מדוד, מינימום או הנחה. בנקודות בלי השדה מוצג העומק בלבד
  const DEPTH_CERTAINTY = { measured: "מדוד", minimum: "מינימום", assumed: "הנחה" };
  function depthText(p) {
    if (!p.depth_m) return "עומק: לא מופיע בנתונים";
    const level = DEPTH_CERTAINTY[p.depth_certainty];
    return `עומק: ${p.depth_certainty === "minimum" ? "לפחות " : ""}${esc(p.depth_m)} מ׳${level ? ` (${level})` : ""}`;
  }

  function typePopup(p) {
    const cats = p.cats.map((k) => typeCats.find((c) => c.key === k)?.name).filter(Boolean);
    const water = p.kind
      ? `<p class="pl-find-meta">${esc(KIND_NAMES[p.kind] || "")}${p.what ? `: ${esc(p.what)}` : ""}<br>${depthText(p)}${p.size ? `<br>מידות: ${esc(p.size)}` : ""}${p.depth_m && p.depth_source ? `<br>מקור המידות: ${esc(p.depth_source)}` : ""}${p.section ? `<br>${p.approx ? "במאמר" : "בדוח"} יש חתך` : ""}${p.dist_station_m != null ? `<br>מרחק מתחנת רמלה מרכז: ${fmtDist(p.dist_station_m)}` : ""}${p.approx ? `<br>מיקום משוער: ${esc(p.precision)}` : ""}</p>`
      : "";
    return `<div class="pl-find">
      <h4>${esc(p.title)}</h4>
      ${mediaHtml(p.id)}
      ${p.report ? `<p>${esc(p.report)}</p>` : ""}
      <p class="pl-find-periods">${cats.map(esc).join(" · ")}</p>
      ${p.periods && p.periods.length ? `<p class="pl-find-periods">${p.periods.map(esc).join(" · ")}</p>` : ""}
      ${!p.kind && p.desc ? `<p>${esc(p.desc)}</p>` : ""}
      ${water}
      ${p.year ? `<p class="pl-find-meta">שנת חפירה: ${esc(p.year)}</p>` : ""}
      ${link(p.url, p.approx ? "למאמר המקור" : "לדוח המקור")}
    </div>`;
  }
  function renderTypes() {
    typesLayer.clearLayers();
    ringsLayer.clearLayers();
    typeItems.forEach((it) => {
      it.dot = it.ring = null;
      // נקודה שסומנה כרלוונטית מוצגת תמיד, גם כשהסוג שלה כבוי
      const on = isMarked(it) ? it.p.cats : markedOnly ? [] : it.p.cats.filter((k) => typeOn.has(k));
      if (!on.length) return;
      const deep = it.p.depth_m >= 5;
      it.dot = L.circleMarker(it.ll, {
        renderer: typesRenderer, pane: "types", radius: deep ? 10 : it.p.depth_m ? 8 : 6,
        color: it.p.kind ? "#1D1D1B" : "#fff", weight: deep ? 3 : 2, dashArray: it.p.approx ? "3 3" : null,
        fillColor: TYPE_COLORS[on[0]], fillOpacity: 0.9, bubblingMouseEvents: false,
      }).bindTooltip(esc(it.p.title), { direction: "top", offset: [0, -6] })
        .bindPopup(() => popupEl(typePopup(it.p), String(it.p.id)), FIND_POPUP)
        .addTo(typesLayer);
      drawRing(it);
    });
    $("#types-count").textContent = typeOn.size || typesLayer.getLayers().length ? `מוצגות ${typesLayer.getLayers().length} נקודות מתוך ${typeItems.length}` : "לא נבחר סוג. מסמנים סוג אחד או יותר.";
  }
  function setTypes(keys) {
    typeOn.clear();
    keys.forEach((k) => typeOn.add(k));
    document.querySelectorAll("#types-legend input").forEach((box) => { box.checked = typeOn.has(box.value); });
    renderTypes();
  }
  fetch("data/archaeology-types.geojson").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(async (g) => {
    typeCats = g.categories;
    typeItems = g.features.filter((f) => f.geometry).map((f) => ({ p: f.properties, ll: latLngOf(f) }));
    $("#types-legend").innerHTML = typeCats.map((c) => {
      const n = typeItems.filter((it) => it.p.cats.includes(c.key)).length;
      return `<li><label><input type="checkbox" value="${esc(c.key)}" checked><span class="swatch dot" style="background:${TYPE_COLORS[c.key]}"></span>${esc(c.name)} (${n})</label></li>`;
    }).join("");
    document.querySelectorAll("#types-legend input").forEach((box) => {
      box.onchange = () => { box.checked ? typeOn.add(box.value) : typeOn.delete(box.value); renderTypes(); };
    });
    renderMarks();
    // ברירת המחדל: רק בורות מים, מאגרים ובריכות, שבהם מתמקד הפרויקט
    setTypes(["water"]);
    $("#show-types").disabled = false;
    if (!$("#show-types").checked) $("#show-types").click();
    SharedMarks.load().then(applyMarks).then(() => { if (SharedMarks.editMode) startEditing(); });
  }).catch(() => {
    $("#show-types").disabled = true;
    $("#types-note").hidden = false;
    $("#types-note").textContent = "נתוני סוגי הממצאים לא נטענו.";
  });
  $("#types-all").onclick = () => setTypes(typeCats.map((c) => c.key));
  $("#types-none").onclick = () => setTypes([]);
  $("#marked-only").onchange = (e) => { markedOnly = e.target.checked; renderTypes(); };
  $("#marked-clear").onclick = () => {
    if (!confirm("לבטל את כל הסימונים? הם יימחקו אצל כל המבקרים.")) return;
    map.closePopup();
    saveMarks("remove", [...marked]);
  };

  // עריכה: התחברות עם Google דרך הכפתור "כניסה לעריכה" וסימון נקודות.
  // ספריית Firebase נטענת רק בלחיצה, או מיד בכתובת ?edit ולמי שכבר התחברה בדפדפן הזה
  const LOCAL_KEY = "ramla-relevant-finds"; // סימונים מהגרסה הקודמת, שנשמרו בדפדפן בלבד
  function localMarks() {
    try {
      const ids = JSON.parse(localStorage.getItem(LOCAL_KEY));
      return Array.isArray(ids) ? ids.map(String) : [];
    } catch { return []; }
  }
  async function startEditing() {
    $("#marks-signin").disabled = true;
    // רק שכבת הסוגים, כדי שלא ילחצו בטעות על נקודה מקבילה בשכבת הממצאים
    if (SharedMarks.editUrl) {
      if ($("#show-finds").checked) $("#show-finds").click();
      if (!$("#show-types").checked) $("#show-types").click();
    }
    markStatus("מתחבר…");
    try {
      store = await SharedMarks.edit({
        onIds: applyMarks,
        onError: () => markStatus("אין חיבור לרשימה המשותפת."),
        onUser: (user) => {
          editor = !!user;
          map.closePopup();
          $("#marks-user").textContent = user ? `מחוברת: ${user.displayName || user.email}` : "";
          $("#marks-signin").hidden = editor;
          $("#marks-signout").hidden = !editor;
          const n = localMarks().length;
          $("#marks-import").hidden = !editor || !n;
          $("#marks-import").textContent = `הוספת ${n} סימונים ששמורים בדפדפן הזה`;
          markStatus("");
          renderMarks();
        },
      });
    } catch {
      markStatus("מצב העריכה לא נטען. רעננו את הדף.");
    }
    $("#marks-signin").disabled = false;
  }
  $("#marks-signin").onclick = async () => {
    if (!store) await startEditing();
    if (!store) return; // הטעינה נכשלה, וההודעה כבר מוצגת
    try {
      await store.signIn();
    } catch (e) {
      if (e.code === "auth/popup-blocked") markStatus("הדפדפן חסם את חלון ההתחברות. אשרו חלונות קופצים לאתר ונסו שוב.");
      else if (!/popup-closed|cancelled/.test(e.code)) markStatus("ההתחברות נכשלה. נסו שוב.");
    }
  };
  $("#marks-signout").onclick = () => store.signOut();
  $("#marks-import").onclick = async () => {
    if (!(await saveMarks("add", localMarks()))) return;
    localStorage.removeItem(LOCAL_KEY);
    $("#marks-import").hidden = true;
  };
  $("#show-types").onchange = (e) => {
    if (e.target.checked) { typesLayer.addTo(map); ringsLayer.addTo(map); }
    else { map.closePopup(); map.removeLayer(typesLayer); map.removeLayer(ringsLayer); }
    $("#types-panel").hidden = !e.target.checked;
  };

  // החץ בשורת השכבה סוגר ופותח את התוכן שלה, בלי לשנות את מה שמוצג במפה
  document.querySelectorAll(".pl-fold").forEach((b) => {
    b.onclick = () => {
      const folder = document.getElementById(b.getAttribute("aria-controls"));
      folder.hidden = !folder.hidden;
      b.setAttribute("aria-expanded", String(!folder.hidden));
    };
  });

  function renderPanel() {
    const host = $("#planner-layers");
    host.innerHTML = "";
    const rail = document.createElement("details");
    rail.className = "pl-rail";
    rail.open = railOpen;
    rail.ontoggle = () => (railOpen = rail.open);
    rail.innerHTML = "<summary>רכבות</summary>";
    host.appendChild(rail);
    SYSTEMS.forEach((sys) => {
      const sl = lines.filter((l) => l.sys === sys).sort((x, y) => x.group.localeCompare(y.group, "he"));
      const box = document.createElement("div");
      box.className = "pl-system";
      const g = groups[sys.id];
      box.innerHTML = `<div class="pl-system-head"><label><input type="checkbox" ${map.hasLayer(g.lines) ? "checked" : ""}><span class="swatch line" style="background:${sys.color}"></span>${sys.name}</label>${sl.length ? `<button type="button" class="pl-sys-toggle" aria-controls="pl-list-${sys.id}" aria-label="רשימת הקווים: ${sys.name}">${sl.length === 1 ? "קו אחד" : `${sl.length} קווים`}</button>` : ""}</div>`;
      const list = document.createElement("div");
      list.id = `pl-list-${sys.id}`;
      const toggle = box.querySelector(".pl-sys-toggle");
      if (toggle) {
        const sync = () => {
          list.hidden = !openSystems.has(sys.id);
          toggle.setAttribute("aria-expanded", String(!list.hidden));
        };
        toggle.onclick = () => {
          if (!openSystems.delete(sys.id)) openSystems.add(sys.id);
          sync();
        };
        sync();
      }
      box.querySelector("input").onchange = (e) => {
        [g.lines, g.stations, ...($("#show-original").checked ? [g.origLines] : [])].forEach((x) => (e.target.checked ? x.addTo(map) : map.removeLayer(x)));
      };
      if (sys.note) {
        const n = document.createElement("div");
        n.className = "pl-empty";
        n.textContent = sys.note;
        list.appendChild(n);
      }
      if (!sl.length) {
        const p = document.createElement("div");
        p.className = "pl-empty";
        p.textContent = sys.error || "אין נתונים";
        list.appendChild(p);
      }
      const byGroup = new Map();
      sl.forEach((l) => { if (!byGroup.has(l.group)) byGroup.set(l.group, []); byGroup.get(l.group).push(l); });
      const collapse = sl.length > 8;
      byGroup.forEach((members, group) => {
        let target = list;
        if (collapse && members.length > 1) {
          const d = document.createElement("details");
          d.className = "pl-grp";
          const key = sys.id + "|" + group;
          d.open = openGroups.has(key) || members.includes(selected) || members.some(isDirty);
          d.ontoggle = () => (d.open ? openGroups.add(key) : openGroups.delete(key));
          d.innerHTML = `<summary>${group} <span class="pl-count">${members.length} קטעים</span></summary>`;
          list.appendChild(d);
          target = d;
        } else if (members.length > 1) {
          const h = document.createElement("div");
          h.className = "pl-group";
          h.textContent = group;
          list.appendChild(h);
        }
        members.forEach((l) => {
          const row = document.createElement("div");
          row.className = "pl-line" + (l === selected ? " selected" : "") + (isDirty(l) ? " dirty" : "");
          row.innerHTML = `<span class="pl-changed" title="שונה"></span><label><input type="radio" name="pl-line"${l === selected ? " checked" : ""}>${l.name}<span class="pl-count">${l.stations.length} תחנות</span></label><button type="button" ${isDirty(l) ? "" : "disabled"}>איפוס</button>`;
          row.querySelector("input").onchange = () => selectLine(l);
          row.querySelector("button").onclick = () => { if (confirm(`לאפס את הקו "${l.name}" למקור? כל השינויים בו יימחקו.`)) resetLine(l); };
          target.appendChild(row);
        });
      });
      box.appendChild(list);
      rail.appendChild(box);
    });
  }

  // ---------- הוספת תחנה ----------
  map.on("click", (e) => {
    if (!adding || !selected) return;
    remember(selected);
    const st = addStation(selected, `תחנה חדשה ${++newCount}`, [e.latlng.lat, e.latlng.lng], { added: true });
    st.origName = st.name;
    st.marker.dragging.enable();
    adding = false;
    refresh(selected);
    updateButtons();
    openPopup(st);
  });
  let newCount = 0;

  $("#btn-edit-route").onclick = () => { editRoute = !editRoute; if (editRoute) pencil = adding = false; updateButtons(); showHandles(); };
  $("#btn-pencil").onclick = () => {
    pencil = !pencil;
    if (pencil) { editRoute = adding = false; map.closePopup(); }
    cancelStroke();
    updateButtons();
    showHandles();
  };
  $("#btn-undo").onclick = undo;
  // הפעלת הסרגל (js/measure.js) מכבה את מצבי העריכה
  document.addEventListener("planner:measure-on", () => {
    editRoute = pencil = adding = false;
    cancelStroke();
    updateButtons();
    showHandles();
  });
  $("#follow-stations").onchange = (e) => { if (selected) { remember(selected); selected.follow = e.target.checked; refresh(selected); updateButtons(); } };
  // חלון מידע שנפתח מתחת לכותרת הדביקה (כשהדף גלול) נגלל לתוך המסך
  map.on("popupopen", (e) => {
    setTimeout(() => {
      const box = e.popup.getElement(), header = document.querySelector(".site-header");
      if (!box || !header) return;
      const over = box.getBoundingClientRect().top - header.getBoundingClientRect().bottom - 8;
      if (over < 0) window.scrollBy({ top: over, behavior: "smooth" });
    }, 300); // אחרי ההזזה האוטומטית של המפה
  });
  $("#btn-add").onclick = () => { adding = !adding; if (adding) pencil = false; updateButtons(); };
  $("#btn-reset-line").onclick = () => {
    if (selected && confirm(`לאפס את הקו "${selected.name}" למקור?`)) resetLine(selected);
  };
  $("#btn-reset-all").onclick = () => {
    if (lines.some(isDirty) && confirm("לאפס את כל הקווים למקור? כל השינויים יימחקו.")) lines.forEach(resetLine);
  };
  $("#show-original").onchange = (e) => {
    SYSTEMS.forEach((s) => { s.showOrig = e.target.checked; });
    lines.forEach((l) => {
      const g = groups[l.sys.id];
      if (e.target.checked) l.ghost.addTo(g.origLines); else g.origLines.removeLayer(l.ghost);
    });
  };

  // ---------- ייצוא ל-QGIS ----------
  $("#btn-export").onclick = () => {
    const alt = $("#alt-name").value.trim() || "חלופה";
    const feats = [];
    lines.forEach((l) => {
      feats.push({
        type: "Feature",
        properties: { kind: "line", system: l.sys.name, line: l.name, alt, changed: isDirty(l), follows_stations: l.follow, route_edited: !!l.custom },
        geometry: { type: "LineString", coordinates: l.layer.getLatLngs().map((p) => [p.lng, p.lat]) },
      });
      l.stations.forEach((s) => feats.push({
        type: "Feature",
        properties: { kind: "station", system: l.sys.name, line: l.name, name: s.name, alt, status: s.added ? "added" : changedFromOrig(s) ? "moved" : "original", source_status: s.props.status || "", source: s.props.origin || "" },
        geometry: { type: "Point", coordinates: [s.latlng[1], s.latlng[0]] },
      }));
      l.removed.forEach((s) => feats.push({
        type: "Feature",
        properties: { kind: "station", system: l.sys.name, line: l.name, name: s.origName, alt, status: "removed" },
        geometry: { type: "Point", coordinates: [s.origLatlng[1], s.origLatlng[0]] },
      }));
    });
    const blob = new Blob([JSON.stringify({
      type: "FeatureCollection",
      crs: { type: "name", properties: { name: "urn:ogc:def:crs:OGC:1.3:CRS84" } },
      features: feats,
    })], { type: "application/geo+json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${alt.replace(/[^\w\u0590-\u05FF-]+/g, "_")}.geojson`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  // ---------- טעינה ----------
  const bounds = [];
  Promise.all(SYSTEMS.map((sys) =>
    fetch(sys.file).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((data) => {
        const lf = data.features.filter((f) => /LineString/.test(f.geometry.type));
        const pf = data.features.filter((f) => f.geometry.type === "Point");
        const made = mergeChains(lf).map((c, i) => {
          const l = addLine(sys, c.name || `${sys.name} ${i + 1}`, c.path, c.props);
          l.removed = [];
          bounds.push(...l.orig);
          return l;
        });
        pf.forEach((f) => {
          const ll = [f.geometry.coordinates[1], f.geometry.coordinates[0]];
          const cand = f.properties.line ? made.filter((l) => l.group === f.properties.line) : [];
          const pool = cand.length ? cand : made;
          const line = pool.slice().sort((a, b) => project(a.orig, ll).d - project(b.orig, ll).d)[0];
          if (!line) return;
          const st = addStation(line, f.properties.name || "תחנה", ll, { props: f.properties });
          st.origName = st.name;
        });
        sys.showOrig = true;
        made.forEach((l) => l.ghost.addTo(groups[sys.id].origLines));
      })
      .catch(() => { sys.error = "הנתונים לא נטענו (הקובץ עדיין לא הועלה לאתר)"; })
  )).then(() => {
    const missing = SYSTEMS.filter((s) => s.error);
    if (missing.length) {
      const note = $("#planner-status");
      note.hidden = false;
      note.textContent = `חסרים נתונים עבור: ${missing.map((s) => s.name).join(", ")}.`;
    }
    // התחלה ממוקדת על רמלה (תחום השיפוט), לא על כל הנתונים
    const RAMLA = [31.9275, 34.87];
    map.setView(RAMLA, 13);
    fetch("data/ramla-boundary.geojson").then((r) => r.json()).then((g) => {
      const b = L.geoJSON(g, { style: { color: "#B67B5B", weight: 2, dashArray: "4 6", fill: false, interactive: false } }).addTo(map);
      map.fitBounds(b.getBounds(), { padding: [20, 20] });
    }).catch(() => {});
    renderPanel();
    updateButtons();
  });

  window.__planner = { lines, map };
})();
