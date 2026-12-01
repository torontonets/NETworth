# 07 · Editorial intake: setup and test guide (TEST copy)

Goal: editors submit a study through a Google Form. The study lands in the **TEST** queue Sheet with its bibliographic details filled in from PubMed and Crossref, and it is checked for duplicates and word limits. This guide uses the TEST copy only; real submissions start in Milestone 8.

Time: about 20 minutes. Cost: none. Nothing here is published to the website.

You need: your Google account (the one that owns the NET Worth folder) and a web browser.

---

## Part A · Put the script into the TEST Sheet (5 min)

1. Open the Sheet **NET Worth editorial queue – TEST** (Google Drive → NET Worth → TEST – for trying things out).
2. Menu **Extensions → Apps Script**. A new tab opens with a file called `Code.gs`. It may be empty or hold a few placeholder lines; either is fine.
3. At the top left, click **Untitled project** and rename it `NET Worth editorial – TEST`.
4. In another tab, open the script file: the link Claude gives you, or `editorial/apps-script/Code.gs` in the repository. Click the **Raw** button, then select everything (⌘ + A on Mac, Ctrl + A on Windows) and copy.
5. Back in Apps Script, click inside `Code.gs`, select anything already there, and paste. The file should now be several hundred lines long and start with `/**  NET Worth · editorial intake`.
6. Click the **Save** icon (or ⌘ + S / Ctrl + S).

## Part B · One setting (1 min)

1. In Apps Script, click the **gear icon** (Project Settings) on the left.
2. Scroll to **Script properties** → **Add script property**.
3. Property: `ENV`. Value: `TEST`. Click **Save script properties**.

Optional, any time later: `NCBI_EMAIL` and `CROSSREF_MAILTO`, set to a contact address. PubMed and Crossref ask automated tools to identify themselves; it is courtesy, not a requirement. Never put a password here.

## Part C · Run the setup (5 min, once)

1. Click the **< >** icon (Editor) on the left.
2. In the toolbar, the function dropdown (just right of **Debug**) must say **setUpNetWorth**. If it shows any other name, click it and choose **setUpNetWorth**. Running a different function does nothing visible.
3. Click **Run**.
4. Google asks for permission:
   - Click **Review permissions** and choose your account.
   - You will see **"Google hasn't verified this app"**. This is expected: the script is yours, not a published app. Click **Advanced** → **Go to NET Worth editorial – TEST (unsafe)**.
   - Review the list and click **Allow**. What it asks for:
     - your Sheets, to write the queue;
     - Forms, to create the form;
     - external requests, to reach PubMed and Crossref;
     - triggers, to react to new submissions;
     - your email address, to record who did what.
5. Wait for "Execution completed" in the **Execution log** at the bottom. If a line in red appears instead, copy it and send it to Claude.
6. Go back to the Sheet tab and **reload the page**. You should now see:
   - A **NET Worth** menu at the top.
   - Tabs: **Queue** (your header row, now with two extra columns at the end), **Editors**, **Audit log**, **Form responses (raw)**.
   - The form addresses: click **NET Worth → Show form links** (the Execution log in Apps Script also lists them).

## Part D · Two checks on the form (3 min)

1. The new form was created in the top level of your Google Drive (My Drive). Drag **NET Worth study submission – TEST** into **NET Worth → TEST – for trying things out**.
2. Open the form's **edit link**. Click **Settings** → **Responses** and check that **Collect email addresses** says **Verified**. If it says anything else, change it to **Verified**.
   - **Why:** "Verified" means Google confirms who is submitting, so only people on the Editors list can get a study into the queue. With any other setting, someone could type an editor's address.

## Part E · Editors list (2 min)

1. Open the **Editors** tab. Your email is already there with `active` = `yes`.
2. Add your name in the `name` column. This is recorded as the curator of each study you submit (it is not shown on the public site).
3. To let someone submit, add a row: their Google account email, name, `yes`. To stop them, change `yes` to `no` (keep the row, for the record).
4. Only you can edit this tab and the Audit log; they are protected.

## Part F · Test it (10 min)

Open the **link for editors** and submit each of these. After each one, look at the **Queue** tab: a new row appears within about 20 seconds.

| # | Submit | Expected status in Queue |
|---|---|---|
| 1 | DOI `10.1056/NEJMoa1316158` | `ready_for_review`, with title, authors, journal, year and citation filled in |
| 2 | PMID `26703889` | `ready_for_review` (RADIANT-4) |
| 3 | Link `https://pubmed.ncbi.nlm.nih.gov/19704057/` | `ready_for_review` (PROMID) |
| 4 | DOI `10.1056/NEJMoa1316158` again | `duplicate`, with `duplicate_of` naming the first row |
| 5 | `Caplin 2014 NEJM` | `revision_required`: "Not recognized as a DOI, a PubMed ID or a web link." |
| 6 | Try to type 31 words in **Question** | The form refuses it before submitting |
| 7 | From a second Google account that is **not** on the Editors list | `rejected`: "not on the Editors list" |

For each row, also check:
- **metadata_flags**: anything PubMed or Crossref could not supply is listed here, never guessed.
- **Audit log**: every status change, with time and who.

To fix a row and run it again, click the row, then **NET Worth → Re-check selected study**. If a link gave no DOI (some journal pages block automated reading), type the DOI or PMID into the `doi` or `pmid` column first; the re-check then fills in the rest. Cells you have edited are never overwritten.

## What the statuses mean

| Status | Meaning | Who acts |
|---|---|---|
| `submitted` | Just arrived | Script (a few seconds) |
| `processing` | Looking up details | Script |
| `ready_for_review` | All checks passed | Julie or Thor reviews |
| `revision_required` | Something to fix: identifier, word limit, unknown choice. See `notes` | Editor or Julie |
| `duplicate` | Same DOI or PMID as an existing row. Nothing is merged or deleted | Julie decides |
| `processing_error` | PubMed or Crossref did not respond. Retried automatically every hour, 3 times | Usually nobody |
| `rejected` | Not from an account on the Editors list | Nobody |
| `approved` | Approved; on its way to the website | Script and GitHub (a few minutes) |
| `published` | On the website | — |
| `archived` | Withdrawn: page kept with a notice | — |

Approval and publishing: see [guide 08](08-approval-and-publishing-guide.md).

## Updating the script later

When Claude changes `Code.gs`:
1. Paste the new version over the old one (Part A, steps 4 to 6).
2. Run **NET Worth → Set up** again. It is safe to repeat: it repairs tabs and triggers, keeps every row, and does not duplicate the form.

## Moving to LIVE (Milestone 8)

Repeat Parts A–E in the **LIVE** Sheet, with `ENV` = `LIVE` set **before** running setup. That creates a separate LIVE form, so test submissions never reach the real queue. Rename the LIVE form file in Drive to **NET Worth study submission – LIVE** so the two are easy to tell apart.
