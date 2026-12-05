/* Pressure Cooker Poetry — front door (D-42).
   Four quick prompts -> explicit visual parameters + emotional tags + a seed -> the press (pressure-transition)
   -> a seeded, art-directed edition -> one Brain Candy (the DoubleSpeak Engine) -> a saved line visibly
   changes the edition when the visitor comes back.

   Ported from Fable's first-visit prototype, Direction A "Broadside" (prototype/fable-first-visit/).
   The art direction, prompts, palette roles and the DoubleSpeak Engine are PROVISIONAL until Brandon approves
   them (FREEBUFF_HANDOFF.md, "Provisional decisions").

   Rules this file keeps (docs/CANON.md D-42):
   - A fresh visit sees the questionnaire first. Answers are preferences, never a diagnosis.
   - Same renderer + seed + answers + revision = the same edition (PCP.prng, never Math.random for layout).
   - Five doors in every edition; the hidden eye always links to /the-eye/.
   - Only owner-supplied cutouts from /front-palette.js (built from library/cutouts/manifest.json) appear.
   - Everything stays in this browser: localStorage only, with a visible reset. No tracking, no account. */
(function(){
"use strict";
const RENDERER="fable-v1";                 // part of every rng key; bump it when a change would alter old editions
const STORE="pcp-fable-edition-v1";        // {v:1, answers:[ids], seed, rev}
const LINE="pcp-fable-line-v1";            // {v:1, text, chain, at}
/* Emotion steering (CANON step 2). 0 = Fable's cutout draw exactly, so both fixtures match the prototype.
   Above 0, each answer's emotional tags tilt which cutouts are drawn (fixture art then changes). Brandon decides. */
const EMO_BIAS=0;
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const app=$("#app");
const reduced=()=>(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)||document.documentElement.classList.contains("no-motion");

/* ---------- 1. The four prompts: what experience the visitor wants ----------
   v = visual parameters. emo = emotional tags, fam = aesthetic-family affinities (CANON step 2). */
const questions=[
 {key:"room",n:"01",kicker:"Room",title:"How much room should this page give you?",
  hint:"Some pages crowd you on purpose. Some leave space to think.",
  answers:[
   {id:"breathe",name:"Room to breathe",note:"Wide margins. One thing at a time.",v:{space:.15},emo:["serenity","pensiveness"],fam:["minimalism","ukiyo-e"]},
   {id:"between",name:"Somewhere in between",note:"A little air, a little argument.",v:{space:.5},emo:["interest","anticipation"],fam:["swiss","constructivism"]},
   {id:"elbow",name:"Elbow to elbow",note:"Crowded, loud, everything touching.",v:{space:.9},emo:["overwhelm","ecstasy"],fam:["maximalism","dada"]}]},
 {key:"art",n:"02",kicker:"Pictures",title:"What should the pictures do?",
  hint:"Every picture is a cutout from this site's own archive.",
  answers:[
   {id:"alone",name:"Stand alone, enormous",note:"One image, big enough to walk into.",v:{art:"alone"},emo:["awe","admiration"],fam:["gothic-revival","expressionism"]},
   {id:"edges",name:"Lurk at the edges",note:"Half in the frame, half out.",v:{art:"edges"},emo:["apprehension","vigilance"],fam:["surrealism","op-art"]},
   {id:"crowd",name:"Argue in a crowd",note:"Many images, shoving for space.",v:{art:"crowd"},emo:["aggressiveness","amazement"],fam:["zine-diy","punk"]}]},
 {key:"arrive",n:"03",kicker:"Arrival",title:"How should it arrive?",
  hint:"This sets how the page moves. You can always tell it to hold still.",
  answers:[
   {id:"tide",name:"Slowly, like a tide",note:"Things drift in and settle.",v:{motion:"tide"},emo:["serenity","trust"],fam:["art-nouveau"]},
   {id:"slam",name:"All at once, like a slammed door",note:"Hard cuts. No warm-up.",v:{motion:"slam"},emo:["anger","aggressiveness"],fam:["brutalism","punk"]},
   {id:"flicker",name:"Flickering, like a bad signal",note:"On, off, on again.",v:{motion:"flicker"},emo:["distraction","apprehension"],fam:["cyberpunk","vaporwave"]}]},
 {key:"ink",n:"04",kicker:"Ink",title:"Pick the ink.",
  hint:"Paper and ink set the colour of the whole edition.",
  answers:[
   {id:"bone",name:"Bone, rust and a little blue",note:"Old paper, quiet ink.",v:{ink:"bone"},emo:["pensiveness","trust"],fam:["ukiyo-e","art-nouveau"]},
   {id:"press",name:"Newsprint and red",note:"The underground printshop.",v:{ink:"press"},emo:["anger","interest"],fam:["constructivism","zine-diy"]},
   {id:"night",name:"Night shift: black and acid",note:"Fluorescent under a dark sky.",v:{ink:"night"},emo:["anticipation","awe"],fam:["cyberpunk","op-art"]}]}
];
const INKS={
 bone:{name:"bone",paper:"#ece5d6",ink:"#26221e",accent:"#9c3d25",second:"#2c4a73",muted:"#5f574e"},
 press:{name:"press",paper:"#f2eee5",ink:"#121212",accent:"#c8201a",second:"#121212",muted:"#57534d"},
 night:{name:"night",paper:"#0e0f13",ink:"#efeee6",accent:"#d9f24f",second:"#ff5aa5",muted:"#a3a2ab"}
};
const MOTION_MS={tide:1900,slam:950,flicker:1400};
/* Title pairs from the earlier front door's own list, so no new author prose enters. */
const TITLES={
 monument:[["THE SPACE","BETWEEN"],["TENDER","MACHINERY"],["A STRANGER","LOGIC"],["THE OTHER","SIDE"],["THE QUIET","REVOLUTION"]],
 field:[["NOBODY'S","PROPERTY"],["SAY IT","PLAIN"],["WHO","BENEFITS?"],["SHOW YOUR","WORK"],["BEAUTIFUL","DISORDER"],["THE WHOLE","WEIRD WORLD"]]
};
/* Verbatim from /about/ (site/landing/about/index.html). The site has no other canonical mission text. */
const MISSION=["Not a machine for producing answers. A machine for multiplying possibilities.",
 "Pressure Cooker Poetry is a space for generative art, poetry, essays and learning."];
const DOORS=[
 {t:"Brain Candies",u:"/brain-candy/",d:"A playground for taking language apart."},
 {t:"My Two Cents",u:"/my-two-cents/",d:"Essays and poetry, every word as written."},
 {t:"Learning Curve",u:"/learning/",d:"Notice, investigate, imagine, act, connect."},
 {t:"Mission Statement",u:"/about/",d:"What this place is for."},
 {t:"Contact",u:"/contact/",d:"Write back."}
];
/* DoubleSpeak Engine (PROVISIONAL Brain Candy). Phrases and floors are copied verbatim from S.O.F.T.
   (tools/brain-candy-arcade/src/data/soft.ts) so no new claims are invented. */
const RULES={
 longer:"Make it longer. More syllables, less sting.",
 latin:"Go Latin. Swap the blunt Anglo-Saxon word for a cool Latin one.",
 noun:"Turn the verb into a noun. Actions have doers; nouns just happen.",
 agent:"Delete who did it. Passive voice, or no person at all.",
 benefit:"Make it sound like a benefit. The loss becomes an “opportunity”.",
 medical:"Borrow a clinic. Clinical words feel neutral and settled."
};
const CHAINS=[
 {id:"fired",who:"What happens to workers",floors:[["fired",""],["let go","agent"],["laid off","agent"],["downsized","latin"],["rightsized","benefit"],["a workforce optimization event","noun"]]},
 {id:"evicted",who:"What a landlord does",floors:[["thrown out of their homes",""],["evicted","latin"],["displaced","agent"],["transitioned out of the property","longer"],["a tenancy realignment","noun"]]},
 {id:"price",who:"What a company does to your bill",floors:[["we raised prices",""],["prices went up","agent"],["a price adjustment","noun"],["a pricing realignment","latin"],["enhanced value for our valued customers","benefit"]]},
 {id:"spying",who:"What an app does with your phone",floors:[["spying on you",""],["tracking your activity","longer"],["data collection","noun"],["signal processing","latin"],["a personalized experience","benefit"]]},
 {id:"lied",who:"What an official did at the podium",floors:[["he lied",""],["he misspoke","longer"],["mistakes were made","agent"],["an inaccuracy occurred","latin"],["a communications learning opportunity","benefit"]]}
];

/* ---------- 2. State, storage, validation (absent or bad data -> safe default) ---------- */
const PALETTE=(window.PCP&&PCP.frontPalette)||{cutouts:[],doorLetter:{}};
const PAL=PALETTE.cutouts;
const byRole=r=>PAL.filter(c=>c.role===r);
const byId=Object.fromEntries(PAL.map(c=>[c.id,c]));
let picks=[],step=0,seed="",revision=0,liveRoom=null,loadingTimer=null,chainIx=0,draft=null;
const edition=()=>({answers:picks.slice(),seed,rev:revision});

function validAnswers(a){return Array.isArray(a)&&a.length===questions.length&&a.every((id,i)=>questions[i].answers.some(x=>x.id===id))}
function validSeed(s){return typeof s==="string"&&/^[a-z0-9-]{5,40}$/.test(s)}
function validRev(n){return Number.isInteger(n)&&n>=0&&n<=999}
function drop(key){try{localStorage.removeItem(key)}catch(e){/* storage blocked: nothing to drop */}}
function readJSON(key){let raw=null;try{raw=localStorage.getItem(key)}catch(e){return null}if(!raw)return null;try{return JSON.parse(raw)}catch(e){drop(key);return null}}
function write(key,val){try{localStorage.setItem(key,JSON.stringify(val));return true}catch(e){return false}}
function saveEdition(){write(STORE,{v:1,answers:picks.slice(),seed,rev:revision})}
function loadEdition(){
 const x=readJSON(STORE);if(!x)return null;
 if(typeof x!=="object"||x.v!==1||!validAnswers(x.answers)||!validSeed(x.seed)||!validRev(x.rev)){drop(STORE);return null}
 return x;
}
function cleanLine(s){return String(s==null?"":s).replace(/[\u0000-\u001f\u007f<>]/g,"").replace(/\s+/g," ").trim().slice(0,90)}
function loadLine(){
 const x=readJSON(LINE);if(!x)return null;
 const text=cleanLine(x.text),chain=CHAINS.find(c=>c.id===x.chain);
 if(typeof x!=="object"||x.v!==1||text.length<2||!chain||typeof x.at!=="string"||!/^\d{4}-\d\d-\d\d$/.test(x.at)){drop(LINE);return null}
 return {text,chain,at:x.at};
}
function freshSeed(){const b=new Uint32Array(2);crypto.getRandomValues(b);return (b[0].toString(36)+"-"+b[1].toString(36)).slice(0,20)}

/* ---------- 3. Answers -> visual parameters, emotional tags, family affinities ---------- */
function answerOf(i,id){return questions[i].answers.find(a=>a.id===id)}
function paramsOf(answers){
 const v={};answers.forEach((id,i)=>Object.assign(v,answerOf(i,id).v));
 const grammar=v.art==="crowd"?"field":v.art==="alone"?"monument":(v.space>=.5?"field":"monument");
 const count=grammar==="monument"?(v.art==="alone"?1:3):(v.art==="crowd"?Math.round(5+v.space*4):5);
 return {grammar,count,space:v.space,art:v.art,motion:v.motion,ink:INKS[v.ink],
  gutter:Math.round(6+(1-v.space)*58),               // px between modules: 55 airy, 35 middle, 12 dense
  heroScale:v.art==="alone"?1:v.art==="edges"?.62:.45,
  titleScale:grammar==="monument"?.55+(1-v.space)*.25:.9+v.space*.35,
  enterMs:MOTION_MS[v.motion]};
}
/* CANON step 2: emotional tags, a tension when two answers pull against each other, and weighted family
   affinities. Shown in "How your answers set this page"; steers the cutout draw only when EMO_BIAS > 0. */
function scoreFamilies(answers){
 const emotions=new Map(),families=new Map();
 answers.forEach((id,i)=>{const a=answerOf(i,id);a.emo.forEach(e=>emotions.set(e,(emotions.get(e)||0)+1));a.fam.forEach((f,k)=>families.set(f,(families.get(f)||0)+2-k*.5))});
 const P=paramsOf(answers);const tensions=[];
 if(P.space<.3&&P.art==="crowd")tensions.push("wide margins against a crowd of pictures");
 if(P.space>.7&&P.art==="alone")tensions.push("a crowded page around one lone picture");
 if(P.motion==="slam"&&P.space<.3)tensions.push("a quiet page that arrives like a slammed door");
 if(P.motion==="tide"&&P.space>.7)tensions.push("a loud page that drifts in slowly");
 const rank=m=>[...m.entries()].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1)).map(x=>x[0]);
 return {emotions,tags:rank(emotions),families:rank(families).slice(0,3),tensions};
}
function why(answers,P,scored){
 const n=i=>answerOf(i,answers[i]).name;
 return [
  [n(0),P.gutter+"px between every module"+(P.grammar==="monument"?"; the title gets a column to itself":"; doors and pictures touch")],
  [n(1),P.count===1?"one cutout, scaled to the full height of the page":P.count+" cutouts that split the doors into a field"],
  [n(2),P.motion==="tide"?"pieces drift in over "+(P.enterMs/1000).toFixed(1)+" s and keep swaying":P.motion==="slam"?"pieces cut in hard, 40 ms apart":"pieces flicker on in steps"],
  [n(3),"paper "+P.ink.paper+", ink "+P.ink.ink+", accent "+P.ink.accent],
  ["Mood it leans toward",scored.tags.slice(0,4).join(", ")+(scored.tensions.length?"; tension: "+scored.tensions.join("; "):"")],
  ["Family affinities",scored.families.join(", ")]
 ];
}
function rng(salt){return window.PCP.prng.makeRng([RENDERER,seed,picks.join("."),revision,salt||""].join("|"))}

