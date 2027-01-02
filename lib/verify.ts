import { redact } from "./redact";
import type { Point, Suggestion } from "./schema";
import {
  patterns,
  invalidDate,
  split,
  conditional,
  relatedFeatures,
  countedPages,
  moneyQualifier,
  vague,
  takeback,
  negative,
  injection,
  topicFor,
  decisions,
  normalized,
  background,
  qualifier,
  correction,
  ruleText,
  bareAmount,
  accessLimit,
  formRecipient,
  zeroBudget,
  referenceOnly,
  referencePrice,
  creativeRequest,
  laterPhase,
  alternative,
} from "./rules";
export function context(text: string, start: number) {
  const left = text.slice(0, start).split(split).at(-1) ?? "";
  const right = text.slice(start).split(split);
  const full = left + right[0];
  const scopedLeft = /\bwith no\b.+\band (?:a|an)\s/i.test(left)
    ? left.split(/\band (?=an? )/i).at(-1)!
    : negative.test(left)
      ? left.split(correction).at(-1)!
      : left;
  const clause = scopedLeft + right[0].split(qualifier)[0];
  return {
    full,
    clause: clause + (text[start + right[0].length] === "?" ? "?" : ""),
    next: right.slice(1).find((s) => s.trim()) ?? "",
  };
}
export function verify(
  text: string,
  suggestions: Suggestion[],
  sourceId = "request",
): Point[] {
  const contacts = redact(text).ranges;
  const points: Point[] = [];
  const scanned = new Set<string>();
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  const foreign = (text.match(/\p{Script=Latin}/gu)?.length ?? 0) * 2 < letters;
  for (const s of suggestions) {
    const q = s.quote;
    if (scanned.has(q)) continue;
    scanned.add(q);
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
      if (contacts.some((c) => c.start < end && start < c.end)) continue;
      if (points.some((p) => p.start < end && p.end > start)) continue;
      if (
        (/[\p{L}\d]/u.test(q[0]) && /[\p{L}\d]/u.test(text[start - 1] ?? "")) ||
        (/[\p{L}\d]/u.test(q.at(-1)!) && /[\p{L}\d]/u.test(text[end] ?? ""))
      )
        continue;
      const { clause: rawClause, next, full } = context(text, start);
      const clause = ruleText(rawClause);
      if (injection.test(full)) continue;
      const currencyMissing = s.category === "constraint" && bareAmount.test(q);
      if (
        currencyMissing &&
        !/\bbudget\s*(?:is|of|:|=)?\s*$/i.test(text.slice(0, start))
      )
        continue;
      const topic = currencyMissing ? "budget" : topicFor(s),
        reasons: string[] = [];
      if (currencyMissing) reasons.push("Confirm the currency");
      const deferred = laterPhase.test(clause);
      const pricingOptions = alternative.test(full);
      const excluded =
        negative.test(clause.replace(zeroBudget, "")) &&
        !pricingOptions &&
        !deferred;
      if (zeroBudget.test(q))
        reasons.push("Clarify whether funding is available");
      if (pricingOptions) reasons.push("Client is comparing options");
      if (deferred) reasons.push("Check which phase this belongs to");
      if (referenceOnly.test(full)) reasons.push("Reference example");
      if (topic === "budget" && referencePrice.test(full))
        reasons.push("Check what this amount covers");
      if (
        topic === "creative deliverable" &&
        (!creativeRequest.test(clause) ||
          /\b(?:supply|send|use|provide|have|our existing|our own)\b/i.test(
            clause,
          ))
      )
        reasons.push("Check whether this is an input or a deliverable");
      if (
        /\breplac(?:e|ing)\b[^.!?;]*$/i.test(text.slice(0, start)) &&
        /\bwith\b/i.test(text.slice(end).split(split)[0])
      )
        reasons.push("Check what is being replaced");
      if (topic === "date" && invalidDate(q))
        reasons.push("Check the calendar date");
      if (
        topic === "budget" &&
        /(?:[-–—]|\bto\b)\s*[$₹£€]?\d|\b(?:up to|under|maximum|minimum|at least|less than|more than)\b/i.test(
          clause,
        )
      )
        reasons.push("Check the budget range");
      if (excluded) reasons.push("Negation in this clause");
      if (
        topic === "pages" &&
        /\b(?:up to|at least|at most|between|around|about \d+|maximum|minimum)\b|\d\s*(?:to|[-–])\s*\d/i.test(
          clause,
        )
      )
        reasons.push("Check the page count");
      if (conditional(clause)) reasons.push("Conditional wording");
      if (topic === "budget" && moneyQualifier.test(q))
        reasons.push("Confirm the full amount and billing period");
      if (background.test(full.replace(accessLimit, "")))
        reasons.push("Check whether this is a request or an example");
      if (vague.test(q)) reasons.push("Vague wording");
      if (foreign) reasons.push("Needs translation");
      const changed =
        takeback.test(ruleText(full)) ||
        takeback.test(ruleText(next)) ||
        /^\s*(?:do not|don['’]t|never)\s+(?:include|add|build)\s+(?:that|it)\b/i.test(
          next,
        );
      if (topic === "budget" && /^\.\d/.test(text.slice(end)))
        reasons.push("Check decimal amount");
      if (changed) reasons.push("Possible change of mind");
      if (
        [
          "hosting",
          "content",
          "responsibilities",
          "definition of done",
          "revisions",
        ].includes(topic) &&
        (!q.includes(" ") ||
          topic === "definition of done" ||
          (["content", "hosting"].includes(topic) &&
            !/^(?:we|you|client|i)\b/i.test(q)))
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
        (p.topic === "pages" &&
          countedPages.test(p.quote) &&
          countedPages.test(q.quote) &&
          different) ||
        ((!different ||
          (p.topic === "features" && relatedFeatures(p.quote, q.quote))) &&
          ((p.status === "excluded") !== (q.status === "excluded") ||
            (different === false &&
              p.reasons.includes("Check which phase this belongs to") !==
                q.reasons.includes("Check which phase this belongs to")) ||
            p.reasons.includes("Possible change of mind") ||
            q.reasons.includes("Possible change of mind")))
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
  const known = verify(text, local, sourceId);
  const proposed = verify(text, suggestions, sourceId).filter(
    (s) => !known.some((p) => p.start < s.end && s.start < p.end),
  );
  for (const p of proposed)
    if (p.status === "confirmed") {
      p.status = "unclear";
      p.reasons.push("Model suggestion · check meaning");
    }
  return reconcile([...known, ...proposed]).sort((a, b) => a.start - b.start);
}
export function creativeOnly(points: Point[]) {
  return (
    points.some(
      (p) => p.topic === "creative deliverable" && p.status !== "excluded",
    ) &&
    !points.some(
      (p) =>
        ["project", "pages", "features"].includes(p.topic) &&
        p.status !== "excluded",
    )
  );
}
export function missing(points: Point[]) {
  const topics = creativeOnly(points)
    ? decisions.filter(
        (t) =>
          !["pages", "features", "hosting", "responsibilities"].includes(t),
      )
    : [...decisions];
  if (
    points.some(
      (p) => p.status === "confirmed" && /\bcontact forms?\b/i.test(p.quote),
    )
  )
    topics.push(
      points.some(
        (p) => p.status === "confirmed" && formRecipient.test(p.quote),
      )
        ? "contact form fields"
        : "contact form details",
    );
  return topics.filter(
    (d) =>
      !points.some(
        (p) =>
          p.topic === d && p.status !== "missing" && p.status !== "excluded",
      ),
  );
}
