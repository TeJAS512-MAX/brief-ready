"use client";
import { useState } from "react";
import { compare, pairOutput, type Pair } from "../lib/promise";
import { draftExample } from "../lib/rules";
import { redact } from "../lib/redact";
import type { Point } from "../lib/schema";
import { context } from "../lib/verify";
const explanations: Record<string, string> = {
  "Check this yourself":
    "This part of your draft has no clear match. Check the client’s words before promising it.",
  Hardened:
    "Your draft makes an open question sound settled. Ask the client first.",
  "Left out": "This confirmed point is missing from the draft.",
  "Added by you": "The client has not agreed to this exact commitment.",
  "Broad promise": "Spell out the limits before sending.",
  "Excluded by you": "Check that the client agrees to leave this out.",
  "Still open": "The wording leaves this decision open.",
  Backed:
    "The wording matches a confirmed point. Check the surrounding details.",
};
export default function PromisePanel({
  sources,
  points,
  demo,
}: {
  sources: { id: string; text: string }[];
  points: Point[];
  demo: boolean;
}) {
  const [draft, setDraft] = useState(demo ? draftExample : "");
  const [ai, setAi] = useState(false),
    [busy, setBusy] = useState(false);
  const [pairs, setPairs] = useState<Pair[] | null>(null);
  const [mode, setMode] = useState("");
  const [fixes, setFixes] = useState<Record<string, string>>({});
  const masked = redact(draft);
  const rows = pairs ? compare(points, draft, pairs, fixes) : [];
  function clientContext(id: string) {
    const point = points.find((p) => p.id === id);
    if (!point || point.value) return "";
    const source = sources.find((s) => s.id === point.sourceId);
    return source ? context(source.text, point.start).full.trim() : "";
  }
  const eligible = points.filter(
    (p) => p.topic !== "project" && !p.reportedByUser,
  );
  async function check() {
    setBusy(true);
    setFixes({});
    let next: Pair[] = [],
      used = "";
    if (ai)
      try {
        const r = await fetch("/api/pair", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            draft: masked.text,
            points: eligible.map((p) => ({
              id: p.id,
              quote: redact(p.value ?? p.quote).text,
            })),
          }),
          signal: AbortSignal.timeout(29000),
        });
        const body = await r.json();
        if (
          r.ok &&
          !body.partial &&
          ["OpenAI", "Gemini"].includes(body.provider)
        ) {
          next = pairOutput
            .parse({ pairs: body.pairs })
            .pairs.filter((p) => !p.draftQuote?.includes("["));
          used = body.provider;
        }
      } catch {}
    setMode(
      !ai
        ? "Local rules · AI off"
        : used
          ? used + " + rules"
          : "Partial · Local rules",
    );
    setPairs(next);
    setBusy(false);
  }
  return (
    <section id="promise">
      <h2>Promise Check</h2>
      <p>
        Did a “maybe” become a promise? Compare your draft with the client’s
        words. Remove names and passwords first.
      </p>
      <textarea
        aria-label="Draft reply"
        aria-invalid={draft.length > 4000}
        value={draft}
        disabled={busy}
        onChange={(e) => {
          setDraft(e.target.value);
          setPairs(null);
        }}
      />
      {draft.length > 4000 && (
        <p role="alert">
          Remove {draft.length - 4000} character
          {draft.length === 4001 ? "" : "s"} to stay within the 4,000 character
          limit.
        </p>
      )}
      <label>
        <input
          type="checkbox"
          checked={ai}
          disabled={busy}
          onChange={(e) => setAi(e.target.checked)}
        />{" "}
        Match filtered draft and client quotes with OpenAI (Gemini backup)
      </label>
      {ai && (
        <pre>
          {masked.text}
          {"\n"}
          {eligible.map((p) => redact(p.value ?? p.quote).text).join(" · ")}
        </pre>
      )}
      <div className="actions">
        <button
          className="primary"
          disabled={!draft.trim() || draft.length > 4000 || busy}
          onClick={check}
        >
          {busy ? "Checking…" : "Check promises"}
        </button>
      </div>
      {pairs && (
        <>
          <p>{mode} · Review each match. Use the list to correct a pairing.</p>
          {!rows.some(
            (r) => r.draftQuote && r.label !== "Check this yourself",
          ) && (
            <p role="status">
              No draft claims recognised. Check the whole reply manually.
            </p>
          )}
          {rows.map((row) => (
            <div className="pair" key={row.key}>
              <div>
                <small>Client</small>
                <strong>
                  {row.label === "Hardened"
                    ? clientContext(row.pointId) || row.client
                    : row.client}
                </strong>
              </div>
              <b
                className={
                  "badge " + (row.label === "Backed" ? "confirmed" : "unclear")
                }
              >
                {row.label}
              </b>
              <div>
                <small>Your draft</small>
                <strong>{row.draftQuote ?? "Not mentioned"}</strong>
                <small className="block mt-1">{explanations[row.label]}</small>
              </div>
              {row.draftQuote && (
                <select
                  aria-label={"Match for " + row.draftQuote}
                  value={row.pointId}
                  onChange={(e) =>
                    setFixes({ ...fixes, [row.key]: e.target.value })
                  }
                >
                  <option value="">No match</option>
                  {eligible.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.value ?? p.quote}
                    </option>
                  ))}
                </select>
              )}
            </div>
          ))}
        </>
      )}
    </section>
  );
}