/* ---------- 4. Flow ---------- */
function detach(){if(liveRoom){liveRoom.detach();liveRoom=null}if(loadingTimer!==null){clearTimeout(loadingTimer);loadingTimer=null}}
function setMode(m){document.body.dataset.mode=m;document.body.classList.toggle("show-questions",m!=="edition");document.body.classList.toggle("show-world",m==="edition")}
function focusMain(){const h=app.querySelector("h1, h2");if(h){h.setAttribute("tabindex","-1");h.focus({preventScroll:true})}}
function clearHash(){try{history.replaceState(null,"",location.pathname+location.search)}catch(e){/* fine */}}

/* A tiny diagram on each answer, so the visitor sees what the choice will do before choosing. */
function glyph(q,a){
 const s=b=>'<svg class="glyph" viewBox="0 0 48 32" aria-hidden="true" focusable="false">'+b+"</svg>";
 if(q==="room")return s(a==="breathe"?'<rect x="2" y="2" width="44" height="28" class="g-frame"/><rect x="28" y="7" width="12" height="18" class="g-fill"/>':
  a==="between"?'<rect x="2" y="2" width="44" height="28" class="g-frame"/><rect x="7" y="7" width="15" height="18" class="g-fill"/><rect x="26" y="7" width="15" height="18" class="g-fill"/>':
  '<rect x="2" y="2" width="44" height="28" class="g-frame"/>'+[4,14,24,34].map(x=>'<rect x="'+x+'" y="4" width="9" height="11" class="g-fill"/><rect x="'+x+'" y="17" width="9" height="11" class="g-fill"/>').join(""));
 if(q==="art")return s(a==="alone"?'<path d="M16 30 C16 12 22 3 28 3 C34 3 38 14 36 30Z" class="g-fill"/>':
  a==="edges"?'<rect x="2" y="2" width="44" height="28" class="g-frame"/><circle cx="3" cy="22" r="9" class="g-fill"/><circle cx="46" cy="6" r="7" class="g-fill"/>':
  '<circle cx="9" cy="12" r="6" class="g-fill"/><rect x="17" y="4" width="10" height="16" class="g-fill"/><circle cx="35" cy="10" r="7" class="g-fill"/><rect x="5" y="20" width="14" height="10" class="g-fill"/><path d="M24 30 L32 18 L40 30Z" class="g-fill"/>');
 if(q==="arrive")return s(a==="tide"?'<path d="M2 20 C10 12 16 28 24 20 S38 12 46 20" class="g-line"/>':
  a==="slam"?'<path d="M2 26 H20 V6 H28 V26 H46" class="g-line"/>':
  '<path d="M2 16 H8 M12 16 H14 M18 16 H26 M30 16 H31 M35 16 H46" class="g-line"/>');
 const ink=INKS[a];
 return s('<rect x="2" y="4" width="28" height="24" fill="'+ink.paper+'" stroke="currentColor" stroke-width="1"/><rect x="18" y="10" width="14" height="14" fill="'+ink.ink+'"/><circle cx="38" cy="16" r="8" fill="'+ink.accent+'"/>');
}

