// רמלה בשכבות: הלוגיקה של עמוד ההיסטוריה
(() => {
  "use strict";

  const IMG = (name) => `images/history/${name}.webp`;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fmt = (n) => n.toLocaleString("he-IL");

  // טווחי מספרים ("1936–1939") מוצגים הפוך בטקסט עברי; עוטפים אותם בכיוון משמאל לימין
  const RANGE = /(\d[\d,.]*)\s?–\s?(\d[\d,.]*)/g;
  const bidi = (str) => String(str || "").replace(RANGE, "\u2066$1–$2\u2069");
  function bidiTree(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (w.nextNode()) if (/\d\s?–\s?\d/.test(w.currentNode.nodeValue)) nodes.push(w.currentNode);
    nodes.forEach((n) => (n.nodeValue = bidi(n.nodeValue)));
  }
  bidiTree(document.body);

  // ---------- תיבת תמונה מוגדלת ----------
  const lb = $("#lightbox");
  function openLightbox(src, cap) {
    $("#lb-img").src = src;
    $("#lb-img").alt = cap || "";
    $("#lb-cap").textContent = cap || "";
    if (lb.showModal) lb.showModal(); else lb.setAttribute("open", "");
  }
  function captionOf(el) {
    const parts = [];
    if (el.dataset.cap) parts.push(bidi(el.dataset.cap));
    if (el.dataset.credit) parts.push(el.dataset.credit);
    if (el.dataset.page) parts.push(`תיק התיעוד, עמ׳ ${el.dataset.page}`);
    return parts.join(" · ");
  }
  document.addEventListener("click", (e) => {
    const z = e.target.closest(".zoom");
    if (!z) return;
    e.preventDefault();
    const src = z.dataset.full ? IMG(z.dataset.full) : ($("img", z) || {}).src;
    if (src) openLightbox(src, captionOf(z));
  });
  $("#lb-close").addEventListener("click", () => lb.close());
  lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });

  // ---------- עדשות ----------
  let lens = null;
  function setLens(l) {
    lens = lens === l ? null : l;
    $$(".lens").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lens === lens)));
    $$(".ch").forEach((sec) => {
      const ls = (sec.dataset.lens || "").split(" ");
      sec.classList.toggle("dim", !!lens && !ls.includes(lens));
    });
    $$(".ins").forEach((i) => i.classList.toggle("on", i.dataset.lens === lens));
    document.body.dataset.lens = lens || "";
  }
  $$(".lens").forEach((b) => b.addEventListener("click", () => setLens(b.dataset.lens)));

  // ---------- ניווט פרקים ----------
  const dots = $$(".ch-dots a");
  const chObs = new IntersectionObserver((ents) => {
    ents.forEach((en) => {
      if (en.isIntersecting) {
        dots.forEach((d) => d.classList.toggle("active", d.dataset.ch === en.target.dataset.ch));
      }
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$(".ch").forEach((s) => chObs.observe(s));

  // ---------- פרק 2: העיר המתוכננת ----------
  $$(".ch-plan .seg button").forEach((b) => b.addEventListener("click", () => {
    $$(".ch-plan .seg button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
    $$(".pv").forEach((p) => p.classList.toggle("is-on", p.classList.contains("pv-" + b.dataset.plan)));
    const src = {
      plan: "Donald Whitcomb, “The Misr of Ayla”, 1995 · תיק התיעוד, עמ׳ 32",
      today: "התוכנית האומאית, תחום הפרויקט וקו המטרו על גבי תצלום אוויר · עמ׳ 33",
      dig: "אתרי חפירה ומרכיבים עירוניים מרכזיים · גורזלני 2014 · עמ׳ 35",
    }[b.dataset.plan];
    $("#plan-src").textContent = src;
  }));
  $$(".hs").forEach((h) => h.addEventListener("click", () => {
    $$(".hs").forEach((x) => x.classList.toggle("active", x === h));
    $("#hs-card").innerHTML = `<span class="hs-n">${h.textContent}</span><h3>${h.dataset.t}</h3><p>${h.dataset.d}</p>`;
  }));

  // ---------- פרק 3: החפירה ----------
  const geoLayers = $$("#geo .lay");
  const layerObs = new IntersectionObserver((ents) => {
    ents.forEach((en) => {
      if (!en.isIntersecting) return;
      const a = en.target;
      $$(".layer").forEach((x) => x.classList.toggle("active", x === a));
      $("#depth-val").textContent = a.dataset.depth;
      $("#depth-name").textContent = a.dataset.name;
      geoLayers.forEach((r) => r.classList.toggle("on", r.dataset.l === a.dataset.l));
      $("#geo").dataset.l = a.dataset.l;
      $("#ch-dig").style.setProperty("--dig", ($$(".layer").indexOf(a) / ($$(".layer").length - 1)).toFixed(2));
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  $$(".layer").forEach((l) => layerObs.observe(l));

  // ---------- פרק 4: מלאכה ----------
  const crafts = [
    { t: "קדרות", d: "בתי יוצר, כבשנים ותבניות לכלי חרס. בתי היוצר של המאות ה־8–11 נמצאים בצפון העיר." },
    { t: "זכוכית", d: "תעשיית זכוכית אסלאמית לצד תעשייה טרום־אסלאמית, ושרידי זכוכית רבים בכל העיר." },
    { t: "מתכת", d: "בתי מלאכה לעיבוד מתכת, וסיגי מתכת וברזל שנשארו מהייצור." },
    { t: "סיד ואחסון", d: "כבשני סיד לבנייה, מחסנים וממגורות לאחסון תבואה." },
    { t: "טקסטיל ושמן", d: "משקולות פלך לטוויה, פשתן, עיבוד אם הפנינה, וגתות לשמן וליין." },
    { t: "משקולות", d: "משקולות ופסיפס תעשייתי: עדות לשווקים שבהם נמדדה ונשקלה הסחורה." },
    { t: "הרוחות", d: "הרוחות השולטות בקיץ, בחורף ובעונות המעבר הכתיבו את המיקום: התעשיות המזהמות הורחקו לצפון העיר, ובמרכז נשאר ״אזור נקי״." },
  ];
  function craftView(v) {
    $$(".ch-craft .seg button").forEach((x) => x.setAttribute("aria-selected", String(x.dataset.craft === v)));
    $$(".cv").forEach((i) => i.classList.toggle("is-on", i.dataset.craft === v));
  }
  function craftChip(i) {
    $$(".chip").forEach((c) => c.setAttribute("aria-pressed", String(+c.dataset.i === i)));
    $("#chip-card").innerHTML = `<h3>${crafts[i].t}</h3><p>${crafts[i].d}</p>`;
    craftView(i === 6 ? "wind" : "map");
  }
  $$(".ch-craft .seg button").forEach((b) => b.addEventListener("click", () => craftView(b.dataset.craft)));
  $$(".chip").forEach((c) => c.addEventListener("click", () => craftChip(+c.dataset.i)));
  craftChip(0);
  $$(".flip").forEach((f) => f.addEventListener("click", () => f.classList.toggle("flipped")));

  // ---------- פרק 5: רחוב הרצל ----------
  const street = $("#street");
  const stepSize = () => ($(".st", street) || { offsetWidth: 300 }).offsetWidth + 20;
  // ברחוב RTL: "קדימה בזמן" = שמאלה
  $("#st-next").addEventListener("click", () => street.scrollBy({ left: -stepSize(), behavior: "smooth" }));
  $("#st-prev").addEventListener("click", () => street.scrollBy({ left: stepSize(), behavior: "smooth" }));
  street.addEventListener("scroll", () => {
    const max = street.scrollWidth - street.clientWidth;
    const p = max > 0 ? Math.abs(street.scrollLeft) / max : 0;
    $("#street-bar").style.width = (p * 100).toFixed(1) + "%";
  }, { passive: true });
  // גרירה בעכבר
  let drag = null;
  street.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") return;
    drag = { x: e.clientX, s: street.scrollLeft, moved: false };
  });
  window.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 4) { drag.moved = true; street.classList.add("dragging"); }
    street.scrollLeft = drag.s - dx;
  });
  window.addEventListener("pointerup", () => { setTimeout(() => street.classList.remove("dragging"), 0); drag = null; });
  street.addEventListener("click", (e) => { if (street.classList.contains("dragging")) { e.stopPropagation(); e.preventDefault(); } }, true);

  // ---------- פרק 6: שכבות ----------
  $$("#layer-btns button").forEach((b) => b.addEventListener("click", () => {
    $$("#layer-btns button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
    const img = $("#layer-img");
    img.classList.add("fade");
    const next = new Image();
    next.onload = () => { img.src = next.src; img.alt = b.textContent; img.classList.remove("fade"); };
    next.src = IMG(b.dataset.img);
    $("#layer-text").innerHTML = `${b.dataset.t} <span class="src-inline">עמ׳ ${b.dataset.page}</span>`;
  }));
  $(".layer-view").addEventListener("click", () => {
    const sel = $("#layer-btns [aria-selected=true]");
    openLightbox($("#layer-img").src, `${sel.textContent} · תיק התיעוד, עמ׳ ${sel.dataset.page}`);
  });

  // ---------- פרק 7: מטרו ----------
  const ba = $("#ba");
  $("input", ba).addEventListener("input", (e) => ba.style.setProperty("--p", e.target.value + "%"));
  $$(".an-filter button").forEach((b) => b.addEventListener("click", () => {
    $$(".an-filter button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    $$(".an").forEach((a) => a.classList.toggle("hide", b.dataset.f !== "all" && a.dataset.k !== b.dataset.f));
  }));
  const countObs = new IntersectionObserver((ents) => {
    ents.forEach((en) => {
      if (!en.isIntersecting) return;
      countObs.unobserve(en.target);
      const el = en.target, to = +el.dataset.count, suf = el.dataset.suffix || "";
      tween(0, to, 1100, (v) => (el.textContent = Math.round(v) + suf));
    });
  }, { threshold: 0.6 });
  $$("[data-count]").forEach((el) => countObs.observe(el));

  function tween(from, to, ms, cb) {
    if (reduceMotion || from === to) { cb(to); return; }
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      cb(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------- פרק 1: מכונת הזמן ----------
  const Y0 = 700, YB = 1900, Y1 = 2055, BREAK = 0.4;
  const yearToPos = (y) => y <= YB ? BREAK * (y - Y0) / (YB - Y0) : BREAK + (1 - BREAK) * (y - YB) / (Y1 - YB);
  const posToYear = (p) => Math.round(p <= BREAK ? Y0 + p / BREAK * (YB - Y0) : YB + (p - BREAK) / (1 - BREAK) * (Y1 - YB));

  fetch("data/history.json").then((r) => r.json()).then(initTime).catch((err) => {
    console.error(err);
    $("#tm-caption").textContent = "לא ניתן לטעון את הנתונים.";
  });

  function initTime(D) {
    const periods = D.periods, maps = D.maps, events = D.events;
    const view = $("#tm-view"), layA = $("#tm-a"), layB = $("#tm-b");
    const range = $("#tm-range");
    let year = 715, mapIdx = -1, perIdx = -1, cmpIdx = maps.length - 1, playing = null, fromHash = false;
    const lastKnown = { area: null, pop: null };

    // ציר: פסי תקופות, אירועים, תחנות מפה, שנתות
    const pct = (y) => (yearToPos(y) * 100).toFixed(3) + "%";
    periods.forEach((p) => {
      const b = document.createElement("button");
      b.className = "band";
      b.style.insetInlineStart = pct(p.from);
      b.style.width = `calc(${pct(Math.min(p.to, Y1))} - ${pct(p.from)})`;
      b.style.background = p.color;
      b.title = bidi(`${p.title} ${p.from}–${p.to}`);
      b.setAttribute("aria-label", b.title);
      b.addEventListener("click", () => setYear(p.from, true));
      $("#axis-bands").append(b);
    });
    events.forEach((ev) => {
      const s = document.createElement("span");
      s.className = "ev" + (ev.quake ? " quake" : "");
      s.style.insetInlineStart = pct(ev.y);
      s.dataset.tip = `${ev.y} · ${ev.t}`;
      s.textContent = ev.quake ? "⚡" : "";
      $("#axis-events").append(s);
    });
    maps.forEach((m, i) => {
      const s = document.createElement("button");
      s.className = "stop";
      s.style.insetInlineStart = pct(m.y);
      s.setAttribute("aria-label", `מפה: ${m.label || m.y}`);
      s.addEventListener("click", () => setYear(m.y, true));
      $("#axis-stops").append(s);
    });
    [700, 900, 1100, 1300, 1500, 1700, 1900, 1950, 2000, 2050].forEach((y) => {
      const t = document.createElement("span");
      t.style.insetInlineStart = pct(y);
      t.textContent = y;
      if ([900, 1300, 1700, 1950].includes(y)) t.className = "minor";
      if (y === 700) t.className = "edge";
      $("#axis-ticks").append(t);
    });

    // תמונות מפה בשכבה A
    const imgsA = maps.map((m) => {
      const im = document.createElement("img");
      im.alt = `${m.label || m.y}: ${m.t}`;
      im.decoding = "async";
      im.dataset.src = IMG(m.img);
      im.addEventListener("load", () => layoutImg(im, D.poly[m.img], layA));
      layA.append(im);
      return im;
    });
    const imgB = document.createElement("img");
    imgB.alt = "";
    imgB.addEventListener("load", () => layoutImg(imgB, D.poly[maps[cmpIdx].img], layB));
    layB.append(imgB);

    function ensureLoaded(i) {
      const im = imgsA[i];
      if (im && !im.src) im.src = im.dataset.src;
    }

    function layoutImg(im, poly, box, frac) {
      const W = im.naturalWidth, H = im.naturalHeight;
      if (!W || !poly) return;
      const cw = box.clientWidth, ch = box.clientHeight;
      frac = frac || (cw < 520 ? 0.42 : 0.48);
      const [x0, y0, x1, y1] = poly;
      const hpx = (y1 - y0) * H;
      const w = 0.95 * hpx;                      // יחס הצורה של תחום הפרויקט
      const mw = (x1 - x0) * W;
      const cx = mw > w * 1.04 ? x1 * W - w / 2 : x0 * W + w / 2;
      const cy = (y0 + y1) / 2 * H;
      const s = frac * Math.min(ch, cw * 1.1) / hpx;
      Object.assign(im.style, {
        width: W * s + "px", height: H * s + "px",
        left: cw / 2 - cx * s + "px", top: ch / 2 - cy * s + "px",
      });
    }
    function relayout() {
      imgsA.forEach((im, i) => im.complete && layoutImg(im, D.poly[maps[i].img], layA));
      if (imgB.complete) layoutImg(imgB, D.poly[maps[cmpIdx].img], layB);
      $$(".strip-item").forEach((it) => { const im = $("img", it); im.complete && layoutImg(im, D.poly[it.dataset.img], $(".sv", it), 0.5); });
    }
    new ResizeObserver(relayout).observe(view);

    function mapIndexFor(y) {
      let k = 0;
      maps.forEach((m, i) => { if (m.y <= y) k = i; });
      return k;
    }
    function periodIndexFor(y) {
      let k = 0;
      periods.forEach((p, i) => { if (p.from <= y) k = i; });
      return k;
    }

    function setYear(y, snapRange) {
      const prev = year;
      year = Math.max(Y0, Math.min(Y1, y));
      if (snapRange) range.value = Math.round(yearToPos(year) * 1000);
      $("#tm-year").textContent = year;
      range.setAttribute("aria-valuetext", String(year));

      // רעידות אדמה שעברנו
      const lo = Math.min(prev, year), hi = Math.max(prev, year);
      const qs = events.filter((e) => e.quake && e.y > lo && e.y <= hi);
      if (qs.length && prev !== year && !fromHash) quake(qs.length === 1 ? `רעידת אדמה, ${qs[0].y}` : `עברנו ${qs.length} רעידות אדמה`);

      const mi = mapIndexFor(year);
      if (mi !== mapIdx) {
        mapIdx = mi;
        [mi - 1, mi, mi + 1].forEach(ensureLoaded);
        imgsA.forEach((im, i) => im.classList.toggle("on", i === mi));
        const m = maps[mi];
        $("#tm-caption").innerHTML = `<b>${bidi(m.label || m.y)}</b> ${bidi(m.t)}<small>${m.credit} · תיק התיעוד, עמ׳ ${m.page}</small>`;
        $$(".stop").forEach((s, i) => s.classList.toggle("on", i === mi));
        $$(".strip-item").forEach((s, i) => s.classList.toggle("on", i === mi));
      }
      const pi = periodIndexFor(year);
      if (pi !== perIdx) { perIdx = pi; renderPeriod(periods[pi]); }
      $$(".band").forEach((b, i) => b.classList.toggle("on", i === pi));
      updateHash();
    }

    function lastKnownUpTo(key, idx) {
      for (let i = idx; i >= 0; i--) if (periods[i][key] != null) return { v: periods[i][key], stale: i !== idx };
      return null;
    }
    const shown = { area: 0, pop: 0 };
    function setCounter(key, el, noteEl, note) {
      const r = lastKnownUpTo(key, perIdx);
      const elx = $(el);
      elx.classList.toggle("stale", !r || r.stale);
      $(noteEl).textContent = bidi(r ? (r.stale ? "אין נתון חדש לתקופה; הנתון האחרון" : (note || "")) : (note || "אין נתון"));
      if (!r) { elx.textContent = "—"; shown[key] = 0; return; }
      const from = shown[key];
      shown[key] = r.v;
      tween(from, r.v, 700, (v) => (elx.textContent = fmt(Math.round(v))));
    }

    function renderPeriod(p) {
      const card = $("#tm-card");
      card.style.setProperty("--pc", p.color);
      $("#pc-dates").textContent = bidi(`${p.from}–${p.to}`);
      $("#pc-title").textContent = p.title;
      $("#pc-rule").textContent = p.rule || "";
      $("#pc-summary").textContent = bidi(p.summary);
      setCounter("area", "#c-area", "#c-area-note", p.areaNote);
      setCounter("pop", "#c-pop", "#c-pop-note", p.popNote);
      const im = D.images[p.img] || { c: "", p: p.page };
      const btn = $("#pc-img");
      $("#pc-img-el").src = IMG(p.img);
      $("#pc-img-el").alt = im.c;
      $("#pc-img-cap").textContent = im.c;
      btn.dataset.full = p.img; btn.dataset.cap = im.c; btn.dataset.page = im.p;
      const rows = [["דמות חשובה", p.figure], ["מבנים ומוסדות", p.buildings], ["אדריכלות", p.architecture], ["דתות", p.religions]]
        .filter((r) => r[1]).map(([k, v]) => [k, bidi(v)]);
      $("#pc-dl").innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("") +
        `<dt>מקור</dt><dd>תיק התיעוד, עמ׳ ${p.page}</dd>`;
      $(".pc-more").hidden = rows.length === 0;
      card.classList.remove("flash"); void card.offsetWidth; card.classList.add("flash");
    }

    let quakeTimer = null;
    function quake(msg) {
      const t = document.createElement("div");
      t.className = "quake-toast";
      t.textContent = `⚡ ${msg}`;
      view.append(t);
      setTimeout(() => t.remove(), 1600);
      if (reduceMotion) return;
      view.classList.remove("shake"); void view.offsetWidth; view.classList.add("shake");
      clearTimeout(quakeTimer);
      quakeTimer = setTimeout(() => view.classList.remove("shake"), 700);
    }

    range.addEventListener("input", () => { stopPlay(); setYear(posToYear(range.value / 1000), false); });
    $("#tm-next").addEventListener("click", () => { stopPlay(); step(1); });
    $("#tm-prev").addEventListener("click", () => { stopPlay(); step(-1); });
    function step(d) {
      const i = Math.max(0, Math.min(maps.length - 1, mapIdx + d));
      if (d > 0 && maps[mapIdx].y > year) setYear(maps[mapIdx].y, true);
      else setYear(maps[i].y, true);
    }
    view.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { step(1); e.preventDefault(); }
      if (e.key === "ArrowRight") { step(-1); e.preventDefault(); }
    });
    view.tabIndex = 0;

    $("#tm-play").addEventListener("click", () => {
      if (playing) return stopPlay();
      if (mapIdx >= maps.length - 1) setYear(maps[0].y, true);
      $("#tm-play").textContent = "❚❚";
      $("#tm-play").setAttribute("aria-label", "עצירה");
      playing = setInterval(() => {
        if (mapIdx >= maps.length - 1) return stopPlay();
        setYear(maps[mapIdx + 1].y, true);
      }, 2200);
    });
    function stopPlay() {
      if (!playing) return;
      clearInterval(playing); playing = null;
      $("#tm-play").textContent = "▶";
      $("#tm-play").setAttribute("aria-label", "הפעלה אוטומטית");
    }

    // השוואה
    const sel = $("#tm-cmp-sel");
    maps.forEach((m, i) => sel.append(new Option(bidi(m.label || String(m.y)), i)));
    sel.value = cmpIdx;
    const handle = $("#tm-handle");
    let split = 0.5;
    function setSplit(f) {
      split = Math.max(0.03, Math.min(0.97, f));
      layB.style.clipPath = `inset(0 ${(1 - split) * 100}% 0 0)`;
      handle.style.left = split * 100 + "%";
    }
    function setCompare(on) {
      layB.hidden = !on; handle.hidden = !on; sel.disabled = !on;
      view.classList.toggle("comparing", on);
      if (on) {
        imgB.src = IMG(maps[cmpIdx].img);
        setSplit(split);
      }
    }
    $("#tm-cmp").addEventListener("change", (e) => setCompare(e.target.checked));
    sel.addEventListener("change", () => { cmpIdx = +sel.value; imgB.src = IMG(maps[cmpIdx].img); });
    let hDrag = false;
    handle.addEventListener("pointerdown", (e) => { hDrag = true; handle.setPointerCapture(e.pointerId); });
    handle.addEventListener("pointermove", (e) => {
      if (!hDrag) return;
      const r = view.getBoundingClientRect();
      setSplit((e.clientX - r.left) / r.width);
    });
    handle.addEventListener("pointerup", () => (hDrag = false));
    handle.tabIndex = 0;
    handle.setAttribute("role", "slider");
    handle.setAttribute("aria-label", "קו ההשוואה");
    handle.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") setSplit(split - 0.05);
      if (e.key === "ArrowRight") setSplit(split + 0.05);
    });

    // רצועת "אותה מסגרת"
    const strip = $("#strip");
    maps.forEach((m, i) => {
      const b = document.createElement("button");
      b.className = "strip-item";
      b.dataset.img = m.img;
      b.innerHTML = `<span class="sv"><img alt="" loading="lazy" src="${IMG(m.img)}"></span><span class="sl">${bidi(m.label || m.y)}</span>`;
      const im = $("img", b);
      im.addEventListener("load", () => layoutImg(im, D.poly[m.img], $(".sv", b), 0.5));
      b.addEventListener("click", () => { stopPlay(); setYear(m.y, true); $("#tm").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }); });
      strip.append(b);
    });

    // קישור ישיר: ‎#year=1931‎ או ‎#ch=dig‎
    let hashTimer = null;
    function updateHash() {
      if (fromHash) return;
      clearTimeout(hashTimer);
      hashTimer = setTimeout(() => {
        const r = $("#ch-time").getBoundingClientRect();
        if (r.top < innerHeight && r.bottom > 0) history.replaceState(null, "", "#year=" + year);
      }, 400);
    }
    function readHash() {
      const h = decodeURIComponent(location.hash.slice(1));
      const my = h.match(/^year=(\d{3,4})$/);
      const mc = h.match(/^ch=([a-z]+)$/);
      fromHash = true;
      if (my) { setYear(+my[1], true); $("#ch-time").scrollIntoView(); }
      else if (mc && $("#ch-" + mc[1])) $("#ch-" + mc[1]).scrollIntoView();
      fromHash = false;
    }
    window.addEventListener("hashchange", readHash);

    setYear(715, true);
    readHash();
  }
})();
