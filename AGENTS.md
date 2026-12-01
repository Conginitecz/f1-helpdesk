# F1 Help Desk — AI Agent Operating Contract

## 1. Project Identity & Architecture
**F1 Help Desk** is an administrative help desk management web platform (Super Admin and Admin operational dashboard). Financial modules and mobile customer/field apps are strictly out of scope for this repository slice.

### Verified Technology Stack
- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS v4, shadcn/ui.
- **Backend**: NestJS 12, TypeScript, TypeORM, `@nestjs/swagger` (URI-versioned product endpoints under `/v1/*`, unversioned root `GET /` health probe).
- **Database**: PostgreSQL hosted on Neon (integer identity `SERIAL` primary keys, not UUIDs).
- **Testing**: Vitest for backend; Node test runner via `tsx` for frontend.

### Architecture & Context Documentation
- **Planned Modular Context**: `docs/agent-context/` *(Planned — to be created in Phase 2)*.
- **Authoritative Existing Documentation** (read before modifying related code):
  - [development-docs.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/development-docs.md): Core V0 entity schemas, role permissions, `/v1/*` endpoint contracts, and screen flows.
  - [F1_BACKEND_CODEX_PLAN.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/F1_BACKEND_CODEX_PLAN.md): Authorization contracts, ownership rules, milestone boundaries, and append-only decision log.
  - [M2_PARTNER_LIFECYCLE.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/M2_PARTNER_LIFECYCLE.md): Vendor and engineer lifecycle states, stop conditions, and boundary analysis.
  - [backend/README.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/README.md): API documentation, Swagger UI (`/api/docs`), and environment configuration.

---

## 2. Mandatory Business-Rule Awareness
Agents must understand and preserve these established business rules:
1. **Super Admin & Admin Role Boundaries**: Super Admin manages system configurations, locations, master data, and executes direct partner activation/deactivation. Admin operations are restricted to their operational scope.
2. **Admin Location Isolation**: Operational Admins belong to a specific `location_id`. They cannot view or modify data outside their assigned location.
3. **Vendor Ownership & Onboarding**: Vendors are created by Admins (`createdByAdminId`). New vendors require Super Admin approval.
4. **Vendor Status Separation**: Vendor onboarding status (approval state) is distinct from operational active status (`isActive`).
5. **Service Engineer Types**: Service engineers are either added directly by an Admin (`reference_type = admin`, `reference_id = admin.id`) or associated with an Admin-owned Vendor (`reference_type = vendor`, `reference_id = partner.id`).
6. **Engineer Ownership & Traceability**: Engineer creation under a Vendor requires that the Vendor is owned by the authenticated Admin.
7. **Activation & Deactivation Workflows**: Admins cannot deactivate/activate engineers or vendors directly; they submit requests to `status_change_requests`.
8. **Status Request Decisions**: Super Admins resolve requests (approve/reject). Admins have read-only visibility into their own submitted requests (Milestone 17).
9. **Inventory Restrictions**: Admins add inventory tagged strictly to their own location; Super Admins manage inventory globally across all locations.
10. **Server-Side Authorization Enforcement**: All permissions and ownership checks must be enforced in NestJS controllers/services via `JwtAuthGuard`, `RolesGuard`, and ownership predicates—never rely on frontend UI gating alone.

*Discrepancy Rule*: If documentation and implementation conflict, stop and report the contradiction to the user. Do not silently resolve it.

---

## 3. Scope, Approval & Anti-Drift Rules
- **Task Boundaries**: Execute only the single task explicitly requested. Do not perform incidental or unrelated refactoring.
- **Pre-Implementation Brief**: Before modifying code, summarize:
  1. Concrete objective.
  2. Proposed technical approach.
  3. Files to be modified.
  4. Files to avoid.
- **Pause for Clarification**: If requirements are ambiguous, ask **one focused question at a time** with your current hypothesis attached. Wait for user confirmation before proceeding.
- **Preserve Contracts**: Do not invent new database columns, DTO fields, or API endpoints unless authorized by an approved specification.
- **Reuse Existing Patterns**: Rely on existing services, utilities, and components before introducing new abstractions.

---

## 4. Database Safety Rules
- **Zero Destructive Actions**: Never run `prisma migrate reset`, `typeorm schema:drop`, or any command that drops tables, columns, or data.
- **No Unapproved Migrations**: Do not run migrations (`npm run migration:run`) against the shared Neon database without explicit written approval.
- **Schema Modifications**: Any schema or entity change requires a formal migration plan, impact review, rollback strategy, and explicit authorization.
- **Credential Protection**: Never print, log, or commit `.env` values, Neon connection strings, or JWT secrets.

---

## 5. Git & Working-Tree Integrity
The repository currently contains active, uncommitted work across backend and frontend files.
- **Preserve Existing Modifications**: Never run `git reset`, `git clean`, `git checkout --`, or `git stash` without explicit user permission.
- **Preflight Check**: Always run `git status --short` before starting work to confirm existing dirty state.
- **No Automatic Commits**: Do not automatically create commits, switch branches, push, or rebase unless requested.
- **Post-Task Reporting**: Always report the exact files created or modified upon completing an operation.

---

## 6. Standard Development & Verification Commands

### Backend (`cd backend`)
- **Development Server**: `npm run start:dev`
- **Unit & Integration Tests**: `npm test` *(runs `vitest run`)*
- **Watch Tests**: `npm run test:watch`
- **E2E Tests**: `npm run test:e2e`
- **Typecheck & Build**: `npm run build` *(runs `nest build`)*
- **Linter**: `npm run lint` *(runs `oxlint src/ test/`)*

### Frontend (`cd f1-frontend`)
- **Development Server**: `npm run dev` *(runs `next dev`)*
- **Service & Contract Tests**: `npm test` *(runs `tsx --test 'test/**/*.test.ts'`)*
- **Typecheck & Production Build**: `npm run build` *(runs `next build`)*
- **Linter**: `npx oxlint`

---

## 7. Absolute Prohibitions (Never-Do List)
1. **Never** refactor code outside the immediate task scope.
2. **Never** invent or assume business rules without documented evidence.
3. **Never** execute database schema migrations without explicit approval.
4. **Never** add or modify package dependencies without permission.
5. **Never** run destructive Git commands (`reset --hard`, `clean -fd`, `checkout --`, `stash`).
6. **Never** expose secrets or hardcode sensitive tokens.
7. **Never** rely on client-side security checks without backend guard enforcement.
8. **Never** alter API endpoint paths or request/response contracts silently.
9. **Never** delete or overwrite existing documentation without review.
10. **Never** report tests as passing without running them and verifying output.
