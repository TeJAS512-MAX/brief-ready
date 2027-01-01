import { missing } from "./verify";
import type { Point } from "./schema";
export function brief(points: Point[]) {
  const confirmed = points.filter((p) => p.status === "confirmed");
  const line = (p: Point) =>
    (p.reportedByUser ? "[Your note] " : "") + (p.value ?? p.quote);
  const label =
    confirmed.length &&
    confirmed.every((p) => p.checked) &&
    !points.some((p) => p.reasons.includes("Conflicting messages"))
      ? "Confirmed lines checked"
      : "Draft, not checked";
  const body = [
    "PROJECT BRIEF",
    ...confirmed.map((p) => p.topic + " — " + line(p)),
    "",
    ...points
      .filter((p) => p.status !== "confirmed")
      .map(
        (p) =>
          p.topic +
          " — To be confirmed · " +
          (p.status === "excluded" ? "Outside scope · " : "") +
          line(p),
      ),
    ...missing(points).map((t) => t + " — To be confirmed"),
  ].join("\n");
  return {
    label,
    body,
    checklist: confirmed
      .filter((p) =>
        ["feature", "deliverable", "responsibility"].includes(p.category),
      )
      .map((p) => "[ ] " + line(p))
      .join("\n"),
  };
}
