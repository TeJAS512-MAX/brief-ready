const sample =
  "We need a modern website for our bakery with a menu page and contact form. Maybe online ordering later. Need it before Diwali if possible.";
const demoDraft =
  "Website with a menu page and online ordering, ready before Diwali, ₹15,000.";
const rules = [
  [
    "Project",
    /\b(?:(?:e-commerce|mobile|web|android|ios|portfolio|business) )?(?:web ?site|site|app|portal|platform|landing page|webshop|online store|dashboard)\b(?: for (?:our |my |a |the )?[\w'-]+)?/gi,
  ],
  [
    "Design",
    /\b(?:modern|clean|minimal(?:ist)?|simple|professional|elegant|sleek|beautiful|attractive|user[- ]friendly|fast|intuitive|nice|responsive|mobile[- ]friendly|dark mode|like [\w.-]+|warm and traditional)\b/gi,
  ],
  [
    "Deadline",
    /\b(?:no rush|asap|soon|urgent(?:ly)?|(?:no later than |by |before |on |in |within |next |this )?(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow|diwali|christmas|(?:\d+ )?(?:days?|weeks?|months?)|(?:\d{1,2} )?(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?: \d{1,2})?(?:,? 20\d\d)?|\d{1,4}[/-]\d{1,2}[/-]\d{1,4}))\b/gi,
  ],
  [
    "Budget",
    /(?:[₹$€£]|\b(?:rs\.?|inr|usd|eur)\s*)\s*\d(?:[\d,.]*\d)?[kK]?|\b\d[\d,.]*\s*(?:k|rupees|dollars|inr|usd)\b/gi,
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
  /\b(?:maybe|may(?! \d)|possibly|tentative|undecided|unsure|not decided|not sure|not yet|to be decided|pending|depends|unless|roughly|can we|later|might|could|perhaps|if|possible|ideally|optional|consider|not sure|unsure|probably|would like|tbd|asap|soon|urgent\w*|no rush|around|roughly|approx\w*|either|or)\b|\?/i;
const negative =
  /\b(?:no(?! rush)|not(?! sure| only)|never|except|without|drop|remove|exclude|skip|cancel|don['’]t|won['’]t|isn['’]t|can['’]t)\b/i;
const questions = {
  __proto__: null,
  Project: "What are we building and who will use it?",
  Design: "Which style feels closer to what you have in mind?",
  Deadline: "When do you need this live? Is that date fixed?",
  Budget: "What budget should I plan around? Please include the currency.",
  Content:
    "Will you send the text and images, or should I include that work in my quote?",
  Hosting:
    "Do you already have a domain and hosting, or should I arrange them?",
  Revisions: "How many rounds of revisions should we include?",
  "Sign-off": "Who approves the work and what counts as done?",
  Responsibilities: "Who will maintain the project after launch?",
  Pages: "Which pages or screens are needed?",
  Features: "What should visitors be able to do?",
};
function extract(text, suggestions = []) {
  const out = [];
  for (const match of text.matchAll(
    /(?:[^.!?;\n]|\.(?=\d)|(?<=\bRs)\.)+\??/g,
  )) {
    const line = match[0];
    let cursor = 0,
      priorNegative = false,
      priorHedge = false;
    for (const part of line.split(
      /\b(?:but|however|actually|instead)\b|,(?!\d)|\s+(?=(?:without|except|excluding|with no|with optional|with maybe|with a possible)\b)|\band (?=(?:maybe|no |not |drop |remove |possibly|we |i |add |include |make ))/i,
    )) {
      const offset = match.index + line.indexOf(part, cursor);
      const join = line.slice(cursor, offset - match.index);
      cursor = offset - match.index + part.length;
      const continuation =
        join.includes(",") &&
        !/^\s*(?:we|i|please|include|need|add|with|but|instead|make|want|by|budget)\b/i.test(
          part,
        );
      const wording = part
        .replace(/\bno later than\b/gi, "by")
        .replace(/\b\d{1,2} May\b/gi, "date");
      const negated =
        negative.test(wording) ||
        /\bexcluding\b/i.test(part) ||
        (continuation && priorNegative);
      const tentative = uncertain.test(wording) || (continuation && priorHedge);
      priorNegative = negated;
      priorHedge = tentative;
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
        let status =
          /\b(?:not sure|not decided|not yet|maybe not|maybe no|perhaps no|possibly no|not certain)\b/i.test(
            part,
          )
            ? "Unclear"
            : negated
              ? "Excluded"
              : tentative ||
                  hit.name === "Design" ||
                  (hit.name === "Pages" &&
                    !/\d|one|two|three|four|five/i.test(hit.quote)) ||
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
        out.push({ ...hit, status, context: part.trim(), tentative });
      }
    }
  }
  for (const { quote, name } of suggestions) {
    if (
      typeof quote !== "string" ||
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 65 ||
      quote.length > 350 ||
      /[\r\n]/.test(name) ||
      /\[(email|phone)\]/i.test(quote)
    )
      continue;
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
          (["Budget", "Deadline", "Revisions"].includes(p.name) &&
            p.quote !== q.quote))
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
    .filter(
      (p, i) =>
        ["Unclear", "Missing"].includes(p.status) &&
        (!p.conflict ||
          points.findIndex(
            (other) => other.conflict && other.name === p.name,
          ) === i),
    )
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
        ? "Which " +
          p.name.toLowerCase() +
          " should I use? I have " +
          [
            ...new Set(
              points
                .filter((x) => x.name === p.name)
                .flatMap((x) => [x.quote, ...x.history.map((h) => h.value)])
                .filter(Boolean),
            ),
          ]
            .map((s) => "“" + s + "”")
            .join(" and ") +
          "."
        : questions[p.name] ||
          "Should we include " + (p.ai ? p.quote : p.name.toLowerCase()) + "?";
      return {
        id: p.id,
        topic: p.name,
        revision: p.revision || 0,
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
function reply(points, qs, text, issues = []) {
  let changed = 0;
  const entries = text
    .trim()
    .split(
      /(?:[;\n]+|,\s*(?=[1-5](?:[A-C]\b|\s*[=:.()-]))|\s+(?=[1-5](?:[A-C]\b|\s*[=:])))/i,
    );
  for (const entry of entries) {
    const raw = entry.trim();
    if (!raw) continue;
    const m = raw.match(/^([1-5])(?:\s*[=:.()-]\s*|\s+|(?=[A-C]$))(.+)$/i);
    const q = m && qs[Number(m[1]) - 1];
    let p =
      q &&
      points.find(
        (x) =>
          x.id === q.id &&
          x.name === q.topic &&
          (x.revision || 0) === q.revision,
      );
    const a = m ? m[2].trim() : raw;
    const choice = /^[ABC]$/i.test(a)
      ? q?.options["ABC".indexOf(a.toUpperCase())]
      : undefined;
    if (!m) {
      if (/^\d+\s*[=:)]/.test(raw)) {
        issues.push(raw);
        continue;
      }
      // A plain follow-up may challenge a settled decision, but cannot silently replace it.
      const facts = extract(a);
      const matches = facts
        .map((f) => [
          f,
          points.find(
            (x) =>
              x.name === f.name &&
              ["Confirmed", "Excluded"].includes(x.status) &&
              ((f.status === "Excluded") !== (x.status === "Excluded") ||
                (["Deadline", "Budget", "Revisions"].includes(f.name) &&
                  normal(f.quote) !== normal(x.value || x.quote))),
          ),
        ])
        .filter(([, x]) => x);
      for (const [f, x] of matches) {
        x.history.push({
          line: "Follow-up about " + x.name,
          raw,
          value: f.quote,
        });
        x.conflict = true;
        x.status = "Unclear";
        x.checked = false;
        changed++;
      }
      if (!matches.length) issues.push(raw);
      continue;
    }
    if (!p || p.history.some((h) => h.line === q.line && h.raw === raw)) {
      issues.push(raw);
      continue;
    }
    const facts = extract(a);
    const validDate = facts.filter((f) => f.name === "Deadline");
    const validPrice = facts.filter((f) => f.name === "Budget");
    if (
      !choice &&
      (!a ||
        /^(?:yes|no|ok|unknown|sure|any|idk|n\/a|[a-z])$/i.test(a) ||
        uncertain.test(a.replace(/\b\d{1,2} may\b/gi, "date")) ||
        negative.test(a) ||
        q.options.length ||
        (p.name === "Budget" &&
          (validPrice.length !== 1 ||
            normal(validPrice[0].quote) !== normal(a))) ||
        (p.name === "Deadline" &&
          (validDate.length !== 1 ||
            validDate[0].status !== "Confirmed" ||
            normal(validDate[0].quote) !== normal(a))) ||
        (p.name === "Revisions" &&
          !/^(?:\d+|one|two|three|four|five|unlimited)(?: revisions?)?$/i.test(
            a,
          )))
    ) {
      issues.push(raw);
      continue;
    }
    const value = choice || a;
    p.history.push({ line: q.line, raw, value });
    if (p.conflict || (p.value && normal(p.value) !== normal(value))) {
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
function starter(points) {
  const checked = points.filter(
    (p) => p.checked && p.status === "Confirmed" && !p.mine,
  );
  const scope = checked
    .map(
      (p) =>
        "• " +
        p.name +
        (normal(p.name) === normal(p.value || p.quote)
          ? ""
          : " — " + (p.value || p.quote)),
    )
    .join("\n");
  const questions = ask(points)
    .map((q) => q.line)
    .join("\n");
  return [
    "Thanks for sharing the details!",
    scope &&
      "Here’s what I’ve understood so far. Please correct anything I’ve missed.\n" +
        scope,
    questions &&
      "Before I put together a quote, could you help me with these questions? You can reply by number.\n" +
        questions,
    !scope &&
      !questions &&
      "Could you tell me a little more about what you need?",
  ]
    .filter(Boolean)
    .join("\n\n");
}
function normal(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .trim()
    .replace(/\s+/g, " ");
}
function promises(points, text) {
  const claims = extract(text),
    seen = new Set();
  const result = claims.map((c) => {
    const candidates = points.filter(
      (x) => x.name === c.name && x.status !== "Missing" && !x.mine,
    );
    const p =
      candidates.find((x) => normal(x.value || x.quote) === normal(c.quote)) ||
      candidates[0];
    if (p) seen.add(p.id);
    const client = p?.value || p?.quote;
    const same = normal(client) === normal(c.quote);
    const exact =
      same ||
      (c.name === "Project" &&
        normal(client).startsWith(normal(c.quote) + " for ")) ||
      (p?.value === "Include now" && normal(c.quote) === normal(c.name));
    let label = "Review",
      reason =
        "The wording differs. Check that both sides mean the same thing.";
    if (c.status === "Excluded") {
      reason = "Your reply rules this out. Check whether the client agreed.";
    } else if (c.tentative || c.context?.includes("?")) {
      reason = "This looks like a question or a possibility. Keep it open.";
    } else if (!p) {
      label = "Added by you";
      reason =
        "I couldn’t find this in the client’s request. Present it as a proposal.";
    } else if (p.conflict) {
      reason =
        "The client gave conflicting instructions. Ask which one to use.";
    } else if (p.status === "Excluded") {
      label = "Out of scope";
      reason =
        "The client set this aside. Remove it or ask before including it.";
    } else if (p.status === "Unclear" && !p.ai) {
      label = "Hardened";
      reason = "This was still open. Ask the client before promising it.";
    } else if (
      !same &&
      ["Budget", "Deadline", "Revisions", "Pages"].includes(p.name)
    ) {
      label = "Changed";
      reason =
        "The detail differs from the client’s wording. Confirm the change.";
    } else if (exact && !p.ai && c.status === "Confirmed") {
      label = "Backed";
      reason = "The request supports this wording.";
    }
    return { label, reason, client, draft: c.quote, name: c.name };
  });
  for (const p of points)
    if (!seen.has(p.id) && p.status === "Confirmed" && !p.mine)
      result.push({
        label: "Left out",
        reason:
          "The client asked for this. Mention it if your reply is meant to cover the full scope.",
        client: p.value || p.quote,
        name: p.name,
      });
  return result;
}
if (typeof module !== "undefined")
  module.exports = {
    analyse,
    ask,
    reply,
    promises,
    sample,
    demoDraft,
    starter,
  };
