# 03 · Staged implementation plan

Status: draft for Julie's approval · 29 November 2026

Rule for every milestone: built on a branch, reviewed through a pull request, tested by Julie (with Thor where relevant), and **explicitly approved before the next milestone starts**. Sequencing is agreed; dates are not committed.

Each milestone ends with a short note in `docs/milestones/` listing what changed, how it was tested, known limits, and any settings or secrets configured.

| # | Milestone | Main outcome | Open questions to settle first |
|---|---|---|---|
| 0 | Requirements review and plan | This review, architecture and plan in the repo | — |
| 1 | Repository, publishing and online workflow | Repo organized and documented; placeholder live on GitHub Pages; Julie reviews, merges and proposes changes in the browser | — |
| 2 | Environments and accounts | Branch protection, NET Worth Google account, test and production separated (domain added later) | Q1, Q2, Q4 |
| 3 | Public study pages (sample data) | Homepage, study card, Stripe Index and study pages built to design v1, using clearly labelled sample records | Q5–Q10 |
| 4 | Browse, search and filters | Browse by domain/site/type, keyword search with NET synonyms, combinable filters kept in the URL, year and Stripe filters | Q11–Q15 |
| 5 | Editorial intake (test copy) | Google Form and queue Sheet; automatic metadata, duplicate check, validation, error handling | Q16, Q19 |
| 6 | Review, approval and publication | Version-locked approval, publication to GitHub, status sync, corrections, withdrawal, audit log | Q17, Q18, Q20 |
| 7 | Remaining pages, PWA, analytics, sharing | About, team, methodology, disclosures, disclaimer, contact; home-screen install; GoatCounter; share menu | Q21–Q26 |
| 8 | Hardening and launch | Accessibility and security review, backup and recovery drill, maintenance runbook, real content, switch test workflow to production | — |

## Milestone details and acceptance tests

### 1 · Repository, publishing and online workflow

Build: README, docs, `.gitignore`, approved design package under `design/`, decision log; a minimal Astro site that shows only the logo and brand tokens (no features); GitHub Actions workflow that checks every pull request and publishes `main` to GitHub Pages.

Julie tests: GitHub account has 2-step verification; Pages source set to GitHub Actions; `torontonets.github.io/NETworth` shows the logo after a merge; a one-word change proposed as a pull request from the browser.

### 2 · Hosting, environments and accounts

Build: branch protection on `main` (merge only after the check passes); site address kept as one setting so a domain can be added later; NET Worth Google account created.

Julie tests: a pull request with a failing check cannot be merged; test and production Google Form/Sheet copies exist and are clearly labelled.

### 3 · Public study pages (sample data)

Build: data schema with controlled vocabularies and stable IDs; validation that each record has at least one tag per dimension and a Stripe level of 1–5; homepage and study card exactly per design v1; Stripe Index glyph with accessible hover/focus/tap explanation; permanent study URLs. Sample records are marked "Illustrative" and never mixed with real data.

Julie tests: pages match the design on desktop and phone; keyboard-only navigation works; Stripe explanation opens on hover, focus and tap; contrast passes WCAG 2.2 AA.

### 4 · Browse, search and filters

Build: browse pages; search across title, authors, journal, tags and narrative; synonym list; filters combined per Q11 with de-duplicated counts; filters preserved in the URL; empty/error states.

Julie tests: a study tagged Pancreas and Small bowel appears once under each and once in combined results; counts are correct; synonyms find expected studies.

### 5 · Editorial intake (test copy)

Build: restricted Google Form (sign-in required, editor allow-list), queue Sheet, Apps Script for PubMed/Crossref retrieval, DOI/PMID normalization, duplicate and title-match checks (flag, never auto-merge), word-limit checks, retries for temporary API errors, clear error statuses. Script source kept in `editorial/apps-script/`.

Julie tests: submit by DOI, by PMID and by URL; submit a known duplicate; submit an invalid identifier; submit over-length text; a non-editor account is rejected.

### 6 · Review, approval and publication

Build: protected approval columns; approval only by Julie or Thor; version fingerprint; publication to GitHub; status written back to the Sheet; corrections and withdrawal; audit log; safe re-runs (publishing twice never creates two records).

Julie tests: an unapproved record never appears on the site; editing after approval blocks publication until re-approved; a correction keeps the same URL and increments the version; Thor can approve independently; an editor cannot approve.

### 7 · Remaining pages, PWA, analytics, sharing

Build: content pages; footer links; PWA manifest and icons from approved logo derivatives; home-screen instructions for iPhone and Android; GoatCounter (page and study views, domain/site views, source-link clicks, referrers, device type, country; search counted per Q21); share menu.

Julie tests: install on her own iPhone/Android; GoatCounter dashboard shows visits; each share option pre-fills title and URL.

### 8 · Hardening and launch

Build: custom domain connected (Q3) if not done earlier; accessibility and security checks; backup schedule and a rehearsed restore; maintenance runbook (adding an editor, rotating the token, renewing the domain, updating dependencies); handover guide for a professional team; switch editorial workflow from test to production; load first real studies.

Julie and Thor test: full end-to-end run with a real study; restore from backup on a copy.

## Phase 2 (not scheduled)

Patient-facing lay summaries (human-validated), editorial dashboard, automated social posting (semi-automated WhatsApp Channel posting and an RSS feed added 1 Dec 2026, see docs/10; email digest planned around Milestone 8), branded share graphics, voice search, advanced analytics, dark mode if not done earlier.
