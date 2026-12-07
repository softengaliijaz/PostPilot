# Security

- Phase 1 is a local, single-owner application with no account authentication.
- Helmet, CORS allowlisting, rate limiting, Zod validation, secure upload validation, and centralized error handling are enabled.
- Deploy with network access controls appropriate to a personal or private workspace.
- Local uploads accept only approved image/video MIME types and have a 25 MB limit.
- OAuth tokens are never added to response payloads or stored in plaintext in later integrations.
- All secrets, credentials, API keys, tokens, and other confidential configuration values must be stored securely in environment variables (.env) and never hardcoded or committed to version control.
