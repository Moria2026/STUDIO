const main=document.querySelector("#experience");
const research=main.dataset.mode==="research", integrated=main.dataset.mode==="chapter";
const titles=["הקשר לעיר","תחושה של בית","עיר משתנה","מפת זיכרונות"];
const fields={
 age:["גיל","עד 17","18–24","25–39","40–59","60 ומעלה"],
 years:["כמה שנים יש לך קשר לרמלה?","פחות משנה","1–5","6–15","16–30","מעל 30"],
 ties:["מה מחבר אותך לעיר?","מגורים","עבודה","לימודים","משפחה","קשר אחר"],
 home:["איזו תמונה מרגישה כמו בית?","השוק","רחוב הרצל","בריכת הקשתות","אף אחת"],
 cues:["מה מסגיר שזו רמלה?","קצב הרחוב","צורת הבתים","האור והצל","האנשים","משהו אחר"],
 change:["מתי זה מפסיק להרגיש כמו רמלה?","כבר במצב הקיים","בבינוי המוצע","בשניהם זו רמלה","קשה להחליט"],
 kind:["איזה מקום לסמן?","זיכרון ילדות","מקום חשוב היום","משהו שחסר"]
};
const photos=["market-1963","herzl-60s","arches-photo"];
function choices(key){
 const [title,...opts]=fields[key];
 return '<fieldset><legend>'+title+'</legend>'+opts.map((v,i)=>'<label><input type="'+(["ties","cues"].includes(key)?"checkbox":"radio")+'" name="'+key+'" value="'+v+'" '+(key==="kind"&&!i?"checked":"")+'><span>'+(key==="home"&&photos[i]?'<img alt="" src="images/history/'+photos[i]+'.webp">':'')+v+'</span></label>').join("")+'</fieldset>';
}
// research.html: דף התוצאות נבנה ב-js/survey-results.js, ומכאן הוא משתמש רק ב-fields
if(!research){
 main.innerHTML=`<small>זהות בעיני התושבים　 /　 <b id="step"></b></small>
 <form autocomplete="off">
 <section class="split"><div><h1>מה הקשר שלך לרמלה?</h1>
 <p>3–4 דקות · כל השאלות לבחירה. אין צורך בשם או בטלפון.<br>התשובות נשמרות באופן אנונימי לצורכי מחקר, רק בסיום ובהסכמתך. הקלטות לא נשמרות.</p>
 ${choices("age")+choices("years")+choices("ties")}</div>
 <figure><img src="images/history/market-1963.webp" alt="השוק ברמלה"><figcaption>השוק ברמלה, 1963</figcaption></figure></section>
 <section><h1>איפה מרגישים בבית?</h1>${choices("home")+choices("cues")}</section>
 <section><h1>אותה עיר, קו רקיע אחר</h1><div class="split">
 <figure><img src="images/history/massing-existing.webp" alt="בינוי קיים"><figcaption>מצב קיים · המחשה</figcaption></figure>
 <figure><img src="images/history/massing-proposed.webp" alt="בינוי מוצע"><figcaption>מצב מוצע · המחשה</figcaption></figure></div>
 ${choices("change")}
 <textarea maxlength="400" aria-label="הסבר אישי" placeholder="מה השתנה בעיניך? אפשר לכתוב כאן או להקליט"></textarea>
 <label><input type="checkbox" id="consent">אני מסכימ/ה להקלטה מקומית. קול עשוי לזהות אותי. ההקלטה לא תישלח.</label>
 <button type="button" id="record" disabled>הקלטה עד 20 שניות</button><span role="status"></span>
 <audio controls hidden></audio><button hidden type="button" id="erase">מחיקה</button></section>
 <section class="split"><div><h1>איפה נשאר זיכרון?</h1><p>אפשר לבחור סוג ולסמן עד שלושה מקומות במפה. במקלדת משתמשים בחצים וב־Enter.</p>
 ${choices("kind")}<div id="places"></div></div>
 <div id="city" tabindex="0" role="application" aria-label="מפת רמלה, חצים להזזה ואנטר לסימון"><img src="images/history/map-2026.webp" alt="רמלה"><i></i></div>
 <label class="save-consent"><input type="checkbox" id="save-consent">אני מסכימ/ה שהתשובות יישמרו באופן אנונימי לצורכי מחקר</label></section>
 </form>
 <div id="save-msg" role="alert" hidden><span></span> <button type="button" id="skip">סיום בלי שמירה</button></div><footer><button id="back">חזרה</button><button id="forward"></button></footer>
 <div id="done" hidden><h1>תודה על ההשתתפות!</h1><p></p><button>להתחלה</button></div>`;
 if(integrated)main.insertAdjacentHTML("beforeend",'<p class="team-link"><a href="research.html">תוצאות (לצוות)</a></p>');
 const q=s=>main.querySelector(s),form=q("form"),sections=[...form.querySelectorAll("section")];
 form.onsubmit=e=>e.preventDefault();
 const city=q("#city"),points=[];
 function mark(x,y){
  if(points.length>=3)return;
  const dot=document.createElement("b"),row=document.createElement("div");
  dot.style.left=x+"%";dot.style.top=y+"%";city.append(dot);
  row.innerHTML='<label><strong></strong><input maxlength="80" placeholder="תיאור קצר לבחירה"></label><button type="button">הסרה</button>';
  const kind=form.elements.kind.value;
  points.push({dot,row,kind});q("#places").append(row);
  row.querySelector("button").onclick=()=>{points.splice(points.findIndex(p=>p.dot===dot),1);row.remove();dot.remove();number()};
  number();
 }
 function number(){points.forEach(({dot,row,kind},i)=>{dot.textContent=i+1;row.querySelector("strong").textContent=(i+1)+" · "+kind+" "})}
 city.onclick=e=>{const r=city.getBoundingClientRect();mark(100*(e.clientX-r.left)/r.width,100*(e.clientY-r.top)/r.height)};
 let x=50,y=50;
 city.onkeydown=e=>{
 if(!["Enter","ArrowLeft","ArrowRight","ArrowDown","ArrowUp"].includes(e.key))return;
 e.preventDefault();e.stopPropagation();
 if(e.key==="Enter")return mark(x,y);
 const clamp=n=>Math.max(1,Math.min(99,n));
 x=clamp(x+(e.key==="ArrowRight"?2:e.key==="ArrowLeft"?-2:0));
 y=clamp(y+(e.key==="ArrowDown"?2:e.key==="ArrowUp"?-2:0));
 q("#city i").style.cssText="left:"+x+"%;top:"+y+"%";
 };
 const consent=q("#consent"),record=q("#record"),audio=q("audio"),erase=q("#erase"),status=q("[role=status]");
 let recorder,token=0,timer;
 function stop(){
 token++;clearTimeout(timer);
 if(recorder){if(recorder.state!=="inactive")recorder.stop();recorder.stream.getTracks().forEach(t=>t.stop());recorder=null}
 record.disabled=!consent.checked;record.textContent="הקלטה עד 20 שניות";status.textContent="";
 }
 function clearAudio(){stop();audio.pause();if(audio.src)URL.revokeObjectURL(audio.src);audio.removeAttribute("src");audio.hidden=erase.hidden=true}
 consent.onchange=clearAudio;erase.onclick=clearAudio;
 record.onclick=async()=>{
 if(recorder)return stop();
 if(!consent.checked)return;
 clearAudio();const id=token;record.disabled=true;
 let stream;
 try{
 stream=await navigator.mediaDevices.getUserMedia({audio:true});
 if(token!==id){stream.getTracks().forEach(t=>t.stop());return}
 const r=recorder=new MediaRecorder(stream);
 r.ondataavailable=e=>{if(token===id+1&&consent.checked&&e.data.size){audio.src=URL.createObjectURL(e.data);audio.hidden=erase.hidden=false}};
 r.start();record.disabled=false;record.textContent="עצירת הקלטה";timer=setTimeout(stop,20000);
 }catch{stream?.getTracks().forEach(t=>t.stop());if(token===id){stop();status.textContent="המיקרופון לא זמין. אפשר לכתוב במקום."}}
 };
 function reset(){clearAudio();form.reset();record.disabled=true;points.splice(0).forEach(p=>{p.dot.remove();p.row.remove()});x=y=50;q("#city i").removeAttribute("style")}
 window.addEventListener("pagehide",reset);
 let stage=0,nav,sending=false;
 const saveConsent=q("#save-consent"),forward=q("#forward"),message=q("#save-msg");
 // תשובות לשאלון. ההקלטה לא נכללת
 function answers(){
 const data=new FormData(form),one=k=>data.get(k)||"",round=n=>Math.round(n*10)/1000;
 return {age:one("age"),years:one("years"),ties:data.getAll("ties"),home:one("home"),cues:data.getAll("cues"),change:one("change"),
  comment:q("textarea").value.trim(),
  places:points.map(p=>({x:round(parseFloat(p.dot.style.left)),y:round(parseFloat(p.dot.style.top)),kind:p.kind,note:p.row.querySelector("input").value.trim()}))};
 }
 function say(text){message.hidden=!text;message.querySelector("span").textContent=text}
 // מסך התודה. רק מכאן מגיעים אליו, כדי שניווט בחיצים לא ימחק תשובות בלי לשמור
 function done(note){
 reset();say("");
 q("#done p").textContent=note;
 q("#done").hidden=false;form.hidden=q("footer").hidden=true;
 q("#step").textContent="סיום";window.scrollTo(0,0);
 stage=4;
 }
 async function finish(){
 const a=answers();
 if(!Object.values(a).some(v=>v.length))return done("לא סומנו תשובות, ולכן לא נשמר שאלון.");
 if(!saveConsent.checked){say("כדי לשמור את השאלון צריך לסמן את תיבת ההסכמה.");saveConsent.focus();return}
 stop();audio.pause();say("");
 sending=true;forward.disabled=true;forward.textContent="שומר…";
 try{
  await window.SurveyStore.save(a);
  done("התשובות שלך נשמרו באופן אנונימי ויעזרו לנו להבין את הזהות של רמלה.");
 }catch(e){
  console.error(e);
  say("השמירה לא הצליחה. התשובות עדיין כאן, אפשר לנסות שוב.");
  forward.textContent="לנסות שוב";
 }
 sending=false;forward.disabled=false;
 }
 function show(i){
 if(sending)return;
 if(i<0){if(integrated)location.href="participate.html#last";return}
 if(i>3)return;
 if(stage===2&&i!==2){stop();audio.pause()}
 stage=i;
 say("");
 q("#done").hidden=true;form.hidden=q("footer").hidden=false;
 sections.forEach((s,j)=>s.hidden=j!==i);
 q("#step").textContent=(i+1)+" מתוך 4 · "+titles[i];
 q("#back").hidden=!i&&!integrated;forward.textContent=i===3?"סיום ושמירת השאלון":"המשך ←";
 nav?.update(i);window.scrollTo(0,0);
 }
 if(integrated)nav=window.createStudioBreadcrumb("זהות בעיני התושבים",titles.map((title,index)=>({title,index})),show);
 q("#back").onclick=()=>show(stage-1);forward.onclick=()=>stage===3?finish():show(stage+1);q("#skip").onclick=()=>done("התשובות לא נשמרו.");
 saveConsent.onchange=()=>say("");q("#done button").onclick=()=>show(0);
 document.addEventListener("keydown",e=>{
 if(e.repeat||e.defaultPrevented||e.target.closest("input,textarea,audio,.site-header")||!["ArrowDown","ArrowUp"].includes(e.key))return;
 e.preventDefault();show(stage+(e.key==="ArrowDown"?1:-1))
 });
 show(0);
}