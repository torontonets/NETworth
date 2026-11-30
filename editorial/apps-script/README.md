# Editorial Apps Script

`Code.gs` is the Google Apps Script that runs inside the editorial queue Google Sheet: it creates the submission form, receives submissions, looks up PubMed/Crossref metadata, and checks identifiers, word limits and duplicates.

- **Version control:** this file is the master copy. The copy pasted into each Sheet (TEST and LIVE) must match it.
- **Setup and testing:** see [`docs/07-editorial-intake-guide.md`](../../docs/07-editorial-intake-guide.md).
- **Tests:** the pure functions (section 2 of the file) are tested with `npm test` (`tests/editorial.test.ts`). The same tests check that the script's vocabularies (sites, domains, study types, Stripe Index, spelling list) match the website's.
- **Secrets:** none are needed for intake. Optional contact settings and, from Milestone 6, the GitHub publishing token live in the script's **Script properties**. They are never stored in this repository.
