import { expect, test } from "vitest";
import { extract, missing } from "../lib/verify";
import { compare } from "../lib/promise";
import { reply, round } from "../lib/reply";
import { ask } from "../lib/questions";
import { bakery } from "../lib/rules";
import { brief } from "../lib/brief";

test.each([
  ["No problem if you add a gallery.", "gallery", "unclear"],
  [
    "We need a login page, not just a contact form.",
    "contact form",
    "confirmed",
  ],
  ["Don't forget the contact form.", "contact form", "confirmed"],
  ["Don’t forget the contact form.", "contact form", "confirmed"],
  ["Do not forget the contact form.", "contact form", "confirmed"],
  ["Don't forget we don't need a blog.", "blog", "excluded"],
  ["We don't need a blog.", "blog", "excluded"],
  ["Forget the contact form.", "contact form", "unclear"],
  ["We want an e-commerce store", "e-commerce store", "confirmed"],
  ["Add a video section", "video section", "confirmed"],
  ["students register and pay fees online", "register", "confirmed"],
  ["students register and pay fees online", "pay fees online", "confirmed"],
  ["Students pay fees", "pay fees", "confirmed"],
])("%s · %s", (s, quote, status) =>
  expect(extract(s).find((p) => p.quote === quote)?.status).toBe(status),
);

test.each(["1.5 lakh", "2 lakhs", "20000", "20,000"])(
  "budget %s stays exact and currency stays open",
  (amount) => {
    const p = extract("My budget is " + amount);
    expect(p).toContainEqual(
      expect.objectContaining({
        topic: "budget",
        quote: amount,
        status: "unclear",
      }),
    );
    expect(missing(p)).not.toContain("budget");
  },
);
test("other numbers are not budgets", () =>
  expect(
    extract("Expect 20000 visitors").some((p) => p.topic === "budget"),
  ).toBe(false));
test.each([
  ["next month", "unclear"],
  ["end of March", "unclear"],
  ["25th October", "confirmed"],
  ["31st February", "unclear"],
  ["25th May", "confirmed"],
])("date %s", (s, status) => {
  expect(extract(s)).toContainEqual(
    expect.objectContaining({ topic: "date", quote: s, status }),
  );
});
test("direct feature answer keeps identity and updates the other decisions", () => {
  const points = extract(bakery);
  const original = points.find((p) => p.quote === "online ordering")!;
  const result = reply(
    points,
    round(ask(points), 0),
    "online ordering yes, budget is ₹20,000",
    "reply-1",
  );
  const matches = result.points.filter((p) => p.quote === "online ordering");
  expect(matches).toHaveLength(1);
  expect(matches[0]).toMatchObject({
    id: original.id,
    status: "confirmed",
    checked: false,
  });
  expect(matches[0].history.join(" ")).toContain("online ordering yes");
  expect(brief(result.points).checklist).toContain("online ordering");
  expect(
    result.points.some((p) => p.topic === "budget" && p.quote === "₹20,000"),
  ).toBe(true);
  expect(original.status).toBe("unclear");
});
test("a conditional yes never settles a feature", () => {
  const p = extract(bakery);
  const next = reply(
    p,
    round(ask(p), 0),
    "online ordering yes if possible",
    "r",
  );
  expect(
    next.points.some(
      (x) => x.quote === "online ordering" && x.status === "confirmed",
    ),
  ).toBe(false);
});
test.each([
  [
    "I will also do social media marketing and logo design.",
    ["social media marketing", "logo design"],
  ],
  ["Add a blog and logo design.", ["logo design"]],
  [
    "Custom typography. Brand colours and packaging.",
    ["Custom typography", "Brand colours", "packaging"],
  ],
  [
    "Menu page, photography and delivery setup.",
    ["photography", "delivery setup"],
  ],
  ["I can arrange courier dispatch.", ["courier dispatch"]],
] as const)(
  "unmatched draft items get their own review · %s",
  (draft, items) => {
    const rows = compare(extract(bakery), draft).filter(
      (r) => r.label === "Check this yourself",
    );
    expect(rows.map((r) => r.draftQuote)).toEqual(items);
    for (const r of rows)
      expect(
        draft.slice(Number(r.key), Number(r.key) + r.draftQuote!.length),
      ).toBe(r.draftQuote);
  },
);
test("keep a one-word final and item", () => {
  expect(compare([], "Add login and photography").map((r) => r.label)).toEqual([
    "Added by you",
    "Check this yourself",
  ]);
});
test("a suggested match cannot swallow two unrecognized items", () => {
  const draft = "social media marketing and logo design";
  expect(
    compare([], draft, [{ draftQuote: draft, pointId: null }]).map(
      (r) => r.draftQuote,
    ),
  ).toEqual(["social media marketing", "logo design"]);
});
test("the unknown part survives a compound draft with a known feature", () => {
  expect(
    compare([], "Login and logo design", [
      { draftQuote: "Login and logo design", pointId: null },
    ]).map((r) => r.draftQuote),
  ).toEqual(["Login", "logo design"]);
});
test("no duplicate on a negative answer and a later correction", () => {
  const p = extract(bakery),
    s = round(ask(p), 0);
  const a = reply(p, s, "online ordering no", "reply-1");
  expect(
    a.points.filter((x) => x.quote === "online ordering").map((x) => x.status),
  ).toEqual(["excluded"]);
  const b = reply(a.points, s, "online ordering yes", "reply-2");
  expect(
    b.points.filter((x) => x.quote === "online ordering").map((x) => x.status),
  ).toEqual(["unclear"]);
});
test("a budget cannot borrow a matching number elsewhere", () => {
  expect(
    extract("Budget 20000. Expect 20000 visitors.").filter(
      (p) => p.topic === "budget",
    ),
  ).toHaveLength(1);
});
test("an ordinal reply can settle the date", () => {
  const p = extract(bakery);
  expect(
    reply(p, round(ask(p), 0), "3 = 25th October", "reply-1").points.find(
      (x) => x.topic === "date",
    )?.value,
  ).toBe("25th October");
});
