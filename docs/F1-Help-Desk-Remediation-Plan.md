# F1 Help Desk — Remediation Save Point & Change Plan

**Document status:** Planning baseline / reference document  
**Date:** 30 November 2026  
**Project phase:** Post-product-audit, pre-remediation  
**Audit scope closed:** M1.0–M1.5  
**Next planned phase:** R0 — Remediation Design & Business Decisions  
**Implementation status:** Not started; this document does not authorize implementation.

---

## 1. Save point — current project position

The agreed V0 administrative product audit is complete across M1.0–M1.5. The consolidated gap register and remediation roadmap (M1 Final) are also complete.

### Last recorded baseline

- Branch: `main`
- Commit: `dbcae16e8fc927699c1fb593be3031f0baee9b98`
- Last reported Git state: no staged changes and no modified tracked files.
- Preserve the existing untracked directory untouched: `specs/typeorm-to-prisma-migration/`.
- No code, database, migration, seed, or Git changes were made as part of the audit/save point.

Re-check the actual Git state before future implementation. These are the last recorded baseline details, not a claim that the working tree has remained unchanged since it was checked.

### Audit closure

| Audit | Scope | Closure |
|---|---|---|
| M1.0 | Baseline and technical readiness | Closed — ready with limitations |
| M1.1 | Admin and Super Admin product | Closed — accepted with limitations |
| M1.2 | Vendor lifecycle | Closed — accepted with limitations |
| M1.3 | Service Engineer product | Closed — accepted with limitations |
| M1.4 | Inventory product | Closed — accepted with corrections |
| M1.5 | System configuration and master data | Closed — accepted with corrections; overall not ready |
| M1 Final | Consolidated gap register and remediation roadmap | Complete |

This is a checkpoint after audit and before remediation. Do not reopen completed audits by default. Revisit a finding only if implementation exposes contradictory evidence or a regression.

---

## 2. Are these changes fixes to the existing product?

**Yes, primarily.** The remediation backlog is intended to make the already-agreed V0 administrative product behave reliably and consistently with its existing structure and workflows. It is not a proposal to expand the product with new modules or redesign the application.

The work is mainly:
- fixing existing broken or incomplete workflows;
- making existing UI changes persist through the backend;
- correcting request payloads and API contracts;
- protecting existing system-critical data;
- enforcing existing role and ownership boundaries;
- adding focused verification for the behavior being changed.

A few supporting engineering changes—stable identifiers for system-critical values and targeted HTTP/database integration checks—support the existing product. They are not new end-user features.

### Explicitly outside this remediation by default

Do not introduce or start:
- customer mobile application;
- service engineer mobile application;
- vendor portal;
- customer service-request lifecycle;
- dispatch or job assignment;
- payments, commissions, disputes, or revisits;
- procurement or purchase-order workflows;
- stock reservation, consumption, or a full inventory movement system;
- Prisma migration;
- unrelated UI redesign, refactoring, or new feature work.

These remain out of scope unless separately approved.

---

## 3. Remediation principles — avoid wasted time

The objective is to fix known issues with the smallest safe change set, not to create another prolonged audit/testing phase.

1. **Fix, don't re-audit.** Treat accepted M1.0–M1.5 findings as the source of truth. Do not repeat discovery unless a specific implementation question requires it.
2. **No broad test campaign.** Run only checks needed to establish that changed behavior works and directly affected behavior has not regressed.
3. **Tests must earn their cost.** Prefer a focused test at the layer where the defect exists. Do not duplicate tests at every layer.
4. **Do not skip critical verification.** Targeted checks remain mandatory for authorization, transaction behavior, and data-integrity changes. Avoiding wasted testing does not mean shipping unverified critical fixes.
5. **No speculative scope.** Do not resolve open business questions by guessing. Record the decision needed and ask for approval.
6. **Small, reviewable changes.** Work on one coherent issue at a time. Explain intended changes and affected files/areas before editing.
7. **Preserve existing behavior.** Do not change unrelated workflows, role permissions, data models, UI patterns, or API contracts.
8. **No destructive Git actions.** Never reset, clean, checkout over work, stash, stage, commit, or overwrite user changes without explicit approval.
9. **No database operations without approval.** Do not run migrations, seeds, destructive SQL, or modify live data without explicit approval.
10. **Use this document as the scope guard.** Before each implementation prompt, AGY must read this document and check the proposed work against it.

### Required verification policy

Use the narrowest useful verification for each change:

