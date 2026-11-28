# Architecture

`app` contains Expo Router screens. Shared visual primitives and chart components live in `components`; typed domain logic and models live in `src/lib` and `src/types`.

The data layer is grouped under `src/db`: `database.ts` owns the shared SQLite connection, `migrations.ts` owns append-only schema changes, and `*-repository.ts` modules own parameterised queries for each entity. Screens call Zustand stores where shared application state is needed; stores coordinate repositories. SQLite is the local source of truth.

Migrations add indexes for project-scoped list and health queries. Health is recalculated with one SQLite aggregate query, keeping counts in the database rather than transferring risk rows to JavaScript. Task identifiers use a per-project sequence updated in the same transaction as the task insert, so creating a task does not load or scan the project's existing task rows.
