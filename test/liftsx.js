// Lifts: Overview / Exercise tabs (search one exercise → every set grouped by session); lift chart inside Lift progression;
// Exercises list lives in the Gym page (no Exercises tile, no Lift chart on Gym).
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
const SH=(process.env.SHOTS||'/tmp/gym-shots/');const URL=process.env.URL||'http://localhost:8791/index.html';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(URL);await p.waitForTimeout(1000);
const vis=sel=>p.evaluate(s=>{const e=document.querySelector(s);return !!e&&e.checkVisibility()},sel);
await p.evaluate(async()=>{
  await db.doc("workouts/t-lx-1").set({date:addDays(TODAY,-8),title:"Push",exercises:[{name:"Zz incline press",sets:[{kg:30,reps:10,rir:2},{kg:30,reps:9,rir:1}]},{name:"Cable fly",sets:[{kg:15,reps:12}]}],source:"app"});
  await db.doc("workouts/t-lx-2").set({date:addDays(TODAY,-1),title:"Push",exercises:[{name:"Zz incline press",sets:[{kg:32.5,reps:10,rir:0.5},{kg:32.5,reps:8,rir:0,fail:true},{kg:25,reps:12}]}],source:"app"});
  await db.doc("workouts/t-lx-3").set({date:addDays(TODAY,-4),title:"Legs",exercises:[{name:"Hack squat",sets:[{kg:100,reps:8}]}],source:"app"})});
await p.reload();await p.waitForTimeout(1000);
// --- Exercise tab
await p.evaluate(()=>goTo('progress','lifts'));await p.waitForTimeout(300);
ok('Lifts opens on Overview',await vis('#lifts-over')&&!(await vis('#lifts-ex')));
await p.click('[data-ltab="ex"]');await p.waitForTimeout(200);
ok('Exercise tab shows only a search bar',await vis('#lx-q')&&!(await vis('#lifts-over'))&&(await p.$eval('#lx-body',e=>e.children.length))===0);
await p.screenshot({path:SH+'liftsx-empty.png'});
await p.fill('#lx-q','zz inc');await p.waitForTimeout(150);
ok('suggestions while typing',await p.$$eval('#lx-sug .lxhit',e=>e.length)===1&&/2 sessions/.test(await p.$eval('#lx-sug',e=>e.innerText)));
await p.click('#lx-sug .lxhit');await p.waitForTimeout(200);
ok('search box filled, suggestions closed',(await p.$eval('#lx-q',e=>e.value))==='Zz incline press'&&(await p.$$eval('#lx-sug .lxhit',e=>e.length))===0);
const ses=await p.$$eval('#lx-body .lxses',e=>e.map(x=>({t:x.innerText,n:x.querySelectorAll('li').length})));
ok('one card per session, newest first',ses.length===2&&ses[0].n===3&&ses[1].n===2,JSON.stringify(ses.map(x=>x.n)));
ok('every set with RIR and failure',/32\.5kg × 10/.test(ses[0].t)&&/RIR ½/.test(ses[0].t)&&/failed/.test(ses[0].t)&&/25kg × 12/.test(ses[0].t),ses[0].t);
ok('other exercises not shown',!(await p.$eval('#lx-body',e=>e.innerText)).includes('Cable fly'));
ok('summary line',/2 sessions · 5 sets/.test(await p.$eval('#lx-body .card',e=>e.innerText)));
await p.screenshot({path:SH+'liftsx.png',fullPage:true});
ok('no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
await p.fill('#lx-q','');await p.waitForTimeout(150);
ok('clearing the search clears results',(await p.$eval('#lx-body',e=>e.children.length))===0);
// tab remembered
await p.reload();await p.waitForTimeout(800);await p.evaluate(()=>goTo('progress','lifts'));await p.waitForTimeout(200);
ok('tab remembered',await vis('#lifts-ex'));
await p.click('[data-ltab="over"]');await p.waitForTimeout(200);
// --- chart inside Lift progression
const fold=await p.$('details[data-fold="liftdash"]');if(fold&&!(await fold.evaluate(d=>d.open)))await p.click('details[data-fold="liftdash"] > summary');
ok('stats moved into Lift progression',/Sessions/i.test(await p.$eval('#lift-dash',e=>e.textContent))&&/Going up/i.test(await p.$eval('#lift-dash',e=>e.textContent)));
await p.click('details.lift summary');await p.waitForTimeout(300);
ok('opening a lift draws its chart',await p.$eval('details.lift[open] .lchart',e=>!!e.querySelector('svg')&&!e.hidden));
await p.locator('details.lift[open]').scrollIntoViewIfNeeded();await p.screenshot({path:SH+'liftchart.png'});
// --- Gym page
await p.evaluate(()=>goTo('training'));await p.waitForTimeout(200);
ok('no Exercises tile on Training',!(await p.$('#hub-training [data-sub="training:library"]')));
await p.evaluate(()=>goTo('training','gym'));await p.waitForTimeout(300);
ok('no Lift chart on Gym',!(await p.$('#ch-lift'))&&!(await p.$('details[data-fold="liftchart"]')));
ok('Exercises in the Gym page',await p.evaluate(()=>!!document.querySelector('#view-gym #view-library #lib-list')));
const sum=await p.$('#view-gym details[data-fold="library"] > summary');ok('Exercises fold present',!!sum);
ok('Exercises folded by default',!(await p.$eval('#view-gym details[data-fold="library"]',d=>d.open)));
await p.click('#view-gym details[data-fold="library"] > summary');await p.waitForTimeout(200);
ok('list shows when opened',await p.$$eval('#lib-list .libitem',e=>e.length)>3);
await p.evaluate(()=>goTo('training','library'));await p.waitForTimeout(300);
ok('old Exercises link opens it on Gym',await vis('#view-gym')&&await vis('#lib-q'));
console.log('errors:',JSON.stringify(errs));console.log('FAILS',fails);await b.close();process.exit(fails?1:0)})();
