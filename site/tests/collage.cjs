/* Torn-paper homepage sandbox (/lab/collage/). Run after the build: node site/tests/collage.cjs */
const {chromium} = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const PUB = path.resolve(__dirname, "../public"), REPO = path.resolve(__dirname, "../..");
const TYPES = {".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"};
const server = http.createServer((q, s) => {
  let f = path.join(PUB, decodeURIComponent(q.url.split("?")[0])); if (f.endsWith("/")) f += "index.html";
  fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, {"Content-Type": TYPES[path.extname(f)] || "text/plain"}); s.end(e ? "" : b); });
});
let n = 0; const ok = (x, m) => { assert(x, m); n++; };
(async () => {
  await new Promise(r => server.listen(0, r));
  const url = `http://localhost:${server.address().port}/lab/collage/`, browser = await chromium.launch(), bad = [];
  const open = async (hash, width, extra = {}) => {
    const c = await browser.newContext({viewport: {width, height: 900}, ...extra}), p = await c.newPage();
    p.on("pageerror", e => bad.push(e.message)); p.on("response", r => r.status() > 399 && bad.push(r.url()));
    await p.goto(url + hash, {waitUntil: "networkidle"}); await p.waitForSelector(".card"); return p;
  };
  const art = p => p.$$eval("img.cut", a => a.map(i => i.getAttribute("src") + i.getAttribute("style")).join("\n"));
  const kept = new Set(JSON.parse(fs.readFileSync(REPO + "/library/cutouts-vector/manifest.json")).filter(v => v.status === "kept").map(v => v.id));

  for (const width of [320, 390, 768, 1024, 1448]) for (const seed of ["aaa", "bbb", "ccc"]) {
    const p = await open("#" + seed, width), tag = `${seed} at ${width}`;
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "sideways scroll: " + tag);
    ok(await p.$$eval(".hero h1 .strip,.foot h2 .strip,.say .strip", a => a.every(e => { const b = e.getBoundingClientRect(); return b.left > -4 && b.right < innerWidth + 4; })), "words run off the page: " + tag);
    const names = await p.$$eval(".card h3 a", a => a.map(x => x.textContent));
    for (const door of ["Brain Candies", "My Two Cents", "Learning Curve", "Mission Statement", "Contact"]) ok(names.includes(door), door + " missing: " + tag);
    const cards = await p.$$eval(".card", a => a.map(c => c.querySelectorAll("img.cut").length));
    ok(cards.length === 9 && cards.every(x => x > 0), "a box has no cutout: " + tag);
    const ids = await p.$$eval("img.cut", a => a.map(i => i.src.match(/([^/]+)\.svg$/)[1]));
    ok(ids.every(i => kept.has(i)) && new Set(ids).size === ids.length, "held or repeated cutout: " + tag);
    ok(await p.$$eval("a.eye[href='/the-eye/']", a => a.length === 1), "hidden eye: " + tag);
    ok(await p.getAttribute("#mission", "aria-label") === "Language Builds Worlds. Poetry Rebuilds Them.", "mission wording");
    await p.context().close();
  }
  const a = await open("#same1", 1280), b = await open("#same1", 1280), c = await open("", 1280);
  ok(await art(a) === await art(b), "one link must replay one layout");
  const before = await art(c); await c.reload({waitUntil: "networkidle"}); await c.waitForSelector(".card");
  ok(before !== await art(c), "a reload must draw a new layout");
  const again = await art(c); await c.click("#shuffle"); ok(again !== await art(c), "Paste it up again");

  await c.fill("#q", "machine"); await c.press("#q", "Enter");
  ok(await c.$$eval("#list a", x => x.length > 0), "search finds writing");
  await c.click(".clear"); await c.waitForSelector("#results", {state: "hidden"}); n++;
  await c.check("#books input >> nth=0"); ok(await c.$$eval("#list a", x => x.length) === 27, "book filter");
  const links = await c.$$eval("a[href^='/']", x => [...new Set(x.map(y => y.getAttribute("href")))]);
  for (const l of links) ok(fs.existsSync(path.join(PUB, l, "index.html")), "dead link " + l);
  const still = await open("#aaa", 1280, {reducedMotion: "reduce"});
  ok(await still.evaluate(() => document.getAnimations().length === 0), "reduced motion");
  assert.deepEqual(bad, []);
  await browser.close(); server.close(); console.log(`collage: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
