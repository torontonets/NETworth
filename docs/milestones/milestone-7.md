# Milestone 7 · Pages, home-screen install, analytics, sharing

Status: **signed off by Julie, 30 November 2026** (PRs #13 and #14).

## Built

**Pages** (scope set by Julie, 30 Nov 2026; Methodology, Disclosures, Contact and a separate Disclaimer page dropped):

- `/about/`: Julie's text verbatim (Why NET Worth, Who it is for, What you will find, the Zebra Stripe Index, Who we are, Keep in mind), then Disclaimer (`#disclaimer`), Acknowledgments (Dr. Bas Groot Koerkamp's HPB Trials), Add to home screen (`#install`) and Privacy. A line icon per section.
- `/team/`: co-leads Julie Hallet and Thor R. Halfdanarson with round headshots; curator placeholders (3 each) for Surgery, Medical Oncology, Pathology, Nuclear Medicine, Endocrinology and Translational Sciences. Title, specialty and centre show over the photo on hover, focus or tap. Ends with Conflicts of interest for everyone listed (placeholders until received). People and disclosures live in `src/data/team.ts`; photos in `public/team/`.
- Public wording: "Co-leads" and "Curators". The homepage has no top bar (big logo only); other pages keep it.

**Share menu:** Copy link, Email, WhatsApp, LinkedIn, X, Bluesky, Message. Facebook removed (not in the brief); WhatsApp and Bluesky added (I-2, Q22 default).

**Home-screen install:** `manifest.webmanifest`, favicon, Apple touch icon, and 192/512/maskable icons. The icon is the zebra head cropped unchanged from the approved master logo on white, nothing redrawn (Q25, needs Julie's approval). No offline caching: the site has no private content and always shows the current version.

**Analytics (GoatCounter, site code `torontonets`):**

- Page views, with the address's `?…` part removed so search words never leave the browser (Q21 default: count searches, not their words).
- Events: `search` (once per distinct search, no words), `filter/<dimension>/<id>` and `browse/<dimension>/<id>` (homepage browse links), `source` and `source-pubmed` clicks (labelled with the study ID), `share/<channel>`.
- Referrers, device type and country are GoatCounter's own, without cookies.
- The same GoatCounter site may also count other torontonets sites; until the custom domain (30 Nov 2026) NET Worth pages started with `/NETworth/`; from then on they are counted without that prefix (e.g. `/about/`).

## Open

| Item | Default | Needs |
|---|---|---|
| Q24 Page text | Drafted from the brief and Editors' Guide | Curator names, photos and disclosures; Thor's disclosures |
| Q25 Home-screen icon | Zebra head cropped from the master | **Approved by Julie, 30 Nov 2026** |
| Q22 Share channels | As above | Julie to confirm |
| Q21 Search analytics | Count only | Julie to confirm |
| Q26 License for summaries | Not stated on the site | Julie's decision before launch |

## How it was tested

`npm test` (25 pass) and `npm run build`. The new pages, share menu and mobile layout were checked in a local build with screenshots; the manifest is served. GoatCounter itself was blocked in the test browser; Julie's dashboard is the live check.
