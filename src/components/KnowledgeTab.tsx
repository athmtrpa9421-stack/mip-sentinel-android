import { useState, useMemo } from 'react';
import {
  ExternalLink,
  Building2,
  Landmark,
  ShieldAlert,
  CheckCircle2,
  Sparkles,
  BookOpen,
  Search,
  Scale,
  Fingerprint,
  Home,
  BarChart3,
  Moon,
  ShieldCheck,
  Globe,
  BellRing,
  Copy,
  Check,
  FileText,
  BadgeCheck,
  Calendar,
  Layers,
  Award,
  ChevronUp,
  ChevronDown,
  ChevronsUp,
  ChevronsDown,
} from 'lucide-react';
import BrandLogo from './BrandLogo.tsx';
import { FUNCTIONAL_ROLES, OFFICIAL_MIP_RANKS } from '../data/caseDeskData.ts';
import {
  BLUEPRINT_MODULES,
  HISTORY_TIMELINE,
  KNOWLEDGE_ARTICLES,
  MINISTRY_DEPARTMENTS,
} from '../data/learningData.ts';
import type { FunctionalRoleId, KnowledgeArticle, Language } from '../types.ts';

interface KnowledgeTabProps {
  language: Language;
  onNavigateTab: (tab: 'ai' | 'casedesk' | 'workflows' | 'laws' | 'learning') => void;
  casesCount: number;
  lawsCount: number;
  lawFavoritesCount: number;
  completedWeeksCount: number;
  studyNotesCount: number;
}

type DashboardSectionKey = 'overview' | 'modules' | 'roles' | 'departments' | 'timeline';

const DEFAULT_COLLAPSED_STATE: Record<DashboardSectionKey, boolean> = {
  overview: false,
  modules: false,
  roles: false,
  departments: false,
  timeline: false,
};

const PORTAL_LINKS = [
  {
    labelMy: 'လူဝင်မှုကြီးကြပ်ရေးနှင့် ပြည်သူ့အင်အားဝန်ကြီးဌာန (MIP)',
    labelEn: 'Ministry of Immigration & Population (MIP)',
    url: 'https://www.mip.gov.mm',
  },
  {
    labelMy: 'ပြည်သူ့အင်အားဦးစီးဌာန (သန်းခေါင်စာရင်း)',
    labelEn: 'Department of Population (DOP / Census)',
    url: 'https://www.dop.gov.mm',
  },
  {
    labelMy: 'ပြန်ကြားရေးဝန်ကြီးဌာန (တရားဝင်အသိပေးချက်များ)',
    labelEn: 'Ministry of Information (MOI Notices)',
    url: 'https://www.moi.gov.mm',
  },
  {
    labelMy: 'သမ္မတရုံး / ကာကွယ်ရေးနှင့်လုံခြုံရေးကောင်စီ ထုတ်ပြန်ချက်များ',
    labelEn: 'Office of the President / NDSC Announcements',
    url: 'https://presoffministry.gov.mm',
  },
  {
    labelMy: 'တရားဝင် မြန်မာအွန်လိုင်းဗီဇာစနစ် (eVisa)',
    labelEn: 'Official Myanmar eVisa Portal',
    url: 'https://evisa.moip.gov.mm/',
  },
  {
    labelMy: 'တရားဝင် မြန်မာနေထိုင်ခွင့်သက်တမ်းတိုးစနစ် (eStay)',
    labelEn: 'Official Myanmar eStay Portal',
    url: 'https://estay.moip.gov.mm/',
  },
];

const MODULE_ICONS: Record<string, React.ElementType> = {
  Landmark,
  BarChart3,
  Home,
  Scale,
  Fingerprint,
  Sparkles,
  Moon,
  ShieldCheck,
  Globe,
  BellRing,
};

