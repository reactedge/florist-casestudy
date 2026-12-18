// Build with NEXT_PUBLIC_GOOGLE_REVIEWS_ENABLED=true NEXT_PUBLIC_GOOGLE_PLACE_ID= NEXT_PUBLIC_GOOGLE_API_KEY=test-key.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  for (const width of [1440, 320, 768]) {
    const page = await browser.newPage({
      baseURL: "http://127.0.0.1:3088",
      viewport: { width, height: 900 },
      javaScriptEnabled: width !== 768,
    });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", event => {
      if (/hydration|did not match/i.test(event.text())) errors.push(event.text());
    });
    page.setDefaultTimeout(5000);
    await page.route("https://challenges.cloudflare.com/**", route => route.fulfill({ contentType: "application/javascript", body: "window.turnstile = {render: () => 1, remove() {}, reset() {}}" }));
    await page.route("https://maps.googleapis.com/**", route => route.fulfill({
      contentType: "application/javascript",
      body: `
        window.google = {maps: {places: {
          PlacesServiceStatus: {OK: "OK"},
          PlacesService: class {
            getDetails({placeId}, done) {
              if (placeId === "invalid") return done(null, "NOT_FOUND");
              done({name: placeId, rating: 5, user_ratings_total: 2,
                reviews: placeId === "empty" ? [] : ["First", "Second"].map(author_name => ({author_name, rating: 5, text: "Test review"}))
              }, "OK");
            }
          }
        }}};
        window[new URL(document.currentScript.src).searchParams.get("callback")]();
      `,
    }));
    for (const path of ["/", "/contact"]) {
      await page.goto(path, { waitUntil: "networkidle" });
      const reviews = page.locator(".reviews");
      const input = reviews.getByLabel("Google Place ID");
      assert.equal(await reviews.locator("iframe").count(), 0);
      if (width === 768) {
        assert.equal(await input.isVisible(), false);
        assert.equal(await reviews.getByText("Enable JavaScript to look up Google reviews.").isVisible(), true);
      } else {
        const result = reviews.frameLocator("iframe");
        await input.fill("https://maps.google.com");
        await input.press("Enter");
        assert.equal(await reviews.locator("iframe").count(), 0);
        await input.fill("  first-business  ");
        await reviews.getByRole("button", { name: "Show reviews" }).click();
        await result.getByText("first-business").waitFor();
        const track = result.locator(".re-widget-reviews__track");
        const initial = await track.getAttribute("style");
        await result.getByRole("button", { name: "Next review" }).click();
        assert.notEqual(await track.getAttribute("style"), initial);
        await input.fill("empty");
        await input.press("Enter");
        await result.getByText(/No reviews are available/).waitFor();
        if (width === 1440 && path === "/") {
          await input.fill("invalid");
          await input.press("Enter");
          await result.getByText(/couldn’t load reviews/).waitFor({ timeout: 12000 });
        }
        await input.fill("another_business");
        await input.press("Enter");
        await result.getByText("another_business").waitFor();
        assert.equal(await result.getByText("first-business").count(), 0);
        assert.equal(await result.getByRole("heading", { name: "Google reviews" }).count(), 1);
        assert.equal(await result.getByRole("link").getAttribute("href"),
          "https://search.google.com/local/reviews?placeid=another_business");
        assert.ok(await result.locator("main").evaluate(el => el.scrollWidth <= window.innerWidth));
      }
      assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
      assert.deepEqual(errors, []);
      console.log("Passed", width, path);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
