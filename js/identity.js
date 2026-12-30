(()=>{
"use strict";
const main=document.querySelector("#experience");
const integrated=main.dataset.mode==="chapter";
const titles=["הקשר לעיר","רמלה בתמונות","רמלה בעתיד","מקומות משמעותיים"];
const scale=["בכלל לא","מעט","במידה בינונית","הרבה","מאוד"];
const interest=["כן","לא","עדיין לא בטוח/ה"];
const fields={
 age:["מה קבוצת הגיל שלך?","עד 17","18–24","25–39","40–59","60 ומעלה"],
 years:["כמה שנים יש לך קשר לרמלה?","פחות משנה","1–5","6–15","16–30","מעל 30"],
 ties:["מה מחבר אותך לעיר?","מגורים","עבודה","לימודים","משפחה","אחר"],
 visits:["באיזו תדירות יוצא לך להיות ברמלה?","כל יום","כל שבוע","כל חודש","לעיתים רחוקות","אף פעם"],
 belonging:["עד כמה יש לך תחושת שייכות לעיר?",...scale],
 follow:["באיזו תדירות יוצא לך להתעדכן בשינויים בעיר?","כל יום","כל שבוע","כל חודש","לעיתים רחוקות","אף פעם"],
 care:["עד כמה חשוב לך מה יקרה ברמלה בשנים הקרובות?",...scale],
 discuss:["האם מעניין אותך להשתתף בדיון על עתיד העיר?",...interest],
 direction:["איך השתנתה העיר בעיניך בשנים האחרונות?","לטובה","לרעה","גם וגם","ללא שינוי","קשה לדעת"],
 results:["האם מעניין אותך לקבל את תוצאות הסקר?",...interest]
};
const skip="מעדיף/ה לא להשיב";
const plans=[
 {id:"herzl",name:"התחדשות רחוב הרצל",source:"4052921/2.pdf",context:"תכנית 415-0782672 · חוות דעת אקוסטית",tags:["גובה הבניינים","החזיתות הכהות","צורת המרפסות","המרחק בין הבניינים"]},
 {id:"ben",name:"מתחם בן גוריון",source:"4052645/1_השפעת_שמש_וצל.pdf",context:"נספח אקלים והשפעת שמש וצל",tags:["מגדלים לצד בנייה נמוכה","השטחים הירוקים","היחס לשכונות סביב","פריסת הרחובות"]}
];
plans.forEach(p=>p.source="https://apps.land.gov.il/IturTabotData/nispachim/merkaz/"+p.source+"#page=1");
const q=(s,r=main)=>r.querySelector(s),all=(s,r=main)=>[...r.querySelectorAll(s)];
const esc=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll('"',"&quot;");
const link=(url,name)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(name)+' ↗</a>';
const planLink=p=>'<div class="source"><b>'+p.name+'</b><p>'+p.context+'</p>'+link(p.source,"צפייה בהדמיה במקור")+'</div>';
function mapBase(){
 const map=L.map(q("#city"),{doubleClickZoom:false,zoomControl:false,minZoom:11,maxZoom:19}).setView([31.927,34.867],14);
 L.control.zoom({zoomInTitle:"התקרבות",zoomOutTitle:"התרחקות"}).addTo(map);
 map.attributionControl.setPrefix("Leaflet");
 const layer=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'© <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'});
 layer.on("tileerror",()=>{q("#tileWarning").hidden=false});layer.addTo(map);
 return map;
}
const mapHtml='<div id="city" dir="ltr" aria-label="מפת רמלה"></div><p id="tileWarning" hidden>חלק מהמפה לא נטען. נדרש חיבור לאינטרנט.</p>';
if(main.dataset.mode==="research"){
 const columns=[...Object.keys(fields),"photos","plans","places"];
 const schema={version:2,columns,fields,skip,multi:["ties","photos","plans"],choices:{photos:ramlaPhotos,plans},imageResponse:{id:"string",tags:"string[]",other:"string",point:"[x,y] relative to image top left, 0–1, optional for photos"},none:"explicit none, distinct from skipped",places:{max:2,each:["latitude","longitude","note","consent","privateAudioRef"]},responses:[]};
 main.innerHTML='<small>תצוגת מחקר · סקיצה ריקה</small><h1>זהות בעיני התושבים</h1><p>אין תשובות. המסננים ותבניות הייצוא מיועדים להמחשה.</p><div class="filters">'+Object.values(fields).map(([label,...opts])=>'<label>'+label+'<select><option>הכול</option>'+[...opts,skip].map(v=>'<option>'+v+'</option>').join("")+'</select></label>').join("")+'</div><div class="split"><div><h2>תמונות, פרטים והדמיות</h2><p>אין בחירות או סימונים.</p><h2>עד שני מקומות לכל משתתף</h2><p>אין הסברים או הקלטות.</p><button>תבנית CSV</button> <button>תבנית JSON</button></div><div>'+mapHtml+'</div></div>';
 all("button").forEach((b,i)=>b.onclick=()=>{
 const data=i?JSON.stringify(schema,null,2):"\ufeff"+columns.join(",")+"\r\n";
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data]));a.download="identity-template."+(i?"json":"csv");a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 });
 mapBase();return;
}
function option(key,v,multi=true){
 return '<label class="chip"><input type="'+(multi?"checkbox":"radio")+'" name="'+key+'" value="'+esc(v)+'"><span dir="auto">'+v+'</span></label>';
}
const groups=[ramlaPhotos,plans];
function gallery(items,future){
 return '<h1>'+(future?"אילו תמונות לא מרגישות כמו רמלה?":"איפה מרגישים ברמלה?")+'</h1><p>'+(future?"הדמיות תכנון בלבד · פתחו את עמוד השער של כל מסמך באתר רשות מקרקעי ישראל. ":"")+'אפשר לבחור כמה תמונות.</p><div class="'+(future?"plans":"photos")+'">'+items.map((p,i)=>'<div>'+(future?planLink(p):'')+'<button class="pick" data-id="'+p.id+'" aria-pressed="false">'+(future?"בחירה בהדמיה זו":'<img src="images/identity/'+p.id+'.jpg" alt="'+p.name+'"><b>'+(i+1)+'</b>')+'</button></div>').join("")+'</div><button class="none" aria-pressed="false">אף אחת</button>'+(future?'':'<details><summary>מקורות ורישיונות לצילומים</summary><ol>'+items.map(p=>'<li>'+link(p.source,p.name)+' · '+esc(p.author)+' · '+(p.url?link(p.url,p.license):p.license)+'</li>').join("")+'</ol>Wikimedia Commons · תמונות מוקטנות, בתצוגת הבחירה מוצג חיתוך.</details>');
}
main.innerHTML='<small id="step"></small><div class="panel"><h1>מה הקשר שלך לרמלה?</h1><div class="questions">'+Object.entries(fields).map(([key,[label,...opts]],i)=>'<fieldset><legend><em>'+String(i+1).padStart(2,"0")+'</em>'+label+'</legend>'+[...opts,skip].map(v=>option(key,v,key==="ties")).join("")+'</fieldset>').join("")+'</div></div>'+
 groups.map((items,k)=>'<div class="panel" hidden>'+gallery(items,k)+'</div>').join("")+
 '<div class="panel" hidden><h1>אילו מקומות מגדירים את רמלה בעיניך?</h1><p>סמנו עד שני מקומות במפה. נשמח במיוחד אם תוכלו להקליט, אבל אפשר גם לכתוב.</p><div class="split"><div>'+mapHtml+'<button id="center">סימון במרכז המפה</button></div><div><div id="places"></div><p role="status" id="count"></p><p>זו הדגמה בלבד. בסיום כל התשובות וההקלטות יימחקו ולא יישלחו.</p></div></div></div>'+
 '<div id="detail"></div><footer><button id="back">חזרה</button><button id="forward">המשך ←</button></footer><div id="done" hidden><h1>תודה על המבט שלך על רמלה</h1><p>ההדגמה הסתיימה. התשובות נמחקו ולא נשלחו.</p><button>להתחלה</button></div>';
