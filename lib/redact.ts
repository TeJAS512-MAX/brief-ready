export function redact(source: string) {
  const map = new Map<string, string>();
  const ranges: { start: number; end: number }[] = [];
  const pattern =
    /[\p{L}\p{M}\d_.'’+-]+@[\p{L}\d_.-]+\.[a-z]{2,}|[\p{L}\p{M}\d_.'’+-]+@[\p{L}\d][\w-]*|(?<!\d)\+?\d(?:[ \t\u00a0\u202f().–‑-]*\d){8,14}(?!\d)/giu;
  const text = source.replace(pattern, (value, start: number) => {
    ranges.push({ start, end: start + value.length });
    const type = value.includes("@")
      ? value.split("@")[1].includes(".")
        ? "EMAIL"
        : "UPI"
      : "PHONE";
    let n = 1;
    while (
      map.has("[" + type + "_" + n + "]") ||
      source.includes("[" + type + "_" + n + "]")
    )
      n++;
    const key = "[" + type + "_" + n + "]";
    map.set(key, value);
    return key;
  });
  return {
    ranges,
    text,
    restore: (s: string) =>
      s.replace(/\[(?:PHONE|EMAIL|UPI)_\d+\]/g, (k) => map.get(k) ?? k),
  };
}
