// A ticked set that's a PB goes gold instead of green. Not the first time you do an exercise (nothing to beat).
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
const SH=(process.env.SHOTS||'/tmp/gym-shots/');const URL=process.env.URL||'http://localhost:8791/index.html';
(async()=>{const b=await chromium.launch();const errs=[];
for(const theme of ['light','dark']){
const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,colorScheme:theme})).newPage();
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(URL);await p.waitForTimeout(1000);
await p.evaluate(async()=>{await db.doc("workouts/t-pb1").set({date:addDays(TODAY,-3),title:"Old",exercises:[{name:"Test bench press",sets:[{kg:80,reps:8},{kg:80,reps:7}]},{name:"Test pull up",sets:[{kg:0,reps:10},{kg:0,reps:9}]}]})});
await p.reload();await p.waitForTimeout(1200);
await p.evaluate(()=>goTo('training','gym'));await p.waitForTimeout(300);
await p.click('#w-tpls [data-tpl]:not([data-tpl=""])');await p.waitForTimeout(300);await p.click('#pv-start');await p.waitForTimeout(500);
await p.evaluate(()=>{const mk=n=>({name:n,note:"",groups:[[3,"6-10"]],sets:[0,1,2].map(()=>({kg:"",reps:"",target:"6-10",done:false}))});
  W.exercises=[mk("Test bench press"),mk("Test pull up"),mk("Brand new curl")];
  Object.assign(W.exercises[0].sets[0],{kg:"82.5",reps:"8"});   // beats 80x8 -> PB
  Object.assign(W.exercises[0].sets[1],{kg:"80",reps:"6"});     // weaker -> green
  Object.assign(W.exercises[1].sets[0],{kg:"0",reps:"11"});     // 11 > 10 reps -> PB
  Object.assign(W.exercises[1].sets[1],{kg:"0",reps:"10"});     // equal -> green
  Object.assign(W.exercises[2].sets[0],{kg:"20",reps:"12"});    // first time -> green
  saveLive();renderLive()});await p.waitForTimeout(200);
ok(theme+': not gold before ticking',!(await p.$('#w-live .set.pr')));
for(const k of ['0:0','0:1','1:0','1:1','2:0']){await p.click(`#w-live [data-ok="${k}"]`);await p.waitForTimeout(150)}
await p.waitForTimeout(300);
const row=k=>p.$eval(`#w-live [data-ok="${k}"]`,e=>{const r=e.closest('.set');return {pr:r.classList.contains('pr'),done:r.classList.contains('done'),bg:getComputedStyle(r).backgroundColor,lab:getComputedStyle(r.querySelector('.no'),'::after').content}});
const r=Object.fromEntries(await Promise.all(['0:0','0:1','1:0','1:1','2:0'].map(async k=>[k,await row(k)])));
ok(theme+': heavier PB set is gold',r['0:0'].pr&&r['0:0'].done&&r['0:0'].lab==='"PB"',JSON.stringify(r['0:0']));
ok(theme+': weaker set stays green',!r['0:1'].pr&&r['0:1'].done,JSON.stringify(r['0:1']));
ok(theme+': gold looks different from green',r['0:0'].bg!==r['0:1'].bg,r['0:0'].bg+' vs '+r['0:1'].bg);
ok(theme+': bodyweight rep PB is gold',r['1:0'].pr&&r['1:0'].bg===r['0:0'].bg,JSON.stringify(r['1:0']));
ok(theme+': matching your best is not a PB',!r['1:1'].pr);
ok(theme+': first time doing an exercise is never gold',!r['2:0'].pr&&r['2:0'].done);
const gold=await p.evaluate(()=>getComputedStyle(document.querySelector('#w-live .set.pr .ok')).backgroundColor);
ok(theme+': Failed/Spotted strip is gold too',await p.$eval('#w-live [data-ok="0:0"]',e=>{const x=e.closest('.set').nextElementSibling;return x.classList.contains('setx')&&getComputedStyle(x).backgroundColor===getComputedStyle(e.closest('.set')).backgroundColor}));
ok(theme+': PB pop-up is gold',await p.evaluate(()=>{const e=document.getElementById('pr-pop');return /New PB/.test(e.innerText)&&getComputedStyle(e).backgroundColor===getComputedStyle(document.querySelector('#w-live .set.pr .ok')).backgroundColor}));
ok(theme+': tick box is gold',/^rgb\((154, 111, 0|224, 180, 58)\)$/.test(gold),gold);
await p.locator('#w-live .wex').first().screenshot({path:SH+'pbgold-'+theme+'.png'});
await p.close()}
console.log('errors:',JSON.stringify(errs));console.log('FAILS',fails);await b.close();process.exit(fails||errs.length?1:0)})();
