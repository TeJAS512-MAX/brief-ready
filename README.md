# BriefReady

The Next.js rebuild starts at the project root. The previous demo and its instructions are in [legacy](legacy/README.md).

Use Node.js 24 and npm. From this folder run `npm ci` and `npm run dev`, then open [localhost on port 3000](http://127.0.0.1:3000). No API key is needed for setup.

Run `npm test`, `npm run typecheck` and `npm run build` before committing. Use `npm start` to serve the production build. Playwright is configured for browser tests under `tests/*.spec.ts`.

See [AGENTS.md](AGENTS.md) for the build specification. Keep real credentials in server-side environment variables or an ignored `.env.local` file.
