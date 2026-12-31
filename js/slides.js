// Continuous vertical presentation, with keyboard navigation to exact slide positions.
(function () {
  const deck = document.querySelector(".deck[data-slides]");
  if (!deck) return;
  document.body.classList.add("deck-page");

  const slides = [];
  let current = 0, target = null, frame = 0, settleTimer = 0, scrollAnimation = 0;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let viewportHeight = 0;
  let metroMap = null, mapIndex = -1, restoreStage = null;
  let tama=null,tamaIndex=-1;
  let chapterBreadcrumb = null, researchRevealUntil = 0, zoomBusy = false, zoomQueued = 0, mapView=-1, mapStack=null, mapWheelUntil=0;
  let metroNav = null, stationMap = null, stationIndex = -1, heritageMap = null, heritageIndex = -1, openingLayer=null, openingWord=null, introBusy=false, openingCursor=null, openingPointer=null, queuedIntroStep=0;

  const tabs = [...document.querySelectorAll(".site-nav a")];
  const here = tabs.findIndex((a) => a.getAttribute("aria-current") === "page");
  const nextTab = here >= 0 ? tabs[here + 1] : undefined;

  fetch(deck.dataset.slides)
    .then((r) => { if (!r.ok) throw new Error("slides"); return r.json(); })
    .then((data) => init(data.slides, data.tab))
    .catch(() => { deck.textContent = "לא ניתן לטעון את המצגת."; });

  function init(list, tab) {
    if (!list.length) return;
    if(tab==="metro"){const byPage=new Map(list.map(s=>[Number(s.page),s]));const order=[1,4,3,5,6,2,7,8];if(order.every(p=>byPage.has(p))){list=order.map(p=>byPage.get(p));list.splice(2,0,{kind:"research-description",page:0});}}
    const fromHash = parseInt(location.hash.slice(1), 10);
    const start = location.hash==="#last" ? list.length-1 : fromHash >= 1 && fromHash <= list.length ? fromHash - 1 : 0;
    list.forEach((s, i) => {
      if(s.kind==="research-description"){
        const section=document.createElement("section");section.className="deck-slide-frame metro-research-description";section.dir="rtl";
        const text=document.createElement("p");text.className="metro-research-statement";
        text.textContent="המטרו הוא מערכת רכבות תת קרקעית המתוכננת לחבר בין ערים במרכז הארץ, לקצר את זמני הנסיעה ולהשפיע על ההתפתחות העירונית במטרופולין תל אביב וסביבתו.";
        const frame=document.createElement("div");frame.className="metro-research-final-frame";frame.setAttribute("aria-hidden","true");
        const poster=document.createElement("img");poster.className="deck-slide";poster.alt="";poster.src=list.find(s=>Number(s.page)===4)?.src||"images/slides/metro/04.webp";
        frame.append(poster);addMetroTitleMask(frame,poster.src,3);
        section.append(frame,text);deck.append(section);slides.push(section);return;
      }
      const img = document.createElement("img");
      img.className = "deck-slide";
      img.alt = s.alt || "";
      img.decoding = "async";
      img.loading = Math.abs(i - start) < 2 ? "eager" : "lazy";
      img.draggable = false;
      img.src = s.src;
      img.style.backgroundColor = s.bg || "#fff"; if(tab==="history" && Number(s.page)===17){img.classList.add("history-origin-map");}
      if (tab === "history" && /\/63\.webp$/.test(s.src)) {
        heritageMap=setupHeritageMap(s.src); heritageIndex=i;
        deck.appendChild(heritageMap.section);slides.push(heritageMap.section);
      } else if (tab === "metro" && /\/06\.webp$/.test(s.src)) {
        const section = setupMetroImpact();
        deck.appendChild(section);
        slides.push(section);
      } else if (tab === "metro" && /\/02\.webp$/.test(s.src)) {
        const wrap = document.createElement("div");
        wrap.className = "deck-slide-frame";
        wrap.appendChild(img);
        deck.appendChild(wrap);
        slides.push(wrap);
        mapIndex = i;
        metroMap = setupMetroMap(wrap);
        addMetroTitleMask(wrap, s.src, Number(s.page)-1);
        addMetroResearchCopy(wrap);
      } else if (tab === "metro" && Number(s.page)===5) {
        const section=metroEditorial(s.src,Number(s.page)-1);
        deck.appendChild(section);slides.push(section);
      } else if (tab === "metro" && [3,7,8].includes(Number(s.page))) {
        const section = metroEditorial(s.src, Number(s.page)-1);
        deck.appendChild(section);
        slides.push(section);
        if(Number(s.page)===8){setupRamlaStationOverview(section);}
      } else if (tab === "metro") {
        const wrap = document.createElement("div");
        wrap.className = "deck-slide-frame";
        wrap.appendChild(img);
        if(i===0){
          const startButton=document.createElement("button");
          startButton.type="button";startButton.className="metro-cover-start";startButton.setAttribute("aria-label","התחלת הסיור");
          startButton.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
          startButton.addEventListener("click",()=>{goTo(1);deck.focus({preventScroll:true});});
          wrap.appendChild(startButton);
          addCoverTitleMotion(wrap,s.src);
        }
        addMetroTitleMask(wrap, s.src, Number(s.page)-1);
        if(Number(s.page)===4) {
          wrap.classList.add("metro-research-film");
          wrap.setAttribute("aria-label","המטרו והעיר");
          if(s.video){
            const video=document.createElement("video");video.className="deck-slide";
            video.src=s.video;video.poster=s.src;video.controls=true;video.playsInline=true;video.preload="metadata";
            img.replaceWith(video);wrap.querySelector(".metro-title-mask")?.remove();
            video.addEventListener("ended",()=>{
              const finalFrame=slides[i+1]?.querySelector(".metro-research-final-frame");
              if(finalFrame&&video.videoWidth&&video.videoHeight){
                try{
                  const canvas=document.createElement("canvas");canvas.width=video.videoWidth;canvas.height=video.videoHeight;
                  canvas.getContext("2d").drawImage(video,0,0);
                  finalFrame.querySelector("img").src=canvas.toDataURL("image/png");
                  finalFrame.querySelector(".metro-title-mask")?.remove();
                }catch(err){console.warn("Could not capture final video frame",err);}
              }
              if(current===i)goTo(i+1,true);
            });
          }
        }
        deck.appendChild(wrap);
        slides.push(wrap);
      } else {
        const frame = tab==="history"&&Number(s.page)===17 ? (()=>{const box=document.createElement("div");box.className="deck-slide-frame history-origin-frame";box.append(img);return box;})() : wrapResearchHeading(img, s.page, tab);
        const responsive=tab==="history"&&window.StudioMobile?window.StudioMobile.historyFrame(frame,s,studioSlideTitle(tab,s.page)):frame; deck.appendChild(responsive); slides.push(responsive);
      }
    });

    if (tab === "metro") {
      deck.classList.add("metro-deck"); if(mapIndex>=0&&slides[mapIndex+2]){mapStack=document.createElement("div");mapStack.className="deck-slide-frame metro-map-stack";slides[mapIndex].before(mapStack);for(let j=mapIndex;j<=mapIndex+2;j++){mapStack.append(slides[j]);slides[j].classList.add("metro-map-state");}mapView=mapIndex;slides[mapView].classList.add("is-map-view");installMapTargets();}
      metroNav = document.createElement("nav");
      metroNav.className = "metro-section-nav";
      metroNav.setAttribute("aria-label", "נושאי פרק המטרו");
      const names = ["המטרו והעיר","נושא המחקר","תמ״א 70 ועקרונותיה","התנגדויות לתכנית","השפעה","המטרו בקנה מידה ארצי","רמלה","תחנת רמלה מרכז"];
      names.forEach((name,i) => {
        const button = document.createElement("button");
        button.type = "button"; button.textContent = name; button.dataset.sectionIndex = String(i+1);
        button.addEventListener("click", () => { metroMap?.clear(); stationMap?.clear(); goTo(i+1); deck.focus({preventScroll:true}); });
        metroNav.appendChild(button);
      });
      const requestedNav = new URLSearchParams(location.search).get("nav");
      const navVariant = ["vertical","horizontal","compact","breadcrumb"].includes(requestedNav) ? requestedNav : "breadcrumb";
      document.body.dataset.metroNav = navVariant;
      if (navVariant === "breadcrumb") {
        const breadcrumb=document.createElement("div");
        breadcrumb.className="metro-breadcrumb";
        const trigger=document.createElement("button");
        trigger.type="button"; trigger.className="metro-breadcrumb-toggle";
        trigger.setAttribute("aria-expanded","false"); trigger.setAttribute("aria-controls","metro-breadcrumb-sections");
        trigger.innerHTML='<span class="metro-breadcrumb-parent">המטרו</span><span class="metro-breadcrumb-separator" aria-hidden="true">/</span><span class="metro-breadcrumb-current">נושא המחקר</span><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 4.5 6 8 9.5 4.5" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        metroNav.id="metro-breadcrumb-sections"; metroNav.hidden=true;
        const closeMenu=()=>{metroNav.hidden=true;trigger.setAttribute("aria-expanded","false");};
        trigger.addEventListener("click",()=>{const open=metroNav.hidden; metroNav.hidden=!open;trigger.setAttribute("aria-expanded",String(open));});
        metroNav.addEventListener("click",e=>{if(e.target.closest("button"))closeMenu();});
        document.addEventListener("click",e=>{if(!breadcrumb.contains(e.target))closeMenu();});
        document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!metroNav.hidden){closeMenu();trigger.focus({preventScroll:true});e.preventDefault();}});
        breadcrumb.append(trigger,metroNav);
        document.querySelector(".site-header .container").prepend(breadcrumb);
      } else if (navVariant === "horizontal") deck.before(metroNav);
      else document.body.appendChild(metroNav);
      openingLayer=document.createElement("div");openingLayer.className="metro-full-hero";openingLayer.hidden=true;
      const copy=slides[0].cloneNode(true);copy.querySelector("#metro-cover-title-only")?.setAttribute("id","metro-cover-title-hero");
      copy.querySelector(".metro-cover-moving-title image")?.setAttribute("clip-path","url(#metro-cover-title-hero)");
      copy.querySelector(".metro-cover-title-motion")?.setAttribute("preserveAspectRatio","xMidYMid meet");
      openingWord=copy.querySelector(".metro-cover-moving-title");
      const arrow=copy.querySelector(".metro-cover-start");
      arrow.innerHTML='<svg viewBox="0 0 38 122" aria-hidden="true"><path d="M8 8V50Q8 57 12 61L22 71Q26 75 26 82V113M19 106l7 7 7-7" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8" cy="8" r="4" fill="#1d1d1d" stroke="currentColor" stroke-width="2"/></svg>';
      arrow.addEventListener("click",()=>{enterMetroSite(false);deck.focus({preventScroll:true});});
      openingLayer.appendChild(copy);document.body.appendChild(openingLayer);
      openingCursor=document.querySelector(".metro-demo-cursor")?.cloneNode(true);
      if(openingCursor){openingCursor.classList.add("metro-opening-cursor");openingCursor.classList.remove("moving");openingCursor.hidden=true;document.body.appendChild(openingCursor);}
      const rememberPointer=e=>{if(e.pointerType!=="mouse")return;openingPointer={x:e.clientX,y:e.clientY};if(e.type==="pointermove"&&openingCursor&&!openingCursor.hidden){openingCursor.hidden=true;document.body.classList.remove("metro-cursor-simulated");}};
      document.addEventListener("pointerover",rememberPointer,{passive:true,capture:true});
      document.addEventListener("pointermove",rememberPointer,{passive:true,capture:true});
      const positionArrow=()=>{const scale=Math.min(innerWidth/1366,innerHeight/768);arrow.style.left=((innerWidth-1366*scale)/2+129*scale)+"px";arrow.style.top=((innerHeight-768*scale)/2+686*scale)+"px";};
      positionArrow();window.addEventListener("resize",positionArrow);
    }

    if (tab !== "metro" && (tab === "history" || tab === "settling")) {
      const chapterName=tab==="history"?"היסטוריה":"התמקמות";
      const items=list.map((slide,i)=>({...studioSlideTitle(tab,slide.page),index:i}));
      chapterBreadcrumb=window.createStudioBreadcrumb(chapterName,items,i=>{goTo(i);deck.focus({preventScroll:true});});
    }
    tamaIndex=slides.findIndex(s=>s.classList.contains("metro-editorial-3"));
    if(tab==="metro"&&tamaIndex>=0)tama=setupTama(slides[tamaIndex]);
    window.StudioMobile?.bindNavigation(step);
    deck.tabIndex = 0;
    viewportHeight = deck.clientHeight;
    goTo(start, true, true);
    try{if(tab==="metro"&&start===mapIndex+2&&sessionStorage.getItem("studio-site-zoom-back")==="1"){sessionStorage.removeItem("studio-site-zoom-back");zoomToSite(-1);}}catch(_){}
    deck.focus({ preventScroll: true });
    bind();
    if ("ResizeObserver" in window) {
      new ResizeObserver(() => {
        const height = deck.clientHeight;
        if (height && height !== viewportHeight) {
          viewportHeight = height;
          goTo(target ?? current, true, true);
        }
      }).observe(deck);
    }
  }

  function clamp(i) {
    return Math.max(0, Math.min(slides.length - 1, i));
  }

  function slideTop(i) {
    const slide=slides[clamp(i)];
    return slide ? deck.scrollTop + slide.getBoundingClientRect().top - deck.getBoundingClientRect().top : 0;
  }
  function nearest() {
    if(!slides.length)return 0;
    const top=deck.getBoundingClientRect().top;
    let best=0,distance=Infinity;
    slides.forEach((slide,i)=>{if(mapStack&&i>=mapIndex&&i<=mapIndex+2&&i!==mapView)return;const d=Math.abs(slide.getBoundingClientRect().top-top);if(d<distance){distance=d;best=i;}});
    return best;
  }

  function enterMetroSite(simulate=true) {
    if(introBusy)return;
    if(!openingLayer||reducedMotion.matches){goTo(1,true);return;}
    introBusy=true;queuedIntroStep=0;
    openingLayer.hidden=false;openingLayer.style.transform="translateY(0)";
    openingWord?.setAttribute("transform","translate(0 0)");
    const arrow=openingLayer.querySelector(".metro-cover-start");
    if(simulate&&openingCursor){
      const r=arrow.getBoundingClientRect(),dest={x:r.left+r.width*.64,y:r.top+r.height*.78};
      const start=openingPointer||{x:innerWidth*.53,y:innerHeight*.45};
      const duration=Math.max(620,Math.min(1100,560+Math.hypot(dest.x-start.x,dest.y-start.y)*.55));
      openingCursor.classList.remove("moving");openingCursor.hidden=false;document.body.classList.add("metro-cursor-simulated");
      openingCursor.style.left=start.x+"px";openingCursor.style.top=start.y+"px";
      openingCursor.style.setProperty("--cursor-travel",duration+"ms");openingCursor.getBoundingClientRect();openingCursor.classList.add("moving");
      openingCursor.style.left=dest.x+"px";openingCursor.style.top=dest.y+"px";
      setTimeout(()=>{arrow.classList.add("demo-hover");setTimeout(()=>{arrow.classList.add("demo-click");setTimeout(()=>runOpeningReveal(arrow),150);},200);},duration);
    }else runOpeningReveal(arrow);
  }
  function runOpeningReveal(arrow) {
    goTo(1,true);
    const wordAnim=openingWord?.animate([{transform:"translateY(0px)",opacity:1},{transform:"translateY(-260px)",opacity:0}],{duration:1320,easing:"cubic-bezier(.4,0,.6,1)",fill:"forwards"});
    const art=openingLayer.querySelector(".deck-slide-frame");
    const artAnimation=art.animate([{opacity:1,transform:"translateY(0)"},{opacity:0,transform:"translateY(-5%)"}],{duration:1250,easing:"cubic-bezier(.4,0,.6,1)",fill:"forwards"});
    const animation=openingLayer.animate([{opacity:1,backgroundColor:"#1d1d1d"},{offset:.57,opacity:1,backgroundColor:"#fff"},{opacity:0,backgroundColor:"#fff"}],{duration:2300,easing:"cubic-bezier(.4,0,.6,1)",fill:"forwards"});
    animation.finished.catch(()=>{}).finally(()=>{
      openingLayer.hidden=true;animation.cancel();artAnimation.cancel();wordAnim?.cancel();
      arrow.classList.remove("demo-hover","demo-click");
      const finish=()=>{if(openingCursor){openingCursor.hidden=true;openingCursor.classList.remove("moving");}document.body.classList.remove("metro-cursor-simulated");introBusy=false;coverMotion();deck.focus({preventScroll:true});const pending=queuedIntroStep;queuedIntroStep=0;if(pending)step(pending);};
      if(openingCursor&&!openingCursor.hidden&&openingPointer){const r=openingCursor.getBoundingClientRect(),dur=Math.max(420,Math.min(750,390+Math.hypot(openingPointer.x-r.left,openingPointer.y-r.top)*.45));openingCursor.classList.remove("moving");openingCursor.style.left=r.left+"px";openingCursor.style.top=r.top+"px";openingCursor.style.setProperty("--cursor-travel",dur+"ms");openingCursor.getBoundingClientRect();openingCursor.classList.add("moving");openingCursor.style.left=openingPointer.x+"px";openingCursor.style.top=openingPointer.y+"px";setTimeout(finish,dur+25);}else finish();
    });
  }
  function coverMotion() {
    if(!metroNav)return;
    const p=Math.max(0,Math.min(1,deck.scrollTop/(deck.clientHeight||1)));
    const progress=reducedMotion.matches?0:p;
    if(openingLayer&&!introBusy){openingLayer.hidden=p>=.999;openingLayer.style.transform="translateY("+(-100*p)+"%)";openingWord?.setAttribute("transform","translate(0 "+(-140*progress)+")");}
    deck.style.setProperty("--cover-reveal",String(Math.max(0,Math.min(.9,(progress-.12)/.82))));
    deck.querySelector(".metro-cover-moving-title")?.setAttribute("transform","translate(0 "+(-140*progress)+")");
  }
  function update(i, noHash = false) {
    coverMotion();
    if(current===tamaIndex&&i!==current)tama?.clear();
    if(i===tamaIndex&&current===i+1&&!noHash)tama?.last();
    if (current === mapIndex && i !== mapIndex) metroMap?.clear();
    if (current === stationIndex && i !== stationIndex) stationMap?.clear();
    if(current===heritageIndex&&i!==heritageIndex)heritageMap?.clear();
    if(current!==i)slides[current]?.querySelector("video")?.pause();
    current = clamp(i); window.StudioMobile?.update(current,slides.length,current===0&&location.pathname.endsWith("/metro.html"),false); if(mapStack&&current>=mapIndex&&current<=mapIndex+2){mapView=current;for(let j=mapIndex;j<=mapIndex+2;j++){slides[j].classList.toggle("is-map-view",j===mapView);slides[j].setAttribute("aria-hidden",String(j!==mapView));}}
    chapterBreadcrumb?.update(current);
    if(metroNav)document.body.classList.toggle("metro-cover-theme",current===0);
    if (document.body.dataset.metroNav==="breadcrumb") {
      const label=document.querySelector(".metro-breadcrumb-current");
      const entry=metroNav?.querySelector('[data-section-index="'+current+'"]');
      if(label && entry)label.textContent=entry.textContent;
    }
    metroNav?.querySelectorAll("button").forEach((button,k) => {
      if (Number(button.dataset.sectionIndex) === current) button.setAttribute("aria-current","location");
            else button.removeAttribute("aria-current");
      if (document.body.dataset.metroNav === "compact") {
        const sectionIndex = Number(button.dataset.sectionIndex);
        button.hidden = Math.abs(sectionIndex - Math.max(1,current)) > 1;
      }
    });

    slides.forEach((slide, k) => {
      if (k === current) slide.setAttribute("aria-current", "true");
      else slide.removeAttribute("aria-current");
    });
    if (!noHash && location.hash !== "#" + (current + 1)) {
      history.replaceState(null, "", "#" + (current + 1));
    }
  }

  function goTo(i, instant = false, noHash = false, enterStage = null) {
    i = clamp(i);
    if(slides[current]?.classList.contains("metro-research-film")&&slides[i]?.classList.contains("metro-research-description")){instant=true;researchRevealUntil=performance.now()+1000;}
    clearTimeout(settleTimer);
    cancelAnimationFrame(scrollAnimation); scrollAnimation = 0;
    restoreStage = enterStage;
    if (instant || reducedMotion.matches || Math.abs(deck.scrollTop - slideTop(i)) < 1) {
      target = null;
      deck.scrollTo({ top: slideTop(i), behavior: "instant" });
      update(i, noHash);
      if (restoreStage !== null && i === mapIndex) metroMap?.show(restoreStage);
      restoreStage = null;
      return;
    }
    target = i;
    const startY = deck.scrollTop, endY = slideTop(i);
    const distance = Math.abs(endY - startY);
    const duration = Math.min(1500, 920 + Math.max(0, distance / deck.clientHeight - 1) * 100);
    const startTime = performance.now();
    const tick = now => {
      const t = Math.min(1, (now - startTime) / duration);
      // A person eases into the wheel movement, then decelerates before settling.
      const ease = t < .5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2)/2;
      deck.scrollTo({top: startY + (endY - startY) * ease, behavior: "instant"});
      if(metroNav)document.body.classList.toggle("metro-cover-theme",nearest()===0);
      coverMotion();
      if (t < 1) scrollAnimation = requestAnimationFrame(tick);
      else {
        scrollAnimation = 0;
        deck.scrollTo({top: endY, behavior: "instant"});
        settle();
      }
    };
    scrollAnimation = requestAnimationFrame(tick);
  }

  function settle() {
    target = null;
    const wanted = restoreStage;
    restoreStage = null;
    update(nearest());
    if (wanted !== null && current === mapIndex) metroMap?.show(wanted);
  }

  function zoomToRamla(direction=1){
    if(zoomBusy)return;
    const national=slides[mapIndex],city=slides[mapIndex+1];
    if(!national||!city?.classList.contains("metro-city-selection"))return;
    if(reducedMotion.matches){goTo(direction>0?mapIndex+1:mapIndex,true,false,direction<0?2:null);return;}
    zoomBusy=true;
    if(direction<0){goTo(mapIndex,true);metroMap?.clear();}
    const svg=national.querySelector(".metro-map-hotspots");
    const path=svg?.querySelector(".metro-route-hitpath");
    if(!svg||!path){zoomBusy=false;goTo(direction>0?mapIndex+1:mapIndex,true,false,direction<0?2:null);return;}
    // Register the two maps using the west and central stations of Ramla.
    // Source coordinates measured from the original national artwork; target
    // coordinates measured in the original city/station artwork.
    const nr=svg.getBoundingClientRect();
    const citySvg=city.querySelector(".ramla-aligned-map");
    const cityR=city.getBoundingClientRect();
    const cityMatrix=citySvg.getScreenCTM();
    const ref=[{x:1430.06,y:1159.81,tx:444,ty:209},{x:1499.97,y:1186.71,tx:747,ty:330}];
    const desired=ref.map(p=>{const q=citySvg.createSVGPoint();q.x=p.tx;q.y=p.ty;const xy=q.matrixTransform(cityMatrix);return {x:xy.x-cityR.left+nr.left,y:xy.y-cityR.top+nr.top};});
    const ddx=ref[1].x-ref[0].x,ddy=ref[1].y-ref[0].y;
    const k=((desired[1].x-desired[0].x)*ddx+(desired[1].y-desired[0].y)*ddy)/(ddx*ddx+ddy*ddy);
    const tx=(desired[0].x+desired[1].x-k*(ref[0].x+ref[1].x))/2;
    const ty=(desired[0].y+desired[1].y-k*(ref[0].y+ref[1].y))/2;
    const originalBox=svg.getAttribute("viewBox").split(/\s+/).map(Number);
    const baseScale=Math.min(nr.width/originalBox[2],nr.height/originalBox[3]);
    const bw=nr.width/baseScale,bh=nr.height/baseScale;
    const start=[originalBox[0]+(originalBox[2]-bw)/2,originalBox[1]+(originalBox[3]-bh)/2,bw,bh],scale=k/baseScale;
    const finalW=nr.width/k,finalH=nr.height/k;
    const end=[(nr.left-tx)/k,(nr.top-ty)/k,finalW,finalH];
    national.classList.add("metro-zooming");
    const NS="http://www.w3.org/2000/svg",make=(tag,attrs={})=>{const n=document.createElementNS(NS,tag);for(const [key,val] of Object.entries(attrs))n.setAttribute(key,val);return n;};
    const layer=make("g",{class:"ramla-camera-art"});
    const gscale=cityMatrix.a/k,gx=(cityMatrix.e-cityR.left+nr.left-tx)/k,gy=(cityMatrix.f-cityR.top+nr.top-ty)/k;
    layer.setAttribute("transform","translate("+gx+" "+gy+") scale("+gscale+")");
    const defs=make("defs"),filter=make("filter",{id:"ramla-exact-outline",x:"0",y:"0",width:"100%",height:"100%"});
    filter.append(make("feMorphology",{in:"SourceAlpha",operator:"erode",radius:"2.5",result:"inside"}),make("feComposite",{in:"SourceAlpha",in2:"inside",operator:"out",result:"rim"}),make("feFlood",{"flood-color":"#292421",result:"ink"}),make("feComposite",{in:"ink",in2:"rim",operator:"in"}));defs.append(filter);layer.append(defs);
    const aerial=make("image",{href:"images/slides/metro/ramla-context-source.png",x:104,y:54,width:1104,height:622});
    const outline=make("image",{href:"images/slides/metro/08-map-transparent.png",x:0,y:0,width:1366,height:768,filter:"url(#ramla-exact-outline)"});
    const label=make("text",{x:1460,y:1196,"text-anchor":"middle","font-family":"Georgia,serif","font-size":"10",fill:"#292421"});label.textContent="Ramla";layer.append(aerial,outline);
    const originals=[...svg.children].filter(n=>n.tagName.toLowerCase()!=="defs");svg.append(layer,label);
    const duration=2200;
    const smooth=(lo,hi,x)=>{let a=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));return a*a*(3-2*a);};
    const paint=p=>{
      const t=smooth(0,1,p),zoom=Math.pow(scale,t),w=start[2]/zoom,h=start[3]/zoom;
      const fx=gx+gscale*640,fy=gy+gscale*380;const ax=(fx-start[0])/start[2],ay=(fy-start[1])/start[3],bx=(fx-end[0])/end[2],by=(fy-end[1])/end[3];
      svg.setAttribute("viewBox",[fx-(ax+(bx-ax)*t)*w,fy-(ay+(by-ay)*t)*h,w,h].join(" ")); label.style.opacity=String(smooth(.30,.52,p)*(1-smooth(.60,.83,p)));
      originals.forEach(n=>n.style.opacity=String(1-smooth(.20,.65,p)));
      outline.style.opacity=String(smooth(.08,.40,p)*(1-smooth(.86,1,p)));
      aerial.style.opacity=String(smooth(.57,.96,p));
    };
    let raf=0;const begin=performance.now();
    const tick=now=>{
      const q=Math.min(1,(now-begin)/duration);paint(direction>0?q:1-q);
      if(q<1){raf=requestAnimationFrame(tick);return;}
      if(direction>0){goTo(mapIndex+1,true);city.classList.add("metro-city-copy-reveal");setTimeout(()=>city.classList.remove("metro-city-copy-reveal"),500);}
      layer.remove();label.remove();originals.forEach(n=>n.style.opacity="");svg.setAttribute("viewBox",originalBox.join(" "));national.classList.remove("metro-zooming");
      if(direction<0)metroMap?.show(2);
      zoomBusy=false;const queued=zoomQueued;zoomQueued=0;if(queued)step(queued);
    };
    paint(direction>0?0:1);raf=requestAnimationFrame(tick);
  }
  function setupTama(section){
    const svg=section.querySelector(".metro-graphic");
    svg.setAttribute("role","group");
    const cursor=document.querySelector(".metro-demo-cursor").cloneNode(true);
    cursor.hidden=true;
    cursor.style.setProperty("--cursor-travel","320ms");
    document.body.append(cursor);
    // Trace the original dashed boundaries and the dimension lines below them.
    const contours=[
      "M434 308L444 312 451 307 483 308 504 317 495 338 495 345 504 350 503 375 476 376 476 380 451 379 451 370 427 365 428 350 434 349Z",
      "M398 263L477 254 529 264 540 292 550 299 548 312 555 315 555 350 567 353 566 371 546 370 534 407 516 406 511 417 502 417 501 429 444 428 400 407 390 398 379 363 380 335 367 334 368 302 384 304 385 288 394 278Z",
      "M314 182L340 181 341 171 371 174 372 163 445 150 446 155 511 164 514 137 551 156 570 159 569 177 597 178 610 186 606 208 623 213 617 248 645 251 645 274 637 276 635 292 653 296 651 430 641 432 637 460 626 484 590 476 585 493 572 490 567 505 560 507 549 495 537 511 517 516 481 507 476 519 446 521 389 506 362 490 351 495 332 486 311 465 311 447 296 430 298 415 288 411 285 387 274 369 275 326 281 290 293 270 302 237 315 215Z"
    ];
    const points=[[466,322],[467,279],[468,211]];
    const bands=["M435 622H495V694H435Z","M375 592H435V694H375Z M495 592H554V694H495Z","M275 609H375V694H275Z M554 609H655V694H554Z"];
    const layer=document.createElementNS(svg.namespaceURI,"g");
    layer.setAttribute("transform","scale(1.0691) translate(52.75 -75.19)");
    svg.append(layer);
    let stage=-1,timer;
    const zones=contours.map((d,i)=>{
      const path=document.createElementNS(svg.namespaceURI,"path");
      path.setAttribute("d",d+(i?contours[i-1]:"")+bands[i]);
      path.setAttribute("fill-rule","evenodd");
      path.setAttribute("tabindex","0");
      path.setAttribute("role","button");
      path.setAttribute("aria-label",["ליבה","טבעת ראשונה","טבעת שנייה"][i]);
      path.setAttribute("aria-pressed","false");
      path.classList.add("tama-zone");
      layer.append(path);
      path.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse"&&cursor.hidden&&target===null&&current===tamaIndex)show(i)});
      path.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse"&&cursor.hidden)clear()});
      path.addEventListener("click",()=>show(i));
      path.addEventListener("focus",()=>show(i));
      path.addEventListener("blur",clear);
      path.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();show(i)}});
      return path;
    });
    function mark(i){zones.forEach((z,k)=>z.setAttribute("aria-pressed",String(i===k)))}
    function stop(){
      clearTimeout(timer);
      if(!cursor.hidden){cursor.hidden=true;document.body.classList.remove("metro-cursor-simulated")}
    }
    function clear(){stop();stage=-1;mark(-1)}
    function show(i,animate=false){
      stage=i;
      clearTimeout(timer);
      if(!animate||reducedMotion.matches||window.StudioMobile?.isPhone()){stop();mark(i);return}
      const to=new DOMPoint(...points[i]).matrixTransform(layer.getScreenCTM());
      if(cursor.hidden){
        cursor.classList.remove("moving");
        cursor.style.left=(openingPointer?.x??to.x+85)+"px";
        cursor.style.top=(openingPointer?.y??to.y+50)+"px";
        cursor.hidden=false;
        cursor.getBoundingClientRect();
        cursor.classList.add("moving");
        document.body.classList.add("metro-cursor-simulated");
      }
      cursor.style.left=to.x+"px";
      cursor.style.top=to.y+"px";
      timer=setTimeout(()=>mark(i),320);
    }
    document.addEventListener("pointermove",e=>{
      if(cursor.hidden||e.pointerType!=="mouse")return;
      clear();
      const i=zones.indexOf(e.target);
      if(i>=0)show(i);
    },{passive:true});
    window.addEventListener("resize",clear);
    return {clear,last:()=>show(2,true),step(d){
      const next=stage+d;
      if(next<0||next>=zones.length){clear();return false}
      show(next,true);return true;
    }};
  }
  function installMapTargets(){
    const NS="http://www.w3.org/2000/svg",makePath=(attrs)=>{const n=document.createElementNS(NS,"path");for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
    const national=slides[mapIndex].querySelector(".metro-map-hotspots");
    // City alpha boundary registered to the same two stations as zoomToRamla.
    const ramla=makePath({d:"M1470.9,1131.7 1472.0,1132.0 1472.0,1134.3 1476.6,1135.2 1479.6,1132.2 1481.5,1132.4 1477.6,1140.9 1481.0,1142.6 1487.0,1132.2 1494.3,1136.3 1494.8,1135.0 1498.7,1135.7 1508.6,1140.3 1508.1,1141.6 1512.3,1144.2 1515.3,1140.7 1518.0,1142.3 1517.8,1143.9 1522.4,1146.2 1526.1,1142.8 1536.4,1151.1 1540.1,1152.7 1539.0,1155.9 1542.2,1157.7 1539.7,1162.1 1539.7,1164.4 1549.5,1169.0 1558.3,1171.5 1560.4,1170.6 1567.5,1174.1 1566.3,1177.3 1565.0,1177.7 1566.3,1181.2 1564.3,1185.1 1562.2,1186.7 1560.1,1186.7 1558.5,1189.0 1556.4,1189.0 1557.1,1186.9 1555.1,1186.7 1554.4,1189.7 1553.2,1190.2 1553.2,1194.3 1551.8,1195.7 1550.5,1194.3 1547.7,1194.5 1547.0,1198.7 1565.6,1202.1 1566.8,1204.7 1563.8,1207.4 1564.5,1212.9 1566.1,1214.3 1572.8,1214.8 1569.3,1229.0 1574.2,1231.3 1574.2,1232.3 1570.7,1243.8 1571.4,1245.4 1567.7,1261.0 1566.6,1261.5 1558.5,1257.3 1552.3,1257.6 1551.8,1261.5 1542.0,1259.4 1540.3,1259.2 1540.3,1260.8 1537.6,1260.8 1537.1,1262.4 1513.2,1262.2 1501.9,1260.1 1495.5,1257.3 1466.3,1240.3 1464.2,1238.9 1464.9,1236.9 1452.0,1230.4 1443.5,1227.4 1389.9,1218.0 1370.6,1212.7 1385.8,1199.4 1385.6,1196.1 1389.9,1191.5 1394.8,1182.3 1394.5,1179.1 1397.3,1179.8 1400.3,1173.8 1416.8,1158.9 1428.6,1139.8 1433.4,1139.8Z",class:"metro-map-zoom-target","aria-label":"רמלה",role:"button",tabindex:"0"});
    national.append(ramla);
    const triggerRamla=()=>{if(zoomBusy)return;metroMap.clear();zoomToRamla(1);};
    ramla.addEventListener("click",e=>{e.stopPropagation();triggerRamla();});ramla.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();triggerRamla();}});
    const station=slides[mapIndex+2];
    const site=station.querySelector(".ramla-overview-ring.selected");
    site.classList.add("metro-site-zoom-target");site.setAttribute("role","button");site.setAttribute("tabindex","0");site.setAttribute("aria-label","התמקמות במתחם רמלה מרכז");
    const triggerSite=()=>zoomToSite();
    site.addEventListener("click",e=>{e.stopPropagation();triggerSite();});site.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();triggerSite();}});
    const phoneRoutes=document.createElement("div");phoneRoutes.className="studio-phone-routebar";phoneRoutes.setAttribute("aria-label","בחירת קו מטרו");["M1","M2","M3"].forEach((label,i)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.dataset.route=label;b.setAttribute("aria-pressed","false");b.addEventListener("click",e=>{e.stopPropagation();metroMap.show(i,false);});phoneRoutes.append(b);});const rb=document.createElement("button");rb.type="button";rb.textContent="רמלה ↙";rb.addEventListener("click",triggerRamla);phoneRoutes.append(rb);slides[mapIndex].append(phoneRoutes);for(const file of ["registered-aerial.webp","transport.png"]){const preload=new Image();preload.src="images/slides/settling/"+file;}
  }
  function zoomToSite(direction=1){
    if(zoomBusy)return;
    if(reducedMotion.matches){if(direction>0)window.navigateStudioChapter("settling.html#1");return;}
    const section=slides[mapIndex+2],source=section.querySelector(".metro-graphic"),r=section.getBoundingClientRect(),m=source.getScreenCTM();
    if(!m||!r.width){window.navigateStudioChapter("settling.html#1");return;}
    zoomBusy=true;
    const NS="http://www.w3.org/2000/svg",make=(tag,attrs={})=>{const e=document.createElementNS(NS,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));return e;};
    const camera=make("svg",{class:"metro-site-camera","aria-hidden":"true",preserveAspectRatio:"none"});
    const city=make("image",{href:"images/slides/metro/08-map-transparent.png",width:1366,height:768});
    // Register five corresponding vertices of the original white site contour.
    const refs=[[720,278,1174,510],[803,250,1648,360],[840,299,1844,636],[722,403,1182,1208],[690,388,1001,1100],[747,330,1305,787]];
    const mean=i=>refs.reduce((sum,p)=>sum+p[i],0)/refs.length,ax=mean(0),ay=mean(1),bx=mean(2),by=mean(3);
    let dot=0,den=0;for(const p of refs){dot+=(p[0]-ax)*(p[2]-bx)+(p[1]-ay)*(p[3]-by);den+=(p[2]-bx)**2+(p[3]-by)**2;}
    const localScale=dot/den,localX=ax-localScale*bx,localY=ay-localScale*by;
    const defs=make("defs"),cp=make("clipPath",{id:"site-zoom-crop"});cp.append(make("rect",{x:860,y:252,width:1096,height:1064}));defs.append(cp);
    const group=make("g",{transform:"translate("+localX+" "+localY+") scale("+localScale+")"});
    const aerial=make("image",{href:"images/slides/settling/registered-aerial.webp",x:860,y:252,width:1096,height:1064,"clip-path":"url(#site-zoom-crop)"});
    // Blend from the station outwards before revealing the final rectangular crop.
    const blend=make("radialGradient",{id:"site-blend",gradientUnits:"userSpaceOnUse",cx:1305,cy:787,r:900});
    blend.append(make("stop",{offset:".52","stop-color":"white"}),make("stop",{offset:1,"stop-color":"black"}));
    const mask=make("mask",{id:"site-soft-edge",maskUnits:"userSpaceOnUse",x:860,y:252,width:1096,height:1064});
    mask.append(make("rect",{x:860,y:252,width:1096,height:1064,fill:"url(#site-blend)"}));
    defs.append(blend,mask);
    aerial.setAttribute("mask","url(#site-soft-edge)");
    const routes=make("image",{href:"images/slides/settling/transport.png",x:860,y:252,width:1096,height:1064,mask:"url(#site-soft-edge)"});
    group.append(aerial,routes);camera.append(defs,city,group);section.append(camera);
    const phone=window.StudioMobile?.isPortrait();const gutter=phone?12:Math.max(20,Math.min(48,innerWidth*.032)),gap=Math.max(22,Math.min(48,innerWidth*.03)),padding=phone?16:innerHeight*.04;
    const content=r.width-2*gutter,visualW=phone?content:innerWidth<=780?content:content*.72-gap,visualH=phone?Math.min(innerHeight*.45,innerWidth-24,390):r.height-2*padding;
    const fit=Math.min(visualW/1096,visualH/1064);
    const left=gutter+(visualW-1096*fit)/2,top=padding+(visualH-1064*fit)/2;
    const destScale=fit/localScale, destX=left-destScale*(localX+localScale*860),destY=top-destScale*(localY+localScale*252);
    const start=[(r.left-m.e)/m.a,(r.top-m.f)/m.d,r.width/m.a,r.height/m.d];
    const end=[-destX/destScale,-destY/destScale,r.width/destScale,r.height/destScale];
    const smooth=(lo,hi,x)=>{const t=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));return t*t*(3-2*t);};
    const begin=performance.now(),duration=1850;
    const paint=p=>{
      const t=smooth(0,1,p),z=Math.pow(destScale/m.a,t),w=start[2]/z,h=start[3]/z;
      const fx=747,fy=330,ax=(fx-start[0])/start[2],ay=(fy-start[1])/start[3],bx=(fx-end[0])/end[2],by=(fy-end[1])/end[3];
      camera.setAttribute("viewBox",[fx-(ax+(bx-ax)*t)*w,fy-(ay+(by-ay)*t)*h,w,h].join(" "));
      blend.setAttribute("r",350+1300*smooth(.65,.97,p));
      group.style.opacity=String(smooth(.35,.72,p));
      city.style.opacity=String(1-smooth(.74,.99,p));
    };
    const tick=now=>{const q=Math.min(1,(now-begin)/duration);paint(direction>0?q:1-q);if(q<1)requestAnimationFrame(tick);else if(direction>0)window.navigateStudioChapter("settling.html#1");else{camera.remove();zoomBusy=false;const q=zoomQueued;zoomQueued=0;if(q)step(q);}};
    paint(direction>0?0:1);requestAnimationFrame(tick);
  }
  function mapClickCue(node,done){
    if(!node||reducedMotion.matches||window.StudioMobile?.isPhone()){done();return;}
    const r=node.getBoundingClientRect(),original=document.querySelector(".metro-demo-cursor");
    if(!original||!r.width){done();return;}
    zoomBusy=true;
    const cursor=original.cloneNode(true);cursor.hidden=false;cursor.classList.remove("moving");cursor.classList.add("metro-map-click-cursor");document.body.append(cursor);
    const dest={x:r.left+r.width*.50,y:r.top+r.height*.52},from=openingPointer||{x:Math.min(innerWidth-32,dest.x+110),y:Math.max(64,dest.y-60)};
    cursor.style.left=from.x+"px";cursor.style.top=from.y+"px";document.body.classList.add("metro-cursor-simulated");
    cursor.getBoundingClientRect();cursor.style.setProperty("--cursor-travel","360ms");cursor.classList.add("moving");cursor.style.left=dest.x+"px";cursor.style.top=dest.y+"px";
    setTimeout(()=>{node.classList.add("map-clicking");setTimeout(()=>{node.classList.remove("map-clicking");cursor.remove();document.body.classList.remove("metro-cursor-simulated");zoomBusy=false;done();},320);},360);
  }
  function step(d) {
    if(introBusy){queuedIntroStep=d;return;}
    if(zoomBusy){zoomQueued=d;return;}
    const at = target ?? nearest(); if(d<0&&at===0&&target===null&&location.pathname.endsWith("/history.html")){window.navigateStudioChapter("settling.html#5");return;}
    if(metroNav&&at===0&&d>0&&target===null){enterMetroSite();return;}
    if(at===tamaIndex&&tama&&target===null&&tama.step(d))return;
    if (at === mapIndex && metroMap) {
      if (target !== null || metroMap.departing) return;
      if (d > 0 && metroMap.stage < 2) {
        metroMap.show(metroMap.stage + 1);
        return;
      }
      if (d < 0 && metroMap.stage >= 0) {
        if (metroMap.stage === 0) metroMap.depart(() => {});
        else metroMap.show(metroMap.stage - 1);
        return;
      }
      // Keep the visible arrow continuous as it returns to the real pointer
      // before moving out of the interactive slide.
      if(d>0&&slides[at+1]?.classList.contains("metro-city-selection")){metroMap.clear();mapClickCue(slides[mapIndex].querySelector(".metro-map-zoom-target"),()=>zoomToRamla(1));}else metroMap.depart(()=>goTo(at+d));
      return;
    }
    if (d < 0 && mapIndex >= 0 && at === mapIndex + 1) {
      zoomToRamla(-1);
      return;
    }
    if(d>0&&at===mapIndex+1&&slides[at]?.classList.contains("metro-city-selection")){goTo(at+1,true);return;} if(d<0&&at===mapIndex+2&&slides[at-1]?.classList.contains("metro-city-selection")){goTo(at-1,true);return;}
    if(at===heritageIndex&&heritageMap){
      if(target!==null)return;
      if(d>0&&heritageMap.stage<heritageMap.length-1){heritageMap.show(heritageMap.stage+1);return;}
      if(d<0&&heritageMap.stage>=0){if(heritageMap.stage===0)heritageMap.clear();else heritageMap.show(heritageMap.stage-1);return;}
      heritageMap.clear();goTo(at+d);return;
    }
    if (at===stationIndex && stationMap) {
      if(target!==null||stationMap.departing)return;
      if(d>0&&stationMap.stage<2){stationMap.show(stationMap.stage+1);return;}
      if(d<0&&stationMap.stage>=0){if(stationMap.stage===0)stationMap.depart(()=>{});else stationMap.show(stationMap.stage-1);return;}
      stationMap.depart(()=>{if(d>0&&at===slides.length-1){if(nextTab)window.navigateStudioChapter(nextTab.href);}else goTo(at+d);});return;
    }
    if(d>0&&mapStack&&at===mapIndex+2){mapClickCue(slides[at].querySelector(".metro-site-zoom-target"),()=>zoomToSite());return;} if (d > 0 && at === slides.length - 1) {
      if (target === null && nextTab) window.navigateStudioChapter(nextTab.href);
      return;
    }
    goTo(at + d);
  }

  function bind() {
    document.addEventListener("keydown", (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented ||
          e.target.closest?.("input, textarea, select, [contenteditable=true]")) return;
      // על כפתור (למשל אחרי סגירת תפריט) החיצים ממשיכים לדפדף. רווח נשאר להפעלת הכפתור, ובתפריט פתוח לא מדפדפים
      const button=e.target.closest?.("button");
      if(button&&(e.key===" "||button.getAttribute("aria-expanded")==="true"||button.closest(".metro-section-nav, .site-nav"))) return;
      if(e.key==="Escape"&&nearest()===heritageIndex&&heritageMap?.stage>=0){heritageMap.clear();return;}
      if(e.key==="Escape"&&nearest()===stationIndex&&stationMap?.stage>=0){stationMap.clear();return;}
      if (e.key === "Escape" && nearest() === mapIndex && metroMap?.stage >= 0) { metroMap.clear(); return; }
      const map = {
        ArrowLeft: 1, ArrowDown: 1, PageDown: 1, " ": 1,
        ArrowRight: -1, ArrowUp: -1, PageUp: -1,
      };
      if (e.key in map) {
        e.preventDefault();
        if(introBusy&&e.repeat)return;
        if (e.repeat && map[e.key] > 0 && (target ?? nearest()) === slides.length - 1) return;
        step(map[e.key]);
      } else if (e.key === "Home") { e.preventDefault(); goTo(0); }
      else if (e.key === "End") { e.preventDefault(); goTo(slides.length - 1); }
    });

    // Keep the tail of the opening wheel gesture from advancing the next slide.
    let coverWheelUntil=0;
    window.addEventListener("wheel",e=>{
      if(!metroNav)return;
      if(e.ctrlKey)return;
      const now=performance.now();
      const startCover=current===0 && target===null && !introBusy && !zoomBusy;
      if(e.deltaY>0 && (startCover || now<coverWheelUntil)){
        e.preventDefault();
        e.stopPropagation();
        coverWheelUntil=now+220;
        if(startCover)enterMetroSite(false);
        return;
      }
      if(introBusy||zoomBusy){e.preventDefault();e.stopPropagation();return;}
      if(mapStack&&current>=mapIndex&&current<=mapIndex+2&&target===null){e.preventDefault();e.stopPropagation();if(Math.abs(e.deltaY)>3&&performance.now()>mapWheelUntil){mapWheelUntil=performance.now()+650;step(e.deltaY>0?1:-1);}return;}
      if(performance.now()<researchRevealUntil&&e.deltaY>0){e.preventDefault();e.stopPropagation();return;}
      if(e.deltaY>0&&target===null&&slides[current]?.classList.contains("metro-research-film")&&slides[current+1]?.classList.contains("metro-research-description")&&Math.abs(deck.scrollTop-slideTop(current))<18){e.preventDefault();e.stopPropagation();goTo(current+1,true);return;}
    },{passive:false,capture:true});
    // Mouse wheel, touch gestures, and dragging the scrollbar remain native.
    const manual = () => { cancelAnimationFrame(scrollAnimation); scrollAnimation = 0; target = null; restoreStage = null; if (metroMap?.departing) metroMap.clear(); };
    deck.addEventListener("wheel", manual, { passive: true });
    deck.addEventListener("pointerdown", manual, { passive: true });
    deck.addEventListener("scroll", () => {
      coverMotion();
      if (scrollAnimation) return;
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        if (target === null) update(nearest());
        else if (Math.abs(deck.scrollTop - slideTop(target)) < 1) settle();
      });
      clearTimeout(settleTimer);
      settleTimer = setTimeout(settle, 180);
    }, { passive: true });

    // Preserve the existing horizontal swipe shortcut; vertical motion is native.
    let x0 = null, y0 = 0;
    deck.addEventListener("touchstart", (e) => {
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
    }, { passive: true });
    deck.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
    }, { passive: true });
    deck.addEventListener("touchcancel", () => { x0 = null; }, { passive: true });

    window.addEventListener("hashchange", () => {
      const n = parseInt(location.hash.slice(1), 10);
      if (n >= 1 && n <= slides.length) goTo(n - 1, true, true);
    });
  }
})();

