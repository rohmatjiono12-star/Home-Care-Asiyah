# Setup Cloudflare D1 (staging)

The D1 database created for this deployment is named `home_care`.

1. Cloudflare Dashboard → Workers & Pages → open the Pages project `home-care-asiyah`.
2. Open Settings → Functions → D1 database bindings.
3. Add a binding:
   - Variable name: `DB` (must be exactly uppercase)
   - D1 database: `home_care`
4. Save the binding and trigger a new deployment (Deployments → Retry deployment, or create a new deployment from branch `main`).
5. Pages project → Settings → Variables and Secrets → add secret `APP_API_TOKEN` with a long random value (at least 32 random bytes). Never commit this value or send it in chat.
6. Redeploy after setting the secret.
7. The protected staging endpoint is `/api/patients` (GET/POST) and requires header `Authorization: Bearer <APP_API_TOKEN>`.

## Database schema
The tables should be created by running `schema.sql` in the D1 Console. The expected tables are `patients`, `medical_records`, `lab_results`, `inventory`, `cash_transactions`, and `audit_log`.

## Important security limitation
This endpoint uses one shared staging token, not individual staff accounts. It is NOT suitable for real patient or health data and should not be used for clinical operations. Before production, replace it with per-user authentication, roles and permissions, server-side validation, rate limiting, comprehensive audit trails, encrypted backups, retention controls, and a privacy/security review. Do not put the token in browser JavaScript. A secure login/session API is a separate required implementation step.

## Current scope
Initial schema: patients, medical records, mini-lab results, inventory, cash transactions and audit log. Only patient list/search/create API is implemented in this commit. Inventory, medical records, lab, cashier, reporting, PDF/print and Android app remain to be migrated and tested.
