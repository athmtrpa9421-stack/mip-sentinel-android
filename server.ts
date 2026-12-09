import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import dotenv from 'dotenv';
import { requireFirebaseAuth, type AuthenticatedRequest } from './server/auth.ts';
import {
  getConfiguredApiKey,
  runAiAudioTranscribe,
  runAiCaseTriage,
  runAiCounterTranslate,
  runAiDocumentScan,
  runAiTts,
  runLawAskAi,
} from './server/ai.ts';

dotenv.config();

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '15mb' }));

// Public liveness endpoint for hosting platform health checks.
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'mip-sentinel' });
});

// Baseline Security Headers (iframe-compatible)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()');
  if (req.path.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
});

// Explicit-origin CORS for the Android Capacitor WebView and local development.
// Same-origin web clients do not need CORS headers.
const DEFAULT_ALLOWED_ORIGINS = new Set([
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]);

function getAllowedOrigins(): Set<string> {
  const configured = (process.env.APP_ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return new Set([...DEFAULT_ALLOWED_ORIGINS, ...configured]);
}

app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowedOrigins = getAllowedOrigins();

  if (origin && allowedOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Max-Age', '600');
  }

  if (req.method === 'OPTIONS') {
    if (origin && !allowedOrigins.has(origin)) {
      res.status(403).end();
      return;
    }
    res.status(204).end();
    return;
  }

  next();
});

// Per-user Sliding Window AI Rate Limiter (protects Gemini API quota)
const aiRateBuckets = new Map<string, number[]>();
const AI_RATE_WINDOW_MS = 60_000;
const AI_MAX_REQ_PER_MIN = 25;

function aiRateLimit(req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): void {
  const uid = req.firebaseUser?.uid || req.ip || 'unknown';
  const now = Date.now();
  const cutoff = now - AI_RATE_WINDOW_MS;
  const recent = (aiRateBuckets.get(uid) || []).filter((ts) => ts > cutoff);

  if (recent.length >= AI_MAX_REQ_PER_MIN) {
    res.status(429).json({
      error: 'AI တောင်းဆိုမှု အကြိမ်ရေ များပြားနေပါသဖြင့် ၁ မိနစ်ခန့် စောင့်ဆိုင်းပြီး ထပ်မံကြိုးစားပါ။',
    });
    return;
  }

  recent.push(now);
  aiRateBuckets.set(uid, recent);
  if (aiRateBuckets.size > 5000) {
    for (const [key, stamps] of aiRateBuckets.entries()) {
      if (stamps.every((ts) => ts <= cutoff)) {
        aiRateBuckets.delete(key);
      }
    }
  }
  next();
}

// ---------- Server-Side MIP Smart AI & Grounded Law Q&A (Firebase Auth + Rate-Limit Protected) ----------

app.get('/api/ai/status', requireFirebaseAuth, (_req, res) => {
  res.json({ configured: Boolean(getConfiguredApiKey()), authRequired: true });
});

function handleAiRouteError(res: express.Response, err: unknown, fallbackMessage: string) {
  const status =
    typeof (err as { statusCode?: number })?.statusCode === 'number'
      ? (err as { statusCode: number }).statusCode
      : 502;
  const message = err instanceof Error && err.message ? err.message : fallbackMessage;
  res.status(status).json({ error: message });
}

app.post('/api/ai/triage', requireFirebaseAuth, aiRateLimit, async (req, res) => {
  const { caseDescription, officeContext, preferredServiceId, language } = req.body || {};
  if (typeof caseDescription !== 'string' || caseDescription.trim().length < 5) {
    res.status(400).json({ error: 'စိစစ်လိုသော အမှုအခြေအနေ (သို့မဟုတ် မေးခွန်း) ကို အနည်းဆုံး စာလုံး ၅ လုံး ထည့်သွင်းပါ။' });
    return;
  }
  try {
    const result = await runAiCaseTriage({
      caseDescription,
      officeContext: typeof officeContext === 'string' ? officeContext.slice(0, 120) : undefined,
      preferredServiceId: typeof preferredServiceId === 'string' ? preferredServiceId.slice(0, 30) : undefined,
      language: typeof language === 'string' ? language : 'my',
    });
    res.json({ result });
  } catch (err) {
    handleAiRouteError(res, err, 'AI အမှုစိစစ်ခြင်း မအောင်မြင်ပါ။ ထပ်မံကြိုးစားပါ။');
  }
});