// Overlay aligned to the original slide's exact image dimensions. Paths follow the
// visible pink alignments on metro/02.webp, not external or invented geometries.
function setupMetroMap(wrap) {
  const NS = "http://www.w3.org/2000/svg";
  const lines = [
    {
      name: "M1", anchor: [266,819],
      desc: "קו צפון–דרום, מרעננה וכפר סבא לרחובות, רמלה ולוד דרך תל אביב וראשון לציון.",
      source: "https://www.nta.co.il/metro",
      paths: [
        "M550 57 L536 50 L524 49 L518 62 L517 89 L512 115 Q508 130 495 126 L482 121 L443 113 L430 113 L424 121 L399 116 Q392 116 391 129 L388 149 L398 158 L399 172 L398 210 L398 225 L386 244 Q377 271 365 265 L345 263 L320 288 L300 290 Q286 285 284 316 L281 347 L277 377 L263 390 L256 399 L262 421 L264 430 L267 452 L268 470 L262 487 L258 505 L254 523 L253 535 L235 556 L229 580 L207 607 L187 626 L178 652 L173 680 L175 690 L181 718 L205 719 L223 718 L249 736 Q259 742 258 765 L259 786 L266 819 L276 855 L283 902 L276 947 L273 974 L270 997 L280 1023 L294 1052 L306 1082 L311 1096 L322 1127 L330 1157 L331 1168 L325 1177 L310 1190",
        "M398 225 L428 233 L460 238 L502 242 L537 248 Q549 247 549 230 L547 203 L546 161 L540 136 L552 130 L568 136 L602 145 L638 157 L650 153 L664 137 L691 119",
        "M259 786 L271 795 L299 799 L320 808 L325 824 L340 830 L352 840 L365 835 L382 826 L396 837 L397 850 L393 860 L396 870 L397 905 L397 946 L403 958 L435 954 L451 960 L463 970 L484 985 L496 978 L504 965 L523 945 L539 918 L557 879 L559 865 L543 852 L510 846 L497 829",
        "M283 902 L251 896"
      ]
    },
    {
      name: "M2", anchor: [374,479],
      desc: "קו מזרח–מערב, המחבר את חולון ותל אביב עם גבעתיים, רמת גן, בני ברק, גבעת שמואל ופתח תקווה.",
      source: "https://www.nta.co.il/metro/%D7%A7%D7%95-m2/",
      paths: ["M164 651 L162 616 L169 584 L176 552 Q167 532 170 518 L180 510 L195 496 L206 487 L216 491 L235 501 L247 495 L260 488 L275 492 L289 487 L299 480 L315 474 L325 478 L349 484 L375 478 L398 478 L420 486 L437 488 L451 487 L475 482 L478 472 L481 458 L490 450 L498 447 L525 444 L543 442 L553 446 L571 454 L584 461 L593 454 L602 421 Q603 403 590 388 L579 377 L565 370"]
    },
    {
      name: "M3", anchor: [334,656],
      desc: "קו חצי־טבעתי מבת ים וחולון, דרך בקעת אונו ופתח תקווה, ועד הרצליה; מתוכננת גם שלוחה לנתב״ג.",
      source: "https://www.nta.co.il/metro/%D7%A7%D7%95-m3/",
      paths: [
        "M95 722 L109 709 L122 694 L130 684 L144 683 L174 685 L200 690 L230 698 L249 701 L265 698 L280 678 L291 665 L308 657 L334 656 L353 653 L361 649 L378 645 L385 644 L405 649 L417 654 L424 650 L430 622 L428 609 L414 595 L408 580 L414 568 L424 557 L438 555 L451 547 L458 531 L453 519 L449 502 L448 487 L450 473 L459 462 L465 448 L465 435 L460 423 L452 411 L450 400 L459 387 L456 380 Q452 367 435 364 L411 363 L393 357 L376 348 L362 346 L350 339 L350 326 L342 312 L337 303 L328 293 L320 290 L301 289 L293 283 L292 271 L295 251 L300 234 L309 209 Q320 196 303 187 L291 182 L272 177",
        "M385 644 L407 651 Q424 650 418 675 L422 692 L434 704 L459 715 L474 729"
      ]
    }
  ];
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "metro-map-hotspots");
  const nationalView=()=>window.StudioMobile?.isPortrait()?"850 35 1030 1485":"0 0 2732 1536"; svg.setAttribute("viewBox",nationalView()); window.addEventListener("resize",()=>{if(!wrap.classList.contains("metro-zooming"))svg.setAttribute("viewBox",nationalView());});
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.setAttribute("aria-label", "קווי המטרו M1 M2 M3");
  const mapArt=document.createElementNS(NS,"g");
  mapArt.setAttribute("transform","translate(445 -65) scale(1.14)");
  const clip=document.createElementNS(NS,"clipPath");clip.id="metro-research-map-crop";
  const bounds=document.createElementNS(NS,"rect");
  bounds.setAttribute("x","350");bounds.setAttribute("y","85");bounds.setAttribute("width","860");bounds.setAttribute("height","1265");clip.appendChild(bounds);svg.appendChild(clip);
  const art=document.createElementNS(NS,"image");
  art.setAttribute("href","images/slides/metro/02-ramla-aligned.png");art.setAttribute("width","2732");art.setAttribute("height","1536");
  art.setAttribute("clip-path","url(#metro-research-map-crop)");mapArt.appendChild(art);svg.appendChild(mapArt);
  wrap.querySelector("img").style.visibility="hidden";
  const group = document.createElementNS(NS, "g");
  group.setAttribute("transform", "translate(445 -65) scale(1.14) translate(430 120)");
  svg.appendChild(group);
  const popup = document.createElement("aside");
  popup.className = "map-route-popup";
  popup.hidden = true;
  popup.setAttribute("dir", "rtl");
  popup.setAttribute("aria-live", "polite");
  const heading = document.createElement("strong");
  const desc = document.createElement("p");
  const source = document.createElement("a");
  source.textContent = "מקור: נת״ע";
  source.target = "_blank";
  source.rel = "noopener noreferrer";
  popup.append(heading, desc, source);
  const cursor = document.createElement("div");
  cursor.className = "metro-demo-cursor";
  cursor.hidden = true;
  cursor.setAttribute("aria-hidden", "true");
  cursor.innerHTML = '<img alt="" width="32" height="32" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAAPoAAAD6AG1e1JrAAAA70lEQVRYhe3SvQrCMBSG4XzRrm0V/MG7cPIqvEVvwo66uAkuUlDX4tDiVDBQxSFy4r+2uphkyQuFkuU8PSlj8FPutQfMWvBT8HBqDwE/lVJKewhcAPYQeADsIPAKMI/AJ8AsAuUAcwhUAw7HkwEEqgFUnu81I/AdQGXZTiMCvwFUkmwVQjtAiOLlJ3x/tAKEKCRjvhhHkxtgwuut4f+HlgDEdTjdMxDE97UjiLUDxNNwdcQb0Ww2v26hEWndAtS9PoZT6h3BmgCr1Ya2sNQGqIq+nIarLSBcMNPVvG6PtgDeHHGv0zcOcLlcLpeLGeoMmxBfZ1CpClIAAAAASUVORK5CYII=">';
  const clickPulse = document.createElement('span');
  clickPulse.className = 'metro-click-pulse'; clickPulse.hidden = true; clickPulse.setAttribute('aria-hidden','true');
  wrap.append(svg, popup, clickPulse);
  document.body.appendChild(cursor);

  let stage = -1, timer = 0, token = 0, position = null, lastPointer = null, departing = false;
  const deck = wrap.closest('.deck');
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const groups = lines.map((line, i) => {
    const g = document.createElementNS(NS, "g");
    g.classList.add("metro-route-hit");
    g.setAttribute("role", "button");
    g.setAttribute("tabindex", "0");
    g.setAttribute("aria-label", "מידע על " + line.name);
    g.setAttribute("aria-pressed", "false");
    g.dataset.route = line.name;
    line.paths.forEach(d => {
      const path = document.createElementNS(NS, "path");
      path.setAttribute("d", d);
      path.setAttribute("class", "metro-route-hitpath");
      const visual = path.cloneNode(true);
      visual.setAttribute("class", "metro-route-visual");
      g.append(visual, path);
    });
    group.appendChild(g);
    g.addEventListener("click", e => {
      e.stopPropagation();
      const b = wrap.getBoundingClientRect();
      show(i, false, { x: e.clientX - b.left, y: e.clientY - b.top });
    });
    g.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault(); e.stopPropagation(); show(i, false);
      }
    });
    return g;
  });

  function point(anchor) {
    const p=svg.createSVGPoint();p.x=anchor[0];p.y=anchor[1];const q=p.matrixTransform(svg.getScreenCTM()),r=wrap.getBoundingClientRect();
    return {x:q.x-r.left,y:q.y-r.top};
  }
  function anchor(i) { return point([445 + 1.14 * (430 + lines[i].anchor[0]), -65 + 1.14 * (120 + lines[i].anchor[1])]); }
  function placeCursor(pos) {
    const box = wrap.getBoundingClientRect();
    cursor.style.left = (box.left + pos.x) + "px";
    cursor.style.top = (box.top + pos.y) + "px";
    position = pos;
  }
  function realPointer() {
    if (!lastPointer) return null;
    const box = wrap.getBoundingClientRect();
    return {x:lastPointer.x-box.left, y:lastPointer.y-box.top};
  }
  function visiblePointer() {
    if (cursor.hidden) return null;
    const cursorBox = cursor.getBoundingClientRect(), box = wrap.getBoundingClientRect();
    return {x:cursorBox.left-box.left, y:cursorBox.top-box.top};
  }
  function reveal(i, pos, animate = false) {
    heading.textContent = lines[i].name;
    desc.textContent = lines[i].desc;
    source.href = lines[i].source;
    popup.classList.remove("expanding", "expanded");
    popup.style.maxHeight = "none";
    popup.hidden = false;
    const w = popup.offsetWidth, h = popup.offsetHeight;
    const left = pos.x + w + 28 <= wrap.clientWidth ? pos.x + 22 : pos.x - w - 12;
    popup.style.left = Math.max(8, Math.min(left, wrap.clientWidth - w - 8)) + "px";
    const top = pos.y + h + 14 > wrap.clientHeight - 70 ? pos.y - h - 10 : pos.y + 14;
    popup.style.top = Math.max(8, Math.min(top, wrap.clientHeight - h - 8)) + "px";
    groups.forEach((g, k) => {
      g.setAttribute("aria-pressed", String(k === i));wrap.querySelectorAll(".studio-phone-routebar [data-route]").forEach((btn,n)=>btn.setAttribute("aria-pressed",String(n===i)));
      g.classList.remove("demo-hover");
    });
    if (animate && !reduced.matches) {
      popup.classList.add("expanding");
      popup.style.maxHeight = "42px";
      popup.getBoundingClientRect();
      const thisToken = token;
      setTimeout(() => {
        if (thisToken !== token) return;
        popup.classList.add("expanded");
        popup.style.maxHeight = h + "px";
      }, 200);
    } else {
      popup.classList.add("expanded");
    }
  }

  function pulse(pos) {
    clickPulse.hidden = false;
    clickPulse.style.left = pos.x + "px";
    clickPulse.style.top = pos.y + "px";
    clickPulse.classList.remove("active");
    clickPulse.getBoundingClientRect();
    clickPulse.classList.add("active");
  }

  function restoreNativeCursor() {
    deck?.classList.remove("demo-pointer-active");
    document.body.classList.remove("metro-cursor-simulated");
    cursor.hidden = true; position = null;
  }

  function show(i, animate = true, clickPos = null) {
    if (i < 0 || i >= lines.length) return;
    clearTimeout(timer);
    const thisToken = ++token;
    stage = i;
    popup.hidden = true;
    groups.forEach(g => { g.classList.remove("demo-hover"); g.setAttribute("aria-pressed", "false"); });
    clickPulse.hidden = true;
    const dest = clickPos || anchor(i);
    if (!animate || reduced.matches || window.StudioMobile?.isPhone()) {
      restoreNativeCursor();
      position = dest;
      groups[i].setAttribute("aria-pressed", "true");
      if (clickPos && !reduced.matches) {
        pulse(dest);
        timer = setTimeout(() => { if (thisToken === token) reveal(i, dest, true); }, 180);
      } else reveal(i, dest);
      return;
    }
    // Simulate the Windows arrow at its native size. A real mouse movement
    // restores the system pointer immediately; the script never moves it.
    const start = visiblePointer() || realPointer() || point([1510, 565]);
    const moveMs = Math.max(780, Math.min(1250, 750 + Math.hypot(dest.x-start.x,dest.y-start.y)*.65));
    cursor.classList.remove("moving");
    cursor.hidden = false;
    deck?.classList.add("demo-pointer-active");
    document.body.classList.add("metro-cursor-simulated");
    placeCursor(start);
    cursor.style.setProperty("--cursor-travel", moveMs + "ms");
    cursor.getBoundingClientRect();
    cursor.classList.add("moving");
    placeCursor(dest);
    timer = setTimeout(() => {
      if (thisToken !== token) return;
      // First hover the line, pause naturally, then click.
      groups[i].classList.add("demo-hover");
      timer = setTimeout(() => {
        if (thisToken !== token) return;
        pulse(dest);
        groups[i].setAttribute("aria-pressed", "true");
        timer = setTimeout(() => {
          if (thisToken === token) reveal(i, dest, true);
        }, 220);
      }, 320);
    }, moveMs);
  }
  function clear() {
    ++token; clearTimeout(timer);
    stage = -1; departing = false; position = null; popup.hidden = true; clickPulse.hidden = true;
    popup.classList.remove("expanding", "expanded");
    restoreNativeCursor();
    cursor.classList.remove("moving");
    groups.forEach(g => {g.classList.remove("demo-hover");g.setAttribute("aria-pressed", "false");});wrap.querySelectorAll(".studio-phone-routebar [data-route]").forEach(btn=>btn.setAttribute("aria-pressed","false"));
  }
  function depart(done) {
    if (departing) return;
    if (cursor.hidden || !realPointer() || reduced.matches) { clear(); done(); return; }
    ++token; clearTimeout(timer);
    const thisToken = token;
    departing = true;
    stage = -1;
    popup.hidden = true;
    clickPulse.hidden = true;
    groups.forEach(g => {g.classList.remove("demo-hover");g.setAttribute("aria-pressed", "false");});wrap.querySelectorAll(".studio-phone-routebar [data-route]").forEach(btn=>btn.setAttribute("aria-pressed","false"));
    const dest = realPointer();
    const start = visiblePointer();
    const duration = Math.max(480, Math.min(900, 420 + Math.hypot(dest.x-start.x,dest.y-start.y)*.55));
    cursor.classList.remove("moving");
    placeCursor(start);
    cursor.style.setProperty("--cursor-travel", duration + "ms");
    cursor.getBoundingClientRect();
    cursor.classList.add("moving");
    placeCursor(dest);
    timer = setTimeout(() => {
      if (thisToken !== token) return;
      clear(); done();
    }, duration + 35);
  }

  // Record the genuine pointer anywhere in the page, including earlier slides
  // and the navigation header, so keyboard playback starts from its real spot.
  document.addEventListener("pointerover", e => {
    if (!lastPointer && e.pointerType === "mouse") lastPointer = {x:e.clientX,y:e.clientY};
  }, {passive:true,capture:true});
  document.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    lastPointer = {x:e.clientX,y:e.clientY};
    if (!cursor.hidden) restoreNativeCursor();
  }, {passive:true,capture:true});
  document.addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse") lastPointer = {x:e.clientX,y:e.clientY};
  }, {passive:true,capture:true});
  wrap.addEventListener("click", e => {
    if (!e.target.closest(".metro-route-hit, .map-route-popup")) clear();
  });
  if ("ResizeObserver" in window) {
    new ResizeObserver(() => { if (stage >= 0) show(stage, false); }).observe(wrap);
  }
  return { get stage() { return stage; }, get departing() { return departing; }, show, clear, depart };
}

