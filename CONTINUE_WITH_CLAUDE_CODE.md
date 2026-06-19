# Handoff prompt for Claude Code

Open a terminal in this project folder and run `claude`, then paste the prompt
below.

---

I have a finished Vite + React + TypeScript app in this folder
(`llm-economics-visualizer`, an interactive "LLM Economics Visualizer"). It
already builds, type-checks, and passes its test suite. I want you to publish it
to **GitHub Pages** under a public repo named exactly `llm-economics-visualizer`,
then give me the live URL.

Current state — already done, don't redo:
- `vite.config.ts` sets `base: process.env.BASE_PATH ?? "/llm-economics-visualizer/"`
  (correct for a project-repo Pages site). Verified built assets resolve under
  that subpath. The app has no client-side router, so no SPA 404 fallback is
  needed.
- A Pages deploy workflow exists at `.github/workflows/deploy.yml`
  (push to `main` → `npm ci` → `npm run build` → `npm test` →
  `actions/upload-pages-artifact@v3` (path `./dist`) → `actions/deploy-pages@v4`;
  permissions `contents: read, pages: write, id-token: write`; `github-pages`
  environment). Don't rewrite it unless it's actually broken.
- `.gitignore` excludes `node_modules`, `dist`, and scratch files.
- There is a convenience script `deploy-setup.sh` that automates the whole flow.

Important gotcha:
- A **corrupt `.git` directory** may be present from the environment this was
  built in. Run `rm -rf .git` before initializing a fresh repo.

Please do this:
1. Confirm `git --version` and `gh --version`; run `gh auth status`. If `gh`
   isn't authenticated, stop and tell me how to authenticate (`gh auth login`) —
   don't try to log in non-interactively.
2. `rm -rf .git`, then `git init -b main`, `git add -A`,
   `git commit -m "LLM Economics Visualizer + GitHub Pages deploy"`.
3. Create a **public** repo `llm-economics-visualizer` under my account and push
   `main` (e.g. `gh repo create llm-economics-visualizer --public --source=. --remote=origin --push`).
4. Enable Pages with source = GitHub Actions
   (`gh api --method POST repos/{owner}/llm-economics-visualizer/pages -f build_type=workflow`,
   or tell me to set Settings → Pages → Source: GitHub Actions).
5. Watch the Actions run to completion (`gh run watch` or poll `gh run list`).
   If the build fails, read the logs, fix the cause, commit, and push again.
6. Report the live URL (`https://<owner>.github.io/llm-economics-visualizer/`)
   and confirm it returns HTTP 200.

Notes:
- Keep the repo name `llm-economics-visualizer` so the base path matches; if I
  ever rename it, update `base` in `vite.config.ts` or build with
  `BASE_PATH=/new-name/`.
- You can sanity-check locally first with `npm ci && npm run build && npm test`.
- `deploy-setup.sh` does steps 2–4 in one shot if you'd rather run that.
