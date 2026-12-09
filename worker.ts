import {
  authenticateFirebaseToken,
} from './server/auth.ts';
import {
  getConfiguredApiKey,
  runAiAudioTranscribe,
  runAiCaseTriage,
  runAiCounterTranslate,
  runAiDocumentScan,
  runAiTts,
  runLawAskAi,
} from './server/ai.ts';

interface WorkerEnv {
  APP_ALLOWED_ORIGINS?: string;
  GEMINI_API_KEY?: string;
  ASSETS?: { fetch(request: Request): Promise<Response> };
}

class HttpError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
  }
}

const MAX_JSON_BODY_BYTES = 3 * 1024 * 1024;
const AI_RATE_WINDOW_MS = 60_000;
const AI_MAX_REQ_PER_MIN = 25;
const aiRateBuckets = new Map<string, number[]>();

const DEFAULT_ALLOWED_ORIGINS = new Set([
  'https://mip-sentinel.aungthuheinath1431999.workers.dev',
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]);

function getAllowedOrigins(env: WorkerEnv): Set<string> {
  const configured = (env.APP_ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return new Set([...DEFAULT_ALLOWED_ORIGINS, ...configured]);
}

function makeHeaders(request: Request, env: WorkerEnv, api = false): Headers {
  const headers = new Headers({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-DNS-Prefetch-Control': 'off',
    'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=()',
  });

  if (api) {
    headers.set('Cache-Control', 'no-store');
  }

  const origin = request.headers.get('Origin');
  if (origin && getAllowedOrigins(env).has(origin)) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Vary', 'Origin');
    headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    headers.set('Access-Control-Max-Age', '600');
  }

  return headers;
}

function jsonResponse(
  request: Request,
  env: WorkerEnv,
  payload: unknown,
  status = 200
): Response {
  const headers = makeHeaders(request, env, true);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  return new Response(JSON.stringify(payload), { status, headers });
}

async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  const contentType = (request.headers.get('content-type') || '')
    .split(';')[0]
    .trim()
    .toLowerCase();

  if (contentType !== 'application/json') {
    throw new HttpError('Content-Type must be application/json.', 415);
  }

  const declaredLength = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_JSON_BODY_BYTES) {
    throw new HttpError('Request body exceeds the 3 MB limit.', 413);
  }

  if (!request.body) return {};

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_JSON_BODY_BYTES) {
        await reader.cancel();
        throw new HttpError('Request body exceeds the 3 MB limit.', 413);
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError('Could not read request body.', 400);
  }

  const bodyBytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bodyBytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(bodyBytes));
  } catch {
    throw new HttpError('Invalid JSON request body.', 400);
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new HttpError('JSON request body must be an object.', 400);
  }
  return parsed as Record<string, unknown>;
}

function allowAiRequest(uid: string): boolean {
  const now = Date.now();
  const cutoff = now - AI_RATE_WINDOW_MS;
  const recent = (aiRateBuckets.get(uid) || []).filter((timestamp) => timestamp > cutoff);

  if (recent.length >= AI_MAX_REQ_PER_MIN) return false;

  recent.push(now);
  aiRateBuckets.set(uid, recent);

  if (aiRateBuckets.size > 5000) {
    for (const [key, timestamps] of aiRateBuckets.entries()) {
      if (timestamps.every((timestamp) => timestamp <= cutoff)) {
        aiRateBuckets.delete(key);
      }
    }
  }
  return true;
}

