# Pocket Project UI/UX Enhancement Plan

## Direction

**Professional Green & Graphite**: a calm, enterprise project-control surface with grey work areas, white bordered cards, and a recognisable Origentek green for action and status. The design keeps the existing Microsoft Project-inspired table/Gantt language while making priorities and next actions clearer.

Core principles: action-first hierarchy, data-backed guidance, touch-safe controls, and offline transparency. The layout uses stacked work sections rather than decorative dashboards; signature elements are green action rails, bordered metric cards, and compact status badges. Interactions use clear pressed/disabled states without adding unnecessary animation. Typography remains the existing system sans with bold section hierarchy. Brand essence: private, dependable project control for teams working wherever the work happens.

## Implementation approach

1. Extend the shared design tokens and `Button` primitive with primary, secondary, tertiary, destructive, icon, loading, disabled, and accessible state behavior. Convert important raw Pressables to the shared primitive.
2. Upgrade the dashboard with SQLite-backed KPIs for active/completed projects, open/overdue tasks, upcoming milestones, and critical risks; add contextual quick actions for project, task, risk, milestone, and schedule import without changing routes.
3. Improve project and task discovery with consistent search/filter controls, informative empty states, visible CTAs, and 48px touch targets while preserving existing repository calls and navigation.
4. Polish the schedules workspace and project detail sections with consistent panels, action hierarchy, error/loading states, and offline copy. Preserve XML-only interoperability boundaries and all existing SQLite data.
5. Validate with the repository's TypeScript, lint, Jest, Expo Doctor, and Android export checks; deliver the work on the dedicated branch for review.

## Project structure

- `components/ui.tsx`: shared theme, cards, fields, buttons, segmented controls, and status badges.
- `src/lib/design.ts`: light/dark palette and layout/typography tokens.
- `app/(tabs)/index.tsx`: data-backed command-center dashboard.
- `app/(tabs)/projects.tsx`, `app/(tabs)/tasks.tsx`, `app/(tabs)/calendar.tsx`: discovery, task control, and offline schedule workflows.
- `app/projects/[id].tsx`: project-level actions and planning sections.
- `src/db/*-repository.ts`: offline SQLite data access; no cloud dependency is introduced.
