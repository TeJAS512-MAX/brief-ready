import { test, expect } from "vitest";
import { speakers, clientText, sentences, unsure } from "../lib/review";
import { extract } from "../lib/verify";
import { ask } from "../lib/questions";
test("separate the client from the builder", () => {
  const chat = "Alex: Need a menu page\nMe: We can add login\nAlex: No rush";
  expect(speakers(chat)).toEqual(["Alex", "Me"]);
  expect(clientText(chat, "Alex")).toBe("Need a menu page\nNo rush");
});
test("mark one sentence without changing another", () => {
  const t = "Blog. Login.",
    p = unsure(extract(t), sentences(t, "request")[0]);
  expect(p.map((x) => x.status)).toEqual(["unclear", "confirmed"]);
  expect(ask(p)[0].line).toContain("Blog");
});
test("uncaptured sentences get their own question", () => {
  const s = sentences("Regional options.", "request")[0];
  expect(ask(unsure([], s))[0].line).toContain("Regional options");
});
