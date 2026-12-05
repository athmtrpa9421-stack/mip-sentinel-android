import { useMemo, useState } from 'react';
import {
  Search,
  Star,
  ArrowUpDown,
  ExternalLink,
  MessageSquare,
  BookOpen,
} from 'lucide-react';
import {
  CITIZENSHIP_GUIDE_AI_NOTE,
  COMPENDIUM_SOURCES,
  LAWS_COMPENDIUM,
  LEGAL_TERMS_GLOSSARY,
  OFFICIAL_SOURCES,
} from '../data/lawsData.ts';
import {
  CATEGORY_EN,
  CATEGORY_MY,
  filterAndSortLaws,
  findMatchingLawsForQuestion,
} from '../utils/mipLogic.ts';
import { api } from '../utils/api.ts';
import type { Language, LawCategory } from '../types.ts';

interface LawsTabProps {
  language: Language;
  favorites: Set<number>;
  lawNotes: Record<number, string>;
  onUpdateLawData: (index: number, patch: { isFavorite?: boolean; noteText?: string }) => Promise<void>;
}

const STATUS_LABELS: Record<string, { my: string; en: string; cls: string }> = {
  rep: { my: 'ရုပ်သိမ်းပြီး', en: 'Repealed', cls: 'text-rose-700' },
  chk: { my: 'လက်ရှိအာဏာစစ်ရန်', en: 'Verify Current Effect', cls: 'text-amber-700' },
  new: { my: '၂၀၂၆ ဥပဒေသစ်', en: 'New 2026 Law', cls: 'text-[#168b88]' },
};

const QUICK_QUESTIONS = [
  '၁၉၈၂ နိုင်ငံသားဥပဒေ နှင့် ၁၉၈၃ နည်းဥပဒေ အဓိကအချက်များ',
  '၂၀၂၆ နိုင်ငံကူးလက်မှတ်ဥပဒေ နှင့် ၁၉၂၀ ဥပဒေ ရုပ်သိမ်းမှု',
  'နိုင်ငံခြားသား မှတ်ပုံတင်ခြင်းနှင့် အမြဲတမ်းနေထိုင်ခွင့် စည်းမျဉ်း',
];

