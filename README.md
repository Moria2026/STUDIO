# המטרו ברמלה: אתר פרויקט

זה אתר לפרויקט לימודי על המטרו ברמלה. הוא בנוי מקבצי HTML, CSS ו-JavaScript פשוטים, בלי שלב בנייה.

## איך לערוך
- **טקסט:** פותחים את קובץ ה-`.html` המתאים ומחליפים את הטקסטים שמסומנים "להחלפה".
- **תמונות:** מעלים קובץ לתיקייה `images/`, ומחליפים את המקום השמור (`<div class="placeholder-img">…</div>`) בשורה:
  `<img src="images/שם-הקובץ.jpg" alt="תיאור התמונה">`
- **המפה:** התחנות והקו נמצאים בקובץ `data/metro.geojson`. אפשר לייצר אותו מ-QGIS או מ-[geojson.io](https://geojson.io).

## מצגת (המטרו, התמקמות, היסטוריה)
שלושת הטאבים מציגים שקופיות מתוך `docs/research-slides.pdf`, כפי שהן במקור. מעבר: גלגלת עכבר, חיצים (שמאלה = הבא), Space, Home/End או החלקה במגע.
כדי לבנות מחדש את התמונות: `pip install pymupdf pillow && python3 tools/build_slides.py`. הסקריפט מסיר רק את תיבות הטורקיז של הערות העריכה, ומדלג על שקופיות שסומנו ב-X. חלוקת העמודים לטאבים נמצאת בראש הסקריפט.
ה-PDF מכיל רק עותקים ברזולוציה נמוכה של התמונות. כדי לבנות שקופיות חדות מקבצי המקור: `python3 tools/build_slides.py --originals <תיקיית-המקורות>` (צריך גם `numpy opencv-python-headless`). קבצי המקור נשארים אצלך מקומית ולא נכנסים לריפו. `tools/source-map.json` אומר איזה קובץ מקור שייך לאיזו תמונה ב-PDF ובאיזה חיתוך, והסקריפט חותך אותה מחדש מהמקור באותה מסגרת ובאותו תוכן.
התוכן הקודם של דף ההיסטוריה נשמר ב-`history-legacy.html`.

## הקבצים
| קובץ | תוכן |
|---|---|
| `index.html` | דף הבית |
| `about.html` | רקע |
| `participate.html` + `js/planner.js` + `css/planner.css` | כלי תכנון (מפת תוואים ותחנות עם עריכה וייצוא חלופה ל-QGIS) ושיתוף ציבור (בבנייה) |
| `data/planning/*.geojson` | תוואים ותחנות מ-QGIS. נוצרים עם `tools/convert_shp.py` |
| `cut.html` + `cover/lab.js` + `cover/lab.css` | החתך האינטראקטיבי ("האדמה נפערת") |
| `cover/section.js` | רצף שרטוטי החתך, נוצר מ-`tools/section/`. לא עורכים ידנית |
| `tools/section/` | סקריפטי Python שמשרטטים את הרצף: `APP=1 python3 strip.py && python3 embed.py` |
| `css/style.css` | עיצוב משותף |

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


## Credits and notes for the interactive cut (`cut.html`)

These notes used to sit under the panorama in the page ("מה מתועד בחתך?"). They are kept here.

החתך הוא רצף של שרטוטים: כל מקום משורטט בנפרד, ובין שני מקומות סמוכים יש מרווח רחוב קבוע. המרווח סכמטי ואינו המרחק האמיתי. המרחק האמיתי בין המגדל הלבן לשוק, למשל, כ-830 מ׳. כל השרטוטים בקנה מידה אחד, ועומקי השכבות בבקע לפי החתך הגאולוגי בתיק התיעוד, עמ׳ 105. רק הממצאים הארכאולוגיים המרחפים הם תצלומים, מתוך תיק התיעוד של רמלה, עמ׳ 18, 23–24 ו־72.

מיקום המגדל הלבן, בריכת הקשתות, השוק והמסגד הגדול לפי קואורדינטות. הצריח, בית האבן, השער והתחנה העות׳מאנית משוערים. מאגרי חצר המסגד הלבן, עומקם וגודלם הם הערכה: רק המאגר הדרומי חתוך, והאחרים מקווקווים. הבינוי העתידי בוורוד הוא המחשה לפי תוכנית "העיר סביב המטרו", ללא מידות מתוכננות. רכבת ישראל והמטרו (במנהרה) נוסעים לאורך החתך, ואינם משורטטים בו. עומק המסילה, כ-37.5 מ׳, לפי חתך 1-1 של תת״ל 101/א בתחנת רמלה מרכז. העומק בין התחנות לא ידוע, ולכן המנהרה מוצגת בעומק זהה לכל אורכה.

מקורות השרטוטים: שער השוק, בית האבן, הצריח, השער והמסגד הגדול על פי צילומי יוצרת הפרויקט, 27.11.2026. תחנת הרכבת העות׳מאנית על פי תצלום מאוסף ׳ישראל נגלית לעין׳, יד בן צבי. המגדל הלבן על פי תצלום משנת 1916 (תיק התיעוד, עמ׳ 47). בריכת הקשתות שורטטה מחדש על פי Toueg et al. 2025, ‘Atiqot 119, רשות העתיקות.

- [תכנית המסגד והמאגרים](https://deadseaquake.info/pdfs/temp/ByzIsTrans.pdf#page=181)
- [דוח חפירת בריכת הקשתות](https://hadashot.iaa.org.il/Report_Detail_Eng.aspx?id=1575)

### Ramla Central station in the cut
`tools/section/future.py` draws the station under the planned district, in longitudinal section: roof about 15.5 m, concourse about 23.5 m, intermediate floor about 30.5 m, rails 37.5 m, base about 40.5 m, diaphragm walls to about 48 m (levels from section 1-1 of תת״ל 101/א). The station length (120 m), its place along the street and the escalator slope are schematic.
