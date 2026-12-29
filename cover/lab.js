const svg=document.querySelector('#cut'), world=document.querySelector('#world');
const still=matchMedia('(prefers-reduced-motion: reduce)').matches, fine=matchMedia('(hover: hover) and (pointer: fine)').matches;
const rect=(x,y,w,h,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'"/>';
const path=(d,fill,stroke='none',sw=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
// Icons come from the Phosphor sprite at the top of index.html.
const ic=name=>'<svg class="ic" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const DEEP=345, BELOW=370; // the cut reaches 42 m (345 units) and the view shows 370 units (45 m) of ground below the street. 8.18 units a metre
const VT=-110, VH=190-VT+BELOW; // one scale along the whole street: 37 m of sky, so the White Tower (30.5 m) shows whole with sky above it. Only the planned district (59 m) is cut by the top edge
const dugAt=y=>Math.max(0,Math.min(1,(VT+y*VH-190)/DEEP)); // pointer height -> how far the ground is opened
const segDist=(x,a,b)=>Math.min(...[-circuit,0,circuit].map(o=>x<a+o?a+o-x:x>b+o?x-b-o:0));
const nearest=x=>SECTION.segs.reduce((best,seg)=>{const d=segDist(x,seg[1],seg[2]);return d<best[0]?[d,seg[0]]:best;},[1e9,''])[1];
const segMid=n=>{const seg=SECTION.segs.find(q=>q[0].includes(n));return (seg[1]+seg[2])/2;};
const circuit=SECTION.w,wrap=x=>((x%circuit)+circuit)%circuit;
const tiles=id=>[-circuit,0,circuit].map((x,i)=>'<use class="tile'+i+'" href="#'+id+'" x="'+x+'"/>').join('');
const photo=(id,x,y,w,h)=>'<image href="cover/photos/'+id+'.webp" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid slice"/>';
// People walking along the facades, as on the main cut: each one goes back and forth along the street, legs swinging.
// They are spread along the places (SECTION.segs) a few every 200 units, many more at the market. Dark limbs, so they read against the bright photos.
function walker(x,i){
 const d=46+(i*31)%124;
 const limb=(y,l,angle)=>'<path d="M0 '+y+'v'+l+'" stroke="#3a2e26" stroke-width="1.5"><animateTransform attributeName="transform" type="rotate" values="'+angle+' 0 '+y+';'+(-angle)+' 0 '+y+';'+angle+' 0 '+y+'" dur=".84s" repeatCount="indefinite"/></path>';
 return '<g transform="translate('+x.toFixed(1)+' 188)"><g><animateTransform attributeName="transform" type="translate" values="0 0;'+d+' 0;0 0" dur="'+(12+i%5)+'s" begin="-'+(i%8)+'s" repeatCount="indefinite"/><circle cy="-12" r="2" fill="#5b4a3d"/>'+path('M0 -10v6','none',i%2?'#8a6f5c':'#2f3439',3)+limb(-4,5,28)+limb(-4,5,-28)+limb(-9,4,-31)+'</g></g>';
}
let walkerN=0;
const crowd=SECTION.segs.map(([name,a,b])=>{const n=Math.max(1,Math.round((b-a)/(name.includes('שוק')?45:200)));return many(n,j=>walker(a+(j+.5)*(b-a)/n-30,walkerN++));}).join('');
const exhibits=['jug','bowl','disc','weight0','plaque','weight1','shell','weight2','weight3'];
// The Israel Railways train is a photo, straightened and cut out by tools/streets/align_train.py: an engine and four coaches, 129.3 m at the scale of the section.
const RAIL=1058,railcars='<image href="cover/israel-railways.webp?v=4" x="0" y="-20" width="'+RAIL+'" height="38" preserveAspectRatio="none"/>';
// The section below the street, drawn to the documented depths (תיק התיעוד, עמ׳ 105):
// fill to 3 m, sand and clay to the bottom of the boreholes at ~12 m, kurkar 18–25 m, kurkar and clay below. The metro runs at 37.5 m (station section 1-1, תת״ל 101/א).
// The patterns tile on their own widths; the loop's seam is a few units of pattern phase and does not show.
const metre=m=>190+m*8.18;
const wave=(y,amp,tone,weight)=>path('M0 '+y+many(Math.ceil(circuit/100),i=>'q50 '+(i%2?-amp:amp)+' 100 0'),'none',tone,weight);
// Each layer is drawn after the real structure of its ground, in faint marks of one colour, so the layers differ without drawing the eye:
// fill: field stones, sherds and grit in no order (the IAA excavation reports in Ramla: hadashot 25741, 25765, 26032).
// sand and clay: bands as thick as in the file (p. 105, reading its dark bands as the clay). Fat clay shrinks and cracks into blocks, with lime nodules.
// below the boreholes: no data, so almost plain. Kurkar: wind-laid sets of dipping laminae that cut each other, with root casts.
// The last layer is not described in the file: its name and texture rest on the regional geology of the coastal plain, not on a borehole in Ramla.
const beds5=[['fill',0,3],['sand',3,12],['deep',12,18],['kurkar',18,25],['base',25,46]];
const soilMarks=(id,w,h,layer)=>{
 let seed=(layer+3)*97+11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;for(let i=0;i<5;i++)rnd();
 const f=v=>v.toFixed(1);let lines='',solids='';
 const grain=(x,y,r)=>solids+='M'+f(x-r)+' '+f(y)+'a'+f(r)+' '+f(r)+' 0 1 0 '+f(2*r)+' 0a'+f(r)+' '+f(r)+' 0 1 0 '+f(-2*r)+' 0';
 const sand=(y0,y1,density)=>{for(let i=0,n=w*(y1-y0)*density;i<n;i++)grain(rnd()*w,y0+rnd()*(y1-y0),.3+rnd()*.3);};
 const clay=(y0,y1)=>{const H=y1-y0,rows=Math.max(1,Math.round(H/6.5)),rh=H/rows;
  for(let r=0;r<rows;r++){const y=y0+(r+.5)*rh,start=rnd()*20;let x=start;
   while(true){const l=9+rnd()*12;if(x+l>w+start-3)break;
    lines+='M'+f(x)+' '+f(y+(rnd()-.5)*2)+'q'+f(l/2)+' '+f((rnd()-.5)*3.5)+' '+f(l)+' '+f((rnd()-.5)*2);
    if(rnd()<.6)lines+='M'+f(x+l*.9)+' '+f(y)+'l'+f((rnd()-.5)*4)+' '+f((rnd()<.5?-1:1)*rh*(.45+rnd()*.35));
    x+=l+3+rnd()*7;}}
  for(let i=0;i<w*H*.0012;i++)grain(rnd()*w,y0+2+rnd()*(H-4),.8+rnd()*.5);};
 const kurkar=(y0,y1,setHeight,roots)=>{const sets=Math.max(1,Math.round((y1-y0)/setHeight)),sh=(y1-y0)/sets;
  const face=(k,x)=>k===0?y0:k===sets?y1:y0+k*sh+Math.sin(x/w*Math.PI*4+k*2.1)*sh*.2; // whole waves, so the tile repeats without a step
  for(let k=0;k<sets;k++){const dir=k%2?-1:1;
   if(k){lines+='M0 '+f(face(k,0));for(let x=10;x<=w;x+=10)lines+='L'+x+' '+f(face(k,x));}
   for(let x=0;x<w-3;x+=rnd()<.25?3:6+rnd()*4)for(let s=0;s<=8;s++){const u=s/8,px=x+dir*sh*2.1*(u-.5),top=face(k,px);lines+=(s?'L':'M')+f(px)+' '+f(top+(face(k+1,px)-top)*Math.pow(u,.72)*.97);}}
  for(let i=0;i<w*roots;i++){const l=(y1-y0)*(.25+rnd()*.3);solids+='M'+f(rnd()*w)+' '+f(y0+3+rnd()*(y1-y0)*.35)+'q1.4 '+f(l*.5)+' .4 '+f(l)+'l.5 0q1.2 '+f(-l*.5)+' .3 '+f(-l)+'z';}};
 if(id==='fill'){for(let i=0;i<w/8;i++){const x=rnd()*w,y=2.5+rnd()*(h-6),k=rnd(),z=.7+rnd()*1.1;
   if(k<.55){const m=5+Math.floor(rnd()*2);for(let j=0;j<m;j++){const a=j/m*6.283+rnd()*.5,r=(1.3+rnd()*.9)*z;lines+=(j?'L':'M')+f(x+Math.cos(a)*r*1.35)+' '+f(y+Math.sin(a)*r);}lines+='Z';}
   else if(k<.85){const a=(rnd()-.5)*3;lines+='M'+f(x)+' '+f(y)+'q'+f(2.4*z)+' '+f(-1.8*z+a*.3)+' '+f(4.6*z)+' '+f(a);}
   else solids+='M'+f(x)+' '+f(y)+'l'+f(1.8*z)+' -.5 .4 '+f(1.1*z)+' '+f(-1.7*z)+' .5z';}
  sand(1,h-1,.03);}
 if(id==='sand')[[0,2.1],[2.1,3.6,1],[3.6,3.9],[3.9,4.7,1],[4.7,5.9],[5.9,8.4,1],[8.4,9]].forEach(([a,c,isClay])=>isClay?clay(a*8.18+.6,c*8.18-.6):sand(a*8.18+.4,c*8.18-.4,.1));
 if(id==='deep')sand(1,h-1,.02);
 if(id==='kurkar')kurkar(0,h,19,.012);
 if(id==='base')for(let y=0,k=0;y<h-1;k++){const step=Math.min(h-y,k%2?13:21);k%2?clay(y+1,y+step-1):kurkar(y,y+step,21,.006);y+=step;}
 return [lines,solids];};
const soil=(kind,tone)=>beds5.map(([id,m,n],layer)=>{const w=[430,530,470,610,570][layer],h=(n-m)*8.18,[lines,solids]=soilMarks(id,w,h,layer);
 // Marks that run past the tile's side come back in on the other side.
 return '<pattern id="'+kind+'-'+id+'" y="'+metre(m).toFixed(1)+'" width="'+w+'" height="'+h.toFixed(1)+'" patternUnits="userSpaceOnUse">'+[-w,0,w].map(x=>'<g transform="translate('+x+' 0)">'+path(lines,'none',tone,.45)+path(solids,tone)+'</g>').join('')+'</pattern>';}).join('');
const textures=soil('shut','#C69C6A')+soil('open','#543B2B');
const bedded=(kind,o)=>beds5.map(([id,m,n])=>'<rect y="'+metre(m).toFixed(1)+'" width="'+circuit+'" height="'+((n-m)*8.18).toFixed(1)+'" fill="url(#'+kind+'-'+id+')" fill-opacity="'+o+'"/>').join('');
const seams=(tone,w,o)=>[3,12,18,25].map(m=>'<path d="M0 '+metre(m)+'h'+circuit+'" stroke="'+tone+'" stroke-width="'+w+'" stroke-opacity="'+o+'"/>').join('');
const closed=bedded('shut',.27)+seams('#B67B5B',.6,.32);
const layered=rect(0,0,circuit,metre(50),'#CFB59B')+bedded('open',.18)+seams('#543B2B',1.3,1);
// The metro tunnel: segment rings, a lit strip and ceiling lamps that come up as the cut reaches it.
const tunnel=rect(0,337,circuit,68,'#000')+many(Math.ceil(circuit/39),i=>rect(i*39,343,1,53,'#2a2a2a42a'))+path('M0 342h'+circuit+'M0 397h'+circuit,'none','#918b85',2)+
 '<path id="strip" d="M0 345h'+circuit+'" stroke="#F037B0" stroke-width="1.4" opacity="0"/>'+'<g id="lamps" opacity=".25">'+many(Math.ceil(circuit/78),i=>rect(i*78+30,343.6,7,1.8,'#fff'))+'</g>';
// The metro train, a planned thing: a pink line drawing like the planned station and district. Side elevation at the scale of the section:
// three cars of 18 m, 3.2 m high above the rail, two of them with a cab. An illustration: the rolling stock has not been chosen.
const CAR=147,METRO=CAR*3+8;
const ink=(d,w=.9,fill='none')=>'<path d="'+d+'" fill="'+fill+'" stroke="#F037B0" stroke-width="'+w+'" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>';
const box=(x,y,w,h,r=0)=>r?'M'+(x+r)+' '+y+'h'+(w-2*r)+'q'+r+' 0 '+r+' '+r+'v'+(h-2*r)+'q0 '+r+' '+-r+' '+r+'h'+-(w-2*r)+'q'+-r+' 0 '+-r+' '+-r+'v'+-(h-2*r)+'q0 '+-r+' '+r+' '+-r+'z':'M'+x+' '+y+'h'+w+'v'+h+'h'+-w+'z';
function metroCar(cab){
 const doors=cab?[24,66,108]:[26,73.5,121],panes=cab?[[4,12],[34,11],[46,11],[76,11],[88,11]]:[[4,14],[36,14],[51,12.5],[83.5,13],[97.5,13],[131,12]];
 const wheels=[20,CAR-22].map(x=>ink(box(x-10,26.4,20,1.8),.7,'#FFFFFF')+[x-6,x+6].map(c=>ink('M'+(c-2.7)+' 29.3a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0M'+(c-.8)+' 29.3h1.6',.7,'#FFFFFF')).join('')).join('');
 return ink(box(38,-2.2,22,2.4)+box(86,-2.2,22,2.4)+'M42 -1h14M90 -1h14',.7,'#FFFFFF')+wheels+ink(box(46,26,20,4)+box(70,26,24,3.4)+'M50 28h12M74 27.7h16',.6,'#FFFFFF')+
  ink(cab?'M0 26V1.5Q0 0 1.5 0H124C135 0 140 6 143.5 14.5L146.5 22.5Q147 26 143.5 26Z':'M0 26V1.5Q0 0 1.5 0H'+(CAR-1.5)+'Q'+CAR+' 0 '+CAR+' 1.5V26Z',1.1,'#FFFFFF')+
  '<path d="M0 19H'+(cab?145:CAR)+'v2.2H0z" fill="#F037B0"/>'+ink('M0 2.6H'+(cab?128:CAR),.5)+ink('M0 23.6H'+(cab?146:CAR),.5)+
  panes.map(([x,w])=>ink(box(x,7,w,8.4,1.4),.7,'#FBD3EE')).join('')+
  doors.map(x=>ink(box(x-6,4.4,12,20),.9,'#FFFFFF')+ink('M'+x+' 4.4v20',.7)+ink(box(x-4.8,6.6,3.6,9.4,.8)+box(x+1.2,6.6,3.6,9.4,.8),.6,'#FBD3EE')).join('')+
  (cab?ink('M129 4C134.5 4.6 137.5 8.5 140 14.6H129Z',.9,'#FBD3EE')+ink(box(119,5,6.4,19.4,.6)+box(120.2,7,4,7,.6),.6,'#FFFFFF')+ink('M141 17.4l3 0',1.4):'');
}
const metro='<g transform="translate(0 365)">'+[CAR,CAR*2+4].map(x=>ink(box(x-.5,2.5,5,22)+'M'+(x+1)+' 2.5v22M'+(x+3)+' 2.5v22',.7,'#FFFFFF')).join('')+
 '<g transform="translate('+CAR+' 0) scale(-1 1)">'+metroCar(true)+'</g><g transform="translate('+(CAR+4)+' 0)">'+metroCar(false)+'</g><g transform="translate('+(CAR*2+8)+' 0)">'+metroCar(true)+'</g></g>';
// Both trains run at one speed, in units a second: about 63 km/h at the scale of the section.
const SPEED=142.8;
// Depth marks on the right wall of the cut (Hebrew reads from the right), placed every frame.
const marks=[[3,'3 מ׳',1],[12,'12 מ׳',1],[18,'18 מ׳',1],[25,'25 מ׳',1],[37.5,'37.5 מ׳ · המטרו',2],[1.5,'שכבת מילוי',0],[7.5,'חול וחרסית',0],[15,'מתחת לקידוחים',0],[21.5,'כורכר',0],[28.7,'כורכר וחרסית',0]];
const ruler='<g id="ruler" font-family="SouthWest,Arial,sans-serif" paint-order="stroke" stroke="#FFFFFF" stroke-width="2.6" stroke-linejoin="round">'+
 marks.map(([m,text,kind])=>'<g data-y="'+metre(m)+'" opacity="0">'+(kind===1?'<path d="M0 0h-9" stroke="#543B2B" stroke-width="1"/>':'')+
 '<text x="'+(kind===1?-13:-4)+'" y="3" direction="rtl" text-anchor="start" font-size="'+(kind===1?8.5:7.5)+'" fill="'+['#543B2B','#000','#F037B0'][kind]+'">'+text+'</text></g>').join('')+'</g>';
const surfaceRail='<g id="passing">'+railcars+'</g>';
svg.innerHTML='<defs><style>'+SECTION.css+'</style>'+SECTION.defs+'<g id="ramla" transform="translate('+(-SECTION.x0*SECTION.s)+' '+(190-SECTION.ground*SECTION.s)+') scale('+SECTION.s+')">'+SECTION.body+'</g><clipPath id="world-width"><rect x="-.6" y="-600" width="'+(circuit+1.2)+'" height="1200"/></clipPath><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#282729"/><stop offset="1" stop-color="#595455"/></linearGradient>'+textures+'<path id="hole"/><clipPath id="opening"><use href="#hole"/></clipPath></defs><g id="quake">'+
'<defs><g id="surface">'+rect(0,-400,circuit,590,'#FFFFFF')+'<use href="#ramla" clip-path="url(#world-width)"/>'+rect(-1,191,circuit+2,BELOW,'#543B2B')+closed+rect(-1,189.6,circuit+2,1.6,'#000')+crowd+'</g></defs>'+tiles('surface')+surfaceRail+
'<g clip-path="url(#opening)"><defs><g id="below">'+layered+'<g transform="translate(0 102)">'+tunnel+'</g><use href="#ramla"/></g></defs>'+tiles('below')+'<g id="train">'+metro+'</g>'+'<g id="shade" fill="none" stroke="#543B2B" stroke-linejoin="round">'+[34,20,9].map(w=>'<use href="#hole" stroke-width="'+w+'" stroke-opacity=".16"/>').join('')+'</g>'+ruler+'</g>'+'<path id="lip" fill="#543B2B" stroke="#000" stroke-width="1"/><g id="beds">'+many(3,i=>'<path fill="none" stroke="'+['#C69C6A','#B67B5B','#8C8B87'][i]+'" stroke-width="'+(2+i)+'"/>')+'</g>'+'<g id="grit">'+many(52,i=>path('M-3 -2l4 -1 3 3 -2 3 -5 -1Z',['#b48962','#d5ba93','#715544','#c29879'][i%4]))+'</g><g id="finds">'+many(10,i=>'<g opacity="0">'+photo(exhibits[i%exhibits.length],-24,-24,48,48)+'</g>')+'</g></g>';
// On wide screens (a TV at a presentation) the captions of the finds grow around the start of their first line, so they read from afar.
{const wide=matchMedia('(min-width:1200px)'),CAPTION=1.25;
 const grow=()=>svg.querySelectorAll('.water-find').forEach(g=>{const top={};
  g.querySelectorAll('text').forEach(t=>{const x=+t.getAttribute('x'),y=top[x]??=+t.getAttribute('y')-38;
   if(wide.matches)t.setAttribute('transform','translate('+x*(1-CAPTION)+' '+y*(1-CAPTION)+') scale('+CAPTION+')');else t.removeAttribute('transform');});});
 grow();wide.addEventListener('change',grow);}
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
// A smooth minimum: the floor eases onto a level instead of stopping at a hard corner.
const smin=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h);};
// Draws a smooth curve through the points (Catmull-Rom), so the cut has no sharp kinks between them.
const xy=(x,y)=>x.toFixed(1)+' '+y.toFixed(1);
function curve(p,start){let d=(start?'M':'L')+xy(p[0][0],p[0][1]);
 for(let i=0;i<p.length-1;i++){const a=p[i-1]||p[i],b=p[i],c=p[i+1],e=p[i+2]||c;
  d+='C'+xy(b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6)+' '+xy(c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6)+' '+xy(c[0],c[1]);}
 return d;}
