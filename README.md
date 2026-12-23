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

## Credits and notes for the interactive cut (`cut.html`)

These notes used to sit under the panorama in the page ("מה מתועד בחתך?"). They are kept here.

החתך הוא רצף של שרטוטים: כל מקום משורטט בנפרד, ובין שני מקומות סמוכים יש מרווח רחוב קבוע. המרווח סכמטי ואינו המרחק האמיתי. המרחק האמיתי בין המגדל הלבן לשוק, למשל, כ-830 מ׳. כל השרטוטים בקנה מידה אחד, ועומקי השכבות בבקע לפי החתך הגאולוגי בתיק התיעוד, עמ׳ 105. רק הממצאים הארכאולוגיים המרחפים הם תצלומים, מתוך תיק התיעוד של רמלה, עמ׳ 18, 23–24 ו־72.

מיקום המגדל הלבן, בריכת הקשתות, השוק והמסגד הגדול לפי קואורדינטות. הצריח, בית האבן, השער והתחנה העות׳מאנית משוערים. מאגרי חצר המסגד הלבן, עומקם וגודלם הם הערכה: רק המאגר הדרומי חתוך, והאחרים מקווקווים. הבינוי העתידי בוורוד הוא המחשה לפי תוכנית "העיר סביב המטרו", ללא מידות מתוכננות. רכבת ישראל והמטרו (במנהרה) נוסעים לאורך החתך, ואינם משורטטים בו. עומק המסילה, כ-37.5 מ׳, לפי חתך 1-1 של תת״ל 101/א בתחנת רמלה מרכז. העומק בין התחנות לא ידוע, ולכן המנהרה מוצגת בעומק זהה לכל אורכה.

מקורות השרטוטים: שער השוק, בית האבן, הצריח, השער והמסגד הגדול על פי צילומי יוצרת הפרויקט, 27.11.2026. תחנת הרכבת העות׳מאנית על פי תצלום מאוסף ׳ישראל נגלית לעין׳, יד בן צבי. המגדל הלבן על פי תצלום משנת 1916 (תיק התיעוד, עמ׳ 47). בריכת הקשתות שורטטה מחדש על פי Toueg et al. 2025, ‘Atiqot 119, רשות העתיקות.

