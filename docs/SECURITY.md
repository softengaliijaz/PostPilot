# Security

- Phase 1 is a local, single-owner application with no account authentication.
- Helmet, CORS allowlisting, rate limiting, Zod validation, secure upload validation, and centralized error handling are enabled.
- Deploy with network access controls appropriate to a personal or private workspace.
- Local uploads accept only approved image/video MIME types and have a 25 MB limit.
- OAuth tokens are never added to response payloads or stored in plaintext in later integrations.
- All secrets, credentials, API keys, tokens, and other confidential configuration values must be stored securely in environment variables (.env) and never hardcoded or committed to version control.
- Facebook OAuth uses signed, short-lived state validation and a same-Site HTTP-only state cookie.
- Facebook callback codes are exchanged only on the server. Page tokens are encrypted with AES-256-GCM before database storage.
- Facebook tokens and secrets are never returned by status or account APIs and must never be added to frontend state.
- `.env` files are ignored by Git and must never be committed or pushed.
- Never place the Facebook App Secret or `TOKEN_ENCRYPTION_KEY` in frontend code, API responses, logs, or screenshots.
- Production deployments must use HTTPS and `secure` cookies; the Facebook OAuth state cookie is automatically secure when `NODE_ENV=production`.
- Back up `TOKEN_ENCRYPTION_KEY` securely outside the application database. Changing or losing it prevents encrypted Page tokens from being decrypted.
- Use separate Meta development and production apps and separate environment files and credentials.
