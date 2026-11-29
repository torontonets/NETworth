# 0006 · Next.js, Vercel and Supabase not used in Phase 1

Date: 2026-11-29 · Status: Accepted · Decided by: Julie ("keep it leaner if it works")

**Context.** A stack of Next.js, Vercel and Supabase was proposed. Full comparison in [`../05-architecture-review.md`](../05-architecture-review.md).

**Decision.** Not adopted for Phase 1. Every Phase 1 requirement is met by ADRs 0001–0005 at lower cost and with fewer accounts and secrets.

**Consequences.** Saves an estimated US$300–550/year once paid tiers would be needed, and removes a public-facing database and a second login system. Revisit if Phase 2 needs a web editorial dashboard, editor accounts on the site, real-time publishing or much larger scale.
