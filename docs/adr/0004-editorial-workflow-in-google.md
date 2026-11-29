# 0004 · Editorial intake, review and approval in Google

Date: 2026-11-29 · Status: Accepted · Decided by: Julie (workflow specified in the project brief)

**Context.** The brief specifies Google Form → Google Sheets queue → automatic metadata → approval by Julie or Thor → publication, with no submission public without explicit approval.

**Decision.** Google Form (sign-in required, editor allow-list), Google Sheet queue with protected approval columns and an append-only audit log, Google Apps Script for PubMed/Crossref retrieval, duplicate checks, validation, version-locked approval and publication to GitHub. Owned by a dedicated NET Worth Google account (to confirm, Q2). Script source mirrored in `editorial/apps-script/`.

**Consequences.** Drafts never leave Google. One secret (a narrowly scoped GitHub token) held in Apps Script properties. Subject to Google free-account quotas, which exceed expected volume.
