# Development Handbook

- Read the project documentation before architectural edits.
- Use ES modules, async/await, meaningful names, and small reusable modules.
- Keep controllers HTTP-focused, services domain-focused, and database logic in models/services.
- Keep React components focused and use shared CSS tokens.
- Validate external input on the server.
- Never expose secrets or credentials to the frontend.
- Keep identity boundaries modular for optional future multi-user support.
- Avoid unnecessary dependencies and generated or fake functionality.
- Add focused tests and update docs with behavior changes.
