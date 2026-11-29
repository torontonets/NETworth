# 0003 · Published studies stored as JSON files in the repository

Date: 2026-11-29 · Status: Accepted · Decided by: Julie

**Context.** Hundreds to a few thousand curated records; need for permanent URLs, versioning, audit trail, backup and recovery at minimal cost.

**Decision.** Each approved study is one file, `data/studies/<study_id>.json`, validated against a schema with controlled vocabularies. Only approved records are ever written. Git history records every publication and correction.

**Consequences.** No database service to run or pay for; backup and restore come from Git. Not suited to live, multi-user editing on the website (not needed in Phase 1). Converts directly to database rows if a database is adopted later.
