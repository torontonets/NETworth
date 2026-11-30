# Milestone 7 · Pages, home-screen install, analytics, sharing

Status: built, awaiting Julie's review · 30 November 2026.

## Built

**Pages** (scope set by Julie, 30 Nov 2026: About, Editorial team and Disclaimer only; Methodology, Disclosures and Contact dropped):

- `/about/`: what NET Worth is and is not, how studies are chosen, reading a card, classification, the Stripe Index, review/corrections/withdrawals, **Add to home screen** steps for iPhone and Android (`/about/#install`), and privacy (analytics).
- `/editorial-team/`: editors-in-chief and editors, with bracketed placeholders for names, bios and a funding statement.
- `/disclaimer/`: not medical advice, editorial summaries, accuracy and corrections, external links.
- Text drafted from the project brief and the Editors' Guide (Q24: Claude drafts, Julie signs off). Header "About" and the footer now link to these pages; the old placeholder links are gone.

**Share menu:** Copy link, Email, WhatsApp, LinkedIn, X, Bluesky, Message. Facebook removed (not in the brief); WhatsApp and Bluesky added (I-2, Q22 default).

**Home-screen install:** `manifest.webmanifest`, favicon, Apple touch icon, and 192/512/maskable icons. The icon is the zebra head cropped unchanged from the approved master logo on white, nothing redrawn (Q25, needs Julie's approval). No offline caching: the site has no private content and always shows the current version.

**Analytics (GoatCounter, site code `torontonets`):**

- Page views, with the address's `?…` part removed so search words never leave the browser (Q21 default: count searches, not their words).
- Events: `search` (once per distinct search, no words), `filter/<dimension>/<id>` and `browse/<dimension>/<id>` (homepage browse links), `source` and `source-pubmed` clicks (labelled with the study ID), `share/<channel>`.
- Referrers, device type and country are GoatCounter's own, without cookies.
- The same GoatCounter site may also count other torontonets sites; NET Worth pages all start with `/NETworth/`.

## Open

| Item | Default | Needs |
|---|---|---|
| Q24 Page text | Drafted from the brief and Editors' Guide | Julie's edits; names, bios, funding statement on Editorial team |
| Q25 Home-screen icon | Zebra head cropped from the master | Julie's approval |
| Q22 Share channels | As above | Julie to confirm |
| Q21 Search analytics | Count only | Julie to confirm |
| Q26 License for summaries | Not stated on the site | Julie's decision before launch |

## How it was tested

`npm test` (25 pass) and `npm run build`. The new pages, share menu and mobile layout were checked in a local build with screenshots; the manifest is served. GoatCounter itself was blocked in the test browser; Julie's dashboard is the live check.
