// Profile has gender, age and height; height is saved in cm and shown as ft/in for inches users.
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
(async()=>{const b=await chromium.launch();const errs=[];const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})).newPage();
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8791/index.html');await p.waitForTimeout(1200);const vx=await p.$('#vid-x');if(vx&&await vx.isVisible())await vx.click();
ok('6ft 2 is 188cm',await p.evaluate(()=>Math.round(htCm({hft:"6",hin:"2"},"in"))===188&&JSON.stringify(htFields(188))==='{"hcm":"188","hft":"6","hin":"2"}'));
await p.evaluate(()=>goTo('settings'));await p.waitForTimeout(300);
await p.evaluate(()=>{let d=document.getElementById('pf-body');while(d){if(d.tagName==='DETAILS')d.open=true;d=d.parentElement}});await p.waitForTimeout(150);
await p.click('#pf-body [data-pfc="sex:m"]');await p.fill('#pf-age','26');await p.fill('#pf-hcm','188');await p.click('#pf-save');await p.waitForTimeout(1800);
ok('saved after reload',await p.evaluate(()=>SETUP.sex==='m'&&SETUP.heightCm===188&&new Date().getFullYear()-SETUP.birthYear===26),await p.evaluate(()=>JSON.stringify([SETUP.sex,SETUP.heightCm,SETUP.birthYear])));
ok('other profile bits kept',await p.evaluate(()=>!!SETUP.name&&!!SETUP.startWeight));
console.log('errors:',JSON.stringify(errs));console.log('FAILS',fails);await b.close();process.exit(fails||errs.length?1:0)})();
