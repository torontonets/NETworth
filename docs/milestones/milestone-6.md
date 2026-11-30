# Milestone 6 · Review, approval and publication

Status: **signed off by Julie, 30 November 2026** (PR #12 merged).

## Built

**In the editorial script** (`editorial/apps-script/Code.gs`, section 7):

- **Approvers:** a new `approver` column in the Editors tab. Only active editors with `approver` = `yes` (Julie; Thor once Q20 is answered) can approve or withdraw. The owner is made an approver by setup.
- **Approve and publish** (menu): checks the record is complete (bibliographic details, at least one tag per dimension, Stripe Index, word limits, a curator name), asks for confirmation, records `approved_by`, `approved_at` and a SHA-256 fingerprint of the exact content, then publishes.
- **Publication:** the record goes to GitHub as `src/data/studies/<id>.json` on a branch `publish/<id>-v<version>`, in a pull request with auto-merge. It reaches the website only after the same build check as every other change. Repeating the action reuses the same branch and pull request; a study always lives in one file, so it can never appear twice.
- **Status sync:** every 5 minutes (or **Check publication status**), merged pull requests mark the study `published` (or `archived` for a withdrawal), with the version and date. A pull request closed without merging returns the study to `ready_for_review`.
- **Version lock (Q17):** an edit to any content column of an approved or published study sends it back to `ready_for_review`; the website keeps the approved version. If an edit happens while GitHub is publishing, the approved version still goes online and the row is flagged for re-approval (fingerprint compared after merge).
- **Corrections:** republish under the same study ID and web address with version + 1 and an `updated_on` date.
- **Withdrawal (Q18):** asks for a reason, republishes the record with `withdrawn: { date, reason }`.
- **No shortcuts:** typing `approved`, `published` or `archived` into the status column is reverted.
- **Audit log:** approvals, publication requests, publications, withdrawals, cancellations, failures and blocked edits. Approvers are allowed to write the Audit log; nobody else.
- Approval columns carry a warning if typed in.

**On the website:**

- The data contract moved to `src/lib/validate.ts` (shared with the tests) and now also checks authors, journal, year, curator name (never an email), dates, version, `updated_on` and `withdrawn`. The file name must match `study_id`.
- Study page: "Version n, updated …" beside Curated by for corrected studies; a withdrawal notice (date, reason, one line of explanation) with the summary and share menu hidden.
- Withdrawn studies keep their page but are left out of the homepage, Studies list, search and counts.

## Decisions and defaults

| Item | Default | Status |
|---|---|---|
| Q17 What needs renewed approval | Any change to a content column, however small | Default, Julie to confirm |
| Q18 Withdrawn study URL | Page stays live with a dated notice and reason; summary hidden; removed from lists | Default, Julie to confirm |
| Q20 Thor's Google account | Added to Editors with `approver` = `yes` when known | Open |
| Publication path | Pull request with auto-merge, so the `main` ruleset (build check) still applies to every publication | Claude |
| TEST publications | Published as `test-<id>` with `sample: true` ("Illustrative entry" label); removed at launch with the sample studies | Claude |
| Token | Fine-grained, this repository only, Contents + Pull requests read/write, 1-year expiry, stored only in the TEST Sheet's Script properties | Claude |
| Merge method | Squash: one commit per publication in the history | Claude |

## Known limits

- GitHub could not be called from the build environment, so the GitHub calls were not run here. They follow GitHub's documented REST and GraphQL APIs; Julie's TEST run (guide 08 Part D) is the end-to-end check.
- Google may not reveal who made a manual edit in a consumer account; such edits are logged as "someone with edit access". Approvals always record the approver, because the approver runs the menu themselves.
- Publishing from the LIVE Sheet waits for Milestone 8 and Q7 (final web address format).
- The token expires after a year; renewal goes into the Milestone 8 maintenance runbook.

## How it was tested

`npm test`: 25 tests pass, including approver rules, record building, the website's data contract applied to records made by the script, the fingerprint (content changes count; version and dates do not), versioning, withdrawal and branch naming. A withdrawn and a corrected record were rendered in a local build and checked visually, then removed.

## Sign-off (30 Nov 2026)

Julie created the publishing token, enabled auto-merge, squash merging and branch deletion on the repository, and ran setup with the new script. She ran it in the **LIVE** Sheet rather than TEST and chose to keep the token there for now. With `ENV` unset, LIVE publishes as `test-<id>` with the Illustrative label until Milestone 8. The Part D test run was skipped, so **the first real approval is the first end-to-end run of the GitHub publishing path**. Milestone 6 signed off; Milestone 7 started.
