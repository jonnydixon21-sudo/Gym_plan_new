// With the rest timer (or Back to workout bar) showing, the bottom of the page can still be scrolled clear of it.
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
const SH=(process.env.SHOTS||'/tmp/gym-shots/');const URL=process.env.URL||'http://localhost:8791/index.html';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(URL);await p.waitForTimeout(1000);
await p.evaluate(()=>goTo('training','gym'));await p.waitForTimeout(300);
await p.click('#w-tpls [data-tpl]:not([data-tpl=""])');await p.waitForTimeout(300);await p.click('#pv-start');await p.waitForTimeout(500);
await p.evaluate(()=>startRest(120));await p.waitForTimeout(300);
const clear=()=>p.evaluate(()=>{window.scrollTo(0,document.documentElement.scrollHeight);const cards=[...document.querySelectorAll('#view-gym > *')].filter(e=>e.checkVisibility());const last=cards[cards.length-1];
  const bars=[document.getElementById('rest'),document.getElementById('wback')].filter(x=>!x.hidden);const top=Math.min(...bars.map(x=>x.querySelector('div')?x.querySelector('div').getBoundingClientRect().top:x.getBoundingClientRect().top));
  return {lastBottom:Math.round(last.getBoundingClientRect().bottom),barTop:Math.round(top),id:last.id||last.className}});
let r=await clear();ok('last card scrolls clear of the rest timer',r.lastBottom<=r.barTop,JSON.stringify(r));
await p.screenshot({path:SH+'restpad.png'});
await p.evaluate(()=>stopRest());await p.waitForTimeout(200);
ok('extra room removed when the timer stops',await p.evaluate(()=>!document.body.classList.contains('resting')));
// Back to workout bar on another page
await p.evaluate(()=>goTo('progress','lifts'));await p.waitForTimeout(300);
ok('Back to workout bar showing',await p.evaluate(()=>!document.getElementById('wback').hidden));
ok('room left for it too',await p.evaluate(()=>document.body.classList.contains('resting')));
console.log('errors:',JSON.stringify(errs));console.log('FAILS',fails);await b.close();process.exit(fails?1:0)})();