- Unit/service test when business logic changes.
- Exact request/response contract assertion when a payload or API contract changes.
- Real HTTP/guard test only when authentication, role enforcement, or route authorization changes.
- PostgreSQL integration test only when correctness depends on actual PostgreSQL constraints, transactions, locking, or query behavior.
- End-to-end test only when the workflow crosses multiple layers and cannot be adequately verified more cheaply.

Do not build a new testing platform or expand coverage unrelated to the change. Do not claim database/runtime behavior is verified by mocked repository tests.

For each issue, record the defect, smallest change, focused verification and result, remaining limitation, and scope compliance.

---

## 4. Prioritized change register

Priority labels:
- **P0:** data integrity, availability, or core lifecycle blocker; address first.
- **P1:** existing workflow is incomplete, non-persistent, or sends incorrect data.
- **P2:** hardening, policy-dependent integrity, or operational completeness.
- **P3:** lower-priority UI/workflow completeness.

### P0 — Fix first

#### P0.1 Protect system-critical partner/reference identifiers

**Observed problem:** Core partner/reference discriminator values are stored as editable `master_data.text`, while backend logic compares exact text values. Editing a label can break partner creation, Vendor onboarding, Engineer association, or status approval.

**Intended change:**
- Separate immutable system identity from editable display text for system-critical values.
- Update backend comparisons and affected creation/approval paths to use stable identity, not mutable labels.
- Keep user-facing labels editable only where permitted.
- Ensure existing records continue to resolve correctly; design a safe compatibility/backfill approach before any schema/data change.
- Do not guess new tokens or silently rename existing master-data rows.

**Design gate:** Choose the stable-identifier approach and migration/backward-compatibility strategy before implementation. This is not permission to run a migration.

**Focused verification:** Prove that changing a display label cannot change system meaning or break affected workflows. If migration/backfill is needed, verify it in a controlled test database before any production operation.

#### P0.2 Fix Direct Engineer status-change lifecycle

**Observed problem:** Direct Engineers use an Admin reference, but status-change request and approval paths unconditionally require a Vendor reference. Direct Engineer status changes therefore fail even though the Engineer is created active.

**Intended change:**
- Support both allowed relationship types in eligibility and approval validation:
  - Direct Engineer associated with an Admin.
  - Vendor-associated Engineer associated with a Vendor.
- Preserve ownership checks and role boundaries.
- Keep Vendor and Engineer lifecycle rules distinct; do not weaken validation just to make the request pass.
- Define the intended effect of Vendor deactivation on associated Engineers before changing that behavior.

**Design gate:** Confirm Direct Engineer and Vendor-associated Engineer status policy, including Vendor-deactivation effects, before coding dependent behavior.

**Focused verification:** Cover a valid Direct Engineer request/approval, a valid Vendor-associated Engineer flow, and rejection of an invalid owner/reference. Use real HTTP/DB checks only where needed to verify changed guard or transaction behavior.

---

### P1 — Complete existing persistence and API workflows

#### P1.1 Persist Engineer profile updates

**Observed problem:** Engineer profile edits are frontend/in-memory only and disappear after refresh; no backend update endpoint was identified.

**Intended change:**
- Add or complete backend update contract and persistence for existing editable profile fields.
- Connect the existing UI to the API.
- Preserve the rule that an Admin cannot change the Engineer's relationship or Vendor association after creation.
- Enforce Admin ownership and Super Admin policy on the backend.

**Focused verification:** Assert update request fields, verify persisted values after a fresh read, and reject forbidden relationship changes.

#### P1.2 Persist Vendor profile updates

**Observed problem:** Vendor profile edits are frontend/in-memory only; no persistence endpoint was identified.

**Intended change:**
- Add or complete the update endpoint for existing editable Vendor profile fields.
- Connect the current UI.
- Preserve Admin ownership and Super Admin access rules.
- Do not add Vendor certification/document workflows or unrelated profile features.

**Focused verification:** Verify exact update payload, persisted read-back, and cross-Admin access rejection.

#### P1.3 Resolve Admin profile persistence gap

**Observed problem:** Admin profile edit behavior was identified as frontend-only/in-memory, with no persistence endpoint established by the audit.

**Intended change:**
- Confirm which existing Admin profile fields are intended to be editable.
- Add only the required persistence/API support and connect the current UI.
- Preserve location and role assignment authority; an Admin must not self-assign location or privileges.

**Design gate:** Confirm editable Admin fields and who is authorized to change them.

