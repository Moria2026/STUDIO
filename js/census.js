// שכבות אוכלוסייה (למ"ס) על מפת כלי התכנון, לפי אזור סטטיסטי. הנתונים נוצרים ב-tools/fetch_cbs.py.
(() => {
  "use strict";
  const planner = window.__planner;
  if (!planner) return;
  const { map } = planner;
  const $ = (s) => document.querySelector(s);
  const picker = $("#census-picker"), stack = $("#census-stack"), stackHint = $("#census-stack-hint"), note = $("#census-note");
  const DEFAULT_TRANSPARENCY = 35; // באחוזים
  const NO_DATA = "#8C8B87";

  const num = (v) => v.toLocaleString("he-IL");
  const pct = (v) => `${v}%`;
  // colors: מהבהיר לכהה, גוון אחר לכל שכבה (בלי ורוד, שהוא צבע המטרו)
  // breaks: הגבול התחתון של כל דרגה, חוץ מהראשונה
  const MODES = {
    density: { colors: ["#F1E7DC", "#CFB59B", "#C69C6A", "#B67B5B", "#543B2B"],
      name: "צפיפות (תושבים לקמ״ר)", breaks: [5000, 10000, 15000, 20000], fmt: num,
      note: "אוכלוסייה מחולקת בכל שטח האזור, כולל שטחים פתוחים." },
    young_pct: { colors: ["#E3F1DC", "#B5DBA4", "#7FBF6B", "#46923C", "#1C5A1E"],
      name: "בני 0–19", breaks: [27, 30, 33, 36], fmt: pct },
    old_pct: { colors: ["#ECE4F5", "#CDB8E6", "#A583CF", "#7A4FB0", "#472477"],
      name: "בני 65 ומעלה", breaks: [8, 11, 14, 17], fmt: pct },
    nocar_pct: { colors: ["#E0ECF9", "#AFCDEF", "#6FA5DE", "#3273BD", "#143F7A"],
      name: "משקי בית בלי רכב", breaks: [15, 25, 33, 40], fmt: pct },
    parking_pct: { colors: ["#DBF3F1", "#A3DEDA", "#58BDB8", "#1E8E8B", "#065654"],
      name: "משקי בית עם חניה", breaks: [35, 50, 65, 80], fmt: pct },
    rent_pct: { colors: ["#FDEBD6", "#FBCB98", "#F5A04D", "#DB7212", "#8F4300"],
      name: "משקי בית בשכירות", breaks: [15, 20, 28, 40], fmt: pct },
    household_size: { colors: ["#FBE1DD", "#F3B2A9", "#E37A6E", "#C23B33", "#7D1414"],
      name: "נפשות ממוצע למשק בית", breaks: [2.8, 3.1, 3.4, 3.8], fmt: num },
    cluster: { colors: ["#F3F1CF", "#DDD78B", "#BDB342", "#8C8419", "#524C06"],
      name: "אשכול חברתי-כלכלי (1–10)", breaks: [3, 4, 5, 6], fmt: num, data: "socio" },
  };
  const step = (mode, v) => mode.breaks.filter((b) => v >= b).length;
  const rangeLabel = ({ breaks, fmt, data }, i) => {
    if (data === "socio") return i === 0 ? "2 ומטה" : i === breaks.length ? `${breaks[i - 1]} ומעלה` : fmt(breaks[i - 1]);
    if (i === 0) return `פחות מ-${fmt(breaks[0])}`;
    if (i === breaks.length) return `${fmt(breaks[i - 1])} ומעלה`;
    return `${fmt(breaks[i - 1])} עד ${fmt(breaks[i])}`;
  };
  const valueText = ({ fmt }, v) => (v == null ? "אין נתון" : fmt(v));

  // ---------- תצוגת גריד ----------
  const CELL_M = 100;
  const inRing = (x, y, ring) => ring.reduce((inside, [x1, y1], i) => {
    const [x2, y2] = ring[(i + ring.length - 1) % ring.length];
    return (y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !inside : inside;
  }, false);
  const contains = (g, x, y) => (g.type === "MultiPolygon" ? g.coordinates : [g.coordinates])
    .some(([outer, ...holes]) => inRing(x, y, outer) && !holes.some((h) => inRing(x, y, h)));

  // ריבועים של 100 מטר; כל ריבוע מקבל את הנתונים של האזור שבו נמצא מרכזו
  function toGrid(data) {
    const all = data.features.flatMap((f) => (f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates]).flatMap((p) => p[0]));
    const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
    const west = Math.min(...xs), south = Math.min(...ys), east = Math.max(...xs), north = Math.max(...ys);
    const dy = CELL_M / 111195, dx = dy / Math.cos((((south + north) / 2) * Math.PI) / 180);
    const cells = [];
    for (let x = west; x < east; x += dx) {
      for (let y = south; y < north; y += dy) {
        const area = data.features.find((f) => contains(f.geometry, x + dx / 2, y + dy / 2));
        if (!area) continue;
        cells.push({ type: "Feature", properties: area.properties,
          geometry: { type: "Polygon", coordinates: [[[x, y], [x + dx, y], [x + dx, y + dy], [x, y + dy], [x, y]]] } });
      }
    }
    return { type: "FeatureCollection", features: cells };
  }

  const load = (name) => fetch(`data/planning/ramla-${name}.geojson`)
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((data) => {
      let grid; // נבנה רק כשמבקשים, פעם אחת לכל השכבות של הקובץ
      return { source: data.source, areas: data, grid: () => (grid ||= toGrid(data)) };
    });

  Promise.all([load("census"), load("socio")]).then(([census, socio]) => {
    const sets = { census, socio };
    const setOf = (id) => sets[MODES[id].data || "census"];
    const views = [...document.querySelectorAll('input[name="census-view"]')];
    const isGrid = () => views.find((v) => v.checked).value === "grid";
    let active = []; // { id, transparency, card, shapes }, מהשכבה העליונה לתחתונה

    // לכל שכבה pane משלה, כדי שאפשר יהיה לשנות סדר ושקיפות בלי לצייר מחדש
    const paneOf = (id) => map.getPane(`census-${id}`) || map.createPane(`census-${id}`);
    const renderers = {};
    const rendererOf = (id) => (renderers[id] ||= L.svg({ pane: `census-${id}` }));

    function draw(item) {
      const { id } = item, mode = MODES[id], grid = isGrid();
      paneOf(id);
      item.shapes?.remove();
      item.shapes = L.geoJSON(grid ? setOf(id).grid() : setOf(id).areas, {
        pane: `census-${id}`, renderer: rendererOf(id),
        style: (f) => {
          const v = f.properties[id];
          return v == null
            ? { color: NO_DATA, weight: grid ? 0.5 : 1, dashArray: grid ? null : "3 4", fillColor: NO_DATA, fillOpacity: grid ? 0.2 : 0.05 }
            : { color: grid ? "#fff" : "#543B2B", weight: grid ? 0.5 : 1, fillColor: mode.colors[step(mode, v)], fillOpacity: 1 };
        },
      }).on("mousemove click", (e) => showTip(e.latlng)).on("mouseout", () => { if (!touch) hideTip(); }).addTo(map);
    }

    // ---------- חלונית בריחוף: הנתונים של כל השכבות הדלוקות באותה נקודה ----------
    const tip = L.tooltip({ direction: "auto", offset: [12, 0], className: "pl-census-tip" });
    const areaAt = (set, { lng, lat }) => set.areas.features.find((f) => contains(f.geometry, lng, lat))?.properties;
    function showTip(latlng) {
      const at = { census: areaAt(census, latlng), socio: areaAt(socio, latlng) };
      const uses = (name) => active.some(({ id }) => (MODES[id].data || "census") === name);
      const head = [
        uses("census") && at.census && `<b>אזור סטטיסטי ${at.census.stat}</b>${at.census.pop == null ? "<br>אין נתוני מפקד (אזור תעשייה או שטח פתוח)" : ` · ${num(at.census.pop)} תושבים`}`,
        uses("socio") && at.socio && `<b>אזור סטטיסטי ${at.socio.stat} (חלוקת 2011)</b>`,
      ].filter(Boolean);
      const rows = active.flatMap(({ id }) => {
        const mode = MODES[id], p = at[mode.data || "census"];
        if (!p || (!mode.data && p.pop == null)) return [];
        const v = p[id];
        return `<li><span class="swatch dot" style="background:${v == null ? NO_DATA : mode.colors[step(mode, v)]}"></span>${mode.name}: <b>${valueText(mode, v)}</b></li>`;
      });
      if (!head.length) return hideTip();
      tip.setLatLng(latlng).setContent(`${head.join("<br>")}${rows.length ? `<ul>${rows.join("")}</ul>` : ""}`);
      if (!map.hasLayer(tip)) tip.addTo(map);
    }
    function hideTip() { tip.remove(); }
    // במסך מגע הדפדפן שולח mouseout מיד אחרי ההקשה, ולכן שם החלונית נסגרת רק בהקשה מחוץ לאזורים או כשנפתח חלון אחר
    let touch = false;
    window.addEventListener("pointerdown", (e) => { touch = e.pointerType === "touch"; }, true);
    map.on("click", ({ latlng }) => { if (!areaAt(census, latlng) && !areaAt(socio, latlng)) hideTip(); }).on("popupopen", hideTip);

    // ---------- כרטיס לכל שכבה דלוקה: סדר, שקיפות ומקרא ----------
    function makeCard(item) {
      const { id } = item, mode = MODES[id];
      const li = document.createElement("li");
      li.className = "pl-layer-card";
      li.dataset.id = id;
      li.style.borderInlineStartColor = mode.colors[3];
      li.innerHTML = `<div class="pl-layer-head">
          <span class="pl-layer-grip" title="גרירה לשינוי הסדר" aria-hidden="true">⠿</span>
          <b>${mode.name}</b>
          <button type="button" data-a="up" aria-label="העלאת השכבה: ${mode.name}" title="שכבה אחת למעלה">▲</button>
          <button type="button" data-a="down" aria-label="הורדת השכבה: ${mode.name}" title="שכבה אחת למטה">▼</button>
          <button type="button" data-a="off" aria-label="כיבוי השכבה: ${mode.name}" title="כיבוי השכבה">✕</button>
        </div>
        <label class="pl-layer-fade">שקיפות <input type="range" min="0" max="100" step="5" value="${item.transparency}"><output></output></label>
        <ul class="pl-legend">${mode.colors.map((c, i) => `<li><span class="swatch dot" style="background:${c}"></span>${rangeLabel(mode, i)}</li>`).join("")}</ul>`;
      const range = li.querySelector("input");
      const fade = () => {
        item.transparency = +range.value;
        li.querySelector("output").textContent = `${range.value}%`;
        paneOf(id).style.opacity = 1 - item.transparency / 100;
      };
      range.oninput = fade;
      fade();
      const move = (by, btn) => {
        const from = active.indexOf(item);
        active.splice(from, 1);
        active.splice(from + by, 0, item);
        arrange();
        (btn.disabled ? li.querySelector("button:not(:disabled)") : btn).focus({ preventScroll: true });
      };
      li.querySelector('[data-a="up"]').onclick = (e) => move(-1, e.currentTarget);
      li.querySelector('[data-a="down"]').onclick = (e) => move(1, e.currentTarget);
      li.querySelector('[data-a="off"]').onclick = () => {
        toggle(id, false);
        picker.querySelector(`input[value="${id}"]`).focus({ preventScroll: true });
      };
      li.querySelector(".pl-layer-grip").onpointerdown = (e) => startDrag(e, li);
      return li;
    }

    // הכרטיס זז ברשימה תוך כדי הגרירה, והמפה מתעדכנת יחד איתו
    function startDrag(e, li) {
      if (e.button !== 0) return;
      e.preventDefault();
      li.classList.add("dragging");
      const onMove = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        const next = [...stack.children].filter((c) => c !== li)
          .find((c) => { const r = c.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; }) || null;
        if (next === li.nextElementSibling) return;
        stack.insertBefore(li, next);
        active = [...stack.children].map((c) => active.find((it) => it.card === c));
        arrange();
      };
      const onEnd = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        li.classList.remove("dragging");
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onEnd);
        window.removeEventListener("pointercancel", onEnd);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onEnd);
      window.addEventListener("pointercancel", onEnd);
    }

    // סדר הכרטיסים וסדר השכבות במפה: הראשון ברשימה הוא העליון. כולן מתחת לשכונות (360), לקווים ולתחנות
    function arrange() {
      active.forEach((item, i) => {
        if (stack.children[i] !== item.card) stack.insertBefore(item.card, stack.children[i] || null);
        paneOf(item.id).style.zIndex = 357 - i;
        item.card.querySelector('[data-a="up"]').disabled = i === 0;
        item.card.querySelector('[data-a="down"]').disabled = i === active.length - 1;
      });
      stackHint.hidden = active.length < 2;
      hideTip();
      const used = [...new Set(active.map(({ id }) => setOf(id)))];
      note.hidden = !active.length;
      note.textContent = [
        active.length && isGrid() && "הגריד הוא צורת תצוגה: הנתון הוא של אזור שלם, לא של ריבוע.",
        used.length > 1 && "האשכול החברתי-כלכלי לפי חלוקת האזורים של 2011, ולכן הגבולות שלו שונים מהשכבות האחרות.",
        ...active.map(({ id }) => MODES[id].note && `${MODES[id].name}: ${MODES[id].note}`),
        `מקור: ${used.map((s) => s.source).join("; ")}.`,
      ].filter(Boolean).join(" ");
    }

    const remembered = {}; // השקיפות נשמרת גם כשמכבים ומדליקים שוב
    function toggle(id, on) {
      picker.querySelector(`input[value="${id}"]`).checked = on;
      if (on) {
        const item = { id, transparency: remembered[id] ?? DEFAULT_TRANSPARENCY };
        item.card = makeCard(item);
        active.unshift(item);
        draw(item);
      } else {
        const item = active.find((it) => it.id === id);
        remembered[id] = item.transparency;
        item.shapes.remove();
        item.card.remove();
        active = active.filter((it) => it !== item);
      }
      arrange();
    }

    picker.innerHTML = Object.entries(MODES).map(([id, m]) => `<li><label><input type="checkbox" value="${id}"><span class="pl-ramp" style="background:linear-gradient(to left, ${m.colors.map((c, i) => `${c} ${i * 20}% ${i * 20 + 20}%`).join(", ")})"></span>${m.name}</label></li>`).join("");
    picker.querySelectorAll("input").forEach((box) => { box.onchange = () => toggle(box.value, box.checked); });
    views.forEach((v) => (v.onchange = () => { active.forEach(draw); arrange(); }));
  }).catch(() => {
    note.hidden = false;
    note.textContent = "נתוני האוכלוסייה לא נטענו.";
  });
})();
