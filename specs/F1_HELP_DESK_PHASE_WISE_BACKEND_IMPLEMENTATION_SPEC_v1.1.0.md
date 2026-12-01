# F1 Help Desk — Phase-wise Backend Implementation Specification

**Document ID:** F1-BE-ROADMAP  
**Version:** 1.1.0-draft  
**Date:** 2026-12-01  
**Status:** Draft for Product/Engineering Review  
**Authority:** Companion implementation-planning document to `F1_PRODUCT_MASTER_SPEC_v1.0.1.md`

---

## 1. Purpose

This document converts the approved product direction into a phased backend delivery plan. It is intended for the project owner, backend developers, reviewers, and AI coding agents.

It defines:
- delivery phases and their boundaries;
- dependencies between phases;
- expected backend capabilities and domain modules;
- workflow and state-machine responsibilities;
- technical and security constraints;
- testing and acceptance gates;
- work that must remain blocked until a Product Owner decision is made.

This is an implementation plan, not evidence that any listed capability already exists.

## 2. Product and technical baseline

### 2.1 Product baseline

F1 Help Desk is a Chennai-first laptop/technical-service marketplace. Customers register products and raise service requests; the platform matches requests with individually verified service engineers. Engineers may be direct or vendor-associated. Vendor membership does not certify an individual engineer.

The initial operating model may use manual onboarding and verification. The backend should preserve a path to later automation without forcing premature automation into the MVP.

### 2.2 Existing backend baseline

The existing V0 backend is a NestJS REST API using TypeScript, TypeORM and PostgreSQL hosted on Neon. It already contains authentication and operational modules for Super Admin, Admin, partners (Vendor/Service Engineer), locations, master data, inventory, configurations and status-change requests.

The existing V0 is an operational foundation. The marketplace expansion must extend it rather than create a disconnected replacement.

Existing backend facts are documented in `F1_EXISTING_BACKEND_AUDIT.md`. The audit records nine domain modules, eight relational tables, URI-versioned `/v1/*` routes, TypeORM migrations, Swagger/OpenAPI, strict DTO validation and server-side role/ownership checks. It also records known defects and the absence of PostgreSQL-backed integration tests at audit time.

**Implementation rule:** before designing or changing a table, module, endpoint or authentication flow, inspect the current repository and database migrations. Do not assume that this planning document supersedes actual code or the technical audit.

### 2.3 Source precedence

Use the following authority order when sources appear inconsistent:

1. Latest explicitly confirmed stakeholder decision recorded in the Master Product Specification.
2. Master Product Specification for current product intent and confirmed business rules.
3. Product Checkpoint Markdown and DOCX as source records; their differing checkpoint statuses must remain visible until reconciled.
4. Existing Backend Audit for facts about current implementation.
5. Stitch prototype screens and HTML as design evidence only; do not treat a prototype as approval of business rules.
6. This roadmap for phase sequencing and delivery planning.

Do not merge Product Owner checkpoint rows by ID alone. The Markdown and DOCX checkpoint tables have different statuses for several IDs. Refer to the separate reconciliation work item before declaring those records reconciled.

## 3. Status vocabulary

Every requirement and design decision must use one of these labels:

- **CONFIRMED** — explicitly agreed by the Product Owner.
- **REQUIRED IMPLEMENTATION GUARANTEE** — necessary to enforce a confirmed rule safely (for example, atomic single-winner assignment).
- **PROVISIONAL** — represented in design material or working notes but not fully approved.
- **OPEN** — a Product Owner decision is still required.
- **PROPOSED** — an engineering recommendation in this roadmap, not a product decision.
- **OUT OF INITIAL EXPANSION** — not part of the initial backend expansion.
- **EXISTING V0** — already belongs to the existing Admin/Super Admin product slice; actual implementation status must be checked against the audit.

Never silently promote PROVISIONAL, OPEN or PROPOSED requirements to CONFIRMED.

## 4. Delivery principles

