// Circuits: build a HIIT/circuit (time or reps per exercise, rest after, N rounds, rest between rounds), see one round on a timeline, run it.
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
const SH=(process.env.SHOTS||'/tmp/gym-shots/');
(async()=>{const b=await chromium.launch();const errs=[];
const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});const p=await ctx.newPage();
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('dialog',d=>d.accept());
await p.goto('http://localhost:8791/index.html');await p.waitForTimeout(1200);const vx=await p.$('#vid-x');if(vx&&await vx.isVisible())await vx.click();
await p.evaluate(()=>show('training','home'));await p.waitForTimeout(300);
ok('Circuits tile on Training',await p.isVisible('[data-sub="training:circuits"]'));
await p.click('[data-sub="training:circuits"]');await p.waitForTimeout(300);
await p.click('#c-new');await p.click('#c-save');await p.waitForTimeout(100);ok('needs a name',/name/.test(await p.$eval('#c-err',e=>e.textContent)));
await p.fill('#c-name','Tuesday HIIT');await p.click('#c-save');await p.waitForTimeout(100);ok('needs an exercise',/exercise/.test(await p.$eval('#c-err',e=>e.textContent)));
await p.fill('#c-q','Burpees');await p.waitForTimeout(80);await p.keyboard.press('Enter');await p.waitForTimeout(120);
ok('typed name can be added',await p.evaluate(()=>CED.ex.length===1&&CED.ex[0].n==='Burpees'));
await p.fill('#c-q','xx');await p.waitForTimeout(50);await p.fill('#c-q','Kettlebell swing');await p.waitForTimeout(80);await p.click('#c-sug [data-cadd]');await p.waitForTimeout(100);
await p.fill('#c-q','Mountain climbers');await p.waitForTimeout(80);await p.click('#c-sug [data-cadd]');await p.waitForTimeout(100);
await p.click('[data-cmode="1:reps"]');await p.fill('[data-cf="1:reps"]','15');await p.click('[data-crnd="1"]');await p.click('[data-crnd="1"]');await p.waitForTimeout(100);
ok('timeline shows one round: work, rest, work, rest, work, round rest',await p.$$eval('#c-tl .cseg i',e=>e.map(x=>x.className).join(','))==='w,r,w,r,w,rr',await p.$$eval('#c-tl .cseg i',e=>e.map(x=>x.className).join(',')));
ok('round and total time',/about 2:45 a round/.test(await p.$eval('#c-tl',e=>e.textContent))&&/5 rounds, about 18 min/.test(await p.$eval('#c-tl',e=>e.textContent)),await p.$eval('#c-tl',e=>e.textContent));
await p.fill('[data-cf="0:work"]','40');await p.fill('[data-cf="2:rest"]','30');await p.waitForTimeout(80);
ok('editing times keeps typing focus',await p.evaluate(()=>document.activeElement&&document.activeElement.dataset.cf==='2:rest'));
await p.click('[data-cmv="2:-1"]');await p.waitForTimeout(80);ok('reorder',await p.evaluate(()=>CED.ex.map(x=>x.n).join()==='Burpees,Mountain climbers,Kettlebell swing'));
await p.click('[data-cmv="1:1"]');await p.waitForTimeout(80);
await p.fill('[data-cf="0:work"]','2');await p.click('#c-save');await p.waitForTimeout(100);ok('work time checked',/5–600/.test(await p.$eval('#c-err',e=>e.textContent)));
await p.fill('[data-cf="0:work"]','40');await p.click('#c-save');await p.waitForTimeout(500);
ok('saved and listed',/Tuesday HIIT/.test(await p.$eval('#circ-body',e=>e.innerText))&&/3 exercises · 5 rounds · about 18 min/.test(await p.$eval('#circ-body',e=>e.innerText)),await p.$eval('#circ-body',e=>e.innerText.slice(0,120)));
await p.screenshot({path:SH+'circuits-list.png'});
const st=await p.evaluate(()=>cSteps(cList()[0],true).map(s=>s.k+(s.i!=null?s.i:'')).join(' '));
ok('order: ready, then each round ending in a round rest, no rest at the very end',st.startsWith('ready work0 rest0 work1 rest1 work2 rr2 work0')&&st.endsWith('work1 rest1 work2'),st);
// run it
await p.click('[data-cstart]');await p.waitForTimeout(200);
ok('starts with get ready',/Get ready/i.test(await p.$eval('.crun',e=>e.innerText)));
await p.evaluate(()=>{CR.end=Date.now()-1});await p.waitForTimeout(500);
ok('then the first exercise counts down',/Burpees/i.test(await p.$eval('.crun .crname',e=>e.textContent))&&/^0:(39|40|38)$/.test(await p.$eval('#cr-time',e=>e.textContent)),await p.$eval('#cr-time',e=>e.textContent));
ok('round and next shown',/Round 1 of 5/.test(await p.$eval('.crun',e=>e.innerText))&&/Next: Kettlebell swing · 15 reps/.test(await p.$eval('.crun',e=>e.innerText)));
await p.click('#cr-pause');const t1=await p.$eval('#cr-time',e=>e.textContent);await p.waitForTimeout(1300);ok('pause holds the time',await p.$eval('#cr-time',e=>e.textContent)===t1);
await p.click('#cr-pause');await p.waitForTimeout(1300);ok('resume carries on',await p.$eval('#cr-time',e=>e.textContent)!==t1);
await p.locator('.crun').screenshot({path:SH+'circuits-run.png'});
await p.click('#cr-skip');await p.waitForTimeout(150);ok('skip goes to rest',await p.$eval('.crun .crname',e=>e.textContent)==='Rest');
await p.evaluate(()=>{CR.end=Date.now()-1});await p.waitForTimeout(500);
ok('rep exercise shows reps and a Done button',await p.$eval('.crun .crbig',e=>e.textContent)==='15'&&/Done, start rest/.test(await p.$eval('#cr-done',e=>e.textContent)));
await p.waitForTimeout(1200);ok('rep exercise waits for you',await p.$eval('.crun .crname',e=>e.textContent)==='Kettlebell swing');
await p.click('#cr-done');await p.waitForTimeout(150);ok('done starts the rest',await p.$eval('.crun .crname',e=>e.textContent)==='Rest');
await p.click('#cr-skip');await p.click('#cr-skip');await p.waitForTimeout(150);
ok('after the last exercise of a round: round rest',await p.$eval('.crun .crname',e=>e.textContent)==='Round rest'&&/Round 2 of 5/.test(await p.$eval('.crun',e=>e.innerText)));
ok('session bar marks progress',await p.$$eval('.crun .cseg i.past',e=>e.length)===5&&await p.$$eval('.crun .cseg i.now',e=>e.length)===1);
// survives a reload
await p.reload();await p.waitForTimeout(1200);await p.evaluate(()=>show('training','circuits'));await p.waitForTimeout(300);
ok('still running after reopening the app',!!(await p.$('.crun'))&&await p.$eval('.crun .crname',e=>e.textContent)==='Round rest');
await p.click('#cr-end');ok('end asks to confirm',/Tap again/.test(await p.$eval('#cr-end',e=>e.textContent)));await p.click('#cr-end');await p.waitForTimeout(600);
ok('done card',/Circuit done/.test(await p.$eval('#circ-body',e=>e.textContent))&&/1 of 5 rounds/.test(await p.$eval('#circ-body',e=>e.textContent)),await p.$eval('#circ-body',e=>e.textContent.slice(0,160)));
ok('logged in past circuits',await p.evaluate(()=>D.clog.length===1&&D.clog[0].name==='Tuesday HIIT'&&D.clog[0].done===1&&D.clog[0].rounds===5));
ok('not running any more',await p.evaluate(()=>CR===null&&!L.cr));
// edit and delete
await p.click('#c-donex');await p.click('[data-cedit]');await p.waitForTimeout(100);await p.click('#c-del');await p.click('#c-del');await p.waitForTimeout(400);
ok('delete',await p.evaluate(()=>cList().length===0));
// can be switched off on Training
await p.evaluate(()=>show('training','home'));await p.waitForTimeout(200);await p.click('#tr-add');await p.uncheck('input[data-tr="circuits"]');await p.waitForTimeout(200);
ok('can be turned off in Choose sections',!(await p.isVisible('[data-sub="training:circuits"]')));await p.check('input[data-tr="circuits"]');
// trial copy has it too
const q=await ctx.newPage();q.on('pageerror',e=>errs.push(e.message));await q.goto('http://localhost:8795/index.html');await q.waitForTimeout(1200);
if(await q.$('#setup')){await q.fill('#su-name','A');await q.click('#su-next');for(let i=0;i<6;i++){await q.click('#su-skip');await q.waitForTimeout(100)}await q.waitForTimeout(2500)}
await q.evaluate(()=>show('training','circuits'));await q.waitForTimeout(300);ok('trial starts with no circuits',/Build a HIIT session/.test(await q.$eval('#circ-body',e=>e.innerText)));
console.log('errors:',JSON.stringify(errs));console.log('FAILS',fails);await b.close();process.exit(fails||errs.length?1:0)})();
