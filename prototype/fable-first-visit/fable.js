/* Pressure Cooker Poetry — Fable first-visit prototype (PROVISIONAL, not production).
   Questionnaire -> explicit visual parameters + seed -> brief transition -> art-directed edition
   -> one Brain Candy (the DoubleSpeak Engine) -> a saved line visibly changes the edition on return.

   Rules this file keeps (docs/CANON.md D-42):
   - The questionnaire is the first screen on a fresh visit. Answers are preferences, never a diagnosis.
   - Same renderer version + seed + answers = the same edition (PCP.prng, never Math.random for layout).
   - Five doors in every edition; the hidden eye always links to /the-eye/.
   - Only owner-supplied cutouts from palette.js (generated from library/cutouts/manifest.json) appear.
   - Everything stays in this browser: localStorage only, with a visible reset.
   Direction A ("Broadside") is the full journey. Direction B ("Night Tide", ?dir=b) is the comparison,
   questionnaire to reveal only. Prototype-only controls live in the "Prototype" drawer. */
(function () {
"use strict";
const RENDERER = "fable-v1";
const STORE = "pcp-fable-edition-v1";   // {v:1, answers:[ids], seed, rev}
const LINE = "pcp-fable-line-v1";       // {v:1, text, mush, plain, chain, at}
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const qs = new URLSearchParams(location.search);
const DIR = qs.get("dir") === "b" ? "b" : "a";
document.documentElement.dataset.dir = DIR;
const app = $("#app");
const reduced = () => (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) || document.documentElement.classList.contains("no-motion");

/* ---------- 1. The four prompts: what experience the visitor wants ---------- */
const Q = [
 { key: "room", n: "01", kicker: "Room", title: "How much room should this page give you?",
   hint: "Some pages crowd you on purpose. Some leave space to think.",
   answers: [
    { id: "breathe", name: "Room to breathe", note: "Wide margins. One thing at a time.", v: { space: 0.15 } },
    { id: "between", name: "Somewhere in between", note: "A little air, a little argument.", v: { space: 0.5 } },
    { id: "elbow", name: "Elbow to elbow", note: "Crowded, loud, everything touching.", v: { space: 0.9 } } ] },
 { key: "art", n: "02", kicker: "Pictures", title: "What should the pictures do?",
   hint: "Every picture is a cutout from this site's own archive.",
   answers: [
    { id: "alone", name: "Stand alone, enormous", note: "One image, big enough to walk into.", v: { art: "alone" } },
    { id: "edges", name: "Lurk at the edges", note: "Half in the frame, half out.", v: { art: "edges" } },
    { id: "crowd", name: "Argue in a crowd", note: "Many images, shoving for space.", v: { art: "crowd" } } ] },
 { key: "arrive", n: "03", kicker: "Arrival", title: "How should it arrive?",
   hint: "This sets how the page moves. You can always tell it to hold still.",
   answers: [
    { id: "tide", name: "Slowly, like a tide", note: "Things drift in and settle.", v: { motion: "tide" } },
    { id: "slam", name: "All at once, like a slammed door", note: "Hard cuts. No warm-up.", v: { motion: "slam" } },
    { id: "flicker", name: "Flickering, like a bad signal", note: "On, off, on again.", v: { motion: "flicker" } } ] },
 { key: "ink", n: "04", kicker: "Ink", title: "Pick the ink.",
   hint: "Paper and ink set the colour of the whole edition.",
   answers: [
    { id: "bone", name: "Bone, rust and a little blue", note: "Old paper, quiet ink.", v: { ink: "bone" } },
    { id: "press", name: "Newsprint and red", note: "The underground printshop.", v: { ink: "press" } },
    { id: "night", name: "Night shift: black and acid", note: "Fluorescent under a dark sky.", v: { ink: "night" } } ] }
];
const FIXTURES = {
 airy: { label: "Fixture A: airy monument", answers: ["breathe", "alone", "tide", "bone"], seed: "fx-airy-0001" },
 dense: { label: "Fixture B: dense field", answers: ["elbow", "crowd", "slam", "press"], seed: "fx-dense-0002" }
};
const INKS = {
 bone: { name: "bone", paper: "#ece5d6", ink: "#26221e", accent: "#9c3d25", second: "#2c4a73", muted: "#5f574e" },
 press: { name: "press", paper: "#f2eee5", ink: "#121212", accent: "#c8201a", second: "#121212", muted: "#57534d" },
 night: { name: "night", paper: "#0e0f13", ink: "#efeee6", accent: "#d9f24f", second: "#ff5aa5", muted: "#a3a2ab" }
};
const MOTION_MS = { tide: 1900, slam: 950, flicker: 1400 };
/* Existing front-door title pairs (site/landing/mood.js combos), reused so no new author prose enters. */
const TITLES = {
 monument: [["THE SPACE", "BETWEEN"], ["TENDER", "MACHINERY"], ["A STRANGER", "LOGIC"], ["THE OTHER", "SIDE"], ["THE QUIET", "REVOLUTION"]],
 field: [["NOBODY'S", "PROPERTY"], ["SAY IT", "PLAIN"], ["WHO", "BENEFITS?"], ["SHOW YOUR", "WORK"], ["BEAUTIFUL", "DISORDER"], ["THE WHOLE", "WEIRD WORLD"]]
};
/* Verbatim from /about/ (site/landing/about/index.html). Flag: the site has no other canonical mission text. */
const MISSION = ["Not a machine for producing answers. A machine for multiplying possibilities.",
 "Pressure Cooker Poetry is a space for generative art, poetry, essays and learning."];
const DOORS = [
 { t: "Brain Candies", u: "/brain-candy/", d: "A playground for taking language apart." },
 { t: "My Two Cents", u: "/my-two-cents/", d: "Essays and poetry, every word as written." },
 { t: "Learning Curve", u: "/learning/", d: "Notice, investigate, imagine, act, connect." },
 { t: "Mission Statement", u: "/about/", d: "What this place is for." },
 { t: "Contact", u: "/contact/", d: "Write back." }
];
/* DoubleSpeak Engine (PROVISIONAL Brain Candy; no such machine exists yet). Phrases and floors are copied
   verbatim from S.O.F.T. (tools/brain-candy-arcade/src/data/soft.ts) so no new claims are invented. */
const RULES = {
 longer: "Make it longer. More syllables, less sting.",
 latin: "Go Latin. Swap the blunt Anglo-Saxon word for a cool Latin one.",
 noun: "Turn the verb into a noun. Actions have doers; nouns just happen.",
 agent: "Delete who did it. Passive voice, or no person at all.",
 benefit: "Make it sound like a benefit. The loss becomes an “opportunity”.",
 medical: "Borrow a clinic. Clinical words feel neutral and settled."
};
const CHAINS = [
 { id: "fired", who: "What happens to workers", floors: [["fired", ""], ["let go", "agent"], ["laid off", "agent"], ["downsized", "latin"], ["rightsized", "benefit"], ["a workforce optimization event", "noun"]] },
 { id: "evicted", who: "What a landlord does", floors: [["thrown out of their homes", ""], ["evicted", "latin"], ["displaced", "agent"], ["transitioned out of the property", "longer"], ["a tenancy realignment", "noun"]] },
 { id: "price", who: "What a company does to your bill", floors: [["we raised prices", ""], ["prices went up", "agent"], ["a price adjustment", "noun"], ["a pricing realignment", "latin"], ["enhanced value for our valued customers", "benefit"]] },
 { id: "spying", who: "What an app does with your phone", floors: [["spying on you", ""], ["tracking your activity", "longer"], ["data collection", "noun"], ["signal processing", "latin"], ["a personalized experience", "benefit"]] },
 { id: "lied", who: "What an official did at the podium", floors: [["he lied", ""], ["he misspoke", "longer"], ["mistakes were made", "agent"], ["an inaccuracy occurred", "latin"], ["a communications learning opportunity", "benefit"]] }
];

/* ---------- 2. State, storage, validation ---------- */
const PAL = (window.FABLE_PALETTE && window.FABLE_PALETTE.cutouts) || [];
const byRole = r => PAL.filter(c => c.role === r);
const byId = Object.fromEntries(PAL.map(c => [c.id, c]));
let picks = [], step = 0, edition = null, liveRoom = null, timer = null, chainIx = 0, draft = null;

function validAnswers(a) { return Array.isArray(a) && a.length === Q.length && a.every((id, i) => Q[i].answers.some(x => x.id === id)); }
function validSeed(s) { return typeof s === "string" && /^[a-z0-9-]{5,40}$/.test(s); }
function readJSON(key) { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { drop(key); return null; } }
function drop(key) { try { localStorage.removeItem(key); } catch (e) { /* storage blocked: nothing to drop */ } }
function write(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; } }
function loadEdition() {
 const x = readJSON(STORE);
 if (!x) return null;
 if (x.v !== 1 || !validAnswers(x.answers) || !validSeed(x.seed) || !Number.isInteger(x.rev) || x.rev < 0 || x.rev > 999) { drop(STORE); return null; }
 return { answers: x.answers.slice(), seed: x.seed, rev: x.rev };
}
function cleanLine(s) { return String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 90); }
function loadLine() {
 const x = readJSON(LINE);
 if (!x) return null;
 const text = cleanLine(x.text), chain = CHAINS.find(c => c.id === x.chain);
 if (x.v !== 1 || text.length < 2 || !chain || typeof x.at !== "string" || !/^\d{4}-\d\d-\d\d$/.test(x.at)) { drop(LINE); return null; }
 return { text, chain, at: x.at };
}
function freshSeed() { const b = new Uint32Array(2); crypto.getRandomValues(b); return (b[0].toString(36) + "-" + b[1].toString(36)).slice(0, 20); }