1. Extend the existing backend; do not create a parallel backend.
2. Preserve the existing NestJS module/controller/service/DTO/guard conventions unless a documented architecture decision changes them.
3. PostgreSQL schema changes must use reviewed TypeORM migrations. Keep `synchronize: false`.
4. Keep domain logic in services/domain components, not controllers.
5. Enforce identity, role, tenant and ownership rules on the server.
6. Use integer identity primary keys in accordance with the existing project convention unless the project owner formally changes that convention.
7. Every state transition must be validated and auditable.
8. Make multi-record operations transactional.
9. Treat concurrent assignment as a correctness problem, not just an API problem.
10. Keep manual operations possible in the MVP; automate only after the underlying workflow and records are stable.
11. Expose APIs through Swagger and verify them with Postman or equivalent API tests.
12. Do not integrate customer or engineer frontends until backend contracts and acceptance gates are stable.
13. Do not implement payment gateway integration or full spare procurement in the initial expansion.
14. Do not implement speculative pricing, penalty, diagnosis-liability or multi-engineer rules.

## 5. Overall phase map

| Phase | Name | Primary outcome | Delivery character |
|---|---|---|---|
| 0 | Baseline, remediation and design lock | A safe, understood foundation for expansion | Audit, approved fixes, schema/API design |
| 1 | Customer, product and service-request foundation | Customer can register a product and submit a service request | Core CRUD and validation |
| 2 | Engineer operational foundation and manual assignment | Admin can manually assign a request and the assignment can be tracked | Operational APIs and lifecycle foundation |
| 3 | Automated dispatch | Eligible engineers are notified in competitive batches with one atomic winner | Queue-driven automation |
| 4 | Appointment, notifications and communication events | Assignment acceptance and appointment confirmation become coordinated workflows | Scheduling and event delivery |
| 5 | Service execution and evidence | Arrival confirmation, service progress, evidence and quotation foundations | Field execution |
| 6 | Spare requirement and vendor coordination | Minimal spare requirement handling; later procurement only after scope approval | Limited operational extension |
| 7 | Payment, invoice and settlement | Payment recording gates completion; later financial operations | Financial controls |
| 8 | Disputes, ratings, warranty and analytics | Post-completion operations and quality feedback | Maturity and scale |

The phase map is a recommended sequence. It does not mean every feature in a later phase has already been approved for implementation.

## 6. Phase 0 — Baseline, remediation and design lock

### Objective

Make the existing V0 backend a dependable base and establish a controlled expansion design before introducing new domains.

### Inputs

- `F1_EXISTING_BACKEND_AUDIT.md`
- `F1_PRODUCT_MASTER_SPEC_v1.0.1.md`
- Existing R0 technical specifications and remediation plan
- Current repository branch, migrations, environment configuration and test suites

### Workstreams

**0.1 Repository and database baseline**
- Confirm the target branch and commit.
- Confirm tracked/untracked/modified files before work.
- Inspect `backend/package.json`, lockfile, NestJS module registration, entities, migrations, seeds and test scripts.
- Inspect the actual Neon schema using a safe read-only connection or approved schema export.
- Record migration state and deployment environment.
- Do not expose credentials in logs, prompts or generated documents.

**0.2 V0 defect remediation**
- Address P0 defects only after explicit implementation approval.
- P0.1: replace mutable `master_data.text` discriminator coupling with stable internal identifiers as specified by the approved remediation decision.
- P0.2: correct Direct Engineer status-request validation so Direct Engineers are not incorrectly forced through Vendor-only ownership assumptions.
- Resolve P1/P2 items according to the approved remediation plan, not by expanding scope opportunistically.
- Keep historical audit findings intact; append remediation evidence rather than rewriting the audit baseline.

**0.3 Integration-test foundation**
- Add PostgreSQL-backed integration tests for transaction-sensitive and ownership-sensitive workflows.
- Test the actual database engine and constraints, not only mocked repositories.
- Establish migration-up and migration-down validation where safe.
- Test concurrent writes for workflows that require single-winner semantics.

**0.4 Expansion architecture**
- Map current `partners` and `admins` relationships before designing Customer, Product, ServiceRequest and Assignment tables.
- Confirm how centralized identity will relate to existing Admin/Super Admin credentials.
- Define module ownership and shared domain boundaries.
- Decide whether existing partner records gain a linked engineer identity/profile or use another extension approach; do not duplicate engineer records.
- Define media storage abstraction and metadata model before accepting uploads.
- Define API naming and error-response conventions.

### Exit criteria

