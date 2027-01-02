# BriefReady review against AGENTS.md

## Judge walkthrough

Start with the bakery sample and press **Check promises**. Ask what the client actually agreed to pay. The draft introduces ₹15,000. The request contains no price. Compare “Maybe online ordering later” with the draft and show how the condition disappeared. The menu page matches, the date also became firm and the draft omits the contact form.

Copy the questions. Paste `1B, 2A, 3 = 25 Oct` into Client reply. Open History on the date. The new answer is visible, ordering moves out of the current checklist and the reviewer still has to check the changed line. A confirmed contact form still leaves its fields and recipient to discuss.

For an unseen example, try “Our old site had a blog. Add a landing page without login. Make it work in Kannada.” The old blog needs clarification, the landing page is requested, login is excluded and the language requirement needs manual review. Click the uncovered text to add it. A human can override every label.

## Round 1 evidence

| Check | Observed result |
| --- | --- |
| One target quote and status per English example in [judge.test.ts](tests/judge.test.ts) | 12 of 20 passed before fixes and 20 of 20 after fixes. All returned spans were checked against the exact source and started unticked in the final run. |
| One specified missing decision per example | 20 of 20 appeared in the missing list. These are spot checks of omissions. |
| Other plan examples | Friday followed by “No rush” reopens both dates. A reference to Amazon produces an unclear comparison. No features are inferred from the reference. |
| Fallback | The public analysis endpoint returned HTTP 200 with Partial. Local rules remain usable. No live model result is claimed for this deployment. |

These examples were written for development and used to improve the rules. They do not measure performance on unseen client work. The proposed same-model baseline, full counts of invented and missed facts, false alarms, gap recall across all labelled decisions, freelancer interviews and timed human trials remain unmeasured. Do not present targets as results.

The review distinguishes a word being present, a rule proposing a status, a client giving an answer and a person checking the result. Checking a line means the reviewer read it. It does not establish acceptance of a contract.

## What was checked and changed

| Risk | Response and verification |
| --- | --- |
| A fabricated or overlong quotation becomes evidence | Only an exact contiguous match in one clause is eligible. Zod rejects extra status fields. Tests cover fabricated text, boundaries and take-backs across a newline. |
| A plausible model suggestion is mistaken for agreement | Unrecognised model-only quotes start unclear. Contact spans and known instruction phrases are skipped. A manual decision is attributed to the user. |
| A polite question, vague word or take-back becomes a commitment | Clause rules check surrounding language, both apostrophe styles and the following clause. The original remains available for comparison. |
| A later answer supersedes an earlier date or price | Compare against the current value, preserve prior quotes and history, clear checks on changes, and reopen conflicting decisions. Decimal fragments and price ranges require review. |
| An ambiguous answer closes a question | Exact options and recognised dates, prices or revision counts can settle points. Other written answers require review. Tests cover bare yes, invalid numbers, mixed prose, conditions, invalid dates and changed decisions. |
| A numbered answer is assigned to another question | Copying freezes the list. Codes depend on the list and sequence. Users can choose earlier sets. Unknown codes are rejected. |
| Unmatched words disappear | Show uncovered runs with exact offsets. Recorded reply spans are accounted for. The Kannada example and repeated offsets are tested. |
| A manually added point or edited export looks client-authored | Label user decisions and stamp edited exports as drafts. Scope changes regenerate both outputs. Only confirmed tasks enter the checklist. |
| A stale example appears in a different review | Remount the draft panel on project changes and restoration. The browser test reloads a non-bakery review and checks the empty draft. |
| A model pairs two unrelated phrases | Only exact recognised matches auto-pair. Other suggestions require selection. Corrections are a reviewer decision. Changed amounts, negation, broad promises and absent quotes are covered by tests. |
| A conversation includes the freelancer's own promises | Require speaker selection when multiple speaker prefixes are recognised. The browser test verifies exclusion of the other speaker. |
| A key or raw contact is sent through the wrong channel | Server-only provider calls. Mask common contact patterns before fetch and again on the server. The production upload excludes credentials, tests and the legacy project. No application logging of client messages. |
| A provider failure appears to be complete analysis | Invalid output, network errors, missing credentials and quotas trigger Partial with local rules. The live SDK test uncovered a version mismatch and overly complex schema. Pin v1beta and enforce length constraints with Zod after generation. |

