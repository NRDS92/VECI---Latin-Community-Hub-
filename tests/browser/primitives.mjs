import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.VECI_PLAYWRIGHT_PATH ?? "playwright");
const base = new URL(process.env.VECI_SHOWCASE_URL ?? "http://127.0.0.1:5321/dev/primitives.html");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname), "Use the loopback development showcase.");
const browser = await chromium.launch({ executablePath: process.env.VECI_CHROME_PATH });
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 900 }, reducedMotion: "reduce" });
  await page.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
  const open = async (theme, lang) => {
    const url = new URL(base);
    url.search = new URLSearchParams({ theme, lang });
    assert.equal((await page.goto(url.href, { timeout: 90000 })).status(), 200);
  };
  await open("light", "en");
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T00:00:30Z"));
  const button = page.getByRole("button", { name: "Send preview", exact: true });
  const input = page.getByRole("textbox", { name: "Preview message" });
  const status = count => page.getByRole("status").filter({ hasText: "Submissions: " + count }).waitFor();
  await button.evaluate(el => {
    el.form.dataset.events = "0";
    el.form.addEventListener("submit", event => {
      el.form.dataset.events = String(Number(el.form.dataset.events) + 1);
      el.form.dataset.lastSubmitter = String(event.submitter === el);
    });
  });
  const events = () => button.evaluate(el => el.form.dataset.events);
  await input.fill("");
  await input.focus();
  await page.keyboard.press("Enter");
  assert.equal(await events(), "0", "Native required validation must block submission.");
  await input.fill("VECI");
  await input.focus();
  await page.keyboard.press("Tab");
  assert.ok(await button.evaluate(el => el === document.activeElement && el.matches(":focus-visible")));
  await page.keyboard.press("Enter");
  await status(1);
  assert.equal(await button.getAttribute("aria-busy"), "true");
  assert.equal(await button.getAttribute("aria-disabled"), "true");
  assert.equal(await page.getByRole("button", { name: "Send preview", busy: true }).count(), 1);
  assert.ok(await button.evaluate(el => el === document.activeElement && !el.disabled && el.form.dataset.lastSubmitter === "true"));
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  const box = await button.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await input.focus();
  await page.keyboard.press("Enter");
  assert.equal(await events(), "1", "Loading must block repeated and implicit activation.");
  await input.focus();
  await page.keyboard.press("Tab");
  await page.clock.runFor(3600);
  assert.ok(await button.evaluate(el => el === document.activeElement));
  assert.equal(await button.getAttribute("aria-busy"), null);
  assert.equal(await button.getAttribute("aria-disabled"), null);
  await page.keyboard.press("Space");
  await status(2);
  assert.equal(await events(), "2");

  for (const [theme, lang, label] of [
    ["light", "en", "Schedule and accessibility information"],
    ["dark", "de", "Informationen zum Zeitplan und zur Barrierefreiheit"],
    ["dark", "es", "Información sobre horarios y accesibilidad"],
  ]) {
    await page.setViewportSize({ width: 320, height: 900 });
    await open(theme, lang);
    const main = page.locator("main");
    assert.equal(await main.getAttribute("lang"), lang);
    const canvas = await main.evaluate(el => getComputedStyle(el).backgroundColor);
    assert.equal(canvas, theme === "light" ? "rgb(247, 245, 233)" : "rgb(33, 39, 33)");
    const badge = page.getByText(label, { exact: true });
    assert.ok(await badge.isVisible());
    assert.equal(await badge.evaluate(el => getComputedStyle(el.parentElement).borderRadius), "4px");
    await page.locator('[data-image-state="ready"]').waitFor();
    await page.locator('[data-image-state="loading"]').waitFor();
    await page.locator('[data-image-state="missing"]').waitFor();
    const avatar = page.getByRole("img", { name: "Alex Rivera" });
    await avatar.getByText("AR").waitFor();
    assert.equal(await avatar.getAttribute("data-image-state"), "error");
    const dimensions = await avatar.boundingBox();
    assert.equal(dimensions.width, 48);
    assert.equal(dimensions.height, 48);
    assert.equal(await page.getByRole("separator").count(), 1);
    assert.equal(await page.locator("hr").count(), 2);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }

  if (process.env.VECI_SCREENSHOT_DIR) {
    await page.setViewportSize({ width: 1120, height: 1000 });
    for (const [theme, lang] of [["light", "en"], ["dark", "de"]]) {
      await open(theme, lang);
      await page.locator('[data-image-state="ready"]').waitFor();
      await page.getByRole("img", { name: "Alex Rivera" }).getByText("AR").waitFor();
      await page.screenshot({
        path: process.env.VECI_SCREENSHOT_DIR + "/veci-primitives-v21b-" + theme + ".png",
        fullPage: true,
        style: "nextjs-portal { display: none; }",
      });
    }
  }
  console.log("Browser verification passed: focused loading, stable name, busy state, repeated and implicit activation, recovery, native validation and submit, both themes, three locales, badges, avatar states, separators and 320px reflow.");
} finally {
  await browser.close();
}
