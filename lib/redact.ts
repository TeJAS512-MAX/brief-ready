export function redact(source: string) {
  const map = new Map<string, string>();
  const ranges: { start: number; end: number }[] = [];
  const pattern =
    /[\w.+-]+@[\w.-]+\.[a-z]{2,}|[\w.+-]+@[a-z][\w-]*|(?<!\d)(?:(?:\+?91[ .-]?|0)?[6-9]\d{4}[ .-]?\d{5}|\+?\d(?:[ ().-]*\d){8,14})(?!\d)/gi;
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
