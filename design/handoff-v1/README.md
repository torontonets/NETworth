# NET Worth — Design handoff v1

Version 1 · 29 November 2026 · Homepage, study card and Stripe Index

Design canvas (source of truth for visuals): https://claude.ai/artifact/7ks2SFAL7CmQhKAh99LMyX

This package records the approved v1 design for implementation in Claude Code. Build from these tokens and specifications; do not redesign. The `.dc.html` files in `reference/` are design prototypes for visual reference only, not production code. All study content in them is illustrative.

## Contents

- `tokens.css`, `tokens.json`: colours, type, spacing, radius, rules, focus
- `assets/networth-logo-master.jpeg`: approved master logo, unchanged
- `assets/networth-logo-master-transparent.png`: transparent derivative of the master (white removed, artwork unaltered)
- `assets/stripe-index/stripe-level-1.svg` … `stripe-level-5.svg`: Stripe Index glyphs
- `reference/`: design prototypes for each board

## Global rules

- Warm White (`#FAF9F6`) page and card surface. Carbon Black text and rules.
- Newsreader for display, section headings, card titles and the *So what?* heading. Inter for body, labels, metadata and UI.
- Thin rules separate sections: 1px Carbon for sections, 1px `#D9D6CE` between items.
- No shadows or gradients, and no tinted callout boxes or vertical accent bars.
- Colour fills appear only on the browse cards and taxonomy tags.
- Links and actions use Cerulean ink `#33677A` (5.9:1). The brand Cerulean `#40798C` is used as a fill only.
- Focus: 2px `#33677A` outline, 3px offset. Touch targets are at least 44px.
- Spelling: American English, except the label "tumour site", which follows the approved brief.

## 1 · Homepage

1. **Header.** Master logo at 72px height, linked to home. Nav: Browse · Stripe Index · About. 1px Carbon rule below.
2. **Hero.** The master logo replaces the text headline. It is placed inside the `h1`, with the alt text "NET Worth — Evidence worth knowing in neuroendocrine oncology."
   - Purpose statement: "A repository of the key studies to know in neuroendocrine oncology, curated to support the care of patients with neuroendocrine neoplasms."
   - Search: an underlined field (2px Carbon bottom border) with a "Search →" text button.
   - A continuous ink-line illustration with a bronze dot sits on the right, and is decorative only (`aria-hidden`).
3. **Browse.** Three cards that each open a dropdown:
   - By tumour site · Disease-specific evidence · Celadon `#B9D8C2`, Carbon text · lists 5 sites
   - By clinical domain · Clinical questions and management · Mauve `#A288A6`, Carbon text · lists 9 domains
   - By study design · Research methodology · Cerulean `#40798C`, white text · lists 6 types

   Each card is a `button` with `aria-expanded` and `aria-controls`, and only one card is open at a time. Each option links to its filtered results.
4. **Recently added.** A plain list, newest first by date added. Each row shows the date added, the title (Newsreader 23px), citation and tags. The Stripe Index is not shown here.
5. **Zebra Stripe Index.**
   - Intro text: "Every stripe tells a different story." and "From the evidence everyone should know to the nuances that make neuroendocrine oncology so heterogeneous."
   - Five rows, each with the stripes on the left and the name and definition on the right.
6. **Footer.** Editorial independence line and disclaimer. Links: About, Methodology, Disclosures, Contact, Add to home screen.

## 2 · Study card

Order, top to bottom:

1. **Stripe Index** (md size, with label).
2. **Title.** Newsreader 500, 26–32px.
3. **Metadata.** Authors · *Journal* · Year, in Inter 15px.
4. **Tags.** Text tags with 6px radius and Carbon text, one tag per value:
   - Tumour site: `#C9E2D0`
   - Clinical domain: `#E8DEEA`
   - Study design: `#DCE9EE`

   Each tag carries a visually hidden prefix (e.g. "Tumour site:") for screen readers.
5. **Source line.** "Original publication ↗" (DOI link) · volume and pages · DOI · PMID link.
6. **Divider.** 1px Carbon rule.
7. **Question and Findings.** Side by side on desktop, stacked on mobile. Labels in Inter 12px caps; body in Inter 16px. Findings use tabular numerals.
8. ***So what?*** The heading is Newsreader italic 26px. The body is Inter 16px, the same size as the rest of the card. Max width 640px.
9. **Caveats.** Rendered only when present.
10. **Footer.**
    - "Curated by [Editor name]". There is no approver line.
    - Share button.

**Word limits** (enforced in the editor form): Question 30, Findings 30, So what? 50, Caveats 30. Total 140.

**Share requirement.** The Share button opens a menu with Email, X, LinkedIn, Message (SMS) and Facebook. Each option pre-fills the study title and the card's permanent URL. The prototype uses these share links:

- `mailto:?subject=…&body=…`
- `https://x.com/intent/post?text=…&url=…`
- `https://www.linkedin.com/sharing/share-offsite/?url=…`
- `sms:?&body=…`
- `https://www.facebook.com/sharer/sharer.php?u=…`

On mobile, the native share sheet (`navigator.share`) may be offered first if it is available.

**So what? treatment.** Variant A (typography only) is the default for v1. Variant B (hand-drawn bronze underline) stays on the canvas as an option and is not adopted.

## 3 · Stripe Index

- **Glyph.** Show 1–5 hand-drawn monochrome Carbon strokes, only the strokes for the level. Never show empty slots, and never colour the glyph by level.
- **Definitions** (use this wording everywhere):
  1. Must know: Foundational knowledge for most NET clinicians.
  2. Should know: Broadly applicable evidence informing common decisions.
  3. Good to know: Evidence relevant to specific clinical contexts.
  4. Specialized knowledge: Uncommon or complex clinical scenarios.
  5. Deep dive: Highly specific or rare clinical questions.
- **Sizes.**
  - sm (20px): lists and results
  - md (30px): study card
  - lg (60px): explanations only
- **Interaction.**
  - The glyph is a `button` with the accessible name "Stripe Index N of 5: Name. Definition."
  - Hover or focus opens an explanation panel: Carbon background, Warm White text, 2px radius, no shadow.
  - The panel ends with: "More stripes mean greater specificity, not higher quality."
  - On touch devices, tap to open and tap again to close.
- **Editorial.** One level per study. Editors assign the level; final reviewers validate it.

## Open items (not resolved in v1)

- Card title typeface: Newsreader (current) or Inter bold (Julie's sketch).
- Compact logo lockup without the subtitle, and a standalone zebra icon for the favicon and PWA. Both need to be derived from the master and approved.
- Dark-mode tokens.
- Whether "unknown primary" belongs under Other.
- Dissemination timing for the WhatsApp channel.
- Editor names, and real dates added, once entries exist.
