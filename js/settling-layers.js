(function(){
  "use strict";
  const deck=document.querySelector(".deck[data-slides]");
  if(!deck)return;
  document.body.classList.add("deck-page");
  deck.classList.add("settling-deck");
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const titles=["תצלום אוויר","מפת בינוי","צירי תנועה","העיר העתיקה, התחדשות ותעשייה","המטרו בהתמקמות","שאלת המחקר"];
  const names=[titles[2],titles[3],"המתחם",titles[4],titles[5]];
  const legend=[
    ["route","תוואי המטרו",0],["station","תחנת רמלה מרכז",0],
    ["rail","מסילת רכבת ישראל",0],["light","הקו החום – רכבת קלה עתידית",0],
    ["historic","העיר העתיקה",1],["renewal","התחדשות ותעשייה",1]
  ];
  legend.push(["site",names[2],2]);
  let drawSite;
  let current=0,stage=0,frames=[],breadcrumb=null,legendRows=[],copy,graphic,zones,scrollLock=0,wheelLock=0;
  const ns="http://www.w3.org/2000/svg";
  function el(tag,klass,content){
    const node=document.createElement(tag);if(klass)node.className=klass;if(content)node.textContent=content;return node;
  }
  function createMap(list){
    const section=el("section","settling-map-section");section.setAttribute("aria-label","מפת שכבות ההתמקמות");
    const shell=el("div","settling-map-shell");
    const visual=el("div","settling-map-visual");
    graphic=el("div","settling-map-graphic");

    const svg=document.createElementNS(ns,"svg");svg.setAttribute("class","settling-plan-svg");svg.setAttribute("viewBox","860 252 1096 1064");svg.setAttribute("aria-label","מפת ההתמקמות");svg.setAttribute("role","img");
    function node(tag,attrs){
      const item=document.createElementNS(ns,tag);
      for(const [key,value] of Object.entries(attrs))item.setAttribute(key,value);
      svg.append(item);
      return item;
    }
    const layer=file=>node("image",{href:"images/slides/settling/"+file,x:860,y:252,width:1096,height:1064});
    layer("registered-aerial.webp");
    zones=layer("zones-overlay.png");
    zones.style.mixBlendMode="multiply";
    zones.style.filter="saturate(1.6)";
    layer("transport.png");
    // Centreline measured from the connected black outline in 10.webp,
    // relative to the same 1096 x 1064 crop as the overlays.
    const transform="translate(860 252)";
    const outline=node("path",{transform,d:"M315.46 260.78 L787.11 106.26 984.72 383.89 623.62 552.90 434.16 727.65 417.10 719.78 323.86 959.19 142.20 850.69 259.34 649.33 296.81 461.76 Z",fill:"none",stroke:"#151515","stroke-width":5,"stroke-linejoin":"round"});
    const nib=node("circle",{transform,r:5.5,fill:"#121212",stroke:"white","stroke-width":1.5});
    const length=outline.getTotalLength();
    outline.style.strokeDasharray=length+" "+length;
    let raf;
    drawSite=(visible,animate)=>{
      cancelAnimationFrame(raf);
      outline.style.visibility=visible?"visible":"hidden";
      nib.style.visibility="hidden";
      outline.style.strokeDashoffset=0;
      if(!visible||!animate||motion.matches)return;
      const start=performance.now();
      function paint(now){
        const t=Math.min(1,(now-start)/1100);
        const distance=t*length;
        const point=outline.getPointAtLength(distance);
        outline.style.strokeDashoffset=length-distance;
        nib.setAttribute("cx",point.x);
        nib.setAttribute("cy",point.y);
        nib.style.visibility=t<1?"visible":"hidden";
        if(t<1)raf=requestAnimationFrame(paint);
      }
      paint(start);
    };
    const diagram=document.createElementNS(ns,"svg");diagram.setAttribute("class","settling-diagram-svg");diagram.setAttribute("viewBox","130 140 2382 1396");diagram.setAttribute("role","img");diagram.setAttribute("aria-label","המחשה תלת־ממדית של המטרו בהתמקמות");
    const dimg=document.createElementNS(ns,"image");dimg.setAttribute("href",list[4].src);dimg.setAttribute("width","2732");dimg.setAttribute("height","1536");
    const mask=document.createElementNS(ns,"rect");mask.setAttribute("x","2200");mask.setAttribute("y","58");mask.setAttribute("width","532");mask.setAttribute("height","126");mask.setAttribute("fill","#fff");diagram.append(dimg,mask);
    graphic.append(svg,diagram);visual.append(graphic);
    const aside=el("aside","settling-map-aside");
    const key=el("div","settling-map-key");key.append(el("div","settling-key-heading","מקרא"));
    legend.forEach(([type,label,from])=>{
      const row=el("div","settling-key-row");row.dataset.from=from;
      const swatch=el("span","settling-key-swatch "+type);swatch.setAttribute("aria-hidden","true");
      row.append(swatch,el("span","settling-key-text",label));key.append(row);legendRows.push(row);
    });
    // Preserve the original eight-row legend footprint.
    const space=el("div","settling-key-row","\u00a0");space.setAttribute("aria-hidden","true");key.append(space);
    copy=el("p","settling-map-conclusion","המתחם נבחר במפגש בין העיר העתיקה, מערכות התחבורה ואזורי ההתחדשות והתעשייה.");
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
    const wasQuestion=current===4; current=i; window.StudioMobile?.update(i,5,false,false); document.body.classList.toggle("settling-question-focus",i===4); if(i===4&&!wasQuestion){ clearTimeout(questionTimer); document.body.classList.add("settling-question-pause"); questionTimer=setTimeout(()=>document.body.classList.remove("settling-question-pause"),1000); } else if(i!==4){clearTimeout(questionTimer);document.body.classList.remove("settling-question-pause");}
    if(i<3){
      drawSite(i===2,stage===1);
      stage=i;
      zones.style.visibility=stage>0?"visible":"hidden";
      // Reserve the full legend layout even before later layers appear.
      legendRows.forEach(row=>{
        row.style.visibility=Number(row.dataset.from)>stage?"hidden":"";
      });

      copy.classList.toggle("is-visible",stage>=2);
      copy.setAttribute("aria-hidden",String(stage<2));
    }
    breadcrumb?.update(i);
    if(writeHash&&location.hash!=="#"+(i+1))history.replaceState(null,"","#"+(i+1));
  }
  function frameIndex(i){return i<3?0:i===3?1:2;}
  function goTo(i,instant=false){
    if(i<0){try{sessionStorage.setItem("studio-site-zoom-back","1");}catch(_){}window.navigateStudioChapter("metro.html#9");return;}
    if(i>=5){window.navigateStudioChapter("history.html");return;}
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
    const index=pos===0?stage:pos===1?3:4;
    if(index!==current)update(index);
  }
  function keydown(event){
    if(event.defaultPrevented||event.altKey||event.metaKey||event.ctrlKey||event.repeat)return;
    if(event.target instanceof HTMLElement && event.target.matches("input,textarea,select,[contenteditable='true']"))return;
    // אותם מקשים כמו בשאר המצגות: שמאלה ורווח = הבא, ימינה = הקודם
    const button=event.target instanceof Element&&event.target.closest("button");
    if(button&&(event.key===" "||button.getAttribute("aria-expanded")==="true"||button.closest(".metro-section-nav, .site-nav")))return;
    if(["ArrowDown","PageDown","ArrowLeft"," "].includes(event.key)){event.preventDefault();goTo(current+1);}
    else if(["ArrowUp","PageUp","ArrowRight"].includes(event.key)){event.preventDefault();goTo(current-1);}
  }
  function wheel(event){
    if(current>2||event.ctrlKey||event.shiftKey||Math.abs(event.deltaY)<2)return;
    if(deck.scrollTop>12)return;
    if(event.deltaY>0&&current<2||event.deltaY<0&&current>0){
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
    const start=Math.min(5,Math.max(1,parseInt(location.hash.slice(1),10)||1))-1;
    update(0,false);requestAnimationFrame(()=>goTo(start,true));
    document.addEventListener("keydown",keydown);
    deck.addEventListener("wheel",wheel,{passive:false});
    deck.addEventListener("scroll",scrollUpdate,{passive:true});
    window.addEventListener("hashchange",()=>{let i=parseInt(location.hash.slice(1),10);if(i>=1&&i<=5)goTo(i-1,true)});
    window.addEventListener("resize",()=>{deck.scrollTop=frames[frameIndex(current)].offsetTop;});
  }).catch(err=>{console.error(err);deck.textContent="לא ניתן לטעון את המפות."});
})();