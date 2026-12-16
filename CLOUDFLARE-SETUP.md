# Deployment Cloudflare — Home Care Asiyah

## Status
Source code and the Cloudflare Pages/D1 workflow are in the migration branch. Deployment has **not** succeeded yet: the latest workflow stops at the D1 migration step, so Pages deployment is skipped. Do not use the old Apps Script APK for the migrated backend.

## Required GitHub Actions secrets
Open the repository on GitHub, then **Settings → Secrets and variables → Actions → New repository secret**. Add these two secrets (do not paste either value into chat or commit them):

- `CLOUDFLARE_API_TOKEN`: API token from the Cloudflare account that owns the D1 database and Pages project. Grant the minimum account permissions needed to edit Cloudflare Pages and D1; include Workers Scripts edit if the account's token template requires it for Pages Functions.
- `CLOUDFLARE_ACCOUNT_ID`: Account ID shown in the Cloudflare dashboard for that same account.

After saving both, open **Actions → Deploy Home Care Asiyah to Cloudflare Pages → Run workflow** and select branch `migration/phase-1-preserve-source`.

## Cloudflare resources and bindings
The repository configuration expects:
- Pages project: `home-care-asiyah`
- D1 database name: `home_care`
- D1 database ID in `wrangler.toml`: `accc0750-8d4d-4c25-88bb-001528a87bfc`
- Pages Functions binding: `DB`

The D1 ID must exist in the same Cloudflare account as the API token. If it does not, update `wrangler.toml` with the actual D1 database ID before running the workflow. After the first Pages deployment, verify in **Workers & Pages → home-care-asiyah → Settings → Functions → D1 database bindings** that variable `DB` points to `home_care`. The binding is also declared in `wrangler.toml`; check the deployed project's settings rather than assuming it was applied.

## First administrator
The new backend uses individual staff accounts and secure server sessions. It does **not** use the old shared `APP_API_TOKEN` described in an earlier staging note.

1. Set a temporary Cloudflare Pages secret named `BOOTSTRAP_ADMIN_SECRET` before creating the first admin.
2. Call `POST /api/auth/bootstrap` over HTTPS with header `X-Bootstrap-Secret` and JSON body containing an administrator `username` and a unique password of at least 12 characters.
3. After the first admin is created, remove `BOOTSTRAP_ADMIN_SECRET` from Cloudflare immediately.
4. Sign in through the app. Do not put bootstrap secrets or passwords in source code, GitHub files, or chat.

## Safety gate before real patient data
The deployment is a staging milestone, not proof that all clinical workflows are production-ready. Test every module with synthetic records first. Verify user roles, stock deductions, finance totals, lab results, printing, barcode scanning, audit logs, backup/restore, and Android behavior. Do not import or enter real patient data until authorization, privacy, backup, and operational checks are complete.
