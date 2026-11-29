# 0002 · Astro with TypeScript as the site framework

Date: 2026-11-29 · Status: Accepted · Decided by: Julie

**Context.** The site is content-heavy and read-only for the public. The brief asks for minimal dependencies and an eventual professional handover.

**Decision.** Astro (exact version pinned in `package.json`), with TypeScript for data schemas and validation. Plain HTML/CSS output with minimal JavaScript (Stripe Index explanations, filters, search).

**Consequences.** One main dependency. Fast, accessible pages. Next.js was considered (ADR 0006) and is heavier than needed for a static site.
