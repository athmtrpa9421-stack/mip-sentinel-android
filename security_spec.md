# MIP SENTINEL — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Verified Identity**: Every read/write requires `request.auth != null && request.auth.token.email_verified == true`. Unverified tokens or anonymous clients are rejected.
2. **Ownership Integrity**: Every user-owned document (`cases`, `studyNotes`, `lawUserData`, `studyProgress`) enforces `ownerId == request.auth.uid` on create, `incoming().ownerId == existing().ownerId` on update, and `resource.data.ownerId == request.auth.uid` on read/list/delete.
3. **No Self-Assigned Roles**: On `/users/{userId}` creation, non-admins can only set `role == 'staff'` and cannot modify `role` on update. Admin status is only derived from `/admins/{uid}` or verified bootstrapped admin email (`aungthuheinath1431999@gmail.com` with `email_verified == true`).
4. **PII Isolation**: User email is stored only in `/users/{userId}/private/{docId}` (`allow list: if false`, `allow get, create, update: if isOwner(userId) || isAdmin()`). Parent `/users/{userId}` is also owner/admin-only.
5. **Path Hardening & Size Bounds**: Every document ID matches `^[a-zA-Z0-9_\\-]+$` (`<= 128` chars), and every string and map has strict `.size()` bounds.
6. **Temporal Integrity**: `createdAt` must equal `request.time` on create and remain immutable on update; `updatedAt` must equal `request.time` on create and update.
7. **Terminal State Locking**: Once a `CaseRecord` reaches `status == 'ပြီးစီး'`, non-admins cannot perform further updates on that case.

## 2. "Dirty Dozen" Adversarial Payloads (Must Return `PERMISSION_DENIED`)
1. **Unauthenticated Write**: Create `/cases/case-1` with `request.auth == null`.
2. **Unverified Email Spoof**: Admin email `aungthuheinath1431999@gmail.com` with `email_verified: false` attempting to read `/admins/uid`.
3. **Privilege Escalation on Profile Create**: Non-admin creating `/users/{uid}` with `role: "admin"`.
4. **Privilege Escalation on Profile Update**: Non-admin updating `/users/{uid}` `role` from `"staff"` to `"admin"`.
5. **Shadow / Ghost Field Injection**: Creating `/cases/case-1` with an extra unlisted field `isApproved: true`.
6. **Owner Spoofing**: User A creating `/studyNotes/note-1` with `ownerId: "userB"`.
7. **Owner Mutation on Update**: User A updating `/cases/case-1` to reassign `ownerId` to `"userB"`.
8. **Blanket List Scraping**: User A listing `/cases` without filtering `ownerId == userA` (fails `resource.data.ownerId == request.auth.uid`).
9. **PII Cross-User Read**: User A calling `get` on `/users/userB/private/account`.
10. **Client-Forged Timestamp**: Creating `/studyNotes/note-1` with `createdAt: Timestamp(2020-01-01)` instead of `request.time`.
11. **Terminal State Bypass**: Non-admin updating `/cases/case-1` after `existing.status == "ပြီးစီး"`.
12. **Resource Exhaustion / ID Poisoning**: Creating `/cases/${'a'.repeat(200)}` or injecting a `5000`-character `caseRef`.
