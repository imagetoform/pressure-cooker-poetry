// Browser review for the Fable first-visit prototype. Needs the preview server running:
//   python3 site/tools/build.py && python3 prototype/fable-first-visit/serve.py
//   node prototype/fable-first-visit/check.cjs            (writes screenshots/ next to this file)
// Checks: questionnaire first, keyboard path, transition, seeded reproducibility of both fixtures,
// five doors + eye, DoubleSpeak save -> visible return state, reset, bad saved data, reduced motion,
// contrast of every ink, no horizontal overflow at 320/390/1440, no page errors or missing files.
const {chromium}=require('playwright');
const path=require('path');
const BASE=(process.env.FABLE_BASE||'http://127.0.0.1:8766')+'/prototype/fable-first-visit/';
const OUT=path.join(__dirname,'screenshots');
const fails=[],notes=[];const check=(ok,msg)=>{(ok?notes:fails).push((ok?'ok   ':'FAIL ')+msg)};
const DOORS=['Brain Candies','My Two Cents','Contact','Mission Statement','Learning Curve'];
const sig=p=>p.evaluate(()=>({grammar:document.querySelector('.ed').dataset.grammar,title:document.querySelector('.ed-title,.b-title').textContent,
 art:[...document.querySelectorAll('.ed img.stage-art')].map(i=>i.dataset.id),eye:document.querySelector('.secret-eye').getAttribute('style'),
 gutter:getComputedStyle(document.querySelector('.ed')).getPropertyValue('--gutter')}));