let center=SECTION.start??segMid('שער השוק'),focus=center,depth=0,span=660,timer=0,drag=null,stamp=0;
const aperture=document.querySelector('#hole'), objs=[...document.querySelector('#finds').children], train=document.querySelector('#train');
let shownK=0,tilesOn='';
function applyView(){span=world.clientWidth/Math.max(1,svg.clientHeight)*VH;svg.setAttribute('viewBox',[center-span/2,VT,span,VH].join(' '));world.style.setProperty('--ground',((190-VT)/VH*100).toFixed(2)+'%');
 // Line weights are in screen pixels: 1 / (screen pixels per unit x the drawing's scale). Updated in 3% steps, since each change restyles the drawing.
 const k=VH/Math.max(1,svg.clientHeight)/SECTION.s;if(Math.abs(k/shownK-1)>.03){shownK=k;svg.style.setProperty('--k',k.toFixed(3));}
 // The street loops through three copies; only the copies in view are drawn.
 const want=(center-span/2<0?'1':'0')+(center+span/2>circuit?'1':'0');
 if(want!==tilesOn){tilesOn=want;svg.querySelectorAll('.tile0').forEach(u=>u.style.display=want[0]==='1'?'':'none');svg.querySelectorAll('.tile2').forEach(u=>u.style.display=want[1]==='1'?'':'none');}}