- [תכנית המסגד והמאגרים](https://deadseaquake.info/pdfs/temp/ByzIsTrans.pdf#page=181)
- [דוח חפירת בריכת הקשתות](https://hadashot.iaa.org.il/Report_Detail_Eng.aspx?id=1575)

### שבעת המקומות שנוספו ב-22.12.2026
כולם משורטטים מצילומי יוצרת הפרויקט מ-27.11.2026. המידות משוערות מהתמונות ולא נמדדו.

| מקום | צילום מקור | קובץ סקריפט |
|---|---|---|
| מוזיאון רמלה (בניין העירייה המנדטורי), חזית | PXL_20261127_074426902 (מיקום: 31.9263, 34.8756, ויקישיתוף) | `tools/section/museum.py` |
| בניין מנדט ברחוב הרצל | PXL_20261127_071355865 | `herzl.py` |
| מנזר סן ז׳וזף (Saint Joseph de l'Apparition), רחוב הרצל | PXL_20261127_071553589 | `joseph.py` |
| בניין עות׳מאני עם כיפה בעיר העתיקה (לא זוהה בשמו) | PXL_20261127_073451803, 073633707 | `domed.py` |
| בית אבן עם קשת מחודדת | PXL_20261127_075746876 | `archhouse.py` |
| בתי אבן ישנים ליד בניין חדש | PXL_20261127_075956107 | `newold.py` |
| אולם תעשייה הרוס (חתך לרוחב האולם) | PXL_20261127_082255703 | `hall.py` |

סדר המקומות ברצף נקבע לפי מיקומי הצילום במפה של Google Photos (22.12.2026, בערב). מיקום המוזיאון מבוסס על קואורדינטות. מיקום ששת האחרים נגזר ממפת הצילומים ולא ממדידה. חזית המוזיאון משורטטת בלי חשמלית הקו החום, כי הקו החום עוד לא נכנס לחתך. עומק המטרו לא השתנה.

### The photo section (branch `cut-photo-facades-v2`, experiment)
Everything above the ground line is now photographs: Moria's rectified frontal photos of 27.11.2026 (18 places, from her package `photo-section/`, placed where `placement.json` says, one scale: 80 px per metre in the files, 40 SVG units per metre in the strip). The ground line and everything below it come from the package's SVG unchanged; because the places now follow the map order (with the church, the clock-tower church and the Karaite centre added), the excavations and the metro shift along the street compared with the drawn strip. People walk along the facades as on the main cut (`walker()` in `cover/lab.js`, about 48, many at the market). The stretches with no photo are filled with Moria's street photos cut out of the sky (`tools/section/street_cutouts.py`: the park behind its fence with the big tree, palms and cypresses, a conifer, a date palm, a teal street lamp and the mural of the pool of arches on a garden wall), each used once, and with generated pieces (`tools/section/fillers.py`). Behind the whole street is a faint distant skyline (generated in `photo_section.py`). The White Mosque courtyard and the pool of arches are filled by `tools/section/fillers.py` with plain frontal walls and rounded trees whose surfaces are cut from her museum photo. The planned district around the station is the pink drawing from `tools/section/future.py`, behind the station photo.

Build: `python3 tools/section/fillers.py <photo-section>`, `python3 tools/section/photo_section.py <photo-section>`, `python3 tools/section/embed.py`, then update `?v=` in `cut.html`. The package itself (about 35 MB) is not committed; its `check_*.jpg` files are not for the site.

Credits: the street cut-outs are from the project creator's photos of 27.11.2026 (PXL_20261127_074256225, _075452415, _080121612, _085006423). The photos of the museum, the market, the minaret, the Ottoman house, the Great Mosque, the gate, the Herzl building, St Joseph, the domed building, the stone houses, the arched house, the industrial hall and the railway station are by the project creator, 27.11.2026. Five pictures come from the earlier app collage and have no known source or licence: the White Tower, the Nicodemus church, the clock-tower church, the Karaite centre and the Ottoman station (a historical photograph). The market photo is a view along the hall, not a facade.

### Ramla Central station in the cut
`tools/section/future.py` draws the station under the planned district, in longitudinal section: roof about 15.5 m, concourse about 23.5 m, intermediate floor about 30.5 m, rails 37.5 m, base about 40.5 m, diaphragm walls to about 48 m (levels from section 1-1 of תת״ל 101/א). The station length (120 m), its place along the street and the escalator slope are schematic.

### הרחוב הרציף (ענף `section-from-street-photos`, פיילוט)
קטע אחד של החתך הוא רחוב אמיתי רציף: שדרות הרצל, הצד הצפוני, מבית 77 עד מנזר סן ז׳וזף (83), במבט לצפון. המיקום והרוחב של כל בית לפי מפת המבנים של OpenStreetMap (© OpenStreetMap contributors, ODbL). הגבהים משוערים מהצילום ולא נמדדו. שאר החתך עדיין רצף סכמטי של מקומות, והמרווחים ביניהם מלאים (ראו למטה).

| חלק | סוג | מקור |
|---|---|---|
| הרצל 77 | צילום | PXL_20261127_071331700. התריסים שמאחורי רכב חונה הושלמו מאותם תריסים |
| הרצל 79 והחנויות לידו | צילום | PXL_20261127_071347185 ו-071355865, מחוברים. הקצה הימני הושלם |
| הבית במטר 125 עד 141 | **שחזור** | אין צילום. הרוחב מהמפה, האבן והפתחים מהבתים השכנים. המראה והגובה משוערים |
| המעבר שליד הרצל 79, ופתח רחוב סן ז׳וזף | **שחזור** | במפה יש שם פתחים אמיתיים. מה שרואים דרכם צולם ברחובות אחרים בעיר העתיקה (075526759, 075452415) |
| שער מנזר סן ז׳וזף | צילום | PXL_20261127_071553589. מיקום השער לאורך הגדר משוער |
| גדר המנזר משני צדי השער | **שחזור** | המשך של קצות הגדר שבצילום |

הכלים: `tools/streets/herzl_north.py` ואחריו `tools/streets/embed_herzl.py`. לא נעשה שימוש בתמונות Google Street View. הוסרו מהחתך המילויים המיוצרים וחמש תמונות שהרישיון שלהן לא ידוע (המגדל הלבן, כנסיית ניקודמוס, הכנסייה עם מגדל השעון, המרכז הקראי ותחנת הרכבת העות׳מאנית). השרטוט שמתחתם נשאר.

**מילוי המרווחים בשאר החתך** (`tools/streets/pieces.py`): קודם חזיתות מצילומי יוצרת הפרויקט מ-27.11.2026, מיושרות: שלמה המלך 5 (074408959), השומר 20 (084430570), בניין בהרצל (074612035), בתים נמוכים (075627427), בית עם חלונות מקושתים (075644773), בית דו-קומתי עם גדר (075730066), קיר כנסייה (081634619), בית אבן קטן (083909810) ובניין אבן (091437376). החזיתות אמיתיות, אבל **המיקום שלהן ברצף סכמטי** והגבהים משוערים. מה שנשאר הוא **שחזור**: קיר אבן שהמרקם שלו מצילום 074408959, ועצים מצילום הפארק. באזור המגדל הלבן, המרכז הקראי והתחנה העות׳מאנית יש רק קיר ועצים, כי למבנים עצמם אין עדיין תמונה ברישיון ידוע.