- Approved V0 remediation scope is implemented or explicitly deferred.
- Current schema and migration state are documented.
- Build, lint, existing tests and new integration tests pass.
- No unresolved P0 issue is knowingly carried into new workflows without an explicit risk acceptance.
- Phase 1 schema/API design is reviewed.
- No customer-facing or engineer-facing frontend integration is required for Phase 0.

### Blockers

Do not start new feature implementation if repository state, database state or migration ownership is unclear. Do not assume that the previously audited commit is still HEAD.

## 7. Phase 1 — Customer, product and service-request foundation

### Objective

Create the minimum backend foundation for a customer to register a product and raise a service request.

### Included domains

**7.0 Shared authentication and communication foundations**
- Introduce one reusable OTP challenge model/table (`otp_challenges`) for multiple purposes rather than separate tables per workflow.
- Phase 1 uses it for Customer email OTP registration/login. Later service workflows reuse the same model for request/customer-engineer confirmation and service-start verification, with purpose and related-entity binding.
- Introduce a separate Notification model/table and delivery-attempt history. Notification delivery state must not be confused with OTP validity or business state.
- Minimum email delivery and Notification persistence are required in Phase 1 to deliver Customer email OTP. The broader notification worker/queue and other channels can follow the planned notification phase; BullMQ is not mandated solely for OTP.

**7.1 Customer identity and profile**
- Customer registration/authentication supports either email OTP or OAuth; these are alternative methods, not cumulative requirements.
- Email OTP is the email-based Customer authentication path. The registration initiation request requires only the email address; verification requires the challenge reference and OTP. Do not require display name, phone number, address or other profile fields during registration.
- OAuth registration/authentication uses provider-validated identity claims. Provider selection, callback configuration and safe account-linking rules must be finalized before implementation.
- Customer authentication remains separate from Admin/Staff/Vendor login while reusing centralized identity infrastructure only after compatibility inspection.
- Customer profile retrieval and permitted profile updates are separate from registration.
- Customer-owned data isolation and account status checks are required.

Email OTP expiry, length, resend/attempt limits, rate limits, email provider, OAuth provider(s), account linking/recovery and refresh-token/session rules remain OPEN. Do not revert to mobile SMS OTP as the Customer registration method without a new Product Owner decision.

**7.2 Customer addresses**
- Create, list, retrieve, update and deactivate/delete according to an approved retention policy.
- Associate every address with its owning Customer.
- Store structured address components and location coordinates if approved by the data design.
- Prevent one Customer from accessing another Customer's address by guessing IDs.
- Do not disclose full address to an Engineer before the approved disclosure stage.

**7.3 Product registration**
- A Customer must register a product before creating a Service Request.
- Product belongs to one Customer.
- At least one product photo is required by the confirmed baseline.
- Capture product details and photo metadata through a centralized file-management capability.
- Use a shared file/media metadata model (for example `media_assets`) for product photos, issue attachments and later service evidence; do not build separate upload/storage systems for each feature.
- Store file bytes in a controlled storage layer and authoritative metadata/ownership/association in PostgreSQL.
- Enforce upload validation, ownership, purpose, authorized retrieval and retention/deletion rules.
- Product taxonomy, exact mandatory fields, serial-number rules, duplicate rules, ownership proof and multiple-photo limits remain OPEN.

**7.4 Service request creation**
- Customer selects one of their registered products.
- Customer supplies service category/issue information and requested service mode/time preference as defined by the approved contract.
- Capture optional issue photos or supporting media where approved.
- Persist the request in the initial requested state.
- Keep request creation separate from assignment and appointment confirmation.
- The system must reject requests for products not owned by the authenticated Customer.

### Proposed initial request lifecycle boundary

For Phase 1, implement only the states needed to create and manage a request before assignment. The broader working lifecycle remains:

`Requested → Engineers notified → Accepted → Time confirmed → Address revealed → En route → Reached → In progress → Repair completed → Payment pending → Payment completed → Order completed / Cancelled`

Do not implement all states in Phase 1. A state may be added only when its transition and actor are in scope.

### Proposed core data concepts

Final names and columns depend on repository inspection:

