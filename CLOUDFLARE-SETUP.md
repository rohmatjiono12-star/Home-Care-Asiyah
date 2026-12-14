# Setup Cloudflare D1 (staging)

1. Cloudflare Dashboard → Workers & Pages → D1 SQL Database → Create database.
2. Database name: `home-care-asiyah-db`.
3. Open the database → Console → paste and run `schema.sql`.
4. Pages project → Settings → Functions → D1 database bindings.
5. Add binding name `DB`, select `home-care-asiyah-db`.
6. Pages project → Settings → Variables and Secrets → add secret `APP_API_TOKEN` with a long random value (at least 32 random bytes). Never commit this value or send it in chat.
7. Redeploy the Pages project.
8. The protected staging endpoint is `/api/patients` (GET/POST) and requires header `Authorization: Bearer <APP_API_TOKEN>`.

## Important security limitation
This endpoint uses one shared staging token, not individual staff accounts. It is NOT suitable for real patient or health data and should not be used for clinical operations. Before production, replace it with per-user authentication, roles and permissions, server-side validation, rate limiting, comprehensive audit trails, encrypted backups, retention controls, and a privacy/security review. Do not put the token in browser JavaScript. A secure login/session API is a separate required implementation step.

## Current scope
Initial schema: patients, medical records, mini-lab results, inventory, cash transactions and audit log. Only patient list/search/create API is implemented in this commit. Inventory, medical records, lab, cashier, reporting, PDF/print and Android app remain to be migrated and tested.
