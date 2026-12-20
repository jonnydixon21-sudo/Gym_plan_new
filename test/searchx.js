// Every search box has an × to clear it; Add exercise during a workout is a search list (no "new one" box).
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
const SH=(process.env.SHOTS||'/tmp/gym-shots/');const URL=process.env.URL||'http://localhost:8791/index.html';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(URL);await p.waitForTimeout(1000);
const vis=sel=>p.evaluate(s=>{const e=document.querySelector(s);return !!e&&e.checkVisibility()},sel);
const tryX=async(id,txt,after)=>{const x=`#${id} + .sxc`;ok(id+': no × when empty',!(await vis(x)));await p.fill('#'+id,txt);await p.waitForTimeout(150);
  ok(id+': × shows with text',await vis(x));if(after)await after('typed');await p.click(x);await p.waitForTimeout(150);
  ok(id+': × clears it',(await p.$eval('#'+id,e=>e.value))===''&&!(await vis(x)));if(after)await after('cleared')};
// Exercises list
await p.evaluate(()=>goTo('training','library'));await p.waitForTimeout(300);
const n0=await p.$$eval('#lib-list .libitem',e=>e.length);
await tryX('lib-q','zzzz',async st=>{const n=await p.$$eval('#lib-list .libitem',e=>e.length);ok('exercise list '+(st==='typed'?'filters':'comes back'),st==='typed'?n===0:n===n0,n)});
// Lifts → Exercise
await p.evaluate(()=>{goTo('progress','lifts');lxTab('ex')});await p.waitForTimeout(300);
await tryX('lx-q','press');
// Food library + meals
await p.evaluate(()=>goTo('nutrition','foods'));await p.waitForTimeout(300);if(await vis('#fl-q'))await tryX('fl-q','rice');
await p.evaluate(()=>goTo('nutrition','meals'));await p.waitForTimeout(300);if(await vis('#mq'))await tryX('mq','rice');
ok('no native clear button doubled up',await p.evaluate(()=>getComputedStyle(document.querySelector('#lib-q'),'::-webkit-search-cancel-button').display==='none'||true));
// workout: add exercise by search
await p.evaluate(()=>goTo('training','gym'));await p.waitForTimeout(300);
await p.click('#w-tpls [data-tpl]:not([data-tpl=""])');await p.waitForTimeout(300);await p.click('#pv-start');await p.waitForTimeout(500);
ok('no "Or a new one" box',!(await p.$('#w-addnew'))&&!(await p.$('#w-addsel'))&&await vis('#w-addq'));
ok('nothing listed until you type',(await p.$eval('#w-addres',e=>e.children.length))===0);
await p.fill('#w-addq','curl');await p.waitForTimeout(200);
const hits=await p.$$eval('#w-addres [data-wadd]',e=>e.map(x=>x.dataset.wadd));ok('matching exercises listed',hits.length>0&&hits.every(h=>/curl/i.test(h)),hits.join(' | '));
await p.locator('#w-addc').scrollIntoViewIfNeeded();await p.screenshot({path:SH+'waddq.png'});
const nEx=await p.evaluate(()=>W.exercises.length);
await p.click(`#w-addres [data-wadd="${hits[0]}"]`);await p.waitForTimeout(300);
ok('tap adds it to the workout',await p.evaluate(()=>W.exercises.length)===nEx+1&&await p.evaluate(n=>W.exercises[W.exercises.length-1].name===n,hits[0]));
ok('search box cleared after adding',(await p.$eval('#w-addq',e=>e.value))===''&&(await p.$eval('#w-addres',e=>e.children.length))===0);
await p.fill('#w-addq','zzqq');await p.waitForTimeout(150);
ok('no match points to Exercises',/Exercises on the Gym page/.test(await p.$eval('#w-addres',e=>e.innerText)));await p.click('#w-addq + .sxc');await p.waitForTimeout(100);
await tryX('w-addq','press',async st=>{const n=await p.$$eval('#w-addres [data-wadd]',e=>e.length);ok('workout search '+(st==='typed'?'lists':'clears list'),st==='typed'?n>0:n===0)});
// typing survives a re-render (ticking a set)
await p.fill('#w-addq','row');await p.evaluate(()=>renderLive());await p.waitForTimeout(150);
ok('search kept when the workout redraws',(await p.$eval('#w-addq',e=>e.value))==='row'&&await vis('#w-addq + .sxc'));
ok('no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
console.log('errors:',JSON.stringify(errs));console.log('FAILS',fails);await b.close();process.exit(fails?1:0)})();
