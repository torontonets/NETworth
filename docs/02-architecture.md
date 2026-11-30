# 02 · Recommended architecture

Status: **accepted** 29 November 2026 · Decision records: [`adr/`](adr/) · Comparison with Next.js/Vercel/Supabase: [`05-architecture-review.md`](05-architecture-review.md)

## In one paragraph

Editors submit through a Google Form. Submissions land in a private Google Sheet, where a small Google Apps Script fetches the bibliographic metadata, checks for duplicates and validates word limits. Julie or Thor edits the draft in the Sheet and marks it approved. Only then does the script send the approved record to GitHub as a small data file. Every change to GitHub automatically rebuilds the public website, which is a fast, secure "static" site (pre-built pages, no server, no public login) hosted on **GitHub Pages**, as for the carcinoid crisis site. Code, design assets, published studies and hosting all live in GitHub, so GitHub is the permanent source of truth, the host and the backup.

```
 Editor ──► Google Form ──► Google Sheet (private queue)
                               │  Apps Script: PubMed/Crossref metadata,
                               │  duplicate check, word limits, status
                               ▼
                    Julie or Thor reviews and approves
                               │  (approval tied to the exact version)
                               ▼
                 GitHub: data/studies/NW-0001.json  ◄── full history
                               │  automatic build on every change
                               ▼
   GitHub Pages: public website (own domain, free HTTPS)
                               │
                               ▼
                    GoatCounter: privacy-friendly analytics
```

## Why this design

- **Drafts never leave Google.** GitHub and the public site only ever receive approved records. Even a mistake on the website cannot expose a draft, because the website never has it.
- **No server to run, patch or pay for.** A static site has no database to break into and no login page on the public site. This is the main security benefit.
- **It matches the workflow you already chose.** Google Form and Sheets are in the brief; this design simply finishes the pipeline.
- **Free history and backup.** Every published record and every correction is a dated, attributed change in GitHub. Restoring an old version is one click.
- **Handover-friendly.** The pieces (a mainstream site framework, JSON data files, Google Apps Script) are well known. A professional team could later move the data into a full database without changing the public URLs.
- **The scale fits.** A curated repository will hold hundreds to a few thousand studies. Static sites with built-in search handle that easily.

## The components