**Focused verification:** Verify allowed updates persist and protected fields cannot be changed by an unauthorized actor.

#### P1.4 Preserve Engineer skill/category on creation

**Observed problem:** The frontend Engineer creation payload drops `skill_id` and `category_id`, although the backend DTO accepts them.

**Intended change:**
- Include selected IDs in the serialized API request.
- Preserve existing master-data relationship and validation behavior.
- Do not substitute free text or invent categories.

**Focused verification:** Assert the serialized request body includes selected IDs and verify the created Engineer reads back with those associations.

#### P1.5 Preserve Inventory category/type on creation

**Observed problem:** Inventory creation omits `type_id` and `category_id`; temporary local UI state can make a category appear saved even though it returns as NULL/General after refresh.

**Intended change:**
- Align existing UI, DTO, and backend contract for category/type.
- Persist selected IDs where the existing data model supports them.
- Resolve whether the UI should select master-data values or allow free text before implementation.
- Do not create a new inventory taxonomy without approval.

**Design gate:** Confirm intended category/type source and UX.

**Focused verification:** Assert exact serialized fields and verify persisted read-back after refresh.

#### P1.6 Persist rejection feedback

**Observed problem:** Rejection feedback entered in the UI is dropped; the rejection endpoint accepts no body and the database has no decision-feedback column.

**Intended change:**
- Define rejection feedback contract and persistence location.
- Connect rejection UI to the API.
- Make feedback visible in the relevant existing review/history context if that is part of the agreed workflow.
- Do not claim feedback is stored until read-back proves it.

**Design gate:** Confirm whether feedback is mandatory or optional and which request types require it.

**Focused verification:** Verify submitted feedback is persisted and retrievable; verify validation against the agreed rule.

#### P1.7 Use the actual Vendor status-change reason

**Observed problem:** The Vendor status-change flow uses a synthetic reason rather than the user's actual reason.

**Intended change:**
- Capture the real reason in the existing request UI.
- Send it through the API and persist it in the status-change request.
- Preserve approval/rejection workflow and authorization.

**Focused verification:** Assert the exact reason in the request body and verify it after the request is reloaded.

---

### P2 — Hardening and policy-dependent work

#### P2.1 Verify real HTTP authorization

**Observed problem:** Existing authorization tests primarily inspect metadata; service ownership tests use mocked repositories. They do not prove the complete HTTP guard/pipeline behavior.

**Intended change:**
- Add a small number of real HTTP tests for critical role and ownership boundaries affected by remediation.
- Prioritize Admin location/ownership isolation and Super Admin-only approval/global-management routes.
- Do not test every route in one sweep.

**Focused verification:** Minimal allowed/forbidden request matrix for affected critical routes.

#### P2.2 Targeted PostgreSQL integration verification

**Observed problem:** Backend tests mostly mock repositories; live PostgreSQL behavior for transaction rollback, row locking, constraints, and query behavior is unverified.

**Intended change:**
- Add or run narrowly scoped PostgreSQL integration checks only for changes that depend on PostgreSQL semantics.
- Prioritize P0 transaction/locking behavior and any explicitly approved uniqueness/constraint migration.
- Do not turn this into a broad database test-suite project.

**Focused verification:** Test the exact transaction/constraint behavior changed. No production DB operation without separate approval.

#### P2.3 Master-data duplicate protection

**Observed problem:** No database unique constraint on `(type, text)` was identified; concurrent duplicate creation may be possible.

**Intended change:** Decide whether duplicate labels are prohibited and whether uniqueness applies to stable identifiers, display labels, or both. Implement only the approved rule.

**Decision gate:** Confirm duplicate policy and case/normalization semantics.

#### P2.4 Inventory duplicate-name policy

**Observed problem:** Duplicate Inventory names are permitted.

**Intended change:** Do not add uniqueness until the business rule is explicit. Different locations or categories may legitimately use the same name.

**Decision gate:** Decide uniqueness scope, if any: global, per location, per category/type, or allowed.

#### P2.5 Inventory concurrency and stock semantics

**Observed problem:** Inventory `units` is a static integer; there is no stock movement ledger, reservation/allocation, or concurrency strategy.

**Intended change:** Keep the existing simple inventory model unless stock movement semantics are explicitly required. Do not introduce a ledger, reservation system, or stock-consumption workflow as part of basic remediation.

**Decision gate:** Decide whether units are an editable absolute balance or require atomic movement/ledger semantics. Full stock management is separate scope.

