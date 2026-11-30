# Milestone 3 · Homepage, study card and Stripe Index

Status: **signed off by Julie, 30 November 2026.** Live at <https://torontonets.github.io/NETworth/> as a design preview (sample studies, preview banner, hidden from search engines).

## Built

- Design system from `design/handoff-v1/tokens.css`; white page background (Julie's decision)
- Homepage: header, hero with approved transparent logo, search field (search itself arrives in Milestone 4), browse cards (one open at a time), recently added, Zebra Stripe Index, footer
- Study card and permanent study pages (`/studies/<id>/`), variant A ("So what?" by typography only)
- Stripe Index component: 1–5 hand-drawn strokes from the handoff; button with explanation on hover, keyboard focus and tap; Escape closes
- Share menu (Email, X, LinkedIn, Message, Facebook) per design v1
- Data contract in code: controlled vocabularies with stable IDs (`src/data/taxonomy.ts`), validation of tags, Stripe level and word limits at build time (`src/lib/studies.ts`); an invalid record stops the build
- Four sample records (`src/data/studies/sample-*.json`), flagged `"sample": true` and labelled on screen. Bibliographic metadata verified against PubMed on 29 Nov 2026; narrative text is illustrative and not editorially reviewed

## Changes after review (29 Nov 2026)

- Q6 decided: card titles stay in Newsreader
- Stripe Index explanation: the line "More stripes mean greater specificity, not higher quality" is removed everywhere (Julie, 30 Nov 2026)
- Homepage: the line doodle beside the hero is replaced by Julie's illustration of clinicians around a laptop (`public/images/homepage-illustration-*`, WebP at 640 and 1100 px with a PNG fallback, descriptive alt text). The illustration contains a hand-drawn rendering of the logo; it is used as supplied, as an illustration, and is not a logo derivative

## Carried forward (defaults stay until Julie decides; asked one at a time when relevant)

- Q5 Stripe Index wording: design v1 wording used
- Q10a Card surface: white, matching the page
- Stripe Index position on the card: top-left above the title (design v1 handoff) vs top right (design brief)
- I-2 Share options: WhatsApp and Bluesky not yet in the menu
- I-3 Label "study design" (browse card, tags) vs "study type" (taxonomy)
- Browse links and "All studies" point back to the homepage until Milestone 4