async function common(p,label,w){
 const doors=await p.locator('.ed-doors a, .b-band a').allTextContents();
 check(DOORS.every(d=>doors.includes(d)),label+': all five doors in the masthead/band');
 check(await p.locator('.secret-eye[href="/the-eye/"]').count()===1,label+': hidden eye links to /the-eye/');
 const over=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
 check(over<=1,label+': no horizontal overflow at '+w+'px ('+over+'px)');
}
(async()=>{
 const b=await chromium.launch();
 for(const [w,h,tag] of [[1440,900,'desktop'],[390,844,'phone'],[320,640,'320']]){
  const shots=tag!=='320';
  const c=await b.newContext({viewport:{width:w,height:h}});const p=await c.newPage();
  const errors=[],missing=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)missing.push(r.status()+' '+r.url())});
  const snap=async(n,full)=>{await p.waitForFunction(()=>[...document.images].every(i=>i.complete),null,{timeout:5000}).catch(()=>{});if(shots)await p.screenshot({path:path.join(OUT,tag+'-'+n+'.jpg'),fullPage:!!full,type:'jpeg',quality:82})};
  // 1. fresh visit: questionnaire first
  await p.goto(BASE);await p.evaluate(()=>localStorage.clear());await p.goto(BASE);
  await p.waitForSelector('.qa');
  check(await p.locator('.ed').count()===0 && await p.locator('.slip').count()===3,tag+': fresh visit opens on the questionnaire');
  await snap('01-questionnaire');
  // 2. keyboard only: Tab to the first slip, Enter; then number keys
  await p.keyboard.press('Tab');await p.keyboard.press('Tab');
  const focused=await p.evaluate(()=>document.activeElement&&document.activeElement.className);
  check(/slip/.test(focused||''),tag+': Tab reaches the answer slips ('+focused+')');
  await p.keyboard.press('Enter');await p.waitForTimeout(120);
  check((await p.locator('.qa-count b').textContent())==='02',tag+': Enter on a slip answers it');
  await p.keyboard.press('1');await p.keyboard.press('1');await p.waitForTimeout(60);
  await p.keyboard.press('1');
  check(await p.locator('.press').count()===1,tag+': transition follows the final answer');
  await p.waitForTimeout(700);await snap('02-transition');
  await p.waitForSelector('.ed',{timeout:5000});await p.waitForTimeout(2200);
  check(await p.locator('.ed').getAttribute('data-grammar')==='monument',tag+': keyboard answers 1-1-1-1 build the airy monument');
  await common(p,tag+' keyboard edition',w);
  // 3. both fixtures, replayed twice and restored from the address: identical
  for(const fx of ['airy','dense']){
   await p.goto(BASE+'?fixture='+fx);await p.waitForSelector('.ed',{timeout:5000});await p.waitForTimeout(2300);
   const a=await sig(p);await snap('03-reveal-'+fx);if(tag==='desktop')await snap('03-reveal-'+fx+'-full',true);
   await common(p,tag+' fixture '+fx,w);
   check(a.grammar===(fx==='airy'?'monument':'field'),tag+': fixture '+fx+' grammar '+a.grammar);
   await p.reload();await p.waitForSelector('.ed');const r=await sig(p);
   check(JSON.stringify(a)===JSON.stringify(r),tag+': '+fx+' reload of the saved address reproduces the reveal');
   await p.goto(BASE+'?fixture='+fx);await p.waitForSelector('.ed',{timeout:5000});const again=await sig(p);
   check(JSON.stringify(a)===JSON.stringify(again),tag+': '+fx+' replay reproduces the reveal');
   notes.push('     '+tag+' '+fx+' signature '+JSON.stringify(a));
  }
  // 4. DoubleSpeak: write, run, explicitly save; the margin changes; it survives reload; reset clears it
  check(await p.locator('.ed-margin.is-empty').count()===1,tag+': margin is blank before saving');
  await p.fill('#ds-input','they fired people');await p.click('#ds-form button[type=submit]');
  await p.waitForSelector('#ds-save');await p.waitForTimeout(800);
  if(shots)await p.locator('#doublespeak').screenshot({path:path.join(OUT,tag+'-04-doublespeak.jpg'),type:'jpeg',quality:82});
  check(await p.evaluate(k=>localStorage.getItem(k),'pcp-fable-line-v1')===null,tag+': nothing is saved before the explicit save');
  await p.click('#ds-save');await p.waitForSelector('.ed-margin.is-annotated');
  await p.reload();await p.waitForSelector('.ed');await p.waitForTimeout(2300);
  check(await p.locator('.ed-margin.is-annotated .m-line').textContent()==='“they fired people”',tag+': return visit shows the saved line in the margin');
  check(/holds this margin/.test(await p.locator('.margin-why').textContent()),tag+': one line explains the change');
  await p.evaluate(()=>scrollTo(0,0));await snap('05-return');
  await p.goto(BASE);await p.waitForSelector('.ed');
  check(await p.locator('.ed-welcome').count()===1 && await p.locator('.ed-margin.is-annotated').count()===1,tag+': plain return to the page restores edition + line with a welcome');
  await p.waitForTimeout(1200);await snap('05-return-plain');
  await p.click('#reset');await p.waitForSelector('.qa');
  check(await p.evaluate(()=>localStorage.getItem('pcp-fable-edition-v1')===null&&localStorage.getItem('pcp-fable-line-v1')===null),tag+': reset clears both keys and returns to the questionnaire');
  // 5. absent or invalid saved data falls back safely
  for(const bad of ['{not json','{"v":1,"answers":["x"],"seed":"<script>","rev":0}','{"v":9}']){
   await p.evaluate(v=>{localStorage.setItem('pcp-fable-edition-v1',v);localStorage.setItem('pcp-fable-line-v1',v)},bad);
   await p.goto(BASE);await p.waitForSelector('.qa');
   check(await p.evaluate(()=>localStorage.getItem('pcp-fable-edition-v1')===null),tag+': invalid saved edition '+JSON.stringify(bad.slice(0,14))+' is dropped');
  }
  await p.evaluate(()=>{localStorage.clear();localStorage.setItem('pcp-fable-edition-v1',JSON.stringify({v:1,answers:['elbow','crowd','slam','press'],seed:'fx-dense-0002',rev:0}));localStorage.setItem('pcp-fable-line-v1',JSON.stringify({v:1,text:'<img src=x onerror=alert(1)>',chain:'fired',at:'2026-12-04'}))});
  await p.goto(BASE);await p.waitForSelector('.ed');
  check(await p.locator('.ed-margin img').count()===0,tag+': saved text is shown as text, never markup');
  await p.evaluate(()=>localStorage.setItem('pcp-fable-line-v1',JSON.stringify({v:1,text:'they fired people',chain:'fired',at:'2026-12-04'})));
  await p.goto(BASE);await p.waitForSelector('.ed');await p.waitForTimeout(800);await snap('05-return-dense');
  if(tag==='desktop')await snap('05-return-dense-full',true);
  // 6. Direction B comparison
  await p.evaluate(()=>localStorage.clear());
  await p.goto(BASE+'?dir=b');await p.waitForSelector('.qb');await snap('06-b-questionnaire');
  for(const fx of ['airy','dense']){await p.goto(BASE+'?dir=b&fixture='+fx);await p.waitForTimeout(500);if(fx==='airy')await snap('06-b-transition');
   await p.waitForSelector('.ed-b',{timeout:5000});await p.waitForTimeout(2300);await snap('06-b-reveal-'+fx);await common(p,tag+' direction B '+fx,w)}
  check(errors.length===0,tag+': page errors '+errors.join(' | '));
  check(missing.length===0,tag+': missing files '+missing.join(' | '));
  await c.close();
 }
 // 7. reduced motion: short transition, no entrance animation
 {const c=await b.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce'});const p=await c.newPage();
  await p.goto(BASE+'?fixture=dense');const t0=Date.now();await p.waitForSelector('.ed');const dt=Date.now()-t0;
  check(dt<1500,'reduced motion: transition is brief ('+dt+'ms)');
  check(await p.evaluate(()=>getComputedStyle(document.querySelector('.cell')).animationName)==='none','reduced motion: no entrance animation');
  check(await p.evaluate(()=>PCP.alive.isStill()),'reduced motion: live art holds still');
  await c.close()}
 // 8. contrast of each ink (WCAG relative luminance)
 {const c=await b.newContext();const p=await c.newPage();await p.goto(BASE);await p.waitForSelector('.qa');
  const res=await p.evaluate(()=>{const L=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4));return .2126*v[0]+.7152*v[1]+.0722*v[2]};
   const R=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
   const inks={bone:['#ece5d6','#26221e','#9c3d25','#5f574e','#f8f3e8'],press:['#f2eee5','#121212','#c8201a','#57534d','#fffdf6'],night:['#0e0f13','#efeee6','#d9f24f','#a3a2ab','#1c1e26']};
   const out={};for(const [k,[paper,ink,acc,muted,strip]] of Object.entries(inks))out[k]={ink:R(ink,paper),accent:R(acc,paper),muted:R(muted,paper),mutedOnStrip:R(muted,strip)};
   out.questionnaire={ink:R('#141210','#efe9dc'),muted:R('#544e47','#efe9dc'),slipMuted:R('#544e47','#fbf8f1'),accent:R('#c8201a','#efe9dc'),pickedText:R('#fffaf0','#c8201a')};
   out.directionB={text:R('#ece9df','#0b0c10'),hint:R('#b4b1a8','#0b0c10'),accent:R('#ff7a59','#0b0c10')};return out});
  for(const [k,v] of Object.entries(res))for(const [n,r] of Object.entries(v))check(r>=4.5,'contrast '+k+' '+n+' '+r.toFixed(2)+':1');
  await c.close()}
 await b.close();
 console.log(notes.concat(fails).join('\n'));console.log(fails.length?'\n'+fails.length+' FAILED':'\nALL CHECKS PASSED ('+notes.filter(n=>n.startsWith('ok')).length+')');
 process.exit(fails.length?1:0);
})();
