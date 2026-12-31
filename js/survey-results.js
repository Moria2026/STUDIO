// דף התוצאות של "זהות בעיני התושבים" (research.html). התחברות עם Google, ורק מי שמורשה ב-Rules
// יכול לקרוא את השאלונים. כל אחד יכול לשלוח שאלון, ולכן כל ערך מהמאגר מוצג כטקסט בלבד (textContent).
// fields מוגדר ב-js/identity.js.
(() => {
  "use strict";
  const main = document.querySelector("#experience");
  const SDK = "https://www.gstatic.com/firebasejs/12.8.0/";
  const FILTERS = ["age", "years", "ties"], QUESTIONS = ["age", "years", "ties", "home", "cues", "change"];
  // מילים שלא נספרות ב"מילים חוזרות"
  const STOP = new Set("של את על עם זה זו זאת אני הוא היא הם הן אנחנו אתם יש אין לא כן גם רק אבל או כי אם כמו כל יותר פחות מאוד כבר עוד אחד אחת היה היתה הייתה יהיה להיות שהוא שהיא שזה וגם ולא אז פה שם כך איך מה מי למה בין אל לי לנו שלי שלנו עכשיו".split(" "));

  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }
  const percent = (n, total) => (total ? Math.round((100 * n) / total) : 0) + "%";
  const text = (v) => (typeof v === "string" ? v.trim() : "");
  const list = (v) => (Array.isArray(v) ? v : []);
  const values = (response, key) => (Array.isArray(response[key]) ? response[key] : [response[key]]).filter((v) => fields[key].includes(v, 1));
  const places = (response) => list(response.places).filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y)).slice(0, 3);

  const status = el("p", { role: "status" });
  const signIn = el("button", { type: "button", textContent: "כניסה עם Google", disabled: true });
  const signOut = el("button", { type: "button", textContent: "התנתקות", hidden: true });
  const refresh = el("button", { type: "button", textContent: "רענון", hidden: true });
  const results = el("div", { hidden: true });
  main.append(el("small", { textContent: "תצוגת מחקר" }), el("h1", { textContent: "זהות בעיני התושבים" }), el("div", { className: "actions" }, signIn, refresh, signOut), status, results);

  // ---- מבנה התוצאות ----
  const filters = FILTERS.map((key) => {
    const select = el("select", { name: key }, el("option", { value: "", textContent: "הכול" }), ...fields[key].slice(1).map((v) => el("option", { value: v, textContent: v })));
    return { key, select };
  });
  const total = el("h2"), questions = el("div", { className: "questions" });
  const kind = el("select", {}, el("option", { value: "", textContent: "כל המקומות" }), ...fields.kind.slice(1).map((v) => el("option", { value: v, textContent: v })));
  const canvas = el("canvas"), mapImage = el("img", { src: "images/history/map-2026.webp", alt: "מפת חום של המקומות שסומנו על מפת רמלה" });
  const notes = el("ul"), words = el("p"), comments = el("ul");
  results.append(
    el("div", { className: "filters" }, ...filters.map(({ key, select }) => el("label", {}, fields[key][0] + " ", select))),
    total, questions,
    el("div", { className: "split" },
      el("div", {}, el("h2", { textContent: "מקומות שסומנו" }), el("label", {}, "סוג מקום ", kind), el("div", { className: "heat" }, mapImage, canvas), notes),
      el("div", {}, el("h2", { textContent: "מילים חוזרות" }), words, el("h2", { textContent: "טקסטים חופשיים" }), comments)),
  );

  let all = [];
  function filtered() {
    return all.filter((r) => filters.every(({ key, select }) => !select.value || values(r, key).includes(select.value)));
  }

  function question(key, responses) {
    const [title, ...options] = fields[key];
    const answered = responses.filter((r) => values(r, key).length);
    const skipped = responses.length - answered.length;
    const rows = options.map((option) => {
      const n = answered.filter((r) => values(r, key).includes(option)).length;
      return el("tr", {},
        el("th", { textContent: option }),
        el("td", {}, el("meter", { min: 0, max: answered.length || 1, value: n })),
        el("td", { textContent: percent(n, answered.length) + " (" + n + ")" }));
    });
    const multi = ["ties", "cues"].includes(key) ? " · אפשר לבחור כמה, הסכום יכול לעבור 100%" : "";
    return el("section", {},
      el("h3", { textContent: title }),
      el("table", {}, ...rows),
      el("p", { className: "answered", textContent: `ענו ${answered.length} · דילגו ${skipped} (${percent(skipped, responses.length)})${multi}` }));
  }

  // מפת חום: צוברים שקיפות סביב כל נקודה וצובעים לפי הצפיפות
  function heat(points) {
    if (!mapImage.naturalWidth) return;
    const w = (canvas.width = 800), h = (canvas.height = Math.round((800 * mapImage.naturalHeight) / mapImage.naturalWidth));
    const g = canvas.getContext("2d", { willReadFrequently: true }), radius = w * 0.05;
    for (const p of points) {
      const x = p.x * w, y = p.y * h, spot = g.createRadialGradient(x, y, 0, x, y, radius);
      spot.addColorStop(0, "rgba(0,0,0,.45)");
      spot.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = spot;
      g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    const image = g.getImageData(0, 0, w, h), d = image.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const t = d[i + 3] / 255; // מצהוב (מעט) לסגול-אדום (הרבה)
      d[i] = 255 - 111 * t;
      d[i + 1] = 200 * (1 - t);
      d[i + 2] = 40 + 60 * t;
      d[i + 3] = Math.min(225, 80 + 200 * t);
    }
    g.putImageData(image, 0, 0);
  }

  const empty = (node, message) => { if (!node.childElementCount) node.append(el("li", { textContent: message })); };

  function render() {
    const responses = filtered();
    total.textContent = responses.length === all.length ? `${all.length} משתתפים` : `${responses.length} מתוך ${all.length} משתתפים`;
    questions.replaceChildren(...QUESTIONS.map((key) => question(key, responses)));

    const marked = responses.flatMap(places).filter((p) => !kind.value || p.kind === kind.value);
    heat(marked);
    notes.replaceChildren(...marked.filter((p) => text(p.note)).map((p) => el("li", { textContent: text(p.kind) + ": " + text(p.note) })));
    empty(notes, "אין תיאורים להצגה");

    const written = responses.map((r) => text(r.comment)).filter(Boolean);
    comments.replaceChildren(...written.map((t) => el("li", { textContent: t })));
    empty(comments, "אין טקסטים להצגה");
    const counts = new Map();
    for (const t of [...written, ...responses.flatMap(places).map((p) => text(p.note))])
      for (const word of t.split(/[^\p{L}\p{N}"'׳״]+/u))
        if (word.length > 1 && !STOP.has(word)) counts.set(word, (counts.get(word) || 0) + 1);
    const repeated = [...counts].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 30);
    words.textContent = repeated.map(([word, n]) => `${word} (${n})`).join(" · ") || "אין עדיין מילים שחוזרות";
  }
  filters.forEach(({ select }) => (select.onchange = render));
  kind.onchange = render;
  mapImage.onload = () => { if (!results.hidden) render(); };

  // ---- התחברות וקריאה ----
  async function start() {
    const [{ initializeApp }, auth, fs] = await Promise.all(["app", "auth", "firestore"].map((m) => import(`${SDK}firebase-${m}.js`)));
    const app = initializeApp(window.SharedMarks.config);
    const a = auth.getAuth(app), db = fs.getFirestore(app);
    a.languageCode = "he";
    const provider = new auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });

    async function load() {
      status.textContent = "טוען…";
      try {
        const snapshot = await fs.getDocs(fs.collection(db, "surveyResponses"));
        all = snapshot.docs.map((d) => d.data());
        results.hidden = false;
        status.textContent = "";
        render();
      } catch (e) {
        console.error(e);
        all = [];
        results.hidden = true;
        status.textContent = e.code === "permission-denied"
          ? "לכתובת " + (a.currentUser?.email || "") + " אין הרשאה לקרוא את התוצאות."
          : "הטעינה נכשלה. בדקו את החיבור ונסו שוב.";
      }
    }
    signIn.onclick = () => auth.signInWithPopup(a, provider).catch((e) => { console.error(e); status.textContent = "ההתחברות לא הושלמה."; });
    signOut.onclick = () => auth.signOut(a);
    refresh.onclick = load;
    signIn.disabled = false;
    auth.onAuthStateChanged(a, (user) => {
      signIn.hidden = !!user;
      signOut.hidden = refresh.hidden = !user;
      if (user) return load();
      all = [];
      results.hidden = true;
      questions.replaceChildren();
      comments.replaceChildren();
      notes.replaceChildren();
      words.textContent = "";
      status.textContent = "התוצאות מוצגות לצוות בלבד.";
    });
  }
  start().catch((e) => { console.error(e); status.textContent = "הטעינה נכשלה. בדקו את החיבור ורעננו את הדף."; });
})();
