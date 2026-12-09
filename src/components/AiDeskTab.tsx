import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  Check,
  Copy,
  FileSearch,
  Languages,
  Mic,
  MicOff,
  ShieldAlert,
  Sparkles,
  Upload,
  Volume2,
} from 'lucide-react';
import { CASE_SERVICES, FUNCTIONAL_ROLES, OFFICE_TYPES } from '../data/caseDeskData.ts';
import { api } from '../utils/api.ts';
import { buildCaseDeskPrefillFromAi, detectPotentialPii } from '../utils/mipLogic.ts';
import type {
  AiCasePrefill,
  AiCounterTranslationResult,
  AiDocumentScanResult,
  AiTriageResult,
  Language,
  ServiceId,
} from '../types.ts';

interface AiDeskTabProps {
  language: Language;
  onSendToCaseDesk: (prefill: AiCasePrefill) => void;
}

type AiMode = 'triage' | 'scan' | 'translate';

const QUICK_SCENARIOS: {
  id: string;
  labelMy: string;
  labelEn: string;
  serviceId: ServiceId;
  textMy: string;
  textEn: string;
}[] = [
  {
    id: 'passport_19_2026',
    labelMy: 'နိုင်ငံကူးလက်မှတ် ၁၉/၂၀၂၆',
    labelEn: 'Passport Law 19/2026',
    serviceId: 'passport',
    textMy:
      'လျှောက်ထားသူသည် ပုံစံ ၆၆/၆ နှင့် နိုင်ငံသားစိစစ်ရေးကတ် မူရင်းယူဆောင်လာသော်လည်း UID မှတ်ပုံတင်စာရွက် မပါရှိဘဲ နိုင်ငံကူးလက်မှတ်သက်တမ်းတိုးရန် မေးမြန်းလာပါသည်။ ဥပဒေအမှတ် ၁၉/၂၀၂၆ အရ စိစစ်ရမည့်အချက်များကို ဖော်ပြပေးပါ။',
    textEn:
      'Applicant arrived for passport renewal with original Form 66/6 and CSC but without UID printout. Outline checks required under Passport Law 19/2026.',
  },
  {
    id: 'csc_duplicate',
    labelMy: 'ကတ်နံပါတ်ထပ်နေမှု / မူရင်းကွဲလွဲမှု',
    labelEn: 'Duplicate CSC Number',
    serviceId: 'csc',
    textMy:
      'နိုင်ငံသားစိစစ်ရေးကတ် ပျောက်ဆုံးမိတ္တူလျှောက်ထားရာတွင် မှတ်ပုံတင်စာအုပ်မူရင်းပါ မွေးသက္ကရာဇ်နှင့် UID စနစ်ရှိ အချက်အလက် တစ်ခုကွဲလွဲနေပါသည်။ မည်သို့ဆောင်ရွက်၍ အထက်တင်ပြရမည်နည်း။',
    textEn:
      'Duplicate CSC replacement shows date-of-birth mismatch between original Township register and UID entry. Detail verification and escalation steps.',
  },
  {
    id: 'household_transfer',
    labelMy: 'ပုံစံ ၆၆/၆ ပြောင်းဝင်စိစစ်မှု',
    labelEn: 'Form 66/6 Transfer-In',
    serviceId: 'household',
    textMy:
      'အခြားမြို့နယ်မှ ပြောင်းရွှေ့လာသည့် မိသားစု ပုံစံ (၁၀) ပြောင်းထွက်စာရွက်ပါရှိသော်လည်း ရပ်ကွက်ထောက်ခံချက် နေ့စွဲကျော်လွန်နေပါသည်။ မြို့နယ်စားပွဲမှ စစ်ဆေးရမည့်အချက်များကို ဖော်ပြပါ။',
    textEn:
      'Incoming household brought Form 10 clearance from another township, but ward residence verification letter is outdated. Outline desk checks.',
  },
  {
    id: 'estay_form_c',
    labelMy: 'နိုင်ငံခြားသား eStay / Form C',
    labelEn: 'Foreigner eStay / Form C',
    serviceId: 'foreigner',
    textMy:
      'ဟိုတယ်မဟုတ်သော ပုဂ္ဂလိကနေအိမ်တွင် တည်းခိုသည့် နိုင်ငံခြားသားတစ်ဦး ဗီဇာသက်တမ်းတိုးရန် Form C နှင့် eStay မှတ်တမ်း စိစစ်ရာတွင် လိုအပ်ချက်နှင့် တာဝန်ရှိသူသို့ တင်ပြရမည့်အခြေအနေကို ရှင်းပြပါ။',
    textEn:
      'Foreign national staying at private residence requests stay extension. Summarize Form C and eStay checks plus supervisor triggers.',
  },
  {
    id: 'border_gate',
    labelMy: 'နယ်စပ်ဂိတ် BP / TBP စိစစ်မှု',
    labelEn: 'Border BP / TBP Check',
    serviceId: 'border',
    textMy:
      'နယ်စပ်ဖြတ်သန်းခွင့်စာအုပ် (BP) သက်တမ်းနီးကပ်နေပြီး ယာယီနယ်စပ်ဖြတ်သန်းခွင့် (TBP) ဖြင့် ထပ်မံဖြတ်သန်းလိုသည့် ခရီးသည်အား နယ်စပ်စစ်ဆေးရေးကောင်တာမှ မေးမြန်းစစ်ဆေးရမည့် အချက်များ။',
    textEn:
      'Traveler with near-expiry Border Pass requests Temporary Border Pass transit at border checkpoint. Outline counter questions and escalation rules.',
  },
  {
    id: 'uid_biometric',
    labelMy: 'UID ဇီဝအချက်အလက် တိုက်ဆိုင်စစ်ဆေးမှု',
    labelEn: 'UID Biometric Sync',
    serviceId: 'uid',
    textMy:
      'Smart Card / UID ထုတ်ပေးရန် စစ်ဆေးစဉ် လက်ဗွေဖတ်ရှုမှု အကြိမ်ကြိမ် မအောင်မြင်ဘဲ ယခင်မှတ်ပုံတင်စာရင်းနှင့် ဓာတ်ပုံကွာဟနေသည့် အခြေအနေအတွက် လုပ်ငန်းစဉ်လမ်းညွှန်ပေးပါ။',
    textEn:
      'Fingerprint capture repeatedly fails and historical photo differs from current appearance during UID enrollment. Guide verifier workflow.',
  },
];

