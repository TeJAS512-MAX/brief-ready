import type { Point } from "./schema";
import { missing } from "./verify";
const prompts: Record<string, string> = {
  "contact form details":
    "Which fields should the contact form include, and who should receive submissions?",
  budget: "What budget and currency should I plan around?",
  date: "What’s the latest launch date you can accept?",
  design: "Which look feels closer to what you have in mind?",
  content: "Who will supply the text and photos?",
  hosting: "Who will arrange the domain and hosting?",
  responsibilities: "Who will maintain this after launch?",
  revisions: "How many rounds of changes should I include?",
  "definition of done":
    "Who approves the final version, and what must work before sign-off?",
  pages: "Which pages or screens do you need?",
  features: "What should people be able to do?",
  project: "What are we building and for whom?",
};
export function ask(points: Point[]) {
  const open = points
    .filter((p) => p.status === "unclear")
    .map((p) => ({
      topic: p.topic,
      id: p.id,
      quote: p.quote,
      conflict: p.reasons.includes("Conflicting messages"),
      flagged: p.reasons.includes("Marked not sure"),
    }));
  const gaps = points.length
    ? missing(points).map((topic) => ({
        topic,
        id: "missing-" + topic,
        quote: "",
        conflict: false,
        flagged: false,
      }))
    : [];
  const needsScope =
    gaps.some((g) => g.topic === "pages") &&
    gaps.some((g) => g.topic === "features");
  function rank(t: string) {
    if (t === "features") return -1;
    if (t === "contact form details") return open.length ? -0.25 : 2.5;
    if (needsScope && (t === "pages" || t === "content")) return -0.5;
    return [
      "features",
      "pages",
      "project",
      "design",
      "budget",
      "revisions",
    ].includes(t)
      ? 0
      : t === "date"
        ? 1
        : t === "definition of done"
          ? 2
          : 3;
  }
  return [...open, ...gaps]
    .sort(
      (a, b) =>
        Number(b.flagged) - Number(a.flagged) ||
        Number(b.conflict) - Number(a.conflict) ||
        Number(!a.quote) - Number(!b.quote) ||
        rank(a.topic) - rank(b.topic),
    )
    .map(({ topic, id, quote, conflict, flagged }, i) => {
      const options = conflict
        ? []
        : topic === "design"
          ? ["Warm and traditional", "Clean and minimal"]
          : topic === "features" && quote
            ? ["Include now", "Later", "Not needed"]
            : [];
      const prompt = flagged
        ? "Can you clarify “" + quote + "”?"
        : conflict
          ? "Which " + topic + " should I use? Please clarify “" + quote + "”."
          : topic === "features" && quote
            ? "When should we include “" + quote + "”?"
            : topic === "date" && quote
              ? "You mentioned “" + quote + "”. " + prompts.date
              : (prompts[topic] ?? "Could you clarify “" + quote + "”?");
      return {
        id,
        topic,
        options,
        line:
          i +
          1 +
          ". " +
          prompt +
          options.map((s, j) => "  " + "ABC"[j] + ") " + s).join(""),
      };
    })
    .slice(0, 5);
}