function resize(){applyView();svg.setAttribute('preserveAspectRatio','none');wake();}
const lip=document.querySelector('#lip'), beds=[...document.querySelector('#beds').children];
const spread=.3; // one fixed width for the opening: only the depth follows the pointer
let shownDepth=0, shownSpread=.3, head=focus, tail=focus, hoverAnchor=null;
const flights=Array(10).fill(null);let nextBirth=0,birth=0;
const grit=[...document.querySelector('#grit').children],passing=document.querySelector('#passing');
const quake=document.querySelector('#quake'),strip=document.querySelector('#strip'),lamps=document.querySelector('#lamps'),markEls=[...document.querySelector('#ruler').children],cue=document.querySelector('#cue');
let edge=0,broken=false,kick=0,gritShown=true,lastCrack=-9,shownLit='';
const placeText=document.querySelector('#place span'),credit=document.querySelector('#credit'),edges=[...document.querySelectorAll('.pan-edge')];
const gauge=document.querySelector('#gauge'),metresText=document.querySelector('#metres'),layerText=document.querySelector('#layer'),core=gauge.querySelector('.core');
const layers=['שכבת מילוי','חול וחרסית','מתחת לקידוחים','כורכר','כורכר וחרסית','המטרו · 37.5 מ׳'];
let gaugeOn=false,shownMetres=-1,shownLayer=-1,shownCore='',shownPlace='',digState=-1;
if(still)svg.pauseAnimations();
// The moment the ground gives way: a jolt, a thud and, on phones, a short buzz.
function crack(){kick=1;cue?.classList.add('gone');const now=performance.now()/1000;if(now-lastCrack<1.2)return;lastCrack=now;if(!fine&&navigator.userActivation?.hasBeenActive!==false)navigator.vibrate?.(18);}
function draw(ms){
 timer=0;const t=ms/1000,dt=clamp(t-stamp,.001,.05);stamp=t;
 if(edge&&(!drag||drag.mode==='dig')){center=wrap(center+edge*span*.68*dt);focus=center+Math.sign(edge)*span*.45;applyView();label();}
 const ease=1-Math.exp(-dt*12);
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
  const swell=0,rubble=0; // smooth walls and floor
  const pull=envelope*shownDepth;
  const top=190; // the opening starts at the street line: the ground never rises above it
  // The floor settles just under the tunnel instead of running out of the frame.
  const floor=smin(190+pull*(DEEP),540,10);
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
 const pace=(span+RAIL+27)/SPEED,rail=(t%(pace+4))/pace; // the time to cross the view, then four seconds of quiet
 passing.setAttribute('visibility',rail<=1?'visible':'hidden');
 passing.setAttribute('transform','translate('+(center-span/2-RAIL-11+rail*(span+RAIL+27))+' 172)');
 const pass=(t*SPEED/(METRO+640))%1;train.setAttribute('transform','translate('+(focus-200-METRO+pass*(METRO+640))+' 102)');
 if(!document.hidden)timer=requestAnimationFrame(draw);
}
function wake(){if(!timer)timer=requestAnimationFrame(draw);}
function label(){const x=wrap(focus),name=nearest(x);
 if(name!==shownPlace){const first=!shownPlace;shownPlace=name;placeText.textContent=name;const cr=SECTION.credits?.[name];credit.hidden=!cr;if(cr){credit.replaceChildren(...(Array.isArray(cr[0])?cr:[cr]).map(([txt,url])=>Object.assign(document.createElement('a'),{textContent:txt,href:url,target:'_blank',rel:'noopener noreferrer'})));}if(!first)play(placeText,{opacity:[0,1],y:[-5,0]});}
}
// On a mouse, the edges darken and show a caret as the pointer nears them, before the street starts to slide.
function edgeHint(x){const side=x==null?0:Math.sign(x-.5),near=x==null?0:clamp((Math.abs(x-.5)-.25)/.08,0,1);
 edges.forEach(el=>el.style.setProperty('--o',side&&(el.dataset.side==='right')===(side>0)?(near*.45+Math.abs(edge)*.55).toFixed(2):'0'));}