/* ---------- 3. Answers -> a small set of visual parameters ---------- */
function paramsOf(answers) {
 const v = {};
 answers.forEach((id, i) => Object.assign(v, Q[i].answers.find(a => a.id === id).v));
 const grammar = v.art === "crowd" ? "field" : v.art === "alone" ? "monument" : (v.space >= 0.5 ? "field" : "monument");
 const count = grammar === "monument" ? (v.art === "alone" ? 1 : 3) : (v.art === "crowd" ? Math.round(5 + v.space * 4) : 5);
 return {
  grammar, count, space: v.space, art: v.art, motion: v.motion, ink: INKS[v.ink],
  gutter: Math.round(6 + (1 - v.space) * 58),              // px between modules: 55 airy, 35 middle, 12 dense
  heroScale: v.art === "alone" ? 1 : v.art === "edges" ? 0.62 : 0.45,
  titleScale: grammar === "monument" ? 0.55 + (1 - v.space) * 0.25 : 0.9 + v.space * 0.35,
  enterMs: MOTION_MS[v.motion]
 };
}
function why(answers, P) {
 const n = i => Q[i].answers.find(a => a.id === answers[i]).name;
 return [
  [n(0), P.gutter + "px between every module" + (P.grammar === "monument" ? "; the title gets a column to itself" : "; doors and pictures touch")],
  [n(1), P.count === 1 ? "one cutout, scaled to the full height of the page" : P.count + " cutouts that split the doors into a field"],
  [n(2), P.motion === "tide" ? "pieces drift in over " + (P.enterMs / 1000).toFixed(1) + " s and keep swaying" : P.motion === "slam" ? "pieces cut in hard, 40 ms apart" : "pieces flicker on in steps"],
  [n(3), "paper " + P.ink.paper + ", ink " + P.ink.ink + ", accent " + P.ink.accent]
 ];
}
function rngFor(ed, salt) { return window.PCP.prng.makeRng([RENDERER, ed.seed, ed.answers.join("."), ed.rev, salt || ""].join("|")); }

