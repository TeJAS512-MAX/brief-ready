import { expect, test } from "vitest";
import { extract, missing } from "../lib/verify";
import { compare } from "../lib/promise";
import { brief } from "../lib/brief";

test.each(["can't", "can’t", "cannot"])(
  "a launch dependency is required (%s)",
  (word) => {
    const p = extract("We " + word + " launch without online payments");
    expect(p).toContainEqual(
      expect.objectContaining({
        quote: "online payments",
        status: "confirmed",
      }),
    );
    expect(brief(p).checklist).toContain("online payments");
  },
);
test("an actual omission is still excluded", () => {
  expect(extract("Launch without online payments")[0].status).toBe("excluded");
});
test("why not is a suggestion", () => {
  const p = extract("Why not add a blog?");
  expect(p[0]).toMatchObject({ quote: "blog", status: "unclear" });
  expect(brief(p).checklist).toBe("");
});
test("a budget ceiling keeps the qualifier in the brief", () => {
  const p = extract("Budget is not more than 30k");
  expect(p).toHaveLength(1);
  expect(p[0]).toMatchObject({
    topic: "budget",
    quote: "not more than 30k",
    status: "unclear",
  });
  expect(missing(p)).not.toContain("budget");
  expect(brief(p).body).toContain("not more than 30k");
  expect(compare(p, "30k")[0].label).not.toBe("Backed");
});
test("customers can book appointments", () => {
  const p = extract("Customers should be able to book appointments");
  expect(p).toContainEqual(
    expect.objectContaining({
      quote: "book appointments",
      category: "feature",
      status: "confirmed",
    }),
  );
  expect(brief(p).checklist).toContain("book appointments");
});
test.each([
  "Thanks for reaching out",
  "Thank you for reaching out!",
  "Thanks for getting in touch.",
])("skip greeting %s", (greeting) => {
  expect(compare([], greeting)).toEqual([]);
});
test("ignore greeting even if the model proposes it, retain actual work", () => {
  const text = "Thanks for reaching out, I will add a blog and logo design.";
  expect(
    compare([], text, [
      { draftQuote: "Thanks for reaching out", pointId: null },
    ]).map((r) => r.draftQuote),
  ).toEqual(["blog", "logo design"]);
});