#### P2.6 Configuration history

**Observed problem:** Configuration change history/audit log was not identified.

**Intended change:** Decide which configuration changes require actor, timestamp, old/new value, and reason history. Implement only the approved requirement.

#### P2.7 Focused missing tests

- Master-data mutation tests for the stable-identifier fix.
- Inventory update tests for existing Super Admin update behavior.
- Add only assertions directly tied to a changed contract or identified critical gap.

---

### P3 — Existing UI/workflow completeness

#### P3.1 Engineer header Add action

**Observed problem:** Header Add Engineer action only displays a notification rather than opening the existing creation flow.

**Intended change:** Wire the action to the existing Engineer creation UI. Do not redesign the form.

#### P3.2 Rejected Vendor resubmission UI

**Observed problem:** Backend resubmission behavior exists, but the UI action is missing.

**Intended change:** Expose the existing resubmission workflow if policy confirms it. Preserve the distinction between onboarding state and operational active/inactive state.

#### P3.3 Configuration creation UI

**Observed problem:** Backend configuration creation exists, but frontend UI is absent.

**Intended change:** Add the minimal UI only if configuration creation is required in V0 Admin scope. Do not add unrelated configuration-management features.

#### P3.4 Master-data activation/deactivation API

**Observed problem:** `is_active` exists in the data model, but no activation/deactivation API was identified.

**Intended change:** Policy decision first. Do not add an endpoint merely because the column exists.

#### P3.5 Inventory detail endpoint

**Observed problem:** No item-by-ID route was identified.

**Intended change:** Add only if an existing screen/workflow requires it. Do not add an endpoint for hypothetical future use.

---

## 5. Business and technical decisions that must not be guessed

Resolve these only when the corresponding work is reached. Do not block unrelated fixes on decisions that do not affect them.

| ID | Decision | Why it matters |
|---|---|---|
| D-01 | Stable system identifiers separate from editable master-data labels | Prevents critical workflows breaking when labels change |
| D-02 | Vendor visibility: creating Admin only vs all Admins at same location | Determines list/query ownership scope |
| D-03 | Direct vs Vendor-associated Engineer status policies | Determines valid lifecycle transitions |
| D-04 | Effect of Vendor deactivation on associated Engineers | Avoids accidental cascading status changes |
| D-05 | Vendor resubmission policy after rejection | Determines whether/when resubmit is allowed |
| D-06 | Inventory category/type: master data vs free text | Determines API and UI contract |
| D-07 | Duplicate Inventory name policy and scope | Determines validation/constraint behavior |
| D-08 | Inventory units: absolute balance vs atomic movement/ledger | Determines concurrency and stock model |
| D-09 | Cross-location Inventory transfer approval/history | Avoids silently expanding inventory scope |
| D-10 | `min_service_charge`: general configuration vs pricing module | Determines setting ownership |
| D-11 | Which configuration values must affect runtime | Separates stored settings from enforced settings |
| D-12 | Master-data activation/deactivation policy | Determines whether `is_active` needs API/UI |
| D-13 | Configuration audit history requirements | Determines audit-log scope |
| D-14 | Editable Admin profile fields and authorized editor | Prevents privilege/location self-escalation |
| D-15 | Rejection feedback mandatory/optional and applicable request types | Determines validation and persistence contract |

The audit did not settle these decisions. Do not treat them as settled.

---

## 6. Recommended execution order

This is a proposed order, not implementation authorization.

### R0 — Remediation design and essential decisions
1. Decide D-01 stable identifiers and compatibility approach.
2. Decide D-03 and D-04 Engineer lifecycle policy.
3. Write concise technical specifications and acceptance criteria for P0.1 and P0.2.
4. Confirm P1 contracts affected by those decisions.

**Deliverable:** Approved P0 implementation plan. No code changes during R0 unless separately authorized.

### R1 — P0 integrity and lifecycle fixes
1. Protect core system identifiers.
2. Correct Direct Engineer status lifecycle.
3. Run focused verification for each change.

### R2 — P1 persistence and contract fixes
1. Engineer update persistence and creation payload.
2. Vendor update persistence.
3. Admin profile persistence, after field/authority decision.
4. Inventory category/type payload and persistence.
5. Rejection feedback persistence.
6. Actual Vendor status-change reason.

Work one coherent item at a time; do not bundle unrelated changes.

### R3 — Targeted verification and hardening
1. Critical HTTP authorization checks.
2. PostgreSQL integration checks for transaction/constraint behavior actually changed.
3. Resolve and implement only approved P2 policies.