/* ---------- 4. Flow ---------- */
function detach() { if (liveRoom) { liveRoom.detach(); liveRoom = null; } if (timer) { clearTimeout(timer); timer = null; } }
function setMode(m) { document.body.dataset.mode = m; }
function focusMain() { const h = app.querySelector("h1, h2"); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); } }

function start() {
 const fx = FIXTURES[qs.get("fixture")];
 if (fx) { edition = { answers: fx.answers.slice(), seed: fx.seed, rev: 0 }; picks = fx.answers.slice(); if (DIR === "a") write(STORE, { v: 1, ...edition }); return transition(); }
 const h = /^#e=([a-z.]+)~([a-z0-9-]{5,40})~(\d{1,3})$/.exec(location.hash);
 if (h && validAnswers(h[1].split("."))) { edition = { answers: h[1].split("."), seed: h[2], rev: +h[3] }; picks = edition.answers.slice(); return reveal({ returning: false }); }
 const saved = DIR === "a" ? loadEdition() : null;
 if (saved) { edition = saved; picks = saved.answers.slice(); return reveal({ returning: true }); }
 renderQ();
}

function renderQ() {
 detach(); setMode("questions"); step = Math.max(0, Math.min(Q.length - 1, step));
 (DIR === "b" ? renderQB : renderQA)();
 app.querySelectorAll("[data-answer]").forEach(b => b.addEventListener("click", () => choose(b.dataset.answer)));
 const back = $("#q-back"); if (back) back.addEventListener("click", () => { if (step) { step--; picks.length = step; renderQ(); } });
 const first = app.querySelector("[data-answer]"); if (first && step > 0) first.focus({ preventScroll: true });
}
function choose(id) {
 if (!Q[step].answers.some(a => a.id === id)) return;
 picks[step] = id; picks.length = step + 1;
 if (step < Q.length - 1) { step++; renderQ(); return; }
 edition = { answers: picks.slice(), seed: freshSeed(), rev: 0 };
 if (DIR === "a") write(STORE, { v: 1, ...edition });
 transition();
}

/* A tiny diagram on each answer, so the visitor sees what the choice will do before choosing. */
function glyph(q, a) {
 const s = (b) => '<svg class="glyph" viewBox="0 0 48 32" aria-hidden="true" focusable="false">' + b + "</svg>";
 if (q === "room") return s(a === "breathe" ? '<rect x="2" y="2" width="44" height="28" class="g-frame"/><rect x="28" y="7" width="12" height="18" class="g-fill"/>' :
  a === "between" ? '<rect x="2" y="2" width="44" height="28" class="g-frame"/><rect x="7" y="7" width="15" height="18" class="g-fill"/><rect x="26" y="7" width="15" height="18" class="g-fill"/>' :
  '<rect x="2" y="2" width="44" height="28" class="g-frame"/>' + [4, 14, 24, 34].map(x => '<rect x="' + x + '" y="4" width="9" height="11" class="g-fill"/><rect x="' + x + '" y="17" width="9" height="11" class="g-fill"/>').join(""));
 if (q === "art") return s(a === "alone" ? '<path d="M16 30 C16 12 22 3 28 3 C34 3 38 14 36 30Z" class="g-fill"/>' :
  a === "edges" ? '<rect x="2" y="2" width="44" height="28" class="g-frame"/><circle cx="3" cy="22" r="9" class="g-fill"/><circle cx="46" cy="6" r="7" class="g-fill"/>' :
  '<circle cx="9" cy="12" r="6" class="g-fill"/><rect x="17" y="4" width="10" height="16" class="g-fill"/><circle cx="35" cy="10" r="7" class="g-fill"/><rect x="5" y="20" width="14" height="10" class="g-fill"/><path d="M24 30 L32 18 L40 30Z" class="g-fill"/>');
 if (q === "arrive") return s(a === "tide" ? '<path d="M2 20 C10 12 16 28 24 20 S38 12 46 20" class="g-line"/>' :
  a === "slam" ? '<path d="M2 26 H20 V6 H28 V26 H46" class="g-line"/>' :
  '<path d="M2 16 H8 M12 16 H14 M18 16 H26 M30 16 H31 M35 16 H46" class="g-line"/>');
 const ink = INKS[a];
 return s('<rect x="2" y="4" width="28" height="24" fill="' + ink.paper + '" stroke="currentColor" stroke-width="1"/><rect x="18" y="10" width="14" height="14" fill="' + ink.ink + '"/><circle cx="38" cy="16" r="8" fill="' + ink.accent + '"/>');
}

