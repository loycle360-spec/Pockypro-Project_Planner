# Pocket Project (Pockypro-Project_Planner) — Proactive Satisfaction Spec

- Repo: `loycle360-spec/Pockypro-Project_Planner` · Date: 2026-12-23 · Status: DRAFT — all scores are ESTIMATEs, unvalidated with users.
- Product: Offline-first Android project-planning app by ORIGENTEK (PTY) Ltd — "Plan. Organise. Deliver." (`README.md`). No account, backend, analytics, or sync in v1.
- User: Individual planner / small team working offline on Android. Evidence: `docs/privacy.md`, `app.json` (`com.origentek.pocketproject`).
- Stack: Expo Router + TypeScript (strict) + Zustand + NativeWind; device-local SQLite (`src/db/`, `expo-sqlite`); Jest tests (`src/__tests__/`); CI validate workflow (`.github/workflows/validate.yml`).
- Data model: Local SQLite only — projects, tasks, milestones, risks, issues, stakeholders, notes, schedules + schedule_tasks/dependencies, sprints, activity_log (`src/db/migrations.ts`). Nothing leaves the device except user-initiated XML export/share.
- State: Foundation/MVP (v1.0.0, versionCode 1): onboarding, dashboard, project CRUD, MS Project XML import/Gantt/share. Binary `.mpp` parsing explicitly not enabled.

## 1. Purpose

- Target user: Project planner (often solo or small team, South Africa context per ORIGENTEK) who needs plans, schedules, and risk visibility without connectivity or subscription friction.
- Core job: "Help me turn a project idea into an organised plan I can trust offline, and see quickly what's on track or at risk."
- Promise: Pocket Project keeps your plans private and offline-first, with trustworthy health signals and schedule import that just works.

## 2. Outcome table

Satisfaction = satisfaction with current alternatives (spreadsheets, MS Project desktop, paper, generic to-do apps). Every score: ESTIMATE - validate with users.

| ID | Desired outcome | Imp. | Sat. today | Opportunity | In v1? |
|---|---|---|---|---|---|
| O1 | Minimise the time to create a structured project (objectives, dates, methodology) | 9 | 5 | 13 | Yes |
| O2 | Minimise the time to import an MS Project XML schedule and see a usable Gantt | 9 | 4 | 14 | Yes |
| O3 | Increase the likelihood of spotting an at-risk project early (health signal) | 9 | 4 | 14 | Yes |
| O4 | Minimise the time to capture/update tasks, milestones, risks, issues offline | 8 | 6 | 10 | Yes |
| O5 | Minimise the risk of losing plan data (no account/sync in v1) | 9 | 6 | 12 | Yes |
| O6 | Increase the confidence to share a plan (XML export) without corrupting the original | 7 | 5 | 9 | No — exists; validate round-trip with users |
| O7 | Minimise the time to plan in sprints/resources when needed | 6 | 5 | 7 | No — tables exist; UI depth UNKNOWN |

Opportunity = Importance + max(Importance − Satisfaction, 0). Ranking: O2/O3 (14) > O1 (13) > O5 (12) > O4 (10) > O6 (9) > O7 (7). V1 = O2, O3, O1, O5, O4.

## 3. Scope

In v1: O1 structured project creation; O2 XML import → Gantt (`.mpp` binary explicitly out — export to XML first, per README); O3 health calculation (single SQLite aggregate, `src/db/migrations.ts` indexes); O5 local-data safety (transactions, migrations, user export); O4 offline capture of tasks/milestones/risks/issues/notes/stakeholders.

Out of scope for v1: accounts, cloud sync, analytics/ads (README privacy stance — keep), binary `.mpp` parsing, collaboration/multi-user editing, payments/subscriptions. Sprint/resource depth (O7) stays behind schedule/project core until validated.

## 4. Acceptance criteria

O1 — Create project
- Given the app offline, when the user completes onboarding and creates a project with name/dates/methodology, then it appears on the dashboard and project list immediately.
- Error case: Given missing required fields, when the user saves, then inline validation (`src/lib/validation.ts`) blocks save with specific messages and preserves entered data.

O2 — XML import to Gantt
- Given a valid MS Project XML file, when the user imports from Schedules, then schedule + tasks + dependencies store locally and Gantt renders with correct dates/progress.
- Error case: Given a malformed/non-XML file, when import runs, then import fails cleanly (no partial schedule left behind), the existing schedules are untouched, and the user sees what to fix.

O3 — Health signal
- Given tasks/milestones/risks exist, when the dashboard loads, then health reflects stored data (aggregate query, not mock numbers) and tapping through explains the drivers.
- Error case: Given a brand-new project with no items, when health is shown, then an explicit "not enough data yet" state appears — never a misleading green/amber.

O5 — No data loss
- Given any create/edit, when the app is killed mid-write, then the SQLite transaction either completes or rolls back (per-project task sequences updated in same transaction).
- Error case: Given a schema migration, when the app upgrades, then migrations apply append-only (`src/db/migrations.ts`) and existing projects remain readable; failure leaves the old DB intact.

O4 — Offline capture
- Given airplane mode, when the user adds/edits tasks, milestones, risks, issues, then changes persist locally and activity is logged (`activity_log`).
- Error case: Given a destructive action (delete project/item), when triggered, then confirmation with clear consequences precedes deletion (per `TODO.md` CTA rules).

## 5. Data model