function setupMetroImpact() {
  const section = document.createElement("section");
  section.className = "deck-slide-frame metro-impact";
  section.dir = "rtl";
  section.setAttribute("aria-labelledby", "metro-impact-title");
  const stages = [
    ["2025", "תכנון מפורט של המטרו", "אישור תמ״א 70"],
    ["2026–2028", "הכנת השטח והעתקת תשתיות", "קידום תב״עות סביב התחנות"],
    ["2029–2034", "חפירות מנהרות ובניית תחנות", "אישור תב״עות והיתרי בנייה"],
    ["2034–2037", "התקנת מסילות ומערכת הרצת רכבות", ""],
    ["2042", "יעד להשלמת המטרו", ""]
  ];
  section.innerHTML = '<div class="impact-inner"><h2 id="metro-impact-title">המטרו – השפעה</h2><div class="impact-content"><ol class="impact-timeline" aria-label="שלבי הקמת המטרו"></ol><p class="impact-summary">המטרו משנה את העיר, מחזק את מעמדה במטרופולין, משפר את הנגישות אליה ויוצר הזדמנויות להתחדשות ולפיתוח עירוני.</p></div></div>';
  const list = section.querySelector(".impact-timeline");
  stages.forEach(([date, title, text], i) => {
    const li = document.createElement("li");
    if (i === 1) { li.classList.add("impact-current"); li.setAttribute("aria-current", "step"); }
    li.innerHTML = '<span class="impact-stage-status"></span><span class="impact-date" dir="ltr"></span><span class="impact-marker" aria-hidden="true"></span><span class="impact-stage"></span><span class="impact-planning"></span>';
    li.querySelector(".impact-stage-status").textContent = i === 1 ? "השלב הנוכחי" : "";
    li.querySelector(".impact-date").textContent = date;
    li.querySelector(".impact-stage").textContent = title;
    li.querySelector(".impact-planning").textContent = text;
    list.appendChild(li);
  });
  return section;
}