/* ---------- 5A. Direction A "Broadside": questionnaire ---------- */
function renderQA() {
 const q = Q[step];
 app.innerHTML =
 '<section class="qa" aria-labelledby="q-title">' +
  '<div class="qa-head"><span class="qa-count" aria-label="Question ' + (step + 1) + ' of ' + Q.length + '"><b>' + q.n + '</b>/0' + Q.length + '</span>' +
   '<span class="qa-rule" aria-hidden="true">' + Q.map((_, i) => '<i class="' + (i < step ? "done" : i === step ? "now" : "") + '"></i>').join("") + '</span>' +
   '<span class="qa-kicker">' + esc(q.kicker) + '</span></div>' +
  '<div class="qa-body">' +
   '<div class="qa-copy">' + (step === 0 ? '<p class="qa-lede">Before anything is built, tell the press what kind of page you want. Four choices. Preferences, not a profile.</p>' : "") +
    '<h1 id="q-title" class="qa-title">' + esc(q.title) + '</h1><p class="qa-hint">' + esc(q.hint) + '</p></div>' +
   '<figure class="qa-scrap" aria-hidden="true"><img src="' + esc((byId["own-lz-245-09"] || {}).src || "") + '" alt=""></figure>' +
   '<div class="qa-slips" role="group" aria-labelledby="q-title">' + q.answers.map((a, i) =>
    '<button type="button" class="slip' + (picks[step] === a.id ? " is-picked" : "") + '" data-answer="' + a.id + '" style="--tilt:' + [-1.2, 0.8, -0.5][i] + 'deg">' +
     '<span class="slip-key" aria-hidden="true">' + (i + 1) + '</span><span class="slip-text"><strong>' + esc(a.name) + '</strong><small>' + esc(a.note) + '</small></span>' + glyph(q.key, a.id) + '</button>').join("") + '</div>' +
  '</div>' +
  '<div class="qa-foot"><button type="button" id="q-back" class="qa-back"' + (step ? "" : " disabled") + '>← Back</button>' +
   '<span>Press 1, 2 or 3. Nothing leaves this browser.</span></div>' +
 '</section>';
}

/* ---------- 5B. Direction B "Night Tide": questionnaire (comparison) ---------- */
function renderQB() {
 const q = Q[step];
 app.innerHTML =
 '<section class="qb" aria-labelledby="q-title">' +
  '<div class="qb-tide" aria-hidden="true" style="--rise:' + ((step + 1) / Q.length * 100) + '%"></div>' +
  '<p class="qb-n">' + q.n + ' — ' + esc(q.kicker) + '</p>' +
  '<h1 id="q-title" class="qb-title">' + esc(q.title) + '</h1>' +
  '<p class="qb-hint">' + esc(q.hint) + '</p>' +
  '<ol class="qb-list" role="group" aria-labelledby="q-title">' + q.answers.map((a, i) =>
   '<li><button type="button" class="qb-answer" data-answer="' + a.id + '"><span class="qb-roman" aria-hidden="true">' + ["i", "ii", "iii"][i] + '.</span><span><strong>' + esc(a.name) + '</strong><small>' + esc(a.note) + '</small></span></button></li>').join("") + '</ol>' +
  '<div class="qb-foot"><button type="button" id="q-back" class="qb-back"' + (step ? "" : " disabled") + '>← back</button><span>' + (step + 1) + ' of ' + Q.length + ' · keys 1–3</span></div>' +
 '</section>';
}

