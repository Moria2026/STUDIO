const svg=document.querySelector('#cut'), world=document.querySelector('#world');
const still=matchMedia('(prefers-reduced-motion: reduce)').matches, fine=matchMedia('(hover: hover) and (pointer: fine)').matches;
const rect=(x,y,w,h,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'"/>';
const path=(d,fill,stroke='none',sw=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
// Icons come from the Phosphor sprite at the top of index.html.
const ic=name=>'<svg class="ic" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const DEEP=345, BELOW=370; // the cut reaches 42 m (345 units) and the view shows 370 units (45 m) of ground below the street. 8.18 units a metre
let VT=0, VH=190+BELOW; // the sky above the street grows with the tallest building in frame
const dugAt=y=>Math.max(0,Math.min(1,(VT+y*VH-190)/DEEP)); // pointer height -> how far the ground is opened
const segDist=(x,a,b)=>Math.min(...[-circuit,0,circuit].map(o=>x<a+o?a+o-x:x>b+o?x-b-o:0));
const skyFor=x=>{const near=SECTION.segs.reduce((best,seg)=>{const d=segDist(x,seg[1],seg[2]);return d<best[0]?[d,seg[3]]:best;},[1e9,0]);return Math.min(0,190-Math.max(190,near[1]*8.18+12));};
const nearest=x=>SECTION.segs.reduce((best,seg)=>{const d=segDist(x,seg[1],seg[2]);return d<best[0]?[d,seg[0]]:best;},[1e9,''])[1];
const segMid=n=>{const seg=SECTION.segs.find(q=>q[0].includes(n));return (seg[1]+seg[2])/2;};
const circuit=SECTION.w,wrap=x=>((x%circuit)+circuit)%circuit;
const tiles=id=>[-circuit,0,circuit].map((x,i)=>'<use class="tile'+i+'" href="#'+id+'" x="'+x+'"/>').join('');
const photo=(id,x,y,w,h)=>'<image href="cover/photos/'+id+'.webp" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid slice"/>';
const exhibits=['jug','bowl','disc','weight0','plaque','weight1','shell','weight2','weight3'];
const railcars=many(3,i=>'<g transform="translate('+i*51+' 0)">'+path('M0 0Q1-5 6-6H46L50-2V11H0Z','#dfdcce','#474950',.8)+rect(0,6,50,2,'#b73c43')+many(6,j=>rect(4+j*7,-3,5,4,'#304b61'))+many(6,j=>rect(4+j*7,2,5,3,'#405b6e'))+'<circle cx="8" cy="12" r="2" fill="#36343a"/><circle cx="42" cy="12" r="2" fill="#36343a"/></g>');
// The section below the street, drawn to the documented depths (תיק התיעוד, עמ׳ 105):
// fill to 3 m, sand and clay to the bottom of the boreholes at ~12 m, kurkar 18–25 m, unknown below. The metro runs at 37.5 m (station section 1-1, תת״ל 101/א).
// The patterns tile on their own widths; the loop's seam is a few units of pattern phase and does not show.
const metre=m=>190+m*8.18;
const wave=(y,amp,tone,weight)=>path('M0 '+y+many(Math.ceil(circuit/100),i=>'q50 '+(i%2?-amp:amp)+' 100 0'),'none',tone,weight);
const strata=[[0,3,'#302724','rubble'],[3,12,'#352a21','sand'],[12,18,'#2a221e',''],[18,25,'#1f1c1b','kurkar'],[25,50,'#1a1817','kurkar']];
const textures='<pattern id="rubble" width="50" height="25" patternUnits="userSpaceOnUse">'+path('M6 8l4-2 3 2-1 3h-5zM29 17l5-1 2 3-3 2-4-1zM40 5h3l1 2-2 2-2-1z','#3e332d')+'</pattern>'+
 '<pattern id="sand" width="20" height="13" patternUnits="userSpaceOnUse"><circle cx="3" cy="4" r=".8" fill="#4d3c2f"/><circle cx="12" cy="9" r=".7" fill="#4d3c2f"/><circle cx="16" cy="2" r=".5" fill="#4d3c2f"/></pattern>'+
 '<pattern id="kurkar" width="39" height="22" patternUnits="userSpaceOnUse"><ellipse cx="10" cy="7" rx="6" ry="3.4" fill="none" stroke="#2f2b28"/><ellipse cx="29" cy="16" rx="5" ry="3" fill="none" stroke="#2f2b28"/></pattern>'+
 '<linearGradient id="beam"><stop stop-color="#fff1d2" stop-opacity=".5"/><stop offset="1" stop-color="#fff1d2" stop-opacity="0"/></linearGradient>';
const layered=strata.map(([a,b,fill,tex])=>rect(0,metre(a),circuit,metre(b)-metre(a),fill)+(tex?rect(0,metre(a),circuit,metre(b)-metre(a),'url(#'+tex+')'):'')).join('')+[3,12].map(m=>wave(metre(m),2.2,'#5d4639',1.3)).join('');
// The metro tunnel: segment rings, a lit strip and ceiling lamps that come up as the cut reaches it.
const tunnel=rect(0,337,circuit,68,'#17191d')+many(Math.ceil(circuit/39),i=>rect(i*39,343,1,53,'#22242a'))+path('M0 342h'+circuit+'M0 397h'+circuit,'none','#918b85',2)+
 '<path id="strip" d="M0 345h'+circuit+'" stroke="#e57d9b" stroke-width="1.4" opacity="0"/>'+'<g id="lamps" opacity=".25">'+many(Math.ceil(circuit/78),i=>rect(i*78+30,343.6,7,1.8,'#f6dccb'))+'</g>';
// Depth marks on the right wall of the cut (Hebrew reads from the right), placed every frame.
const marks=[[3,'3 מ׳',1],[12,'12 מ׳',1],[18,'18 מ׳',1],[25,'25 מ׳',1],[37.5,'37.5 מ׳ · המטרו',2],[1.5,'שכבת מילוי',0],[7.5,'חול וחרסית',0],[15,'מתחת לקידוחים',0],[21.5,'כורכר',0],[30,'לא ידוע',0]];
const ruler='<g id="ruler" font-family="SouthWest,Arial,sans-serif" paint-order="stroke" stroke="#141212" stroke-width="2.6" stroke-linejoin="round">'+
 marks.map(([m,text,kind])=>'<g data-y="'+metre(m)+'" opacity="0">'+(kind===1?'<path d="M0 0h-9" stroke="#d9cfc4" stroke-width="1"/>':'')+
 '<text x="'+(kind===1?-13:-4)+'" y="3" direction="rtl" text-anchor="start" font-size="'+(kind===1?8.5:7.5)+'" fill="'+['#b9ab9d','#efe6dc','#ff9fbd'][kind]+'">'+text+'</text></g>').join('')+'</g>';
// The Brown Line is elevated: a viaduct with piers every 180 units (world-fixed) and a train that crosses the view.
const brownCars=many(3,i=>'<g transform="translate('+i*51+' 0)">'+path('M0 0Q1-5 6-6H46L50-2V11H0Z','#f3eee6','#3a2e26',.8)+rect(0,6,50,2,'#8a5a3b')+many(6,j=>rect(4+j*7,-3,5,4,'#6b5d52'))+many(6,j=>rect(4+j*7,2,5,3,'#8c7e72'))+'<circle cx="8" cy="12" r="2" fill="#3a2e26"/><circle cx="42" cy="12" r="2" fill="#3a2e26"/></g>');
const brownLine='<g id="viaduct">'+rect(0,118,2700,4,'#f3eee6')+path('M0 118H2700M0 122H2700','none','#3a2e26',.8)+many(15,i=>rect(i*180+40,122,5,68,'#f3eee6')+path('M'+(i*180+40)+' 122v68M'+(i*180+45)+' 122v68','none','#3a2e26',.8))+'</g><g id="brownTrain" visibility="hidden">'+brownCars+'<text x="74" y="10" text-anchor="middle" font-size="4" fill="#6b4a33">הקו החום</text></g>';
const surfaceRail='<g id="passing">'+railcars+'<text x="74" y="10" text-anchor="middle" font-size="4" fill="#203956">רכבת ישראל</text></g>';
svg.innerHTML='<defs><style>'+SECTION.css+'</style>'+SECTION.defs+'<g id="ramla" transform="translate('+(-SECTION.x0*SECTION.s)+' '+(190-SECTION.ground*SECTION.s)+') scale('+SECTION.s+')">'+SECTION.body+'</g><clipPath id="world-width"><rect x="0" y="-600" width="'+circuit+'" height="1200"/></clipPath><pattern id="earth" width="110" height="38" patternUnits="userSpaceOnUse"><rect width="110" height="38" fill="#493930"/>'+path('M-4 8q22 6 47 1t72 2M0 21q42-8 75 0t40-2M-4 33q48-6 80-2t40-1','none','#745b49',1.5)+'</pattern>'+textures+'<path id="hole"/><clipPath id="opening"><use href="#hole"/></clipPath></defs><g id="quake">'+
'<defs><g id="surface">'+rect(-1,-400,circuit+2,590,'#f3eee6')+'<use href="#ramla" clip-path="url(#world-width)"/>'+rect(-1,191,circuit+2,BELOW,'url(#earth)')+'</g></defs>'+tiles('surface')+brownLine+surfaceRail+
'<g clip-path="url(#opening)"><defs><g id="below">'+layered+'<use href="#ramla"/>'+path('M0 320Q380 297 704 317T'+circuit+' 320','none','#765b50',8)+'<g transform="translate(0 102)">'+tunnel+'</g></g></defs>'+tiles('below')+'<g id="train">'+path('M302 368l78 -10v30l-78 -8z','url(#beam)')+many(4,i=>rect(i*76,362,72,25,'#ecddd5')+rect(i*76,380,72,4,'#e57d9b')+many(7,j=>rect(i*76+4+j*9,366,6,8,'#f2dcb2'))+'<circle cx="'+(i*76+11)+'" cy="391" r="4" fill="#9a9690"/><circle cx="'+(i*76+59)+'" cy="391" r="4" fill="#9a9690"/>')+'</g>'+'<g id="shade" fill="none" stroke="#0b0908" stroke-linejoin="round">'+[34,20,9].map(w=>'<use href="#hole" stroke-width="'+w+'" stroke-opacity=".16"/>').join('')+'</g>'+ruler+'</g>'+'<path id="lip" fill="#6c5143" stroke="#cda99b" stroke-width="1"/><g id="beds">'+many(3,i=>'<path fill="none" stroke="'+['#aa8571','#8d6d5d','#735446'][i]+'" stroke-width="'+(2+i)+'"/>')+'</g>'+'<g id="grit">'+many(52,i=>path('M-3 -2l4 -1 3 3 -2 3 -5 -1Z',['#b48962','#d5ba93','#715544','#c29879'][i%4]))+'</g><g id="finds">'+many(10,i=>'<g opacity="0">'+photo(exhibits[i%exhibits.length],-24,-24,48,48)+'</g>')+'</g></g>';
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
// A smooth minimum: the floor eases onto a level instead of stopping at a hard corner.
const smin=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h);};
// Draws a smooth curve through the points (Catmull-Rom), so the cut has no sharp kinks between them.
const xy=(x,y)=>x.toFixed(1)+' '+y.toFixed(1);
function curve(p,start){let d=(start?'M':'L')+xy(p[0][0],p[0][1]);
 for(let i=0;i<p.length-1;i++){const a=p[i-1]||p[i],b=p[i],c=p[i+1],e=p[i+2]||c;
  d+='C'+xy(b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6)+' '+xy(c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6)+' '+xy(c[0],c[1]);}
 return d;}
