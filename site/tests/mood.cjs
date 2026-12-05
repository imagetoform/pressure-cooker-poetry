// Front door (D-42): questionnaire -> the press -> seeded edition -> DoubleSpeak line -> return state.
// Run against site/public on port 8765 (python -m http.server 8765 --directory site/public).
// Ported from Fable's prototype check (prototype/fable-first-visit/check.cjs). Fixture signatures below are the
// acceptance criteria from FREEBUFF_HANDOFF.md; they must match the prototype exactly while EMO_BIAS is 0.
// Screenshots go to shots/ (CI uploads them). Automated checks catch regressions; they cannot certify good art.
const {chromium}=require('playwright');
const fs=require('fs');
const BASE=process.env.PCP_BASE||'http://127.0.0.1:8765';
const fails=[];let passed=0;const check=(ok,msg)=>{if(ok)passed++;else fails.push(msg)};
const DOORS=['Brain Candies','My Two Cents','Contact','Mission Statement','Learning Curve'];
const EDITION='pcp-fable-edition-v1',LINE='pcp-fable-line-v1';
const FIXTURES={
 airy:{hash:'#world=breathe.alone.tide.bone~fx-airy-0001~0',sig:{grammar:'monument',title:'THE QUIET revolution',art:['own-lz-113-00'],eye:'--ex:18%;--ey:13%',gutter:'55px'}},
 dense:{hash:'#world=elbow.crowd.slam.press~fx-dense-0002~0',sig:{grammar:'field',title:'SAY IT PLAIN',art:['own-lz-147-02','own-lz-194-06','own-lz-102-01','own-lz-285-05','own-lz-114-00','own-lz-065-00','own-lz-128-00','own-lz-003-02'],eye:'--ex:58%;--ey:49%',gutter:'12px'}}
};
const sig=p=>p.evaluate(()=>({grammar:document.querySelector('.ed').dataset.grammar,title:document.querySelector('.ed-title').textContent,
 art:[...document.querySelectorAll('.ed img.stage-art')].map(i=>i.dataset.id),eye:document.querySelector('.secret-eye').getAttribute('style'),
 gutter:getComputedStyle(document.querySelector('.ed')).getPropertyValue('--gutter')}));
