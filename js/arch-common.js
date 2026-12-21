// משותף לטאב "ממצאים" ולכלי התכנון: קבוצות תקופות, צבעים ועזרי טקסט

// קבוצות תקופות לפי סדר כרונולוגי; צבע הנקודה נקבע לפי התקופה הקדומה ביותר בממצא
const GROUPS = [
  { name: "פרהיסטוריה עד הלניסטית", color: "#543B2B", periods: ["פרהיסטורית", "ברונזה וברזל", "הלניסטית"] },
  { name: "רומית וביזנטית", color: "#B67B5B", periods: ["רומית", "ביזנטית"] },
  { name: "אסלאמית קדומה", color: "#D4A63A", periods: ["אומיית", "עבאסית", "אסלאמית קדומה", "פאטמית"] },
  { name: "צלבנית וממלוכית", color: "#5E7C8A", periods: ["צלבנית / איובית", "ממלוכית"] },
  { name: "עות׳מאנית ומנדטורית", color: "#7C8B4F", periods: ["עות׳מאנית", "מנדטורית"] },
  { name: "ללא תקופה מזוהה", color: "#8C8B87", periods: [] },
];
const ORDER = GROUPS.flatMap((g) => g.periods);
function groupOf(p) {
  const first = [...p.periods].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b))[0];
  return GROUPS.find((g) => g.periods.includes(first)) || GROUPS[GROUPS.length - 1];
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = (u) => (/^https?:\/\//.test(u) ? u : "");
