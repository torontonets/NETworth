# 08 · Approval and publishing: setup and test guide (TEST copy)

Goal: Julie (or Thor) approves a study in the **TEST** queue Sheet with one menu click. The script sends exactly the approved version to GitHub, GitHub checks it, and the study appears on the website about 5 minutes later. Corrections keep the same web address with a higher version number; a withdrawn study keeps its page with a notice.

Time: about 25 minutes. Cost: none.

You need: your GitHub account (owner of `torontonets`), your Google account, and the TEST Sheet set up in guide 07.

> **TEST only.** Do **not** put the GitHub token in the LIVE Sheet. Publishing from LIVE starts in Milestone 8, once the final web address format (Q7) is decided. TEST studies are published as `test-nw-0001` and labelled "Illustrative entry", like the sample studies, and are all removed at launch.

---

## How it works

```
Queue row (ready_for_review)
   │  NET Worth → Approve and publish selected study   (approvers only)
   │  records who approved and a fingerprint of the exact content
   ▼
GitHub pull request "Publish test-nw-0001 (version 1)"   ← opened by the script
   │  the site's build check runs (same check as every change)
   │  merges itself when the check passes
   ▼
Website rebuilds (about 2–3 minutes)  →  status in the Sheet becomes published
```

- **Any edit after approval** (Q17, default: any change at all) sends the row back to `ready_for_review`. The website keeps showing the approved version until someone approves again.
- **Typing a status** of `approved`, `published` or `archived` by hand is undone; only the menu does that.
- **Corrections** republish the same study at the same web address, with version 2, 3 … and "updated" date shown.
- **Withdrawal** (Q18, default: keep the page) republishes the study with a dated notice and the reason, hides the summary, and removes it from lists and search. Status becomes `archived`.
- **Safe to repeat:** a study always lives in one file named after its ID, so publishing twice never creates two records.

## Part A · Allow GitHub to merge approved studies automatically (2 min, once)

1. On github.com, open **torontonets/NETworth → Settings** (top right of the repository; you must be signed in).
2. Stay on **General** and scroll to **Pull Requests**.
3. Tick **Allow squash merging** (it is usually already ticked).
4. Tick **Allow auto-merge**.
5. Tick **Automatically delete head branches** (tidies up after each publication).
6. Changes save on their own.

## Part B · Create the publishing token (5 min)

A token is a long password that lets the script do one narrow job: propose changes to this one repository. It expires after a year.

1. On github.com, click your **profile picture** (top right) → **Settings**.
2. Left menu, at the bottom: **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
3. Fill in:
   - **Token name:** `NET Worth publishing – TEST Sheet`
   - **Resource owner:** `torontonets`
   - **Expiration:** Custom → a date one year from today. Write it in your calendar: publishing stops on that day until the token is renewed.
   - **Repository access:** **Only select repositories** → `torontonets/NETworth`.
   - **Permissions → Repository permissions:**
     - **Contents:** Read and write
     - **Pull requests:** Read and write
     - (Metadata: Read-only is added automatically.)
     - Leave everything else at "No access".
4. Click **Generate token**. If GitHub says the request needs approval: open **github.com/organizations/torontonets/settings** → **Personal access tokens** → **Pending requests**, and approve it.
5. Copy the token (it starts with `github_pat_`). GitHub shows it **once**. Do not email it, save it in a file, or send it to Claude.

## Part C · Put the token and new script in the TEST Sheet (5 min)

1. Open **NET Worth editorial queue – TEST** → **Extensions → Apps Script**.
2. Paste the new `Code.gs` over the old one, as in guide 07 Part A steps 4–6.
3. **Project Settings** (gear icon) → **Script properties** → **Add script property**:
   - Property `GITHUB_TOKEN`, value: paste the token. **Save script properties**.
4. Back in the editor, choose **setUpNetWorth** and click **Run**. Google may ask for permission again; allow it as before.
5. Reload the Sheet tab. The **NET Worth** menu now also has **Approve and publish selected study**, **Withdraw selected study** and **Check publication status**.
6. Open the **Editors** tab: there is a new **approver** column, with `yes` on your row.

## Part D · Test it (15 min)

Use the TEST row **nw-0001** (CLARINET).

1. **Get it ready.** It is still `rejected` from the earlier Editors bug. Click the row → **NET Worth → Re-check selected study**. It becomes `ready_for_review`.
   - Its text says "testing this". To see a realistic page, type a short real Question, Findings and So what? into those cells first (it will be shown publicly on the preview site, labelled "Illustrative").
2. **Approve and publish.** Click the row → **NET Worth → Approve and publish selected study** → **Yes**.

   **Several at once:** select several rows (drag down the row numbers, or hold ⌘/Ctrl and click) → **NET Worth → Approve and publish all selected studies**. One confirmation lists the studies to publish and any skipped, with the reason (not ready_for_review, already on GitHub, or a missing field). Up to 20 per run.

   - Expected: status `approved`, `github_pr` holds a link. Open it: a pull request on GitHub with one file, `src/data/studies/test-nw-0001.json`, and "Auto-merge enabled".
   - After 2–3 minutes the pull request merges itself. Within 10 minutes the status becomes `published` (or click **Check publication status**).
   - Open `https://torontonets.github.io/NETworth/studies/test-nw-0001/`: the study is there.
