import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const MODEL_CORE = 'gemini-3.8-flash';
const MODEL_FALLBACK = 'gemini-3.1-flash-lite';
const MODEL_TRANSCRIBE = 'gemini-3.5-transcribe';
const MODEL_TTS = 'gemini-3.8-flash-lite-tts';

function parseGeminiError(err: unknown): Error & { statusCode?: number } {
  const raw = err instanceof Error ? err.message : String(err);
  let statusCode = (err as { statusCode?: number; status?: number })?.statusCode
    || (err as { status?: number })?.status
    || 502;
  let cleanMessage = raw;

  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.code) statusCode = Number(parsed.error.code);
    if (parsed?.error?.message) cleanMessage = String(parsed.error.message);
  } catch {
    // non-json error message
  }

  if (statusCode === 503 || /high demand|UNAVAILABLE/i.test(cleanMessage)) {
    const out = new Error(
      'AI ဆာဗာ အသုံးပြုမှုများနေပါသဖြင့် ခေတ္တစောင့်၍ ထပ်မံကြိုးစားပါ (High demand — please retry)။'
    ) as Error & { statusCode?: number };
    out.statusCode = 503;
    return out;
  }

  const out = new Error(cleanMessage || 'AI ဝန်ဆောင်မှု ချိတ်ဆက်မှု မအောင်မြင်ပါ။') as Error & {
    statusCode?: number;
  };
  out.statusCode = typeof statusCode === 'number' && statusCode >= 400 ? statusCode : 502;
  return out;
}

async function generateWithFallback(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0]
) {
  try {
    return await ai.models.generateContent(params);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const code = (err as { status?: number; statusCode?: number })?.status
      || (err as { status?: number; statusCode?: number })?.statusCode;
    const isTransient = code === 503 || code === 429 || /503|UNAVAILABLE|high demand|RESOURCE_EXHAUSTED/i.test(msg);
    if (isTransient && params.model === MODEL_CORE) {
      try {
        const fallbackConfig = params.config ? { ...params.config } : undefined;
        if (fallbackConfig && 'thinkingConfig' in fallbackConfig) {
          delete (fallbackConfig as Record<string, unknown>).thinkingConfig;
        }
        return await ai.models.generateContent({
          ...params,
          model: MODEL_FALLBACK,
          config: fallbackConfig,
        });
      } catch (fallbackErr) {
        throw parseGeminiError(fallbackErr);
      }
    }
    throw parseGeminiError(err);
  }
}

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp3',
  'audio/mpeg',
  'audio/wav',
  'audio/ogg',
  'audio/mp4',
  'audio/x-m4a',
]);

let cachedAi: GoogleGenAI | null = null;
let cachedKey: string | null = null;
let cachedTtsAi: GoogleGenAI | null = null;
let cachedTtsKey: string | null = null;

export function getConfiguredApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return key;
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = getConfiguredApiKey();
  if (!apiKey) {
    const err = new Error(
      'GEMINI_API_KEY မသတ်မှတ်ရသေးပါ (သို့မဟုတ် AI Studio Secrets တွင် ထည့်သွင်းထားခြင်း မရှိသေးပါ)။'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }
  if (!cachedAi || cachedKey !== apiKey) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedKey = apiKey;
  }
  return cachedAi;
}

