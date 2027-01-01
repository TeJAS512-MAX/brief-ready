import type { Point, Suggestion } from "./schema";
import {
  patterns,
  split,
  hedge,
  vague,
  takeback,
  negative,
  injection,
  topicFor,
  decisions,
  normalized,
} from "./rules";
export function context(text: string, start: number) {
  const left = text.slice(0, start).split(split).at(-1) ?? "";
  const right = text.slice(start).split(split);
  const clause = left + right[0];
  return {
    clause: clause + (text[start + right[0].length] === "?" ? "?" : ""),
    next: right[1] ?? "",
  };
}
export function verify(
  text: string,
  suggestions: Suggestion[],
  sourceId = "request",
): Point[] {
  const points: Point[] = [];
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  const foreign = (text.match(/\p{Script=Latin}/gu)?.length ?? 0) * 2 < letters;
  for (const s of suggestions) {
    const q = s.quote;
    if (
      !q.trim() ||
      split.test(q) ||
      !/\p{L}|\d/u.test(q) ||
      /\[(PHONE|EMAIL|UPI)_\d+\]/.test(q)
    )
      continue;
    for (
      let start = text.indexOf(q);
      start >= 0;
      start = text.indexOf(q, start + q.length)
    ) {
      const end = start + q.length;
      if (points.some((p) => p.start < end && p.end > start)) continue;
      if (
        (/[\p{L}\d]/u.test(q[0]) && /[\p{L}\d]/u.test(text[start - 1] ?? "")) ||
        (/[\p{L}\d]/u.test(q.at(-1)!) && /[\p{L}\d]/u.test(text[end] ?? ""))
      )
        continue;
      const { clause, next } = context(text, start);
      if (injection.test(clause)) continue;
      const topic = topicFor(s),
        reasons: string[] = [];
      const excluded = negative.test(clause);
      if (excluded) reasons.push("Negation in this clause");
      if (hedge.test(clause)) reasons.push("Conditional wording");
      if (vague.test(q)) reasons.push("Vague wording");
      if (foreign) reasons.push("Needs translation");
      const changed = takeback.test(clause) || takeback.test(next);
      if (changed) reasons.push("Possible change of mind");
      if (
        [
          "hosting",
          "content",
          "responsibilities",
          "definition of done",
          "revisions",
        ].includes(topic) &&
        !q.includes(" ")
      )
        reasons.push("Details needed");
      points.push({
        ...s,
        topic,
        start,
        end,
        sourceId,
        id: sourceId + "-" + start + "-" + end,
        status: changed
          ? "unclear"
          : excluded
            ? "excluded"
            : reasons.length
              ? "unclear"
              : "confirmed",
        reasons,
        checked: false,
        reportedByUser: false,
        history: [],
      });
    }
  }
  return points;
}
export function reconcile(points: Point[]) {
  const conflicts = new Set<string>();
  for (const p of points)
    for (const q of points) {
      if (p === q || p.topic !== q.topic) continue;
      const different =
        normalized(p.value ?? p.quote) !== normalized(q.value ?? q.quote);
      if (
        (["date", "budget", "revisions"].includes(p.topic) && different) ||
        (!different && (p.status === "excluded") !== (q.status === "excluded"))
      ) {
        conflicts.add(p.id);
        conflicts.add(q.id);
      }
    }
  return points.map((p) =>
    conflicts.has(p.id)
      ? {
          ...p,
          status: "unclear" as const,
          reasons: [...new Set([...p.reasons, "Conflicting messages"])],
          checked: false,
        }
      : p,
  );
}
export function extract(
  text: string,
  suggestions: Suggestion[] = [],
  sourceId = "request",
) {
  const local = patterns.flatMap(([, category, re]) =>
    Array.from(text.matchAll(new RegExp(re.source, "gi")), (m) => ({
      category,
      quote: m[0],
    })),
  );
  local.sort((a, b) => b.quote.length - a.quote.length);
  return reconcile(verify(text, [...local, ...suggestions], sourceId)).sort(
    (a, b) => a.start - b.start,
  );
}
export function missing(points: Point[]) {
  return decisions.filter(
    (d) =>
      !points.some(
        (p) =>
          p.topic === d && p.status !== "missing" && p.status !== "excluded",
      ),
  );
}
