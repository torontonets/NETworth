# NET Worth

*Evidence worth knowing in neuroendocrine oncology.*

NET Worth is an independent, international, expert-curated evidence repository for healthcare professionals in neuroendocrine oncology. Each study card gives a short question, findings and a "So what?" interpretation written by an invited editor and approved by a project lead (Julie Hallet or Thor).

Project status: **Milestones 1–7 signed off (30 Nov 2026). Milestone 8 (launch) not started.** The live site is a design preview with clearly labelled sample studies and is hidden from search engines.

Live site: https://torontonets.github.io/NETworth/ (published automatically from `main` by `.github/workflows/deploy.yml`).

## Run it on your computer (developers, optional)

Needs Node.js 22.23 or later (LTS). In a terminal, in this folder:

```
npm install
npm run dev
```

Then open http://localhost:4321/NETworth/ . Run the automated tests with `npm test`.

## Start here

| Document | Purpose |
|---|---|
| [docs/01-requirements-review.md](docs/01-requirements-review.md) | What the specifications say, inconsistencies, open questions |
| [docs/02-architecture.md](docs/02-architecture.md) | Recommended technical design, costs, security, backups |
| [docs/03-implementation-plan.md](docs/03-implementation-plan.md) | Staged milestones and acceptance tests |
| [docs/04-milestone-1-guide.md](docs/04-milestone-1-guide.md) | Step-by-step setup of the repository and local environment |
| [docs/05-architecture-review.md](docs/05-architecture-review.md) | Why the lean stack, not Next.js + Vercel + Supabase |
| [docs/06-accounts-and-services.md](docs/06-accounts-and-services.md) | The only accounts needed, and where secrets live |
| [docs/07-editorial-intake-guide.md](docs/07-editorial-intake-guide.md) | Setting up and testing the editor submission form and queue |
| [docs/08-approval-and-publishing-guide.md](docs/08-approval-and-publishing-guide.md) | Approving, publishing, correcting and withdrawing studies; the GitHub token |
| [docs/10-whatsapp-channel-guide.md](docs/10-whatsapp-channel-guide.md) | Announcing new studies on the WhatsApp Channel; RSS feed; reader notification roadmap |
| [editorial/apps-script/](editorial/apps-script/) | The Google Apps Script behind the editorial queue |
| [docs/adr/](docs/adr/) | Architecture decision records |
| [docs/decisions.md](docs/decisions.md) | Log of decisions made and by whom |
| [design/handoff-v1/](design/handoff-v1/) | Approved design v1: tokens, logo, Stripe Index glyphs, prototypes |

## Ground rules

- This repository is **public**. Never put drafts, editor personal details or secrets here.
- `main` is the live branch. All changes go through a pull request and are approved by a project lead.
- **Never commit passwords, API keys or tokens.** Secrets live only in the settings screens of the services that use them.
- The approved master logo (`design/handoff-v1/assets/networth-logo-master.jpeg`) must never be edited, redrawn or recolored. Derivatives need Julie's approval.
- Do not change the taxonomy, Stripe Index definitions or word limits without a recorded decision in `docs/decisions.md`.
