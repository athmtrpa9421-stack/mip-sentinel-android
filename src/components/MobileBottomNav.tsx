import {
  BookOpen,
  Sparkles,
  FolderKanban,
  GitBranch,
  Scale,
  GraduationCap,
} from 'lucide-react';
import type { Language } from '../types.ts';
import type { MainTabId } from './Header.tsx';

interface MobileBottomNavProps {
  activeTab: MainTabId;
  onSelectTab: (tab: MainTabId) => void;
  language: Language;
  pinnedInsideFrame?: boolean;
}

const MOBILE_TABS: {
  id: MainTabId;
  shortMy: string;
  shortEn: string;
  icon: React.ElementType;
}[] = [
  { id: 'knowledge', shortMy: 'ပင်မ', shortEn: 'Home', icon: BookOpen },
  { id: 'ai', shortMy: 'AI', shortEn: 'AI', icon: Sparkles },
  { id: 'casedesk', shortMy: 'အမှု', shortEn: 'Cases', icon: FolderKanban },
  { id: 'workflows', shortMy: 'လုပ်ငန်း', shortEn: 'Flow', icon: GitBranch },
  { id: 'laws', shortMy: 'ဥပဒေ', shortEn: 'Laws', icon: Scale },
  { id: 'learning', shortMy: 'သင်တန်း', shortEn: 'Learn', icon: GraduationCap },
];

export default function MobileBottomNav({
  activeTab,
  onSelectTab,
  language,
  pinnedInsideFrame = false,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label={language === 'my' ? 'မိုဘိုင်း အောက်ခြေမီနူး' : 'Mobile Bottom Navigation'}
      className={`${
        pinnedInsideFrame ? 'sticky bottom-0 left-0 right-0 z-30' : 'fixed bottom-0 left-0 right-0 z-40'
      } border-t border-[#dfe7f0] bg-white/95 backdrop-blur-md`}
    >
      <div className="mx-auto grid max-w-md grid-cols-6 items-center h-14 px-1">
        {MOBILE_TABS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-lg px-1 transition-colors ${
                isActive ? 'text-[#142b4a]' : 'text-slate-500 hover:text-[#142b4a]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-2 h-[2.5px] rounded-b bg-[#d1a64b]"
                />
              )}
              <Icon
                className={`h-[19px] w-[19px] shrink-0 ${
                  isActive ? 'text-[#142b4a]' : 'text-slate-500'
                }`}
                aria-hidden="true"
              />
              <span
                className={`text-[10px] leading-tight whitespace-nowrap truncate max-w-full ${
                  isActive ? 'font-bold text-[#142b4a]' : 'font-medium'
                }`}
              >
                {language === 'my' ? item.shortMy : item.shortEn}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
