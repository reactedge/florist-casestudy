import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";
import { mockTurnstile } from "./turnstile.mjs";

// Only opt in with a local Python API using fake verification and mail providers.
const localApi = process.env.TEST_CONTACT_API === "1";
const journey = "http://127.0.0.1:8002/events/contact";
const enquiry = "http://127.0.0.1:8002/send/message";
async function checkJaeger(correlationId) {
  const query = new URL("http://127.0.0.1:16686/api/traces");
  query.searchParams.set("service", "reactedge-contact");
  query.searchParams.set("tags", JSON.stringify({ "correlation.id": correlationId }));
  const expected = ["feature-seen", "feature-complete", "api-received", "email-accepted"];
  // The Python API batches exports and each request starts its own trace.
  for (let attempt = 0; attempt < 15; attempt++) {
    await delay(1000);
    const response = await fetch(query, { signal: AbortSignal.timeout(3000) });
    assert.ok(response.ok, "Cannot query Jaeger");
    const { data } = await response.json();
    const events = data.flatMap(trace => trace.spans).flatMap(span => {
      const tags = Object.fromEntries(span.tags.map(({ key, value }) => [key, value]));
      return tags["correlation.id"] === correlationId ? [tags["journey.event"]] : [];
    });
    if (expected.every(event => events.includes(event))) {
      console.log("Verified in Jaeger", expected);
      return;
    }
  }
  assert.fail("Incomplete Jaeger journey " + correlationId);
}

const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const page = await browser.newPage({ baseURL: "http://127.0.0.1:3088" });
  page.setDefaultTimeout(5000);
  await mockTurnstile(page);
  await page.route("https://www.googletagmanager.com/**", route => route.fulfill({ body: "" }));
  const events = [];
  const submissions = [];
  const analytics = () => page.evaluate(() =>
    (window.dataLayer ?? []).filter(entry => entry.event === "form_start" || entry.event === "form_submit"));
  await page.route("**/*", route => {
    const request = route.request();
    if (request.method() !== "POST") return route.fallback();
    const url = new URL(request.url());
    if (url.href === journey) events.push(request.postDataJSON());
    else if (url.origin + url.pathname === enquiry) submissions.push(url);
    else return route.abort();
    if (localApi && submissions.length <= 1) return route.continue();
    return route.fulfill({ status: 204 });
  });

  await page.goto("/contact?bouquet=Winter%20in%20Bloom", { waitUntil: "networkidle" });
  const button = name => page.getByRole("button", { name });
  await button("Reject analytics").click();
  await page.getByLabel("Your name").fill("Test Florist");
  await button("Cookie settings").click();
  assert.deepEqual(events, []);
  assert.deepEqual(await analytics(), []);
  const visited = page.waitForResponse(journey);
  await button("Accept analytics").click();
  assert.equal((await visited).status(), 204);
  await page.getByLabel("Email address").fill("demo@example.org");
  await page.getByLabel("How can we help?").fill("Winter flowers");
  await button("Send").click();
  await page.getByText("Thank you").waitFor();
  await page.waitForLoadState("networkidle");
  assert.deepEqual(await analytics(), [
    { event: "form_start", form_id: "contactus" },
    { event: "form_submit", form_id: "contactus" },
  ]);
  const correlationId = submissions[0].searchParams.get("correlationId");
  assert.ok(correlationId && submissions[0].searchParams.get("submissionId"));
  assert.deepEqual(events.toSorted((a, b) => a.sequence - b.sequence),
    ["feature-seen", "feature-complete"].map((event, index) => ({ event, correlationId, sequence: index + 1 })));
  console.log("Contact journey", correlationId);

  await button("Cookie settings").click();
  await Promise.all([page.waitForEvent("load"), button("Reject analytics").click()]);
  await page.getByLabel("Your name").fill("Second test");
  await page.getByLabel("Email address").fill("second@example.org");
  await button("Send").click();
  await page.getByText("Thank you").waitFor();
  assert.equal(submissions[1].href, enquiry);
  assert.equal(events.length, 2);
  assert.deepEqual(await analytics(), []);
  if (localApi) await checkJaeger(correlationId);

  // Simulate an outage and retries without sending any more requests to the API.
  await button("Cookie settings").click();
  await button("Accept analytics").click();
  await page.reload({ waitUntil: "networkidle" });
  const retryJourney = events.at(-1);
  assert.equal(retryJourney.event, "feature-seen");
  assert.equal(retryJourney.sequence, 1);
  assert.notEqual(retryJourney.correlationId, correlationId);
  assert.deepEqual(await analytics(), []);
  await page.getByLabel("Your name").fill("Retry test");
  await page.getByLabel("Email address").fill("retry@example.org");
  const attempts = [];
  await page.route(enquiry + "**", route => {
    attempts.push(new URL(route.request().url()));
    return route.fulfill({ status: attempts.length < 3 ? 503 : 204 });
  });
  for (const outcome of ["feature-failed", "feature-failed", "feature-complete"]) {
    if (outcome === "feature-complete") await page.getByLabel("How can we help?").fill("Updated flowers");
    const reported = page.waitForResponse(journey);
    await button("Send").click();
    await reported;
    assert.deepEqual(events.at(-1), {
      event: outcome, correlationId: retryJourney.correlationId, sequence: attempts.length + 1,
    });
  }
  await page.getByText("Thank you").waitFor();
  assert.equal(attempts.length, 3);
  for (const url of attempts) assert.equal(url.searchParams.get("correlationId"), retryJourney.correlationId);
  const ids = attempts.map(url => url.searchParams.get("submissionId"));
  assert.ok(ids.every(Boolean));
  assert.equal(ids[0], ids[1]);
  assert.notEqual(ids[1], ids[2]);
  assert.deepEqual((await analytics()).map(entry => entry.event), ["form_start", "form_submit", "form_submit", "form_submit"]);
} finally {
  await browser.close();
}
