import { chromium, devices } from "playwright";

const targets = process.argv.slice(2);
const urls = targets.length ? targets : ["http://127.0.0.1:4173/"];
const browser = await chromium.launch({ headless: true });
const report = [];

const pinnedSceneSpecs = [
  ["reveal", "#reveal", ".reveal-stage", ".webgl-wrap"],
  ["lift", "#lift", ".lift .feature-stage", ".lift .feature-copy"],
  ["grip", "#grip", ".grip .feature-stage", ".grip .material-chips span:first-child"],
  ["thermal", "#thermal", ".thermal .feature-stage", ".thermal .heat-rings i:first-child"],
  ["studio", "#studio", ".finale-stage", ".finale-copy > h2"],
];

const entrySceneSpecs = [
  ["gallery", ".gallery-card:first-child", ".gallery-card:first-child"],
  ["testimonials", ".testimonials-stage > h2", ".testimonials-stage > h2"],
  ["comparison", ".model-grid", ".model-grid article:first-child"],
];

const readStyle = async (page, selector) => page.locator(selector).evaluate((element) => {
  const style = getComputedStyle(element);
  const matrix = style.transform === "none" ? new DOMMatrix() : new DOMMatrix(style.transform);
  return {
    opacity: Number(Number(style.opacity).toFixed(3)),
    transform: [matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f].map((value) => Number(value.toFixed(3)))
  };
});

const readPosition = async (page, selector) => page.locator(selector).evaluate((element) => {
  const rect = element.getBoundingClientRect();
  return {
    top: Number(rect.top.toFixed(1)),
    bottom: Number(rect.bottom.toFixed(1)),
    viewportHeight: innerHeight,
    scrollY: Number(scrollY.toFixed(1))
  };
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
  const heroPinnedPosition = await readPosition(page, "#hero");
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(650);
  const heroReversed = await readStyle(page, ".hero-media");
  const scenes = [];

  for (const [name, sectionSelector, stageSelector, targetSelector] of pinnedSceneSpecs) {
    const sectionTop = await page.locator(sectionSelector).evaluate((section) => section.getBoundingClientRect().top + scrollY);
    await page.evaluate((top) => scrollTo(0, top - innerHeight * .12), sectionTop);
    await page.waitForTimeout(450);
    const before = await readStyle(page, targetSelector);
    const beforePosition = await readPosition(page, sectionSelector);
    await page.evaluate((top) => scrollTo(0, top - 8), sectionTop);
    await page.waitForTimeout(350);
    const early = await readStyle(page, targetSelector);
    const earlyPosition = await readPosition(page, sectionSelector);
    await page.evaluate((top) => scrollTo(0, top + innerHeight * .42), sectionTop);
    await page.waitForTimeout(500);
    const after = await readStyle(page, targetSelector);
    const afterPosition = await readPosition(page, stageSelector);
    await page.evaluate((top) => scrollTo(0, top - 8), sectionTop);
    await page.waitForTimeout(450);
    const reversed = await readStyle(page, targetSelector);
    scenes.push({
      name,
      mode: "pinned",
      waitsForStart: JSON.stringify(before) === JSON.stringify(early),
      pinned: Math.abs(afterPosition.top) <= 2,
      changed: JSON.stringify(before) !== JSON.stringify(after),
      reversed: JSON.stringify(after) !== JSON.stringify(reversed),
      before,
      beforePosition,
      early,
      earlyPosition,
      after,
      afterPosition,
      reversedStyle: reversed,
    });
  }

  for (const [name, sectionSelector, targetSelector] of entrySceneSpecs) {
    await page.evaluate((selector) => {
      const section = document.querySelector(selector);
      const top = section.getBoundingClientRect().top + scrollY;
      scrollTo(0, top - innerHeight * 1.02);
    }, sectionSelector);
    await page.waitForTimeout(650);
    const before = await readStyle(page, targetSelector);
    const beforePosition = await readPosition(page, sectionSelector);
    await page.evaluate((selector) => {
      const section = document.querySelector(selector);
      const top = section.getBoundingClientRect().top + scrollY;
      scrollTo(0, top - innerHeight * .93);
    }, sectionSelector);
    await page.waitForTimeout(350);
    const early = await readStyle(page, targetSelector);
    const earlyPosition = await readPosition(page, sectionSelector);
    await page.evaluate((selector) => {
      const section = document.querySelector(selector);
      const top = section.getBoundingClientRect().top + scrollY;
      scrollTo(0, top - innerHeight * .18);
    }, sectionSelector);
    await page.waitForTimeout(850);
    const after = await readStyle(page, targetSelector);
    const afterPosition = await readPosition(page, sectionSelector);
    await page.evaluate((selector) => {
      const section = document.querySelector(selector);
      const top = section.getBoundingClientRect().top + scrollY;
      scrollTo(0, top - innerHeight * 1.02);
    }, sectionSelector);
    await page.waitForTimeout(650);
    const reversed = await readStyle(page, targetSelector);
    scenes.push({
      name,
      mode: "entry",
      waitsForStart: JSON.stringify(before) === JSON.stringify(early),
      changed: JSON.stringify(before) !== JSON.stringify(after),
      reversed: JSON.stringify(after) !== JSON.stringify(reversed),
      before,
      beforePosition,
      early,
      earlyPosition,
      after,
      afterPosition,
      reversedStyle: reversed,
    });
  }

  report.push({
    url,
    environment,
    hero: {
      pinned: Math.abs(heroPinnedPosition.top) <= 2,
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

if (report.some((target) => target.errors.length || !target.hero.pinned || !target.hero.changed || !target.hero.reversed || target.scenes.some((scene) => !scene.waitsForStart || !scene.changed || !scene.reversed || (scene.mode === "pinned" && !scene.pinned)))) {
  process.exitCode = 1;
}
