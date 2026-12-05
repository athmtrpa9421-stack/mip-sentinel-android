import type { LawCategory, LawCompendiumItem, PermissionRole } from '../types.ts';

/**
 * Normalizes Burmese digits (၀-၉) to ASCII (0-9) and lowercases text for bilingual search.
 */
export function normalizeBurmeseSearch(input: string): string {
  return String(input || '')
    .replace(/[၀-၉]/g, (d) => String('၀၁၂၃၄၅၆၇၈၉'.indexOf(d)))
    .toLowerCase()
    .trim();
}

/**
 * Detects potential sensitive personal data (NRC numbers, Myanmar phone numbers, passport patterns)
 * so staff are warned before storing real PII in the training/reference case desk.
 */
export function detectPotentialPii(text: string): string[] {
  const warnings: string[] = [];
  const src = String(text || '');
  // NRC / CSC pattern e.g. 12/MaGaTa(N)123456 or ၁၂/မဂတ(နိုင်)၁၂၃၄၅၆
  if (/(?:\d{1,2}|[၀-၉]{1,2})\/[A-Za-z\u1000-\u109F]+\([^)]+\)(?:\d{5,7}|[၀-၉]{5,7})/.test(src)) {
    warnings.push('NRC/CSC number pattern detected');
  }
  // Myanmar mobile phone numbers 09xxxxxxxx or +959xxxxxxxx
  if (/(?:\+?95\s?9|09)[-\s]?(?:\d[-\s]?){7,9}/.test(src)) {
    warnings.push('Phone number pattern detected');
  }
  // Passport-like alphanumeric code e.g. MG123456 / PA123456
  if (/\b[A-Z]{2}\d{6,7}\b/.test(src)) {
    warnings.push('Passport number pattern detected');
  }
  return warnings;
}

export const CATEGORY_EN: Record<LawCategory, string> = {
  cit: 'citizenship',
  frn: 'foreigners',
  res: 'residents registration',
  pas: 'passport',
  rel: 'related',
};

export const CATEGORY_MY: Record<LawCategory, string> = {
  cit: 'နိုင်ငံသား',
  frn: 'နိုင်ငံခြားသား',
  res: 'နေထိုင်သူ မှတ်ပုံတင်',
  pas: 'နိုင်ငံကူးလက်မှတ်',
  rel: 'ဆက်စပ်ဥပဒေ',
};

export function filterAndSortLaws(
  laws: LawCompendiumItem[],
  query: string,
  categoryFilter: 'all' | 'fav' | LawCategory,
  favorites: Set<number>,
  notes: Record<number, string>,
  sortDir: 1 | -1
): LawCompendiumItem[] {
  const q = normalizeBurmeseSearch(query);
  const filtered = laws.filter((item) => {
    if (categoryFilter === 'fav' && !favorites.has(item.index)) return false;
    if (categoryFilter !== 'all' && categoryFilter !== 'fav' && item.category !== categoryFilter) {
      return false;
    }
    if (!q) return true;
    const searchable = normalizeBurmeseSearch(
      [
        item.title,
        String(item.year),
        item.summaryMy,
        CATEGORY_MY[item.category],
        CATEGORY_EN[item.category],
        notes[item.index] || '',
      ].join(' ')
    );
    return searchable.includes(q);
  });

  return filtered.sort((a, b) => (a.year - b.year || a.index - b.index) * sortDir);
}

function buildTrigrams(text: string): Set<string> {
  const cleaned = text.replace(/[\s\p{P}]/gu, '');
  const grams = new Set<string>();
  for (let i = 0; i < cleaned.length - 2; i++) {
    grams.add(cleaned.slice(i, i + 3));
  }
  return grams;
}

/**
 * Local trigram + token search over the 19-law compendium and user-pasted notes.
 * Matches the deterministic search logic from the user's law compendium.
 */
