// Swapping an exercise mid-workout: suggested weights come from the new exercise, not the old one.
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8791/index.html');await p.waitForTimeout(1000);
const t=await p.evaluate(()=>{const t=tplOf(TEMPLATES[0].title);return {title:t.title,x:t.ex[0].name,n:t.ex[0].groups.reduce((a,g)=>a+g[0],0)}});
await p.evaluate(async t=>{await db.doc('workouts/a1').set({date:addDays(TODAY,-6),title:t.title,source:'app',exercises:[{name:t.x,sets:[{kg:152,reps:9},{kg:132,reps:8}]}]});
  await db.doc('workouts/a2').set({date:addDays(TODAY,-6),title:'Other',source:'app',exercises:[{name:'Lying leg curl',sets:[{kg:93,reps:9},{kg:93,reps:8}]}]})},t);await p.waitForTimeout(500);
await p.evaluate(()=>goTo('training','gym'));await p.evaluate(tt=>document.querySelector(`.tw button[data-tpl="${tt}"]`).click(),t.title);await p.click('#pv-start');await p.waitForTimeout(300);
const ph=()=>p.$$eval('.wex[data-ex="0"] input[data-f="kg"]',e=>e.map(x=>x.placeholder));
ok('starts with its own last weights',(await ph())[0]==='152',JSON.stringify(await ph()));
await p.click('[data-swapex="0"]');await p.waitForTimeout(200);await p.fill('#sw-any','Lying leg curl');await p.keyboard.press('Escape');await p.click('[data-pickany="0"]');await p.waitForTimeout(300);
const a=await ph();ok('after swap: suggestions from the new exercise',a.length>0&&a.every(v=>v==='93'),JSON.stringify(a));
ok('previous column matches',/93×9/.test(await p.$eval('.wex[data-ex="0"] .set:not(.hd) .prev',e=>e.textContent)));
// added exercise gets suggestions too
const addEx=async n=>{await p.evaluate(n=>{if(!libNames().some(x=>x.k===norm(n))){const {src,...i}=exInfo(n)||{};D.exdb={...(D.exdb||{}),[norm(n)]:{...i,name:n}}}},n);
  await p.fill('#w-addq',n);await p.waitForTimeout(150);await p.click(`#w-addres [data-wadd="${n}"]`);await p.waitForTimeout(250)};
await addEx('Lying leg curl');
ok('added exercise suggests last weight',await p.evaluate(()=>{const i=W.exercises.length-1;return document.querySelector(`.wex[data-ex="${i}"] input[data-f="kg"]`).placeholder==='93'&&W.exercises[i].sets[0].sug==='93'}));
// repair a workout saved with the old bug
await p.evaluate(()=>{W.exercises[0].sets.forEach((s,i)=>{s.sug=i?'132':'152'});saveLive(true)});await p.reload();await p.waitForTimeout(1500);
await p.evaluate(()=>goTo('training','gym'));await p.waitForTimeout(300);
ok('old saved workout repaired on open',await p.evaluate(()=>W.exercises[0].sets.every(s=>!s.sug||s.sug==='93')),await p.evaluate(()=>JSON.stringify(W.exercises[0].sets.map(s=>s.sug))));
ok('placeholder no longer 152',!(await ph()).includes('152'),JSON.stringify(await ph()));
console.log('errors:',JSON.stringify(errs.slice(0,5)));console.log('FAILS',fails);await b.close()})();