- Customer identity/profile
- CustomerAddress
- CustomerProduct / RegisteredProduct
- ProductCategory / Product taxonomy references
- MediaAsset / Attachment metadata (`media_assets` or repository-aligned equivalent)
- OTPChallenge (`otp_challenges`, purpose-bound and reusable across workflows)
- Notification and NotificationDeliveryAttempt (separate from OTP challenge state)
- ServiceRequest
- ServiceRequestEvent / StatusHistory

Do not assume that each concept must be a separate table. Model only after examining existing entities and normalization needs.

### Exit criteria

- Customer can register/authenticate through email OTP or OAuth; the two methods are alternatives.
- Email OTP registration requires only email plus OTP verification; no extra profile fields are required during registration.
- OTP challenges are stored in the centralized purpose-bound model; email delivery is tracked through the separate Notification model.
- Customer can manage only their own profile and addresses.
- Customer can register a product with at least one valid photo through centralized file management.
- Customer can create a request only for a product they own.
- Request retrieval is scoped to the authenticated Customer.
- Request state and event history are persisted consistently.
- DTO validation, OpenAPI docs, unit tests and PostgreSQL integration tests pass.
- No assignment, appointment, travel or payment workflow is falsely implied to be complete.

## 8. Phase 2 — Engineer operational foundation and manual assignment

### Objective

Make engineer eligibility and assignment operationally usable before introducing automated dispatch.

### Included domains

**8.1 Engineer identity/profile linkage**
- Reuse the existing `partners` representation for Vendor and Service Engineer where appropriate.
- Add only the additional engineer-specific profile or identity structures that are justified by repository inspection.
- Do not create a second independent Engineer record for the same person.
- Customer and Engineer authentication flows remain separate from Admin/Vendor web login, but use centralized identity infrastructure.
- Define a secure mapping from authenticated Engineer identity to the existing partner/engineer record before Engineer-only endpoints are exposed.

**8.2 Vendor engineer controls**
- Admin creates and manages Vendor-associated Engineers under existing ownership rules.
- Vendor can read only its own associated Engineer directory.
- Vendor cannot create, edit, approve, suspend or delete Engineer records.
- Enforce tenant isolation server-side on every Vendor route.
- Individual Vendor Engineers require independent platform assessment/approval before dispatch eligibility.

**8.3 Engineer availability**
- Initial availability is a manual `AVAILABLE` / `UNAVAILABLE` state.
- No work-hour scheduling is included initially.
- Only `AVAILABLE` Engineers are eligible for new assignments.
- Changing to `UNAVAILABLE` must not silently cancel or reassign active assignments.
- Certification, suspension and license cancellation are distinct eligibility dimensions; do not collapse them into one boolean.

**8.4 Manual assignment**
- Admin can view requests awaiting assignment.
- Admin can retrieve eligible Engineers using confirmed mandatory eligibility conditions.
- Admin can assign one Engineer to a request.
- Default is one authoritative active assignment at a time.
- Assignment creation must be transactional and enforce a uniqueness/locking strategy that prevents two active assignments for the same single-engineer request.
- Assignment history is retained; reassignment does not erase prior assignment records.
- Admin can initiate reassignment with a reason, but the allowed reasons and whether the previous Engineer must acknowledge remain to be confirmed.

**8.5 Engineer assignment response**
- Engineer can retrieve their assignment details and accept/reject through Engineer-authenticated endpoints only after Engineer identity is implemented.
- Acceptance/rejection must validate assignment ownership and current assignment state.
- Do not use an Admin JWT or client-supplied engineer ID as proof of Engineer identity.
- Rejection triggers the request back to an eligible assignment/matching state according to the approved workflow.

### Exit criteria

- Engineer identity maps unambiguously to the existing Engineer/partner record.
- Vendor tenant isolation is tested.
- Availability is enforced in eligibility.
- Admin can manually assign a request.
- Engineer can securely accept/reject their own assignment.
- Exactly one active assignment wins for a single-engineer request.
- Assignment history and request events are auditable.
- No automated dispatch or BullMQ dependency is required to complete this phase.

## 9. Phase 3 — Automated dispatch

### Objective

Automate candidate discovery and competitive batch assignment without weakening the single-winner guarantee.

### Confirmed strategy

