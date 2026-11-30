# Milestone 5 · Editorial intake (TEST copy)

Status: **signed off by Julie, 30 November 2026** (PR #11 merged).

## Built

`editorial/apps-script/Code.gs`, one Google Apps Script file bound to the queue Sheet.

**Setup** (`setUpNetWorth`, safe to repeat):
- Renames the first tab to **Queue** and adds two columns: `submitter_notes` and `attempts`.
- Creates three more tabs:
  - **Editors**: the allow-list. Owner-only.
  - **Audit log**: owner-only, written by the script.
  - **Form responses (raw)**: an untouched copy of every answer.
- Creates the Google Form, with:
  - verified email collection;
  - checkboxes generated from the same vocabularies as the website;
  - Stripe Index choices with their definitions;
  - word limits enforced in the form itself.
- Installs a form-submit trigger and an hourly retry trigger.
- Adds a **NET Worth** menu.

**Processing a submission:**
1. **Editor check:** the submitting account must be active on the Editors list, otherwise `rejected`.
2. **Identifier clean-up:** accepts a DOI, `doi:`, doi.org links, publisher links that contain a DOI, a PMID, `PMID:` or a PubMed link. Anything else is `revision_required`.
3. **Metadata:**
   - Looked up in PubMed (E-utilities; a DOI is converted to a PMID first) and Crossref.
   - PubMed is preferred. Page ranges are written in full (224-33 → 224–233).
   - Missing fields stay empty and are listed in `metadata_flags`. Nothing is invented.
4. **Temporary outage** (network, rate limit, server error): 3 tries within the request, then `processing_error`. The script retries hourly, up to 3 attempts, then asks for a manual re-check.
5. **Word limits** 30/30/50/30, total 140, re-checked by the script. A breach gives `revision_required`.
6. **Duplicates:**
   - Same DOI or PMID as another row gives `duplicate`.
   - A similar title (after unifying British/American spelling) is only flagged.
   - Nothing is ever merged or deleted.
7. **Re-checks:** **NET Worth → Re-check selected study** re-runs a row and never overwrites cells someone has filled in.
8. **Audit log:** every status change is recorded with time, account and reason.

**Tests:** `tests/editorial.test.ts` covers:
- identifiers;
- page ranges;
- PubMed and Crossref parsing (fixtures in `tests/fixtures/`, following the published response formats);
- merging without invention;
- duplicates, word limits, form answers to taxonomy IDs, and status rules;
- study IDs;
- the form's word-limit pattern;
- that the script's vocabularies match the website's.

## Decisions and defaults

| Item | Default |
|---|---|
| Study IDs | `nw-0001`, `nw-0002` … assigned at submission and never reused. Final public URL format is still open question Q7 |
| Restricting the form | Consumer Google accounts cannot limit a form to named people. Verified sign-in plus the Editors allow-list gives the same result: anyone else's submission is recorded and `rejected` |
| Q16 Editor Google accounts | **Decided (Julie, 30 Nov 2026):** every editor submits with a Google account; editors without one will create a free one |
| Q19 Editor-to-domain responsibility | Optional `domains` column in the Editors tab; informal, not used by the script |
| Taxonomy in the Sheet | Stored as the website's IDs (e.g., `pancreas, small-bowel`) so publication in Milestone 6 can validate them |

## Known limits

- PubMed and Crossref could not be reached from the build environment, so the network calls were not exercised there. The parsers were tested against response samples in the documented formats. **Julie's TEST run (guide Part F) is the end-to-end check.**
- For a web link with no DOI in it, the script reads the article page's standard `citation_doi` tag. Some journals block automated reading; then the row is flagged for the DOI or details to be added by hand.
- The form is created in the top level of My Drive; the guide asks Julie to move it into the TEST folder. Moving it automatically would need the script to have full Drive access, which is not worth the extra permission.

## Fixes after Julie's first run (30 Nov 2026)

- Setup ended with a pop-up that waited for a click and timed out when run from the editor. It now writes to the log and shows a non-blocking message.
- `setUpNetWorth` moved to the top of the file so it is the function selected by default.
- **Bug:** an editor with an empty `name` cell was treated as not on the list, so the first real submissions were `rejected`. The check now uses only email and `active`, with a test for this case.
- Links without a DOI: the DOI is now read from the journal page when possible (BJS Open test case).

## How it was tested

`npm test`: 20 tests pass (12 for the script, 8 for search). The script also passes a JavaScript syntax check. The live end-to-end test is Part F of `docs/07-editorial-intake-guide.md`.

## Sign-off (30 Nov 2026)

Julie set up both Sheets and confirmed submissions work end to end in the LIVE Sheet: a PubMed ID (41842405) came back `ready_for_review` with DOI, title, all authors, journal, year and volume filled in, and a BJS Open link was flagged for a hand-entered DOI. She chose not to run the full Part F table; the cases it covers (duplicate, invalid identifier, word limit, non-editor account) are covered by the automated tests. Milestone 5 signed off; Milestone 6 started.

Housekeeping carried to Milestone 8: the LIVE Sheet still runs with `ENV` unset (so its form is titled "TEST") and holds two test rows.
