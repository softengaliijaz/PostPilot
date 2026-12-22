# API

Base URL: `/api/v1`

All successful JSON responses use `{ success, message, data, meta? }`. Errors use `{ success: false, message, details? }`.

| Area          | Endpoints                                                                                                                                                      |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard     | `GET /dashboard/overview`, `GET /dashboard/activity`                                                                                                           |
| Posts         | `GET/POST /posts`, `GET/PUT/DELETE /posts/:id`, `POST /posts/:id/duplicate`                                                                                    |
| Schedule      | `GET/POST /schedule`, `PUT/DELETE /schedule/:id`                                                                                                               |
| Accounts      | `GET /accounts`, `GET /accounts/:id`, `DELETE /accounts/:id`                                                                                                   |
| Media         | `GET /media`, `POST /media/upload`, `DELETE /media/:id`                                                                                                        |
| Analytics     | `GET /analytics/overview`, `GET /analytics/platforms`                                                                                                          |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`                                                                                                          |
| Settings      | `GET/PUT /settings`                                                                                                                                            |
| Facebook      | `GET /integrations/facebook/status`, `GET /integrations/facebook/connect`, `GET /integrations/facebook/callback`, `DELETE /integrations/facebook/accounts/:id` |
| Publishing    | `POST /posts/:id/publish`                                                                                                                                      |

Paginated list responses include `page`, `limit`, `total`, and `pages`.

## Daily videos

- GET /daily returns queue entries, per-platform results, sync state and schedule.
- GET /daily/:id/video supports MP4 range requests. GET /posts/:id supplies captions.
- POST /daily/sync accepts profile, linkedinPage and key on first connection, or an empty JSON object for a refresh while paused.
- PUT /daily expects enabled and time in HH:mm format.
- POST /daily/:id/:platform/resolve accepts action published or retry while paused.
