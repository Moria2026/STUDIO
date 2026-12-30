document.addEventListener("DOMContentLoaded",()=>{
 const nav=document.querySelector(".site-nav"),toggle=document.querySelector(".nav-toggle");
 if(!nav||!toggle)return;
 const picker=document.createElement("div");
 picker.className="chapter-picker";
 toggle.replaceWith(picker);
 toggle.className="chapter-toggle";
 toggle.textContent=nav.querySelector('[aria-current="page"]')?.textContent.trim()|| (location.pathname.endsWith("about.html")?"אודות":"שער");
 toggle.insertAdjacentHTML("beforeend",'<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4 L6 8 L10 4" fill="none" stroke="currentColor"/></svg>');
 picker.append(toggle,nav);
 const entry=nav.querySelector(".site-entry-link");
 if(entry)entry.textContent="שער";
 function set(open){
   nav.classList.toggle("open",open);
   toggle.setAttribute("aria-expanded",open);
 }
 toggle.onclick=()=>set(!nav.classList.contains("open"));
 document.addEventListener("click",e=>{if(!toggle.contains(e.target))set(false)},true);
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&nav.classList.contains("open")){set(false);toggle.focus()}});
 if(/(about|history-legacy|index)\.html$/.test(location.pathname)){
  const headings=[...document.querySelectorAll("main h2,main h1")];
  window.createStudioBreadcrumb(toggle.textContent,headings.map((h,index)=>({title:h.textContent,index})),i=>headings[i].scrollIntoView());
 }
});
/* Shared contextual navigation for the rest of the site. */
window.createStudioBreadcrumb=function(parent,items,onPick) {
  const header=document.querySelector(".site-header .container");
  if(!header||!items.length)return null;
  document.body.dataset.metroNav="breadcrumb";
  const root=document.createElement("div");root.className="metro-breadcrumb studio-breadcrumb";
  const trigger=document.createElement("button");trigger.type="button";trigger.className="metro-breadcrumb-toggle";
  trigger.setAttribute("aria-expanded","false");trigger.setAttribute("aria-controls","studio-breadcrumb-items");
  trigger.innerHTML='<span class="metro-breadcrumb-parent"></span><span class="metro-breadcrumb-separator" aria-hidden="true">/</span><span class="metro-breadcrumb-current"></span><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 4.5 6 8 9.5 4.5" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  trigger.querySelector(".metro-breadcrumb-parent").textContent=parent;
  const label=trigger.querySelector(".metro-breadcrumb-current");
  const menu=document.createElement("nav");menu.className="metro-section-nav studio-breadcrumb-menu";menu.id="studio-breadcrumb-items";menu.hidden=true;menu.setAttribute("aria-label","נושאי הפרק");
  const groups=new Map(),buttons=[];
  let selected=0;
  function close(){menu.hidden=true;trigger.setAttribute("aria-expanded","false");}
  function update(index){
    const current=items.find(it=>it.index===index);if(!current)return;
    selected=index;
    const name=current.group&&current.group!==current.title?current.group+" / "+current.title:current.title;
    label.textContent=name;label.title=name;
    buttons.forEach(b=>b.dataset.sectionIndex===String(index)?b.setAttribute("aria-current","location"):b.removeAttribute("aria-current"));
    if(!menu.hidden&&current.group&&groups.has(current.group))groups.get(current.group).open=true;
  }
  items.forEach(item=>{
    let box=menu;
    if(item.group){
      if(!groups.has(item.group)){
        const group=document.createElement("details"),head=document.createElement("summary");
        head.textContent=item.group;group.append(head);menu.append(group);groups.set(item.group,group);
      }
      box=groups.get(item.group);
    }
    const b=document.createElement("button");b.type="button";b.textContent=item.title;b.dataset.sectionIndex=String(item.index);
    b.addEventListener("click",()=>{update(item.index);close();onPick(item.index);});
    box.append(b);buttons.push(b);
  });
  trigger.addEventListener("click",()=>{
    if(!menu.hidden){close();return;}
    menu.hidden=false;trigger.setAttribute("aria-expanded","true");
    const cur=items.find(it=>it.index===selected);
    groups.forEach((detail,group)=>{detail.open=group===cur?.group;});
  });
  document.addEventListener("click",e=>{if(!root.contains(e.target))close();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!menu.hidden){close();trigger.focus({preventScroll:true});e.preventDefault();}});
  root.append(trigger,menu);header.prepend(root);update(items[0].index);
  return {update};
};

document.addEventListener("DOMContentLoaded",()=>{
  if(document.querySelector(".deck[data-slides]"))return;
  const active=document.querySelector(".site-nav a[aria-current='page']");if(!active)return;
  const page=location.pathname.split("/").pop()||"index.html";
  const defs={
    "index.html":[["שער",null]],
    "cut.html":[["האדמה נפערת","#motion"]],
    "archaeology.html":[["מפת הממצאים","#map"],["רשימת הדוחות",".arch-list-section"],["על הנתונים","#about-data"]],
    "participate.html":[["כלי תכנון: תוואים ותחנות","#planner"],["שיתוף ציבור","#public-participation"]]
  };
  const def=defs[page];if(!def)return;
  if(def.length===1&&def[0][0]===active.textContent.trim()){
    document.body.dataset.metroNav="breadcrumb";
    const brand=document.createElement("span");brand.className="metro-breadcrumb-current studio-root-heading";brand.textContent=active.textContent.trim();document.querySelector(".site-header .container")?.prepend(brand);return;
  }
  const items=def.map(([title,selector],index)=>({title,index,selector}));
  const nav=window.createStudioBreadcrumb(active.textContent.trim(),items,i=>{const item=items[i];if(item.selector)document.querySelector(item.selector)?.scrollIntoView({behavior:"smooth",block:"start"});});
  if(items.length>1)window.addEventListener("scroll",()=>{
    const at=items.filter(it=>it.selector&&document.querySelector(it.selector)?.getBoundingClientRect().top<innerHeight*.5).at(-1);
    nav?.update(at?.index??0);
  },{passive:true});
});
window.navigateStudioChapter = href => { location.href = href; };
/* Cross-chapter keyboard navigation for the live, non-deck chapters. */
document.addEventListener("DOMContentLoaded",()=>{
  if(document.querySelector(".deck[data-slides]"))return;
  const page=location.pathname.split("/").pop();
  const routes={
    "cut.html":{prev:"history.html#last",next:"archaeology.html",last:"#motion"},
    "archaeology.html":{prev:"cut.html#last",next:"participate.html",last:"#about-data"},
    "participate.html":{prev:"archaeology.html#last",next:"identity.html",last:"#public-participation"}
  };
  const route=routes[page];if(!route)return;
  if(location.hash==="#last")requestAnimationFrame(()=>{document.querySelector(route.last)?.scrollIntoView({block:"end",behavior:"instant"});});
  document.addEventListener("keydown",e=>{
    if(e.defaultPrevented||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
    if(e.target instanceof HTMLElement&&e.target.closest("input,textarea,select,[contenteditable=true]"))return;
    const top=window.scrollY<=8,bottom=window.scrollY+innerHeight>=document.documentElement.scrollHeight-8;
    if((e.key==="ArrowUp"||e.key==="PageUp")&&top&&route.prev){e.preventDefault();window.navigateStudioChapter(route.prev);}
    else if((e.key==="ArrowDown"||e.key==="PageDown")&&bottom&&route.next){e.preventDefault();window.navigateStudioChapter(route.next);}
  },true);
});