# Environment

Copy `.env.example` to `server/.env`.

| Variable | Purpose | Required |
|---|---|---|
| `NODE_ENV` | Development or production behavior | Yes |
| `PORT` | API port | No, default 5000 |
| `MONGODB_URI` | MongoDB connection string | Yes |
| `CLIENT_URL` | Comma-separated CORS origins | Yes |
| `REDIS_URL` | Future BullMQ connection | Optional Phase 1 |
| `MEDIA_UPLOAD_DIR` | Local upload directory | No |
