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
      .on("click", (e) => { L.DomEvent.stopPropagation(e); if (!adding) openPopup(st); })
      .on("dragend", () => { st.latlng = [st.marker.getLatLng().lat, st.marker.getLatLng().lng]; refresh(line); })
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
    div.querySelector('[data-a="ok"]').onclick = () => { st.name = div.querySelector("input").value.trim() || st.name; map.closePopup(); };
    div.querySelector('[data-a="del"]').onclick = () => {
      map.closePopup();
      st.marker.remove();
      st.line.stations = st.line.stations.filter((x) => x !== st);
      if (!st.added) st.line.removed.push(st);
      refresh(st.line);
    };
    L.popup().setLatLng(st.marker.getLatLng()).setContent(div).openOn(map);
  }

  function selectLine(line) {
    selected = line;
    adding = false;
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
    $("#planner-selected").textContent = selected ? `הקו הנבחר: ${selected.sys.name} · ${selected.name}` : "בחרו קו כדי לערוך אותו.";
    $("#planner-hint").textContent = adding
      ? "לחצו על המפה במקום התחנה החדשה. היא תיכנס לקו הנבחר במקום המתאים לפי הקרבה."
      : editRoute
        ? "גררו נקודה בקו כדי לעוות אותו. לחיצה על הקו מוסיפה נקודה, ולחיצה כפולה על נקודה מוחקת אותה."
        : "גררו תחנה כדי להזיז אותה. לחיצה על תחנה פותחת שינוי שם ומחיקה.";
  }

  function resetLine(line) {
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
    commitRoute(line, path);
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
      m.on("drag", () => { path[i] = [m.getLatLng().lat, m.getLatLng().lng]; selected.layer.setLatLngs(path); });
      m.on("dragend", () => commitRoute(selected, path));
      m.on("dblclick", (e) => {
        L.DomEvent.stopPropagation(e);
        if (path.length > 2) { path.splice(i, 1); commitRoute(selected, path); }
      });
    });
  }
  map.on("moveend", showHandles);
  map.doubleClickZoom.disable();

  function renderPanel() {
    const host = $("#planner-layers");
    host.innerHTML = "";
    SYSTEMS.forEach((sys) => {
      const sl = lines.filter((l) => l.sys === sys).sort((x, y) => x.group.localeCompare(y.group, "he"));
      const box = document.createElement("div");
      box.className = "pl-system";
      const g = groups[sys.id];
      box.innerHTML = `<div class="pl-system-head"><label><input type="checkbox" ${map.hasLayer(g.lines) ? "checked" : ""}><span class="swatch line" style="background:${sys.color}"></span>${sys.name}</label></div>`;
      box.querySelector("input").onchange = (e) => {
        [g.lines, g.stations, ...($("#show-original").checked ? [g.origLines] : [])].forEach((x) => (e.target.checked ? x.addTo(map) : map.removeLayer(x)));
      };
      if (sys.note) {
        const n = document.createElement("div");
        n.className = "pl-empty";
        n.textContent = sys.note;
        box.appendChild(n);
      }
      if (!sl.length) {
        const p = document.createElement("div");
        p.className = "pl-empty";
        p.textContent = sys.error || "אין נתונים";
        box.appendChild(p);
      }
      const byGroup = new Map();
      sl.forEach((l) => { if (!byGroup.has(l.group)) byGroup.set(l.group, []); byGroup.get(l.group).push(l); });
      const collapse = sl.length > 8;
      byGroup.forEach((members, group) => {
        let target = box;
        if (collapse && members.length > 1) {
          const d = document.createElement("details");
          d.className = "pl-grp";
          const key = sys.id + "|" + group;
          d.open = openGroups.has(key) || members.includes(selected) || members.some(isDirty);
          d.ontoggle = () => (d.open ? openGroups.add(key) : openGroups.delete(key));
          d.innerHTML = `<summary>${group} <span class="pl-count">${members.length} קטעים</span></summary>`;
          box.appendChild(d);
          target = d;
        } else if (members.length > 1) {
          const h = document.createElement("div");
          h.className = "pl-group";
          h.textContent = group;
          box.appendChild(h);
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
      host.appendChild(box);
    });
  }

  // ---------- הוספת תחנה ----------
  map.on("click", (e) => {
    if (!adding || !selected) return;
    const st = addStation(selected, `תחנה חדשה ${++newCount}`, [e.latlng.lat, e.latlng.lng], { added: true });
    st.origName = st.name;
    st.marker.dragging.enable();
    adding = false;
    updateButtons();
    refresh(selected);
    openPopup(st);
  });
  let newCount = 0;

  $("#btn-edit-route").onclick = () => { editRoute = !editRoute; updateButtons(); showHandles(); };
  $("#follow-stations").onchange = (e) => { if (selected) { selected.follow = e.target.checked; refresh(selected); } };
  $("#btn-add").onclick = () => { adding = !adding; updateButtons(); };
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