function move(dx){center=wrap(center+dx);focus=center;resize();label();}
function deepen(value){depth=clamp(value,0,1);label();wake();}
function coords(e){const r=svg.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};}
svg.onpointerdown=e=>{edge=0;edgeHint(null);const p=coords(e);drag={...p,c:center,d:depth,w:spread,mode:null};focus=center+(p.x-.5)*span;svg.setPointerCapture(e.pointerId);label();wake();};
svg.onpointermove=e=>{const p=coords(e);if(!drag){if(e.pointerType==='mouse'){edge=Math.sign(p.x-.5)*clamp((Math.abs(p.x-.5)-.33)/.17,0,1)**1.7;edgeHint(p.x);if(edge){hoverAnchor=null;deepen(Math.max(depth,dugAt(p.y)));return;}focus=center+(p.x-.5)*span;const d=dugAt(p.y);if(d<=.015)hoverAnchor=null;deepen(d);}return;}
 const dx=p.x-drag.x,dy=p.y-drag.y;if(!drag.mode&&Math.max(Math.abs(dx),Math.abs(dy))>.014)drag.mode=Math.abs(dx)>Math.abs(dy)&&drag.y<(190-VT)/VH-.002?'pan':'dig';
 if(drag.mode==='pan'){center=wrap(drag.c-dx*span);focus=center;resize();label();}
 if(drag.mode==='dig'){if(e.pointerType==='mouse'){edge=Math.sign(p.x-.5)*clamp((Math.abs(p.x-.5)-.33)/.17,0,1)**1.7;edgeHint(p.x);}focus=center+(drag.x+dx*.54-.5)*span;deepen(drag.d+dy*VH/220);}};