3. **Edit after approval.** Change one word in **so_what**. Expected: status goes back to `ready_for_review` at once; the website still shows the old text.
4. **Correction.** Approve and publish again. Expected: same web address, now showing "Version 2, updated …" at the bottom of the card.
5. **No shortcuts.** Type `approved` into the status cell of any row. Expected: it changes back, with a message.
6. **Withdraw.** Click the row → **NET Worth → Withdraw selected study**, reason "Test withdrawal". Expected: status `archived` within 10 minutes; the page shows "Withdrawn …" with the reason and no summary; the study is gone from the Studies list.
7. **Audit log:** every step above has a line with time and account.

Later, when Thor has a Google account on file (Q20): share the TEST Sheet with him as Editor, add his row to **Editors** with `active` = `yes` and `approver` = `yes`, run **Set up** again (so he can write the Audit log), and ask him to approve one study.

## When something goes wrong

| What you see | What it means | What to do |
|---|---|---|
| "Only approvers can do this" | Your row in Editors does not have `approver` = `yes` | Fix the Editors tab |
| "cannot be published yet" with a list | Missing journal, year, tags, Stripe Index, a name in Curated by, or over a word limit | Fix the cells listed, then try again |
| "GitHub refused (401)" | Token wrong or expired | Make a new token (Part B) and replace `GITHUB_TOKEN` |
| "GitHub refused (403)" | Token lacks a permission, or is awaiting approval | Check Part B step 3–4 |
| Note says "Automatic merge is not on" | Part A not done | Merge the pull request on GitHub yourself, or do Part A |
| Pull request shows a red ✗ | The record broke a site rule; nothing was published | Open "Details" on the check and send Claude the red line |
| Status `ready_for_review`, note "pull request was closed" | Someone closed it on GitHub | Approve and publish again when ready |

## Privacy

Published records and pull requests never contain email addresses. The pull request names the approver by the name in the Editors tab, and the change on GitHub is made under your GitHub account, because the token is yours.

## Email when a new study arrives

The script can email you when a curator's submission has been processed and is waiting for review. That covers studies `ready_for_review`, those needing revision, and possible duplicates. Re-checks you run yourself do not send email.

1. In the Sheet that receives real submissions: **Extensions → Apps Script** → paste the latest `Code.gs` (https://raw.githubusercontent.com/torontonets/NETworth/main/editorial/apps-script/Code.gs) and save.
2. **Project Settings** (gear icon) → **Script properties** → **Add script property**. Property `NOTIFY_EMAILS`. Value: the address(es), separated by commas. Click **Save script properties**.
3. Back in the editor, run **setUpNetWorth**. Google asks for permission again, because the script now sends email ("Send email as you"). Choose your account → **Advanced** → **Go to … (unsafe)** → **Allow**.
4. Reload the Sheet → **NET Worth → Send a test notification email**. Check that it arrives (and look in junk mail the first time).

The email comes from your Google account, named "NET Worth". The addresses stay in Script properties and never go into the public repository.

## Who approves which study (domain routing, from 9 Dec 2026)

Each approver owns some clinical domains. A new study goes to the approver who owns its **first** clinical domain, counted in the order the form lists them (a curator who ticks Surgery and Systemic therapy gets Surgery as the first, whatever order they clicked). The queue shows that person in the **assigned_to** column, and the new-study email goes to them only. If nobody owns the domain, the email goes to `NOTIFY_EMAILS` as before. Routing does not lock anything: either approver can still approve any study.

Agreed split (Julie and Thor, 9 Dec 2026), by domain number as listed in the form:

| # | Clinical domain | Approver |
|---|---|---|
| 1 | Epidemiology & natural history | Julie |
| 2 | Biology, pathology & molecular profiling | Thor |
| 3 | Surgery & perioperative care | Julie |
| 4 | Systemic therapy | Thor |
| 5 | Radionuclide therapy & theranostics | Thor |
| 6 | Liver-directed & locoregional therapies | Julie |
| 7 | Survivorship | Thor |
| 8 | Endocrine syndrome and management | Julie |
| 9 | Healthcare delivery | Julie |

To set it up (or change it), in the **Editors** tab type the domain numbers in the `domains (optional)` column of each approver's row, separated by commas (Julie `1, 3, 6, 8, 9`; Thor `2, 4, 5, 7`). Thor's row also needs `active` = `yes` and `approver` = `yes`, and Thor needs Editor access to the Sheet to use the menu. Then paste the latest `Code.gs` and run **setUpNetWorth** once: it adds the `assigned_to` column and fills it for studies not yet published. If a study's domains are changed later in the Sheet, run **Re-check selected study** to update `assigned_to`.
