F1 Help Desk — R0 Technical Specifications
Status: Design only; pending read-only source reconciliation and separate implementation approval
Date: 30 November 2026
Scope: P0.1 stable system identifiers; P0.2 Engineer status lifecycle
No code, database, migration, seed, or Git changes are authorized.

1. Approved decisions
   Decision Approved direction
   D-01 — Identifier architecture Immutable internal system identifiers, separate from editable display labels
   D-03 — Engineer lifecycle Direct and Vendor-associated Engineers use the existing status-change request and Super Admin approval mechanism, with relationship-specific validation
   D-04 — Vendor deactivation Vendor deactivation does not automatically change the operational status of associated Engineers

These are approved product behaviors, not approval of a particular schema, migration, implementation, or production database operation. 2. Scope guard
This is remediation of the existing V0 Admin/Super Admin product. Do not add modules, mobile apps, Vendor portal, customer service-request lifecycle, dispatch, payments, commissions, disputes, revisits, procurement, stock reservation/consumption, Prisma migration, unrelated refactoring, or new features.

Preserve all user work and specs/typeorm-to-prisma-migration/. Do not stage, commit, reset, clean, checkout, stash, format/autofix, run migrations/seeds, or modify any database without separate explicit approval. Work on one P0 issue at a time. Do not repeat completed M1 audits or run broad test campaigns. 3. P0.1 — Stable system identifiers
Problem
The M1.5 audit found system-critical partner/reference discriminator values stored in editable master_data.text fields while backend logic compares exact text values. Editing a label can break partner creation, Vendor onboarding, Engineer association, and status approval.

The audit identified these opaque values as relevant:

- q7Kf2mZ9xRw4tB6y
- h3Np8Ld1Qs5Vc2Jw
- z9Wm4Yt7Bn2kF8xR
- d6Rq1Ae3Uv9sH5pM
  Their exact mapping to meanings must be confirmed from current source and seed definitions. Do not infer their meaning from the tokens alone.
  Approved target behavior
  System identity and display text must be independent. Conceptually:
  Attribute Example Purpose Mutability
  Stable code ENGINEER_DIRECT Backend/system identity Immutable through ordinary master-data UI
  Display label Direct Engineer User-facing text Editable only under approved policy
  Existing primary key Existing row ID Preserves relationships Preserve

Backend decisions must use the stable identifier, never editable display text.
Design requirements before coding
Inspect the actual schema, entities, migrations, seeds, services, DTOs, frontend contracts, indexes, and existing records. Determine:

1. Whether an immutable field already exists and can be reused.
2. Whether master_data mixes ordinary display lists with system-critical discriminators.
3. The exact mapping of all four opaque values to their meanings and row IDs.
4. Every backend comparison against master_data.text.
5. Whether frontend/API consumers rely on current text values.
6. Whether rows are missing, duplicated, or inconsistent.
7. The safest way to preserve existing primary keys and relationships.
   Preferred direction: add or reuse a dedicated stable code for system-critical rows; enforce appropriate uniqueness; prevent ordinary update APIs from changing protected codes; keep permitted display labels editable. Do not make every master-data label immutable unless policy requires it.
   Migration/backfill requirements
   If schema/data change is needed, prepare a migration design before writing it. Specify exact affected rows, current values, assigned codes, handling of missing/duplicate/unexpected rows, preservation of IDs/FKs, deployment order, rollback/recovery, and pre/post verification queries.

Do not delete/recreate rows, guess codes, rewrite foreign keys unnecessarily, or run any migration without explicit approval. If an existing immutable identifier is suitable, document the evidence and reuse it rather than adding a redundant field.
Backend requirements
After design approval:

- Replace system-critical comparisons against editable text with stable-identifier comparisons.
- Update only affected partner creation, Vendor onboarding, Engineer association, and status-approval paths.
- Centralize identifiers using the project's existing conventions; avoid scattered literals.
- Keep display labels for presentation, not authorization or state-transition decisions.
- Prevent ordinary master-data update APIs from mutating protected codes.
- Preserve unrelated master-data behavior and existing API contracts unless a change is necessary and approved.
  Acceptance criteria

1. Every affected system-critical discriminator has a stable identity independent of display text.
2. Backend system decisions use that stable identity.
3. An allowed display-label edit cannot change system meaning or break workflows.
4. Ordinary update APIs cannot change protected identifiers.
5. Existing partner/Vendor/Engineer relationships continue to resolve.
6. Existing row IDs and relationships are preserved unless an explicitly approved design says otherwise.
7. Missing, duplicate, or unexpected mappings fail safely; they are not silently guessed.
8. Unrelated master-data behavior remains unchanged.
9. Any migration is tested in a controlled test database before separate approval for other environments.
10. System-critical values are documented separately from ordinary labels.
    Focused verification