function release(){edge=0;edgeHint(null);if(drag?.mode==='dig')deepen(0);drag=null;hoverAnchor=null;}
svg.onpointerup=svg.onpointercancel=release;
svg.onpointerleave=e=>{edge=0;edgeHint(null);if(!drag&&e.pointerType==='mouse'){hoverAnchor=null;deepen(0);}};
svg.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft'||e.key==='ArrowRight')move(e.key==='ArrowLeft'?-75:75);else deepen(depth+(e.key==='ArrowDown'?.16:-.16));};
svg.addEventListener('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;move(delta*(e.deltaMode===1?16:e.deltaMode===2?span:1)*span/world.clientWidth);},{passive:false});
document.addEventListener('visibilitychange',()=>{wake();});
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
}
if(window.Motion)springs();else document.querySelector('#motion-lib')?.addEventListener('load',springs);
// On wide screens the panorama takes the height that the site header and the title leave free.
const mast=document.querySelector('.mast'),siteHeader=document.querySelector('.site-header');
const fit=()=>document.querySelector('#motion').style.setProperty('--chrome',(siteHeader.offsetHeight+mast.offsetHeight+1)+'px');
const fitting=new ResizeObserver(fit);fitting.observe(mast);fitting.observe(siteHeader);
new ResizeObserver(resize).observe(world);label();resize();
