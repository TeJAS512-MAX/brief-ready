# BriefReady

Review a client's website or app request before quoting. Every automatic confirmation is linked to a verbatim source span. Review labels, record client replies and compare your draft with the original request.

## Run locally

- Windows users can double-click **Start BriefReady.cmd**. The launcher looks for Node.js and falls back to the offline page if it cannot find a runtime.
- With Node.js 22.13+ run `node server.js` and open http://127.0.0.1:4173. No dependencies to install. Run `node --test test.js` for the test suite.
- For a completely offline demo open `public/index.html`. Rules and exports work without Gemini.

## 90-second demo

1. The sample opens with a bakery request. Click **Menu page**, then **Online ordering**, to compare evidence. Check the confirmed lines after reading them.
2. Open **Promise Check** and select **Check promises**. The example draft hardens two wishes, adds a price and misses the contact form.
3. Open **Questions**, copy the questions and paste `1 = 25 Oct, 2 = ₹15,000, 3B, 4A` in Client reply. Apply it. Inspect the changed lines and their history using the pencil. Refresh questions for the next round.
4. Review **Brief**, edit it and download the checklist. Changes to findings regenerate the text. Save your edits before changing findings or refreshing.
5. Try **New request** with “Add a menu page and make it work in Kannada.” Leave Gemini off to see the uncovered word. Select it and add a point.

## Optional Gemini

Set the server environment variable GEMINI_API_KEY or create an untracked .env.local with GEMINI_API_KEY=your_key. The Windows server also reads %LOCALAPPDATA%\BriefReady\.env.local. Restart the server after changing the key. For a Vercel deployment use the public directory for static assets and api/analyse.js as a serverless function. Protect public API access and configure quotas before enabling a paid key.

Gemini is opt-in for each request. The browser masks common phone numbers and email addresses before sending request text. Remove personal information and credentials first. The server forwards the filtered request to Google for extraction. Unmatched suggestions are discarded. Additional model findings require review. Analysis falls back to local rules on service failure. Drafts and numbered replies stay in the browser. There is no database, account or automatic sending.

## Limits

This is an English-language prototype built with vanilla JavaScript, CSS and Node. Rule-based matches can miss unfamiliar terms, misunderstand negation, or pair different claims in the same category. Coverage skips common connecting words. Highlights indicate matched text, not completeness. Numbering applies to the current question set. Use the editor to settle conflicts or record free-form answers. A human must review the result before sending it. The test suite checks selected examples, not real-world accuracy.

Built with assistance from OpenAI Codex. The bundled Manrope font and Lucide icons include their licenses in public/.
