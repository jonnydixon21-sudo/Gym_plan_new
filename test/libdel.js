// Delete exercises from Training → Exercises: hidden from lists and pickers, taken out of the split, history kept, restorable.
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
const SH=(process.env.SHOTS||'/tmp/gym-shots/');const URL=process.env.URL||'http://localhost:8791/index.html';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(URL);await p.waitForTimeout(1000);
// an exercise that's in the split, with a past session
const ex=await p.evaluate(async()=>{const t=tplOf(TEMPLATES[0].title),e=t.ex[0];
  await db.doc("workouts/t-libdel").set({date:addDays(TODAY,-3),title:t.title,exercises:[{name:e.name,sets:[{kg:40,reps:10}]}],source:"app"});
  return {name:e.name,k:norm(e.name),p:exInfo(e.name).p,in:repsInSplit(e.name).map(x=>x.w)}});
await p.reload();await p.waitForTimeout(1000);
const vol0=await p.evaluate(m=>volumeIn(addDays(TODAY,-6),TODAY).g[m].d,ex.p);
await p.evaluate(()=>goTo('training','library'));await p.waitForTimeout(200);
await p.fill('#lib-q',ex.name);await p.waitForTimeout(150);await p.click(`[data-libedit="${ex.k}"]`);await p.waitForTimeout(200);
ok('Delete button on a built-in exercise',await p.$('#lib-del')!==null);
await p.click('#lib-del');await p.waitForTimeout(150);
const msg=await p.$eval('#lib-msg',e=>e.textContent);
ok('first tap asks again and says which workouts',/Tap again/.test(await p.$eval('#lib-del',e=>e.textContent))&&msg.includes(ex.in[0])&&/past sets stay/.test(msg),msg);
await p.locator('.libitem.edit').scrollIntoViewIfNeeded();await p.screenshot({path:SH+'libdel.png'});
ok('not deleted yet',await p.evaluate(k=>libNames().some(x=>x.k===k),ex.k));
await p.click('#lib-del');await p.waitForTimeout(400);
ok('gone from the exercise list',await p.evaluate(k=>!libNames().some(x=>x.k===k),ex.k));
ok('taken out of the split',await p.evaluate(n=>repsInSplit(n).length===0,ex.name));
ok('past session kept',await p.evaluate(n=>D.workouts.some(w=>w.exercises.some(e=>e.name===n)),ex.name));
ok('still counted in volume',await p.evaluate(m=>volumeIn(addDays(TODAY,-6),TODAY).g[m].d,ex.p)===vol0);
await p.fill('#lib-q','');await p.waitForTimeout(150);
ok('listed under Deleted exercises',await p.$eval('#lib-list',(e,n)=>{const d=e.querySelector('details.libdel');return !!d&&d.textContent.includes(n)},ex.name));
// survives reload
await p.reload();await p.waitForTimeout(1000);
ok('still deleted after reload',await p.evaluate(k=>!libNames().some(x=>x.k===k)&&!!D.exdb[k].deleted,ex.k));
// restore
await p.evaluate(()=>goTo('training','library'));await p.waitForTimeout(200);
await p.click('details.libdel summary');await p.click(`[data-librestore="${ex.k}"]`);await p.waitForTimeout(400);
ok('restored to the list',await p.evaluate(k=>libNames().some(x=>x.k===k)&&!(D.exdb||{})[k],ex.k));
ok('Deleted section gone',await p.$('details.libdel')===null);
// a custom exercise not in the split
await p.click('#lib-new');await p.waitForTimeout(150);await p.fill('#lib-name','Zz test raise');await p.selectOption('#lib-p','Side/rear delts');await p.click('#lib-save');await p.waitForTimeout(300);
await p.fill('#lib-q','zz test');await p.waitForTimeout(150);await p.click('[data-libedit="zz test raise"]');await p.waitForTimeout(150);
await p.click('#lib-del');ok('no workouts listed when not in the split',!/It's in/.test(await p.$eval('#lib-msg',e=>e.textContent)));
await p.click('#lib-del');await p.waitForTimeout(300);
ok('custom exercise deleted',await p.evaluate(()=>!libNames().some(x=>x.k==='zz test raise')));
ok('no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
console.log('errors:',JSON.stringify(errs));console.log('FAILS',fails);await b.close();process.exit(fails?1:0)})();
