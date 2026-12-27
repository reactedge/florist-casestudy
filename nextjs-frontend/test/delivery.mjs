// Run against a build with NEXT_PUBLIC_GOOGLE_API_KEY=test-key on port 3088.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  for (const width of [1440, 320, 701, 768, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: width === 320 ? "reduce" : "no-preference",
      javaScriptEnabled: width !== 390,
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", event => {
      if (/hydration|did not match|already presented/i.test(event.text())) errors.push(event.text());
    });
    await page.route("https://challenges.cloudflare.com/**", route => route.fulfill({
      contentType: "application/javascript",
      body: "window.turnstile = {render: () => 1, remove() {}, reset() {}}",
    }));
    let loads = 0;
    await page.route("https://maps.googleapis.com/**", route => {
      loads++;
      return route.fulfill({
        contentType: "application/javascript",
        body: `
          window.google = { maps: {
            Map: class {
              constructor(element) { element.style.background = "#cee2cd"; }
              setOptions() {}
              setCenter() {}
              setZoom() {}
            },
            Polygon: class {
              setMap() {}
              setOptions() {}
              setPath(points) { document.body.dataset.vertices = points.length; }
            }
          }};
          window[new URL(document.currentScript.src).searchParams.get("callback")]();
        `,
      });
    });
    await page.goto("http://127.0.0.1:3088/", { waitUntil: "networkidle" });
    const story = page.locator("#story .reactedge-cmsblock");
    const photo = await story.locator("img").boundingBox();
    const copy = await story.locator("h2").boundingBox();
    assert.ok(copy.width > 0 && copy.x + copy.width <= width);
    assert.ok(width > 700 ? photo.x + photo.width <= copy.x : photo.y + photo.height <= copy.y);
    assert.equal(await story.getByRole("link").getAttribute("href"), "/contact");
    const card = page.locator(".delivery");
    const button = card.locator(".delivery-actions button");
    assert.equal(await card.getByRole("listitem").count(), 4);
    assert.equal(loads, 0);
    assert.equal(await card.locator("a").getAttribute("href"), "/contact");
    if (width === 390) {
      assert.equal(await button.isVisible(), false);
    } else {
      assert.equal(await button.innerText(), "View map");
      assert.deepEqual(await button.evaluate(el => {
        const { backgroundColor, color, padding, borderRadius, gap } = getComputedStyle(el);
        return [backgroundColor, color, padding, borderRadius, gap];
      }), ["rgb(25, 62, 48)", "rgb(255, 252, 244)", "10px 16px", "100px", "8px"]);
      const height = (await card.boundingBox()).height;
      await button.press("Enter");
      const map = card.locator(".delivery-map");
      await page.locator("body[data-vertices]").waitFor({ state: "attached" });
      assert.equal(await button.innerText(), "View list");
      assert.equal(await map.getByRole("heading").count(), 1);
      assert.equal(await card.locator(".delivery-list").evaluate(el => el.inert), true);
      assert.equal((await card.boundingBox()).height, height);
      const canvas = map.locator('[data-widget="regionmap"] > div[style]');
      assert.ok(await canvas.evaluate(el => el.offsetTop + el.offsetHeight <= el.offsetParent.clientHeight));
      assert.equal(await card.locator("iframe").count(), 0);
      await button.press("Space");
      assert.equal(await card.getByRole("listitem").count(), 4);
      assert.equal(await map.evaluate(el => el.inert), true);
      await button.press("Enter");
      await canvas.waitFor();
      if (width === 1440) {
        await card.getByRole("link").click();
        await page.waitForURL("**/contact");
        await page.locator("header a.logo").click();
        await page.waitForURL("http://127.0.0.1:3088/");
        if (await button.getAttribute("aria-expanded") === "false") await button.press("Enter");
        await canvas.waitFor();
      }
      assert.equal(loads, 1);
    }
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