function addMetroTitleMask(wrap, src, i) {
  const bounds = {1:[510,9,83,35],2:[475,9,118,35],3:[540,10,53,28],4:[425,9,168,45],6:[500,8,93,37],7:[435,8,158,37]}[i];
  if (!bounds) return;
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS,"svg");
  svg.setAttribute("class","metro-title-mask");
  svg.setAttribute("viewBox","0 0 600 337.335");
  svg.setAttribute("preserveAspectRatio","xMidYMid meet");
  svg.setAttribute("aria-hidden","true");
  const rect = document.createElementNS(NS,"rect");
  ["x","y","width","height"].forEach((key,j)=>rect.setAttribute(key,bounds[j]));
  if (i === 3) {
    const clip = document.createElementNS(NS,"clipPath");
    clip.id = "metro-photo-title-cover";
    clip.appendChild(rect);
    svg.appendChild(clip);
    const patch = document.createElementNS(NS,"image");
    patch.setAttribute("href",src);
    patch.setAttribute("width","600");
    patch.setAttribute("height","337.335");
    patch.setAttribute("y","-22");
    patch.setAttribute("clip-path","url(#metro-photo-title-cover)");
    svg.appendChild(patch);
  } else {
    rect.setAttribute("fill",i === 7 ? "#ccc" : "#fff");
    svg.appendChild(rect);
  }
  wrap.appendChild(svg);
}

