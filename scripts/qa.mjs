import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const cycle = process.argv[2] || "manual";
const root = path.resolve("qa", cycle);
await mkdir(root, { recursive: true });
const browser = await chromium.launch({ headless: true });
const report = [];

const viewports = [
  { name: "desktop-1280", width: 1280, height: 720, frames: [["hero", "#hero", 0], ["hero-act", "#hero", .48], ["hero-transition", "#hero", .88], ["reveal", "#reveal", .5], ["lift", "#lift", .48], ["grip", "#grip", .48], ["thermal", "#thermal", .48], ["gallery", "#gallery", .52], ["testimonials", "#testimonials", .52], ["comparison", "#comparison", .18], ["final", "#studio", .58], ["footer", ".site-footer", .6]] },
  { name: "desktop-1440", width: 1440, height: 900, frames: [["hero", "#hero", 0], ["gallery", "#gallery", .5], ["final", "#studio", .55]] },
  { name: "tablet-768", width: 768, height: 1024, frames: [["hero", "#hero", 0], ["lift", "#lift", .45], ["comparison", "#comparison", .15]] },
  { name: "mobile-390", width: 390, height: 844, frames: [["hero", "#hero", 0], ["hero-act", "#hero", .52], ["reveal", "#reveal", 0], ["reveal-mid", "#reveal", .5], ["lift", "#lift", 0], ["lift-mid", "#lift", .5], ["gallery", "#gallery", .25], ["final", "#studio", 0], ["final-mid", "#studio", .5]] },
  { name: "mobile-360", width: 360, height: 800, frames: [["hero", "#hero", 0], ["grip", "#grip", 0], ["grip-mid", "#grip", .5], ["thermal-mid", "#thermal", .5]] }
];

for (const spec of viewports) {
  const context = await browser.newContext({ viewport: { width: spec.width, height: spec.height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on("console", (message) => { if (message.type() === "error") errors.push(`console: ${message.text()}`); });
  page.on("pageerror", (error) => errors.push(`page: ${error.message}`));
  await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded" });
  if (spec.name === "desktop-1280") {
    await page.waitForTimeout(120);
    await page.screenshot({ path: path.join(root, `${spec.name}-loader.png`) });
  }
  await page.waitForFunction(() => document.querySelector("#loader")?.classList.contains("is-done"), null, { timeout: 9000 });
  await page.waitForTimeout(1300);
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; });
  for (const [label, selector, progress] of spec.frames) {
    await page.evaluate(({ selector, progress }) => {
      const element = document.querySelector(selector);
      if (!element) return;
      const top = element.getBoundingClientRect().top + scrollY;
      const pinTravel = selector === "#hero" && progress > 0 ? innerHeight * (innerWidth >= 768 ? 1.75 : 1.15) : 0;
      const travel = Math.max(pinTravel, element.offsetHeight - innerHeight);
      scrollTo(0, top + travel * progress);
    }, { selector, progress });
    await page.waitForTimeout(520);
    await page.screenshot({ path: path.join(root, `${spec.name}-${label}.png`) });
  }
  const metrics = await page.evaluate(() => ({
    viewport: [innerWidth, innerHeight],
    scrollHeight: document.documentElement.scrollHeight,
    overflow: document.documentElement.scrollWidth - innerWidth,
    brokenImages: [...document.images].filter((image) => image.complete && image.naturalWidth === 0).map((image) => image.src),
    loaderDone: document.querySelector("#loader")?.classList.contains("is-done"),
    webgl: document.documentElement.classList.contains("webgl-ready"),
    touchTargets: [...document.querySelectorAll("button,a")].filter((element) => {
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && (rect.width < 24 || rect.height < 24);
    }).slice(0, 12).map((element) => ({ text: element.textContent.trim().slice(0, 30), box: [Math.round(element.getBoundingClientRect().width), Math.round(element.getBoundingClientRect().height)] }))
  }));
  report.push({ name: spec.name, ...metrics, errors });
  await context.close();
}

await browser.close();
await writeFile(path.join(root, "report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
