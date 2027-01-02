import type { Suggestion } from "./schema";
export const bakery =
  "We need a modern website for our bakery with a menu page and contact form. Maybe online ordering later. Need it before Diwali if possible.";
export const draftExample =
  "Website with a menu page and online ordering, ready before Diwali, ₹15,000.";
export const hedge =
  /\b(maybe|might|if|later|probably|perhaps|ideally|would be nice|not sure|may|could|possibly|optional|no rush|unless|roughly|around|undecided|depends|not yet|would like|can we|can you|should we|haven['’]t decided|hasn['’]t decided|not decided)\b|\?/i;
export const negative =
  /\b(not(?! sure| yet| only| decided)|no(?! rush| later)|(?:don|doesn|didn|isn|aren|won|can|shouldn|wouldn)['’]t|do not(?! yet)|without|never|skip|excluding|remove|exclude|excluded)\b/i;
export const vague =
  /\b(modern|simple|nice|clean|good|fast|asap|soon|quickly|urgently|professional|user[ -]friendly|like amazon)\b/i;
export const takeback =
  /\b(actually|instead|forget|drop|leave it|scrap|cancel|scratch that|changed (?:my|our) mind(?:s)?|never mind|decided against|no longer|remove (?:it|that))\b/i;
export const withdrawal =
  /\b(?:scratch that|changed (?:my|our) mind(?:s)?|never mind|decided against (?:it|that)|no longer (?:want|need) (?:it|that)|remove (?:it|that))\b/i;
export const broad =
  /\b(everything|full|complete|unlimited|all of it|whatever you need)\b/i;
export const split = /(?<!\d)\.|\.(?!\d)|[!?;\n]|\bbut\b/i;
// Remove idioms only for rule checks. Evidence always uses the untouched source.
export function ruleText(text: string) {
  return text
    .replace(/\b(?:can['’]t|cannot|can not)\s+launch\s+without\b/gi, "requires")
    .replace(/\bwhy\s+not\b/gi, "maybe")
    .replace(/\b(?:not|no)\s+more\s+than\s+(?=[₹$€£]?\s*\d)/gi, "up to ")
    .replace(
      /\b(?:(?:don['’]t|do not)\s+forget|not\s+(?:just|only)|no\s+problem)\b/gi,
      " ",
    );
}
export const bareAmount = /^\d+(?:,\d+)*(?:\.\d+)?$/;
export const accessLimit =
  /\bonly (?:work for|available to|for) (?:existing |verified |registered |paying )?(?:customers|members|users|students|staff|admins|employees)\b/i;
export const formRecipient =
  /\b(?:send|forward|email) (?:form )?(?:submissions|enquiries|inquiries|responses) to (?:our |the |my )?(?:manager|admin|owner|sales team|support team)\b/i;
export const zeroBudget =
  /\b(?:budget (?:is |of )?zero|zero budget|no budget)\b/i;
export const referenceOnly =
  /\b(?:competitors?|rivals?|another (?:app|site|company)|other (?:agency|bidder)|sample site)\b/i;
export const laterPhase =
  /\b(?:phase (?:two|three|2|3|ii|iii)|(?:next|future|later) (?:phase|release|version)|after launch|not for launch)\b/i;
export const alternative =
  /\b(?:with (?:and|or) without|with\s*\/\s*without|price both options)\b/i;
export const referencePrice =
  /\b(?:quoted|offered|bidder|estimate from|last (?:week|month|year)|(?:hosting|domain|ads?|maintenance) (?:only|costs?|fees?)|(?:on|for) (?:the )?(?:hosting|domain|ads?|maintenance))\b/i;
export const creativeRequest =
  /\b(?:build|make|create|deliver|design|need|want|prepare|produce|develop|provide)\b/i;
export const draftItems =
  /(?<!\d)\.|\.(?!\d)|[!?;\n]|,(?!\d)|\b(?:and|but|plus|including|with)\b|\s[+&]\s/gi;
export const greeting =
  /^(?:hi|hello|hey|(?:thanks|thank you)(?:\s+for\s+(?:reaching out|getting in touch))?)[.!]?$/i;
export const draftIntro =
  /^(?:(?:i|we)(?:['’]ll| (?:will|can|shall))\s+)?(?:also\s+)?(?:do|include|provide|arrange|create|add|design|build|deliver|offer|handle|supply)\s+/i;
export const moneyQualifier =
  /\d\.\d|\b(?:lakhs?|crores?|million|thousand|per|monthly|yearly|hourly|annually)\b|\//i;
export const countedPages =
  /^(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)[ -]pages?\b/i;
export function featureFamily(quote: string) {
  const q = normalized(quote);
  if (/\bforms?$/.test(q)) return "form";
  if (/\bpayments?$/.test(q)) return "payment";
  if (/\bgaller(?:ies|y)$/.test(q)) return "gallery";
  if (/^(?:log in|login)$/.test(q)) return "login";
  if (/^(?:online ordering|order online|ordering)$/.test(q)) return "ordering";
  return q;
}
export function relatedFeatures(a: string, b: string) {
  if (featureFamily(a) !== featureFamily(b)) return false;
  const kind = (s: string) =>
    s
      .match(
        /\b(booking|contact|registration|feedback|application) forms?$/i,
      )?.[1]
      .toLowerCase();
  return !kind(a) || !kind(b) || kind(a) === kind(b);
}
export function conditional(text: string) {
  return (
    /\botherwise\b/i.test(text) ||
    hedge.test(
      text.replace(
        /\b(?:\d{1,2}(?:st|nd|rd|th)?\s+May|May\s+\d{1,2})\b/gi,
        "date",
      ),
    )
  );
}
export const background =
  /\b(old|existing|current|previous|currently|already|used to|previously|had|paid|spent|last (?:site|app|website|project)|or|either|considering|example|for instance|thinking of|consider|possibly|unsure|tbd)\b/i;
// A new qualifier can start a separate requirement within one sentence.
export const qualifier =
  /,\s*(?:maybe|perhaps|possibly|no|skip|exclude)\s+|,\s*not\s+(?!(?:sure|yet|decided)\b)|\s+(?:with no\s+|without\s+(?!(?:delay|fail)\b)|and\s+(?:maybe|perhaps|possibly|no|skip|exclude)\s+)/i;
export const correction = /,\s*(?=(?:just|only)\s+)/i;
export const heading =
  /^(?:budget|price|cost|deadline|date|launch(?: date)?|timeline|scope|requirements?|features?|pages?|content|design|hosting|revisions?|responsibilities|sign[- ]off|project|notes?|deliverables?|description|goal|platform|style|payment|contact|email|phone|priority)$/i;
export const injection =
  /\bignore\b.*\b(rules|instructions|prompt)\b|\bconfirm everything\b/i;
export function invalidDate(quote: string) {
  // Numeric dates can be ambiguous across locales. Require human review.
  if (/\d[/-]\d/.test(quote)) return true;
  if (/^(?:next (?:month|week)|(?:by )?end of )/i.test(quote)) return true;
  const ordered = quote
    .replace(/(\d)(?:st|nd|rd|th)\b/gi, "$1")
    .replace(
      /\b([a-z]{3,}) (\d{1,2})(?:,? (20\d\d))?$/i,
      (_, month, day, year) => day + " " + month + (year ? " " + year : ""),
    );
  const match = ordered.match(/\b(\d{1,2}) ([a-z]{3})[a-z]*(?: (20\d\d))?$/i);
  if (!match) return false;
  const month = [
    "jan",
    "feb",
    "mar",
    "apr",
    "may",
    "jun",
    "jul",
    "aug",
    "sep",
    "oct",
    "nov",
    "dec",
  ].indexOf(match[2].toLowerCase());
  if (month === -1) return false;
  const day = Number(match[1]);
  return (
    day < 1 ||
    day >
      new Date(Date.UTC(Number(match[3] ?? 2000), month + 1, 0)).getUTCDate()
  );
}
export const patterns: [string, Suggestion["category"], RegExp][] = [
  ["constraint", "constraint", accessLimit],
  ["constraint", "constraint", formRecipient],
  [
    "creative deliverable",
    "deliverable",
    /\b(?:logo(?: design)?|brand (?:guide|guidelines)|(?:(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)[- ]slide )?(?:pitch deck|presentation)|wireframes?(?: for (?:the |a |an )?(?:mobile app|web app|website|app|site))?)\b/i,
  ],
  [
    "definition of done",
    "constraint",
    /\b(?:done means|success means|complete when|acceptance criteria:)\s+[^.!?;\n]+/i,
  ],
  [
    "pages",
    "deliverable",
    /\b(?:landing |home |menu )?page in (?:English|Kannada|Hindi|Tamil|Telugu|Malayalam|Marathi|French|Spanish)(?: and (?:English|Kannada|Hindi|Tamil|Telugu|Malayalam|Marathi|French|Spanish))?\b/i,
  ],
  ["features", "feature", /\bsignup\b/i],
  ["features", "feature", /\bbook (?:(?:an|the) )?appointments?\b/i],
  [
    "features",
    "feature",
    /\b(?:booking|registration|feedback|application) forms?\b/i,
  ],
  ["project", "deliverable", /\be[- ]?commerce store\b/i],
  [
    "features",
    "feature",
    /\b(?:video section|register|pay fees(?: online)?)\b/i,
  ],
  [
    "pages",
    "deliverable",
    /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)[- ]page (?:website|site|app|portal)\b/i,
  ],
  [
    "constraint",
    "constraint",
    /\b(?:mobile[ -]friendly|mobile[ -]first|responsive|android and ios|ios and android|offline access|keyboard accessible)\b/i,
  ],
  [
    "pages",
    "deliverable",
    /\b(?:menu|home|services|about us|about|contact|shop|products?|pricing|landing|\d+|one|two|three|four|five) pages?\b/i,
  ],
  [
    "features",
    "feature",
    /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten) (?:forms?|galleries|maps?|dashboards?|blogs?|contact forms?)\b/i,
  ],
  [
    "features",
    "feature",
    /\b(?:contact forms?|forms?|online ordering|ordering|order online|blog|login|log in|galler(?:y|ies)|online payments?|payments?|checkout|shopping cart|cart|bookings?|search|newsletter|chatbot|admin panel|dashboard|notifications|registration|analytics|whatsapp|map|seo|catalogue|reviews|calendar|inventory|sign up|menu)\b/i,
  ],
  [
    "date",
    "date",
    /\b(?:asap|soon|quickly|urgently|no rush|(?:by |before |on |in |within |next )?(?:diwali|tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day|\d+ (?:days?|weeks?|months?)|\d{1,4}[-/]\d{1,2}[-/]\d{1,4}))\b/i,
  ],
  ["date", "date", calendarDate()],
  ["date", "date", /\bnext (?:month|week)\b/i],
  ["design", "constraint", vague],
  ["budget", "constraint", zeroBudget],
  [
    "budget",
    "constraint",
    /\b(?:not|no) more than (?:[₹$€£]\s*\d+(?:,\d+)*(?:\.\d+)?k?|\d+(?:,\d+)*(?:\.\d+)?\s*(?:k|lakhs?|rupees|dollars|inr|usd))\b/i,
  ],
  [
    "budget",
    "constraint",
    /(?:(?:[₹$€£]|\b(?:INR|USD|Rs))\s*\d+(?:,\d+)*(?:\.\d+)?(?:\s*(?:k|lakhs?|crores?|thousand|million)\b)?|\b\d+(?:,\d+)*(?:\.\d+)?\s*(?:k|rupees|dollars|inr|usd|lakhs?|crores?)\b)(?:\s*(?:\/|per\s+)(?:hr|hour|day|week|month|year)\b|\s+(?:monthly|yearly|annually|hourly)\b)?/i,
  ],
  [
    "content",
    "responsibility",
    /\b(?:(?:we|i|you|client)(?: will|['’]ll)? (?:provide|supply|write|send) (?:the )?)?(?:copy|content|photos|images|text)(?: and (?:the )?(?:copy|content|photos|images|text))?\b/i,
  ],
  [
    "hosting",
    "responsibility",
    /\b(?:(?:we|i|you|client)(?: will|['’]ll)? (?:handle|arrange|provide|manage) (?:the )?)?(?:domain and hosting|hosting|domain|vercel|aws|netlify)\b/i,
  ],
  [
    "responsibilities",
    "responsibility",
    /\b(?:we|i|you|client) (?:will )?(?:handle|manage|maintain|update) [\w-]+/i,
  ],
  [
    "revisions",
    "constraint",
    /\b(?:(?:one|two|three|\d+|unlimited) )?revisions?\b/i,
  ],
  [
    "definition of done",
    "constraint",
    /\b(?:sign[- ]off|approval|acceptance criteria)\b/i,
  ],
  [
    "project",
    "deliverable",
    /\b(?:(?:mobile|web|ios|android) )?(?:website|site|app|portal|platform)(?: for (?:our |a |the |my )?[\w-]+)?\b/i,
  ],
  [
    "budget",
    "constraint",
    /(?<=\bbudget\s*(?:is|of|:|=)?\s*)\d+(?:,\d+)*(?:\.\d+)?\b/i,
  ],
];
export const decisions = [...new Set(patterns.map(([k]) => k))].filter(
  (k) => !["project", "constraint", "creative deliverable"].includes(k),
);
function calendarDate() {
  const month =
    "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
  return new RegExp(
    String.raw`\b(?:by |before |on |in )?(?:end of ${month}|\d{1,2}(?:st|nd|rd|th)? ${month}|${month} \d{1,2})(?:,? 20\d\d)?\b`,
    "i",
  );
}
export function topicFor(s: Suggestion) {
  if (s.category === "date") return "date";
  return (
    patterns.find(
      ([, cat, re]) => cat === s.category && re.test(s.quote),
    )?.[0] ??
    (s.category === "feature"
      ? "features"
      : s.category === "deliverable"
        ? "pages"
        : s.category)
  );
}
export function normalized(s: string) {
  return s
    .toLowerCase()
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .trim();
}
