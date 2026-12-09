import type express from 'express';
import firebaseConfig from '../firebase-applet-config.json';

export interface FirebaseIdTokenClaims {
  uid: string;
  sub: string;
  email?: string;
  email_verified?: boolean;
  aud: string;
  iss: string;
  exp: number;
  iat: number;
  auth_time: number;
  [key: string]: unknown;
}

export interface AuthenticatedRequest extends express.Request {
  firebaseUser?: FirebaseIdTokenClaims;
}

interface FirebaseJwk extends JsonWebKey {
  kid: string;
  alg?: string;
  use?: string;
}

const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
const FIREBASE_ISSUER = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
const FIREBASE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

let cachedSigningKeys: FirebaseJwk[] = [];
let signingKeysExpireAt = 0;
let signingKeysPromise: Promise<FirebaseJwk[]> | null = null;

class AuthVerificationError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 401) {
    super(message);
    this.name = 'AuthVerificationError';
    this.statusCode = statusCode;
  }
}

function decodeBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    throw new AuthVerificationError('Malformed sign-in token.');
  }

  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeJsonPart<T>(value: string): T {
  try {
    const decoded = new TextDecoder().decode(decodeBase64Url(value));
    return JSON.parse(decoded) as T;
  } catch {
    throw new AuthVerificationError('Malformed sign-in token.');
  }
}

async function fetchFirebaseSigningKeys(forceRefresh = false): Promise<FirebaseJwk[]> {
  const now = Date.now();
  if (!forceRefresh && cachedSigningKeys.length > 0 && now < signingKeysExpireAt) {
    return cachedSigningKeys;
  }

  if (!forceRefresh && signingKeysPromise) {
    return signingKeysPromise;
  }

  signingKeysPromise = (async () => {
    let response: Response;
    try {
      response = await fetch(FIREBASE_JWKS_URL, {
        headers: { Accept: 'application/json' },
      });
    } catch {
      throw new AuthVerificationError('Authentication verification service is unavailable.', 503);
    }

    if (!response.ok) {
      throw new AuthVerificationError('Authentication verification service is unavailable.', 503);
    }

    const payload = (await response.json()) as { keys?: FirebaseJwk[] };
    if (!Array.isArray(payload.keys) || payload.keys.length === 0) {
      throw new AuthVerificationError('Authentication signing keys could not be loaded.', 503);
    }

    const cacheControl = response.headers.get('cache-control') || '';
    const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
    const maxAgeSeconds = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;

    cachedSigningKeys = payload.keys;
    signingKeysExpireAt = Date.now() + Math.max(60, Math.min(maxAgeSeconds, 86400)) * 1000;
    return cachedSigningKeys;
  })();

  try {
    return await signingKeysPromise;
  } finally {
    signingKeysPromise = null;
  }
}

async function verifyFirebaseIdToken(token: string): Promise<FirebaseIdTokenClaims> {
  if (!FIREBASE_PROJECT_ID || FIREBASE_PROJECT_ID === 'remixed-project-id') {
    throw new AuthVerificationError('Firebase project configuration is missing.', 503);
  }
  if (token.length > 8192) {
    throw new AuthVerificationError('Sign-in token is too large.');
  }

  const parts = token.split('.');
  if (parts.length !== 3 || parts.some((part) => !part)) {
    throw new AuthVerificationError('Malformed sign-in token.');
  }

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  const header = decodeJsonPart<{ alg?: string; kid?: string }>(encodedHeader);
  const claims = decodeJsonPart<FirebaseIdTokenClaims>(encodedPayload);

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    throw new AuthVerificationError('Unsupported sign-in token signature.');
  }

  let keys = await fetchFirebaseSigningKeys();
  let jwk = keys.find((key) => key.kid === header.kid && key.alg === 'RS256' && (!key.use || key.use === 'sig'));
  if (!jwk) {
    keys = await fetchFirebaseSigningKeys(true);
    jwk = keys.find((key) => key.kid === header.kid && key.alg === 'RS256' && key.use === 'sig');
  }
  if (!jwk) {
    throw new AuthVerificationError('Sign-in token signing key is not recognized.');
  }

  let publicKey: CryptoKey;
  try {
    publicKey = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );
  } catch {
    throw new AuthVerificationError('Authentication signing key is invalid.', 503);
  }

  const signature = decodeBase64Url(encodedSignature);
  const signingInput = new TextEncoder().encode(`${encodedHeader}.${encodedPayload}`);
  let signatureValid = false;
  try {
    signatureValid = await crypto.subtle.verify(
      { name: 'RSASSA-PKCS1-v1_5' },
      publicKey,
      signature,
      signingInput
    );
  } catch {
    signatureValid = false;
  }
  if (!signatureValid) {
    throw new AuthVerificationError('Invalid sign-in token signature.');
  }

  const now = Math.floor(Date.now() / 1000);
  if (
    claims.aud !== FIREBASE_PROJECT_ID ||
    claims.iss !== FIREBASE_ISSUER ||
    typeof claims.sub !== 'string' ||
    !claims.sub ||
    claims.sub.length > 128 ||
    typeof claims.exp !== 'number' ||
    claims.exp <= now ||
    typeof claims.iat !== 'number' ||
    claims.iat > now + 60 ||
    typeof claims.auth_time !== 'number' ||
    claims.auth_time > now + 60
  ) {
    throw new AuthVerificationError('Invalid or expired sign-in session.');
  }

  if (claims.email_verified !== true || typeof claims.email !== 'string' || !claims.email.trim()) {
    throw new AuthVerificationError('Verified Google email is required.', 403);
  }

  return { ...claims, uid: claims.sub };
}

function getAllowedStaffEmailSet(): Set<string> {
  const raw = process.env.ALLOWED_STAFF_EMAILS?.trim();
  if (!raw) {
    throw new AuthVerificationError('Staff access allowlist is not configured.', 503);
  }

  const emails = raw
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (emails.length === 0) {
    throw new AuthVerificationError('Staff access allowlist is not configured.', 503);
  }
  return new Set(emails);
}

export async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: express.Response,
  next: express.NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Gmail Sign-In required to access this service.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing authentication token.' });
    return;
  }

  try {
    const decoded = await verifyFirebaseIdToken(token);
    const allowlist = getAllowedStaffEmailSet();
    if (!allowlist.has((decoded.email || '').trim().toLowerCase())) {
      res.status(403).json({
        error: 'သင့် Gmail အကောင့်သည် ခွင့်ပြုဝန်ထမ်းစာရင်း (ALLOWED_STAFF_EMAILS) ထဲတွင် မပါဝင်ပါ။',
      });
      return;
    }

    req.firebaseUser = decoded;
    next();
  } catch (error) {
    const statusCode =
      error instanceof AuthVerificationError ? error.statusCode : 503;
    const message =
      error instanceof AuthVerificationError
        ? error.message
        : 'Authentication verification service is temporarily unavailable.';
    res.status(statusCode).json({ error: message });
  }
}
