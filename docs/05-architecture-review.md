# 05 · Architecture review: lean stack vs Next.js + Vercel + Supabase

Status: decided 29 Nov 2026 (Julie: "keep it leaner if it works") · Decision records in [`docs/adr/`](adr/)

## The question

Is GitHub + Next.js + TypeScript + Vercel + Supabase + Google Forms/Sheets/Apps Script + GoatCounter the simplest reliable architecture for NET Worth Phase 1?

## Answer

No. It would work, but it adds two paid-tier-prone services (Vercel, Supabase), a second login system, and a server to secure, without meeting any Phase 1 requirement that the lean stack cannot meet. The lean stack below meets every Phase 1 requirement in the brief for about $0 a year until a domain is added.

| Layer | Proposed stack | Lean stack (adopted) |
|---|---|---|
| Code and documentation | GitHub | GitHub |
| Site framework | Next.js (TypeScript) | Astro (TypeScript) |
| Hosting | Vercel | GitHub Pages |
| Published study database | Supabase (Postgres) | One JSON file per study in GitHub |
| Editor submission and queue | Google Forms + Sheets + Apps Script | Google Forms + Sheets + Apps Script |
| Approval and editor login | Supabase Auth or Google | Google sign-in, approval checked by Apps Script |
| Analytics | GoatCounter | GoatCounter |
| Accounts to create | GitHub, Vercel, Supabase, Google, GoatCounter | GitHub (done), Google, GoatCounter |

TypeScript is kept: Astro supports it natively, and it helps a future development team.

## How the lean services interact

```
Editor ─(Google sign-in)─► Google Form ─► Google Sheet (private queue)
                                             │ Apps Script: PubMed + Crossref,
                                             │ duplicates, word limits, audit log
                                             ▼
                              Julie or Thor approves in the Sheet
                                             │ Apps Script checks who approved and
                                             │ that the record is unchanged since approval
                                             ▼
                     GitHub: data/studies/NW-xxxx.json (history = audit trail + backup)
                                             │ GitHub Actions builds the site
                                             ▼
                          GitHub Pages: public website ◄── GoatCounter counts visits
```

Drafts and editor details never leave Google. GitHub and the website only ever see approved records.

## Costs

| Service | Lean stack | Proposed stack |
|---|---|---|
| GitHub (public repo, Actions, Pages) | $0 | $0 |
| Hosting | $0 (GitHub Pages) | Vercel Hobby $0, but restricted to personal, non-commercial use; Pro is US$20 per member per month |
| Database | $0 (files in GitHub) | Supabase Free $0, but free projects pause after a week without activity and have no automatic backups; Pro is US$25/month |
| Google Forms, Sheets, Apps Script | $0 | $0 |
| GoatCounter | $0 (non-commercial; donation encouraged) | $0 |
| Domain (later) | ≈ US$10–20/year | ≈ US$10–20/year |
| **Realistic yearly total** | **$0 now; ≈ US$10–20 with a domain** | **≈ US$300–550/year** once backups and a non-pausing database are needed |

Prices are as published by each provider in late 2026 and should be rechecked before any purchase.

## Limitations of the lean stack, and their answers

| Limitation | Effect | Answer |
|---|---|---|
| No server | No live editorial dashboard on the website | Review happens in the Google Sheet; the brief defers a dashboard to Phase 2 |
| Site rebuilds on every publication | A newly approved study appears after ~2 minutes, not instantly | Acceptable for a curated repository |
| Search runs in the visitor's browser | Practical up to several thousand studies | Far above the expected size |
| GitHub Pages cannot set custom security headers or redirects | Minor | Fixed URL scheme decided before launch; no login on the public site |
| Google Apps Script quotas (e.g., run time per day, 20,000 web requests per day on free accounts) | None at expected volume | Monitored; documented in the runbook |
| Apps Script code lives in Google | Not automatically version-controlled | A copy is kept in `editorial/apps-script/` in this repo |

## Security considerations

- **Smallest attack surface:** the public site is pre-built pages with no login, no database connection and no secrets.
- **Editor identity:** Google sign-in on the Form; submissions from emails not on the editor list are rejected.
- **Approval:** only Julie's and Thor's Google accounts can edit approval columns (sheet protection), and Apps Script re-checks the approver's identity before publishing.
- **One secret:** a GitHub fine-grained token, limited to this repository's contents, with an expiry date, stored only in Apps Script's private "Script properties". Never in GitHub.
- **2-step verification** on every GitHub and Google account that can approve or publish.
- **Public repo:** contains only code, design assets and approved public records. Drafts, editor emails, the Editors' Guide and internal briefs stay private.

By contrast, the proposed stack adds a public-facing database whose access rules (Supabase "row level security") must be written correctly to keep drafts private, two more admin accounts to protect, and a framework (Next.js) that needs regular security updates.

## When to move to the larger stack

Reconsider Next.js + a hosted database if NET Worth needs any of: a web-based editorial dashboard, editor accounts on the website, real-time publishing, more than ~10,000 studies, or personalized features. The JSON records convert directly into database rows, and permanent URLs can be preserved.