let center=segMid('שער השוק'),focus=center,depth=0,span=660,timer=0,drag=null,stamp=0;
const aperture=document.querySelector('#hole'), objs=[...document.querySelector('#finds').children], train=document.querySelector('#train');
let shownK=0,tilesOn='';
function applyView(){span=world.clientWidth/Math.max(1,svg.clientHeight)*VH;svg.setAttribute('viewBox',[center-span/2,VT,span,VH].join(' '));world.style.setProperty('--ground',((190-VT)/VH*100).toFixed(2)+'%');
 // Line weights are in screen pixels: 1 / (screen pixels per unit x the drawing's scale). Updated in 3% steps, since each change restyles the drawing.
 const k=VH/Math.max(1,svg.clientHeight)/SECTION.s;if(Math.abs(k/shownK-1)>.03){shownK=k;svg.style.setProperty('--k',k.toFixed(3));}
 // The street loops through three copies; only the copies in view are drawn.
 const want=(center-span/2<0?'1':'0')+(center+span/2>circuit?'1':'0');
 if(want!==tilesOn){tilesOn=want;svg.querySelectorAll('.tile0').forEach(u=>u.style.display=want[0]==='1'?'':'none');svg.querySelectorAll('.tile2').forEach(u=>u.style.display=want[1]==='1'?'':'none');}}
