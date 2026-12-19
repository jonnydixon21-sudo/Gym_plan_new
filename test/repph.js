// Reps placeholder on the next set can't be more than the set just done at the same weight.
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
const SH=(process.env.SHOTS||'/tmp/gym-shots/');const URL=process.env.URL||'http://localhost:8791/index.html';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(URL);await p.waitForTimeout(1000);
await p.evaluate(()=>goTo('training','gym'));await p.waitForTimeout(300);
await p.click('#w-tpls [data-tpl]:not([data-tpl=""])');await p.waitForTimeout(300);await p.click('#pv-start');await p.waitForTimeout(500);
const ph=si=>p.$eval(`#w-live [data-f="reps"][data-ex="0"][data-s="${si}"]`,e=>e.placeholder);
const set=async(fn)=>{await p.evaluate(fn);await p.waitForTimeout(150)};
const hi=await p.evaluate(()=>{const e=W.exercises[0];e.sets.forEach(s=>s.target="8-12");return 12});
// first time: set 1 done at 40 x 9, set 2 at the same weight
await set(()=>{const e=W.exercises[0];e.sets.forEach(s=>{s.kg="";s.reps="";s.done=false;delete s.sug;delete s.auto});Object.assign(e.sets[0],{kg:"40",reps:"9",done:true});e.sets[1].kg="40";renderLive()});
ok('set 2 shows 9, not the top of the range ('+hi+')',await ph(1)==='9',await ph(1));
// tick set 2 with reps left empty uses 9
await p.click('#w-live [data-ok="0:1"]');await p.waitForTimeout(200);
ok('ticking without typing logs 9',await p.evaluate(()=>W.exercises[0].sets[1].reps)==='9');
// weight left empty on set 2: still capped (same weight assumed)
await set(()=>{const e=W.exercises[0];Object.assign(e.sets[1],{kg:"",reps:"",done:false});renderLive()});
ok('empty kg is treated as the same weight',await ph(1)==='9');
// lighter weight on set 2: no cap
await set(()=>{const e=W.exercises[0];e.sets[1].kg="30";renderLive()});
ok('lighter weight: back to the range top',await ph(1)===String(hi),await ph(1));
// last time did 11 at the same weight: still capped at what you just did
await set(()=>{const e=W.exercises[0];Object.assign(e.sets[0],{kg:"40",reps:"7",done:true});e.sets[1].kg="40";renderLive()});
ok('capped at 7 after a 7-rep first set',await ph(1)==='7');
// a set that isn't done yet doesn't cap the next one
await set(()=>{const e=W.exercises[0];Object.assign(e.sets[0],{done:false});renderLive()});
ok('no cap until the set before is done',await ph(1)===String(hi),await ph(1));
await p.screenshot({path:SH+'repph.png'});
console.log('errors:',JSON.stringify(errs));console.log('FAILS',fails);await b.close();process.exit(fails?1:0)})();