/* ---------- 5. The questionnaire (the first screen on a fresh visit) ---------- */
function renderQ(){
 detach();setMode("questions");step=Math.max(0,Math.min(questions.length-1,step));
 const q=questions[step],scrap=byId["own-lz-245-09"];
 app.innerHTML=
 '<section class="qa" aria-labelledby="q-title">'+
  '<div class="qa-head"><span class="qa-count" aria-label="Question '+(step+1)+' of '+questions.length+'"><b>'+q.n+'</b>/0'+questions.length+'</span>'+
   '<span class="qa-rule" aria-hidden="true">'+questions.map((_,i)=>'<i class="'+(i<step?"done":i===step?"now":"")+'"></i>').join("")+'</span>'+
   '<span class="qa-kicker">'+esc(q.kicker)+'</span></div>'+
  '<div class="qa-body">'+
   '<div class="qa-copy">'+(step===0?'<p class="qa-lede">Before anything is built, tell the press what kind of page you want. Four choices. Preferences, not a profile.</p>':"")+
    '<h1 id="q-title" class="qa-title">'+esc(q.title)+'</h1><p class="qa-hint">'+esc(q.hint)+'</p></div>'+
   (scrap?'<figure class="qa-scrap" aria-hidden="true"><img src="'+esc(scrap.src)+'" alt=""></figure>':"")+
   '<div class="qa-slips" role="group" aria-labelledby="q-title">'+q.answers.map((a,i)=>
    '<button type="button" class="slip'+(picks[step]===a.id?" is-picked":"")+'" data-answer="'+a.id+'" style="--tilt:'+[-1.2,.8,-.5][i]+'deg">'+
     '<span class="slip-key" aria-hidden="true">'+(i+1)+'</span><span class="slip-text"><strong>'+esc(a.name)+'</strong><small>'+esc(a.note)+'</small></span>'+glyph(q.key,a.id)+'</button>').join("")+'</div>'+
  '</div>'+
  '<div class="qa-foot"><button type="button" id="q-back" class="qa-back"'+(step?"":" disabled")+'>← Back</button>'+
   '<nav class="qa-skip" aria-label="Skip to a section">'+DOORS.map(d=>'<a href="'+d.u+'">'+d.t+'</a>').join("")+'</nav>'+
   '<span>Press 1, 2 or 3. Nothing leaves this browser.</span></div>'+
 '</section>';
 app.querySelectorAll("[data-answer]").forEach(b=>b.addEventListener("click",()=>select(b.dataset.answer)));
 $("#q-back").addEventListener("click",()=>{if(step){step--;picks.length=step;renderQ()}});
 const first=app.querySelector("[data-answer]");if(first&&step>0)first.focus({preventScroll:true});
}
function select(id){
 if(!questions[step].answers.some(a=>a.id===id))return;
 picks[step]=id;picks.length=step+1;
 if(step<questions.length-1){step++;renderQ();return}
 seed=freshSeed();revision=0;saveEdition();renderLoading();
}

