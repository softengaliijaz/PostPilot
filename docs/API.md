# API

Base URL: `/api/v1`

All successful JSON responses use `{ success, message, data, meta? }`. Errors use `{ success: false, message, details? }`.

| Area          | Endpoints                                                                   |
| ------------- | --------------------------------------------------------------------------- |
| Dashboard     | `GET /dashboard/overview`, `GET /dashboard/activity`                        |
| Posts         | `GET/POST /posts`, `GET/PUT/DELETE /posts/:id`, `POST /posts/:id/duplicate` |
| Schedule      | `GET/POST /schedule`, `PUT/DELETE /schedule/:id`                            |
| Accounts      | `GET /accounts`, `GET /accounts/:id`, `DELETE /accounts/:id`                |
| Media         | `GET /media`, `POST /media/upload`, `DELETE /media/:id`                     |
| Analytics     | `GET /analytics/overview`, `GET /analytics/platforms`                       |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`                       |
| Settings      | `GET/PUT /settings`                                                         |
| Facebook | `GET /integrations/facebook/status`, `GET /integrations/facebook/connect`, `GET /integrations/facebook/callback`, `DELETE /integrations/facebook/accounts/:id` |
| Publishing | `POST /posts/:id/publish` |

Paginated list responses include `page`, `limit`, `total`, and `pages`.