const COUNTER_PRESETS: {
  id: string;
  labelMy: string;
  labelEn: string;
  phraseMy: string;
}[] = [
  {
    id: 'show_docs',
    labelMy: 'ပတ်စပို့နှင့် ဗီဇာပြရန်',
    labelEn: 'Present Passport & Visa',
    phraseMy: 'ကျေးဇူးပြု၍ နိုင်ငံကူးလက်မှတ်၊ ဗီဇာနှင့် တည်းခိုမည့်လိပ်စာအထောက်အထားကို ပြသပေးပါ။',
  },
  {
    id: 'stay_purpose',
    labelMy: 'ခရီးသွားရည်ရွယ်ချက် မေးရန်',
    labelEn: 'Ask Purpose & Duration',
    phraseMy: 'မြန်မာနိုင်ငံသို့ လာရောက်သည့် ရည်ရွယ်ချက်နှင့် နေထိုင်မည့် ရက်အရေအတွက်ကို ပြောပြပေးပါ။',
  },
  {
    id: 'estay_check',
    labelMy: 'Form C / eStay စစ်ရန်',
    labelEn: 'Form C / eStay Check',
    phraseMy: 'တည်းခိုနေထိုင်ကြောင်း အကြောင်းကြားစာ (Form C / eStay) မှတ်တမ်းကို ထပ်မံစစ်ဆေးရန် လိုအပ်ပါသည်။',
  },
  {
    id: 'supervisor_wait',
    labelMy: 'ကြီးကြပ်သူစားပွဲသို့ လွှဲရန်',
    labelEn: 'Refer to Supervisor Desk',
    phraseMy: 'စာရွက်စာတမ်းအချက်အလက်များကို စိစစ်ရန် ကြီးကြပ်ရေးစားပွဲရှေ့တွင် ခေတ္တစောင့်ဆိုင်းပေးပါ။',
  },
];

