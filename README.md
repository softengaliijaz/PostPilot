# PostPilot

PostPilot is a single-owner local dashboard and daily video publisher for Facebook, Instagram, TikTok and LinkedIn. See [the operating guide](docs/HOW_TO_USE.md) for account setup and troubleshooting.

## Run locally

Use Node 22.23 or later and MongoDB. From PowerShell in the project directory, run the following for a fresh installation. Preserve any existing server/.env and its encryption key.

```powershell
npm ci
npm --prefix server ci
npm --prefix client ci
if (!(Test-Path server/.env)) { Copy-Item .env.example server/.env }
# Set TOKEN_ENCRYPTION_KEY in server/.env before connecting a profile.
npm run build
npm start
```

Open [Daily queue](http://127.0.0.1:5000/daily). For Windows background operation, stop the foreground instance and run ./scripts/install-service.ps1 once. This registers the current user's sign-in task and starts it. The dashboard and worker use the same process. Use npm run dev only when the installed task is stopped.

Daily publishing uses MongoDB. The separate manual Facebook scheduler still uses the optional Redis queue. Run npm test, npm run lint and npm run build before deploying.

## Security configuration

Never commit `.env` files or Facebook credentials. Use separate development and production Meta apps, configure HTTPS in production, and securely back up `TOKEN_ENCRYPTION_KEY`; changing or losing it makes stored OAuth tokens unreadable.
