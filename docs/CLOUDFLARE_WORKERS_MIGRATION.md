# Cloudflare Workers Migration — Engineering Notes

## Scope
This branch prepares the existing MIP SENTINEL React/Vite frontend and Express AI API for deployment on Cloudflare Workers without changing the main branch.

## Current implementation
- Cloudflare Worker entry: `worker.ts`, using the native Workers Fetch API router; the Node/Express server remains isolated in `server.ts` and `server/app.ts`.
- Worker configuration: `wrangler.jsonc`; Vite output is served through the Workers Static Assets binding.
- Worker routes preserve the existing API paths and request/response shapes while avoiding Express/body-parser in the Worker bundle.
- The Worker imports only the shared authentication and AI service modules; Vite, Express, and Node static-file startup remain isolated in the Node development/server entrypoint.
- Firebase ID tokens are verified with RS256 using Google's rotating Firebase signing JWKs. Signature, issuer, audience, subject, expiry, issue time, auth time, and verified-email claim are checked.
- Staff access follows the app's current Firestore `appConfig/accessControl` and `allowedEmails` policy using the caller's Firebase ID token. The bootstrap administrator retains the existing bypass.
- Explicit CORS origins cover Android Capacitor WebView and local development; wildcard credentialed CORS is not used.
- Worker JSON input is streamed and capped at 3 MB; document images and audio are capped at 2 MB to reduce CPU/memory pressure on the Free plan. The Android UI compresses images and records audio at a lower bitrate.
- Gemini API key is declared as a required Cloudflare secret. It is never stored in Vite variables or source control.
- Core AI requests use the documented `gemini-3.8-flash` model; fallback, transcription, and TTS model identifiers are retained from Google's published model catalogue.
- The vulnerable Firebase transitive gRPC dependency is pinned to patched `@grpc/grpc-js` 1.14.7; the production dependency audit passes without downgrading Firebase.
- The current in-memory AI rate limiter is best-effort per Worker isolate, not a globally consistent quota gate.
- A local Worker smoke test checks health, SPA assets, unauthenticated API rejection, and Android CORS preflight.

## Deliberate non-changes
- Existing Gemini model IDs and AI prompt/schema definitions are preserved.
- Existing Firestore data model and rules are not migrated or rewritten. Backend access follows the same allowlist-enabled/disabled behavior as the app; enable the Firestore staff allowlist and add authorized staff before production use.
- Main branch is not modified by this migration branch.
- No production deployment is performed from this branch.

## Validation gates
1. Worker-only TypeScript check.
2. Vite production build.
3. Wrangler Worker bundle dry-run.
4. Local Wrangler runtime smoke tests.
5. Authenticated Firebase/Firestore access tests using a real signed-in account.
6. AI endpoint integration checks using the configured Gemini secret.
7. Android APK build with the deployed Worker URL injected as `VITE_API_BASE_URL`.

## Known repository issue
The repository's existing whole-application `tsc --noEmit` check currently reports unrelated frontend type errors in KnowledgeTab/LearningHubTab and learning data definitions. The migration CI therefore type-checks the Worker backend separately while still running the full Vite production build. Those pre-existing frontend errors are not silently treated as Worker migration failures.

## Deployment safety
Production deployment must wait until all local/CI checks pass and the user has configured the Cloudflare secret through Wrangler's secure prompt. No secret value is to be committed or pasted into chat.
