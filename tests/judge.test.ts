import { expect, test } from "vitest";
import { extract } from "../lib/verify";
import { speakers } from "../lib/review";
import { compare } from "../lib/promise";
import { coverage } from "../lib/coverage";

const cases = [
  ["Add a gallery to the portfolio.", "gallery", "confirmed"],
  ["Our old website has a blog.", "blog", "unclear"],
  ["The current app includes login.", "login", "unclear"],
  ["Choose a blog or a gallery.", "gallery", "unclear"],
  ["Could we add checkout?", "checkout", "unclear"],
  ["We don’t need a chatbot.", "chatbot", "excluded"],
  ["Add a contact form. Actually drop it.", "contact form", "unclear"],
  ["I will provide photos.", "I will provide photos", "confirmed"],
  ["Launch by 25 May.", "by 25 May", "confirmed"],
  ["We may need registration.", "registration", "unclear"],
  ["Launch by 31/02/2027.", "by 31/02/2027", "unclear"],
  ["Budget up to ₹50,000.", "₹50,000", "unclear"],
  ["Build a landing page without login.", "landing page", "confirmed"],
  ["Include a menu page and maybe online ordering.", "menu page", "confirmed"],
  ["Add search and no payments.", "payments", "excluded"],
  ["We used to have bookings.", "bookings", "unclear"],
  ["The dashboard is optional.", "dashboard", "unclear"],
  ["Add a map. Skip the map.", "map", "unclear"],
  ["Please add inventory.", "inventory", "confirmed"],
  ["Build a mobile app with three revisions.", "three revisions", "confirmed"],
];
test.each(cases)("%s", (text, quote, status) => {
  const points = extract(text);
  expect(points.find((p) => p.quote === quote)?.status).toBe(status);
  for (const p of points) {
    expect(text.slice(p.start, p.end)).toBe(p.quote);
    expect(p.checked).toBe(false);
  }
});
test("ordinary scope headings are not people", () =>
  expect(speakers("Budget: ₹5000\nDeadline: Friday\nFeatures: Login")).toEqual(
    [],
  ));
test("a chat can contain multiline scope headings", () =>
  expect(speakers("Me: Hi\nSam: Hello\nBudget: ₹5000")).toEqual(["Me", "Sam"]));
test("urgent timing belongs to date", () =>
  expect(extract("Launch ASAP")[0].topic).toBe("date"));
test("a firm date is not excluded because another feature was dropped", () =>
  expect(
    compare(extract("Launch Friday."), "Launch Friday without login.")[0].label,
  ).toBe("Backed"));
test("a bigger quantity needs review even if the feature matches", () =>
  expect(compare(extract("Add 2 forms."), "Add 10 forms.")[0].label).not.toBe(
    "Backed",
  ));
test("unknown text is visible for manual review", () =>
  expect(
    coverage("Please support Kannada", "reply-1", [], [])[0].quote,
  ).toContain("Kannada"));

import { reply, round } from "../lib/reply";
import { ask } from "../lib/questions";
import { bakery } from "../lib/rules";
test("a withdrawal without a noun reopens the previous decision", () => {
  const p = extract("Include login.").map((x) => ({ ...x, checked: true }));
  const next = reply(p, round(ask(p), 0), "Actually drop it.", "reply-1");
  expect(next.points[0].checked).toBe(false);
  expect(next.points[0].status).toBe("unclear");
});
test("numbered choices cannot revive a manual exclusion", () => {
  const p = extract(bakery),
    set = round(ask(p), 0);
  const revised = p.map((x) =>
    x.quote === "online ordering"
      ? { ...x, status: "excluded" as const, reportedByUser: true }
      : x,
  );
  expect(
    reply(revised, set, "1A", "reply-1").points.find(
      (x) => x.quote === "online ordering",
    )?.status,
  ).not.toBe("confirmed");
});
test("conditional free text stays tentative across a comma", () => {
  const p = extract(bakery);
  const next = reply(
    p,
    round(ask(p), 0),
    "If possible, add a gallery",
    "reply-1",
  );
  expect(next.points.find((x) => x.quote === "gallery")?.status).toBe(
    "unclear",
  );
});
test("no match for a fragment inside a larger draft word", () => {
  expect(
    compare([], "catalog", [{ draftQuote: "log", pointId: null }]),
  ).toHaveLength(0);
});
test("a changed quantity cannot be approved by forcing a match", () => {
  const p = extract("2 forms");
  expect(compare(p, "10 forms", [], { "0": p[0].id })[0].label).not.toBe(
    "Backed",
  );
});

import { missing } from "../lib/verify";
test("Round 1 · a relaxed deadline after Friday reopens the original date", () => {
  const p = extract("Deliver Friday.").map((x) => ({ ...x, checked: true }));
  const r = reply(p, round(ask(p), 0), "No rush.", "reply-1");
  expect(r.points.map((x) => x.quote)).toEqual(["Friday", "No rush"]);
  expect(
    r.points.every(
      (x) =>
        x.status === "unclear" &&
        !x.checked &&
        x.reasons.includes("Conflicting messages"),
    ),
  ).toBe(true);
});
test("Round 1 · a reference site cannot imply features", () => {
  expect(
    extract("Make it like Amazon.").map((p) => [p.quote, p.status]),
  ).toEqual([["like Amazon", "unclear"]]);
});
test("Round 1 · one independently specified missing decision per sample", () => {
  const absent = [
    "pages",
    "hosting",
    "date",
    "budget",
    "design",
    "responsibilities",
    "content",
    "features",
    "revisions",
    "definition of done",
    "pages",
    "hosting",
    "date",
    "budget",
    "design",
    "responsibilities",
    "content",
    "pages",
    "revisions",
    "definition of done",
  ];
  expect(absent.length).toBe(cases.length);
  cases.forEach(([text], i) =>
    expect(missing(extract(text)), text).toContain(absent[i]),
  );
});

test.each([
  ["Login isn’t required.", "Login", "excluded"],
  ["We haven’t decided on a blog.", "blog", "unclear"],
  ["We paid ₹25000 for the last site.", "₹25000", "unclear"],
  ["Can we add a blog", "blog", "unclear"],
  ["We have a gallery already.", "gallery", "unclear"],
  ["We need a website, not a blog.", "website", "confirmed"],
  ["No need for login, just a gallery.", "gallery", "confirmed"],
  ["Add contact form only if we get approval.", "contact form", "unclear"],
  ["Around ₹15,000 if possible.", "₹15,000", "unclear"],
  ["Add gallery and exclude login.", "login", "excluded"],
  ["The old quote was ₹10,000. Now ₹18,000.", "₹18,000", "unclear"],
])("extra wording · %s", (text, q, status) =>
  expect(extract(text).find((p) => p.quote === q)?.status).toBe(status),
);
test("an explicitly unlimited draft is still broad when negation applies only to another feature", () => {
  expect(compare([], "Unlimited revisions without login")[0].label).toBe(
    "Broad promise",
  );
});
test("a date cannot be silently superseded by a later uncertain answer", () => {
  const p = extract("Launch Friday");
  expect(
    reply(p, round(ask(p), 0), "Maybe Monday", "reply-1").points.every(
      (point) => point.status !== "confirmed",
    ),
  ).toBe(true);
});
