// תפריט נפתח בטלפון
document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".site-nav");
  if (!toggle || !nav) return;
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });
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
function rememberChapter(href) {
  try {
    const to = new URL(href, location.href).pathname;
    sessionStorage.setItem("studio-nav-route", JSON.stringify({from:location.pathname,to,time:Date.now()}));
  } catch (_) {}
}
window.navigateStudioChapter = href => {
  rememberChapter(href);
  location.href = href;
};
/* Carry the previous route position across normal chapter-link navigation. */
document.addEventListener("DOMContentLoaded", () => {
  const nav = document.querySelector(".site-header .site-nav");
  if (!nav) return;
  const links = [...nav.querySelectorAll("a:not(.site-entry-link)")];
  const active = links.find(link => link.getAttribute("aria-current") === "page");
  if (!active) return;
  const ns = "http://www.w3.org/2000/svg";
  const route = document.createElementNS(ns, "svg");
  route.setAttribute("viewBox", "0 0 120 42");
  route.setAttribute("preserveAspectRatio", "none");
  route.setAttribute("aria-hidden", "true");
  route.classList.add("nav-route-indicator");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", "M48 4H15Q11 4 8 7L5 10Q3 12 3 15V28Q3 30 6 33L10 37Q11 38 15 38H105Q109 38 111 36L115 32Q117 30 117 28V14Q117 11 114 8L111 5Q109 4 106 4H73");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.25");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  path.setAttribute("vector-effect", "non-scaling-stroke");
  route.append(path);
  nav.classList.add("route-nav");
  nav.append(route);

  const chapter = link => new URL(link.href, location.href).pathname;
  const key = "studio-nav-route";
  const desktop = matchMedia("(min-width:821px)");
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  function place(link) {
    const frame = nav.getBoundingClientRect(), rect = link.getBoundingClientRect();
    if (!desktop.matches || !rect.width || !rect.height) {
      route.classList.remove("is-visible");
      return;
    }
    route.style.transform = "translate(" + (rect.left-frame.left) + "px," + (rect.top-frame.top) + "px)";
    route.style.width = rect.width + "px";
    route.style.height = rect.height + "px";
    route.classList.add("is-visible");
  }
  let previous = null;
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || "null");
    sessionStorage.removeItem(key);
    if (saved && Date.now()-saved.time < 8000 && saved.to === chapter(active)) {
      previous = links.find(link => chapter(link) === saved.from);
    }
  } catch (_) {}
  let moving = false, chosen = active;
  function start() {
    if (moving) return;
    if (previous && previous !== active && !reduced.matches && desktop.matches) {
      place(previous);
      previous = null;
      moving = true;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        route.classList.add("is-moving");
        place(chosen);
        setTimeout(() => { moving=false; place(chosen); }, 480);
      }));
    } else { previous=null; place(chosen); requestAnimationFrame(() => route.classList.add("is-moving")); }
  }
  // Prevent a fallback-font layout from making the route jump between labels.
  if (document.fonts?.ready) document.fonts.ready.then(start); else start();
  const update = () => { if (!moving && !previous) place(chosen); };
  window.addEventListener("resize", update);
  window.addEventListener("pageshow", event => {
    if (event.persisted) { chosen=active; update(); }
  });
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(update);
    observer.observe(nav);
    links.forEach(link => observer.observe(link));
  }

  links.forEach(link => link.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || (link.target && link.target !== "_self")) return;
    if (chapter(link) === chapter(active)) return;
    rememberChapter(link.href);
    chosen=link;
    route.classList.add("is-moving");
    place(chosen);
  }));
});
/* Cross-chapter keyboard navigation for the live, non-deck chapters. */
document.addEventListener("DOMContentLoaded",()=>{
  if(document.querySelector(".deck[data-slides]"))return;
  const page=location.pathname.split("/").pop();
  const routes={
    "cut.html":{prev:"history.html#last",next:"archaeology.html",last:"#motion"},
    "archaeology.html":{prev:"cut.html#last",next:"participate.html",last:"#about-data"},
    "participate.html":{prev:"archaeology.html#last",last:"#public-participation"}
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