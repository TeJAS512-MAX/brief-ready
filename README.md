# BriefReady

[Open the public demo](https://briefready-workspace-three.vercel.app) · [Problem statement audit](PROBLEM-FIT.md) · [Build specification](AGENTS.md) · [Requirements review and limits](REVIEW.md)

BriefReady helps freelancers catch unintended promises before they quote a project. When a client says “Maybe online ordering later” and a draft promises online ordering, Promise Check shows both phrases and flags the change. Every proposed requirement links back to the message. The freelancer decides what to keep and sends their own reply.

The [judge walkthrough and test results](REVIEW.md) explain where the rules can still fail. Reviews default to Local rules · AI off. If you opt into AI and no provider can return a usable result, Partial · Local rules indicates fallback. Start with the labelled sample or paste an English project request. Web and app work has the widest coverage. The rules also recognise selected creative tasks such as wireframes, pitch decks and brand guides.

## Run locally

Use Node.js 24 with npm. From the project root run

```sh
npm ci
npm run dev
```

Open [localhost on port 3000](http://127.0.0.1:3000). No key is needed to use local rules. The previous JavaScript prototype is archived under legacy and excluded from deployment. The Next.js app uses strict TypeScript, Tailwind, Zod and the official Google Gen AI SDK.

For optional AI analysis, copy .env.example to .env.local and configure OPENAI_API_KEY and GEMINI_API_KEY privately. On Vercel, set both as Sensitive Production variables and redeploy. Never use NEXT_PUBLIC for secrets. OPENAI_MODEL defaults to gpt-4.1-mini and GEMINI_MODEL defaults to gemini-flash-lite-latest. Set usage limits with each provider before public use.

## Two-minute demo

1. Open the labelled bakery sample. Compare the menu page and contact form with the conditional ordering and date. Try Quick view and the sentence-level Not sure control.
2. Before changing the sample, run Promise Check. Expect menu page backed, ordering and Diwali hardened, ₹15,000 added by you and contact form left out. Use the match menus to correct a pairing.
3. Copy the numbered questions. Reload, then paste `1B, 2A, 3 = 25 Oct, also add a gallery` in Client reply. Check the history and generate the next questions when needed.
4. Review and tick confirmed points. Copy the editable brief and checklist. Scope changes refresh the text and retain the last manual edit for comparison. Starting another request replaces the workspace.
5. Try a new request with “Add a menu page and make it work in Kannada”. Review the underlined phrase. Add a point or mark it as not a requirement. Delete my data returns the workspace to the sample.

## Verification and privacy

The browser masks common emails, UPI IDs and phone numbers. Remove names and passwords yourself. Enable Include AI suggestions after checking the preview. Promise Check has separate consent. OpenAI receives the masked request first. If it is unavailable or returns invalid structured data, Gemini can receive the same input. An explicit model refusal goes straight to local rules. The server validates the request, applies limits of eight calls per visitor per minute and 100 per day per instance, and validates the model response. Missing credentials, malformed responses, quota and service failures leave local analysis available with a Partial label.

The verifier finds the exact quote in the source, checks surrounding clauses and records reasons and offsets. Rules assign statuses, and only reviewers set ticks. Unrecognised model-only findings wait for review. Brief and checklist templates use the decisions, not generated prose. Common assumptions and remaining failure cases are listed in [REVIEW.md](REVIEW.md).

Requests, questions, applied replies, edits and decisions are stored in this browser. Use Delete my data on shared machines. No login or database is needed.

## Checks

```sh
npm test
npm run typecheck
npm run build
npx playwright install chromium
npm run test:e2e
```

The end-to-end test starts the production build. To use an installed Chrome instead of downloading Chromium, set PLAYWRIGHT_CHANNEL to chrome. For a normal production start use npm start after building.

Local verification covers 282 Vitest tests across seventeen files, strict type checking, the Next.js production build and fourteen Playwright journeys in Chrome. They exercise manual copying when clipboard access fails, withdrawal of checked scope, input limits, keyboard focus, blocked storage, offline recovery, opt-in masking, stale question lists, inert markup, the event example, phone clipboard contents for all outputs, speaker selection, five promise labels, reload, reply history, coverage, previous edits, data deletion and width checks at 320, 390, 768 and 1280 pixels. No live key is required for automated tests.

## AI assistance and assets

Anthropic Claude helped with the Round 1 plan and build specification. OpenAI Codex assisted with implementation, design, testing, debugging and documentation. The Round 1 plan proposed Gemini as the only model. The build changed to OpenAI as the optional primary provider for both analysis and draft pairing, with Google Gemini as backup. Local rules work without either provider. Provider tests use simulated responses and require no credentials. Manrope and Fraunces font licences are included under public/fonts.
