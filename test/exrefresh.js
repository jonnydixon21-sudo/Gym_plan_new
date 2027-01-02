// A new exercise added in the library shows up in the workout's add-exercise search straight away; refresh buttons re-read the list.
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
(async()=>{const b=await chromium.launch();const errs=[];const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})).newPage();
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8791/index.html');await p.waitForTimeout(1200);const vx=await p.$('#vid-x');if(vx&&await vx.isVisible())await vx.click();
await p.evaluate(()=>show('training','gym'));await p.waitForTimeout(300);
await p.click('#w-tpls [data-tpl]:not([data-tpl=""])');await p.waitForTimeout(300);await p.click('#pv-start');await p.waitForTimeout(500);
await p.fill('#w-addq','Quokka');await p.waitForTimeout(200);ok('no match yet',/No match/.test(await p.$eval('#w-addres',e=>e.innerText)));
ok('refresh button by the search',await p.isVisible('#w-addref'));
await p.evaluate(()=>libOpen());await p.waitForTimeout(300);ok('refresh button in the library',await p.isVisible('#lib-ref'));
await p.click('#lib-new');await p.waitForTimeout(200);await p.fill('#lib-name','Quokka curl');await p.click('#lib-save');await p.waitForTimeout(700);
ok('shows in the workout search straight away',/Quokka curl/.test(await p.$eval('#w-addres',e=>e.innerText)),await p.$eval('#w-addres',e=>e.innerText));
// something saved elsewhere (e.g. another tab) appears after tapping refresh
await p.evaluate(async()=>{const m={...D.exdb,"wombat press":{name:"Wombat press",p:"Chest",s:[],eq:"Machine",cat:"Horizontal push"}};await db.doc("prefs/exdb").set({map:m});D.exdb={...D.exdb};delete D.exdb["wombat press"]});
await p.fill('#w-addq','Wombat');await p.waitForTimeout(150);
await p.click('#w-addref');await p.waitForTimeout(600);ok('refresh re-reads saved exercises',/Wombat press/.test(await p.$eval('#w-addres',e=>e.innerText)),await p.$eval('#w-addres',e=>e.innerText));
await p.click('#w-addres [data-wadd="Wombat press"]');await p.waitForTimeout(300);ok('and it can be added',await p.evaluate(()=>W.exercises.some(e=>e.name==='Wombat press')));
console.log('errors:',JSON.stringify(errs));console.log('FAILS',fails);await b.close();process.exit(fails||errs.length?1:0)})();
