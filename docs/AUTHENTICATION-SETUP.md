# Home Care Asiyah — Authentication Setup

## API routes

All routes are served by Cloudflare Pages Functions:

- `POST /api/auth/bootstrap` — one-time creation of the first administrator.
- `POST /api/auth/login` — verifies username/password and sets an HttpOnly session cookie.
- `GET /api/auth/me` — returns the currently authenticated user.
- `POST /api/auth/logout` — revokes the current session and clears the cookie.

Sessions expire after 8 hours. Session tokens are random values held in an HttpOnly, Secure, SameSite=Lax cookie; only a SHA-256 digest is stored in D1. Passwords use PBKDF2-HMAC-SHA-256 with a unique random salt. Five failed password attempts trigger a 15-minute account lock.

## Deployment prerequisites

1. Deploy the branch preview or merge the branch through the repository's normal review process.
2. Confirm the Cloudflare Pages project has the D1 binding named `DB` pointing to the intended staging database.
3. Apply `schema.sql` to that D1 database if it has not already been applied.
4. Apply `migrations/0002_authentication.sql` to the same database.
5. Do not use real patient data during this staging setup.

## Create the first administrator

1. In Cloudflare Pages project settings, add a temporary secret named `BOOTSTRAP_ADMIN_SECRET` for the preview environment. Use a long random value and do not put it in the repository, URL, or browser JavaScript.
2. Send a single HTTPS POST request to `/api/auth/bootstrap` with header `X-Bootstrap-Secret: <temporary secret>` and JSON body `{"username":"your-admin-user","password":"a-unique-password-of-at-least-12-characters"}`.
3. After the endpoint returns HTTP 201, immediately remove `BOOTSTRAP_ADMIN_SECRET` from the Cloudflare environment and redeploy the preview.
4. Sign in using `POST /api/auth/login`. Keep the returned session cookie in the browser; do not copy it into public code or messages.

The bootstrap endpoint refuses to create an account if any user already exists. It does not provide password recovery or additional-user administration; those features must be implemented with audited, admin-authorized routes before production use.

## Example requests

Login JSON body:

```json
{"username":"your-admin-user","password":"your-password"}
```

Check session with `GET /api/auth/me`. Logout with an empty `POST /api/auth/logout`.

## Important remaining work

- This is an authentication foundation only. Existing patient APIs still use the old shared `APP_API_TOKEN` gate and have not yet been migrated to session-based authorization.
- Do not put `APP_API_TOKEN` in browser JavaScript.
- Add role checks to every patient, medical record, laboratory, inventory, finance, report, and user-management endpoint before enabling the application for staff.
- Add CSRF protection/origin validation for state-changing endpoints and security monitoring before production.
- Do not migrate real patient records until privacy, access control, backup, and audit requirements have been reviewed.
