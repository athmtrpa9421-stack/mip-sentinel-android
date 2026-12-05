import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeBurmeseSearch,
  detectPotentialPii,
  filterAndSortLaws,
  findMatchingLawsForQuestion,
  buildMissingDocumentDraft,
  buildReferralDraft,
  canPerformAction,
  sanitizePiiTokens,
  buildCaseDeskPrefillFromAi,
} from './mipLogic.ts';
import type { LawCompendiumItem } from '../types.ts';

const SAMPLE_LAWS: LawCompendiumItem[] = [
  {
    index: 0,
    category: 'cit',
    year: 1982,
    title: 'Burma (Myanmar) Citizenship Law',
    status: 'chk',
    summaryMy: 'ပြည်သူ့လွှတ်တော်ဥပဒေ အမှတ် ၄/၁၉၈၂။ နိုင်ငံသား၊ ဧည့်နိုင်ငံသား၊ နိုင်ငံသားပြုခွင့်။',
    sourceIndices: [0],
  },
  {
    index: 1,
    category: 'pas',
    year: 2026,
    title: 'Myanmar Passport Law',
    status: 'new',
    summaryMy: 'NDSC Law No. 19/2026။ ၁၉၂၀ Act ကို ရုပ်သိမ်းသည်။',
    sourceIndices: [5],
  },
  {
    index: 2,
    category: 'frn',
    year: 1940,
    title: 'The Registration of Foreigners Act',
    status: 'chk',
    summaryMy: 'နိုင်ငံခြားသား မှတ်ပုံတင်ခြင်း၊ သတင်းပေးရန် တာဝန်များ။',
    sourceIndices: [4],
  },
];

test('normalizeBurmeseSearch converts Myanmar digits to ASCII and lowercases', () => {
  assert.equal(normalizeBurmeseSearch('၁၉၈၂ Citizenship'), '1982 citizenship');
  assert.equal(normalizeBurmeseSearch('၂၀၂၆ PASSPORT'), '2026 passport');
});

test('detectPotentialPii flags NRC, phone numbers, and passport codes', () => {
  assert.equal(detectPotentialPii('TSP-2026-0001 case inquiry').length, 0);
  assert.ok(detectPotentialPii('12/MaGaTa(N)123456').includes('NRC/CSC number pattern detected'));
  assert.ok(detectPotentialPii('Call 09791234567').includes('Phone number pattern detected'));
  assert.ok(detectPotentialPii('Passport MG123456').includes('Passport number pattern detected'));
});

test('filterAndSortLaws filters by Burmese year, category, favorites, and notes', () => {
  const favs = new Set<number>([1]);
  const notes: Record<number, string> = { 2: 'Form C reporting rules' };

  const byYear = filterAndSortLaws(SAMPLE_LAWS, '၁၉၈၂', 'all', favs, notes, 1);
  assert.equal(byYear.length, 1);
  assert.equal(byYear[0].year, 1982);

  const byFav = filterAndSortLaws(SAMPLE_LAWS, '', 'fav', favs, notes, 1);
  assert.equal(byFav.length, 1);
  assert.equal(byFav[0].year, 2026);

  const byNote = filterAndSortLaws(SAMPLE_LAWS, 'Form C', 'all', favs, notes, 1);
  assert.equal(byNote.length, 1);
  assert.equal(byNote[0].index, 2);

  const sortedDesc = filterAndSortLaws(SAMPLE_LAWS, '', 'all', favs, notes, -1);
  assert.deepEqual(sortedDesc.map((x) => x.year), [2026, 1982, 1940]);
});

test('findMatchingLawsForQuestion scores relevant laws and notes', () => {
  const notes: Record<number, string> = { 0: 'Section 76 repeal of 1948 Act' };
  const matches = findMatchingLawsForQuestion(SAMPLE_LAWS, notes, 'နိုင်ငံခြားသား မှတ်ပုံတင်');
  assert.ok(matches.length >= 1);
  assert.equal(matches[0].category, 'frn');

  const noteMatch = findMatchingLawsForQuestion(SAMPLE_LAWS, notes, 'Section 76');
  assert.equal(noteMatch[0].index, 0);
});

