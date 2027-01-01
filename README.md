# BriefReady

Review a client's website or app request before quoting. Every automatic confirmation is linked to a verbatim source span. Review labels, record client replies and compare your draft with the original request.

## Run locally

- Windows users can double-click **Start BriefReady.cmd**. The launcher looks for Node.js and falls back to the offline page if it cannot find a runtime.
- With Node.js 22.13+ run `node server.js` and open http://127.0.0.1:4173. No dependencies to install. Run `node --test test.js providers.test.js` for the test suite.
- For a completely offline demo open `public/index.html`. Rules and exports work without either API.

## 90-second demo

1. The sample opens with a bakery request. Click **Menu page**, then **Online ordering**, to compare evidence. Check the confirmed lines after reading them.
2. Open **Promise Check** and select **Check promises**. The example draft hardens two wishes, adds a price and misses the contact form.
3. Open **Questions**, copy the questions and paste `1 = 25 Oct, 2 = ₹15,000, 3B, 4A` in Client reply. Preview the matches and apply them. Inspect the changed lines and their history using the pencil. Choose **Next set** for new questions. Use the set selector for a late answer.
4. Review **Brief**, edit it and download the checklist. Changes to findings regenerate the text. Save your edits before changing findings or refreshing.
5. Try **New request** with “Add a menu page and make it work in Kannada.” Leave AI suggestions off to see the uncovered word. Select it and add a point.

## Optional AI suggestions

Set OPENAI_API_KEY in the server environment to enable OpenAI as the primary provider. The default model is gpt-4.1-mini. OPENAI_MODEL can select another Responses API model that supports strict structured output. Set GEMINI_API_KEY for the backup. Both keys are optional. Never put credentials in browser code or commit them.

For local development the server also reads .env.local and %LOCALAPPDATA%\BriefReady\.env.local. Existing environment variables take priority. Restart the server after changing keys. For Vercel use the public directory for assets and api/analyse.js as the serverless function. Protect public API access and configure quotas before enabling paid keys.

AI is opt-in for each request. Review the filtered preview and remove private details first. The browser masks common phone numbers and emails. OpenAI receives the filtered text when configured. Gemini can receive that same text if OpenAI is unavailable, times out, or returns unusable data. An explicit refusal or a valid empty list does not trigger a second request. Without a working provider, local rules still run and the screen marks analysis partial. The workspace identifies the successful provider.

Only suggestions with exact source quotes are kept for review. Promise Check and numbered replies stay local. BriefReady has no database, account or automatic sending.

## Limits

This is an English-language prototype built with vanilla JavaScript, CSS and Node. Rule-based matches can miss unfamiliar terms, misunderstand negation, or pair different claims in the same category. Coverage skips common connecting words. Highlights indicate matched text, not completeness. Numbering applies to the current question set. Use the editor to settle conflicts or record free-form answers. A human must review the result before sending it. The test suite checks selected examples, not real-world accuracy.

Built with assistance from OpenAI Codex. The bundled Manrope and Fraunces fonts and Lucide icons include their licenses in public/.


## What can go wrong

| Situation | What to look for |
| --- | --- |
| “We need a website without a blog” | The website stays in scope. Only the blog is excluded. |
| A draft changes ₹15,000 to ₹150 or two revisions to unlimited | Promise Check flags the changed value. It also distinguishes a question from a commitment. |
| A deadline of Friday is followed by “No rush” | Preview the follow-up, apply it and inspect the conflict. Check both statements with the client. |
| An old numbered reply comes in | Select the original question set. Edited or deleted targets cannot receive obsolete answers. The app cannot infer which set the client saw. |
| A client replies “yes” to A or B | The choice stays open. Unmatched lines in a partially applied reply remain available in reply history. |
| An answer was applied by mistake | Undo the most recent change. After a finding changes, the previous edited export is available under Earlier edits. |
| The client asks for an unfamiliar feature | Inspect uncovered words, add the point and review it manually. Suggest a reply uses checked client details and questions from the current review. |
| Both providers are unavailable | The screen explicitly marks the local analysis partial. Enabling AI suggestions shows a preview of the filtered text before submission. |

## Browser verification

For the optional end-to-end check, install Playwright Core with npm install --no-save playwright-core@1.55.0 and have Chrome installed. Run the local server in another terminal, then run node browser-check.cjs. The browser test simulates OpenAI and sends only the built-in bakery example to the live endpoint. Set EXPECT_PROVIDER to OpenAI or Gemini to require a specific live result. A contact-masking test uses an intercepted request. The walkthrough exercises reply changes, question sets, undo, a plain follow-up, offline fallback and layout widths from 320 to 1366 pixels.

These scenarios are regression checks. They do not establish recall or precision on unseen messages. The rules can still misinterpret complex clauses, price ranges, similar features and names. This version uses rules for comparing drafts, optional AI for additional request findings and no automatic client delivery.
