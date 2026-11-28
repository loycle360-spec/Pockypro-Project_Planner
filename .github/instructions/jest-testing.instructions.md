---
description: "Use when writing or reviewing Jest tests for Pocket Project dates, Gantt calculations, project health, project items, repositories, migrations, stores, validation, or accessibility behavior."
name: "Pocket Project Jest Testing"
applyTo: "**/__tests__/**/*.test.ts,**/*.test.ts"
---

# Pocket Project Jest Testing

- Keep tests focused on observable behavior and domain invariants, not implementation details.
- Place test suites under `src/__tests__/` and use the existing `*.test.ts` naming convention.
- Cover success paths, boundary values, empty state, malformed input, and project-scoping behavior.
- For repositories and migrations, verify SQLite behavior through the relevant database setup rather than mocking SQL indiscriminately.
- Use deterministic dates and explicitly set time zones or date components when date behavior is involved.
- Test project health and Gantt calculations across inclusive dates, missing values, and invalid ranges.
- Verify task and project identifiers remain stable and scoped as designed.
- Use `npm test -- --runInBand` or `npm test` for the Jest suite; do not add snapshots unless the behavior warrants them.
- Update tests alongside migrations or repository query changes, and keep private project data out of fixtures and logs.
- Run `npm run typecheck` after test or TypeScript changes.