### R4 — P3 product completeness
1. Engineer header action.
2. Vendor resubmission UI, if approved.
3. Configuration creation UI, if required.
4. Other policy-approved small gaps.

---

## 7. Existing architecture and constraints to preserve

- Frontend: Next.js 16.4.0, React 19, Tailwind CSS v4, shadcn/ui.
- Backend: NestJS 12, TypeORM, Neon PostgreSQL.
- Primary IDs are integer/SERIAL, not UUID.
- API versioning uses `/v1/*`; root `GET /` is health; Swagger is `/api/docs`.
- JWT authentication; frontend token key is `f1_access_token` in `sessionStorage`.
- ValidationPipe uses `whitelist: true`, `forbidNonWhitelisted: true`, and `transform: true`.
- Frontend has typed `apiClient`, `ApiError`/`ApiNetworkError`, `loadingManager` pub/sub, and `GlobalLoader`.
- API/mock dual mode: API when `NEXT_PUBLIC_API_URL` is set; otherwise in-memory mock.
- Frontend monolith `f1-frontend/app/page.tsx` was approximately 5,526 lines in the last audit baseline. Avoid broad refactoring during remediation.
- Only Admin and Super Admin dashboards are established as runnable apps in the repository.
- Admin access is scoped by assigned location/ownership; backend enforcement must remain authoritative.
- Super Admin global-management boundaries must remain intact.
- Vendor onboarding state and operational active/inactive state are separate concepts.
- Do not conflate Vendor `REJECTED` with operational `INACTIVE`.
- Preserve the rule that Admin cannot change an Engineer's relationship/Vendor association after creation.
- Inventory Admin is assigned-location scoped and add/view only; Super Admin has cross-location management/create/edit, with no delete.
- `status_change_requests` are administrative status-change requests, not customer service requests.

These are last-audit facts and constraints; verify current source before editing a specific area.

---

## 8. Mandatory AGY prompt preamble

At the start of every AGY implementation/review prompt for this remediation, include:

> Read `F1-Help-Desk-Remediation-Plan.md` from the project's docs folder before doing anything. Treat it as the scope and decision guardrail. State which exact issue and priority you are addressing, the current behavior/evidence, the smallest proposed change, affected files/API/schema, business decisions required, and the focused verification plan. Do not start implementation until I explicitly approve that specific change.
>
> This work is remediation of the existing V0 Admin/Super Admin product, not feature expansion. Do not introduce new modules or unrelated refactors. Do not repeat completed M1 audits. Do not run broad or redundant test campaigns; perform only targeted checks required for changed behavior, while retaining critical authorization/data-integrity verification.
>
> Preserve all user changes and the untracked `specs/typeorm-to-prisma-migration/` directory. Do not stage, commit, reset, clean, checkout, stash, format/autofix, run migrations/seeds, or modify any database unless I explicitly authorize the exact operation.
>
> If this plan conflicts with current source, stop and report the exact conflict instead of guessing. If a business decision is unresolved, ask before implementing behavior that depends on it. At completion, report changed files, behavior changed, focused checks run and results, known limitations, and confirmation that unrelated scope and user work were preserved.

---

## 9. Per-issue approval and completion checklist

Before implementation:
- [ ] AGY has read this document.
- [ ] Exact issue and priority are named.
- [ ] Current source behavior is confirmed without changing files.
- [ ] Smallest change and affected files/contracts are described.
- [ ] Required business decisions are explicitly resolved.
- [ ] Focused verification plan is agreed.
- [ ] User explicitly approved this specific implementation.

After implementation:
- [ ] Only the approved issue was changed.
- [ ] No unrelated refactor or feature was introduced.
- [ ] Focused tests/checks were run and results reported honestly.
- [ ] Unverified runtime/database behavior is clearly disclosed.
- [ ] No unauthorized DB, migration, seed, or Git operation occurred.
- [ ] Existing untracked compatibility work and user changes remain untouched.
- [ ] Change and remaining follow-ups are recorded.

---

## 10. Final scope statement

The goal is to make the existing V0 Admin/Super Admin product reliable—not to expand it.

Fix accepted P0/P1 defects first, resolve only business decisions that block those fixes, and use narrow, risk-based verification. Do not reopen completed audits, build a broad testing program, or introduce future-product capabilities during this work.

**This document is a reference and scope guard. It is not blanket authorization to implement every item. Each implementation change still requires explicit approval.**
