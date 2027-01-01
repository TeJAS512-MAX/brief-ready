import type { Point } from "./schema";
import type { Gap } from "./coverage";
import { heading } from "./rules";
const speaker =
  /^(?:\[?[\d,/: .-]+(?:am|pm)?\]?\s*[-–]?\s*)?([^:\n]{1,36}):\s+(.+)$/i;
function lines(text: string) {
  let name = "";
  return text.split(/\r?\n/).map((line) => {
    const m = line.match(speaker);
    if (!m || heading.test(m[1].trim())) return { name, text: line };
    name = m[1].trim();
    return { name, text: m[2] };
  });
}
export function speakers(text: string) {
  return [
    ...new Set(
      lines(text)
        .map((x) => x.name)
        .filter(Boolean),
    ),
  ];
}
export function clientText(text: string, name: string) {
  return !name
    ? ""
    : lines(text)
        .filter((x) => x.name === name)
        .map((x) => x.text)
        .join("\n");
}
export function sentences(text: string, sourceId: string): Gap[] {
  return Array.from(text.matchAll(/[^.!?;\n]+[.!?;]?/g), (m) => {
    const quote = m[0].trim(),
      start = m.index + m[0].indexOf(quote);
    return {
      quote,
      start,
      end: start + quote.length,
      id: sourceId + "-sentence-" + start,
      sourceId,
    };
  }).filter((s) => s.quote);
}
export function unsure(points: Point[], s: Gap): Point[] {
  let matched = false;
  const next = points.map((p) => {
    if (
      ![p, ...(p.evidence ?? [])].some(
        (e) => e.sourceId === s.sourceId && e.end > s.start && e.start < s.end,
      )
    )
      return p;
    matched = true;
    return {
      ...p,
      status: "unclear" as const,
      checked: false,
      reasons: ["Marked not sure", ...p.reasons],
    };
  });
  if (!matched)
    next.push({
      ...s,
      category: "constraint",
      topic: "clarification",
      reasons: ["Marked not sure"],
      status: "unclear",
      history: [],
      reportedByUser: true,
      checked: false,
    });
  return next;
}
