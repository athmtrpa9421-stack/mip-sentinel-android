import fs from 'node:fs';
import path from 'node:path';
import type express from 'express';
import { getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';

export interface AuthenticatedRequest extends express.Request {
  firebaseUser?: DecodedIdToken;
}

const BOOTSTRAPPED_ADMIN_EMAIL = 'aungthuheinath1431999@gmail.com';

let cachedAdminApp: App | null = null;

function getFirebaseProjectId(): string | null {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { projectId?: string };
    const id = typeof raw.projectId === 'string' ? raw.projectId.trim() : '';
    if (!id || id === 'remixed-project-id') return null;
    return id;
  } catch {
    return null;
  }
}

function getFirebaseAdminApp(): App | null {
  if (cachedAdminApp) return cachedAdminApp;
  const projectId = getFirebaseProjectId();
  if (!projectId) return null;
  cachedAdminApp = getApps().length ? getApp() : initializeApp({ projectId });
  return cachedAdminApp;
}

function getAllowedStaffEmailSet(): Set<string> | null {
  const raw = process.env.ALLOWED_STAFF_EMAILS?.trim();
  if (!raw) return null;
  const list = raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (list.length === 0) return null;
  const set = new Set(list);
  set.add(BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase());
  return set;
}

export async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: express.Response,
  next: express.NextFunction
): Promise<void> {
  const adminApp = getFirebaseAdminApp();
  if (!adminApp) {
    res.status(503).json({ error: 'Firebase project configuration is not initialized.' });
    return;
  }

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
    const decoded = await getAuth(adminApp).verifyIdToken(token);
    if (!decoded.email_verified) {
      res.status(403).json({ error: 'Verified Google email is required.' });
      return;
    }

    const allowlist = getAllowedStaffEmailSet();
    if (allowlist) {
      const userEmail = (decoded.email || '').trim().toLowerCase();
      if (!userEmail || !allowlist.has(userEmail)) {
        res.status(403).json({
          error: 'သင့် Gmail အကောင့်သည် ခွင့်ပြုဝန်ထမ်းစာရင်း (ALLOWED_STAFF_EMAILS) ထဲတွင် မပါဝင်ပါ။',
        });
        return;
      }
    }

    req.firebaseUser = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired sign-in session. Please sign in again.' });
  }
}
