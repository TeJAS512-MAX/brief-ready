import { expect, test } from "vitest";
import { brief } from "../lib/brief";
import { ask } from "../lib/questions";
import { extract, missing } from "../lib/verify";

test("the event example confirms only the website and asks for missing scope", () => {
  const source = "Build a modern website quickly";
  const points = extract(source);
  expect(points.map((p) => [p.quote, p.status])).toEqual([
    ["modern", "unclear"],
    ["website", "confirmed"],
    ["quickly", "unclear"],
  ]);
  expect(brief(points).checklist).toBe("[ ] website");
  expect(brief(points).body).toContain("date — To be confirmed · quickly");
  expect(missing(points)).toEqual(
    expect.arrayContaining([
      "pages",
      "features",
      "content",
      "definition of done",
    ]),
  );
  const qs = ask(points);
  expect(qs.map((q) => q.topic).sort()).toEqual([
    "content",
    "date",
    "design",
    "features",
    "pages",
  ]);
  expect(qs.find((q) => q.topic === "date")?.line).toContain("quickly");
});
test.each([
  ["Build a 3-page website.", "3-page website", "pages"],
  ["Make a five-page site.", "five-page site", "pages"],
  ["I’ll supply copy and photos.", "I’ll supply copy and photos", "content"],
  ["We will provide the content.", "We will provide the content", "content"],
  ["You will handle hosting.", "You will handle hosting", "hosting"],
  ["Must be mobile-friendly.", "mobile-friendly", "constraint"],
  ["Support Android and iOS.", "Android and iOS", "constraint"],
  ["Launch by October 25.", "by October 25", "date"],
])("capture the stated scope of %s", (source, quote, topic) => {
  const points = extract(source);
  expect(points).toEqual([
    expect.objectContaining({
      quote,
      topic,
      status: "confirmed",
      checked: false,
    }),
  ]);
  expect(source.slice(points[0].start, points[0].end)).toBe(quote);
});
test.each([
  "Launch by February 30.",
  "Launch by 15 Octoberish.",
  "We need 3 to 5 pages.",
  "We need up to 4 pages.",
  "Maybe a 3-page website.",
])("never assert an uncertain number in %s", (source) => {
  expect(extract(source).some((p) => p.status === "confirmed")).toBe(false);
});
test("capture one responsibility without assigning a second owner", () => {
  const p = extract("We provide the copy. You handle hosting.");
  expect(brief(p).checklist).toBe(
    "[ ] We provide the copy\n[ ] You handle hosting",
  );
  expect(missing(p)).toContain("responsibilities");
});

test("sign off alone never means the acceptance criteria are settled", () => {
  expect(extract("Need sign off.")[0].status).toBe("unclear");
});
test("a real month-first date gets calendar validation", () => {
  expect(extract("Launch by February 30.")[0]?.status).toBe("unclear");
});
