// iPhone: tapping a box to type shouldn't zoom the page (viewport capped at the page's own scale); Android and desktop unchanged.
const { chromium, devices } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
const URL=process.env.URL||'http://localhost:8791/index.html';
(async()=>{const b=await chromium.launch();const errs=[];
const meta=async(dev,zoom)=>{const c=await b.newContext({...dev});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  if(zoom)await p.addInitScript(z=>{try{const o=JSON.parse(localStorage.getItem('gym-plan-v1')||'{}');o.zoom=z;localStorage.setItem('gym-plan-v1',JSON.stringify(o))}catch(e){}},zoom);
  await p.goto(URL);await p.waitForTimeout(800);const m=await p.evaluate(()=>({m:document.querySelector('meta[name=viewport]').content,sw:Math.min(screen.width,screen.height)}));await c.close();return m};
const i=await meta(devices['iPhone 13']);
ok('iPhone: scale capped at the page scale (no zoom on typing)',/maximum-scale=1\.0000/.test(i.m)&&/width=390/.test(i.m),i.m);
const iz=await meta(devices['iPhone 13'],1.25);
ok('iPhone at 125% text: cap follows the zoom setting',new RegExp('width='+Math.round(390/1.25)).test(iz.m)&&/maximum-scale=1\.25/.test(iz.m),iz.m);
const a=await meta(devices['Pixel 5']);
ok('Android: no cap (pinch zoom untouched)',!/maximum-scale/.test(a.m),a.m);
const d=await meta({viewport:{width:1280,height:800}});
ok('desktop: no cap',!/maximum-scale/.test(d.m),d.m);
console.log('errors:',JSON.stringify(errs));console.log('FAILS',fails);await b.close();process.exit(fails?1:0)})();
