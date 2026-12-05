import { useState } from 'react';
import { BookOpen, FolderKanban, ShieldCheck, Sparkles } from 'lucide-react';
import BrandLogo from './BrandLogo.tsx';
import { signInWithGoogle } from '../firebase.ts';
import type { Language } from '../types.ts';

interface AuthGateProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
}

export default function AuthGate({ language, onChangeLanguage }: AuthGateProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogleSignIn() {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      if (raw.includes('popup-closed-by-user')) {
        setError(
          language === 'my'
            ? 'Google Sign-In ဝင်းဒိုးကို ပိတ်လိုက်ပါသည်။ ထပ်မံကြိုးစားပါ။'
            : 'Sign-in popup was closed. Please try again.'
        );
      } else if (raw.includes('popup-blocked')) {
        setError(
          language === 'my'
            ? 'Browser မှ Popup ပိတ်ထားပါသဖြင့် Popup ခွင့်ပြုပြီး ထပ်မံဝင်ရောက်ပါ။'
            : 'Browser blocked the sign-in popup. Allow popups and try again.'
        );
      } else {
        setError(
          language === 'my'
            ? `Gmail ဖြင့် ဝင်ရောက်မှု မအောင်မြင်ပါ (${raw})။`
            : `Google sign-in failed: ${raw}`
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f3f6fb] text-[#162436]">
      {/* Top Accent Bar */}
      <header className="border-b-2 border-[#d1a64b] bg-gradient-to-r from-[#142b4a] to-[#1e4569] text-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <BrandLogo className="h-8 w-8 shrink-0" />
            <span className="text-sm sm:text-base font-extrabold tracking-wide">
              MIP <span className="text-[#f6d98e]">SENTINEL</span>
            </span>
          </div>

          <div
            role="group"
            aria-label="Language"
            className="inline-flex items-center rounded-lg border border-white/20 bg-white/10 p-0.5"
          >
            <button
              type="button"
              onClick={() => onChangeLanguage('my')}
              className={`min-h-[32px] rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                language === 'my' ? 'bg-[#d1a64b] text-[#142b4a]' : 'text-slate-200 hover:text-white'
              }`}
            >
              မြန်မာ
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`min-h-[32px] rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                language === 'en' ? 'bg-[#d1a64b] text-[#142b4a]' : 'text-slate-200 hover:text-white'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-4xl grid gap-6 lg:grid-cols-[1.15fr_0.95fr] items-stretch">
          {/* Left Panel: Platform Overview */}
          <section className="rounded-2xl border border-[#dfe7f0] bg-gradient-to-br from-[#142b4a] to-[#1e4569] p-6 sm:p-8 text-white flex flex-col justify-between shadow-sm">
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <BrandLogo className="h-11 w-11 shrink-0" />
                <div>
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                    MIP <span className="text-[#f6d98e]">SENTINEL</span>
                  </h1>
                  <p className="text-xs text-slate-200">
                    {language === 'my'
                      ? 'လူဝင်မှုကြီးကြပ်ရေးနှင့် ပြည်သူ့အင်အားဆိုင်ရာ ဉာဏ်ရည်မြင့် ဗဟုသုတနှင့် အမှုစီမံခန့်ခွဲမှုစနစ်'
                      : 'Immigration & Population Intelligence, Legal Compendium & Case Triage Platform'}
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-2 text-xs sm:text-sm text-slate-100">
                <div className="flex items-start gap-3">
                  <BookOpen className="h-4 w-4 text-[#f6d98e] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">
                      {language === 'my'
                        ? 'မော်ဂျူး ၁၀ ခုနှင့် ၁၈၆၄–၂၀၂၆ ဥပဒေပေါင်းချုပ်'
                        : '10 Knowledge Modules & 1864–2026 Law Compendium'}
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      {language === 'my'
                        ? 'သင်တန်းမှတ်စု၊ Bookmark နှင့် ၈-ပတ် သင်ရိုးတိုးတက်မှုများကို မိမိ Gmail အကောင့်ဖြင့် သီးခြား Sync သိမ်းဆည်းနိုင်ပါသည်။'
                        : 'Sync personal law bookmarks, notes, and 8-week Academy progress to your own account.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Sparkles className="h-4 w-4 text-[#f6d98e] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">
                      {language === 'my'
                        ? 'စမတ် AI စိစစ်ရေး၊ ဓာတ်ပုံစစ်နှင့် ဘာသာပြန်'
                        : 'Smart AI Triage, Document Scan & Counter Translation'}
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      {language === 'my'
                        ? 'ခွင့်ပြုဝင်ရောက်ထားသော ဝန်ထမ်းများအတွက် Gemini AI လက်ထောက်စနစ် ချိတ်ဆက်ပေးထားပါသည်။'
                        : 'Protected server-side Gemini AI copilot exclusively for signed-in users.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <FolderKanban className="h-4 w-4 text-[#f6d98e] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">
                      {language === 'my'
                        ? 'PII Guard ပါဝင်သော ကိုယ်ပိုင် Case Desk'
                        : 'Isolated Multi-User Case Desk with PII Guard'}
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      {language === 'my'
                        ? 'အမည်မဖော်ပြသော အမှုအညွှန်းများကို ဝန်ထမ်းတစ်ဦးချင်းစီအလိုက် လုံခြုံစွာ ခွဲခြားသိမ်းဆည်းပါသည်။'
                        : 'Each staff account keeps isolated anonymous case records across devices.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-white/15 pt-4 text-[11px] text-slate-300">
              <div className="font-bold text-[#f6d98e]">Architected by Aung Thu Hein</div>
              <div className="mt-0.5">
                {language === 'my'
                  ? 'လွတ်လပ်သော ပညာပေးနှင့် လုပ်ငန်းကျွမ်းကျင်မှု ပလက်ဖောင်း (တရားဝင်အစိုးရစနစ် မဟုတ်ပါ)'
                  : 'Independent staff learning & workflow platform (not an official government system)'}
              </div>
            </div>
          </section>

          {/* Right Panel: Gmail Sign-In Card */}
          <section className="rounded-2xl border border-[#dfe7f0] bg-white p-6 sm:p-8 flex flex-col justify-center shadow-sm space-y-6">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#27658c]">
                {language === 'my' ? 'ဝန်ထမ်း / အသုံးပြုသူ ဝင်ရောက်ရန်' : 'Multi-User Workspace Access'}
              </span>
              <h2 className="mt-1 text-xl font-bold text-[#142b4a]">
                {language === 'my' ? 'Gmail ဖြင့် Sign-In ဝင်ပါ' : 'Sign in with Google'}
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                {language === 'my'
                  ? 'မိမိ၏ Gmail (Google) အကောင့်ဖြင့် ဝင်ရောက်ပြီး စမတ် AI၊ ကိုယ်ပိုင် Case Desk နှင့် ဥပဒေမှတ်စုများကို အသုံးပြုပါ။'
                  : 'Sign in with your Google / Gmail account to access Smart AI, your personal Case Desk, and synced law notes.'}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
              >
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-3 rounded-xl border border-[#dfe7f0] bg-[#142b4a] px-4 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1e4569] disabled:opacity-60"
            >
              <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.05 21.18 7.21 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.03 14.02c-.25-.73-.39-1.52-.39-2.32s.14-1.59.39-2.32V6.24H1.03C.37 7.55 0 9.03 0 11.7s.37 4.15 1.03 5.46l4-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.82 1.03 6.84l4 3.14C6.01 6.94 8.76 4.75 12 4.75z"
                />
              </svg>
              <span>
                {loading
                  ? language === 'my'
                    ? 'ဝင်ရောက်နေပါသည်...'
                    : 'Signing in...'
                  : language === 'my'
                    ? 'Gmail ဖြင့် ဆက်လက်ဝင်ရောက်ရန်'
                    : 'Continue with Google / Gmail'}
              </span>
            </button>

            <div className="rounded-xl border border-[#dfe7f0] bg-[#f8fafc] p-3.5 flex items-start gap-2.5 text-xs text-slate-600">
              <ShieldCheck className="h-4 w-4 text-[#168b88] shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                {language === 'my'
                  ? 'ကိုယ်ရေးအချက်အလက် ကာကွယ်မှု — NRC / UID / နိုင်ငံကူးလက်မှတ်နံပါတ်အစစ်များ မသိမ်းဆည်းရပါ။ အကောင့်တစ်ခုချင်းစီ၏ မှတ်တမ်းများကို သီးခြားခွဲခြားထားပါသည်။'
                  : 'Privacy Guard: Never enter real NRC, UID, or passport numbers. Every signed-in account stays strictly isolated.'}
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
