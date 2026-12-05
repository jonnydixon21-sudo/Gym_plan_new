// Progress → Catch up: calendar of past days (✓ when targets all ticked and any gym day logged); tap a day to fill it in.
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
const SH=(process.env.SHOTS||'/tmp/gym-shots/');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8791/index.html');await p.waitForTimeout(1000);
const vis=sel=>p.evaluate(s=>{const e=document.querySelector(s);return !!e&&e.checkVisibility()},sel);
const days=await p.evaluate(()=>{const g=[];for(let i=1;i<20&&g.length<2;i++){const d=addDays(TODAY,-i);if(inPlan(d)&&gymDay(d)&&!D.workouts.some(w=>w.date===d))g.push(d)}return g});
ok('found two missed gym days',days.length===2,days.join());const [d1,d2]=days;
await p.click('#tab-progress');await p.waitForTimeout(200);
ok('Catch up tile on Progress',await vis('#hub-progress [data-sub="progress:catchup"]'));
await p.click('[data-sub="progress:catchup"]');await p.waitForTimeout(300);
ok('calendar shows',(await p.$$('[data-cuday]')).length>=7);
ok('missed gym day marked',await p.evaluate(d=>document.querySelector(`[data-cuday="${d}"]`).classList.contains('miss'),d1));
ok('newest month first',await p.evaluate(()=>{const s=[...document.querySelectorAll('#cu-cal .calm h3')].map(h=>h.textContent);return s.length>=1&&s[0].startsWith(new Date(TODAY).toLocaleDateString('en-GB',{month:'long'}))}));
await p.screenshot({path:SH+'catchup.png'});
await p.click(`[data-cuday="${d1}"]`);await p.waitForTimeout(300);
ok('day sheet opens',await vis('#cu-sheet')&&/not logged/.test(await p.$eval('#cu-sheet',e=>e.innerText)));
await p.screenshot({path:SH+'catchup-day.png'});
// daily log
await p.fill('#cu-w','88.4');await p.fill('#cu-steps','12000');await p.fill('#cu-slh','7');await p.fill('#cu-slm','30');await p.click('#cu-save');await p.waitForTimeout(500);
ok('daily log saved for that date',await p.evaluate(d=>{const c=D.checkins.find(c=>c.date===d),h=D.habits[d];return c&&+c.weight===88.4&&h.stepsN===12000&&h.sleepH===7.5},d1));
// targets
const boxes=await p.$$eval('#cu-sheet [data-cuh]:not([disabled])',e=>e.map(x=>x.dataset.cuh));
for(const k of boxes){const on=await p.$eval(`#cu-sheet [data-cuh="${k}"]`,e=>e.checked);if(!on){await p.click(`#cu-sheet [data-cuh="${k}"]`);await p.waitForTimeout(200)}}
ok('all targets ticked for that date',await p.evaluate(d=>habitCount(d)===HABITS.length,d1),await p.evaluate(d=>habitCount(d)+'/'+HABITS.length,d1));
// supplements
const sk=await p.$('#cu-sheet [data-cusup]');if(sk){await sk.click();await p.waitForTimeout(200);ok('supplement ticked for that date',await p.evaluate(d=>Object.keys((D.food[d]||{}).supps||{}).length===1,d1))}
// mark done
await p.click('#cu-mark');await p.waitForTimeout(500);
ok('workout marked done on that date',await p.evaluate(d=>D.workouts.some(w=>w.date===d&&w.source==='quick'),d1));
ok('day shows ✓',await p.evaluate(d=>{const c=document.querySelector(`[data-cuday="${d}"]`);return c.classList.contains('done')&&!c.classList.contains('miss')&&/✓/.test(c.textContent)},d1));
await p.click('#cu-x');await p.waitForTimeout(200);ok('sheet closes',!(await vis('#cu-sheet')));
// enter the sets for another day
await p.click(`[data-cuday="${d2}"]`);await p.waitForTimeout(300);await p.click('#cu-sets');await p.waitForTimeout(400);
ok('workout opens dated that day',await p.evaluate(d=>W&&W.date===d,d2)&&/for /.test(await p.$eval('#w-live .whead',e=>e.innerText)));
await p.fill('[data-f="kg"][data-ex="0"][data-s="0"]','50');await p.fill('[data-f="reps"][data-ex="0"][data-s="0"]','8');await p.click('[data-ok="0:0"]');await p.waitForTimeout(200);await p.evaluate(()=>stopRest());
await p.click('[data-finish]');await p.waitForTimeout(700);
ok('saved on that date, not today',await p.evaluate(d=>D.workouts.some(w=>w.date===d&&w.source==='app')&&!D.workouts.some(w=>w.date===TODAY&&w.source==='app'),d2));
// food link
await p.evaluate(()=>{const x=document.getElementById('w-done-x');if(x)x.click()});await p.evaluate(()=>show('progress','catchup'));await p.waitForTimeout(200);
await p.click(`[data-cuday="${d1}"]`);await p.waitForTimeout(200);await p.click('#cu-food');await p.waitForTimeout(400);
ok('meals button opens Today on that day',await vis('#view-today')&&await p.evaluate(d=>VIEW===d,d1));
await p.reload();await p.waitForTimeout(1200);
ok('all of it kept after reload',await p.evaluate(([a,b])=>habitCount(a)===HABITS.length&&D.workouts.some(w=>w.date===a)&&D.workouts.some(w=>w.date===b),[d1,d2]));
console.log('errors:',JSON.stringify(errs.slice(0,5)));console.log('FAILS',fails);await b.close()})();