export function getTtsClient(): GoogleGenAI {
  const apiKey = getConfiguredApiKey();
  if (!apiKey) {
    const err = new Error(
      'GEMINI_API_KEY မသတ်မှတ်ရသေးပါ။ AI Studio Secrets တွင် ထည့်သွင်းပြီးမှ အသံဖတ်ရှုစနစ်ကို အသုံးပြုပါ။'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }
  if (!cachedTtsAi || cachedTtsKey !== apiKey) {
    cachedTtsAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        apiVersion: 'v1beta',
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedTtsKey = apiKey;
  }
  return cachedTtsAi;
}

const MIP_SYSTEM_INSTRUCTION = `You are a highly accurate, professional AI Copilot designed specifically for staff of Myanmar's Ministry of Immigration and Population (MIP / လူဝင်မှုကြီးကြပ်ရေးနှင့် ပြည်သူ့အင်အားဝန်ကြီးဌာန).

CRITICAL MANDATORY GUARDRAILS:
1. NEVER invent civil service ranks, promotion eligibility rules, unreleased fee schedules, or secret internal timelines.
2. ALWAYS clearly separate operational functional responsibilities (reception, case, verifier, supervisor, senior, approver, records, port, hr, field) from HR-confirmed official post titles.
3. ALWAYS remind staff in sopVerificationNote what must be cross-checked with the official Township Immigration Office, HQ Directorate circulars, or published Government Gazette.
4. Ground statutory guidance accurately in:
   - Myanmar Passport Law (NDSC Law No. 19/2026: s.7–11 passport classes & intake, s.32 revocation/restriction, s.47 repeal of 1920 Act)
   - Burma/Myanmar Citizenship Law 1982 & 1983 Procedures (Citizen, Associate, Naturalized)
   - Residents of Burma Registration Act 1949 & 1951 Rules (Form 66/6 Household List, CSC 10/18/Duplicate/Transfer)
   - Registration of Foreigners Act 1940 / Rules 1948, Immigration (Emergency Provisions) Act 1947, eVisa / eStay (Form C)
   - UID Biographic/Biometric verification & Smart Card workflows
   - 2024 Population & Housing Census Final Union Report (51,375,327 total population)
   - Port/Border/Airport/Seaport immigration control & crew clearance workflows
5. Write clear, respectful, natural Myanmar Unicode (မြန်မာစာ) suitable for official township, border, airport, and HQ staff use. Do not output raw personal PII (if user accidentally mentions NRC/phone/passport numbers, redact them as [REDACTED] in your output).`;

export async function runAiCaseTriage(params: {
  caseDescription: string;
  officeContext?: string;
  preferredServiceId?: string;
  language?: string;
}) {
  const ai = getGeminiClient();
  const prompt = [
    `Office Context: ${params.officeContext || 'မြို့နယ် / ရုံးချုပ်'}`,
    params.preferredServiceId ? `Hinted Service ID: ${params.preferredServiceId}` : '',
    `Language Preference: ${params.language === 'en' ? 'Bilingual Burmese + English clarity' : 'Natural Myanmar Unicode (မြန်မာစာ ဦးစားပေး)'}`,
    `Case / Operational Inquiry:\n${params.caseDescription.trim().slice(0, 2500)}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const response = await generateWithFallback(ai, {
    model: MODEL_CORE,
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction: MIP_SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          serviceId: {
            type: Type.STRING,
            description:
              'One of: csc, citizen, household, passport, uid, foreigner, airport, border, seaport, census, admin',
          },
          departmentMy: { type: Type.STRING, description: 'Relevant MIP Department in Burmese' },
          departmentEn: { type: Type.STRING, description: 'Relevant MIP Department in English' },
          recommendedRole: {
            type: Type.STRING,
            description:
              'One of: reception, case, verifier, supervisor, senior, approver, records, port, hr, field',
          },
          urgencyLevel: {
            type: Type.STRING,
            description: 'One of: standard, priority, escalate',
          },
          applicableLaws: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Exact relevant Myanmar laws, rules, or sections (e.g. Law 19/2026 s.7)',
          },
          intakeQuestions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3 to 5 key verification questions to ask the applicant or check in register',
          },
          requiredDocs: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Required documents / registers / clearances to check',
          },
          escalationTriggers: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Conditions requiring immediate escalation to senior/supervising officer',
          },
          redFlags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Common fraud, discrepancy, or compliance pitfalls to watch for',
          },
          burmeseActionPlan: {
            type: Type.STRING,
            description: 'Clear step-by-step operational guidance in Burmese',
          },
          applicantNoticeDraft: {
            type: Type.STRING,
            description: 'Polite official Burmese counter instruction / missing-item notice draft (no PII)',
          },
          sopVerificationNote: {
            type: Type.STRING,
            description:
              'Explicit note stating what must be verified against official Ministry SOPs, HR circulars, or Township delegation orders',
          },
        },
        required: [
          'serviceId',
          'departmentMy',
          'departmentEn',
          'recommendedRole',
          'urgencyLevel',
          'applicableLaws',
          'intakeQuestions',
          'requiredDocs',
          'escalationTriggers',
          'redFlags',
          'burmeseActionPlan',
          'applicantNoticeDraft',
          'sopVerificationNote',
        ],
      },
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error('AI မှ တုံ့ပြန်ချက် မရရှိပါ။ ထပ်မံကြိုးစားပါ။');
  }
  return JSON.parse(text);
}

export async function runAiDocumentScan(params: {
  imageBase64: string;
  mimeType: string;
  serviceHint?: string;
  staffQuestion?: string;
}) {
  if (!ALLOWED_IMAGE_MIMES.has(params.mimeType)) {
    const err = new Error('ပုံဖိုင်အမျိုးအစား (JPEG, PNG, WEBP, GIF) ကိုသာ လက်ခံပါသည်။') as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }

  const cleanBase64 = params.imageBase64.replace(/^data:[^;]+;base64,/, '').trim();
  const decodedBytes = Buffer.byteLength(cleanBase64, 'base64');
  if (!cleanBase64 || decodedBytes > 2 * 1024 * 1024) {
    const err = new Error('ပုံဖိုင်အရွယ်အစား 2MB ထက် မကျော်လွန်ရပါ။') as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }

  const ai = getGeminiClient();
  const textPrompt = [
    'Analyze this uploaded Myanmar immigration document/notice/checklist image for an MIP staff member.',
    'Do NOT echo full personal ID numbers, NRC serials, phone numbers, or passport numbers verbatim — mask sensitive identifiers as [REDACTED] while summarizing document completeness, dates, stamps, missing items, or SOP notices.',
    params.serviceHint ? `Service context: ${params.serviceHint}` : '',
    params.staffQuestion ? `Staff question: ${params.staffQuestion.slice(0, 500)}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const response = await generateWithFallback(ai, {
    model: MODEL_CORE,
    contents: [
      {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType: params.mimeType,
              data: cleanBase64,
            },
          },
          { text: textPrompt },
        ],
      },
    ],
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction: MIP_SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          documentType: { type: Type.STRING, description: 'Identified document/notice type in Burmese' },
          matchedServiceId: {
            type: Type.STRING,
            description:
              'One of: csc, citizen, household, passport, uid, foreigner, airport, border, seaport, census, admin',
          },
          detectedItems: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Key non-PII facts, form numbers, stamps, or checklist entries read from the image',
          },
          missingOrUnclear: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Blurry, missing, expired, or unverified elements needing closer physical inspection',
          },
          discrepancies: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Potential red flags or mismatches to verify against original registers',
          },
          piiWarningDetected: {
            type: Type.BOOLEAN,
            description: 'True if image appears to show personal ID numbers/PII requiring secure handling',
          },
          burmeseSummary: {
            type: Type.STRING,
            description: 'Actionable Burmese summary for the staff officer',
          },
          sopVerificationNote: {
            type: Type.STRING,
            description: 'Reminder on verifying physical originals and Township SOPs',
          },
        },
        required: [
          'documentType',
          'matchedServiceId',
          'detectedItems',
          'missingOrUnclear',
          'discrepancies',
          'piiWarningDetected',
          'burmeseSummary',
          'sopVerificationNote',
        ],
      },
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error('ပုံမှ စာရွက်စာတမ်း ခွဲခြမ်းစိတ်ဖြာမှု မအောင်မြင်ပါ။');
  }
  return JSON.parse(text);
}

