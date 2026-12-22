# Architecture

## Runtime

React/Vite communicates with Express through `/api/v1`. MongoDB stores the personal workspace resources. Redis and BullMQ are prepared for future scheduling but are not required in Phase 1.

```mermaid
flowchart LR
  UI[React client] -->|HTTP| API[Express API]
  API --> Mongo[(MongoDB)]
  API -. future .-> Redis[(Redis)]
  Redis -. future .-> Queue[BullMQ publisher]
  Queue -. future .-> Adapters[Platform adapters]
```

## Backend

Routes delegate to controllers; controllers invoke services; services manage models and domain rules. Central middleware handles validation, not-found responses, and errors.

## Daily service

The Express process serves the compiled dashboard and runs daily.job.js on a non-overlapping timer. MongoDB stores the library, account binding, daily reservations, expiring leases and outcomes. History reconciliation precedes selection. Files stream directly from the configured folder to Upload-Post. See HOW_TO_USE.md.

## Manual scheduling

Scheduled times are accepted as ISO timestamps, converted to UTC dates, and stored with a timezone. Execution requires an approved Phase 2+ worker and Redis.

## Integration boundary

`SocialAccount` and future `integrations/` adapters isolate platform-specific behavior from core post and scheduling models.

## Facebook Phase 2

The browser redirects to the Facebook Login Dialog through the server. The callback validates OAuth state, exchanges the code on the server, discovers managed Pages, encrypts Page tokens, and stores SocialAccount records. Publishing is dispatched through the Facebook adapter or the BullMQ worker. Only publishing outcomes and public IDs are persisted in PublishingLog.
