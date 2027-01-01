import { test, expect } from "vitest";
import { compare } from "../lib/promise";
import { extract } from "../lib/verify";
import { bakery, draftExample } from "../lib/rules";
const points = extract(bakery);
test("bakery has exactly five results", () => {
  expect(
    compare(points, draftExample).map((r) => [
      r.draftQuote ?? r.client,
      r.label,
    ]),
  ).toEqual([
    ["menu page", "Backed"],
    ["online ordering", "Hardened"],
    ["before Diwali", "Hardened"],
    ["₹15,000", "Added by you"],
    ["contact form", "Left out"],
  ]);
});
test("reject invented draft evidence and negated claims", () => {
  const r = compare(points, "Online ordering is not included.", [
    { draftQuote: "invented", pointId: "bad" },
  ]);
  expect(r[0].label).toBe("Excluded by you");
  expect(r.some((x) => x.draftQuote === "invented")).toBe(false);
});
test("conditional draft and broad words", () => {
  expect(compare(points, "Maybe online ordering later")[0].label).not.toBe(
    "Hardened",
  );
  expect(compare(points, "I promise everything")[0].label).toBe(
    "Broad promise",
  );
});
test("a changed amount cannot be backed", () =>
  expect(compare(extract("Budget ₹15000"), "₹150")[0].label).toBe(
    "Added by you",
  ));
