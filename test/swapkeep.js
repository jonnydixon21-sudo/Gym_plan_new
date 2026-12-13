// Swap: clear "always" switch, and a "Keep it" button after a today-only swap.
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
const SH=(process.env.SHOTS||'/tmp/gym-shots/');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8791/index.html');await p.waitForTimeout(1000);
await p.evaluate(()=>show('training','gym'));const title=await p.evaluate(()=>TEMPLATES[0].title);
await p.evaluate(t=>document.querySelector(`.tw button[data-tpl="${t}"]`).click(),title);await p.click('#pv-start');await p.waitForTimeout(300);
const orig=await p.evaluate(()=>W.exercises[0].name);
await p.click('[data-swapex="0"]');await p.waitForTimeout(200);
const sw=await p.evaluate(()=>{const c=document.getElementById('sw-always'),r=c.getBoundingClientRect();return {w:r.width,h:r.height,on:c.checked,txt:c.closest('label').innerText}});
ok('switch is big, off by default, says what it does',sw.w>=40&&sw.h>=24&&!sw.on&&/Always use my pick/.test(sw.txt)&&/just for today/.test(sw.txt),JSON.stringify(sw));
await p.evaluate(()=>document.querySelector('.exalts').scrollIntoView({block:'start'}));await p.evaluate(()=>scrollBy(0,-110));await p.screenshot({path:SH+'swapkeep.png'});
// today only
await p.click('.exalts [data-pickalt="0"]');await p.waitForTimeout(300);const pick=await p.evaluate(()=>W.exercises[0].name);
ok('today-only: workout unchanged',await p.evaluate(([t,o])=>tplOf(t).ex[0].name===o,[title,orig]));
ok('Keep it button shows',/Swapped for today only/.test(await p.$eval('.wex[data-ex="0"]',e=>e.innerText))&&!!(await p.$('[data-swapkeep="0"]')));
await p.locator('[data-swapkeep="0"]').scrollIntoViewIfNeeded();await p.screenshot({path:SH+'swapkeep2.png'});
await p.click('[data-swapkeep="0"]');await p.waitForTimeout(400);
ok('Keep it changes the workout for good',await p.evaluate(([t,n])=>tplOf(t).ex[0].name===n,[title,pick]),await p.evaluate(t=>tplOf(t).ex[0].name,title));
ok('banner gone after keeping',!(await p.$('[data-swapkeep="0"]'))&&await p.evaluate(()=>!W.exercises[0].from));
// switch on before picking
await p.click('[data-swapex="1"]');await p.waitForTimeout(200);await p.click('#sw-always');const was1=await p.evaluate(t=>tplOf(t).ex[1].name,title);
await p.click('.exalts [data-pickalt="1"]');await p.waitForTimeout(400);const n1=await p.evaluate(()=>W.exercises[1].name);
ok('switch on: changed for good straight away',n1!==was1&&await p.evaluate(([t,n])=>tplOf(t).ex[1].name===n,[title,n1])&&!(await p.$('[data-swapkeep="1"]')));
console.log('errors:',JSON.stringify(errs.slice(0,5)));console.log('FAILS',fails);await b.close()})();
