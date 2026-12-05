import { Monitor, MonitorSmartphone, PanelLeftClose, PanelLeftOpen, Smartphone } from 'lucide-react';
import type { Language } from '../types.ts';
import type { MainTabId } from './Header.tsx';

export type ViewMode = 'auto' | 'desktop' | 'mobile';

interface NavigationProps {
  activeTab: MainTabId;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  effectiveView: 'desktop' | 'mobile';
  sidebarCollapsed?: boolean;
  onToggleSidebarCollapse?: () => void;
}

const TAB_TITLES: Record<MainTabId, { my: string; en: string }> = {
  knowledge: { my: 'MIP SENTINEL · ပင်မ Dashboard', en: 'MIP SENTINEL · Dashboard' },
  ai: { my: 'စမတ် AI စိစစ်ရေးမှူး', en: 'Smart AI Desk' },
  casedesk: { my: 'အမှုစီမံခန့်ခွဲမှု စားပွဲ', en: 'Case Desk' },
  workflows: { my: 'လုပ်ငန်းစဉ် လမ်းညွှန်များ', en: 'Workflows & SOPs' },
  laws: { my: 'ဥပဒေနှင့် နည်းဥပဒေများ', en: 'Laws & Q&A' },
  learning: { my: 'သင်ကြားလေ့လာကျွမ်းကျင်ရေး', en: 'Academy & Training' },
};

export default function Navigation({
  activeTab,
  language,
  onChangeLanguage,
  viewMode,
  onChangeViewMode,
  effectiveView,
  sidebarCollapsed = false,
  onToggleSidebarCollapse,
}: NavigationProps) {
  const isMobile = effectiveView === 'mobile';
  const activeLabel = TAB_TITLES[activeTab];

  return (
    <div className="border-b border-[#dfe7f0] bg-white">
      <div
        className={`mx-auto flex flex-col gap-2 px-4 py-2.5 ${
          isMobile
            ? ''
            : 'max-w-[1440px] sm:px-6 lg:flex-row lg:items-center lg:justify-between'
        }`}
      >
        {/* Left: Sidebar Toggle (Desktop) + Breadcrumb & Attribution */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 min-w-0">
          {!isMobile && onToggleSidebarCollapse && (
            <button
              type="button"
              onClick={onToggleSidebarCollapse}
              title={
                sidebarCollapsed
                  ? language === 'my' ? 'ဘေးတိုက်မီနူး ဖြန့်ရန်' : 'Expand sidebar'
                  : language === 'my' ? 'ဘေးတိုက်မီနူး ခေါက်သိမ်းရန်' : 'Collapse sidebar'
              }
              className="hidden lg:inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[#dfe7f0] bg-[#f3f6fb] px-2.5 py-1 text-[11px] font-semibold text-[#142b4a] hover:bg-[#e7eef6] transition-colors shrink-0"
            >
              {sidebarCollapsed ? (
                <>
                  <PanelLeftOpen className="h-3.5 w-3.5 text-[#27658c]" aria-hidden="true" />
                  <span>{language === 'my' ? 'မီနူးဖြန့်' : 'Expand Menu'}</span>
                </>
              ) : (
                <>
                  <PanelLeftClose className="h-3.5 w-3.5 text-[#27658c]" aria-hidden="true" />
                  <span>{language === 'my' ? 'မီနူးခေါက်' : 'Fold Menu'}</span>
                </>
              )}
            </button>
          )}
          <span className="font-semibold text-[#142b4a] truncate">
            {language === 'my' ? activeLabel.my : activeLabel.en}
          </span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className="text-[#27658c] font-semibold tracking-tight whitespace-nowrap">
            Architected by Aung Thu Hein
          </span>
        </div>

        {/* Right: View Switcher (Auto / Desktop / Mobile) + Language Switch */}
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
          {/* Desktop View / Mobile View Segmented Switcher */}
          <div
            role="group"
            aria-label={language === 'my' ? 'မြင်ကွင်းပုံစံ ရွေးချယ်ရန်' : 'Display view mode'}
            className="inline-flex items-center rounded-lg border border-[#dfe7f0] bg-[#f3f6fb] p-0.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => onChangeViewMode('auto')}
              title={language === 'my' ? 'စက်အလိုက် အလိုအလျောက်' : 'Auto responsive'}
              className={`min-h-[34px] inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'auto'
                  ? 'bg-white text-[#142b4a] shadow-xs'
                  : 'text-slate-600 hover:text-[#142b4a]'
              }`}
            >
              <MonitorSmartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{language === 'my' ? 'Auto' : 'Auto'}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('desktop')}
              title={language === 'my' ? 'Desktop Dashboard မြင်ကွင်း' : 'Desktop Dashboard View'}
              className={`min-h-[34px] inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'desktop'
                  ? 'bg-[#142b4a] text-white'
                  : 'text-slate-600 hover:text-[#142b4a]'
              }`}
            >
              <Monitor className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{language === 'my' ? 'Desktop' : 'Desktop'}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('mobile')}
              title={language === 'my' ? 'Mobile ဖုန်းမြင်ကွင်း' : 'Mobile Phone View'}
              className={`min-h-[34px] inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'mobile'
                  ? 'bg-[#142b4a] text-white'
                  : 'text-slate-600 hover:text-[#142b4a]'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{language === 'my' ? 'Mobile' : 'Mobile'}</span>
            </button>
          </div>

          {/* Language Toggle */}
          <div
            role="group"
            aria-label={language === 'my' ? 'ဘာသာစကား ရွေးချယ်ရန်' : 'Language selector'}
            className="inline-flex items-center rounded-lg border border-[#dfe7f0] bg-[#f3f6fb] p-0.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => onChangeLanguage('my')}
              className={`min-h-[34px] rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                language === 'my'
                  ? 'bg-[#142b4a] text-white'
                  : 'text-slate-600 hover:text-[#142b4a]'
              }`}
            >
              မြန်မာ
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`min-h-[34px] rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                language === 'en'
                  ? 'bg-[#142b4a] text-white'
                  : 'text-slate-600 hover:text-[#142b4a]'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
