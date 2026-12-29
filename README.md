# המטרו ברמלה: אתר פרויקט

זה אתר לפרויקט לימודי על המטרו ברמלה. הוא בנוי מקבצי HTML, CSS ו-JavaScript פשוטים, בלי שלב בנייה.

## איך לערוך
- **טקסט:** פותחים את קובץ ה-`.html` המתאים ומחליפים את הטקסטים שמסומנים "להחלפה".
- **תמונות:** מעלים קובץ לתיקייה `images/`, ומחליפים את המקום השמור (`<div class="placeholder-img">…</div>`) בשורה:
  `<img src="images/שם-הקובץ.jpg" alt="תיאור התמונה">`
- **המפה:** התחנות והקו נמצאים בקובץ `data/metro.geojson`. אפשר לייצר אותו מ-QGIS או מ-[geojson.io](https://geojson.io).

## מצגת (המטרו, התמקמות, היסטוריה)
שלושת הטאבים מציגים שקופיות מתוך `docs/research-slides.pdf`, כפי שהן במקור. מעבר: גלגלת עכבר, חיצים (שמאלה = הבא), Space, Home/End או החלקה במגע. צעד נוסף קדימה בשקופית האחרונה עובר לטאב הבא בתפריט.
התמונות נבנות מייצוא PDF באיכות מלאה (300 ppi, עם שקיפות) של קובץ ה-InDesign שהוכן לאפליקציה: `pip install pymupdf pillow numpy && python3 tools/build_slides.py --pdf <הייצוא> --alt <טקסטים.json>`. הייצוא נשאר אצלך מקומית, וב-`docs/` נמצא עותק מוקטן שלו. לפני הייצוא מוודאים שכל הלינקים ב-InDesign מחוברים, אחרת נכנסות תמונות באיכות נמוכה.
הסקריפט מדלג על שקופיות שסומנו ב-X, וחלוקת העמודים לטאבים נמצאת בראש שלו. השקפים הנוכחיים נבנו מייצוא של 26.12.2026 שהתמונות בו היו מוקטנות וחלק מהמפות חסרו, ולכן הוחלפו והושלמו לפני הבנייה מקובצי המקור שבתיקיית הלינקים. העותק ב-`docs/` הוא לצפייה בלבד (תמונות של השקפים, בלי טקסט), ולא מתאים לבנייה מחדש. `--originals` ו-`tools/source-map.json` מתאימים רק ל-PDF הישן, מלפני הייצוא באיכות מלאה.
התוכן הקודם של דף ההיסטוריה נשמר ב-`history-legacy.html`.

## נקודות רלוונטיות (סימון משותף)
ב"ניתוח סוגי ממצאים" שבדף ההשתתפות מופיעות נקודות שסומנו כרלוונטיות. הרשימה נשמרת ב-Firestore (פרויקט Firebase בשם `metro-ramle`, מסלול חינמי) וכל מבקר רואה אותה. לסימון לוחצים שם על "כניסה לעריכה" ומתחברים עם Google. ההתחברות נשמרת באותו דפדפן עד ההתנתקות. הכתובת `participate.html?edit` פותחת את השכבה הזאת מיד. מי שרשאי לסמן מוגדר ב-Rules שבמסוף Firebase, ולא בקוד. `data/relevant-finds.json` הוא עותק גיבוי שמוצג רק אם Firestore לא זמין. הקוד: `js/shared-marks.js` ו-`js/planner.js`.

## הקבצים
| קובץ | תוכן |
|---|---|
| `index.html` | דף הבית |
| `about.html` | רקע |
| `participate.html` + `js/planner.js` + `js/measure.js` + `css/planner.css` | כלי תכנון (מפת תוואים ותחנות עם עריכה, שרטוט חופשי בעיפרון, סרגל מדידה בקו ישר ובהליכה, שכבת ממצאים ארכיאולוגיים, שכבות אוכלוסייה מהלמ"ס, שאפשר להציג כמה מהן יחד עם צבע, שקיפות וסדר לכל שכבה (`js/census.js`, `tools/fetch_cbs.py`), שכבת שכונות (`js/neighborhoods.js`, `tools/convert_neighborhoods.py`), שכבת מבנים מונומנטליים עם תמונה והסבר (`js/monuments.js`, `tools/convert_monuments.py`, טקסטים ב-`data/planning/ramla-monuments-info.json`, תמונות ב-`images/monuments/`), שכבת מתחמי התחדשות עירונית (`js/renewal.js`, `tools/convert_renewal.py`) וייצוא חלופה ל-QGIS) ושיתוף ציבור (בבנייה) |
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

### חזיתות רחוב שלמות (ענף `interactive-section-editing`), המצב הנוכחי
מעל הקרקע מוצגות תשע חזיתות רחוב שלמות, במקום הצילומים הבודדים שמתוארים בהמשך. בצד צפוני הקצה השמאלי הוא מערב, ובצד דרומי הוא מזרח, ולכן שני צדי הרחובות מתחברים ללולאה אחת בלי להפוך אף תמונה. הדף נפתח בהגנה, ליד בריכת הקשתות, ומשם שמאלה: דני מס, הרצל, יצחק שדה, תחנת הרכבת, ובחזרה בצד השני.

| משמאל לימין | קובץ ב-`cover/fronts/` | פיקסלים למטר (הערכה) |
|---|---|---|
| ההגנה, צד צפוני | `hagana-north.webp` | 6.8 |
| הרצל, ליד מצודת טיגארט (מהשומר עד קופת החולים) | `herzl-tegart.webp` | 8.2 |
| הרצל, צד צפוני | `herzl-north.webp` | 14.5 |
| יצחק שדה, צד צפון-מערבי | `sadeh-north-west.webp` | 11 |
| תחנת הרכבת | `station.webp` | 55 |
| יצחק שדה, צד דרום-מזרחי | `sadeh-south-east.webp` | 13.5 |
| הרצל, צד דרומי (הכניסה לשוק) | `herzl-south.webp` | 12.5 |
| דני מס, המגדל הלבן | `dani-mas.webp` | 7 |
| ההגנה, צד דרומי (בריכת הקשתות) | `hagana-south.webp` | 6.4 |

**מקור התמונות:** נמסרו על ידי יוצרת הפרויקט. בתחתית החתך מופיע הקרדיט "חזיתות הרחוב: תמונות © Google".

**מה לא מדויק:** קנה המידה של כל חזית נקבע לפי קומות, דלתות והמגדל הלבן (30 מ׳), ולא נמדד. המרווח בין החזיתות (3 מ׳) סכמטי. לדני מס יש רק צד אחד.

**עצים שהושלמו:** בחמש חזיתות היו עצים שהצמרת שלהם נחתכה בצילום. החלק החסר הושלם בעלווה שהועתקה מאותו עץ, ולכן הוא שחזור ולא צילום: העצים הגדולים בדני מס, העץ הגדול ושיח אחד ביצחק שדה דרום-מזרח, שני עצים בהרצל צפון, עץ אחד בהרצל דרום וקבוצת העצים בהגנה דרום. התמונות המקוריות שמורות ב-`tools/streets/originals/fronts-*.webp`, והרשימה נמצאת ב-`tools/streets/complete_trees.py`.

**מתחת לקרקע** מוצגים ממצאי המים (בהמשך) ותחנת המטרו המתוכננת. ממצאים ישנים שהיו רק שרטוט (הרצל 79, המנזר, המוזיאון, השוק, המסגד הגדול, הצריח, בתי האבן, אולם התעשייה והממצאים מ-2002 ליד הבריכה) הוסרו. הם נשארו ב-commit `1c96d3b`.

**ממצאי המים (השכבה הכחולה בטאב "השתתפות"):** מתוך 40 נקודות המים בשכבה "ניתוח סוגי ממצאים" שבטאב "השתתפות", מוצגות עשר: אלה שהנקודה או שטח החפירה שלהן עד כ-50 מ׳ מהרחוב, או בתוך המתחם שנראה בחזית. המיקום מחושב מהקואורדינטות ב-`data/archaeology-types.geojson`, לפי נקודות שמזוהות גם בתמונה וגם במפת OpenStreetMap (`ANCHORS` בסקריפט).

| נקודה | חזית | תמונה |
|---|---|---|
| 1575 בריכת הקשתות | ההגנה דרום | צילום יוצרת הפרויקט |
| 25741 בור ליד הבריכה, כ-14 מ׳ מזרחית למרכזה (הריבועים המזרחיים של החפירה) | ההגנה דרום | הבור, איור 7 בדוח |
| 26032 מאגר דני מס. נמצא מצפון לרחוב | דני מס | המאגר, איור 4 |
| wm-east, wm-south, wm-west מאגרי המסגד הלבן, בתוך המתחם שמדרום לרחוב | דני מס | אותה תמונה מוויקישיתוף בשלושתם. לא ידוע איזה מאגר צולם |
| 25765 יצחק שדה 15 | יצחק שדה צפון-מערב | קשת מאותה חפירה, איור 3. הבור לא צולם |
| 25732 גולומב, 25064 דוד מרכוס, 1810 שני בורות בהרצל | הרצל, ליד מצודת טיגארט | הבורות והבריכה, איורים 8, 8, 10 ו-11 |

- הרצל, ליד מצודת טיגארט: המיקום נמדד במטרים לאורך הרחוב מצומת ההגנה (גולומב 145, דוד מרכוס 260, הבורות של 1810 ב-281), וכויל לפי פינות השומר, גולומב ודוד מרכוס. לשני הבורות של 1810 יש נקודה אחת במפה, ולכן הם מוצגים זה ליד זה סביבה (277 ו-293).
- **מיזוג באדמה** (`tools/streets/blend_underground.py`, נקרא מתוך `embed_fronts.py`): ממצאים סמוכים מאוחדים לתמונה אחת (`cover/underground/group-*.webp`) עם שוליים רכים ואבנים סביבם, שנגזרו מצילום האבן בבריכת הקשתות. האבנים הן המחשה ולא מבנה מתועד. בלי נקודות, מסגרות או מתאר; בור קטן שתמונתו מוגדלת מסומן בכיתוב "מוגדל".
- **יישור התמונות** (`tools/streets/align_underground.py`): במאגרי המסגד הלבן הצילום יושר, וקשת אחת ממנו שוכפלה לרוחב (4 או 6 קשתות). זו הדמיה, ומספר הקשתות האמיתי לא ידוע. בדני מס הקיר הארוך יושר לחזית, והקצה הרחוק שלו הושלם בשיקוף. הבורות הקטנים צולמו מלמעלה, ולכן אי אפשר להפוך אותם לחזית.
- רוב הנקודות הן מרכז שטח החפירה ולא מקום הבור, ולכן ייתכנו סטיות של עד עשרות מטרים. הבריכה והמאגרים מצוירים ברוחב ובעומק לפי הנתונים, באותו קנה מידה לרוחב ולגובה. ראש כל ממצא מצויר 0.4 מ׳ מתחת לרחוב (הנחה). בור קטן מוצג בתמונה מוגדלת מתחת למקומו: גודל התמונה ועומקה אינם של הבור. מידה לא ידועה מחושבת כ-2 מ׳.
- לפי הכיול, החזיתות של יצחק שדה כנראה ארוכות במציאות יותר מקנה המידה שנקבע להן. המיקום לאורכן מתוקן בהתאם.
- התמונות `golomb-cistern`, `marcus-pool`, `herzl-cistern-1`, `herzl-cistern-2`, `sadeh-courtyard`, `dani-mas-reservoir` ו-`arches-yard-cistern` ב-`cover/underground/` הן מדוחות "חדשות ארכיאולוגיות" ושייכות לרשות העתיקות. **יש לקבל אישור שימוש לפני פרסום.**

**רכבת המטרו** (`cover/lab.js`) היא שרטוט קווי ורוד, כמו התחנה והבינוי המתוכננים: שלושה קרונות של 18 מ׳ בקנה המידה של החתך. זו המחשה, ודגם הרכבת האמיתי לא ידוע לנו.

**רכבת ישראל** (`cover/israel-railways.webp`) היא צילום של Golf Bravo מוויקישיתוף, ברישיון CC BY-SA 2.0 (`File:Trains of Israel (384862926).jpg`): קטר וקרון קומותיים, שיושרו לחזית ונחתכו מהרקע ב-`tools/streets/align_train.py`. הקרון מופיע ארבע פעמים, והרכבת הפוכה מהצילום כדי שתיסע ימינה. אורכה כ-129 מ׳ בקנה המידה של החתך (רכבת אמיתית ארוכה יותר, 7–8 קרונות ומעלה), והיא נוסעת במהירות של המטרו, כ-63 קמ״ש. לפי הרישיון חובה להשאיר את הקרדיט שבתחתית החתך, והתמונה המעובדת מופצת באותו רישיון.

בנייה: `python3 tools/streets/embed_fronts.py`. הסקריפט מתחיל מהחתך של commit `1c96d3b`. סדר החזיתות, קנה המידה ומיקום הממצאים נמצאים בראש הקובץ. הסעיפים הבאים מתארים גרסאות קודמות של מה שמעל הקרקע, והקבצים שלהן נשארו בריפו.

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

On the branch `section-from-street-photos` (27.12.2026): the White Tower is "HaMigdal HaLavan (The White Tower), Ramla IMG 5224.JPG" by Deror_avi, Wikimedia Commons, CC BY-SA 3.0 (https://commons.wikimedia.org/wiki/File:HaMigdal_HaLavan_(The_White_Tower),_Ramla_IMG_5224.JPG), straightened to a frontal view with the sky and surroundings removed (`tools/streets/white_tower.py`). The straightened picture `cover/facades/white-tower.webp` is shared under CC BY-SA 3.0 as well. The page names the author and the licence when the White Tower is in view. The mural of the pool of arches is no longer used. The pool is redrawn (`tools/streets/pool_drawing.py`) as cut east-west along one of its six aisles: four groin-vaulted bays, each with a small (about 55 cm) opening in the roof, about 23 m long outside (north wall 24 m, south wall 20.5 m, biblewalks), chamber about 8 m high (archnet), floor about 9 m below the street (showcaves). Above it is a garden, where the tops of the pool's barrel vaults show as long rounded ridges with openings in them; a white entrance building with the stairs down and a blue gate on the pavement stand beside them. How high they rise above the street was not measured, and the section draws the top of the pool 0.4 m below it.

Underground as photographs (28.12.2026, same branch): the existing underground of Ramla is shown as photographs set into each find's own section footprint, at the same place and depth as the drawing it covers; the metro tunnel and station stay drawn. The Pool of the Arches shows the project creator's photo PXL_20261127_085150527 (27.11.2026), cropped to the pool's outline (about 23 m long, from just under the street to about 9.5 m down). The White Mosque cisterns show "Cisterns of the White Mosque, Ramla IMG 5272.JPG" by Deror_avi, Wikimedia Commons, CC BY-SA 3.0 (https://commons.wikimedia.org/wiki/File:Cisterns_of_the_White_Mosque,_Ramla_IMG_5272.JPG), cropped; the cropped `cover/underground/white-mosque-cisterns.webp` is shared under CC BY-SA 3.0 as well. The photo does not say which of the three cisterns it shows, and their size and depth are not published, so the footprint (about 19.5 m by 6 m, 0.6 to 6.5 m down, in the south of the courtyard) is the earlier schematic one. Both are interior views in perspective, not frontal sections. No photo with an open licence was found for the 2002 water and drainage finds near the pool or for the 2013 and 2015 market excavations (IAA), so those stay drawn and schematic.

### Ramla Central station in the cut
`tools/section/future.py` draws the station under the planned district, in longitudinal section: roof about 15.5 m, concourse about 23.5 m, intermediate floor about 30.5 m, rails 37.5 m, base about 40.5 m, diaphragm walls to about 48 m (levels from section 1-1 of תת״ל 101/א). The station length (120 m), its place along the street and the escalator slope are schematic.

### הרחוב הרציף (ענף `section-from-street-photos`)
החתך הוא רצף של חזיתות רחוב אמיתיות. **אין בו בתים, קירות או עצים מומצאים.** כל החזיתות מצילומים ומסרטונים של יוצרת הפרויקט מ-27.11.2026 (`PXL_20261127_*`), מיושרות לחזית ישרה. מה שאין לו תמונה לא מוצג.

| קטע | מה רואים | מקור |
|---|---|---|
| המגדל הלבן | מקום פתוח, עדיין בלי צילום. המאגר שמתחת לקרקע מוצג | |
| רחוב השומר | השומר 20 והבניין החדש לידו, ציור הקיר, בניין אבן, בניין מרפאה, וילה הרוסה | 084430570, 085203655, 091437376, 091637714, 092840190 |
| קיר כנסייה ואולם הרוס | | 081634619, 082259394 |
| בלפור | בניין פינתי, הכנסייה האנגליקנית, בית אבן קטן | 083813191, 083823518, 083909810 |
| שדרות הרצל | שיכונים מאחורי גדר עבודות | 065258891 |
| הרצל 77–79 | המרחק בין הבתים לפי OpenStreetMap (© OpenStreetMap contributors, ODbL) | 071331700, 071347185, 071355865 |
| הרצל 83 | שער מנזר סן ז׳וזף | 071553589 |
| השוק | שער השוק וחנויות | צילום, וסרטון 072500301 |
| הצריח ובתי האבן | | צילומים |
| שלמה המלך | המסגד הגדול, ואחריו **רצף אחד מסרטון**: צד המסגד, השער, שער הברזל והחומה. אחריהם הגן ושלמה המלך 5 | סרטונים 074132931 ו-074206920, צילומים 074256225 ו-074408959 |
| המוזיאון | מוזיאון רמלה, קריית הממשלה, בניין בהרצל | 074542813, 074612035 |
| בתי האבן הישנים | חמישה מבנים שצולמו ברצף הליכה אחד | 075627427, 075644773, 075730066 ואחרים |
| תחנת רמלה מרכז | התחנה, והבינוי המתוכנן בוורוד | |

**מה לא מדויק:** הגבהים משוערים. סדר השכנים נקבע לפי שעות הצילום ולא נמדד במפה, והמרווחים בין הקטעים קוצרו. ב-084430570, 083813191 ו-083823518 החזית חתוכה מעל רכבים חונים, ולכן חסר בה פס תחתון. תיקונים מקומיים: התריסים שמאחורי רכב בהרצל 77, הקצה הימני של הרצל 79, חלק מהגדר ב-075730066, ותמרור ועמוד שהוסרו ב-083909810. פנים ומספרי טלפון טושטשו.

**לא מוצגים כי אין להם תמונה ברישיון ידוע:** המגדל הלבן, כנסיית ניקודמוס, הכנסייה עם מגדל השעון, הבית שבין הרצל 79 לרחוב סן ז׳וזף, המרכז הקראי ותחנת הרכבת העות׳מאנית. השרטוטים שלהם נשארו בענף `cut-photo-facades-v2`. לא נעשה שימוש בתמונות Google Street View. הכפתור "לראות ב-Street View" הוא קישור רשמי לאתר של גוגל. נקודות העמידה חושבו מקווי הרחובות של OpenStreetMap ומשכבת המונומנטים (`VIEW` ב-`embed_herzl.py`). קטעים שמיקומם לא מתועד (קיר הכנסייה, שדרות הרצל, הצריח ובתי האבן הישנים) מוצגים בלי כפתור. גם לשוק אין כפתור, כי Street View פותח שם את פנים המסגד הגדול.

הכלים, לפי הסדר: `tools/streets/sweep.py` (רצף מסרטון), `herzl_north.py`, `pieces.py`, `embed_herzl.py`.

## תמונות והסברים בחלונות הממצאים (טאב "השתתפות")
- `data/finds-media.json` נבנה ב-`python3 tools/fetch_find_media.py` מתוך `tools/finds-media.tsv`: לכל ממצא, קובץ התמונה שנבחר מהדוח שלו והסבר קצר. את הבחירות וההסברים עורכים בטבלה ולא ב-JSON.
- התמונה נבחרה לפי שם הממצא וסוגו: בור מים מציג את הבור ולא את הכדים שנמצאו בו. כשאין בדוח תמונה כזו, החלון אומר זאת. ההסברים נכתבו לפי טקסט הדוחות.
- התמונות מדוחות "חדשות ארכיאולוגיות" נטענות ישירות מ-`hadashot.iaa.org.il`, ואין להן עותק בריפו. הן שייכות לרשות העתיקות. **רצוי לקבל אישור שימוש לפני פרסום.**
- מאגרי המסגד הלבן: `images/finds/white-mosque-cisterns.webp`, הקטנה של "Cisterns of the White Mosque, Ramla IMG 5272.JPG" מאת Deror_avi, ויקישיתוף, CC BY-SA 3.0. לא ידוע איזה משלושת המאגרים צולם, והכיתוב אומר זאת.
- ארבעת המאגרים האחרים מ-Toueg et al. 2025 ודוח B365 עדיין בלי תמונה.
