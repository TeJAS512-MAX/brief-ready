import { expect, test, vi, afterEach, beforeEach } from "vitest";
import { POST } from "../app/api/analyze/route";
import { bakery } from "../lib/rules";
import { quota } from "../app/api/model";
const generate = vi.hoisted(() => vi.fn());
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    constructor(options: { apiVersion: string }) {
      expect(options.apiVersion).toBe("v1beta");
    }
    models = { generateContent: generate };
  },
}));
beforeEach(() => {
  vi.stubEnv("OPENAI_API_KEY", "");
});
afterEach(() => vi.unstubAllEnvs());
function call(text: string) {
  return POST(
    new Request("http://localhost/api/analyze", {
      method: "POST",
      body: JSON.stringify({ text }),
    }),
  );
}
test("4000 character maximum", async () =>
  expect((await call("x".repeat(4001))).status).toBe(400));
test("no credentials gives partial", async () => {
  vi.stubEnv("GEMINI_API_KEY", "");
  expect((await (await call(bakery)).json()).partial).toBe(true);
});
test("strict response and quote check", async () => {
  vi.stubEnv("GEMINI_API_KEY", "test");
  generate.mockResolvedValueOnce({
    text: '{"points":[{"category":"feature","quote":"contact form"},{"category":"feature","quote":"fiction"}]}',
  });
  expect((await (await call(bakery)).json()).points).toEqual([
    { category: "feature", quote: "contact form" },
  ]);
  generate.mockResolvedValueOnce({
    text: '{"points":[{"category":"feature","quote":"contact form","status":"confirmed"}]}',
  });
  expect((await (await call(bakery)).json()).partial).toBe(true);
});
test("per visitor, minute reset and daily ceiling", () => {
  const allow = quota(1, 2);
  expect([
    allow("a", 0),
    allow("a", 1),
    allow("b", 2),
    allow("a", 60000),
    allow("a", 86400000),
  ]).toEqual([true, false, true, false, true]);
});
test("keep length validation in Zod outside Gemini generation schema", async () => {
  vi.stubEnv("GEMINI_API_KEY", "test");
  generate.mockResolvedValueOnce({ text: '{"points":[]}' });
  await call(bakery);
  expect(
    JSON.stringify(generate.mock.calls.at(-1)?.[0].config.responseJsonSchema),
  ).not.toMatch(/maxLength|maxItems/);
});
test("pairing accepts only existing draft phrases and reference IDs", async () => {
  vi.stubEnv("GEMINI_API_KEY", "test");
  const { POST: pair } = await import("../app/api/pair/route");
  generate.mockResolvedValueOnce({
    text: JSON.stringify({
      pairs: [
        { draftQuote: "blog", pointId: "p" },
        { draftQuote: "fake", pointId: "p" },
        { draftQuote: "blog", pointId: "wrong" },
      ],
    }),
  });
  const r = await pair(
    new Request("http://localhost/api/pair", {
      method: "POST",
      body: JSON.stringify({
        draft: "blog only",
        points: [{ id: "p", quote: "blog" }],
      }),
    }),
  );
  expect((await r.json()).pairs).toEqual([
    { draftQuote: "blog", pointId: "p" },
  ]);
});
