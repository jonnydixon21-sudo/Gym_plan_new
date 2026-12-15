// Side/rear delts split into Side delts and Rear delts: saved exercises, built-ins, guesses and targets all move across; history recounts.
const { chromium } = require('playwright');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' -> '+x:''))};
const SH=(process.env.SHOTS||'/tmp/gym-shots/');const URL=process.env.URL||'http://localhost:8791/index.html';
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(URL);await p.waitForTimeout(1000);
// saved data in the old shape (as on Jonny's phone)
await p.evaluate(async()=>{await db.doc("prefs/exdb").set({map:{
  "primal side raise":{name:"Primal side raise",p:"Side/rear delts",s:["Upper back"],eq:"Machine",cat:"Isolation"},
  "reverse cable fly":{name:"Reverse cable fly",p:"Side/rear delts",s:["Upper back"],eq:"Cable",cat:"Isolation"},
  "face pulls":{name:"Face pulls",p:"Side/rear delts",s:["Upper back"],eq:"Cable",cat:"Isolation"},
  "birtley row high":{name:"Birtley row high",p:"Upper back",s:["Lats","Side/rear delts"],eq:"Machine",cat:"Horizontal pull",w:{"Side/rear delts":0.5}},
  "seated machine shoulder press":{name:"Seated machine shoulder press",p:"Front delts",s:["Side/rear delts","Triceps"],eq:"Machine",cat:"Press",w:{"Side/rear delts":0.25}}}});
  await db.doc("prefs/mtargets").set({map:{"Side/rear delts":{min:14,max:20,pri:true},"Chest":{min:6,max:10,pri:false}}});
  await db.doc("workouts/t-d1").set({date:addDays(TODAY,-1),title:"Back",exercises:[{name:"Primal side raise",sets:[{kg:20,reps:10},{kg:20,reps:10},{kg:20,reps:9}]},{name:"Reverse cable fly",sets:[{kg:10,reps:12},{kg:10,reps:12}]},{name:"Birtley row high",sets:[{kg:60,reps:8},{kg:60,reps:8}]},{name:"Seated machine shoulder press",sets:[{kg:50,reps:8}]}],source:"app"})});
await p.reload();await p.waitForTimeout(1200);
const I=n=>p.evaluate(n=>{const i=exInfo(n);return i.p+' ['+(i.s||[]).join(', ')+']'+(i.w?' '+JSON.stringify(i.w):'')},n);
ok('muscle list has Side delts and Rear delts, no Side/rear',await p.evaluate(()=>MGROUPS.includes('Side delts')&&MGROUPS.includes('Rear delts')&&!MGROUPS.includes('Side/rear delts')));
ok('side raise -> Side delts',(await I('Primal side raise')).startsWith('Side delts'),await I('Primal side raise'));
ok('reverse fly -> Rear delts',(await I('Reverse cable fly')).startsWith('Rear delts'),await I('Reverse cable fly'));
ok('face pulls -> Rear delts',(await I('Face pulls')).startsWith('Rear delts'));
ok('flared row also works Rear delts, weighting kept',(await I('Birtley row high'))==='Upper back [Lats, Rear delts] {"Rear delts":0.5}',await I('Birtley row high'));
ok('shoulder press also works Side delts',(await I('Seated machine shoulder press'))==='Front delts [Side delts, Triceps] {"Side delts":0.25}',await I('Seated machine shoulder press'));
ok('built-ins and guesses: lateral raise -> Side, reverse pec deck -> Rear, pulldown -> Rear, new face pull guess -> Rear',
  await p.evaluate(()=>exInfo('Cable lateral raise').p==='Side delts'&&exInfo('Reverse pec deck').p==='Rear delts'&&exInfo('Neutral-grip lat pulldown').s.includes('Rear delts')&&exInfo('Zz cable face pull').p==='Rear delts'&&exInfo('Zz dumbbell lateral raise').p==='Side delts'&&exInfo('Zz rear delt fly').p==='Rear delts'));
ok('saved exercises rewritten in storage',await p.evaluate(()=>!JSON.stringify(D.exdb).includes('Side/rear')));
ok('your target moves to Side delts, Rear delts gets its own',await p.evaluate(()=>{const s=mRange('Side delts'),r=mRange('Rear delts');return s.min===14&&s.max===20&&s.pri&&r.min===6&&r.max===10&&!JSON.stringify(D.mtargets).includes('Side/rear')}));
const v=await p.evaluate(()=>{const g=volumeIn(addDays(TODAY,-6),TODAY).g;return {sd:g['Side delts']&&g['Side delts'].d,si:g['Side delts']&&g['Side delts'].ie,rd:g['Rear delts']&&g['Rear delts'].d,ri:g['Rear delts']&&g['Rear delts'].ie}});
ok('history recounted: side 3 direct + press ¼, rear 2 direct + row ½',v.sd===3&&v.si===0.25&&v.rd===2&&v.ri===1,JSON.stringify(v));
await p.evaluate(()=>{goTo('progress','recent')});await p.waitForTimeout(300);
const rows=await p.$$eval('#wk-body .wkm',e=>e.map(x=>x.innerText.replace(/\s+/g,' ')));
ok('Last 7 days shows both',rows.some(r=>/^Side delts 3/.test(r))&&rows.some(r=>/^Rear delts 2/.test(r)),JSON.stringify(rows));
await p.screenshot({path:SH+'delts.png',fullPage:true});
await p.evaluate(()=>goTo('progress','lifts'));await p.waitForTimeout(300);
ok('volume card lists both',await p.evaluate(()=>{const t=document.getElementById('vol-card').textContent;return t.includes('Side delts')&&t.includes('Rear delts')&&!t.includes('Side/rear')}));
console.log('errors:',JSON.stringify(errs));console.log('FAILS',fails);await b.close();process.exit(fails?1:0)})();