| Need (from the brief) | Recommendation | Plain-language note |
|---|---|---|
| Version control, source of truth | GitHub, `torontonets/NETworth`, public (from 29 Nov 2026) | Drafts, editor details and secrets are never stored here |
| Website framework | **Astro** with TypeScript (plain HTML/CSS and minimal JavaScript) | Builds ordinary web pages from templates and data. Widely used for content sites, so easy to hand over |
| Public hosting (production) | **GitHub Pages** (Julie's choice, 29 Nov 2026), built and published by GitHub Actions | Rebuilds automatically when `main` changes. Serving a site from a *private* repo needs a paid GitHub plan; see "Private repository and GitHub Pages" below |
| Development and testing environment | An automatic build-and-test check on every pull request (and a local preview for developers) + a separate **test copy** of the Form and Sheet | GitHub Pages has one live site per repository and no per-change preview addresses, so changes are tested on your computer before merging. Test submissions never touch the real queue |
| Day-to-day workflow | Entirely in the web browser on github.com (Julie's choice, 29 Nov 2026) | Review and merge pull requests online; the live site updates within minutes. Developers can still run the site locally with Node.js |
| "Database" for published studies | One JSON file per study in the repo (`data/studies/`) | A JSON file is a structured text record. Git tracks every version |
| Editorial queue | Google Sheet (owned by the NET Worth Google account) | With protected approval columns and an append-only audit log tab |
| Metadata retrieval | NCBI E-utilities (PubMed) and Crossref, called from Apps Script | Both free. Missing fields stay empty and are flagged, never guessed |
| Editorial authentication | Google sign-in (Form requires sign-in; Sheet shared only with leads) + server-side approval check | The script checks *who* clicked approve and accepts only Julie's or Thor's account. 2-step verification required on those accounts |
| Publication trigger | Apps Script writes the approved record to GitHub using a limited access token | The token can only edit this one repository, expires, and is stored inside Google's script settings, never in GitHub |
| Search and filters | Search index built with the site (e.g., Pagefind or MiniSearch, decided in Milestone 4) | Runs in the visitor's browser; no search server, and search terms are not sent anywhere |
| Progressive Web App | Web app manifest + icons + a cautious offline cache of public pages | Lets people add NET Worth to their phone home screen |
| Analytics | GoatCounter | No cookies, no personal data |
| Automated checks | GitHub Actions | Builds the site and runs tests on every proposed change |
| Contact email | Email forwarding from the domain registrar (e.g. `contact@` forwards to an existing inbox) | Free with most registrars |

### Approval tied to the exact version

When Julie or Thor approves, the script stores a fingerprint (a "hash") of the record's exact content. At publication it recomputes the fingerprint. If anything changed after approval, publication stops and the record returns to review. This meets the brief's rule that material edits need renewed approval.

### Corrections, withdrawal and audit trail

- A correction edits the same row; the record returns to review, is re-approved, and republishes under the same study ID and URL with its version number increased.
- Withdrawal sets the status to `archived` (exact public behavior is open question Q18).
- Every status change, edit after submission, approval and publication is written to a protected "Audit log" tab (who, what, when, version). Published changes are also in GitHub history.

### Statuses

Using the brief's suggested set: `submitted`, `processing`, `ready_for_review`, `revision_required`, `approved`, `published`, `duplicate`, `processing_error`, `rejected`, `archived`.

## Recurring costs

| Item | Cost | Notes |
|---|---|---|
| GitHub (organization, private repo) | $0 | Free plan includes 2,000 automation minutes/month for private repos, far more than needed |
| GitHub Pages hosting | $0 if the repo is public; **about US$4 per member per month** (GitHub Team plan) to publish from a private repo | See below. Pages limits (1 GB site, ~100 GB traffic/month) are far above our needs |
| Domain name | **≈ US$10–20 per year** | The only unavoidable cost. Exact price depends on the name and ending (.org, .com). Confirmed before you buy |
| Google account, Forms, Sheets, Apps Script | $0 | Free personal account limits are ample. Google Workspace (paid) is not needed |
| PubMed and Crossref APIs | $0 | |
| GoatCounter | $0 | Free for non-commercial use; donation encouraged |
| Registrar email forwarding | $0 | |

**Expected total: $0 for now. Later: the domain, about US$10–20 per year, plus nothing for GitHub (public repo).** Nothing in this plan auto-upgrades to a paid tier. If we ever approach a free-tier limit, I will tell you before anything is charged.

## Private repository and GitHub Pages

GitHub only publishes a Pages site from a **private** repository on a paid plan. Building and testing on your computer needs no Pages site, so nothing is paid during Milestone 1. **Decision (Julie, 29 Nov 2026): Option A, the repository is public.** Options considered:

| Option | Cost | Trade-off |
|---|---|---|
| **A. Make the repo public at Milestone 2** (recommended) | $0 | Anyone can read the code and the *published* studies, which are public on the website anyway. Drafts, editor details and secrets are never in GitHub by design. Also unlocks free branch protection |
| B. Keep it private, upgrade the `torontonets` organization to GitHub Team | ≈ US$4 per member per month (US$48/yr for one, US$96/yr with Thor) | Code stays private. The website itself is public either way |
| C. Two repos: private code repo, public repo holding only the built site | $0 | Keeps code private for free, but adds a second repo and an automated copy step |

The website is public under every option; only the visibility of the code and history changes.

## What GitHub Pages cannot do, and how the plan covers it

| Requirement | Gap | How it is handled |
|---|---|---|
| Development and testing environment | No preview address per change; one live site per repo | Test on your computer, automatic build and test check on each pull request, test copy of the Form/Sheet. A separate public "staging" repo can be added later if needed (free) |
| Private review preview of a card | Pages sites are public | Review happens in Google (the Sheet, plus a private card preview rendered by Apps Script for Julie and Thor only) — never on Pages |
| Redirects for changed URLs, custom security headers | Not configurable on Pages | Permanent URLs are fixed before launch (Q7), so redirects should not be needed; basic security settings can be set inside the pages |
| Contact email on the domain | Pages hosts websites only | Registrar email forwarding |
| Branch protection | Not on free plan for private repos | Available free now that the repo is public; set up in Milestone 2 |

None of these blocks a Phase 1 requirement.

## Why a separate domain (optional, recommended)

Without one, the address is `torontonets.github.io/NETworth`. A domain such as `networth.org` (availability to be checked) costs about US$10–20 per year, paid to a registrar (e.g., Namecheap, Porkbun or Cloudflare Registrar), not to GitHub. What it buys:

- **Independence and a recognizable name.** The brief asks for a dedicated domain; the GitHub address names the organization, not NET Worth.
- **Permanent study links.** Every shared study URL (social media, WhatsApp, partners) points at your domain. If hosting ever moves away from GitHub, the links keep working. Links to `github.io` would break.
- **Credibility** for an international professional audience, and a `contact@` email address.

**Decision (Julie, 29 Nov 2026): build on the free `torontonets.github.io/NETworth` address for now; add a domain later.**

**Update (Julie, 30 Nov 2026): domains bought, switch parked.** `networthoncology.net` (with `.org` and `.com` to forward to it) was bought at Cloudflare. The first setup attempt did not complete, so the site stays on `torontonets.github.io/NETworth` for now. Steps for when it resumes: [09-custom-domain-guide.md](09-custom-domain-guide.md).

How we keep that switch easy:

- The site's base address is a single setting, so moving to a domain is a configuration change, not a rebuild of pages.
- When a custom domain is added, GitHub Pages redirects the old `github.io` address to it, so earlier links should keep working while the site stays on GitHub. We will test this at the switch.
- Recommendation: add the domain before studies are shared widely on social media or WhatsApp, so the links people save carry the NET Worth name from the start.

## Alternatives considered

| Option | Why not now |
|---|---|
| Full web application with a hosted database (e.g., Next.js + Supabase/Postgres) and an editor login | Gives a polished editorial dashboard, but adds a server, user accounts, security patching and likely $25+/month. The brief defers a dedicated dashboard to Phase 2. This remains the natural upgrade path |
| WordPress or another CMS | Monthly hosting, plugin updates and a public login page to secure; harder to keep the Google Form workflow |
| Cloudflare Pages (my first recommendation) | Free with a private repo and gives a preview address for every change, but adds a second service. Julie chose to keep everything on GitHub |
| Logic in GitHub Actions instead of Apps Script | Keeps all code in GitHub, but needs a Google service account key stored in GitHub secrets and adds a delay. Apps Script reacts instantly with no stored Google credentials. The Apps Script source will still be kept in this repo (`editorial/apps-script/`) so it is version-controlled |

## Secrets and accounts

- No password, token or API key is ever committed to GitHub. A `.gitignore` file blocks the usual secret files.
- Secrets live only in: Google Apps Script "Script properties" (GitHub token, NCBI key) and GitHub settings screens.
- 2-step verification on every account that can approve or publish (GitHub, Google, domain registrar).
- Accounts should be owned by NET Worth (or have at least two owners, e.g., Julie and Thor), so the project is not tied to one person.

## Backup and recovery (summary; full runbook in Milestone 8)

| What | Backup | Recovery |
|---|---|---|
| Published studies, site code, design assets | GitHub history + a clone on your computer | Revert any change in GitHub; the site rebuilds from the restored version automatically |
| Editorial queue and audit log | Google Sheets version history + weekly automatic export to a Drive folder | Restore a version or re-import the export |
| Apps Script code | Kept in the repo | Paste back into the script editor |