/* ---------- 6. The press: a brief pressurization between the last answer and the edition ---------- */
function renderLoading(){
 detach();setMode("transition");
 const P=paramsOf(picks),names=picks.map((id,i)=>answerOf(i,id).name);
 const ms=reduced()?400:P.enterMs;
 app.innerHTML='<section class="press pressure-transition motion-'+P.motion+' ink-'+P.ink.name+'" role="status" aria-live="polite" style="--ms:'+ms+'ms">'+
  '<p class="press-kicker">Setting type · edition <b>'+esc(seed)+'</b></p>'+
  '<ol class="press-slips">'+names.map((n,i)=>'<li style="--i:'+i+'">'+esc(n)+'</li>').join("")+'</ol>'+
  '<p class="press-stamp" aria-hidden="true">PRESSED</p><p class="visually-hidden">Building your edition.</p></section>';
 loadingTimer=setTimeout(()=>{loadingTimer=null;renderWorld({returning:false})},ms);
}

/* ---------- 7. The edition ---------- */
function chooseArt(P,r,scored){
 const tone=c=>P.ink.name==="night"?c.dark*.2+c.colorful:P.ink.name==="bone"?(1-c.sat)+c.dark*.5:c.dark+(1-c.colorful)*.4;
 const lean=c=>EMO_BIAS?1+EMO_BIAS*(c.emo||[]).reduce((s,e)=>s+(scored.emotions.get(e)||0),0):1;
 const weighted=(list,n)=>{const pool=list.slice(),out=[];while(out.length<n&&pool.length){const c=r.weighted(pool,pool.map(x=>Math.pow(.3+tone(x),2)*lean(x)));out.push(c);pool.splice(pool.indexOf(c),1)}return out};
 const hero=weighted(byRole("hero").filter(c=>(c.inks||[]).includes(P.ink.name)),1)[0]||byRole("hero")[0];
 const crowd=weighted(byRole("crowd"),Math.max(0,P.count-1));
 const letters=r.shuffle(byRole("letter").filter(l=>!Object.values(PALETTE.doorLetter).includes(l.id)));
 const eye=r.pick(byRole("eye"));
 return {hero,crowd,letters,eye};
}
function img(c,cls){return '<img class="stage-art '+(cls||"")+'" src="'+esc(c.src)+'" alt="'+esc(c.label)+'" data-id="'+esc(c.id)+'" draggable="false">'}
function eyeLink(c,x,y){return '<a class="secret-eye" href="/the-eye/" aria-label="The hidden eye: open the secret page" style="--ex:'+x+'%;--ey:'+y+'%"><img src="'+esc(c.src)+'" alt=""></a>'}
function masthead(){
 return '<header class="ed-mast"><a class="ed-brand" href="/" id="home-link">Pressure Cooker Poetry</a>'+
  '<nav class="ed-doors" aria-label="Main destinations">'+DOORS.map(d=>'<a href="'+d.u+'">'+d.t+"</a>").join("")+"</nav>"+
  '<span class="ed-no">Edition '+esc(seed)+"</span></header>";
}
function controls(){
 return '<div class="ed-actions"><button type="button" id="remix" class="act-main">Cut it again</button><button type="button" id="start-over">Change my answers</button>'+
  '<button type="button" id="share-world">Copy the link to this one</button><button type="button" id="hold-still">Hold still</button><button type="button" id="audio-mic">Let it hear you</button></div>';
}
function margin(line){
 if(!line)return '<aside class="ed-margin is-empty" aria-label="Margin"><p class="margin-empty">This margin is blank. Say one thing plainly in the DoubleSpeak Engine below and it will hold your line.</p></aside>';
 const mush=line.chain.floors[line.chain.floors.length-1][0];
 const rep=Array.from({length:4},()=>'<span class="m-rep" aria-hidden="true">'+esc(line.text)+"</span>").join("");
 return '<aside class="ed-margin is-annotated" aria-label="Your margin">'+
  '<p class="margin-why">Your line from the DoubleSpeak Engine now holds this margin. It lives only in this browser.</p>'+
  '<div class="margin-strip"><s class="m-mush">'+esc(mush)+'</s><span class="m-arrow" aria-hidden="true">↓</span><strong class="m-line">“'+esc(line.text)+'”</strong>'+
  '<span class="m-meta">— you, '+esc(line.at)+"</span>"+rep+"</div></aside>";
}
function editionHTML(P,line,returning){
 const r=rng(),scored=scoreFamilies(picks),art=chooseArt(P,r,scored),title=r.pick(TITLES[P.grammar]);
 const side=r.pick(["left","right"]),tilt=(r.next()*6-3).toFixed(1);
 const style="--paper:"+P.ink.paper+";--ink:"+P.ink.ink+";--accent:"+P.ink.accent+";--second:"+P.ink.second+";--muted:"+P.ink.muted+
  ";--gutter:"+P.gutter+"px;--title-scale:"+P.titleScale.toFixed(2)+";--hero-scale:"+P.heroScale+";--enter:"+P.enterMs+"ms;--tilt:"+tilt+"deg";
 const welcome=returning?'<p class="ed-welcome" role="status">Welcome back. This is the edition you made'+(line?", with your line in the margin.":".")+"</p>":"";
 const colophon='<p class="ed-colophon">'+picks.map((id,i)=>esc(answerOf(i,id).name)).join(" · ")+"</p>";
 const missionBlock='<blockquote class="ed-mission" cite="/about/"><p>'+esc(MISSION[0])+"</p><p>"+esc(MISSION[1])+'</p><footer><a href="/about/">Mission Statement →</a></footer></blockquote>';
 const whyBlock='<details class="ed-why"><summary>How your answers set this page</summary><dl>'+why(picks,P,scored).map(([a,b])=>"<dt>"+esc(a)+"</dt><dd>"+esc(b)+"</dd>").join("")+
  '<dt>Seed</dt><dd>'+esc(seed)+" (renderer "+RENDERER+", revision "+revision+'). Same seed and answers, same page.</dd></dl></details>';
 let body;
 if(P.grammar==="monument"){
  const edges=art.crowd.map((c,i)=>'<span class="edge-piece edge-'+i+'" style="--d:'+(i+1)+'">'+img(c,"edge-art")+"</span>").join("");
  const scrap=P.count>1?art.letters[0]:null;   // "Stand alone" means alone: no lettering scrap
  body='<div class="ed-body ed-monument hero-'+side+'">'+margin(line)+
   '<section class="ed-copy">'+welcome+'<p class="ed-kicker">A living edition, pressed for one reader</p>'+
    '<h1 class="ed-title"><span>'+esc(title[0])+'</span> <em>'+esc(title[1].toLowerCase())+"</em></h1>"+colophon+missionBlock+
    '<nav class="ed-index" aria-label="Contents"><ol>'+DOORS.map((d,i)=>'<li><a class="door" href="'+d.u+'"><span class="ix-n">'+String(i+1).padStart(2,"0")+'</span><span class="ix-t">'+d.t+'</span><span class="ix-d">'+d.d+"</span></a></li>").join("")+"</ol></nav>"+
    controls()+whyBlock+"</section>"+
   '<figure class="ed-stage room" aria-label="Interactive cutout composition. Drag the pictures.">'+
    '<span class="stage-ground" aria-hidden="true"></span>'+
    '<span class="hero-piece">'+img(art.hero,"hero-art")+"</span>"+edges+
    (scrap?'<span class="scrap-piece">'+img(scrap,"scrap-art")+"</span>":"")+
    eyeLink(art.eye,side==="left"?72+r.int(0,14):6+r.int(0,14),6+r.int(0,22))+"</figure></div>";
 }else{
  // Field: doors and figures share one dense grid. Figures sit between doors and divide them; found lettering heads two doors.
  const doorLetter=PALETTE.doorLetter,cells=[];
  const doorCell=(d,i)=>{
   const L=byId[doorLetter[d.u]]||art.letters[i+1];
   return '<a class="cell door-cell door span-'+r.pick([3,4,4])+'" href="'+d.u+'" style="--d:'+i+'"><span class="door-letter">'+(L?'<img src="'+esc(L.src)+'" alt="">':"")+'</span><span class="door-t">'+d.t+'</span><span class="door-d">'+d.d+'</span><span class="door-go" aria-hidden="true">↗</span></a>';
  };
  const artCell=(c,i)=>'<span class="cell art-cell span-'+r.pick([2,2,3])+'" style="--d:'+(i+5)+';--r:'+(r.next()*10-5).toFixed(1)+'deg">'+img(c,"field-art")+"</span>";
  const queue=r.shuffle(art.crowd.slice(1));
  const per=Math.ceil(queue.length/DOORS.length);   // spread the figures evenly so they divide every door
  DOORS.forEach((d,i)=>{cells.push(doorCell(d,i));for(let k=0;k<per&&queue.length;k++)cells.push(artCell(queue.shift(),i))});
  const eyeAt=1+r.int(0,cells.length-2);
  cells.splice(eyeAt,0,'<span class="cell eye-cell">'+eyeLink(art.eye,20+r.int(0,50),15+r.int(0,40))+"</span>");
  body='<div class="ed-body ed-field">'+margin(line)+
   '<section class="ed-copy field-head">'+welcome+'<p class="ed-kicker">A living edition, pressed for one reader</p>'+
    '<h1 class="ed-title">'+[title[0],title[1]].join(" ").split(" ").map((w,i)=>'<span class="strip" style="--s:'+(r.next()*4-2).toFixed(1)+'deg;--i:'+i+'">'+esc(w)+"</span>").join(" ")+"</h1>"+colophon+"</section>"+
   '<figure class="field-hero room" aria-label="Interactive cutout composition. Drag the pictures.">'+img(art.crowd[0]||art.hero,"field-lead")+"</figure>"+
   '<div class="field-mission">'+missionBlock+controls()+"</div>"+
   '<nav class="field-grid room" aria-label="Main destinations, divided by cutouts">'+cells.join("")+"</nav>"+whyBlock+"</div>";
 }
 // data-layout / composition-*: the structural grammar this seed and these answers produced.
 return '<div class="ed ed-a world grammar-'+P.grammar+" composition-"+P.grammar+" motion-"+P.motion+" ink-"+P.ink.name+'" data-layout="'+P.grammar+'" data-grammar="'+P.grammar+'" data-seed="'+esc(seed)+'" style="'+style+'">'+
  masthead()+body+candy(line)+footer()+"</div>";
}
function footer(){return '<footer class="ed-foot"><span>No tracking, no account. Your answers and your line stay in this browser.</span><button type="button" id="reset">Reset my edition</button></footer>'}
function worldHash(){return "#world="+picks.join(".")+"~"+seed+"~"+revision}
function renderWorld(opt){
 detach();setMode("edition");
 if(!seed)seed=freshSeed();
 const P=paramsOf(picks),line=loadLine();
 app.innerHTML=editionHTML(P,line,opt&&opt.returning);
 wireWorld();
 try{history.replaceState(null,"",location.pathname+location.search+worldHash())}catch(e){/* fine */}
 focusMain();
}