export default function AiDeskTab({ language, onSendToCaseDesk }: AiDeskTabProps) {
  const [mode, setMode] = useState<AiMode>('triage');
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);

  // Mode 1: Smart Triage
  const [caseInput, setCaseInput] = useState('');
  const [officeContext, setOfficeContext] = useState(OFFICE_TYPES[0]);
  const [serviceHint, setServiceHint] = useState<string>('');
  const [triageLoading, setTriageLoading] = useState(false);
  const [triageError, setTriageError] = useState<string | null>(null);
  const [triageResult, setTriageResult] = useState<AiTriageResult | null>(null);
  const [triageTiming, setTriageTiming] = useState<{ authentication: number; bodyParsing: number; geminiGeneration: number; total: number } | null>(null);

  // Voice Input & TTS Audio Playback
  const [isRecording, setIsRecording] = useState(false);
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsAudioUrl, setTtsAudioUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Mode 2: Mobile Camera / Document Scanner
  const [scanImageBase64, setScanImageBase64] = useState<string | null>(null);
  const [scanMimeType, setScanMimeType] = useState<string>('image/jpeg');
  const [scanPreviewUrl, setScanPreviewUrl] = useState<string | null>(null);
  const [scanQuestion, setScanQuestion] = useState('');
  const [scanLoading, setScanLoading] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<AiDocumentScanResult | null>(null);

  // Mode 3: Border / Airport Counter Translator
  const [phraseInput, setPhraseInput] = useState('');
  const [targetLanguage, setTargetLanguage] = useState('English');
  const [counterContext, setCounterContext] = useState('လေဆိပ် / နယ်စပ် စစ်ဆေးရေးကောင်တာ');
  const [translateLoading, setTranslateLoading] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [translateResult, setTranslateResult] = useState<AiCounterTranslationResult | null>(null);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    api
      .getAiStatus()
      .then((res) => setAiConfigured(res.configured))
      .catch(() => setAiConfigured(null));
  }, []);

  useEffect(() => {
    return () => {
      if (ttsAudioUrl) URL.revokeObjectURL(ttsAudioUrl);
    };
  }, [ttsAudioUrl]);

  const inputPiiWarnings = useMemo(() => detectPotentialPii(caseInput), [caseInput]);

  async function handleRunTriage(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setTriageError(null);
    if (caseInput.trim().length < 5) {
      setTriageError(
        language === 'my'
          ? 'စိစစ်လိုသော အမှုအခြေအနေကို အနည်းဆုံး စာလုံး ၅ လုံး ထည့်သွင်းပါ။'
          : 'Please describe the case (at least 5 characters).'
      );
      return;
    }
    setTriageLoading(true);
    setTriageTiming(null);
    try {
      const res = await api.runAiTriage({
        caseDescription: caseInput.trim(),
        officeContext,
        preferredServiceId: serviceHint || undefined,
        language,
      });
      setTriageResult(res.result);
      setTriageTiming(res.meta?.timingMs || null);
    } catch (err) {
      setTriageError(
        err instanceof Error
          ? err.message
          : language === 'my'
            ? 'AI အမှုစိစစ်မှု မအောင်မြင်ပါ။'
            : 'AI triage request failed.'
      );
    } finally {
      setTriageLoading(false);
    }
  }

  async function handleToggleVoiceRecord() {
    setVoiceError(null);
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setVoiceError(
        language === 'my'
          ? 'ဤဘရောက်ဇာ/စက်တွင် မိုက်ခရိုဖုန်း အသံသွင်းစနစ် မပံ့ပိုးပါ။ စာသားဖြင့် ရိုက်ထည့်နိုင်ပါသည်။'
          : 'Microphone recording is not supported in this browser; please type directly.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32000 });
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        if (blob.size === 0) return;
        if (blob.size > 2 * 1024 * 1024) {
          setVoiceError(
            language === 'my'
              ? 'အသံမှတ်တမ်း 2MB ထက်ကျော်နေပါသည်။ အချိန်တိုအောင် ပြန်မှတ်တမ်းတင်ပါ။'
              : 'Audio note exceeds 2 MB. Record a shorter note.'
          );
          return;
        }

        setVoiceBusy(true);
        try {
          const base64 = await blobToBase64(blob);
          const res = await api.transcribeAudioNote({
            audioBase64: base64,
            mimeType,
          });
          if (res.transcript) {
            setCaseInput((prev) => (prev ? `${prev}\n${res.transcript}` : res.transcript));
          }
        } catch (err) {
          setVoiceError(
            err instanceof Error
              ? err.message
              : language === 'my'
                ? 'အသံမှ စာသားပြောင်းလဲခြင်း မအောင်မြင်ပါ။'
                : 'Audio transcription failed.'
          );
        } finally {
          setVoiceBusy(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setVoiceError(
        language === 'my'
          ? 'မိုက်ခရိုဖုန်း ခွင့်ပြုချက် မရရှိပါ (သို့မဟုတ်) အသံဖမ်းကိရိယာ မတွေ့ပါ။'
          : 'Microphone permission denied or no microphone available.'
      );
    }
  }

  async function handleSpeakText(text: string, hint: 'my' | 'en' = language) {
    if (!text.trim()) return;
    setTtsLoading(true);
    setVoiceError(null);
    try {
      const res = await api.generateSpeech({ text, languageHint: hint });
      const byteChars = atob(res.audioBase64);
      const byteArray = new Uint8Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) {
        byteArray[i] = byteChars.charCodeAt(i);
      }
      const wavBlob = new Blob([byteArray], { type: res.mimeType || 'audio/wav' });
      const nextUrl = URL.createObjectURL(wavBlob);
      if (ttsAudioUrl) URL.revokeObjectURL(ttsAudioUrl);
      setTtsAudioUrl(nextUrl);
      const audioEl = new Audio(nextUrl);
      await audioEl.play().catch(() => {
        // User can use inline audio player controls if autoplay is blocked
      });
    } catch (err) {
      setVoiceError(
        err instanceof Error
          ? err.message
          : language === 'my'
            ? 'အသံဖတ်ပြမှု မအောင်မြင်ပါ။'
            : 'Audio generation failed.'
      );
    } finally {
      setTtsLoading(false);
    }
  }

  async function handleSelectScanFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanError(null);
    setScanResult(null);

    if (!file.type.startsWith('image/')) {
      setScanError(
        language === 'my' ? 'ပုံဖိုင် (JPEG/PNG/WEBP) ကိုသာ ရွေးချယ်ပါ။' : 'Please select a valid image file.'
      );
      return;
    }

    try {
      const optimizedImage = await compressImageForAi(file);
      const base64 = await blobToBase64(optimizedImage);
      setScanImageBase64(base64);
      setScanMimeType(optimizedImage.type || 'image/jpeg');
      setScanPreviewUrl(URL.createObjectURL(optimizedImage));
    } catch {
      setScanError(
        language === 'my'
          ? 'ပုံဖိုင်ကို 2MB အောက်သို့ ချုံ့မရပါ။ ပိုသေးသော သို့မဟုတ် ပိုရှင်းသောပုံကို ရွေးပါ။'
          : 'Could not compress the image below 2 MB. Choose a smaller or clearer image.'
      );
    }
  }

  async function handleRunScan() {
    if (!scanImageBase64) return;
    setScanError(null);
    setScanLoading(true);
    try {
      const res = await api.runAiDocumentScan({
        imageBase64: scanImageBase64,
        mimeType: scanMimeType,
        serviceHint: serviceHint || undefined,
        staffQuestion: scanQuestion.trim() || undefined,
      });
      setScanResult(res.result);
    } catch (err) {
      setScanError(
        err instanceof Error
          ? err.message
          : language === 'my'
            ? 'စာရွက်စာတမ်း ဓာတ်ပုံစစ်ဆေးမှု မအောင်မြင်ပါ။'
            : 'Document scan failed.'
      );
    } finally {
      setScanLoading(false);
    }
  }

  async function handleRunTranslate(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setTranslateError(null);
    if (!phraseInput.trim()) {
      setTranslateError(
        language === 'my' ? 'ဘာသာပြန်လိုသော စကားစု ရိုက်ထည့်ပါ။' : 'Enter a counter phrase to translate.'
      );
      return;
    }
    setTranslateLoading(true);
    try {
      const res = await api.runAiCounterTranslate({
        phrase: phraseInput.trim(),
        targetLanguage,
        counterContext,
      });
      setTranslateResult(res.result);
    } catch (err) {
      setTranslateError(
        err instanceof Error
          ? err.message
          : language === 'my'
            ? 'ကောင်တာ ဘာသာပြန်မှု မအောင်မြင်ပါ။'
            : 'Translation failed.'
      );
    } finally {
      setTranslateLoading(false);
    }
  }

  async function handleCopy(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  function handlePushTriageToCaseDesk() {
    if (!triageResult) return;
    const prefill = buildCaseDeskPrefillFromAi(triageResult);
    onSendToCaseDesk(prefill);
  }

  const urgencyBadge = (level: string) => {
    if (level === 'escalate') {
      return {
        cls: 'border-rose-300 bg-rose-50 text-rose-900',
        my: 'အထက်အရာရှိထံ တင်ပြရန်',
        en: 'Escalate to Senior Officer',
      };
    }
    if (level === 'priority') {
      return {
        cls: 'border-[#d1a64b] bg-[#fdf8ec] text-[#142b4a]',
        my: 'ဦးစားပေး စိစစ်ရန်',
        en: 'Priority Review',
      };
    }
    return {
      cls: 'border-[#168b88]/40 bg-[#f0faf9] text-[#142b4a]',
      my: 'ပုံမှန် လုပ်ငန်းစဉ်',
      en: 'Standard Intake',
    };
  };

  return (
    <div className="space-y-6">
      {/* Header Banner — Mobile-First High-Tech Immigration AI */}
      <section className="mip-scenic-ai-hero rounded-xl border border-[#d1a64b]/70 p-4 @2xl:p-7 space-y-5">
        <div className="flex flex-col gap-4 @3xl:flex-row @3xl:items-start @3xl:justify-between">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#f6d98e]">
              <Sparkles className="h-4 w-4 text-[#d1a64b]" aria-hidden="true" />
              <span>
                {language === 'my'
                  ? 'MOIP SENTINEL · မိုဘိုင်းနှင့် ရုံးစားပွဲသုံး စမတ် AI'
                  : 'MOIP SENTINEL · Smart Immigration AI Copilot'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#142b4a] font-semibold tracking-tight">
                Architected by Aung Thu Hein
              </span>
            </div>
            <h1 className="text-xl @2xl:text-2xl font-bold text-white leading-snug text-balance">
              {language === 'my'
                ? 'MOIP SENTINEL AI — အမှုစိစစ်၊ ကင်မရာစာရွက်စစ် နှင့် ကောင်တာဘာသာပြန်'
                : 'MOIP SENTINEL AI — Case Triage, Document Scan & Counter Interpreter'}
            </h1>
            <p className="text-xs @2xl:text-sm text-slate-100 leading-relaxed">
              {language === 'my'
                ? 'ဖုန်းဖြင့် တစ်ချက်နှိပ်ရုံဖြင့် မြန်မာနိုင်ငံ လဝက ဥပဒေ (၁၉/၂၀၂၆၊ ၁၉၈၂ နိုင်ငံသားဥပဒေ၊ ပုံစံ ၆၆/၆၊ eStay) များနှင့် ချိတ်ဆက်၍ အမှုစိစစ်ခြင်း၊ ဓာတ်ပုံရိုက်စစ်ဆေးခြင်းနှင့် နိုင်ငံခြားသားကောင်တာ ဘာသာပြန်ခြင်းတို့ကို လျင်မြန်တိကျစွာ ကူညီပေးပါသည်။'
                : 'Designed for one-handed mobile phone or desktop use across township, airport, border, and seaport desks. Grounded in Myanmar statutory references while strictly honoring official Ministry SOP verification rules.'}
            </p>
          </div>

          <div className="rounded-xl border border-[#e7c56e]/70 bg-[#081c36]/75 backdrop-blur-md p-3.5 text-xs text-white @3xl:max-w-xs shrink-0 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-[#f6d98e]">
              <ShieldAlert className="h-4 w-4 text-[#9a6b13] shrink-0" aria-hidden="true" />
              <span>
                {language === 'my' ? 'ကိုယ်ရေးအချက်အလက်နှင့် SOP စည်းမျဉ်း' : 'Privacy & SOP Rule'}
              </span>
            </div>
            <p className="leading-relaxed">
              {language === 'my'
                ? 'မှတ်ပုံတင်နံပါတ်အစစ်၊ ဖုန်းနံပါတ်နှင့် ဇီဝအချက်အလက်များကို AI ထံ မပို့ပါနှင့်။ AI အကြံပြုချက်တိုင်းကို တရားဝင် ဝန်ကြီးဌာန SOP ဖြင့် အမြဲအတည်ပြုပါ။'
                : 'Never submit real NRC/phone/biometrics. Always verify AI guidance against official Township/Ministry SOPs.'}
            </p>
          </div>
        </div>

        {aiConfigured === false && (
          <div
            role="alert"
            className="rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950"
          >
            <span className="font-bold">
              {language === 'my' ? 'ဆာဗာ AI ချိတ်ဆက်မှု မပြည့်စုံသေးပါ — ' : 'AI Key Not Configured — '}
            </span>
            {language === 'my'
              ? 'Cloudflare Worker ရှိ GEMINI_API_KEY Secret ကို စစ်ဆေးပါ။ Secret မရှိပါက AI ဝန်ဆောင်မှုများ အလုပ်မလုပ်နိုင်ပါ။'
              : 'Check the GEMINI_API_KEY Worker Secret in Cloudflare to enable live Gemini inference.'}
          </div>
        )}

        {/* Segmented Mode Switcher (48px thumb-friendly touch targets) */}
        <div
          role="tablist"
          aria-label={language === 'my' ? 'AI လုပ်ငန်းသုံးမုဒ် ရွေးချယ်ရန်' : 'AI Tool Mode'}
          className="grid grid-cols-1 gap-2 @2xl:grid-cols-3"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'triage'}
            onClick={() => setMode('triage')}
            className={`min-h-[48px] rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors border ${
              mode === 'triage'
                ? 'bg-[#142b4a] text-white border-[#d1a64b]'
                : 'bg-[#f3f6fb] text-[#142b4a] border-[#dfe7f0] hover:bg-white'
            }`}
          >
            <FileSearch className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{language === 'my' ? '၁။ အမှုစိစစ် AI' : '1. Case Triage Copilot'}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'scan'}
            onClick={() => setMode('scan')}
            className={`min-h-[48px] rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors border ${
              mode === 'scan'
                ? 'bg-[#142b4a] text-white border-[#d1a64b]'
                : 'bg-[#f3f6fb] text-[#142b4a] border-[#dfe7f0] hover:bg-white'
            }`}
          >
            <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{language === 'my' ? '၂။ ကင်မရာ/စာရွက်စစ် AI' : '2. Mobile Doc Scanner'}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'translate'}
            onClick={() => setMode('translate')}
            className={`min-h-[48px] rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors border ${
              mode === 'translate'
                ? 'bg-[#142b4a] text-white border-[#d1a64b]'
                : 'bg-[#f3f6fb] text-[#142b4a] border-[#dfe7f0] hover:bg-white'
            }`}
          >
            <Languages className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{language === 'my' ? '၃။ ကောင်တာ ဘာသာပြန် AI' : '3. Counter Translator'}</span>
          </button>
        </div>
      </section>

      {/* ==================== MODE 1: CASE TRIAGE COPILOT ==================== */}
      {mode === 'triage' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-[#dfe7f0] bg-white p-4 @2xl:p-6 space-y-5">
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#27658c]">
                {language === 'my'
                  ? 'ဖုန်းဖြင့် တစ်ချက်နှိပ် အမြန်စမ်းသပ်ရန် (လက်တွေ့ဖြစ်ရပ်နမူနာများ)'
                  : 'One-Tap Quick Operational Scenarios'}
              </div>
              <div className="flex flex-wrap gap-2">
                {QUICK_SCENARIOS.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      setCaseInput(language === 'my' ? sc.textMy : sc.textEn);
                      setServiceHint(sc.serviceId);
                      setTriageError(null);
                    }}
                    className="min-h-[40px] rounded-lg border border-[#dfe7f0] bg-[#f3f6fb] px-3 py-1.5 text-xs font-semibold text-[#142b4a] hover:border-[#27658c] hover:bg-white text-left"
                  >
                    {language === 'my' ? sc.labelMy : sc.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleRunTriage} className="space-y-4">
              <div className="grid gap-3 @2xl:grid-cols-2">
                <div>
                  <label htmlFor="ai-office" className="block text-xs font-semibold text-[#142b4a] mb-1">
                    {language === 'my' ? 'လက်ရှိတာဝန်ကျ ရုံး/ဂိတ်' : 'Office / Port Context'}
                  </label>
                  <select
                    id="ai-office"
                    value={officeContext}
                    onChange={(e) => setOfficeContext(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-[#dfe7f0] bg-white px-3 py-2 text-sm focus:border-[#142b4a] focus:outline-none"
                  >
                    {OFFICE_TYPES.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="ai-srv" className="block text-xs font-semibold text-[#142b4a] mb-1">
                    {language === 'my' ? 'သက်ဆိုင်ရာ ဝန်ဆောင်မှု (မရွေးလည်းရ)' : 'Service Hint (Optional)'}
                  </label>
                  <select
                    id="ai-srv"
                    value={serviceHint}
                    onChange={(e) => setServiceHint(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-[#dfe7f0] bg-white px-3 py-2 text-sm focus:border-[#142b4a] focus:outline-none"
                  >
                    <option value="">
                      {language === 'my' ? 'AI မှ အလိုအလျောက် ခွဲခြားပေးမည်' : 'Auto-detect department & service'}
                    </option>
                    {Object.values(CASE_SERVICES).map((s) => (
                      <option key={s.id} value={s.id}>
                        {language === 'my' ? s.titleMy : s.titleEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label htmlFor="ai-case-input" className="text-xs font-semibold text-[#142b4a]">
                    {language === 'my'
                      ? 'အမှုအခြေအနေ (သို့မဟုတ်) စစ်ဆေးလိုသည့် ဥပဒေ/လုပ်ထုံးလုပ်နည်း မေးခွန်း *'
                      : 'Describe Case Details or SOP Question (No Real PII) *'}
                  </label>
                  <button
                    type="button"
                    onClick={handleToggleVoiceRecord}
                    disabled={voiceBusy}
                    className={`min-h-[40px] rounded-lg border px-3 py-1 text-xs font-semibold inline-flex items-center gap-1.5 ${
                      isRecording
                        ? 'border-rose-400 bg-rose-50 text-rose-800'
                        : 'border-[#dfe7f0] bg-[#f3f6fb] text-[#142b4a] hover:border-[#27658c]'
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{language === 'my' ? 'အသံသွင်းရပ်မည်' : 'Stop Voice'}</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5 text-[#27658c]" aria-hidden="true" />
                        <span>
                          {voiceBusy
                            ? language === 'my'
                              ? 'အသံမှ စာပြောင်းနေသည်...'
                              : 'Transcribing...'
                            : language === 'my'
                              ? 'အသံဖြင့် ပြောထည့်ရန်'
                              : 'Voice Input'}
                        </span>
                      </>
                    )}
                  </button>
                </div>

                <textarea
                  id="ai-case-input"
                  rows={4}
                  value={caseInput}
                  onChange={(e) => setCaseInput(e.target.value)}
                  placeholder={
                    language === 'my'
                      ? 'ဥပမာ - နိုင်ငံကူးလက်မှတ် ၁၉/၂၀၂၆ အရ စစ်ဆေးရမည့် အချက်များ သို့မဟုတ် ပုံစံ ၆၆/၆ ပြောင်းဝင်မှု အခက်အခဲကို ရေးသားပါ (မှတ်ပုံတင်/ဖုန်းနံပါတ် မထည့်ပါနှင့်)...'
                      : 'Describe the situation in Burmese or English without personal ID numbers...'
                  }
                  className="w-full rounded-xl border border-[#dfe7f0] p-3.5 text-sm leading-relaxed focus:border-[#142b4a] focus:outline-none"
                />
              </div>

              {inputPiiWarnings.length > 0 && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs text-rose-900 flex items-start gap-2"
                >
                  <AlertTriangle className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    {language === 'my'
                      ? 'သတိပေးချက် — စာသားထဲတွင် မှတ်ပုံတင်/ဖုန်း/နိုင်ငံကူးလက်မှတ် နံပါတ်ပုံစံ တွေ့ရှိရပါသည်။ ကိုယ်ရေးအချက်အလက်အစစ်များကို ဖယ်ရှားပြီးမှ စိစစ်ပါ။'
                      : `Potential PII detected (${inputPiiWarnings.join(', ')}). Remove real personal identifiers before sending.`}
                  </span>
                </div>
              )}

              {(triageError || voiceError) && (
                <div role="alert" className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs font-medium text-rose-900">
                  {triageError || voiceError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={triageLoading}
                  className="min-h-[48px] w-full sm:w-auto rounded-xl bg-[#142b4a] px-6 py-2.5 text-sm font-bold text-white border-b-2 border-[#d1a64b] hover:bg-[#1e4569] disabled:opacity-60 inline-flex items-center justify-center gap-2"
                >
                  <Sparkles className="h-4 w-4 text-[#d1a64b]" aria-hidden="true" />
                  <span>
                    {triageLoading
                      ? language === 'my'
                        ? 'AI ဖြင့် အမှုစိစစ်နေသည်...'
                        : 'Analyzing Case...'
                      : language === 'my'
                        ? 'AI ဖြင့် အမှုစိစစ်မည်'
                        : 'Analyze Case with AI'}
                  </span>
                </button>

                {caseInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setCaseInput('');
                      setTriageResult(null);
                      setTriageError(null);
                    }}
                    className="min-h-[44px] rounded-xl border border-[#dfe7f0] bg-[#f3f6fb] px-4 py-2 text-xs font-semibold text-[#142b4a] hover:bg-white"
                  >
                    {language === 'my' ? 'ရှင်းလင်းမည်' : 'Clear'}
                  </button>
                )}
              </div>
            </form>
          </section>

          {/* Structured AI Triage Output */}
          {triageResult && (
            <section className="rounded-xl border border-[#dfe7f0] bg-white p-4 @2xl:p-6 space-y-5">
              {triageTiming && (
                <p className="text-xs text-slate-500" role="status">
                  {language === 'my'
                    ? `စိစစ်ချိန် — စုစုပေါင်း ${(triageTiming.total / 1000).toFixed(1)}s၊ Gemini ${(triageTiming.geminiGeneration / 1000).toFixed(1)}s`
                    : `Processing time — total ${(triageTiming.total / 1000).toFixed(1)}s, Gemini ${(triageTiming.geminiGeneration / 1000).toFixed(1)}s`}
                </p>
              )}
              <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-center @2xl:justify-between border-b border-[#dfe7f0] pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-md border px-2.5 py-0.5 text-xs font-bold ${
                        urgencyBadge(triageResult.urgencyLevel).cls
                      }`}
                    >
                      {language === 'my'
                        ? urgencyBadge(triageResult.urgencyLevel).my
                        : urgencyBadge(triageResult.urgencyLevel).en}
                    </span>
                    <span className="text-xs font-semibold text-[#27658c]">
                      {language === 'my' ? triageResult.departmentMy : triageResult.departmentEn}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-[#142b4a]">
                    {CASE_SERVICES[triageResult.serviceId]
                      ? language === 'my'
                        ? CASE_SERVICES[triageResult.serviceId].titleMy
                        : CASE_SERVICES[triageResult.serviceId].titleEn
                      : triageResult.serviceId}
                  </h2>
                  <div className="text-xs text-slate-600">
                    {language === 'my' ? 'အကြံပြု လုပ်ငန်းတာဝန် (ရာထူးမဟုတ်ပါ) — ' : 'Suggested Functional Role: '}
                    <span className="font-semibold text-[#142b4a]">
                      {FUNCTIONAL_ROLES[triageResult.recommendedRole]
                        ? language === 'my'
                          ? FUNCTIONAL_ROLES[triageResult.recommendedRole].titleMy
                          : FUNCTIONAL_ROLES[triageResult.recommendedRole].titleEn
                        : triageResult.recommendedRole}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleSpeakText(triageResult.burmeseActionPlan, language)}
                    disabled={ttsLoading}
                    className="min-h-[44px] rounded-lg border border-[#dfe7f0] bg-[#f3f6fb] px-3.5 py-2 text-xs font-semibold text-[#142b4a] hover:border-[#27658c] inline-flex items-center gap-1.5"
                  >
                    <Volume2 className="h-4 w-4 text-[#27658c]" aria-hidden="true" />
                    <span>
                      {ttsLoading
                        ? language === 'my'
                          ? 'အသံထုတ်နေသည်...'
                          : 'Generating Audio...'
                        : language === 'my'
                          ? 'အသံဖြင့်နားထောင်ရန်'
                          : 'Listen'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePushTriageToCaseDesk}
                    className="min-h-[44px] rounded-lg bg-[#142b4a] px-4 py-2 text-xs font-bold text-white border-b-2 border-[#d1a64b] hover:bg-[#1e4569] inline-flex items-center gap-1.5"
                  >
                    <span>
                      {language === 'my' ? 'Case Desk သို့ တိုက်ရိုက်ပို့မည်' : 'Send to Case Desk'}
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#d1a64b]" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {ttsAudioUrl && (
                <div className="rounded-lg border border-[#dfe7f0] bg-[#f3f6fb] p-3">
                  <audio controls src={ttsAudioUrl} className="w-full h-10" />
                </div>
              )}

              {/* Action Plan */}
              <div className="rounded-xl border border-[#dfe7f0] bg-[#f3f6fb] p-4 space-y-1.5">
                <h3 className="text-xs font-bold text-[#142b4a]">
                  {language === 'my' ? 'လက်တွေ့ဆောင်ရွက်ရမည့် အဆင့်အစီအစဉ်' : 'Operational Action Plan'}
                </h3>
                <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                  {triageResult.burmeseActionPlan}
                </p>
              </div>

              <div className="grid gap-4 @2xl:grid-cols-2">
                <div className="rounded-xl border border-[#dfe7f0] bg-white p-4 space-y-2">
                  <h3 className="text-xs font-bold text-[#142b4a]">
                    {language === 'my' ? 'သက်ဆိုင်ရာ ဥပဒေနှင့် ပုဒ်မများ' : 'Applicable Laws & Sections'}
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                    {triageResult.applicableLaws.map((law, i) => (
                      <li key={i}>{law}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#dfe7f0] bg-white p-4 space-y-2">
                  <h3 className="text-xs font-bold text-[#142b4a]">
                    {language === 'my' ? 'မေးမြန်းစစ်ဆေးရမည့် အချက်များ' : 'Intake Questions'}
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-700 list-decimal pl-4">
                    {triageResult.intakeQuestions.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#dfe7f0] bg-white p-4 space-y-2">
                  <h3 className="text-xs font-bold text-[#142b4a]">
                    {language === 'my' ? 'စစ်ဆေးရမည့် စာရွက်စာတမ်းများ' : 'Required Documents'}
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-700 list-decimal pl-4">
                    {triageResult.requiredDocs.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 space-y-2">
                  <h3 className="text-xs font-bold text-rose-900">
                    {language === 'my' ? 'သတိပြုရန်နှင့် အထက်တင်ပြရမည့်အချက်များ' : 'Red Flags & Escalations'}
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-800 list-disc pl-4">
                    {[...triageResult.escalationTriggers, ...triageResult.redFlags].map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Official Applicant Notice Draft */}
              <div className="rounded-xl border border-[#dfe7f0] bg-white p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-[#142b4a]">
                    {language === 'my' ? 'လျှောက်ထားသူသို့ အသိပေးစာ မူကြမ်း' : 'Official Applicant Notice Draft'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleCopy('notice', triageResult.applicantNoticeDraft)}
                    className="min-h-[36px] rounded-md border border-[#dfe7f0] px-2.5 py-1 text-xs font-medium text-[#142b4a] hover:bg-[#f3f6fb] inline-flex items-center gap-1"
                  >
                    {copiedKey === 'notice' ? (
                      <Check className="h-3.5 w-3.5 text-[#168b88]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {copiedKey === 'notice'
                        ? language === 'my'
                          ? 'ကူးယူပြီး'
                          : 'Copied'
                        : language === 'my'
                          ? 'မိတ္တူကူးရန်'
                          : 'Copy'}
                    </span>
                  </button>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {triageResult.applicantNoticeDraft}
                </p>
              </div>

              {/* Mandatory SOP Caveat */}
              <div className="rounded-lg border border-[#d1a64b]/60 bg-[#fdf8ec] p-3.5 text-xs text-slate-800">
                <span className="font-bold text-[#142b4a]">
                  {language === 'my' ? 'တရားဝင် SOP ဖြင့် အတည်ပြုရန် — ' : 'SOP Verification Note: '}
                </span>
                {triageResult.sopVerificationNote}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ==================== MODE 2: MOBILE CAMERA / DOCUMENT SCANNER ==================== */}
      {mode === 'scan' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-[#dfe7f0] bg-white p-4 @2xl:p-6 space-y-5">
            <div className="rounded-lg border border-[#d1a64b]/60 bg-[#fdf8ec] p-3.5 text-xs text-slate-800">
              <span className="font-bold text-[#142b4a]">
                {language === 'my' ? 'ကင်မရာ/ပုံစစ်ဆေးမှု လုံခြုံရေး — ' : 'Scan Privacy Notice: '}
              </span>
              {language === 'my'
                ? 'စာရွက်စာတမ်းနမူနာ၊ လိုအပ်ချက်စာရင်း၊ ညွှန်ကြားစာ သို့မဟုတ် ပုံစံနမူနာများကို ဖုန်းကင်မရာဖြင့် ရိုက်၍ စစ်ဆေးနိုင်ပါသည်။ ပုံဖိုင်များကို ဒေတာဘေ့စ်တွင် မသိမ်းဆည်းပါ။'
                : 'Photograph checklist pages, notices, or form samples with your mobile camera. Uploaded images are analyzed ephemerally and never saved in the database.'}
            </div>

            <div className="grid gap-3 @2xl:grid-cols-2">
              <label className="min-h-[52px] cursor-pointer rounded-xl bg-[#142b4a] px-4 py-3 text-sm font-bold text-white border-b-2 border-[#d1a64b] hover:bg-[#1e4569] flex items-center justify-center gap-2">
                <Camera className="h-5 w-5 text-[#d1a64b]" aria-hidden="true" />
                <span>{language === 'my' ? 'ဖုန်းကင်မရာဖြင့် ဓာတ်ပုံရိုက်ရန်' : 'Take Photo with Camera'}</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleSelectScanFile}
                  className="sr-only"
                />
              </label>

              <label className="min-h-[52px] cursor-pointer rounded-xl border border-[#dfe7f0] bg-[#f3f6fb] px-4 py-3 text-sm font-bold text-[#142b4a] hover:border-[#27658c] flex items-center justify-center gap-2">
                <Upload className="h-5 w-5 text-[#27658c]" aria-hidden="true" />
                <span>{language === 'my' ? 'ဖုန်း/ကွန်ပျူတာမှ ပုံရွေးရန်' : 'Upload Image File'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleSelectScanFile}
                  className="sr-only"
                />
              </label>
            </div>

            {scanPreviewUrl && (
              <div className="grid gap-4 @2xl:grid-cols-12 items-start rounded-xl border border-[#dfe7f0] bg-[#f3f6fb] p-4">
                <div className="@2xl:col-span-5">
                  <img
                    src={scanPreviewUrl}
                    alt={language === 'my' ? 'စစ်ဆေးမည့် စာရွက်စာတမ်းပုံ' : 'Selected document preview'}
                    className="w-full max-h-64 object-contain rounded-lg border border-[#dfe7f0] bg-white"
                  />
                </div>
                <div className="@2xl:col-span-7 space-y-3">
                  <div>
                    <label htmlFor="scan-question" className="block text-xs font-semibold text-[#142b4a] mb-1">
                      {language === 'my' ? 'အထူးစစ်ဆေးလိုသည့်အချက် (မထည့်လည်းရ)' : 'Specific Check Focus (Optional)'}
                    </label>
                    <input
                      id="scan-question"
                      type="text"
                      value={scanQuestion}
                      onChange={(e) => setScanQuestion(e.target.value)}
                      placeholder={
                        language === 'my'
                          ? 'ဥပမာ - နေ့စွဲနှင့် လိုအပ်သည့်တံဆိပ်တုံး ပါ/မပါ စစ်ဆေးပေးပါ'
                          : 'e.g. Check required stamps, dates, or missing fields'
                      }
                      className="w-full min-h-[44px] rounded-lg border border-[#dfe7f0] bg-white px-3 py-2 text-sm focus:border-[#142b4a] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleRunScan}
                    disabled={scanLoading}
                    className="min-h-[48px] w-full sm:w-auto rounded-xl bg-[#142b4a] px-6 py-2.5 text-sm font-bold text-white border-b-2 border-[#d1a64b] hover:bg-[#1e4569] disabled:opacity-60 inline-flex items-center justify-center gap-2"
                  >
                    <Sparkles className="h-4 w-4 text-[#d1a64b]" aria-hidden="true" />
                    <span>
                      {scanLoading
                        ? language === 'my'
                          ? 'AI ဖြင့် ပုံဖတ်ရှုစစ်ဆေးနေသည်...'
                          : 'Scanning Document...'
                        : language === 'my'
                          ? 'AI ဖြင့် ဖတ်ရှုစစ်ဆေးမည်'
                          : 'Analyze Image with AI'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {scanError && (
              <div role="alert" className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs font-medium text-rose-900">
                {scanError}
              </div>
            )}
          </section>

          {scanResult && (
            <section className="rounded-xl border border-[#dfe7f0] bg-white p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dfe7f0] pb-3">
                <div>
                  <div className="text-xs font-semibold text-[#27658c]">
                    {language === 'my' ? 'စာရွက်စာတမ်းအမျိုးအစား' : 'Identified Document Type'}
                  </div>
                  <h2 className="text-lg font-bold text-[#142b4a]">{scanResult.documentType}</h2>
                </div>
                {scanResult.piiWarningDetected && (
                  <span className="rounded-md border border-rose-300 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-900">
                    {language === 'my'
                      ? 'ကိုယ်ရေးအချက်အလက်ပါဝင်မှု သတိပြုရန်'
                      : 'PII Sensitive Content'}
                  </span>
                )}
              </div>

              <div className="rounded-lg border border-[#dfe7f0] bg-[#f3f6fb] p-4 text-sm text-slate-800 leading-relaxed">
                {scanResult.burmeseSummary}
              </div>

              <div className="grid gap-4 @2xl:grid-cols-3">
                <div className="rounded-xl border border-[#dfe7f0] p-4 space-y-2">
                  <h3 className="text-xs font-bold text-[#142b4a]">
                    {language === 'my' ? 'ဖတ်ရှုတွေ့ရှိရသည့် အချက်များ' : 'Detected Elements'}
                  </h3>
                  <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                    {scanResult.detectedItems.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#dfe7f0] p-4 space-y-2">
                  <h3 className="text-xs font-bold text-[#142b4a]">
                    {language === 'my' ? 'မရှင်းလင်း / လိုအပ်နိုင်သည့်အချက်' : 'Missing or Unclear'}
                  </h3>
                  <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                    {scanResult.missingOrUnclear.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4 space-y-2">
                  <h3 className="text-xs font-bold text-rose-900">
                    {language === 'my' ? 'မူရင်းမှတ်တမ်းနှင့် တိုက်ဆိုင်စစ်ဆေးရန်' : 'Verify Against Originals'}
                  </h3>
                  <ul className="space-y-1 text-xs text-slate-800 list-disc pl-4">
                    {scanResult.discrepancies.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-lg border border-[#d1a64b]/60 bg-[#fdf8ec] p-3.5 text-xs text-slate-800">
                <span className="font-bold text-[#142b4a]">
                  {language === 'my' ? 'SOP အတည်ပြုချက် — ' : 'SOP Verification: '}
                </span>
                {scanResult.sopVerificationNote}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ==================== MODE 3: COUNTER TRANSLATOR & VOICE ==================== */}
      {mode === 'translate' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-[#dfe7f0] bg-white p-4 @2xl:p-6 space-y-5">
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#27658c]">
                {language === 'my'
                  ? 'လေဆိပ် / နယ်စပ် / eStay ကောင်တာ အမြန်သုံး စကားစုများ'
                  : 'Quick Border & Airport Counter Phrases'}
              </div>
              <div className="flex flex-wrap gap-2">
                {COUNTER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setPhraseInput(preset.phraseMy)}
                    className="min-h-[40px] rounded-lg border border-[#dfe7f0] bg-[#f3f6fb] px-3 py-1.5 text-xs font-semibold text-[#142b4a] hover:border-[#27658c]"
                  >
                    {language === 'my' ? preset.labelMy : preset.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleRunTranslate} className="space-y-4">
              <div className="grid gap-3 @2xl:grid-cols-2">
                <div>
                  <label htmlFor="tr-lang" className="block text-xs font-semibold text-[#142b4a] mb-1">
                    {language === 'my' ? 'ဘာသာပြန်လိုသည့် ဘာသာစကား' : 'Target Language'}
                  </label>
                  <select
                    id="tr-lang"
                    value={targetLanguage}
                    onChange={(e) => setTargetLanguage(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-[#dfe7f0] bg-white px-3 py-2 text-sm focus:border-[#142b4a] focus:outline-none"
                  >
                    <option value="English">English (အင်္ဂလိပ်)</option>
                    <option value="Thai">Thai (ထိုင်းဘာသာ)</option>
                    <option value="Chinese">Chinese (တရုတ်ဘာသာ)</option>
                    <option value="Myanmar">Myanmar (မြန်မာဘာသာ)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="tr-ctx" className="block text-xs font-semibold text-[#142b4a] mb-1">
                    {language === 'my' ? 'ကောင်တာ / နေရာအခြေအနေ' : 'Counter Context'}
                  </label>
                  <input
                    id="tr-ctx"
                    type="text"
                    value={counterContext}
                    onChange={(e) => setCounterContext(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-[#dfe7f0] px-3 py-2 text-sm focus:border-[#142b4a] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="tr-phrase" className="block text-xs font-semibold text-[#142b4a] mb-1">
                  {language === 'my' ? 'ဘာသာပြန်လိုသည့် စကားစု (မြန်မာ သို့မဟုတ် နိုင်ငံခြားဘာသာ)' : 'Phrase to Translate'}
                </label>
                <textarea
                  id="tr-phrase"
                  rows={3}
                  value={phraseInput}
                  onChange={(e) => setPhraseInput(e.target.value)}
                  placeholder={
                    language === 'my'
                      ? 'ကောင်တာတွင် ခရီးသည်သို့ ယဉ်ကျေးစွာ မေးမြန်း/ရှင်းပြလိုသည့် စာသားထည့်ပါ...'
                      : 'Enter counter question or instruction...'
                  }
                  className="w-full rounded-xl border border-[#dfe7f0] p-3.5 text-sm focus:border-[#142b4a] focus:outline-none"
                />
              </div>

              {translateError && (
                <div role="alert" className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs font-medium text-rose-900">
                  {translateError}
                </div>
              )}

              <button
                type="submit"
                disabled={translateLoading}
                className="min-h-[48px] w-full sm:w-auto rounded-xl bg-[#142b4a] px-6 py-2.5 text-sm font-bold text-white border-b-2 border-[#d1a64b] hover:bg-[#1e4569] disabled:opacity-60 inline-flex items-center justify-center gap-2"
              >
                <Languages className="h-4 w-4 text-[#d1a64b]" aria-hidden="true" />
                <span>
                  {translateLoading
                    ? language === 'my'
                      ? 'ဘာသာပြန်နေသည်...'
                      : 'Translating...'
                    : language === 'my'
                      ? 'AI ဖြင့် ဘာသာပြန်မည်'
                      : 'Translate for Counter'}
                </span>
              </button>
            </form>
          </section>

          {translateResult && (
            <section className="rounded-xl border border-[#dfe7f0] bg-white p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dfe7f0] pb-3">
                <span className="text-xs font-bold text-[#27658c]">
                  {translateResult.sourceLanguage} → {translateResult.targetLanguage}
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleSpeakText(
                        translateResult.translatedPhrase,
                        targetLanguage === 'English' ? 'en' : 'my'
                      )
                    }
                    disabled={ttsLoading}
                    className="min-h-[40px] rounded-lg border border-[#dfe7f0] bg-[#f3f6fb] px-3 py-1.5 text-xs font-semibold text-[#142b4a] hover:border-[#27658c] inline-flex items-center gap-1.5"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#27658c]" aria-hidden="true" />
                    <span>{language === 'my' ? 'အသံဖွင့်ရန်' : 'Speak'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy('translate', translateResult.translatedPhrase)}
                    className="min-h-[40px] rounded-lg border border-[#dfe7f0] px-3 py-1.5 text-xs font-semibold text-[#142b4a] hover:bg-[#f3f6fb] inline-flex items-center gap-1.5"
                  >
                    {copiedKey === 'translate' ? (
                      <Check className="h-3.5 w-3.5 text-[#168b88]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{language === 'my' ? 'မိတ္တူကူးရန်' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              {ttsAudioUrl && (
                <div className="rounded-lg border border-[#dfe7f0] bg-[#f3f6fb] p-3">
                  <audio controls src={ttsAudioUrl} className="w-full h-10" />
                </div>
              )}

              <div className="rounded-xl border border-[#dfe7f0] bg-[#f3f6fb] p-4 space-y-2">
                <div className="text-base sm:text-lg font-bold text-[#142b4a]">
                  {translateResult.translatedPhrase}
                </div>
                <div className="text-xs text-[#27658c] font-medium">
                  {language === 'my' ? 'အသံထွက်လမ်းညွှန် — ' : 'Pronunciation: '}
                  {translateResult.phoneticGuide}
                </div>
              </div>

              <div className="grid gap-4 @2xl:grid-cols-2 text-xs">
                <div className="rounded-lg border border-[#dfe7f0] p-3.5 space-y-1">
                  <div className="font-bold text-[#142b4a]">
                    {language === 'my' ? 'မြန်မာပြန်ဆိုချက် အတည်ပြုမှု' : 'Burmese Meaning Verification'}
                  </div>
                  <p className="text-slate-700 leading-relaxed">{translateResult.burmeseBackTranslation}</p>
                </div>
                <div className="rounded-lg border border-[#d1a64b]/50 bg-[#fdf8ec] p-3.5 space-y-1">
                  <div className="font-bold text-[#142b4a]">
                    {language === 'my' ? 'ကောင်တာ လုပ်ငန်းသတိပြုချက်' : 'Counter SOP Tip'}
                  </div>
                  <p className="text-slate-800 leading-relaxed">{translateResult.counterChecklistTip}</p>
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

async function compressImageForAi(file: File): Promise<Blob> {
  const maxBytes = 2 * 1024 * 1024;
  if (file.size <= maxBytes) return file;

  if (typeof createImageBitmap !== 'function') {
    throw new Error('Image compression is not supported in this browser.');
  }

  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is not available for image compression.');

    let maxDimension = 2400;
    let quality = 0.9;

    for (let attempt = 0; attempt < 8; attempt += 1) {
      const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      const compressed = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => {
            if (result) resolve(result);
            else reject(new Error('Image compression failed.'));
          },
          'image/jpeg',
          quality
        );
      });

      if (compressed.size <= maxBytes) return compressed;
      if (quality > 0.68) {
        quality = Math.max(0.65, quality - 0.08);
      } else {
        maxDimension = Math.max(1000, Math.floor(maxDimension * 0.85));
      }
    }

    throw new Error('Image remains larger than 2 MB after compression.');
  } finally {
    bitmap.close();
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(new Error('Failed to read media blob'));
    reader.readAsDataURL(blob);
  });
}