function getErrorStatus(error: unknown): number {
  const status = (error as { statusCode?: number })?.statusCode;
  return typeof status === 'number' && status >= 400 && status <= 599 ? status : 502;
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

async function handleApiRequest(request: Request, env: WorkerEnv): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();
  const requestStartedAt = performance.now();
  let authDurationMs = 0;
  let bodyDurationMs = 0;
  let triageRequestId: string | null = null;

  if (path === '/health' && method === 'GET') {
    return jsonResponse(request, env, { status: 'ok', service: 'mip-sentinel' });
  }

  const isStatusRoute = path === '/api/ai/status' && method === 'GET';
  const isTriageRoute = path === '/api/ai/triage' && method === 'POST';
  if (isTriageRoute) triageRequestId = crypto.randomUUID();
  const isScanRoute = path === '/api/ai/scan-document' && method === 'POST';
  const isTranslateRoute = path === '/api/ai/translate-counter' && method === 'POST';
  const isTranscribeRoute = path === '/api/ai/transcribe' && method === 'POST';
  const isTtsRoute = path === '/api/ai/tts' && method === 'POST';
  const isAskLawRoute = path === '/api/ask-law' && method === 'POST';

  if (
    !isStatusRoute &&
    !isTriageRoute &&
    !isScanRoute &&
    !isTranslateRoute &&
    !isTranscribeRoute &&
    !isTtsRoute &&
    !isAskLawRoute
  ) {
    return jsonResponse(request, env, { error: 'Not found.' }, 404);
  }

  const authorization = request.headers.get('Authorization') || '';
  if (!authorization.startsWith('Bearer ')) {
    return jsonResponse(request, env, { error: 'Gmail Sign-In required to access this service.' }, 401);
  }

  const token = authorization.slice('Bearer '.length).trim();
  if (!token) {
    return jsonResponse(request, env, { error: 'Missing authentication token.' }, 401);
  }

  let user;
  const authStartedAt = performance.now();
  try {
    user = await authenticateFirebaseToken(token);
    authDurationMs = Math.round(performance.now() - authStartedAt);
  } catch (error) {
    return jsonResponse(
      request,
      env,
      { error: getErrorMessage(error, 'Authentication verification service is temporarily unavailable.') },
      getErrorStatus(error)
    );
  }

  if (isStatusRoute) {
    return jsonResponse(request, env, {
      configured: Boolean(getConfiguredApiKey()),
      authRequired: true,
    });
  }

  if (!allowAiRequest(user.uid)) {
    return jsonResponse(
      request,
      env,
      { error: 'AI တောင်းဆိုမှု အကြိမ်ရေ များပြားနေပါသဖြင့် ၁ မိနစ်ခန့် စောင့်ဆိုင်းပြီး ထပ်မံကြိုးစားပါ။' },
      429
    );
  }

  let body: Record<string, unknown>;
  const bodyStartedAt = performance.now();
  try {
    body = await readJsonBody(request);
    bodyDurationMs = Math.round(performance.now() - bodyStartedAt);
  } catch (error) {
    return jsonResponse(
      request,
      env,
      { error: getErrorMessage(error, 'Invalid request body.') },
      getErrorStatus(error)
    );
  }

  if (isTriageRoute) {
    const { caseDescription, officeContext, preferredServiceId, language } = body;
    if (typeof caseDescription !== 'string' || caseDescription.trim().length < 5) {
      return jsonResponse(request, env, {
        error: 'စိစစ်လိုသော အမှုအခြေအနေ (သို့မဟုတ် မေးခွန်း) ကို အနည်းဆုံး စာလုံး ၅ လုံး ထည့်သွင်းပါ။',
      }, 400);
    }
    const geminiStartedAt = performance.now();
    try {
      const result = await runAiCaseTriage({
        caseDescription,
        officeContext: typeof officeContext === 'string' ? officeContext.slice(0, 120) : undefined,
        preferredServiceId: typeof preferredServiceId === 'string' ? preferredServiceId.slice(0, 30) : undefined,
        language: typeof language === 'string' ? language : 'my',
      });
      const geminiDurationMs = Math.round(performance.now() - geminiStartedAt);
      const totalDurationMs = Math.round(performance.now() - requestStartedAt);
      const timingMs = { authentication: authDurationMs, bodyParsing: bodyDurationMs, geminiGeneration: geminiDurationMs, total: totalDurationMs };
      console.info('[MIP_AI_TRIAGE_TIMING]', JSON.stringify({ requestId: triageRequestId, status: 'success', ...timingMs }));
      return jsonResponse(request, env, { result, meta: { requestId: triageRequestId, timingMs } });
    } catch (error) {
      const geminiDurationMs = Math.round(performance.now() - geminiStartedAt);
      const totalDurationMs = Math.round(performance.now() - requestStartedAt);
      const timingMs = { authentication: authDurationMs, bodyParsing: bodyDurationMs, geminiGeneration: geminiDurationMs, total: totalDurationMs };
      console.warn('[MIP_AI_TRIAGE_TIMING]', JSON.stringify({ requestId: triageRequestId, status: 'error', ...timingMs, errorStatus: getErrorStatus(error) }));
      return jsonResponse(request, env, {
        error: getErrorMessage(error, 'AI အမှုစိစစ်ခြင်း မအောင်မြင်ပါ။ ထပ်မံကြိုးစားပါ။'),
        meta: { requestId: triageRequestId, timingMs },
      }, getErrorStatus(error));
    }
  }

  if (isScanRoute) {
    const { imageBase64, mimeType, serviceHint, staffQuestion } = body;
    if (typeof imageBase64 !== 'string' || typeof mimeType !== 'string') {
      return jsonResponse(request, env, { error: 'စာရွက်စာတမ်း ပုံဖိုင် လိုအပ်ပါသည်။' }, 400);
    }
    try {
      const result = await runAiDocumentScan({
        imageBase64,
        mimeType,
        serviceHint: typeof serviceHint === 'string' ? serviceHint.slice(0, 100) : undefined,
        staffQuestion: typeof staffQuestion === 'string' ? staffQuestion.slice(0, 500) : undefined,
      });
      return jsonResponse(request, env, { result });
    } catch (error) {
      return jsonResponse(request, env, {
        error: getErrorMessage(error, 'စာရွက်စာတမ်း ဓာတ်ပုံစစ်ဆေးခြင်း မအောင်မြင်ပါ။'),
      }, getErrorStatus(error));
    }
  }

  if (isTranslateRoute) {
    const { phrase, targetLanguage, counterContext } = body;
    if (typeof phrase !== 'string' || !phrase.trim()) {
      return jsonResponse(request, env, { error: 'ဘာသာပြန်လိုသော စကားစု ထည့်သွင်းပါ။' }, 400);
    }
    try {
      const result = await runAiCounterTranslate({
        phrase,
        targetLanguage: typeof targetLanguage === 'string' ? targetLanguage.slice(0, 40) : 'English',
        counterContext: typeof counterContext === 'string' ? counterContext.slice(0, 120) : undefined,
      });
      return jsonResponse(request, env, { result });
    } catch (error) {
      return jsonResponse(request, env, {
        error: getErrorMessage(error, 'ကောင်တာ ဘာသာပြန်ခြင်း မအောင်မြင်ပါ။'),
      }, getErrorStatus(error));
    }
  }

  if (isTranscribeRoute) {
    const { audioBase64, mimeType } = body;
    if (typeof audioBase64 !== 'string' || typeof mimeType !== 'string') {
      return jsonResponse(request, env, { error: 'အသံဖိုင် ဒေတာ လိုအပ်ပါသည်။' }, 400);
    }
    try {
      const result = await runAiAudioTranscribe({ audioBase64, mimeType });
      return jsonResponse(request, env, result);
    } catch (error) {
      return jsonResponse(request, env, {
        error: getErrorMessage(error, 'အသံမှ စာသားပြောင်းလဲခြင်း မအောင်မြင်ပါ။'),
      }, getErrorStatus(error));
    }
  }

  if (isTtsRoute) {
    const { text, languageHint } = body;
    if (typeof text !== 'string' || !text.trim()) {
      return jsonResponse(request, env, { error: 'အသံဖတ်ရန် စာသား လိုအပ်ပါသည်။' }, 400);
    }
    try {
      const result = await runAiTts({
        text,
        languageHint: typeof languageHint === 'string' ? languageHint : 'my',
      });
      return jsonResponse(request, env, result);
    } catch (error) {
      return jsonResponse(request, env, {
        error: getErrorMessage(error, 'အသံထုတ်လုပ်မှု မအောင်မြင်ပါ။'),
      }, getErrorStatus(error));
    }
  }

  if (isAskLawRoute) {
    const { question, contextItems } = body;
    if (typeof question !== 'string' || !question.trim()) {
      return jsonResponse(request, env, { error: 'Question required.' }, 400);
    }
    if (!getConfiguredApiKey()) {
      return jsonResponse(request, env, { mode: 'local', answer: null });
    }

    try {
      const safeContext = Array.isArray(contextItems)
        ? contextItems.slice(0, 5).map((item) => String(item).slice(0, 1200)).join('\n')
        : '';
      const answer = await runLawAskAi({ question, contextText: safeContext });
      return jsonResponse(request, env, { mode: 'ai', answer });
    } catch {
      return jsonResponse(request, env, { mode: 'local', answer: null });
    }
  }

  return jsonResponse(request, env, { error: 'Not found.' }, 404);
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const isApi = url.pathname.startsWith('/api/') || url.pathname === '/health';
    const origin = request.headers.get('Origin');
    const allowedOrigins = getAllowedOrigins(env);

    if (origin && !allowedOrigins.has(origin)) {
      return jsonResponse(request, env, { error: 'Origin not allowed.' }, 403);
    }

    if (request.method.toUpperCase() === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: makeHeaders(request, env, isApi),
      });
    }

    return handleApiRequest(request, env);
  },
};
