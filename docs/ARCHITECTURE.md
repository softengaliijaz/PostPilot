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

## Scheduling
Scheduled times are accepted as ISO timestamps, converted to UTC dates, and stored with a timezone. Execution requires an approved Phase 2+ worker and Redis.

## Integration boundary
`SocialAccount` and future `integrations/` adapters isolate platform-specific behavior from core post and scheduling models.