/* ---------- 8. Brain Candy: the DoubleSpeak Engine (PROVISIONAL) ---------- */
function candy(line){
 const c=CHAINS[chainIx%CHAINS.length],mush=c.floors[c.floors.length-1][0];
 return '<section class="candy" id="doublespeak" aria-labelledby="ds-title">'+
  '<div class="candy-head"><p class="candy-kicker">Brain Candy · a new machine</p><h2 id="ds-title">The DoubleSpeak Engine</h2>'+
  '<p>Official language softens things until nobody did anything. Take one phrase back down to plain words.</p></div>'+
  '<div class="candy-machine"><p class="ds-who">'+esc(c.who)+'</p><p class="ds-mush">“'+esc(mush)+'”</p>'+
  '<form id="ds-form" class="ds-form" novalidate><label for="ds-input">Say it plainly</label><div class="ds-row"><input id="ds-input" name="line" maxlength="90" autocomplete="off" spellcheck="true" placeholder="what actually happened?" value="'+esc(draft&&draft.chain===c.id?draft.text:"")+'">'+
  '<button type="submit">Run it back down</button></div><p class="ds-msg" id="ds-msg" aria-live="polite"></p></form>'+
  '<div id="ds-reveal" class="ds-reveal" hidden></div>'+
  '<div class="ds-tools"><button type="button" id="ds-next">Another phrase</button>'+(line?'<span class="ds-saved">Saved line: “'+esc(line.text)+'”</span>':"")+"</div></div></section>";
}
function wireCandy(){
 const form=$("#ds-form");if(!form)return;
 const c=CHAINS[chainIx%CHAINS.length];
 form.addEventListener("submit",e=>{
  e.preventDefault();
  const text=cleanLine($("#ds-input").value),msg=$("#ds-msg");
  if(text.length<2){msg.textContent="Write a few plain words first.";$("#ds-input").focus();return}
  draft={chain:c.id,text};
  const floors=c.floors.slice().reverse(),out=$("#ds-reveal");
  out.innerHTML='<ol class="ds-floors">'+floors.map((f,i)=>'<li style="--i:'+i+'"><span class="f-text">'+esc(f[0])+'</span><span class="f-rule">'+(f[1]?esc(RULES[f[1]]):"Ground floor: the plain word.")+"</span></li>").join("")+
   '<li class="f-you" style="--i:'+floors.length+'"><span class="f-text">“'+esc(text)+'”</span><span class="f-rule">Yours.</span></li></ol>'+
   '<div class="ds-save"><button type="button" id="ds-save" class="act-main">Save this line to my edition</button><span>Saving is optional. It stays in this browser and you can reset it.</span></div>';
  out.hidden=false;msg.textContent="Every floor above the ground hides who did it. Yours does not.";
  $("#ds-save").addEventListener("click",()=>{
   const at=new Date().toISOString().slice(0,10);
   if(!write(LINE,{v:1,text,chain:c.id,at})){msg.textContent="This browser blocked saving. Nothing was stored.";return}
   draft=null;renderWorld({returning:false});
   const m=$(".ed-margin");if(m){m.scrollIntoView({block:"center",behavior:reduced()?"auto":"smooth"});m.setAttribute("tabindex","-1");m.focus({preventScroll:true})}
  });
 });
 $("#ds-next").addEventListener("click",()=>{chainIx++;$("#doublespeak").outerHTML=candy(loadLine());wireCandy();$("#ds-input").focus({preventScroll:true})});
}

