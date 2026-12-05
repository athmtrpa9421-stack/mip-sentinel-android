# Implementation Plan - MFA Security PIN Code Prompt for MIP Staff Desk

## Proposed Changes

### 1. Database & Schema Updates (`server/db.ts`)
- Add `mfa_pin` (hashed 6-digit PIN) and `mfa_enabled` columns to the staff users table.
- Provide a default or setup flow for staff MFA security PINs.

### 2. Backend Authentication & API Endpoints (`server/db.ts` & `server.ts`)
- Add an endpoint `/api/auth/setup-mfa` for staff to configure or update their security PIN.
- Update `/api/auth/login` to require a secondary MFA verification step when `mfa_enabled` is active, or prompt staff to enter/set their 6-digit security PIN during registration.

### 3. Frontend Authentication Modal (`src/components/AuthModal.tsx`)
- Add a secure 6-digit PIN input field during staff registration and login challenge steps.
- Add an MFA security settings section in the user profile management tab for staff to update their security PIN.

## Verification Plan
- Compile and lint applet (`compile_applet`, `lint_applet`).
- Run unit test suite (`npx --yes tsx --test src/utils/mipLogic.test.ts`).
