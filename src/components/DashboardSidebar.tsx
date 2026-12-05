import {
  BookOpen,
  Sparkles,
  FolderKanban,
  GitBranch,
  Scale,
  GraduationCap,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  X,
} from 'lucide-react';
import BrandLogo from './BrandLogo.tsx';
import type { Language } from '../types.ts';
import type { MainTabId } from './Header.tsx';

interface DashboardSidebarProps {
  activeTab: MainTabId;
  onSelectTab: (tab: MainTabId) => void;
  language: Language;
  casesCount: number;
  lawsCount: number;
  completedWeeksCount: number;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  mobileDrawerOpen?: boolean;
  onCloseMobileDrawer?: () => void;
  userDisplayName?: string;
  userEmail?: string;
  userPhotoUrl?: string;
  isAdmin?: boolean;
  onOpenAdminSecurity?: () => void;
  onSignOut?: () => void;
}

const SIDEBAR_ITEMS: {
  id: MainTabId;
  labelMy: string;
  labelEn: string;
  subMy: string;
  subEn: string;
  icon: React.ElementType;
}[] = [
  {
    id: 'knowledge',
    labelMy: 'ပင်မ Dashboard နှင့် ဗဟုသုတ',
    labelEn: 'Dashboard & Knowledge',
    subMy: 'မော်ဂျူး ၁၀ ခု · သမိုင်း',
    subEn: '10 Modules · History',
    icon: BookOpen,
  },
  {
    id: 'ai',
    labelMy: 'စမတ် AI စိစစ်ရေး',
    labelEn: 'Smart AI Desk',
    subMy: 'အမှုစိစစ် · စာရွက်စစ် · ဘာသာပြန်',
    subEn: 'Triage · Scan · Counter',
    icon: Sparkles,
  },
  {
    id: 'casedesk',
    labelMy: 'အမှုစီမံခန့်ခွဲမှု စားပွဲ',
    labelEn: 'Case Desk',
    subMy: 'PII Guard · Cloud Sync',
    subEn: 'PII Guard · Cloud Sync',
    icon: FolderKanban,
  },
  {
    id: 'workflows',
    labelMy: 'လုပ်ငန်းစဉ် လမ်းညွှန်များ',
    labelEn: 'Workflows & SOPs',
    subMy: 'ရုံးတွင်း/နယ်စပ် စစ်ဆေးချက်',
    subEn: 'Township · Border SOPs',
    icon: GitBranch,
  },
  {
    id: 'laws',
    labelMy: 'ဥပဒေနှင့် နည်းဥပဒေများ',
    labelEn: 'Laws & Q&A',
    subMy: '၁၈၆၄ – ၂၀၂၆ ဥပဒေပေါင်းချုပ်',
    subEn: '1864–2026 Compendium',
    icon: Scale,
  },
  {
    id: 'learning',
    labelMy: 'သင်ကြားလေ့လာကျွမ်းကျင်ရေး',
    labelEn: 'Staff Academy',
    subMy: '၈-ပတ် သင်ရိုး · စာမေးပွဲ',
    subEn: '8-Week Plan · Quizzes',
    icon: GraduationCap,
  },
];

