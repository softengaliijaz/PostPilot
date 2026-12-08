# PostPilot

POSTPILOT is a MERN social media management platform for a single local owner. It opens directly to the dashboard and provides post management, scheduling records, media management, analytics foundations, notifications, settings, and responsive UI. External publishing integrations are not implemented.

## Development phase

**Current phase:** Phase 1 - Foundation

Phase 2 (Facebook), Phase 3 (Instagram), Phase 4 (TikTok), and Phase 5 (LinkedIn) require explicit approval before implementation.
Last: Final Re-Run for Complete CodeBase & Website.

## Stack

- React, Vite, React Router, TanStack Query, Tailwind CSS, Recharts
- Node.js, Express, MongoDB, Mongoose
- Open, single-user personal workspace
- BullMQ/Redis architecture prepared but disabled until a worker is needed

## Quick start

```bash
npm install
cp .env.example server/.env
npm run dev
```

For local infrastructure, MongoDB and Redis can be started with:

```bash
docker compose up -d mongo redis
```

The client runs on `http://localhost:5173` and the API on `http://localhost:5000`.

## Commands

- `npm run dev` - run client and server
- `npm run client` - run Vite
- `npm run server` - run Express with Nodemon
- `npm run build` - build the client
- `npm test` - run server tests

See `docs/` for architecture, database, API, security, environment, deployment, testing, and roadmap details.

## Security configuration

Never commit `.env` files or Facebook credentials. Use separate development and production Meta apps, configure HTTPS in production, and securely back up `TOKEN_ENCRYPTION_KEY`; changing or losing it makes stored OAuth tokens unreadable.
