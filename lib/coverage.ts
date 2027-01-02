import type { Point } from "./schema";
import { redact } from "./redact";
export type Gap = Pick<Point, "sourceId" | "start" | "end" | "quote" | "id">;
const filler =
  /^(hello|hi|hey|please|thanks|thank|we|our|you|i|a|an|the|need|needs|want|with|it|add|build|if|possible|maybe|later|for|us|on|by|and|or|to|in|of|can|is|are|would|like|but|also)$/i;
export function coverage(
  text: string,
  sourceId: string,
  points: Point[],
  ignored: string[],
) {
  const spans = [
    ...redact(text).ranges,
    ...points
      .flatMap((p) => [p, ...(p.evidence ?? [])])
      .filter((p) => p.sourceId === sourceId),
  ].sort((a, b) => a.start - b.start);
  let pos = 0;
  const gaps: Gap[] = [];
  for (const span of [...spans, { start: text.length, end: text.length }]) {
    const part = text
      .slice(pos, span.start)
      .replace(/^Q[0-9A-Z]{2,}\b/i, (s) =>
        sourceId.startsWith("reply-") ? " ".repeat(s.length) : s,
      );
    for (const m of part.matchAll(/[^.!?;\n]+/gu)) {
      const quote = m[0].trim().replace(/^[, ]+|[, ]+$/g, "");
      if (!quote.match(/[\p{L}\p{N}]+/gu)?.some((word) => !filler.test(word)))
        continue;
      const start = pos + m.index + m[0].indexOf(quote),
        end = start + quote.length,
        id = sourceId + "-gap-" + start + "-" + end;
      if (!ignored.includes(id)) gaps.push({ id, quote, start, end, sourceId });
    }
    pos = Math.max(pos, span.end);
  }
  return gaps;
}
