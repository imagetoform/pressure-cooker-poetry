/* Pressure Cooker Poetry — living front door
   Input → emotion signals → movement weights → curated grammars and real library art.
   No diagnosis. No tracking. Seeded and reproducible. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const questions=[
 {n:"01 / INNER WEATHER",title:"What is the weather inside?",hint:"Forget the correct answer. What has been following you around today?",answers:[
  {name:"A beautiful riot",note:"Restless. Electric. Ready to overturn a table.",emo:["anger","aggressiveness","anticipation"],branch:"revolt",families:["punk","constructivism","mexican-muralism"]},
  {name:"A slow eclipse",note:"Quiet, heavy, looking inward.",emo:["pensiveness","sadness","serenity"],branch:"ornament",families:["gothic-revival","ukiyo-e","surrealism"]},
  {name:"Ten open windows",note:"Curious, overloaded, gloriously distracted.",emo:["distraction","interest","amazement","overwhelm"],branch:"excess",families:["dada","maximalism","memphis"]},
  {name:"Static in my teeth",note:"Something is coming. You can almost hear it.",emo:["apprehension","vigilance","awe"],branch:"future",families:["cyberpunk","futurism","op-art"]},
  {name:"A small, stubborn light",note:"Tenderness, possibility, a pulse of hope.",emo:["love","serenity","optimism"],branch:"ornament",families:["art-nouveau","ukiyo-e","geometric-abstraction"]},
  {name:"An unsolved equation",note:"Concentrated, sceptical, assembling the pieces.",emo:["interest","trust","anticipation"],branch:"order",families:["bauhaus","swiss","brutalism"]}
 ]},
 {n:"02 / THE ATTRACTION",title:"Which door would you open?",hint:"One of them is probably a terrible idea. That doesn't make it less interesting.",answers:[
  {name:"The abandoned theatre",note:"A velvet seat. A stage nobody remembers.",emo:["awe","pensiveness","admiration"],branch:"ornament",families:["art-deco","gothic-revival","rococo"]},
  {name:"The underground printshop",note:"Ink, contraband posters, arguments at 2 a.m.",emo:["contempt","aggressiveness","interest"],branch:"revolt",families:["dada","zine-diy","punk"]},
  {name:"The impossible museum",note:"Things that refuse to belong to the same century.",emo:["amazement","interest","distraction"],branch:"abstract",families:["surrealism","op-art","ukiyo-e"]},
  {name:"The room full of machines",note:"The future humming behind a locked door.",emo:["anticipation","vigilance","awe"],branch:"future",families:["futurism","cyberpunk","y2k"]},
  {name:"The wild overgrown garden",note:"A place that escaped its own blueprints.",emo:["love","serenity","ecstasy"],branch:"ornament",families:["art-nouveau","psychedelia","expressionism"]},
  {name:"The people's archive",note:"Marginalia, lost voices and a useful conspiracy of books.",emo:["trust","admiration","interest"],branch:"order",families:["mexican-muralism","constructivism","swiss"]}
 ]},
 {n:"03 / A NECESSARY CONTRADICTION",title:"What should art do to you?",hint:"Choose the kind of trouble you're in the mood for.",answers:[
  {name:"Shake the foundations",note:"Make the familiar impossible to ignore.",emo:["rage","disapproval","aggressiveness"],branch:"revolt",families:["punk","brutalism","situationism"]},
  {name:"Show me something strange",note:"Rearrange my expectations.",emo:["amazement","awe","distraction"],branch:"abstract",families:["surrealism","dada","op-art"]},
  {name:"Find the hidden tenderness",note:"Even a broken world has its soft machinery.",emo:["love","serenity","pensiveness"],branch:"ornament",families:["art-nouveau","ukiyo-e","expressionism"]},
  {name:"Build a better question",note:"Give me ambiguity with teeth.",emo:["interest","anticipation","trust"],branch:"order",families:["bauhaus","geometric-abstraction","constructivism"]}
 ]},
 {n:"04 / THE VOLUME",title:"How loudly should it speak?",hint:"This determines visual pressure, rhythm and how densely the artwork is assembled.",answers:[
  {name:"In a whisper",note:"Give the details room to haunt.",energy:0.28,emo:["serenity","pensiveness"],branch:"ornament",families:["minimalism","ukiyo-e"]},
  {name:"With conviction",note:"Clear enough to cut through the noise.",energy:0.58,emo:["interest","anticipation"],branch:"order",families:["constructivism","bauhaus"]},
  {name:"At full fucking volume",note:"A glorious collision. Make the walls participate.",energy:0.94,emo:["ecstasy","overwhelm","amazement"],branch:"excess",families:["maximalism","punk","psychedelia"]}
 ]}
];
const movements={
"art-nouveau":["ornament","serenity","love","admiration"],"art-deco":["ornament","admiration","anticipation","ecstasy"],"psychedelia":["ornament","amazement","ecstasy","distraction"],"gothic-revival":["ornament","awe","apprehension","pensiveness"],"ukiyo-e":["ornament","serenity","interest","pensiveness"],"minimalism":["order","serenity","acceptance","pensiveness"],"swiss":["order","trust","interest","vigilance"],"bauhaus":["order","anticipation","trust","interest"],"brutalism":["order","disapproval","vigilance","boredom"],"constructivism":["revolt","anticipation","aggressiveness","admiration"],"dada":["revolt","amazement","distraction","contempt"],"punk":["revolt","rage","contempt","aggressiveness"],"zine-diy":["revolt","interest","annoyance","acceptance"],"situationism":["revolt","contempt","interest","aggressiveness"],"grunge-design":["revolt","loathing","annoyance","pensiveness"],"mexican-muralism":["revolt","admiration","anger","optimism"],"futurism":["future","anticipation","ecstasy","aggressiveness"],"cyberpunk":["future","apprehension","vigilance","awe"],"vaporwave":["future","pensiveness","boredom","distraction"],"afrofuturism":["future","vigilance","awe","admiration"],"y2k":["future","anticipation","amazement","interest"],"maximalism":["excess","ecstasy","overwhelm","amazement"],"pop-art":["excess","joy","amazement","contempt"],"memphis":["excess","ecstasy","distraction","optimism"],"rococo":["excess","ecstasy","distraction","contempt"],"abstract-expressionism":["abstract","rage","grief","overwhelm"],"geometric-abstraction":["abstract","serenity","interest","trust"],"op-art":["abstract","distraction","amazement","apprehension"],"surrealism":["abstract","amazement","awe","pensiveness"],"expressionism":["abstract","grief","terror","admiration"]
};
const combos={
 revolt:[["BEAUTIFUL","DISORDER"],["NOBODY'S","PROPERTY"],["THE UNRULY","HUMAN"],["SAY IT","PLAIN"]],
 ornament:[["A SECRET","GARDEN"],["THE OTHER","SIDE"],["TENDER","MACHINERY"]],
 abstract:[["A STRANGER","LOGIC"],["THE SPACE","BETWEEN"],["UNFINISHED","WONDERS"]],
 future:[["ELECTRIC","GHOSTS"],["A FUTURE","UNWRITTEN"],["SIGNAL /","NOISE"]],
 order:[["THE SHAPE","OF THOUGHT"],["WHO","BENEFITS?"],["THE QUIET","REVOLUTION"],["SHOW YOUR","WORK"]],
 excess:[["TOO MUCH","IS NEVER ENOUGH"],["THE WHOLE","WEIRD WORLD"],["FREE GIFT","INSIDE"],["BUY NOTHING","FEEL EVERYTHING"]]
};
const grammarByBranch={revolt:"revolt",ornament:"ornament",abstract:"archive",future:"signal",order:"archive",excess:"spectrum"};
const prepositions={revolt:"a page that refuses to stay inside its margins",ornament:"an atmosphere between a relic and a dream",abstract:"an arrangement of things that were never meant to meet",future:"a broadcast intercepted from a possible tomorrow",order:"a map for questions without easy answers",excess:"a riot of useful contradictions"};
const app=$("app");
let picks=[],step=0,revision=0,seed="",lastPlan=null,liveRoom=null,loadingTimer=null;
function detachLivingArt(){if(liveRoom){liveRoom.detach();liveRoom=null}}
function cancelLoading(){if(loadingTimer!==null){clearTimeout(loadingTimer);loadingTimer=null}}

function freshSeed(){const bytes=new Uint32Array(2);crypto.getRandomValues(bytes);return Array.from(bytes).map(x=>x.toString(36)).join("-")}
function rng(key){return window.PCP.prng.makeRng(key)}
function asWorld(){document.body.classList.add("show-world");document.body.classList.remove("show-questions")}
function asQuestions(){document.body.classList.remove("show-world");document.body.classList.add("show-questions")}
function showNextQuestion(){renderQ();app.querySelector(".question-copy h2").focus()}
function renderQ(){
 cancelLoading();detachLivingArt();asQuestions();step=Math.min(3,Math.max(0,step));const q=questions[step];
 const poster=[
  ["INNER","WEATHER.","Field notes for an unruly interior"],
  ["WHICH","DOOR?","Follow the thing that pulls you"],
  ["MAKE A","LITTLE TROUBLE.","No resolution required"],
  ["TURN UP","THE PRESSURE.","Volume is not a personality"]
 ][step];
 app.innerHTML='<section class="intake ink-intake" data-intake-step="'+step+'" aria-label="The entrance questionnaire">'+
 '<div class="intro-panel"><div class="ink-grid" aria-hidden="true"></div>'+
 '<div class="ink-print" aria-hidden="true"><img src="/entrance/redon-eye.webp" width="710" height="850" alt=""><span></span></div>'+
 '<div class="eyebrow ink-kicker">Pressure Cooker Poetry / '+esc(q.n)+'</div>'+
 '<h1 class="intro-headline">'+poster[0]+'<br><em>'+poster[1]+'</em></h1>'+
 '<div class="intro-bottom"><p class="ink-stamp">'+esc(poster[2])+'</p></div></div>'+
 '<section class="question-panel"><div class="q-progress"><span>Intake / '+String(step+1).padStart(2,"0")+' of 04</span><div class="progress-rail" aria-hidden="true">'+questions.map((_,i)=>'<i class="'+(i<=step?"done":"")+'"></i>').join("")+'</div></div>'+
 '<div class="question-copy" aria-live="polite"><div class="q-number">'+esc(q.n)+'</div><h2 tabindex="-1">'+esc(q.title)+'</h2><p>'+esc(q.hint)+'</p></div>'+
 '<div class="answer-grid" role="group" aria-label="'+esc(q.title)+'">'+q.answers.map((a,i)=>'<button type="button" class="answer" data-answer="'+i+'"><span class="answer-n">'+String(i+1).padStart(2,"0")+'</span><strong>'+esc(a.name)+'</strong><small>'+esc(a.note)+'</small></button>').join("")+'</div>'+
 '<div class="q-bottom"><button type="button" id="go-back" class="q-back" '+(step===0?"disabled":"")+'>← '+(step===0?"Just arrived":"Previous question")+'</button><span>Nothing you choose is a diagnosis.</span></div>'+
 '</section></section>';
 app.querySelectorAll("[data-answer]").forEach(b=>b.addEventListener("click",()=>select(+b.dataset.answer)));
 $("go-back").addEventListener("click",()=>{if(step){step--;picks=picks.slice(0,step);showNextQuestion()}});
}
function select(index){picks[step]=index;picks.length=step+1;if(step<3){step++;showNextQuestion()}else{seed=freshSeed();revision=0;renderLoading()}}
function renderLoading(){
 detachLivingArt();asQuestions();
 app.innerHTML='<section class="pressure-transition" role="status" aria-live="polite"><div class="pressure-wheel" aria-hidden="true"><span></span><span></span><span></span></div><p class="pressure-kicker">Pressure Cooker Poetry / Mixing the variables</p><h1>THE WORLD<br>IS <em>BREWING.</em></h1><p>Something drawn from what you brought in.</p></section>';
 cancelLoading();const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 loadingTimer=setTimeout(()=>{loadingTimer=null;renderWorld()},reduce?50:950);
}
function scoreFamilies(assets,r){
 const chosen=picks.map((choice,i)=>questions[i].answers[choice]);const allEmo=new Map(), branchWeights=new Map(),preferred=new Map();
 chosen.forEach((a,q)=>{a.emo.forEach(e=>allEmo.set(e,(allEmo.get(e)||0)+[3,2.4,2.6,1.3][q]));branchWeights.set(a.branch,(branchWeights.get(a.branch)||0)+[2.5,2.2,2.6,1.3][q]);a.families.forEach((f,i)=>preferred.set(f,(preferred.get(f)||0)+4.5-i*1.1))});
 const counts=new Map();assets.forEach(a=>counts.set(a.family,(counts.get(a.family)||0)+1));
 const entries=Object.keys(movements).map(id=>{
 const [branch,...tags]=movements[id];const em=tags.reduce((s,t)=>s+(allEmo.get(t)||0),0);
 const affinity=em*1.6+(preferred.get(id)||0)*2+(branchWeights.get(branch)||0)*1.2;
 return {id,branch,weight:Math.max(.15,affinity+1.1),count:counts.get(id)};
 }).sort((a,b)=>b.weight-a.weight);
 // A biased weighted draw keeps surprise without severing the connection to the visitor.
 const pool=entries.slice(0,15);let taken=[];
 for(let i=0;i<3 && pool.length;i++){let chosen=r.weighted(pool,pool.map(f=>Math.pow(f.weight,1.45)));taken.push(chosen);pool.splice(pool.indexOf(chosen),1)}
 const summed={};for(const x of taken)summed[x.branch]=(summed[x.branch]||0)+x.weight;
 let dominant=taken[0].branch;
 // A quieter response gives the archive and ornament grammars more space.
 if(picks[3]===0 && (taken.some(x=>["ornament","order","abstract"].includes(x.branch)))) dominant=(taken.find(x=>["ornament","order","abstract"].includes(x.branch))||taken[0]).branch;
 return {taken,dominant,emotions:allEmo,branches:branchWeights,entries};
}
function cleanSrc(src){return typeof src==="string"&&/^\/assets\/cutouts\/[a-z0-9-]+\.(?:png|webp)$/.test(src)?src:""}
/* Adaptive matching (Nov 28, 2026). Brandon's own cutouts aren't filed under art movements. Each carries
   measured traits (t = dark, sat, warm, contrast, colorful), a kind (k), and a lean (l) toward each of the six
   branches, built from its palette and its own description (tools/cutouts/owner_import.py). A visitor's answers
   give emotion and branch weights; every cutout is scored against those, and the draw is weighted, so the room
   leans toward the visitor without becoming a stereotype. Legacy family-filed records still score by family. */
