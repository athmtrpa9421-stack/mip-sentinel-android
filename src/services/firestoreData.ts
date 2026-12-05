import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase.ts';
import { detectPotentialPii } from '../utils/mipLogic.ts';
import type { CaseRecord, FunctionalRoleId, ServiceId, StudyNote } from '../types.ts';

const BOOTSTRAPPED_ADMIN_EMAIL = 'aungthuheinath1431999@gmail.com';

export interface WorkspaceUserProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  officialPostTitle?: string;
  defaultFunctionalRole: FunctionalRoleId;
  department?: string;
  role: 'staff' | 'admin';
  isAdmin: boolean;
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (val && typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string' && val) {
    return val;
  }
  return new Date().toISOString();
}

function sanitizeMapForFirestore(input: Record<number, string> | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!input || typeof input !== 'object') return out;
  const entries = Object.entries(input).slice(0, 30);
  for (const [k, v] of entries) {
    const cleanKey = String(k).slice(0, 40);
    if (cleanKey) {
      out[cleanKey] = String(v ?? '').slice(0, 300);
    }
  }
  return out;
}

function mapFirestoreCaseDoc(id: string, data: Record<string, unknown>): CaseRecord {
  const qAns: Record<number, string> = {};
  if (data.questionAnswers && typeof data.questionAnswers === 'object') {
    for (const [k, v] of Object.entries(data.questionAnswers as Record<string, unknown>)) {
      const idx = Number(k);
      if (!Number.isNaN(idx)) qAns[idx] = String(v ?? '');
    }
  }
  const dStat: Record<number, string> = {};
  if (data.docStatuses && typeof data.docStatuses === 'object') {
    for (const [k, v] of Object.entries(data.docStatuses as Record<string, unknown>)) {
      const idx = Number(k);
      if (!Number.isNaN(idx)) dStat[idx] = String(v ?? '');
    }
  }

  return {
    id,
    caseRef: String(data.caseRef || ''),
    serviceId: String(data.serviceId || 'csc') as ServiceId,
    department: String(data.department || ''),
    officeType: String(data.officeType || 'မြို့နယ်ရုံး'),
    status: String(data.status || 'လက်ခံပြီး — စစ်ဆေးရန်'),
    functionalRole: String(data.functionalRole || 'case') as FunctionalRoleId,
    officialPostTitle: String(data.officialPostTitle || ''),
    section: String(data.section || ''),
    questionAnswers: qAns,
    docStatuses: dStat,
    issueSummary: String(data.issueSummary || ''),
    missingSummary: String(data.missingSummary || ''),
    nextAction: String(data.nextAction || ''),
    notes: String(data.notes || ''),
    createdBy: String(data.ownerId || ''),
    createdByName: String(data.ownerName || ''),
    updatedAt: timestampToIso(data.updatedAt),
    createdAt: timestampToIso(data.createdAt),
  };
}

