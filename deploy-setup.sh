#!/usr/bin/env bash
#
# One-shot setup to publish this app to GitHub Pages.
# Run on your own machine (macOS/Linux) from inside the project folder:
#
#   bash deploy-setup.sh
#
# It will: clear any corrupt sandbox .git, init a fresh repo, commit, create a
# public GitHub repo, push to main, and enable Pages (source = GitHub Actions).
# The committed workflow (.github/workflows/deploy.yml) then builds and deploys.
#
# Safe to re-run. Nothing is force-pushed; it stops on the first error.

set -euo pipefail

REPO_NAME="llm-economics-visualizer"
BRANCH="main"

say()  { printf "\n\033[1;36m==>\033[0m %s\n" "$*"; }
warn() { printf "\n\033[1;33m!!\033[0m %s\n" "$*"; }
die()  { printf "\n\033[1;31mx\033[0m %s\n" "$*" >&2; exit 1; }

# --- sanity: are we in the project root? -----------------------------------
[ -f package.json ] || die "Run this from the project root (package.json not found)."
grep -q '"name": "llm-economics-visualizer"' package.json \
  || warn "package.json name doesn't match — continuing anyway."

# --- prerequisites ----------------------------------------------------------
command -v git >/dev/null || die "git is not installed."

# --- clear any corrupt .git carried over from the sandbox -------------------
if [ -e .git ]; then
  say "Removing existing .git (corrupt sandbox copy or previous run)…"
  rm -rf .git
fi

# --- fresh repo + commit ----------------------------------------------------
say "Initializing repository on '$BRANCH'…"
git init -b "$BRANCH" >/dev/null
git add -A
if git diff --cached --quiet; then
  die "Nothing to commit — is the source present?"
fi
git commit -q -m "LLM Economics Visualizer + GitHub Pages deploy"
say "Committed $(git ls-files | wc -l | tr -d ' ') files."

# --- create remote + push ---------------------------------------------------
if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
  OWNER="$(gh api user --jq .login)"
  say "GitHub CLI authenticated as '$OWNER'. Creating public repo '$REPO_NAME'…"

  if gh repo view "$OWNER/$REPO_NAME" >/dev/null 2>&1; then
    warn "Repo $OWNER/$REPO_NAME already exists. Adding it as 'origin' and pushing."
    git remote add origin "https://github.com/$OWNER/$REPO_NAME.git" 2>/dev/null || true
    git push -u origin "$BRANCH"
  else
    gh repo create "$REPO_NAME" --public --source=. --remote=origin --push
  fi

  say "Enabling GitHub Pages (source = GitHub Actions)…"
  gh api --method POST "repos/$OWNER/$REPO_NAME/pages" -f build_type=workflow \
    >/dev/null 2>&1 \
    || warn "Could not enable Pages via API (it may already be enabled, or set it in Settings → Pages → Source: GitHub Actions)."

  echo
  say "Done. Watch the build:   https://github.com/$OWNER/$REPO_NAME/actions"
  say "Live site (after green): https://$OWNER.github.io/$REPO_NAME/"
else
  warn "GitHub CLI not authenticated (or not installed)."
  cat <<EOF

The local repo is ready and committed. To finish manually:

  1. Create a NEW public repo named exactly '$REPO_NAME' at https://github.com/new
     (do NOT add a README/.gitignore/license).

  2. Connect and push:
       git remote add origin https://github.com/<your-username>/$REPO_NAME.git
       git push -u origin $BRANCH

  3. In the repo: Settings → Pages → Build and deployment → Source: GitHub Actions

  4. The deploy workflow runs on push. Live URL:
       https://<your-username>.github.io/$REPO_NAME/

Tip: install + auth the GitHub CLI (brew install gh && gh auth login) and re-run
this script to automate steps 1–3.
EOF
fi