All local SQLite (`src/db/database.ts` connection, `migrations.ts` append-only versions). Entities: `projects` (name, purpose, problem, objectives, success_criteria, sponsor, manager, dates, methodology, status, priority, health, archived), `tasks` (project FK cascade, task_code, wbs_id, title, status, due/completed), `milestones`, `risks` (probability×impact), `issues`, `stakeholders`, `notes`, `task_dependencies`, `project_settings`, `schedules` + `schedule_tasks` + `schedule_dependencies`, `task_resources`, `sprints` + `sprint_tasks`, `activity_log`, `resource_profiles`, `app_settings`, `schema_migrations`. Repositories (`src/db/*-repository.ts`) own parameterised queries; screens go through Zustand stores. Read/write: single device user only — there is no server, no per-user isolation to implement. Least-data rule: collect nothing beyond what the user types/imports; no identifiers leave the device except user-shared XML files.

## 6. Non-functional requirements

- Secrets: none expected (no backend/AI keys in this repo — verified: no `.env` tracked). Keep it so; any future key goes in env + secure store, never source.
- Validation: `src/lib/validation.ts` + repository parameterisation; XML parser must reject oversized/malformed input safely.
- Auth/isolation: N/A v1 (no accounts) — protection is device-level; state this in Play Data Safety accurately (`docs/privacy.md`).
- RLS: N/A (no hosted DB). If sync is ever added, RLS + per-user policies become mandatory and this spec must be revised first.
- Performance budget: dashboard/health from single aggregate queries (no row-transfer scans — architecture rule in `docs/architecture.md`); 60fps Gantt scroll on mid-range Android.
- Mobile/accessibility: ≥48px touch targets, labels, pressed/disabled states (per `TODO.md`); light/dark adaptive; hold WCAG 2.2 AA intent.
- Errors: every failure offers recovery (retry import with fixed file, undoable edits where feasible, export backup).
- Privacy: no collection/transmission/tracking in v1 (`docs/privacy.md`) — any future analytics requires explicit opt-in + spec revision.
- AI cost cap: N/A (no AI APIs in this repo; the browser sibling `happy-pocky-plan` has AI generation — do not conflate the two).
- Observability: local `activity_log` only; crash visibility via Play Console / EAS when distributed.

## 7. Build rules for AI agents

1. One outcome at a time (O2/O3/O1/O5/O4 order). Test first in `src/__tests__/` (dates, gantt, health, items, xml, repository suites exist); confirm the failure reason.
2. Minimum to pass; parameterised SQL only; migrations append-only; preserve routes/data/workflows while doing UI work (`plan.md` constraint).
3. After each layer: changes, assumptions, unverified items. No features outside section 3 without spec update.
4. Run `npm run typecheck`, `npm run lint`, `npm test`, `npx expo-doctor` before claiming done (CI `validate.yml` mirrors this).

## 8. Verification gates

- Typecheck + lint + Jest + Expo Doctor green; Android export builds (EAS profiles in `eas.json`).
- XML import/export round-trip tested; migration upgrade tested on a copy of a real DB.
- Manual review: destructive-action confirmations, share-sheet contents, permission prompts (document picker, file system).
- Environments: Expo Go (dev) vs EAS preview/production APK/AAB; record SHA-256 + release notes for direct APKs (README rule).
- Rollback: previous AAB/APK reinstallable; DB backup = user XML/SQLite export before major migration.

## 9. Definition of Done

- [ ] Section-4 criteria pass (incl. error cases) with Jest coverage on critical paths.
- [ ] README + `docs/architecture.md`/`privacy.md`/`testing.md` current.
- [ ] Security checklist signed off (local storage, file import, sharing).
- [ ] Export/backup + rollback documented and tested once.
- [ ] Satisfaction measurement (section 10) ready; SPEC scores updated post-validation.
- [ ] `CHANGELOG.md` updated per release.

## 10. Satisfaction measurement

- Prototype test: 5+ planners (mix of solo + team leads) complete three tasks unaided: create project, import sample XML → Gantt, interpret health of a seeded at-risk project. Per outcome O1–O7 rate "How well does this serve you today?" 1–10 + verbatim.
- Weighted index over v1 outcomes (O1,O2,O3,O4,O5): Σ(Importance×Satisfaction)/ΣImportance with user scores; always show per-outcome scores.
- PMF question target: ≥40% "very disappointed" if unavailable (note: offline/private positioning may skew — record reasoning verbatim).
- Behavioural checks: import success rate, time-to-first-project, health-check opens, export usage.
- Go/no-go (pre-set): proceed to Play rollout only if index ≥7.0 AND PMF ≥40% AND zero import data-loss in testing.
- Re-score and date the history here; remove ESTIMATE flags only with real user data.

## 11. Current gaps (audit, read-only)

Verified OK: no tracked `.env`; `.gitignore` covers env; tests exist (`src/__tests__/`) and CI validates (`.github/workflows/validate.yml`); parameterised repositories; append-only migrations; privacy stance documented (`docs/privacy.md`).

Gaps found (paths):
- No user validation yet: all section-2 scores are estimates; `TODO.md`/`plan.md` UI work is planned, not yet user-tested.
- `.mpp` binary import unsupported by design (`README.md`) — users with binary files hit a dead end; error copy must route them to XML export clearly.
- No cloud backup/sync: device loss = data loss unless user exports (O5 mitigation is export discipline, not yet measured).
- No auth/isolation (by design v1) — revisit mandatory RLS/auth if sync is ever scoped.
- Direct-APK trust: README warns against untrusted channels; checksum discipline is manual today.