function artScore(a,ranked,energy){
 let s=.35;
 for(const t of a.emo||[])s+=(ranked.emotions.get(t)||0)*.8;
 if(a.l){for(const [b,w] of ranked.branches)s+=(a.l[b]||0)*w*1.15;
  const [dark,sat,,contrast,colorful]=a.t||[.5,.5,0,.5,.5];
  // volume: a whisper wants quiet, dark, low-chroma pieces; full volume wants colour and contrast
  s+=energy>.75?(colorful*2+contrast*1.4):energy<.35?((1-sat)*1.6+dark*1.2):(contrast*1.2+.6);
 }else{const f=ranked.taken.findIndex(x=>x.id===a.family);s+=f>=0?7-f*1.5:.6}
 return Math.max(.05,s);
}
function chooseArt(assets,ranked,r,count,energy){
 const pool=assets.filter(a=>cleanSrc(a.src)&&(a.l||a.family));
 if(!pool.length)return[];
 const scored=pool.map(a=>({a,w:artScore(a,ranked,energy)})).sort((x,y)=>y.w-x.w).slice(0,160);
 const out=[],usedPin=new Set(),kinds=new Map();
 const pinOf=a=>a.id.replace(/-\d\d$/,"");
 // A paste-up needs a mix: words, a body, then whatever else fits. No two scraps from the same source image.
 const want=["lettering","figure"];
 const draw=filter=>{const opts=scored.filter(x=>!usedPin.has(pinOf(x.a))&&filter(x.a));if(!opts.length)return null;
  const pick=r.weighted(opts,opts.map(x=>Math.pow(x.w,1.6))).a;out.push(pick);usedPin.add(pinOf(pick));kinds.set(pick.k,(kinds.get(pick.k)||0)+1);return pick};
 want.forEach(k=>{if(out.length<count)draw(a=>a.k===k)});
 while(out.length<count){if(!draw(a=>(kinds.get(a.k)||0)<Math.ceil(count/2)))if(!draw(()=>true))break}
 return r.shuffle(out);
}
function seedTitle(r,branch){return r.pick(combos[branch]||combos.abstract)}
function selectedNames(){return picks.map((n,i)=>questions[i].answers[n].name)}
function renderWorld(same){
 cancelLoading();detachLivingArt();
 if(!seed)seed=freshSeed();
 const data=window.PCP&&PCP.cutupData;
 const assets=(data&&Array.isArray(data.assets)?data.assets:[]).filter(a=>a&&a.id&&cleanSrc(a.src));

 asWorld();const r=rng("pcp-world-v1|"+seed+"|"+picks.join(".")+"|"+revision);
 const ranked=scoreFamilies(assets,r);
 let branch=ranked.dominant;
 // The graphic grammars are not presets for every visit; the answers bias them.
 const grammar=grammarByBranch[branch]||"archive";
 const compositions=["lateral","inverted","tower","collage","poster","archive-spread"];
 const composition=r.pick(compositions);
 const layoutAngle=r.int(-9,9), layoutCut=r.int(5,19);
 const layoutScale=(0.83+r.next()*0.42).toFixed(3);
 const phrase=seedTitle(r,branch),energy=questions[3].answers[picks[3]].energy;
 const count=energy>.75?10:energy<.35?6:8;
 const art=chooseArt(assets,ranked,r,count,energy);
 const chosen=selectedNames();
 const eyes=assets.filter(a=>/\beye\b|ocular|iris|gaze/i.test(a.label||"")&&cleanSrc(a.src));
 const eyeArt=eyes.length?r.pick(eyes):null;
 const eyeX=r.int(64,83),eyeY=r.int(8,26);
 const fit=w=>String(w).split(" ").map(x=>'<span class="fit-word">'+esc(x)+'</span>').join(" ");const titleA=fit(phrase[0]),titleB=fit(phrase[1]);
 const artPositions=[
 [5,13,40,-15],[45,2,43,13],[40,44,48,-4],[7,54,36,10],[63,32,32,-15],
 [21,29,31,20],[64,70,28,13],[-1,79,30,-18],[76,3,25,22],[28,76,31,4]
 ];
 const placement=r.shuffle(artPositions).slice(0,art.length);
 const scene=art.map((a,i)=>{let p=placement[i].slice();const asp=a.s?a.s[1]/a.s[0]:1;if(asp>1.5)p[2]=Math.round(p[2]*.72);if(asp<.6)p[2]=Math.round(Math.min(58,p[2]*1.25));
 const edge=(a.c||[]).find(e=>e==="bottom"||e==="left"||e==="right"||e==="top");if(edge)p[3]=Math.round(p[3]/4);
 return '<img class="stage-art'+(edge?' edge-'+edge:'')+(a.k?' kind-'+a.k:'')+'" alt="'+esc(a.x?('Lettering: '+a.x):(a.label||a.family||"Archive fragment"))+'" loading="'+(i<4?"eager":"lazy")+'" src="'+esc(a.src)+'" style="--x:'+p[0]+'%;--y:'+p[1]+'%;--w:'+p[2]+'%;--r:'+p[3]+'deg;--duration:'+(6+r.int(0,5))+'s;--delay:-'+r.int(0,5)+'s;--drift:'+r.int(-6,10)+'px;z-index:'+(i+1)+'">';
 }).join("");
 const familyNames=ranked.taken.map(x=>data.families[x.id]?.name||x.id);
 // Paste-up: torn paper and print-marks from the chosen movements (paste-up.js). Own rng key, so it never shifts the cutout draw.
 const paste=window.PCP.pasteUp?window.PCP.pasteUp(rng("pcp-paste-v1|"+seed+"|"+picks.join(".")+"|"+revision),{
  families:ranked.taken.map(x=>({id:x.id,name:data.families[x.id]?.name||x.id,colors:(data.families[x.id]&&data.families[x.id].colors)||["#111","#d33","#f4efe2"]})),
  branch,energy,answers:picks.map((n,i)=>questions[i].answers[n]),title:phrase,withCutouts:art.length>0,narrow:innerWidth<700}):"";
 const subt='You arrived carrying '+chosen[0].toLowerCase()+'. You followed '+chosen[1].toLowerCase()+'. What emerged is '+prepositions[branch]+'.';
 const moodTag=ranked.taken.map(x=>x.id).join(" / ");
 lastPlan={choices:picks.slice(),seed,revision,grammar,composition,art:art.map(a=>a.id),families:ranked.taken.map(f=>f.id)};
 try{history.replaceState(null,"",location.pathname+location.search+"#world="+encodeURIComponent(btoa(JSON.stringify({p:picks,s:seed,r:revision}))))}catch(e){}
 app.innerHTML='<div class="world grammar-'+grammar+' composition-'+composition+'" data-layout="'+composition+'" style="--layout-angle:'+layoutAngle+'deg;--layout-cut:'+layoutCut+'%;--layout-scale:'+layoutScale+'"><div class="world-topline"><span class="world-id">PCP / Living edition '+esc(seed.slice(0,7))+'</span><span class="world-mix">Aesthetic collision  /  '+esc(ranked.taken.length)+' movements</span></div>'+
 '<div class="world-content"><section class="world-hero" aria-label="Your generated living cover"><div class="world-copy">'+
 '<div class="world-kicker">Pressed fresh. Nobody else gets this one.</div><h1 class="world-title">'+titleA+'<span class="accent">'+titleB+'</span></h1>'+
 '<p class="world-desc">'+esc(subt)+'</p><div class="world-inscription">Not a horoscope. Not a profile. Not a product recommendation. Four choices, run through a machine that sells nothing.</div>'+
 '<div class="world-actions"><button id="remix" class="primary" type="button">↻ Cut it again</button><button id="start-over" type="button">Change my answers</button><button id="share-world" type="button">Copy the link to this one</button><button id="audio-mic" type="button">Let it hear you</button><button id="hold-still" type="button">Hold still</button></div>'+
 '</div><div class="stage" aria-label="Your seeded editorial composition"><div class="stage-inner">'+
 '<div class="stage-floor"></div><div class="stage-grid"></div><div class="stage-plate"></div>'+paste+scene+'<a class="secret-eye" href="/the-eye/" aria-label="The hidden eye: open the secret page" style="--eye-x:'+eyeX+'%;--eye-y:'+eyeY+'%"><span class="eye-shell" aria-hidden="true">'+(eyeArt?'<img src="'+esc(eyeArt.src)+'" alt="">':'◉')+'</span></a>'+
 '<span class="stage-vertical">An unstable editorial organism</span><span class="stage-mark">'+esc(familyNames.join(" × "))+'</span></div></div></section>'+
 '<div class="world-ticker"><span>Entry / '+esc(chosen[0])+'</span><span>+ / '+esc(chosen[2])+'</span><span>Result / '+esc(familyNames[0])+'</span></div>'+
 '<section class="world-doors" id="explore"><div class="door-head"><h2>Now<br>dig.</h2><p>The paint changes every visit. What\'s underneath doesn\'t: tools for taking language apart, writing worth arguing with, and nobody charging admission.</p></div><nav class="door-grid" aria-label="Explore the publication">'+
 door(1,"Brain Candies","/brain-candy/","B")+door(2,"My Two Cents","/my-two-cents/","M")+door(3,"Contact","/contact/","C")+door(4,"Mission Statement","/about/","S")+door(5,"Learning Curve","/learning/","L")+
 '</nav></section>'+
 '<section class="world-note"><p><strong>How this edition formed</strong><br>'+esc(familyNames.join(" / "))+'<br>Your answers weighted the art movements. The machine tore the paper, picked the type and set the layout for this seed. Drag the scraps; they\'re yours.</p>'+
 '<p><strong>No mind-reading bullshit</strong><br>Those were aesthetic choices, not an assessment. Your answers stay in this browser. The address can reproduce the same edition without creating an account.</p></section>'+
 '<section class="world-entry"><h2>Not your<br>last answer.</h2><p>Same feelings, different paste-up. Nothing here is final. Neither are you.</p><button id="more-worlds" type="button">Cut it again ↗</button></section>'+
 '</div></div>';
 if(window.PCP&&PCP.alive){
   PCP.assets=assets;
   liveRoom=PCP.alive.attach(app.querySelector(".stage"),{assets:[],seed:seed+"|"+revision});
   const mic=$("audio-mic"),hold=$("hold-still");
   mic.onclick=async()=>{try{if(PCP.alive.signals.hearing){PCP.alive.deafen();mic.textContent="Let it hear you"}else{mic.textContent="Listening…";await PCP.alive.listen();mic.textContent="Stop listening"}}catch(e){mic.textContent="Microphone unavailable"}};
   hold.textContent=PCP.alive.isStill()?"Let it move":"Hold still";
   hold.onclick=()=>{PCP.alive.still(!PCP.alive.isStill());hold.textContent=PCP.alive.isStill()?"Let it move":"Hold still"};
 }
 fitTitle();
 $("remix").onclick=$("more-worlds").onclick=()=>{revision++;renderWorld();scrollTo({top:0,behavior:"smooth"})};
 $("start-over").onclick=()=>{picks=[];step=0;revision=0;history.replaceState(null,"",location.pathname+location.search);renderQ();scrollTo({top:0,behavior:"smooth"})};
 $("share-world").onclick=async()=>{const btn=$("share-world");try{await navigator.clipboard.writeText(location.href);btn.textContent="Copied ✓"}catch(e){btn.textContent="Copy the address above"}};
}
// The headline shrinks until its longest word fits. Words never split mid-word (no REVOLUTI / ON).
function fitTitle(){const t=app.querySelector(".world-title");if(!t)return;t.style.fontSize="";let size=parseFloat(getComputedStyle(t).fontSize),guard=0;
 const words=[...t.querySelectorAll(".fit-word")];const over=()=>words.some(w=>w.scrollWidth>t.clientWidth+1||w.getBoundingClientRect().right>innerWidth-6);
 while(over()&&size>30&&guard++<40){size*=.94;t.style.fontSize=size.toFixed(1)+"px"}}
