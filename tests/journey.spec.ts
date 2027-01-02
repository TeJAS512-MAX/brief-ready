import { test, expect } from "@playwright/test";
test("from a client message through review, questions, promises and deletion", async ({
  page,
}) => {
  await page.goto("/");
  const click = async (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.getByRole("button", { name: /New request/ }).click();
  await page
    .getByLabel("Client request", { exact: true })
    .fill("Me: Add login\nAlex: Need a blog");
  await expect(page.getByText(/Which side/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Analyse request" }),
  ).toBeDisabled();
  await page.locator(".compose select").selectOption("Alex");
  await click("Analyse request");
  await expect(page.locator(".quote")).toHaveText("Need a blog");
  await page.getByRole("button", { name: /New request/ }).click();
  await click("Use bakery example");
  await click("Analyse request");
  await expect(page.locator(".kicker")).toHaveText("Local rules · AI off");
  await click("Quick view");
  await expect(page.getByText("Ask these first")).toBeVisible();
  await click("Quick view");
  await page.getByLabel("Checked menu page").check();
  await click("Check promises");
  await expect(page.locator("#promise")).toContainText("Local rules · AI off");
  await expect(page.locator(".pair b")).toHaveText([
    "Backed",
    "Hardened",
    "Hardened",
    "Added by you",
    "Left out",
  ]);
  await click("Copy questions");
  await page.reload();
  await expect(page.getByLabel("Checked menu page")).toBeChecked();
  await page
    .getByLabel("Client reply", { exact: true })
    .fill("1B, 2A, 3 = 25 Oct, also add a gallery");
  await click("Apply reply");
  await expect(page.getByLabel("brief", { exact: true })).toHaveValue(/25 Oct/);
  await expect(page.getByLabel("checklist")).toHaveValue(/gallery/);
  await expect(page.getByLabel("checklist")).not.toHaveValue(/ordering/);
  await page.reload();
  await expect(
    page.getByText("Warm and traditional", { exact: true }),
  ).toBeVisible();
  await page.getByText("Not sure about a sentence?").click();
  await page
    .getByRole("button", { name: "Not sure", exact: true })
    .first()
    .click();
  await expect(page.getByLabel("checklist")).not.toHaveValue(/menu page/);
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
    ).toBe(0);
  }
  await page.getByRole("button", { name: /New request/ }).click();
  await page
    .getByLabel("Client request", { exact: true })
    .fill("Add a menu page and make it work in Kannada");
  await click("Analyse request");
  await page.locator(".uncovered").click();
  await click("Add a point");
  await expect(page.locator(".uncovered")).toHaveCount(0);
  await page.reload();
  await expect(page.getByText(/Your note/).first()).toBeVisible();
  await expect(page.getByLabel("Draft reply", { exact: true })).toHaveValue("");
  await click("Delete my data");
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("briefready-v2")))
    .toBeNull();
});
test("review the wording, preserve edits and keep unknown client text", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Check promises" }).click();
  await expect(page.locator(".pair").nth(1)).toContainText(
    "Maybe online ordering later",
  );
  await page
    .getByLabel("Draft reply", { exact: true })
    .fill("I can arrange courier dispatch");
  await page.getByRole("button", { name: "Check promises" }).click();
  await expect(page.getByText(/No draft claims recognised/)).toBeVisible();
  await page.getByLabel("brief", { exact: true }).fill("My delivery notes");
  const input = page.getByLabel("Client reply", { exact: true });
  await input.fill("Me: I promise checkout\nAda: Please support Kannada");
  const apply = page.getByRole("button", { name: "Apply reply" });
  await expect(apply).toBeDisabled();
  await page.getByLabel("Client speaker for reply").selectOption("Ada");
  await apply.click();
  await expect(
    page.locator(".uncovered").filter({ hasText: "Kannada" }),
  ).toBeVisible();
  await expect(page.locator(".quote").last()).not.toContainText("checkout");
  await input.fill("1B, 2A, 3 = 25 Oct");
  await apply.click();
  await page.reload();
  await expect(page.getByLabel("Previous brief edits")).toHaveValue(
    "My delivery notes",
  );
  await expect(page.getByLabel("brief", { exact: true })).toHaveValue(/25 Oct/);
});
test("event example through editing and copying all three outputs on a phone", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: /New request/ }).click();
  const source = "Build a modern website quickly";
  await page.getByLabel("Client request", { exact: true }).fill(source);
  await page.getByRole("button", { name: "Analyse request" }).click();
  await expect(page.locator(".quote")).toHaveText(source);
  await expect(page.locator(".quote .unclear")).toHaveText([
    "modern",
    "quickly",
  ]);
  const clipboard = async () =>
    (await page.evaluate(() => navigator.clipboard.readText())).replace(
      /\r\n/g,
      "\n",
    );
  await page.getByRole("button", { name: "Copy questions" }).click();
  await expect.poll(clipboard).toContain("quickly");
  await expect.poll(clipboard).toContain("supply the text");
  const checklist = page.getByLabel("checklist", { exact: true });
  await expect(checklist).toHaveValue("[ ] website");
  for (const name of ["brief", "checklist"]) {
    const field = page.getByLabel(name, { exact: true });
    const updated = (await field.inputValue()) + "\nMy review note";
    await field.fill(updated);
    await page
      .getByRole("button", { name: "Copy " + name, exact: true })
      .click();
    await expect
      .poll(clipboard)
      .toBe("Draft, not checked · Your edits\n" + updated);
  }
});
test("old answers cannot be copied as a fresh question set", async ({
  page,
}) => {
  await page.goto("/");
  const copy = page.getByRole("button", { name: "Copy questions" });
  await copy.click();
  const title = page.locator("#questions h2").first();
  const old = await title.textContent();
  await page
    .getByLabel("Client reply", { exact: true })
    .fill("1B, 2A, 3 = 25 Oct");
  await page.getByRole("button", { name: "Apply reply" }).click();
  await expect(copy).toBeDisabled();
  await page.getByRole("button", { name: "Generate next questions" }).click();
  await expect(copy).toBeEnabled();
  await expect(title).not.toHaveText(old!);
  await expect(page.locator(".question")).not.toContainText([
    "online ordering",
  ]);
  await page.reload();
  await expect(title).not.toHaveText(old!);
});
test("keyboard navigation follows evidence and returns to the quote", async ({
  page,
}) => {
  await page.goto("/");
  const quote = page.locator(".quote button").filter({ hasText: "menu page" });
  await quote.focus();
  await quote.press("Enter");
  const card = page.locator("article").filter({ hasText: "menu page" });
  await expect(card).toBeFocused();
  await card.locator(".evidence").press("Enter");
  await expect(quote).toBeFocused();
});
test("storage failure is visible where the user works", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("Unavailable");
      },
    });
  });
  await page.goto("/");
  await expect(
    page.getByRole("alert").filter({ hasText: /Local storage unavailable/ }),
  ).toBeInViewport();
  await page.getByLabel("Checked menu page").check();
  await expect(page.getByLabel("Checked menu page")).toBeChecked();
});
test("ordinary reviews stay local and opted-in requests survive network failure", async ({
  page,
}) => {
  const requests: string[] = [];
  await page.route("**/api/**", async (route) => {
    requests.push(route.request().postData() ?? "");
    await route.abort();
  });
  await page.goto("/");
  const click = async (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const input = page.getByLabel("Client request", { exact: true });
  await page.getByRole("button", { name: /New request/ }).click();
  await input.fill("Build a menu page.");
  await click("Analyse request");
  await expect(page.getByLabel("Checked menu page")).toBeVisible();
  expect(requests).toHaveLength(0);
  await page.getByRole("button", { name: /New request/ }).click();
  await input.fill(
    "Add login. Email sample@example.org or call +91 98765 43210",
  );
  await page.getByLabel(/Include AI suggestions/).check();
  await click("Analyse request");
  await expect(page.getByLabel("Checked login")).toBeVisible();
  await expect(page.locator(".kicker")).toContainText("Partial");
  await page
    .getByLabel("Draft reply", { exact: true })
    .fill("Login. UPI client@upi");
  await page.getByLabel(/Match filtered draft/).check();
  await click("Check promises");
  await expect(page.locator(".pair b")).toHaveText(["Backed"]);
  await expect(page.locator("#promise")).toContainText("Partial · Local rules");
  expect(requests).toHaveLength(2);
  expect(requests.join("")).not.toMatch(/sample@|98765|client@/);
  expect(requests[0]).toContain("[EMAIL_1]");
  expect(requests[0]).toContain("[PHONE_1]");
  expect(requests[1]).toContain("[UPI_1]");
});
test("pasted markup stays inert and overlong input cannot replace the review", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /New request/ }).click();
  const input = page.getByLabel("Client request", { exact: true }),
    go = page.getByRole("button", { name: "Analyse request" });
  await input.fill("x".repeat(4001));
  await expect(go).toBeDisabled();
  const sample = "Add login. <em>Custom client note</em>";
  await input.fill(sample);
  await go.click();
  await expect(page.locator(".quote")).toHaveText(sample);
  await expect(page.locator(".quote em")).toHaveCount(0);
});
test("manual draft checks and a named reply survive a fresh bakery review", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /New request/ }).click();
  await page.getByRole("button", { name: "Use bakery example" }).click();
  await page.getByRole("button", { name: "Analyse request" }).click();
  const draft = page.getByLabel("Draft reply", { exact: true });
  await draft.fill("I will also do social media marketing and logo design.");
  await page.getByRole("button", { name: "Check promises" }).click();
  const manual = page
    .locator(".pair")
    .filter({ hasText: "Check this yourself" });
  await expect(manual).toHaveCount(2);
  await expect(manual.first()).toContainText("social media marketing");
  await expect(manual.last()).toContainText("logo design");
  await page
    .getByLabel("Client reply", { exact: true })
    .fill("online ordering yes, budget is ₹20,000");
  await page.getByRole("button", { name: "Apply reply" }).click();
  await expect(page.getByLabel("Checked online ordering")).toBeVisible();
  await page.reload();
  await expect(
    page.locator("article").filter({ hasText: "online ordering" }),
  ).toHaveCount(1);
  await expect(page.getByLabel("checklist", { exact: true })).toHaveValue(
    /online ordering/,
  );
  await expect(page.getByLabel("brief", { exact: true })).toHaveValue(
    /₹20,000/,
  );
});
test("manual clipboard recovery preserves question codes and draft warnings", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async () => {
          throw Error("blocked");
        },
      },
    }),
  );
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Copy questions").click();
  const box = page.getByLabel("Text to copy manually");
  await expect(box).toBeFocused();
  await expect(box).toHaveValue(/^Q[A-Z0-9]+\n1\./);
  await button("Close copy window").click();
  await page.getByLabel("brief", { exact: true }).fill("My edits");
  await button("Copy brief").click();
  await expect(box).toHaveValue("Draft, not checked · Your edits\nMy edits");
  await page.keyboard.press("Escape");
  await expect(box).toHaveCount(0);
});
test("overlong drafts explain why Promise Check is disabled", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Draft reply", { exact: true }).fill("x".repeat(4001));
  await expect(
    page.getByRole("button", { name: "Check promises" }),
  ).toBeDisabled();
  await expect(page.locator("#promise")).toContainText("Remove 1 character");
});
test("reply retraction removes a reviewed task and preserves source text", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /New request/ }).click();
  await page.getByLabel("Client request", { exact: true }).fill("Add a blog.");
  await page.getByRole("button", { name: "Analyse request" }).click();
  await page.getByLabel("Checked blog").check();
  await page
    .getByLabel("Client reply", { exact: true })
    .fill("Wait, scratch that.");
  await page.getByRole("button", { name: "Apply reply" }).click();
  await expect(page.getByLabel("checklist", { exact: true })).toHaveValue("");
  await page.reload();
  await page.locator("article summary").filter({ hasText: "History" }).click();
  await expect(page.locator("article")).toContainText("Wait, scratch that.");
});
test("long replies remain editable instead of being silently truncated", async ({
  page,
}) => {
  await page.goto("/");
  const field = page.getByLabel("Client reply", { exact: true });
  const text = "a".repeat(4001);
  await field.fill(text);
  await expect(field).toHaveValue(text);
  await expect(
    page.getByRole("button", { name: "Apply reply" }),
  ).toBeDisabled();
  await expect(page.getByText(/This reply exceeds/)).toBeVisible();
});
test("a reference site, phase two and a hosting expense stay out of agreed scope", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /New request/ }).click();
  const text =
    "Our competitor has a gallery. Build a landing page. Login is phase two. We can spend ₹10,000 on hosting only.";
  await page.getByLabel("Client request", { exact: true }).fill(text);
  await page.getByRole("button", { name: "Analyse request" }).click();
  await expect(page.locator(".quote")).toHaveText(text);
  await expect(page.getByLabel("checklist", { exact: true })).toHaveValue(
    "[ ] landing page",
  );
  await expect(page.getByLabel("brief", { exact: true })).toHaveValue(
    /budget — To be confirmed · ₹10,000/,
  );
  await expect(
    page.locator(".question").filter({ hasText: "gallery" }),
  ).toContainText("reference");
  await page.getByRole("button", { name: /New request/ }).click();
  await page
    .getByLabel("Client request", { exact: true })
    .fill("Create wireframes for a mobile app. Development is out of scope.");
  await page.getByRole("button", { name: "Analyse request" }).click();
  await expect(page.getByLabel("checklist", { exact: true })).toHaveValue(
    "[ ] wireframes for a mobile app",
  );
  await expect(page.locator("#questions")).not.toContainText("hosting");
  await expect(page.locator("#questions")).toContainText("final files");
});
