import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = new URL(process.env.SITE_URL).origin;
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const page = await browser.newPage({ baseURL: "http://127.0.0.1:3088", javaScriptEnabled: false });
  const paths = ["", "/contact", "/privacy"];
  const titles = new Set();
  const descriptions = new Set();
  for (const path of [...paths, "/contact?bouquet=Winter%20in%20Bloom"]) {
    const response = await page.goto(path || "/");
    assert.equal(response.status(), 200);
    const canonical = origin + path.split("?")[0];
    const title = await page.title();
    const description = await page.locator('meta[name="description"]').getAttribute("content");
    assert.match(title, /Poppy & Fern/);
    assert.match(description, /Poppy & Fern/);
    titles.add(title);
    descriptions.add(description);
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), canonical);
    const og = name => page.locator(`meta[property="og:${name}"]`).getAttribute("content");
    assert.equal(await og("title"), title);
    assert.equal(await og("description"), description);
    assert.equal(await og("url"), canonical);
    assert.equal(await og("locale"), "en_GB");
    assert.equal(await og("site_name"), "Poppy & Fern");
    assert.equal(await og("type"), "website");
    const image = new URL(await og("image"));
    assert.equal(image.origin, origin);
    assert.ok(await og("image:alt"));
    assert.equal((await page.request.get(image.pathname)).status(), 200);
    assert.equal(await page.locator("main h1").count(), 1);
  }
  assert.equal(titles.size, paths.length);
  assert.equal(descriptions.size, paths.length);
  const robots = await (await page.request.get("/robots.txt")).text();
  assert.ok(robots.includes(`Sitemap: ${origin}/sitemap.xml`));
  assert.match(robots, /User-Agent: \*\s+Allow: \//i);
  const sitemap = await (await page.request.get("/sitemap.xml")).text();
  const urls = Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), match => match[1]);
  assert.deepEqual(urls.sort(), paths.map(path => origin + path).sort());
  console.log("Verified page metadata, bouquet canonical URL, social images, robots and sitemap.");
} finally {
  await browser.close();
}
