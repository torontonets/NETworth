// Acceptance tests for Milestone 4 search and filters (docs/03-implementation-plan.md).
// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { toRec } from '../src/lib/records.ts';
import { run, emptyState, normalize, fromParams, toParams, type State } from '../src/lib/search.ts';
import { CLINICAL_DOMAINS, PRIMARY_SITES, STUDY_TYPES } from '../src/data/taxonomy.ts';

const dir = new URL('../src/data/studies/', import.meta.url);
const recs = readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => toRec(JSON.parse(readFileSync(new URL(f, dir), 'utf8'))));
const ids = (s: Partial<State>) => run(recs, { ...emptyState(), ...s }).recs.map((r) => r.id);
const allowed = { site: PRIMARY_SITES.map((x) => x.id), domain: CLINICAL_DOMAINS.map((x) => x.id), type: STUDY_TYPES.map((x) => x.id), stripe: ['1', '2', '3', '4', '5'] };

test('a multi-site study appears once under each site and once in combined results', () => {
  const multi = recs.find((r) => r.site.includes('pancreas') && r.site.includes('small-bowel'))!;
  assert.ok(multi, 'sample data needs a study tagged Pancreas and Small bowel');
  assert.equal(ids({ site: ['pancreas'] }).filter((i) => i === multi.id).length, 1);
  assert.equal(ids({ site: ['small-bowel'] }).filter((i) => i === multi.id).length, 1);
  const both = ids({ site: ['pancreas', 'small-bowel'] });
  assert.equal(both.filter((i) => i === multi.id).length, 1);
  assert.equal(new Set(both).size, both.length, 'no duplicates in combined results');
});

test('OR within a dimension, AND across dimensions', () => {
  const either = ids({ site: ['pancreas', 'lung'] });
  for (const r of recs) assert.equal(either.includes(r.id), r.site.includes('pancreas') || r.site.includes('lung'));
  const andd = ids({ site: ['pancreas'], domain: ['epidemiology'] });
  for (const r of recs) assert.equal(andd.includes(r.id), r.site.includes('pancreas') && r.domain.includes('epidemiology'));
});

test('facet counts match the results they lead to', () => {
  const s = { ...emptyState(), domain: ['systemic-therapy'] };
  const { counts } = run(recs, s);
  for (const site of allowed.site) assert.equal(counts.site[site] ?? 0, ids({ ...s, site: [site] }).length, site);
  // Counts within the active dimension ignore that dimension's own selection.
  for (const d of allowed.domain) assert.equal(counts.domain[d] ?? 0, ids({ domain: [d] }).length, d);
});

test('year range and Stripe Index filters', () => {
  for (const id of ids({ from: 2016, to: 2020 })) {
    const y = recs.find((r) => r.id === id)!.year;
    assert.ok(y >= 2016 && y <= 2020);
  }
  assert.deepEqual(ids({ stripe: ['5'] }), []);
  assert.ok(ids({ stripe: ['1'] }).length > 0);
});

test('synonyms and abbreviations find the expected studies', () => {
  assert.ok(ids({ q: 'PRRT' }).includes('sample-netter-1'));
  assert.ok(ids({ q: 'SSA' }).includes('sample-clarinet'), 'SSA finds lanreotide');
  assert.ok(ids({ q: 'SSA' }).includes('sample-promid'), 'SSA finds octreotide');
  assert.ok(!ids({ q: 'octreotide' }).includes('sample-clarinet'), 'octreotide does not return lanreotide');
  assert.ok(ids({ q: 'CAPTEM' }).includes('sample-e2211'));
  assert.ok(ids({ q: 'pNET' }).includes('sample-e2211'));
  assert.ok(ids({ q: 'SI-NET' }).includes('sample-promid'));
  assert.ok(ids({ q: '177Lu-DOTATATE' }).includes('sample-netter-1'));
  assert.ok(ids({ q: 'tumour' }).length === ids({ q: 'tumor' }).length, 'British and American spelling match');
});

test('search covers title, authors, journal, tags and narrative; all words must match', () => {
  assert.deepEqual(ids({ q: 'Caplin' }), ['sample-clarinet']);
  assert.ok(ids({ q: 'JAMA Oncol' }).includes('sample-seer-trends'));
  assert.ok(ids({ q: 'everolimus lung' }).includes('sample-radiant-4'));
  assert.deepEqual(ids({ q: 'everolimus zzzz' }), []);
  assert.equal(ids({ q: 'net' }).length > 0, true);
  assert.equal(normalize('Ćwikła ¹⁷⁷Lu-Dotatate'), 'cwikla 177lu dotatate');
});

test('best match puts title hits first', () => {
  assert.equal(ids({ q: 'lanreotide', sort: 'relevance' })[0], 'sample-clarinet');
});

test('the web address round-trips and ignores unknown values', () => {
  const s = fromParams(new URLSearchParams('q=PRRT&site=pancreas,bogus&stripe=1,2&from=2010&sort=year'), allowed);
  assert.deepEqual(s.site, ['pancreas']);
  assert.deepEqual(s.stripe, ['1', '2']);
  assert.equal(s.from, 2010);
  assert.equal(toParams(s).toString(), 'q=PRRT&site=pancreas&stripe=1%2C2&from=2010&sort=year');
  assert.equal(fromParams(new URLSearchParams(''), allowed).sort, 'added');
});
