// Exercises (in the Gym page) can be opened and used while a workout is running; it sits below the live workout.
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
const SH=(process.env.SHOTS||'/tmp/gym-shots/');const URL=process.env.URL||'http://localhost:8791/index.html';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(URL);await p.waitForTimeout(1000);
const vis=sel=>p.evaluate(s=>{const e=document.querySelector(s);return !!e&&e.checkVisibility()},sel);
await p.evaluate(()=>goTo('training','gym'));await p.waitForTimeout(300);
ok('Exercises on Gym before a workout',await vis('#view-gym details[data-fold="library"]'));
// start a workout
await p.click('#w-tpls [data-tpl]:not([data-tpl=""])');await p.waitForTimeout(300);await p.click('#pv-start');await p.waitForTimeout(500);
ok('workout running',await p.evaluate(()=>!!W)&&await vis('#w-live'));
ok('Exercises still on the Gym page during the workout',await vis('#view-gym details[data-fold="library"]'));
ok('it sits below the live workout',await p.evaluate(()=>{const l=document.getElementById('w-live'),v=document.getElementById('view-library');return !!(l.compareDocumentPosition(v)&Node.DOCUMENT_POSITION_FOLLOWING)}));
const fold=await p.$('#view-gym details[data-fold="library"]');if(!(await fold.evaluate(d=>d.open)))await p.click('#view-gym details[data-fold="library"] > summary');await p.waitForTimeout(200);
ok('list opens',await p.$$eval('#lib-list .libitem',e=>e.length)>3);
await p.fill('#lib-q','press');await p.waitForTimeout(200);
ok('search works during a workout',await p.$$eval('#lib-list .libitem',e=>e.length)>0);
const k=await p.$eval('#lib-list [data-libedit]',e=>e.dataset.libedit);await p.click(`[data-libedit="${k}"]`);await p.waitForTimeout(200);
ok('an exercise opens for editing',await vis('#lib-save'));
await p.click('#lib-save');await p.waitForTimeout(300);
ok('saving keeps the workout going',await p.evaluate(()=>!!W)&&await vis('#w-live'));
await p.locator('#view-library').scrollIntoViewIfNeeded();await p.screenshot({path:SH+'libwork.png'});
// the old Exercises link scrolls to it during a workout too
await p.evaluate(()=>goTo('today'));await p.waitForTimeout(200);await p.evaluate(()=>goTo('training','library'));await p.waitForTimeout(400);
ok('Exercises link opens it during a workout',await vis('#lib-q')&&await p.evaluate(()=>!!W));
console.log('errors:',JSON.stringify(errs));console.log('FAILS',fails);await b.close();process.exit(fails?1:0)})();