async function common(p,label){
 const mast=await p.locator('.ed-doors a').allTextContents();
 check(DOORS.every(d=>mast.includes(d)),label+': all five doors in the masthead');
 for(const d of DOORS)check(await p.locator('.ed .door',{hasText:d}).count()===1,label+': door in the body: '+d);
 check(await p.locator('.secret-eye[href="/the-eye/"]').count()===1,label+': hidden eye links to /the-eye/');
 check(await p.locator('#audio-mic').count()===1&&await p.locator('#hold-still').count()===1,label+': opt-in microphone and hold-still present');
 check(await p.locator('.ed[data-layout]').count()===1,label+': structural layout recorded');
 const catalog=await p.evaluate(()=>PCP.frontPalette.cutouts.map(c=>c.src));
 const shown=await p.locator('.ed img').evaluateAll(n=>n.map(i=>i.getAttribute('src')));
 check(shown.length>0&&shown.every(s=>catalog.includes(s)),label+': only approved palette cutouts appear');
 const over=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
 check(over<=1,label+': no horizontal overflow ('+over+'px)');
 const split=await p.evaluate(()=>[...document.querySelectorAll('.ed-title span, .ed-title em')].filter(w=>w.getBoundingClientRect().right>innerWidth+1).map(w=>w.textContent));
 check(split.length===0,label+': title stays on screen ('+split.join(',')+')');
}
(async()=>{
 fs.mkdirSync('shots',{recursive:true});
 const b=await chromium.launch();
 for(const [w,h] of [[1280,800],[390,844],[320,640]]){
  const c=await b.newContext({viewport:{width:w,height:h},reducedMotion:'reduce'});const p=await c.newPage();
  const errors=[],missing=[];p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.url().startsWith(BASE)&&r.status()>=400)missing.push(r.status()+' '+r.url())});
  // 1. a fresh visit opens on the questionnaire; the doors are reachable without answering
  await p.goto(BASE+'/');await p.evaluate(()=>localStorage.clear());await p.goto(BASE+'/');await p.waitForSelector('.qa');
  check(await p.locator('.ed').count()===0&&await p.locator('.slip').count()===3,w+': fresh visit opens on the questionnaire');
  check((await p.locator('.qa-title').textContent()).includes('room'),w+': first prompt is about room');
  check(await p.locator('.qa-skip a').count()===5,w+': five doors reachable from the questionnaire');
  if(w!==320)await p.screenshot({path:'shots/front-'+w+'-01-questionnaire.png'});
  // 2. keyboard: Tab reaches a slip, Enter answers; number keys answer the rest
  await p.keyboard.press('Tab');await p.keyboard.press('Tab');
  check(/slip/.test(await p.evaluate(()=>document.activeElement&&document.activeElement.className)||''),w+': Tab reaches the answer slips');
  await p.keyboard.press('Enter');
  check((await p.locator('.qa-count b').textContent())==='02',w+': Enter on a slip answers it');
  await p.keyboard.press('1');await p.keyboard.press('1');await p.keyboard.press('1');
  check(await p.locator('.pressure-transition').count()===1,w+': the press follows the final answer');
  await p.waitForSelector('.ed',{timeout:5000});
  check(await p.locator('.ed').getAttribute('data-grammar')==='monument',w+': answers 1-1-1-1 build the airy monument');
  check(/^#world=breathe\.alone\.tide\.bone~[a-z0-9-]{5,40}~0$/.test(await p.evaluate(()=>location.hash)),w+': the address records answers, seed and revision');
  await common(p,w+' keyboard edition');
  // 3. both fixtures: exact signatures, reproduced on reload; remix changes the revision
  for(const [name,fx] of Object.entries(FIXTURES)){
   await p.goto(BASE+'/'+fx.hash);await p.waitForSelector('.ed');
   const a=await sig(p);
   check(JSON.stringify(a)===JSON.stringify(fx.sig),w+': fixture '+name+' matches the prototype signature '+JSON.stringify(a));
   await common(p,w+' fixture '+name);
   if(w!==320)await p.screenshot({path:'shots/front-'+w+'-03-reveal-'+name+'.png',fullPage:w===390});
   await p.reload();await p.waitForSelector('.ed');
   check(JSON.stringify(await sig(p))===JSON.stringify(a),w+': fixture '+name+' reproduces on reload');
  }
  const link=p.url();await p.click('#remix');await p.waitForSelector('.ed');
  check(p.url()!==link&&/~1$/.test(p.url()),w+': Cut it again makes a new revision');
  // 4. DoubleSpeak: nothing saved until the explicit save; then the margin holds the line, also after reload
  check(await p.locator('.ed-margin.is-empty').count()===1,w+': margin is blank before saving');
  await p.fill('#ds-input','they fired people');await p.click('#ds-form button[type=submit]');await p.waitForSelector('#ds-save');
  check(await p.evaluate(k=>localStorage.getItem(k),LINE)===null,w+': nothing saved before the explicit save');
  await p.click('#ds-save');await p.waitForSelector('.ed-margin.is-annotated');
  await p.goto(BASE+'/');await p.waitForSelector('.ed');
  check(await p.locator('.ed-welcome').count()===1,w+': a plain return restores the edition with a welcome');
  check(await p.locator('.m-line').textContent()==='“they fired people”',w+': return visit shows the saved line in the margin');
  check(/holds this margin/.test(await p.locator('.margin-why').textContent()),w+': one line explains the change');
  if(w!==320)await p.screenshot({path:'shots/front-'+w+'-05-return.png'});
  // 5. reset clears both keys and returns to the questionnaire
  await p.click('#reset');await p.waitForSelector('.qa');
  check(await p.evaluate(([a,b])=>localStorage.getItem(a)===null&&localStorage.getItem(b)===null,[EDITION,LINE]),w+': reset clears the edition and the line');
  // 6. absent or invalid saved data falls back safely; saved text is never markup
  for(const bad of ['{not json','{"v":1,"answers":["x"],"seed":"<script>","rev":0}','{"v":9}','null','[]']){
   await p.evaluate(([v,a,b])=>{localStorage.setItem(a,v);localStorage.setItem(b,v)},[bad,EDITION,LINE]);
   await p.goto(BASE+'/');await p.waitForSelector('.qa');
   check(await p.evaluate(a=>localStorage.getItem(a)===null||localStorage.getItem(a)==='null',EDITION),w+': invalid saved edition '+JSON.stringify(bad)+' is ignored');
  }
  await p.evaluate(([a,b])=>{localStorage.clear();localStorage.setItem(a,JSON.stringify({v:1,answers:['elbow','crowd','slam','press'],seed:'fx-dense-0002',rev:0}));localStorage.setItem(b,JSON.stringify({v:1,text:'<img src=x onerror=alert(1)>',chain:'fired',at:'2026-12-04'}))},[EDITION,LINE]);
  await p.goto(BASE+'/');await p.waitForSelector('.ed');
  check(await p.locator('.ed-margin img').count()===0,w+': saved text is shown as text, never markup');
  await p.goto(BASE+'/#world=not-a-world');await p.waitForSelector('.ed');
  check(await p.locator('.ed').count()===1,w+': a bad link falls back to the saved edition');
  await p.evaluate(()=>localStorage.clear());await p.goto(BASE+'/#world=old.picks~zz~0');await p.waitForSelector('.qa');
  check(await p.locator('.qa').count()===1,w+': a bad link with nothing saved opens the questionnaire');
  check(errors.length===0,w+': page errors '+errors.join(' | '));
  check(missing.length===0,w+': missing files '+missing.join(' | '));
  await c.close();
 }
 // 7. motion: the press takes the motion answer's time; reduced motion makes it brief and stills the art
 {const c=await b.newContext({viewport:{width:1280,height:800}});const p=await c.newPage();
  await p.goto(BASE+'/');await p.waitForSelector('.qa');
  for(const k of ['3','3','2','2'])await p.keyboard.press(k);
  const t0=Date.now();await p.waitForSelector('.ed');const dt=Date.now()-t0;
  check(dt>=800,'motion: the slam press is visible ('+dt+'ms)');
  await p.screenshot({path:'shots/front-1280-04-field-motion.png'});
  await c.close()}
 {const c=await b.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce'});const p=await c.newPage();
  await p.goto(BASE+'/');await p.waitForSelector('.qa');
  for(const k of ['1','1','1','1'])await p.keyboard.press(k);
  const t0=Date.now();await p.waitForSelector('.ed');const dt=Date.now()-t0;
  check(dt<1200,'reduced motion: the press is brief ('+dt+'ms)');
  check(await p.evaluate(()=>PCP.alive.isStill()),'reduced motion: live art holds still');
  await c.close()}
 // 8. D-42 diversity: ten answer/seed pairs give ten different designs and both grammars
 {const c=await b.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'});const p=await c.newPage();
  const A=[['breathe','between','elbow'],['alone','edges','crowd'],['tide','slam','flicker'],['bone','press','night']];
  const variants=[[0,0,0,0],[2,2,1,1],[1,1,2,2],[0,1,0,1],[2,0,1,2],[1,2,0,0],[0,2,2,1],[2,1,2,0],[1,0,1,1],[0,0,1,2]];
  const sigs=new Set(),grammars=new Set();
  for(let i=0;i<variants.length;i++){
   await p.goto(BASE+'/#world='+variants[i].map((x,q)=>A[q][x]).join('.')+'~diversity-'+String(i).padStart(2,'0')+'~0');
   await p.reload();await p.waitForSelector('.ed');
   const s=await sig(p);sigs.add(JSON.stringify(s));grammars.add(s.grammar);
   check(await p.locator('.ed .door').count()===5&&await p.locator('.secret-eye[href="/the-eye/"]').count()===1,'variant '+i+': doors and eye survive');
  }
  check(sigs.size===variants.length,'different answers and seeds produce different designs ('+sigs.size+'/'+variants.length+')');
  check(grammars.size>=2,'editions use both grammars (saw '+[...grammars].join(', ')+')');
  await c.close()}
 await b.close();
 if(fails.length){console.error('FAIL ('+fails.length+'):\n - '+fails.join('\n - '));process.exit(1)}
 console.log('PASS ('+passed+' checks): front door questionnaire, press, both fixtures, DoubleSpeak return state, reset, safe defaults, 320/390/1280');
})().catch(e=>{console.error(e);process.exit(1)});
