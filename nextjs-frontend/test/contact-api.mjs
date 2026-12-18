import { chromium } from "playwright";
import assert from "node:assert/strict";
// Run against a frontend with NEXT_PUBLIC_CLOUDFLARE_KEY set. No external requests.
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const page = await browser.newPage({ baseURL: "http://127.0.0.1:3088" });
  page.setDefaultTimeout(10000);
  page.on("pageerror", e => console.error(e.message));
  await page.route("https://challenges.cloudflare.com/**", route => {
    return route.fulfill({ contentType: "application/javascript", body: `
      window.turnstile = {
        render(el, opts) { this.opts = opts; opts.callback("mock-token"); return "widget-id"; },
        remove() {}
      };
    ` });
  });
  const requests = [];
  await page.route("**/enquiries", route => {
    requests.push(route.request().postDataJSON());
    return requests.length === 1
      ? route.fulfill({ status: 400, json: { reason: "message-too-long" } })
      : route.fulfill({ json: { status: "ok" } });
  });
  await page.goto("/contact?bouquet=Winter%20in%20Bloom");
  await page.getByLabel("Your name").fill("Test Florist");
  await page.getByLabel("Email address").fill("test@example.invalid");
  const send = page.getByRole("button", { name: "Send" });
  await send.click();
  await page.locator("main").getByRole("alert").waitFor();
  assert.deepEqual(requests[0], {
    category: "bouquet", origin: "127.0.0.1", turnstileToken: "mock-token",
    fields: { name: "Test Florist", email: "test@example.invalid", message: "I’m interested in the Winter in Bloom bouquet. " },
  });
  await page.evaluate(() => window.turnstile.opts["expired-callback"]());
  await page.locator("[data-contact-submit]:disabled").waitFor();
  await page.evaluate(() => window.turnstile.opts.callback("retry-token"));
  await page.getByLabel("How can we help?").fill("Winter flowers");
  await send.click();
  await page.getByText("Thank you").waitFor();
  assert.equal(requests[1].turnstileToken, "retry-token");
} finally {
  await browser.close();
}
