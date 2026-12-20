export async function mockTurnstile(page) {
  await page.route("https://challenges.cloudflare.com/**", route => {
    return route.fulfill({ contentType: "application/javascript", body: `
      window.turnstile = {
        render(el, opts) { this.opts = opts; opts.callback("mock-token"); return "widget-id"; },
        remove() {}
      };
    ` });
  });
}