- Filter by mandatory eligibility first.
- Consider Engineer availability.
- Use location to identify nearby eligible Engineers.
- Notify a limited batch rather than every eligible Engineer.
- First valid acceptance wins.
- If no one accepts, proceed to the next batch.
- Expand radius if required.
- Notify the relevant Admin after a configured escalation period.
- Balance distance and prior performance; rating is used only when there is sufficient data.
- Protect new qualified Engineers from rating cold-start disadvantage.

### Configuration candidates

The following values must be configurable, not hard-coded:
- batch size;
- response timeout;
- initial radius;
- radius expansion step/strategy;
- maximum radius or search boundary;
- escalation duration.

Exact values and exhausted-search behavior remain OPEN.

### Engineering responsibilities

- Candidate query and eligibility filtering.
- Dispatch run and batch records.
- Notification attempt records.
- Queue jobs and retry/backoff policy.
- Idempotent job processing.
- Assignment acceptance transaction and concurrency guard.
- Timeout handling and next-batch scheduling.
- Admin escalation event.
- Cancellation/withdrawal handling.
- Metrics for dispatch duration, batch response, acceptance and failure.

### Queue design boundary

BullMQ/Redis is a PROPOSED implementation option for asynchronous dispatch, timeout and notification jobs. Final choice must follow technical feasibility review. Do not put all business rules inside queue processors. Persist the dispatch state in PostgreSQL; queue jobs should trigger work, not become the only source of truth.

### Exit criteria

- Competing acceptances result in exactly one winner.
- Duplicate queue delivery does not create duplicate assignments or notifications beyond the idempotency policy.
- Expired batches cannot win after the request has advanced.
- Unavailable, expired, suspended or otherwise ineligible Engineers are excluded according to confirmed rules.
- No-candidate and exhausted-batch outcomes are deterministic and documented.
- Admin escalation is observable.
- Load and concurrency tests cover the expected dispatch pattern.

## 10. Phase 4 — Appointment, notifications and communication events

### Objective

Separate assignment acceptance from appointment confirmation and deliver reliable customer/Engineer notifications.

### Confirmed baseline

- Customer may select ASAP or scheduled service.
- For scheduled service, Customer selects a preferred time window.
- Engineer confirms the selected window.
- Assignment acceptance and appointment confirmation are separate events.

### Included work

- Appointment record and appointment state.
- Customer requested window.
- Engineer confirmation.
- Appointment history.
- Reschedule request capability only after reschedule policy is approved.
- Extend the Phase 1 Notification model with notification templates and event-to-notification mapping.
- Delivery attempt/status logging and retry/idempotency behavior.
- Admin visibility for notification/appointment failures.
- Add approved channels (push, SMS, WhatsApp, email) without merging notification delivery records with OTP challenge records.

### OPEN decisions

- Slot duration and granularity.
- Time zone storage/display policy.
- Engineer counter-proposal behavior.
- Response timeout.
- Reschedule limits and cut-off.
- ASAP scheduling semantics.
- Notification channels (push, SMS, WhatsApp, email) and fallback order.

### Exit criteria

- Assignment acceptance does not automatically imply appointment confirmation.
- Appointment confirmation is persisted and auditable.
- Conflicting appointment confirmations are prevented.
- Notifications are retriable and idempotent.
- Delivery attempts are queryable for operational investigation.

## 11. Phase 5 — Service execution and evidence

### Objective

Support field execution after appointment confirmation.

### Candidate workflow

`TIME_CONFIRMED → ADDRESS_REVEALED → EN_ROUTE → REACHED → IN_PROGRESS → REPAIR_COMPLETED`

The broader state names are working terms from the product checkpoint; exact enum names and transition policy require final contract review.

### Included capabilities

- Controlled address disclosure at the approved stage.
- Engineer En Route action.
- Arrival confirmation by Customer.
- Customer confirmation required before work begins.
- Initial product condition photos/video.
- Service diagnosis and work notes.
- Repair progress and completion.
- Post-service photos/video.
- Audit trail for all actions and evidence.
- Secure media storage and metadata.

### Security requirements

- Do not expose exact Customer address prematurely.
- Engineer can only access data for their assigned request.
- Media access must be authorized and preferably time-limited.
- Record who uploaded evidence, when, and for which request/phase.
- Prevent evidence replacement from silently destroying the original record.

### OPEN decisions

