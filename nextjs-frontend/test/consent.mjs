import assert from "node:assert/strict";
import { chromium } from "playwright";

const key = process.env.NEXT_PUBLIC_GTM_COOKIE?.trim() || "myflorist:analytics-consent";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  for (const accept of [false, true]) {
    const page = await browser.newPage({ baseURL: "http://127.0.0.1:3088" });
    page.setDefaultTimeout(5000);
    let loads = 0;
    await page.route("https://www.googletagmanager.com/**", route => {
      loads++;
      return route.fulfill({ contentType: "application/javascript", body: "window.mockAnalytics = true;" });
    });
    await page.goto("/privacy");
    const button = page.getByRole("button", { name: accept ? "Accept analytics" : "Reject analytics" });
    await button.waitFor();
    const policy = process.env.NEXT_PUBLIC_PRIVACY_POLICY_URL?.trim() || "/privacy#cookies";
    assert.equal(await page.locator(".cookie-consent a").getAttribute("href"), policy);
    assert.equal(await page.locator("#cookies").count(), 1);
    assert.equal(loads, 0);
    await button.press("Enter");
    const enabled = accept && /^GTM-[A-Z0-9]+$/.test(process.env.NEXT_PUBLIC_GTM_ID?.trim() ?? "");
    if (enabled) await page.waitForFunction(() => window.mockAnalytics);
    assert.equal(loads, enabled ? 1 : 0);
    await page.reload({ waitUntil: "networkidle" });
    assert.equal(await page.evaluate(key => JSON.parse(localStorage.getItem(key))?.choice, key), accept ? "accepted" : "rejected");
    assert.equal(await button.count(), 0);
    assert.equal(await page.evaluate(() => Boolean(window.mockAnalytics)), enabled);
    await page.close();
  }
  console.log("Verified analytics consent, rejection and persistence.");
} finally {
  await browser.close();
}
