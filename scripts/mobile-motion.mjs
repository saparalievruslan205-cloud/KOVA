import { chromium, devices } from "playwright";

const targets = process.argv.slice(2);
const urls = targets.length ? targets : ["http://127.0.0.1:4173/"];
const browser = await chromium.launch({ headless: true });
const report = [];

const sceneSpecs = [
  ["reveal", "#reveal", ".webgl-wrap"],
  ["lift", "#lift", ".lift .feature-media"],
  ["grip", "#grip", ".grip .material-chips span:first-child"],
  ["thermal", "#thermal", ".thermal .heat-rings i:first-child"],
  ["gallery", ".gallery-card:first-child", ".gallery-card:first-child"],
  ["testimonials", "#testimonials", ".testimonials-stage > h2"],
  ["comparison", ".model-grid", ".model-grid article:first-child"],
  ["studio", "#studio", ".finale-copy > h2"],
];

const readStyle = async (page, selector) => page.locator(selector).evaluate((element) => {
  const style = getComputedStyle(element);
  return { opacity: style.opacity, transform: style.transform };
});

for (const url of urls) {
  const context = await browser.newContext({
    ...devices["iPhone 13"],
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  const errors = [];
  const failedResponses = [];
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => { if (response.status() >= 400) failedResponses.push({ status: response.status(), url: response.url() }); });
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.querySelector("#loader")?.classList.contains("is-done"), null, { timeout: 9000 });
  await page.waitForTimeout(700);
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; });

  const environment = await page.evaluate(() => ({
    viewport: [innerWidth, innerHeight],
    coarsePointer: matchMedia("(pointer: coarse)").matches,
    mobileQuery: matchMedia("(max-width: 767px)").matches,
    reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
    motionMode: document.documentElement.dataset.motionMode,
  }));

  const heroBefore = await readStyle(page, ".hero-media");
  await page.evaluate(() => scrollTo(0, innerHeight * .45));
  await page.waitForTimeout(350);
  const heroAfter = await readStyle(page, ".hero-media");
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(650);
  const heroReversed = await readStyle(page, ".hero-media");
  const scenes = [];

  for (const [name, sectionSelector, targetSelector] of sceneSpecs) {
    await page.evaluate((selector) => {
      const section = document.querySelector(selector);
      const top = section.getBoundingClientRect().top + scrollY;
      scrollTo(0, top - innerHeight * 1.02);
    }, sectionSelector);
    await page.waitForTimeout(650);
    const before = await readStyle(page, targetSelector);
    await page.evaluate((selector) => {
      const section = document.querySelector(selector);
      const top = section.getBoundingClientRect().top + scrollY;
      scrollTo(0, top - innerHeight * .18);
    }, sectionSelector);
    await page.waitForTimeout(850);
    const after = await readStyle(page, targetSelector);
    await page.evaluate((selector) => {
      const section = document.querySelector(selector);
      const top = section.getBoundingClientRect().top + scrollY;
      scrollTo(0, top - innerHeight * 1.02);
    }, sectionSelector);
    await page.waitForTimeout(650);
    const reversed = await readStyle(page, targetSelector);
    scenes.push({
      name,
      changed: JSON.stringify(before) !== JSON.stringify(after),
      reversed: JSON.stringify(after) !== JSON.stringify(reversed),
      before,
      after,
      reversedStyle: reversed,
    });
  }

  report.push({
    url,
    environment,
    hero: {
      changed: JSON.stringify(heroBefore) !== JSON.stringify(heroAfter),
      reversed: JSON.stringify(heroAfter) !== JSON.stringify(heroReversed),
      before: heroBefore,
      after: heroAfter,
      reversedStyle: heroReversed,
    },
    scenes,
    errors,
    failedResponses,
  });
  await context.close();
}

await browser.close();
console.log(JSON.stringify(report, null, 2));

if (report.some((target) => target.errors.length || !target.hero.changed || !target.hero.reversed || target.scenes.some((scene) => !scene.changed || !scene.reversed))) {
  process.exitCode = 1;
}
