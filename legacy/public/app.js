const $ = (id) => document.getElementById(id),
  main = $("main"),
  popup = $("popup");
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const icon = (n, size = 18) =>
  '<svg width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' +
  icons[n] +
  "</svg>";
const btn = (act, label, ic, cls = "", id = "") =>
  '<button class="' +
  cls +
  '" data-act="' +
  act +
  '" data-id="' +
  id +
  '" aria-label="' +
  esc(label) +
  '" title="' +
  esc(label) +
  '">' +
  (ic ? icon(ic) : "") +
  (cls.includes("square") ? "" : esc(label)) +
  "</button>";
const statuses = ["Confirmed", "Unclear", "Missing", "Excluded"],
  symbols = ["circle-check", "circle-help", "circle-dashed", "circle-minus"];
const tabs = ["Review", "Questions", "Promise Check", "Brief"],
  tabIcons = ["scan-text", "messages-square", "shield-check", "file-text"];
let rounds = [],
  round = 0,
  pending,
  previousDraft = "",
  nextId = 0,
  savedState = null;
let source = sample,
  points = analyse(sample),
  mode = "Sample request",
  tab = 0,
  filter = "All",
  active = -1,
  ignored = [],
  qs = ask(points),
  draft = demoDraft,
  replyText = "",
  sources = [],
  custom = "",
  checkedPairs = new Set(),
  results = null,
  timer;
