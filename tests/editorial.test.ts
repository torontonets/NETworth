// Tests for the pure logic in the editorial Apps Script (editorial/apps-script/Code.gs).
// The script is loaded into a sandbox; only functions that use no Google services are called.
// Fixtures in tests/fixtures/ follow the published PubMed esummary and Crossref formats.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { CLINICAL_DOMAINS, PRIMARY_SITES, STUDY_TYPES } from '../src/data/taxonomy.ts';
import { STRIPE_LEVELS } from '../src/data/stripe.ts';
import { validateStudy } from '../src/lib/validate.ts';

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
  assert.deepEqual(plain(ctx.checkNarrative({ question: w(50), findings: w(50), so_what: w(50), caveats: w(30) })), []);
  assert.deepEqual(plain(ctx.checkNarrative({ question: w(51), findings: w(50), so_what: w(50), caveats: '' })), ['Question has 51 words (limit 50).']);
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

// ---- Milestone 6: approval and publication

const queueRow = {
  study_id: 'nw-0007', status: 'ready_for_review', submitted_by: 'editor@example.org',
  doi: '10.1056/NEJMoa1316158', pmid: 25014687, publication_url: '',
  title: 'Lanreotide in metastatic enteropancreatic neuroendocrine tumors',
  authors: 'Caplin ME; Pavel M; Ćwikła JB', journal: 'N Engl J Med', year: 2014, citation: '371(3):224–233',
  primary_tumour_sites: 'pancreas, small-bowel', clinical_domains: 'systemic-therapy', study_types: 'rct', stripe_index: 1,
  question: 'Does lanreotide prolong progression-free survival in nonfunctioning GEP-NETs?',
  findings: 'PFS not reached vs 18.0 months (HR 0.47).', so_what: 'Supports somatostatin analogs as antiproliferative first-line therapy.',
  caveats: '', curated_by: 'Jane Editor', published_at: '', version: 1,
};

test('approval: only active approvers can approve', () => {
  const rows = [
    ['julie@example.org', 'Julie', 'yes', '', 'yes'],
    ['thor@example.org', 'Thor', 'yes', '', 'Yes'],
    ['editor@example.org', 'Jane Editor', 'yes', '', ''],
    ['former@example.org', 'Former', 'no', '', 'yes'],
  ];
  assert.equal(ctx.isApprover(rows, 'JULIE@example.org'), true);
  assert.equal(ctx.isApprover(rows, 'thor@example.org'), true);
  assert.equal(ctx.isApprover(rows, 'editor@example.org'), false);
  assert.equal(ctx.isApprover(rows, 'former@example.org'), false);
  assert.equal(ctx.isApprover(rows, ''), false);
  assert.equal(ctx.editorName(rows, 'editor@example.org'), 'Jane Editor');
});

test('publication: the record from a queue row passes the website data contract', () => {
  const rec = plain(ctx.recordFromRow(queueRow, { env: 'TEST', version: 1, publishedAt: '', today: '2026-12-01' }));
  assert.equal(rec.study_id, 'test-nw-0007');
  assert.equal(rec.sample, true);
  assert.deepEqual(rec.authors, ['Caplin ME', 'Pavel M', 'Ćwikła JB']);
  assert.equal(rec.pmid, '25014687');
  assert.equal(rec.caveats, null);
  assert.equal(rec.published_at, '2026-12-01');
  assert.deepEqual(plain(ctx.checkRecord(rec)), []);
  assert.deepEqual(validateStudy(rec), []);
  const live = plain(ctx.recordFromRow(queueRow, { env: 'LIVE', version: 1, publishedAt: '', today: '2026-12-01' }));
  assert.equal(live.study_id, 'nw-0007');
  assert.equal(live.sample, false);
  assert.equal(JSON.stringify(live).includes('@'), false, 'no email addresses in public records');
});

test('publication: incomplete records are stopped with plain reasons', () => {
  const rec = plain(ctx.recordFromRow({ ...queueRow, journal: '', stripe_index: '', clinical_domains: 'astrology', curated_by: 'x@y.org' },
    { env: 'TEST', version: 1, publishedAt: '', today: '2026-12-01' }));
  const p = plain(ctx.checkRecord(rec)).join(' ');
  assert.match(p, /Journal is missing/);
  assert.match(p, /Stripe Index/);
  assert.match(p, /"astrology" is not a known choice/);
  assert.match(p, /not an email address/);
});

