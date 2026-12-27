# Appwrite Function: `contact_handler`

Server-side contact submission processor for MJ Portfolio.

## Security Guarantees
- Validates `name`, `email`, `subject`, and `message` on the server (never trusts React client validation alone).
- Rejects automated bot submissions via honeypot field (`website`) and minimum elapsed time checks.
- Enforces persistent rate limiting (`3` submissions per `15` minutes per HMAC-hashed IP + email) directly against `contact_messages`.
- Writes documents into `contact_messages` with **admin-only** permissions (`Role.label("admin")` & `Role.team("admins")`).
- Sends optional email notifications via Resend API using strictly server-side environment variables.

## Deployment Steps
1. In Appwrite Console, open **Functions → Create Function**.
2. Set Function ID to **`contact_handler`** (matches `VITE_APPWRITE_FUNCTION_CONTACT_ID`), Runtime: **Node.js 20+**, Entrypoint: `src/main.js`, Build Commands: `npm install`.
3. Under **Settings → Execute Access**, grant execute permission to **`any`** (`Role.any()`) so public visitors can trigger the contact handler.
4. Create a scoped Appwrite Server API Key with ONLY `documents.read` and `documents.write` scopes.
5. Under **Function Settings → Environment Variables**, configure:
   - `APPWRITE_API_KEY`: Scoped server API key (`documents.read`, `documents.write`)
   - `DATABASE_ID`: `portfolio_db`
   - `CONTACT_COLLECTION_ID`: `contact_messages`
   - `ADMIN_LABEL`: `admin`
   - `ADMIN_TEAM_ID`: `admins`
   - `RATE_LIMIT_SALT`: Random 32+ character string
   - *(Optional Email Alerts)* `RESEND_API_KEY`: Your Resend API key
   - *(Optional Email Alerts)* `CONTACT_NOTIFY_EMAIL`: Your inbox email address
   - *(Optional Email Alerts)* `EMAIL_FROM`: Verified sender (e.g. `Portfolio <contact@yourdomain.com>`)
6. Deploy the contents of `appwrite/functions/contact-handler/` via Appwrite CLI or Git integration.

