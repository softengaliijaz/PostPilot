# PostPilot Copilot Instructions

- Read `docs/PRD.md`, `docs/ARCHITECTURE.md`, and `docs/SKILLS.md` before changing architecture.
- Read `docs/*.md` before changing the database, API, security, environment, deployment, testing, or roadmap.
- Always read `docs/UI.md` before making UI changes.
- Always use Tailwind CSS and centralized theme tokens.
- Maintain light, dark, and system themes.
- Never introduce arbitrary colors or a second styling framework.
- Reuse UI components and keep components responsive and accessible.
- Preserve the MVC structure and keep HTTP handling in controllers, business logic in services, and persistence in models.
- Keep React components small and component-specific; use shared design tokens instead of hardcoded colors.
- Never implement Facebook, Instagram, TikTok, or LinkedIn integrations outside the approved phase.
- Never expose OAuth tokens or platform credentials to the client.
- Keep the Phase 1 application single-user and open without authentication.
- Add or update focused tests for behavior changes and update relevant documentation.
- Run the smallest applicable test and lint/build command after each change.