function resize(){applyView();svg.setAttribute('preserveAspectRatio','none');wake();}
const breadth=document.querySelector('#breadth'), lip=document.querySelector('#lip'), beds=[...document.querySelector('#beds').children];
let spread=.35, shownDepth=0, shownSpread=.35, head=focus, tail=focus, hoverAnchor=null;
function setSpread(v){spread=clamp(v,0,1);breadth.value=Math.round(spread*100);breadth.style.setProperty('--fill',breadth.value+'%');wake();}
breadth.oninput=()=>setSpread(breadth.value/100);
const flights=Array(10).fill(null);let nextBirth=0,birth=0;
const grit=[...document.querySelector('#grit').children],passing=document.querySelector('#passing'),viaduct=document.querySelector('#viaduct'),brownTrain=document.querySelector('#brownTrain');
const quake=document.querySelector('#quake'),strip=document.querySelector('#strip'),lamps=document.querySelector('#lamps'),markEls=[...document.querySelector('#ruler').children],cue=document.querySelector('#cue');
let edge=0,broken=false,kick=0,gritShown=true,lastCrack=-9,shownLit='';
const placeText=document.querySelector('#place span'),digButton=document.querySelector('#dig'),edges=[...document.querySelectorAll('.pan-edge')];
const gauge=document.querySelector('#gauge'),metresText=document.querySelector('#metres'),layerText=document.querySelector('#layer'),core=gauge.querySelector('.core');
const layers=['שכבת מילוי','חול וחרסית','מתחת לקידוחים','כורכר','לא ידוע','המטרו · 37.5 מ׳'];
let gaugeOn=false,shownMetres=-1,shownLayer=-1,shownCore='',shownPlace='',digState=-1;
if(still)svg.pauseAnimations();
// The moment the ground gives way: a jolt, a thud and, on phones, a short buzz.
function crack(){kick=1;cue?.classList.add('gone');const now=performance.now()/1000;if(now-lastCrack<1.2)return;lastCrack=now;if(!fine&&navigator.userActivation?.hasBeenActive!==false)navigator.vibrate?.(18);}
function draw(ms){
 timer=0;const t=ms/1000,dt=clamp(t-stamp,.001,.05);stamp=t;
 if(edge&&(!drag||drag.mode==='dig')){center=wrap(center+edge*span*.68*dt);focus=center+Math.sign(edge)*span*.45;applyView();label();}
 const ease=1-Math.exp(-dt*12);
 {const want=skyFor(wrap(focus));if(Math.abs(want-VT)>.2){VT+=(want-VT)*(1-Math.exp(-dt*3.2));VH=190-VT+BELOW;applyView();}}
 const before=shownDepth;
 shownDepth+=(depth-shownDepth)*ease;shownSpread+=(spread-shownSpread)*ease;
 // How fast the ground is moving drives the shake, the dust and the rumble.
 const speed=(shownDepth-before)/dt, open=shownDepth>.03;
 if(open&&!broken)crack();broken=open;
 kick*=Math.exp(-dt*3);if(speed>0)kick=Math.max(kick,Math.min(1,speed*.12));
 const amp=still?0:Math.min(3.2,Math.max(0,speed)*.5+Math.max(0,-speed)*.18+kick*1.6);
 quake.setAttribute('transform',amp>.05?'translate('+((Math.random()-.5)*2*amp).toFixed(2)+' '+((Math.random()-.5)*1.2*amp).toFixed(2)+')':'');
 if(Math.abs(focus-head)>circuit/2){const shift=Math.sign(focus-head)*circuit;head+=shift;tail+=shift;flights.forEach(f=>{if(f)f.x+=shift;});}head+=(focus-head)*ease;tail+=(head-tail)*(1-Math.exp(-dt*4));
 const width=span*(.095+.43*shownSpread), lag=clamp(head-tail,-width*.65,width*.65);
 const upper=[],underside=[],lower=[],lines=[[],[],[]],fx=[],fy=[];
 for(let i=0;i<=54;i++){
  const u=i/27-1, side=u<0?-1:1;
  const x=head+u*(width-side*lag*.65);
  const envelope=(1-Math.pow(Math.abs(u),3))**2;
  // A broad swell shapes the floor and the bands under it; the spoil heap on top keeps a finer rubble.
  const swell=Math.sin(x*.053)+.52*Math.sin(x*.139),rubble=swell+.25*Math.cos(x*.34);
  const pull=envelope*shownDepth;
  const top=190; // the opening starts at the street line: the ground never rises above it
  // The floor settles just under the tunnel instead of running out of the frame.
  const floor=smin(190+pull*(DEEP+swell*6+8*Math.sin(u*6+(still?0:t*1.3))),540,10);
  upper.push([x,top]);underside.push([x,190+pull*(5+rubble*1.7)]);
  lower.push([x,floor]);fx.push(x);fy.push(floor);
  // The bands under the floor stay parallel and never cross.
  lines.forEach((l,k)=>l.push([x,floor+pull*(3+k*4.5+swell*(.6+k*.3))]));
 }
 aperture.setAttribute('d',curve(upper,true)+curve(lower.slice().reverse(),false)+'Z');
 lip.setAttribute('d',curve(upper,true)+curve(underside.reverse(),false)+'Z');
 beds.forEach((el,i)=>el.setAttribute('d',shownDepth>.004?curve(lines[i],true):''));
 // Each depth mark sits on the right wall at its depth, and shows once the cut has gone past it.
 const bottom=Math.max(...fy);
 markEls.forEach(g=>{
  const y=+g.dataset.y+5;let i=54;while(i>27&&fy[i]<y)i--;
  const shown=fy[i]<y?0:clamp((bottom-y)/16,0,1);
  g.setAttribute('opacity',shown.toFixed(2));
  if(shown)g.setAttribute('transform','translate('+(fx[i+1]+(fx[i]-fx[i+1])*clamp((y-fy[i+1])/(fy[i]-fy[i+1]||1),0,1)-4).toFixed(1)+' '+(y-5)+')');
 });
 // The tunnel lights up as the cut reaches it.
 // (Both live in the tiled underground, so write only on change: each write re-clones the tiles.)
 const lit=clamp((shownDepth-.72)/.24,0,1).toFixed(2);if(lit!==shownLit){shownLit=lit;strip.setAttribute('opacity',lit*.9);lamps.setAttribute('opacity',.25+lit*.75);}
 // The depth gauge reads the deepest point of the cut (42 m when fully open) against the documented layers.
 const exact=shownDepth*DEEP/8.18,metres=Math.min(42,Math.floor(exact)),on=shownDepth>.03;
 if(on!==gaugeOn){gaugeOn=on;gauge.classList.toggle('on',on);}
 if(metres!==shownMetres){shownMetres=metres;metresText.textContent=metres;const layer=metres<3?0:metres<12?1:metres<18?2:metres<25?3:metres<33?4:5;
  if(layer!==shownLayer){shownLayer=layer;layerText.textContent=layers[layer];gauge.classList.toggle('metro',layer===5);if(on)play(layerText,{opacity:[0,1],y:[5,0]});}}
 const drilled=Math.min(100,exact/42*100).toFixed(1)+'%';if(drilled!==shownCore){shownCore=drilled;core.style.setProperty('--d',drilled);}
 if(!still && shownDepth>.14 && t>=nextBirth){
  const slot=birth%objs.length,angle=birth*2.39996;
  flights[slot]={start:t,x:head+Math.sin(angle)*width*.19,angle};
  objs[slot].firstElementChild.setAttribute('href','cover/photos/'+exhibits[birth%exhibits.length]+'.webp');
  nextBirth=t+.69;birth++;
 }
 let airborne=false;
 objs.forEach((o,i)=>{
  const f=flights[i];if(!f)return;
  const age=(t-f.start)/6.6;
  if(age>=1){o.setAttribute('opacity',0);flights[i]=null;return;}
  airborne=true;
  const orbit=age*6+f.angle,z=(1+Math.cos(orbit))/2,size=(.31+z*.98)*Math.min(1,age*10);
  const x=f.x+Math.sin(orbit)*Math.min(span*.23,150)*Math.sin(age*Math.PI*.8);
  const y=209-age*(155+35*Math.cos(f.angle))+14*Math.sin(orbit*1.4);
  o.setAttribute('opacity',Math.min(1,age*12,(1-age)*8));
  o.setAttribute('transform','translate('+x+' '+y+') rotate('+(f.angle*12+age*162)+') scale('+(size*(.21+.79*Math.abs(Math.cos(orbit))))+' '+size+')');
 });
 // Grit spills from the lip; a fresh crack throws it higher. Nothing to draw while the ground is shut.
 const burst=still?0:kick;
 if(shownDepth>.002||burst>.01){gritShown=true;grit.forEach((el,i)=>{
  const age=(t*(.49+i%7*.06)+i*.618)%1,side=i%2?1:-1;
  const x=head+side*width*(.13+i%13*.05)+side*age*(10+i%9*3)*(1+burst);
  const y=194+shownDepth*(12+i%6*8)-Math.sin(age*Math.PI)*(15+i%19)*(1+burst*1.6)+age*age*51;
  el.setAttribute('transform','translate('+x+' '+y+') rotate('+(i*41+age*230)+') scale('+(Math.max(shownDepth,burst*.5)*Math.min(1,(1-age)*4)*(.17+i%5*.22)*(1+burst*.8))+')');
 });}else if(gritShown){gritShown=false;grit.forEach(el=>el.setAttribute('transform','scale(0)'));}
 const rail=(t%8)/4;
 passing.setAttribute('visibility',rail<=1?'visible':'hidden');
 passing.setAttribute('transform','translate('+(center-span/2-164+rail*(span+180))+' 172)');
 const brown=((t+3.7)%11)/5.5;
 viaduct.setAttribute('transform','translate('+(Math.floor((center-span/2)/180)*180-180)+' 0)');
 brownTrain.setAttribute('visibility',brown<=1?'visible':'hidden');
 brownTrain.setAttribute('transform','translate('+(center+span/2+10-brown*(span+190))+' 107)');
 const pass=(t*.14)%1;train.setAttribute('transform','translate('+(focus-580+pass*1020)+' 102)');
 if(!document.hidden)timer=requestAnimationFrame(draw);
}
function wake(){if(!timer)timer=requestAnimationFrame(draw);}
function label(){const x=wrap(focus),name=nearest(x);
 if(name!==shownPlace){const first=!shownPlace;shownPlace=name;placeText.textContent=name;if(!first)play(placeText,{opacity:[0,1],y:[-5,0]});}
 // The dig button names the next step, with an icon for it: open, go down to the metro, close.
 const state=depth<.45?0:depth<.85?1:2;
 if(state!==digState){const first=digState<0;digState=state;digButton.innerHTML=ic(['shovel','line-down','line-up'][state])+'<span>'+['פתיחת הקרקע','להעמיק עד המטרו','סגירת החתך'][state]+'</span>';if(!first)play(digButton.firstChild,{scale:[.3,1],rotate:[-35,0]},springy);}}
