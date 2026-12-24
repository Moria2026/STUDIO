// המחקר כרצף אחד: המטרו, התמקמות והיסטוריה, בלי טעינת דף ביניהם.
// מעבר בגלילת עכבר, בחיצי מקלדת, בהחלקה, או בלחיצה על אזור בתוך השקופית.
// בעברית (RTL): חץ שמאלה = הבא, חץ ימינה = הקודם.
// הזום, השכבות והאזורים הלחיצים מוגדרים ב-data/slides/transitions.json (לפי מספר עמוד ב-PDF).
(function () {
  const deck = document.querySelector(".deck[data-slides]");
  if (!deck) return;
  document.body.classList.add("deck-page");

  const CHAPTERS = ["metro", "settling", "history"];
  const SIZE = [2732, 1536]; // גודל השקופיות, להמרת אחוזים
  const FADE = 380, ZOOM = 1300;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  const slides = []; // { img, page, bg, chapter, n }
  const off = new Set(); // שכבות שכובו במקרא
  let current = -1;
  let busy = false; // בזמן זום לא מקבלים קלט
  let running = []; // אנימציות פעילות
  let zooms = [], stack = null, timeline = null;
  let stage, stackEl, spots, hint, back;

  // התפריט הראשי: קישור לכל פרק, והטאב שאחרי הפרק האחרון
  const tabs = [...document.querySelectorAll(".site-nav a")];
  const tabOf = (c) => tabs.find((a) => a.getAttribute("href") === c + ".html");
  const nextTab = tabs[tabs.indexOf(tabOf(CHAPTERS[CHAPTERS.length - 1])) + 1];
  const here = CHAPTERS.find((c) => deck.dataset.slides.endsWith("/" + c + ".json"));
  const siteName = document.title.split("|").pop().trim();

  const getJSON = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.json(); });
  Promise.all([
    getJSON("data/slides/transitions.json").catch(() => ({})),
    // פרק אחר שלא נטען לא מפיל את הדף
    ...CHAPTERS.map((c) => getJSON("data/slides/" + c + ".json").catch((e) => { if (c === here) throw e; return { slides: [] }; })),
  ]).then(([t, ...lists]) => init(t, lists))
    .catch(() => { deck.textContent = "לא ניתן לטעון את המצגת."; });

  const el = (tag, cls, parent) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  };
  function place(e, [[l, t], [r, b]]) {
    Object.assign(e.style, { left: l + "%", top: t + "%", width: r - l + "%", height: b - t + "%" });
  }

  function init(t, lists) {
    stage = el("div", "deck-stage", deck);
    lists.forEach((data, c) => data.slides.forEach((s, k) => {
      const img = el("img", "deck-slide", stage);
      img.alt = s.alt || "";
      img.decoding = "async";
      img.draggable = false;
      img.dataset.src = s.src;
      slides.push({ img, page: s.page, bg: s.bg || "#fff", chapter: CHAPTERS[c], n: k + 1, total: data.slides.length });
    }));

    const at = (page) => slides.findIndex((s) => s.page === page);
    zooms = (t.zooms || []).map((z) => ({ ...z, a: at(z.from), b: at(z.to) })).filter((z) => z.a >= 0 && z.b >= 0);

    if (t.timeline && at(t.timeline.page) >= 0) initTimeline(t.timeline, at);

    if (t.stack) {
      stack = t.stack;
      stackEl = el("div", "deck-stack", stage);
      place(stackEl, stack.rect);
      stack.layers.forEach((l) => {
        const img = el("img", "", stackEl);
        img.alt = "";
        img.draggable = false;
        img.dataset.src = l.src;
        img.dataset.layer = l.id;
        if (l.blend) img.style.mixBlendMode = l.blend;
      });
    }
    spots = el("div", "deck-spots", stage);

    const hud = el("div", "deck-hud", deck);
    hud.innerHTML =
      '<button class="deck-btn" data-d="-1" aria-label="הקודם">›</button>' +
      '<span class="deck-count" dir="ltr" aria-live="polite"></span>' +
      '<button class="deck-btn" data-d="1" aria-label="הבא">‹</button>' +
      '<span class="deck-hint" hidden></span>' +
      '<button class="deck-btn deck-back" hidden></button>';
    hint = hud.querySelector(".deck-hint");
    back = hud.querySelector(".deck-back");
    if (timeline) back.textContent = timeline.back;
    back.addEventListener("click", () => go(timeline.a, { url: "push" }));
    hud.addEventListener("click", (e) => {
      const b = e.target.closest("[data-d]");
      if (b) step(+b.dataset.d);
    });

    deck.tabIndex = 0;
    const i = fromURL();
    go(i >= 0 ? i : slides.findIndex((s) => s.chapter === here), { url: null, instant: true });
    deck.focus({ preventScroll: true });
    bind();
  }

  // ---------- ציר הזמן כתפריט ----------
  // כל תקופה וכל אירוע הם זום מהציר. בלי נקודות עוגן, השקופית גדלה מתוך המקום שלה בציר.
  function initTimeline(t, at) {
    const a = at(t.page);
    const poly = ([[l, y], [r, b]]) => [[l, y], [r, y], [r, b], [l, b]];
    const grow = ([[l, y], [r, b]]) => {
      const w = Math.min(r - l, 25) / 2, cx = (l + r) / 2, cy = (y + b) / 2;
      return [[[cx - w, cy - w], [0, 0]], [[cx + w, cy + w], [100, 100]]];
    };
    timeline = { a, back: t.back, sections: [] };
    const add = (o, b, extra) => {
      if (b < 0) return;
      const z = { a, b, label: o.label, hint: t.hint, anchors: o.anchors || grow(o.zone || o.rect), clip: o.clip, ...extra };
      zooms.push(z);
      if (o.pages) timeline.sections.push({ from: o.pages[0], to: o.pages[1], anchors: grow(o.zone || o.rect) });
    };
    t.periods.forEach((o) => add(o, at(o.pages[0]), { areas: [poly(o.title)], zone: poly(o.zone) }));
    t.events.forEach((o) => add(o, at(o.to), { areas: [poly(o.rect)], cls: "is-event" }));
  }

  // הזום בין שתי שקופיות סמוכות בסיפור. חזרה לציר מתוך תקופה מכווצת את השקופית למקום שלה בציר
  function findZoom(from, to) {
    const z = zooms.find((z) => (z.a === from && z.b === to) || (z.b === from && z.a === to));
    if (z || !timeline || to !== timeline.a) return z;
    const s = timeline.sections.find((s) => slides[from].page >= s.from && slides[from].page <= s.to);
    return s && { a: to, b: from, anchors: s.anchors };
  }

  // ---------- כתובת ----------
  function fromURL() {
    const file = location.pathname.split("/").pop().replace(/\.html$/, "");
    const chapter = CHAPTERS.includes(file) ? file : here;
    const n = location.hash ? parseInt(location.hash.slice(1), 10) : 1;
    return slides.findIndex((s) => s.chapter === chapter && s.n === n);
  }

  // ---------- טעינה ----------
  const fetchImg = (img) => { if (img && !img.src) img.src = img.dataset.src; };
  const layerImgs = () => (stackEl ? [...stackEl.children] : []);
  const shown = (i) => (stack && stack.show[slides[i].page]) || null;
  function preload(i) {
    [i, i + 1, i - 1, i + 2].forEach((k) => slides[k] && fetchImg(slides[k].img));
    zooms.forEach((z) => { if (z.a === i) fetchImg(slides[z.b].img); if (z.b === i) fetchImg(slides[z.a].img); });
    if ([i, i + 1, i - 1].some((k) => slides[k] && shown(k))) layerImgs().forEach(fetchImg);
  }
  const ready = (imgs) => Promise.race([
    Promise.all(imgs.map((m) => m.decode().catch(() => {}))),
    new Promise((r) => setTimeout(r, 2500)),
  ]);

  // ---------- מעבר ----------
  // url: "replace" (גלילה), "push" (לחיצה, כדי ש"אחורה" יחזיר לכאן) או null
  function go(i, { url = "replace", instant = false } = {}) {
    if (busy || i === current || !slides[i]) return;
    const prev = current;
    settle();
    current = i;
    preload(i);
    updateUI(url);
    if (prev < 0 || instant) return settle();
    const z = !calm.matches && findZoom(prev, i);
    if (z) zoom(z, z.a === prev); else fade(prev, i);
  }

  function animate(e, frames, opt) {
    const a = e.animate(frames, { fill: "both", ...opt });
    running.push(a);
    return a.finished.catch(() => {});
  }

  // מצב סופי: רק השקופית הנוכחית, ואם צריך גם ערימת השכבות
  function settle() {
    running.forEach((a) => a.cancel());
    running = [];
    stage.querySelectorAll(".deck-clone").forEach((c) => c.remove());
    slides.forEach((s, k) => {
      s.img.classList.toggle("is-active", k === current);
      s.img.classList.remove("is-under");
    });
    if (stackEl && current >= 0) {
      stackEl.classList.toggle("is-active", !!shown(current));
      paintLayers();
    }
  }

  // השקופית החדשה עולה מעל הישנה, כך שמה שזהה בשתיהן לא מהבהב
  async function fade(from, to) {
    const token = to, ms = calm.matches ? 150 : FADE;
    const A = slides[from].img, B = slides[to].img;
    const a = shown(from), b = shown(to);
    A.classList.add("is-active", "is-under");
    if (a) stackEl.classList.add("is-active");
    await ready([B, ...(b ? layerImgs() : [])]);
    if (current !== token || busy) return;
    B.classList.add("is-active");
    const jobs = [animate(B, [{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: "ease" })];
    if (b) paintLayers();
    if (b && !a) {
      stackEl.classList.add("is-active");
      jobs.push(animate(stackEl, [{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: "ease" }));
    } else if (a && !b) {
      jobs.push(animate(stackEl, [{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: "ease" }));
    }
    const mine = running;
    await Promise.all(jobs);
    if (running === mine && current === token) settle();
  }

  // התאמה בין שתי המפות: הגדלה S סביב נקודה קבועה F (ריבועים פחותים על נקודות העוגן)
  function fit(anchors) {
    const px = (p) => [(p[0] / 100) * SIZE[0], (p[1] / 100) * SIZE[1]];
    const P = anchors.map((a) => px(a[0])), Q = anchors.map((a) => px(a[1]));
    const mean = (L, k) => L.reduce((s, p) => s + p[k], 0) / L.length;
    const pm = [mean(P, 0), mean(P, 1)], qm = [mean(Q, 0), mean(Q, 1)];
    let num = 0, den = 0;
    P.forEach((p, i) => [0, 1].forEach((k) => {
      num += (p[k] - pm[k]) * (Q[i][k] - qm[k]);
      den += (p[k] - pm[k]) ** 2;
    }));
    const S = num / den;
    return { S, F: [0, 1].map((k) => (((qm[k] - S * pm[k]) / (1 - S)) / SIZE[k]) * 100) };
  }

  // זום: המפה הרחבה גדלה, והמפה הקרובה יושבת עליה בדיוק באותו מקום ונחשפת בדרך
  async function zoom(z, inward) {
    busy = true;
    deck.classList.add("is-zooming"); // האזורים הלחיצים מופיעים רק כשהמפה במקומה
    const { S, F } = fit(z.anchors);
    const far = slides[z.a].img, near = slides[z.b].img, layered = shown(z.b);
    slides[inward ? z.a : z.b].img.classList.add("is-active");
    if (!inward && layered) stackEl.classList.add("is-active");
    await ready([far, near, ...(layered ? layerImgs() : [])]);

    let map = stackEl; // מה שזז: ערימת השכבות, או חיתוך המפה מתוך השקופית
    if (layered) {
      if (inward) paintLayers();
    } else {
      map = near.cloneNode();
      map.className = "deck-slide deck-clone is-active";
      map.alt = "";
      // רק המפה עצמה גדלה, בלי הכותרת והרקע של השקופית
      if (z.clip) map.style.clipPath = `polygon(${z.clip.map(([x, y]) => `${x}% ${y}%`).join(",")})`;
      stage.appendChild(map);
    }
    far.classList.add("is-active", "is-under");
    near.classList.add("is-active");
    map.classList.add("is-active");

    // origin לפי השקופית, מתורגם לתיבה של האלמנט הנע
    const origin = (e) => {
      if (e !== stackEl) return `${F[0]}% ${F[1]}%`;
      const [[l, t], [r, b]] = stack.rect;
      return `${((F[0] - l) / (r - l)) * 100}% ${((F[1] - t) / (b - t)) * 100}%`;
    };
    far.style.transformOrigin = origin(far);
    map.style.transformOrigin = origin(map);

    // הגדלה מעריכית: תחושת מהירות אחידה לאורך כל הזום
    const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
    const scales = (base) => Array.from({ length: 41 }, (_, i) => ({ transform: `scale(${base * S ** ease(i / 40)})` }));
    const opt = { duration: ZOOM, direction: inward ? "normal" : "reverse" };
    const appear = (a, b) => [{ opacity: 0, offset: 0 }, { opacity: 0, offset: a }, { opacity: 1, offset: b }, { opacity: 1, offset: 1 }];
    await Promise.all([
      animate(far, scales(1), opt),
      animate(far, [{ opacity: 1, offset: 0 }, { opacity: 1, offset: 0.96 }, { opacity: 0, offset: 1 }], opt),
      animate(map, scales(1 / S), opt),
      animate(map, appear(0.35, 0.6), opt),
      animate(near, appear(0.86, 1), opt),
    ]);
    far.style.transformOrigin = "";
    map.style.transformOrigin = "";
    busy = false;
    deck.classList.remove("is-zooming");
    settle();
    // "אחורה" בדפדפן שנלחץ באמצע הזום
    if (pending) { pending = false; sync(); }
  }

  // ---------- שכבות ----------
  function paintLayers() {
    const on = shown(current);
    if (!on) return;
    layerImgs().forEach((m) => m.classList.toggle("is-on", on.includes(m.dataset.layer) && !off.has(m.dataset.layer)));
  }

  // ---------- ממשק ----------
  function updateUI(url) {
    const s = slides[current], prevChapter = document.body.dataset.chapter;
    deck.style.backgroundColor = s.bg;
    deck.querySelector(".deck-count").textContent = s.n + " / " + s.total;

    const last = current === slides.length - 1, next = slides[current + 1];
    const nextBtn = deck.querySelector('[data-d="1"]');
    nextBtn.disabled = last && !nextTab;
    nextBtn.setAttribute("aria-label",
      last && nextTab ? "לטאב הבא: " + nextTab.textContent
        : next && next.chapter !== s.chapter && tabOf(next.chapter) ? "לפרק הבא: " + tabOf(next.chapter).textContent
          : "הבא");
    deck.querySelector('[data-d="-1"]').disabled = current === 0;

    if (s.chapter !== prevChapter) {
      document.body.dataset.chapter = s.chapter;
      tabs.forEach((a) => a.removeAttribute("aria-current"));
      const tab = tabOf(s.chapter);
      if (tab) {
        tab.setAttribute("aria-current", "page");
        document.title = tab.textContent + " | " + siteName;
        deck.setAttribute("aria-label", "מצגת: " + tab.textContent);
      }
    }
    back.hidden = !timeline || s.chapter !== slides[timeline.a].chapter || current <= timeline.a;
    if (url) history[url + "State"](null, "", s.chapter + ".html#" + s.n);
    buildSpots();
  }

  function buildSpots() {
    const hadFocus = spots.contains(document.activeElement);
    spots.textContent = "";
    let text = "";
    zooms.filter((z) => z.a === current && z.areas).forEach((z) => {
      const all = [...z.areas, z.zone || []].flat(), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
      const l = Math.min(...xs), t = Math.min(...ys), w = Math.max(...xs) - l, h = Math.max(...ys) - t;
      const b = el("button", "deck-spot " + (z.cls || ""), spots);
      b.type = "button";
      b.setAttribute("aria-label", z.label);
      b.title = z.label;
      place(b, [[l, t], [l + w, t + h]]);
      const shape = (area, cls) => `<polygon class="${cls}" points="${area.map(([x, y]) => ((x - l) / w) * 100 + "," + ((y - t) / h) * 100).join(" ")}"/>`;
      b.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${z.zone ? shape(z.zone, "is-zone") : ""}${z.areas.map((a) => shape(a, "")).join("")}</svg>`;
      b.addEventListener("click", () => go(z.b, { url: "push" }));
      text = z.hint;
    });
    const on = shown(current);
    if (on) {
      stack.legend.filter((g) => on.includes(g.layer)).forEach((g) => {
        const b = el("button", "deck-legend", spots);
        b.type = "button";
        b.setAttribute("aria-label", "שכבה: " + g.label);
        b.setAttribute("aria-pressed", !off.has(g.layer));
        place(b, g.rect);
        b.addEventListener("click", () => {
          if (!off.delete(g.layer)) off.add(g.layer);
          b.setAttribute("aria-pressed", !off.has(g.layer));
          paintLayers();
        });
      });
      text = stack.hint;
    }
    hint.textContent = text || "";
    hint.hidden = !text;
    if (hadFocus) deck.focus({ preventScroll: true });
  }

  // בשקופית האחרונה ברצף, צעד נוסף קדימה עובר לטאב הבא בתפריט
  function step(d) {
    if (busy) return;
    if (d > 0 && current === slides.length - 1) {
      if (nextTab) location.href = nextTab.href;
      return;
    }
    go(current + d);
  }

  let pending = false;
  function sync() {
    if (busy) { pending = true; return; }
    const i = fromURL();
    if (i >= 0) go(i, { url: null });
  }

  function bind() {
    // הטאבים של שלושת הפרקים עוברים בתוך הרצף, בלי טעינת דף
    CHAPTERS.forEach((c) => {
      const tab = tabOf(c), first = slides.findIndex((s) => s.chapter === c);
      if (!tab || first < 0) return;
      tab.addEventListener("click", (e) => {
        if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        const nav = tab.closest(".site-nav"), toggle = document.querySelector(".nav-toggle");
        if (nav.classList.contains("open") && toggle) toggle.click();
        go(first, { url: "push" });
      });
    });
    window.addEventListener("popstate", sync);

    // מקלדת
    document.addEventListener("keydown", (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === " " && e.target.closest("button, a")) return; // רווח מפעיל את הכפתור שבפוקוס
      const map = {
        ArrowLeft: 1, ArrowDown: 1, PageDown: 1, " ": 1,
        ArrowRight: -1, ArrowUp: -1, PageUp: -1,
      };
      const inChapter = (test) => slides.findIndex((s) => s.chapter === slides[current].chapter && test(s));
      if (e.key in map) {
        e.preventDefault();
        // מקש שמוחזק לחוץ נעצר בשקופית האחרונה ולא קופץ לטאב הבא
        if (e.repeat && map[e.key] > 0 && current === slides.length - 1) return;
        step(map[e.key]);
      }
      else if (e.key === "Home") { e.preventDefault(); go(inChapter((s) => s.n === 1)); }
      else if (e.key === "End") { e.preventDefault(); go(inChapter((s) => s.n === s.total)); }
    });

    // גלגלת: גלילה אחת = צעד אחד (עם נעילה קצרה נגד תנופת משטח מגע)
    // מתחילים נעולים לרגע, כדי שתנופת הגלילה מהדף הקודם לא תדלג על שקופית
    let locked = true, quiet = setTimeout(() => { locked = false; }, 300);
    deck.addEventListener("wheel", (e) => {
      e.preventDefault();
      clearTimeout(quiet);
      quiet = setTimeout(() => { locked = false; }, 180);
      if (locked || busy || Math.abs(e.deltaY) < 8) return;
      locked = true;
      step(e.deltaY > 0 ? 1 : -1);
    }, { passive: false });

    // מגע: החלקה אנכית (למעלה = הבא) או אופקית
    let x0 = null, y0 = 0;
    deck.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    deck.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dy) > 50 && Math.abs(dy) >= Math.abs(dx)) step(dy < 0 ? 1 : -1);
      else if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
    }, { passive: true });
  }
})();
