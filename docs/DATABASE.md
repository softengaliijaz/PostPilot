# Database

## Collections

- `socialaccounts`: future OAuth account records. No real account record exists in Phase 1.
- Facebook pages are stored as SocialAccount records with encrypted Page access tokens, platform account IDs, connection status, permissions, and metadata.
- `posts`: captions, media references, platforms, accounts, and lifecycle status.
- `scheduledposts`: scheduling metadata and future job state.
- `publishinglogs`: per-platform publishing attempts.
- `media`: uploaded file metadata.
- `notifications`: in-app user alerts.

## Ownership

Phase 1 collections belong to a single personal workspace and do not contain `userId` fields. Authentication and multi-user ownership can be added later behind an identity module.

## Key indexes

Posts are indexed by status/time; schedules by time; notifications by read/time. ScheduledPost has unique `postId`, and PublishingLog has a post/platform duplicate guard.

## Daily service

The automations singleton stores scan times, schedule, account bindings and a hidden encrypted provider key. Sparse unique indexes on posts.sourceKey, publishinglogs.deliveryKey and publishinglogs.dailySlot enforce one library row per episode, one record per episode and platform, and one reservation per platform and local day. Ordinary manual posts omit these fields.
