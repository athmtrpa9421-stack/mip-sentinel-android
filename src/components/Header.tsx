import { LogOut, Menu, ShieldCheck, Sparkles } from 'lucide-react';
import BrandLogo from './BrandLogo.tsx';
import type { Language } from '../types.ts';

export type MainTabId = 'knowledge' | 'ai' | 'casedesk' | 'workflows' | 'laws' | 'learning';

interface HeaderProps {
  activeTab: MainTabId;
  onSelectTab: (tab: MainTabId) => void;
  language: Language;
  effectiveView: 'desktop' | 'mobile';
  onOpenDrawer?: () => void;
  userDisplayName?: string;
  userEmail?: string;
  userPhotoUrl?: string;
  isAdmin?: boolean;
  onOpenAdminSecurity?: () => void;
  onSignOut?: () => void;
}

const TOP_NAV_ITEMS: { id: MainTabId; labelMy: string; labelEn: string }[] = [
  { id: 'knowledge', labelMy: 'ဌာနဗဟုသုတ', labelEn: 'Dashboard' },
  { id: 'casedesk', labelMy: 'အမှုစီမံခန့်ခွဲမှု', labelEn: 'Case Desk' },
  { id: 'workflows', labelMy: 'လုပ်ငန်းစဉ်', labelEn: 'Workflows' },
  { id: 'laws', labelMy: 'ဥပဒေ', labelEn: 'Laws' },
  { id: 'learning', labelMy: 'သင်ကြားရေး', labelEn: 'Academy' },
];

export default function Header({
  activeTab,
  onSelectTab,
  language,
  effectiveView,
  onOpenDrawer,
  userDisplayName,
  userEmail,
  userPhotoUrl,
  isAdmin = false,
  onOpenAdminSecurity,
  onSignOut,
}: HeaderProps) {
  const isMobile = effectiveView === 'mobile';
  const shortName = userDisplayName || userEmail?.split('@')[0] || '';

  return (
    <header className="sticky top-0 z-30 border-b-2 border-[#d1a64b] bg-gradient-to-r from-[#142b4a] to-[#1e4569] text-white">
      <div
        className={`mx-auto flex items-center justify-between gap-3 sm:gap-6 px-4 sm:px-6 ${
          isMobile ? 'h-12' : 'h-14 max-w-[1440px]'
        }`}
      >
        {/* Zone 1: Brand Title */}
        <div className="flex items-center gap-2 min-w-0">
          {!isMobile && onOpenDrawer && (
            <button
              type="button"
              onClick={onOpenDrawer}
              aria-label={language === 'my' ? 'ဘေးတိုက်မီနူး ဖွင့်ရန်' : 'Open sidebar'}
              className="lg:hidden min-h-[40px] min-w-[40px] -ml-1.5 flex items-center justify-center rounded-lg text-slate-200 hover:bg-white/10 hover:text-white"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onSelectTab('knowledge')}
            className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#d1a64b]"
          >
            <BrandLogo className="h-7 w-7 sm:h-8 sm:w-8 shrink-0" />
            <span className="text-sm sm:text-base font-extrabold tracking-wide text-white">
              MIP <span className="text-[#f6d98e]">SENTINEL</span>
            </span>
          </button>
        </div>

        {/* Zone 2: Concise single-line navigation links (Desktop Dashboard View) */}
        {!isMobile && (
          <nav
            aria-label={language === 'my' ? 'အဓိက ကဏ္ဍများ' : 'Primary Navigation'}
            className="hidden md:flex items-center gap-5 lg:gap-7"
          >
            {TOP_NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-4 text-xs lg:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#d1a64b] ${
                    isActive ? 'text-[#f6d98e]' : 'text-slate-200 hover:text-white'
                  }`}
                >
                  {language === 'my' ? item.labelMy : item.labelEn}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2.5px] bg-[#d1a64b]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        )}

        {/* Zone 3: Smart AI CTA + Admin Security + Signed-in Account */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('ai')}
            className={`inline-flex items-center gap-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isMobile ? 'min-h-[34px] px-2.5 py-1 text-xs' : 'min-h-[36px] px-3.5 py-1.5 text-xs'
            } ${
              activeTab === 'ai'
                ? 'bg-[#f6d98e] text-[#142b4a]'
                : 'bg-[#d1a64b] text-[#142b4a] hover:bg-[#e1ba62]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{language === 'my' ? 'စမတ် AI' : 'Smart AI'}</span>
          </button>

          {isAdmin && onOpenAdminSecurity && (
            <button
              type="button"
              onClick={onOpenAdminSecurity}
              title={
                language === 'my'
                  ? 'Admin လုံခြုံရေးနှင့် ဝန်ထမ်းခွင့်ပြုချက်'
                  : 'Admin Security & Access Control'
              }
              aria-label={language === 'my' ? 'Admin လုံခြုံရေး' : 'Admin Security'}
              className={`inline-flex items-center gap-1 rounded-lg border border-[#d1a64b]/60 bg-white/10 text-[#f6d98e] hover:bg-white/20 transition-colors shrink-0 ${
                isMobile ? 'min-h-[34px] px-2 py-1 text-[11px]' : 'min-h-[36px] px-2.5 py-1.5 text-xs'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {!isMobile && <span className="hidden lg:inline">Admin</span>}
            </button>
          )}

          {onSignOut && (
            <div className="flex items-center gap-1.5 border-l border-white/20 pl-1.5 sm:pl-2">
              {!isMobile && shortName && (
                <div className="hidden xl:flex items-center gap-2 max-w-[140px]">
                  {userPhotoUrl ? (
                    <img
                      src={userPhotoUrl}
                      alt={shortName}
                      referrerPolicy="no-referrer"
                      className="h-6 w-6 rounded-full border border-[#d1a64b] object-cover shrink-0"
                    />
                  ) : (
                    <span className="h-6 w-6 rounded-full bg-white/15 text-[10px] font-bold flex items-center justify-center shrink-0">
                      {shortName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="text-[11px] font-medium text-slate-100 truncate">
                    {shortName}
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={onSignOut}
                title={
                  userEmail
                    ? `${userEmail} — ${language === 'my' ? 'အကောင့်မှ ထွက်ရန်' : 'Sign out'}`
                    : language === 'my'
                      ? 'အကောင့်မှ ထွက်ရန်'
                      : 'Sign out'
                }
                aria-label={language === 'my' ? 'အကောင့်မှ ထွက်ရန်' : 'Sign out'}
                className={`inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 ${
                  isMobile ? 'min-h-[34px] px-2 py-1 text-[11px]' : 'min-h-[36px] px-2.5 py-1.5 text-xs'
                }`}
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {!isMobile && (
                  <span className="hidden sm:inline">
                    {language === 'my' ? 'ထွက်ရန်' : 'Sign out'}
                  </span>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