/* ---------- 9. Wiring: live art, controls, share, reset ---------- */
function wireWorld(){
 const rooms=[...app.querySelectorAll(".room")];
 if(window.PCP&&PCP.alive&&rooms.length){
  PCP.assets=PAL.map(c=>({id:c.id,src:c.src,emo:c.emo,label:c.label}));
  const handles=rooms.map(room=>PCP.alive.attach(room,{assets:[],seed:seed+"|"+revision}));
  liveRoom={detach(){handles.forEach(h=>h.detach())}};
 }
 const hold=$("#hold-still"),mic=$("#audio-mic");
 if(window.PCP&&PCP.alive){
  const label=()=>{hold.textContent=PCP.alive.isStill()?"Let it move":"Hold still"};
  hold.onclick=()=>{const next=!PCP.alive.isStill();document.documentElement.classList.toggle("no-motion",next);PCP.alive.still(next);label()};
  document.documentElement.classList.toggle("no-motion",PCP.alive.isStill());label();
  mic.onclick=async()=>{try{if(PCP.alive.signals.hearing){PCP.alive.deafen();mic.textContent="Let it hear you"}else{mic.textContent="Listening…";await PCP.alive.listen();mic.textContent="Stop listening"}}catch(e){mic.textContent="Microphone unavailable"}};
 }
 $("#remix").onclick=()=>{revision=Math.min(999,revision+1);saveEdition();renderWorld({returning:false});scrollTo(0,0)};
 $("#start-over").onclick=()=>{step=0;picks=[];clearHash();renderQ();scrollTo(0,0)};
 $("#share-world").onclick=async()=>{const b=$("#share-world");try{await navigator.clipboard.writeText(location.href);b.textContent="Copied ✓"}catch(e){b.textContent="Copy the address above"}};
 $("#home-link").onclick=e=>{e.preventDefault();scrollTo(0,0)};
 $("#reset").onclick=resetAll;
 wireCandy();
}
function resetAll(){drop(STORE);drop(LINE);seed="";revision=0;draft=null;picks=[];step=0;clearHash();renderQ();scrollTo(0,0)}

