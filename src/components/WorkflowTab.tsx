import { useMemo, useState } from 'react';
import { Search, AlertTriangle, CheckSquare, Square, ArrowUpRight } from 'lucide-react';
import {
  WORKFLOWS,
  UNVERIFIED_INTERNAL_SOPS,
  RESEARCH_STATUS_NOTES,
} from '../data/workflowsData.ts';
import type { Language } from '../types.ts';

interface WorkflowTabProps {
  language: Language;
  onOpenInCaseDesk: (workflowId: string) => void;
}

const WORKFLOW_TO_SERVICE: Record<string, string> = {
  township: 'csc',
  duplicate: 'csc',
  household: 'household',
  eid: 'uid',
  passport: 'passport',
  airport: 'airport',
  border: 'border',
  seaport: 'seaport',
  foreigner: 'foreigner',
  hq: 'admin',
};

export default function WorkflowTab({ language, onOpenInCaseDesk }: WorkflowTabProps) {
  const [selectedId, setSelectedId] = useState<string>(WORKFLOWS[0].id);
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [checkedVerifications, setCheckedVerifications] = useState<Record<string, boolean>>({});

  const groups = useMemo(() => {
    const map = new Map<string, string>();
    for (const w of WORKFLOWS) {
      map.set(w.groupEn, language === 'my' ? w.groupMy : w.groupEn);
    }
    return Array.from(map.entries());
  }, [language]);

  const filteredWorkflows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WORKFLOWS.filter((w) => {
      if (groupFilter !== 'all' && w.groupEn !== groupFilter) return false;
      if (!q) return true;
      const hay = `${w.titleMy} ${w.titleEn} ${w.summaryMy} ${w.summaryEn} ${w.legal}`.toLowerCase();
      return hay.includes(q);
    });
  }, [groupFilter, searchQuery]);

  const current =
    filteredWorkflows.find((w) => w.id === selectedId) ||
    filteredWorkflows[0] ||
    WORKFLOWS[0];

  function toggleStep(idx: number) {
    const key = `${current.id}-step-${idx}`;
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function toggleCheck(idx: number) {
    const key = `${current.id}-chk-${idx}`;
    setCheckedVerifications((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <div className="space-y-8">
      {/* Critical Deadline / SOP Warning */}
      <div className="rounded-xl border border-[#d1a64b]/60 bg-[#fdf8ec] p-4 sm:p-5 text-xs sm:text-sm text-slate-800 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-[#9a6b13] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <div className="font-bold text-[#142b4a]">
            {language === 'my'
              ? 'အရေးကြီးသတိပေးချက် — နောက်ဆုံးရက်သတ်မှတ်ချက်နှင့် ရုံးတွင်းလုပ်ထုံးလုပ်နည်း'
              : 'SOP Verification Warning — Unconfirmed 31 Dec 2026 Deadline & Internal SOPs'}
          </div>
          <p className="leading-relaxed text-slate-700">
            {language === 'my'
              ? '၂၀၂၆ ဒီဇင်ဘာ ၃၁ ရက်နေ့ နောက်ဆုံးသတ်မှတ်ချက်ဟူသော သတင်းများအတွက် တရားဝင် ဝန်ကြီးဌာနညွှန်ကြားစာမူရင်းကို အများပြည်သူရင်းမြစ်တွင် အတည်မပြုနိုင်သေးပါ။ ၂၀၂၂ စက်တင်ဘာ ၂၈ ရက် ထုတ်ပြန်ချက်ဟောင်းကို လက်ရှိနောက်ဆုံးရက်အဖြစ် မသုံးပါနှင့်။ အောက်ပါအဆင့်အားလုံးကို ရုံးတွင်းတရားဝင်ညွှန်ကြားချက်ဖြင့် အတည်ပြုပြီးမှ လုပ်ဆောင်ပါ။'
              : 'No confirmed official Ministry circular establishes a universal 31 Dec 2026 cut-off for duplicate CSC or Form 66/6 cases. Never treat historical 2022 notices or social news summaries as binding deadlines without an official current Ministry circular.'}
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-xl border border-[#dfe7f0] bg-white p-4 @2xl:p-5 space-y-4">
        <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-center @2xl:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                language === 'my'
                  ? 'လုပ်ငန်းစဉ် ရှာရန် (ဥပမာ နိုင်ငံကူးလက်မှတ်၊ ကတ်ထပ်၊ လေဆိပ်)...'
                  : 'Search workflows (e.g. Passport, Duplicate, eStay, Airport)...'
              }
              className="w-full min-h-[44px] rounded-lg border border-[#dfe7f0] pl-9 pr-3 py-2 text-sm focus:border-[#142b4a] focus:outline-none"
            />
          </div>

          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label={language === 'my' ? 'ရုံးအမျိုးအစား ရွေးချယ်ရန်' : 'Office group filter'}
          >
            <button
              type="button"
              onClick={() => setGroupFilter('all')}
              className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                groupFilter === 'all'
                  ? 'bg-[#142b4a] text-white border border-[#d1a64b]'
                  : 'border border-[#dfe7f0] bg-[#f3f6fb] text-[#142b4a] hover:bg-slate-100'
              }`}
            >
              {language === 'my' ? `အားလုံး (${WORKFLOWS.length})` : `All (${WORKFLOWS.length})`}
            </button>
            {groups.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setGroupFilter(key)}
                className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  groupFilter === key
                    ? 'bg-[#142b4a] text-white border border-[#d1a64b]'
                    : 'border border-[#dfe7f0] bg-[#f3f6fb] text-[#142b4a] hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Workflow Grid Selector + Detail View */}
        <div className="grid gap-6 @3xl:grid-cols-12 pt-2">
          <div className="@3xl:col-span-4 space-y-2">
            {filteredWorkflows.length === 0 ? (
              <div className="rounded-lg border border-[#dfe7f0] p-4 text-xs text-slate-500">
                {language === 'my' ? 'ကိုက်ညီသော လုပ်ငန်းစဉ် မတွေ့ပါ။' : 'No matching workflows found.'}
              </div>
            ) : (
              filteredWorkflows.map((wf) => {
                const isSelected = wf.id === current.id;
                return (
                  <button
                    key={wf.id}
                    type="button"
                    onClick={() => setSelectedId(wf.id)}
                    className={`w-full text-left rounded-lg border p-3.5 transition-colors ${
                      isSelected
                        ? 'border-[#d1a64b] bg-[#142b4a] text-white'
                        : 'border-[#dfe7f0] bg-white text-[#142b4a] hover:bg-[#f3f6fb]'
                    }`}
                  >
                    <div
                      className={`text-xs mb-1 ${
                        isSelected ? 'text-[#f6d98e]' : 'text-[#27658c]'
                      }`}
                    >
                      {language === 'my' ? wf.groupMy : wf.groupEn}
                    </div>
                    <div className="text-sm font-bold leading-snug">
                      {language === 'my' ? wf.titleMy : wf.titleEn}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="@3xl:col-span-8 space-y-5">
            <div className="rounded-xl border border-[#dfe7f0] bg-[#f3f6fb]/70 p-4 @2xl:p-5 space-y-4">
              <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-start @2xl:justify-between border-b border-[#dfe7f0] pb-4">
                <div className="space-y-1">
                  <div className="text-xs text-[#27658c] font-semibold">
                    {language === 'my' ? current.groupMy : current.groupEn} ·{' '}
                    {language === 'my' ? current.statusMy : current.statusEn}
                  </div>
                  <h2 className="text-xl font-bold text-[#142b4a]">
                    {language === 'my' ? current.titleMy : current.titleEn}
                  </h2>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {language === 'my' ? current.summaryMy : current.summaryEn}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenInCaseDesk(WORKFLOW_TO_SERVICE[current.id] || 'csc')}
                  className="min-h-[40px] rounded-lg bg-[#142b4a] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1e4569] border-b-2 border-[#d1a64b] whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
                >
                  <span>{language === 'my' ? 'အမှုစီမံခန့်ခွဲမှုစားပွဲတွင် ဖွင့်ရန်' : 'Open in Case Desk'}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              {/* Interactive Step-by-Step Checklist */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-bold text-[#142b4a]">
                  {language === 'my' ? 'လုပ်ငန်းစဉ် အဆင့်ဆင့် (စစ်ဆေးမှတ်သားရန်)' : 'Step-by-Step Procedure'}
                </h3>
                <div className="space-y-2">
                  {current.steps.map(([stepTitle, stepDetail], idx) => {
                    const checked = Boolean(checkedSteps[`${current.id}-step-${idx}`]);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleStep(idx)}
                        className={`w-full text-left rounded-lg border p-3.5 transition-colors flex items-start gap-3 ${
                          checked
                            ? 'border-[#168b88] bg-emerald-50/60'
                            : 'border-[#dfe7f0] bg-white hover:bg-[#f3f6fb]'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="h-4 w-4 text-[#168b88] mt-0.5 shrink-0" />
                        ) : (
                          <Square className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                        )}
                        <div className="space-y-1">
                          <div className="text-sm font-bold text-[#142b4a]">
                            <span className="font-mono tabular-nums text-[#27658c] mr-1.5">
                              {String(idx + 1).padStart(2, '0')}.
                            </span>
                            {stepTitle}
                          </div>
                          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                            {stepDetail}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Verification Checklist & Escalation Triggers */}
              <div className="grid gap-4 @2xl:grid-cols-2">
                <div className="rounded-lg border border-[#dfe7f0] bg-white p-4 space-y-2.5">
                  <h3 className="text-xs font-bold text-[#142b4a]">
                    {language === 'my' ? 'စစ်ဆေးပြီးစီးမှု စာရင်း' : 'Verification Checklist'}
                  </h3>
                  <div className="space-y-1.5">
                    {current.check.map((item, idx) => {
                      const done = Boolean(checkedVerifications[`${current.id}-chk-${idx}`]);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => toggleCheck(idx)}
                          className="w-full text-left flex items-start gap-2 rounded py-1 text-xs text-slate-700 hover:text-[#142b4a]"
                        >
                          {done ? (
                            <CheckSquare className="h-3.5 w-3.5 text-[#168b88] mt-0.5 shrink-0" />
                          ) : (
                            <Square className="h-3.5 w-3.5 text-slate-400 mt-0.5 shrink-0" />
                          )}
                          <span className={done ? 'line-through text-slate-500' : ''}>{item}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-lg border border-rose-200 bg-rose-50/50 p-4 space-y-2.5">
                  <h3 className="text-xs font-bold text-rose-900">
                    {language === 'my' ? 'အထက်အဆင့် တင်ပြရမည့်အချက်များ' : 'Escalation Triggers'}
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-800 list-disc pl-4">
                    {current.escalate.map((esc, idx) => (
                      <li key={idx}>{esc}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Legal Basis & SOP Caveat */}
              <div className="rounded-lg border border-[#dfe7f0] bg-white p-4 space-y-2 text-xs">
                <div>
                  <span className="font-bold text-[#142b4a]">
                    {language === 'my' ? 'ဥပဒေနှင့် ထုတ်ပြန်ချက် အကိုးအကား — ' : 'Legal & Notice Basis: '}
                  </span>
                  <span className="text-slate-700">{current.legal}</span>
                </div>
                <div className="text-slate-800 bg-[#fdf8ec] border border-[#d1a64b]/60 rounded-md p-2.5">
                  <span className="font-bold text-[#142b4a]">
                    {language === 'my' ? 'တရားဝင်လုပ်ထုံးလုပ်နည်း အတည်ပြုရန် မှတ်ချက် — ' : 'Official SOP Confirmation Required: '}
                  </span>
                  {current.caveat}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Unverified Internal SOPs Register & Research Status Notes */}
      <section className="grid gap-6 @3xl:grid-cols-2">
        <div className="rounded-xl border border-[#dfe7f0] bg-white p-6 space-y-3">
          <h2 className="text-base font-bold text-[#142b4a]">
            {language === 'my'
              ? 'တရားဝင် ဝန်ကြီးဌာန လုပ်ထုံးလုပ်နည်းဖြင့် အတည်ပြုရန် လိုအပ်နေသေးသည့် အချက်များ'
              : 'Information Requiring Official Ministry SOP Confirmation'}
          </h2>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-700 list-disc pl-5">
            {UNVERIFIED_INTERNAL_SOPS.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-[#dfe7f0] bg-white p-6 space-y-3">
          <h2 className="text-base font-bold text-[#142b4a]">
            {language === 'my'
              ? 'ရင်းမြစ်စစ်ဆေးမှုနှင့် ရက်စွဲမှတ်တမ်း'
              : 'Public Source Scope & Currency Notes'}
          </h2>
          <dl className="divide-y divide-[#dfe7f0] text-xs sm:text-sm">
            {RESEARCH_STATUS_NOTES.map((note) => (
              <div key={note.label} className="py-2.5">
                <dt className="font-bold text-[#142b4a]">
                  {language === 'my' ? note.labelMy || note.label : note.label}
                </dt>
                <dd className="text-slate-600 mt-0.5">
                  {language === 'my' ? note.detailMy || note.detail : note.detail}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </div>
  );
}
