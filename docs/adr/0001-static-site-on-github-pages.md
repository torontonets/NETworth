# 0001 · Static site hosted on GitHub Pages

Date: 2026-11-29 · Status: Accepted · Decided by: Julie

**Context.** The brief asks for simple, low-cost, handover-friendly hosting, with GitHub as the source of truth. Julie asked to keep everything on GitHub and to work in the browser, as for the carcinoid crisis site.

**Decision.** Publish a pre-built (static) site to GitHub Pages using GitHub Actions (`.github/workflows/deploy.yml`) on every merge to `main`. Every pull request is built as a check. Start at `torontonets.github.io/NETworth`; add a custom domain later (base path is one setting in `astro.config.mjs`).

**Consequences.** $0 hosting; no server to maintain. No per-change preview addresses, so pull request checks and careful review replace them. Cloudflare Pages was considered and set aside to avoid a second service.