export function findMatchingLawsForQuestion(
  laws: LawCompendiumItem[],
  notes: Record<number, string>,
  question: string
): LawCompendiumItem[] {
  const qq = normalizeBurmeseSearch(question);
  if (!qq) return [];
  const qg = [...buildTrigrams(qq)];
  const tokens = qq.split(/[\s\p{P}]+/u).filter((w) => w.length > 1);

  const docs = laws.map((d) => {
    const tx = normalizeBurmeseSearch(
      [d.title, String(d.year), d.summaryMy, CATEGORY_MY[d.category], CATEGORY_EN[d.category], notes[d.index] || ''].join(' ')
    );
    return { item: d, tx, grams: buildTrigrams(tx) };
  });

  const scored = docs
    .map((d) => {
      let score = 0;
      for (const g of qg) {
        const df = docs.filter((x) => x.grams.has(g)).length;
        if (df > 0 && d.grams.has(g)) {
          score += Math.log(1 + docs.length / df);
        }
      }
      for (const w of tokens) {
        if (d.tx.includes(w)) score += 2;
      }
      return { score, item: d.item };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) return [];
  const topScore = scored[0].score;
  return scored
    .filter((s) => s.score >= topScore * 0.4)
    .slice(0, 4)
    .map((s) => s.item);
}

export function buildMissingDocumentDraft(
  caseRef: string,
  serviceTitle: string,
  docs: [string, string][],
  docStatuses: Record<number, string>
): string {
  const ref = caseRef.trim() || '[Case Reference]';
  const missingItems = docs
    .map(([label], i) => {
      const status = docStatuses[i] || 'မစစ်ရသေး';
      return { line: `${i + 1}. ${label} — ${status}`, status };
    })
    .filter((x) => /မစစ်ရသေး|Missing|ထပ်မံ/.test(x.status))
    .map((x) => x.line);

  return [
    'လိုအပ်ချက်ပြန်တင်ရန် မူကြမ်း / Missing Document Notice Draft',
    `Reference: ${ref}`,
    `လုပ်ငန်း / Service: ${serviceTitle}`,
    '',
    missingItems.length > 0 ? missingItems.join('\n') : 'Missing ဟုသတ်မှတ်ထားသော item မရှိပါ။',
    '',
    'Official checklist နှင့် ရုံးပုံစံအတိုင်း အတည်ပြုပြီးမှ အသုံးပြုပါ။',
  ].join('\n');
}

export function buildReferralDraft(params: {
  caseRef: string;
  department: string;
  serviceTitle: string;
  functionalRoleTitle: string;
  officialPostTitle: string;
  section: string;
  status: string;
  questions: string[];
  questionAnswers: Record<number, string>;
  docs: [string, string][];
  docStatuses: Record<number, string>;
  nextAction: string;
}): string {
  const ref = params.caseRef.trim() || '[Case Reference]';
  const qLines = params.questions.map((q, i) => `${i + 1}. ${q} — ${params.questionAnswers[i] || 'မမေးရသေး'}`);
  const dLines = params.docs.map(([d], i) => `${i + 1}. ${d} — ${params.docStatuses[i] || 'မစစ်ရသေး'}`);

  return [
    'အထက်ရုံးတင်ပြရန် မူကြမ်း / Supervisory Referral Draft',
    `Reference: ${ref}`,
    `ဌာန / Department: ${params.department}`,
    `လုပ်ငန်း / Service: ${params.serviceTitle}`,
    `Functional Role: ${params.functionalRoleTitle}`,
    `Official Post Title: ${params.officialPostTitle.trim() || '[HR designation ဖြည့်ရန်]'}`,
    `Section / Branch: ${params.section.trim() || '[ဌာနခွဲ]'}`,
    `Status: ${params.status}`,
    '',
    'မေးမြန်းမှု / Intake Questions:',
    ...qLines,
    '',
    'စာရွက်စာတမ်းစစ်ဆေးမှု / Document Checklist:',
    ...dLines,
    '',
    `နောက်တစ်ဆင့် / Next Action: ${params.nextAction.trim() || '-'}`,
    '',
    'သက်ဆိုင်ရာ ဥပဒေ၊ လက်ရှိ SOP နှင့် delegation အရ ညွှန်ကြားပေးနိုင်ပါရန် တင်ပြအပ်ပါသည်။',
  ].join('\n');
}

export type AppAction =
  | 'view_knowledge'
  | 'manage_own_notes'
  | 'create_case'
  | 'verify_case'
  | 'escalate_case'
  | 'delete_case'
  | 'manage_users';

const ROLE_PERMISSIONS: Record<PermissionRole, Set<AppAction>> = {
  learner: new Set(['view_knowledge', 'manage_own_notes']),
  intake_staff: new Set(['view_knowledge', 'manage_own_notes', 'create_case']),
  verifier: new Set(['view_knowledge', 'manage_own_notes', 'create_case', 'verify_case']),
  supervisor: new Set(['view_knowledge', 'manage_own_notes', 'create_case', 'verify_case', 'escalate_case']),
  admin: new Set([
    'view_knowledge',
    'manage_own_notes',
    'create_case',
    'verify_case',
    'escalate_case',
    'delete_case',
    'manage_users',
  ]),
};

export function canPerformAction(role: PermissionRole, action: AppAction): boolean {
  return ROLE_PERMISSIONS[role]?.has(action) ?? false;
}

const VALID_SERVICE_IDS = new Set([
  'csc',
  'citizen',
  'household',
  'passport',
  'uid',
  'foreigner',
  'airport',
  'border',
  'seaport',
  'census',
  'admin',
]);

const VALID_ROLE_IDS = new Set([
  'reception',
  'case',
  'verifier',
  'supervisor',
  'senior',
  'approver',
  'records',
  'port',
  'hr',
  'field',
]);

/**
 * Masks any accidental NRC/CSC, Myanmar phone, or passport pattern before text is stored in Case Desk.
 */
export function sanitizePiiTokens(text: string): string {
  return String(text || '')
    .replace(
      /(?:\d{1,2}|[၀-၉]{1,2})\/[A-Za-z\u1000-\u109F]+\([^)]+\)(?:\d{5,7}|[၀-၉]{5,7})/g,
      '[NRC-REDACTED]'
    )
    .replace(/(?:\+?95\s?9|09)[-\s]?(?:\d[-\s]?){7,9}/g, '[PHONE-REDACTED]')
    .replace(/\b[A-Z]{2}\d{6,7}\b/g, '[PASSPORT-REDACTED]')
    .trim();
}

