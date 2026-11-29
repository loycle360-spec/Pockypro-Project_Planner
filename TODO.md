# UI/UX Enhancement Outcomes

## Shared green-and-graphite design system
- Centralise the requested light and dark palette, spacing, radii, typography, borders, and state colors in the existing design-token architecture.
- Preserve the existing offline-first React Native/Expo visual language while improving contrast and consistency.

## CTA system and accessibility
- Provide reusable primary, secondary, tertiary, destructive, icon, loading, and disabled button treatments.
- Ensure important actions use button-style controls, minimum 48px touch targets, pressed feedback, accessibility labels, and meaningful disabled states.
- Keep destructive project/item operations confirmed and clearly described.

## Dashboard command centre
- Show actual SQLite-backed active/completed project, open/overdue task, upcoming milestone, and critical-risk information.
- Provide working quick actions for project creation, contextual task/risk/milestone creation, and schedule import.
- Retain existing health and attention views without duplicate submissions or mock data.

## Screen consistency and guidance
- Improve Home, Projects, Tasks, Schedules, Project Overview/Edit, More, and About surfaces with consistent headings, cards, empty states, loading/error copy, navigation, and CTAs.
- Preserve all existing routes, project data, migrations, schedule XML workflows, and offline operation.

## QA and review delivery
- Run typecheck, lint, Jest, Expo Doctor, and Android export after implementation.
- Keep the work on `feat/uiux-cta-dashboard`; do not force-push or overwrite `main`.