/* Keep the source imagery intact; crop only its graphic area in native layout. */
function metroGraphic(src, box, label) {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.classList.add("metro-graphic");
  svg.setAttribute("viewBox", box.join(" "));
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label",label);
  svg.setAttribute("preserveAspectRatio","xMidYMid meet");
  const image = document.createElementNS(NS,"image");
  image.setAttribute("href",src);
  image.setAttribute("width","1366");
  image.setAttribute("height","768");
  const clip=document.createElementNS(NS,"clipPath");
  clip.id="metro-graphic-clip-"+(++metroGraphicSerial);
  const bounds=document.createElementNS(NS,"rect");
  ["x","y","width","height"].forEach((k,i)=>bounds.setAttribute(k,box[i]));
  clip.appendChild(bounds);svg.appendChild(clip);
  image.setAttribute("clip-path","url(#"+clip.id+")");
  svg.appendChild(image);
  if (/\/08\.webp$/.test(src)) {
    const mask=document.createElementNS(NS,"rect");
    mask.setAttribute("x","990");mask.setAttribute("y","65");
    mask.setAttribute("width","140");mask.setAttribute("height","45");mask.setAttribute("fill","#ccc");
    svg.appendChild(mask);
  }
  return svg;
}
function metroEditorial(src, i) {
  const section = document.createElement("section");
  section.className = "deck-slide-frame metro-editorial metro-editorial-" + (i+1);
  section.dir = "rtl";
  const inner = document.createElement("div");
  inner.className = "metro-editorial-inner";
  const copy = document.createElement("div");
  copy.className = "metro-editorial-copy";
  const visual = document.createElement("figure");
  visual.className = "metro-editorial-visual";
  const addPara = (str, cls="") => {
    const p = document.createElement("p");
    p.className = cls; p.textContent = str; copy.appendChild(p);
  };
  const addRow = (title, body, cls="") => {
    const row = document.createElement("div");
    row.className = "metro-editorial-row " + cls;
    const strong = document.createElement("strong");
    strong.textContent = title;
    const p = document.createElement("p");
    p.textContent = body;
    row.append(strong,p); copy.appendChild(row);
  };
  if (i===2) {
    visual.append(metroGraphic(src,[120,52,830,660],"טבעות השפעת המטרו וחתך הבינוי"));
    addRow("ציפוף ובנייה לגובה", "בהתאם לטבעות ולמרחק מהתחנה");
    addRow("עירוב שימושים", "מגורים, מסחר ותעסוקה");
    addRow("מרחב ציבורי רציף", "עידוד הליכתיות ושבילי אופניים");
    addRow("חניה", "הפחתת תקני חניה בסביבת המטרו");
  } else if (i===4) {
    visual.append(metroGraphic(src,[35,237,835,499],"קולאז׳ גזרי העיתונות המקורי"));
    addPara("המטרו הוא פרויקט בעלות מוערכת של 180 מיליארד שקל. כדי להחזיר את ההשקעה, הטבעות מתוכננות עם תוספת זכויות בנייה, צפיפות וגובה.");
  } else if (i===6) {
    section.classList.add("metro-city-selection");
    const city=document.createElement("img");city.className="metro-city-map";
    const art=metroGraphic("images/slides/metro/ramla-context-source.png",[104,54,1104,622],"רמלה וסביבתה, תוואי המטרו וטבעות ההשפעה"); const aerial=art.querySelector("image");aerial.setAttribute("x","104");aerial.setAttribute("y","54");aerial.setAttribute("width","1104");aerial.setAttribute("height","622");art.classList.add("ramla-aligned-map");visual.append(art);
    addPara("המטרו צפוי להשפיע באופן משמעותי על הערים לאורך התוואי שלו. חיפשנו עיר בה המטרו יכול להוביל לשינוי משמעותי ביחס למצבה כיום.");
    addPara("רמלה, למרות מיקומה במרכז הארץ, נמצאת בשוליים מבחינה חברתית וכלכלית ואינה ממצה את הפוטנציאל ההיסטורי, התרבותי והכלכלי שלה.");
    addPara("בחרנו ברמלה מתוך ראיית המטרו כהזדמנות להתחדשות ולצמיחה של העיר ולחיזוק מעמדה כעיר מרכזית.", "metro-editorial-emphasis");
  } else if (i===7) {
    visual.append(metroGraphic("images/slides/metro/08-map-transparent.png",[104,54,1104,622],"מפת תחום ההשפעה של המטרו ומיקום שלוש התחנות ברמלה"));
    const caption=document.createElement("figcaption");
    caption.textContent="תחום ההשפעה של המטרו ומיקום התחנות";
    visual.appendChild(caption);
    addRow("1. תחנת משה שרת", "עוגן תכנוני בצד המערבי של העיר");
    addRow("2. תחנת ויצמן", "סמוכה למרחבי התחדשות עירונית");
    addRow("3. תחנת רמלה מרכז", "מוקד תחבורתי של המטרו, רכבת ישראל והרכבת הקלה, סמוך לעיר העתיקה.", "metro-editorial-emphasis");
  }
  inner.append(copy,visual);
  section.appendChild(inner);
  return section;
}

