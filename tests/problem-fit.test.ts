import { expect, test } from "vitest";
import { extract, missing } from "../lib/verify";
import { brief } from "../lib/brief";
import { ask } from "../lib/questions";
import { compare } from "../lib/promise";
import { reply, round } from "../lib/reply";

test.each([
  [
    "Build a logo and brand guide for a dental clinic.",
    ["logo", "brand guide"],
  ],
  ["I need a five-slide pitch deck by Friday.", ["five-slide pitch deck"]],
  [
    "Create wireframes for a mobile app. Development is out of scope.",
    ["wireframes for a mobile app"],
  ],
  ["I need a website, no blog, no payments.", ["website"]],
  [
    "Our competitor has a gallery and a blog. We need a landing page.",
    ["landing page"],
  ],
  ["We need a website. Login is phase two.", ["website"]],
  ["We are replacing our blog with a shop page.", ["shop page"]],
  [
    "Build a page in Kannada and English. No translation required.",
    ["page in Kannada and English"],
  ],
  ["We need a website. No login or signup.", ["website"]],
] as const)(
  "only promised work goes on the checklist · %s",
  (source, tasks) => {
    const p = extract(source);
    expect(brief(p).checklist).toBe(tasks.map((t) => "[ ] " + t).join("\n"));
    for (const x of p) expect(source.slice(x.start, x.end)).toBe(x.quote);
  },
);
test.each([
  "Build a logo and brand guide.",
  "I need a five-slide pitch deck by Friday.",
  "Create wireframes for a mobile app.",
])("avoid hosting and development questions · %s", (s) => {
  const points = extract(s);
  expect(missing(points)).not.toContain("hosting");
  expect(ask(points).map((q) => q.topic)).toContain("definition of done");
  expect(
    ask(points)
      .map((q) => q.line)
      .join(" "),
  ).not.toMatch(/launch|screens|hosting|maintain this/i);
});
test.each([
  "We can spend ₹10,000 on hosting only.",
  "The agency offered ₹30,000 last week.",
  "Our competitor paid ₹20,000.",
  "Hosting costs ₹5000.",
  "The other bidder quoted ₹5,000.",
])(
  "never promote a reference price to an agreed project budget · %s",
  (source) => {
    const p = extract(source).find((p) => p.topic === "budget");
    expect(p?.status).toBe("unclear");
    expect(compare(extract(source), p!.quote)[0].label).not.toBe("Backed");
  },
);
test("pricing alternatives stay open", () =>
  expect(
    extract("Can you quote a website with and without online payments?").find(
      (p) => p.quote === "online payments",
    )?.status,
  ).toBe("unclear"));
test("a later phase cannot become a current promise", () => {
  const p = extract("We need a website. Login is phase two.");
  expect(compare(p, "Login")[0].label).not.toBe("Backed");
  expect(ask(p)[0].line).toContain("Login");
});
test("a competitor example gets a clarification, not an assumed feature", () => {
  const p = extract("Our competitor has a gallery.");
  expect(ask(p)[0].line).not.toContain("When should we include");
  expect(ask(p)[0].line).toContain("gallery");
});
test("approval wording keeps its evidence", () => {
  const p = extract(
    "Build a simple app. Done means a student can register and download a receipt.",
  );
  expect(p.find((x) => x.topic === "definition of done")?.quote).toBe(
    "Done means a student can register and download a receipt",
  );
  expect(brief(p).checklist).not.toMatch(/register/);
});
test("fully specified owner and action are preserved", () => {
  const p = extract("We will provide the copy. You will supply the photos.");
  expect(brief(p).body).toContain("We will provide the copy");
  expect(brief(p).body).toContain("You will supply the photos");
});
test("a new subject after a comma is not a blanket exemption", () => {
  expect(extract("No login, no gallery.").map((x) => x.status)).toEqual([
    "excluded",
    "excluded",
  ]);
});
test("a delayed decision in a reply reopens checked work", () => {
  const p = extract("Add login.").map((x) => ({ ...x, checked: true }));
  const updated = reply(p, round(ask(p), 0), "Login is phase two.", "reply-1");
  expect(brief(updated.points).checklist).toBe("");
  expect(updated.points[0].checked).toBe(false);
});
test("client-supplied design assets stay out of the builder tasks", () => {
  expect(
    brief(extract("We already have a logo. Build a website.")).checklist,
  ).toBe("[ ] website");
  expect(brief(extract("We need you to use our logo.")).checklist).toBe("");
});
test("mixed projects retain software decisions", () => {
  expect(missing(extract("Create a logo and build a website."))).toContain(
    "hosting",
  );
});
test("a draft cannot promote a request for wireframes to an app build", () => {
  const p = extract("Create wireframes for a mobile app.");
  expect(
    compare(p, "I will build the mobile app.").some(
      (r) => r.label === "Added by you" || r.label === "Check this yourself",
    ),
  ).toBe(true);
});
test("an actual asset request gets a matching draft row", () => {
  const p = extract("I need a logo design.");
  expect(brief(p).checklist).toBe("[ ] logo design");
  expect(compare(p, "I will deliver logo design.")[0]?.label).toBe("Backed");
});
test("a timeline and a clear budget are not blanket-downgraded", () => {
  expect(
    extract("My budget is ₹30,000. Launch by 1 May 2028.").map((p) => p.status),
  ).toEqual(["confirmed", "confirmed"]);
});
test("the official sample has no false coverage warning", async () => {
  const { coverage } = await import("../lib/coverage");
  const text = "Build a modern website quickly";
  expect(coverage(text, "request", extract(text), [])).toEqual([]);
});
test("an explicit exclusion and a request for options are different", () => {
  expect(extract("Build without online payments.")[0].status).toBe("excluded");
  expect(extract("Price it with or without online payments.")[0].status).toBe(
    "unclear",
  );
});
test("old work does not silently return as confirmed through bare named answers", () => {
  const p = extract("Login is phase two.");
  const next = reply(p, round(ask(p), 0), "login yes", "reply-1");
  expect(brief(next.points).checklist).toBe("");
});
test.each(["existing customers", "registered users", "verified students"])(
  "preserve an access restriction for %s",
  (group) => {
    const p = extract(
      "Booking is essential. It must only work for " + group + ".",
    );
    expect(p).toContainEqual(
      expect.objectContaining({
        category: "constraint",
        status: "confirmed",
        quote: "only work for " + group,
      }),
    );
  },
);
test("a form recipient leaves only the field list to clarify", () => {
  const p = extract(
    "Need a menu page and contact form. Send submissions to our manager.",
  );
  expect(brief(p).body).toContain("Send submissions to our manager");
  expect(missing(p)).toContain("contact form fields");
  expect(missing(p)).not.toContain("contact form details");
});
test("a stated zero needs clarification rather than being treated as absent", () => {
  const p = extract("I want a website. My budget is zero.");
  expect(p).toContainEqual(
    expect.objectContaining({
      topic: "budget",
      status: "unclear",
      quote: "budget is zero",
    }),
  );
});
test("a role mention alone does not grant access", () => {
  expect(
    extract("Our existing customers asked for a blog.").some(
      (p) => p.status === "confirmed",
    ),
  ).toBe(false);
});
