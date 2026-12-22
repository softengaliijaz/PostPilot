# Environment

Copy `.env.example` to `server/.env`.

| Variable                  | Purpose                              | Required                   |
| ------------------------- | ------------------------------------ | -------------------------- |
| `NODE_ENV`                | Development or production behavior   | Yes                        |
| `PORT`                    | API port                             | No, default 5000           |
| `MONGODB_URI`             | MongoDB connection string            | Yes                        |
| `CLIENT_URL`              | Comma-separated CORS origins         | Yes                        |
| `CONTENT_ROOT`            | TechSolNexa library folder           | Defaults to E:\TechSolNexa |
| `DEFAULT_TIMEZONE`        | Daily publishing timezone            | Defaults to Asia/Karachi   |
| `REDIS_URL`               | Future BullMQ connection             | Optional Phase 1           |
| `MEDIA_UPLOAD_DIR`        | Local upload directory               | No                         |
| `FACEBOOK_APP_ID`         | Meta app ID                          | Phase 2                    |
| `FACEBOOK_APP_SECRET`     | Meta app secret                      | Phase 2                    |
| `FACEBOOK_REDIRECT_URI`   | Facebook OAuth callback URL          | Phase 2                    |
| `FACEBOOK_GRAPH_VERSION`  | Graph API version                    | No                         |
| `FACEBOOK_SCOPES`         | Comma-separated Facebook permissions | No                         |
| `TOKEN_ENCRYPTION_KEY`    | Server-only AES-256-GCM key          | Required for profile setup |
| `ENABLE_PUBLISHING_QUEUE` | Enables BullMQ publishing worker     | No                         |

## Secret handling

- Copy `.env.example` to `server/.env` for local development.
- Never commit `server/.env` or place real credential values in `.env.example`.
- Generate a separate 32-byte `TOKEN_ENCRYPTION_KEY` for each environment and store it in the deployment secret manager.
- Keep development and production Facebook app IDs, app secrets, redirect URIs, Redis credentials, and database credentials separate.
- HTTPS is required before production OAuth callbacks and secure cookies are used.
