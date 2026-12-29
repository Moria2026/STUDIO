(function(){
  "use strict";
  const deck=document.querySelector(".deck[data-slides]");
  if(!deck)return;
  document.body.classList.add("deck-page");
  deck.classList.add("settling-deck");
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const names=["תצלום אוויר","מפת בינוי","צירי תנועה","העיר העתיקה, התחדשות ותעשייה","המטרו בהתמקמות","שאלת המחקר"];
  const legend=[
    ["route","תוואי המטרו",0],["station","תחנת רמלה מרכז",0],["rings","טבעות השפעה",0],
    ["building","בינוי",1],["rail","מסילת רכבת ישראל",2],["light","הקו החום – רכבת קלה עתידית",2],
    ["historic","העיר העתיקה",3],["renewal","התחדשות ותעשייה",3]
  ];
  let current=0,stage=0,frames=[],breadcrumb=null,images=[],buttons=[],legendRows=[],copy,representation,repButtons=[],graphic,legendKey,scrollLock=0,wheelLock=0;
  const ns="http://www.w3.org/2000/svg";
  function el(tag,klass,content){
    const node=document.createElement(tag);if(klass)node.className=klass;if(content)node.textContent=content;return node;
  }
  function createMap(list){
    const section=el("section","settling-map-section");section.setAttribute("aria-label","מפת שכבות ההתמקמות");
    const shell=el("div","settling-map-shell");
    const visual=el("div","settling-map-visual");
    const tabs=el("nav","settling-layer-controls");tabs.setAttribute("aria-label","שכבות המפה");
    names.slice(0,4).forEach((label,i)=>{
      const button=el("button","settling-layer-button",label);button.type="button";
      button.addEventListener("click",()=>goTo(i));tabs.append(button);buttons.push(button);
    });
    graphic=el("div","settling-map-graphic");

    const svg=document.createElementNS(ns,"svg");svg.setAttribute("class","settling-plan-svg");svg.setAttribute("viewBox","860 252 1096 1064");svg.setAttribute("aria-label","מפת ההתמקמות");svg.setAttribute("role","img");
    const clipDefs=document.createElementNS(ns,"defs"),clip=document.createElementNS(ns,"clipPath"),crop=document.createElementNS(ns,"rect");clip.id="settling-exact-map-crop";crop.setAttribute("x","860");crop.setAttribute("y","252");crop.setAttribute("width","1096");crop.setAttribute("height","1064");clip.append(crop);clipDefs.append(clip);svg.append(clipDefs);
    // The aerial is the introduction. From building plan onward, keep 10.webp
    // mounted at its original scale. Both transparent layers use the exact crop.
    const layers=[
      [list[0].src,0,0,2732,1536],
      [list[1].src,0,0,2732,1536],
      ["images/slides/settling/rail-overlay.png",860,252,1096,1064],
      ["images/slides/settling/zones-overlay.png",860,252,1096,1064]
    ];
    svg.style.isolation="isolate";
    layers.forEach(([href,x,y,width,height],i)=>{
      const im=document.createElementNS(ns,"image");
      for(const [key,value] of Object.entries({href,x,y,width,height}))
        im.setAttribute(key,value);
      im.setAttribute("class","settling-map-layer");
      im.setAttribute("data-layer",i);
      im.setAttribute("clip-path","url(#settling-exact-map-crop)");
      if(i===3)im.style.mixBlendMode="multiply";
      svg.append(im);
      images.push(im);
    });
        const diagram=document.createElementNS(ns,"svg");diagram.setAttribute("class","settling-diagram-svg");diagram.setAttribute("viewBox","130 140 2382 1396");diagram.setAttribute("role","img");diagram.setAttribute("aria-label","המחשה תלת־ממדית של המטרו בהתמקמות");
    const dimg=document.createElementNS(ns,"image");dimg.setAttribute("href",list[4].src);dimg.setAttribute("width","2732");dimg.setAttribute("height","1536");
    const mask=document.createElementNS(ns,"rect");mask.setAttribute("x","2200");mask.setAttribute("y","58");mask.setAttribute("width","532");mask.setAttribute("height","126");mask.setAttribute("fill","#fff");diagram.append(dimg,mask);
    graphic.append(svg,diagram);visual.append(graphic);
    const aside=el("aside","settling-map-aside");
    const key=el("div","settling-map-key");legendKey=key;key.append(el("div","settling-key-heading","מקרא"));
    legend.forEach(([type,label,from])=>{
      const row=el("div","settling-key-row");row.dataset.from=from;
      const swatch=el("span","settling-key-swatch "+type);swatch.setAttribute("aria-hidden","true");
      row.append(swatch,el("span","settling-key-text",label));key.append(row);legendRows.push(row);
    });
    copy=el("p","settling-map-conclusion","המתחם נבחר במפגש בין העיר העתיקה, מערכות התחבורה ואזורי ההתחדשות והתעשייה.");
    representation=el("div","settling-view-toggle");representation.setAttribute("role","group");representation.setAttribute("aria-label","סוג תצוגה");
    ["מבט־על","המחשה תלת־ממדית"].forEach((label,i)=>{const button=el("button","settling-view-button",label);button.type="button";button.addEventListener("click",()=>goTo(i+3));representation.append(button);repButtons.push(button);});
    aside.append(copy);shell.append(aside,visual,key);section.append(shell);return section;
  }
  function createOriginal(s){
    const section=el("section","deck-slide-frame settling-original settling-question"); if(s.page===14){const question=el("p","settling-question-text",s.alt.replace(/\s+,/g,", ").replace(/\s+\?/g,"?"));section.append(question);return section;}
    const im=el("img","deck-slide");im.src=s.src;im.alt=s.alt;im.draggable=false;im.decoding="async";
    section.style.backgroundColor=s.bg||"#fff";section.append(im);
    if(s.page===13){
      const svg=document.createElementNS(ns,"svg");svg.setAttribute("class","metro-title-mask");svg.setAttribute("viewBox","0 0 2732 1536");svg.setAttribute("aria-hidden","true");
      const rect=document.createElementNS(ns,"rect");rect.setAttribute("x",2100);rect.setAttribute("y",58);rect.setAttribute("width",632);rect.setAttribute("height",126);rect.setAttribute("fill","#fff");svg.append(rect);section.append(svg);
    }
    return section;
  }
  let questionTimer=0; function update(i,writeHash=true){
    const wasQuestion=current===5; current=i; window.StudioMobile?.update(i,6,false,false); document.body.classList.toggle("settling-question-focus",i===5); if(i===5&&!wasQuestion){ clearTimeout(questionTimer); document.body.classList.add("settling-question-pause"); questionTimer=setTimeout(()=>document.body.classList.remove("settling-question-pause"),1000); } else if(i!==5){clearTimeout(questionTimer);document.body.classList.remove("settling-question-pause");}
    if(i<4){
      stage=i;
      images.forEach((im,j)=>im.classList.toggle("is-active",j===0 ? stage===0 : j<=stage));
      buttons.forEach((b,j)=>b.setAttribute("aria-pressed",String(j===Math.min(stage,3))));
      // Reserve the full legend layout even before later layers appear.
      legendRows.forEach(row=>{
        row.style.visibility=Number(row.dataset.from)>stage?"hidden":"";
      });

      representation.classList.toggle("is-visible",stage>=3);
      representation.setAttribute("aria-hidden",String(stage<3));
      repButtons.forEach((button,j)=>{button.setAttribute("aria-pressed",String(stage===j+3));button.tabIndex=stage>=3?0:-1;});
      
      graphic.querySelector(".settling-plan-svg").setAttribute("aria-hidden","false");
      
      legendKey.classList.toggle("is-hidden",stage===4);legendKey.setAttribute("aria-hidden",String(stage===4));
      copy.classList.toggle("is-visible",stage>=3);
      copy.setAttribute("aria-hidden",String(stage<3));
    }
    breadcrumb?.update(i);
    if(writeHash&&location.hash!=="#"+(i+1))history.replaceState(null,"","#"+(i+1));
  }
  function frameIndex(i){return i<4?0:i===4?1:2;}
  function goTo(i,instant=false){
    if(i<0){try{sessionStorage.setItem("studio-site-zoom-back","1");}catch(_){}window.navigateStudioChapter("metro.html#9");return;}
    if(i>=6){window.navigateStudioChapter("history.html");return;}
    const before=frameIndex(current),after=frameIndex(i);
    update(i,!instant||!!location.hash);
    if(before!==after||instant){
      scrollLock=performance.now()+(instant?100:950);
      if(instant)deck.scrollTop=frames[after].offsetTop;
      else deck.scrollTo({top:frames[after].offsetTop,behavior:motion.matches?"instant":"smooth"});
    }
  }
  function scrollUpdate(){
    if(performance.now()<scrollLock)return;
    const center=deck.scrollTop+deck.clientHeight/2;
    let pos=frames.findIndex(f=>center < f.offsetTop+f.clientHeight);
    if(pos<0)pos=2;
    const index=pos===0?stage:pos===1?4:5;
    if(index!==current)update(index);
  }
  function keydown(event){
    if(event.defaultPrevented||event.altKey||event.metaKey||event.ctrlKey||event.repeat)return;
    if(event.target instanceof HTMLElement && event.target.matches("input,textarea,select,[contenteditable='true']"))return;
    if(event.key==="ArrowDown"||event.key==="PageDown"){event.preventDefault();goTo(current+1);}
    else if(event.key==="ArrowUp"||event.key==="PageUp"){event.preventDefault();goTo(current-1);}
  }
  function wheel(event){
    if(current>3||event.ctrlKey||event.shiftKey||Math.abs(event.deltaY)<2)return;
    if(deck.scrollTop>12)return;
    if(event.deltaY>0&&current<3||event.deltaY<0&&current>0){
      event.preventDefault();
      if(performance.now()<wheelLock)return;
      wheelLock=performance.now()+480;goTo(current+(event.deltaY>0?1:-1));
    }else if(performance.now()<wheelLock)event.preventDefault();
  }
  if(location.hash && location.hash!=="#1")deck.replaceChildren();
  fetch(deck.dataset.slides).then(r=>{if(!r.ok)throw Error("slides");return r.json()}).then(data=>{
    const mapFrame=createMap(data.slides);const diagramFrame=el("section","deck-slide-frame settling-diagram-frame");const diagram=graphic.querySelector(".settling-diagram-svg");diagramFrame.append(diagram);frames=[mapFrame,diagramFrame,createOriginal(data.slides[5])];
    deck.replaceChildren(...frames);deck.tabIndex=-1;window.StudioMobile?.bindNavigation(d=>goTo(current+d));
    breadcrumb=window.createStudioBreadcrumb?.("התמקמות",names.map((title,index)=>({title,index})),goTo);
    const start=Math.min(6,Math.max(1,parseInt(location.hash.slice(1),10)||1))-1;
    update(0,false);requestAnimationFrame(()=>goTo(start,true));
    document.addEventListener("keydown",keydown);
    deck.addEventListener("wheel",wheel,{passive:false});
    deck.addEventListener("scroll",scrollUpdate,{passive:true});
    window.addEventListener("hashchange",()=>{let i=parseInt(location.hash.slice(1),10);if(i>=1&&i<=6)goTo(i-1,true)});
    window.addEventListener("resize",()=>{deck.scrollTop=frames[frameIndex(current)].offsetTop;});
  }).catch(err=>{console.error(err);deck.textContent="לא ניתן לטעון את המפות."});
})();