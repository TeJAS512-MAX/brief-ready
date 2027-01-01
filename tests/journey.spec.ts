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
  await expect(page.getByText(/Partial · Local/)).toBeVisible();
  await click("Quick view");
  await expect(page.getByText("Ask these first")).toBeVisible();
  await click("Quick view");
  await page.getByLabel("Checked menu page").check();
  await click("Check promises");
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
    (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n");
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
