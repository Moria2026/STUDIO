// Screenshots of the cut centred on a place:  NODE_PATH=$(npm root -g) node shot.js <out-prefix> <place> [<place> ...]
// Needs a static server on :8000 from the repo root (python3 -m http.server).
const {chromium}=require('playwright');
(async()=>{const [pre,...places]=process.argv.slice(2);
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:800},deviceScaleFactor:3});
 await p.goto('http://localhost:8000/cut.html');await p.waitForTimeout(1500);if(process.env.SKY)await p.evaluate(()=>document.querySelector('#surface rect').setAttribute('fill','url(#sky)'));
 for(const pl of places){await p.evaluate(n=>{center=segMid(n);focus=center;resize();},pl);await p.waitForTimeout(800);
  await p.screenshot({path:`${pre}_${pl}.png`,clip:{x:390,y:290,width:500,height:215}});}
 // frame rate over 3 s while panning
 const fps=await p.evaluate(()=>new Promise(r=>{let n=0,t=performance.now();const f=()=>{move(3);n++;if(performance.now()-t>3000)r(n/3);else requestAnimationFrame(f)};f();}));
 console.log('fps',fps.toFixed(1));await b.close();})();