- Service-stage OTP use must reuse the Phase 1 centralized `otp_challenges` model; do not create a separate arrival/service OTP table.
- Confirm the exact OTP trigger(s), including customer/Engineer availability or Service Request confirmation and service-start authorization; define who receives the OTP, who enters/verifies it, and which assignment/request state it authorizes.
- OTP generation, expiry, retry, resend, consumption, invalidation and fallback rules.
- Whether arrival uses OTP, geofence, or both.
- Geofence tolerance and location spoofing controls.
- Required evidence count/type and retention duration.
- Diagnosis taxonomy and whether diagnosis is customer-visible.
- Whether Customer acknowledgement is required at repair completion.

Do not implement OTP or geofence thresholds based only on Stitch prototype assumptions.

## 12. Phase 6 — Spare requirement and Vendor coordination

### Objective

Capture spare requirements without building the full procurement subsystem prematurely.

### Initial boundary

The full spare procurement subsystem is excluded from the initial backend expansion. A minimal spare requirement/status record may be considered only after Product Owner approval.

Possible minimal capability:
- Engineer indicates whether a spare is required.
- Record spare description/reference and request linkage.
- Record a simple status such as `REQUIRED`, `NOT_REQUIRED`, `RESOLVED`, subject to approval.
- Do not reserve stock, create purchase orders, dispatch runners or record warranty procurement until a separate scope is approved.

### Later capabilities (not assumed approved)

- Vendor stock query.
- SKU reservation.
- Approval workflow.
- Runner dispatch.
- QR receipt.
- Stock reservation release.
- OEM warranty tracking.

## 13. Phase 7 — Payment, invoice and settlement

### Confirmed lifecycle rule

A Service Request must not become `COMPLETED` / `ORDER_COMPLETED` until full payment has been successfully recorded.

### Initial boundary

Payment gateway integration is excluded from the initial expansion. The completion gate remains a future business rule and must be represented in the lifecycle design so it cannot be bypassed.

### Later work

- Payment record and reconciliation.
- Payment gateway integration.
- Invoice generation.
- Platform-defined service/part pricing.
- Configurable travel/diagnosis/minimum service/cancellation fees.
- Engineer/platform commission calculation.
- Vendor settlement and payout.
- Refunds/credits and payment failure handling.
- Financial audit trail.

### OPEN decisions

- Whether manual payment recording is included before gateway integration.
- Cash handling and reconciliation.
- Exact fee amounts and fee configuration permissions.
- 80/20 split remains proposed, not a finalized unit-economics decision.
- Payment failure and negative-balance policy.
- Tax/GST invoice requirements.
- Refund/chargeback treatment.

Do not implement financial liability or negative-balance logic without explicit approval.

## 14. Phase 8 — Disputes, ratings, warranty and analytics

### Objective

Add post-completion quality and operational maturity capabilities.

### Candidate capabilities

- Customer dispute intake and Admin handling.
- New linked request for a later issue; never reopen a completed original order.
- Preserve original request reference.
- Evidence, timestamps, notifications and Engineer history for investigation.
- Customer/Engineer rating if reciprocal rating policy is approved.
- Rating moderation and dispatch influence.
- Warranty/revisit workflow.
- Service quality reporting.
- Engineer performance and dispatch fairness reporting.
- SLA and operational dashboards.

### OPEN decisions

- Dispute window and exact duration.
- Incorrect-diagnosis liability and recovery.
- Rating scale, moderation and rating influence.
- Warranty duration and exclusions.
- Multi-engineer job assignment and billing.
- Engineer suspension, license cancellation, appeals and reinstatement.
- Notification evidence retention policy.

## 15. Cross-phase domain boundaries

