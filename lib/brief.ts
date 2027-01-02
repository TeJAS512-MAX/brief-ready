import { missing } from "./verify";
import { normalized } from "./rules";
import type { Point } from "./schema";
export function brief(points: Point[]) {
  const confirmed = points.filter((p) => p.status === "confirmed");
  const line = (p: Point) =>
    (p.reportedByUser ? "[Your note] " : "") + (p.value ?? p.quote);
  const distinct = confirmed.filter(
    (p, i) =>
      confirmed.findIndex(
        (x) =>
          x.topic === p.topic && normalized(line(x)) === normalized(line(p)),
      ) === i,
  );
  const label =
    confirmed.length &&
    confirmed.every((p) => p.checked) &&
    !points.some((p) => p.reasons.includes("Conflicting messages"))
      ? "Confirmed lines checked"
      : "Draft, not checked";
  const body = [
    "PROJECT BRIEF",
    ...distinct.map((p) => p.topic + " — " + line(p)),
    "",
    ...points
      .filter((p) => p.status !== "confirmed")
      .map(
        (p) =>
          p.topic +
          (p.status === "excluded"
            ? " — Outside scope · "
            : " — To be confirmed · ") +
          line(p),
      ),
    ...missing(points).map((t) => t + " — To be confirmed"),
  ].join("\n");
  return {
    label,
    body,
    checklist: distinct
      .filter((p) =>
        ["feature", "deliverable", "responsibility"].includes(p.category),
      )
      .map((p) => "[ ] " + line(p))
      .join("\n"),
  };
}