function addMetroResearchCopy(wrap) {
  wrap.classList.add("metro-research-section");
  const p=document.createElement("p");
  p.className="metro-research-lead";
  p.dir="rtl";
  p.textContent="המטרו הוא מערכת רכבות תת קרקעית המתוכננת לחבר בין ערים במרכז הארץ, לקצר את זמני הנסיעה ולהשפיע על ההתפתחות העירונית במטרופולין תל אביב וסביבתו.";
  const label=document.createElement("p");
  label.className="metro-research-map-label";
  label.dir="rtl";
  label.textContent="תכנית המטרו בקנה מידה ארצי · טבעות ותחום ההשפעה";
  wrap.append(label);
  wrap.classList.add("metro-national-map-only");
}

function setupRamlaStations(section) {
  const NS = "http://www.w3.org/2000/svg";
  const svg = section.querySelector(".metro-graphic");
  const stations = [
    {x:444,y:209,name:"תחנת משה שרת",desc:"עוגן תכנוני בצד המערבי של העיר."},
    {x:585,y:292,name:"תחנת ויצמן",desc:"סמוכה למרחבי התחדשות עירונית."},
    {x:747,y:330,name:"תחנת רמלה מרכז",desc:"מוקד תחבורתי של המטרו, רכבת ישראל והרכבת הקלה, סמוך לעיר העתיקה."}
  ];
  const popup=document.createElement("aside");
  popup.className="station-popup";popup.hidden=true;popup.dir="rtl";popup.setAttribute("aria-live","polite");
  const title=document.createElement("strong"), body=document.createElement("p");
  const close=document.createElement("button");close.type="button";close.className="station-popup-close";close.setAttribute("aria-label","סגירה");close.textContent="×";
  popup.append(title,body,close);section.appendChild(popup);const clickPulse=document.createElement("span");clickPulse.className="metro-click-pulse";clickPulse.hidden=true;clickPulse.setAttribute("aria-hidden","true");section.appendChild(clickPulse);
  const cursor=document.querySelector(".metro-demo-cursor")?.cloneNode(true);
  if(cursor){cursor.classList.remove("moving");cursor.hidden=true;document.body.appendChild(cursor);}
  let stage=-1,timer=0,token=0,lastPointer=null,departing=false;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const buttons=stations.map((s,i)=>{
    const g=document.createElementNS(NS,"g");g.classList.add("ramla-station-marker");
    g.setAttribute("role","button");g.setAttribute("tabindex","0");g.setAttribute("aria-label",s.name);g.setAttribute("aria-pressed","false");
    const ring=document.createElementNS(NS,"circle");ring.setAttribute("cx",s.x);ring.setAttribute("cy",s.y);ring.setAttribute("r","11");ring.setAttribute("class","ramla-station-ring");
    const hit=ring.cloneNode(true);hit.setAttribute("r","22");hit.setAttribute("class","ramla-station-hit");
    g.append(ring,hit);svg.appendChild(g);
    g.addEventListener("click",e=>{e.stopPropagation();show(i,false);});
    g.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();show(i,false);}});
    return g;
  });
  function coords(i){
    const s=stations[i],point=svg.createSVGPoint();point.x=s.x;point.y=s.y;
    return point.matrixTransform(svg.getScreenCTM());
  }
  function restore(){if(cursor){cursor.hidden=true;cursor.classList.remove("moving");}document.body.classList.remove("metro-cursor-simulated");}
  function place(p){if(cursor){cursor.style.left=p.x+"px";cursor.style.top=p.y+"px";}}
  function currentPoint(){if(!cursor||cursor.hidden)return null;const r=cursor.getBoundingClientRect();return{x:r.left,y:r.top};}
  function positionPopup(i){
    const point=coords(i), rect=section.getBoundingClientRect();
    const x=point.x-rect.left,y=point.y-rect.top,w=popup.offsetWidth,h=popup.offsetHeight;
    const left=Math.min(Math.max(12,x+19),section.clientWidth-w-12);
    const top=y-h-17>=10?y-h-17:Math.min(y+19,section.clientHeight-h-10);
    popup.style.left=left+"px";popup.style.top=Math.max(10,top)+"px";
  }
  function reveal(i){
    const s=stations[i];title.textContent=s.name;body.textContent=s.desc;
    buttons.forEach((g,k)=>{g.classList.remove("demo-hover");g.setAttribute("aria-pressed",String(k===i));});
    popup.hidden=false;positionPopup(i);
  }
  function show(i,animate=true){
    if(i<0||i>=stations.length)return;
    clearTimeout(timer);const t=++token;stage=i;departing=false;popup.hidden=true;
    buttons.forEach(g=>{g.setAttribute("aria-pressed","false");g.classList.remove("demo-hover");});
    if(!animate||!cursor||reduced.matches){restore();reveal(i);return;}
    const end=coords(i),start=currentPoint()||lastPointer||{x:end.x+100,y:end.y+80};
    const dur=Math.max(640,Math.min(1100,650+Math.hypot(end.x-start.x,end.y-start.y)*.55));
    cursor.classList.remove("moving");cursor.hidden=false;document.body.classList.add("metro-cursor-simulated");place(start);cursor.style.setProperty("--cursor-travel",dur+"ms");cursor.getBoundingClientRect();cursor.classList.add("moving");place(end);
    timer=setTimeout(()=>{if(t!==token)return;buttons[i].classList.add("demo-hover");
      timer=setTimeout(()=>{if(t!==token)return;const q=coords(i),r=section.getBoundingClientRect();clickPulse.style.left=(q.x-r.left)+"px";clickPulse.style.top=(q.y-r.top)+"px";clickPulse.hidden=false;clickPulse.classList.remove("active");clickPulse.getBoundingClientRect();clickPulse.classList.add("active");timer=setTimeout(()=>{if(t===token)reveal(i);},180);},260);
    },dur);
  }
  function clear(){++token;clearTimeout(timer);stage=-1;departing=false;popup.hidden=true;
    buttons.forEach(g=>{g.classList.remove("demo-hover");g.setAttribute("aria-pressed","false");});restore();}
  function depart(done){
    if(departing)return;
    if(!cursor||cursor.hidden||!lastPointer||reduced.matches){clear();done();return;}
    const start=currentPoint(),end=lastPointer,dur=Math.max(480,Math.min(900,420+Math.hypot(end.x-start.x,end.y-start.y)*.5));
    ++token;clearTimeout(timer);const t=token;departing=true;stage=-1;popup.hidden=true;
    buttons.forEach(g=>g.setAttribute("aria-pressed","false"));
    cursor.classList.remove("moving");place(start);cursor.style.setProperty("--cursor-travel",dur+"ms");cursor.getBoundingClientRect();cursor.classList.add("moving");place(end);
    timer=setTimeout(()=>{if(t===token){clear();done();}},dur+30);
  }
  document.addEventListener("pointerover",e=>{if(!lastPointer&&e.pointerType==="mouse")lastPointer={x:e.clientX,y:e.clientY};},{passive:true,capture:true});
  document.addEventListener("pointermove",e=>{if(e.pointerType==="mouse"){lastPointer={x:e.clientX,y:e.clientY};if(cursor&&!cursor.hidden)restore();}},{passive:true,capture:true});
  close.addEventListener("click",()=>{clear();section.closest(".deck")?.focus({preventScroll:true});});
  section.addEventListener("click",e=>{if(!e.target.closest(".ramla-station-marker,.station-popup"))clear();});
  if("ResizeObserver"in window)new ResizeObserver(()=>{if(stage>=0&&!popup.hidden)positionPopup(stage);}).observe(section);
  return {get stage(){return stage;},get departing(){return departing;},show,clear,depart};
}

