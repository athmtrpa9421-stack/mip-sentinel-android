import { useEffect, useState } from 'react';
import { CheckCircle2, Lock, Plus, ShieldCheck, Trash2, Users, X } from 'lucide-react';
import {
  addAllowedEmail,
  removeAllowedEmail,
  setAllowlistEnabled,
  subscribeAccessControl,
  subscribeAllowedEmails,
  type AllowedEmailEntry,
} from '../services/firestoreData.ts';
import type { Language } from '../types.ts';

interface AdminSecurityModalProps {
  open: boolean;
  onClose: () => void;
  adminUid: string;
  adminEmail: string;
  language: Language;
}

export default function AdminSecurityModal({
  open,
  onClose,
  adminUid,
  adminEmail,
  language,
}: AdminSecurityModalProps) {
  const [allowlistEnabled, setAllowlistEnabledState] = useState(false);
  const [configDocExists, setConfigDocExists] = useState(false);
  const [allowedEmails, setAllowedEmails] = useState<AllowedEmailEntry[]>([]);
  const [newEmail, setNewEmail] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    const unsubConfig = subscribeAccessControl((cfg) => {
      setAllowlistEnabledState(cfg.allowlistEnabled);
      setConfigDocExists(cfg.exists);
    });
    const unsubList = subscribeAllowedEmails((list) => {
      setAllowedEmails(list);
    });
    return () => {
      unsubConfig();
      unsubList();
    };
  }, [open]);

  if (!open) return null;

  async function handleToggleAllowlist() {
    setFeedback(null);
    setBusy(true);
    const nextVal = !allowlistEnabled;
    try {
      await setAllowlistEnabled(adminUid, nextVal, configDocExists);
      setFeedback({
        type: 'ok',
        text: nextVal
          ? language === 'my'
            ? 'ခွင့်ပြုဝန်ထမ်း Gmail စာရင်းဖြင့်သာ ဝင်ရောက်ခွင့်ပြုမှု (Allowlist Mode) ကို ဖွင့်လိုက်ပါပြီ။'
            : 'Allowlist Mode enabled: only approved staff Gmail accounts can access.'
          : language === 'my'
            ? 'မည်သည့် Verified Gmail မဆို ဝင်ရောက်နိုင်အောင် ပြောင်းလဲပြီးပါပြီ။'
            : 'Allowlist Mode disabled: any verified Google account can sign in.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update security mode',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleAddEmail(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const clean = newEmail.trim().toLowerCase();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setFeedback({
        type: 'err',
        text: language === 'my' ? 'မှန်ကန်သော Gmail လိပ်စာ ထည့်သွင်းပါ။' : 'Enter a valid email address.',
      });
      return;
    }
    setBusy(true);
    try {
      await addAllowedEmail(adminUid, clean, newLabel.trim());
      setNewEmail('');
      setNewLabel('');
      setFeedback({
        type: 'ok',
        text:
          language === 'my'
            ? `${clean} ကို ခွင့်ပြုစာရင်းထဲ ထည့်သွင်းပြီးပါပြီ။`
            : `Approved ${clean}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to add email',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveEmail(emailKey: string) {
    setFeedback(null);
    setBusy(true);
    try {
      await removeAllowedEmail(emailKey);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to remove email',
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={language === 'my' ? 'Admin လုံခြုံရေးနှင့် ဝန်ထမ်းခွင့်ပြုချက်' : 'Admin Security & Access'}
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#dfe7f0] bg-white shadow-xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#dfe7f0] bg-[#142b4a] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#f6d98e]" />
            <div>
              <h2 className="text-sm font-bold">
                {language === 'my' ? 'Admin လုံခြုံရေးနှင့် ဝန်ထမ်းခွင့်ပြုချက်' : 'Admin Security & Access Control'}
              </h2>
              <p className="text-[11px] text-slate-300">{adminEmail}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-200 hover:bg-white/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-xs">
          {/* Active Security Layers Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
              <div className="text-emerald-900">
                <div className="font-bold">Google Sign-In & Token Auth</div>
                <div className="text-[11px] text-emerald-800">
                  {language === 'my' ? 'AI API တိုင်း Token စစ်ဆေး + Rate Limit' : 'Verified token + 25 req/min rate limit'}
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 flex items-start gap-2">
              <Lock className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
              <div className="text-emerald-900">
                <div className="font-bold">Firestore Rules & PII Guard</div>
                <div className="text-[11px] text-emerald-800">
                  {language === 'my' ? 'အကောင့်အလိုက် Data သီးသန့်ခွဲထား' : 'Owner-isolated DB + PII protection'}
                </div>
              </div>
            </div>
          </div>

          {feedback && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                feedback.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Allowlist Toggle */}
          <div className="rounded-xl border border-[#dfe7f0] bg-[#f8fafc] p-4 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="font-bold text-[#142b4a] text-xs sm:text-sm">
                {language === 'my'
                  ? 'ခွင့်ပြုဝန်ထမ်း Gmail စာရင်းဖြင့်သာ ဝင်ခွင့်ပြုရန်'
                  : 'Restrict Access to Approved Staff Gmail List'}
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {allowlistEnabled
                  ? language === 'my'
                    ? 'လက်ရှိ ON — အောက်ပါစာရင်းထဲမှ Gmail များ (နှင့် Admin) သာ Workspace ထဲ ဝင်သုံးနိုင်ပါမည်။'
                    : 'Currently ON — only listed staff Gmails and Admin can enter.'
                  : language === 'my'
                    ? 'လက်ရှိ OFF — Verified Google/Gmail အကောင့်ရှိသူတိုင်း ဝင်ရောက်သုံးစွဲနိုင်ပါသည်။'
                    : 'Currently OFF — any verified Google account can sign in.'}
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handleToggleAllowlist}
              className={`min-h-[38px] shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                allowlistEnabled
                  ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                  : 'bg-[#142b4a] text-white hover:bg-[#1e4569]'
              }`}
            >
              {allowlistEnabled
                ? language === 'my' ? 'ON · ပိတ်ရန်' : 'ON · Turn Off'
                : language === 'my' ? 'OFF · ဖွင့်ရန်' : 'OFF · Turn On'}
            </button>
          </div>

          {/* Add Staff Email Form */}
          <form onSubmit={handleAddEmail} className="space-y-3 rounded-xl border border-[#dfe7f0] p-4">
            <div className="flex items-center gap-2 font-bold text-[#142b4a]">
              <Users className="h-4 w-4 text-[#27658c]" />
              <span>
                {language === 'my' ? 'ဝန်ထမ်း Gmail အသစ် ထည့်သွင်းရန်' : 'Approve Staff Gmail Address'}
              </span>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="staff@gmail.com"
                className="min-h-[40px] rounded-lg border border-[#dfe7f0] px-3 py-2 text-xs focus:border-[#27658c] focus:outline-none"
              />
              <input
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder={language === 'my' ? 'အမည် / ရုံးခွဲ (မထည့်လည်းရ)' : 'Staff name / office (optional)'}
                className="min-h-[40px] rounded-lg border border-[#dfe7f0] px-3 py-2 text-xs focus:border-[#27658c] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-[#142b4a] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1e4569] disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{language === 'my' ? 'ခွင့်ပြုစာရင်းသို့ ထည့်မည်' : 'Add to Approved List'}</span>
            </button>
          </form>

          {/* Approved Emails List */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {language === 'my'
                ? `ခွင့်ပြုထားသော Gmail များ (${allowedEmails.length})`
                : `Approved Staff Gmails (${allowedEmails.length})`}
            </div>
            {allowedEmails.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#dfe7f0] p-4 text-center text-slate-500">
                {language === 'my'
                  ? 'သီးခြားထည့်ထားသော ဝန်ထမ်း Gmail မရှိသေးပါ (Admin အကောင့်သည် အမြဲတမ်း ဝင်ခွင့်ရှိပြီးသား ဖြစ်ပါသည်)။'
                  : 'No extra staff emails added yet (Admin always has full access).'}
              </div>
            ) : (
              <ul className="divide-y divide-[#dfe7f0] rounded-xl border border-[#dfe7f0]">
                {allowedEmails.map((entry) => (
                  <li key={entry.email} className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-semibold text-[#142b4a] truncate">
                        {entry.email}
                      </div>
                      {entry.label && (
                        <div className="text-[11px] text-slate-500 truncate">{entry.label}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRemoveEmail(entry.email)}
                      aria-label={`Remove ${entry.email}`}
                      className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
