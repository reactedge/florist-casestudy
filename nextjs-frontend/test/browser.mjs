import { mockTurnstile } from "./turnstile.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({ executablePath: process.env.CHROME });
const storageKey = process.env.NEXT_PUBLIC_GTM_COOKIE?.trim() || "myflorist:analytics-consent";
const baseURL = "http://127.0.0.1:3088";
try {
  for (const width of [1440, 390, 768, 320]) {
    const page = await browser.newPage({ baseURL, viewport: { width, height: 900 }, javaScriptEnabled: width !== 768 });
    await page.route("https://www.googletagmanager.com/**", route => route.fulfill({ contentType: "application/javascript", body: "" }));
    await mockTurnstile(page);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", event => {
      if (event.type() === "error" || /hydration|did not match/i.test(event.text())) errors.push(event.text());
    });
    page.setDefaultTimeout(5000);
    for (const path of ["/", "/privacy", "/contact"]) {
      await page.goto(path, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({path: `/tmp/flowers-${width}-${path.slice(1)}.png`,fullPage:true});
      assert.equal(await page.locator("h1").count(), 1);
      assert.equal(await page.evaluate(() => document.body.scrollWidth),width);
      const banner = page.getByRole("complementary", { name: "Your privacy matters" });
      if (path === "/" && width !== 768) {
        await banner.waitFor();
        const accept = width === 390;
        await banner.getByRole("button", { name: accept ? "Accept analytics" : "Reject analytics" }).click();
        await banner.waitFor({ state: "hidden" });
        assert.equal(await page.evaluate(key => JSON.parse(localStorage.getItem(key))?.choice, storageKey), accept ? "accepted" : "rejected");
      }
      assert.equal(await banner.count(), 0);
      assert.equal(await page.locator("nav .megamenu").count(), 2);
      assert.equal(await page.locator("header nav a:visible").count(), 4);
      const labelSize = await page.locator("header nav .parent-label").first().evaluate(el => getComputedStyle(el).fontSize);
      assert.equal(labelSize, width <= 700 ? "14px" : "16px");
      const attribution = page.locator("footer").getByRole("link", { name: "ReactEdge" });
      assert.equal(await attribution.getAttribute("href"), "https://www.reactedge.net/");
      assert.ok(await attribution.isVisible());
      assert.equal(await page.locator("footer nav a:visible").count(), 6);
      assert.equal(await page.locator("[data-usp-slide]").count(), 3);
      if (width !== 768) {
        assert.equal(await page.locator("nav .ssr-content").count(), 0);
        assert.equal(await page.locator("footer [aria-current]").getAttribute("href"), path);
      }
      if (path === "/contact") {
        assert.equal(await page.locator("[data-contact-form]").count(), 1);
        assert.equal(await page.locator("[data-contact-field]").count(), 3);
        assert.equal(await page.locator("[data-contact-submit]").isDisabled(), width === 768);
      }
      if (path !== "/") continue;
      if (width <= 700) {
        await page.locator("[data-usp-next]").click();
        assert.equal(await page.locator('[data-usp-active="true"]').textContent(), "Hand-tied in Bristol");
        await page.locator("[data-usp-prev]").click();
      }
      if (width !== 768) await page.locator("#faqs > div > .reactedge-categoryfaq").waitFor();
      assert.equal(await page.locator("details").count(), 5);
      await page.locator("summary").first().click();
      assert.equal(await page.locator("details[open]").count(), 1);
      if (width !== 768) {
        await page.getByLabel("Next offer").click();
        await page.getByRole("link", { name: "Enquire now" }).click();
        await page.getByLabel("How can we help?").waitFor();
        await page.waitForFunction(() => document.querySelector("textarea")?.value.includes("Blush Bouquet"));
        assert.match(await page.locator("textarea").inputValue(), /Blush Bouquet/);
        assert.equal(await page.getByLabel("Reason").inputValue(), "bouquet");
      }
    }
    if (process.env.TEST_INBOX && width === 390) {
      await page.getByLabel("Your name").fill("Test Florist");
      await page.getByLabel("Email address").fill("test@example.invalid");
      await page.fill("textarea", "Local test enquiry");
      await page.getByRole("button", { name: "Send" }).click();
      await page.getByText("Thank you").waitFor();
      const invalid = await page.request.post("/enquiries", { data: { fields: { name: "test" }, category: "general" } });
      assert.equal(invalid.status(),422);
    }
    assert.deepEqual(errors, []);
    console.log("Passed", width);
    await page.close();
  }
} finally {
  await browser.close();
}