let metroGraphicSerial=0;
function setupHeritageMap(src) {
  const section=document.createElement("section");
  section.className="deck-slide-frame heritage-interactive";
  section.dir="rtl";
  const caption=document.createElement("div");caption.className="heritage-map-heading";
  caption.innerHTML='<span>לחצו על ממצא במפה</span>';
  const visual=document.createElement("figure");visual.className="heritage-map-figure";
  const svg=metroGraphic(src,[30,118,612,648],"מפת מוקדי המורשת ומרחקי ההליכה המשוערים");
  svg.classList.add("heritage-source-map");visual.appendChild(svg);
  const popup=document.createElement("aside");popup.className="heritage-popup";popup.hidden=true;popup.dir="rtl";popup.setAttribute("aria-live","polite");
  const photo=document.createElement("div");photo.className="heritage-popup-photo";
  const heading=document.createElement("strong"),date=document.createElement("span"),info=document.createElement("p");
  const close=document.createElement("button");close.type="button";close.className="station-popup-close";close.setAttribute("aria-label","סגירה");close.textContent="×";
  popup.append(photo,heading,date,info,close);
  section.append(caption,visual,popup);
  const finds=[
    {name:"המסגד הלבן",year:"ראשית המאה ה־8",point:[268,393],crop:[1179,155,145,83],info:"שרידי מתחם המסגד הקדום. כ־1,080 מ׳ מתחנת המטרו המתוכננת, לפי המפה."},
    {name:"בריכת הקשתות",year:"789",point:[386,303],crop:[816,155,129,82],info:"מאגר מים תת־קרקעי. 929 מ׳ מתחנת המטרו, משוער."},
    {name:"בורות מים ומתקני אגירה",year:"המאות ה־8–11",point:null,crop:[1210,250,83,82],info:"נקודות האגירה מסומנות במפה בכחול."},
    {name:"המסגד הגדול",year:"המאות ה־12–13",point:[465,473],crop:[1196,345,111,82],info:"615 מ׳ מתחנת המטרו, משוער."},
    {name:"המגדל הלבן",year:"1318",point:[285,390],crop:[849,250,62,82],info:"המגדל שנוסף למתחם המסגד. כ־1,080 מ׳ מתחנת המטרו, משוער."},
    {name:"הכנסייה הארמנית",year:"המאה ה־17 (משוער)",point:[415,466],crop:[825,345,110,82],info:"666 מ׳ מתחנת המטרו, משוער."},
    {name:"המנזר היווני־אורתודוקסי",year:"1835",point:[382,455],crop:[1197,536,110,81],info:"802 מ׳ מתחנת המטרו, משוער."},
    {name:"המנזר הפרנציסקני",year:"1902",point:[400,423],crop:[825,440,111,82],info:"708 מ׳ מתחנת המטרו, משוער."},
    {name:"מוזיאון רמלה",year:"1922",point:[485,431],crop:[801,536,159,80],info:"507 מ׳ מתחנת המטרו, משוער."},
    {name:"חמאם רדואן",year:"תיארוך לא ודאי",point:[403,449],crop:[1196,440,111,82],info:"628 מ׳ מתחנת המטרו, משוער."}
  ];
  const NS="http://www.w3.org/2000/svg";
  let stage=-1;
  const dots=finds.map((f,i)=>{
    if(!f.point)return null;
    const g=document.createElementNS(NS,"g");g.classList.add("heritage-marker");
    g.setAttribute("role","button");g.setAttribute("tabindex","0");g.setAttribute("aria-label",f.name);g.setAttribute("aria-pressed","false");
    const circle=document.createElementNS(NS,"circle");circle.setAttribute("cx",f.point[0]);circle.setAttribute("cy",f.point[1]);circle.setAttribute("r","5.8");circle.setAttribute("class","heritage-ring");
    const hit=circle.cloneNode(true);hit.setAttribute("r","8");hit.setAttribute("class","heritage-hit");
    g.append(circle,hit);svg.appendChild(g);
    g.addEventListener("click",e=>{e.stopPropagation();show(i);});
    g.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();show(i);}});
    return g;
  });
  const wells=document.createElement("button");wells.type="button";wells.className="heritage-wells-button";wells.textContent="בורות מים ומתקני אגירה";wells.addEventListener("click",()=>{show(2);section.closest(".deck")?.focus({preventScroll:true});});caption.appendChild(wells);
  function show(i){
    if(i<0||i>=finds.length)return;
    stage=i;const f=finds[i];
    heading.textContent=f.name;date.textContent=f.year;info.textContent=f.info;
    photo.replaceChildren(metroGraphic(src,f.crop,f.name));
    popup.hidden=false;dots.forEach((g,k)=>g?.setAttribute("aria-pressed",String(k===i)));wells.setAttribute("aria-pressed",String(i===2));
  }
  function clear(){stage=-1;popup.hidden=true;dots.forEach(g=>g?.setAttribute("aria-pressed","false"));wells.setAttribute("aria-pressed","false");}
  close.addEventListener("click",()=>{clear();section.closest(".deck")?.focus({preventScroll:true});});
  return {section,get stage(){return stage;},get length(){return finds.length;},show,clear};
}

