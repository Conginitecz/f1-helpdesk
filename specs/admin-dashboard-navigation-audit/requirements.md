# Requirements: Admin Dashboard Navigation Documentation Audit

## Summary

The Admin operational dashboard in `f1-frontend/app/page.tsx` provides branch-level administrators with UI controls to manage service engineers, vendors, inventory, and status change requests. This specification validates that the active navigation layout matches documented screen flows in `docs/development-docs.md` without altering code.

## Goals

- Establish an exact inventory of navigation tabs, drill-down modals, and view states available to the `ADMIN` role.
- Cross-reference active navigation controls with Section 4 of `docs/development-docs.md`.
- Produce a discrepancy report highlighting documented vs. implemented navigation flows.

## Non-Goals

- Modifying frontend components, stylesheets, or layouts.
- Modifying backend endpoints or database schemas.
- Executing database migrations or test mutations.
- Implementing missing navigation items.

## Acceptance Criteria

- [ ] **R1**: Map all active navigation tabs and controls accessible to `ADMIN` users in `f1-frontend/app/page.tsx`.
- [ ] **R2**: Compare mapped navigation items against `docs/development-docs.md` (Section 4 Admin screens: Service Engineer List/Form, Vendor List/Form, Inventory List/Form, Status Requests).
- [ ] **R3**: Document all verified alignments and discrepancies in a structured report.
- [ ] **R4**: Enforce strict zero-modification constraints across application code and database.

## Coverage

| Requirement | Tasks |
|---|---|
| R1 | task-01 |
| R2 | task-01 |
| R3 | task-01 |
| R4 | task-01 |

## Assumptions

- The primary navigation logic for Admin users resides in `f1-frontend/app/page.tsx`.
- Authentication role determination is governed by `f1-frontend/lib/auth.ts`.

## Technical Constraints

- Strictly read-only: no files outside the audit deliverable may be modified.
- No database operations or live Neon connections.
- Adhere to `AGENTS.md` and `docs/agent-context/`.
