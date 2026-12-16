# Home Care Asiyah — Migration Plan

## Status

This repository is a migration scaffold, not yet a complete replacement for the original Google Apps Script application. The original UI and Apps Script backend have been recovered for analysis. The original UI uses 22 `google.script.run` calls.

The migration must preserve the existing workflows while replacing Apps Script calls with authenticated Cloudflare Pages Functions and D1. Do not deploy this as a production clinical system until the security gates below are complete.

## Existing application areas identified

- User login, user list, user creation, editing, deletion, and password change
- Patient registration and patient record editing
- Combined examination and medical-record updates
- Laboratory results
- Medicine inventory, stock updates, and sales
- Finance transactions and financial summaries
- Unified synchronization data
- Reports, receipts/printing, referral letters, and sick letters

## Current repository foundation

- D1 schema currently defines: `patients`, `medical_records`, `lab_results`, `inventory`, `cash_transactions`, and `audit_log`.
- `functions/api/health.js` reports service/schema readiness.
- `functions/api/patients.js` is a staging patient API.
- The current patient API uses a shared `APP_API_TOKEN`; this is not suitable as browser-side authentication for a multi-user application.

## Required migration sequence

1. **Authentication and authorization first**
   - Implement individual user accounts, secure password hashing, session cookies, logout, session expiry, and role-based authorization.
   - Never return password hashes or plaintext passwords to the browser.
   - Never embed a shared API token in HTML or client-side JavaScript.
2. **Data model and validation**
   - Map every legacy entity and field to D1.
   - Add missing tables and indexes only after validating the source workflows.
   - Validate and normalize all input on the server.
3. **API compatibility layer**
   - Replace each `google.script.run` call with a documented API route.
   - Preserve the expected response shape and user-visible behavior.
   - Add authorization checks to every read and write route.
4. **Feature migration**
   - Patients and medical records
   - Laboratory
   - Medicine inventory and sales
   - Finance
   - Reports, printing, and letters
   - User and role administration
5. **Verification**
   - Test every workflow with synthetic data.
   - Test role restrictions, invalid input, session expiry, and audit logging.
   - Verify mobile layout and printing on Android.
6. **Controlled deployment**
   - Keep staging separate from production.
   - Do not import real patient data until access controls, privacy safeguards, backups, and operational procedures have been reviewed.

## Security and privacy gates

- The legacy Apps Script implementation must be reviewed before reuse; its password handling must not be copied as-is.
- Do not commit patient records, credentials, API keys, session secrets, or other personal/medical data.
- Keep secrets in Cloudflare environment secrets, never in repository files or browser code.
- Use synthetic test records only during migration.
- Restrict repository access or keep implementation details private where appropriate; a public repository is not an appropriate place for sensitive operational configuration.

## Acceptance criteria

- All legacy workflows have an explicit route and request/response contract.
- Each route enforces authentication and role authorization server-side.
- No password or secret is exposed to client code or API responses.
- All workflows pass tests using synthetic data.
- D1 schema migrations are repeatable and backed up.
- The app works on mobile browsers before production rollout.

## Current limitation

This document records the safe implementation order. It does not claim that the original app has already been migrated. The current scaffold still needs authentication, the remaining APIs, UI integration, and end-to-end testing.