app.post('/api/ai/scan-document', requireFirebaseAuth, aiRateLimit, async (req, res) => {
  const { imageBase64, mimeType, serviceHint, staffQuestion } = req.body || {};
  if (typeof imageBase64 !== 'string' || typeof mimeType !== 'string') {
    res.status(400).json({ error: 'စာရွက်စာတမ်း ပုံဖိုင် လိုအပ်ပါသည်။' });
    return;
  }
  try {
    const result = await runAiDocumentScan({
      imageBase64,
      mimeType,
      serviceHint: typeof serviceHint === 'string' ? serviceHint.slice(0, 100) : undefined,
      staffQuestion: typeof staffQuestion === 'string' ? staffQuestion.slice(0, 500) : undefined,
    });
    res.json({ result });
  } catch (err) {
    handleAiRouteError(res, err, 'စာရွက်စာတမ်း ဓာတ်ပုံစစ်ဆေးခြင်း မအောင်မြင်ပါ။');
  }
});

app.post('/api/ai/translate-counter', requireFirebaseAuth, aiRateLimit, async (req, res) => {
  const { phrase, targetLanguage, counterContext } = req.body || {};
  if (typeof phrase !== 'string' || !phrase.trim()) {
    res.status(400).json({ error: 'ဘာသာပြန်လိုသော စကားစု ထည့်သွင်းပါ။' });
    return;
  }
  try {
    const result = await runAiCounterTranslate({
      phrase,
      targetLanguage: typeof targetLanguage === 'string' ? targetLanguage.slice(0, 40) : 'English',
      counterContext: typeof counterContext === 'string' ? counterContext.slice(0, 120) : undefined,
    });
    res.json({ result });
  } catch (err) {
    handleAiRouteError(res, err, 'ကောင်တာ ဘာသာပြန်ခြင်း မအောင်မြင်ပါ။');
  }
});

app.post('/api/ai/transcribe', requireFirebaseAuth, aiRateLimit, async (req, res) => {
  const { audioBase64, mimeType } = req.body || {};
  if (typeof audioBase64 !== 'string' || typeof mimeType !== 'string') {
    res.status(400).json({ error: 'အသံဖိုင် ဒေတာ လိုအပ်ပါသည်။' });
    return;
  }
  try {
    const result = await runAiAudioTranscribe({ audioBase64, mimeType });
    res.json(result);
  } catch (err) {
    handleAiRouteError(res, err, 'အသံမှ စာသားပြောင်းလဲခြင်း မအောင်မြင်ပါ။');
  }
});

app.post('/api/ai/tts', requireFirebaseAuth, aiRateLimit, async (req, res) => {
  const { text, languageHint } = req.body || {};
  if (typeof text !== 'string' || !text.trim()) {
    res.status(400).json({ error: 'အသံဖတ်ရန် စာသား လိုအပ်ပါသည်။' });
    return;
  }
  try {
    const result = await runAiTts({
      text,
      languageHint: typeof languageHint === 'string' ? languageHint : 'my',
    });
    res.json(result);
  } catch (err) {
    handleAiRouteError(res, err, 'အသံထုတ်လုပ်မှု မအောင်မြင်ပါ။');
  }
});

app.post('/api/ask-law', requireFirebaseAuth, aiRateLimit, async (req, res) => {
  const { question, contextItems } = req.body || {};
  if (typeof question !== 'string' || !question.trim()) {
    res.status(400).json({ error: 'Question required.' });
    return;
  }
  if (!getConfiguredApiKey()) {
    res.json({ mode: 'local', answer: null });
    return;
  }

  try {
    const safeContext = Array.isArray(contextItems)
      ? contextItems.slice(0, 5).map((item: unknown) => String(item).slice(0, 1200)).join('\n')
      : '';
    const answer = await runLawAskAi({ question, contextText: safeContext });
    res.json({ mode: 'ai', answer });
  } catch {
    res.json({ mode: 'local', answer: null });
  }
});

// ---------- Node.js / Cloudflare Workers Runtime ----------

const isWorkerRuntime = process.env.MIP_WORKER_RUNTIME === 'true';

if (!isWorkerRuntime) {
  const publicDir = path.resolve(process.cwd(), 'public');
  if (fs.existsSync(publicDir)) {
    app.use(express.static(publicDir));
  }
}

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  // Cloudflare Workers serves the built frontend through its Static Assets binding.
  // The Express app handles API requests only in Worker mode.
  if (!isWorkerRuntime && !isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (!isWorkerRuntime) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`MIP SENTINEL server listening on port ${port}`);
  });
}

startServer();
