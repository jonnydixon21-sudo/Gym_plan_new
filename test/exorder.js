// The position each exercise was done in a session (by its first ticked set) is saved and shown.
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
const SH=(process.env.SHOTS||'/tmp/gym-shots/');const URL=process.env.URL||'http://localhost:8791/index.html';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(URL);await p.waitForTimeout(1000);
await p.evaluate(()=>goTo('training','gym'));await p.waitForTimeout(300);
await p.click('#w-tpls [data-tpl]:not([data-tpl=""])');await p.waitForTimeout(300);await p.click('#pv-start');await p.waitForTimeout(500);
await p.evaluate(()=>{W.exercises=W.exercises.slice(0,3);renderLive()});
const names=await p.evaluate(()=>W.exercises.map(e=>e.name));const T0=await p.evaluate(()=>W.title);
const tick=async(ei)=>{await p.fill(`[data-f="kg"][data-ex="${ei}"][data-s="0"]`,'20');await p.fill(`[data-f="reps"][data-ex="${ei}"][data-s="0"]`,'10');await p.click(`[data-ok="${ei}:0"]`);await p.waitForTimeout(120);await p.evaluate(()=>stopRest())};
// do them out of order: 3rd listed first, then 1st, then 2nd
await tick(2);await p.waitForTimeout(30);await tick(0);await p.waitForTimeout(30);await tick(1);
ok('tick time saved on each set',await p.evaluate(()=>W.exercises.every(e=>e.sets[0].at>0)));
await p.click('[data-finish]');await p.waitForTimeout(700);
const w=await p.evaluate(()=>{const w=[...D.workouts].filter(x=>x.date===TODAY&&x.source==="app").pop();return w.exercises.map(e=>e.name+':'+e.ord)});
ok('order saved as done (3rd listed was done 1st)',w.join('|')===`${names[0]}:2|${names[1]}:3|${names[2]}:1`,w.join('|'));
await p.click('#w-done-x').catch(()=>{});await p.waitForTimeout(200);
// past sessions list shows them in the order done, numbered
await p.evaluate(()=>{goTo('training','gym');const d=document.querySelector('#sessions details');d.open=true;d.closest('details.fold')&&(d.closest('details.fold').open=true)});await p.waitForTimeout(200);
const li=await p.$$eval('#sessions details:first-of-type li > span:first-child',e=>e.map(x=>x.textContent.trim()));
ok('past session listed in the order done',li[0]===`1. ${names[2]}`&&li[1]===`2. ${names[0]}`&&li[2]===`3. ${names[1]}`,li.join(' | '));
// Lifts → Exercise shows "done 1st"
await p.evaluate(()=>{goTo('progress','lifts');lxTab('ex')});await p.waitForTimeout(200);
await p.fill('#lx-q',names[2]);await p.waitForTimeout(150);await p.click('#lx-sug .lxhit');await p.waitForTimeout(200);
ok('exercise history says done 1st',/done 1st/.test(await p.$eval('#lx-body .lxses',e=>e.innerText)));
await p.screenshot({path:SH+'exorder.png'});
// next workout: each exercise shows where it was done last time, next to the date
await p.evaluate(()=>goTo('training','gym'));await p.waitForTimeout(300);
await p.evaluate(t=>{const b=[...document.querySelectorAll('#w-tpls [data-tpl]')].find(x=>x.dataset.tpl===t)||document.querySelector('#w-tpls [data-tpl]');b.click()},T0);await p.waitForTimeout(300);await p.click('#pv-start');await p.waitForTimeout(500);
const sm=await p.evaluate(n=>{const i=W.exercises.findIndex(e=>e.name===n);return i<0?'missing: '+W.title+' '+W.exercises.map(e=>e.name).join(','):document.querySelector(`.wex[data-ex="${i}"] .top small`).textContent},names[2]);
ok('live workout: "last <date> · done 1st"',/last \d+ \w+ · done 1st/.test(sm||''),sm);
await p.evaluate(()=>document.querySelector('#w-live .wex').scrollIntoView());await p.screenshot({path:SH+'exorder-live.png'});
ok('ordinals',await p.evaluate(()=>[1,2,3,4,11,12,13,21,22].map(ordinal).join()==='1st,2nd,3rd,4th,11th,12th,13th,21st,22nd'));
console.log('errors:',JSON.stringify(errs));console.log('FAILS',fails);await b.close();process.exit(fails?1:0)})();
