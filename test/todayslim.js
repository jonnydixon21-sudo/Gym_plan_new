const { chromium } = require('playwright');
const SH=(process.env.SHOTS||'/tmp/gym-shots/');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('dialog',d=>d.accept());
await p.goto('http://localhost:8791/index.html');await p.waitForTimeout(1000);const vx=await p.$('#vid-x');if(vx&&await vx.isVisible())await vx.click();
// five different extras over two days, newest last
await p.evaluate(async()=>{const y=addDays(TODAY,-1);D.food[y]={...(D.food[y]||{}),extras:[{name:"Apple",kcal:80,p:0,c:20,f:0},{name:"Crisps",kcal:150,p:2,c:15,f:9}]};
  D.food[TODAY]={...(D.food[TODAY]||{}),extras:[{name:"Banana",kcal:100,p:1,c:25,f:0},{name:"Protein bar",kcal:200,p:20,c:20,f:7},{name:"Flapjack",kcal:300,p:4,c:40,f:14}]};renderRecent()});
const chips=await p.$$eval('#x-recent [data-xrec]',e=>e.map(x=>x.innerText.split('\n')[0].replace(/\s*\d+ kcal.*/,'').trim()));
ok('only the last 3 recent items',chips.length===3,chips.join('|'));
ok('newest first',/Flapjack/.test(chips[0])&&/Protein bar/.test(chips[1])&&/Banana/.test(chips[2]),chips.join('|'));
await p.click('#tab-today');await p.waitForTimeout(300);
const vis=()=>p.evaluate(()=>getComputedStyle(document.getElementById('day-card')).display!=='none');
ok('no day card on today',!(await vis()));
ok('no day arrows on today',!(await p.isVisible('#d-prev'))&&!(await p.isVisible('#d-next')));
await p.screenshot({path:SH+'todayslim.png'});
// Catch up opens another day: the card shows so you know which day it is
await p.evaluate(()=>{VIEW=addDays(TODAY,-2);renderToday()});await p.waitForTimeout(200);
ok('card shows when looking at another day',await vis());
await p.click('#tab-training');await p.click('#tab-today');await p.waitForTimeout(300);
ok('Today tab goes back to today',await p.evaluate(()=>VIEW===TODAY));ok('and the card hides again',!(await vis()));
console.log('errors',errs,'FAILS',fails);await b.close();process.exit(fails||errs.length?1:0)})();