export async function syncUserProfileOnLogin(user: User): Promise<WorkspaceUserProfile> {
  const userPath = `users/${user.uid}`;
  const privatePath = `users/${user.uid}/private/account`;
  const userRef = doc(db, 'users', user.uid);
  const privateRef = doc(db, 'users', user.uid, 'private', 'account');

  const safeDisplayName = (user.displayName || user.email?.split('@')[0] || 'MIP Staff').trim().slice(0, 120);
  const safePhoto = user.photoURL ? user.photoURL.slice(0, 500) : '';
  const isBootAdmin = user.email === BOOTSTRAPPED_ADMIN_EMAIL && user.emailVerified;

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  let profileRole: 'staff' | 'admin' = isBootAdmin ? 'admin' : 'staff';
  let defaultFunctionalRole: FunctionalRoleId = 'case';
  let officialPostTitle = '';
  let department = '';

  if (!existingSnap.exists()) {
    const createPayload: Record<string, unknown> = {
      uid: user.uid,
      displayName: safeDisplayName,
      officialPostTitle: '',
      defaultFunctionalRole: 'case',
      department: '',
      role: profileRole,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (safePhoto) {
      createPayload.photoURL = safePhoto;
    }
    try {
      await setDoc(userRef, createPayload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, userPath);
    }
  } else {
    const existingData = existingSnap.data() as Record<string, unknown>;
    profileRole = existingData.role === 'admin' || isBootAdmin ? 'admin' : 'staff';
    defaultFunctionalRole = String(existingData.defaultFunctionalRole || 'case') as FunctionalRoleId;
    officialPostTitle = String(existingData.officialPostTitle || '');
    department = String(existingData.department || '');

    const updatePayload: Record<string, unknown> = {
      displayName: safeDisplayName,
      updatedAt: serverTimestamp(),
    };
    if (safePhoto) {
      updatePayload.photoURL = safePhoto;
    }
    try {
      await updateDoc(userRef, updatePayload);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, userPath);
    }
  }

  // Write isolated PII document after parent /users/{uid} exists (Master Gate satisfied)
  if (user.email) {
    let privateSnap;
    try {
      privateSnap = await getDoc(privateRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, privatePath);
    }

    const emailValue = user.email.trim().slice(0, 254);
    try {
      if (!privateSnap.exists()) {
        await setDoc(privateRef, {
          uid: user.uid,
          email: emailValue,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(privateRef, {
          email: emailValue,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, privatePath);
    }
  }

  return {
    uid: user.uid,
    displayName: safeDisplayName,
    photoURL: safePhoto || undefined,
    officialPostTitle,
    defaultFunctionalRole,
    department,
    role: profileRole,
    isAdmin: profileRole === 'admin' || isBootAdmin,
  };
}

export function subscribeUserCases(
  uid: string,
  onData: (cases: CaseRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'cases';
  const q = query(collection(db, path), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapFirestoreCaseDoc(d.id, d.data() as Record<string, unknown>));
      items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function createFirestoreCase(
  user: User,
  payload: Partial<CaseRecord>
): Promise<CaseRecord> {
  const caseRef = typeof payload.caseRef === 'string' ? payload.caseRef.trim().slice(0, 40) : '';
  if (!caseRef) {
    throw new Error('အမည်မဖော်ပြသော အမှုအညွှန်းနံပါတ် ထည့်သွင်းပါ (Case Reference required)။');
  }
  const combined = [caseRef, payload.issueSummary, payload.missingSummary, payload.nextAction, payload.notes].join(' ');
  const pii = detectPotentialPii(combined);
  if (pii.length > 0) {
    throw new Error(`PII Guard blocked save (${pii.join(', ')}). Remove personal NRC, phone, or passport numbers.`);
  }

  const caseId = `case-${crypto.randomUUID()}`;
  const path = `cases/${caseId}`;
  const ownerName = (user.displayName || user.email?.split('@')[0] || 'MIP Staff').trim().slice(0, 120);

  const docData = {
    ownerId: user.uid,
    ownerName,
    caseRef,
    serviceId: String(payload.serviceId || 'csc').slice(0, 30),
    department: String(payload.department || '').slice(0, 120),
    officeType: String(payload.officeType || 'မြို့နယ်ရုံး').slice(0, 80),
    status: String(payload.status || 'လက်ခံပြီး — စစ်ဆေးရန်').slice(0, 80),
    functionalRole: String(payload.functionalRole || 'case').slice(0, 30),
    officialPostTitle: String(payload.officialPostTitle || '').slice(0, 80),
    section: String(payload.section || '').slice(0, 80),
    questionAnswers: sanitizeMapForFirestore(payload.questionAnswers),
    docStatuses: sanitizeMapForFirestore(payload.docStatuses),
    issueSummary: String(payload.issueSummary || '').slice(0, 600),
    missingSummary: String(payload.missingSummary || '').slice(0, 600),
    nextAction: String(payload.nextAction || '').slice(0, 600),
    notes: String(payload.notes || '').slice(0, 1000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'cases', caseId), docData);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  const nowIso = new Date().toISOString();
  return {
    ...mapFirestoreCaseDoc(caseId, docData),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function updateFirestoreCase(
  user: User,
  caseId: string,
  payload: Partial<CaseRecord>
): Promise<CaseRecord> {
  const caseRef = typeof payload.caseRef === 'string' ? payload.caseRef.trim().slice(0, 40) : '';
  if (!caseRef) {
    throw new Error('အမည်မဖော်ပြသော အမှုအညွှန်းနံပါတ် ထည့်သွင်းပါ။');
  }
  const combined = [caseRef, payload.issueSummary, payload.missingSummary, payload.nextAction, payload.notes].join(' ');
  const pii = detectPotentialPii(combined);
  if (pii.length > 0) {
    throw new Error(`PII Guard blocked update (${pii.join(', ')}). Remove personal numbers first.`);
  }

  const path = `cases/${caseId}`;
  const ownerName = (user.displayName || user.email?.split('@')[0] || 'MIP Staff').trim().slice(0, 120);

  const patchData = {
    ownerName,
    caseRef,
    serviceId: String(payload.serviceId || 'csc').slice(0, 30),
    department: String(payload.department || '').slice(0, 120),
    officeType: String(payload.officeType || 'မြို့နယ်ရုံး').slice(0, 80),
    status: String(payload.status || 'လက်ခံပြီး — စစ်ဆေးရန်').slice(0, 80),
    functionalRole: String(payload.functionalRole || 'case').slice(0, 30),
    officialPostTitle: String(payload.officialPostTitle || '').slice(0, 80),
    section: String(payload.section || '').slice(0, 80),
    questionAnswers: sanitizeMapForFirestore(payload.questionAnswers),
    docStatuses: sanitizeMapForFirestore(payload.docStatuses),
    issueSummary: String(payload.issueSummary || '').slice(0, 600),
    missingSummary: String(payload.missingSummary || '').slice(0, 600),
    nextAction: String(payload.nextAction || '').slice(0, 600),
    notes: String(payload.notes || '').slice(0, 1000),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'cases', caseId), patchData);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  const nowIso = new Date().toISOString();
  return {
    ...mapFirestoreCaseDoc(caseId, { ...patchData, ownerId: user.uid }),
    updatedAt: nowIso,
  };
}

export async function deleteFirestoreCase(caseId: string): Promise<void> {
  const path = `cases/${caseId}`;
  try {
    await deleteDoc(doc(db, 'cases', caseId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeStudyNotes(
  uid: string,
  onData: (notes: StudyNote[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'studyNotes';
  const q = query(collection(db, path), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const notes: StudyNote[] = snapshot.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          title: String(data.title || ''),
          content: String(data.content || ''),
          createdAt: timestampToIso(data.createdAt),
        };
      });
      notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(notes);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function createFirestoreStudyNote(
  uid: string,
  title: string,
  content: string
): Promise<void> {
  const cleanTitle = title.trim().slice(0, 140);
  const cleanContent = content.trim().slice(0, 5000);
  if (!cleanTitle || !cleanContent) {
    throw new Error('Title and content are required.');
  }
  const noteId = `note-${crypto.randomUUID()}`;
  const path = `studyNotes/${noteId}`;
  try {
    await setDoc(doc(db, 'studyNotes', noteId), {
      ownerId: uid,
      title: cleanTitle,
      content: cleanContent,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteFirestoreStudyNote(noteId: string): Promise<void> {
  const path = `studyNotes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'studyNotes', noteId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export interface LawUserDataState {
  favorites: Set<number>;
  notes: Record<number, string>;
  existingIndices: Set<number>;
}

export function subscribeLawUserData(
  uid: string,
  onData: (state: LawUserDataState) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'lawUserData';
  const q = query(collection(db, path), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const favorites = new Set<number>();
      const notes: Record<number, string> = {};
      const existingIndices = new Set<number>();
      for (const d of snapshot.docs) {
        const data = d.data() as Record<string, unknown>;
        const idx = Number(data.lawIndex);
        if (Number.isInteger(idx) && idx >= 0 && idx <= 100) {
          existingIndices.add(idx);
          if (data.isFavorite === true) favorites.add(idx);
          if (typeof data.noteText === 'string' && data.noteText) {
            notes[idx] = data.noteText;
          }
        }
      }
      onData({ favorites, notes, existingIndices });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function upsertFirestoreLawUserData(
  uid: string,
  lawIndex: number,
  nextIsFavorite: boolean,
  nextNoteText: string,
  docExists: boolean
): Promise<void> {
  const entryId = `${uid}_${lawIndex}`;
  const path = `lawUserData/${entryId}`;
  const cleanNote = nextNoteText.slice(0, 6000);
  try {
    if (docExists) {
      await updateDoc(doc(db, 'lawUserData', entryId), {
        isFavorite: nextIsFavorite,
        noteText: cleanNote,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'lawUserData', entryId), {
        ownerId: uid,
        lawIndex,
        isFavorite: nextIsFavorite,
        noteText: cleanNote,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, docExists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export interface StudyProgressState {
  completedWeeks: Set<number>;
  existingWeeks: Set<number>;
}

export function subscribeStudyProgress(
  uid: string,
  onData: (state: StudyProgressState) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'studyProgress';
  const q = query(collection(db, path), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const completedWeeks = new Set<number>();
      const existingWeeks = new Set<number>();
      for (const d of snapshot.docs) {
        const data = d.data() as Record<string, unknown>;
        const week = Number(data.weekNumber);
        if (Number.isInteger(week) && week >= 1 && week <= 8) {
          existingWeeks.add(week);
          if (data.completed === true) completedWeeks.add(week);
        }
      }
      onData({ completedWeeks, existingWeeks });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function upsertFirestoreStudyProgress(
  uid: string,
  weekNumber: number,
  completed: boolean,
  docExists: boolean
): Promise<void> {
  const progressId = `${uid}_week_${weekNumber}`;
  const path = `studyProgress/${progressId}`;
  try {
    if (docExists) {
      await updateDoc(doc(db, 'studyProgress', progressId), {
        completed,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'studyProgress', progressId), {
        ownerId: uid,
        weekNumber,
        completed,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, docExists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export interface AllowedEmailEntry {
  email: string;
  label: string;
  addedBy: string;
  createdAt: string;
}

export async function checkUserAccessAllowed(user: User): Promise<{
  allowed: boolean;
  allowlistEnabled: boolean;
}> {
  const emailLower = (user.email || '').trim().toLowerCase();
  if (emailLower === BOOTSTRAPPED_ADMIN_EMAIL && user.emailVerified) {
    return { allowed: true, allowlistEnabled: false };
  }

  let cfgSnap;
  try {
    cfgSnap = await getDoc(doc(db, 'appConfig', 'accessControl'));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'appConfig/accessControl');
  }

  const allowlistEnabled = Boolean(cfgSnap.exists() && cfgSnap.data()?.allowlistEnabled === true);
  if (!allowlistEnabled) {
    return { allowed: true, allowlistEnabled: false };
  }

  if (!emailLower) {
    return { allowed: false, allowlistEnabled: true };
  }

  try {
    const emailSnap = await getDoc(doc(db, 'allowedEmails', emailLower));
    return { allowed: emailSnap.exists(), allowlistEnabled: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `allowedEmails/${emailLower}`);
  }
}

export function subscribeAccessControl(
  onData: (state: { allowlistEnabled: boolean; exists: boolean }) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'appConfig/accessControl';
  return onSnapshot(
    doc(db, 'appConfig', 'accessControl'),
    (snap) => {
      onData({
        allowlistEnabled: Boolean(snap.exists() && snap.data()?.allowlistEnabled === true),
        exists: snap.exists(),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function setAllowlistEnabled(
  adminUid: string,
  enabled: boolean,
  docExists: boolean
): Promise<void> {
  const path = 'appConfig/accessControl';
  try {
    if (docExists) {
      await updateDoc(doc(db, 'appConfig', 'accessControl'), {
        allowlistEnabled: enabled,
        updatedBy: adminUid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'appConfig', 'accessControl'), {
        allowlistEnabled: enabled,
        updatedBy: adminUid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, docExists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export function subscribeAllowedEmails(
  onData: (entries: AllowedEmailEntry[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'allowedEmails';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const items: AllowedEmailEntry[] = snapshot.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          email: String(data.email || d.id),
          label: String(data.label || ''),
          addedBy: String(data.addedBy || ''),
          createdAt: timestampToIso(data.createdAt),
        };
      });
      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function addAllowedEmail(
  adminUid: string,
  email: string,
  label: string
): Promise<void> {
  const cleanEmail = email.trim().toLowerCase().slice(0, 254);
  const path = `allowedEmails/${cleanEmail}`;
  try {
    await setDoc(doc(db, 'allowedEmails', cleanEmail), {
      email: cleanEmail,
      label: label.trim().slice(0, 100),
      addedBy: adminUid,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function removeAllowedEmail(emailKey: string): Promise<void> {
  const cleanKey = emailKey.trim().toLowerCase();
  const path = `allowedEmails/${cleanKey}`;
  try {
    await deleteDoc(doc(db, 'allowedEmails', cleanKey));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

