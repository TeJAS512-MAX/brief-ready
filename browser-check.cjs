// Run with a local server on port 4173. Only the built-in sample may reach an AI provider.
const pw = require("playwright-core");
(async () => {
  const b = await pw.chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage();
    const errors = [];
    p.on("pageerror", (error) => errors.push(error.message));
    await p.goto("http://127.0.0.1:4173");
    const click = async (a) =>
      p
        .locator("[data-act=" + a + "]")
        .first()
        .click();
    const assert = require("node:assert/strict");
    const tab = async (n) => p.click('[data-act=tab][data-id="' + n + '"]');
    const msg = async (s) => {
      await p.fill("#reply", s);
      await click("apply");
    };
    await p.locator("[data-check]").first().check();
    await tab(2);
    await click("starter");
    assert.match(await p.inputValue("#suggested"), /website for our bakery/);
    await click("useDraft");
    await tab(1);
    await msg("1 = 25 Oct, 2 = ₹15,000, 3B, 4A");
    await click("accept");
    await tab(1);
    await click("refresh");
    assert.equal(await p.locator("#round option").count(), 2);
    await p.selectOption("#round", "0");
    await msg("1 = 27 Oct");
    assert.match(await p.locator("dialog").innerText(), /Conflict/);
    await click("accept");
    await click("undo");
    await tab(3);
    assert.match(await p.inputValue("#output"), /25 Oct/);
    assert.doesNotMatch(await p.inputValue("#output"), /27 Oct/);
    await click("new");
    await p.fill("#input", "Deliver Friday.");
    await click("run");
    await msg("No rush.");
    await click("accept");
    assert.match(await p.locator("main").innerText(), /Conflict/);
    await click("new");
    await p.fill(
      "#input",
      "Website for a bakery. mail@example.com +91 90000 12345",
    );
    await p.check("#ai");
    let filtered = await p.locator("#masked").innerText();
    assert.doesNotMatch(filtered, /mail@|90000/);
    let sent;
    await p.route("**/api/analyse", async (route) => {
      sent = route.request().postDataJSON().text;
      await route.fulfill({ status: 503, body: "{}" });
    });
    await click("run");
    await p.waitForSelector("dialog", { state: "hidden" });
    assert.equal(sent, filtered);
    assert.match(await p.locator(".eyebrow").innerText(), /partial/i);
    await p.unroute("**/api/analyse");
    await p.route("**/api/analyse", (route) =>
      route.fulfill({
        status: 200,
        headers: { "X-BriefReady-Provider": "OpenAI" },
        json: [{ name: "Colour picker", quote: "colour picker" }],
      }),
    );
    await click("new");
    await p.fill("#input", "Need a colour picker.");
    await p.check("#ai");
    await click("run");
    await p.waitForSelector("dialog", { state: "hidden" });
    assert.match(await p.locator(".eyebrow").innerText(), /OpenAI/i);
    assert.match(await p.locator("main").innerText(), /AI suggestion/);
    await p.unroute("**/api/analyse");
    await click("new");
    await click("sample");
    await p.check("#ai");
    await click("run");
    await p.waitForSelector("dialog", { state: "hidden", timeout: 35000 });
    const live = await p.locator(".eyebrow").innerText();
    console.log(live);
    if (process.env.EXPECT_PROVIDER)
      assert.ok(
        live.toLowerCase().includes(process.env.EXPECT_PROVIDER.toLowerCase()),
      );
    for (const w of [320, 390, 768, 1024, 1366]) {
      await p.setViewportSize({ width: w, height: 850 });
      for (let n = 0; n < 4; n++) {
        await tab(n);
        if (n === 2) await click("compare");
        const delta = await p.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        );
        assert.equal(delta, 0, "overflow " + w + " on tab " + n);
      }
    }
    assert.deepEqual(errors, []);
    console.log("Browser review passed");
  } finally {
    await b.close();
  }
})();
