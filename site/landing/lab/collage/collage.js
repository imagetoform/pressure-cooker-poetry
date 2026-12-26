/* Torn-paper homepage. Every load draws a new paste-up from a seed; #name in the address replays one. */
(() => {
"use strict";
const $ = id => document.getElementById(id);
const root = document.documentElement;
const pool = window.PCP.vectorPool;                       // [id, width, height, role]
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const INK = {paper: "#f6f2ea", kraft: "#ecdcc4", ink: "#0e0c16", pink: "#ff2ba1", yellow: "#ffd42a", orange: "#ff7b1c",
             purple: "#6a35e6", teal: "#0a9096", blue: "#1f5fdb", red: "#ec2f2b", lime: "#d8ff17"};
const GRIT = {dark: "url(grit-dark.webp)", light: "url(grit-light.webp)"};
let writing = [], seed = "", r;

/* ---------- the rooms: each box is a page ---------- */
const ROOMS = [
  {name: "Poems", url: "/poems/", about: "Every poem, every word as written.", poem: true, tags: [["All the poems", "/poems/"]]},
  {name: "Essays", url: "/essays/", about: "Arguments with their sources printed underneath.",
   say: [["Grimoire,", "Grammar,", "Glamour"], ["The Mailman", "and the", "Drill Sergeant"]],
   tags: [["Grimoire, Grammar, Glamour", "/essays/grimoire-grammar-glamour/"], ["The Mailman", "/essays/mailman-and-drill-sergeant/"]]},
  {name: "Brain Candies", url: "/brain-candy/", about: "Word games that take language apart so you can see how it works.",
   say: [["chew", "on this", "sentence"], ["please play", "with your", "words"], ["language", "is a toy", "with teeth"]], tags: [["Open the arcade", "/brain-candy/"]]},
  {name: "The Spin Cycle", url: "/brain-candy/spin-cycle/", about: "Launder a company's dirty truth, then learn to spot the stains.",
   say: [["dirty truth in,", "clean story", "out"], ["mistakes", "were made", "by nobody"]], tags: [["Play it", "/brain-candy/spin-cycle/"]]},
  {name: "My Two Cents", url: "/my-two-cents/", about: "The poems and the arguments, together in one place.",
   say: [["inconvenient", "forms of", "thought"], ["keep", "the change"]], tags: [["Essays", "/essays/"], ["Poems", "/poems/"]]},
  {name: "Learning Curve", url: "/learning/", about: "Five ways to get unstuck, in any order you like.",
   say: [["who", "benefits", "from that?"], ["follow", "the evidence"], ["what would", "change", "your mind?"]], tags: [["Start with a question", "/learning/"]]},
  {name: "The Food Bank", url: "/food-bank/", about: "Free places to learn things. Anything partly paywalled says so.",
   say: [["take what", "you need"], ["knowledge", "without", "the bill"]], tags: [["Browse the shelves", "/food-bank/"]]},
  {name: "Mission Statement", url: "/about/", about: "What this place is for, and what it will never ask of you.",
   say: [["not a machine", "for producing", "answers"], ["a machine for", "multiplying", "possibilities"]], tags: [["Read the mission", "/about/"]]},
  {name: "Contact", url: "/contact/", about: "Argue with an essay, catch a mistake, send a poem. A real person reads it.",
   say: [["talk", "back"], ["send the poem", "you've been", "sitting on"]], tags: [["Say it", "/contact/"]]}
];
const SCHEMES = [["purple", "pink", "ink"], ["teal", "yellow", "ink"], ["orange", "pink", "yellow"], ["ink", "purple", "pink"], ["yellow", "ink", "orange"],
                 ["blue", "orange", "ink"], ["pink", "ink", "yellow"], ["red", "yellow", "ink"], ["kraft", "teal", "pink"]];
const TAGS = ["#b3126c", "#5b2bd0", "#07686d", "#1a50bd", "#8a4300", "#18692a"];

/* ---------- tearing ---------- */
const f = n => n.toFixed(1);
const jag = a => (r.next() + r.next() - 1) * a;
// A strip or band: straight-ish sides measured in px from each edge, so the tear stays the same size at any width.
function strip(depth, steps, inset) {
  const at = (n, far) => far ? `calc(100% - ${f(n)}px)` : `${f(n)}px`;
  const side = n => Array.from({length: n}, () => inset + r.next() * depth);
  const t = side(steps), b = side(steps), p = [], x = i => f(i * 100 / (steps - 1));
  t.forEach((d, i) => p.push(`${i ? i === steps - 1 ? at(d, 1) : x(i) + "%" : at(d)} ${at(d)}`));
  [.33, .66].forEach(y => p.push(`${at(inset + r.next() * depth, 1)} ${y * 100}%`));
  b.forEach((d, j) => { const i = steps - 1 - j; p.push(`${i ? i === steps - 1 ? at(d, 1) : x(i) + "%" : at(d)} ${at(d, 1)}`); });
  [.66, .33].forEach(y => p.push(`${at(inset + r.next() * depth)} ${y * 100}%`));
  return `polygon(${p.join()})`;
}
const tornStrip = len => { const n = Math.max(9, Math.min(60, len * 3)); return `--p:${strip(3.2, n, 0)};--q:${strip(3, n, 2.4)}`; };
// A sheet: corner points in %, each side roughened by halving.
function rough(pts, amp) {
  let p = pts;
  for (let k = 0; k < 5; k++, amp *= .56) p = p.flatMap((a, i) => { const b = p[(i + 1) % p.length]; return [a, [(a[0] + b[0]) / 2 + jag(amp), (a[1] + b[1]) / 2 + jag(amp * 1.5)]]; });
  return p;
}
const poly = p => `polygon(${p.map(a => f(a[0]) + "% " + f(a[1]) + "%").join()})`;
function sheet(pts, color, edge = .5) {
  const p = rough(pts, 7), cx = pts.reduce((s, a) => s + a[0], 0) / pts.length, cy = pts.reduce((s, a) => s + a[1], 0) / pts.length;
  const q = p.map(([x, y]) => { const d = Math.hypot(x - cx, y - cy) || 1, k = edge * (.4 + r.next() * 1.5); return [x - (x - cx) / d * k, y - (y - cy) / d * k * 2]; });
  const grit = color === "ink" ? GRIT.light : GRIT.dark;
  return `<i class="sheet" style="--p:${poly(p)};--q:${poly(q)};--c:${INK[color]};--grit:${grit};--at:${r.int(0, 600)}px ${r.int(0, 600)}px"></i>`;
}
const word = (t, color, i, tilt = 3) => `<span class="strip" data-n="${t.length}" style="${tornStrip(t.length)};--c:${INK[color]};--r:${f(jag(tilt))}deg;--i:${i}">${esc(t)}</span>`;
function bursts(color, style) {
  const a = [[8, 46, 0, 14], [30, 38, 34, 0], [48, 52, 82, 22]];
  return `<svg class="scrawl" viewBox="0 0 84 54" style="${style}" stroke="${INK[color]}" stroke-width="7">${a.map(l => `<path d="M${l[0]} ${l[1]}L${l[2]} ${l[3]}"/>`).join("")}</svg>`;
}
function scrawl(color, style) {
  let d = "M0 40", x = 0;
  for (let i = 0; i < 9; i++) { x += 12; d += `L${x + r.int(6, 16)} ${r.int(0, 12)}L${x - 2} ${r.int(44, 62)}`; }
  return `<svg class="scrawl" viewBox="0 0 124 62" style="${style}" stroke="${INK[color]}" stroke-width="2.6"><path d="${d}"/></svg>`;
}
const dots = (dir, style = "") => `<i class="dots" style="--m:linear-gradient(${dir}deg,#000,transparent 62%);opacity:.5;${style}"></i>`;
const checks = style => `<i class="sheet" style="--p:${poly(rough([[2, 18], [98, 2], [100, 98], [6, 92]], 6))};--q:${poly(rough([[4, 21], [97, 5], [100, 98], [8, 89]], 6))};--c:conic-gradient(#0e0c16 25%,#f6f2ea 0 50%,#0e0c16 0 75%,#f6f2ea 0) 0 0/38px 38px;${style}"></i>`;

/* ---------- cutouts ---------- */
let bag, used;
const source = id => id.replace(/-\d\d$/, "");           // two scraps of one picture never share a page
function deal(ok = () => true) {
  const i = bag.findIndex(a => !used.has(source(a[0])) && ok(a));
  const a = i < 0 ? bag[0] : bag.splice(i, 1)[0];
  used.add(source(a[0]));
  return a;
}
const cut = (a, style, mono, i = 0, tilt = 9) => `<img class="cut${mono ? " mono" : ""}" src="${root.dataset.assets}${a[0]}.svg" alt="" draggable="false" style="aspect-ratio:${a[1]}/${a[2]};${style};--r:${f(jag(tilt))}deg;--i:${i}">`;
const ratio = a => a[1] / a[2];

/* ---------- the page ---------- */
function hero() {
  $("mission").innerHTML = [[["Language", "paper"], ["Builds", "pink"], ["Worlds.", "yellow"]], [["Poetry", "yellow"], ["Rebuilds", "paper"], ["Them.", "pink"]]]
    .map((row, y) => `<span class="row" aria-hidden="true">${row.map(([t, c], x) => word(t, c, y * 3 + x + 2)).join("")}</span>`).join("");
  const narrow = innerWidth <= 900, flip = r.chance ? r.chance(.5) : r.next() < .5;
  const [a, b, c, d] = r.shuffle(["orange", "purple", "pink", "teal"]);
  const X = p => p.map(([x, y]) => [flip ? 100 - x : x, y]);
  const side = flip ? "right" : "left", other = flip ? "left" : "right";
  const eye = deal(x => x[3] === "eye"), face = deal(x => x[3] === "face");
  const tall = () => deal(x => ratio(x) < .8 && x[3] === "any");
  const s = [];
  if (narrow) {
    s.push(sheet([[-9, -12], [54, -12], [40, 17], [-9, 30]], a), sheet([[60, -12], [112, -12], [112, 34], [82, 22]], b), sheet([[-9, 84], [30, 91], [64, 86], [112, 80], [112, 112], [-9, 112]], c),
      dots(180, "bottom:auto;height:210px"), cut(eye, `${side}:-14px;top:12px;width:min(48vw,230px)`, 1, 0), cut(face, `${other}:4px;top:8px;height:138px`, 1, 1));
  } else {
    const p = tall(), q = tall();
    s.push(sheet(X([[-9, -12], [31, -12], [22, 22], [25, 52], [10, 72], [-9, 80]]), a), sheet(X([[16, -12], [36, -12], [30, 17], [19, 26]]), b),
      sheet(X([[74, -12], [112, -12], [112, 88], [90, 78], [86, 46], [79, 24]]), d === "teal" ? c : d), sheet(X([[-9, 66], [12, 76], [24, 88], [20, 112], [-9, 112]]), c === "pink" ? "pink" : "yellow"),
      dots(flip ? 270 : 90), checks(`inset:auto 0 -20px auto;${other}:0;${side}:auto;width:19vw;height:26%`),
      cut(q, `${other}:${f(1 + r.next() * 2)}vw;bottom:-14px;height:min(62%,25vw)`, 1, 2, 5),
      cut(p, `${side}:${f(1 + r.next() * 4)}vw;bottom:-14px;height:min(48%,19vw)`, 1, 1, 5),
      cut(eye, `${side}:-1.5vw;top:${f(3 + r.next() * 5)}%;width:23vw`, 1, 0, 7),
      cut(face, `${other}:${f(1 + r.next() * 2)}vw;top:4%;height:min(37%,14vw)`, 1, 3, 12),
      bursts("yellow", `${side}:21vw;top:4%;width:5vw;${flip ? "transform:scaleX(-1)" : ""}`), scrawl("purple", `${side}:12vw;top:47%;width:8vw`));
  }
  $("heroScene").innerHTML = s.join("");
}
function card(room, scheme, i, eyeHere) {
  const [g, two, three] = scheme, left = r.next() < .5;
  let say = room.say && r.pick(room.say), tags = room.tags;
  if (room.poem) {
    const short = writing.filter(w => w.kind === "poem" && w.title.length < 34);
    if (short.length) {
      const p = r.pick(short), w = p.title.split(" "); say = [];
      while (w.length) { let s = w.shift(); while (w.length && (s + " " + w[0]).length <= 13) s += " " + w.shift(); say.push(s); }
      tags = [["Read this one", p.url], ...tags];
    } else say = ["every word", "as written"];
  }
  const X = p => p.map(([x, y]) => [left ? 100 - x : x, y]);         // words left, cutout right, or the other way round
  const layouts = [
    () => sheet(X([[-9, 40], [30, 58], [62, 74], [70, 114], [-9, 114]]), two) + sheet(X([[-9, -14], [38, -14], [20, 18], [-9, 30]]), three),
    () => sheet(X([[-9, -14], [47, -14], [55, 40], [44, 114], [-9, 114]]), two) + sheet(X([[70, 84], [112, 66], [112, 114], [62, 114]]), three),
    () => sheet(X([[-9, 66], [40, 80], [112, 62], [112, 114], [-9, 114]]), two) + sheet(X([[74, -14], [112, -14], [112, 26], [90, 20]]), three)
  ];
  const a = deal(x => x[3] !== "eye"), wide = ratio(a) > 1.15;
  const w = wide ? r.int(50, 60) : 0, h = wide ? 0 : r.int(86, 112);
  const spot = `${left ? "right" : "left"}:${wide ? r.int(-5, 2) : r.int(-4, 4)}%;${wide ? `width:${w}%;top:${r.int(8, 30)}%` : `height:${h}%;bottom:${r.int(-14, 0)}%`}`;
  const longest = Math.max(...say.map(s => s.length));
  const extra = r.pick([() => scrawl(three, `${left ? "left" : "right"}:6%;top:5%;width:30%`), () => bursts(three, `${left ? "right" : "left"}:46%;top:7%;width:13%`), () => dots(left ? 270 : 90), () => ""]);
  const eye = eyeHere ? bag.find(x => x[3] === "eye") : null;
  return `<article class="card"><div class="art" style="--g:${g === "ink" ? GRIT.light : GRIT.dark},${INK[g]}">${r.pick(layouts)()}${extra()}${cut(a, spot, r.next() < .4)}
    <div class="say${left ? "" : " right"}" aria-hidden="true">${say.map((t, k) => word(t, "paper", 0, 5).replace("--i", `--x:${(left ? 1 : -1) * (longest > 12 ? 0 : k * r.int(4, 16))}px;--i`)).join("")}</div>
    ${eye ? `<a class="eye" href="/the-eye/" aria-label="An eye is watching. Follow it" style="${left ? "left" : "right"}:${r.int(2, 9)}%;${r.next() < .5 ? "top" : "bottom"}:2px"><img src="${root.dataset.assets}${eye[0]}.svg" alt=""></a>` : ""}</div>
    <div class="txt"><h3><a href="${room.url}">${room.name}</a></h3><p>${room.about}</p><div class="tags">${tags.map(([t, u], k) => `<a href="${u}" style="--t:${TAGS[(i + k * 2) % TAGS.length]}">${esc(t)}</a>`).join("")}</div></div></article>`;
}
function scrap() {                                          // the opening of one poem, exactly as written
  const fits = writing.filter(w => { const s = w.text.split("\n\n")[0]; return w.kind === "poem" && s.split("\n").length < 9 && s.length > 60 && s.length < 260; });
  $("scrap").hidden = !fits.length;
  if (!fits.length) return;
  const w = r.pick(fits), a = deal(x => x[3] === "any" && ratio(x) < 1.2);
  $("scrap").style.cssText = `--p:${strip(6, 26, 0)};--q:${strip(5, 26, 4)};--c:${INK[r.pick(["yellow", "kraft", "pink"])]}`;
  $("scrap").innerHTML = `${cut(a, "", r.next() < .5)}<div class="in"><h3>${esc(w.title)}</h3><p>${esc(w.text.split("\n\n")[0]).replace(/\n/g, "<br>")}</p><a href="${w.url}">Read the rest</a></div>`;
}
function foot() {
  $("make").innerHTML = [["Cut Up", "paper"], ["Your", "yellow"], ["Own", "paper"]].map(([t, c], i) => `<span aria-hidden="true">${word(t, c, i)}</span>`).join("");
  const a = deal(x => x[3] === "any" && ratio(x) < 1.1), small = innerWidth <= 560;
  $("footScene").innerHTML = sheet([[-9, -14], [44, -14], [38, 40], [42, 114], [-9, 114]], "pink") + sheet([[-9, 30], [9, 44], [12, 114], [-9, 114]], "orange") + dots(90) +
    checks("inset:-26px -10px auto auto;width:170px;height:86px") + cut(a, small ? "left:16px;top:8px;height:140px" : `left:${r.int(1, 2)}vw;bottom:-12px;height:min(94%,250px);max-width:14vw;object-fit:contain`, 1);
}
function static_() {
  document.querySelectorAll(".sub .strip,aside .strip").forEach(e => { e.style.cssText = tornStrip(e.textContent.length) + `;--c:${INK[e.dataset.c]}`; });
  document.querySelectorAll(".tear").forEach(e => {
    const n = 90, line = (lo, hi) => { let y = (lo + hi) / 2; return Array.from({length: n}, (_, i) => { y = Math.max(lo, Math.min(hi, y + jag(9))); return [i * 100 / (n - 1), y]; }); };
    const p = line(3, 26), pts = k => `polygon(${p.map(([x, y]) => `${f(x)}% ${f(y + k * (2 + r.next() * 5))}px`).join()},100% 100%,0 100%)`;
    e.style.cssText = `--p:${pts(0)};--q:${pts(1)};--c:${INK[e.dataset.c]}`;
  });
}
const fresh = () => Array.from(crypto.getRandomValues(new Uint32Array(1)), x => x.toString(36)).join("");
function paste(s) {
  seed = s; r = window.PCP.prng.makeRng("pcp-collage-v1|" + seed);
  bag = r.shuffle(pool.slice()); used = new Set();
  static_(); hero();
  const schemes = r.shuffle(SCHEMES.slice()), eyeAt = r.int(0, ROOMS.length - 1);
  $("grid").innerHTML = ROOMS.map((x, i) => card(x, schemes[i], i, i === eyeAt)).join("");
  scrap(); foot();
  document.body.classList.remove("paste"); void document.body.offsetWidth; document.body.classList.add("paste");
}

/* ---------- finding a piece ---------- */
const LEN = [50, 100, 150, 250, 400, Infinity], WORDS = ["body", "god", "machine", "hands", "light"];
function find(focus) {
  const q = $("q").value.trim().toLowerCase(), books = [...document.querySelectorAll("#books :checked")].map(b => b.value), max = LEN[$("max").value];
  $("maxT").textContent = max === Infinity ? "Any length" : `Up to ${max} words`;
  const on = q || books.length || max !== Infinity;
  $("results").hidden = !on;
  if (!on) return;
  const hits = writing.filter(w => (!books.length || books.includes(w.book)) && w.words <= max && (!q || (w.title + "\n" + w.text).toLowerCase().includes(q)));
  $("found").innerHTML = `<span class="strip" style="${tornStrip(3)};--c:${INK.yellow}">${hits.length}</span>${hits.length === 1 ? "piece" : "pieces"} found`;
  $("list").innerHTML = hits.map(w => {
    let line = q && w.text.split("\n").find(l => l.toLowerCase().includes(q)) || w.text.split("\n")[0], at = line.toLowerCase().indexOf(q);
    if (line.length > 110) { const from = Math.max(0, at - 45); line = (from ? "…" : "") + line.slice(from, from + 105) + "…"; at = line.toLowerCase().indexOf(q); }
    const shown = q && at >= 0 ? esc(line.slice(0, at)) + "<mark>" + esc(line.slice(at, at + q.length)) + "</mark>" + esc(line.slice(at + q.length)) : esc(line);
    return `<li><a href="${w.url}">${esc(w.title)}</a><div>${shown}</div><small>${esc(w.book)}, ${w.words} words</small></li>`;
  }).join("") || "<li>Nothing matches. Try a shorter word, or clear the filters.</li>";
  if (focus) { $("found").focus({preventScroll: true}); $("results").scrollIntoView({block: "start"}); }
}
$("search").addEventListener("submit", e => { e.preventDefault(); find(true); });
$("q").addEventListener("input", () => { if (!$("q").value) find(); });
$("filters").addEventListener("input", () => find());
$("filters").addEventListener("reset", () => setTimeout(() => { $("q").value = ""; find(); }));
$("words").innerHTML = WORDS.map(w => `<button type="button">${w}</button>`).join("");
$("words").addEventListener("click", e => { if (e.target.matches("button")) { $("q").value = e.target.textContent; find(true); } });

$("shuffle").addEventListener("click", () => { if (location.hash) history.replaceState(null, "", location.pathname + location.search); paste(fresh()); $("said").textContent = "New paste-up."; });
$("surprise").addEventListener("click", () => {
  if (!writing.length) return;
  const w = writing[crypto.getRandomValues(new Uint32Array(1))[0] % writing.length];
  if (root.dataset.preview === undefined) location.href = w.url;
  else { $("q").value = w.title; find(true); }
});
$("keep").addEventListener("click", async () => {
  const url = location.href.split("#")[0] + "#" + seed;
  try { await navigator.clipboard.writeText(url); $("said").textContent = "Link copied. It opens this exact layout."; }
  catch { location.hash = seed; $("said").textContent = "Copy the address above. It opens this exact layout."; }
});
const wide = matchMedia("(min-width:901px)"), fold = () => { $("find").open = wide.matches; };
wide.addEventListener("change", () => { fold(); paste(seed); }); fold();
document.querySelector("summary").addEventListener("click", e => { if (wide.matches) e.preventDefault(); });
addEventListener("hashchange", () => { const h = location.hash.slice(1); if (/^[a-z0-9]{3,12}$/.test(h) && h !== seed && h !== "rooms") paste(h); });

const asked = location.hash.slice(1);
const first = /^[a-z0-9]{3,12}$/.test(asked) && asked !== "rooms" ? asked : fresh();
fetch(root.dataset.writing).then(x => x.json()).catch(() => []).then(list => {
  writing = list.map(w => ({...w, words: w.text.split(/\s+/).filter(Boolean).length}));
  const books = new Map(); writing.forEach(w => books.set(w.book, (books.get(w.book) || 0) + 1));
  $("books").innerHTML = [...books].map(([b, n]) => `<label class="tick"><input type="checkbox" value="${esc(b)}"><span>${esc(b)} (${n})</span></label>`).join("");
  paste(first);
});
})();
