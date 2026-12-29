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
    const fromHash = parseInt(location.hash.slice(1), 10);
    const start = fromHash >= 1 && fromHash <= list.length ? fromHash - 1 : 0;
    list.forEach((s, i) => {
      const img = document.createElement("img");
      img.className = "deck-slide";
      img.alt = s.alt || "";
      img.decoding = "async";
      img.loading = Math.abs(i - start) < 2 ? "eager" : "lazy";
      img.draggable = false;
      img.src = s.src;
      img.style.backgroundColor = s.bg || "#fff";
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
        addMetroTitleMask(wrap, s.src, i);
        if (i === 1) addMetroResearchCopy(wrap);
      } else if (tab === "metro" && i===4) {
        const section=document.createElement("section");
        section.className="deck-slide-frame metro-objections-original";
        section.appendChild(metroGraphic(s.src,[30,230,1055,510],"התנגדויות לתכנית המטרו — הקולאז׳ והטקסט המקוריים"));
        deck.appendChild(section);slides.push(section);
      } else if (tab === "metro" && [2,6,7].includes(i)) {
        const section = metroEditorial(s.src, i);
        deck.appendChild(section);
        slides.push(section);
        if(i===7){setupRamlaStationOverview(section);}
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
        addMetroTitleMask(wrap, s.src, i);
        if (i === 1) addMetroResearchCopy(wrap);
        deck.appendChild(wrap);
        slides.push(wrap);
      } else {
        deck.appendChild(img);
        slides.push(img);
      }
    });

    if (tab === "metro") {
      deck.classList.add("metro-deck");
      metroNav = document.createElement("nav");
      metroNav.className = "metro-section-nav";
      metroNav.setAttribute("aria-label", "נושאי פרק המטרו");
      const names = ["פתיחה","נושא המחקר","תמ״א 70 ועקרונותיה","הדמיית המטרו","התנגדויות לתכנית","השפעה","התמקמות","תחנת רמלה מרכז"];
      names.forEach((name,i) => {
        if (i === 0) return; // no menu item for the opening cover; slide indices stay as they are
        const button = document.createElement("button");
        button.type = "button"; button.textContent = name;
        button.addEventListener("click", () => { metroMap?.clear(); stationMap?.clear(); goTo(i); deck.focus({preventScroll:true}); });
        metroNav.appendChild(button);
      });
       document.body.appendChild(metroNav);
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

    deck.tabIndex = 0;
    viewportHeight = deck.clientHeight;
    goTo(start, true, true);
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
    slides.forEach((slide,i)=>{const d=Math.abs(slide.getBoundingClientRect().top-top);if(d<distance){distance=d;best=i;}});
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
    if (current === mapIndex && i !== mapIndex) metroMap?.clear();
    if (current === stationIndex && i !== stationIndex) stationMap?.clear();
    if(current===heritageIndex&&i!==heritageIndex)heritageMap?.clear();
    current = clamp(i);
    if(metroNav)document.body.classList.toggle("metro-cover-theme",current===0);
    metroNav?.querySelectorAll("button").forEach((button,k) => {
      if (k + 1 === current) button.setAttribute("aria-current","location");
      else button.removeAttribute("aria-current");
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

  function step(d) {
    if(introBusy){queuedIntroStep=d;return;}
    const at = target ?? nearest();
    if(metroNav&&at===0&&d>0&&target===null){enterMetroSite();return;}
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
      metroMap.depart(() => goTo(at + d));
      return;
    }
    if (d < 0 && mapIndex >= 0 && at === mapIndex + 1) {
      goTo(mapIndex, false, false, 2);
      return;
    }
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
      stationMap.depart(()=>{if(d>0&&at===slides.length-1){if(nextTab)location.href=nextTab.href;}else goTo(at+d);});return;
    }
    if (d > 0 && at === slides.length - 1) {
      if (target === null && nextTab) location.href = nextTab.href;
      return;
    }
    goTo(at + d);
  }

  function bind() {
    document.addEventListener("keydown", (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented ||
          e.target.closest?.("input, textarea, select, button, [contenteditable=true]")) return;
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

    // The opening uses the same reveal for click, keyboard, and downward wheel.
    window.addEventListener("wheel",e=>{
      if(!metroNav)return;
      if(introBusy){e.preventDefault();e.stopPropagation();return;}
      if(current===0&&deck.scrollTop<12&&e.deltaY>0){e.preventDefault();e.stopPropagation();enterMetroSite();}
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
  svg.setAttribute("viewBox", "0 0 2732 1536");
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.setAttribute("aria-label", "קווי המטרו M1 M2 M3");
  const mapArt=document.createElementNS(NS,"g");
  mapArt.setAttribute("transform","translate(445 -65) scale(1.14)");
  const clip=document.createElementNS(NS,"clipPath");clip.id="metro-research-map-crop";
  const bounds=document.createElementNS(NS,"rect");
  bounds.setAttribute("x","350");bounds.setAttribute("y","85");bounds.setAttribute("width","860");bounds.setAttribute("height","1265");clip.appendChild(bounds);svg.appendChild(clip);
  const art=document.createElementNS(NS,"image");
  art.setAttribute("href",wrap.querySelector("img").getAttribute("src"));art.setAttribute("width","2732");art.setAttribute("height","1536");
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
    const scale = Math.min(wrap.clientWidth / 2732, wrap.clientHeight / 1536);
    return { x: (wrap.clientWidth - 2732 * scale) / 2 + anchor[0] * scale,
             y: (wrap.clientHeight - 1536 * scale) / 2 + anchor[1] * scale };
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
      g.setAttribute("aria-pressed", String(k === i));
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
    if (!animate || reduced.matches) {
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
    groups.forEach(g => {g.classList.remove("demo-hover");g.setAttribute("aria-pressed", "false");});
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
    groups.forEach(g => {g.classList.remove("demo-hover");g.setAttribute("aria-pressed", "false");});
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
    visual.append(buildMetroNewsFeed(src));
    addPara("המטרו הוא פרויקט בעלות מוערכת של 180 מיליארד שקל. כדי להחזיר את ההשקעה, הטבעות מתוכננות עם תוספת זכויות בנייה, צפיפות וגובה.");
  } else if (i===6) {
    const photo=metroGraphic(src,[0,0,754,768],"תצלום הרחוב ברמלה");photo.setAttribute("preserveAspectRatio","xMidYMid slice");visual.append(photo);
    addPara("המטרו צפוי להשפיע באופן משמעותי על הערים לאורך התוואי שלו. חיפשנו עיר בה המטרו יכול להוביל לשינוי משמעותי ביחס למצבה כיום.");
    addPara("רמלה, למרות מיקומה במרכז הארץ, נמצאת בשוליים מבחינה חברתית וכלכלית ואינה ממצה את הפוטנציאל ההיסטורי, התרבותי והכלכלי שלה.");
    addPara("בחרנו ברמלה מתוך ראיית המטרו כהזדמנות להתחדשות ולצמיחה של העיר ולחיזוק מעמדה כעיר מרכזית.", "metro-editorial-emphasis");
  } else if (i===7) {
    visual.append(metroGraphic("images/slides/metro/08-map-transparent.png",[164,75,930,593],"מפת תחום ההשפעה של המטרו ומיקום שלוש התחנות ברמלה"));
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
  const NS="http://www.w3.org/2000/svg";
  const svg=document.createElementNS(NS,"svg");
  svg.setAttribute("class","metro-title-mask metro-research-copy");
  svg.setAttribute("viewBox","0 0 1366 768");
  svg.setAttribute("preserveAspectRatio","xMidYMid meet");

  const fo=document.createElementNS(NS,"foreignObject");
  fo.setAttribute("x","925");fo.setAttribute("y","330");fo.setAttribute("width","300");fo.setAttribute("height","160");
  const p=document.createElement("p");
  p.setAttribute("xmlns","http://www.w3.org/1999/xhtml");
  p.className="metro-research-lead";
  p.dir="rtl";
  p.textContent="המטרו הוא מערכת רכבות תת קרקעית המתוכננת לחבר בין ערים במרכז הארץ, לקצר את זמני הנסיעה ולהשפיע על ההתפתחות העירונית במטרופולין תל אביב וסביבתו.";
  fo.appendChild(p);svg.appendChild(fo);
  const label=document.createElementNS(NS,"foreignObject");
  label.setAttribute("x","890");label.setAttribute("y","5");label.setAttribute("width","446");label.setAttribute("height","48");
  const labelText=document.createElement("p");labelText.className="metro-research-map-label";labelText.dir="rtl";labelText.textContent="תכנית המטרו בקנה מידה ארצי · טבעות ותחום ההשפעה";
  label.appendChild(labelText);svg.appendChild(label);
  wrap.appendChild(svg);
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
  caption.innerHTML='<h2>מונומנטים ושכבות תרבותיות</h2><span>סקירה כרונולוגית · לחצו על ממצא במפה</span>';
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
