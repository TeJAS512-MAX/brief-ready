import { input, output } from "../../../lib/schema";
import { redact } from "../../../lib/redact";
import { verify } from "../../../lib/verify";
import { suggest } from "../model";
export async function POST(req: Request) {
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return Response.json(
      { error: "Enter 1–4000 characters." },
      { status: 400 },
    );
  const text = redact(parsed.data.text).text;
  const result = await suggest(
    req,
    "Extract website and app requirements. Use short, contiguous exact quotes without terminal punctuation. One requirement per quote. Never invent details or decide status. Return no points for unrelated messages.",
    { text },
    output,
  );
  const points = verify(text, result?.value.points ?? []).map(
    ({ category, quote }) => ({ category, quote }),
  );
  return Response.json({
    provider: result?.provider ?? null,
    partial: !result || (!!result.value.points.length && !points.length),
    points,
  });
}