- Unit/service test that discriminator lookup uses stable code.
- Mutation test proving a display-label edit does not alter system classification.
- API test rejecting attempts to modify protected stable codes.
- Focused workflow test for affected partner/Vendor/Engineer creation or approval.
- PostgreSQL integration test only if correctness depends on a new constraint, backfill, or actual database behavior.
  Do not run broad end-to-end suites for unrelated modules.

4. P0.2 — Direct Engineer status lifecycle
   Problem
   The M1.3 audit found that Direct Engineers cannot complete the existing status-change workflow because request and approval logic unconditionally requires a Vendor reference.

Audit evidence:

- Direct Engineer relationship uses an Admin reference.
- Vendor-associated Engineer relationship uses a Vendor reference.
- PartnersService.requestStatusChange() invokes Vendor-only eligibility validation.
- StatusRequestsService.applyApproval() repeats Vendor-only validation/locking.
- Direct Engineers are created active, but their status-change request path returns HTTP 400 due to the Vendor-only assumption.
  Recheck the current source before editing; these are audit findings, not guaranteed current line-level facts.
  Approved target behavior
  Both relationship types use the existing status-change request and Super Admin approval mechanism:

1. Direct Engineer associated with an Admin.
2. Vendor-associated Engineer associated with a Vendor.
   Validation is relationship-aware. Supporting Direct Engineers must not remove ownership checks or permit arbitrary reference types. Admins must not bypass Super Admin approval by directly changing operational status.
   Direct Engineer rules

- Confirm the Engineer is Direct Engineer.
- Resolve and validate its Admin reference from authoritative stored data.
- Confirm the requesting Admin has existing authority over that Engineer.
- Create a request through the existing status-change mechanism.
- Require Super Admin approval to apply the operational status.
- Revalidate relationship and relevant state at approval time.
- Preserve existing rejection and request-history behavior.
  Vendor-associated Engineer rules
- Confirm the Engineer is Vendor-associated.
- Resolve and validate its Vendor reference.
- Preserve existing Vendor eligibility and ownership rules unless separately approved.
- Use the same request and Super Admin approval mechanism.
- Revalidate relationship and relevant state at approval time.
  Invalid relationships
  Reject unknown relationship types, missing/invalid targets, inconsistent relationship/reference combinations, and requests from out-of-scope Admins. Never fall back to permissive behavior.
  Approved Vendor deactivation behavior (D-04)
- Vendor operational status changes through its existing approved workflow.
- Associated Engineers' operational statuses are not automatically changed.
- No automatic Engineer status-change requests or bulk mutations are created.
- Existing Engineer statuses remain unchanged until their own valid workflow changes them.
- An inactive Vendor remains ineligible for new Engineer association where existing rules prohibit it.
- Vendor reactivation does not require restoring Engineer statuses.
- Dispatch/job-assignment eligibility is not defined here and remains outside scope.
  Implementation requirements
- Identify the actual relationship discriminator and reference-resolution mechanism.
- Replace unconditional Vendor-only validation with explicit relationship-aware validation.
- Reuse consistent validation in request and approval paths.
- Ensure approval-time checks are not weaker than request-time checks.
- Preserve existing transaction boundaries and row-locking behavior where present.
- Lock/revalidate the correct target for each relationship type.
- Do not merely remove assertEligibleEngineerVendor() or bypass its checks; replace it with correct relationship-specific validation.
- Do not add a separate Direct Engineer approval system or automatic Vendor-to-Engineer cascade.
  Authorization requirements
- Admin can request changes only for Engineers in their existing permitted scope.
- Admin cannot act on another Admin's Direct Engineer.
- Admin cannot act on an out-of-scope Vendor-associated Engineer.
- Super Admin retains approval authority.
- Non-Super Admin approval remains rejected if current policy reserves approval to Super Admin.
- Client-supplied relationship/reference values cannot override authoritative database relationships.
- Approval uses the stored request and current authoritative relationship, not trusted client input.
  Acceptance criteria