// On a mouse, the edges darken and show a caret as the pointer nears them, before the street starts to slide.
function edgeHint(x){const side=x==null?0:Math.sign(x-.5),near=x==null?0:clamp((Math.abs(x-.5)-.25)/.08,0,1);
 edges.forEach(el=>el.style.setProperty('--o',side&&(el.dataset.side==='right')===(side>0)?(near*.45+Math.abs(edge)*.55).toFixed(2):'0'));}
function move(dx){center=wrap(center+dx);focus=center;resize();label();}
function deepen(value){depth=clamp(value,0,1);label();wake();}
function coords(e){const r=svg.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};}
svg.onpointerdown=e=>{edge=0;edgeHint(null);const p=coords(e);drag={...p,c:center,d:depth,w:spread,mode:null};focus=center+(p.x-.5)*span;svg.setPointerCapture(e.pointerId);label();wake();};
svg.onpointermove=e=>{const p=coords(e);if(!drag){if(e.pointerType==='mouse'){edge=Math.sign(p.x-.5)*clamp((Math.abs(p.x-.5)-.33)/.17,0,1)**1.7;edgeHint(p.x);if(edge){hoverAnchor=null;deepen(Math.max(depth,dugAt(p.y)));return;}focus=center+(p.x-.5)*span;const d=dugAt(p.y);if(d<=.015)hoverAnchor=null;else if(!hoverAnchor)hoverAnchor={x:p.x,w:spread};else setSpread(hoverAnchor.w+Math.abs(p.x-hoverAnchor.x)*1.5);deepen(d);}return;}
 const dx=p.x-drag.x,dy=p.y-drag.y;if(!drag.mode&&Math.max(Math.abs(dx),Math.abs(dy))>.014)drag.mode=Math.abs(dx)>Math.abs(dy)&&drag.y<(190-VT)/VH-.002?'pan':'dig';
 if(drag.mode==='pan'){center=wrap(drag.c-dx*span);focus=center;resize();label();}
 if(drag.mode==='dig'){if(e.pointerType==='mouse'){edge=Math.sign(p.x-.5)*clamp((Math.abs(p.x-.5)-.33)/.17,0,1)**1.7;edgeHint(p.x);}focus=center+(drag.x+dx*.54-.5)*span;setSpread(drag.w+Math.abs(dx)*1.7);deepen(drag.d+dy*VH/220);}};
