// Trial setup: name page is the only required one; every later page can be skipped; macros, rest-day calories, daily targets,
// supplements, gyms and rest time are all asked up front with (recommended) values.
const { chromium } = require('playwright');
const SH=(process.env.SHOTS||'/tmp/gym-shots/');const URL='http://localhost:8795/index.html';
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
(async()=>{const b=await chromium.launch();const errs=[];
const page=async()=>{const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('dialog',d=>d.accept());await p.goto(URL);await p.waitForTimeout(1200);return p};
const step=p=>p.$eval('#setup .setup-card .note',e=>e.textContent);
// 1) skip everything after the name page
let p=await page();
ok('setup opens on first run',!!(await p.$('#setup')));
ok('no Skip on the name page',!(await p.$('#su-skip')));
await p.click('#su-next');await p.waitForTimeout(100);ok('name is required',/Add your name/.test(await p.$eval('#su-err',e=>e.textContent)));
await p.fill('#su-name','Sam');await p.click('#su-next');await p.waitForTimeout(100);
const seen=[];for(let i=1;i<7;i++){seen.push((await step(p))+' skip:'+!!(await p.$('#su-skip')));await p.click('#su-skip');await p.waitForTimeout(150)}
ok('every page after the name can be skipped',seen.every(x=>/skip:true/.test(x))&&seen.length===6,seen.join(' | '));
await p.waitForTimeout(2500);
const a=await p.evaluate(()=>({name:SETUP.name,T:PLAN.T,R:PLAN.R,ms:macroSet(),split:(D.program&&D.program.split||[]).length,base:D.program&&D.program.base&&D.program.base.id,rest:restFor(),gyms:gymList().length,daily:dtList().map(x=>x.k).join(),supps:suppList().map(x=>x.k).join()}));
ok('name saved',a.name==='Sam');
ok('skipped split -> Full body',a.base==='fb'&&a.split===2,a.base+' '+a.split);
ok('skipped macros -> 2,500 kcal both days, 25% protein and fat',a.T.kcal===2500&&a.R.kcal===2500&&a.ms.mode==='pct'&&a.ms.pct.p===25&&a.ms.pct.f===25&&a.T.p===156&&a.T.f===69,JSON.stringify({T:a.T,ms:a.ms}));
ok('skipped daily, gyms and rest keep the defaults',a.rest===120&&a.gyms===0&&a.daily==='protein,steps,plan,sleep'&&a.supps==='vitd',JSON.stringify(a));
await p.close();
// 2) fill everything in
p=await page();
await p.fill('#su-name','Alex');await p.click('#su-next');await p.waitForTimeout(100);
await p.fill('#su-weight','80');await p.fill('#su-goal','85');await p.click('#su-next');await p.waitForTimeout(100);
await p.click('[data-suc="split:ppl"]');await p.click('#su-next');await p.click('[data-suc="rota:224"]');await p.click('#su-next');await p.waitForTimeout(150);
const labs=await p.$$eval('#setup label.note',e=>e.map(x=>x.innerText.split('\n')[0]));
ok('macro inputs show (recommended)',(await p.$$eval('#setup label.note .surec',e=>e.map(x=>x.parentElement.textContent))).filter(x=>/\(recommended/.test(x)).length===4,labs.join(' | '));
ok('recommended calories from weight and goal',await p.$eval('#su-kT',e=>e.value)==='2810'&&await p.$eval('#su-kR',e=>e.value)==='2810');
ok('per lb is the recommended way',/Per lb of body weight \(recommended\)/.test(await p.$eval('#setup',e=>e.innerText))&&await p.$eval('#su-pp',e=>e.value)==='1'&&await p.$eval('#su-fp',e=>e.value)==='0.4');
ok('live macro line',/176g protein · 71g fat/.test(await p.$eval('#su-macprev',e=>e.textContent)),await p.$eval('#su-macprev',e=>e.textContent));
await p.locator('.setup-card').screenshot({path:SH+'trialsetup-macros.png'});
await p.fill('#su-kR','2600');await p.fill('#su-fp','0.7');await p.click('#su-next');await p.waitForTimeout(100);
ok('out-of-range fat stopped',/Fat should be/.test(await p.$eval('#su-err',e=>e.textContent)));
await p.fill('#su-fp','0.4');await p.click('#su-next');await p.waitForTimeout(150);
await p.uncheck('[data-sudt="plan"]');await p.check('[data-sudt="water"]');await p.fill('[data-suf="dt_water"]','3000');
await p.click('[data-susup="creatine"]');await p.waitForTimeout(80);await p.fill('[data-suf="supx"]','Iron, Zinc');
await p.locator('.setup-card').screenshot({path:SH+'trialsetup-daily.png'});
await p.click('#su-next');await p.waitForTimeout(150);
await p.fill('[data-suf="g0"]','PureGym');await p.fill('[data-suf="g1"]','Work gym');await p.click('[data-suc="rest:90"]');await p.waitForTimeout(80);
await p.locator('.setup-card').screenshot({path:SH+'trialsetup-gyms.png'});
ok('last page says Start my plan',await p.$eval('#su-next',e=>e.textContent)==='Start my plan');
await p.click('#su-next');await p.waitForTimeout(3000);
const c=await p.evaluate(()=>({T:PLAN.T,R:PLAN.R,ms:macroSet(),rule:macroRuleOn(),base:D.program.base.id,rest:restFor(),gyms:gymList().map(g=>g.name).join(),daily:dtList().map(x=>x.k+(x.v?':'+x.v:'')).join(),supps:suppList().map(x=>x.n).join()}));
ok('training day 2,810 kcal, 176g protein, 71g fat',c.T.kcal===2810&&c.T.p===176&&c.T.f===71,JSON.stringify(c.T));
ok('rest day 2,600 kcal',c.R.kcal===2600&&c.R.p===176,JSON.stringify(c.R));
ok('macro rule saved per lb',c.rule&&c.ms.mode==='lb'&&c.ms.lb.p===1&&c.ms.lb.f===0.4,JSON.stringify(c.ms));
ok('split saved',c.base==='ppl');
ok('daily targets saved',c.daily==='protein,steps:10000,sleep:7,water:3000',c.daily);
ok('supplements saved',c.supps==='Vitamin D,Creatine,Iron,Zinc',c.supps);
ok('gyms saved',c.gyms==='PureGym,Work gym',c.gyms);
ok('rest time saved and used',c.rest===90);
await p.evaluate(()=>goTo('settings'));await p.waitForTimeout(300);
ok('rest time shown in Settings',await p.$eval('#rest-def',e=>e.value)==='90');
await p.evaluate(()=>{let d=document.getElementById('rest-def');while(d){if(d.tagName==='DETAILS')d.open=true;d=d.parentElement}});await p.locator('#rest-def').scrollIntoViewIfNeeded();await p.selectOption('#rest-def','150');await p.waitForTimeout(100);ok('and can be changed there',await p.evaluate(()=>restFor()===150));
console.log('errors',errs,'FAILS',fails);await b.close();process.exit(fails||errs.length?1:0)})();
