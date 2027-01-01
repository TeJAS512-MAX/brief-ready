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
const tabs = ["Workspace", "Questions", "Promise Check", "Brief"],
  tabIcons = ["scan-text", "messages-square", "shield-check", "file-text"];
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
  popup.showModal();
}
function resetOutputs() {
  custom = "";
  results = null;
  checkedPairs.clear();
}
function loadRequest(text, method, extras) {
  source = text;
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
    '<p>Paste a website or app request in English. Analysing replaces this workspace.</p><textarea id="input" maxlength="4000" placeholder="We need a website for…">' +
      esc(edit ? source : "") +
      '</textarea><div class="row">' +
      btn("sample", "Use bakery example", "rotate-ccw", "bare") +
      '<small id="len">' +
      (edit ? source.length : 0) +
      " / 4000</small></div>" +
      (location.protocol !== "file:"
        ? '<label><input id="ai" type="checkbox"> Include Gemini suggestions</label><p class="note">Gemini receives filtered text and Google may review it. Remove names, passwords and private details. We mask common emails and phone numbers. Leave unchecked to stay on this device.</p>'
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
    .replace(/\+?\d(?:[ ()-]*\d){8,14}/g, "[phone]");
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
        signal: AbortSignal.timeout(18000),
      });
      if (!r.ok) throw Error();
      extras = await r.json();
      if (!Array.isArray(extras)) throw Error();
      method = "Gemini + rules";
    } catch {
      extras = [];
      toast("Gemini unavailable. Showing partial results from local rules.");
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
    "Client request",
    "message-square-text",
    '<div class="quote">' +
      html +
      '</div><div class="legend"><span><i></i>Confirmed</span><span><i></i>Unclear</span><span><i></i>Uncovered</span></div><div class="coverage">' +
      icon(gaps.length ? "circle-help" : "circle-check") +
      "<strong>Coverage Check</strong><small>" +
      (gaps.length ? gaps.length + " words to review" : "No flagged gaps") +
      "</small></div>" +
      (gaps.length
        ? '<p class="note">Select an underlined word to add context or ignore it.</p>'
        : ""),
    btn("edit", "Edit", "pencil", "bare"),
  );
}
function replies() {
  return panel(
    "Client reply",
    "messages-square",
    "<p>Paste numbered answers to your " +
      btn("questions", "questions", null, "link") +
      '.</p><textarea id="reply" maxlength="4000" placeholder="e.g. 1 = 25 Oct, 2 = ₹15,000, 3B">' +
      esc(replyText) +
      '</textarea><div class="end">' +
      btn("apply", "Apply reply", "check", "soft") +
      "</div>" +
      sources
        .map(
          (s, i) =>
            "<details><summary>Client reply " +
            (i + 1) +
            "</summary><p>" +
            esc(s) +
            "</p></details>",
        )
        .join(""),
  );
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
    esc(p.value || (p.quote ? "“" + p.quote + "”" : "To be confirmed")) +
    "</small>" +
    (p.value && p.quote
      ? "<small>Originally “" + esc(p.quote) + "”</small>"
      : "") +
    (p.mine || p.ai || p.conflict || p.history.length
      ? "<em>" +
        [
          p.mine ? "Your edit" : "",
          p.ai ? "Gemini suggestion" : "",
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
    "Findings",
    "list-checks",
    '<div class="filters">' +
      filters +
      '</div><div class="progress"><span>' +
      points.filter((p) => p.checked).length +
      " of " +
      total +
      " confirmed points checked</span><span>Checked</span></div>" +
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
  const p = editing || {
    id: Math.max(-1, ...points.map((p) => p.id)) + 1,
    history: [],
  };
  Object.assign(p, {
    name,
    quote,
    value,
    status,
    checked: false,
    mine: true,
    conflict: false,
    start: quote ? source.indexOf(quote, gapPos ?? 0) : -1,
  });
  if (p.start < 0 && quote) p.start = source.indexOf(quote);
  if (!editing) points.push(p);
  update();
}
function update() {
  popup.close();
  filter = "All";
  qs = ask(points);
  resetOutputs();
  render();
}
function questionPage() {
  return (
    panel(
      "Top questions",
      "messages-square",
      "<p>Send these numbered questions to the client. Keep these numbers for follow-ups. Refresh for a new round after replies.</p>" +
        qs
          .map((q) => '<div class="question">' + esc(q.line) + "</div>")
          .join("") +
        (!qs.length ? "<p>No open questions.</p>" : "") +
        '<div class="end">' +
        btn("refresh", "Refresh questions", "rotate-ccw") +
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
    points.some((p) => p.checked) &&
    points.every((p) => p.status !== "Confirmed" || p.checked);
  return (
    panel(
      "Project brief",
      "file-text",
      '<p>Editing this draft changes your export only. Updating findings regenerates it.</p><textarea id="output">' +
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
  return (
    "<div>" +
    message() +
    panel(
      "Your draft reply",
      "pencil",
      '<textarea id="draft" maxlength="4000" placeholder="Paste what you plan to send…">' +
        esc(draft) +
        '</textarea><div class="end">' +
        btn("compare", "Check promises", "shield-check", "primary") +
        "</div>",
    ) +
    "</div>" +
    panel(
      "Promise Check",
      "shield-check",
      '<p>Local rules compare recognised claims. Tick each match you have verified. Review other wording manually.</p><div id="pairs">' +
        (results
          ? results
              .map(
                (r, i) =>
                  '<article><div class="pair"><b class="' +
                  (r.label === "Backed" ? "Confirmed" : "Unclear") +
                  '">' +
                  r.label +
                  "</b><small>Client · " +
                  esc(r.client || "Not mentioned") +
                  "</small><small>Draft · " +
                  esc(r.draft || "Not mentioned") +
                  '</small></div><input type="checkbox" aria-label="Verify match ' +
                  (i + 1) +
                  '" data-pair="' +
                  i +
                  '" ' +
                  (checkedPairs.has(i) ? "checked" : "") +
                  "></article>",
              )
              .join("") || "<p>No comparable details found.</p>"
          : '<p class="empty">Check your draft to see what it adds, leaves out or turns into a promise.</p>') +
        "</div>",
    )
  );
}
function render() {
  $("nav").innerHTML = tabs
    .map((s, i) => btn("tab", s, tabIcons[i], tab === i ? "current" : "", i))
    .join("");
  main.innerHTML =
    '<div class="row title"><div><h1>' +
    ["Request review", "Client questions", "Promise Check", "Your brief"][tab] +
    '</h1><div class="sub">' +
    icon(mode === "Sample request" ? "book-open" : "lock-keyhole", 15) +
    mode +
    " <span>·</span> " +
    (points.some((p) => p.status === "Confirmed" && !p.checked)
      ? "Draft"
      : "Review workspace") +
    '</div></div><div class="actions">' +
    (tab === 0
      ? btn("copyq", "Copy questions", "copy") +
        btn("brief", "View brief", "file-text", "primary")
      : btn("back", "Workspace", "arrow-left")) +
    '</div></div><div class="grid">' +
    [
      () => "<div>" + message() + replies() + "</div>" + findings(),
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
  if (t.id === "reply") replyText = t.value;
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
      $("len").textContent = sample.length + " / 4000";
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
      ignored.push(gapPos);
      popup.close();
      render();
      break;
    case "save":
      save();
      break;
    case "remove":
      points = points.filter((x) => x.id !== +id);
      update();
      break;
    case "refresh":
      qs = ask(points);
      render();
      break;
    case "copyq":
      if (tab === 0) qs = ask(points);
      copy(qs.map((q) => q.line).join("\n"));
      break;
    case "apply": {
      const count = reply(points, qs, replyText);
      if (!count)
        return toast(
          "No clear numbered answers matched. Check the question numbers.",
        );
      sources.push(replyText);
      replyText = "";
      resetOutputs();
      filter = "All";
      go(0);
      toast(count + " answers recorded. Review changed points.");
      break;
    }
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
