import { z } from "zod";
export const text = z
  .string()
  .min(1)
  .max(4000)
  .refine((s) => !!s.trim());
export const input = z.strictObject({ text });
export const category = z.enum([
  "deliverable",
  "feature",
  "constraint",
  "date",
  "responsibility",
]);
export const suggestion = z.strictObject({
  category,
  quote: z.string().min(1).max(4000),
});
export const output = z.strictObject({ points: z.array(suggestion).max(80) });
export type Suggestion = z.infer<typeof suggestion>;
export const point = suggestion.extend({
  id: z.string(),
  sourceId: z.string(),
  start: z.int(),
  end: z.int(),
  status: z.enum(["confirmed", "unclear", "missing", "excluded"]),
  reasons: z.array(z.string()),
  checked: z.boolean(),
  reportedByUser: z.boolean(),
  topic: z.string(),
  history: z.array(z.string()),
  evidence: z
    .array(z.object({ sourceId: z.string(), start: z.int(), end: z.int() }))
    .optional(),
  value: z.string().optional(),
});
export type Point = z.infer<typeof point>;
