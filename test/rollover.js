// The app reloads itself when the day changes while it was left open (but not mid-workout).
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8791/index.html');await p.waitForTimeout(1000);
ok('same day: no reload',await p.evaluate(()=>{window.__mark=1;dayRollover();return window.__mark===1}));
// pretend the clock moved on a day
await p.evaluate(()=>{const R=Date;const off=86400000;window.Date=class extends R{constructor(...a){a.length?super(...a):super(R.now()+off)}static now(){return R.now()+off}}});
await p.evaluate(()=>{window.__mark=1;dayRollover()});await p.waitForTimeout(1500);
ok('next day: reloaded',await p.evaluate(()=>window.__mark===undefined));
// mid-workout: no reload
await p.evaluate(()=>{show('training','gym');document.querySelector('.tw button[data-tpl]').click()});await p.click('#pv-start');await p.waitForTimeout(300);
await p.evaluate(()=>{const R=Date;const off=2*86400000;window.Date=class extends R{constructor(...a){a.length?super(...a):super(R.now()+off)}static now(){return R.now()+off}}});
ok('mid-workout: stays put',await p.evaluate(()=>{window.__mark=1;dayRollover();return window.__mark===1&&!!W}));
console.log('errors:',JSON.stringify(errs.slice(0,5)));console.log('FAILS',fails);await b.close()})();