test('buildMissingDocumentDraft and buildReferralDraft format outputs cleanly', () => {
  const missing = buildMissingDocumentDraft(
    'TSP-2026-0042',
    'Passport',
    [
      ['CSC', 's.7(a)(1)'],
      ['UID', 's.7(a)(5)'],
    ],
    { 0: 'မူရင်းကြည့်ပြီး', 1: 'မပြည့်စုံ / Missing' }
  );
  assert.match(missing, /TSP-2026-0042/);
  assert.match(missing, /2\. UID — မပြည့်စုံ \/ Missing/);
  assert.ok(!missing.includes('1. CSC'));

  const referral = buildReferralDraft({
    caseRef: 'TSP-2026-0042',
    department: 'လူဝင်မှုကြီးကြပ်ရေး',
    serviceTitle: 'Passport',
    functionalRoleTitle: 'Case Officer',
    officialPostTitle: '',
    section: 'Passport Unit',
    status: 'အထက်တင်ပြရန်',
    questions: ['UID ရှိသလား?'],
    questionAnswers: { 0: 'Yes / ဟုတ်' },
    docs: [['CSC', 's.7']],
    docStatuses: { 0: 'မူရင်းကြည့်ပြီး' },
    nextAction: 'Submit to supervisor',
  });
  assert.match(referral, /\[HR designation ဖြည့်ရန်\]/);
  assert.match(referral, /Submit to supervisor/);
});

test('canPerformAction enforces strict RBAC permissions', () => {
  assert.equal(canPerformAction('learner', 'manage_own_notes'), true);
  assert.equal(canPerformAction('learner', 'create_case'), false);
  assert.equal(canPerformAction('intake_staff', 'create_case'), true);
  assert.equal(canPerformAction('intake_staff', 'escalate_case'), false);
  assert.equal(canPerformAction('supervisor', 'escalate_case'), true);
  assert.equal(canPerformAction('supervisor', 'manage_users'), false);
  assert.equal(canPerformAction('admin', 'manage_users'), true);
});

test('sanitizePiiTokens masks NRC, Myanmar phone, and passport patterns cleanly', () => {
  const raw = 'Case 12/MaGaTa(N)123456 phone 09791234567 passport MG123456 duplicate';
  const masked = sanitizePiiTokens(raw);
  assert.ok(!masked.includes('12/MaGaTa(N)123456'));
  assert.ok(!masked.includes('09791234567'));
  assert.ok(!masked.includes('MG123456'));
  assert.match(masked, /\[NRC-REDACTED\]/);
  assert.match(masked, /\[PHONE-REDACTED\]/);
  assert.match(masked, /\[PASSPORT-REDACTED\]/);
});

test('buildCaseDeskPrefillFromAi builds PII-safe Case Desk prefill data', () => {
  const prefill = buildCaseDeskPrefillFromAi({
    serviceId: 'passport',
    recommendedRole: 'verifier',
    urgencyLevel: 'escalate',
    applicableLaws: ['Law 19/2026 s.7', 'Law 19/2026 s.32'],
    requiredDocs: ['CSC original', 'Form 66/6', 'UID printout'],
    redFlags: ['Applicant called from 09791234567 with 12/MaGaTa(N)123456'],
    escalationTriggers: ['Escalate mismatch to Township Officer / Delegation SOP'],
    burmeseActionPlan: 'Check Law 19/2026 s.7 eligibility before intake.',
    sopVerificationNote: 'Verify current HQ Passport SOP and gazetted rules.',
  });
  assert.equal(prefill.serviceId, 'passport');
  assert.equal(prefill.functionalRole, 'verifier');
  assert.equal(prefill.status, 'အထက်တင်ပြရန်');
  assert.ok(!prefill.issueSummary.includes('09791234567'));
  assert.ok(!prefill.issueSummary.includes('12/MaGaTa(N)123456'));
  assert.match(prefill.missingSummary, /1\. CSC original/);
  assert.match(prefill.notes, /Law 19\/2026/);
});

