// שמירת שאלוני "זהות בעיני התושבים" ב-Firestore (פרויקט metro-ramle, אוסף surveyResponses).
// כל מבקר יכול להוסיף שאלון; קריאה רק לצוות (research.html). ההרשאות נקבעות ב-Rules במסוף Firebase,
// ראו docs/firestore-survey-rules.md. ההגדרות לחיבור נלקחות מ-js/shared-marks.js.
window.SurveyStore = (() => {
  "use strict";
  const { apiKey, projectId } = window.SharedMarks.config;
  const URL_BASE = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/surveyResponses`;
  const BROWSER_KEY = "ramla-survey-browser", SENT_KEY = "ramla-survey-sent";
  let memoryId = "";
  const sentNow = new Set(); // גיבוי כשאין גישה לאחסון

  const hex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");

  // מזהה אקראי של הדפדפן. לא נשמר במאגר, רק נכנס לגיבוב שמזהה שליחה כפולה
  function browserId() {
    try { memoryId = localStorage.getItem(BROWSER_KEY) || memoryId; } catch { /* אין גישה לאחסון */ }
    if (!memoryId) memoryId = hex(crypto.getRandomValues(new Uint8Array(16)));
    try { localStorage.setItem(BROWSER_KEY, memoryId); } catch { /* אין גישה לאחסון */ }
    return memoryId;
  }
  function sent() {
    try { return JSON.parse(localStorage.getItem(SENT_KEY)) || []; } catch { return []; }
  }
  function markSent(id) {
    sentNow.add(id);
    try { localStorage.setItem(SENT_KEY, JSON.stringify([...sent(), id])); } catch { /* אין גישה לאחסון */ }
  }

  // שתי שליחות נחשבות זהות כשכל התשובות זהות. סדר הסימון לא משנה, ומיקום במפה מעוגל ל-5%
  function fingerprint(a) {
    const places = a.places.map((p) => JSON.stringify([p.kind, p.note, Math.round(p.x * 20), Math.round(p.y * 20)])).sort();
    return JSON.stringify([a.age, a.years, [...a.ties].sort(), a.home, [...a.cues].sort(), a.change, a.comment, places]);
  }

  // המרה למבנה הערכים של Firestore REST
  function encode(v) {
    if (v instanceof Date) return { timestampValue: v.toISOString() };
    if (Array.isArray(v)) return { arrayValue: { values: v.map(encode) } };
    if (typeof v === "string") return { stringValue: v };
    if (Number.isInteger(v)) return { integerValue: String(v) };
    if (typeof v === "number") return { doubleValue: v };
    return { mapValue: { fields: encodeFields(v) } };
  }
  const encodeFields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, encode(v)]));

  async function save(answers) {
    const text = new TextEncoder().encode(browserId() + fingerprint(answers));
    const id = hex(await crypto.subtle.digest("SHA-256", text));
    if (sentNow.has(id) || sent().includes(id)) return;
    const r = await fetch(`${URL_BASE}?documentId=${id}&key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fields: encodeFields({ v: 1, createdAt: new Date(), ...answers }) }),
      signal: AbortSignal.timeout(15000),
    });
    // 409: המסמך כבר קיים, כלומר אותן תשובות כבר נשמרו
    if (!r.ok && r.status !== 409) throw new Error("survey save failed: " + r.status);
    markSent(id);
  }
  return { save };
})();
