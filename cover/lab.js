const svg=document.querySelector('#cut'), world=document.querySelector('#world');
const src=name=>document.querySelector('article img[alt="'+name+'"]').src;
const pic=(name,x,y,w,h)=>'<image href="'+src(name)+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid slice"/>';
const rect=(x,y,w,h,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'"/>';
const path=(d,fill,stroke='none',sw=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const stone='#c9bca9', dark='#38322f';
function buildings(x,count,modern){
 return many(count,i=>{const w=modern?38:47,h=(modern?60:21)+(i*37% (modern?76:27)),xx=x+i*(w+5),yy=190-h;
 return rect(xx,yy,w,h,modern?'url(#glass)':'url(#ashlar)')+many(Math.floor(h/13),j=>many(3,k=>rect(xx+5+k*(w-6)/3,yy+4+j*13,modern?7:5,6,modern?'#7d8080':'#645c53')));});
}
const tower=rect(274,107,37,83,'url(#ashlar)')+rect(277,82,31,27,'url(#ashlar)')+rect(273,80,39,5,stone)+rect(281,60,23,20,'url(#ashlar)')+rect(278,58,29,4,stone)+many(4,i=>path('M285 '+(174-i*24)+'v-8q6-11 12 0v8z',dark));
const arches=(x,y,n,step,h)=>many(n,i=>path('M'+(x+i*step)+' '+(y+h)+'v-'+h+'h'+step+'v'+h+'h-6v-'+(h*.33)+'q0-'+(h*.31)+' -'+(step/2-6)+' -'+(h*.51)+'q-'+(step/2-6)+' '+(h*.20)+' -'+(step/2-6)+' '+(h*.51)+'v'+(h*.33)+'z','url(#ashlar)'));
const cisterns=many(3,i=>{const x=332+i*60;return path('M'+x+' 273v-34q26-48 52 0v34z','#182321','#c4b29a',3)+rect(x+2,262,48,9,'#55746e')});
const circuit=3900,wrap=x=>((x%circuit)+circuit)%circuit;
const tiles=id=>[-circuit,0,circuit].map(x=>'<use href="#'+id+'" x="'+x+'"/>').join('');
const photo=(id,x,y,w,h)=>'<image href="cover/photos/'+id+'.webp" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid slice"/>';
const exhibits=['jug','bowl','disc','weight0','plaque','weight1','shell','weight2','weight3'];
function walker(i){
 const x=44+i*135,d=46+(i*31)%124;
 const limb=(y,l,angle)=>'<path d="M0 '+y+'v'+l+'" stroke="#d7c9b6" stroke-width="1.5"><animateTransform attributeName="transform" type="rotate" values="'+angle+' 0 '+y+';'+(-angle)+' 0 '+y+';'+angle+' 0 '+y+'" dur=".84s" repeatCount="indefinite"/></path>';
 return '<g transform="translate('+x+' 188)"><g><animateTransform attributeName="transform" type="translate" values="0 0;'+d+' 0;0 0" dur="'+(12+i%5)+'s" begin="-'+(i%8)+'s" repeatCount="indefinite"/><circle cy="-12" r="2" fill="#dec5ab"/>'+path('M0 -10v6','none',i%2?'#b09682':'#555c62',3)+limb(-4,5,28)+limb(-4,5,-28)+limb(-9,4,-31)+'</g></g>';
}
// The bottom of each silhouette meets the street datum.
const facades=[
 ['church',145,95,84],['tower',265,54,136],['gate',332,77,51],
 ['old-rail',14,100,83],['depot',1745,260,38],['tree-line',2240,194,108],['lane',480,90,80],['minaret',578,68,92],['karaite',677,124,72],
 ['arcade',808,53,60],['dome',1116,68,88],['chapel',1210,106,72],
 ['future-a',1315,150,166],['future-b',1444,155,83],['future-c',1590,136,173],
 ['offices',2085,123,101],['clock',2516,85,89],['market-hall',2760,214,138],
 ['shops',3330,160,43],['stadium',3540,124,53],['factory',3710,145,52]
];
const collage=facades.map(([name,x,w,h])=>'<image class="silhouette" href="cover/collage/'+name+'.webp" x="'+x+'" y="'+(190-h)+'" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMax meet"/>').join('');
const digs=[['dig-a',520,208,130,80],['dig-b',674,209,163,93],['dig-c',1170,210,130,87],['pool',861,196,246,113],['shaft',1890,231,99,100],['passage',2490,246,135,77]];
const belowPhotos=digs.map(([name,x,y,w,h])=>'<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><defs><clipPath id="edge-'+name+'"><use href="#strata-shape" transform="scale('+w/100+' '+h/100+')"/></clipPath></defs><image width="'+w+'" height="'+h+'" href="cover/collage/'+name+'.webp" preserveAspectRatio="xMidYMid slice" clip-path="url(#edge-'+name+')"/></svg>').join('');
const railcars=many(3,i=>'<g transform="translate('+i*51+' 0)">'+path('M0 0Q1-5 6-6H46L50-2V11H0Z','#dfdcce','#474950',.8)+rect(0,6,50,2,'#b73c43')+many(6,j=>rect(4+j*7,-3,5,4,'#304b61'))+many(6,j=>rect(4+j*7,2,5,3,'#405b6e'))+'<circle cx="8" cy="12" r="2" fill="#36343a"/><circle cx="42" cy="12" r="2" fill="#36343a"/></g>');
function stall(i){
 const x=2492+i*67+(i>=4?220:0), width=[62,57,65,61][i%4];
 const roof=-35-[3,8,0,5,1][i%5], counter=-12;
 const line=(d,tone='#a49e93',weight=.65)=>path(d,'none',tone,weight);
 const rear=rect(2,roof+5,width-4,-roof-5,'#423e39');
 const shutterWidth=i%3===0?width-8:width*.39;
 const shutter=rect(4,roof+6,shutterWidth,-roof-9,'#595650')+
   many(Math.floor((-roof-11)/2.7),j=>line('M4 '+(roof+8+j*2.7)+'h'+shutterWidth,'#79746a',.48));
 const canopy=path('M-3 '+roof+'l9 -5h'+(width-4)+'l4 6 -6 2Z',['#969286','#81786d','#a09789'][i%3],'#453e38',.75);
 const frame=line('M1 1V'+roof+'m'+(width-2)+' 0V1M1 '+(roof+2)+'l10 7m'+(width-14)+' -7l-8 7','#b4ada0',.85);
 const crates=many(i%3===0?1:3,j=>{
  const left=5+j*16, top=counter-3-(i+j)%3;
  return path('M'+left+' '+top+'l2 -2h12l-1 7h-13Z','#706252','#292824',.65)+
    line('M'+(left+2)+' '+(top+1)+'h10m-10 2h10','#b0a18a',.52);
 });
 const bench=line('M3 '+counter+'H'+(width-3)+'m-3 0v12m-'+(width-14)+' -12v12','#ada699',1.05);
 return '<g transform="translate('+x+' 189)">'+rear+shutter+frame+canopy+bench+crates+'</g>';
}
const bazaar=many(9,stall);
const surfaceRail='<g id="passing">'+railcars+'<text x="74" y="10" text-anchor="middle" font-size="4" fill="#203956">רכבת ישראל</text></g>';
svg.innerHTML='<defs><clipPath id="station-line"><rect x="1710" y="150" width="850" height="40"/></clipPath><clipPath id="stone-edge"><path id="strata-shape" d="M1 16L8 7 21 9 31 3 49 6 60 1 78 6 91 4 99 15 96 37 100 53 96 77 99 92 88 96 69 94 55 100 39 95 22 98 6 90 2 76 5 56 0 39Z"/></clipPath><pattern id="ashlar" width="16" height="10" patternUnits="userSpaceOnUse"><rect width="16" height="10" fill="'+stone+'"/>'+path('M0 0h16M0 5h16M4 0v5m8 0v5','none','#a7998a',.8)+'</pattern><pattern id="glass" width="11" height="12" patternUnits="userSpaceOnUse"><rect width="11" height="12" fill="#c2baba"/>'+path('M0 0h11v12','none','#8f878a')+'</pattern><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#282729"/><stop offset="1" stop-color="#595455"/></linearGradient><pattern id="earth" width="110" height="38" patternUnits="userSpaceOnUse"><rect width="110" height="38" fill="#493930"/>'+path('M-4 8q22 6 47 1t72 2M0 21q42-8 75 0t40-2M-4 33q48-6 80-2t40-1','none','#745b49',1.5)+'</pattern><clipPath id="opening"><path id="aperture"/></clipPath></defs>'+
'<defs><g id="surface">'+rect(0,-120,circuit,310,'url(#sky)')+buildings(7,4,false)+path('M325 190v-9h178v9',stone)+buildings(557,5,false)+rect(865,182,235,8,stone)+many(5,i=>rect(878+i*42,179,17,4,'#bbb1a1')+rect(882+i*42,178,9,2,'#262421'))+buildings(1150,3,false)+buildings(1330,9,true)+buildings(2090,3,false)+buildings(2520,4,false)+buildings(3050,3,false)+rect(0,190,circuit,255,'url(#earth)')+collage+bazaar+many(28,walker)+'</g></defs>'+tiles('surface')+surfaceRail+
'<g clip-path="url(#opening)"><defs><g id="below">'+rect(0,195,circuit,241,'#252122')+cisterns+belowPhotos+path('M0 320Q380 297 704 317T3200 312','none','#765b50',8)+rect(0,337,circuit,68,'#17191d')+path('M0 342h3200M0 397h3200','none','#918b85',2)+'</g></defs>'+tiles('below')+'<g id="train">'+many(4,i=>rect(i*76,362,72,25,'#ecddd5')+rect(i*76,380,72,4,'#e57d9b')+many(7,j=>rect(i*76+4+j*9,366,6,8,'#58565c'))+'<circle cx="'+(i*76+11)+'" cy="391" r="4" fill="#9a9690"/><circle cx="'+(i*76+59)+'" cy="391" r="4" fill="#9a9690"/>')+'</g></g>'+'<path id="lip" fill="#6c5143" stroke="#cda99b" stroke-width="1"/><g id="beds">'+many(3,i=>'<path fill="none" stroke="'+['#aa8571','#8d6d5d','#735446'][i]+'" stroke-width="'+(2+i)+'"/>')+'</g>'+'<g id="grit">'+many(52,i=>path('M-3 -2l4 -1 3 3 -2 3 -5 -1Z',['#b48962','#d5ba93','#715544','#c29879'][i%4]))+'</g><g id="finds">'+many(10,i=>'<g opacity="0">'+photo(exhibits[i%exhibits.length],-24,-24,48,48)+'</g>')+'</g>';
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
let center=2840,focus=2840,depth=0,span=660,timer=0,drag=null,audio=null,gain=null,enabled=true,stamp=0;
const aperture=document.querySelector('#aperture'), objs=[...document.querySelector('#finds').children], train=document.querySelector('#train');
function resize(){span=world.clientWidth/Math.max(1,svg.clientHeight)*430;svg.setAttribute('viewBox',[center-span/2,0,span,430].join(' '));svg.setAttribute('preserveAspectRatio','none');wake();}
const breadth=document.querySelector('#breadth'), lip=document.querySelector('#lip'), beds=[...document.querySelector('#beds').children];
let spread=.35, shownDepth=0, shownSpread=.35, head=focus, tail=focus, hoverAnchor=null;
function setSpread(v){spread=clamp(v,0,1);breadth.value=Math.round(spread*100);wake();}
breadth.oninput=()=>setSpread(breadth.value/100);
const flights=Array(10).fill(null);let nextBirth=0,birth=0;
const grit=[...document.querySelector('#grit').children],passing=document.querySelector('#passing');
let edge=0;
function draw(ms){
 timer=0;const t=ms/1000,dt=clamp(t-stamp,.001,.05);stamp=t;
 if(edge&&(!drag||drag.mode==='dig')){center=wrap(center+edge*span*.68*dt);focus=center+Math.sign(edge)*span*.45;svg.setAttribute("viewBox",[center-span/2,0,span,430].join(" "));label();}
 const ease=1-Math.exp(-dt*12);
 shownDepth+=(depth-shownDepth)*ease;shownSpread+=(spread-shownSpread)*ease;
 if(Math.abs(focus-head)>circuit/2){const shift=Math.sign(focus-head)*circuit;head+=shift;tail+=shift;flights.forEach(f=>{if(f)f.x+=shift;});}head+=(focus-head)*ease;tail+=(head-tail)*(1-Math.exp(-dt*4));
 const width=span*(.095+.43*shownSpread), lag=clamp(head-tail,-width*.65,width*.65);
 const upper=[],underside=[],lower=[],lines=[[],[],[]];
 for(let i=0;i<=54;i++){
  const u=i/27-1, side=u<0?-1:1;
  const x=head+u*(width-side*lag*.65);
  const envelope=(1-Math.pow(Math.abs(u),3))**2;
  const grain=Math.sin(x*.053)+.52*Math.sin(x*.139)+.25*Math.cos(x*.34);
  const pull=envelope*shownDepth;
  const top=190-pull*(10+grain*2.6);
  const floor=190+pull*(212+grain*7+8*Math.sin(u*6+t*1.3));
  const point=y=>x.toFixed(1)+' '+y.toFixed(1);
  upper.push(point(top));underside.push(point(190+pull*(5+grain*1.7)));
  lower.push(point(floor));
  lines.forEach((l,k)=>l.push(point(floor+pull*(3+k*4+grain*(k+1)))));
 }
 aperture.setAttribute('d','M'+upper.join(' L')+' L'+lower.slice().reverse().join(' L')+'Z');
 lip.setAttribute('d','M'+upper.join(' L')+' L'+underside.reverse().join(' L')+'Z');
 beds.forEach((el,i)=>el.setAttribute('d',shownDepth>.004?'M'+lines[i].join(' L'):''));
 if(shownDepth>.14 && t>=nextBirth){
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
 grit.forEach((el,i)=>{
  const age=(t*(.49+i%7*.06)+i*.618)%1,side=i%2?1:-1;
  const x=head+side*width*(.13+i%13*.05)+side*age*(10+i%9*3);
  const y=194+shownDepth*(12+i%6*8)-Math.sin(age*Math.PI)*(15+i%19)+age*age*51;
  el.setAttribute('transform','translate('+x+' '+y+') rotate('+(i*41+age*230)+') scale('+(shownDepth*Math.min(1,(1-age)*4)*(.17+i%5*.22))+')');
 });
 const rail=(t%8)/4;
 passing.setAttribute('visibility',rail<=1?'visible':'hidden');
 passing.setAttribute('transform','translate('+(center-span/2-164+rail*(span+180))+' 172)');
 const pass=(t*.14)%1;train.setAttribute('transform','translate('+(focus-580+pass*1020)+' 0)');
 if(gain&&enabled)gain.gain.setTargetAtTime((.023+(rail<1?.08*Math.sin(rail*Math.PI)**2:0)+(depth>.72?.12*Math.max(0,Math.sin(pass*Math.PI))**3:0)),audio.currentTime,.15);
 if(!document.hidden)timer=requestAnimationFrame(draw);
}
function wake(){if(!timer)timer=requestAnimationFrame(draw);}
function label(){const x=wrap(focus);document.querySelector('#place').textContent=x<170?'תחנת הרכבת העותמאנית':x<255?'רחוב היסטורי':x<540?'המגדל הלבן וחצר המסגד':x<825?'מקטע ארכאולוגי':x<1140?'גג בריכת הקשתות':x<1320?'העיר הקיימת':x<1728?'בינוי עתידי · המחשה':x<2250?'התחנה המרכזית הישנה':x<2490?'שדרת הרחוב':x<3320?'שוק רמלה':'רחובות רמלה';
 document.querySelector('#dig').textContent=depth<.45?'פתיחת הקרקע':depth<.85?'להעמיק עד המטרו':'סגירת החתך';}
function move(dx){center=wrap(center+dx);focus=center;resize();label();}
function deepen(value){depth=clamp(value,0,1);label();wake();}
function coords(e){const r=svg.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};}
svg.onpointerdown=e=>{edge=0;const p=coords(e);drag={...p,c:center,d:depth,w:spread,mode:null};focus=center+(p.x-.5)*span;svg.setPointerCapture(e.pointerId);label();wake();};
svg.onpointermove=e=>{const p=coords(e);if(!drag){if(e.pointerType==='mouse'){edge=Math.sign(p.x-.5)*clamp((Math.abs(p.x-.5)-.33)/.17,0,1)**1.7;if(edge){hoverAnchor=null;deepen(Math.max(depth,clamp((p.y-190/430)*2.15,0,1)));return;}focus=center+(p.x-.5)*span;const d=clamp((p.y-190/430)*2.15,0,1);if(d<=.015)hoverAnchor=null;else if(!hoverAnchor)hoverAnchor={x:p.x,w:spread};else setSpread(hoverAnchor.w+Math.abs(p.x-hoverAnchor.x)*1.5);deepen(d);}return;}
 const dx=p.x-drag.x,dy=p.y-drag.y;if(!drag.mode&&Math.max(Math.abs(dx),Math.abs(dy))>.014)drag.mode=Math.abs(dx)>Math.abs(dy)&&drag.y<.44?'pan':'dig';
 if(drag.mode==='pan'){center=wrap(drag.c-dx*span);focus=center;resize();label();}
 if(drag.mode==='dig'){if(e.pointerType==='mouse')edge=Math.sign(p.x-.5)*clamp((Math.abs(p.x-.5)-.33)/.17,0,1)**1.7;focus=center+(drag.x+dx*.54-.5)*span;setSpread(drag.w+Math.abs(dx)*1.7);deepen(drag.d+dy*2.5);}};
function release(){edge=0;if(drag?.mode==='dig')deepen(0);drag=null;hoverAnchor=null;}
svg.onpointerup=svg.onpointercancel=release;
svg.onpointerleave=e=>{edge=0;if(!drag&&e.pointerType==='mouse'){hoverAnchor=null;deepen(0);}};
document.querySelector('#prev').onclick=()=>move(-span*.46);document.querySelector('#next').onclick=()=>move(span*.46);
document.querySelector('#dig').onclick=()=>deepen(depth<.45?.58:depth<.85?1:0);
svg.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft'||e.key==='ArrowRight')move(e.key==='ArrowLeft'?-75:75);else deepen(depth+(e.key==='ArrowDown'?.16:-.16));};
svg.addEventListener('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;move(delta*(e.deltaMode===1?16:e.deltaMode===2?span:1)*span/world.clientWidth);},{passive:false});
const sound=document.querySelector('#sound');
async function unlock(){if(!enabled)return;try{if(!audio){audio=new AudioContext();gain=audio.createGain();gain.gain.value=0;gain.connect(audio.destination);
 const buffer=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),samples=buffer.getChannelData(0);let last=0;for(let i=0;i<samples.length;i++){last=.95*last+.05*(Math.random()*2-1);samples[i]=last*3+(Math.sin(i/audio.sampleRate*Math.PI*96)*.12);}const loop=audio.createBufferSource();loop.buffer=buffer;loop.loop=true;loop.connect(gain);loop.start();}
 await audio.resume();wake();}catch{}}
function soundIcon(){sound.setAttribute('aria-label',enabled?'השתקת הצליל':'הפעלת הצליל');sound.title=sound.getAttribute('aria-label');sound.setAttribute('aria-pressed',String(enabled));sound.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor"/><path d="'+(enabled?'M15 8q4 4 0 8m3-11q7 7 0 14':'M16 9l6 6m0-6l-6 6')+'" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';}
sound.onclick=()=>{enabled=!enabled;soundIcon();if(enabled)unlock();else if(gain){gain.gain.cancelScheduledValues(audio.currentTime);gain.gain.value=0;}};
function firstGesture(e){if(!sound.contains(e.target)&&enabled&&audio?.state!=='running')unlock();}
for(const type of ['pointerdown','pointerup','keydown'])document.addEventListener(type,firstGesture);
soundIcon();unlock();
document.addEventListener('visibilitychange',()=>{if(document.hidden&&gain)gain.gain.value=0;wake();});
new ResizeObserver(resize).observe(world);label();resize();
