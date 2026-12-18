import assert from "node:assert/strict";
import { chromium } from "playwright";

const key = process.env.NEXT_PUBLIC_COOKIE_STORAGE_KEY?.trim() || "myflorist:analytics-consent";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const page = await browser.newPage({ baseURL: "http://127.0.0.1:3088" });
  page.setDefaultTimeout(5000);
  let loads = 0;
  await page.route("https://www.googletagmanager.com/**", route => {
    loads++;
    return route.fulfill({ contentType: "application/javascript", body: "window.mockAnalytics = true;" });
  });
  const choice = () => page.evaluate(key => localStorage.getItem(key), key);
  const settings = page.getByRole("button", { name: "Cookie settings" });
  const accept = page.getByRole("button", { name: "Accept analytics" });
  const reject = page.getByRole("button", { name: "Reject analytics" });
  await page.goto("/privacy");
  await reject.click();
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(await choice(), "rejected");
  assert.equal(loads, 0);
  await settings.press("Enter");
  await accept.click();
  if (process.env.NEXT_PUBLIC_GTM_ID?.trim()) {
    await page.waitForFunction(() => window.mockAnalytics);
    assert.equal(loads, 1);
  }
  assert.equal(await choice(), "accepted");
  await settings.press("Enter");
  await reject.click();
  assert.equal(await page.evaluate(() => Boolean(window.mockAnalytics)), false);
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(await choice(), "rejected");
  assert.equal(await accept.count(), 0);
  assert.equal(loads, process.env.NEXT_PUBLIC_GTM_ID?.trim() ? 1 : 0);
  console.log("Verified consent changes, persistence and withdrawal.");
} finally {
  await browser.close();
}
