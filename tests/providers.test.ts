import { beforeEach, afterEach, vi, test, expect } from "vitest";
import { POST as analyze } from "../app/api/analyze/route";
import { POST as pair } from "../app/api/pair/route";
const backup = vi.hoisted(() => vi.fn());
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent: backup };
  },
}));
const primary = vi.fn();
const suggestions = { points: [{ category: "feature", quote: "login" }] };
const ok = (data: unknown) =>
  Response.json({
    status: "completed",
    output: [
      {
        type: "message",
        content: [{ type: "output_text", text: JSON.stringify(data) }],
      },
    ],
  });
function request(data: unknown) {
  return new Request("http://localhost", {
    method: "POST",
    body: JSON.stringify(data),
  });
}
beforeEach(() => {
  vi.stubEnv("OPENAI_API_KEY", "dummy-openai");
  vi.stubEnv("GEMINI_API_KEY", "dummy-gemini");
  vi.stubGlobal("fetch", primary);
  backup.mockResolvedValue({ text: JSON.stringify(suggestions) });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});
test("OpenAI gets masked input and only suggestions reach the client", async () => {
  primary.mockResolvedValue(ok(suggestions));
  const result = await (
    await analyze(request({ text: "login for test@example.org" }))
  ).json();
  expect(result).toEqual({
    ...suggestions,
    provider: "OpenAI",
    partial: false,
  });
  expect(backup).not.toHaveBeenCalled();
  const [url, opts] = primary.mock.calls[0];
  expect(url).toBe("https://api.openai.com/v1/responses");
  expect(JSON.parse(opts.body).store).toBe(false);
  expect(opts.body).not.toContain("test@example.org");
  expect(opts.body).not.toContain("dummy-");
});
test("draft matching works through OpenAI", async () => {
  const data = { pairs: [{ pointId: "p", draftQuote: "login" }] };
  primary.mockResolvedValue(ok(data));
  const r = await pair(
    request({ draft: "login", points: [{ id: "p", quote: "login" }] }),
  );
  expect(await r.json()).toEqual({
    ...data,
    provider: "OpenAI",
    partial: false,
  });
});
test.each(["quota", "timeout", "invalid"])(
  "Gemini takes over after %s",
  async (error) => {
    if (error === "timeout") primary.mockRejectedValue(Error("timeout"));
    else
      primary.mockResolvedValue(
        error === "quota"
          ? new Response("", { status: 429 })
          : ok({ points: "invalid" }),
      );
    expect(await (await analyze(request({ text: "login" }))).json()).toEqual({
      ...suggestions,
      provider: "Gemini",
      partial: false,
    });
    expect(backup).toHaveBeenCalledOnce();
  },
);
test("no provider error or secret reaches browser on total failure", async () => {
  primary.mockRejectedValue(Error("dummy-openai"));
  backup.mockRejectedValue(Error("dummy-gemini"));
  expect(await (await analyze(request({ text: "login" }))).json()).toEqual({
    partial: true,
    points: [],
    provider: null,
  });
});
test("an explicit refusal is not routed to a second provider", async () => {
  primary.mockResolvedValue(
    Response.json({
      status: "completed",
      output: [{ type: "message", content: [{ type: "refusal" }] }],
    }),
  );
  expect(
    (await (await analyze(request({ text: "login" }))).json()).partial,
  ).toBe(true);
  expect(backup).not.toHaveBeenCalled();
});
