# 01 · Requirements review

Status: draft for Julie's review · 29 November 2026

This document records what the source documents say, where they disagree, and what is still undecided. Nothing here changes a requirement. Every item marked **Q** needs a decision from Julie (and Thor where relevant) before the milestone that depends on it.

## Sources reviewed

| Source | Location in repo | Notes |
|---|---|---|
| Project brief (Julie's message, 29 Nov 2026) | Summarized below | Vision, working rules, infrastructure, taxonomy, workflow, public site, analytics, dissemination |
| Claude Code brief, "Final" | Private project files* | Earlier version |
| Claude Code brief, "Final logo update" | Private project files* | Same text as "Final" plus the authoritative logo section. Treated as the governing version (see Q1) |
| Claude Design brief, "Final logo update" | Private project files* | Art direction, card, screens, tokens |
| Design handoff v1 | `design/handoff-v1/` | Approved tokens, logo files, Stripe glyphs, homepage/card/Stripe specs, HTML prototypes (visual reference only) |
| Editors' Guide | Private project files* | Editorial selection, classification, Stripe Index calibration, word limits |
| GitHub repository `torontonets/NETworth` | — | Private, created 29 Nov 2026, **empty** (no commits, no `main` branch). Nothing to preserve or migrate |

\* By decision of 29 Nov 2026, the Editors' Guide and the Claude Code/Design briefs are kept privately in the NET Worth project files and are not stored in this public repository. Their requirements are summarized in these docs.

The approved master logo is byte-identical in both zip packages (`networth-logo-master.jpeg`, 1536 × 576). It shows the zebra, the NETWorth wordmark, the blue and gold strokes and the subtitle, and no awareness ribbon.

## What is consistent across all documents

- The three taxonomies (9 clinical domains, 5 primary tumour sites, 6 study types), multi-select in every dimension, one record per study.
- One Stripe Index level per study, 1 to 5, meaning specificity and not quality.
- Word limits 30 / 30 / 50 / 30 (caveats optional), 140 total.
- Editors write all narrative content; no built-in AI summarizer in Phase 1.
- Google Form → Google Sheets queue → PubMed/Crossref metadata → Julie or Thor approves → public. Nothing is public without explicit approval. Either lead can approve alone.
- GoatCounter for analytics. Patient lay summaries deferred to Phase 2.
- Exact approved logo; Newsreader + Inter; the eight brand colors.

## Inconsistencies found

These are places where two sources say different things. I have not picked a winner.

| # | Topic | What differs | Where |
|---|---|---|---|
| I-1 | **Stripe Index wording** | Four slightly different wordings exist. Level 1: "Foundational evidence relevant to most NET clinicians" (brief) vs "Foundational evidence for most NET clinicians" (Code brief, Editors' Guide) vs "Foundational **knowledge** for most NET clinicians" (design handoff). Level 3: "evidence relevant to specific clinical contexts" (brief, design) vs "evidence for particular **sites or** clinical contexts" (Code brief, Editors' Guide). Level 5: "rare or specialized questions" (brief) vs "rare questions" (Guide) vs "rare **clinical** questions" (design). The design handoff says "use this wording everywhere". | Brief §6; Code brief; Guide §5; `design/handoff-v1/README.md` §3 |
| I-2 | **Share options** | The design's Share menu has Email, X, LinkedIn, SMS and Facebook. The brief names a WhatsApp channel, X, LinkedIn and **Bluesky**. WhatsApp and Bluesky are missing from the share menu; Facebook is not named in the brief. | Brief §11; design README §2 |
| I-3 | **"Study type" vs "study design"** | Taxonomy is called "Study types" in the brief, Code brief and Guide. The homepage browse card and tag label say "By study design" / "Study design". | Design README §1, §2 |
| I-4 | **Rounded corners** | Brief: avoid excessive rounded corners and pill tags. Tokens: browse cards 10px radius, tags 6px. These are moderate, not pills, and were in the approved v1 design, so this may be fine. Flagging only so it is a conscious choice. | `tokens.css` |
| I-5 | **Spelling** | Your standing preference is American English. The taxonomy uses "tumour" (British), and the Guide uses "centre". The design handoff keeps "tumour site" as a deliberate exception. | Design README; Guide §1 |
| I-6 | **Which Code brief governs** | The file called "Final" is the *older* text; the zip's "Updated" adds the logo section and is otherwise identical. | Private project files |
| I-7 | **Name styling** | The logo wordmark reads "NETWorth"; all text uses "NET Worth". | Logo vs briefs |
| I-8 | **Repository description** | GitHub description reads "Repository of literature in neuroendocrine oncology," (trailing comma). The brief explicitly says NET Worth is *not* a literature database. | GitHub settings |

Notes that are not conflicts but worth knowing:

- The 140-word total can never be exceeded if each section respects its own limit (30 + 30 + 50 + 30 = 140). The total check is therefore automatic.
- The approving editor is captured in the record but, per the design, not shown on the public card. Since 1 Dec 2026 the curator's name is not shown either (Julie), though it is still recorded.
- The transparent logo PNG (1431 × 534) is a cropped derivative of the master (1536 × 576). The design handoff lists it as approved; worth one visual check side by side.

## Open questions

Grouped by the milestone that needs the answer. I will ask these one at a time as each milestone comes up; you do not need to answer them all now.

### Needed before Milestone 2 (hosting and accounts)

- **Q1.** Confirm the "Updated" (logo) version of the Code brief is the governing one (I-6).
- **Q2.** Which Google account should own the Form, Sheet and scripts? Options: your personal account, an institutional account, or a new dedicated NET Worth Google account (my recommendation, for independence and handover).
- **Q3.** Domain name. *Deferred (29 Nov 2026): start on the github.io address; choose a domain before wide public sharing.* I will check availability and price before you buy anything.
- **Q4.** Who besides you should have owner access to the GitHub organization and hosting account (e.g., Thor), so the project does not depend on one person?

### Needed before Milestone 3 (study card and public pages)

- **Q5.** Canonical Stripe Index wording for each level (I-1).
- **Q6.** Card title typeface: Newsreader (current design) or Inter bold (your sketch). Open item in the design handoff.
- **Q7.** Permanent URL format for a study, e.g. `networth.org/studies/NW-0001` or `…/studies/NW-0001-everolimus-radiant-4`. Once published, this cannot change.
- **Q8.** Citation style for the "full citation" (e.g., Vancouver/NLM or AMA) and how many authors to show on the card before "et al."
- **Q9.** "Study type" or "Study design" as the public label (I-3); "tumour" or "tumor" (I-5).
- **Q10a.** Page background is now pure white (Julie, 29 Nov). Should study cards and other surfaces also be white, or keep Warm White (#FAF9F6) from design v1?
- **Q10.** Dark mode at launch, or light only until dark tokens are approved? (Design brief asks for dark variants; handoff lists them as open.)

### Needed before Milestone 4 (browse, search, filters)

- **Q11.** *Decided (30 Nov 2026): OR within a dimension, AND across dimensions.* Example: Pancreas OR Small bowel, AND Systemic therapy.
- **Q12.** Does "unknown primary" belong under Other? (Open in every document.)
- **Q13.** Sort options on results (e.g., date added, publication year, Stripe Index).
- **Q14.** A starter list of NET synonyms and abbreviations for search (e.g., PRRT, SSA, pNET, SI-NET, 177Lu-DOTATATE, CgA). Editors may be best placed to supply this.
- **Q15.** Does "date added" mean the date the study was published on NET Worth?

### Needed before Milestones 5–6 (editorial workflow)

- **Q16.** *Decided (30 Nov 2026): editors submit with a Google account; those without one will create a free one.*
- **Q17.** What counts as a change that needs renewed approval? My suggestion: any change after approval, however small, goes back to Julie or Thor. Simple and safe. *Built as the default in Milestone 6; Julie to confirm.*
- **Q18.** When a study is withdrawn, should its permanent URL stay live with a "withdrawn" notice (common in journals), or disappear? *Built as "stays live with a notice" in Milestone 6; Julie to confirm.*
- **Q19.** Should the editor-to-domain responsibility be stored in the system (e.g., shown on the Editorial team page), or is it informal?
- **Q20.** Thor's Google account email (for approval rights), when ready.

### Needed before Milestone 7 (pages, analytics, sharing)

- **Q21.** Search analytics: count searches only, or also record the words searched? The brief asks to avoid identifying search content. My suggestion: count searches and filter use, not query text.
- **Q22.** Share menu contents (I-2), and WhatsApp channel timing.
- **Q23.** Contact method: a public email address (simplest) or a form.
- **Q24.** Content for About, Editorial team, Methodology, Disclosures and Disclaimer pages: who drafts, who signs off.
- **Q25.** Compact logo lockup and standalone zebra icon for the favicon and phone home screen. These must be derived from the master and approved by you.
- **Q26.** License for the editorial summaries (e.g., all rights reserved vs Creative Commons BY-NC). Matters for partners re-using cards.
