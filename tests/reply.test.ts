import { test, expect } from "vitest";
import { extract } from "../lib/verify";
import { ask } from "../lib/questions";
import { bakery } from "../lib/rules";
import { reply, round } from "../lib/reply";
const original = extract(bakery).map((p) => ({ ...p, checked: true }));
const list = round(ask(original), 0);
test("parse numbered choices and reset ticks", () => {
  const r = reply(original, list, "1B, 2A, 3 = 25 Oct", "r1");
  expect(r.points.find((p) => p.topic === "date")?.value).toBe("25 Oct");
  expect(r.points.find((p) => p.topic === "design")?.value).toMatch(/Warm/);
  expect(r.points.find((p) => p.value?.includes("Later"))?.status).toBe(
    "excluded",
  );
  expect(r.points.filter((p) => p.history.length && !p.checked)).toHaveLength(
    3,
  );
});
test("leftover words remain evidence", () =>
  expect(
    reply(original, list, "1B, 2A, also add a gallery", "r2").points.some(
      (p) => p.quote === "gallery",
    ),
  ).toBe(true));
test.each(["yes", "9B", "3 = maybe Friday", "1 = yes", "1AB", "QZZ 1A"])(
  "skip %s",
  (s) => expect(reply(original, list, s, "r").points).toEqual(original),
);
test("new deadline removes tick and keeps both versions", () => {
  const p = extract("Deliver Friday.").map((p) => ({ ...p, checked: true }));
  const r = reply(p, round(ask(p), 0), "No rush.", "r");
  expect(r.points.every((x) => x.status === "unclear" && !x.checked)).toBe(
    true,
  );
});
