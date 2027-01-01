import { pairInput, pairOutput } from "../../../lib/promise";
import { redact } from "../../../lib/redact";
import { suggest } from "../model";
export async function POST(req: Request) {
  const parsed = pairInput.safeParse(await req.json().catch(() => null));
  if (
    !parsed.success ||
    parsed.data.points.reduce((n, p) => n + p.quote.length, 0) > 8000
  )
    return Response.json({ error: "Invalid draft or points" }, { status: 400 });
  const draft = redact(parsed.data.draft).text;
  const points = parsed.data.points.map((p) => ({
    id: p.id,
    quote: redact(p.quote).text,
  }));
  const result = await suggest(
    req,
    "Match each draft commitment to the supplied point ID. Skip generic website or app descriptions. Use short exact draft phrases without terminal punctuation. Null for unmatched sides. Do not write or label the reply.",
    { draft, points },
    pairOutput,
  );
  return Response.json({
    partial: !result,
    provider: result?.provider ?? null,
    pairs:
      result?.value.pairs.filter(
        (p) =>
          p.draftQuote &&
          draft.includes(p.draftQuote) &&
          (!p.pointId || points.some((x) => x.id === p.pointId)),
      ) ?? [],
  });
}
