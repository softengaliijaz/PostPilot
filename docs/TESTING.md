# Testing

Phase 1 testing covers direct dashboard startup, post lifecycle CRUD, schedule validation, upload validation, API health, and consistent error responses.
Phase 2 tests Facebook OAuth callback validation, token encryption, account mapping, publishing payload construction, queue lifecycle, and disconnect behavior.

Run `npm test` for server tests and `npm run build` plus `npm run lint` for client validation.

## Daily service

Set TEST_MONGO_URI to a local test MongoDB instance before npm test to include the worker integration test. It uses a unique temporary database and folder, stubs provider requests and removes its own test data afterward. The suite covers history matching, simultaneous ticks, partial results, timeout reconciliation, scheduling and video access. It does not contact live social accounts.