/* ---------- 6. Transition ---------- */
function transition() {
 detach(); setMode("transition");
 const P = paramsOf(edition.answers), names = edition.answers.map((id, i) => Q[i].answers.find(a => a.id === id).name);
 const ms = reduced() ? 400 : P.enterMs;
 if (DIR === "b") {
  app.innerHTML = '<section class="tb motion-' + P.motion + '" role="status" aria-live="polite" style="--ms:' + ms + 'ms"><div class="tb-lid tb-top" aria-hidden="true"></div><div class="tb-lid tb-bot" aria-hidden="true"></div>' +
   '<p class="tb-line">Opening edition <b>' + esc(edition.seed) + '</b></p></section>';
 } else {
  app.innerHTML = '<section class="press motion-' + P.motion + ' ink-' + P.ink.name + '" role="status" aria-live="polite" style="--ms:' + ms + 'ms">' +
   '<p class="press-kicker">Setting type · edition <b>' + esc(edition.seed) + '</b></p>' +
   '<ol class="press-slips">' + names.map((n, i) => '<li style="--i:' + i + '">' + esc(n) + '</li>').join("") + '</ol>' +
   '<p class="press-stamp" aria-hidden="true">PRESSED</p><p class="visually-hidden">Building your edition.</p></section>';
 }
 timer = setTimeout(() => { timer = null; reveal({ returning: false }); }, ms);
}

/* ---------- 7. Reveal ---------- */
function reveal(opt) {
 detach(); setMode("edition");
 const P = paramsOf(edition.answers), line = DIR === "a" ? loadLine() : null;
 const html = DIR === "b" ? editionB(P) : editionA(P, line, opt && opt.returning);
 app.innerHTML = html;
 wireEdition(P);
 try { history.replaceState(null, "", location.pathname + location.search.replace(/([?&])fixture=[^&]*&?/, "$1").replace(/[?&]$/, "") + "#e=" + edition.answers.join(".") + "~" + edition.seed + "~" + edition.rev); } catch (e) { /* fine */ }
 focusMain();
}

