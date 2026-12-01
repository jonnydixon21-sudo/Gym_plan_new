// Live workout: rep range and previous are separate columns side by side.
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
const SH=(process.env.SHOTS||'/tmp/gym-shots/');
(async()=>{const b=await chromium.launch();
for(const [port,tag] of [[8791,'main'],[8795,'trial']]){
const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(`http://localhost:${port}/index.html`);await p.waitForTimeout(1000);
if(tag==='trial')await p.evaluate(()=>{const s=document.getElementById('setup');if(s)s.remove()});
await p.evaluate(async()=>{const t=TEMPLATES[0];await db.doc('workouts/h1').set({date:addDays(TODAY,-3),title:t.title,source:'app',exercises:[{name:tplOf(t.title).ex[0].name,sets:[{kg:62.5,reps:10},{kg:62.5,reps:9}]}]})});await p.waitForTimeout(400);
await p.evaluate(()=>goTo('training','gym'));await p.waitForTimeout(200);const tt=await p.evaluate(()=>TEMPLATES[0].title);
await p.evaluate(t=>document.querySelector(`.tw button[data-tpl="${t}"]`).click(),tt);await p.waitForTimeout(200);await p.click('#pv-start');await p.waitForTimeout(400);
const r=await p.evaluate(()=>{const row=document.querySelector('.wex .set:not(.hd)'),t=row.querySelector('.tgt'),pv=row.querySelector('.prev'),a=t.getBoundingClientRect(),c=pv.getBoundingClientRect();
  return {t:t.textContent,p:pv.textContent,side:Math.abs(a.top+a.height/2-(c.top+c.height/2))<6&&a.right<=c.left+1,fits:pv.scrollWidth<=pv.clientWidth+1,row:row.getBoundingClientRect().right<=document.querySelector('.wex').getBoundingClientRect().right+1}});
ok(tag+': range and previous side by side',/^\d+(-\d+)?$/.test(r.t)&&/62\.5×10/.test(r.p)&&r.side,JSON.stringify(r));
ok(tag+': previous not cut off and row fits',r.fits&&r.row,JSON.stringify(r));
if(tag==='trial')ok('trial uses the simple screen',await p.evaluate(()=>document.documentElement.hasAttribute('data-simplew')));
ok(tag+': header has Range and Previous',await p.evaluate(()=>{const h=[...document.querySelector('.wex .set.hd').children].filter(x=>x.checkVisibility()).map(x=>x.textContent.trim().toLowerCase());return h[1]==='range'&&h[2]==='previous'}));
await p.evaluate(()=>document.querySelector('.wex .sets').scrollIntoView({block:'center'}));await p.screenshot({path:SH+`setcols-${tag}.png`});
console.log(tag,'errors:',JSON.stringify(errs.slice(0,5)));await p.close()}
console.log('FAILS',fails);await b.close()})();
