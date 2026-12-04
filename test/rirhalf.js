// RIR can be ½; last time's RIR shows in the Previous column.
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
const SH=(process.env.SHOTS||'/tmp/gym-shots/');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8791/index.html');await p.waitForTimeout(1000);
const t=await p.evaluate(()=>{const t=tplOf(TEMPLATES[0].title);return {title:t.title,x:t.ex[0].name,lo:rr(t.ex[0].groups[0][1]).lo}});
await p.evaluate(async t=>{await db.doc('workouts/r1').set({date:addDays(TODAY,-5),title:t.title,source:'app',exercises:[{name:t.x,sets:[{kg:102.5,reps:10,rir:0.5},{kg:100,reps:9,rir:2}]}]})},t);await p.waitForTimeout(400);
await p.evaluate(()=>goTo('training','gym'));await p.evaluate(tt=>document.querySelector(`.tw button[data-tpl="${tt}"]`).click(),t.title);await p.click('#pv-start');await p.waitForTimeout(300);
const pv=await p.$$eval('.wex[data-ex="0"] .set:not(.hd) .prev',e=>e.map(x=>({t:x.innerText.replace(/\n/g,' '),fit:x.scrollWidth<=x.clientWidth+1})));
ok('previous shows RIR',/102\.5×10 RIR ½/.test(pv[0].t)&&/100×9 RIR 2/.test(pv[1].t),JSON.stringify(pv));
ok('previous not cut off',pv.every(x=>x.fit),JSON.stringify(pv));
ok('102.5 fits in the kg box',await p.$eval('[data-f="kg"][data-ex="0"][data-s="0"]',e=>{const c=document.createElement('canvas').getContext('2d'),cs=getComputedStyle(e);c.font=cs.fontSize+' '+cs.fontFamily;return c.measureText(e.placeholder||e.value).width<=e.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)+1}));
const opts=await p.$$eval('.wex[data-ex="0"] select.rir:first-of-type option',e=>e.map(x=>x.value));ok('½ option',opts.includes('0.5')&&opts.indexOf('0.5')===opts.indexOf('0')+1,opts.join(','));
await p.evaluate(()=>document.querySelector('.wex[data-ex="0"] .sets').scrollIntoView({block:'center'}));await p.screenshot({path:SH+'rirhalf.png'});
// ½ at the bottom of the range drops the next set 25%
await p.fill('[data-f="kg"][data-ex="0"][data-s="0"]','100');await p.fill('[data-f="reps"][data-ex="0"][data-s="0"]',String(t.lo));await p.selectOption('[data-f="rir"][data-ex="0"][data-s="0"]','0.5');await p.click('[data-ok="0:0"]');await p.waitForTimeout(300);
ok('½ RIR at the bottom drops next set 25%',await p.evaluate(()=>W.exercises[0].sets[1].sug==='75'),await p.evaluate(()=>W.exercises[0].sets[1].sug));
await p.evaluate(()=>stopRest());await p.fill('[data-f="kg"][data-ex="0"][data-s="1"]','75');await p.fill('[data-f="reps"][data-ex="0"][data-s="1"]','8');await p.click('[data-ok="0:1"]');await p.waitForTimeout(200);
await p.evaluate(()=>{W.exercises=W.exercises.slice(0,1)});await p.click('[data-finish]');await p.waitForTimeout(700);
ok('½ saved',await p.evaluate(()=>{const w=D.workouts.find(w=>w.date===TODAY&&w.source==='app');return w&&w.exercises[0].sets[0].rir===0.5}));
console.log('errors:',JSON.stringify(errs.slice(0,5)));console.log('FAILS',fails);await b.close()})();
