import { expect, test } from "vitest";
import { extract } from "../lib/verify";
import { bakery } from "../lib/rules";
import { brief } from "../lib/brief";
import { ask } from "../lib/questions";
test("only confirmed work is on checklist", () => {
  const p = extract(bakery),
    b = brief(p);
  expect(b.checklist).toContain("contact form");
  expect(b.checklist).not.toContain("online ordering");
  expect(b.body).toContain("To be confirmed");
  expect(b.label).toBe("Draft, not checked");
  expect(brief(p.map((x) => ({ ...x, checked: true }))).label).toBe(
    "Confirmed lines checked",
  );
});
test("five actionable questions", () => {
  const qs = ask(extract(bakery));
  expect(qs).toHaveLength(5);
  expect(qs[0].line).toMatch(/ordering/);
  expect(qs[1].options.length).toBe(2);
  expect(qs[2].topic).toBe("date");
});
