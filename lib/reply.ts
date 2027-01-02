import { z } from "zod";
import { point, type Point } from "./schema";
import { extract, reconcile } from "./verify";
import {
  conditional,
  negative,
  vague,
  normalized,
  takeback,
  withdrawal,
} from "./rules";
const list = z.object({
  code: z.string(),
  questions: z.array(
    z.object({
      id: z.string(),
      line: z.string(),
      topic: z.string(),
      options: z.array(z.string()),
    }),
  ),
});
export type Round = z.infer<typeof list>;
export const saved = z.object({
  sets: z.array(list),
  points: z.array(point),
  sources: z
    .array(z.object({ id: z.string(), text: z.string().max(4000) }))
    .min(1),
  mode: z.string(),
  edits: z.record(z.string(), z.string()),
  ignored: z.array(z.string()),
});
export function round(questions: Round["questions"], n: number) {
  let number = 0;
  for (const char of JSON.stringify(questions))
    number = (number * 31 + char.charCodeAt(0)) % 46656;
  return {
    questions,
    code:
      "Q" +
      number.toString(36).padStart(3, "0").toUpperCase() +
      (n ? n.toString(36).toUpperCase() : ""),
  };
}
export function reply(
  original: Point[],
  list: Round,
  text: string,
  sourceId: string,
) {
  let points = original.map((p) => ({ ...p }));
  let used = 0;
  const skipped: string[] = [];
  const code = text.trim().match(/^Q[0-9A-Z]{2,}\b/i)?.[0];
  if (code && code.toUpperCase() !== list.code)
    return { points, used, skipped: [code] };
  let offset = code ? text.indexOf(code) + code.length : 0;
  const chunks = text
    .slice(offset)
    .split(
      /[,;](?!\d{3}\b|\s+20\d{2}\b|\s*(?:if|maybe|unless|possibly|perhaps|probably|later|depending|not sure|ideally)\b)|\n/i,
    )
    .flatMap((piece) => {
      const m = piece.match(
        /^\s*(\d+[a-c])\s+((?:also |and |add |please |\d+[a-c]\b).*)$/i,
      );
      return m ? [m[1], m[2]] : [piece];
    });
  for (const piece of chunks) {
    const raw = piece.trim();
    if (!raw) continue;
    const start = text.indexOf(raw, offset);
    offset = start + raw.length;
    const m = raw.match(/^(\d+)(?:\s*[=:.)]\s*|\s+|(?=[A-C]$))(.+)$/i);
    const prefix =
      text
        .slice(0, start)
        .split(/[.!?;\n]/)
        .at(-1) ?? "";
    const qualified = conditional(prefix) || negative.test(prefix);
    if (!m) {
      if (/^\d|^(yes|no|ok)$/i.test(raw)) {
        skipped.push(raw);
        continue;
      }
      const extra = extract(raw, [], sourceId).map((p) => ({
        ...p,
        ...(qualified && p.status === "confirmed"
          ? {
              status: "unclear" as const,
              reasons: ["Check preceding condition"],
            }
          : {}),
        id: sourceId + "-" + (start + p.start),
        start: start + p.start,
        end: start + p.end,
      }));
      // A named yes/no answers that feature only. Never infer a choice from a bare yes.
      const named = raw.match(/^(.+?)\s*[:–-]?\s+(yes|no)[.!]?$/i);
      if (
        named &&
        extra.length === 1 &&
        extra[0].topic === "features" &&
        normalized(named[1]) === normalized(extra[0].quote)
      ) {
        const existing = points.filter(
          (p) =>
            p.topic === "features" &&
            normalized(p.quote) === normalized(named[1]),
        );
        if (existing.length === 1) {
          const point = existing[0];
          const status =
            named[2].toLowerCase() === "yes" ? "confirmed" : "excluded";
          const conflict =
            qualified ||
            point.reportedByUser ||
            point.reasons.includes("Marked not sure") ||
            (status === "confirmed" &&
              point.reasons.includes("Check which phase this belongs to")) ||
            point.reasons.includes("Conflicting messages") ||
            (point.status !== "unclear" && point.status !== status);
          if (conflict || point.status !== status) point.checked = false;
          point.history = [...point.history, point.status + " → " + raw];
          point.evidence = [
            ...(point.evidence ?? []),
            { sourceId, start, end: start + raw.length },
          ];
          point.status = conflict ? "unclear" : status;
          if (conflict) delete point.value;
          point.reasons = conflict ? ["Conflicting messages"] : [];
          used++;
          continue;
        }
      }
      if (
        !extra.length &&
        (withdrawal.test(raw) ||
          (takeback.test(raw) && /\b(it|that|everything|all)\b/i.test(raw)))
      ) {
        for (const point of points) {
          if (point.status !== "confirmed") continue;
          point.status = "unclear";
          point.checked = false;
          point.reasons = ["Possible change of mind"];
          point.history = [...point.history, (prefix + raw).trim()];
          used++;
        }
      }
      if (!extra.length) skipped.push(raw);
      points.push(...extra);
      used += extra.length;
      continue;
    }
    const q = list.questions[Number(m[1]) - 1];
    const a = m[2].trim();
    if (!q || !a || qualified) {
      skipped.push(raw);
      continue;
    }
    const choice = /^[abc]$/i.test(a)
      ? q.options["ABC".indexOf(a.toUpperCase())]
      : undefined;
    const parsed = extract(a);
    if (
      !choice &&
      (q.options.length ||
        /^(yes|no|ok|unsure|tbd|unknown|[a-z])$/i.test(a) ||
        conditional(a) ||
        negative.test(a) ||
        vague.test(a) ||
        (["budget", "date", "revisions"].includes(q.topic) &&
          !parsed.some(
            (p) =>
              p.topic === q.topic && p.quote === a && p.status === "confirmed",
          )))
    ) {
      skipped.push(raw);
      continue;
    }
    let p = points.find((x) => x.id === q.id);
    if (!p && q.id.startsWith("missing-")) {
      const at = start + raw.lastIndexOf(a);
      p = {
        id: q.id,
        topic: q.topic,
        sourceId,
        quote: a,
        start: at,
        end: at + a.length,
        category:
          q.topic === "date"
            ? "date"
            : q.topic === "features"
              ? "feature"
              : q.topic === "pages"
                ? "deliverable"
                : "constraint",
        status: "missing",
        history: [],
        reasons: [],
        checked: false,
        reportedByUser: false,
      };
      points.push(p);
    }
    if (!p) {
      skipped.push(raw);
      continue;
    }
    const value = choice
      ? q.topic === "features"
        ? p.quote + " — " + choice
        : choice
      : a;
    const conflict =
      p.reportedByUser ||
      p.reasons.includes("Conflicting messages") ||
      (!!p.value && normalized(p.value) !== normalized(value));
    p.evidence = [
      ...(p.evidence ?? []),
      { sourceId, start, end: start + raw.length },
    ];
    p.history = [...p.history, list.code + " · " + q.line + " → " + raw];
    // A repeated answer supplies another source, but changes no review decision.
    if (p.value && normalized(p.value) === normalized(value)) {
      used++;
      continue;
    }
    p.checked = false;
    p.value = value;
    p.reasons = conflict ? ["Conflicting messages"] : [];
    const freeForm =
      !choice && !["date", "budget", "revisions"].includes(q.topic);
    if (freeForm && !conflict) p.reasons.push("Review written answer");
    p.status =
      conflict || freeForm
        ? "unclear"
        : choice === "Later" || choice === "Not needed"
          ? "excluded"
          : "confirmed";
    used++;
  }
  return { points: reconcile(points), used, skipped };
}
