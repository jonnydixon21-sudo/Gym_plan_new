// Progress → Last 7 days: every set from the past week, coloured against the rep range, with planned sets and "beat last time".
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
const SH=(process.env.SHOTS||'/tmp/gym-shots/');const URL=process.env.URL||'http://localhost:8791/index.html';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(URL);await p.waitForTimeout(1000);
const vis=sel=>p.evaluate(s=>{const e=document.querySelector(s);return !!e&&e.checkVisibility()},sel);
// seed: a session 2 days ago (3 sets: top / in / below range) and the same exercise 9 days ago, lighter
const info=await p.evaluate(async()=>{const t=TEMPLATES.map(x=>tplOf(x.title)).find(t=>t&&t.ex.some(e=>e.groups&&targets(e.groups).length>=3&&/-/.test(targets(e.groups)[0])));
  const e=t.ex.find(e=>targets(e.groups).length>=3&&/-/.test(targets(e.groups)[0])),tg=targets(e.groups),{lo,hi}=rr(tg[0]);
  const d1=addDays(TODAY,-2),d0=addDays(TODAY,-9);
  const w1={date:d1,title:t.title,exercises:[{name:e.name,sets:[{kg:60,reps:hi,rir:1},{kg:60,reps:lo,rir:0.5},{kg:60,reps:Math.max(1,lo-2),rir:0,fail:true}]}],source:"app",minutes:50};
  const w0={date:d0,title:t.title,exercises:[{name:e.name,sets:[{kg:50,reps:lo}]}],source:"app"};
  await db.doc("workouts/t-wk7-1").set(w1);await db.doc("workouts/t-wk7-0").set(w0);
  return {title:t.title,name:e.name,range:tg[0],n:tg.length,lo,hi,d1}});
await p.reload();await p.waitForTimeout(1000);
await p.click('#tab-progress');await p.waitForTimeout(200);
ok('Last 7 days tile on Progress',await vis('#hub-progress [data-sub="progress:recent"]'));
await p.click('[data-sub="progress:recent"]');await p.waitForTimeout(300);
ok('page opens',await vis('#view-recent')&&await vis('#wk-body .wkcard'));
const txt=await p.$eval('#wk-body',e=>e.innerText);
ok('session listed',txt.toLowerCase().includes(info.title.toLowerCase())&&txt.includes(info.name));
ok('old session (9 days ago) not listed as its own card',await p.$$eval('#wk-body .wkcard h2',(hs,t)=>hs.filter(h=>h.textContent===t).length,info.title)===1);
ok('range shown',txt.includes('Range '+info.range));
ok('sets coloured top / in / below',await p.$$eval('#wk-body .wkex .wkset',e=>e.map(x=>x.className.split(' ')[1]).join()) ==='top,in,lo',await p.$$eval('#wk-body .wkex .wkset',e=>e.map(x=>x.className).join('|')));
ok('RIR and ½ RIR shown',/RIR 1/.test(txt)&&/RIR ½/.test(txt));
ok('planned sets shown',txt.includes(`3 / ${info.n} sets`));
ok('below-range flag',/1 set below/.test(txt));
ok('beat last time',/Beat last time/.test(txt));
ok('week summary',/Sessions/.test(txt)&&/Sets/.test(txt)&&/67%/.test(txt),txt.slice(0,300));
await p.screenshot({path:SH+'wk7.png',fullPage:true});
ok('no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
// back to Progress home
await p.click('#hub-progress-head [data-hubback], [data-hubhead="progress"] [data-hubback]').catch(()=>{});await p.waitForTimeout(300);
ok('back goes to Progress home',await vis('#hub-progress'));
// Training home link
await p.click('#tab-training');await p.waitForTimeout(200);
ok('Training home has See your sets',await vis('#tr-wk'));
await p.click('#tr-wk');await p.waitForTimeout(300);
ok('link opens Last 7 days',await vis('#view-recent'));
console.log('errors:',JSON.stringify(errs));console.log('FAILS',fails);await b.close();process.exit(fails?1:0)})();
