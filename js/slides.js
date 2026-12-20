// מצגת: שקופיות במסך מלא. מעבר בגלילת עכבר, בחיצי מקלדת ובהחלקה.
// בעברית (RTL): חץ שמאלה = שקופית הבאה, חץ ימינה = הקודמת.
(function () {
  const deck = document.querySelector(".deck[data-slides]");
  if (!deck) return;
  document.body.classList.add("deck-page");

  const slides = [];
  let current = 0;

  fetch(deck.dataset.slides)
    .then((r) => r.json())
    .then((data) => init(data.slides))
    .catch(() => { deck.textContent = "לא ניתן לטעון את המצגת."; });

  function init(list) {
    list.forEach((s, i) => {
      const img = document.createElement("img");
      img.className = "deck-slide";
      img.alt = s.alt || "";
      img.decoding = "async";
      img.draggable = false;
      img.dataset.src = s.src;
      img.dataset.bg = s.bg || "#fff";
      deck.appendChild(img);
      slides.push(img);
    });

    const hud = document.createElement("div");
    hud.className = "deck-hud";
    hud.innerHTML =
      '<button class="deck-btn" data-d="-1" aria-label="שקופית קודמת">›</button>' +
      '<span class="deck-count" dir="ltr" aria-live="polite"></span>' +
      '<button class="deck-btn" data-d="1" aria-label="שקופית הבאה">‹</button>';
    deck.appendChild(hud);
    const bar = document.createElement("div");
    bar.className = "deck-bar";
    bar.innerHTML = "<i></i>";
    deck.appendChild(bar);

    hud.addEventListener("click", (e) => {
      const b = e.target.closest("[data-d]");
      if (b) step(+b.dataset.d);
    });

    deck.tabIndex = 0;
    const fromHash = parseInt(location.hash.slice(1), 10);
    show(fromHash >= 1 && fromHash <= slides.length ? fromHash - 1 : 0, true);
    deck.focus({ preventScroll: true });
    bind();
  }

  function load(i) {
    const img = slides[i];
    if (img && !img.src) img.src = img.dataset.src;
  }

  function show(i, noHash) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach((s, k) => s.classList.toggle("is-active", k === i));
    [i - 1, i, i + 1, i + 2].forEach(load);
    current = i;
    deck.style.backgroundColor = slides[i].dataset.bg;
    deck.querySelector(".deck-count").textContent = i + 1 + " / " + slides.length;
    deck.querySelector(".deck-bar i").style.width = ((i + 1) / slides.length) * 100 + "%";
    deck.querySelector('[data-d="1"]').disabled = i === slides.length - 1;
    deck.querySelector('[data-d="-1"]').disabled = i === 0;
    if (!noHash) history.replaceState(null, "", "#" + (i + 1));
  }

  function step(d) { show(current + d); }

  function bind() {
    // מקלדת
    document.addEventListener("keydown", (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const map = {
        ArrowLeft: 1, ArrowDown: 1, PageDown: 1, " ": 1,
        ArrowRight: -1, ArrowUp: -1, PageUp: -1,
      };
      if (e.key in map) { e.preventDefault(); step(map[e.key]); }
      else if (e.key === "Home") { e.preventDefault(); show(0); }
      else if (e.key === "End") { e.preventDefault(); show(slides.length - 1); }
    });

    // גלגלת: גלילה אחת = שקופית אחת (עם נעילה קצרה נגד תנופת משטח מגע)
    let locked = false, quiet;
    deck.addEventListener("wheel", (e) => {
      e.preventDefault();
      clearTimeout(quiet);
      quiet = setTimeout(() => { locked = false; }, 180);
      if (locked || Math.abs(e.deltaY) < 8) return;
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

    window.addEventListener("hashchange", () => {
      const n = parseInt(location.hash.slice(1), 10);
      if (n >= 1 && n <= slides.length && n - 1 !== current) show(n - 1, true);
    });
  }
})();
