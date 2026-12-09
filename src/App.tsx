import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, signOutUser } from './firebase.ts';
import {
  checkUserAccessAllowed,
  createFirestoreCase,
  createFirestoreStudyNote,
  deleteFirestoreCase,
  deleteFirestoreStudyNote,
  subscribeLawUserData,
  subscribeStudyNotes,
  subscribeStudyProgress,
  subscribeUserCases,
  syncUserProfileOnLogin,
  updateFirestoreCase,
  upsertFirestoreLawUserData,
  upsertFirestoreStudyProgress,
  type WorkspaceUserProfile,
} from './services/firestoreData.ts';
import AuthGate from './components/AuthGate.tsx';
import PendingApprovalScreen from './components/PendingApprovalScreen.tsx';
import AdminSecurityModal from './components/AdminSecurityModal.tsx';
import BrandLogo from './components/BrandLogo.tsx';
import Header, { type MainTabId } from './components/Header.tsx';
import Navigation, { type ViewMode } from './components/Navigation.tsx';
import DashboardSidebar from './components/DashboardSidebar.tsx';
import MobileBottomNav from './components/MobileBottomNav.tsx';
import KnowledgeTab from './components/KnowledgeTab.tsx';
import AiDeskTab from './components/AiDeskTab.tsx';
import CaseDeskTab from './components/CaseDeskTab.tsx';
import WorkflowTab from './components/WorkflowTab.tsx';
import LawsTab from './components/LawsTab.tsx';
import LearningHubTab from './components/LearningHubTab.tsx';
import { LAWS_COMPENDIUM } from './data/lawsData.ts';
import type { AiCasePrefill, CaseRecord, Language, ServiceId, StudyNote } from './types.ts';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [accessChecked, setAccessChecked] = useState(false);
  const [accessAllowed, setAccessAllowed] = useState(true);
  const [userProfile, setUserProfile] = useState<WorkspaceUserProfile | null>(null);
  const [firestoreError, setFirestoreError] = useState<Error | null>(null);
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<MainTabId>('knowledge');
  const [language, setLanguage] = useState<Language>('my');
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    try {
      const saved = localStorage.getItem('mip_view_mode');
      if (saved === 'desktop' || saved === 'mobile' || saved === 'auto') return saved;
    } catch {
      // ignore storage failure
    }
    return 'auto';
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('mip_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [isSmallViewport, setIsSmallViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  );
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [caseInitialService, setCaseInitialService] = useState<ServiceId | null>(null);
  const [aiPrefill, setAiPrefill] = useState<AiCasePrefill | null>(null);

  // Per-user Firestore Realtime State
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [loadingCases, setLoadingCases] = useState(true);
  const [studyNotes, setStudyNotes] = useState<StudyNote[]>([]);
  const [completedWeeks, setCompletedWeeks] = useState<Set<number>>(new Set());
  const [existingProgressWeeks, setExistingProgressWeeks] = useState<Set<number>>(new Set());
  const [lawFavorites, setLawFavorites] = useState<Set<number>>(new Set());
  const [lawNotes, setLawNotes] = useState<Record<number, string>>({});
  const [existingLawIndices, setExistingLawIndices] = useState<Set<number>>(new Set());

  if (firestoreError) {
    throw firestoreError;
  }

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    const update = () => setIsSmallViewport(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('mip_view_mode', viewMode);
    } catch {
      // ignore storage failure
    }
  }, [viewMode]);

  useEffect(() => {
    try {
      localStorage.setItem('mip_sidebar_collapsed', String(sidebarCollapsed));
    } catch {
      // ignore storage failure
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setAccessChecked(true);
        setAccessAllowed(true);
        setUserProfile(null);
        setCases([]);
        setStudyNotes([]);
        setCompletedWeeks(new Set());
        setExistingProgressWeeks(new Set());
        setLawFavorites(new Set());
        setLawNotes({});
        setExistingLawIndices(new Set());
        setLoadingCases(false);
        setAdminModalOpen(false);
      } else {
        setAccessChecked(false);
      }
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;

    let cancelled = false;
    let unsubCases: (() => void) | undefined;
    let unsubNotes: (() => void) | undefined;
    let unsubLaws: (() => void) | undefined;
    let unsubProgress: (() => void) | undefined;

    setLoadingCases(true);

    checkUserAccessAllowed(firebaseUser)
      .then(({ allowed }) => {
        if (cancelled) return;
        setAccessAllowed(allowed);
        setAccessChecked(true);
        if (!allowed) {
          setLoadingCases(false);
          return;
        }

        syncUserProfileOnLogin(firebaseUser)
          .then((profile) => {
            if (!cancelled) setUserProfile(profile);
          })
          .catch((err) => {
            if (!cancelled && err instanceof Error) setFirestoreError(err);
          });

        unsubCases = subscribeUserCases(
          firebaseUser.uid,
          (list) => {
            if (!cancelled) {
              setCases(list);
              setLoadingCases(false);
            }
          },
          (err) => {
            if (!cancelled) setFirestoreError(err);
          }
        );

        unsubNotes = subscribeStudyNotes(
          firebaseUser.uid,
          (notes) => {
            if (!cancelled) setStudyNotes(notes);
          },
          (err) => {
            if (!cancelled) setFirestoreError(err);
          }
        );

        unsubLaws = subscribeLawUserData(
          firebaseUser.uid,
          (state) => {
            if (!cancelled) {
              setLawFavorites(state.favorites);
              setLawNotes(state.notes);
              setExistingLawIndices(state.existingIndices);
            }
          },
          (err) => {
            if (!cancelled) setFirestoreError(err);
          }
        );

        unsubProgress = subscribeStudyProgress(
          firebaseUser.uid,
          (state) => {
            if (!cancelled) {
              setCompletedWeeks(state.completedWeeks);
              setExistingProgressWeeks(state.existingWeeks);
            }
          },
          (err) => {
            if (!cancelled) setFirestoreError(err);
          }
        );
      })
      .catch((err) => {
        if (!cancelled && err instanceof Error) setFirestoreError(err);
      });

    return () => {
      cancelled = true;
      if (unsubCases) unsubCases();
      if (unsubNotes) unsubNotes();
      if (unsubLaws) unsubLaws();
      if (unsubProgress) unsubProgress();
    };
  }, [authReady, firebaseUser]);

  if (!authReady || (firebaseUser && !accessChecked)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f3f6fb] text-[#142b4a] px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <BrandLogo className="h-12 w-12 animate-pulse" />
          <div className="text-sm font-extrabold tracking-wide">
            MIP <span className="text-[#9a6b13]">SENTINEL</span>
          </div>
          <div className="text-xs text-slate-500">
            {language === 'my' ? 'အကောင့်စနစ် ချိတ်ဆက်နေပါသည်...' : 'Connecting workspace...'}
          </div>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <AuthGate language={language} onChangeLanguage={setLanguage} />;
  }

  if (!accessAllowed) {
    return (
      <PendingApprovalScreen
        language={language}
        userEmail={firebaseUser.email || ''}
        onSignOut={signOutUser}
      />
    );
  }

  const effectiveView: 'desktop' | 'mobile' =
    viewMode === 'desktop'
      ? 'desktop'
      : viewMode === 'mobile'
        ? 'mobile'
        : isSmallViewport
          ? 'mobile'
          : 'desktop';

  const isDesktopPreviewingMobile = effectiveView === 'mobile' && !isSmallViewport;
  const displayName =
    userProfile?.displayName ||
    firebaseUser.displayName ||
    firebaseUser.email?.split('@')[0] ||
    'MIP Staff';
  const userEmail = firebaseUser.email || '';
  const userPhotoUrl = userProfile?.photoURL || firebaseUser.photoURL || undefined;
  const isAdmin =
    Boolean(userProfile?.isAdmin) ||
    (userEmail === 'aungthuheinath1431999@gmail.com' && firebaseUser.emailVerified);

  async function handleUpdateLawData(
    index: number,
    patch: { isFavorite?: boolean; noteText?: string }
  ) {
    if (!firebaseUser) return;
    const nextFav = typeof patch.isFavorite === 'boolean' ? patch.isFavorite : lawFavorites.has(index);
    const nextNote = typeof patch.noteText === 'string' ? patch.noteText : (lawNotes[index] || '');
    const exists = existingLawIndices.has(index);

    await upsertFirestoreLawUserData(firebaseUser.uid, index, nextFav, nextNote, exists);
  }

  async function handleToggleWeek(week: number, completed: boolean) {
    if (!firebaseUser) return;
    const exists = existingProgressWeeks.has(week);
    await upsertFirestoreStudyProgress(firebaseUser.uid, week, completed, exists);
  }

  async function handleCreateStudyNote(title: string, content: string) {
    if (!firebaseUser) return;
    await createFirestoreStudyNote(firebaseUser.uid, title, content);
  }

  async function handleDeleteStudyNote(id: string) {
    await deleteFirestoreStudyNote(id);
  }

  async function handleCreateCase(payload: Partial<CaseRecord>): Promise<CaseRecord> {
    if (!firebaseUser) throw new Error('Sign in required');
    return createFirestoreCase(firebaseUser, payload);
  }

  async function handleUpdateCase(id: string, payload: Partial<CaseRecord>): Promise<CaseRecord> {
    if (!firebaseUser) throw new Error('Sign in required');
    return updateFirestoreCase(firebaseUser, id, payload);
  }

  async function handleDeleteCase(id: string): Promise<void> {
    await deleteFirestoreCase(id);
  }

  async function handleSignOut() {
    await signOutUser();
  }

  function handleSelectTab(tab: MainTabId) {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenWorkflowInCaseDesk(serviceId: string) {
    setCaseInitialService(serviceId as ServiceId);
    handleSelectTab('casedesk');
  }

  function handleSendAiToCaseDesk(prefill: AiCasePrefill) {
    setCaseInitialService(prefill.serviceId);
    setAiPrefill(prefill);
    handleSelectTab('casedesk');
  }

  const activeContent = (
    <div className="@container min-w-0">
      {activeTab === 'knowledge' && (
        <KnowledgeTab
          language={language}
          onNavigateTab={(tab) => handleSelectTab(tab)}
          casesCount={cases.length}
          lawsCount={LAWS_COMPENDIUM.length}
          lawFavoritesCount={lawFavorites.size}
          completedWeeksCount={completedWeeks.size}
          studyNotesCount={studyNotes.length}
        />
      )}

      {activeTab === 'ai' && (
        <AiDeskTab language={language} onSendToCaseDesk={handleSendAiToCaseDesk} />
      )}

      {activeTab === 'casedesk' && (
        <CaseDeskTab
          language={language}
          cases={cases}
          loadingCases={loadingCases}
          isAdmin={isAdmin}
          initialServiceId={caseInitialService}
          aiPrefill={aiPrefill}
          onClearAiPrefill={() => setAiPrefill(null)}
          onCreateCase={handleCreateCase}
          onUpdateCase={handleUpdateCase}
          onDeleteCase={handleDeleteCase}
        />
      )}

      {activeTab === 'workflows' && (
        <WorkflowTab
          language={language}
          onOpenInCaseDesk={handleOpenWorkflowInCaseDesk}
        />
      )}

      {activeTab === 'laws' && (
        <LawsTab
          language={language}
          favorites={lawFavorites}
          lawNotes={lawNotes}
          onUpdateLawData={handleUpdateLawData}
        />
      )}

      {activeTab === 'learning' && (
        <LearningHubTab
          language={language}
          completedWeeks={completedWeeks}
          studyNotes={studyNotes}
          onToggleWeek={handleToggleWeek}
          onCreateStudyNote={handleCreateStudyNote}
          onDeleteStudyNote={handleDeleteStudyNote}
        />
      )}
    </div>
  );

  const adminModal = isAdmin ? (
    <AdminSecurityModal
      open={adminModalOpen}
      onClose={() => setAdminModalOpen(false)}
      adminUid={firebaseUser.uid}
      adminEmail={userEmail}
      language={language}
    />
  ) : null;

  // Desktop previewing Mobile View
  if (isDesktopPreviewingMobile) {
    return (
      <div className="min-h-screen flex flex-col items-center bg-[#e8eef5] text-[#162436] px-4 py-4">
        {adminModal}
        <div className="mb-3 flex w-full max-w-[420px] items-center justify-between gap-2 rounded-xl border border-[#dfe7f0] bg-white px-3 py-2 shadow-xs">
          <span className="text-xs font-semibold text-[#142b4a]">
            {language === 'my' ? 'Mobile View (ဖုန်းမြင်ကွင်း)' : 'Mobile View Preview'}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode('desktop')}
              className="min-h-[32px] rounded-lg bg-[#142b4a] px-3 py-1 text-xs font-semibold text-white hover:bg-[#1e4569]"
            >
              {language === 'my' ? 'Desktop View သို့' : 'Switch to Desktop'}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('auto')}
              className="min-h-[32px] rounded-lg border border-[#dfe7f0] bg-[#f3f6fb] px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              Auto
            </button>
          </div>
        </div>

        <div className="w-full max-w-[420px] flex flex-col rounded-[28px] border-[5px] border-[#142b4a] bg-[#f3f6fb] shadow-xl overflow-hidden h-[calc(100vh-5.5rem)] min-h-[640px] max-h-[860px]">
          <Header
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            language={language}
            effectiveView="mobile"
            userDisplayName={displayName}
            userEmail={userEmail}
            userPhotoUrl={userPhotoUrl}
            isAdmin={isAdmin}
            onOpenAdminSecurity={() => setAdminModalOpen(true)}
            onSignOut={handleSignOut}
          />

          <div className="flex-1 overflow-y-auto overflow-x-hidden">
            <Navigation
              activeTab={activeTab}
              language={language}
              onChangeLanguage={setLanguage}
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
              effectiveView="mobile"
            />
            <main className="px-3.5 py-4">{activeContent}</main>
            <footer className="border-t border-[#dfe7f0] bg-white px-4 py-4 text-[11px] text-slate-600">
              <div className="font-bold tracking-tight text-[#142b4a]">
                MIP SENTINEL · Designed &amp; Engineered by Aung Thu Hein
              </div>
              <div className="mt-0.5 text-slate-500">
                {language === 'my'
                  ? 'တရားဝင် ဝန်ကြီးဌာန လုပ်ထုံးလုပ်နည်းများဖြင့် အမြဲအတည်ပြုပါ'
                  : 'Verify against official Ministry SOPs'}
              </div>
            </footer>
          </div>

          <MobileBottomNav
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            language={language}
            pinnedInsideFrame
          />
        </div>
      </div>
    );
  }

  // Native Mobile View (< 1024px in Auto, or forced Mobile on mobile device)
  if (effectiveView === 'mobile') {
    return (
      <div className="mip-scenic-shell min-h-screen flex flex-col text-[#162436] overflow-x-hidden pb-16">
        {adminModal}
        <Header
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          language={language}
          effectiveView="mobile"
          userDisplayName={displayName}
          userEmail={userEmail}
          userPhotoUrl={userPhotoUrl}
          isAdmin={isAdmin}
          onOpenAdminSecurity={() => setAdminModalOpen(true)}
          onSignOut={handleSignOut}
        />

        <Navigation
          activeTab={activeTab}
          language={language}
          onChangeLanguage={setLanguage}
          viewMode={viewMode}
          onChangeViewMode={setViewMode}
          effectiveView="mobile"
        />

        <main className="mip-scenic-workspace flex-1 w-full px-3.5 py-4">{activeContent}</main>

        <footer className="border-t-2 border-[#d1a64b] bg-[#142b4a] py-4 px-4 text-xs text-slate-200">
          <div className="font-bold tracking-tight text-white">
            MIP SENTINEL · Designed &amp; Engineered by Aung Thu Hein
          </div>
          <div className="text-slate-300 mt-0.5 text-[11px]">
            {language === 'my'
              ? 'တရားဝင် ဝန်ကြီးဌာန လုပ်ထုံးလုပ်နည်းများဖြင့် အမြဲတိုက်ဆိုင်အတည်ပြုပါ'
              : 'Verify internal procedures against official Ministry SOPs'}
          </div>
        </footer>

        <MobileBottomNav
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          language={language}
        />
      </div>
    );
  }

  // Desktop Dashboard View (Collapsible Sidebar + Workspace Toolbar + Fluid Multi-Column Canvas)
  return (
    <div className="mip-scenic-shell min-h-screen flex flex-col text-[#162436]">
      {adminModal}
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        language={language}
        effectiveView="desktop"
        onOpenDrawer={() => setMobileDrawerOpen(true)}
        userDisplayName={displayName}
        userEmail={userEmail}
        userPhotoUrl={userPhotoUrl}
        isAdmin={isAdmin}
        onOpenAdminSecurity={() => setAdminModalOpen(true)}
        onSignOut={handleSignOut}
      />

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 min-w-0">
        <DashboardSidebar
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          language={language}
          casesCount={cases.length}
          lawsCount={LAWS_COMPENDIUM.length}
          completedWeeksCount={completedWeeks.size}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          mobileDrawerOpen={mobileDrawerOpen}
          onCloseMobileDrawer={() => setMobileDrawerOpen(false)}
          userDisplayName={displayName}
          userEmail={userEmail}
          userPhotoUrl={userPhotoUrl}
          isAdmin={isAdmin}
          onOpenAdminSecurity={() => setAdminModalOpen(true)}
          onSignOut={handleSignOut}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <Navigation
            activeTab={activeTab}
            language={language}
            onChangeLanguage={setLanguage}
            viewMode={viewMode}
            onChangeViewMode={setViewMode}
            effectiveView="desktop"
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebarCollapse={() => setSidebarCollapsed((c) => !c)}
          />

          <main className="mip-scenic-workspace flex-1 w-full px-4 py-6 sm:px-6 lg:px-8">{activeContent}</main>

          <footer className="border-t-2 border-[#d1a64b] bg-[#142b4a] py-5 px-4 sm:px-6 lg:px-8 text-xs text-slate-200">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div className="font-bold tracking-tight text-white">
                MIP SENTINEL · Designed &amp; Engineered by Aung Thu Hein
              </div>
              <div className="text-slate-300">
                {language === 'my'
                  ? 'တရားဝင် ဝန်ကြီးဌာန လုပ်ထုံးလုပ်နည်း၊ ပြန်တမ်းနှင့် ဝန်ထမ်းရေးရာ ညွှန်ကြားချက်များဖြင့် အမြဲတိုက်ဆိုင်အတည်ပြုပါ'
                  : 'Verify internal procedures against official Ministry SOPs, Gazette texts, and HR circulars'}
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