function pickCutouts(P, r) {
 const tone = c => P.ink.name === "night" ? c.dark * 0.2 + c.colorful : P.ink.name === "bone" ? (1 - c.sat) + c.dark * 0.5 : c.dark + (1 - c.colorful) * 0.4;
 const weighted = (list, n) => { const pool = list.slice(), out = []; while (out.length < n && pool.length) { const c = r.weighted(pool, pool.map(x => Math.pow(0.3 + tone(x), 2))); out.push(c); pool.splice(pool.indexOf(c), 1); } return out; };
 const hero = weighted(byRole("hero").filter(c => (c.inks || []).includes(P.ink.name)), 1)[0] || byRole("hero")[0];
 const crowd = weighted(byRole("crowd"), Math.max(0, P.count - 1));
 const letters = r.shuffle(byRole("letter").filter(l => !Object.values(window.FABLE_PALETTE.doorLetter).includes(l.id)));
 const eye = r.pick(byRole("eye"));
 return { hero, crowd, letters, eye };
}
function img(c, cls, extra) { return '<img class="stage-art ' + (cls || "") + '" src="' + esc(c.src) + '" alt="' + esc(c.label) + '" data-id="' + esc(c.id) + '" draggable="false"' + (extra || "") + ">"; }
function eyeLink(c, x, y) { return '<a class="secret-eye" href="/the-eye/" aria-label="The hidden eye: open the secret page" style="--ex:' + x + '%;--ey:' + y + '%"><img src="' + esc(c.src) + '" alt=""></a>'; }
function masthead(P) {
 return '<header class="ed-mast"><a class="ed-brand" href="/">Pressure Cooker Poetry</a>' +
  '<nav class="ed-doors" aria-label="Main destinations">' + DOORS.map(d => '<a href="' + d.u + '">' + d.t + "</a>").join("") + "</nav>" +
  '<span class="ed-no">Edition ' + esc(edition.seed) + "</span></header>";
}
function controls() {
 return '<div class="ed-actions"><button type="button" id="remix" class="act-main">Cut it again</button><button type="button" id="change">Change my answers</button>' +
  '<button type="button" id="hold">Hold still</button><button type="button" id="hear">Let it hear you</button></div>';
}
function marginA(line) {
 if (!line) return '<aside class="ed-margin is-empty" aria-label="Margin"><p class="margin-empty">This margin is blank. Say one thing plainly in the DoubleSpeak Engine below and it will hold your line.</p></aside>';
 const mush = line.chain.floors[line.chain.floors.length - 1][0];
 const rep = Array.from({ length: 4 }, (_, i) => '<span class="m-rep" aria-hidden="true">' + esc(line.text) + "</span>").join("");
 return '<aside class="ed-margin is-annotated" aria-label="Your margin">' +
  '<p class="margin-why">Your line from the DoubleSpeak Engine now holds this margin. It lives only in this browser.</p>' +
  '<div class="margin-strip"><s class="m-mush">' + esc(mush) + '</s><span class="m-arrow" aria-hidden="true">↓</span><strong class="m-line">“' + esc(line.text) + '”</strong>' +
  '<span class="m-meta">— you, ' + esc(line.at) + "</span>" + rep + "</div></aside>";
}
function editionA(P, line, returning) {
 const r = rngFor(edition), art = pickCutouts(P, r), title = r.pick(TITLES[P.grammar]);
 const side = r.pick(["left", "right"]), tilt = (r.next() * 6 - 3).toFixed(1);
 const style = "--paper:" + P.ink.paper + ";--ink:" + P.ink.ink + ";--accent:" + P.ink.accent + ";--second:" + P.ink.second + ";--muted:" + P.ink.muted +
  ";--gutter:" + P.gutter + "px;--title-scale:" + P.titleScale.toFixed(2) + ";--hero-scale:" + P.heroScale + ";--enter:" + P.enterMs + "ms;--tilt:" + tilt + "deg";
 const welcome = returning ? '<p class="ed-welcome" role="status">Welcome back. This is the edition you made' + (line ? ", with your line in the margin." : ".") + "</p>" : "";
 const colophon = '<p class="ed-colophon">' + edition.answers.map((id, i) => esc(Q[i].answers.find(a => a.id === id).name)).join(" · ") + "</p>";
 const missionBlock = '<blockquote class="ed-mission" cite="/about/"><p>' + esc(MISSION[0]) + "</p><p>" + esc(MISSION[1]) + '</p><footer><a href="/about/">Mission Statement →</a></footer></blockquote>';
 const whyBlock = '<details class="ed-why"><summary>How your answers set this page</summary><dl>' + why(edition.answers, P).map(([a, b]) => "<dt>" + esc(a) + "</dt><dd>" + esc(b) + "</dd>").join("") +
  '<dt>Seed</dt><dd>' + esc(edition.seed) + " (renderer " + RENDERER + ', revision ' + edition.rev + '). Same seed and answers, same page.</dd></dl></details>';
 let body;
 if (P.grammar === "monument") {
  const edges = art.crowd.map((c, i) => '<span class="edge-piece edge-' + i + '" style="--d:' + (i + 1) + '">' + img(c, "edge-art") + "</span>").join("");
  const scrap = P.count > 1 ? art.letters[0] : null;   // "Stand alone" means alone: no lettering scrap
  body = '<div class="ed-body ed-monument hero-' + side + '">' + marginA(line) +
   '<section class="ed-copy">' + welcome + '<p class="ed-kicker">A living edition, pressed for one reader</p>' +
    '<h1 class="ed-title"><span>' + esc(title[0]) + '</span> <em>' + esc(title[1].toLowerCase()) + "</em></h1>" + colophon + missionBlock +
    '<nav class="ed-index" aria-label="Contents"><ol>' + DOORS.map((d, i) => '<li><a href="' + d.u + '"><span class="ix-n">' + String(i + 1).padStart(2, "0") + '</span><span class="ix-t">' + d.t + '</span><span class="ix-d">' + d.d + "</span></a></li>").join("") + "</ol></nav>" +
    controls() + whyBlock + "</section>" +
   '<figure class="ed-stage room" aria-label="Interactive cutout composition. Drag the pictures.">' +
    '<span class="stage-ground" aria-hidden="true"></span>' +
    '<span class="hero-piece">' + img(art.hero, "hero-art") + "</span>" + edges +
    (scrap ? '<span class="scrap-piece">' + img(scrap, "scrap-art") + "</span>" : "") +
    eyeLink(art.eye, side === "left" ? 72 + r.int(0, 14) : 6 + r.int(0, 14), 6 + r.int(0, 22)) + "</figure></div>";
 } else {
  // Field: doors and figures share one dense grid. Figures sit between doors and divide them; found lettering heads two doors.
  const doorLetter = window.FABLE_PALETTE.doorLetter, cells = [];
  const doorCell = (d, i) => {
   const L = byId[doorLetter[d.u]] || art.letters[i + 1];
   return '<a class="cell door-cell span-' + r.pick([3, 4, 4]) + '" href="' + d.u + '" style="--d:' + i + '"><span class="door-letter">' + (L ? '<img src="' + esc(L.src) + '" alt="">' : "") + '</span><span class="door-t">' + d.t + '</span><span class="door-d">' + d.d + '</span><span class="door-go" aria-hidden="true">↗</span></a>';
  };
  const artCell = (c, i) => '<span class="cell art-cell span-' + r.pick([2, 2, 3]) + '" style="--d:' + (i + 5) + ';--r:' + (r.next() * 10 - 5).toFixed(1) + 'deg">' + img(c, "field-art") + "</span>";
  const queue = r.shuffle(art.crowd.slice(1));
  const per = Math.ceil(queue.length / DOORS.length);   // spread the figures evenly so they divide every door
  DOORS.forEach((d, i) => { cells.push(doorCell(d, i)); for (let k = 0; k < per && queue.length; k++) cells.push(artCell(queue.shift(), i)); });
  const eyeAt = 1 + r.int(0, cells.length - 2);
  cells.splice(eyeAt, 0, '<span class="cell eye-cell">' + eyeLink(art.eye, 20 + r.int(0, 50), 15 + r.int(0, 40)) + "</span>");
  body = '<div class="ed-body ed-field">' + marginA(line) +
   '<section class="ed-copy field-head">' + welcome + '<p class="ed-kicker">A living edition, pressed for one reader</p>' +
    '<h1 class="ed-title">' + [title[0], title[1]].join(" ").split(" ").map((w, i) => '<span class="strip" style="--s:' + (r.next() * 4 - 2).toFixed(1) + 'deg;--i:' + i + '">' + esc(w) + "</span>").join(" ") + "</h1>" + colophon + "</section>" +
   '<figure class="field-hero room" aria-label="Interactive cutout composition. Drag the pictures.">' + img(art.crowd[0] || art.hero, "field-lead") + "</figure>" +
   '<div class="field-mission">' + missionBlock + controls() + "</div>" +
   '<nav class="field-grid room" aria-label="Main destinations, divided by cutouts">' + cells.join("") + "</nav>" + whyBlock + "</div>";
 }
 return '<div class="ed ed-a grammar-' + P.grammar + " motion-" + P.motion + " ink-" + P.ink.name + '" data-grammar="' + P.grammar + '" data-seed="' + esc(edition.seed) + '" style="' + style + '">' +
  masthead(P) + body + candyA(line) + footerA() + "</div>";
}
function footerA() { return '<footer class="ed-foot"><span>No tracking, no account. Your answers and your line stay in this browser.</span><button type="button" id="reset">Reset my edition</button></footer>'; }

