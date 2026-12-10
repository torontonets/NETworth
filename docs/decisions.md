# Decision log

Each entry: date, decision, who decided, source. Pending items are listed in `01-requirements-review.md`.

| Date | Decision | Decided by | Source |
|---|---|---|---|
| 2026-11-29 | No standalone imaging, diagnostic or biomarker domain; Survivorship includes surveillance, QoL and long-term outcomes | Julie | Project brief; Code brief "Confirmed decisions" |
| 2026-11-29 | Use "Endocrine syndrome and management" as the domain name | Julie | Code brief |
| 2026-11-29 | Non-randomized interventional studies classified under Observational study (repository convention) | Julie | Project brief |
| 2026-11-29 | Word limits 30 / 30 / 50 / 30 (caveats optional), 140 total | Julie | Project brief |
| 2026-11-29 | Either Julie or Thor may approve publication independently | Julie | Project brief |
| 2026-11-29 | GoatCounter for analytics | Julie | Project brief |
| 2026-11-29 | Patient lay summaries deferred to Phase 2 | Julie | Code brief |
| 2026-11-29 | Approved master logo (no awareness ribbon) is the sole logo reference | Julie | Code brief "Final logo update" |
| 2026-11-29 | Design v1: So what? Variant A (typography only); "Curated by" line with no approver line | Julie | `design/handoff-v1/README.md` |
| 2026-11-29 | Repository starts private (superseded same day: made public) | Julie | Project brief |
| 2026-11-29 | Host the public site on GitHub Pages (keep everything on GitHub) rather than Cloudflare Pages | Julie | Project thread |
| 2026-11-29 | Start on `torontonets.github.io/NETworth`; add a custom domain later | Julie | Project thread |
| 2026-11-29 | Make the repository public (no GitHub Team cost; drafts and secrets never stored in it) | Julie | Project thread |
| 2026-11-29 | Keep the Editors' Guide and Claude Code/Design briefs out of the public repo (private project files only); design handoff package (tokens, logo, glyphs, prototypes) stays in the repo | Julie | Project thread |
| 2026-11-29 | Work online only (github.com in the browser); no local install for Julie. Site published to GitHub Pages by GitHub Actions on every merge to `main` | Julie | Project thread |
| 2026-11-29 | Lean architecture adopted: Astro + TypeScript, GitHub Pages, studies as JSON in GitHub, Google Forms/Sheets/Apps Script, GoatCounter. Next.js, Vercel and Supabase not used in Phase 1 | Julie | `05-architecture-review.md`, ADRs 0001–0007 |
| 2026-11-29 | Page background pure white (#FFFFFF) instead of Warm White (#FAF9F6) from design v1 | Julie | Project thread |
| 2026-11-29 | Site uses the approved transparent logo derivative (`networth-logo-master-transparent.png`). It suits white and light backgrounds; a version for dark backgrounds needs a designer-made, approved derivative (Q25) | Julie | Project thread |
| 2026-11-29 | Milestone 1 signed off (see `milestones/milestone-1.md`). Milestone 2 starts only on Julie's go-ahead | Julie | Project thread |
| 2026-11-29 | Julie's personal Google account owns the editorial Form, Sheets and scripts (Q2); transfer at handover | Julie | Project thread |
| 2026-11-29 | No second owner (Thor) on GitHub or Google for now (Q4) | Julie | Project thread |
| 2026-11-29 | `main` protected by ruleset: pull request + passing `build` check, 0 approvals | Julie | Milestone 2 |
| 2026-11-29 | Card titles stay in Newsreader (Q6) | Julie | Milestone 3 |
| 2026-11-29 | Homepage hero uses Julie's clinicians illustration in place of the line doodle | Julie | Milestone 3 |
| 2026-11-30 | Remove "More stripes mean greater specificity, not higher quality" from the Stripe Index explanation | Julie | Milestone 3 |
| 2026-11-30 | Batch small changes: one open pull request per round of feedback, merged once | Julie | Project thread |
| 2026-11-30 | Milestone 3 signed off (see `milestones/milestone-3.md`). Milestone 4 starts only on Julie's go-ahead | Julie | Project thread |
| 2026-11-30 | Milestone 4 started. Provisional defaults pending Julie's review: OR within / AND across filter categories (Q11); unknown primary under Other (Q12); sorts newest added, year, Stripe Index, best match (Q13); "date added" = date published on NET Worth (Q15) | Claude (defaults) | `milestones/milestone-4.md` |
| 2026-11-30 | Search runs in the visitor's browser with no extra library; synonym list kept as an editable file (`src/data/synonyms.ts`) for editors to review (Q14) | Claude | `milestones/milestone-4.md` |
| 2026-11-30 | Filters combine OR within a category, AND across categories (Q11) | Julie | Milestone 4 |
| 2026-11-30 | Milestone 4 signed off; Milestone 5 (editorial intake, TEST copy) started | Julie | Project thread |
| 2026-11-30 | Editorial intake: one Apps Script file bound to the queue Sheet creates the form, tabs and triggers; master copy in `editorial/apps-script/Code.gs` | Claude | Milestone 5 |
| 2026-11-30 | Form collects verified email; submissions from accounts not on the Editors tab are recorded and rejected (consumer Google accounts cannot restrict a form to named people) | Claude | Milestone 5 |
| 2026-11-30 | Provisional study ID format `nw-0001` (lowercase; final URL format is Q7) | Claude (default) | Milestone 5 |
| 2026-11-30 | Every editor submits with a Google account; editors without one create a free one (Q16) | Julie | Milestone 5 |
| 2026-11-30 | Milestone 5 signed off on Julie's working LIVE submissions (full Part F table not run; its cases are covered by automated tests); Milestone 6 (review, approval and publication) started | Julie | Project thread |
| 2026-11-30 | Approved studies reach GitHub as a pull request with auto-merge, so every publication passes the same build check as any other change | Claude | Milestone 6 |
| 2026-11-30 | Provisional: any content change after approval needs a new approval (Q17) | Claude (default) | Milestone 6 |
| 2026-11-30 | Provisional: a withdrawn study keeps its web address with a dated notice and reason; the summary is hidden and it leaves lists and search (Q18) | Claude (default) | Milestone 6 |
| 2026-11-30 | TEST publications use `test-<id>` and the Illustrative label; the GitHub token goes only in the TEST Sheet until Milestone 8 | Claude | Milestone 6 |
| 2026-11-30 | Milestone 6 signed off without the guide 08 test run; GitHub token kept in the LIVE Sheet for now (publishes as `test-<id>` until Milestone 8). Milestone 7 started | Julie | Project thread |
| 2026-11-30 | Pages limited to About (with home-screen steps), Editorial team and Disclaimer; Methodology, Disclosures and Contact dropped | Julie | Milestone 7 |
| 2026-11-30 | GoatCounter site code `torontonets`; page addresses counted without their query part, searches counted without words (Q21 default) | Julie (code), Claude (default) | Milestone 7 |
| 2026-11-30 | Share menu: Copy link, Email, WhatsApp, LinkedIn, X, Bluesky, Message; Facebook removed (Q22 default) | Claude (default) | Milestone 7 |
| 2026-11-30 | Proposed home-screen icon: zebra head cropped unchanged from the master logo, on white (Q25, awaiting approval) | Claude (proposal) | Milestone 7 |
| 2026-11-30 | Homepage has no top bar (big logo only); other pages keep the top bar. Homepage reaches other pages through search, Browse, the Stripe Index section and the footer links | Julie | Milestone 7 |
| 2026-11-30 | Editorial team page: Julie and Thor as editors-in-chief with photos; placeholder editors (3 each) for Surgery, Medical Oncology, Pathology, Nuclear Medicine, Endocrinology, Translational Sciences; details on hover, focus or tap | Julie | Milestone 7 |
| 2026-11-30 | Public wording: Julie and Thor are "Co-leads"; everyone else is a "Curator" | Julie | Milestone 7 |
| 2026-11-30 | About page text: Julie's wording, verbatim, with line icons per section; home-screen steps and privacy kept below | Julie | Milestone 7 |
| 2026-11-30 | Editorial team page ends with a Conflicts of interest section; disclosures shown as given, placeholders until received (never "None" by default) | Julie | Milestone 7 |
| 2026-11-30 | Team page renamed "Team" (/team/); Disclaimer folded into About (/about/#disclaimer), standalone page removed | Julie | Milestone 7 |
| 2026-11-30 | Email notification to approvers when a processed submission is waiting (ready_for_review, revision_required, duplicate); addresses in Script property NOTIFY_EMAILS, never in the repository | Julie | Milestone 7 |
| 2026-11-30 | Home-screen icon approved (zebra head cropped from the master). Team details: institutions, then city and country once; "MSc"; Mayo "Centre" kept. Homepage shows page links top right (no small logo); Team added to the main navigation | Julie | Milestone 7 |
| 2026-11-30 | Round "Add to home screen" button fixed bottom right on every page; opens a dialog with iPhone and Android steps; hidden once installed | Julie | Milestone 7 |
| 2026-11-30 | Milestone 7 signed off ("it all seems to work well and looks really good") | Julie | Milestone 7 |
| 2026-11-30 | Custom domain networthoncology.net (plus .org, .com) bought at Cloudflare; switch parked after the first setup attempt did not complete; site stays on torontonets.github.io/NETworth | Julie | Project thread |
| 2026-11-30 | Homepage "Recently added": coloured tags (same as study cards) on their own line under the citation | Julie | Project thread |
| 2026-11-30 | Browse: note "A study appears under every site…" removed; browse cards made shorter (about 170px to 120px) | Julie | Project thread |
| 2026-11-30 | Illustrative samples removed from the site (kept as test fixtures in tests/fixtures/studies/); first real study test-nw-0001 renamed nw-0001; preview banner shows only while sample/TEST studies exist; LIVE Sheet to set ENV=LIVE | Julie | Project thread |
| 2026-11-30 | Taxonomy: tumour site "Metastases" added; study design "Review" added and "Meta-analysis / review" relabelled "Meta-analysis / systematic review" (ID unchanged). Existing form options now sync at every setup run | Julie | Project thread |
| 2026-11-30 | Word limits raised: Question 50, Findings 50 (So what? 50, Caveats 30 unchanged), total 180. Existing form updates its limits and help text at the next setup run | Julie | Project thread |
| 2026-11-30 | Team: "Either may approve independently." removed; Thor's headshot cropped tighter to match Julie's | Julie | Project thread |
| 2026-12-01 | Study cards lead with a short "Topic" headline (≤12 words, new required form question, optional in records); paper title shown beneath it. Tags smaller. Team intro text replaced | Julie | Project thread |
| 2026-12-01 | Bulk approval: NET Worth → Approve and publish all selected studies (one confirmation, same checks per study, up to 20 per run) | Julie | Project chat |
| 2026-12-01 | Stripe Index shown as the five approved zebra medallion SVGs (unchanged files in public/stripe/) instead of tally marks, via one StripeIndex component. Studies list: medallion top right (35 px), coloured tags restored; study card: medallion beside the publication details; legend 52 px. Round medallions are an approved exception to the no-rounded-shapes rule | Julie | Project thread |
| 2026-12-01 | Reader notifications: WhatsApp Channel announcements for new studies (version 1 only). No official Channel API, unofficial automation rejected: the script emails a ready-to-post poll + post, pasted by Julie or Thor. Post: "New on NET Worth", topic, journal and year, link (no Stripe Index). Poll: "guess the result" from the study data, kept in a private `whatsapp_poll` Sheet column (not published, not part of approval); Claude drafts it with the card. Link previews (Open Graph) show title and source, not the So what?. RSS feed at /rss.xml; email digest via a mailing service later (around M8) | Julie | Project thread |
| 2026-12-01 | WhatsApp Channel created (Julie). "Follow on WhatsApp" text link in the footer and a "Follow new studies" section on About (Channel + RSS feed) | Julie | Project thread |
| 2026-12-01 | "Curated by" line removed from public study cards (display only). The `curated_by` field is still recorded, required and published in the study data, so it can be shown again later; "Version n, updated …" still shows for corrected studies | Julie | Project thread |
| 2026-12-09 | Team page: curator section "Nuclear Medicine" renamed "Theranostics" | Julie | Project thread |
| 2026-12-09 | Approval routing by first clinical domain: Julie 1, 3, 6, 8, 9; Thor 2, 4, 5, 7 (Editors tab domains column). New-study email goes to the owner; queue column assigned_to. Either approver can still approve | Julie | Project thread |