/**
 * Converts structured AI triage results into a PII-safe Case Desk prefill payload.
 */
export function buildCaseDeskPrefillFromAi(triage: {
  serviceId: string;
  recommendedRole: string;
  urgencyLevel: string;
  applicableLaws: string[];
  requiredDocs: string[];
  redFlags: string[];
  escalationTriggers: string[];
  burmeseActionPlan: string;
  sopVerificationNote: string;
}) {
  const safeService = VALID_SERVICE_IDS.has(triage.serviceId) ? triage.serviceId : 'csc';
  const safeRole = VALID_ROLE_IDS.has(triage.recommendedRole) ? triage.recommendedRole : 'case';
  const status =
    triage.urgencyLevel === 'escalate' ? 'အထက်တင်ပြရန်' : 'လက်ခံပြီး — စစ်ဆေးရန်';

  const issueLines = [
    triage.burmeseActionPlan,
    triage.redFlags.length > 0 ? `သတိပြုရန်: ${triage.redFlags.slice(0, 3).join(' / ')}` : '',
  ].filter(Boolean);

  const missingLines = triage.requiredDocs.slice(0, 6).map((d, i) => `${i + 1}. ${d}`);
  const nextLines = [
    triage.escalationTriggers.length > 0
      ? `အထက်တင်ပြရန်: ${triage.escalationTriggers.slice(0, 2).join('; ')}`
      : '',
    triage.sopVerificationNote,
  ].filter(Boolean);

  const lawNotes =
    triage.applicableLaws.length > 0
      ? `သက်ဆိုင်ရာ ဥပဒေ/ပုဒ်မ: ${triage.applicableLaws.slice(0, 5).join(', ')}`
      : '';

  return {
    serviceId: safeService as import('../types.ts').ServiceId,
    functionalRole: safeRole as import('../types.ts').FunctionalRoleId,
    section: '',
    status,
    issueSummary: sanitizePiiTokens(issueLines.join('\n')).slice(0, 580),
    missingSummary: sanitizePiiTokens(missingLines.join('\n')).slice(0, 580),
    nextAction: sanitizePiiTokens(nextLines.join('\n')).slice(0, 580),
    notes: sanitizePiiTokens(lawNotes).slice(0, 900),
  };
}

