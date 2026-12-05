import { useMemo, useState } from 'react';
import {
  BarChart3,
  CheckSquare,
  Square,
  RotateCcw,
  ExternalLink,
  Download,
  Trash2,
  Plus,
  Scale,
  FileCheck,
  Fingerprint,
  ShieldCheck,
  Award,
  BookOpen,
  Target,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import {
  CENSUS_2024_DATA,
  COMBINED_QUIZZES,
  CORE_COMPETENCY_PILLARS,
  DEPARTMENT_GLOSSARY,
  FLASHCARDS,
  PRACTICAL_SCENARIOS,
  PROMOTION_CHECKLIST_ITEMS,
  STUDY_PLAN_WEEKS,
} from '../data/learningData.ts';
import type { Language, StudyNote } from '../types.ts';

interface LearningHubTabProps {
  language: Language;
  completedWeeks: Set<number>;
  studyNotes: StudyNote[];
  onToggleWeek: (week: number, completed: boolean) => Promise<void>;
  onCreateStudyNote: (title: string, content: string) => Promise<void>;
  onDeleteStudyNote: (id: string) => Promise<void>;
}

export default function LearningHubTab({
  language,
  completedWeeks,
  studyNotes,
  onToggleWeek,
  onCreateStudyNote,
  onDeleteStudyNote,
}: LearningHubTabProps) {
  // Active navigation tab within learning hub
  const [activeSubTab, setActiveSubTab] = useState<
    'all' | 'scenarios' | 'pillars' | 'curriculum' | 'quiz' | 'flashcards' | 'census' | 'notes'
  >('all');

  // Practical Scenarios state
  const [scenarioAnswers, setScenarioAnswers] = useState<Record<string, number>>({});
  const [activeScenarioId, setActiveScenarioId] = useState<string>(PRACTICAL_SCENARIOS[0].id);

  // Promotion checklist (session-local self-check)
  const [promoChecked, setPromoChecked] = useState<Record<number, boolean>>({});

  // Flashcard state
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);

  // Quiz state
  const [quizCategory, setQuizCategory] = useState<'all' | 'jia' | 'sop'>('all');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  // Glossary search
  const [glossaryQuery, setGlossaryQuery] = useState('');

  // Study notes form
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // Calculation for Competency Level
  const quizScore = useMemo(() => {
    let answered = 0;
    let correct = 0;
    for (const q of COMBINED_QUIZZES) {
      if (typeof quizAnswers[q.id] === 'number') {
        answered += 1;
        if (quizAnswers[q.id] === q.correctIndex) correct += 1;
      }
    }
    return { answered, correct, total: COMBINED_QUIZZES.length };
  }, [quizAnswers]);

  const solvedScenariosCount = useMemo(() => {
    let count = 0;
    for (const sc of PRACTICAL_SCENARIOS) {
      const ans = scenarioAnswers[sc.id];
      if (typeof ans === 'number' && sc.options[ans]?.isCorrect) {
        count += 1;
      }
    }
    return count;
  }, [scenarioAnswers]);

  const competencyLevel = useMemo(() => {
    const totalPoints =
      completedWeeks.size * 5 + solvedScenariosCount * 8 + quizScore.correct * 3;
    const maxPoints = 8 * 5 + 5 * 8 + 15 * 3; // 40 + 40 + 45 = 125
    const ratio = totalPoints / maxPoints;

    if (ratio >= 0.75) {
      return {
        levelMy: 'ဒုတိယ ဦးစီးမှူး / ဦးစီးအရာရှိ (အဆင့်မြင့် ဥပဒေစိစစ်ရေးအဆင့်)',
        levelEn: 'Deputy Staff Officer / Staff Officer (Mastery)',
        badge: 'bg-emerald-50 text-emerald-900 border-emerald-300',
        iconColor: 'text-emerald-600',
        percent: Math.round(ratio * 100),
      };
    }
    if (ratio >= 0.35) {
      return {
        levelMy: 'လက်ထောက် လဝကမှူး (ကျွမ်းကျင် စိစစ်ရေးအဆင့်)',
        levelEn: 'Assistant Immigration Officer (Proficient)',
        badge: 'bg-amber-50 text-amber-900 border-amber-300',
        iconColor: 'text-amber-600',
        percent: Math.round(ratio * 100),
      };
    }
    return {
      levelMy: 'ဒုတိယ လဝကမှူး (အခြေခံ စိစစ်ရေးအဆင့်)',
      levelEn: 'Deputy Immigration Officer (Foundation)',
      badge: 'bg-sky-50 text-sky-900 border-sky-300',
      iconColor: 'text-sky-600',
      percent: Math.round(ratio * 100),
    };
  }, [completedWeeks, solvedScenariosCount, quizScore]);

  const visibleQuizzes = useMemo(() => {
    if (quizCategory === 'all') return COMBINED_QUIZZES;
    return COMBINED_QUIZZES.filter((q) => q.category === quizCategory);
  }, [quizCategory]);

  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    if (!q) return DEPARTMENT_GLOSSARY;
    return DEPARTMENT_GLOSSARY.filter((g) =>
      `${g.term} ${g.definition} ${g.definitionMy || ''}`.toLowerCase().includes(q)
    );
  }, [glossaryQuery]);

  const activeCard = FLASHCARDS[cardIndex] || FLASHCARDS[0];
  const activeScenario =
    PRACTICAL_SCENARIOS.find((s) => s.id === activeScenarioId) || PRACTICAL_SCENARIOS[0];

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    setSavingNote(true);
    try {
      await onCreateStudyNote(noteTitle.trim(), noteContent.trim());
      setNoteTitle('');
      setNoteContent('');
    } finally {
      setSavingNote(false);
    }
  }

  function handleExportNotes() {
    const content = studyNotes
      .map((n) => `=== ${n.title} (${n.createdAt.slice(0, 10)}) ===\n${n.content}\n`)
      .join('\n');
    const blob = new Blob(
      [content || (language === 'my' ? 'သိမ်းဆည်းထားသော မှတ်စုမရှိသေးပါ။' : 'No study notes saved yet.')],
      {
        type: 'text/plain;charset=utf-8',
      }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mip-staff-study-notes.txt';
    a.click();
    URL.revokeObjectURL(url);
  }

  const SUB_TABS = [
    { id: 'all', labelMy: 'အားလုံးကြည့်ရန်', labelEn: 'All Sections' },
    { id: 'scenarios', labelMy: '🎯 လက်တွေ့ အမှုစိစစ်မှု', labelEn: '🎯 Practical Scenarios' },
    { id: 'pillars', labelMy: '🏛️ ကျွမ်းကျင်မှု မဏ္ဍိုင် ၄ ရပ်', labelEn: '🏛️ Core Pillars' },
    { id: 'curriculum', labelMy: '📚 ၈-ပတ် သင်ရိုး', labelEn: '📚 8-Week Plan' },
    { id: 'quiz', labelMy: '📝 ဉာဏ်စမ်းစာမေးပွဲ', labelEn: '📝 Quizzes' },
    { id: 'flashcards', labelMy: '⚡ လေ့ကျင့်ရေးကတ်', labelEn: '⚡ Flashcards' },
    { id: 'census', labelMy: '📊 ၂၀၂၄ သန်းခေါင်စာရင်း', labelEn: '📊 2024 Census' },
    { id: 'notes', labelMy: '✍️ မှတ်စုနှင့် ဝေါဟာရ', labelEn: '✍️ Notes & Terms' },
  ] as const;

  return (
    <div className="space-y-8">
      {/* Top Hero & Competency Scorecard */}
      <section className="rounded-2xl border border-[#d1a64b]/40 bg-gradient-to-br from-[#142b4a] via-[#1b385e] to-[#27658c] p-4 @2xl:p-6 text-white shadow-sm space-y-5">
        <div className="flex flex-col gap-4 @3xl:flex-row @3xl:items-center @3xl:justify-between">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#f6d98e]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>
                {language === 'my'
                  ? 'လဝက ဝန်ထမ်း ကျွမ်းကျင်မှု အရည်အချင်းစစ်ဆေးရေး'
                  : 'MIP Staff Professional Academy'}
              </span>
            </div>
            <h1 className="text-xl @2xl:text-2xl font-bold tracking-tight text-white text-balance">
              {language === 'my'
                ? 'လဝက သင်ကြားလေ့လာကျွမ်းကျင်ရေး ဗဟိုဌာန'
                : 'Immigration Staff Learning & Competency Hub'}
            </h1>
            <p className="text-xs @2xl:text-sm text-slate-200 max-w-3xl leading-relaxed">
              {language === 'my'
                ? 'လူဝင်မှုကြီးကြပ်ရေးနှင့် ပြည်သူ့အင်အားဝန်ကြီးဌာန ဝန်ထမ်းများအတွက် ၁၉၈၂ နိုင်ငံသားဥပဒေ၊ ၂၀၂၆ နိုင်ငံကူးလက်မှတ်ဥပဒေ၊ နယ်စပ်/လေဆိပ် လုပ်ထုံးလုပ်နည်းနှင့် လက်တွေ့အမှုစိစစ် ဆုံးဖြတ်နိုင်စွမ်း မြှင့်တင်ရေး စနစ်။'
                : 'Professional competency curriculum, real-case scenario dilemmas, forensic document checking, 8-week structured study plans, and 2024 Census final data.'}
            </p>
          </div>

          {/* Competency Level Badge */}
          <div className="rounded-xl border border-white/20 bg-white/10 p-4 shrink-0 @3xl:min-w-[260px] space-y-2 backdrop-blur-xs">
            <div className="flex items-center justify-between text-xs text-slate-200">
              <span className="font-semibold flex items-center gap-1.5">
                <Award className="h-4 w-4 text-[#f6d98e]" />
                {language === 'my' ? 'ကျွမ်းကျင်မှု အဆင့်အတန်း' : 'Competency Level'}
              </span>
              <span className="font-mono font-bold text-[#f6d98e] tabular-nums">
                {competencyLevel.percent}%
              </span>
            </div>
            <div className="text-sm font-bold text-white leading-snug">
              {language === 'my' ? competencyLevel.levelMy : competencyLevel.levelEn}
            </div>
            <div className="w-full bg-black/30 rounded-full h-2 overflow-hidden">
              <div
                className="bg-gradient-to-r from-[#d1a64b] to-[#f6d98e] h-2 rounded-full transition-all duration-500"
                style={{ width: `${Math.max(5, competencyLevel.percent)}%` }}
              />
            </div>
          </div>
        </div>

        {/* 4 Quick Stat Metric Tiles (2x2 on Mobile, 4-col on Desktop) */}
        <div className="grid grid-cols-2 gap-3 @2xl:grid-cols-4 pt-2">
          <div className="rounded-xl border border-white/15 bg-white/5 p-3 space-y-0.5">
            <div className="text-[11px] text-slate-300">
              {language === 'my' ? '၈-ပတ် သင်ရိုးပြီးစီးမှု' : '8-Week Curriculum'}
            </div>
            <div className="text-lg font-bold tabular-nums text-white">
              {completedWeeks.size} / ၈
            </div>
          </div>
          <div className="rounded-xl border border-white/15 bg-white/5 p-3 space-y-0.5">
            <div className="text-[11px] text-slate-300">
              {language === 'my' ? 'လက်တွေ့အမှု ဖြေဆိုမှု' : 'Scenarios Solved'}
            </div>
            <div className="text-lg font-bold tabular-nums text-[#f6d98e]">
              {solvedScenariosCount} / {PRACTICAL_SCENARIOS.length}
            </div>
          </div>
          <div className="rounded-xl border border-white/15 bg-white/5 p-3 space-y-0.5">
            <div className="text-[11px] text-slate-300">
              {language === 'my' ? 'ဉာဏ်စမ်း ရမှတ်' : 'Quiz Score'}
            </div>
            <div className="text-lg font-bold tabular-nums text-emerald-300">
              {quizScore.correct} / {quizScore.total}
            </div>
          </div>
          <div className="rounded-xl border border-white/15 bg-white/5 p-3 space-y-0.5">
            <div className="text-[11px] text-slate-300">
              {language === 'my' ? 'ကိုယ်ပိုင် မှတ်စုများ' : 'My Study Notes'}
            </div>
            <div className="text-lg font-bold tabular-nums text-sky-300">
              {studyNotes.length} ခု
            </div>
          </div>
        </div>

        {/* Sub-tab navigation strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-2 border-t border-white/15">
          {SUB_TABS.map((tab) => {
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id)}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#d1a64b] text-[#142b4a] shadow-sm'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {language === 'my' ? tab.labelMy : tab.labelEn}
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 1: PRACTICAL CASE SCENARIOS (လက်တွေ့ အမှုစိစစ် ဆုံးဖြတ်ချက် လေ့ကျင့်ခန်းများ) */}
      {(activeSubTab === 'all' || activeSubTab === 'scenarios') && (
        <section className="rounded-xl border border-[#dfe7f0] bg-white p-4 @2xl:p-8 space-y-6">
          <div className="flex flex-col gap-2 border-b border-[#dfe7f0] pb-4 @2xl:flex-row @2xl:items-center @2xl:justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#168b88]">
                <Target className="h-4 w-4" />
                <span>
                  {language === 'my'
                    ? 'လက်တွေ့ လုပ်ငန်းခွင် အမှုစိစစ် ဆုံးဖြတ်ခြင်း'
                    : 'Practical Case Scrutiny & Dilemmas'}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#142b4a] mt-1">
                {language === 'my'
                  ? 'လဝက ကောင်တာလက်တွေ့ အမှုစိစစ်မှု လေ့ကျင့်ခန်းများ'
                  : 'Counter Case Verification & Statutory Decision Scenarios'}
              </h2>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              {language === 'my'
                ? `ဖြေဆိုပြီး ${solvedScenariosCount} / ${PRACTICAL_SCENARIOS.length} မှု`
                : `${solvedScenariosCount} of ${PRACTICAL_SCENARIOS.length} Solved`}
            </span>
          </div>

          {/* Scenario Selector Chips */}
          <div className="flex gap-2 overflow-x-auto pb-2">
            {PRACTICAL_SCENARIOS.map((sc, idx) => {
              const isSelected = sc.id === activeScenarioId;
              const ans = scenarioAnswers[sc.id];
              const isAnswered = typeof ans === 'number';
              const isCorrect = isAnswered && sc.options[ans]?.isCorrect;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setActiveScenarioId(sc.id)}
                  className={`min-h-[42px] rounded-lg px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 flex items-center gap-2 border ${
                    isSelected
                      ? 'bg-[#142b4a] text-white border-[#d1a64b]'
                      : 'border-[#dfe7f0] bg-[#f3f6fb] text-[#142b4a] hover:bg-slate-100'
                  }`}
                >
                  <span>{idx + 1}. {language === 'my' ? sc.categoryMy : sc.categoryEn}</span>
                  {isAnswered && (
                    <span
                      className={`inline-block h-2 w-2 rounded-full ${
                        isCorrect ? 'bg-emerald-400' : 'bg-rose-400'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Scenario Card */}
          <div className="rounded-xl border border-[#dfe7f0] bg-[#f3f6fb] p-4 @2xl:p-6 space-y-5">
            <div className="flex flex-col gap-2 @2xl:flex-row @2xl:items-start @2xl:justify-between">
              <div className="space-y-1">
                <span className="text-xs font-bold text-[#27658c] uppercase tracking-wider">
                  {language === 'my' ? activeScenario.categoryMy : activeScenario.categoryEn}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-[#142b4a]">
                  {language === 'my' ? activeScenario.titleMy : activeScenario.titleEn}
                </h3>
              </div>
              <span className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-slate-700 border border-slate-200">
                {language === 'my' ? 'တရားဝင်အကိုးအကား — ' : 'Ref: '}{activeScenario.legalBasis}
              </span>
            </div>

            {/* Situation Narrative */}
            <div className="rounded-lg bg-white p-4 border border-[#dfe7f0] text-xs sm:text-sm text-slate-800 leading-relaxed space-y-2">
              <div className="font-bold text-[#142b4a] flex items-center gap-1.5">
                <HelpCircle className="h-4 w-4 text-[#27658c]" />
                <span>{language === 'my' ? 'ဖြစ်စဉ်အခြေအနေ (Case Context)' : 'Case Context'}</span>
              </div>
              <p>{language === 'my' ? activeScenario.situationMy : activeScenario.situationEn}</p>
            </div>

            {/* Applicant Documents list */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700">
                {language === 'my'
                  ? '📋 လျှောက်ထားသူ တင်ပြသော စာရွက်စာတမ်းများ —'
                  : '📋 Documents Presented by Applicant —'}
              </div>
              <div className="flex flex-wrap gap-2">
                {activeScenario.applicantDocs.map((doc, i) => (
                  <span
                    key={i}
                    className="rounded-md bg-white border border-slate-200 px-2.5 py-1 text-xs text-slate-700 font-medium"
                  >
                    ✓ {doc}
                  </span>
                ))}
              </div>
            </div>

            {/* Dilemma Question */}
            <div className="rounded-lg border border-[#d1a64b]/60 bg-[#fdf8ec] p-3.5 text-xs @2xl:text-sm font-semibold text-[#142b4a]">
              {language === 'my' ? activeScenario.dilemmaMy : activeScenario.dilemmaEn}
            </div>

            {/* Options */}
            <div className="space-y-2.5 pt-1">
              {activeScenario.options.map((opt, optIdx) => {
                const isSelected = scenarioAnswers[activeScenario.id] === optIdx;
                const answered = typeof scenarioAnswers[activeScenario.id] === 'number';
                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() =>
                      setScenarioAnswers((prev) => ({ ...prev, [activeScenario.id]: optIdx }))
                    }
                    className={`w-full text-left rounded-xl border p-4 text-xs sm:text-sm transition-all ${
                      isSelected
                        ? opt.isCorrect
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-950 shadow-xs'
                          : 'border-rose-400 bg-rose-50 text-rose-950 shadow-xs'
                        : 'border-[#dfe7f0] bg-white text-slate-800 hover:border-[#142b4a]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`h-5 w-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 border ${
                          isSelected
                            ? opt.isCorrect
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-rose-600 text-white border-rose-600'
                            : 'border-slate-300 text-slate-600'
                        }`}
                      >
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <div className="flex-1 space-y-1">
                        <div className="font-semibold">
                          {language === 'my' ? opt.textMy : opt.textEn}
                        </div>
                        {isSelected && (
                          <div
                            className={`rounded-md p-2 mt-2 text-xs leading-relaxed ${
                              opt.isCorrect
                                ? 'bg-emerald-100/70 text-emerald-900'
                                : 'bg-rose-100/70 text-rose-900'
                            }`}
                          >
                            <span className="font-bold">
                              {opt.isCorrect
                                ? language === 'my'
                                  ? '✓ မှန်ကန်ပါသည် — '
                                  : '✓ Correct: '
                                : language === 'my'
                                  ? '✗ မမှန်ကန်ပါ — '
                                  : '✗ Incorrect: '}
                            </span>
                            {language === 'my' ? opt.explanationMy : opt.explanationEn}
                          </div>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 2: 4 CORE COMPETENCY PILLARS (ကျွမ်းကျင်မှု မဏ္ဍိုင် ၄ ရပ်) */}
      {(activeSubTab === 'all' || activeSubTab === 'pillars') && (
        <section className="rounded-xl border border-[#dfe7f0] bg-white p-4 @2xl:p-8 space-y-6">
          <div className="border-b border-[#dfe7f0] pb-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#27658c]">
              <Scale className="h-4 w-4" />
              <span>
                {language === 'my'
                  ? 'လဝက ဝန်ထမ်း အရည်အသွေး စံသတ်မှတ်ချက်'
                  : 'Professional Framework & Competency Standards'}
              </span>
            </div>
            <h2 className="text-lg @2xl:text-xl font-bold text-[#142b4a] mt-1">
              {language === 'my'
                ? 'လဝက ဝန်ထမ်း ကျွမ်းကျင်မှု မဏ္ဍိုင် (၄) ရပ်'
                : 'The Four Core Competency Pillars for Immigration Officers'}
            </h2>
          </div>

          <div className="grid gap-4 @2xl:grid-cols-2">
            {CORE_COMPETENCY_PILLARS.map((p) => {
              const icons = {
                Scale,
                FileCheck,
                Fingerprint,
                ShieldCheck,
              };
              const IconComponent = icons[p.icon as keyof typeof icons] || Scale;
              return (
                <div
                  key={p.id}
                  className="rounded-xl border border-[#dfe7f0] bg-[#f3f6fb] p-5 space-y-3"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="rounded-lg bg-[#142b4a] p-2 text-white">
                      <IconComponent className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-[#142b4a]">
                      {language === 'my' ? p.titleMy : p.titleEn}
                    </h3>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
                    {p.pointsMy.map((pt, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#168b88] mt-0.5 shrink-0" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* SECTION 3: 8-WEEK STRUCTURED CURRICULUM & PROMOTION CHECKLIST */}
      {(activeSubTab === 'all' || activeSubTab === 'curriculum') && (
        <section className="rounded-xl border border-[#dfe7f0] bg-white p-4 @2xl:p-8 space-y-6">
          <div className="space-y-2 border-b border-[#dfe7f0] pb-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#27658c]">
              <BookOpen className="h-4 w-4" />
              <span>{language === 'my' ? '၈-ပတ် သင်ရိုးညွှန်းတမ်း' : 'Structured 8-Week Plan'}</span>
            </div>
            <h2 className="text-lg @2xl:text-xl font-bold text-[#142b4a]">
              {language === 'my'
                ? 'လဝက ဌာနတွင်း လေ့ကျင့်ရေးနှင့် JIA စာမေးပွဲ ကြိုတင်ပြင်ဆင်မှု'
                : 'MIP Departmental Training & JIA Exam Syllabus'}
            </h2>
            <div className="rounded-lg border border-[#d1a64b]/60 bg-[#fdf8ec] p-3 text-xs text-slate-800 leading-relaxed">
              {language === 'my'
                ? 'သတိပြုရန် — ဤအစီအစဉ်သည် ဝန်ထမ်းများ၏ ဥပဒေနှင့် လုပ်ထုံးလုပ်နည်း အသိပညာတိုးတက်စေရန် ရေးဆွဲထားခြင်းဖြစ်ပြီး တရားဝင် ရာထူးတိုးစည်းမျဉ်းများကို သက်ဆိုင်ရာ ဝန်ကြီးဌာန / ပြည်ထောင်စုရာထူးဝန်အဖွဲ့ ညွှန်ကြားစာများဖြင့်သာ အမြဲအတည်ပြုပါ။'
                : 'Disclaimer — Confirm official promotion eligibility with current Union Civil Service Board / Ministry HR circulars.'}
            </div>
          </div>

          <div className="grid gap-6 @3xl:grid-cols-12">
            {/* 8-Week Study Plan (DB persisted) */}
            <div className="@3xl:col-span-7 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm sm:text-base font-bold text-[#142b4a]">
                  {language === 'my'
                    ? `၈-ပတ် လေ့ကျင့်ရေးအစီအစဉ် (${completedWeeks.size}/၈ ပြီးစီး)`
                    : `8-Week Structured Study Plan (${completedWeeks.size}/8 completed)`}
                </h3>
              </div>
              <div className="divide-y divide-[#dfe7f0] rounded-xl border border-[#dfe7f0]">
                {STUDY_PLAN_WEEKS.map((w) => {
                  const done = completedWeeks.has(w.week);
                  return (
                    <button
                      key={w.week}
                      type="button"
                      onClick={() => onToggleWeek(w.week, !done)}
                      className={`w-full text-left flex items-center gap-3 px-4 py-3 text-xs sm:text-sm transition-colors ${
                        done ? 'bg-emerald-50/50 text-slate-700' : 'bg-white hover:bg-[#f3f6fb] text-[#142b4a]'
                      }`}
                    >
                      {done ? (
                        <CheckSquare className="h-4 w-4 text-[#168b88] shrink-0" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-400 shrink-0" />
                      )}
                      <div className="flex-1">
                        <span className={done ? 'line-through text-slate-500 font-medium' : 'font-semibold'}>
                          {language === 'my' ? w.titleMy : w.titleEn}
                        </span>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {language === 'my' ? w.summaryMy : w.topics.join(' · ')}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* HR / Promotion Circular Verification Checklist */}
            <div className="@3xl:col-span-5 space-y-3">
              <h3 className="text-sm sm:text-base font-bold text-[#142b4a]">
                {language === 'my'
                  ? 'လဝက ဝန်ထမ်း အရည်အချင်းစစ် စစ်ဆေးချက်စာရင်း'
                  : 'Staff Competency Verification Checklist'}
              </h3>
              <div className="space-y-2 rounded-xl border border-[#dfe7f0] bg-[#f3f6fb] p-4">
                {PROMOTION_CHECKLIST_ITEMS.map((item, idx) => {
                  const checked = Boolean(promoChecked[idx]);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setPromoChecked((prev) => ({ ...prev, [idx]: !prev[idx] }))
                      }
                      className="w-full text-left flex items-start gap-2.5 py-1.5 text-xs text-slate-800"
                    >
                      {checked ? (
                        <CheckSquare className="h-4 w-4 text-[#168b88] mt-0.5 shrink-0" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                      )}
                      <span className={checked ? 'line-through text-slate-500' : ''}>
                        {item}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 4: FLASHCARDS & 15-QUESTION COMBINED PRACTICE QUIZ */}
      {(activeSubTab === 'all' || activeSubTab === 'quiz' || activeSubTab === 'flashcards') && (
        <section className="grid gap-6 @3xl:grid-cols-12">
          {/* Flashcards */}
          <div className="@3xl:col-span-5 rounded-xl border border-[#dfe7f0] bg-white p-4 @2xl:p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-bold text-[#142b4a]">
                  {language === 'my' ? '⚡ အမြန်လေ့ကျင့်ရန် ကတ်များ' : '⚡ Quick Recall Flashcards'}
                </span>
                <span className="font-mono tabular-nums text-[#27658c]">
                  {cardIndex + 1} / {FLASHCARDS.length}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setCardFlipped((f) => !f)}
                className="w-full min-h-[200px] rounded-xl border border-[#dfe7f0] bg-[#f3f6fb] p-6 text-left flex flex-col justify-between hover:border-[#142b4a] transition-colors"
              >
                <span className="text-xs font-semibold text-[#27658c]">
                  {cardFlipped
                    ? language === 'my'
                      ? 'အဖြေ — မေးခွန်းပြန်ကြည့်ရန် နှိပ်ပါ'
                      : 'Answer — Click to flip back'
                    : language === 'my'
                      ? 'မေးခွန်း — အဖြေကြည့်ရန် နှိပ်ပါ'
                      : 'Question — Click to reveal answer'}
                </span>
                <div className="text-sm sm:text-base font-bold text-[#142b4a] leading-relaxed py-3">
                  {cardFlipped
                    ? language === 'my'
                      ? activeCard.answerMy
                      : activeCard.answerEn
                    : language === 'my'
                      ? activeCard.questionMy
                      : activeCard.questionEn}
                </div>
                <span className="text-[11px] text-slate-500">
                  {language === 'my' ? 'ကတ်လှန်ရန် နှိပ်ပါ' : 'Tap card to flip'}
                </span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setCardFlipped(false);
                  setCardIndex((i) => (i - 1 + FLASHCARDS.length) % FLASHCARDS.length);
                }}
                className="min-h-[40px] flex-1 rounded-lg border border-[#dfe7f0] bg-white px-4 py-2 text-xs font-semibold text-[#142b4a] hover:bg-[#f3f6fb]"
              >
                {language === 'my' ? 'အရင်ကတ်' : 'Previous'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCardFlipped(false);
                  setCardIndex((i) => (i + 1) % FLASHCARDS.length);
                }}
                className="min-h-[40px] flex-1 rounded-lg bg-[#142b4a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e4569] border-b-2 border-[#d1a64b]"
              >
                {language === 'my' ? 'နောက်ကတ်' : 'Next Card'}
              </button>
            </div>
          </div>

          {/* 15-Question Combined Quiz */}
          <div className="@3xl:col-span-7 rounded-xl border border-[#dfe7f0] bg-white p-4 @2xl:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dfe7f0] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#142b4a]">
                  {language === 'my'
                    ? `📝 လေ့ကျင့်ရေး ဉာဏ်စမ်းမေးခွန်း (${quizScore.total} ပုဒ်)`
                    : `📝 Staff Practice Quiz (${quizScore.total} Questions)`}
                </h3>
                <p className="font-mono text-xs tabular-nums text-[#27658c] mt-0.5">
                  {language === 'my'
                    ? `ရမှတ် — ${quizScore.correct} / ${quizScore.total} (ဖြေဆိုပြီး ${quizScore.answered})`
                    : `Score: ${quizScore.correct} / ${quizScore.total} (Answered ${quizScore.answered})`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['all', language === 'my' ? 'အားလုံး' : 'All'],
                    ['jia', language === 'my' ? 'JIA/သန်းခေါင်' : 'JIA'],
                    ['sop', language === 'my' ? 'လုပ်ထုံးလုပ်နည်း' : 'SOP'],
                  ] as const
                ).map(([cat, label]) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setQuizCategory(cat)}
                    className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-semibold ${
                      quizCategory === cat
                        ? 'bg-[#142b4a] text-white border border-[#d1a64b]'
                        : 'border border-[#dfe7f0] bg-[#f3f6fb] text-[#142b4a]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setQuizAnswers({})}
                  aria-label={language === 'my' ? 'အဖြေများ ပြန်စရန်' : 'Reset quiz answers'}
                  className="min-h-[34px] rounded-md border border-[#dfe7f0] px-2.5 py-1 text-xs font-medium text-[#142b4a] hover:bg-[#f3f6fb] inline-flex items-center gap-1"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{language === 'my' ? 'ပြန်စ' : 'Reset'}</span>
                </button>
              </div>
            </div>

            <div className="max-h-[420px] overflow-y-auto space-y-4 pr-1">
              {visibleQuizzes.map((q, idx) => {
                const picked = quizAnswers[q.id];
                const isAnswered = typeof picked === 'number';
                const isCorrect = picked === q.correctIndex;
                return (
                  <div key={q.id} className="rounded-lg border border-[#dfe7f0] p-4 space-y-2.5">
                    <div className="text-xs text-[#27658c] font-mono tabular-nums">
                      {language === 'my'
                        ? `မေးခွန်း ${idx + 1} · ${q.category === 'jia' ? 'JIA နှင့် သန်းခေါင်စာရင်း' : 'လုပ်ငန်းစဉ် SOP'}`
                        : `Q${idx + 1} · ${q.category === 'jia' ? 'JIA & Census' : 'Operational SOP'}`}
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-[#142b4a]">{q.question}</div>
                    <div className="space-y-1.5">
                      {q.options.map((opt, optIdx) => {
                        const active = picked === optIdx;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() =>
                              setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                            }
                            className={`w-full text-left rounded-lg border px-3 py-2 text-xs sm:text-sm transition-colors ${
                              active
                                ? optIdx === q.correctIndex
                                  ? 'border-emerald-400 bg-emerald-50 font-semibold text-emerald-900'
                                  : 'border-rose-400 bg-rose-50 font-semibold text-rose-900'
                                : 'border-[#dfe7f0] bg-white text-slate-700 hover:bg-[#f3f6fb]'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {isAnswered && (
                      <div
                        className={`rounded-md p-2.5 text-xs leading-relaxed ${
                          isCorrect
                            ? 'bg-emerald-50 text-emerald-900'
                            : 'bg-[#fdf8ec] text-slate-800 border border-[#d1a64b]/50'
                        }`}
                      >
                        <span className="font-bold">
                          {isCorrect
                            ? language === 'my'
                              ? 'မှန်ကန်ပါသည် — '
                              : 'Correct: '
                            : language === 'my'
                              ? 'ရှင်းလင်းချက် — '
                              : 'Explanation: '}
                        </span>
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 5: 2024 CENSUS FINAL UNION REPORT */}
      {(activeSubTab === 'all' || activeSubTab === 'census') && (
        <section className="rounded-xl border border-[#dfe7f0] bg-white p-4 @2xl:p-8 space-y-6">
          <div className="flex flex-col gap-2 border-b border-[#dfe7f0] pb-4 @2xl:flex-row @2xl:items-end @2xl:justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#27658c]">
                <BarChart3 className="h-4 w-4 text-[#142b4a]" aria-hidden="true" />
                <span>
                  {language === 'my'
                    ? 'ပြည်သူ့အင်အားဦးစီးဌာန · ပြည်ထောင်စုပင်မအစီရင်ခံစာ'
                    : 'Department of Population · Final Union Report'}
                </span>
              </div>
              <h2 className="text-lg @2xl:text-xl font-bold text-[#142b4a] mt-1">
                {language === 'my'
                  ? '၂၀၂၄ ခုနှစ် လူဦးရေနှင့် အိမ်အကြောင်းအရာ သန်းခေါင်စာရင်း (ပင်မအစီရင်ခံစာ)'
                  : '2024 Population & Housing Census — Final Union Report'}
              </h2>
            </div>
            <div className="flex flex-wrap gap-2 @3xl:shrink-0 @3xl:justify-end">
              {CENSUS_2024_DATA.links.map((lnk) => (
                <a
                  key={lnk.url}
                  href={lnk.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#dfe7f0] bg-[#f3f6fb] px-3 py-1.5 text-xs font-semibold text-[#142b4a] whitespace-nowrap hover:border-[#142b4a]"
                >
                  <span>{language === 'my' ? lnk.labelMy : lnk.label}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          {/* 3-Column KPI Strip with tabular-nums */}
          <div className="grid gap-4 @2xl:grid-cols-3">
            <div className="rounded-xl border border-[#dfe7f0] bg-[#f3f6fb] p-5 space-y-1">
              <div className="text-xs font-semibold text-[#27658c]">
                {language === 'my' ? 'စုစုပေါင်း လူဦးရေ (ပင်မအစီရင်ခံစာ)' : 'Final Union Total Population'}
              </div>
              <div className="text-2xl sm:text-3xl font-bold tabular-nums tracking-tight text-[#142b4a]">
                {language === 'my' ? CENSUS_2024_DATA.totalPopulationMy : CENSUS_2024_DATA.totalPopulation}
              </div>
              <div className="font-mono text-xs tabular-nums text-slate-600">
                {language === 'my' ? 'ကနဦးစာရင်း — ၅၁,၃၁၆,၇၅၆ ဦး' : 'Provisional: 51,316,756'}
              </div>
            </div>

            <div className="rounded-xl border border-[#dfe7f0] bg-[#f3f6fb] p-5 space-y-1">
              <div className="text-xs font-semibold text-[#27658c]">
                {language === 'my' ? 'စာရင်းကောက်ယူနိုင်သည့် လူဦးရေ' : 'Enumerated Population'}
              </div>
              <div className="text-2xl sm:text-3xl font-bold tabular-nums tracking-tight text-[#168b88]">
                {language === 'my' ? CENSUS_2024_DATA.enumeratedCountMy : CENSUS_2024_DATA.enumeratedCount}
              </div>
              <div className="font-mono text-xs tabular-nums text-slate-600">
                {language === 'my'
                  ? `စုစုပေါင်း၏ ${CENSUS_2024_DATA.enumeratedShareMy}`
                  : `${CENSUS_2024_DATA.enumeratedShare} share of total`}
              </div>
            </div>

            <div className="rounded-xl border border-[#dfe7f0] bg-[#f3f6fb] p-5 space-y-1">
              <div className="text-xs font-semibold text-[#27658c]">
                {language === 'my' ? 'ခန့်မှန်းလူဦးရေ' : 'Estimated Population'}
              </div>
              <div className="text-2xl sm:text-3xl font-bold tabular-nums tracking-tight text-[#9a6b13]">
                {language === 'my' ? CENSUS_2024_DATA.estimatedCountMy : CENSUS_2024_DATA.estimatedCount}
              </div>
              <div className="font-mono text-xs tabular-nums text-slate-600">
                {language === 'my'
                  ? `စုစုပေါင်း၏ ${CENSUS_2024_DATA.estimatedShareMy}`
                  : `${CENSUS_2024_DATA.estimatedShare} share of total`}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-[#d1a64b]/60 bg-[#fdf8ec] p-4 text-xs sm:text-sm text-slate-800 leading-relaxed">
            <span className="font-bold text-[#142b4a]">
              {language === 'my' ? 'စာရင်းဇယားဖတ်ရှုမှု သတိပြုရန် — ' : 'Methodology & Denominator Caveat: '}
            </span>
            {language === 'my' ? CENSUS_2024_DATA.caveatMy : CENSUS_2024_DATA.caveatEn}
          </div>

          <div className="grid gap-3 @2xl:grid-cols-2 @3xl:grid-cols-4">
            {CENSUS_2024_DATA.topics.map((t) => (
              <div key={t.title} className="rounded-lg border border-[#dfe7f0] p-4 space-y-1.5">
                <div className="text-sm font-bold leading-snug text-[#142b4a]">
                  {language === 'my' ? t.title : t.titleEn}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {language === 'my' ? t.detailMy || t.detail : t.detail}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SECTION 6: GLOSSARY & PERSONAL STUDY NOTES */}
      {(activeSubTab === 'all' || activeSubTab === 'notes') && (
        <section className="grid gap-6 @3xl:grid-cols-12">
          <div className="@3xl:col-span-6 rounded-xl border border-[#dfe7f0] bg-white p-4 @2xl:p-6 space-y-4">
            <div className="flex flex-col gap-2 @2xl:flex-row @2xl:items-center @2xl:justify-between border-b border-[#dfe7f0] pb-3">
              <h2 className="text-base font-bold text-[#142b4a]">
                {language === 'my'
                  ? 'ဌာနသုံး ဝေါဟာရဘဏ်'
                  : 'Department Glossary'}
              </h2>
              <input
                type="search"
                value={glossaryQuery}
                onChange={(e) => setGlossaryQuery(e.target.value)}
                placeholder={language === 'my' ? 'ဝေါဟာရ ရှာရန်...' : 'Filter glossary...'}
                className="min-h-[38px] rounded-lg border border-[#dfe7f0] px-3 py-1 text-xs @2xl:w-48 focus:border-[#142b4a] focus:outline-none"
              />
            </div>
            <dl className="max-h-96 overflow-y-auto divide-y divide-[#dfe7f0] text-xs @2xl:text-sm">
              {filteredGlossary.map((g) => (
                <div key={g.term} className="py-2.5">
                  <dt className="font-bold text-[#142b4a]">{g.term}</dt>
                  <dd className="text-slate-700 mt-0.5 leading-relaxed">
                    {language === 'my' ? g.definitionMy || g.definition : g.definition}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="@3xl:col-span-6 rounded-xl border border-[#dfe7f0] bg-white p-4 @2xl:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#dfe7f0] pb-3">
              <h2 className="text-base font-bold text-[#142b4a]">
                {language === 'my'
                  ? `ကိုယ်ပိုင်လေ့လာရေး မှတ်စုများ (${studyNotes.length})`
                  : `Personal Study Notes (${studyNotes.length})`}
              </h2>
              <button
                type="button"
                onClick={handleExportNotes}
                className="min-h-[36px] rounded-lg border border-[#dfe7f0] bg-[#f3f6fb] px-3 py-1 text-xs font-semibold text-[#142b4a] hover:border-[#27658c] inline-flex items-center gap-1"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{language === 'my' ? 'ဖိုင်ထုတ်ယူရန်' : 'Export TXT'}</span>
              </button>
            </div>

            <form onSubmit={handleAddNote} className="space-y-3">
              <input
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder={language === 'my' ? 'မှတ်စုခေါင်းစဉ်...' : 'Note title...'}
                className="w-full min-h-[40px] rounded-lg border border-[#dfe7f0] px-3 py-1.5 text-sm focus:border-[#142b4a] focus:outline-none"
              />
              <textarea
                rows={3}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder={
                  language === 'my'
                    ? 'သင်တန်း / ဥပဒေ / လုပ်ငန်းစဉ် လေ့လာချက် မှတ်စုများ (ဒေတာဘေ့စ်တွင် သိမ်းမည်)...'
                    : 'Write your study notes here...'
                }
                className="w-full rounded-lg border border-[#dfe7f0] p-2.5 text-sm focus:border-[#142b4a] focus:outline-none"
              />
              <button
                type="submit"
                disabled={savingNote}
                className="min-h-[40px] rounded-lg bg-[#142b4a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e4569] border-b-2 border-[#d1a64b] inline-flex items-center gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {language === 'my' ? 'မှတ်စုသိမ်းဆည်းမည်' : 'Save Study Note'}
                </span>
              </button>
            </form>

            <div className="max-h-64 overflow-y-auto divide-y divide-[#dfe7f0] border border-[#dfe7f0] rounded-lg">
              {studyNotes.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-500">
                  {language === 'my' ? 'မှတ်စုမရှိသေးပါ။' : 'No study notes saved yet.'}
                </div>
              ) : (
                studyNotes.map((n) => (
                  <div key={n.id} className="p-3 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-sm font-bold text-[#142b4a]">{n.title}</div>
                      <button
                        type="button"
                        onClick={() => onDeleteStudyNote(n.id)}
                        aria-label={language === 'my' ? `မှတ်စု ${n.title} ကို ဖျက်ရန်` : `Delete study note ${n.title}`}
                        className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                      {n.content}
                    </p>
                    <div className="font-mono text-[11px] tabular-nums text-slate-400">
                      {n.createdAt.slice(0, 10)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
