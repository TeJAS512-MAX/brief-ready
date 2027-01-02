# Does BriefReady solve the event problem?

A freelancer reads a short message and has to decide what to price. The client may be describing an example, a future release or a condition for approval. The important question is whether each item in the resulting scope is justified by the client's words. An exact quote helps the reviewer check that decision. It cannot establish agreement by itself.

## A one-minute test

Paste “Our competitor has a gallery. Build a landing page. Login is phase two. We can spend ₹10,000 on hosting only.”

Only the landing page belongs on the current checklist. The gallery is a reference, the login belongs to another phase and ₹10,000 has a specific purpose. Ask about the project budget before quoting. Then paste a draft offering “a landing page plus logo design” and inspect the extra commitment. Check each label against the original before sharing anything.

## Traceability

| Event expectation | What the code actually does | Main limit |
| --- | --- | --- |
| One input with the original alongside the review | [Workspace](app/page.tsx) keeps source text, highlights exact offsets and lets the user move between a quote and its card. | For chat pastes the selected speaker's text becomes the source. Quoted messages inside a chat can blur speaker attribution. |
| Deliverables, features, constraints, dates and owners | [Rules](lib/rules.ts) find phrases. [Verification](lib/verify.ts) checks boundaries, uncertainty, negation, conflicts and context. | English templates have limited vocabulary. The best-supported work is web and app scope. Selected creative deliverables also work. |
| Confirmed, unclear and missing | Cards show proposed status and evidence. Missing decisions are derived separately. Exclusions stay outside scope. | Confirmed means the wording appears explicit. A checked line records reviewer action, not client acceptance. |
| Vague terms and open decisions | “Build a modern website quickly” leaves design and timing open. A contact form can be confirmed while its fields are still missing. | A decision category can contain more details than these checks recognise. |
| Editable, copyable outputs | [Brief templates](lib/brief.ts) use confirmed tasks. The brief keeps open decisions under “To be confirmed”. Manual edits stay labelled and a copy dialog works without clipboard permission. | A person can type a new promise into an edited document. The draft label is a warning, not a content audit. |
| Prioritised client questions | [Question templates](lib/questions.ts) select five. Marked items, conflicts and stated ambiguities take precedence over missing topics. Creative-only work avoids hosting questions. | Ranking is a heuristic. The reviewer decides which questions matter most to a particular client. |
| No integrations required | Local analysis, editing, copying, draft comparison and replies run in the browser. Optional model endpoints can suggest quotes and pairs. | Local storage belongs to one browser. The production demo was tested in local rules mode. |

## Why the three improvements matter

- [Coverage Check](lib/coverage.ts) helps find omissions. Underlined text needs inspection. A matched noun can still hide an important qualifier.
- [Promise Check](lib/promise.ts) helps catch scope growth in the outgoing reply. A matching price alone cannot show whether it covers one expense or the entire project.
- [Reply by Number](lib/reply.ts) makes changed decisions traceable. A vague or contradictory reply should reopen review. A named “yes” about later work does not establish the current delivery phase.

## Evidence and next decision

The [problem-fit tests](tests/problem-fit.test.ts) and [browser journeys](tests/journey.spec.ts) exercise the scenarios above. The [full review](REVIEW.md) records limitations. These are development examples. They do not establish a percentage accuracy on future projects.

The next useful validation is to give the same unfamiliar message to a client and a freelancer separately. Have the client mark what they actually intend, then compare that with the freelancer's exported checklist. Count unsupported commitments, missed work and unresolved decisions. Time how long it takes to prepare the first questions. Only real participants can establish whether this reduces misunderstandings or saves time.
