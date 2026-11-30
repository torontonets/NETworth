# Editorial Apps Script

`Code.gs` is the Google Apps Script that runs inside the editorial queue Google Sheet: it creates the submission form, receives submissions, looks up PubMed/Crossref metadata, and checks identifiers, word limits and duplicates. From Milestone 6 it also handles approval, publication to GitHub, corrections and withdrawal.

- **Version control:** this file is the master copy. The copy pasted into each Sheet (TEST and LIVE) must match it.
- **Setup and testing:** see [`docs/07-editorial-intake-guide.md`](../../docs/07-editorial-intake-guide.md) (intake) and [`docs/08-approval-and-publishing-guide.md`](../../docs/08-approval-and-publishing-guide.md) (approval and publishing).
- **Tests:** the pure functions (section 2 of the file) are tested with `npm test` (`tests/editorial.test.ts`). The same tests check that the script's vocabularies (sites, domains, study types, Stripe Index, spelling list) match the website's.
- **Secrets:** one, `GITHUB_TOKEN` (fine-grained, this repository only, Contents and Pull requests read/write, expires yearly). It lives only in the TEST Sheet's **Script properties** until launch, never in this repository.
- **Publishing path:** approved record → branch `publish/<id>-v<version>` → pull request with auto-merge → the usual build check → `main` → GitHub Pages. The ruleset on `main` is unchanged: published studies pass the same check as any other change.