const panels=all(".panel"),details=new Map();
all('[name="ties"]').forEach(el=>el.onchange=()=>{if(el.checked)all('[name="ties"]').forEach(o=>{if((el.value===skip)!==(o.value===skip))o.checked=false})});
function detail(p,future){
 if(details.has(p.id))return details.get(p.id);
 const box=document.createElement("div");
 box.innerHTML='<h1>'+(future?"מה בהדמיה מרגיש פחות כמו רמלה?":"מה מסגיר שזו רמלה?")+'</h1><div class="split"><div>'+(future?planLink(p):'<button class="focusPhoto" aria-label="סימון פרט בתמונה"><img src="images/identity/'+p.id+'.jpg" alt="'+p.name+'"><i hidden></i></button><p>לחיצה מסמנת פרט. לחיצה נוספת מזיזה אותו.</p><button class="clear" hidden>מחיקת הסימון</button>')+'</div><div>'+[...p.tags,"אחר"].map(v=>option(p.id,v)).join("")+'<textarea hidden aria-label="תשובה אחרת" maxlength="400" placeholder="מה עוד?"></textarea></div></div>';
 const other=q('input[value="אחר"]',box);
 other.onchange=()=>q("textarea",box).hidden=!other.checked;
 if(!future){
  const btn=q(".focusPhoto",box),dot=q("i",box),clear=q(".clear",box);
  function place(x,y){dot.hidden=clear.hidden=false;dot.style.left=Math.max(0,Math.min(100,x))+"%";dot.style.top=Math.max(0,Math.min(100,y))+"%"}
  btn.onclick=e=>{const r=btn.getBoundingClientRect();if(e.detail)place((e.clientX-r.left)*100/r.width,(e.clientY-r.top)*100/r.height);else place(50,50)};
  btn.onkeydown=e=>{if(!e.key.startsWith("Arrow"))return;e.stopPropagation();e.preventDefault();place((dot.hidden?50:parseFloat(dot.style.left))+(e.key==="ArrowRight"?2:e.key==="ArrowLeft"?-2:0),(dot.hidden?50:parseFloat(dot.style.top))+(e.key==="ArrowDown"?2:e.key==="ArrowUp"?-2:0))};
  clear.onclick=()=>{dot.hidden=clear.hidden=true;dot.style.cssText=""};
 }
 q("#detail").append(box);details.set(p.id,box);return box;
}
let map,nav,stage=0,index=-1,active=null;
const places=[];
function number(){
 places.forEach(({marker,row},i)=>{marker.getElement().textContent=i+1;q("h2",row).textContent="מקום "+(i+1)});
 q("#count").textContent=places.length===2?"סומנו שני מקומות. אפשר לגרור סימון או להסיר אותו.":places.length?"אפשר לסמן עוד מקום אחד.":"אפשר גם לדלג.";
 q("#center").disabled=places.length===2;
}
function mark(latlng){
 if(places.length===2)return;
 const marker=L.marker(latlng,{icon:L.divIcon({className:"ramlaPin",iconSize:[30,30]}),draggable:true,title:"מקום נבחר"}).addTo(map);
 const row=document.createElement("div");
 row.innerHTML='<h2></h2><textarea maxlength="500" aria-label="משמעות המקום" placeholder="מה משמעות המקום עבורך?"></textarea><label><input type="checkbox"> אני מסכימ/ה להקלטה מקומית. קול עלול לזהות אותי.</label><div><button class="record" disabled>הקלטה עד 30 שניות</button> <button class="remove">הסרת המקום</button></div><span role="status"></span><audio controls hidden></audio><button class="erase" hidden>מחיקת ההקלטה</button>';
 q("#places").append(row);
 const consent=q("input",row),record=q(".record",row),erase=q(".erase",row),audio=q("audio",row),status=q("span",row);
 let recorder,timer,version=0;
 const item={marker,row,stop,clear};
 places.push(item);number();
 function stop(){
  if(active===item)active=null;
  clearTimeout(timer);
  if(recorder){
   if(recorder.state!=="inactive")recorder.stop();
   recorder.stream.getTracks().forEach(t=>t.stop());recorder=null;
  }else if(record.disabled)version++;
  audio.pause();record.disabled=!consent.checked;record.textContent="הקלטה עד 30 שניות";
 }
 function clear(){
  version++;stop();status.textContent="";
  if(audio.src)URL.revokeObjectURL(audio.src);
  audio.removeAttribute("src");audio.load();audio.hidden=erase.hidden=true;
 }
 consent.onchange=erase.onclick=clear;
 record.onclick=async()=>{
  if(recorder)return stop();
  if(!consent.checked)return;
  active?.stop();clear();active=item;record.disabled=true;
  const id=version;let stream;
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true});
   if(id!==version||active!==item){stream.getTracks().forEach(t=>t.stop());return}
   const r=recorder=new MediaRecorder(stream);
   r.ondataavailable=e=>{if(id===version&&consent.checked&&e.data.size){audio.src=URL.createObjectURL(e.data);audio.hidden=erase.hidden=false}};
   r.start();record.disabled=false;record.textContent="עצירת הקלטה";timer=setTimeout(stop,30000);
  }catch{stream?.getTracks().forEach(t=>t.stop());if(id===version){stop();status.textContent="המיקרופון לא זמין. אפשר לכתוב במקום."}}
 };
 q(".remove",row).onclick=()=>{clear();marker.remove();row.remove();places.splice(places.indexOf(item),1);number()};
}
function reset(){
 places.splice(0).forEach(p=>{p.clear();p.row.remove();p.marker.remove()});
 if(map){map.remove();map=null}
 all("input").forEach(el=>el.checked=false);
 all(".pick,.none").forEach(b=>b.setAttribute("aria-pressed","false"));
 details.clear();q("#detail").replaceChildren();
}
function selected(s){return groups[s-1].filter(p=>q('[data-id="'+p.id+'"]').getAttribute("aria-pressed")==="true")}
for(const panel of panels.slice(1,3)){
 const none=q(".none",panel);
 all(".pick,.none",panel).forEach(b=>b.onclick=()=>{
  const on=b.getAttribute("aria-pressed")!=="true";
  if(on)all(".pick,.none",panel).forEach(o=>{if(b===none||o===none)o.setAttribute("aria-pressed","false")});
  b.setAttribute("aria-pressed",String(on));
  all(".pick[aria-pressed=false]",panel).forEach(o=>{details.get(o.dataset.id)?.remove();details.delete(o.dataset.id)});
 });
}
function show(s,i=-1){
 if(s<0){if(integrated)location.href="participate.html#last";return}
 if(s>4)return;
 if(stage===3)places.forEach(p=>p.stop());
 stage=s;index=i;
 panels.forEach((p,j)=>p.hidden=s!==j||i>=0);
 details.forEach(d=>d.hidden=true);
 let label=titles[s]||"סיום";
 if(i>=0){const picks=selected(s);detail(picks[i],s===2).hidden=false;label+=" · "+(i+1)+" מתוך "+picks.length}
 if(s===3){
  if(!map){map=mapBase();map.on("click",e=>mark(e.latlng));q("#center").onclick=()=>mark(map.getCenter())}
  map.invalidateSize();number();
 }
 if(s===4)reset();
 q("#done").hidden=s!==4;q("footer").hidden=s===4;
 q("#back").hidden=!s&&!integrated;
 q("#forward").textContent=s===3?"סיום ושליחה להדגמה בלבד":"המשך ←";
 q("#step").textContent=s===4?label:label+"　·　"+(s+1)+" מתוך 4";
 nav?.update(Math.min(s,3));window.scrollTo(0,0);
}
function move(dir){
 if(stage===4)return;
 if(dir>0){
  if((stage===1||stage===2)&&index+1<selected(stage).length)return show(stage,index+1);
  return show(stage+1);
 }
 if(index>=0)return show(stage,index-1);
 show(stage-1,stage===2||stage===3?selected(stage-1).length-1:-1);
}
if(integrated)nav=window.createStudioBreadcrumb("זהות בעיני התושבים",titles.map((title,index)=>({title,index})),i=>show(i));
q("#back").onclick=()=>move(-1);q("#forward").onclick=()=>move(1);q("#done button").onclick=()=>show(0);
document.addEventListener("keydown",e=>{
 if(e.repeat||e.defaultPrevented||e.target.closest("input,textarea,audio,.site-header,#city")||!["ArrowDown","ArrowUp"].includes(e.key))return;
 if(stage===3&&e.key==="ArrowDown")return;
 e.preventDefault();move(e.key==="ArrowDown"?1:-1);
});
window.addEventListener("pagehide",()=>{reset();show(0)});
show(0);
})();