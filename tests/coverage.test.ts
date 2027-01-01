import { test, expect } from "vitest";
import { coverage } from "../lib/coverage";
import { extract } from "../lib/verify";
import { bakery } from "../lib/rules";
test("unmatched half of a sentence remains visible", () => {
  const text = "Add a menu page and make it work in Kannada";
  const gaps = coverage(text, "request", extract(text), []);
  expect(gaps.map((g) => g.quote)).toEqual(["and make it work in Kannada"]);
  expect(coverage(text, "request", extract(text), [gaps[0].id])).toEqual([]);
});
test("ignore filler and preserve repeated offsets", () => {
  expect(coverage(bakery, "request", extract(bakery), [])).toEqual([]);
  expect(
    coverage(
      "Hi, please add a menu page",
      "request",
      extract("Hi, please add a menu page"),
      [],
    ),
  ).toEqual([]);
  expect(coverage("Kannada. Kannada", "r", [], []).map((g) => g.start)).toEqual(
    [0, 9],
  );
});
