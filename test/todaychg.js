const { chromium } = require('playwright');
const SH=(process.env.SHOTS||'/tmp/gym-shots/');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
(async()=>{const b=await chromium.launch();const errs=[];
for(const port of [8791,8795]){const w=port===8795?'trial':'main';
const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('dialog',d=>d.accept());
await p.goto(`http://localhost:${port}/index.html`);await p.waitForTimeout(1000);
await p.evaluate(()=>{L.profile=L.profile||{name:'Test',mode:'cut',startDate:TODAY,startWeight:90,goalWeight:85,units:{w:'kg',l:'in'}};L.trialMealsFixed=1;saveL()});await p.reload();await p.waitForTimeout(1200);
await p.evaluate(()=>{const s=document.getElementById('setup');if(s)s.hidden=true;const v=document.getElementById('vid-x');if(v)v.click()});
await p.evaluate(async()=>{const P=planDoc();P.meals={...P.meals,t_cp:{m:"Test chicken pasta",items:[["chicken",150],["pasta",80]]},t_mr:{m:"Test mince rice",items:[["mince",175],["basmati",80]]}};P.sched={...P.sched};
  SLOTS.forEach(([s])=>["T","R"].forEach(t=>{const sc=SCHED[s][t];P.sched[s+":"+t]={rows:[...dcl(sc.rows).filter(r=>!MEALS[r[1]]),["13:00","t_cp"]],sum:sc.sum,note:sc.note||"",wake:WAKE[s][t]}}));D.plan=P;await savePlan()});
// yesterday
const y=await p.evaluate(()=>addDays(TODAY,-1));
await p.evaluate(d=>{show('today');VIEW=d;renderToday();renderDay()},y);await p.waitForTimeout(400);
await p.evaluate(()=>{OPEN_SWAP=Object.keys(MEALS).find(k=>k==='t_cp'||(MEALS[k].of==='t_cp'));renderDay()});await p.waitForTimeout(200);
ok(`${w}: Change meal chip on Today`,await p.evaluate(()=>(()=>{OPEN_MORE.add(Object.keys(MEALS).find(k=>k==='t_cp'||MEALS[k].of==='t_cp'));renderDay();return [...document.querySelectorAll('[data-openswap]')].some(b=>b.textContent==='Change meal')})()));
ok(`${w}: no separate Had something else`,!(await p.evaluate(()=>/Had something else/.test(document.getElementById('view-today').innerText))));
ok(`${w}: your meals list shown`,await p.isVisible('[data-todaychg]'));
ok(`${w}: each meal once`,await p.$eval('[data-todaychg]',s=>{const n=[...s.options].map(o=>o.textContent.split(' · ')[0]);return n.includes('Test mince rice')&&(!window.IS_TRIAL||n.length===new Set(n).size)}));
if(port===8795){await p.$eval('[data-todaychg]',e=>e.closest('li').scrollIntoView());await p.evaluate(()=>window.scrollBy(0,-120));await p.screenshot({path:SH+'todaychg.png'})}
const k0=await p.evaluate(d=>Math.round(rowsFor(dayInfo(d)).filter(r=>MEALS[r[1]]).reduce((a,r)=>a+mealMac(r[1],d).kcal,0)),y);
await p.selectOption('[data-todaychg]','t_mr');await p.waitForTimeout(500);
const rows=await p.evaluate(d=>rowsFor(dayInfo(d)).filter(r=>MEALS[r[1]]).map(r=>r[0]+' '+MEALS[r[1]].m),y);
ok(`${w}: yesterday now mince and rice`,rows.includes('13:00 Test mince rice')&&!rows.some(x=>/pasta/.test(x)),rows.join(', '));
const k1=await p.evaluate(d=>Math.round(rowsFor(dayInfo(d)).filter(r=>MEALS[r[1]]).reduce((a,r)=>a+mealMac(r[1],d).kcal,0)),y);
ok(`${w}: day's planned calories changed`,k0!==k1,k0+' -> '+k1);
ok(`${w}: shown on Today`,/Test mince rice/.test(await p.evaluate(()=>document.getElementById('view-today').innerText)));
ok(`${w}: today unchanged`,await p.evaluate(()=>rowsFor(dayInfo(TODAY)).some(r=>MEALS[r[1]]&&MEALS[r[1]].m==='Test chicken pasta')));
// tick it off
await p.evaluate(()=>{OPEN_MEAL.add('t_mr');renderDay()});await p.waitForTimeout(200);
const before=await p.evaluate(d=>Math.round(eatenTotals(d).kcal),y);
await p.click('[data-item="t_mr"] >> nth=0');await p.waitForTimeout(400);
ok(`${w}: can tick the new meal`,await p.evaluate(d=>Math.round(eatenTotals(d).kcal),y)>before);
}
console.log('errors',errs,'FAILS',fails);await b.close();process.exit(fails||errs.length?1:0)})();
