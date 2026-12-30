
(function(){
"use strict";
const media=matchMedia("(max-width:650px), (pointer:coarse) and (max-height:600px)");
const portrait=matchMedia("(max-width:650px)");
let controls=null,progress=null,bar=null,prev=null,next=null,state=null,stepper=null,dialog=null,pan=null,figure=null,heading=null,zoom=1,lastFocus=null;
const make=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text)node.textContent=text;return node;};
const arrow=(dir)=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+(dir>0?'M5 9l7 7 7-7':'M5 15l7-7 7 7')+'"/></svg>';
const routePages={"cut.html":{prev:"history.html#last",next:"archaeology.html",name:"חתך"},"archaeology.html":{prev:"cut.html#last",next:"participate.html",name:"ממצאים"},"participate.html":{prev:"archaeology.html#last",next:"identity.html",name:"השתתפות"}};
function mount(){
 if(controls)return;
 document.body.classList.toggle("studio-mobile",media.matches);
 controls=make("nav","studio-mobile-nav");controls.setAttribute("aria-label","ניווט במצגת");
 prev=make("button","phone-prev");prev.type="button";prev.innerHTML=arrow(-1)+"<span>הקודם</span>";
 next=make("button","phone-next");next.type="button";next.innerHTML="<span>הבא</span>"+arrow(1);
 const center=make("div","studio-mobile-progress");progress=make("span","", "");bar=make("i");const track=make("span","studio-mobile-progress-bar");track.append(bar);center.append(progress,track);
 controls.append(prev,center,next);document.body.append(controls);
 prev.addEventListener("click",()=>navigate(-1));next.addEventListener("click",()=>navigate(1));
 const toggle=document.querySelector(".nav-toggle,.chapter-toggle");if(toggle){toggle.setAttribute("aria-label","תפריט ראשי");}
 const nav=document.querySelector(".site-nav"),breadcrumb=document.querySelector(".metro-breadcrumb-toggle");
 toggle?.addEventListener("click",()=>{if(toggle.getAttribute("aria-expanded")==="true"&&breadcrumb?.getAttribute("aria-expanded")==="true")breadcrumb.click();});
 document.addEventListener("click",e=>{if(!media.matches||!nav?.classList.contains("open"))return;if(!nav.contains(e.target)&&!toggle?.contains(e.target)){nav.classList.remove("open");toggle?.setAttribute("aria-expanded","false");}});
 media.addEventListener("change",()=>document.body.classList.toggle("studio-mobile",media.matches));
 const deck=document.querySelector(".deck");let touch=null;
 deck?.addEventListener("touchstart",e=>{if(!media.matches||e.touches.length!==1||!e.target.closest(".metro-map-stack,.settling-map-section"))return;touch={x:e.touches[0].clientX,y:e.touches[0].clientY};},{passive:true});
 deck?.addEventListener("touchend",e=>{if(!touch)return;const x=e.changedTouches[0].clientX-touch.x,y=e.changedTouches[0].clientY-touch.y;touch=null;if(Math.abs(y)>64&&Math.abs(y)>Math.abs(x)*1.25){e.stopPropagation();navigate(y<0?1:-1);}}, {passive:true});
 deck?.addEventListener("touchcancel",()=>touch=null,{passive:true});
 updateUI();
}
function navigate(dir){if(stepper){stepper(dir);return;}const page=location.pathname.split("/").pop(),route=routePages[page];const url=dir<0?route?.prev:route?.next;if(url)window.navigateStudioChapter(url);}
function updateUI(){
 if(!controls)return;
 if(state){const i=state.index,total=state.total;progress.textContent=(i+1)+" / "+total;bar.style.width=((i+1)/total*100)+"%";prev.disabled=!!state.first;next.disabled=!!state.last;}
 else{const p=routePages[location.pathname.split("/").pop()];progress.textContent=p?.name||"";bar.style.width="0";prev.disabled=!p?.prev;next.disabled=!p?.next;}
}
function createViewer(){
 dialog=make("dialog","studio-doc-viewer");dialog.setAttribute("aria-label","הגדלת מסמך");
 const toolbar=make("div","studio-doc-toolbar");heading=make("strong");const close=make("button","","סגירה ×"),more=make("button","","＋"),less=make("button","","−");close.type=more.type=less.type="button";more.setAttribute("aria-label","הגדלה");less.setAttribute("aria-label","הקטנה");toolbar.append(close,heading,less,more);
 pan=make("div","studio-doc-pan");figure=make("img");figure.alt="";pan.append(figure);dialog.append(toolbar,pan);document.body.append(dialog);
 const apply=()=>{figure.style.width=(zoom*100)+"%";less.disabled=zoom<=1;more.disabled=zoom>=4;};
 more.addEventListener("click",()=>{zoom=Math.min(4,zoom+.75);apply()});less.addEventListener("click",()=>{zoom=Math.max(1,zoom-.75);apply()});
 close.addEventListener("click",()=>dialog.close());dialog.addEventListener("close",()=>lastFocus?.focus({preventScroll:true}));
 dialog.showDocument=(src,title)=>{lastFocus=document.activeElement;heading.textContent=title;figure.src=src;zoom=1;apply();dialog.showModal();pan.scrollTop=0;pan.scrollLeft=0;};
}
function openDocument(src,title){if(!dialog)createViewer();dialog.showDocument(src,title);}
const text={
15:"לא הייתה עיר רמלה לפני סולימאן, והמקום שבו הוקמה היה שטח חולי. היא שוכנת במישור, קרובה להרים ולים; סביב העיר היו חורשות זיתים ועצי ברוש.",
16:"דרכים — תנועה וקישוריות: מה מחבר בין חלקי העיר ומה מנתק אותם.\nבינוי — כיצד משתנים הבינוי, הצפיפות והשימושים.\nשכבות תרבותיות — מה נשמר ומתחדש בקרקע ובתת־הקרקע.",
17:"טופוגרפיה: בחירתו של סלימאן נשענה על טופוגרפיה שטוחה ואקלים נוח.\nמיקום אסטרטגי: רמלה הוקמה בצומת הדרכים בין מצרים לסוריה ובין יפו לירושלים. היא הייתה קרובה מספיק לים כדי לאפשר סחר ימי, ורחוקה ממנו כדי לצמצם את החשיפה למתקפה מהים.",
20:"715 — התקופה האומיית\n750 — התקופה העבאסית\n969 — התקופה הפאטמית\n1071 — התקופה הסלג׳וקית",
21:"בעת ייסוד העיר, שני צירי הדרך ארגנו את המרקם ואת הקשר למרחב האזורי; הדרך הייתה מרכיב מרכזי בזהות העירונית.",
22:"השחזור מציג בינוי המתארגן לאורך שני צירי הדרך. הצירים יצרו שלד עירוני שסביבו התפתח המרקם.",
23:"המסגד הוקם בראשית המאה ה־8, ולצד חצרו התפתחה מערכת אגירת מים תת־קרקעית.",
24:"במישור דל במקורות מים, מערכת מים תת־קרקעית אפשרה את קיום העיר. אמת המים חיברה את רמלה למקורות מרוחקים.",
25:"פיזור בורות המים במרחב מלמד שאגירת מים הייתה תשתית עירונית יומיומית, ולא ממצא מבודד.",
26:"אמת המים מתל גזר לרמלה נחפרה כאשר בכל מספר מטרים נחפר בור שאפשר כניסה לתעלה. בארות אנטיליה נותרו זקופות הודות לדיפון האבן שלהן.",
27:"מאגר מים תת־קרקעי שנחנך בשנת 789, בימי הארון א־ראשיד. המים נאגרו בחלל הבנוי מקשתות ותקרת אבן, כחלק ממערכת אספקת המים העירונית.",
29:"מיקום פרטני של הממצאים לא אומת.",
31:"1099 — התקופה הצלבנית\n1187 — התקופה האיובית\n1266 — התקופה הממלוכית\n1516 — התקופה העות׳מאנית",
32:"במפת 1878 ניכר גרעין עירוני קומפקטי לצד הדרך האזורית. הקישור בין ערים נשאר משמעותי גם כשהמרקם השתנה.",
33:"ב־1869 נסללה דרך יפו–ירושלים בשולי העיר, וכעבור שנים נוספה המסילה. כך נוצרו צירי תנועה חדשים לצד הגרעין ההיסטורי.",
34:"ב־1891 הוקמה תחנת הרכבת ברמלה, וב־1892 נחנך הקו המלא לירושלים. כך התווספו לעיר צירי תנועה חדשים לצד המרקם ההיסטורי.",
35:"המקורות מציגים עיר קומפקטית ובה בנייה סביב חצרות פנימיות, בשונה מהסכמה הסדורה של העיר הקדומה. ההתאמה למפת ז׳אקוטן משוערת.",
36:"צילום ממגדל המסגד הלבן, מבט מזרחה לבית הקברות ורמלה העות׳מאנית (1905–1914).",
37:"המבנה הוקם כבזיליקה צלבנית במאה ה־12 והוסב למסגד לאחר תום השלטון הצלבני. כתובת משנת 1298 מעידה על שיפוץ המסגד.",
38:"המגדל הניצב כיום הוקם בתקופה הממלוכית, מאות שנים לאחר הקמת המסגד.",
39:"בית מרחץ ציבורי בלב העיר העתיקה, ששימש עד 1948. כיפת חדר המבוא נותרה גלויה, בעוד חלק מהחללים נמצאים מתחת לפני הקרקע. תיארוך ראשיתו אינו מוסכם.",
40:"מתחם קהילתי של מגורים וכנסייה, המאורגן סביב חצר ומוקף קירות אבן. המתחם קשור למסורת נוצרית קדומה, ותיארוך המבנה הנראה כיום משוער.",
41:"מתחם כנסייתי של גאורגיוס הקדוש בעיר העתיקה. הכנסייה קיבלה את מתכונתה הנוכחית בשיפוץ של 1835, על רקע מסורת מנזר קדומה יותר.",
42:"האתר נרכש ב־1396 ושימש אכסניית צליינים על דרך יפו–ירושלים. המנזר נבנה מחדש במאה ה־19 והכנסייה נחנכה ב־1902.",
44:"1917 — ראשית המנדט\n1928 — יציאה מהגרעין\n1936 — הסלמה\n1946 — סוף המנדט",
45:"בתצלום 1918 הדרך המובילה לירושלים עוברת לצד הגרעין הבנוי ומקשרת אותו למרחב האזורי. זהו תוואי הרצל בקירוב.",
46:"מפת 1931 מראה רשת רחובות ומגרשים מפורטת יותר; הדרך הראשית כבר משולבת במערך עירוני שהתפתח סביבה.",
48:"לקראת 1947 הגרעין ההיסטורי נותר צפוף, אך הבינוי מתרחב בשוליו. רשת הדרכים והמסילה מחברות את המרקם למרחב האזורי.",
49:"המבנה נבנה בשנת 1922 ושימש את עיריית רמלה בתקופת המנדט. ב־2001 נפתח בו מוזיאון העיר, והוא מוסיף לשמש מוסד ציבורי ברחוב הרצל.",
51:"1948 — הקמת מדינת ישראל\n1960 — מהמעברות לשכונות\n2001 — שימור ופיתוח במרכז העיר\n2050 — העיר סביב המטרו",
52:"תכנית שרון מציעה מערכת צירים עוקפת, בניגוד לדרך ההיסטורית שחצתה את העיר. החיבור האזורי נעשה פחות תלוי בגרעין ההיסטורי.",
53:"ב־1955 כבר ניכר תוואי הדרך העוקפת לצד רשת העיר הוותיקה; הצירים החדשים משנים את הקשר למרכז ההיסטורי.",
54:"בהשוואה למפות המנדט, התצלום מ־1956 מציג את התרחבות המרקם מחוץ לגרעין וגם לאורך הרצל. התקריב אינו תיחום מדוד של מבנים.",
55:"המעברות והשכונות החדשות הרחיבו את העיר מעבר לגרעין הקודם, בעוד השוק המשיך לשמש מוקד של חיי יומיום.",
57:"מדרך היסטורית מארגנת למערכת של תשתיות: כביש 44 והמסילה מפרידים בין חלקים, בעוד הרצל והרחובות הוותיקים מקשרים לשוק ולמרכז העיר.",
58:"חתכי הרחובות הקיימים מציגים את חלק המדרכה ביחס למסלולי כלי הרכב.",
59:"רחובות יצחק שדה, אצ״ל ושטרניחובסקי: מדרכות צרות, חסמי חזית והיעדר תשתית אופניים רציפה.",
60:"המרקמים ההיסטורי, המרקמי, השיכונים והתעשייה נפגשים היום סביב התחנה המתוכננת, בקני מידה שונים.",
61:"חלוקת החלקות וייעודי הקרקע ממחישה את המפגש בין מרקמי מגורים, מסחר ותעשייה במתחם אחד.",
62:"המעבר המקורה בשוק משלב תנועה רגלית, מסחר יומיומי, מפגש ועצירה. השוק הוא מוקד של פעילות במרכז רמלה.",
65:"המטרו, המסילה והקו החום נפגשים כעת בתכנון של מוקד תחבורתי משולב, שיכול לחזק את מעמדו של מרכז העיר.",
66:"בניגוד למסילה העילית, המטרו מוסיף חיבור תת־קרקעי במפגש הקיים של כביש 44 ומסילת הרכבת.",
67:"כניסות המטרו מגדירות נקודות מפגש חדשות עם הרחובות. מיקומן יכול לקבוע את עוצמת הקשר לעיר העתיקה ולשוק.",
68:"תחנת המטרו מוסיפה לתנועה העירונית ממד אנכי: ירידה מהרחוב למפלסי התחנה והרציפים.",
69:"חתך האורך מראה שמרחב התנועה העתידי משתרע לאורך התחנה גם מתחת לקרקע.",
70:"רשת הולכי הרגל המתוכננת מנסה לגשר בין מוקדים שהופרדו בידי התשתיות הקיימות; חשוב שתמשיך גם אל המרקם העירוני.",
71:"הפרדה מפלסית משנה את חתך הדרך הקיים ומאפשרת לתנועה לעבור בין מפלסים.",
72:"חתך המרחב העתידי מציג חלוקה מחודשת של הרחוב בין תנועה, הולכי רגל וחזיתות.",
73:"הרצל, הדרך ההיסטורית, מתוכנן מחדש כחלק ממערכת התחבורה העתידית; המשכיותו חיונית לקשר עם השוק.",
75:"מידע גאולוגי אזורי: אדמה אלוביאלית מהפליסטוקן המאוחר הכוללת כיסים של חול. אין נקודת דגימה מאומתת במתחם.",
76:"חתכי הרעיון בוחנים מפגש בין התחדשות מעל הקרקע לתשתית המטרו מתחתיה, כחלק מהמשך הזהות המקומית. חתכי רעיון בלבד; אין קו חיתוך מדוד.",
79:"תחנת המטרו בסלוניקי כוללת אתר ארכיאולוגי פתוח, שבו נשמר במיקומו המקורי הרחוב הרומי הראשי. מפלס ארכיאולוגי מאפשר תנועה מעל הממצאים; גגות הזכוכית מגנים על התחנה בלי ליצור מחסום חזותי אל המונומנטים מהרחוב.",
80:"ב־1968 עוטרה תחנת Louvre–Rivoli בהעתקים של יצירות מהלובר. ברציפים מוצבים פסלים ובוויטרינות פריטים קטנים. זו תצוגה של העתקים, ולא של ממצאים באתרם."
};
function historyFrame(original,s,info){
 const outer=make("section","deck-slide-frame history-responsive-frame");original.classList.add("history-desktop-original");outer.append(original);
 const card=make("article","history-phone-card"),period=info.group&&info.group!==info.title?make("p","history-phone-period",info.group):null;
 const title=make("h2","history-phone-title",info.title);if(period)card.append(period);card.append(title);
 const fig=make("figure","history-phone-figure"),im=make("img");im.src=s.src;im.alt=s.alt||info.title;im.loading="lazy";im.decoding="async";
 const enlarge=make("button","phone-figure-zoom");enlarge.type="button";enlarge.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg> הגדלת המסמך';
 enlarge.addEventListener("click",()=>openDocument(s.src,info.title));im.addEventListener("click",()=>openDocument(s.src,info.title));fig.append(im,enlarge);card.append(fig);
 if(text[s.page])card.append(make("p","history-phone-copy",text[s.page]));
 outer.append(card);return outer;
}
window.StudioMobile={isPhone:()=>media.matches,isPortrait:()=>portrait.matches,bindNavigation(fn){stepper=fn;mount()},update(index,total,first,last){state={index,total,first,last};mount();updateUI()},historyFrame,openDocument};
document.addEventListener("DOMContentLoaded",mount);
})();