$("new").innerHTML = icon("plus") + "New request";
function toast(s) {
  $("toast").textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").textContent = ""), 3800);
}
function modal(title, body, action, label) {
  popup.innerHTML =
    '<div class="row"><h2>' +
    esc(title) +
    "</h2>" +
    btn("close", "Close", "x", "square bare") +
    "</div>" +
    body +
    '<div class="end">' +
    btn("close", "Cancel") +
    btn(action, label, null, "primary") +
    "</div>";
  popup.setAttribute("aria-label", title);
  popup.showModal();
}
function resetOutputs() {
  if (custom) previousDraft = custom;
  custom = "";
  results = null;
  checkedPairs.clear();
}
function loadRequest(text, method, extras) {
  source = text;
  rounds = [];
  round = 0;
  previousDraft = "";
  custom = "";
  nextId = 0;
  savedState = null;
  mode = method;
  points = analyse(source, extras);
  ignored = [];
  qs = ask(points);
  filter = "All";
  active = -1;
  tab = 0;
  draft = source === sample ? demoDraft : "";
  replyText = "";
  sources = [];
  resetOutputs();
  render();
}
function request(edit) {
  modal(
    edit ? "Edit request" : "New request",
    '<p>What did your client say? Paste their exact words, including any “maybes”. This replaces the current review.</p><textarea id="input" aria-label="Client request" maxlength="4000" placeholder="We need a website for…">' +
      esc(edit ? source : "") +
      '</textarea><div class="row">' +
      btn("sample", "Use bakery example", "rotate-ccw", "bare") +
      '<small id="len">' +
      (edit ? source.length : 0) +
      " / 4000</small></div>" +
      (location.protocol !== "file:"
        ? '<label><input id="ai" type="checkbox"> Include AI suggestions</label><div id="preview" hidden><small>Text sent for analysis</small><pre id="masked"></pre></div><p class="note">OpenAI receives the filtered text first when configured. If unavailable, the same text may go to Google Gemini for analysis and review. Remove names, passwords and private details. We mask common emails and phone numbers. Leave unchecked to stay on this device.</p>'
        : "<p>Offline mode · Partial analysis using local rules.</p>") +
      '<p id="error" role="alert"></p>',
    "run",
    "Analyse request",
  );
  $("input").focus();
}
function redact(text) {
  return text
    .replace(/[\w.+-]+@[\w.-]+\.\w+/g, "[email]")
    .replace(/\+?\d(?:[ ().-]*\d){8,14}/g, "[phone]");
}
async function run(button) {
  const text = $("input").value;
  if (!text.trim())
    return ($("error").textContent = "Paste a client message first.");
  let method = "Rules only · Partial",
    extras = [];
  if ($("ai")?.checked) {
    button.disabled = true;
    button.textContent = "Analysing…";
    try {
      const r = await fetch("/api/analyse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: redact(text) }),
        signal: AbortSignal.timeout(31000),
      });
      if (!r.ok) throw Error();
      extras = await r.json();
      if (!Array.isArray(extras)) throw Error();
      const provider = r.headers.get("X-BriefReady-Provider");
      if (!["OpenAI", "Gemini"].includes(provider)) throw Error();
      method = provider + " + rules";
    } catch {
      extras = [];
      toast(
        "AI analysis unavailable. Showing partial results from local rules.",
      );
    }
    if (!popup.open || !button.isConnected) return;
  }
  popup.close();
  loadRequest(text, method, extras);
}
function coverage() {
  const spans = points
    .filter((p) => p.quote && p.start >= 0)
    .map((p) => ({ ...p, end: p.start + p.quote.length }))
    .sort((a, b) => a.start - b.start);
  let html = "",
    index = 0,
    gaps = [];
  function rest(to) {
    let raw = source.slice(index, to);
    return raw
      .split(/([\p{L}\p{N}'’-]+)/gu)
      .map((word, n, parts) => {
        if (
          n % 2 === 0 ||
          /^(we|our|a|an|the|please|it|want|needs?|with|and|for|add|i|my|to|is|of|in|on|that|can|you|would|like|us|have|make|are|be)$/i.test(
            word,
          )
        )
          return esc(word);
        const pos = index + parts.slice(0, n).join("").length;
        if (ignored.includes(pos)) return word;
        gaps.push({ word, pos });
        return (
          '<button class="gap" data-act="gap" data-id="' +
          pos +
          '">' +
          word +
          "</button>"
        );
      })
      .join("");
  }
  for (const p of spans) {
    if (p.start < index) continue;
    html +=
      rest(p.start) +
      '<button class="mark ' +
      p.status +
      (active === p.id ? " focus" : "") +
      '" data-act="jump" data-id="' +
      p.id +
      '" title="' +
      p.status +
      '">' +
      esc(p.quote) +
      "</button>";
    index = p.end;
  }
  html += rest(source.length);
  return { html, gaps };
}
function panel(title, ic, content, action = "") {
  return (
    '<section><div class="row head"><h2>' +
    icon(ic, 21) +
    esc(title) +
    "</h2>" +
    action +
    "</div>" +
    content +
    "</section>"
  );
}
function message() {
  const { html, gaps } = coverage();
  return panel(
    "What the client said",
    "message-square-text",
    '<div class="quote">' +
      html +
      '</div><div class="legend"><span><i></i>Confirmed</span><span><i></i>Unclear</span><span><i></i>Uncovered</span></div><div class="coverage">' +
      icon(gaps.length ? "circle-help" : "circle-check") +
      "<strong>Coverage Check</strong><small>" +
      (gaps.length
        ? gaps.length +
          (gaps.length === 1 ? " word to review" : " words to review")
        : "No flagged words") +
      "</small></div>" +
      (gaps.length
        ? '<p class="note">Select an underlined word to add context or ignore it.</p>'
        : ""),
    btn("edit", "Edit", "pencil", "bare"),
  );
}
function replies() {
  const hint = qs
    .slice(0, 4)
    .map((q, i) =>
      q.options.length
        ? i + 1 + "A"
        : q.topic === "Deadline"
          ? i + 1 + " = 25 Oct"
          : q.topic === "Budget"
            ? i + 1 + " = ₹15,000"
            : "",
    )
    .filter(Boolean)
    .join(", ");
  return panel(
    "Client reply",
    "messages-square",
    "<p>Paste answers to your " +
      btn("questions", "numbered questions", null, "link") +
      ". You’ll see what changes first.</p>" +
      (rounds.length > 1
        ? '<label>Answering<select id="round">' +
          rounds
            .map(
              (_, i) =>
                '<option value="' +
                i +
                '" ' +
                (round === i ? "selected" : "") +
                ">Question set " +
                (i + 1) +
                "</option>",
            )
            .join("") +
          "</select></label>"
        : "") +
      '<textarea id="reply" maxlength="4000" aria-label="Client reply" placeholder="' +
      esc(hint || "Paste a reply here…") +
      '">' +
      esc(replyText) +
      "</textarea>" +
      '<div class="end">' +
      btn("apply", "Preview changes", "arrow-right", "soft") +
      "</div>" +
      sources
        .map(
          (s, i) =>
            "<details><summary>Reply " +
            (i + 1) +
            " · Set " +
            s.set +
            "</summary><p>" +
            esc(s.raw) +
            "</p>" +
            (s.issues.length
              ? "<p>Still open · " + esc(s.issues.join(" / ")) + "</p>"
              : "") +
            "</details>",
        )
        .join(""),
  );
}
function preview() {
  if (!replyText.trim()) return toast("Paste the client’s reply first.");
  const next = structuredClone(points),
    issues = [];
  const count = reply(next, qs, replyText, issues);
  const rows = next.filter(
    (p, i) => p.history.length > points[i].history.length,
  );
  pending = { next, issues, count };
  modal(
    "Review the reply",
    "<p>Question set " +
      (round + 1) +
      " · Check the matches before updating your brief.</p>" +
      rows
        .map(
          (p) =>
            '<div class="question"><strong>' +
            esc(p.name) +
            "</strong> · " +
            (p.conflict ? "Conflict — check both versions" : p.status) +
            "<br>" +
            esc(p.history.at(-1).line) +
            "<br>“" +
            esc(p.history.at(-1).raw) +
            "” → " +
            esc(p.history.at(-1).value) +
            "</div>",
        )
        .join("") +
      (issues.length
        ? "<p><strong>Couldn’t match these confidently</strong><br>" +
          esc(issues.join(" / ")) +
          "</p>"
        : "") +
      (!count
        ? "<p>Nothing will change. Check the question set or edit the point yourself.</p>"
        : ""),
    count ? "accept" : "close",
    count ? "Apply changes" : "Got it",
  );
}
function newRound() {
  const next = ask(points);
  if (!next.length) return toast("There are no open questions.");
  const ix = rounds.findIndex(
    (r) => JSON.stringify(r) === JSON.stringify(next),
  );
  if (ix === -1) rounds.push(next);
  round = ix === -1 ? rounds.length - 1 : ix;
  qs = rounds[round];
  render();
}
function snapshot() {
  savedState = structuredClone({
    points,
    ignored,
    qs,
    rounds,
    round,
    sources,
    custom,
    previousDraft,
    replyText,
  });
}
function undo() {
  if (!savedState) return;
  ({
    points,
    ignored,
    qs,
    rounds,
    round,
    sources,
    custom,
    previousDraft,
    replyText,
  } = savedState);
  savedState = null;
  results = null;
  filter = "All";
  render();
}
function finding(p) {
  return (
    '<article id="p' +
    p.id +
    '" class="' +
    (active === p.id ? "selected" : "") +
    '"><button class="finding" data-act="point" data-id="' +
    p.id +
    '"><span class="status ' +
    p.status +
    '">' +
    icon(symbols[statuses.indexOf(p.status)], 16) +
    p.status +
    "</span><span><strong>" +
    esc(p.name) +
    "</strong><small>" +
    esc(
      p.value ||
        (p.quote
          ? "“" + p.quote + "”"
          : questions[p.name] || "To be confirmed"),
    ) +
    "</small>" +
    (p.name === "Contact form" && p.status === "Confirmed"
      ? '<small class="promptHint">Ask which fields to include and who receives the messages.</small>'
      : "") +
    (p.value && p.quote
      ? "<small>Originally “" + esc(p.quote) + "”</small>"
      : "") +
    (p.conflict
      ? '<small class="warn">Check both versions · ' +
        esc(
          p.history.map((h) => h.raw).join(" / ") ||
            points.find((q) => q !== p && q.name === p.name)?.quote,
        ) +
        "</small>"
      : "") +
    (p.mine || p.ai || p.conflict || p.history.length
      ? "<em>" +
        [
          p.mine ? "Your edit" : "",
          p.ai ? "AI suggestion" : "",
          p.conflict ? "Conflict" : "",
          p.history.length ? "Reply history (" + p.history.length + ")" : "",
        ]
          .filter(Boolean)
          .join(" · ") +
        "</em>"
      : "") +
    "</span></button>" +
    btn("change", "Edit " + p.name, "pencil", "square bare", p.id) +
    (p.status === "Confirmed"
      ? '<input type="checkbox" title="I checked this point" aria-label="Checked ' +
        esc(p.name) +
        '" data-check="' +
        p.id +
        '" ' +
        (p.checked ? "checked" : "") +
        ">"
      : '<span class="space"></span>') +
    "</article>"
  );
}
function findings() {
  let filters = ["All", ...statuses]
    .map((s, i) => {
      let count = points.filter((p) => !i || p.status === s).length;
      return count || !i
        ? '<button data-act="filter" data-id="' +
            s +
            '" class="' +
            (filter === s ? "chosen " : "") +
            s +
            '">' +
            s +
            " <b>" +
            count +
            "</b></button>"
        : "";
    })
    .join("");
  const list = statuses.flatMap((s) =>
    points.filter((p) => p.status === s && (filter === "All" || filter === s)),
  );
  const total = points.filter((p) => p.status === "Confirmed").length;
  return panel(
    "Scope review",
    "list-checks",
    '<div class="filters">' +
      filters +
      '</div><div class="progress"><span>' +
      points.filter((p) => p.checked).length +
      " of " +
      total +
      ' confirmed points checked</span><progress aria-label="Confirmed points checked" value="' +
      points.filter((p) => p.checked).length +
      '" max="' +
      Math.max(1, total) +
      '"></progress></div>' +
      list.map(finding).join("") +
      (!points.length
        ? '<p class="empty">No project details found. Edit the request or add a point.</p>'
        : ""),
    btn("add", "Add point", "plus", "bare blue"),
  );
}
function editor(p, word = "") {
  modal(
    p ? "Edit point" : "Add point",
    '<label>Point<input id="name" maxlength="90" value="' +
      esc(p?.name || word) +
      '"></label><label>Status<select id="state">' +
      statuses
        .map(
          (s) =>
            "<option " +
            (s === (p?.status || "Unclear") ? "selected" : "") +
            ">" +
            s +
            "</option>",
        )
        .join("") +
      '</select></label><label>Exact quote from the request (optional)<input id="proof" value="' +
      esc(p?.quote || word) +
      '"></label><label>Details<input id="detail" maxlength="400" value="' +
      esc(p?.value) +
      '"></label>' +
      (p?.history || [])
        .map(
          (h) =>
            "<p>" + esc(h.line) + "<br>Client reply · " + esc(h.raw) + "</p>",
        )
        .join("") +
      '<p id="error" role="alert"></p>' +
      (p
        ? btn("remove", "Remove point", "trash-2", "bare", p.id)
        : word
          ? btn("ignore", "Ignore this word", "x", "bare")
          : " "),
    "save",
    "Save point",
  );
  $("name").focus();
}
let editing, gapPos;
function save() {
  const name = $("name").value.trim(),
    quote = $("proof").value.trim(),
    value = $("detail").value.trim(),
    status = $("state").value;
  if (!name || (quote && !source.includes(quote)))
    return ($("error").textContent =
      "Enter a name and use an exact quote or leave the quote empty.");
  snapshot();
  const p = editing || {
    id: nextId++,
    history: [],
  };
  Object.assign(p, {
    name,
    quote,
    value,
    status,
    checked: false,
    mine: true,
    revision: (p.revision || 0) + 1,
    conflict: false,
    start: quote
      ? p.quote === quote
        ? p.start
        : source.indexOf(quote, gapPos ?? 0)
      : -1,
  });
  if (p.start < 0 && quote) p.start = source.indexOf(quote);
  if (!editing) points.push(p);
  update();
}
function update() {
  popup.close();
  filter = "All";
  if (!rounds.length) qs = ask(points);
  resetOutputs();
  render();
}
function questionPage() {
  return (
    panel(
      "Questions for the client",
      "messages-square",
      "<p>Set " +
        (round + 1) +
        " · Copy these into your chat. Ask the client to keep the numbers and use a letter or a short answer.</p>" +
        qs
          .map((q) => '<div class="question">' + esc(q.line) + "</div>")
          .join("") +
        (!qs.length ? "<p>No open questions.</p>" : "") +
        '<div class="end">' +
        btn("refresh", "Next set", "rotate-ccw") +
        btn("copyq", "Copy questions", "copy", "primary") +
        "</div>",
    ) + replies()
  );
}
function brief() {
  const section = (title, list) =>
    list.length ? title + "\n" + list.join("\n") + "\n\n" : "";
  const confirmed = points.filter((p) => p.status === "Confirmed"),
    label = (p) => p.name + (p.mine ? " (your edit)" : "");
  const describe = (p) => {
    const detail = p.value || p.quote;
    return (
      label(p) +
      (detail && detail.toLowerCase() !== p.name.toLowerCase()
        ? " — " + detail
        : "")
    );
  };
  return (
    "PROJECT BRIEF\n\n" +
    section("Confirmed", confirmed.map(describe)) +
    section(
      "To be confirmed",
      points
        .filter((p) => ["Missing", "Unclear"].includes(p.status))
        .map(describe),
    ) +
    section(
      "Out of scope",
      points.filter((p) => p.status === "Excluded").map(describe),
    ) +
    section(
      "Questions to ask first",
      ask(points).map((q) => q.line),
    ) +
    section(
      "Checklist",
      confirmed
        .filter(
          (p) =>
            !Object.hasOwn(questions, p.name) ||
            ["Project", "Pages", "Features"].includes(p.name),
        )
        .map((p) => "[ ] " + describe(p)),
    )
  );
}
function briefPage() {
  const ready =
    !coverage().gaps.length &&
    !points.some((p) => p.conflict) &&
    points.some((p) => p.checked) &&
    points.every((p) => p.status !== "Confirmed" || p.checked);
  return (
    panel(
      "Project brief",
      "file-text",
      "<p>Only confirmed work goes on the checklist. You can edit the wording below before sharing.</p>" +
        (previousDraft
          ? "<details><summary>Earlier edits</summary><textarea readonly>" +
            esc(previousDraft) +
            "</textarea></details>"
          : "") +
        '<textarea aria-label="Project brief" id="output">' +
        esc(custom || brief()) +
        '</textarea><div class="end">' +
        btn("download", "Download", "download") +
        btn("copyb", "Copy brief", "copy", "primary") +
        "</div>",
      '<small id="badge">' +
        (ready && !custom ? "Checked" : "Draft") +
        "</small>",
    ) + message()
  );
}
function promisePage() {
  const warnings = results?.filter((r) => r.label !== "Backed").length;
  const rows = results
    ?.map(
      (r, i) =>
        '<div class="pairRow"><div class="match"><div><small>Client</small>' +
        esc(r.client || "Not mentioned") +
        '</div><b class="tag ' +
        (r.label === "Backed"
          ? "Confirmed"
          : ["Changed", "Hardened", "Out of scope"].includes(r.label)
            ? "risk"
            : "Unclear") +
        '">' +
        esc(r.label) +
        "</b><div><small>Your reply</small>" +
        esc(r.draft || "Not mentioned") +
        '</div></div><label><input type="checkbox" aria-label="Verify match ' +
        (i + 1) +
        '" data-pair="' +
        i +
        '" ' +
        (checkedPairs.has(i) ? "checked" : "") +
        ">" +
        esc(r.reason) +
        "</label></div>",
    )
    .join("");
  return (
    "<div>" +
    panel(
      "Your reply",
      "pencil",
      '<p>Paste what you’re about to send. Your draft stays on this device.</p><textarea aria-label="Your reply" id="draft" maxlength="4000" placeholder="I can build…">' +
        esc(draft) +
        "</textarea>" +
        btn("starter", "Suggest a reply", "pencil", "bare blue") +
        '<div class="end">' +
        btn("copydraft", "Copy reply", "copy") +
        btn("compare", "Check promises", "shield-check", "primary") +
        "</div>",
    ) +
    message() +
    "</div>" +
    panel(
      "Compare the wording",
      "shield-check",
      '<div id="pairs">' +
        (results
          ? '<p role="status">' +
            warnings +
            ' to review · Tick a row after comparing the two sides. Local rules can miss unfamiliar phrases.</p><div class="match labels"><span>Client</span><span>Result</span><span>Your reply</span></div>' +
            (rows ||
              "<p>No familiar project terms found. Review the draft yourself.</p>")
          : '<p class="empty">Run the check to catch new promises, changed details and requests you’ve left out.</p>') +
        "</div>",
    )
  );
}
function heading() {
  const demo = source === sample;
  const title =
    tab === 0
      ? demo
        ? "Bakery website"
        : "Review the request"
      : ["", "Ask the client", "Promise Check", "Your project brief"][tab];
  const about = [
    "Check the highlighted words before you quote.",
    "Start with the decisions that affect timing and cost.",
    "Did a “maybe” turn into a promise?",
    "Check the scope and copy what you’ve agreed.",
  ][tab];
  return (
    '<div class="title row">' +
    (demo && tab === 0 ? '<img class="bakery" alt="" src="bakery.svg">' : "") +
    '<div class="intro"><div class="eyebrow">' +
    esc(mode) +
    " <span> / </span> " +
    (points.some((p) => p.status === "Confirmed" && !p.checked)
      ? "Draft"
      : "In review") +
    "</div><h1>" +
    title +
    "</h1><p>" +
    about +
    '</p></div><div class="actions">' +
    (tab === 0
      ? btn("questions", "Questions", "messages-square") +
        btn("brief", "View brief", "file-text", "primary")
      : btn("back", "Back to review", "arrow-left")) +
    "</div></div>"
  );
}
function nextStep() {
  const p =
    points.find((p) => p.conflict) ||
    points.find((p) => p.status === "Unclear" && !questions[p.name]) ||
    points.find((p) => p.status === "Unclear");
  const hint = p
    ? p.conflict
      ? "The client gave different answers about " +
        p.name.toLowerCase() +
        ". Check which one still applies."
      : p.name === "Online ordering"
        ? "Should online ordering be part of the first version? Ask before including it in your price."
        : p.name === "Deadline"
          ? "The timing is still open. Ask for a firm launch date before quoting."
          : "Check what the client means by “" +
            p.quote +
            "” before including it."
    : qs.length
      ? "Ask about the missing details before you commit to a price."
      : "Review the brief before sharing it.";
  return (
    "<aside><strong>" +
    icon("circle-help") +
    " " +
    (p?.conflict ? "Resolve this first" : "Before you quote") +
    "</strong><p>" +
    esc(hint) +
    '</p><div class="row">' +
    (qs.length ? btn("copyq", "Copy questions", "copy", "bare blue") : "") +
    btn("checkpage", "Check a reply", "arrow-right", "bare blue") +
    "</div></aside>"
  );
}
function render() {
  nextId = Math.max(nextId, 1 + Math.max(-1, ...points.map((p) => p.id)));
  $("nav").innerHTML = tabs
    .map((s, i) => btn("tab", s, tabIcons[i], tab === i ? "current" : "", i))
    .join("");
  main.innerHTML =
    heading() +
    (savedState
      ? '<div class="undo">' +
        btn("undo", "Undo last change", "undo-2", "bare") +
        "</div>"
      : "") +
    '<div class="grid">' +
    [
      () =>
        "<div>" + message() + nextStep() + replies() + "</div>" + findings(),
      questionPage,
      promisePage,
      briefPage,
    ][tab]() +
    "</div><footer>" +
    icon("lock-keyhole", 15) +
    " Session only · Refreshing clears your work. Copy your brief before leaving.</footer>";
}
async function copy(text) {
  if (!text) return toast("No questions to copy.");
  try {
    await navigator.clipboard.writeText(text);
    toast("Copied to clipboard");
  } catch {
    modal(
      "Select and copy",
      '<textarea id="manual">' + esc(text) + "</textarea>",
      "close",
      "Done",
    );
    $("manual").select();
  }
}
function go(n) {
  tab = n;
  render();
  window.scrollTo(0, 0);
}
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.id === "input") $("len").textContent = t.value.length + " / 4000";
  if ($("preview") && ["input", "ai"].includes(t.id)) {
    $("preview").hidden = !$("ai").checked;
    $("masked").textContent =
      redact($("input").value) || "Paste a request above.";
  }
  if (t.id === "reply") replyText = t.value;
  if (t.id === "round") {
    round = +t.value;
    qs = rounds[round];
    render();
  }
  if (t.id === "draft") {
    draft = t.value;
    results = null;
    $("pairs").textContent = "Check again to see updated matches.";
  }
  if (t.id === "output") {
    custom = t.value;
    $("badge").textContent = "Draft";
  }
  if (t.dataset.check) {
    points.find((p) => p.id === +t.dataset.check).checked = t.checked;
    render();
    document
      .querySelector('[data-check="' + t.dataset.check + '"]')
      ?.focus({ preventScroll: true });
  }
  if (t.dataset.pair)
    checkedPairs[t.checked ? "add" : "delete"](+t.dataset.pair);
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const id = b.dataset.id,
    p = points.find((x) => x.id === +id);
  switch (b.dataset.act) {
    case "close":
      popup.close();
      break;
    case "tab":
      go(+id);
      break;
    case "brief":
      go(3);
      break;
    case "back":
      go(0);
      break;
    case "questions":
      go(1);
      break;
    case "new":
    case "edit":
      request(b.dataset.act === "edit");
      break;
    case "sample":
      $("input").value = sample;
      $("input").dispatchEvent(new Event("input", { bubbles: true }));
      break;
    case "run":
      run(b);
      break;
    case "filter":
      filter = id;
      render();
      break;
    case "point":
    case "jump":
      active = +id;
      filter = "All";
      tab = 0;
      render();
      const target =
        b.dataset.act === "jump"
          ? $("p" + id)
          : document.querySelector(".focus");
      if (target)
        target.scrollIntoView({ block: "nearest", behavior: "smooth" });
      else if (p) {
        editing = p;
        gapPos = null;
        editor(p);
      }
      break;
    case "add":
    case "change":
      editing = id ? p : null;
      gapPos = null;
      editor(editing);
      break;
    case "gap":
      editing = null;
      gapPos = +id;
      editor(null, b.textContent);
      break;
    case "ignore":
      snapshot();
      ignored.push(gapPos);
      popup.close();
      render();
      break;
    case "save":
      save();
      break;
    case "remove":
      snapshot();
      points = points.filter((x) => x.id !== +id);
      update();
      break;
    case "undo":
      undo();
      break;
    case "refresh":
      newRound();
      break;
    case "copyq":
      if (tab === 0 && JSON.stringify(qs) !== JSON.stringify(ask(points))) {
        go(1);
        toast("Check the numbered set. Choose Next set to update it.");
        break;
      }
      if (!rounds.length && qs.length) rounds.push(qs);
      copy(qs.map((q) => q.line).join("\n"));
      break;
    case "apply":
      preview();
      break;
    case "accept": {
      snapshot();
      if (!rounds.length) rounds.push(qs);
      points = pending.next;
      sources.push({ raw: replyText, issues: pending.issues, set: round + 1 });
      replyText = "";
      popup.close();
      resetOutputs();
      filter = "All";
      go(0);
      toast("Reply applied. Check the updated points before sharing.");
      break;
    }
    case "starter":
      modal(
        "Suggested reply",
        '<p>Based on checked client details and open questions. Using this text replaces the current draft and selects the matching question set.</p><textarea id="suggested" readonly>' +
          esc(starter(points)) +
          "</textarea>",
        "useDraft",
        "Use this draft",
      );
      break;
    case "useDraft":
      draft = $("suggested").value;
      popup.close();
      results = null;
      checkedPairs.clear();
      if (ask(points).length) newRound();
      else render();
      break;
    case "copydraft":
      if (draft.trim()) copy(draft);
      else toast("Write your reply first.");
      break;
    case "checkpage":
      go(2);
      break;
    case "compare":
      if (!draft.trim()) return toast("Enter a reply first.");
      results = promises(points, draft);
      checkedPairs.clear();
      render();
      $("pairs").scrollIntoView({ block: "nearest" });
      break;
    case "copyb":
    case "download": {
      const text =
        $("badge").textContent.toUpperCase() + "\n" + $("output").value;
      if (b.dataset.act === "copyb") return copy(text);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
      a.download = "BriefReady.txt";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      break;
    }
  }
});
render();
