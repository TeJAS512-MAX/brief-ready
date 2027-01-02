import { test, expect } from "vitest";
import { extract } from "../lib/verify";
import { brief } from "../lib/brief";
import { compare } from "../lib/promise";
import { ask } from "../lib/questions";
import { reply, round } from "../lib/reply";
import { bakery } from "../lib/rules";
import { coverage } from "../lib/coverage";

test.each([
  "Build 3 pages. Make it 5 pages.",
  "A 3-page website. We need five pages.",
  "Add a contact form. No forms.",
  "Add login. No log in.",
  "Add online payments. No payments.",
  "Include a gallery. No galleries.",
  "Add 2 forms. No contact forms.",
])("reopen incompatible decisions in %s", (text) => {
  const p = extract(text);
  expect(p.length).toBeGreaterThanOrEqual(2);
  expect(p.every((x) => x.status === "unclear")).toBe(true);
  expect(brief(p).checklist).toBe("");
});
test("separate named pages can coexist", () =>
  expect(extract("Menu page. About page.").map((p) => p.status)).toEqual([
    "confirmed",
    "confirmed",
  ]));
test("separate the main request from a local exclusion", () => {
  expect(
    extract("A website with no login and a contact form.").map((p) => p.status),
  ).toEqual(["confirmed", "excluded", "confirmed"]);
});
test("do not apply this exception to coordinated vetoes", () => {
  expect(extract("No login and no contact form.").map((p) => p.status)).toEqual(
    ["excluded", "excluded"],
  );
});
test.each([
  "₹1.5 lakh",
  "₹15,000.75",
  "₹25,000 per month",
  "$150/hour",
  "INR 2 lakh",
  "₹20k per year",
])("retain the full amount and its scale in %s", (s) => {
  const p = extract("Budget " + s + ".");
  expect(p[0]?.quote).toBe(s);
  expect(p[0].status).toBe("unclear");
});
test.each([
  ["₹1", "₹1.5 lakh"],
  ["$150", "$150/hour"],
  ["₹500", "$500"],
  ["₹10k", "₹10"],
  ["3 pages", "3 revisions"],
])("a forced match cannot approve %s as %s", (a, b) => {
  const p = extract(a);
  expect(compare(p, b, [], { "0": p[0].id })[0].label).not.toBe("Backed");
});
test("repetition keeps both source links but only one checklist task", () => {
  const p = extract("Add login. Login.");
  expect(p).toHaveLength(2);
  expect(brief(p).checklist).toBe("[ ] login");
  expect(compare(p, "Login.").map((r) => r.label)).toEqual(["Backed"]);
});
test("a later veto reopens the reviewed requirement", () => {
  const p = extract("Add a contact form.").map((p) => ({
    ...p,
    checked: true,
  }));
  const next = reply(p, round(ask(p), 0), "No forms.", "reply-1");
  expect(next.points[0].checked).toBe(false);
  expect(brief(next.points).checklist).toBe("");
});
test("a conditional prefix cannot harden numbered answers", () => {
  const p = extract(bakery);
  const r = reply(p, round(ask(p), 0), "Maybe, 1A", "reply-1");
  expect(r.points.find((x) => x.quote === "online ordering")?.status).toBe(
    "unclear",
  );
});
test("an unambiguous month and day can answer a numbered date", () => {
  const p = extract(bakery);
  expect(
    reply(p, round(ask(p), 0), "3 = 25 May", "reply-1").points.find(
      (x) => x.topic === "date",
    )?.value,
  ).toBe("25 May");
});
test("mask contacts without deleting uncovered instructions", () => {
  const s = "Add a blog. Write to team@example.com for Kannada";
  const gaps = coverage(s, "request", extract(s), []);
  expect(gaps.some((g) => g.quote.includes("Kannada"))).toBe(true);
  expect(gaps.map((g) => g.quote).join("/")).not.toMatch(/team|example|com/);
});
test("scope exclusions are not open commitments", () => {
  const body = brief(extract("No login.")).body;
  expect(body).not.toMatch(/To be confirmed.*Outside scope/);
  expect(body).toContain("Outside scope");
});
test("a requested form still needs a field list and recipient", () => {
  const points = extract(bakery);
  expect(brief(points).body).toContain(
    "contact form details — To be confirmed",
  );
  expect(
    ask(points).some(
      (q) => q.line.includes("fields") && q.line.includes("receive"),
    ),
  ).toBe(true);
  expect(brief(extract("No contact form")).body).not.toContain(
    "contact form details",
  );
});
test("a quote reopened by the user stays unresolved if an old answer repeats", () => {
  const points = extract(bakery),
    set = round(ask(points), 0);
  const answered = reply(points, set, "1A", "reply-1").points;
  const reopened = answered.map((p) =>
    p.value
      ? { ...p, status: "unclear" as const, reasons: ["Marked not sure"] }
      : p,
  );
  expect(
    reply(reopened, set, "1A", "reply-2").points.find((p) => p.value)?.status,
  ).toBe("unclear");
});
test("a repeated answer preserves a checked decision", () => {
  const points = extract(bakery),
    set = round(ask(points), 0);
  const answered = reply(points, set, "1A", "reply-1").points.map((p) => ({
    ...p,
    checked: true,
  }));
  expect(
    reply(answered, set, "1A", "reply-2").points.find((p) => p.value)?.checked,
  ).toBe(true);
});
test("a numbered date with a comma keeps its year", () => {
  const points = extract(bakery),
    set = round(ask(points), 0);
  expect(
    reply(points, set, "3 = October 25, 2028", "reply-1").points.find(
      (p) => p.topic === "date",
    )?.value,
  ).toBe("October 25, 2028");
});
