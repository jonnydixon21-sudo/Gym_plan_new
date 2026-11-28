// Rep range per exercise: set it in Exercises (new or edit); a change updates every workout; used when adding/swapping.
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
const SH=(process.env.SHOTS||'/tmp/gym-shots/');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8791/index.html');await p.waitForTimeout(1000);
const ex0=await p.evaluate(()=>{const t=tplOf(TEMPLATES[0].title);return {name:t.ex[0].name,g:t.ex[0].groups,in:repsInSplit(t.ex[0].name).length}});
await p.evaluate(()=>goTo('training','library'));await p.waitForTimeout(200);
await p.fill('#lib-q',ex0.name.split(' ').slice(-1)[0]);await p.waitForTimeout(150);await p.click(`[data-libedit="${ex0.name.toLowerCase()}"]`);await p.waitForTimeout(200);
ok('editor shows the current rep range',(await p.$eval('#lib-reps',e=>e.value))===ex0.g[0][1],await p.$eval('#lib-reps',e=>e.value));
ok('says which workouts use it',/In your workouts now:/.test(await p.$eval('.libitem.edit',e=>e.innerText)));
await p.locator('.libitem.edit').scrollIntoViewIfNeeded();await p.screenshot({path:SH+'reprange.png'});
await p.fill('#lib-reps','abc');await p.click('#lib-save');await p.waitForTimeout(150);ok('bad range refused',/should look like/.test(await p.$eval('#lib-msg',e=>e.textContent)));
await p.click('[data-libs="Biceps"]');await p.waitForTimeout(100);ok('typed range kept when the editor redraws',(await p.$eval('#lib-reps',e=>e.value))==='abc');
await p.fill('#lib-reps','6-8');await p.click('#lib-save');await p.waitForTimeout(500);
const after=await p.evaluate(n=>repsInSplit(n),ex0.name);
ok('every workout updated, sets kept',after.length===ex0.in&&after.every(x=>x.g.every(g=>g[1]==='6-8'))&&after[0].g.reduce((a,g)=>a+g[0],0)===ex0.g.reduce((a,g)=>a+g[0],0),JSON.stringify(after));
ok('saved on the exercise',await p.evaluate(n=>exDefault(n).reps==='6-8',ex0.name));
// new exercise
await p.fill('#lib-q','');await p.click('#lib-new');await p.waitForTimeout(150);await p.fill('#lib-name','Pendulum squat');
await p.selectOption('#lib-p','Quads');await p.fill('#lib-reps','6-8');await p.selectOption('#lib-sets','3');await p.click('#lib-save');await p.waitForTimeout(400);
ok('new exercise keeps its range',await p.evaluate(()=>{const d=exDefault('Pendulum squat');return d&&d.reps==='6-8'&&d.sets===3}));
// add in a live workout
await p.evaluate(()=>goTo('training','gym'));await p.click('.tw button[data-tpl]');await p.click('#pv-start');await p.waitForTimeout(300);
await p.fill('#w-addnew','Pendulum squat');await p.keyboard.press('Escape');await p.click('#w-add');await p.waitForTimeout(300);
ok('added with 3 × 6-8',await p.evaluate(()=>{const e=W.exercises[W.exercises.length-1];return e.name==='Pendulum squat'&&JSON.stringify(e.groups)==='[[3,"6-8"]]'&&e.sets.every(s=>s.target==='6-8')}));
// swap in
const i1=await p.evaluate(()=>W.exercises.findIndex((e,i)=>i>0&&e.groups[0][1]!=='6-8'));
await p.click(`[data-swapex="${i1}"]`);await p.waitForTimeout(200);await p.fill('#sw-any','Pendulum squat');await p.keyboard.press('Escape');await p.click(`[data-pickany="${i1}"]`);await p.waitForTimeout(300);
ok('swapped in with its range',await p.evaluate(i=>{const e=W.exercises[i];return e.name==='Pendulum squat'&&e.groups.every(g=>g[1]==='6-8')&&e.sets.every(s=>s.done||s.target==='6-8')},i1));
await p.evaluate(()=>endSession());
// split editor new row
await p.evaluate(()=>{document.getElementById('split-card').open=true});await p.click('.spcog');await p.waitForTimeout(300);
await p.click('#ed-add');await p.waitForTimeout(150);const n=await p.$$eval('.ed-n',e=>e.length);
await p.fill(`.ed-n[data-i="${n-1}"]`,'Pendulum squat');await p.waitForTimeout(200);
ok('editor row picks up 3x6-8',(await p.$eval(`.ed-s[data-i="${n-1}"]`,e=>e.value))==='3x6-8',await p.$eval(`.ed-s[data-i="${n-1}"]`,e=>e.value));
console.log('errors:',JSON.stringify(errs.slice(0,5)));console.log('FAILS',fails);await b.close()})();
