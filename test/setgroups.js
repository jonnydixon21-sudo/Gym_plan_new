// Settings are grouped: You, Look and feel, Workouts, Food and your day, Your data, App. Trial-only bits stay hidden in the main copy.
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
const SH=(process.env.SHOTS||'/tmp/gym-shots/');
(async()=>{const b=await chromium.launch();const errs=[];
const order=p=>p.evaluate(()=>{const out=[];let g=null;[...document.querySelectorAll('#view-settings>h2.setgrp,#view-settings>.card,#view-settings>.trialonly>.card')].forEach(e=>{if(e.matches('h2.setgrp')){g={g:e.textContent,c:[]};out.push(g)}else if(e.offsetParent!==null){const h=e.querySelector('summary h2,h2');g.c.push(h?h.textContent:'?')}});return out.map(x=>x.g+': '+x.c.join(', ')).join(' | ')});
for(const [u,n] of [['http://localhost:8791/index.html','main'],['http://localhost:8795/index.html','trial']]){
  const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.goto(u);await p.waitForTimeout(1200);if(await p.$('#setup')){await p.fill('#su-name','A');await p.click('#su-next');for(let i=0;i<6;i++){await p.click('#su-skip');await p.waitForTimeout(100)}await p.waitForTimeout(2500)}
  const vx=await p.$('#vid-x');if(vx&&await vx.isVisible())await vx.click();
  await p.evaluate(()=>goTo('settings'));await p.waitForTimeout(500);const o=await order(p);
  const want=n==='main'?'You: Profile | Look and feel: Display | Workouts: During a workout, Rest alerts on your phone and watch, Gyms | Food and your day: Night-shift helpers, Calendar alerts | Your data: Backup, Import from Setgraph, Start again | App: About this copy'
    :'You: Profile | Look and feel: Display | Workouts: During a workout, Rest alerts on your phone and watch, Gyms | Food and your day: Calories burned, Night-shift helpers, Calendar alerts | Your data: Backup, Import from Setgraph, Start again | App: About this copy';
  ok(n+': grouped in order',o===want,o);
  ok(n+': every card folds',await p.evaluate(()=>[...document.querySelectorAll('#view-settings .card')].filter(c=>c.offsetParent!==null).every(c=>c.tagName==='DETAILS')));
  await p.evaluate(()=>document.querySelectorAll('#view-settings details').forEach(d=>d.open=true));await p.waitForTimeout(200);
  ok(n+': rest time and keep-awake are under Workouts',await p.evaluate(()=>{const c=document.getElementById('rest-def').closest('.card');return /During a workout/.test(c.querySelector('summary').textContent)&&c.contains(document.getElementById('ka-on'))}));
  ok(n+': simple workout screen only in the trial',(await p.isVisible('#simplew-on'))===(n==='trial'));
  ok(n+': delete everything is in its own card',await p.evaluate(()=>/Start again/.test(document.getElementById('wipe-btn').closest('.card').querySelector('summary').textContent)&&!document.getElementById('wipe-btn').closest('.card').contains(document.getElementById('bk-export'))));
  await p.evaluate(()=>document.querySelectorAll('#view-settings details').forEach(d=>d.open=false));await p.screenshot({path:SH+'setgroups-'+n+'.png',fullPage:true});await p.close()}
console.log('errors:',JSON.stringify(errs));console.log('FAILS',fails);await b.close();process.exit(fails||errs.length?1:0)})();