let fitTimer=null;addEventListener("resize",()=>{clearTimeout(fitTimer);fitTimer=setTimeout(fitTitle,120)});
function door(n,title,url,letter){return '<a class="door" href="'+url+'"><span class="door-num">ROOM '+String(n).padStart(2,"0")+'</span><span class="door-watermark" aria-hidden="true">'+letter+'</span><span class="door-title">'+title+'</span><span class="door-arrow" aria-hidden="true">↗</span></a>'}
function restore(){const hash=location.hash;if(!hash.startsWith("#world="))return false;try{let x=JSON.parse(atob(decodeURIComponent(hash.slice(7))));if(!Array.isArray(x.p)||x.p.length!==4||!x.p.every((p,i)=>Number.isInteger(p)&&p>=0&&p<questions[i].answers.length)||typeof x.s!=="string"||!/^[a-z0-9-]{5,80}$/.test(x.s)||!Number.isInteger(x.r)||x.r<0||x.r>5000)return false;picks=x.p;seed=x.s;revision=x.r;renderWorld(true);return true}catch(e){return false}}
document.addEventListener("keydown",e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest("input,textarea"))return;if(document.body.classList.contains("show-questions")&&/^[1-6]$/.test(e.key)){const ix=+e.key-1;if(ix<questions[step].answers.length)select(ix)}});
window.addEventListener("hashchange",()=>{if(!restore()){picks=[];step=0;renderQ()}});
if(!window.PCP||!PCP.prng||!PCP.cutupData){app.innerHTML='<p role="alert" style="padding:32px">The visual library is temporarily unavailable. Please reload.</p>';return}
if(!restore())renderQ();
})();