export default function KnowledgeTab({
  language,
  onNavigateTab,
  casesCount,
  lawsCount,
  lawFavoritesCount,
  completedWeeksCount,
  studyNotesCount,
}: KnowledgeTabProps) {
  const [selectedRole, setSelectedRole] = useState<FunctionalRoleId>('reception');
  const roleDef = FUNCTIONAL_ROLES[selectedRole];

  // 10-Module Blueprint Encyclopedia State
  const [selectedModuleId, setSelectedModuleId] = useState<string>('mod-01');
  const [moduleSearch, setModuleSearch] = useState<string>('');
  const [fontSize, setFontSize] = useState<'sm' | 'base' | 'lg'>('base');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Collapsible Dashboard Section State (persisted)
  const [collapsedSections, setCollapsedSections] = useState<Record<DashboardSectionKey, boolean>>(() => {
    try {
      const saved = localStorage.getItem('mip_dashboard_sections_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<Record<DashboardSectionKey, boolean>>;
        return { ...DEFAULT_COLLAPSED_STATE, ...parsed };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_COLLAPSED_STATE;
  });

  function persistSections(next: Record<DashboardSectionKey, boolean>) {
    setCollapsedSections(next);
    try {
      localStorage.setItem('mip_dashboard_sections_v1', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }

  function toggleSection(key: DashboardSectionKey) {
    persistSections({
      ...collapsedSections,
      [key]: !collapsedSections[key],
    });
  }

  function setAllSections(collapse: boolean) {
    persistSections({
      overview: collapse,
      modules: collapse,
      roles: collapse,
      departments: collapse,
      timeline: collapse,
    });
  }

  const allCollapsed = Object.values(collapsedSections).every(Boolean);
  const collapsedCount = Object.values(collapsedSections).filter(Boolean).length;

  const selectedModule = useMemo(() => {
    return BLUEPRINT_MODULES.find((m) => m.id === selectedModuleId) || BLUEPRINT_MODULES[0];
  }, [selectedModuleId]);

  const activeArticle = useMemo(() => {
    return (
      KNOWLEDGE_ARTICLES.find((a) => a.moduleId === selectedModuleId) || KNOWLEDGE_ARTICLES[0]
    );
  }, [selectedModuleId]);

  const filteredModules = useMemo(() => {
    const q = moduleSearch.trim().toLowerCase();
    if (!q) return BLUEPRINT_MODULES;
    return BLUEPRINT_MODULES.filter(
      (m) =>
        m.titleMy.toLowerCase().includes(q) ||
        m.titleEn.toLowerCase().includes(q) ||
        m.descriptionMy.toLowerCase().includes(q) ||
        m.topicsMy.some((t) => t.toLowerCase().includes(q))
    );
  }, [moduleSearch]);

  const handleCopyCitation = (article: KnowledgeArticle) => {
    const citation = `${article.titleMy} [${article.verificationStatus}]\nအကိုးအကား: ${article.sourceOrg} · ${article.documentRef} (${article.publicationDate})\nသက်ဆိုင်ရာဥပဒေ: ${article.applicableLaw || 'MIP Guidelines'}`;
    navigator.clipboard.writeText(citation);
    setCopiedId(article.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-4 @3xl:space-y-5">
      {/* Master Collapsible Dashboard Control Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#dfe7f0] bg-white px-4 py-3 shadow-2xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo className="h-7 w-7 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold text-[#142b4a] truncate">
              {language === 'my' ? 'ပင်မ Dashboard အကွက်များ' : 'Collapsible Dashboard Layout'}
            </div>
            <div className="text-[11px] text-slate-500 font-mono tabular-nums truncate">
              {BLUEPRINT_MODULES.length} Mod · {lawsCount} Laws · {casesCount} Cases · {completedWeeksCount}/8
              {collapsedCount > 0 && ` · ${collapsedCount}/5 folded`}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setAllSections(true)}
            disabled={allCollapsed}
            className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-[#dfe7f0] bg-[#f8fafc] px-2.5 py-1 text-[11px] font-semibold text-[#142b4a] hover:bg-[#eef3f9] disabled:opacity-45 transition-colors"
          >
            <ChevronsUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{language === 'my' ? 'အားလုံးခေါက်သိမ်း' : 'Collapse All'}</span>
          </button>
          <button
            type="button"
            onClick={() => setAllSections(false)}
            disabled={collapsedCount === 0}
            className="min-h-[34px] inline-flex items-center gap-1 rounded-lg bg-[#142b4a] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1e4569] disabled:opacity-45 transition-colors"
          >
            <ChevronsDown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{language === 'my' ? 'အားလုံးဖြန့်ကြည့်' : 'Expand All'}</span>
          </button>
        </div>
      </div>

      {/* PANEL 00: Dashboard KPI Summary Strip + Primary Overview Hero */}
      <section className="rounded-2xl border border-[#dfe7f0] bg-white overflow-hidden shadow-2xs">
        <button
          type="button"
          onClick={() => toggleSection('overview')}
          aria-expanded={!collapsedSections.overview}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left bg-[#f8fafc] hover:bg-[#f0f5fb] transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Layers className="h-4 w-4 text-[#27658c] shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-bold text-[#142b4a] truncate">
              {language === 'my'
                ? '၀၀။ ပင်မစားပွဲ ကိန်းဂဏန်းများနှင့် စနစ်အနှစ်ချုပ်'
                : '00. Live Dashboard KPIs & System Overview'}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#27658c] shrink-0">
            <span>
              {collapsedSections.overview
                ? language === 'my' ? 'ဖြန့်ရန်' : 'Expand'
                : language === 'my' ? 'ခေါက်သိမ်းရန်' : 'Collapse'}
            </span>
            {collapsedSections.overview ? (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
        </button>

        {!collapsedSections.overview && (
          <div className="p-4 @2xl:p-6 space-y-5 border-t border-[#dfe7f0]">
            {/* Live Dashboard KPI Summary Strip */}
            <div
              aria-label={language === 'my' ? 'ပင်မစားပွဲ အနှစ်ချုပ်ကိန်းဂဏန်းများ' : 'Dashboard Summary Metrics'}
              className="grid grid-cols-2 gap-3 @2xl:grid-cols-4 @2xl:gap-4"
            >
              <button
                type="button"
                onClick={() => {
                  if (collapsedSections.modules) toggleSection('modules');
                }}
                className="text-left rounded-xl border border-[#dfe7f0] bg-[#f8fafc] p-3.5 @2xl:p-4 transition-colors hover:border-[#27658c] flex flex-col justify-between gap-2 min-w-0"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                  <span className="font-medium truncate">
                    {language === 'my' ? 'အော့ဖ်လိုင်း မော်ဂျူး' : 'Offline Modules'}
                  </span>
                  <BookOpen className="h-4 w-4 text-[#27658c] shrink-0" aria-hidden="true" />
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xl @2xl:text-2xl font-bold font-mono tabular-nums text-[#142b4a]">
                    {BLUEPRINT_MODULES.length}
                  </span>
                  <span className="text-[11px] text-slate-500 truncate">
                    {language === 'my' ? 'ဖတ်ရှုနိုင်' : 'Ready'}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('laws')}
                className="text-left rounded-xl border border-[#dfe7f0] bg-[#f8fafc] p-3.5 @2xl:p-4 transition-colors hover:border-[#27658c] flex flex-col justify-between gap-2 min-w-0"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                  <span className="font-medium truncate">
                    {language === 'my' ? 'ဥပဒေ မှတ်တမ်း' : 'Legal Acts'}
                  </span>
                  <Scale className="h-4 w-4 text-[#27658c] shrink-0" aria-hidden="true" />
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xl @2xl:text-2xl font-bold font-mono tabular-nums text-[#142b4a]">
                    {lawsCount}
                  </span>
                  <span className="text-[11px] text-slate-500 truncate tabular-nums">
                    {language === 'my' ? `မှတ်သား ${lawFavoritesCount}` : `${lawFavoritesCount} starred`}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('casedesk')}
                className="text-left rounded-xl border border-[#dfe7f0] bg-[#f8fafc] p-3.5 @2xl:p-4 transition-colors hover:border-[#27658c] flex flex-col justify-between gap-2 min-w-0"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                  <span className="font-medium truncate">
                    {language === 'my' ? 'သိမ်းဆည်း အမှုတွဲ' : 'Saved Cases'}
                  </span>
                  <Layers className="h-4 w-4 text-[#27658c] shrink-0" aria-hidden="true" />
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xl @2xl:text-2xl font-bold font-mono tabular-nums text-[#142b4a]">
                    {casesCount}
                  </span>
                  <span className="text-[11px] text-slate-500 truncate">
                    {language === 'my' ? 'Cloud Sync' : 'Cloud Sync'}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('learning')}
                className="text-left rounded-xl border border-[#dfe7f0] bg-[#f8fafc] p-3.5 @2xl:p-4 transition-colors hover:border-[#27658c] flex flex-col justify-between gap-2 min-w-0"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                  <span className="font-medium truncate">
                    {language === 'my' ? 'သင်ရိုး ပြီးစီးမှု' : 'Study Progress'}
                  </span>
                  <Award className="h-4 w-4 text-[#9a6b13] shrink-0" aria-hidden="true" />
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xl @2xl:text-2xl font-bold font-mono tabular-nums text-[#142b4a]">
                    {completedWeeksCount}/8
                  </span>
                  <span className="text-[11px] text-slate-500 truncate tabular-nums">
                    {language === 'my' ? `မှတ်စု ${studyNotesCount}` : `${studyNotesCount} notes`}
                  </span>
                </div>
              </button>
            </div>

            {/* Primary Overview Hero */}
            <div className="rounded-2xl border border-[#d1a64b]/60 bg-gradient-to-r from-[#142b4a] via-[#1b385e] to-[#27658c] p-5 @2xl:p-7 text-white shadow-sm">
              <div className="grid gap-5 @3xl:grid-cols-12 @3xl:items-stretch">
                <div className="@3xl:col-span-8 flex flex-col justify-between space-y-4 min-w-0">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <BrandLogo className="h-10 w-10 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold tracking-wider text-[#f6d98e] uppercase">
                          MIP SENTINEL
                        </div>
                        <div className="text-xs text-slate-200 font-medium tracking-tight">
                          Architected by Aung Thu Hein
                        </div>
                      </div>
                    </div>
                    <h1 className="text-xl @2xl:text-3xl font-bold tracking-tight text-white leading-snug text-balance">
                      {language === 'my'
                        ? 'MIP SENTINEL — လဝက ဥပဒေ၊ ဉာဏ်ရည်မြင့် AI နှင့် စီမံခန့်ခွဲမှု စနစ်'
                        : 'MIP SENTINEL — Sovereign Immigration Intelligence & Legal Platform'}
                    </h1>
                    <p className="text-xs @2xl:text-sm text-slate-200 leading-relaxed max-w-3xl">
                      {language === 'my'
                        ? 'အင်တာနက်မရှိချိန်တွင်လည်း အပြည့်အစုံဖတ်ရှုနိုင်သော အော့ဖ်လိုင်း မော်ဂျူး (၁၀) မျိုး၊ ၁၈၆၄ မှ ၂၀၂၆ ဥပဒေများ၊ စမတ် AI အမှုစိစစ်ရေးမှူးနှင့် အမှုတွဲစီမံခန့်ခွဲမှု စားပွဲ။'
                        : 'Offline-first 10-module knowledge encyclopedia, 1864–2026 legal compendiums, Smart AI case triage, and PII-safe case workspace.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onNavigateTab('ai')}
                      className="min-h-[44px] rounded-xl bg-[#d1a64b] px-4 @2xl:px-5 py-2.5 text-xs @2xl:text-sm font-bold text-[#142b4a] transition-colors hover:bg-[#e1ba62] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      <span>{language === 'my' ? 'စမတ် AI စမ်းသပ်မည်' : 'Smart AI'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateTab('casedesk')}
                      className="min-h-[44px] rounded-xl border border-white/30 bg-white/10 px-4 @2xl:px-5 py-2.5 text-xs @2xl:text-sm font-semibold text-white transition-colors hover:bg-white/20 inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                    >
                      <Layers className="h-4 w-4" aria-hidden="true" />
                      <span>{language === 'my' ? 'အမှုစီမံခန့်ခွဲမှု စားပွဲ' : 'Case Desk'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateTab('learning')}
                      className="min-h-[44px] rounded-xl border border-white/30 bg-white/10 px-4 @2xl:px-5 py-2.5 text-xs @2xl:text-sm font-semibold text-white transition-colors hover:bg-white/20 inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                    >
                      <Award className="h-4 w-4 text-[#f6d98e]" aria-hidden="true" />
                      <span>{language === 'my' ? 'အရည်အချင်းစစ်' : 'Competency'}</span>
                    </button>
                  </div>
                </div>

                {/* Right: Readiness Summary */}
                <div className="@3xl:col-span-4 rounded-xl border border-[#d1a64b]/50 bg-black/25 p-4 @2xl:p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#f6d98e]">
                      <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {language === 'my'
                          ? 'စနစ်အဆင်သင့်ဖြစ်မှုနှင့် လုံခြုံရေးအခြေအနေ'
                          : 'System Readiness & Security Status'}
                      </span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-200 leading-relaxed">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        <span>{language === 'my' ? 'PII Guard & Gmail Auth (Active)' : 'PII Guard & Gmail Auth: Active'}</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        <span>{language === 'my' ? 'အော့ဖ်လိုင်း စာဖတ်ဒေတာဘေ့စ် (အင်တာနက်မလို)' : 'Offline Local Database: Ready'}</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        <span>{language === 'my' ? 'အမှုစိစစ်ဆုံးဖြတ်ချက် လေ့ကျင့်ခန်း ၅ ခု' : '5 Practical Scenarios: Loaded'}</span>
                      </li>
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('casedesk')}
                    className="min-h-[40px] w-full rounded-lg bg-[#d1a64b] px-3 py-2 text-xs font-bold text-[#142b4a] hover:bg-[#e1ba62] transition shadow-xs"
                  >
                    {language === 'my'
                      ? 'အမှုတွဲစီမံခန့်ခွဲမှု စားပွဲသို့ သွားရန်'
                      : 'Open Case Desk'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* PANEL 01: 10 BLUEPRINT MODULES & OFFLINE KNOWLEDGE READER */}
      <section
        id="mip-offline-reader"
        className="rounded-2xl border border-[#dfe7f0] bg-white overflow-hidden shadow-2xs"
      >
        <button
          type="button"
          onClick={() => toggleSection('modules')}
          aria-expanded={!collapsedSections.modules}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left bg-[#f8fafc] hover:bg-[#f0f5fb] transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="h-4 w-4 text-[#27658c] shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-bold text-[#142b4a] truncate">
              {language === 'my'
                ? '၀၁။ မော်ဂျူး ၁၀ မျိုး လဝက ပညာရပ်သင်ရိုး (အော့ဖ်လိုင်း စာဖတ်စနစ်)'
                : '01. 10-Module Offline Knowledge Reader'}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#27658c] shrink-0">
            <span>
              {collapsedSections.modules
                ? language === 'my' ? 'ဖြန့်ရန်' : 'Expand'
                : language === 'my' ? 'ခေါက်သိမ်းရန်' : 'Collapse'}
            </span>
            {collapsedSections.modules ? (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
        </button>

        {!collapsedSections.modules && (
          <div className="p-4 @2xl:p-7 space-y-5 border-t border-[#dfe7f0]">
            <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-center @2xl:justify-between border-b border-[#dfe7f0] pb-4">
              <div className="min-w-0">
                <h2 className="text-base @2xl:text-xl font-bold text-[#142b4a]">
                  {language === 'my'
                    ? 'လဝက ပညာရပ်ဆိုင်ရာ အော့ဖ်လိုင်း စာဖတ်စနစ်'
                    : 'MIP Offline Knowledge Reader & Source Verification'}
                </h2>
              </div>

              <div className="flex items-center gap-2 w-full @2xl:w-auto">
                <div className="relative w-full @2xl:w-64">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={moduleSearch}
                    onChange={(e) => setModuleSearch(e.target.value)}
                    placeholder={language === 'my' ? 'မော်ဂျူး / ခေါင်းစဉ် ရှာရန်...' : 'Search modules...'}
                    className="min-h-[42px] rounded-lg border border-[#dfe7f0] pl-9 pr-3 text-xs w-full focus:border-[#142b4a] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* 10 Modules Interactive Selector */}
            <div className="grid grid-cols-2 gap-2.5 @2xl:grid-cols-5">
              {filteredModules.map((m) => {
                const isSelected = m.id === selectedModuleId;
                const IconComp = MODULE_ICONS[m.icon] || BookOpen;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedModuleId(m.id)}
                    className={`text-left rounded-xl p-3 border transition-all flex flex-col justify-between min-h-[96px] ${
                      isSelected
                        ? 'border-[#d1a64b] bg-[#142b4a] text-white shadow-sm'
                        : 'border-[#dfe7f0] bg-[#f8fafc] text-[#142b4a] hover:border-[#27658c] hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`font-mono text-[11px] font-bold px-1.5 py-0.5 rounded ${
                          isSelected ? 'bg-white/20 text-[#f6d98e]' : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        M-0{m.moduleNumber}
                      </span>
                      <IconComp
                        className={`h-4 w-4 ${isSelected ? 'text-[#f6d98e]' : 'text-[#27658c]'}`}
                      />
                    </div>
                    <div className="font-bold text-xs line-clamp-2 mt-2 leading-snug">
                      {language === 'my' ? m.titleMy : m.titleEn}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Module Detail & Full Offline Article Reader */}
            <div className="rounded-2xl border border-[#dfe7f0] bg-[#f3f6fb] p-4 @2xl:p-6 space-y-5">
              <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-start @2xl:justify-between border-b border-slate-200 pb-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-[#27658c]">
                      MODULE {selectedModule.moduleNumber.toString().padStart(2, '0')}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                      <BadgeCheck className="h-3.5 w-3.5 text-emerald-700" />
                      {activeArticle.verificationStatus}
                    </span>
                  </div>
                  <h3 className="text-base @2xl:text-xl font-bold text-[#142b4a]">
                    {language === 'my' ? activeArticle.titleMy : activeArticle.titleEn}
                  </h3>
                  <p className="text-xs @2xl:text-sm text-slate-600 max-w-2xl">
                    {language === 'my' ? activeArticle.summaryMy : activeArticle.summaryEn}
                  </p>
                </div>

                {/* Reader Controls */}
                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center rounded-lg border border-slate-300 bg-white p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setFontSize('sm')}
                      className={`min-h-[34px] px-2.5 py-1 rounded font-bold ${fontSize === 'sm' ? 'bg-[#142b4a] text-white' : 'text-slate-600'}`}
                    >
                      A-
                    </button>
                    <button
                      type="button"
                      onClick={() => setFontSize('base')}
                      className={`min-h-[34px] px-2.5 py-1 rounded font-bold ${fontSize === 'base' ? 'bg-[#142b4a] text-white' : 'text-slate-600'}`}
                    >
                      A
                    </button>
                    <button
                      type="button"
                      onClick={() => setFontSize('lg')}
                      className={`min-h-[34px] px-2.5 py-1 rounded font-bold ${fontSize === 'lg' ? 'bg-[#142b4a] text-white' : 'text-slate-600'}`}
                    >
                      A+
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyCitation(activeArticle)}
                    className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#142b4a] hover:bg-slate-50 transition inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    {copiedId === activeArticle.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span>{language === 'my' ? 'ကူးပြီး' : 'Copied'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-slate-500" />
                        <span>{language === 'my' ? 'ကိုးကားချက်ကူးရန်' : 'Cite'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Metadata Attribution Bar */}
              <div className="grid grid-cols-2 gap-3 @2xl:grid-cols-4 rounded-xl border border-slate-200 bg-white p-3.5 text-xs">
                <div>
                  <span className="text-[11px] text-slate-500 block">{language === 'my' ? 'ထုတ်ပြန်သည့်ဌာန' : 'Source Agency'}</span>
                  <span className="font-bold text-[#142b4a]">{activeArticle.sourceOrg}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">{language === 'my' ? 'စာရွက်စာတမ်း အညွှန်း' : 'Document Ref'}</span>
                  <span className="font-semibold text-slate-800">{activeArticle.documentRef}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">{language === 'my' ? 'ထုတ်ပြန်သည့်ရက်စွဲ' : 'Published Date'}</span>
                  <span className="font-mono tabular-nums text-slate-800">{activeArticle.publicationDate}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">{language === 'my' ? 'နောက်ဆုံးစစ်ဆေးသည့်ရက်' : 'Last Reviewed'}</span>
                  <span className="font-mono tabular-nums text-emerald-700 font-bold">{activeArticle.lastReviewedDate}</span>
                </div>
              </div>

              {/* Full Readable Article Content */}
              <article
                className={`rounded-2xl border border-slate-200 bg-white p-4 @2xl:p-8 text-slate-800 leading-relaxed shadow-xs whitespace-pre-wrap ${
                  fontSize === 'sm' ? 'text-xs' : fontSize === 'lg' ? 'text-base @2xl:text-lg' : 'text-sm @2xl:text-base'
                }`}
              >
                {language === 'my' ? activeArticle.contentMy : activeArticle.contentEn}
              </article>
            </div>
          </div>
        )}
      </section>

      {/* PANEL 02: Official Designations vs Functional Responsibilities */}
      <section className="rounded-2xl border border-[#dfe7f0] bg-white overflow-hidden shadow-2xs">
        <button
          type="button"
          onClick={() => toggleSection('roles')}
          aria-expanded={!collapsedSections.roles}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left bg-[#f8fafc] hover:bg-[#f0f5fb] transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="h-4 w-4 text-[#27658c] shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-bold text-[#142b4a] truncate">
              {language === 'my'
                ? '၀၂။ တရားဝင်ရာထူးအမည် နှင့် လုပ်ငန်းတာဝန် ခွဲခြားသတ်မှတ်ချက်'
                : '02. Official Staff Designations & Functional Responsibilities'}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#27658c] shrink-0">
            <span>
              {collapsedSections.roles
                ? language === 'my' ? 'ဖြန့်ရန်' : 'Expand'
                : language === 'my' ? 'ခေါက်သိမ်းရန်' : 'Collapse'}
            </span>
            {collapsedSections.roles ? (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
        </button>

        {!collapsedSections.roles && (
          <div className="p-4 @2xl:p-7 space-y-5 border-t border-[#dfe7f0]">
            <p className="text-xs @2xl:text-sm text-slate-600">
              {language === 'my'
                ? 'အောက်ပါတာဝန် ၁၀ မျိုးသည် အမှုတွဲစစ်ဆေးရာတွင် ခွဲဝေထားသော လုပ်ငန်းတာဝန်များသာဖြစ်ပြီး ဝန်ထမ်းရာထူးအဆင့်များ မဟုတ်ပါ။'
                : 'The 10 operational roles below describe functional case-desk responsibilities only, strictly separated from official Ministry post titles and ranks.'}
            </p>

            <div className="grid gap-6 @3xl:grid-cols-12">
              <div className="@3xl:col-span-5 rounded-xl border border-[#dfe7f0] bg-[#f3f6fb] p-4 @2xl:p-5 space-y-4">
                <h3 className="text-base font-bold text-[#142b4a] flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#168b88]" aria-hidden="true" />
                  <span>
                    {language === 'my'
                      ? 'မြန်မာ လဝက ဝန်ထမ်း ရာထူးအဆင့်ဆင့်'
                      : 'Official Myanmar MIP Rank Hierarchy'}
                  </span>
                </h3>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {language === 'my'
                    ? 'လူဝင်မှုကြီးကြပ်ရေးနှင့် ပြည်သူ့အင်အားဝန်ကြီးဌာန၏ တရားဝင် အမှုထမ်း (၄) ဆင့်နှင့် အရာထမ်း (၆) ဆင့် ရာထူးအခေါ်အဝေါ်များ ဖြစ်ပါသည်။'
                    : 'Authentic Non-Gazetted (Staff) and Gazetted (Officer) civil service ranks of the Ministry of Immigration & Population.'}
                </p>
                <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
                  {OFFICIAL_MIP_RANKS.map((r, i) => (
                    <div
                      key={r.id}
                      className="rounded-lg border border-[#dfe7f0] bg-white px-3 py-2 text-xs flex items-start justify-between gap-2"
                    >
                      <div>
                        <div className="font-bold text-[#142b4a]">
                          {i + 1}. {language === 'my' ? r.titleMy : r.titleEn}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{r.scopeMy}</div>
                      </div>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          r.tierMy === 'အရာထမ်း'
                            ? 'bg-[#142b4a] text-[#f6d98e]'
                            : 'bg-sky-50 text-[#27658c] border border-sky-200'
                        }`}
                      >
                        {language === 'my' ? r.tierMy : r.tierEn}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="@3xl:col-span-7 space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {Object.keys(FUNCTIONAL_ROLES).map((rId) => {
                    const r = FUNCTIONAL_ROLES[rId];
                    const active = selectedRole === rId;
                    return (
                      <button
                        key={rId}
                        type="button"
                        onClick={() => setSelectedRole(rId as FunctionalRoleId)}
                        className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-[#142b4a] text-white border border-[#d1a64b]'
                            : 'border border-[#dfe7f0] bg-[#f3f6fb] text-[#142b4a] hover:bg-slate-100'
                        }`}
                      >
                        {language === 'my' ? r.titleMy : r.titleEn}
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-xl border border-[#dfe7f0] bg-[#f3f6fb] p-4 @2xl:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-base font-bold text-[#142b4a]">
                      {language === 'my' ? roleDef.titleMy : roleDef.titleEn}
                    </h4>
                    <span className="font-mono text-[11px] text-slate-500">
                      ID: {roleDef.id}
                    </span>
                  </div>
                  <p className="text-xs @2xl:text-sm text-slate-700 leading-relaxed">
                    {language === 'my' ? roleDef.summaryMy : roleDef.summaryEn}
                  </p>
                  <div className="rounded-lg border border-[#d1a64b]/40 bg-[#fdf8ec] p-3 text-xs text-slate-800 leading-relaxed">
                    <span className="font-bold text-[#142b4a]">
                      {language === 'my' ? 'လုပ်ပိုင်ခွင့်ဘောင် — ' : 'Boundary: '}
                    </span>
                    {language === 'my' ? roleDef.boundaryMy : roleDef.boundaryEn}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* PANEL 03: Four Ministry Departments */}
      <section className="rounded-2xl border border-[#dfe7f0] bg-white overflow-hidden shadow-2xs">
        <button
          type="button"
          onClick={() => toggleSection('departments')}
          aria-expanded={!collapsedSections.departments}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left bg-[#f8fafc] hover:bg-[#f0f5fb] transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Building2 className="h-4 w-4 text-[#27658c] shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-bold text-[#142b4a] truncate">
              {language === 'my'
                ? '၀၃။ လူဝင်မှုကြီးကြပ်ရေးနှင့် ပြည်သူ့အင်အားဝန်ကြီးဌာန — ဦးစီးဌာန (၄) ခု'
                : '03. The Four Core Departments of the Ministry'}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#27658c] shrink-0">
            <span>
              {collapsedSections.departments
                ? language === 'my' ? 'ဖြန့်ရန်' : 'Expand'
                : language === 'my' ? 'ခေါက်သိမ်းရန်' : 'Collapse'}
            </span>
            {collapsedSections.departments ? (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
        </button>

        {!collapsedSections.departments && (
          <div className="p-4 @2xl:p-7 border-t border-[#dfe7f0]">
            <div className="grid gap-4 @2xl:grid-cols-2">
              {MINISTRY_DEPARTMENTS.map((dept) => (
                <article
                  key={dept.nameMy}
                  className="rounded-xl border border-[#dfe7f0] bg-[#f3f6fb] p-4 @2xl:p-5 space-y-2 hover:border-[#142b4a] transition-colors"
                >
                  <h3 className="text-base font-bold text-[#142b4a] flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-[#27658c] shrink-0" aria-hidden="true" />
                    <span>{language === 'my' ? dept.nameMy : dept.nameEn}</span>
                  </h3>
                  <p className="text-xs @2xl:text-sm text-slate-700 leading-relaxed">
                    {language === 'my' ? dept.scopeMy : dept.scopeEn}
                  </p>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* PANEL 04: Ministry History Timeline & Official Portals */}
      <section className="rounded-2xl border border-[#dfe7f0] bg-white overflow-hidden shadow-2xs">
        <button
          type="button"
          onClick={() => toggleSection('timeline')}
          aria-expanded={!collapsedSections.timeline}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left bg-[#f8fafc] hover:bg-[#f0f5fb] transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Calendar className="h-4 w-4 text-[#27658c] shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-bold text-[#142b4a] truncate">
              {language === 'my'
                ? '၀၄။ ဝန်ကြီးဌာန သမိုင်းမှတ်တမ်း (၁၉၄၁ – ၂၀၂၆) နှင့် တရားဝင် ဝက်ဘ်ဆိုက်များ'
                : '04. Ministry Historical Timeline (1941–2026) & Official Portals'}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#27658c] shrink-0">
            <span>
              {collapsedSections.timeline
                ? language === 'my' ? 'ဖြန့်ရန်' : 'Expand'
                : language === 'my' ? 'ခေါက်သိမ်းရန်' : 'Collapse'}
            </span>
            {collapsedSections.timeline ? (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
        </button>

        {!collapsedSections.timeline && (
          <div className="p-4 @2xl:p-7 border-t border-[#dfe7f0] grid gap-6 @3xl:grid-cols-12">
            <div className="@3xl:col-span-7 space-y-3">
              <h2 className="text-base font-bold text-[#142b4a] border-b border-[#dfe7f0] pb-2">
                {language === 'my'
                  ? 'ဝန်ကြီးဌာန သမိုင်းမှတ်တမ်း (၁၉၄၁ – ၂၀၂၆)'
                  : 'Ministry Historical Timeline (1941–2026)'}
              </h2>
              <ol className="divide-y divide-[#dfe7f0]">
                {HISTORY_TIMELINE.map((item) => (
                  <li key={item.year} className="py-2.5 grid gap-1 @2xl:grid-cols-12 @2xl:gap-4">
                    <div className="@2xl:col-span-4 text-xs font-bold tabular-nums text-[#142b4a]">
                      {language === 'my' ? item.year : item.yearEn}
                    </div>
                    <div className="@2xl:col-span-8 text-xs @2xl:text-sm text-slate-700 leading-relaxed">
                      {language === 'my' ? item.event : item.eventEn}
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="@3xl:col-span-5 space-y-3">
              <h2 className="text-base font-bold text-[#142b4a] border-b border-[#dfe7f0] pb-2">
                {language === 'my'
                  ? 'တရားဝင် စစ်ဆေးရန် ဝက်ဘ်ဆိုက်များ'
                  : 'Official Government Verification Portals'}
              </h2>
              <ul className="space-y-2 text-sm">
                {PORTAL_LINKS.map((portal) => (
                  <li key={portal.url}>
                    <a
                      href={portal.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-lg border border-[#dfe7f0] px-3.5 py-2.5 text-xs font-medium text-[#142b4a] hover:border-[#142b4a] hover:bg-[#f3f6fb]"
                    >
                      <span className="truncate pr-2">
                        {language === 'my' ? portal.labelMy : portal.labelEn}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#27658c]" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