1. Valid Direct Engineer status request can be created.
2. Authorized Super Admin can approve it and the Engineer's operational status changes.
3. Existing valid Vendor-associated Engineer workflow continues to work.
4. Invalid relationship/reference combinations are rejected.
5. Admin cannot act on an out-of-scope Direct Engineer.
6. Admin cannot act on an out-of-scope Vendor-associated Engineer.
7. Admin cannot bypass approval with a direct status update.
8. Vendor deactivation does not automatically change associated Engineer statuses.
9. Vendor reactivation does not automatically restore/change Engineer statuses.
10. Inactive Vendor remains ineligible for new Engineer association where existing rules prohibit it.
11. Existing transaction and locking protections are preserved and verified at the appropriate level.
    Focused verification

- Direct Engineer: valid request creation.
- Direct Engineer: Super Admin approval applies requested status.
- Vendor-associated Engineer: existing valid request/approval still works.
- Admin cannot act on another Admin's Direct Engineer.
- Admin cannot act on an out-of-scope Vendor-associated Engineer.
- Inconsistent relationship/reference is rejected.
- Vendor deactivation leaves associated Engineer operational statuses unchanged.
- Vendor reactivation leaves Engineer statuses unchanged.
- Non-Super Admin approval is rejected if that is existing policy.
  Use service tests for relationship/business logic. Add real HTTP checks only for affected guard/route behavior. Use PostgreSQL integration checks if actual locking, transaction rollback, or concurrency behavior is affected. Do not repeat the full authorization suite.

5. Required read-only source reconciliation before implementation
   AGY must read this document and F1-Help-Desk-Remediation-Plan.md, then perform a bounded, read-only inspection:
1. Confirm current branch, commit, and working-tree state without changing anything.
1. Confirm specs/typeorm-to-prisma-migration/ remains untouched.
1. Locate master-data schema/entity, migrations/seeds, update DTO/controller/service, and every system-critical text comparison.
1. Map the four opaque values to their actual meanings using source evidence.
1. Determine whether an immutable identifier already exists.
1. Locate Engineer relationship discriminator and Admin/Vendor reference resolution.
1. Trace request-time validation, approval-time validation, transactions, and row locks.
1. Confirm Vendor deactivation behavior and whether an Engineer cascade exists.
1. List exact files and methods that would need modification for each P0.
1. Report conflicts, unknowns, and assumptions.
   This is bounded source inspection, not another product audit. Do not edit files, run broad test suites, run migrations, modify databases, or perform Git operations. If source evidence conflicts with this specification, stop and report it rather than silently changing approved product decisions.
1. Separate implementation approval gates
   P0.1 and P0.2 are separate implementation units. Before either begins, AGY must provide:

- current source evidence;
- exact files/methods to change;
- proposed schema/API impact;
- migration/backfill plan if needed;
- focused verification plan;
- risks and rollback considerations;
- confirmation that scope is limited to the approved issue.
  The user must then explicitly approve that specific implementation. Approval of this document does not authorize implementation, migrations, seeds, database modifications, or Git operations.

7. AGY prompt — read-only source reconciliation
   Read F1-Help-Desk-Remediation-Plan.md and F1-Help-Desk-R0-Technical-Specifications.md from the project docs folder completely before doing anything.

We are in R0 design. D-01, D-03, and D-04 have been approved exactly as documented. Perform a bounded, read-only source reconciliation for P0.1 and P0.2 only.

Do not edit files, run migrations/seeds, modify databases, or perform Git operations. Do not run broad test suites. Preserve all user changes and specs/typeorm-to-prisma-migration/.

Confirm the current Git baseline read-only. Locate exact schema, seed/migration, backend service, DTO/controller, and frontend contract references. Map the four known opaque discriminator values from source evidence. Trace both Engineer relationship types through status request and approval, including ownership checks, transactions, and row locks.

Return: (1) source evidence, (2) exact affected files/methods, (3) conflicts or unknowns, (4) smallest proposed implementation for P0.1, (5) smallest proposed implementation for P0.2, and (6) focused verification plan for each.

This is not implementation authorization. Stop after the report and wait for explicit approval.

8. R0 exit criteria
   R0 can close when:

- D-01, D-03, and D-04 are recorded as approved.
- Read-only source reconciliation is complete for both P0 issues.
- Exact schema/API/code impacts are known.
- Migration/backfill implications are understood without running them.
- Acceptance criteria and focused verification plans are agreed.
- Separate implementation approvals can be requested for P0.1 and P0.2.
  Current status: Product decisions approved; technical specifications drafted; read-only source reconciliation and separate implementation approvals remain outstanding.
