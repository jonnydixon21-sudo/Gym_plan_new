// More than one gym: pick a gym when starting; machines/cables tracked per gym, free weights shared.
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
const SH=(process.env.SHOTS||'/tmp/gym-shots/');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('dialog',d=>d.accept());
await p.goto('http://localhost:8791/index.html');await p.waitForTimeout(1000);
const vis=sel=>p.evaluate(s=>{const e=document.querySelector(s);return !!e&&e.checkVisibility()},sel);
// one gym: nothing changes
await p.click('#hero-cog');await p.waitForTimeout(200);await p.evaluate(()=>{const c=document.getElementById('gym-card');const d=c.closest('details')||c.querySelector('details');if(d)d.open=true});await p.fill('#gym-new','Birtley');await p.click('#gym-add');await p.waitForTimeout(150);
ok('one gym: says add a second',/Add a second gym/.test(await p.$eval('#gym-body',e=>e.innerText)));
await p.evaluate(()=>show('training','gym'));await p.click('.tw button[data-tpl]');await p.click('#pv-start');await p.waitForTimeout(300);
ok('one gym: no picker, workout starts',!(await vis('#gympop'))&&await p.evaluate(()=>!!W&&!W.gym));await p.evaluate(()=>endSession());
// add second gym
await p.click('#tab-today');await p.click('#hero-cog');await p.waitForTimeout(200);await p.evaluate(()=>{const c=document.getElementById('gym-card');const d=c.closest('details')||c.querySelector('details');if(d)d.open=true});await p.fill('#gym-new','JD');await p.click('#gym-add');await p.waitForTimeout(150);
const G=await p.evaluate(()=>L.gyms.map(g=>g.id));ok('two gyms saved, old workouts count as Birtley',G.length===2&&await p.evaluate(()=>L.gymOld===L.gyms[0].id)&&await vis('#gym-old'));
await p.locator('#gym-body').scrollIntoViewIfNeeded();await p.screenshot({path:SH+'gyms-settings.png'});
// history: old (no gym) pushdown 40, curl 14; at JD pushdown 25, curl 16
await p.evaluate(async G=>{await db.doc('workouts/g1').set({date:addDays(TODAY,-8),title:'Arms',source:'app',exercises:[{name:'Tricep pushdown',sets:[{kg:40,reps:10}]},{name:'Dumbbell curl',sets:[{kg:14,reps:10}]}]});
  await db.doc('workouts/g2').set({date:addDays(TODAY,-4),title:'Arms',source:'app',gym:G[1],exercises:[{name:'Tricep pushdown',sets:[{kg:25,reps:10}]},{name:'Dumbbell curl',sets:[{kg:16,reps:10}]}]})},G);await p.waitForTimeout(500);
ok('pushdown is per gym, curl shared',await p.evaluate(()=>gymSep('Tricep pushdown')&&!gymSep('Dumbbell curl')));
// start: picker
await p.evaluate(()=>show('training','gym'));await p.click('.tw button[data-tpl]');await p.click('#pv-start');await p.waitForTimeout(300);
ok('picker asks which gym',await vis('#gympop')&&/Which gym/.test(await p.$eval('#gympop',e=>e.innerText))&&(await p.$$('[data-gympick]')).length===2);
await p.screenshot({path:SH+'gyms-pick.png'});
await p.click(`[data-gympick="${G[1]}"]`);await p.waitForTimeout(300);
ok('workout at JD',await p.evaluate(g=>W&&W.gym===g,G[1])&&/at JD/.test(await p.$eval('#w-live .whead',e=>e.innerText)));
const addEx=async n=>{await p.evaluate(n=>{if(!libNames().some(x=>x.k===norm(n))){const {src,...i}=exInfo(n)||{};D.exdb={...(D.exdb||{}),[norm(n)]:{...i,name:n}}}},n);
  await p.fill('#w-addq',n);await p.waitForTimeout(150);await p.click(`#w-addres [data-wadd="${n}"]`);await p.waitForTimeout(250)};
const add=addEx;
await add('Tricep pushdown');await add('Dumbbell curl');
const sug=()=>p.evaluate(()=>{const n=W.exercises.length;return [W.exercises[n-2].sets[0].sug,W.exercises[n-1].sets[0].sug]});
ok('at JD: pushdown from JD, curl from latest',JSON.stringify(await sug())==='["25","16"]',JSON.stringify(await sug()));
ok('previous column shows JD numbers',await p.evaluate(()=>{const n=W.exercises.length-2;return /25×10/.test(document.querySelector(`.wex[data-ex="${n}"] .set:not(.hd) .prev`).textContent)}));
// change to Birtley
await p.click('#w-gym');await p.waitForTimeout(200);await p.click(`[data-gympick="${G[0]}"]`);await p.waitForTimeout(300);
ok('changed to Birtley: pushdown 40, curl still 16',JSON.stringify(await sug())==='["40","16"]',JSON.stringify(await sug()));
// log pushdown and finish
const n=await p.evaluate(()=>W.exercises.length-2);await p.evaluate(()=>{W.exercises=W.exercises.slice(-2)});await p.evaluate(()=>renderLive());
await p.fill('[data-f="kg"][data-ex="0"][data-s="0"]','42.5');await p.fill('[data-f="reps"][data-ex="0"][data-s="0"]','10');await p.click('[data-ok="0:0"]');await p.waitForTimeout(200);await p.evaluate(()=>stopRest());
await p.click('[data-finish]');await p.waitForTimeout(700);
ok('saved with the gym',await p.evaluate(g=>D.workouts.some(w=>w.date===TODAY&&w.gym===g),G[0]));
ok('PB is against Birtley only',/Tricep pushdown: 42\.5kg/.test(await p.$eval('#w-done',e=>e.innerText)));
await p.click('#w-done-x');
// lifts list: separate pushdown per gym
const rs=await p.evaluate(()=>prRecords().map(r=>r.name));ok('records split by gym',rs.includes('Tricep pushdown · JD')&&rs.includes('Tricep pushdown · Birtley')&&rs.includes('Dumbbell curl'),rs.join(' | '));
// exercise editor switch
await p.evaluate(()=>show('training','library'));await p.fill('#lib-q','pushdown');await p.waitForTimeout(150);const k=await p.$$eval('[data-libedit]',e=>(e.find(x=>x.dataset.libedit==='tricep pushdown')||e[0]).dataset.libedit);console.log('   editing',k);await p.click(`[data-libedit="${k}"]`);await p.waitForTimeout(150);
ok('editor has the gym choice',await vis('#lib-gym')&&(await p.$eval('#lib-gym',e=>e.value))==='1');
await p.selectOption('#lib-gym','0');await p.click('#lib-save');await p.waitForTimeout(400);
ok('set to same everywhere: one history again',await p.evaluate(()=>!gymSep('Tricep pushdown')&&prRecords().filter(r=>/Tricep pushdown/.test(r.name)).length===1),await p.evaluate(()=>JSON.stringify([gymSep('Tricep pushdown'),D.exdb[norm('Tricep pushdown')],prRecords().filter(r=>/pushdown/i.test(r.name)).map(r=>r.name)])));
console.log('errors:',JSON.stringify(errs.slice(0,5)));console.log('FAILS',fails);await b.close()})();
