# המטרו ברמלה: אתר פרויקט

זה אתר לפרויקט לימודי על המטרו ברמלה. הוא בנוי מקבצי HTML, CSS ו-JavaScript פשוטים, בלי שלב בנייה.

## איך לערוך
- **טקסט:** פותחים את קובץ ה-`.html` המתאים ומחליפים את הטקסטים שמסומנים "להחלפה".
- **תמונות:** מעלים קובץ לתיקייה `images/`, ומחליפים את המקום השמור (`<div class="placeholder-img">…</div>`) בשורה:
  `<img src="images/שם-הקובץ.jpg" alt="תיאור התמונה">`
- **המפה:** התחנות והקו נמצאים בקובץ `data/metro.geojson`. אפשר לייצר אותו מ-QGIS או מ-[geojson.io](https://geojson.io).

## מצגת (המטרו, התמקמות, היסטוריה)
שלושת הטאבים מציגים שקופיות מתוך `docs/research-slides.pdf`, כפי שהן במקור. מעבר: גלגלת עכבר, חיצים (שמאלה = הבא), Space, Home/End או החלקה במגע. צעד נוסף קדימה בשקופית האחרונה עובר לטאב הבא בתפריט.
כדי לבנות מחדש את התמונות: `pip install pymupdf pillow && python3 tools/build_slides.py`. הסקריפט מסיר רק את תיבות הטורקיז של הערות העריכה, ומדלג על שקופיות שסומנו ב-X. חלוקת העמודים לטאבים נמצאת בראש הסקריפט.
ה-PDF מכיל רק עותקים ברזולוציה נמוכה של התמונות. כדי לבנות שקופיות חדות מקבצי המקור: `python3 tools/build_slides.py --originals <תיקיית-המקורות>` (צריך גם `numpy opencv-python-headless`). קבצי המקור נשארים אצלך מקומית ולא נכנסים לריפו. `tools/source-map.json` אומר איזה קובץ מקור שייך לאיזו תמונה ב-PDF ובאיזה חיתוך, והסקריפט חותך אותה מחדש מהמקור באותה מסגרת ובאותו תוכן.
התוכן הקודם של דף ההיסטוריה נשמר ב-`history-legacy.html`.

## הקבצים
| קובץ | תוכן |
|---|---|
| `index.html` | דף הבית |
| `about.html` | רקע |
| `participate.html` + `js/planner.js` + `js/measure.js` + `css/planner.css` | כלי תכנון (מפת תוואים ותחנות עם עריכה, שרטוט חופשי בעיפרון, סרגל מדידה בקו ישר ובהליכה, שכבת ממצאים ארכיאולוגיים, שכבות אוכלוסייה מהלמ"ס (`js/census.js`, `tools/fetch_cbs.py`), שכבת שכונות (`js/neighborhoods.js`, `tools/convert_neighborhoods.py`), שכבת מבנים מונומנטליים עם תמונה והסבר (`js/monuments.js`, `tools/convert_monuments.py`, טקסטים ב-`data/planning/ramla-monuments-info.json`, תמונות ב-`images/monuments/`), שכבת מתחמי התחדשות עירונית (`js/renewal.js`, `tools/convert_renewal.py`) וייצוא חלופה ל-QGIS) ושיתוף ציבור (בבנייה) |
| `data/planning/*.geojson` | תוואים ותחנות מ-QGIS. נוצרים עם `tools/convert_shp.py` |
| `css/style.css` | עיצוב משותף |
| `docs/journal/` | מסמך תיעוד תהליך הבנייה (כללי העדכון ב-`CLAUDE.md`) |

## צפייה מקומית
```bash
python3 -m http.server 8000
```
ואז פותחים בדפדפן את http://localhost:8000.

## תצוגה מקדימה לכל ענף
| ענף | כתובת | מה זה |
|---|---|---|
| `main` | https://moria2026.github.io/STUDIO/ | האתר הסופי |
| כל ענף אחר | https://moria2026.github.io/STUDIO/preview/<שם-הענף>/ | תצוגה מקדימה של הענף (מסומנת בתווית אדומה) |

**איך עובדים:**
1. עושים את השינויים בענף נפרד ודוחפים אותו.
2. אחרי דקה-שתיים נכנסים ב-GitHub ל-**Deployments** (בצד ימין של דף הריפו), בוחרים `preview/<שם-הענף>` ולוחצים **View deployment**. הכפתור מופיע גם בתוך Pull Request.
3. כשהכל טוב, ממזגים את הענף ל-`main` (דרך Pull Request), והשינוי עולה לאתר הסופי.

ענף שנמחק, התצוגה המקדימה שלו יורדת בפרסום הבא.

הפרסום נעשה אוטומטית ע"י `.github/workflows/pages.yml`.
