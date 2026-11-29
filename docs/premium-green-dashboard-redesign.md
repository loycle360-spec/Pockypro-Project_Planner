# Pocket Project — Premium Green Dashboard Redesign

## Design direction

Use the supplied Planora, green project dashboard, and Ambernif screenshots as visual references. Adapt their shared visual language to Pocket Project; do not copy third-party branding, names, logos, or assets.

- Soft neutral-grey application canvas.
- White cards and panels with restrained borders, shadows, and rounded corners.
- Pocket Project forest-green primary actions and muted sage secondary indicators.
- Charcoal typography with accessible contrast.
- Consistent chart, progress-ring, status, spacing, and typography tokens.
- Responsive layouts: preserve native-feeling Android navigation and adapt larger layouts without forcing a desktop sidebar onto phones.
- Primary CTAs must be prominent, consistent, accessible, and functional; destructive actions remain clearly distinct.

## Dashboard information architecture

### Summary
- Total projects
- Completed projects
- Running projects
- Overdue projects
- Task completion rate
- Upcoming milestones

### Analytics
- Weekly project activity and project-status distribution
- Sprint velocity and burndown (only when sprint data exists)
- Delivery forecast with assumptions and confidence/limitations
- Resource capacity and workload balance (only from recorded availability and assignments)
- Project progress and health

### Monitoring
- Upcoming reminders and deadlines
- Recent activity
- Top/priority projects
- Risks, issues, and milestone alerts
- Offline project insights with evidence and actionable next steps

## Feature implementation rules

1. Audit existing screens, domain models, repositories, SQLite schema, and migrations before changing code.
2. Extend existing capabilities instead of creating duplicate concepts or parallel data stores.
3. Every metric and chart must be derived from persisted application data. Never use fabricated demo values in production UI.
4. Forecasts must disclose assumptions; resource utilisation must use recorded capacity and assignments.
5. Sprint functionality is optional and must not disrupt conventional project plans.
6. Project insights must work offline using transparent deterministic rules. Do not label rule-based output as AI.
7. Preserve offline-first behaviour, existing user data, Expo/React Native/TypeScript architecture, Expo Router, Zustand, SQLite, and existing route contracts.
8. Avoid mandatory accounts, backend services, subscriptions, advertising, telemetry, or cloud AI.
9. Include loading, empty, error, success, and unavailable-data states.
10. Respect light/dark themes, accessibility, Android back/navigation conventions, and minimum touch-target requirements.

## Navigation

Adapt the reference navigation to the existing app and screen size. Provide clear access to Overview, Projects, Tasks, Calendar/Timeline, Statistics/Reports, Team/Resources, Settings, and Help. Avoid duplicate navigation paths and redundant floating action buttons.

## Acceptance and QA

- All CTAs and interactive controls perform real actions.
- Existing project/task workflows and data remain intact.
- New schema changes use safe, tested migrations.
- Dashboard metrics reconcile with underlying records.
- Offline create/read/update/delete and restart persistence are tested.
- Type checking, linting, automated tests, and Expo Doctor pass.
- Android device/emulator testing is reported honestly; do not claim it passed if no usable device/emulator was available.
- Capture updated screenshots for dashboard, projects, tasks, timeline, statistics, and settings.
- Submit changes on a feature branch and open a pull request; do not merge into main without review.

## Product identity

Pocket Project — Plan. Organise. Deliver.
Developed by ORIGENTEK (PTY) Ltd.