## Remaining limitations and partial requirements

- Natural language rules are English heuristics. A quote can refer to an existing product, an example or another project. Sarcasm, mixed languages, complex negatives, disjunctions and implicit conditions can mislead the rules. A take-back can affect a different subject. Compound clauses can contain several independent decisions. A confirmed feature does not specify its implementation.
- Recognition relies on the word lists. Unfamiliar features, paraphrases, unusual dates, multiple currencies and number formats can be missed. Calendar validation covers selected formats. A mostly Latin request can contain a non-Latin fragment. Source text still needs review.
- Missing decisions are a derived list and become points when answered. The five-question selection favours explicit uncertainties and conflicts over missing topics, then ranks blockers. The bakery ordering, style and date come first so the supplied reply example remains meaningful. Quick view uses the latest proposed questions.
- Codes identify a question set, not a person. Similar projects can have identical questions. Verify pasted numbers, especially when no code is supplied. Free text is analysed locally and may require manual clarification. The client reply field expects the client's side only.
- Promise Check is conservative about paraphrases. It omits generic project descriptions, user notes and unresolved preferences from the left-out list. A hedged draft against an open point is marked Still open. It checks recognised phrases, not the entire meaning. A human can still select a wrong pairing or tick an incorrect label.
- Coverage ignores common fillers and uses contiguous uncovered phrases for readability. Covered text is evidence of a match only. Manually ignoring a phrase can hide a genuine requirement.
- One workspace is stored as plain text in the browser. It does not synchronise across devices. Storage can be unavailable, cleared, modified or full. Unsubmitted drafts and pairing corrections are transient. Delete my data clears this app's saved workspace on this origin. It cannot recall copied text or prior provider requests.
- Masking is pattern-based. Names, passwords, uncommon contact formats and identifiers can escape it. Inspect the preview before opting in. The public deployment requires a separately configured server key for each live provider. No Google Cloud account-level quota was configured here. In-memory limits can reset or differ across server instances.
- Keyboard controls, text labels, focus styling, colour contrast and narrow layouts were reviewed. A formal WCAG 2.2 AA audit, screen reader testing, broad device testing and independent client studies remain outstanding. Regression tests are not a measured accuracy benchmark.

## Review against the event rubric

Try “Build a modern website quickly” in New request. The first version missed “quickly” and offered a revisions question ahead of the deadline. After the fix the only task is the website. Both vague terms link to their source. The questions cover design, launch date, features, pages and content. A phone-sized Chrome test compares all three clipboard outputs and verifies that user edits carry the draft label.

| Build and Finish evidence | How to verify |
| --- | --- |
| Core workflow and completeness | [Event cases](tests/rubric.test.ts) and [thirteen browser journeys](tests/journey.spec.ts) cover paste, review, copy, reply and deletion. |
| Technical decisions | The browser masks contacts and keeps the source. Optional server calls use Zod and provider limits. Exact quote offsets and clause rules determine labels. Templates and manual decisions control exports. |
| Three improvements | [Promise Check](lib/promise.ts) compares draft claims, [Coverage Check](lib/coverage.ts) surfaces unmatched text and [Reply by Number](lib/reply.ts) preserves earlier decisions. |
| Reliability | The first event-specific run failed 14 of 17 checks. The final run passed all 17 including ambiguous counts, ownership, dates and mobile constraints. These are development cases. |
| Usability and feedback | Browser tests cover narrow screens and real clipboard contents. The planned interviews and timed trials remain open. |
| Roadmap | First observe five freelancers and two clients completing a brief. Record missed decisions, incorrect confirmations and time to copy questions. Then compare against the same-model baseline on unseen requests and review flagged cases. Test keyboard and screen-reader navigation before expanding language support. |

