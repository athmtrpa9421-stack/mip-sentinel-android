import { auth } from '../firebase.ts';
import type {
  AiCounterTranslationResult,
  AiDocumentScanResult,
  AiTriageResult,
} from '../types.ts';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  const currentUser = auth.currentUser;
  if (currentUser) {
    const idToken = await currentUser.getIdToken();
    headers.set('Authorization', `Bearer ${idToken}`);
  }

  const res = await fetch(`${API_BASE_URL}${url}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  askLawQuestion: (payload: { question: string; contextItems: string[] }) =>
    request<{ mode: 'ai' | 'local'; answer: string | null }>('/api/ask-law', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAiStatus: () => request<{ configured: boolean; authRequired?: boolean }>('/api/ai/status'),

  runAiTriage: (payload: {
    caseDescription: string;
    officeContext?: string;
    preferredServiceId?: string;
    language?: string;
  }) =>
    request<{
      result: AiTriageResult;
      meta?: { requestId: string; timingMs: { authentication: number; bodyParsing: number; geminiGeneration: number; total: number } };
    }>('/api/ai/triage', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  runAiDocumentScan: (payload: {
    imageBase64: string;
    mimeType: string;
    serviceHint?: string;
    staffQuestion?: string;
  }) =>
    request<{ result: AiDocumentScanResult }>('/api/ai/scan-document', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  runAiCounterTranslate: (payload: {
    phrase: string;
    targetLanguage: string;
    counterContext?: string;
  }) =>
    request<{ result: AiCounterTranslationResult }>('/api/ai/translate-counter', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  transcribeAudioNote: (payload: { audioBase64: string; mimeType: string }) =>
    request<{ transcript: string }>('/api/ai/transcribe', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  generateSpeech: (payload: { text: string; languageHint?: string }) =>
    request<{ audioBase64: string; mimeType: string }>('/api/ai/tts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
