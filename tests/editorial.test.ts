// Tests for the pure logic in the editorial Apps Script (editorial/apps-script/Code.gs).
// The script is loaded into a sandbox; only functions that use no Google services are called.
// Fixtures in tests/fixtures/ follow the published PubMed esummary and Crossref formats.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { CLINICAL_DOMAINS, PRIMARY_SITES, STUDY_TYPES } from '../src/data/taxonomy.ts';
import { STRIPE_LEVELS } from '../src/data/stripe.ts';

const ctx: any = {};
vm.createContext(ctx);
vm.runInContext(readFileSync(new URL('../editorial/apps-script/Code.gs', import.meta.url), 'utf8'), ctx);
const fx = (f: string) => JSON.parse(readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8'));
const plain = (x: unknown) => JSON.parse(JSON.stringify(x));

test('script vocabularies match the website', () => {
  assert.deepEqual(plain(ctx.NW.SITES), PRIMARY_SITES.map((x) => ({ ...x })));
  assert.deepEqual(plain(ctx.NW.DOMAINS), CLINICAL_DOMAINS.map((x) => ({ ...x })));
  assert.deepEqual(plain(ctx.NW.TYPES), STUDY_TYPES.map((x) => ({ ...x })));
  assert.deepEqual(plain(ctx.NW.STRIPE), STRIPE_LEVELS.map((x) => ({ ...x })));
});

test('identifiers: DOI, PMID and links are cleaned up', () => {
  const n = (s: string) => plain(ctx.normalizeIdentifier(s));
  assert.equal(n('10.1056/NEJMoa1316158').doi, '10.1056/NEJMoa1316158');
  assert.equal(n('doi: 10.1056/NEJMoa1316158.').doi, '10.1056/NEJMoa1316158');
  assert.equal(n('https://doi.org/10.1016/S0140-6736(15)00817-X').doi, '10.1016/S0140-6736(15)00817-X');
  assert.equal(n('(doi:10.1200/JCO.2009.22.8510)').doi, '10.1200/JCO.2009.22.8510');
  assert.equal(n('https://www.nejm.org/doi/full/10.1056/NEJMoa1316158').doi, '10.1056/NEJMoa1316158');
  assert.equal(n('https://www.nejm.org/doi/full/10.1056/NEJMoa1316158').url, 'https://www.nejm.org/doi/full/10.1056/NEJMoa1316158');
  assert.equal(n('https://ascopubs.org/doi/10.1200%2FJCO.22.01013?role=tab').doi, '10.1200/JCO.22.01013');
  assert.equal(n('25014687').pmid, '25014687');
  assert.equal(n('PMID: 25014687').pmid, '25014687');
  assert.equal(n('https://pubmed.ncbi.nlm.nih.gov/25014687/').pmid, '25014687');
  assert.equal(n('https://example.org/article/123').url, 'https://example.org/article/123');
  assert.match(n('Caplin 2014 NEJM').error, /Not recognized/);
  assert.match(n('').error, /No identifier/);
});

test('page ranges are written in full', () => {
  assert.equal(ctx.expandPages('224-33'), '224–233');
  assert.equal(ctx.expandPages('1359-69'), '1359–1369');
  assert.equal(ctx.expandPages('968-977'), '968–977');
  assert.equal(ctx.expandPages('e123-30'), 'e123–e130');
  assert.equal(ctx.expandPages('e2210'), 'e2210');
});

test('PubMed and Crossref metadata are parsed and merged without inventing anything', () => {
  const pm = ctx.parsePubmedSummary(fx('pubmed-esummary-25014687.json'), '25014687');
  assert.deepEqual(plain(pm), {
    pmid: '25014687', doi: '10.1056/NEJMoa1316158',
    title: 'Lanreotide in metastatic enteropancreatic neuroendocrine tumors',
    authors: ['Caplin ME', 'Pavel M', 'Ćwikła JB'], journal: 'N Engl J Med', year: '2014', citation: '371(3):224–233',
  });
  const cr = ctx.parseCrossref(fx('crossref-10.1056-NEJMoa1316158.json'));
  assert.deepEqual(plain(cr.authors), ['Caplin ME', 'Pavel M']);
  assert.equal(cr.citation, '371(3):224–233');
  const merged = plain(ctx.mergeMetadata(pm, cr, {}));
  assert.equal(merged.title, pm.title, 'PubMed preferred');
  assert.deepEqual(merged.flags, []);
  const crOnly = plain(ctx.mergeMetadata(null, { ...cr, citation: '' }, { doi: cr.doi }));
  assert.equal(crOnly.citation, '', 'missing field stays empty');
  assert.ok(crOnly.flags.some((f: string) => /Not found in PubMed/.test(f)));
  assert.ok(crOnly.flags.some((f: string) => /Missing citation/.test(f)));
  assert.match(plain(ctx.mergeMetadata(null, null, { pmid: '1' })).flags[0], /Not found in PubMed or Crossref/);
  assert.equal(ctx.parsePubmedSummary({ result: { '9': { uid: '9', error: 'cannot get document summary' } } }, '9'), null);
});

test('duplicates: same DOI or PMID is exact, similar title is possible, rejected rows ignored', () => {
  const rows = [
    { study_id: 'nw-0001', status: 'published', doi: '10.1056/NEJMOA1316158', pmid: '', title: 'x' },
    { study_id: 'nw-0002', status: 'ready_for_review', doi: '', pmid: '26703889', title: 'y' },
    { study_id: 'nw-0003', status: 'ready_for_review', doi: '', pmid: '', title: 'Lanreotide in metastatic enteropancreatic neuroendocrine tumours' },
    { study_id: 'nw-0004', status: 'rejected', doi: '10.1056/NEJMoa1316158', pmid: '', title: '' },
  ];
  const d = plain(ctx.findDuplicates({ study_id: 'nw-0009', doi: '10.1056/nejmoa1316158', pmid: '26703889', title: 'Lanreotide in metastatic enteropancreatic neuroendocrine tumors.' }, rows));
  assert.deepEqual(d.exact, ['nw-0001', 'nw-0002']);
  assert.deepEqual(d.possible, ['nw-0003']);
  assert.ok(ctx.titleSimilarity('Everolimus for lung NETs', 'Lanreotide in pancreatic NETs') < 0.85);
});

test('word limits match the website rules', () => {
  const w = (n: number) => Array(n).fill('word').join(' ');
  assert.deepEqual(plain(ctx.checkNarrative({ question: w(30), findings: w(30), so_what: w(50), caveats: w(30) })), []);
  assert.deepEqual(plain(ctx.checkNarrative({ question: w(31), findings: w(30), so_what: w(50), caveats: '' })), ['Question has 31 words (limit 30).']);
  assert.deepEqual(plain(ctx.checkNarrative({ question: '', findings: w(1), so_what: w(1), caveats: '' })), ['Question is empty.']);
});

test('form answers map to taxonomy IDs and a status', () => {
  const Q = ctx.NW.Q;
  const sub = plain(ctx.parseSubmission({
    [Q.identifier]: ' 10.1056/NEJMoa1316158 ',
    [Q.sites]: ['Pancreas', 'Small bowel'],
    [Q.domains]: ['Biology, pathology & molecular profiling'],
    [Q.types]: ['Randomized controlled trial'],
    [Q.stripe]: ctx.stripeChoices()[1],
    [Q.question]: 'Q', [Q.findings]: 'F', [Q.so_what]: 'S',
  }, 'Editor@Example.org'));
  assert.equal(sub.submitted_by, 'editor@example.org');
  assert.equal(sub.primary_tumour_sites, 'pancreas, small-bowel');
  assert.equal(sub.clinical_domains, 'biology-pathology');
  assert.equal(sub.stripe_index, 2);
  assert.deepEqual(sub.problems, []);
  assert.equal(ctx.decideStatus({ authorized: false }).status, 'rejected');
  assert.equal(ctx.decideStatus({ authorized: true, identifierError: 'x' }).status, 'revision_required');
  assert.equal(ctx.decideStatus({ authorized: true, exactDuplicates: ['nw-0001'] }).status, 'duplicate');
  assert.equal(ctx.decideStatus({ authorized: true, narrative: ['Question is empty.'] }).status, 'revision_required');
  assert.equal(ctx.decideStatus({ authorized: true, notFound: true }).status, 'revision_required');
  assert.equal(ctx.decideStatus({ authorized: true, possibleDuplicates: ['nw-0003'] }).status, 'ready_for_review');
  assert.equal(ctx.decideStatus({ authorized: true }).status, 'ready_for_review');
});

test('study IDs count up and never reuse a number', () => {
  assert.equal(ctx.nextStudyId([]), 'nw-0001');
  assert.equal(ctx.nextStudyId(['nw-0001', 'nw-0007', 'sample-x', '']), 'nw-0008');
  assert.equal(ctx.nextStudyId(['nw-9999']), 'nw-10000');
});

test('the word-limit pattern used by the Google Form agrees with the word counter', () => {
  const re = (n: number) => new RegExp('^\\s*\\S+(\\s+\\S+){0,' + (n - 1) + '}\\s*$');
  const w = (n: number) => Array(n).fill('word').join(' ');
  assert.ok(re(30).test(w(30)));
  assert.ok(re(30).test(`  ${w(29)}\nword  `));
  assert.ok(!re(30).test(w(31)));
});

test('script spelling list matches the website search list', async () => {
  const { SPELLING } = await import('../src/data/synonyms.ts');
  assert.deepEqual(plain(ctx.SPELLING), SPELLING);
});

test('editor check works whether or not the name column is filled in', () => {
  assert.equal(ctx.isActiveEditor([['juliehallet@example.org', '', 'yes']], 'JulieHallet@example.org'), true);
  assert.equal(ctx.isActiveEditor([['a@example.org', 'A', 'Yes ']], 'a@example.org'), true);
  assert.equal(ctx.isActiveEditor([['a@example.org', 'A', true]], 'a@example.org'), true);
  assert.equal(ctx.isActiveEditor([['a@example.org', 'A', 'no']], 'a@example.org'), false);
  assert.equal(ctx.isActiveEditor([['a@example.org', 'A', 'yes']], 'b@example.org'), false);
  assert.equal(ctx.isActiveEditor([], ''), false);
});

test('a DOI is read from a journal article page', () => {
  assert.equal(ctx.extractDoiFromHtml('<head><meta name="citation_doi" content="10.1000/example.123"></head>'), '10.1000/example.123');
  assert.equal(ctx.extractDoiFromHtml("<meta content='doi:10.1056/NEJMoa1316158' name='dc.identifier'>"), '10.1056/NEJMoa1316158');
  assert.equal(ctx.extractDoiFromHtml('<meta name="dc.Identifier" content="https://doi.org/10.1200/JCO.22.01013">'), '10.1200/JCO.22.01013');
  assert.equal(ctx.extractDoiFromHtml('<meta name="description" content="no doi here">'), '');
});
