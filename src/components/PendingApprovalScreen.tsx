import { Clock, LogOut, ShieldAlert } from 'lucide-react';
import BrandLogo from './BrandLogo.tsx';
import type { Language } from '../types.ts';

interface PendingApprovalScreenProps {
  language: Language;
  userEmail: string;
  onSignOut: () => void;
}

export default function PendingApprovalScreen({
  language,
  userEmail,
  onSignOut,
}: PendingApprovalScreenProps) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f3f6fb] px-4 py-8 text-[#162436]">
      <div className="max-w-md w-full rounded-2xl border border-[#dfe7f0] bg-white p-6 sm:p-7 shadow-sm space-y-5">
        <div className="flex items-center gap-3">
          <BrandLogo className="h-10 w-10 shrink-0" />
          <div>
            <div className="text-sm font-extrabold tracking-wide text-[#142b4a]">
              MIP <span className="text-[#9a6b13]">SENTINEL</span>
            </div>
            <div className="text-[11px] text-slate-500">Architected by Aung Thu Hein</div>
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
          <Clock className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs text-amber-900">
            <div className="font-bold">
              {language === 'my'
                ? 'Admin ခွင့်ပြုချက် စောင့်ဆိုင်းနေပါသည်'
                : 'Waiting for Admin Approval'}
            </div>
            <p className="leading-relaxed">
              {language === 'my'
                ? 'ဤစနစ်ကို ခွင့်ပြုထားသော ဝန်ထမ်း Gmail စာရင်း (Staff Allowlist) ဖြင့်သာ ဝင်ရောက်နိုင်အောင် ကန့်သတ်ထားပါသည်။ Admin ထံ သင့် Gmail ကို ထည့်သွင်းခွင့်ပြုပေးရန် အကြောင်းကြားပါ။'
                : 'Workspace access is currently restricted to Admin-approved staff Gmail addresses. Ask the workspace Admin to add your email.'}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[#dfe7f0] bg-[#f8fafc] px-3.5 py-2.5 flex items-center gap-2 text-xs text-slate-700">
          <ShieldAlert className="h-4 w-4 text-[#27658c] shrink-0" />
          <span className="truncate font-mono">{userEmail}</span>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#142b4a] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1e4569]"
        >
          <LogOut className="h-4 w-4" />
          <span>{language === 'my' ? 'အခြား Gmail ဖြင့် ပြောင်းဝင်ရန် (Sign out)' : 'Sign out'}</span>
        </button>
      </div>
    </div>
  );
}