export async function runAiCounterTranslate(params: {
  phrase: string;
  targetLanguage: string;
  counterContext?: string;
}) {
  const ai = getGeminiClient();
  const prompt = [
    `Counter Context: ${params.counterContext || 'လေဆိပ် / နယ်စပ် / မြို့နယ်ကောင်တာ'}`,
    `Target Language: ${params.targetLanguage}`,
    `Text to translate/adapt for polite official Myanmar Immigration counter communication:\n${params.phrase.trim().slice(0, 1200)}`,
  ].join('\n\n');

  const response = await generateWithFallback(ai, {
    model: MODEL_CORE,
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction:
        MIP_SYSTEM_INSTRUCTION +
        '\nProvide accurate, polite, clear official immigration counter phrasing without inventing legal penalties.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          sourceLanguage: { type: Type.STRING },
          targetLanguage: { type: Type.STRING },
          translatedPhrase: { type: Type.STRING, description: 'Official polite translated text' },
          phoneticGuide: {
            type: Type.STRING,
            description: 'Easy Myanmar-script or Latin phonetic pronunciation hint for officer use',
          },
          burmeseBackTranslation: {
            type: Type.STRING,
            description: 'Exact Burmese meaning of the translated phrase so staff can double-check accuracy',
          },
          counterChecklistTip: {
            type: Type.STRING,
            description: 'Short Burmese operational tip relevant to this counter interaction',
          },
        },
        required: [
          'sourceLanguage',
          'targetLanguage',
          'translatedPhrase',
          'phoneticGuide',
          'burmeseBackTranslation',
          'counterChecklistTip',
        ],
      },
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error('ဘာသာပြန်ချက် ထုတ်ပေးနိုင်ခြင်း မရှိပါ။');
  }
  return JSON.parse(text);
}

