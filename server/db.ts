import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import type { CaseRecord, StaffUser, StudyNote, AuditLogEntry, PermissionRole, FunctionalRoleId, ServiceId } from '../src/types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'mip_desk.db');
export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    official_post_title TEXT NOT NULL DEFAULT '',
    permission_role TEXT NOT NULL,
    default_functional_role TEXT NOT NULL DEFAULT 'case',
    department TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS cases (
    id TEXT PRIMARY KEY,
    case_ref TEXT NOT NULL,
    service_id TEXT NOT NULL,
    department TEXT NOT NULL,
    office_type TEXT NOT NULL,
    status TEXT NOT NULL,
    functional_role TEXT NOT NULL,
    official_post_title TEXT NOT NULL DEFAULT '',
    section TEXT NOT NULL DEFAULT '',
    questions_json TEXT NOT NULL DEFAULT '{}',
    docs_json TEXT NOT NULL DEFAULT '{}',
    issue_summary TEXT NOT NULL DEFAULT '',
    missing_summary TEXT NOT NULL DEFAULT '',
    next_action TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    created_by TEXT NOT NULL,
    created_by_name TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS study_notes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS law_user_data (
    user_id TEXT NOT NULL,
    law_index INTEGER NOT NULL,
    is_favorite INTEGER NOT NULL DEFAULT 0,
    note_text TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL,
    PRIMARY KEY (user_id, law_index)
  );

  CREATE TABLE IF NOT EXISTS study_progress (
    user_id TEXT NOT NULL,
    week_number INTEGER NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, week_number)
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    username TEXT NOT NULL,
    action TEXT NOT NULL,
    target_ref TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

export function mapUserRow(row: Record<string, unknown>): StaffUser {
  return {
    id: String(row.id),
    username: String(row.username),
    displayName: String(row.display_name),
    officialPostTitle: String(row.official_post_title || ''),
    permissionRole: String(row.permission_role) as PermissionRole,
    defaultFunctionalRole: String(row.default_functional_role || 'case') as FunctionalRoleId,
    department: String(row.department || ''),
    mfaEnabled: Boolean(row.mfa_enabled),
    mfaConfigured: Boolean(row.mfa_pin && String(row.mfa_pin).length > 0),
    createdAt: String(row.created_at),
  };
}

export function mapCaseRow(row: Record<string, unknown>): CaseRecord {
  let qAns: Record<number, string> = {};
  let dStat: Record<number, string> = {};
  try { qAns = JSON.parse(String(row.questions_json || '{}')); } catch { qAns = {}; }
  try { dStat = JSON.parse(String(row.docs_json || '{}')); } catch { dStat = {}; }
  return {
    id: String(row.id),
    caseRef: String(row.case_ref),
    serviceId: String(row.service_id) as ServiceId,
    department: String(row.department),
    officeType: String(row.office_type),
    status: String(row.status),
    functionalRole: String(row.functional_role) as FunctionalRoleId,
    officialPostTitle: String(row.official_post_title || ''),
    section: String(row.section || ''),
    questionAnswers: qAns,
    docStatuses: dStat,
    issueSummary: String(row.issue_summary || ''),
    missingSummary: String(row.missing_summary || ''),
    nextAction: String(row.next_action || ''),
    notes: String(row.notes || ''),
    createdBy: String(row.created_by),
    createdByName: String(row.created_by_name),
    updatedAt: String(row.updated_at),
    createdAt: String(row.created_at),
  };
}

export function mapNoteRow(row: Record<string, unknown>): StudyNote {
  return {
    id: String(row.id),
    title: String(row.title),
    content: String(row.content),
    createdAt: String(row.created_at),
  };
}

export function mapAuditRow(row: Record<string, unknown>): AuditLogEntry {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    username: String(row.username),
    action: String(row.action),
    targetRef: String(row.target_ref),
    createdAt: String(row.created_at),
  };
}

export function recordAuditLog(userId: string, username: string, action: string, targetRef: string): void {
  db.prepare(`
    INSERT INTO audit_logs (id, user_id, username, action, target_ref, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(crypto.randomUUID(), userId, username, action, targetRef, new Date().toISOString());
}