| Domain | First phase | Notes |
|---|---|---|
| Identity | Phase 1/2 foundations | Central identity; role-specific flows; Customer email OTP or OAuth |
| OTP challenges | Phase 1 foundation; reused later | One purpose-bound table for auth and service workflows |
| Notifications | Phase 1 minimum email OTP delivery; expanded Phase 4 | Separate Notification and delivery-attempt records; never OTP source of truth |
| Customer | Phase 1 | Customer-owned profile and data |
| Address | Phase 1 | Privacy-sensitive |
| Product registration | Phase 1 | At least one photo required; shared file-management capability |
| File management | Phase 1 foundation | Shared metadata/storage/access lifecycle for product photos, issue files and later evidence |
| Service Request | Phase 1 | Initial request creation and history |
| Engineer | Phase 2 | Extend existing partner model |
| Availability | Phase 2 | Manual two-state toggle |
| Assignment | Phase 2 | Manual first; one active assignment |
| Dispatch | Phase 3 | Queue-driven automation |
| Appointment | Phase 4 | Separate from assignment acceptance |
| Execution/evidence | Phase 5 | Reuse centralized OTP and file-management models; service triggers/policies open |
| Spare requirement | Phase 6 | Minimal only if approved |
| Procurement | Later / separate approval | Excluded from initial expansion |
| Payment | Phase 7 | Gateway excluded initially |
| Disputes/ratings | Phase 8 | Policy decisions required |

## 16. Global non-functional requirements

### Security and privacy
- Enforce authentication and authorization on every protected endpoint.
- Enforce Customer ownership and Vendor tenant boundaries server-side.
- Do not trust IDs or role claims supplied in request bodies.
- Mask Customer contact/location information until the approved lifecycle stage.
- Keep secrets out of source control, logs and error responses.
- Validate uploaded file type, size, ownership, purpose, lifecycle status and access permissions.
- Never store or log OTP plaintext; enforce purpose/entity binding, expiry, attempt caps and one-time consumption.
- Do not persist OTP plaintext in Notification records or queue payloads.

### Data integrity
- Use one centralized, purpose-bound OTP challenge store; do not create workflow-specific OTP tables.
- Keep OTP challenge state separate from Notification delivery state.
- Keep file metadata/ownership/associations in PostgreSQL and file bytes in the selected controlled storage layer.
- Use foreign keys and appropriate unique constraints.
- Use transactions for multi-record state changes.
- Preserve historical assignment and state-transition records.
- Use idempotency for externally retried operations.
- Use database-level concurrency protection for assignment winner selection.
- Do not use queue state as the authoritative business record.

### Reliability and observability
- Structured logs with correlation/request identifiers.
- Queue failure visibility and dead-letter/recovery process if a queue is adopted.
- Health checks for database and queue dependencies.
- Metrics for API latency, dispatch, queue delay and notification outcomes.
- No silent swallowing of failures.

### Testing
- Unit tests for domain logic.
- API/e2e tests for endpoint contracts and authorization.
- PostgreSQL-backed integration tests for migrations, constraints and transactions.
- Concurrency tests for assignment.
- Negative tests for cross-Customer and cross-Vendor data access.
- Contract tests against Swagger/OpenAPI.
- Regression tests for existing V0 behavior.

## 17. Definition of Done — applies to every phase

A phase is not complete merely because endpoints return `200 OK`.

A phase is complete only when:
1. Scope and business rules are reviewed.
2. Database migrations are reviewed and tested.
3. DTO validation is implemented.
4. Authorization and ownership are tested.
5. Success and failure responses are documented.
6. Swagger/OpenAPI is updated.
7. Unit and integration tests pass.
8. Relevant concurrency and idempotency cases are tested.
9. Postman collection or equivalent API verification is updated.
10. Logs and operational failure behavior are adequate.
11. No frontend dependency is required to prove backend correctness.
12. Documentation and project status are updated.
13. Known limitations and open decisions are explicitly recorded.

## 18. AI coding-agent operating instructions

Any Codex/Antigravity/AGY session working from this document must:

- Read `AGENTS.md`, the Master Product Specification, the Backend Audit and the relevant phase/API contract before coding.
- Inspect current branch, commit, working tree and existing files before editing.
- Never overwrite user changes or unrelated untracked files.
- Never invent missing requirements; label assumptions and ask for approval where necessary.
- Never run destructive database commands or production migrations without explicit approval.
- Never change ORM, framework, identity architecture or module boundaries as an incidental refactor.
- Create migrations; do not enable TypeORM schema synchronization.
- Inspect existing entities before adding/reusing `otp_challenges`, `notifications`, `notification_delivery_attempts` and `media_assets` models; do not duplicate an existing equivalent.
- Keep OTP challenge persistence, notification delivery tracking and file metadata as separate concerns with explicit relationships.
- Add tests for every new business rule and authorization boundary.
- Keep controllers thin and services/domain logic testable.
- Update Swagger and API examples.
- Report files changed, migrations added, tests executed and results.
- Stop before implementation if the requested work conflicts with an unresolved Product Owner decision.