## Final reliability review

The [additional regression cases](tests/pressure.test.ts) reproduce problems found during the live walkthrough. The first 27 cases exposed 25 failures. Four more checks covered form details, duplicate replies and dates. All 31 pass in the release build.

| Try this | What the reviewer should see |
| --- | --- |
| Build 3 pages. Make it 5 pages. | Both counts need clarification. Neither count enters the checklist. |
| Add a contact form. No forms. | Both phrases stay visible. The contradictory task leaves the checklist. |
| Budget ₹1.5 lakh. | The complete amount remains quoted and open for confirmation. |
| Add login. Login. | Both source links stay available, with a single checklist task. |
| Copy the bakery questions, then apply 1B, 2A, 3 = October 25, 2028 | The year survives. Old questions remain available for interpreting earlier replies. Generate the current list before copying again. |

The browser suite includes keyboard-only evidence navigation, denied browser storage, blocked network requests, opt-in contact masking, markup, the input limit and clipboard verification. These checks use Chrome and emulated phone widths. They do not replace a screen reader audit or interviews. English rules can still miss paraphrases, misread conjunctions and flag compatible counts as conflicts. The reviewer must read the original words.

For a user trial, give each participant an unfamiliar project message, ask them to produce questions without guidance and observe their first incorrect assumption. Record time to copy, missed requirements, unwarranted confirmations and the exact step where they got stuck. Use synthetic messages without personal details. No participant results are reported here.

## Everyday language follow-up

[36 follow-up checks](tests/everyday.test.ts) cover common client expressions, named answers, Indian budgets, ordinal dates and draft items outside the known vocabulary. The first run failed 24 of the original 30 checks. The revised suite includes six more cases.

Try “I will also do social media marketing and logo design.” Each item gets its own **Check this yourself** row. A reviewer can choose a corresponding client point. This warning means the rules cannot verify the phrase. It does not establish whether the client requested it. Short acknowledgements and contact-only text are skipped. A recognised phrase can still hide an unfamiliar detail in the same item.

The bakery reply “online ordering yes, budget is ₹20,000” updates the original ordering point and records a separate budget. Bare “yes” remains unresolved. A number without a currency after “budget” is quoted and left open. Relative dates such as “next month” still require an exact day.

The plan proposed Gemini. The submitted implementation tries OpenAI first when the user opts in, then falls back to Gemini. The public verification used local rules. The first repository commit is dated 1 January 2027 at 17:40:58 IST. The earlier prototype remains in legacy for transparency and is excluded from the production upload. Only the organisers can confirm how their build window applies.

## Release audit

The [27 regression cases](tests/weaknesses.test.ts) cover retractions, separate form types, conditional language, compound promises, contact masking and conflicting replies. Twenty-six failed before the fixes. All 27 passed afterwards. They are deliberately difficult development examples, so the count is not a field accuracy estimate.

| Area | Reproducible check | Remaining risk |
| --- | --- | --- |
| Commitment | “Add a blog. Wait, scratch that.” removes the task. “Otherwise a contact form” stays unclear. | An indirect retraction can reopen multiple decisions. Check the history. |
| Similar features | “A booking form. No contact form.” keeps only the booking form. | The form list covers common types. Check custom names. |
| Draft | “Login plus logo design” flags logo design separately. | Unusual connectors and implied work may escape detection. |
| Privacy | Mask phone numbers with tabs, nonbreaking spaces or dashes and emails with apostrophes. | Contact masking is heuristic. Remove names and secrets before pasting. Browser storage is local and unencrypted. |
| Recovery | Deny clipboard access and copy the selected text in the dialog. Paste a reply longer than 4,000 characters and shorten it without losing the original. | Browsers may also restrict storage. Copy your work before leaving. |

The dependency audit returned no known vulnerabilities in the installed dependency tree. This is a package check only. Independent usability testing, a formal accessibility audit and production AI verification remain outstanding.