/* ---------- 8. Brain Candy: the DoubleSpeak Engine (PROVISIONAL) ---------- */
function candyA(line) {
 const c = CHAINS[chainIx % CHAINS.length], mush = c.floors[c.floors.length - 1][0];
 return '<section class="candy" id="doublespeak" aria-labelledby="ds-title">' +
  '<div class="candy-head"><p class="candy-kicker">Brain Candy · prototype machine</p><h2 id="ds-title">The DoubleSpeak Engine</h2>' +
  '<p>Official language softens things until nobody did anything. Take one phrase back down to plain words.</p></div>' +
  '<div class="candy-machine"><p class="ds-who">' + esc(c.who) + '</p><p class="ds-mush">“' + esc(mush) + '”</p>' +
  '<form id="ds-form" class="ds-form" novalidate><label for="ds-input">Say it plainly</label><div class="ds-row"><input id="ds-input" name="line" maxlength="90" autocomplete="off" spellcheck="true" placeholder="what actually happened?" value="' + esc(draft && draft.chain === c.id ? draft.text : "") + '">' +
  '<button type="submit">Run it back down</button></div><p class="ds-msg" id="ds-msg" aria-live="polite"></p></form>' +
  '<div id="ds-reveal" class="ds-reveal" hidden></div>' +
  '<div class="ds-tools"><button type="button" id="ds-next">Another phrase</button>' + (line ? '<span class="ds-saved">Saved line: “' + esc(line.text) + '”</span>' : "") + "</div></div></section>";
}
function wireCandy() {
 const form = $("#ds-form"); if (!form) return;
 const c = CHAINS[chainIx % CHAINS.length];
 form.addEventListener("submit", e => {
  e.preventDefault();
  const text = cleanLine($("#ds-input").value), msg = $("#ds-msg");
  if (text.length < 2) { msg.textContent = "Write a few plain words first."; $("#ds-input").focus(); return; }
  draft = { chain: c.id, text };
  const floors = c.floors.slice().reverse();
  const out = $("#ds-reveal");
  out.innerHTML = '<ol class="ds-floors">' + floors.map((f, i) => '<li style="--i:' + i + '"><span class="f-text">' + esc(f[0]) + '</span><span class="f-rule">' + (f[1] ? esc(RULES[f[1]]) : "Ground floor: the plain word.") + "</span></li>").join("") +
   '<li class="f-you" style="--i:' + floors.length + '"><span class="f-text">“' + esc(text) + '”</span><span class="f-rule">Yours.</span></li></ol>' +
   '<div class="ds-save"><button type="button" id="ds-save" class="act-main">Save this line to my edition</button><span>Saving is optional. It stays in this browser and you can reset it.</span></div>';
  out.hidden = false; msg.textContent = "Every floor above the ground hides who did it. Yours does not.";
  $("#ds-save").addEventListener("click", () => {
   const at = new Date().toISOString().slice(0, 10);
   if (!write(LINE, { v: 1, text, chain: c.id, at })) { msg.textContent = "This browser blocked saving. Nothing was stored."; return; }
   draft = null;
   reveal({ returning: false });
   const m = $(".ed-margin"); if (m) { m.scrollIntoView({ block: "center", behavior: reduced() ? "auto" : "smooth" }); m.setAttribute("tabindex", "-1"); m.focus({ preventScroll: true }); }
  });
 });
 $("#ds-next").addEventListener("click", () => { chainIx++; const sec = $("#doublespeak"); sec.outerHTML = candyA(loadLine()); wireCandy(); $("#ds-input").focus({ preventScroll: true }); });
}