export default function DashboardSidebar({
  activeTab,
  onSelectTab,
  language,
  casesCount,
  lawsCount,
  completedWeeksCount,
  collapsed = false,
  onToggleCollapse,
  mobileDrawerOpen = false,
  onCloseMobileDrawer,
  userDisplayName,
  userEmail,
  userPhotoUrl,
  isAdmin = false,
  onOpenAdminSecurity,
  onSignOut,
}: DashboardSidebarProps) {
  function getCountLabel(id: MainTabId): string {
    switch (id) {
      case 'knowledge':
        return '10';
      case 'ai':
        return 'AI';
      case 'casedesk':
        return String(casesCount);
      case 'workflows':
        return '10';
      case 'laws':
        return String(lawsCount);
      case 'learning':
        return `${completedWeeksCount}/8`;
    }
  }

  function renderSidebarBody(isDrawer: boolean) {
    const isRail = !isDrawer && collapsed;
    return (
      <div className="flex h-full flex-col justify-between bg-white border-r border-[#dfe7f0]">
        <div className={isRail ? 'p-2.5 space-y-4' : 'p-4 space-y-5'}>
          {/* Top Brand & Collapse Toggle */}
          <div
            className={`flex items-center border-b border-[#dfe7f0] pb-3 ${
              isRail ? 'flex-col gap-2' : 'justify-between gap-2'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandLogo className="h-8 w-8 shrink-0" />
              {!isRail && (
                <div className="min-w-0">
                  <div className="text-xs font-extrabold tracking-wide text-[#142b4a] truncate">
                    MIP <span className="text-[#9a6b13]">SENTINEL</span>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    {language === 'my'
                      ? 'လဝက ဉာဏ်ရည်မြင့် စီမံခန့်ခွဲမှု'
                      : 'Immigration Intelligence'}
                  </div>
                </div>
              )}
            </div>

            {isDrawer && onCloseMobileDrawer ? (
              <button
                type="button"
                onClick={onCloseMobileDrawer}
                aria-label={language === 'my' ? 'မီနူးပိတ်ရန်' : 'Close menu'}
                className="lg:hidden min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              onToggleCollapse && (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  title={
                    isRail
                      ? language === 'my' ? 'Dashboard ဖြန့်ရန်' : 'Expand Dashboard Sidebar'
                      : language === 'my' ? 'Dashboard ခေါက်သိမ်းရန်' : 'Collapse Dashboard Sidebar'
                  }
                  aria-label={
                    isRail
                      ? language === 'my' ? 'Dashboard ဖြန့်ရန်' : 'Expand sidebar'
                      : language === 'my' ? 'Dashboard ခေါက်သိမ်းရန်' : 'Collapse sidebar'
                  }
                  className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-[#dfe7f0] bg-[#f8fafc] text-[#142b4a] hover:bg-[#eef3f9] transition-colors shrink-0"
                >
                  {isRail ? (
                    <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              )
            )}
          </div>

          <nav
            aria-label={language === 'my' ? 'စားပွဲ ဘေးတိုက်မီနူး' : 'Dashboard Sidebar Navigation'}
            className="space-y-1.5"
          >
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const label = language === 'my' ? item.labelMy : item.labelEn;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={isRail ? `${label} (${getCountLabel(item.id)})` : undefined}
                  onClick={() => {
                    onSelectTab(item.id);
                    if (isDrawer && onCloseMobileDrawer) onCloseMobileDrawer();
                  }}
                  className={`w-full min-h-[44px] rounded-xl transition-colors flex items-center ${
                    isRail ? 'justify-center px-2 py-2.5' : 'justify-between gap-2.5 px-3 py-2.5 text-left'
                  } ${
                    isActive
                      ? 'bg-[#142b4a] text-white'
                      : 'text-[#142b4a] hover:bg-[#f3f6fb]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#f6d98e]' : 'text-[#27658c]'}`}
                      aria-hidden="true"
                    />
                    {!isRail && (
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{label}</div>
                        <div
                          className={`text-[10px] truncate mt-0.5 ${
                            isActive ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {language === 'my' ? item.subMy : item.subEn}
                        </div>
                      </div>
                    )}
                  </div>
                  {!isRail && (
                    <span
                      className={`font-mono text-[11px] font-semibold tabular-nums shrink-0 ${
                        isActive ? 'text-[#f6d98e]' : 'text-slate-500'
                      }`}
                    >
                      {getCountLabel(item.id)}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {isAdmin && onOpenAdminSecurity && (
            <div className="pt-2 border-t border-[#dfe7f0]">
              <button
                type="button"
                onClick={() => {
                  onOpenAdminSecurity();
                  if (isDrawer && onCloseMobileDrawer) onCloseMobileDrawer();
                }}
                title={
                  language === 'my'
                    ? 'Admin လုံခြုံရေးနှင့် ဝန်ထမ်းခွင့်ပြုချက်'
                    : 'Admin Security & Access Control'
                }
                className={`w-full min-h-[40px] rounded-xl border border-[#d1a64b]/60 bg-[#fdf9ee] text-[#142b4a] hover:bg-[#f9efd3] transition-colors flex items-center ${
                  isRail ? 'justify-center px-2' : 'gap-2 px-3 py-2 text-left'
                }`}
              >
                <ShieldCheck className="h-4 w-4 text-[#9a6b13] shrink-0" aria-hidden="true" />
                {!isRail && (
                  <span className="text-xs font-bold truncate">
                    {language === 'my' ? 'Admin လုံခြုံရေးထိန်းချုပ်' : 'Admin Security'}
                  </span>
                )}
              </button>
            </div>
          )}
        </div>

        <div
          className={`border-t border-[#dfe7f0] bg-[#f8fafc] text-[11px] text-slate-600 ${
            isRail ? 'p-2.5 flex flex-col items-center gap-2' : 'p-4 space-y-3'
          }`}
        >
          {(userDisplayName || userEmail) &&
            (isRail ? (
              onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  title={`${userEmail || userDisplayName} — ${language === 'my' ? 'အကောင့်မှ ထွက်ရန်' : 'Sign out'}`}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[#dfe7f0] bg-white text-slate-600 hover:text-rose-700"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </button>
              )
            ) : (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#dfe7f0] bg-white p-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  {userPhotoUrl ? (
                    <img
                      src={userPhotoUrl}
                      alt={userDisplayName || 'Staff'}
                      referrerPolicy="no-referrer"
                      className="h-7 w-7 rounded-full border border-[#d1a64b] object-cover shrink-0"
                    />
                  ) : (
                    <span className="h-7 w-7 rounded-full bg-[#142b4a] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                      {(userDisplayName || userEmail || 'M').slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#142b4a] truncate">
                      {userDisplayName || userEmail?.split('@')[0]}
                      {isAdmin && (
                        <span className="ml-1 text-[10px] font-semibold text-[#9a6b13]">· Admin</span>
                      )}
                    </div>
                    {userEmail && (
                      <div className="text-[10px] text-slate-500 truncate">{userEmail}</div>
                    )}
                  </div>
                </div>
                {onSignOut && (
                  <button
                    type="button"
                    onClick={onSignOut}
                    title={language === 'my' ? 'အကောင့်မှ ထွက်ရန်' : 'Sign out'}
                    className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-rose-700"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}

          {!isRail && (
            <div>
              <div className="font-bold tracking-tight text-[#142b4a]">
                Architected by Aung Thu Hein
              </div>
              <div className="text-slate-500 leading-relaxed mt-0.5">
                {language === 'my'
                  ? 'Gmail Sync · PII Guard · ဗဟုသုတစားပွဲ'
                  : 'Gmail Sync · PII Guard · Cloud DB'}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Persistent Collapsible Desktop Sidebar (>= lg) */}
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto overflow-x-hidden">
          {renderSidebarBody(false)}
        </div>
      </aside>

      {/* Slide-over Sidebar Drawer when user forces Desktop View on < lg */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={onCloseMobileDrawer}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full shadow-xl">
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}
    </>
  );
}