function release(){edge=0;edgeHint(null);if(drag?.mode==='dig')deepen(0);drag=null;hoverAnchor=null;}
svg.onpointerup=svg.onpointercancel=release;
svg.onpointerleave=e=>{edge=0;edgeHint(null);if(!drag&&e.pointerType==='mouse'){hoverAnchor=null;deepen(0);}};
document.querySelector('#prev').onclick=()=>move(-span*.46);document.querySelector('#next').onclick=()=>move(span*.46);
document.querySelector('#dig').onclick=()=>deepen(depth<.45?.5:depth<.85?1:0);
svg.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft'||e.key==='ArrowRight')move(e.key==='ArrowLeft'?-75:75);else deepen(depth+(e.key==='ArrowDown'?.16:-.16));};
svg.addEventListener('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;move(delta*(e.deltaMode===1?16:e.deltaMode===2?span:1)*span/world.clientWidth);},{passive:false});
document.addEventListener('visibilitychange',()=>{wake();});
// Show only the instructions for the device in hand.
document.querySelector('#hint').innerHTML=ic(fine?'mouse':'swipe')+'<span>'+(fine?'קרבי את הסמן לקצה כדי לנוע ברחוב. הורידי אותו אל הקרקע כדי לפתוח אותה: ככל שתרדי נמוך יותר הבקע יעמיק, ותנועה הצידה תרחיב אותו.':'החליקי לצדדים כדי לנוע ברחוב. משכי מהקרקע מטה כדי להעמיק, ואז הצידה כדי למתוח את הפתח. תנועה חזרה מצרה אותו.')+'</span>';
if(cue)cue.innerHTML='<span>'+(fine?'הורידי את הסמן אל הקרקע':'משכי מהקרקע מטה')+'</span>'+ic('arrow-down');
// A thin line across the top of the panorama fills as the photos arrive.
{const urls=[...new Set([...svg.querySelectorAll('image')].map(im=>im.getAttribute('href')).concat(exhibits.map(id=>'cover/photos/'+id+'.webp')))];let arrived=0;
 const count=()=>{arrived++;world.style.setProperty('--loaded',(arrived/urls.length).toFixed(3));if(arrived===urls.length)world.classList.add('loaded');};
 urls.forEach(url=>{const im=new Image();im.onload=im.onerror=count;im.src=url;});}
// Motion (motion.dev) adds springs to presses, swaps and the notes panel once it has loaded.
// Without it, or with reduced motion, everything works and simply snaps.
const springy={type:'spring',stiffness:520,damping:22};
function play(el,frames,options){const M=window.Motion;if(still||!M||!el)return;M.animate(el,frames,{duration:.32,ease:[.2,.8,.2,1],...options});}
function springs(){const M=window.Motion;if(still||!M||document.documentElement.classList.contains('springs'))return;document.documentElement.classList.add('springs');
 M.press('#motion button, #motion .enter',el=>{M.animate(el,{scale:.94},{type:'spring',stiffness:700,damping:32});return()=>M.animate(el,{scale:1},{type:'spring',stiffness:520,damping:14});});
 const notes=document.querySelector('#motion details'),body=notes.querySelector('.notes');let busy=false;
 notes.querySelector('summary').addEventListener('click',async e=>{e.preventDefault();if(busy)return;busy=true;
  try{if(!notes.open){notes.open=true;await M.animate(body,{height:[0,body.scrollHeight+'px'],opacity:[0,1]},{duration:.4,ease:[.2,.8,.2,1]});notes.scrollIntoView({block:'nearest',behavior:'smooth'});}
  else{await M.animate(body,{height:[body.offsetHeight+'px','0px'],opacity:[1,0]},{duration:.24,ease:[.4,0,.7,1]});notes.open=false;}}
  finally{body.style.height=body.style.opacity='';busy=false;}});}
if(window.Motion)springs();else document.querySelector('#motion-lib')?.addEventListener('load',springs);
// On wide screens the panorama takes the height that the header, the controls and the notes line leave free.
const others=['.mast','.dock','#motion summary'].map(q=>document.querySelector(q));
const fit=()=>document.querySelector('#motion').style.setProperty('--chrome',others.reduce((sum,el)=>sum+el.offsetHeight,1)+'px');
new ResizeObserver(fit).observe(others[0]);new ResizeObserver(fit).observe(others[1]);
new ResizeObserver(resize).observe(world);label();resize();
