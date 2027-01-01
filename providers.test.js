const { test } = require("node:test");
const assert = require("node:assert/strict");
const sample = "Please add a custom colour picker.";
const finding = { name: "Picker", quote: "custom colour picker" };
function openResponse(findings) {
  return Response.json({
    status: "completed",
    output: [
      {
        type: "message",
        content: [{ type: "output_text", text: JSON.stringify({ findings }) }],
      },
    ],
  });
}
function googleResponse() {
  return Response.json({
    candidates: [
      {
        finishReason: "STOP",
        content: { parts: [{ text: JSON.stringify([finding]) }] },
      },
    ],
  });
}
async function run(
  t,
  responses,
  { open = true, google = true, text = sample } = {},
) {
  const saved = process.env;
  process.env = {
    ...saved,
    OPENAI_API_KEY: open ? "test-primary" : "",
    GEMINI_API_KEY: google ? "test-secondary" : "",
    OPENAI_MODEL: "",
  };
  t.after(() => {
    process.env = saved;
  });
  const calls = [];
  t.mock.method(global, "fetch", async (url, options) => {
    calls.push({
      url,
      headers: options.headers,
      body: JSON.parse(options.body),
    });
    return responses[calls.length - 1]();
  });
  delete require.cache[require.resolve("./api/analyse")];
  const result = { calls };
  await require("./api/analyse")(
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: { text },
    },
    {
      writeHead(status, headers) {
        result.status = status;
        result.provider = headers["X-BriefReady-Provider"];
      },
      end(raw) {
        result.data = JSON.parse(raw);
      },
    },
  );
  return result;
}
test("OpenAI first, strict schema, no second request, only grounded fields", async (t) => {
  const r = await run(t, [
    () =>
      openResponse([
        { ...finding, extra: true },
        { name: "Invented", quote: "billing" },
      ]),
  ]);
  assert.equal(r.status, 200);
  assert.equal(r.provider, "OpenAI");
  assert.equal(r.calls.length, 1);
  const { url, body, headers } = r.calls[0];
  assert.equal(url, "https://api.openai.com/v1/responses");
  assert.equal(headers.Authorization, "Bearer test-primary");
  assert.equal(headers["x-goog-api-key"], undefined);
  assert.equal(body.input, sample);
  assert.equal(body.store, false);
  assert.equal(body.text.format.strict, true);
  assert.deepEqual(r.data, [finding]);
});
for (const [reason, fail] of [
  ["quota", () => new Response("", { status: 429 })],
  ["invalid credentials", () => new Response("", { status: 401 })],
  [
    "timeout",
    () => {
      throw new DOMException("Timeout", "TimeoutError");
    },
  ],
  ["invalid response", () => Response.json({})],
  [
    "incomplete response",
    () => Response.json({ status: "incomplete", output: [] }),
  ],
  ["no real quotes", () => openResponse([{ name: "Blog", quote: "blog" }])],
]) {
  test("Gemini after " + reason, async (t) => {
    const r = await run(t, [fail, googleResponse]);
    assert.equal(r.status, 200);
    assert.equal(r.provider, "Gemini");
    assert.equal(r.calls.length, 2);
    const { headers, url, body } = r.calls[1];
    assert.equal(new URL(url).hostname, "generativelanguage.googleapis.com");
    assert.equal(headers.Authorization, undefined);
    assert.equal(headers["x-goog-api-key"], "test-secondary");
    assert.equal(body.contents[0].parts[0].text, sample);
    assert.deepEqual(r.data, [finding]);
  });
}
test("an empty finding list is a valid result", async (t) => {
  const r = await run(t, [() => openResponse([])]);
  assert.equal(r.status, 200);
  assert.equal(r.calls.length, 1);
});
test("do not forward refusals", async (t) => {
  const r = await run(t, [
    () =>
      Response.json({
        output: [{ type: "message", content: [{ type: "refusal" }] }],
      }),
  ]);
  assert.equal(r.status, 422);
  assert.equal(r.calls.length, 1);
});
test("Gemini only when primary key absent", async (t) => {
  const r = await run(t, [googleResponse], { open: false });
  assert.equal(r.provider, "Gemini");
  assert.equal(r.calls.length, 1);
});
test("no credentials makes no calls", async (t) => {
  const r = await run(t, [], { open: false, google: false });
  assert.equal(r.status, 503);
  assert.equal(r.calls.length, 0);
});
test("both providers fail without exposing upstream details", async (t) => {
  const failure = () => new Response("upstream detail", { status: 500 });
  const r = await run(t, [failure, failure]);
  assert.equal(r.status, 502);
  assert.deepEqual(r.data, []);
  assert.equal(r.calls.length, 2);
});
test("oversized input never reaches a provider", async (t) => {
  const r = await run(t, [], { text: "a".repeat(4001) });
  assert.equal(r.status, 400);
  assert.equal(r.calls.length, 0);
});