export default function LawsTab({
  language,
  favorites,
  lawNotes,
  onUpdateLawData,
}: LawsTabProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'fav' | LawCategory>('all');
  const [sortDir, setSortDir] = useState<1 | -1>(1);
  const [editingNoteIdx, setEditingNoteIdx] = useState<number | null>(null);
  const [draftNoteText, setDraftNoteText] = useState('');

  // Citizenship & Legal Guide Q&A state
  const [qaQuestion, setQaQuestion] = useState('');
  const [qaMatches, setQaMatches] = useState<typeof LAWS_COMPENDIUM>([]);
  const [qaAnswer, setQaAnswer] = useState<string | null>(null);
  const [qaMode, setQaMode] = useState<'ai' | 'local' | null>(null);
  const [qaLoading, setQaLoading] = useState(false);

  // Official sources filter
  const [sourceQuery, setSourceQuery] = useState('');

  const filteredLaws = useMemo(
    () => filterAndSortLaws(LAWS_COMPENDIUM, query, categoryFilter, favorites, lawNotes, sortDir),
    [query, categoryFilter, favorites, lawNotes, sortDir]
  );

  const filteredSources = useMemo(() => {
    const q = sourceQuery.trim().toLowerCase();
    if (!q) return OFFICIAL_SOURCES;
    return OFFICIAL_SOURCES.filter((s) =>
      `${s.title} ${s.titleMy || ''} ${s.kind} ${s.kindMy || ''} ${s.date} ${s.note} ${s.noteMy || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [sourceQuery]);

  async function handleAskQuestion(e?: React.FormEvent, preset?: string) {
    if (e) e.preventDefault();
    const targetQ = (preset ?? qaQuestion).trim();
    if (!targetQ) return;
    if (preset) setQaQuestion(preset);

    const matched = findMatchingLawsForQuestion(LAWS_COMPENDIUM, lawNotes, targetQ);
    setQaMatches(matched);
    setQaLoading(true);
    setQaAnswer(null);

    try {
      const contextItems = matched.map(
        (m) =>
          `[${m.year}] ${m.titleMy || m.title}: ${m.summaryMy}${lawNotes[m.index] ? ` | မှတ်စု: ${lawNotes[m.index]}` : ''}`
      );
      const res = await api.askLawQuestion({ question: targetQ, contextItems });
      setQaMode(res.mode);
      setQaAnswer(res.answer);
    } catch {
      setQaMode('local');
      setQaAnswer(null);
    } finally {
      setQaLoading(false);
    }
  }

  function startEditNote(idx: number) {
    setEditingNoteIdx(idx);
    setDraftNoteText(lawNotes[idx] || '');
  }

  async function saveLawNote(idx: number) {
    await onUpdateLawData(idx, { noteText: draftNoteText });
    setEditingNoteIdx(null);
  }

  return (
    <div className="space-y-8">
      {/* Section 01: Citizenship & Legal Compendium Q&A */}
      <section className="rounded-xl border border-[#dfe7f0] bg-white p-6 space-y-4">
        <div className="flex flex-col gap-2 border-b border-[#dfe7f0] pb-4">
          <div className="flex items-center gap-2 text-base sm:text-lg font-bold text-[#142b4a]">
            <MessageSquare className="h-5 w-5 text-[#27658c]" aria-hidden="true" />
            <h2>
              {language === 'my' ? CITIZENSHIP_GUIDE_AI_NOTE.title : CITIZENSHIP_GUIDE_AI_NOTE.titleEn}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            {language === 'my' ? CITIZENSHIP_GUIDE_AI_NOTE.subtitle : CITIZENSHIP_GUIDE_AI_NOTE.subtitleEn}
          </p>
          <div className="rounded-lg border border-[#d1a64b]/50 bg-[#fdf8ec] p-3 text-xs text-slate-800 leading-relaxed">
            {language === 'my' ? CITIZENSHIP_GUIDE_AI_NOTE.disclaimer : CITIZENSHIP_GUIDE_AI_NOTE.disclaimerEn}
          </div>
        </div>

        <form onSubmit={(e) => handleAskQuestion(e)} className="flex flex-col gap-3 @2xl:flex-row">
          <input
            type="text"
            value={qaQuestion}
            onChange={(e) => setQaQuestion(e.target.value)}
            aria-label={language === 'my' ? 'ဥပဒေနှင့် လုပ်ငန်းစဉ် မေးမြန်းရန်' : 'Ask a law or procedure question'}
            placeholder={
              language === 'my'
                ? 'ဥပဒေနှစ်၊ ပုဒ်မ သို့မဟုတ် လုပ်ငန်းစဉ် မေးမြန်းပါ (ဥပမာ ၁၉၈၂ နိုင်ငံသားဥပဒေ)...'
                : 'Search or ask about Myanmar immigration/citizenship laws (supports Burmese digits)...'
            }
            className="flex-1 min-h-[44px] rounded-lg border border-[#dfe7f0] px-3.5 py-2 text-sm focus:border-[#142b4a] focus:outline-none"
          />
          <button
            type="submit"
            disabled={qaLoading}
            className="min-h-[44px] rounded-lg bg-[#142b4a] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1e4569] border-b-2 border-[#d1a64b] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {qaLoading
              ? language === 'my'
                ? 'ရှာဖွေနေသည်...'
                : 'Searching...'
              : language === 'my'
                ? 'မေးမြန်းရှာဖွေမည်'
                : 'Search & Ask'}
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {QUICK_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => handleAskQuestion(undefined, q)}
              className="min-h-[36px] rounded-lg border border-[#dfe7f0] bg-[#f3f6fb] px-3 py-1.5 text-xs font-medium text-[#142b4a] hover:border-[#27658c] text-left"
            >
              {q}
            </button>
          ))}
        </div>

        {(qaMatches.length > 0 || qaAnswer || qaMode === 'local') && (
          <div className="rounded-xl border border-[#dfe7f0] bg-[#f3f6fb]/70 p-4 space-y-3">
            {qaAnswer && (
              <div className="rounded-lg border border-[#dfe7f0] bg-white p-4 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                {qaAnswer}
              </div>
            )}
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#142b4a]">
                {language === 'my'
                  ? `ကိုက်ညီသော ဥပဒေစာရင်း အကိုးအကား (${qaMatches.length})`
                  : `Matched Compendium References (${qaMatches.length})`}
              </div>
              {qaMatches.length === 0 ? (
                <p className="text-xs text-slate-600">
                  {language === 'my'
                    ? 'တိကျစွာကိုက်ညီသော ဥပဒေမတွေ့ပါ။ အောက်ပါ ဥပဒေ ၁၉ ခုစာရင်းနှင့် တရားဝင်ပြန်တမ်းလင့်ခ်များတွင် ရှာဖွေပါ။'
                    : 'No direct match in the 19-law summaries. Try searching the full compendium or official source links below.'}
                </p>
              ) : (
                <div className="grid gap-2.5 @2xl:grid-cols-2">
                  {qaMatches.map((m) => (
                    <div key={m.index} className="rounded-lg border border-[#dfe7f0] bg-white p-3 space-y-1">
                      <div className="text-xs font-mono tabular-nums text-[#27658c]">
                        {m.year} · {language === 'my' ? CATEGORY_MY[m.category] : CATEGORY_EN[m.category]}
                      </div>
                      <div className="text-sm font-bold text-[#142b4a]">
                        {language === 'my' ? m.titleMy || m.title : m.title}
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{m.summaryMy}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Section 02: Full 19-Law Compendium */}
      <section className="rounded-xl border border-[#dfe7f0] bg-white p-4 @2xl:p-6 space-y-5">
        <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-center @2xl:justify-between border-b border-[#dfe7f0] pb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#142b4a]">
              {language === 'my'
                ? 'လူဝင်မှုကြီးကြပ်ရေး ဥပဒေစာရင်း (၁၈၆၄ – ၂၀၂၆)'
                : 'Myanmar Immigration & Citizenship Law Compendium (1864–2026)'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              {language === 'my'
                ? 'မြန်မာဂဏန်း (ဥပမာ ၁၉၈၂) ဖြင့်လည်း ရှာဖွေနိုင်ပြီး ကိုယ်ပိုင်မှတ်စုများ သိမ်းဆည်းနိုင်ပါသည်။'
                : 'Supports Burmese numerals (e.g. ၁၉၈၂), category filters, chronological sorting, favorites, and personal study notes.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSortDir((d) => (d === 1 ? -1 : 1))}
            className="min-h-[40px] rounded-lg border border-[#dfe7f0] bg-[#f3f6fb] px-3.5 py-2 text-xs font-semibold text-[#142b4a] hover:border-[#27658c] inline-flex items-center gap-1.5 shrink-0"
          >
            <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {sortDir === 1
                ? language === 'my'
                  ? 'နှစ်အလိုက် (အဟောင်းမှ အသစ်)'
                  : 'Year: Oldest First'
                : language === 'my'
                  ? 'နှစ်အလိုက် (အသစ်မှ အဟောင်း)'
                  : 'Year: Newest First'}
            </span>
          </button>
        </div>

        <div className="flex flex-col gap-3 @3xl:flex-row @3xl:items-center @3xl:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                language === 'my'
                  ? 'ဥပဒေအမည်၊ နှစ် (၁၉၈၂ / ၂၀၂၆) သို့မဟုတ် မှတ်စု ရှာရန်...'
                  : 'Search title, year (e.g. ၁၉၈၂ or 2026), or your notes...'
              }
              className="w-full min-h-[44px] rounded-lg border border-[#dfe7f0] pl-9 pr-3 py-2 text-sm focus:border-[#142b4a] focus:outline-none"
            />
          </div>

          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label={language === 'my' ? 'ဥပဒေအမျိုးအစား ရွေးချယ်ရန်' : 'Law category filters'}
          >
            {(
              [
                ['all', language === 'my' ? `အားလုံး (${LAWS_COMPENDIUM.length})` : `All (${LAWS_COMPENDIUM.length})`],
                ['fav', language === 'my' ? `အကြိုက်ဆုံး (${favorites.size})` : `Saved (${favorites.size})`],
                ['cit', language === 'my' ? CATEGORY_MY.cit : 'Citizenship'],
                ['frn', language === 'my' ? CATEGORY_MY.frn : 'Foreigners'],
                ['res', language === 'my' ? CATEGORY_MY.res : 'Residents'],
                ['pas', language === 'my' ? CATEGORY_MY.pas : 'Passport'],
                ['rel', language === 'my' ? CATEGORY_MY.rel : 'Related'],
              ] as const
            ).map(([cat, label]) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  categoryFilter === cat
                    ? 'bg-[#142b4a] text-white border border-[#d1a64b]'
                    : 'border border-[#dfe7f0] bg-[#f3f6fb] text-[#142b4a] hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 @2xl:grid-cols-2">
          {filteredLaws.map((law) => {
            const isFav = favorites.has(law.index);
            const noteText = lawNotes[law.index] || '';
            const statusMeta = STATUS_LABELS[law.status];
            return (
              <article
                key={law.index}
                className="rounded-xl border border-[#dfe7f0] bg-white p-5 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                      <span className="font-mono font-bold tabular-nums text-[#142b4a]">
                        {law.year}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{language === 'my' ? CATEGORY_MY[law.category] : CATEGORY_EN[law.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${statusMeta.cls}`}>
                        {language === 'my' ? statusMeta.my : statusMeta.en}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onUpdateLawData(law.index, { isFavorite: !isFav })}
                      aria-label={language === 'my' ? `အကြိုက်ဆုံးမှတ်သားရန် ${law.titleMy || law.title}` : `${isFav ? 'Remove favorite' : 'Save favorite'} ${law.title}`}
                      className={`min-h-[36px] min-w-[36px] rounded-lg border flex items-center justify-center transition-colors ${
                        isFav
                          ? 'border-[#d1a64b] bg-[#fdf8ec] text-[#9a6b13]'
                          : 'border-[#dfe7f0] bg-white text-slate-400 hover:text-[#9a6b13]'
                      }`}
                    >
                      <Star className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <h3 className="text-base font-bold text-[#142b4a]">
                    {language === 'my' ? law.titleMy || law.title : law.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{law.summaryMy}</p>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-[#dfe7f0]">
                  {law.sourceIndices.length > 0 && (
                    <div className="flex flex-wrap gap-2 text-xs">
                      {law.sourceIndices.map((si) => {
                        const src = COMPENDIUM_SOURCES[si];
                        if (!src) return null;
                        return (
                          <a
                            key={si}
                            href={src[1]}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#27658c] font-medium underline hover:text-[#142b4a]"
                          >
                            <span>{src[0]}</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        );
                      })}
                    </div>
                  )}

                  {editingNoteIdx === law.index ? (
                    <div className="space-y-2">
                      <textarea
                        rows={3}
                        value={draftNoteText}
                        onChange={(e) => setDraftNoteText(e.target.value)}
                        placeholder={
                          language === 'my'
                            ? 'မူရင်းဥပဒေစာသား/မှတ်စု ထည့်သွင်းပါ...'
                            : 'Paste law text or study notes...'
                        }
                        className="w-full rounded-lg border border-[#dfe7f0] p-2 text-xs focus:border-[#142b4a] focus:outline-none"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => saveLawNote(law.index)}
                          className="min-h-[36px] rounded-md bg-[#142b4a] px-3 py-1 text-xs font-semibold text-white"
                        >
                          {language === 'my' ? 'သိမ်းဆည်းမည်' : 'Save Note'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingNoteIdx(null)}
                          className="min-h-[36px] rounded-md border border-[#dfe7f0] px-3 py-1 text-xs font-medium text-slate-700"
                        >
                          {language === 'my' ? 'ပယ်ဖျက်မည်' : 'Cancel'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      {noteText ? (
                        <p className="text-xs text-slate-600 line-clamp-2 flex-1">
                          <span className="font-semibold text-[#142b4a]">
                            {language === 'my' ? 'မှတ်စု — ' : 'Note: '}
                          </span>
                          {noteText}
                        </p>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {language === 'my' ? 'မှတ်စုမရှိသေးပါ' : 'No personal note yet'}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => startEditNote(law.index)}
                        className="min-h-[36px] rounded-md border border-[#dfe7f0] px-2.5 py-1 text-xs font-medium text-[#142b4a] hover:bg-[#f3f6fb] shrink-0"
                      >
                        {noteText
                          ? language === 'my'
                            ? 'မှတ်စုပြင်ရန်'
                            : 'Edit Note'
                          : language === 'my'
                            ? '+ မှတ်စု'
                            : '+ Note'}
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 03: Legal Terms Glossary & 21 Official Sources */}
      <section className="grid gap-6 @3xl:grid-cols-12">
        <div className="@3xl:col-span-5 rounded-xl border border-[#dfe7f0] bg-white p-4 @2xl:p-6 space-y-4">
          <div className="flex items-center gap-2 text-base font-bold text-[#142b4a] border-b border-[#dfe7f0] pb-3">
            <BookOpen className="h-4 w-4 text-[#27658c]" aria-hidden="true" />
            <h2>{language === 'my' ? 'ဥပဒေဝေါဟာရ အဘိဓာန်' : 'Legal Terms Glossary'}</h2>
          </div>
          <dl className="divide-y divide-[#dfe7f0] text-xs @2xl:text-sm">
            {LEGAL_TERMS_GLOSSARY.map(([term, def]) => (
              <div key={term} className="py-2.5">
                <dt className="font-bold text-[#142b4a]">{term}</dt>
                <dd className="text-slate-600 mt-0.5 leading-relaxed">{def}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="@3xl:col-span-7 rounded-xl border border-[#dfe7f0] bg-white p-4 @2xl:p-6 space-y-4">
          <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-center @2xl:justify-between border-b border-[#dfe7f0] pb-3">
            <h2 className="text-base font-bold text-[#142b4a]">
              {language === 'my'
                ? `တရားဝင် ဥပဒေနှင့် ရင်းမြစ် (၂၁) ခု (${filteredSources.length})`
                : `21 Official Legal & Notice Sources (${filteredSources.length})`}
            </h2>
            <input
              type="search"
              value={sourceQuery}
              onChange={(e) => setSourceQuery(e.target.value)}
              placeholder={language === 'my' ? 'ရင်းမြစ် ရှာရန်...' : 'Filter sources...'}
              className="min-h-[38px] rounded-lg border border-[#dfe7f0] px-3 py-1 text-xs focus:border-[#142b4a] focus:outline-none @2xl:w-56"
            />
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-[#dfe7f0]">
            {filteredSources.map((src) => (
              <div key={src.title + src.date} className="py-3 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs sm:text-sm font-bold text-[#142b4a] hover:text-[#27658c] hover:underline inline-flex items-center gap-1"
                  >
                    <span>{language === 'my' ? src.titleMy || src.title : src.title}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                  <span className="font-mono text-xs tabular-nums text-slate-500 shrink-0">
                    {language === 'my' ? src.dateMy || src.date : src.date}
                  </span>
                </div>
                <div className="text-xs text-[#27658c] font-medium">
                  {language === 'my' ? src.kindMy || src.kind : src.kind}
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {language === 'my' ? src.noteMy || src.note : src.note}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
