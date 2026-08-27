import { chromium } from "playwright";

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
const page = await context.newPage();
const errors = [];
page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
page.on("pageerror", (error) => errors.push(error.message));
await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
await page.waitForFunction(() => document.querySelector("#loader")?.classList.contains("is-done"));
await page.getByRole("button", { name: /menu/i }).click();
const menuOpen = await page.getByRole("button", { name: /menu/i }).getAttribute("aria-expanded");
await page.keyboard.press("Escape");
await page.getByRole("button", { name: /design note/i }).click();
const dialogOpen = await page.locator("#design-dialog").evaluate((dialog) => dialog.open);
await page.getByRole("button", { name: /close design note/i }).click();
const state = await page.evaluate(() => ({
  reduced: document.documentElement.classList.contains("reduced-motion"),
  webgl: document.documentElement.classList.contains("webgl-ready"),
  overflow: document.documentElement.scrollWidth - innerWidth
}));
await browser.close();
if (errors.length || menuOpen !== "true" || !dialogOpen || !state.reduced || state.webgl || state.overflow !== 0) {
  console.error({ errors, menuOpen, dialogOpen, state });
  process.exit(1);
}
console.log({ menuOpen, dialogOpen, state, errors: errors.length });
