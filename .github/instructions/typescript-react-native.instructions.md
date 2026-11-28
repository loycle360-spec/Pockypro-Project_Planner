---
description: "Use when writing or reviewing TypeScript and React Native code in Pocket Project, including Expo Router screens, Zustand stores, repositories, components, styling, validation, and tests."
name: "Pocket Project TypeScript and React Native"
applyTo: "**/*.ts,**/*.tsx"
---

# Pocket Project TypeScript and React Native

- Keep TypeScript strict and resolve all `noUncheckedIndexedAccess` cases explicitly.
- Use existing `@/*` path aliases rather than introducing fragile relative import chains.
- Preserve the local architecture: Expo Router screens, shared components, Zustand stores, typed domain modules, and SQLite repositories.
- Screens should not call repositories directly when shared application state is managed by a Zustand store.
- Keep UI components focused; extract reusable presentation or domain logic instead of duplicating it.
- Use parameterized SQLite queries. Never interpolate user or project data into SQL strings.
- Treat migrations as append-only schema changes and update tests for schema-sensitive behavior.
- Use existing design primitives, NativeWind classes, Lucide icons, and accessibility patterns before introducing new dependencies.
- Add accessible labels, roles, hints, and screen-reader-friendly text to interactive controls when native defaults are insufficient.
- Prefer platform-neutral React Native APIs and guard platform-specific behavior when necessary.
- Validate untrusted input at application boundaries and keep private project data out of logs.
- Add focused Jest coverage for changed repositories, stores, date logic, validation, or UI behavior where practical.
- Use `npm run typecheck` and `npm run lint`; run `npm test -- --runInBand` for test changes.
