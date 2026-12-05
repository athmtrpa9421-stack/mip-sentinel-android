import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Copy,
  Download,
  FilePlus2,
  Printer,
  Save,
  Trash2,
  Check,
} from 'lucide-react';
import {
  CASE_SERVICES,
  CASE_STATUS_OPTIONS,
  DOC_STATUS_OPTIONS,
  FUNCTIONAL_ROLES,
  OFFICE_TYPES,
  OFFICIAL_MIP_RANKS,
  QUESTION_ANSWERS,
} from '../data/caseDeskData.ts';
import {
  buildMissingDocumentDraft,
  buildReferralDraft,
  detectPotentialPii,
} from '../utils/mipLogic.ts';
import type {
  AiCasePrefill,
  CaseRecord,
  FunctionalRoleId,
  Language,
  ServiceId,
} from '../types.ts';

interface CaseDeskTabProps {
  language: Language;
  cases: CaseRecord[];
  loadingCases: boolean;
  isAdmin?: boolean;
  initialServiceId?: ServiceId | null;
  aiPrefill?: AiCasePrefill | null;
  onClearAiPrefill?: () => void;
  onCreateCase: (payload: Partial<CaseRecord>) => Promise<CaseRecord>;
  onUpdateCase: (id: string, payload: Partial<CaseRecord>) => Promise<CaseRecord>;
  onDeleteCase: (id: string) => Promise<void>;
}

