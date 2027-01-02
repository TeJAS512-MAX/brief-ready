import { z } from "zod";
import { text, type Point } from "./schema";
import { extract, context, verify } from "./verify";
import {
  broad,
  hedge,
  negative,
  normalized,
  split,
  draftItems,
  draftIntro,
  greeting,
  ruleText,
} from "./rules";
import { redact } from "./redact";
type Claim = { start: number; quote: string; manual?: boolean };
function unmatched(draft: string, known: Claim[]): Claim[] {
  const result: Claim[] = [];
  const contacts = redact(draft).ranges;
  // Treat private contact spans as separators, preserving source offsets.
  const boundaries = [...draft.matchAll(draftItems)].filter(
    (m) => !contacts.some((c) => c.start <= m.index && m.index < c.end),
  );
  const breaks = [
    ...boundaries.map((m) => ({ start: m.index, end: m.index + m[0].length })),
    ...contacts,
  ].sort((a, b) => a.start - b.start);
  let from = 0;
  for (const separator of [
    ...breaks,
    { start: draft.length, end: draft.length },
  ]) {
    const end = separator.start;
    const part = draft.slice(from, end);
    const raw = part.trim();
    const quote = raw
      .replace(draftIntro, "")
      .trim()
      .replace(/\s+(?:to|via|at|on|for)$/i, "");
    const covered = known.some(
      (c) => c.start < end && c.start + c.quote.length > from,
    );
    if (
      !covered &&
      /\p{L}/u.test(quote) &&
      (boundaries.length || /\s/.test(raw)) &&
      !greeting.test(quote) &&
      !/^(?:website|site|app|ok|sure|upi|call|phone|email|contact|reach me)$/i.test(
        quote,
      )
    ) {
      result.push({
        quote,
        start: from + part.lastIndexOf(quote),
        manual: true,
      });
    }
    from = separator.end;
  }
  return result;
}
export const pair = z.strictObject({
  draftQuote: text.nullable(),
  pointId: z.string().max(100).nullable(),
});
export type Pair = z.infer<typeof pair>;
export const pairInput = z.strictObject({
  draft: text,
  points: z
    .array(z.strictObject({ id: z.string().max(100), quote: text }))
    .max(80),
});
export const pairOutput = z.strictObject({ pairs: z.array(pair).max(80) });
export function compare(
  points: Point[],
  draft: string,
  pairs: Pair[] = [],
  corrections: Record<string, string> = {},
) {
  const eligible = points.filter(
    (p) => p.topic !== "project" && !p.reportedByUser,
  );
  const seen = new Set<string>();
  const claims: Claim[] = extract(draft)
    .filter((p) => p.topic !== "project")
    .map((p) => ({
      start: p.start,
      quote: p.quote,
      manual: p.topic === "creative deliverable",
    }));
  for (const m of draft.matchAll(new RegExp(broad.source, "gi")))
    if (
      !claims.some(
        (c) => c.start <= m.index && m.index < c.start + c.quote.length,
      )
    )
      claims.push({ start: m.index, quote: m[0] });
  for (const { draftQuote: q } of pairs) {
    if (
      !q?.trim() ||
      greeting.test(q.trim()) ||
      split.test(q) ||
      /\band\b/i.test(q) ||
      !draft.includes(q) ||
      /^(website|app|site)$/i.test(q)
    )
      continue;
    const evidence = verify(draft, [{ category: "feature", quote: q }])[0];
    if (!evidence) continue;
    const start = evidence.start;
    if (
      !claims.some(
        (c) => c.start < start + q.length && start < c.start + c.quote.length,
      )
    )
      claims.push({ start, quote: q, manual: true });
  }
  claims.push(...unmatched(draft, claims));
  const rows: {
    draftQuote: string | null;
    client: string;
    pointId: string;
    label: string;
    key: string;
  }[] = [];
  for (const { start, quote, manual } of claims.sort(
    (a, b) => a.start - b.start,
  )) {
    const key = String(start);
    const proposed = pairs.find((x) => x.draftQuote === quote)?.pointId;
    const corrected = Object.hasOwn(corrections, key);
    const match = eligible.find(
      (p) =>
        normalized(p.value ?? p.quote) === normalized(quote) ||
        (p.topic === "features" &&
          p.value === p.quote + " — Include now" &&
          normalized(p.quote) === normalized(quote)),
    );
    const candidate = eligible.find((p) => p.id === proposed);
    const p = corrected
      ? eligible.find((p) => p.id === corrections[key])
      : match;
    const clause = ruleText(context(draft, start).clause);
    const numbers = (s: string) => normalized(s).match(/\d+/g)?.join("|") ?? "";
    const original = p?.value ?? p?.quote ?? "";
    const differentAmount =
      p &&
      (numbers(original) !== numbers(quote) ||
        ((p.topic === "budget" || numbers(original) !== "") &&
          normalized(original) !== normalized(quote)));
    const label =
      manual && !p
        ? "Check this yourself"
        : negative.test(clause)
          ? "Excluded by you"
          : broad.test(quote)
            ? "Broad promise"
            : !p || differentAmount || p.status === "excluded"
              ? "Added by you"
              : p.status === "confirmed"
                ? "Backed"
                : hedge.test(clause)
                  ? "Still open"
                  : "Hardened";
    if (p && !differentAmount) {
      for (const other of eligible)
        if (
          other.topic === p.topic &&
          normalized(other.value ?? other.quote) === normalized(original)
        )
          seen.add(other.id);
    }
    rows.push({
      draftQuote: quote,
      client:
        p?.value ??
        p?.quote ??
        (!corrected && candidate
          ? "Suggested match: " + candidate.quote
          : manual
            ? "No verified match"
            : "Not mentioned"),
      pointId: p?.id ?? "",
      label,
      key,
    });
  }
  for (const p of eligible)
    if (p.status === "confirmed" && !seen.has(p.id))
      rows.push({
        draftQuote: null,
        client: p.value ?? p.quote,
        label: "Left out",
        pointId: p.id,
        key: p.id,
      });
  return rows;
}
