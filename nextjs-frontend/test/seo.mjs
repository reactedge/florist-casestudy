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
    const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
    const blocks = scripts.map(value => JSON.parse(value));
    assert.equal(blocks.length, path ? 1 : 2);
    const webPage = blocks.find(block => block["@type"] === "WebPage");
    assert.equal(webPage["@context"], "https://schema.org");
    assert.equal(webPage.name + " | Poppy & Fern", title);
    assert.equal(webPage.description, description);
    if (path.startsWith("/contact")) {
      assert.equal(new URL(webPage.image, origin).href, await og("image"));
    }
    if (!path) {
      const website = blocks.find(block => block["@type"] === "WebSite");
      assert.equal(website.url, origin + "/");
      assert.equal(website["@id"], origin + "/#website");
      assert.equal(website.name, await og("site_name"));
      assert.equal(website.inLanguage, "en-GB");
    }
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
  console.log("Verified JSON-LD, page metadata, bouquet canonical URL, social images, robots and sitemap.");
} finally {
  await browser.close();
}
