// A screenshot of the street band at the middle of every place: NODE_PATH=$(npm root -g) node tour.js <out-prefix>
const {chromium}=require('playwright');
(async()=>{const [pre]=process.argv.slice(2);
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:800}});
 await p.goto('http://localhost:8000/cut.html');await p.waitForTimeout(1500);
 const n=await p.evaluate(()=>SECTION.segs.length);
 for(let i=0;i<n;i++){await p.evaluate(i=>{center=(SECTION.segs[i][1]+SECTION.segs[i][2])/2;focus=center;resize();},i);await p.waitForTimeout(500);
  await p.screenshot({path:`${pre}_${String(i).padStart(2,'0')}.png`,clip:{x:0,y:260,width:1280,height:270}});}
 await b.close();})();