## 19. Release gates and ownership

Recommended responsibility split:

**Project owner / technical lead**
- Owns architecture and schema review.
- Owns state-machine and assignment correctness.
- Owns manual assignment and automated dispatch design.
- Owns queue architecture and concurrency safeguards.
- Reviews integration and phase acceptance.

**Backend contributor**
- Can own clearly bounded Customer, Address, Product Registration, Service Request and supporting CRUD endpoints.
- Must follow approved API contracts and existing code conventions.
- Must not independently redefine identity, lifecycle, assignment or financial rules.
- Must provide Swagger, tests and Postman evidence for each delivered module.

This split is a work-allocation proposal, not a permission model in the application.

## 20. Current blockers and decision register

| ID | Decision / blocker | Status | Blocks |
|---|---|---|---|
| B-01 | Review and approve Master Product Spec v1.0.1 | REVIEW REQUIRED | All expansion implementation |
| B-02 | Reconcile Product Checkpoint Markdown and DOCX statuses | OPEN DOCUMENTATION TASK | PO-sensitive features |
| B-03 | Confirm current repository/database state after audit commit | REQUIRED INSPECTION | Phase 0/1 schema work |
| B-04 | Customer authentication supports email OTP or OAuth; finalize providers, account linking, OTP limits and sessions | PARTLY CONFIRMED / DETAILS OPEN | Customer auth production readiness |
| B-05 | Engineer credential and identity-linking policy | OPEN | Engineer self-service/acceptance |
| B-06 | Product mandatory fields/taxonomy/serial rules | OPEN | Product registration validation |
| B-07 | Request category, issue taxonomy and required fields | PARTLY OPEN | Service request contract |
| B-08 | Manual assignment permissions and reassignment reasons | DESIGN REQUIRED | Phase 2 |
| B-09 | Dispatch batch/radius/timeout values | OPEN | Production dispatch tuning |
| B-10 | No eligible Engineer / exhausted dispatch behavior | OPEN | Phase 3 final behavior |
| B-11 | Post-escalation dispatch behavior | OPEN | Phase 3 final behavior |
| B-12 | Appointment slots, counter-proposals and rescheduling | OPEN | Phase 4 |
| B-13 | Service OTP purpose/trigger, recipient, verifier, state transition, expiry and geofence relationship | OPEN | Phase 5 |
| B-14 | Diagnosis/quotation workflow | OPEN | Phase 5/7 |
| B-15 | Exact fee values and collection/recording method | OPEN | Phase 7 |
| B-16 | Payment failure and negative balance | OPEN | Phase 7 |
| B-17 | Full spare procurement scope | EXCLUDED INITIALLY | Phase 6+ |
| B-18 | Multi-engineer workflow | OPEN | Future extension |
| B-19 | Incorrect diagnosis liability | OPEN | Phase 8 |
| B-20 | Dispute/rating/warranty policies | OPEN | Phase 8 |
| B-21 | OAuth provider(s), callback configuration and verified-account linking policy | OPEN | Phase 1 authentication |
| B-22 | Email OTP provider, TTL, length, resend/attempt limits and recovery policy | OPEN | Phase 1 authentication |
| B-23 | File storage provider/protocol, size/type limits, scanning and retention/deletion policy | OPEN | Phase 1 file management |
| B-24 | Notification provider/channels, delivery retries and provider status callbacks | OPEN | Phase 1 email OTP / Phase 4 expansion |

## 21. Document change history

| Version | Date | Summary |
|---|---|---|
| 1.0.0-draft | 2026-12-01 | Initial phased backend implementation plan based on Master Product Specification v1.0.1, existing backend audit and Product Checkpoint sources. |
| 1.1.0-draft | 2026-12-01 | Added confirmed Customer email OTP or OAuth authentication alternatives; centralized reusable OTP challenge model; separate Notification and delivery-attempt models; Phase 1 email OTP delivery; service-related OTP reuse in Phase 5; and centralized file-management foundations for product photos, issue attachments and later evidence. Provider, service-trigger, storage and lifecycle details remain explicitly open. |