/* ---------- 9. Direction B "Night Tide": edition (comparison, reveal only) ---------- */
function editionB(P) {
 const r = rngFor(edition, "b"), art = pickCutouts(P, r), title = r.pick(TITLES[P.grammar]);
 const style = "--paper:" + P.ink.paper + ";--ink:" + P.ink.ink + ";--accent:" + P.ink.accent + ";--muted:" + P.ink.muted + ";--gutter:" + P.gutter + "px;--enter:" + P.enterMs + "ms";
 const spine = P.grammar === "monument"
  ? '<span class="b-hero">' + img(art.hero, "b-art") + "</span>"
  : '<div class="b-wall">' + [art.hero].concat(art.crowd).map((c, i) => '<span class="b-tile" style="--d:' + i + '">' + img(c, "b-art") + "</span>").join("") + "</div>";
 return '<div class="ed ed-b grammar-' + P.grammar + " motion-" + P.motion + " ink-" + P.ink.name + '" data-grammar="' + P.grammar + '" data-seed="' + esc(edition.seed) + '" style="' + style + '">' +
  '<header class="b-mast"><a href="/">Pressure Cooker Poetry</a><span>Edition ' + esc(edition.seed) + "</span></header>" +
  '<section class="b-open"><h1 class="b-title">' + esc(title[0].toLowerCase()) + "<br><em>" + esc(title[1].toLowerCase()) + '</em></h1><p class="b-mission">' + esc(MISSION[0]) + "</p></section>" +
  '<figure class="b-stage room" aria-label="Interactive cutout composition">' + spine + eyeLink(art.eye, 8 + r.int(0, 80), 4 + r.int(0, 20)) + "</figure>" +
  '<nav class="b-band" aria-label="Main destinations">' + DOORS.map(d => '<a href="' + d.u + '">' + d.t + "</a>").join('<span aria-hidden="true">/</span>') + "</nav>" +
  '<div class="b-actions">' + controls() + "</div>" +
  '<p class="b-note">Direction B is a comparison of the questionnaire and reveal. <a href="?fixture=' + (P.grammar === "monument" ? "airy" : "dense") + '">See this fixture in Direction A</a>.</p></div>';
}

/* ---------- 10. Wiring: alive art, controls, reset ---------- */
function wireEdition(P) {
 const rooms = [...app.querySelectorAll(".room")];
 if (window.PCP && PCP.alive && rooms.length) {
  PCP.assets = PAL.map(c => ({ id: c.id, src: c.src, emo: c.emo, label: c.label }));
  const handles = rooms.map(room => PCP.alive.attach(room, { assets: [], seed: edition.seed + "|" + edition.rev }));
  liveRoom = { detach() { handles.forEach(h => h.detach()); } };
 }
 const hold = $("#hold"), hear = $("#hear");
 if (hold && window.PCP && PCP.alive) { const label = () => hold.textContent = PCP.alive.isStill() ? "Let it move" : "Hold still"; label(); hold.onclick = () => { PCP.alive.still(!PCP.alive.isStill()); document.documentElement.classList.toggle("no-motion", PCP.alive.isStill()); label(); }; document.documentElement.classList.toggle("no-motion", PCP.alive.isStill()); }
 if (hear && window.PCP && PCP.alive) hear.onclick = async () => { try { if (PCP.alive.signals.hearing) { PCP.alive.deafen(); hear.textContent = "Let it hear you"; } else { hear.textContent = "Listening…"; await PCP.alive.listen(); hear.textContent = "Stop listening"; } } catch (e) { hear.textContent = "Microphone unavailable"; } };
 const remix = $("#remix"); if (remix) remix.onclick = () => { edition.rev++; if (DIR === "a") write(STORE, { v: 1, ...edition }); reveal({ returning: false }); scrollTo(0, 0); };
 const change = $("#change"); if (change) change.onclick = () => { step = 0; picks = []; renderQ(); scrollTo(0, 0); };
 const reset = $("#reset"); if (reset) reset.onclick = resetAll;
 wireCandy();
}
function resetAll() { drop(STORE); drop(LINE); edition = null; draft = null; picks = []; step = 0; history.replaceState(null, "", location.pathname + (DIR === "b" ? "?dir=b" : "")); renderQ(); scrollTo(0, 0); }

/* ---------- 11. Prototype drawer (never ships) ---------- */
function drawer() {
 const d = document.createElement("details"); d.className = "proto";
 const base = location.pathname;
 d.innerHTML = '<summary>Prototype</summary><div class="proto-body"><p>Replay a fixture (fixed answers + seed):</p>' +
  Object.entries(FIXTURES).map(([k, f]) => '<a href="' + base + "?fixture=" + k + (DIR === "b" ? "&dir=b" : "") + '">' + esc(f.label) + "</a>").join("") +
  '<p>Direction:</p><a href="' + base + '">A · Broadside (chosen)</a><a href="' + base + '?dir=b">B · Night Tide (comparison)</a>' +
  '<button type="button" id="proto-reset">Reset local edition + line</button></div>';
 document.body.append(d);
 d.querySelector("#proto-reset").onclick = () => { resetAll(); d.open = false; };
}

document.addEventListener("keydown", e => {
 if (document.body.dataset.mode !== "questions" || e.altKey || e.ctrlKey || e.metaKey || (e.target.closest && e.target.closest("input,textarea"))) return;
 const ix = +e.key - 1; if (ix >= 0 && ix < Q[step].answers.length) { e.preventDefault(); choose(Q[step].answers[ix].id); }
});
if (!window.PCP || !PCP.prng || !PAL.length) { app.innerHTML = '<p role="alert">The prototype could not load its library. Run python3 site/tools/build.py, then the preview server.</p>'; return; }
window.FABLE = { Q, FIXTURES, paramsOf, RENDERER, STORE, LINE };
drawer();
start();
})();
