// נקודות רלוונטיות משותפות: נשמרות ב-Firestore (פרויקט metro-ramle, מסמך shared/relevantFinds).
// כל מבקר קורא את הרשימה. עריכה: participate.html?edit והתחברות עם Google. מי רשאי לכתוב נקבע
// בכללי האבטחה (Rules) ב-Firebase ולא כאן. הערכים ב-CONFIG אינם סודיים.
window.SharedMarks = (() => {
  "use strict";
  const CONFIG = {
    apiKey: "AIzaSyBCoPFxT9AJX5pJVUe4QoI0GQfNscifx4g",
    authDomain: "metro-ramle.firebaseapp.com",
    projectId: "metro-ramle",
    appId: "1:100529522810:web:db7030e679a0fa63fa13c3",
  };
  const SDK = "https://www.gstatic.com/firebasejs/12.8.0/";
  const DOC = `https://firestore.googleapis.com/v1/projects/${CONFIG.projectId}/databases/(default)/documents/shared/relevantFinds?key=${CONFIG.apiKey}`;
  const editUrl = new URLSearchParams(location.search).has("edit");
  // מי שהתחברה פעם אחת דרך ?edit יכולה לסמן גם בכתובת הרגילה באותו דפדפן, עד ההתנתקות
  const EDITOR_KEY = "ramla-marks-editor";
  let remembered = false;
  try { remembered = localStorage.getItem(EDITOR_KEY) === "1"; } catch { /* אין גישה לאחסון */ }
  function remember(on) {
    try { on ? localStorage.setItem(EDITOR_KEY, "1") : localStorage.removeItem(EDITOR_KEY); } catch { /* אין גישה לאחסון */ }
  }

  // קריאה למבקרים, בלי לטעון את ספריית Firebase. אם השרת לא זמין: העותק שבאתר
  async function load() {
    try {
      const r = await fetch(DOC, { cache: "no-store" });
      if (r.status === 404) return []; // עוד לא נשמר כלום
      if (!r.ok) throw new Error(r.status);
      const values = (await r.json()).fields?.ids?.arrayValue?.values || [];
      return values.map((v) => v.stringValue).filter(Boolean);
    } catch {
      return fetch("data/relevant-finds.json").then((r) => r.json()).then((d) => d.ids || []).catch(() => []);
    }
  }

  // עריכה: onUser(user|null) בכל שינוי התחברות, onIds(ids) בכל שינוי ברשימה, גם ממחשב אחר
  async function edit({ onUser, onIds, onError }) {
    const [{ initializeApp }, auth, fs] = await Promise.all(["app", "auth", "firestore"].map((m) => import(`${SDK}firebase-${m}.js`)));
    const app = initializeApp(CONFIG);
    const a = auth.getAuth(app);
    a.languageCode = "he";
    const ref = fs.doc(fs.getFirestore(app), "shared", "relevantFinds");
    auth.onAuthStateChanged(a, (user) => { remember(!!user); onUser(user); });
    fs.onSnapshot(ref, (s) => onIds((s.data()?.ids || []).map(String)), onError);
    const provider = new auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    return {
      signIn: () => auth.signInWithPopup(a, provider),
      signOut: () => auth.signOut(a),
      // הוספה והסרה של נקודות בודדות, כדי ששתי עורכות במקביל לא ידרסו זו את זו
      add: (ids) => fs.setDoc(ref, { ids: fs.arrayUnion(...ids) }, { merge: true }),
      remove: (ids) => fs.setDoc(ref, { ids: fs.arrayRemove(...ids) }, { merge: true }),
    };
  }
  return { config: CONFIG, editUrl, editMode: editUrl || remembered, load, edit };
})();