test('approval fingerprint: any content change counts, version and dates do not (Q17)', () => {
  const o = { env: 'TEST', version: 1, publishedAt: '', today: '2026-12-01' };
  const base = ctx.contentText(ctx.recordFromRow(queueRow, o));
  assert.equal(ctx.contentText(ctx.recordFromRow(queueRow, { ...o, version: 2, publishedAt: '2026-12-01', today: '2027-01-05' })), base);
  assert.equal(ctx.contentText(ctx.recordFromRow({ ...queueRow, findings: queueRow.findings + ' ' }, o)), base, 'stray spaces are trimmed');
  assert.notEqual(ctx.contentText(ctx.recordFromRow({ ...queueRow, findings: 'PFS not reached vs 18.0 months (HR 0.48).' }, o)), base);
  assert.notEqual(ctx.contentText(ctx.recordFromRow({ ...queueRow, stripe_index: 2 }, o)), base);
});

test('corrections keep the same study and raise the version; withdrawal keeps the page', () => {
  assert.equal(ctx.nextVersion({ published_at: '', version: 1 }), 1);
  assert.equal(ctx.nextVersion({ published_at: '2026-12-01', version: 1 }), 2);
  assert.equal(ctx.nextVersion({ published_at: '2026-12-01', version: 3 }), 4);
  const v2 = plain(ctx.recordFromRow({ ...queueRow, published_at: '2026-12-01', version: 1 },
    { env: 'TEST', version: 2, publishedAt: '2026-12-01', today: '2027-01-05' }));
  assert.equal(v2.study_id, 'test-nw-0007');
  assert.equal(v2.published_at, '2026-12-01');
  assert.equal(v2.updated_on, '2027-01-05');
  assert.deepEqual(validateStudy(v2), []);
  const w = plain(ctx.recordFromRow(queueRow, { env: 'TEST', version: 3, publishedAt: '2026-12-01', today: '2027-02-01', withdrawn: 'Retracted by the journal.' }));
  assert.deepEqual(w.withdrawn, { date: '2027-02-01', reason: 'Retracted by the journal.' });
  assert.deepEqual(validateStudy(w), []);
  assert.equal(ctx.branchName('test-nw-0007', 2), 'publish/test-nw-0007-v2');
  assert.equal(ctx.versionFromBranch('publish/test-nw-0007-v2'), 2);
  assert.equal(ctx.prNumberFromUrl('https://github.com/torontonets/NETworth/pull/42'), 42);
  assert.equal(ctx.prNumberFromUrl(''), null);
});

test('notifications: addresses come from the setting, the email names the study and curator', () => {
  assert.deepEqual(plain(ctx.parseEmails('a@x.org, b@y.ca;bad, ')), ['a@x.org', 'b@y.ca']);
  assert.deepEqual(plain(ctx.parseEmails('')), []);
  const m = plain(ctx.notificationFor({ ...queueRow, status: 'ready_for_review', notes: '', submitter_notes: 'Landmark trial' }, 'Jane Editor', 'https://sheet'));
  assert.match(m.subject, /^NET Worth: nw-0007 ready for review – Lanreotide/);
  assert.match(m.body, /Submitted by: Jane Editor \(editor@example\.org\)/);
  assert.match(m.body, /Message from the curator: Landmark trial/);
  assert.match(m.body, /https:\/\/sheet/);
  assert.deepEqual(plain(ctx.NOTIFY_STATUSES), ['ready_for_review', 'revision_required', 'duplicate']);
});

test('topic: optional headline; records without one keep their approval fingerprint', () => {
  const o = { env: 'LIVE', version: 1, publishedAt: '', today: '2026-12-01' };
  const without = plain(ctx.recordFromRow(queueRow, o));
  assert.equal('topic' in without, false);
  const withTopic = plain(ctx.recordFromRow({ ...queueRow, topic: '  Lanreotide in advanced GEP-NETs ' }, o));
  assert.equal(withTopic.topic, 'Lanreotide in advanced GEP-NETs');
  assert.deepEqual(validateStudy(withTopic), []);
  assert.equal(ctx.contentText(without).includes('topic'), false, 'old fingerprints unchanged');
  assert.notEqual(ctx.contentText(withTopic), ctx.contentText(without));
  const long = plain(ctx.recordFromRow({ ...queueRow, topic: Array(13).fill('w').join(' ') }, o));
  assert.deepEqual(validateStudy(long), ['topic: 13 words (limit 12)']);
});

