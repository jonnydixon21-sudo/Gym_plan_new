// Done abs? stays at the bottom; picking an ab exercise adds it to the workout like any exercise (sets, kg, reps, RIR, tick, flags, rest timer).
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
const SH=(process.env.SHOTS||'/tmp/gym-shots/');const URL=process.env.URL||'http://localhost:8791/index.html';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(URL);await p.waitForTimeout(1000);
const vis=sel=>p.evaluate(s=>{const e=document.querySelector(s);return !!e&&e.checkVisibility()},sel);
await p.evaluate(()=>goTo('training','gym'));await p.waitForTimeout(300);
await p.click('#w-tpls [data-tpl]:not([data-tpl=""])');await p.waitForTimeout(300);await p.click('#pv-start');await p.waitForTimeout(500);
const n0=await p.evaluate(()=>W.exercises.length);
ok('Done abs? button at the bottom',await vis('#w-abs-tog')&&await p.evaluate(()=>{const a=document.getElementById('w-abs-tog'),l=[...document.querySelectorAll('#w-live .wex')].pop();return !!(l.compareDocumentPosition(a)&Node.DOCUMENT_POSITION_FOLLOWING)}));
await p.click('#w-abs-tog');await p.waitForTimeout(200);
ok('pick list of ab exercises',await p.$$eval('#w-abs-pick option',o=>o.map(x=>x.textContent)).then(a=>a.includes('Cable crunch')&&a.includes('Hanging leg raise')));
await p.screenshot({path:SH+'abspick.png'});
await p.selectOption('#w-abs-pick','Cable crunch');await p.click('#w-abs-add');await p.waitForTimeout(400);
const ex=await p.evaluate(()=>{const e=W.exercises[W.exercises.length-1];return {n:W.exercises.length,name:e.name,abs:!!e.abs,sets:e.sets.length,t:e.sets[0].target}});
ok('added to the workout as its own exercise',ex.n===n0+1&&ex.name==='Cable crunch'&&ex.abs&&ex.sets>=1,JSON.stringify(ex));
ok('picker closes, Done abs? back at the bottom',await vis('#w-abs-tog')&&!(await p.$('#w-abs')));
const i=ex.n-1;
ok('normal set rows: kg, reps, RIR, tick and Failed/Spotted/Cheat',await p.evaluate(i=>{const c=document.querySelector(`.wex[data-ex="${i}"]`);return !!c&&!!c.querySelector('[data-f="kg"]')&&!!c.querySelector('[data-f="reps"]')&&!!c.querySelector('[data-f="rir"]')&&!!c.querySelector('[data-ok]')&&/Failed/.test(c.textContent)&&/Spotted/.test(c.textContent)&&/Cheat/.test(c.textContent)},i));
await p.fill(`[data-f="kg"][data-ex="${i}"][data-s="0"]`,'30');await p.fill(`[data-f="reps"][data-ex="${i}"][data-s="0"]`,'15');
await p.click(`[data-ok="${i}:0"]`);await p.waitForTimeout(300);
ok('ticking logs the set',await p.evaluate(i=>{const s=W.exercises[i].sets[0];return s.done&&s.kg==='30'&&s.reps==='15'},i));
ok('and starts the rest timer',await p.evaluate(()=>!$('rest').hidden&&restEnd>Date.now()));
// other (typed) exercise
await p.evaluate(()=>stopRest());await p.click('#w-abs-tog');await p.waitForTimeout(150);await p.selectOption('#w-abs-pick','__other');await p.waitForTimeout(100);
ok('Other shows a name box',await vis('#w-abs-other'));
await p.fill('#w-abs-other','Pallof press');await p.click('#w-abs-add');await p.waitForTimeout(300);
ok('typed exercise added',await p.evaluate(()=>W.exercises[W.exercises.length-1].name==='Pallof press'));
// last used comes first next time
await p.click('#w-abs-tog');await p.waitForTimeout(150);
ok('last used is picked first',await p.$eval('#w-abs-pick',s=>s.value)==='Pallof press');
await p.click('#w-abs-x');await p.waitForTimeout(150);ok('Cancel closes it',!(await p.$('#w-abs')));
ok('no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
// an older in-progress workout with abs lines is moved into exercises
await p.evaluate(()=>{W.abs=[{name:'Hanging leg raise',kg:'',reps:'12'},{name:'Hanging leg raise',kg:'',reps:''}];renderLive()});await p.waitForTimeout(200);
ok('old abs lines become an exercise',await p.evaluate(()=>{const e=W.exercises.find(x=>x.name==='Hanging leg raise');return !W.abs&&!!e&&e.sets.length===2&&e.sets[0].done&&e.sets[0].reps==='12'&&!e.sets[1].done}));
console.log('errors:',JSON.stringify(errs));console.log('FAILS',fails);await b.close();process.exit(fails?1:0)})();
