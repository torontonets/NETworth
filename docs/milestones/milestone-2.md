# Milestone 2 · Environments and accounts

Status: awaiting Julie's sign-off · 29 November 2026

## Delivered

- **Live branch protected.** GitHub ruleset "Protect main" (Settings → Rules): changes to `main` only through a pull request whose `build` check passes; no deletion or force-push. Required approvals: 0, so Julie can merge her own pull requests.
- **Google side created** in Julie's personal Google Drive, private folder `NET Worth/`:
  - `TEST – for trying things out/NET Worth editorial queue – TEST` (column headings only)
  - `LIVE – real submissions/NET Worth editorial queue – LIVE` (column headings only)
  - `Backups/` (empty; weekly exports added in Milestone 8)
- **Test vs live separation.** Website: pull request check (test) and `main` → GitHub Pages (live). Editorial workflow: TEST and LIVE sheets; the Form and scripts (Milestone 5) are built and tried against TEST first.

## Decisions

- Google account: Julie's personal account owns the Form, Sheets and scripts (Q2). At handover, files are transferred to the new owner.
- Second owner (Q4): not for now. Risk noted: GitHub organization and Google files depend on Julie's accounts alone; recovery codes for both must be stored safely.
- Custom domain: deferred (Q3).

## Settings and secrets

- No secrets created. Drive folder is not shared with anyone.

## Sign-off checks for Julie

- [ ] The `NET Worth` folder and its two queue sheets appear in your Google Drive
- [ ] GitHub → Settings → Rules shows "Protect main" as Active
