import { test, expect } from "vitest";
import { extract } from "../lib/verify";
import { compare } from "../lib/promise";
import { ask } from "../lib/questions";
import { brief } from "../lib/brief";
import { reply, round } from "../lib/reply";
import { redact } from "../lib/redact";
import { bakery } from "../lib/rules";

test.each([
  "Wait, scratch that.",
  "We no longer want it.",
  "Changed my mind.",
  "Remove it.",
  "Never mind.",
  "We decided against it.",
])(
  "a retraction removes checked work both inline and in a follow-up · %s",
  (veto) => {
    const p = extract("Add a blog.").map((p) => ({ ...p, checked: true }));
    const updated = reply(p, round(ask(p), 0), veto, "reply-1");
    expect(brief(extract("Add a blog. " + veto)).checklist).toBe("");
    expect(updated.points[0]).toMatchObject({
      checked: false,
      status: "unclear",
    });
    expect(updated.points[0].history).toContain(veto);
  },
);
test("a separate conditional item does not weaken its neighbour", () => {
  expect(
    extract("We need a menu page, maybe a gallery.").map((p) => p.status),
  ).toEqual(["confirmed", "unclear"]);
});
test("otherwise is not a second approved feature", () => {
  expect(
    extract("If you can, add online payments. Otherwise a contact form.").every(
      (p) => p.status === "unclear",
    ),
  ).toBe(true);
});
test.each(["booking", "registration", "feedback", "application"])(
  "a %s form is distinct from the contact form",
  (kind) => {
    const p = extract("We need a " + kind + " form. No contact form.");
    expect(p.map((p) => [p.quote, p.status])).toEqual([
      [kind + " form", "confirmed"],
      ["contact form", "excluded"],
    ]);
    expect(brief(p).checklist).toBe("[ ] " + kind + " form");
  },
);
test("a generic veto still reopens a specific form", () => {
  expect(brief(extract("Add a booking form. No forms.")).checklist).toBe("");
});
test.each([
  "Login plus logo design",
  "Login with logo design",
  "Login including logo design",
  "Login & logo design",
  "Login + logo design",
])("a known feature does not hide extra work in %s", (draft) => {
  const rows = compare(extract("Login"), draft);
  expect(rows.map((r) => [r.draftQuote, r.label])).toEqual([
    ["Login", "Backed"],
    ["logo design", "Check this yourself"],
  ]);
});
test("a draft contact can't hide an unrelated commitment", () => {
  const rows = compare([], "I will deliver logo design to sam@example.com");
  expect(
    rows.some(
      (r) =>
        r.label === "Check this yourself" &&
        r.draftQuote?.includes("logo design"),
    ),
  ).toBe(true);
  expect(JSON.stringify(rows)).not.toContain("@");
});
test.each([
  "sam.o'neill@example.com",
  "test+tag@my-company.co.in",
  "sam@123bank",
  "+91 98765\u00a043210",
  "98765–43210",
  "98765\t43210",
])("mask and restore %s", (contact) => {
  const masked = redact("Reach " + contact + " for login");
  expect(masked.text).toMatch(/^Reach \[(?:PHONE|EMAIL|UPI)_1\] for login$/);
  expect(masked.restore(masked.text)).toBe("Reach " + contact + " for login");
});
test("a later reversal cannot keep a stale include-now value", () => {
  const p = extract(bakery),
    set = round(ask(p), 0);
  const a = reply(p, set, "1A", "reply-1");
  const b = reply(a.points, set, "online ordering no", "reply-2");
  const c = reply(b.points, set, "online ordering yes", "reply-3");
  for (const result of [b, c]) {
    expect(
      result.points.find((p) => p.quote === "online ordering")?.status,
    ).toBe("unclear");
    expect(brief(result.points).body).not.toContain("Include now");
  }
});
test("an unchanged implicit yes cannot resurrect a user-reopened point", () => {
  const p = extract(bakery).map((p) =>
    p.quote === "online ordering" ? { ...p, reasons: ["Marked not sure"] } : p,
  );
  expect(
    reply(p, round(ask(p), 0), "online ordering yes", "r").points.find(
      (p) => p.quote === "online ordering",
    )?.status,
  ).toBe("unclear");
});
