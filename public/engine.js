const sample =
  "We need a modern website for our bakery with a menu page and contact form. Maybe online ordering later. Need it before Diwali if possible.";
const demoDraft =
  "Website with a menu page and online ordering, ready before Diwali, ₹15,000.";
const rules = [
  [
    "Project",
    /\b(?:(?:e-commerce|mobile|web|android|ios|portfolio|business) )?(?:web ?site|app|portal|platform|landing page|webshop|online store|dashboard)\b(?: for (?:our |my |a |the )?[\w'-]+)?/gi,
  ],
  [
    "Design",
    /\b(?:modern|clean|minimal(?:ist)?|simple|professional|elegant|sleek|beautiful|attractive|user[- ]friendly|fast|intuitive|nice|responsive|mobile[- ]friendly|dark mode|like [\w.-]+|warm and traditional)\b/gi,
  ],
  [
    "Deadline",
    /\b(?:no rush|asap|soon|urgent(?:ly)?|(?:by |before |on |in |within |next |this )?(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow|diwali|christmas|(?:\d+ )?(?:days?|weeks?|months?)|(?:\d{1,2} )?(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?: \d{1,2})?(?:,? 20\d\d)?|\d{1,4}[/-]\d{1,2}[/-]\d{1,4}))\b/gi,
  ],
  [
    "Budget",
    /(?:[₹$€£]|\b(?:rs\.?|inr|usd|eur)\s*)\s*\d[\d,.]*\d[kK]?|\b\d[\d,.]*\s*(?:k|rupees|dollars|inr|usd)\b/gi,
  ],
  [
    "Content",
    /\b(?:(?:we|i|you|client)(?:'ll| will| can)? (?:provide|supply|send|write) )?(?:copy|text|content|photos|images|prices|product descriptions)(?:,? (?:and )?(?:copy|text|content|photos|images|prices))*/gi,
  ],
  ["Hosting", /\b(?:hosting|host it|domain(?: name)?|vercel|aws|netlify)\b/gi],
  [
    "Revisions",
    /\b(?:(?:\d+|one|two|three|unlimited) (?:rounds? of )?)?(?:revisions?|edits?)\b/gi,
  ],
  [
    "Sign-off",
    /\b(?:sign[- ]?off|approval|acceptance criteria|go live|launch criteria)\b/gi,
  ],
  [
    "Responsibilities",
    /\b(?:i|we|you|client|team)(?:'ll| will| can| should| must)? (?:handle|manage|maintain|update|own|take care of) [\w ]+/gi,
  ],
  ["Pages", /\b(?:(?:\d+|one|two|three|four|five)[- ])?pages?\b/gi],
  ...[
    "menu page",
    "contact form",
    "online ordering",
    "online payments",
    "shopping cart",
    "booking system",
    "blog",
    "login",
    "registration",
    "search",
    "checkout",
    "WhatsApp",
    "gallery",
    "newsletter",
    "chatbot",
    "SEO",
    "admin panel",
    "notifications",
    "analytics",
    "reviews",
    "map",
    "logo",
    "catalogue",
    "FAQ",
    "social media",
    "video",
    "inventory",
    "delivery",
    "testimonials",
    "support",
    "WordPress",
    "Shopify",
    "React",
    "API",
    "database",
    "multilingual",
    "integration",
    "filters",
    "wishlist",
  ].map((x) => [
    x[0].toUpperCase() + x.slice(1),
    new RegExp(
      "\\b(?:" +
        ({
          "menu page": "menu(?: page)?",
          "contact form": "(?:contact |enquiry |inquiry )?forms?",
          "online ordering": "(?:online |food )?ordering|order online",
          "online payments":
            "(?:online )?payments?(?: gateway)?|stripe|razorpay|upi",
          "booking system":
            "(?:appointment )?bookings?(?: system)?|reservations?",
          "shopping cart": "(?:shopping )?cart",
          login: "log ?in|sign ?in|authentication",
          catalogue: "(?:product )?catalogue|catalog",
          "admin panel": "admin (?:dashboard|panel)",
          blog: "blog(?: page)?",
        }[x] || x) +
        ")\\b",
      "gi",
    ),
  ]),
  [
    "Other page",
    /\b(?:home|about(?: us)?|contact(?: us)?|pricing|services?|products?|portfolio|gallery|FAQ|team|events?|shop|testimonials?)(?: ?pages?)\b/gi,
  ],
];
const uncertain =
  /\b(?:maybe|may|possibly|later|might|could|perhaps|if|possible|ideally|optional|consider|not sure|unsure|probably|would like|tbd|asap|soon|urgent\w*|no rush|around|roughly|approx\w*|either|or)\b|\?/i;
const negative =
  /\b(?:no(?! rush)|not(?! sure| only)|never|without|drop|remove|exclude|skip|cancel|don['’]t|won['’]t|isn['’]t|can['’]t)\b/i;
const questions = {
  __proto__: null,
  Project: "What are we building and who will use it?",
  Design: "Which style do you prefer?",
  Deadline: "What is the latest acceptable launch date?",
  Budget: "What budget and currency should I work with?",
  Content: "Who will provide the text, prices and images?",
  Hosting: "Who will arrange hosting and the domain?",
  Revisions: "How many rounds of revisions should we include?",
  "Sign-off": "Who approves the work and what counts as done?",
  Responsibilities: "Who will maintain the project after launch?",
  Pages: "Which pages or screens are needed?",
  Features: "What should visitors be able to do?",
};
function extract(text, suggestions = []) {
  const out = [];
  for (const match of text.matchAll(/[^.!?;\n]+(?:[?])?/g)) {
    const line = match[0];
    let cursor = 0;
    for (const part of line.split(
      /\b(?:but|however|actually|instead)\b|,(?!\d)|\band (?=(?:maybe|no |not |drop |remove |without |possibly|we |i ))/i,
    )) {
      const offset = match.index + line.indexOf(part, cursor);
      cursor = offset - match.index + part.length;
      let hits = [];
      for (const [key, re] of rules)
        for (const m of part.matchAll(re)) {
          let name =
            key === "Other page" ? m[0][0].toUpperCase() + m[0].slice(1) : key;
          if (key === "Deadline" && /^may$/i.test(m[0])) continue;
          hits.push({ name, start: offset + m.index, quote: m[0] });
        }
      hits.sort((a, b) => b.quote.length - a.quote.length);
      for (let hit of hits) {
        if (
          out.some(
            (p) =>
              p.start < hit.start + hit.quote.length &&
              hit.start < p.start + p.quote.length,
          )
        )
          continue;
        let status = negative.test(part)
          ? "Excluded"
          : uncertain.test(part) ||
              hit.name === "Design" ||
              (["Content", "Revisions", "Hosting", "Sign-off"].includes(
                hit.name,
              ) &&
                !/\s/.test(hit.quote))
            ? "Unclear"
            : "Confirmed";
        if (
          status !== "Confirmed" &&
          hits.length === 1 &&
          !/\band\b/i.test(part) &&
          part.trim().length < 85 &&
          hit.name !== "Design"
        ) {
          hit.quote = part.trim();
          hit.start = offset + part.indexOf(hit.quote);
        }
        out.push({ ...hit, status });
      }
    }
  }
  for (const { quote, name } of suggestions) {
    const start = text.indexOf(quote);
    if (
      start < 0 ||
      !quote.trim() ||
      out.some(
        (p) =>
          p.start < start + quote.length && start < p.start + p.quote.length,
      )
    )
      continue;
    out.push({ quote, start, name, status: "Unclear", ai: true });
  }
  return out.sort((a, b) => a.start - b.start);
}
function analyse(text, suggestions) {
  let points = extract(text, suggestions);
  if (!points.length) return [];
  for (let p of points) {
    for (let q of points)
      if (
        q !== p &&
        q.name === p.name &&
        ((q.status === "Excluded") !== (p.status === "Excluded") ||
          (["Budget", "Deadline"].includes(p.name) && p.quote !== q.quote))
      ) {
        p.conflict = q.conflict = true;
      }
  }
  for (let p of points) if (p.conflict) p.status = "Unclear";
  for (let name of Object.keys(questions)) {
    if (
      points.some(
        (p) =>
          p.name === name ||
          (name === "Pages" && /page/i.test(p.name)) ||
          (name === "Features" && !questions[p.name]),
      )
    )
      continue;
    points.push({ name, status: "Missing", quote: "" });
  }
  return points.map((p, id) => ({ ...p, id, history: [], checked: false }));
}
function ask(points) {
  const rank = (p) =>
    p.conflict
      ? -1
      : p.name === "Deadline"
        ? 0
        : p.name === "Budget"
          ? 1
          : !questions[p.name]
            ? 2
            : p.name === "Design"
              ? 3
              : p.name === "Content"
                ? 4
                : 5;
  return points
    .filter((p) => ["Unclear", "Missing"].includes(p.status))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 5)
    .map((p, i) => {
      const options = p.conflict
        ? []
        : p.name === "Design"
          ? ["Warm and traditional", "Clean and minimal"]
          : !questions[p.name] && !p.ai
            ? ["Include now", "Later", "Not needed"]
            : [];
      const prompt = p.conflict
        ? "Please resolve the conflicting requests for " +
          p.name +
          " (" +
          p.quote +
          ")."
        : questions[p.name] || "Should we include " + p.name + "?";
      return {
        id: p.id,
        options,
        line:
          i +
          1 +
          ". " +
          prompt +
          options.map((o, j) => "   " + "ABC"[j] + ") " + o).join(""),
      };
    });
}
function reply(points, qs, text) {
  let changed = 0;
  for (const m of text.matchAll(
    /(?:^|[,;\n]|\s)([1-5])\s*(?:[=:.()-]\s*)?([^\n;]+?)(?=,\s*[1-5](?:[A-C]\b|\s*[=:.()-])|\s+[1-5](?:[A-C]\b|\s*[=:])|[;\n]|$)/gi,
  )) {
    const q = qs[+m[1] - 1],
      p = points.find((x) => x.id === q?.id);
    if (
      !p ||
      p.history.some(
        (h) =>
          h.line === q.line && h.raw === m[0].replace(/^[,;\s]+/, "").trim(),
      )
    )
      continue;
    const a = m[2].trim(),
      choice = q.options["ABC".indexOf(a.toUpperCase())];
    if (
      !a ||
      (!choice &&
        (/^(?:yes|no|ok|[a-z])$/i.test(a) ||
          uncertain.test(a) ||
          negative.test(a) ||
          q.options.length ||
          (p.name === "Budget" && !/\d/.test(a)) ||
          (p.name === "Deadline" &&
            !extract(a).some((f) => f.name === "Deadline"))))
    )
      continue;
    let value = choice || a;
    p.history.push({
      line: q.line,
      raw: m[0].replace(/^[,;\s]+/, "").trim(),
      value,
    });
    if (p.conflict || (p.value && p.value !== value)) {
      p.conflict = true;
      p.status = "Unclear";
    } else
      p.status = ["Later", "Not needed"].includes(value)
        ? "Excluded"
        : "Confirmed";
    p.value = value;
    p.checked = false;
    changed++;
  }
  return changed;
}
function promises(points, text) {
  const claims = extract(text),
    seen = new Set();
  let result = claims.map((c) => {
    const p = points.find(
      (x) => x.name === c.name && x.status !== "Missing" && !x.mine,
    );
    if (p) seen.add(p.id);
    const changed =
      p &&
      ["Budget", "Deadline"].includes(p.name) &&
      !(p.value || p.quote).toLowerCase().includes(c.quote.toLowerCase());
    const label =
      !p || p.status === "Excluded"
        ? "Added by you"
        : c.status === "Excluded"
          ? "Review"
          : p.status === "Unclear" && !uncertain.test(c.quote)
            ? "Hardened"
            : changed ||
                p.status === "Unclear" ||
                c.status === "Unclear" ||
                p.ai ||
                (p.name === "Project" &&
                  !p.quote.toLowerCase().includes(c.quote.toLowerCase()))
              ? "Review"
              : "Backed";
    return { label, client: p?.value || p?.quote, draft: c.quote };
  });
  for (let p of points)
    if (
      !seen.has(p.id) &&
      p.status === "Confirmed" &&
      !p.mine &&
      (!questions[p.name] ||
        ["Deadline", "Budget", "Project", "Pages"].includes(p.name))
    )
      result.push({ label: "Left out", client: p.value || p.quote });
  return result;
}
if (typeof module !== "undefined")
  module.exports = { analyse, ask, reply, promises, sample, demoDraft };