test('WhatsApp: post format, poll parsing and the ready-to-post email', () => {
  const rec = plain(ctx.recordFromRow({ ...queueRow, topic: 'Lanreotide delays progression in GEP-NETs' }, { env: 'LIVE', version: 1, publishedAt: '', today: '2026-12-01' }));
  const post = ctx.whatsappPost(rec, 'https://torontonets.github.io/NETworth/');
  assert.equal(post, [
    '*New on NET Worth*', '',
    '*Lanreotide delays progression in GEP-NETs*',
    '_N Engl J Med_, 2014', '',
    'To know more, check out the summary on NET Worth:',
    'https://torontonets.github.io/NETworth/studies/nw-0007/?ref=whatsapp',
  ].join('\n'));
  assert.match(ctx.whatsappPost({ ...rec, topic: undefined }, ''), /\*Lanreotide in metastatic enteropancreatic neuroendocrine tumors\*/);
  assert.match(ctx.whatsappShareLink('a b*'), /^https:\/\/wa\.me\/\?text=a%20b\*$/);

  assert.equal(ctx.parsePoll('  '), null);
  assert.deepEqual(plain(ctx.parsePoll('How much higher? | Same | 2x | 4x ')), { question: 'How much higher?', options: ['Same', '2x', '4x'] });
  assert.equal(ctx.checkPoll(ctx.parsePoll('Only a question?')).length, 1);
  assert.deepEqual(plain(ctx.checkPoll(ctx.parsePoll('Q? | a | b'))), []);

  const m = plain(ctx.announcementFor([{ rec, poll: 'Fistula risk vs adenocarcinoma? | Same | 4x higher' }, { rec: { ...rec, study_id: 'nw-0008' }, poll: '' }], '', 'LIVE'));
  assert.equal(m.subject, 'NET Worth: ready to post on WhatsApp – 2 new studies');
  assert.match(m.body, /Question: Fistula risk vs adenocarcinoma\?\n  - Same\n  - 4x higher/);
  assert.match(m.body, /==== nw-0008 ====[\s\S]*No poll/);
  assert.match(m.htmlBody, /href="https:\/\/wa\.me\/\?text=/);
  assert.equal(m.htmlBody.includes('<script'), false);
  assert.match(plain(ctx.announcementFor([{ rec, poll: '' }], '', 'TEST')).subject, /^\[TEST\] .*Lanreotide delays/);

  // The poll is private: never published, and editing it never needs a new approval.
  assert.ok(ctx.NW.HEADERS.includes('whatsapp_poll'));
  assert.equal(ctx.NW.CONTENT_COLUMNS.includes('whatsapp_poll'), false);
  assert.equal('whatsapp_poll' in plain(ctx.recordFromRow({ ...queueRow, whatsapp_poll: 'Q? | a | b' }, { env: 'LIVE', version: 1, publishedAt: '', today: '2026-12-01' })), false);
});

test('routing: the study goes to the approver who owns its first clinical domain', () => {
  // Domains column: numbers as shown in the form, ids or labels.
  const rows = [
    ['julie@example.org', 'Julie', 'yes', '1, 3, 6, 8, 9', 'yes'],
    ['thor@example.org', 'Thor', 'yes', '2; 4; Radionuclide therapy & theranostics; survivorship', 'yes'],
    ['editor@example.org', 'Jane Editor', 'yes', '4', ''],
  ];
  assert.deepEqual(plain(ctx.domainsInCell('1, 3, 6, 8, 9')), ['epidemiology', 'surgery', 'liver-directed', 'endocrine-syndrome', 'healthcare-delivery']);
  assert.deepEqual(plain(ctx.domainsInCell(rows[1][3])), ['biology-pathology', 'systemic-therapy', 'radionuclide', 'survivorship']);
  assert.deepEqual(plain(ctx.domainsInCell('12, nonsense')), []);
  assert.equal(ctx.assignedApprover(rows, 'surgery, systemic-therapy').name, 'Julie');
  assert.equal(ctx.assignedApprover(rows, 'systemic-therapy, surgery').email, 'thor@example.org');
  assert.equal(ctx.assignedApprover(rows, 'radionuclide').name, 'Thor');
  // A curator who is not an approver never gets studies; no domains, no owner.
  assert.equal(ctx.assignedApprover([rows[2]], 'systemic-therapy'), null);
  assert.equal(ctx.assignedApprover(rows, ''), null);
});
