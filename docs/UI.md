# UI Design System

## Design philosophy

PostPilot uses a colorful modern SaaS direction: indigo and violet establish the product identity, while blue, pink, orange, and cyan are reserved for meaningful accents and platform states.

## Brand palette

- Primary: Indigo `#4F46E5`, violet `#7C3AED`, blue `#2563EB`
- Supporting: Pink `#EC4899`, orange `#F97316`, cyan `#06B6D4`
- Neutral: Slate `#64748B`, dark navy `#0F172A`, light background `#F8FAFC`

## Platform colors

- Facebook: `#1877F2`
- Instagram: `#E1306C`
- TikTok: `#111111`
- LinkedIn: `#0A66C2`

## Theme tokens

Light theme uses `#F8FAFC` as the application background, `#FFFFFF` for cards, `#0F172A` for text, `#64748B` for muted text, and `#E2E8F0` for borders. Dark theme uses `#0B1120`, `#111827`, `#F8FAFC`, `#94A3B8`, and `#263247`.

Tokens are CSS variables from `client/src/index.css`: `--app-bg`, `--app-surface`, `--app-surface-subtle`, `--app-text`, `--app-muted`, `--app-border`, `--app-primary`, `--app-primary-hover`, and `--app-sidebar`.

## Tailwind implementation

Tailwind CSS 4 is loaded through `@tailwindcss/vite` and `@import "tailwindcss"`. Components use reusable utility classes and CSS variables rather than scattered arbitrary colors. Avoid another styling framework.

## Typography

Inter or a system sans-serif stack is used. Page headings use 24–28px, section headings 14–16px, body copy 14px, labels 12px, and metadata 10–11px.

## Spacing and shape

Use 4px-based spacing, 8px controls, 12px cards, and 16px page spacing. Primary cards use 12px radii and restrained 8–24px shadows. Avoid oversized rounded surfaces.

## Components

Reusable UI primitives live in `client/src/components/ui/`: `Button`, `Card`, `Badge`, plus shared `PageHeader` and `EmptyState`. Button variants are primary, secondary, ghost, and danger. Badge variants are neutral, success, warning, info, and danger.

## Layout

Desktop uses a 238px sidebar and a max-width main canvas. Tablet collapses the sidebar. Mobile uses a fixed navigation drawer, compact header controls, stacked grids, full-width forms, and no horizontal page overflow.

## Pages

- Dashboard: metric cards, publishing chart, platform overview, upcoming posts, and recent activity.
- Posts: status tabs, search, card grid, duplicate/edit/delete actions, and honest empty states.
- Composer: two-column desktop layout and stacked mobile layout with caption, platform selection, scheduling, and preview-ready structure.
- Calendar: month grid with week/day controls and responsive date cells.
- Accounts: platform cards with genuine Not Connected/Coming Soon states.
- Facebook account cards show configured but disconnected, connected, and reconnect actions. Connect and publish controls remain disabled when server configuration or a connected Page is unavailable.
- Media: responsive grid, upload, filters, previews, delete actions, and empty states.
- Analytics and history: metric cards, charts/placeholders, tables, status colors, and integration requirements.
- Notifications and settings: read states, preferences, timezone, and theme controls.

## Status semantics

Published uses success green, scheduled uses warning amber, processing uses informational blue, failed uses error red, draft uses neutral gray, and cancelled uses muted neutral.

## Accessibility

Use semantic HTML, visible focus rings, keyboard-operable controls, descriptive labels, adequate contrast, and text alongside status and platform colors.

## Motion

Use short 150–200ms transitions for hover and drawer interactions. Avoid continuous decorative motion and respect reduced-motion preferences.
