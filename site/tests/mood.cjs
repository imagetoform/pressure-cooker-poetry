// Regression test for the content-first publication homepage.
// Serve site/public on port 8765 before running this Playwright test.
const { chromium } = require('playwright');
const BASE = process.env.PCP_BASE || 'http://127.0.0.1:8765';
const failures = [];
const check = (ok, message) => { if (!ok) failures.push(message); };

(async () => {
  const browser = await chromium.launch();
  for (const viewport of [{width:320,height:760},{width:390,height:844},{width:1280,height:900}]) {
    const context = await browser.newContext({viewport});
    const page = await context.newPage();
    const errors = [], missing = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.url().startsWith(BASE) && response.status() >= 400) missing.push(response.status() + ' ' + response.url());
    });
    await page.goto(BASE + '/', {waitUntil:'load'});
    check(await page.title().then(t => t.includes('Pressure Cooker Poetry')), viewport.width + ': page title');
    check(await page.locator('h1').count() === 1, viewport.width + ': one clear publication headline');
    check((await page.locator('h1').innerText()).includes('LANGUAGE BUILDS WORLDS.'), viewport.width + ': mission headline visible');
    check(await page.locator('a[href="/poems/arsonist-01-first-mark/"]').count() >= 1, viewport.width + ': featured poem link');
    check(await page.locator('a[href="/essays/grimoire-grammar-glamour/"]').count() >= 1, viewport.width + ': featured essay link');
    check(await page.locator('a[href="/brain-candy/"]').count() >= 1, viewport.width + ': Brain Candies link');
    check(await page.locator('a[href="/learning/"]').count() >= 1, viewport.width + ': Learning Curve link');
    check(await page.locator('.answer, .intake, .pressure-transition').count() === 0, viewport.width + ': no questionnaire or loading interstitial');
    check(await page.locator('script[src*="mood.js"], link[href*="mood.css"]').count() === 0, viewport.width + ': retired generator is not loaded');
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), viewport.width + ': no horizontal overflow');
    check(await page.locator('a[href="/about/"]').count() >= 1, viewport.width + ': mission destination');
    check(errors.length === 0, viewport.width + ': JS errors ' + errors.join(' | '));
    check(missing.length === 0, viewport.width + ': missing resources ' + missing.join(' | '));
    await context.close();
  }
  await browser.close();
  if (failures.length) {
    console.error('FAIL:\n - ' + failures.join('\n - '));
    process.exit(1);
  }
  console.log('PASS: content-first homepage at 320, 390 and 1280px; authored writing links; no retired intake flow.');
})().catch(error => { console.error(error); process.exit(1); });