export default function CaseDeskTab({
  language,
  cases,
  loadingCases,
  isAdmin = false,
  initialServiceId,
  aiPrefill,
  onClearAiPrefill,
  onCreateCase,
  onUpdateCase,
  onDeleteCase,
}: CaseDeskTabProps) {
  const [caseSearch, setCaseSearch] = useState('');

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [caseRef, setCaseRef] = useState('');
  const [serviceId, setServiceId] = useState<ServiceId>(initialServiceId || 'csc');
  const [functionalRole, setFunctionalRole] = useState<FunctionalRoleId>('case');
  const [officialPostTitle, setOfficialPostTitle] = useState('');
  const [officeType, setOfficeType] = useState(OFFICE_TYPES[0]);
  const [section, setSection] = useState('');
  const [status, setStatus] = useState(CASE_STATUS_OPTIONS[0]);
  const [questionAnswers, setQuestionAnswers] = useState<Record<number, string>>({});
  const [docStatuses, setDocStatuses] = useState<Record<number, string>>({});
  const [issueSummary, setIssueSummary] = useState('');
  const [missingSummary, setMissingSummary] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [notes, setNotes] = useState('');

  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (initialServiceId && CASE_SERVICES[initialServiceId]) {
      setServiceId(initialServiceId);
    }
  }, [initialServiceId]);

  useEffect(() => {
    if (!aiPrefill) return;
    setEditingId(null);
    if (CASE_SERVICES[aiPrefill.serviceId]) setServiceId(aiPrefill.serviceId);
    if (FUNCTIONAL_ROLES[aiPrefill.functionalRole]) setFunctionalRole(aiPrefill.functionalRole);
    setStatus(aiPrefill.status || CASE_STATUS_OPTIONS[0]);
    setIssueSummary(aiPrefill.issueSummary || '');
    setMissingSummary(aiPrefill.missingSummary || '');
    setNextAction(aiPrefill.nextAction || '');
    setNotes(aiPrefill.notes || '');
    setFeedback({
      type: 'ok',
      text:
        language === 'my'
          ? 'စမတ် AI စိစစ်ချက်များကို Case Desk ထဲသို့ ဖြည့်သွင်းပြီးပါပြီ။ အမည်မဖော်ပြသော အမှုအညွှန်းနံပါတ် ထည့်သွင်းစစ်ဆေးပါ။'
          : 'Pre-filled from Smart AI triage (PII scrubbed). Add an anonymous Case Reference to continue.',
    });
    if (onClearAiPrefill) onClearAiPrefill();
  }, [aiPrefill]);

  // Cases list is streamed in real time from Firestore in App.tsx

  const service = CASE_SERVICES[serviceId];
  const roleDef = FUNCTIONAL_ROLES[functionalRole];

  const piiWarnings = useMemo(() => {
    return detectPotentialPii(
      [caseRef, issueSummary, missingSummary, nextAction, notes].join(' ')
    );
  }, [caseRef, issueSummary, missingSummary, nextAction, notes]);

  const missingDraft = useMemo(
    () =>
      buildMissingDocumentDraft(
        caseRef,
        language === 'my' ? service.titleMy : service.titleEn,
        service.docs,
        docStatuses
      ),
    [caseRef, service, docStatuses, language]
  );

  const referralDraft = useMemo(
    () =>
      buildReferralDraft({
        caseRef,
        department: language === 'my' ? service.departmentMy : service.departmentEn,
        serviceTitle: language === 'my' ? service.titleMy : service.titleEn,
        functionalRoleTitle: language === 'my' ? roleDef.titleMy : roleDef.titleEn,
        officialPostTitle,
        section,
        status,
        questions: service.questions,
        questionAnswers,
        docs: service.docs,
        docStatuses,
        nextAction,
      }),
    [
      caseRef,
      service,
      roleDef,
      officialPostTitle,
      section,
      status,
      questionAnswers,
      docStatuses,
      nextAction,
      language,
    ]
  );

  const filteredCases = useMemo(() => {
    const q = caseSearch.trim().toLowerCase();
    if (!q) return cases;
    return cases.filter((c) =>
      `${c.caseRef} ${c.department} ${c.status} ${c.issueSummary} ${c.officeType}`
        .toLowerCase()
        .includes(q)
    );
  }, [cases, caseSearch]);

  function handleNewCase() {
    setEditingId(null);
    setCaseRef('');
    setSection('');
    setStatus(CASE_STATUS_OPTIONS[0]);
    setQuestionAnswers({});
    setDocStatuses({});
    setIssueSummary('');
    setMissingSummary('');
    setNextAction('');
    setNotes('');
    setOfficialPostTitle('');
    setFeedback(null);
  }

  function handleLoadCase(rec: CaseRecord) {
    setEditingId(rec.id);
    setCaseRef(rec.caseRef);
    setServiceId(CASE_SERVICES[rec.serviceId] ? rec.serviceId : 'csc');
    setFunctionalRole(FUNCTIONAL_ROLES[rec.functionalRole] ? rec.functionalRole : 'case');
    setOfficialPostTitle(rec.officialPostTitle);
    setOfficeType(rec.officeType || OFFICE_TYPES[0]);
    setSection(rec.section);
    setStatus(rec.status || CASE_STATUS_OPTIONS[0]);
    setQuestionAnswers(rec.questionAnswers || {});
    setDocStatuses(rec.docStatuses || {});
    setIssueSummary(rec.issueSummary);
    setMissingSummary(rec.missingSummary);
    setNextAction(rec.nextAction);
    setNotes(rec.notes);
    setFeedback(null);
  }

  async function handleSaveCase() {
    setFeedback(null);
    if (!caseRef.trim()) {
      setFeedback({
        type: 'err',
        text:
          language === 'my'
            ? 'အမည်မဖော်ပြသော အမှုအညွှန်းနံပါတ် (ဥပမာ TSP-2026-0001) ထည့်သွင်းပါ။'
            : 'Please enter an anonymous Case Reference (e.g., TSP-2026-0001).',
      });
      return;
    }
    if (piiWarnings.length > 0) {
      setFeedback({
        type: 'err',
        text:
          language === 'my'
            ? 'ကိုယ်ရေးအချက်အလက် ကာကွယ်မှုစနစ် — မှတ်ပုံတင်နံပါတ်၊ ဖုန်းနံပါတ်နှင့် နိုင်ငံကူးလက်မှတ်နံပါတ်အစစ်များကို ဖယ်ရှားပြီးမှ သိမ်းဆည်းပါ။'
            : `PII Guard blocked save (${piiWarnings.join(', ')}). Remove personal numbers first.`,
      });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        caseRef: caseRef.trim(),
        serviceId,
        department: language === 'my' ? service.departmentMy : service.departmentEn,
        officeType,
        status,
        functionalRole,
        officialPostTitle: officialPostTitle.trim(),
        section: section.trim(),
        questionAnswers,
        docStatuses,
        issueSummary: issueSummary.trim(),
        missingSummary: missingSummary.trim(),
        nextAction: nextAction.trim(),
        notes: notes.trim(),
      };
      if (editingId) {
        const currentExisting = cases.find((c) => c.id === editingId);
        if (currentExisting?.status === 'ပြီးစီး' && !isAdmin) {
          setFeedback({
            type: 'err',
            text:
              language === 'my'
                ? '“ပြီးစီး” အခြေအနေသို့ ရောက်ပြီးသော အမှုကို Admin မှသာ ပြန်လည်ပြင်ဆင်နိုင်ပါသည်။'
                : 'Completed cases (“ပြီးစီး”) are locked. Only an Admin can modify them.',
          });
          setSaving(false);
          return;
        }
        const updated = await onUpdateCase(editingId, payload);
        setFeedback({
          type: 'ok',
          text:
            language === 'my'
              ? `အမှုအညွှန်း ${updated.caseRef} ကို Cloud Firestore တွင် ပြင်ဆင်သိမ်းဆည်းပြီးပါပြီ။`
              : `Updated case ${updated.caseRef} in Cloud Firestore.`,
        });
      } else {
        const created = await onCreateCase(payload);
        setEditingId(created.id);
        setFeedback({
          type: 'ok',
          text:
            language === 'my'
              ? `အမှုအညွှန်း ${created.caseRef} ကို Cloud Firestore တွင် အသစ်သိမ်းဆည်းပြီးပါပြီ။`
              : `Saved new case ${created.caseRef} to Cloud Firestore.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : language === 'my' ? 'သိမ်းဆည်းမှု မအောင်မြင်ပါ' : 'Failed to save case',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteCase(id: string, refLabel: string) {
    setFeedback(null);
    try {
      await onDeleteCase(id);
      if (editingId === id) handleNewCase();
      setFeedback({
        type: 'ok',
        text:
          language === 'my'
            ? `အမှုအညွှန်း ${refLabel} ကို ဖျက်သိမ်းပြီးပါပြီ။`
            : `Deleted reference case ${refLabel}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : language === 'my' ? 'ဖျက်သိမ်းမှု မအောင်မြင်ပါ' : 'Delete failed',
      });
    }
  }

  async function handleCopyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // fallback ignored
    }
  }

  function handleDownloadTxt(filename: string, text: string) {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* PII Guard Alert (Always visible if PII detected, plus compact baseline rule) */}
      {piiWarnings.length > 0 ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-xs sm:text-sm text-rose-900 flex items-start gap-3"
        >
          <AlertTriangle className="h-5 w-5 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-bold">
              {language === 'my'
                ? 'ကိုယ်ရေးအချက်အလက် ကာကွယ်မှု သတိပေးချက် — ကိုယ်ရေးအချက်အလက် မသိမ်းဆည်းရပါ'
                : 'PII Guard Alert — Sensitive Personal Data Detected'}
            </div>
            <p className="mt-0.5">
              {language === 'my'
                ? 'မှတ်ပုံတင်နံပါတ်၊ ဖုန်းနံပါတ်နှင့် နိုင်ငံကူးလက်မှတ်နံပါတ်အစစ်များကို ဖယ်ရှားပြီး အမည်မဖော်ပြသော အမှုအညွှန်းနံပါတ်ကိုသာ အသုံးပြုပါ။'
                : `${piiWarnings.join(' · ')} — Remove real NRC, phone, or passport numbers and use an anonymous Case Reference before saving.`}
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[#dfe7f0] bg-white px-4 py-3 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
          <span>
            {language === 'my'
              ? 'လုံခြုံရေးစည်းမျဉ်း — လျှောက်ထားသူ၏ အမည်၊ မှတ်ပုံတင်/UID နံပါတ်၊ ဖုန်းနံပါတ်နှင့် ဇီဝအချက်အလက်များကို ဤစားပွဲတွင် မထည့်သွင်းရန် (အမှုအညွှန်းနံပါတ်သာသုံးရန်)။'
              : 'Privacy Rule — Never enter applicant names, real NRC/UID/passport numbers, phone numbers, or biometrics. Use anonymous Case References only.'}
          </span>
        </div>
      )}

      <div className="grid gap-6 @3xl:grid-cols-12">
        {/* Left Rail: Saved Cases Directory & Role Guide */}
        <aside className="@3xl:col-span-4 space-y-6">
          {/* Saved Cases Panel */}
          <div className="rounded-xl border border-[#dfe7f0] bg-white p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#142b4a]">
                {language === 'my'
                  ? `သိမ်းဆည်းထားသော အမှုများ (${cases.length})`
                  : `Saved Cases (${cases.length})`}
              </h2>
              <button
                type="button"
                onClick={handleNewCase}
                className="min-h-[36px] rounded-lg border border-[#dfe7f0] bg-[#f3f6fb] px-2.5 py-1 text-xs font-semibold text-[#142b4a] hover:border-[#27658c] inline-flex items-center gap-1"
              >
                <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{language === 'my' ? 'အမှုသစ်' : 'New'}</span>
              </button>
            </div>

            <input
              type="search"
              value={caseSearch}
              onChange={(e) => setCaseSearch(e.target.value)}
              aria-label={language === 'my' ? 'သိမ်းဆည်းထားသော အမှုများ ရှာရန်' : 'Filter saved cases'}
              placeholder={
                language === 'my'
                  ? 'အမှုအညွှန်း သို့မဟုတ် အခြေအနေဖြင့် ရှာရန်...'
                  : 'Filter by Case Ref or status...'
              }
              className="w-full min-h-[40px] rounded-lg border border-[#dfe7f0] px-3 py-1.5 text-xs focus:border-[#142b4a] focus:outline-none"
            />

            {loadingCases ? (
              <div className="py-6 text-center text-xs text-slate-500">
                {language === 'my' ? 'အမှုတွဲများ ခေါ်ယူနေသည်...' : 'Loading cases...'}
              </div>
            ) : filteredCases.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                {language === 'my' ? 'သိမ်းဆည်းထားသော အမှုမရှိသေးပါ။' : 'No saved cases match your filter.'}
              </div>
            ) : (
              <div className="max-h-80 overflow-y-auto divide-y divide-[#dfe7f0] border border-[#dfe7f0] rounded-lg">
                {filteredCases.map((rec) => {
                  const selected = editingId === rec.id;
                  return (
                    <div
                      key={rec.id}
                      className={`p-3 transition-colors ${
                        selected ? 'bg-[#f3f6fb]' : 'bg-white hover:bg-[#f3f6fb]/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleLoadCase(rec)}
                          className="text-left flex-1 min-w-0"
                        >
                          <div className="font-mono text-xs font-bold text-[#142b4a] tabular-nums">
                            {rec.caseRef}
                          </div>
                          <div className="text-xs font-medium text-slate-800 truncate mt-0.5">
                            {rec.department}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 truncate">
                            {rec.status} · {rec.officeType}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCase(rec.id, rec.caseRef)}
                          aria-label={language === 'my' ? `အမှု ${rec.caseRef} ကို ဖျက်ရန်` : `Delete case ${rec.caseRef}`}
                          className="min-h-[36px] min-w-[36px] rounded-md flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Functional Role Duties & Authority Boundary */}
          <div className="rounded-xl border border-[#dfe7f0] bg-white p-5 space-y-3">
            <div className="text-xs text-[#27658c] font-semibold">
              {language === 'my'
                ? 'လက်ရှိလုပ်ငန်းတာဝန်နှင့် ကန့်သတ်ချက်'
                : 'Selected Functional Role & Boundary'}
            </div>
            <h3 className="text-base font-bold text-[#142b4a] text-balance">
              {language === 'my' ? roleDef.titleMy : roleDef.titleEn}
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              {language === 'my' ? roleDef.summaryMy : roleDef.summaryEn}
            </p>
            <div className="rounded-lg border border-[#d1a64b]/50 bg-[#fdf8ec] p-3 text-xs text-slate-800">
              <span className="font-bold text-[#142b4a]">
                {language === 'my' ? 'တာဝန်ကန့်သတ်ချက် — ' : 'Boundary: '}
              </span>
              {language === 'my' ? roleDef.boundaryMy : roleDef.boundaryEn}
            </div>
            <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
              {(language === 'my' ? roleDef.tasksMy : roleDef.tasksEn).map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        </aside>

        {/* Main Workspace: Case Form + Checklists + Escalations + Drafts */}
        <div className="@3xl:col-span-8 space-y-6">
          <div className="rounded-xl border border-[#dfe7f0] bg-white p-4 @2xl:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dfe7f0] pb-4">
              <div>
                <h2 className="text-lg font-bold text-[#142b4a]">
                  {editingId
                    ? language === 'my'
                      ? `အမှုပြင်ဆင်စစ်ဆေးခြင်း — ${caseRef}`
                      : `Editing Case — ${caseRef}`
                    : language === 'my'
                      ? 'အမှုအသစ် စစ်ဆေးလက်ခံစားပွဲ'
                      : 'New Case Intake & Document Audit'}
                </h2>
                <p className="text-xs text-[#27658c] mt-0.5 font-medium">
                  {language === 'my' ? service.departmentMy : service.departmentEn} ·{' '}
                  {language === 'my' ? service.titleMy : service.titleEn}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[40px] rounded-lg border border-[#dfe7f0] bg-[#f3f6fb] px-3 py-1.5 text-xs font-semibold text-[#142b4a] hover:border-[#27658c] inline-flex items-center gap-1.5"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{language === 'my' ? 'ပုံနှိပ်ရန်' : 'Print'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveCase}
                  disabled={saving}
                  className="min-h-[40px] rounded-lg bg-[#142b4a] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1e4569] border-b-2 border-[#d1a64b] disabled:opacity-60 inline-flex items-center gap-1.5"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {saving
                      ? language === 'my'
                        ? 'သိမ်းနေသည်...'
                        : 'Saving...'
                      : editingId
                        ? language === 'my'
                          ? 'ပြင်ဆင်သိမ်းဆည်းမည်'
                          : 'Update Case'
                        : language === 'my'
                          ? 'သိမ်းဆည်းမည်'
                          : 'Save Case'}
                  </span>
                </button>
              </div>
            </div>

            {feedback && (
              <div
                className={`rounded-lg border p-3 text-xs font-medium ${
                  feedback.type === 'ok'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-rose-300 bg-rose-50 text-rose-800'
                }`}
              >
                {feedback.text}
              </div>
            )}

            {/* Metadata Inputs (Strictly separating Functional Role vs Official Post Title) */}
            <div className="grid gap-4 @2xl:grid-cols-2">
              <div>
                <label htmlFor="cd-ref" className="block text-xs font-semibold text-[#142b4a] mb-1">
                  {language === 'my'
                    ? 'အမည်မဖော်ပြသော အမှုအညွှန်းနံပါတ် *'
                    : 'Anonymous Case Reference *'}
                </label>
                <input
                  id="cd-ref"
                  type="text"
                  value={caseRef}
                  onChange={(e) => setCaseRef(e.target.value)}
                  placeholder={
                    language === 'my'
                      ? 'ဥပမာ - TSP-2026-0142 (မှတ်ပုံတင်/အမည် မထည့်ရ)'
                      : 'e.g. TSP-2026-0142 (No NRC/Name)'
                  }
                  className="w-full min-h-[44px] rounded-lg border border-[#dfe7f0] px-3 py-2 text-sm font-mono focus:border-[#142b4a] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="cd-service" className="block text-xs font-semibold text-[#142b4a] mb-1">
                  {language === 'my' ? 'ဌာန / ဝန်ဆောင်မှုအမျိုးအစား' : 'Department / Service Category'}
                </label>
                <select
                  id="cd-service"
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value as ServiceId)}
                  className="w-full min-h-[44px] rounded-lg border border-[#dfe7f0] bg-white px-3 py-2 text-sm focus:border-[#142b4a] focus:outline-none"
                >
                  {Object.values(CASE_SERVICES).map((srv) => (
                    <option key={srv.id} value={srv.id}>
                      {language === 'my'
                        ? `${srv.titleMy} (${srv.departmentMy})`
                        : `${srv.titleEn} (${srv.departmentEn})`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="cd-role" className="block text-xs font-semibold text-[#142b4a] mb-1">
                  {language === 'my'
                    ? 'လုပ်ငန်းခွင် တာဝန်ခွဲဝေမှု (လဝက ရာထူးအလိုက်)'
                    : 'Operational Duty Role (MIP Workflow)'}
                </label>
                <select
                  id="cd-role"
                  value={functionalRole}
                  onChange={(e) => setFunctionalRole(e.target.value as FunctionalRoleId)}
                  className="w-full min-h-[44px] rounded-lg border border-[#dfe7f0] bg-white px-3 py-2 text-sm focus:border-[#142b4a] focus:outline-none"
                >
                  {Object.values(FUNCTIONAL_ROLES).map((r) => (
                    <option key={r.id} value={r.id}>
                      {language === 'my' ? r.titleMy : r.titleEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="cd-post" className="block text-xs font-semibold text-[#142b4a] mb-1">
                  {language === 'my'
                    ? 'မြန်မာ လဝက တရားဝင် ရာထူးအဆင့် (ခန့်အပ်စာအတိုင်း)'
                    : 'Official Myanmar MIP Rank (HR Confirmed)'}
                </label>
                <input
                  id="cd-post"
                  type="text"
                  list="mip-official-ranks-desk"
                  value={officialPostTitle}
                  onChange={(e) => setOfficialPostTitle(e.target.value)}
                  placeholder={
                    language === 'my'
                      ? 'ဥပမာ - ဒုတိယ လဝကမှူး / ဦးစီးအရာရှိ'
                      : 'e.g. Deputy Immigration Officer / Staff Officer'
                  }
                  className="w-full min-h-[44px] rounded-lg border border-[#dfe7f0] px-3 py-2 text-sm focus:border-[#142b4a] focus:outline-none"
                />
                <datalist id="mip-official-ranks-desk">
                  {OFFICIAL_MIP_RANKS.map((rank) => (
                    <option key={rank.id} value={rank.titleMy}>
                      {`${rank.tierMy} — ${rank.titleEn}`}
                    </option>
                  ))}
                </datalist>
              </div>

              <div>
                <label htmlFor="cd-office" className="block text-xs font-semibold text-[#142b4a] mb-1">
                  {language === 'my' ? 'ရုံးအမျိုးအစား' : 'Office Type'}
                </label>
                <select
                  id="cd-office"
                  value={officeType}
                  onChange={(e) => setOfficeType(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-[#dfe7f0] bg-white px-3 py-2 text-sm focus:border-[#142b4a] focus:outline-none"
                >
                  {OFFICE_TYPES.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="cd-status" className="block text-xs font-semibold text-[#142b4a] mb-1">
                  {language === 'my' ? 'အမှုအခြေအနေ' : 'Case Status'}
                </label>
                <select
                  id="cd-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-[#dfe7f0] bg-white px-3 py-2 text-sm focus:border-[#142b4a] focus:outline-none"
                >
                  {CASE_STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="@2xl:col-span-2">
                <label htmlFor="cd-section" className="block text-xs font-semibold text-[#142b4a] mb-1">
                  {language === 'my' ? 'ဌာနခွဲ / တာဝန်ကျစားပွဲ' : 'Section / Desk'}
                </label>
                <input
                  id="cd-section"
                  type="text"
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  placeholder={language === 'my' ? 'ဥပမာ - နိုင်ငံသားစိစစ်ရေးဌာနခွဲ' : 'e.g. Citizenship Intake Branch'}
                  className="w-full min-h-[44px] rounded-lg border border-[#dfe7f0] px-3 py-2 text-sm focus:border-[#142b4a] focus:outline-none"
                />
              </div>
            </div>

            {/* Service SOP Caveat */}
            <div className="rounded-lg border border-[#d1a64b]/50 bg-[#fdf8ec] p-3.5 text-xs text-slate-800 leading-relaxed">
              <span className="font-bold text-[#142b4a]">
                {language === 'my' ? 'လုပ်ထုံးလုပ်နည်း အတည်ပြုချက် လိုအပ်မှု — ' : 'SOP Verification Note: '}
              </span>
              {language === 'my' ? service.noteMy : service.noteEn}
            </div>

            {/* Intake Questions */}
            <div className="space-y-3 pt-2">
              <h3 className="text-sm font-bold text-[#142b4a]">
                {language === 'my' ? '၁။ မေးမြန်းစစ်ဆေးရမည့် အချက်များ' : '1. Intake Verification Questions'}
              </h3>
              <div className="divide-y divide-[#dfe7f0] rounded-lg border border-[#dfe7f0]">
                {service.questions.map((q, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col gap-2 p-3 @2xl:flex-row @2xl:items-center @2xl:justify-between"
                  >
                    <span className="text-xs @2xl:text-sm text-slate-800">
                      <span className="font-mono tabular-nums text-[#27658c] mr-1.5">{idx + 1}.</span>
                      {q}
                    </span>
                    <select
                      aria-label={language === 'my' ? `မေးခွန်း ${idx + 1} အဖြေ` : `Answer for intake question ${idx + 1}`}
                      value={questionAnswers[idx] || QUESTION_ANSWERS[0]}
                      onChange={(e) =>
                        setQuestionAnswers((prev) => ({ ...prev, [idx]: e.target.value }))
                      }
                      className="min-h-[40px] rounded-md border border-[#dfe7f0] bg-white px-2.5 py-1.5 text-xs font-medium @2xl:w-48 shrink-0"
                    >
                      {QUESTION_ANSWERS.map((ans) => (
                        <option key={ans} value={ans}>
                          {ans}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Document Checklist */}
            <div className="space-y-3 pt-2">
              <h3 className="text-sm font-bold text-[#142b4a]">
                {language === 'my' ? '၂။ စာရွက်စာတမ်း စစ်ဆေးမှုစာရင်း' : '2. Document Checklist'}
              </h3>
              <div className="divide-y divide-[#dfe7f0] rounded-lg border border-[#dfe7f0]">
                {service.docs.map(([docName, docSource], idx) => (
                  <div
                    key={idx}
                    className="flex flex-col gap-2 p-3 @2xl:flex-row @2xl:items-center @2xl:justify-between"
                  >
                    <div>
                      <div className="text-xs @2xl:text-sm font-medium text-slate-900">
                        <span className="font-mono tabular-nums text-[#27658c] mr-1.5">{idx + 1}.</span>
                        {docName}
                      </div>
                      <div className="text-xs text-slate-500 pl-4">{docSource}</div>
                    </div>
                    <select
                      aria-label={language === 'my' ? `${docName} အခြေအနေ` : `Document status for ${docName}`}
                      value={docStatuses[idx] || DOC_STATUS_OPTIONS[0]}
                      onChange={(e) =>
                        setDocStatuses((prev) => ({ ...prev, [idx]: e.target.value }))
                      }
                      className="min-h-[40px] rounded-md border border-[#dfe7f0] bg-white px-2.5 py-1.5 text-xs font-medium @2xl:w-48 shrink-0"
                    >
                      {DOC_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Processing Steps & Escalations */}
            <div className="grid gap-4 @2xl:grid-cols-2 pt-2">
              <div className="rounded-lg border border-[#dfe7f0] bg-[#f3f6fb] p-4 space-y-2">
                <h3 className="text-xs font-bold text-[#142b4a]">
                  {language === 'my' ? 'ဆောင်ရွက်ရမည့် အဆင့်များ' : 'Standard Processing Steps'}
                </h3>
                <ol className="space-y-1.5 text-xs text-slate-700 list-decimal pl-4">
                  {service.steps.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ol>
              </div>
              <div className="rounded-lg border border-rose-200 bg-rose-50/50 p-4 space-y-2">
                <h3 className="text-xs font-bold text-rose-900">
                  {language === 'my' ? 'အထက်တင်ပြရမည့် အခြေအနေများ' : 'Mandatory Escalation Triggers'}
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-800 list-disc pl-4">
                  {service.escalations.map((e, idx) => (
                    <li key={idx}>{e}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Officer Notes & Next Action */}
            <div className="grid gap-4 @2xl:grid-cols-2 pt-2">
              <div>
                <label htmlFor="cd-issue" className="block text-xs font-semibold text-[#142b4a] mb-1">
                  {language === 'my' ? 'တွေ့ရှိချက် / အခက်အခဲ အကျဉ်းချုပ်' : 'Issue / Discrepancy Summary'}
                </label>
                <textarea
                  id="cd-issue"
                  rows={2}
                  value={issueSummary}
                  onChange={(e) => setIssueSummary(e.target.value)}
                  className="w-full rounded-lg border border-[#dfe7f0] p-2.5 text-xs focus:border-[#142b4a] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="cd-missing" className="block text-xs font-semibold text-[#142b4a] mb-1">
                  {language === 'my' ? 'လိုအပ်ချက် / ပြန်လည်တင်ပြရန်' : 'Missing Items Summary'}
                </label>
                <textarea
                  id="cd-missing"
                  rows={2}
                  value={missingSummary}
                  onChange={(e) => setMissingSummary(e.target.value)}
                  className="w-full rounded-lg border border-[#dfe7f0] p-2.5 text-xs focus:border-[#142b4a] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="cd-next" className="block text-xs font-semibold text-[#142b4a] mb-1">
                  {language === 'my' ? 'နောက်တစ်ဆင့် ဆောင်ရွက်ရန်' : 'Next Action'}
                </label>
                <textarea
                  id="cd-next"
                  rows={2}
                  value={nextAction}
                  onChange={(e) => setNextAction(e.target.value)}
                  className="w-full rounded-lg border border-[#dfe7f0] p-2.5 text-xs focus:border-[#142b4a] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="cd-notes" className="block text-xs font-semibold text-[#142b4a] mb-1">
                  {language === 'my' ? 'မှတ်စု (ကိုယ်ရေးအချက်အလက် မထည့်ရ)' : 'Desk Notes (No PII)'}
                </label>
                <textarea
                  id="cd-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-[#dfe7f0] p-2.5 text-xs focus:border-[#142b4a] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Live Generated Drafts: Missing Doc Notice & Supervisory Referral */}
          <div className="grid gap-6 @2xl:grid-cols-2">
            <div className="rounded-xl border border-[#dfe7f0] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#142b4a]">
                  {language === 'my' ? 'လိုအပ်ချက်အကြောင်းကြားစာ မူကြမ်း' : 'Missing Document Notice Draft'}
                </h3>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopyText('missing', missingDraft)}
                    className="min-h-[36px] rounded-md border border-[#dfe7f0] px-2.5 py-1 text-xs font-medium text-[#142b4a] hover:bg-[#f3f6fb] inline-flex items-center gap-1"
                  >
                    {copiedKey === 'missing' ? <Check className="h-3.5 w-3.5 text-[#168b88]" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>
                      {copiedKey === 'missing'
                        ? language === 'my'
                          ? 'ကူးယူပြီး'
                          : 'Copied'
                        : language === 'my'
                          ? 'မိတ္တူကူးရန်'
                          : 'Copy'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadTxt(`${caseRef || 'case'}-missing-notice.txt`, missingDraft)}
                    className="min-h-[36px] rounded-md border border-[#dfe7f0] px-2.5 py-1 text-xs font-medium text-[#142b4a] hover:bg-[#f3f6fb] inline-flex items-center gap-1"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{language === 'my' ? 'ဖိုင်ဒေါင်းလုဒ်' : 'TXT'}</span>
                  </button>
                </div>
              </div>
              <pre className="whitespace-pre-wrap rounded-lg border border-[#dfe7f0] bg-[#f3f6fb] p-3 text-xs text-slate-700 font-mono leading-relaxed max-h-60 overflow-y-auto">
                {missingDraft}
              </pre>
            </div>

            <div className="rounded-xl border border-[#dfe7f0] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#142b4a]">
                  {language === 'my' ? 'အထက်ရုံးတင်ပြစာ မူကြမ်း' : 'Supervisory Referral Draft'}
                </h3>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopyText('referral', referralDraft)}
                    className="min-h-[36px] rounded-md border border-[#dfe7f0] px-2.5 py-1 text-xs font-medium text-[#142b4a] hover:bg-[#f3f6fb] inline-flex items-center gap-1"
                  >
                    {copiedKey === 'referral' ? <Check className="h-3.5 w-3.5 text-[#168b88]" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>
                      {copiedKey === 'referral'
                        ? language === 'my'
                          ? 'ကူးယူပြီး'
                          : 'Copied'
                        : language === 'my'
                          ? 'မိတ္တူကူးရန်'
                          : 'Copy'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadTxt(`${caseRef || 'case'}-referral-draft.txt`, referralDraft)}
                    className="min-h-[36px] rounded-md border border-[#dfe7f0] px-2.5 py-1 text-xs font-medium text-[#142b4a] hover:bg-[#f3f6fb] inline-flex items-center gap-1"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{language === 'my' ? 'ဖိုင်ဒေါင်းလုဒ်' : 'TXT'}</span>
                  </button>
                </div>
              </div>
              <pre className="whitespace-pre-wrap rounded-lg border border-[#dfe7f0] bg-[#f3f6fb] p-3 text-xs text-slate-700 font-mono leading-relaxed max-h-60 overflow-y-auto">
                {referralDraft}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
