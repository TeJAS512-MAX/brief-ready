"use client";
import { coverage, type Gap } from "../lib/coverage";
import { speakers, clientText, sentences, unsure } from "../lib/review";
import PromisePanel from "./PromisePanel";
import { round, reply, saved, type Round } from "../lib/reply";
import { useState, useEffect, useRef } from "react";
import { bakery } from "../lib/rules";
import { redact } from "../lib/redact";
import { extract, missing } from "../lib/verify";
import { output, type Point } from "../lib/schema";
import { brief } from "../lib/brief";
import { ask } from "../lib/questions";
const icons = {
  review: "M3 4h18v16H3z M10 4v16 M14 9h3m-3 5h3",
  questions:
    "M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-6 4V6a2 2 0 0 1 2-2z M8 9h8M8 13h5",
  brief: "M5 3h9l5 5v13H5z M14 3v6h5M9 13h6M9 17h4",
  promise: "M12 2l9 4v5q0 7-9 11Q3 18 3 11V6z M8 12l3 3 5-6",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  quick: "M2 12Q12 -4 22 12Q12 28 2 12z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  edit: "M4 20l1-5L17 3l4 4L9 19z M14 6l4 4",
  scope: "M3 6l2 2 3-4m3 2h10M3 13l2 2 3-4m3 2h10M4 20h2m5 0h10",
  plus: "M5 12h14M12 5v14",
};
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      width="18"
      height="18"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icons[name]} />
    </svg>
  );
}
type Source = { id: string; text: string };
const labels = ["all", "confirmed", "unclear", "excluded"];
const sample = { id: "request", text: bakery };
async function analyze(text: string, id: string, useAI: boolean) {
  const masked = redact(text);
  if (useAI && masked.text.length <= 4000)
    try {
      const r = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: masked.text }),
        signal: AbortSignal.timeout(29000),
      });
      const data = await r.json();
      if (
        r.ok &&
        !data.partial &&
        ["OpenAI", "Gemini"].includes(data.provider)
      ) {
        const { points } = output.parse({ points: data.points });
        return {
          points: extract(
            text,
            points
              .filter((p) => !p.quote.includes("["))
              .map((p) => ({ ...p, quote: masked.restore(p.quote) })),
            id,
          ),
          partial: false,
          provider: data.provider,
        };
      }
    } catch {}
  return { points: extract(text, [], id), partial: true };
}
export default function Home() {
  const [sources, setSources] = useState<Source[]>([sample]);
  const [points, setPoints] = useState(() => extract(bakery));
  const [input, setInput] = useState<string | null>(null);
  const [client, setClient] = useState("");
  const names = speakers(input ?? "");
  const clean =
    names.length > 1 ? clientText(input ?? "", client) : (input ?? "");
  const [quick, setQuick] = useState(false);
  const [ai, setAi] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState("Saved sample");
  const [filter, setFilter] = useState("all");
  const [focus, setFocus] = useState("");
  const [notice, setNotice] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const [manualCopy, setManualCopy] = useState("");
  useEffect(() => {
    if (!manualCopy || !dialog.current) return;
    dialog.current.showModal();
    const field = dialog.current.querySelector("textarea");
    field?.focus();
    field?.select();
  }, [manualCopy]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 4500);
    return () => clearTimeout(t);
  }, [notice]);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const result = brief(points);
  const [sets, setSets] = useState<Round[]>([]);
  const [replyText, setAnswer] = useState("");
  const [speaker, setSpeaker] = useState("");
  const replyNames = speakers(replyText);
  const answer =
    replyNames.length > 1 ? clientText(replyText, speaker) : replyText;
  const [pick, setPick] = useState("");
  const [ready, readySet] = useState(false);
  const [saving, saveSet] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const [warning, warn] = useState("");
  const latest = ask(points);
  const current =
    sets.find((s) => s.code === pick) ?? sets.at(-1) ?? round(latest, 0);
  const questions = current.questions;
  const outdated =
    sets.length > 0 && JSON.stringify(questions) !== JSON.stringify(latest);
  const gaps = missing(points);
  const [ignored, setIgnored] = useState<string[]>([]);
  const [selected, selectGap] = useState<Gap | null>(null);
  const uncovered = sources.flatMap((s) =>
    coverage(s.text, s.id, points, ignored),
  );
  useEffect(() => {
    try {
      const raw = localStorage.getItem("briefready-v2");
      if (raw) {
        const s = saved.parse(JSON.parse(raw));
        setPoints(s.points);
        setSources(s.sources);
        setSets(s.sets);
        setMode(s.mode);
        setIgnored(s.ignored);
        setEdits(s.edits);
        saveSet(true);
      }
    } catch {
      warn("Local storage unavailable or invalid. Keep a copy of your work.");
    }
    readySet(true);
  }, []);
  useEffect(() => {
    if (ready && saving)
      try {
        localStorage.setItem(
          "briefready-v2",
          JSON.stringify({ sources, points, mode, sets, ignored, edits }),
        );
      } catch {
        warn("Couldn’t save changes. Copy your work before leaving.");
      }
  }, [ready, saving, sources, points, mode, sets, ignored, edits]);
  function clearData() {
    try {
      localStorage.removeItem("briefready-v2");
      warn("");
    } catch {
      warn("Could not clear browser storage. Clear site data in your browser.");
    }
    setClient("");
    setQuick(false);
    setSources([sample]);
    change(extract(bakery));
    setEdits({});
    setSpeaker("");
    saveSet(false);
    setSets([]);
    setPick("");
    setAnswer("");
    setEpoch((e) => e + 1);
    setMode("Saved sample");
    setIgnored([]);
    selectGap(null);
    setInput(null);
    setNotice("");
    setAi(false);
    setFocus("");
  }
  function applyReply() {
    const code =
      answer
        .trim()
        .match(/^Q[0-9A-Z]{2,}\b/i)?.[0]
        .toUpperCase() ||
      pick ||
      current.code;
    const set = [...sets, current].find((s) => s.code === code);
    if (!set)
      return setNotice("Unknown question code. Choose the matching list.");
    const id = "reply-" + sources.length;
    const next = reply(points, set, answer, id);
    if (
      !next.used &&
      (/^(yes|no|ok|unsure|unknown)[.!?]?$/i.test(answer.trim()) ||
        !coverage(answer, id, [], []).length)
    )
      return setNotice("No clear answer found. Check the number and choices.");
    setSources([...sources, { id, text: answer }]);
    if (next.used) change(next.points);
    setSpeaker("");
    saveSet(true);
    selectGap(null);
    setSets(sets.length ? sets : [current]);
    setAnswer("");
    setNotice(
      next.skipped.length
        ? "Some answers stayed open. Review the highlighted reply."
        : "Reply applied. Check the updated lines.",
    );
  }
  function addGap(g: Gap) {
    change([
      ...points,
      {
        ...g,
        topic: "features",
        category: "feature",
        reportedByUser: true,
        checked: false,
        status: "unclear",
        reasons: ["Added by you"],
        history: [],
      },
    ]);
    selectGap(null);
  }
  function change(next: Point[]) {
    saveSet(true);
    setPoints(next);
    setEdits((old) => {
      const history: Record<string, string> = {};
      for (const k of ["body", "checklist"]) {
        const last = old[k] ?? old["previous-" + k];
        if (last !== undefined) history["previous-" + k] = last;
      }
      return history;
    });
    setFilter("all");
  }
  function update(id: string, patch: Partial<Point>) {
    change(
      points.map((p) => (p.id === id ? { ...p, checked: false, ...patch } : p)),
    );
  }
  async function run() {
    if (!input?.trim() || input.length > 4000 || !clean.trim()) return;
    setBusy(true);
    const data = await analyze(clean, "request", ai);
    setIgnored([]);
    selectGap(null);
    setSets([]);
    setAnswer("");
    setPick("");
    setEpoch((e) => e + 1);
    saveSet(true);
    setSources([{ id: "request", text: clean }]);
    change(data.points);
    setEdits({});
    setSpeaker("");
    setQuick(false);
    setMode(
      !ai
        ? "Local rules · AI off"
        : data.partial
          ? "Partial · Local rules"
          : data.provider + " + verified quotes",
    );
    setInput(null);
    setFocus("");
    setBusy(false);
    setNotice("");
  }
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice("Copied to clipboard");
    } catch {
      setNotice("");
      setManualCopy(text);
    }
  }
  function jump(id: string, target: string) {
    setFilter("all");
    setFocus(id);
    requestAnimationFrame(() => {
      const element = document.getElementById(target + id);
      element?.focus({ preventScroll: true });
      element?.scrollIntoView({ block: "nearest" });
    });
  }
  function highlights(s: Source) {
    let at = 0;
    const nodes: React.ReactNode[] = [];
    const answers = points.flatMap((p) =>
      (p.evidence ?? [])
        .filter((e) => e.sourceId === s.id)
        .map((e) => ({ ...p, ...e, quote: s.text.slice(e.start, e.end) })),
    );
    for (const p of [...answers, ...points, ...uncovered]
      .filter((p) => p.sourceId === s.id && p.start >= 0)
      .sort((a, b) => a.start - b.start)) {
      if (p.start < at) continue;
      if (!("status" in p)) {
        nodes.push(
          s.text.slice(at, p.start),
          <button
            type="button"
            key={p.id}
            className="mark uncovered"
            onClick={() => selectGap(p)}
          >
            {p.quote}
          </button>,
        );
        at = p.end;
        continue;
      }
      nodes.push(
        s.text.slice(at, p.start),
        <button
          key={p.id + "-" + p.start}
          id={
            p.sourceId === points.find((x) => x.id === p.id)?.sourceId
              ? "quote" + p.id
              : undefined
          }
          title={String(p.status)}
          className={"mark " + p.status + (focus === p.id ? " active" : "")}
          onClick={() => jump(p.id, "card")}
        >
          {p.quote}
        </button>,
      );
      at = p.end;
    }
    return [...nodes, s.text.slice(at)];
  }
  const checked = points.filter(
    (p) => p.checked && p.status === "confirmed",
  ).length;
  const total = points.filter((p) => p.status === "confirmed").length;
  return (
    <>
      <header>
        <div className="wrap bar">
          <h1>
            <img src="/logo.svg" width="34" height="34" alt="" />
            BriefReady
          </h1>
          <nav aria-label="Workspace">
            {(["review", "questions", "brief", "promise"] as const).map(
              (id, i) => (
                <a key={id} href={"#" + id} onClick={() => setInput(null)}>
                  <Icon name={id} />
                  {["Review", "Questions", "Brief", "Promise Check"][i]}
                </a>
              ),
            )}
          </nav>
          <button
            className="primary"
            disabled={busy || input !== null}
            onClick={() => {
              setAi(false);
              setClient("");
              setInput("");
              window.scrollTo(0, 0);
            }}
          >
            <Icon name="plus" /> New request
          </button>
        </div>
      </header>
      <main
        className="wrap"
        id="review"
        onChangeCapture={(e) => {
          if ((e.target as HTMLElement).closest("article,#brief"))
            saveSet(true);
        }}
      >
        {warning && (
          <p className="review-warning" role="alert">
            {warning}
          </p>
        )}
        {input !== null ? (
          <section className="compose">
            <h2>What did your client say?</h2>
            <p>
              Remove names and passwords first. This replaces your current
              review. Your message stays here unless you enable AI.
            </p>
            <textarea
              aria-label="Client request"
              autoFocus
              value={input}
              onChange={(e) => {
                setClient("");
                setInput(e.target.value);
              }}
              placeholder="Paste a client email or chat message here…"
              disabled={busy}
            />
            {names.length > 1 && (
              <label>
                This looks like a conversation. Which side is the client?
                <select
                  disabled={busy}
                  value={client}
                  onChange={(e) => setClient(e.target.value)}
                >
                  <option value="">Choose a speaker</option>
                  {names.map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
            )}
            <div className="row">
              <button
                onClick={() => {
                  setClient("");
                  setInput(bakery);
                }}
                disabled={busy}
              >
                Use bakery example
              </button>
              <span>{input.length} / 4000</span>
            </div>
            <label>
              <input
                type="checkbox"
                checked={ai}
                onChange={(e) => setAi(e.target.checked)}
                disabled={busy}
              />{" "}
              Include AI suggestions (OpenAI with Gemini backup)
            </label>
            {ai && (
              <>
                <p>
                  Check the filtered text before sending it to OpenAI. If
                  unavailable, Google Gemini may receive the same text.
                </p>
                <pre>{redact(clean).text}</pre>
              </>
            )}
            <div className="actions">
              <button disabled={busy} onClick={() => setInput(null)}>
                Cancel
              </button>
              <button
                className="primary"
                disabled={busy || !clean.trim() || input.length > 4000}
                onClick={run}
              >
                {busy ? "Analysing…" : "Analyse request"}
              </button>
            </div>
          </section>
        ) : null}
        <div className={sources[0].text === bakery ? "hero sample" : "hero"}>
          <div className="grow">
            <div className="kicker">{mode}</div>
            <h2>
              {sources[0].text === bakery ? "Bakery website" : "Client request"}
            </h2>
            <div className="tools">
              <a className="primary" href="#brief">
                View brief <Icon name="arrow" />
              </a>
              <button aria-pressed={quick} onClick={() => setQuick(!quick)}>
                <Icon name="quick" />
                Quick view
              </button>
            </div>
          </div>
        </div>
        {quick && (
          <section className="mb-5" aria-label="Quick view">
            <h2>Ask these first</h2>
            {latest.slice(0, 3).map((q) => (
              <p key={q.id}>{q.line}</p>
            ))}
            <strong>Warnings</strong>
            <p>
              {uncovered.length} uncovered · {gaps.length} missing decisions
            </p>
            {points
              .filter((p) => p.status !== "confirmed")
              .map((p) => (
                <p key={p.id}>
                  “{p.quote}” · {p.status} · {p.reasons.join(", ")}
                </p>
              ))}
          </section>
        )}
        <div className="columns workspace">
          <div className="stack">
            <section>
              <div className="row">
                <h2>
                  <Icon name="questions" />
                  Client message
                </h2>
                <button
                  disabled={busy}
                  onClick={() => {
                    setClient("");
                    setAi(false);
                    setInput(sources[0].text);
                    window.scrollTo(0, 0);
                  }}
                >
                  <Icon name="edit" /> Edit
                </button>
              </div>
              {sources.map((s) => (
                <div key={s.id} className="quote">
                  {s.id !== "request" && (
                    <small className="block font-bold">
                      Client reply · {s.id.slice(6)}
                    </small>
                  )}
                  {highlights(s)}
                </div>
              ))}
              <details className="my-3">
                <summary>Not sure about a sentence?</summary>
                {sources
                  .flatMap((s) => sentences(s.text, s.id))
                  .map((s) => (
                    <div key={s.id} className="row my-2">
                      <p className="grow">{s.quote}</p>
                      <button
                        onClick={() => {
                          const revised = unsure(points, s);
                          change(revised);
                          if (sets.length) {
                            setSets([
                              ...sets,
                              round(ask(revised), sets.length),
                            ]);
                            setPick("");
                          }
                          setNotice("Marked unclear. Review the new question.");
                          selectGap(null);
                        }}
                      >
                        Not sure
                      </button>
                    </div>
                  ))}
              </details>
              <div className="legend">
                <span className="confirmed">Confirmed</span>
                <span className="unclear">Unclear</span>
                <span className="excluded">Excluded</span>
              </div>
              <hr className="my-4 border-stone-200" />
              <strong className="coverage">
                <Icon name="scope" /> Coverage Check{" "}
                <span>
                  {uncovered.length
                    ? uncovered.length + " uncovered"
                    : "0 uncovered"}
                </span>
              </strong>
              {uncovered.length > 0 && (
                <p>Select an underlined phrase to review it.</p>
              )}
              {selected && (
                <div>
                  <p>“{selected.quote}”</p>
                  <div className="row">
                    <button onClick={() => addGap(selected)}>
                      Add a point
                    </button>
                    <button
                      onClick={() => {
                        saveSet(true);
                        setIgnored([...ignored, selected.id]);
                        selectGap(null);
                      }}
                    >
                      Not a requirement
                    </button>
                  </div>
                </div>
              )}
            </section>
            {!!points.length && (
              <section>
                <h2>Missing decisions · {gaps.length}</h2>
                <div className="filters">
                  {gaps.map((g) => (
                    <span className="pill" key={g}>
                      {g}
                    </span>
                  ))}
                </div>
              </section>
            )}
          </div>
          <div className="stack">
            <section className="scope">
              <div className="row">
                <h2>
                  <Icon name="scope" />
                  Scope review
                </h2>
                <small>
                  <progress value={checked} max={total || 1} /> {checked} of{" "}
                  {total} checked
                </small>
              </div>
              <div className="filters">
                {labels.map((l) => {
                  const count = points.filter(
                    (p) => l === "all" || p.status === l,
                  ).length;
                  return (
                    count > 0 && (
                      <button
                        key={l}
                        aria-pressed={filter === l}
                        onClick={() => setFilter(l)}
                      >
                        {l} · {count}
                      </button>
                    )
                  );
                })}
              </div>
              {!points.length && <p>No project details found.</p>}
              {points
                .filter((p) => filter === "all" || filter === p.status)
                .map((p) => (
                  <article
                    key={p.id}
                    id={"card" + p.id}
                    tabIndex={-1}
                    aria-label={p.quote + " · " + p.status}
                    className={focus === p.id ? "active" : ""}
                  >
                    <button
                      className={"badge " + p.status}
                      onClick={() => jump(p.id, "quote")}
                    >
                      {p.status}
                    </button>
                    <div className="grow">
                      <button
                        className="evidence"
                        onClick={() => jump(p.id, "quote")}
                      >
                        {p.quote}
                      </button>
                      <strong>
                        {p.topic}
                        {p.reportedByUser ? " · Your note" : ""}
                      </strong>
                      <details className="decision">
                        <summary aria-label={"Review status of " + p.quote}>
                          <Icon name="edit" />
                        </summary>
                        <select
                          aria-label={"Your decision for " + p.quote}
                          value={p.status}
                          onChange={(e) =>
                            update(p.id, {
                              status: e.target.value as Point["status"],
                              reportedByUser: true,
                              reasons: ["Status set by you"],
                              history: [
                                ...p.history,
                                "You changed " +
                                  p.status +
                                  " to " +
                                  e.target.value,
                              ],
                            })
                          }
                        >
                          <option value="unclear">Unclear</option>
                          <option value="confirmed">Confirmed by you</option>
                          <option value="excluded">Excluded</option>
                        </select>
                      </details>

                      {p.value && <b>{p.value}</b>}
                      {p.history.length > 0 && (
                        <details>
                          <summary>History ({p.history.length})</summary>
                          {p.history.map((h, i) => (
                            <p key={i}>{h}</p>
                          ))}
                        </details>
                      )}
                      {p.reasons.length > 0 && (
                        <small>{p.reasons.join(" · ")}</small>
                      )}
                    </div>
                    {p.status === "confirmed" && (
                      <label>
                        <input
                          type="checkbox"
                          checked={p.checked}
                          aria-label={"Checked " + p.quote}
                          onChange={(e) =>
                            setPoints(
                              points.map((x) =>
                                x.id === p.id
                                  ? { ...x, checked: e.target.checked }
                                  : x,
                              ),
                            )
                          }
                        />{" "}
                        <span className="sr-only">Checked</span>
                      </label>
                    )}
                  </article>
                ))}
            </section>
            {!!points.length && (
              <section>
                <h2>Missing decisions · {gaps.length}</h2>
                <div className="filters">
                  {gaps.map((g) => (
                    <span className="pill" key={g}>
                      {g}
                    </span>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
        <section id="questions" className="columns">
          <div>
            <div className="row">
              <h2>Ask the client · {current.code}</h2>
              <button
                onClick={() => {
                  saveSet(true);
                  if (!sets.length) setSets([current]);
                  copy(
                    current.code +
                      "\n" +
                      questions.map((q) => q.line).join("\n"),
                  );
                }}
                disabled={!questions.length || outdated}
              >
                Copy questions
              </button>
            </div>
            {outdated && (
              <div className="review-warning">
                <p>
                  This list is for earlier replies. Generate a fresh list before
                  copying questions.
                </p>
                <button
                  onClick={() => {
                    setSets([...sets, round(latest, sets.length)]);
                    setPick("");
                  }}
                >
                  Generate next questions
                </button>
              </div>
            )}
            {questions.map((q) => (
              <p className="question" key={q.id}>
                {q.line}
              </p>
            ))}
            {!questions.length && <p>No open questions.</p>}
            <hr className="my-4 border-stone-200" />
          </div>
          <div>
            <h2>Client reply</h2>
            {sets.length > 1 && (
              <select
                aria-label="Question set"
                value={pick || current.code}
                onChange={(e) => setPick(e.target.value)}
              >
                {sets.map((s) => (
                  <option key={s.code}>{s.code}</option>
                ))}
              </select>
            )}
            <p>Paste numbered answers or a new message.</p>
            <textarea
              aria-label="Client reply"
              aria-invalid={replyText.length > 4000}
              value={replyText}
              onChange={(e) => {
                setSpeaker("");
                setAnswer(e.target.value);
              }}
              placeholder="1B, 2A, 3 = 25 Oct"
            />
            {replyText.length > 4000 && (
              <p role="alert">
                This reply exceeds 4,000 characters. Shorten it before applying.
              </p>
            )}
            {replyNames.length > 1 && (
              <label>
                Which side is the client?
                <select
                  aria-label="Client speaker for reply"
                  value={speaker}
                  onChange={(e) => setSpeaker(e.target.value)}
                >
                  <option value="">Choose a speaker</option>
                  {replyNames.map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
            )}
            <button
              className="primary"
              disabled={!answer.trim() || replyText.length > 4000}
              onClick={applyReply}
            >
              Apply reply
            </button>
          </div>
        </section>
        <section id="brief">
          <div className="row">
            <h2>Project brief</h2>
            <span className="pill">
              {edits.body !== undefined ||
              edits.checklist !== undefined ||
              uncovered.length
                ? "Draft, not checked"
                : result.label}
            </span>
          </div>
          <p>
            Edit either document. If the scope changes, your previous edits stay
            available below.
          </p>
          <div className="columns">
            {(["body", "checklist"] as const).map((k) => {
              const name = k === "body" ? "brief" : "checklist",
                value = edits[k] ?? result[k];
              return (
                <div key={k}>
                  <strong>
                    {name}
                    {edits[k] !== undefined ? " · Your edits" : ""}
                  </strong>
                  <textarea
                    aria-label={name}
                    value={value}
                    onChange={(e) =>
                      setEdits({ ...edits, [k]: e.target.value })
                    }
                  />
                  <button
                    disabled={!value}
                    onClick={() =>
                      copy(
                        (edits[k] !== undefined
                          ? "Draft, not checked · Your edits"
                          : uncovered.length
                            ? "Draft, not checked"
                            : result.label) +
                          "\n" +
                          value,
                      )
                    }
                  >
                    Copy {name}
                  </button>
                  {edits["previous-" + k] !== undefined && (
                    <details className="mt-3">
                      <summary>Previous {name} edits · outdated</summary>
                      <textarea
                        readOnly
                        aria-label={"Previous " + name + " edits"}
                        value={edits["previous-" + k]}
                      />
                    </details>
                  )}
                </div>
              );
            })}
          </div>
        </section>
        <PromisePanel
          sources={sources}
          key={epoch + "-" + String(sources[0].text === bakery)}
          points={points}
          demo={sources[0].text === bakery}
        />
        <footer>
          {!warning && (
            <p>Saved in this browser. Nothing is sent to your client.</p>
          )}
          <button disabled={busy} onClick={clearData}>
            Delete my data
          </button>
        </footer>
        <dialog
          className="copy-window"
          ref={dialog}
          aria-labelledby="copy-title"
          onClose={() => setManualCopy("")}
        >
          {manualCopy && (
            <>
              <h2 id="copy-title">Copy manually</h2>
              <p>
                Clipboard access is blocked. Copy the selected text using your
                keyboard or device menu.
              </p>
              <textarea
                readOnly
                aria-label="Text to copy manually"
                value={manualCopy}
              />
              <form method="dialog">
                <button className="primary">Close copy window</button>
              </form>
            </>
          )}
        </dialog>
        <div className="toast" role="status">
          {notice}
        </div>
      </main>
    </>
  );
}
