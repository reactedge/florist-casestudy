import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const contract = name => JSON.parse(read("src/app/reactedge/contracts/" + name + ".json"));
const { main, footerExtras } = contract("megamenu/data");
const { slides } = contract("usp/default").data;

for (const route of ["index", "privacy"]) {
  const html = read(`.next/server/app/${route}.html`).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  test(`${route} credits ReactEdge once in the footer`, () => {
    const footer = html.match(/<footer>[\s\S]*?<\/footer>/)?.[0];
    assert.ok(footer);
    assert.equal(footer.split("Powered by ").length, 2);
    assert.ok(footer.includes('Powered by <a href="https://www.reactedge.net/">ReactEdge</a>'));
  });
  test(`${route} renders the USPs and menu targets before hydration`, () => {
    const header = html.match(/<header>[\s\S]*?<\/header>/)?.[0];
    assert.ok(header);
    for (const { text } of slides) assert.equal(header.split(text).length, 2);
    const menus = html.match(/<nav\b[^>]*>[\s\S]*?<\/nav>/g);
    assert.equal(menus.length, 2);
    for (const [index, items] of [main, [...main, ...footerExtras]].entries()) {
      assert.equal(new Set(items.map(item => item.id)).size, items.length);
      const links = Array.from(menus[index].matchAll(/<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/g));
      assert.deepEqual(links.map(([, url, label]) => [url, label.replace(/<[^>]*>/g, "")]), items.map(item => [item.url, item.label]));
    }
  });
  if (route === "index") test("Five FAQ answers are available without scripts", () => {
    const questions = contract("categoryfaq/home");
    assert.equal(questions.length, 5);
    for (const { question, answer } of questions) {
      assert.equal(html.split(question).length, 2);
      assert.equal(html.split(answer).length, 2);
    }
  });
  if (route === "index") test("CMSBlock renders the story and delivery front once before hydration", () => {
    const story = contract("cmsblock/florist-banner").data.structured.initialContent;
    const delivery = contract("cmsblock/florist-region").data.structured.initialContent;
    assert.equal(html.split('class="reactedge-cmsblock"').length, 3);
    for (const block of [story, delivery]) {
      assert.equal(html.split(`<h2>${block.title}</h2>`).length, 2);
      assert.equal(html.split(block.content).length, 2);
    }
    assert.ok(html.includes(`src="${story.image.src}" alt="${story.image.alt}"`));
    assert.equal(html.split(story.cta.label).length, 2);
    assert.equal(html.split("Check your postcode").length, 2);
  });
  if (route === "index") test("ReactEdge banner offer is rendered with its package assets", () => {
    const { slides } = contract("banner/home").data;
    const [first] = slides;
    assert.ok(html.includes('class="reactedge-banner"'));
    assert.ok(html.includes(first.jsx.description));
    assert.ok(html.includes(`href="${first.jsx.action.href}"`));
    assert.ok(html.includes(`src="${first.image.src}"`));
    assert.ok(html.includes('href="/assets/banner/florist/banner.offer.css"'));
    assert.equal(html.split(first.jsx.description).length, 2);
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
  });
}