/* ---------- 10. Restore: a shared link (#world=answers~seed~rev), then this browser's saved edition ---------- */
function restore(){
 const m=/^#world=([a-z.]+)~([a-z0-9-]{5,40})~(\d{1,3})$/.exec(location.hash);
 if(m&&validAnswers(m[1].split("."))&&validRev(+m[3])){picks=m[1].split(".");seed=m[2];revision=+m[3];renderWorld({returning:false});return true}
 const saved=loadEdition();
 if(saved){picks=saved.answers.slice();seed=saved.seed;revision=saved.rev;renderWorld({returning:true});return true}
 return false;
}

document.addEventListener("keydown",e=>{
 if(document.body.dataset.mode!=="questions"||e.altKey||e.ctrlKey||e.metaKey||(e.target.closest&&e.target.closest("input,textarea")))return;
 const ix=+e.key-1;if(ix>=0&&ix<questions[step].answers.length){e.preventDefault();select(questions[step].answers[ix].id)}
});
window.addEventListener("hashchange",()=>{if(location.hash.startsWith("#world=")&&!restore()){picks=[];step=0;renderQ()}});
if(!window.PCP||!PCP.prng||!PAL.length){app.innerHTML='<p role="alert" style="padding:32px">The visual library is temporarily unavailable. Please reload.</p>';return}
window.PCP.front={questions,paramsOf,scoreFamilies,RENDERER,STORE,LINE};
if(!restore())renderQ();
})();