export async function runAiAudioTranscribe(params: { audioBase64: string; mimeType: string }) {
  const baseMime = params.mimeType.split(';')[0].trim().toLowerCase();
  if (!ALLOWED_AUDIO_MIMES.has(baseMime)) {
    const err = new Error('အသံဖိုင်အမျိုးအစား မမှန်ကန်ပါ။') as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }

  const cleanBase64 = params.audioBase64.replace(/^data:[^;]+;base64,/, '').trim();
  const decodedBytes = Buffer.byteLength(cleanBase64, 'base64');
  if (!cleanBase64 || decodedBytes > 2 * 1024 * 1024) {
    const err = new Error('အသံဖိုင်အရွယ်အစား 2MB ထက် မကျော်လွန်ရပါ။') as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }

  const ai = getGeminiClient();
  let response;
  try {
    response = await ai.models.generateContent({
      model: MODEL_TRANSCRIBE,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: baseMime,
              data: cleanBase64,
            },
          },
          {
            text: 'Transcribe this Myanmar/English immigration staff voice note accurately into clean Unicode text without adding commentary.',
          },
        ],
      },
    });
  } catch (err) {
    throw parseGeminiError(err);
  }

  return {
    transcript: (response.text || '').trim(),
  };
}

export async function runAiTts(params: { text: string; languageHint?: string }) {
  const ttsAi = getTtsClient();
  const cleanText = params.text.trim().slice(0, 1200);
  if (!cleanText) {
    const err = new Error('အသံထွက်ဖတ်ရန် စာသားလိုအပ်ပါသည်။') as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }

  const style =
    params.languageHint === 'en'
      ? 'Clear, polite official government desk officer'
      : 'Clear, calm, respectful Myanmar-language official announcer';

  try {
    const interaction = await ttsAi.interactions.create({
      model: MODEL_TTS,
      input: [
        {
          type: 'user_input',
          content: [
            {
              type: 'text',
              text: cleanText,
              annotations: [
                {
                  type: 'speech_metadata',
                  style,
                },
              ],
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [{ voice: 'Kore' }],
      },
    });

    const base64Audio = interaction.output_audio?.data;
    if (!base64Audio) {
      const err = new Error('Gemini TTS returned no audio payload.') as Error & { statusCode?: number };
      err.statusCode = 502;
      throw err;
    }

    return {
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
    };
  } catch (err) {
    throw parseGeminiError(err);
  }
}

export async function runLawAskAi(params: { question: string; contextText: string }) {
  const ai = getGeminiClient();
  const prompt = `You are a careful study guide for Myanmar immigration and citizenship procedures (inspired by the Braveheart Foundation manual disclaimer and Myanmar Immigration Law Compendium). Answer ONLY from the INFORMATION below (law summaries and user notes); do not invent section numbers, dates, fees, or penalties. Answer in clear Burmese (Unicode) with at most 280 words in this order:
1) အစ (Basic explanation)
2) လိုအပ်ချက်များ (Numbered points grounded in [1], [2]...)
3) မပါသေးသောအချက် (What is not covered and which official Gazette / Township Immigration Office SOP to verify next).
End with: လက်တွေ့လုပ်ဆောင်ရာတွင် သက်ဆိုင်ရာ မြို့နယ် လဝက ရုံးနှင့် မူရင်းဥပဒေ/Gazette တို့ဖြင့် အတည်ပြုပါ။

INFORMATION:
${params.contextText}

QUESTION: ${params.question.trim().slice(0, 500)}`;

  const response = await generateWithFallback(ai, {
    model: MODEL_CORE,
    contents: prompt,
  });

  return response.text || null;
}
