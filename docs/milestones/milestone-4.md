# Milestone 4 · Browse, search and filters

Status: built on sample data, awaiting Julie's review · 30 November 2026.

## Built

- **Studies page** (`/studies/`) lists every study. On that page you can:
  - search by keyword;
  - filter by tumour site, clinical domain, study design, Stripe Index and publication year;
  - sort by newest added, publication year, Stripe Index (1 to 5) or, when searching, best match.
- **Filter logic:** OR within a category and AND across categories. For example, (Pancreas OR Small bowel) AND Systemic therapy. A study tagged with several sites appears once.
- **Counts** next to every option show how many studies you would get by adding it to the current search and filters.
- **The web address keeps every choice**, so a filtered view can be bookmarked, shared or reopened. The browser Back button steps through earlier choices. Example: `/studies/?site=pancreas,small-bowel&domain=systemic-therapy`.
- **Search** covers the title, authors, journal, year, DOI/PMID, tags and the editorial text. Every word must match. Matching ignores capitals, accents and punctuation, and treats British and American spellings as equal ("tumour" = "tumor").
- **Synonyms and abbreviations:** a starter list is in `src/data/synonyms.ts`, covering PRRT, SSA, pNET, SI-NET, CAPTEM, SIRT, TACE, CgA, MEN1, RCT, PFS and others.
  - Some entries are one-way. For example, "SSA" finds octreotide and lanreotide studies, but "octreotide" does not return lanreotide studies.
  - **Editors should review and extend this list (Q14).**
- **Privacy:** search runs entirely in the visitor's browser. Nothing typed is sent anywhere.
- **Empty state:** "No studies match" with a one-click reset. Without JavaScript, the full list still shows, newest first.
- **Phone:** filters fold behind a "Filters (n)" button. A "Show n studies" button closes them.
- **Homepage changes:**
  - The search box opens the Studies page with the results.
  - Each browse option links to its filtered list and shows a study count.
  - "All studies" and the header's "Browse" link both go to the Studies page.
- **Four more sample studies:** CLARINET, RADIANT-4, PROMID and SEER incidence trends (Dasari 2017). Their metadata was verified against PubMed on 30 Nov 2026. Their narrative text is illustrative.
- **Automated tests** (`tests/search.test.ts`, run on every pull request before the build) check:
  - a multi-site study appears once under each site and once in combined results;
  - OR/AND logic;
  - counts;
  - year and Stripe filters;
  - synonyms;
  - the web address.

## Defaults used until Julie decides

| Question | Default |
|---|---|
| Q11 Filter logic | **Decided (Julie, 30 Nov 2026):** OR within a category, AND across categories |
| Q12 Unknown primary | Tagged under "Other" (as in CLARINET and RADIANT-4) |
| Q13 Sort options | Newest added (default), publication year, Stripe Index 1→5, best match when searching |
| Q14 Synonyms | Starter list above, pending editor review |
| Q15 "Date added" | Date the study was published on NET Worth (`published_at`) |

## Known limits

- With a few thousand studies, the page still loads all of them at once. This is fine at the expected scale. If the repository grows far beyond that, a search index (e.g., Pagefind) can replace it without changing the web addresses.
- There is no spelling-mistake tolerance (fuzzy matching). A word that is a prefix of another word does match: "everol" finds everolimus.

## How it was tested

- `npm test`: 8 tests pass.
- Build passes.
- Checked in a browser at desktop (1440 px) and phone (390 px) widths:
  - combining filters;
  - Back button;
  - homepage search hand-off;
  - keyboard selection of filters;
  - empty state;
  - no horizontal scrolling on the phone;
  - no console errors.