function setupRamlaStationOverview(section) {
  const NS="http://www.w3.org/2000/svg";
  const map=section.querySelector(".metro-graphic");
  const stations=[
    {x:444,y:209,name:"תחנת משה שרת",desc:"עוגן תכנוני בצד המערבי של העיר."},
    {x:585,y:292,name:"תחנת ויצמן",desc:"סמוכה למרחבי התחדשות עירונית."},
    {x:747,y:330,name:"תחנת רמלה מרכז",desc:"מוקד תחבורתי של המטרו, רכבת ישראל והרכבת הקלה, סמוך לעיר העתיקה."}
  ];
  section.classList.add("ramla-stations-overview");
  const caption=section.querySelector("figcaption");
  caption.className="metro-map-label";
  const connectors=document.createElementNS(NS,"svg");
  connectors.classList.add("ramla-overview-connectors");
  connectors.setAttribute("aria-hidden","true");
  section.appendChild(connectors);
  const entries=stations.map((s,i)=>{
    const card=document.createElement("aside");
    card.className="ramla-overview-card"+(i===2?" selected":"");card.dir="rtl";
    const title=document.createElement("strong");title.textContent=s.name;
    const body=document.createElement("p");body.textContent=s.desc;
    card.append(title,body);section.appendChild(card);
    const line=document.createElementNS(NS,"line");line.setAttribute("class",i===2?"selected":"");connectors.appendChild(line);
    const ring=document.createElementNS(NS,"circle");ring.setAttribute("cx",s.x);ring.setAttribute("cy",s.y);ring.setAttribute("r","7");ring.setAttribute("class",i===2?"ramla-overview-ring selected":"ramla-overview-ring");map.appendChild(ring);
    return {s,card,line};
  });
  function layout(){
    const rect=section.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    connectors.setAttribute("viewBox","0 0 "+rect.width+" "+rect.height);
    entries.forEach(({s,card,line},i)=>{
      const point=map.createSVGPoint();point.x=s.x;point.y=s.y;
      const q=point.matrixTransform(map.getScreenCTM()),x=q.x-rect.left,y=q.y-rect.top;
      const w=card.offsetWidth,h=card.offsetHeight;
      let left=i===2?x+27:x-w-28;
      let top=i===0?y-h-25:i===1?y+29:y-h*.62;
      left=Math.max(10,Math.min(left,rect.width-w-10));top=Math.max(48,Math.min(top,rect.height-h-10));
      card.style.left=left+"px";card.style.top=top+"px";
      const endX=i===2?left:left+w;
      const endY=Math.max(top+12,Math.min(y,top+h-12));
      line.setAttribute("x1",x);line.setAttribute("y1",y);line.setAttribute("x2",endX);line.setAttribute("y2",endY);
    });
  }
  requestAnimationFrame(layout);
  if("ResizeObserver"in window)new ResizeObserver(layout).observe(section);
  document.fonts?.ready.then(layout);
}

function addCoverTitleMotion(wrap,src) {
  const NS="http://www.w3.org/2000/svg";
  const svg=document.createElementNS(NS,"svg");
  svg.setAttribute("class","metro-cover-title-motion");svg.setAttribute("viewBox","0 0 1366 768");svg.setAttribute("aria-hidden","true");svg.setAttribute("preserveAspectRatio","xMidYMid meet");
  const cover=document.createElementNS(NS,"rect");
  [["x",30],["y",496],["width",49],["height",168],["fill","#1d1d1d"]].forEach(([k,v])=>cover.setAttribute(k,v));
  svg.appendChild(cover);
  const clip=document.createElementNS(NS,"clipPath");clip.id="metro-cover-title-only";
  const bounds=cover.cloneNode(true);clip.appendChild(bounds);svg.appendChild(clip);
  const group=document.createElementNS(NS,"g");group.classList.add("metro-cover-moving-title");
  const art=document.createElementNS(NS,"image");art.setAttribute("href",src);art.setAttribute("width","1366");art.setAttribute("height","768");art.setAttribute("clip-path","url(#metro-cover-title-only)");group.appendChild(art);svg.appendChild(group);wrap.appendChild(svg);
}


function buildMetroNewsFeed(src) {
  const feed=document.createElement("section");feed.className="metro-news-feed metro-native-news";feed.dir="rtl";feed.setAttribute("aria-label","כתבות על ההתנגדויות לתכנית המטרו");
  const items=[
    {source:"מרכז הנדל״ן",date:"27.07.25",title:"עיריית רעננה הכריעה: יזמי התחדשות ישלמו 50% היטל השבחה באזור תחנות המטרו",excerpt:"ההחלטה התקבלה בהמשך לאישורה של תמ״א 70 על ידי הממשלה…",url:"https://www.nadlancenter.co.il/article/12580"},
    {source:"מרכז הנדל״ן",date:"07.03.24",title:"תקועים עמוק באדמה: כך שיתק פרויקט המטרו את הבנייה בגוש דן",excerpt:"החוק שמגדיר היטל השבחה של עד 75% בקרבת התחנות מבריח יזמים…",url:"https://www.nadlancenter.co.il/article/9516"},
    {source:"כלכליסט",date:"08.05.26",title:"רוצים לבנות, והרבה יותר: המכנה המשותף להתנגדויות לתוכנית המתאר של תל אביב",excerpt:"שורת התנגדויות הוגשה לתוכנית המעודכנת, והמשותף לרובן נוגע להעצמת זכויות הבנייה בעיר…",url:"https://www.calcalist.co.il/real-estate/article/byr3ubjcwe"}
  ];
  items.forEach(({source,date,title,excerpt,url})=>{
    const article=document.createElement("a");article.className="metro-native-article";article.href=url;article.target="_blank";article.rel="noopener noreferrer";
    const meta=document.createElement("div");meta.className="metro-article-meta";const publisher=document.createElement("strong");publisher.textContent=source;const d=document.createElement("time");d.textContent=date;meta.append(publisher,d);
    const head=document.createElement("h3");head.textContent=title;
    const lead=document.createElement("p");lead.textContent=excerpt;
    article.append(meta,head,lead);feed.appendChild(article);
  });
  return feed;
}

/* Existing source titles, grouped by the project's chronological research sequence. */
function studioSlideTitle(tab,p) {
  if(tab==="settling") return {title:["תצלום אוויר","מפה","צירי תנועה","העיר העתיקה, התחדשות ותעשייה","המטרו בהתמקמות","שאלת המחקר"][p-9]};
  const groups=[
    [15,"זהות העיר רמלה",["זהות העיר רמלה","עדשות המחקר","מקור השם רמלה והתמקמות","ציר זמן"]],
    [19,"התקופה האסלאמית הקדומה",["התקופה האסלאמית הקדומה","ציר זמן","דרכים משמעותיות","המרקם העירוני","המסגד הלבן","אמת המים","בורות מים","תעלות, בארות ובריכות","בריכת הקשתות | 789","בריכת הקשתות | תכנית וחתך","ממצאים ארכיאולוגיים: כלכלה ומסחר"]],
    [30,"התקופה הביזנטית – העות׳מאנית",["התקופה הביזנטית – העות׳מאנית","ציר זמן","מפת רמלה, 1878","רחוב הרצל ותחנת הרכבת – התוואי","רחוב הרצל ותחנת הרכבת – תצלומים","חצרות פנימיות ומפת ז׳אקוטן, 1799","רמלה ממגדל המסגד הלבן, 1905–1914","המסגד הגדול | כנסייה צלבנית שהוסבה למסגד","המגדל הלבן | תוספת למתחם המסגד, 1318","חמאם רדואן | בית מרחץ ציבורי","הכנסייה הארמנית | ככל הנראה המאה ה־17","המנזר היווני־אורתודוקסי | 1835","המנזר הפרנציסקני | 1902"]],
    [43,"המנדט הבריטי",["המנדט הבריטי","ציר זמן","דרכים בשלהי התקופה העות׳מאנית | 1918","דרכים משמעותיות | 1931","מבט על המרקם העירוני | 1940","המרקם הבנוי לקראת סוף המנדט, 1947","מוזיאון רמלה | 1922"]],
    [50,"מדינת ישראל",["מדינת ישראל","ציר זמן","תכנית שרון והסטת הדרכים","דרכים משמעותיות | 1955","המשך התפתחות הבינוי | 1956","מעברות, שכונות חדשות וחיי העיר | 1956–1965"]],
    [56,"הווה",["הווה","צירי תנועה וקישוריות","חתכי הרחובות הרצל ותל חי | מצב קיים","חתכי הרחובות השכונתיים | מצב קיים","טיפולוגיות הבינוי","גושים, חלקות וייעודי קרקע","חיי הרחוב והשוק","מונומנטים ושכבות תרבותיות"]],
    [64,"עתיד",["עתיד","המטרו, רכבת ישראל והקו החום של הרכבת הקלה","תנוחת המטרו: התוואי ותחנת רמלה מרכז","תכנית מפלס הרחוב: כניסות למטרו ומרחב הולכי הרגל","חתך 1–1: הירידה ממפלס הרחוב למפלסי התחנה והרציפים","חתך 2–2: המפלסים התת־קרקעיים לאורך תחנת רמלה מרכז","תכנית תנועת הולכי רגל: החיבורים בין המטרו, הרכבת, השוק והעיר העתיקה","חתך 1.3: תל חי – הפרדה מפלסית","חתך 1.4: תל חי צפון","חתך 2.3: הרצל מערב, מצב סופי","בינוי עתידי | המחשה רעיונית","גאולוגיה – ממה מורכבת הקרקע ברמלה","בינוי עתידי | חתכי רעיון"]],
    [77,"מסקנות",["זהות העיר רמלה – מסקנות"]],
    [78,"מקרי בוחן",["מטרו בעיר היסטורית","תחנת המטרו בסלוניקי","תחנת המטרו בלובר, פריז","המפגש עם הקרקע – מחקר"]]
  ];
  for(const [start,group,titles] of groups)if(p>=start&&p<start+titles.length)return {group,title:titles[p-start]};
  return {title:"מחקר"};
}

function wrapResearchHeading(img,page,tab) {
  // Mask only the neutral, recurring title area, never the map, photo, credits or timeline.
  const xByPage={9:2300,10:2300,11:2300,12:1850,13:2100,16:2100,18:2100,
    21:1800,22:1800,23:1800,24:1800,25:1800,26:1800,27:1800,28:1800,29:1800,
    32:1750,33:1750,34:1750,35:1700,36:1750,37:1300,38:1700,39:1200,40:1550,41:1700,42:1750,
    45:1550,46:1800,47:1750,48:1680,49:1800,52:1900,53:1900,54:1550,55:1400,
    57:1900,58:1600,59:1600,60:1900,61:1700,62:1900,65:1600,66:1150,67:1250,68:1300,69:1200,70:1100,
    71:1600,72:1750,73:1700,74:1900,75:1800,76:1900,77:2100,79:1800,80:1800,81:1900};
  if(!xByPage[page] || !["history","settling"].includes(tab))return img;
  const frame=document.createElement("div");frame.className="deck-slide-frame research-heading-frame";
  frame.append(img);
  const NS="http://www.w3.org/2000/svg",svg=document.createElementNS(NS,"svg"),rect=document.createElementNS(NS,"rect");
  svg.setAttribute("class","metro-title-mask");svg.setAttribute("viewBox","0 0 2732 1536");svg.setAttribute("preserveAspectRatio","xMidYMid meet");svg.setAttribute("aria-hidden","true");
  rect.setAttribute("x",xByPage[page]);rect.setAttribute("y","58");rect.setAttribute("width",2732-xByPage[page]);rect.setAttribute("height","126");rect.setAttribute("fill","#fff");svg.append(rect);frame.append(svg);
  return frame;
}