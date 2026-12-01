# F1 HELP DESK — PROJECT STATUS

## 1. Document Metadata
- **Last Updated:** 2026-12-01
- **Current Git Branch:** `main`
- **Current Git Commit:** `dbcae16e8fc927699c1fb593be3031f0baee9b98`
- **Audit Scope:** Comprehensive Repository Audit, Documentation Consolidation & Development Baseline (M1.0–M1.5 reconciliation, R0 design review, P0/P1/P2 analysis)
- **Audit Methodology:** Strictly read-only static analysis, source code and contract tracing, test execution verification, schema and migration inspection, and historical decision reconciliation.

---

## 2. Executive Summary
**F1 Help Desk** is an administrative help desk and operational platform designed for Super Admins and location-scoped Admins to manage master configurations, locations, operational staff, vendors, service engineers, inventory, and lifecycle approval requests.

### Where the Project Stands
- **Implementation Reality:** The project possesses a functional foundation across NestJS 12 backend APIs and Next.js 15 frontend console interfaces. Backend unit and integration test suites currently report **10/10 test files passing (101/101 tests)**, and frontend contract suites report **10/10 test suites passing (75/75 tests)**.
- **Overall Readiness:** **NOT PRODUCTION READY.** While basic CRUD operations and isolated unit tests pass, the platform suffers from critical structural flaws that threaten production stability and data integrity.
- **Major Blockers:**
  1. **P0.1 Master Data Vulnerability:** Core discriminator types (`partner_type` and `reference_type`) rely on mutable text strings (`master_data.text`) compared directly in backend application logic. A Super Admin updating a label through the master-data endpoint can break partner creation, engineer association, and status workflows.
  2. **P0.2 Direct Service Engineer Lifecycle Incompleteness:** The status request lifecycle (`requestStatusChange` and `applyApproval`) strictly enforces vendor associations and rejects Direct Service Engineers (`REFERENCE_ADMIN`), preventing operational activation/deactivation.
  3. **P1 Profile & Persistence Defects:** Non-persistent operational profile fields and dropped payload properties across the frontend/backend contract boundary.
  4. **P2 Unverified Neon PostgreSQL Concurrency:** Production concurrency semantics (atomic row locking, schema constraints, and rollback boundaries) remain unverified against live managed PostgreSQL.

---

## 3. Product Overview
- **Purpose:** Centralized operational back-office console for appliance/hardware servicing operations. Manages the operational network (locations, personnel, partners, stock) without mobile or customer ticketing overhead in this repo slice.
- **Target Users:**
  1. **Super Admin:** Global system authority. Manages system configurations, master data lookups, physical locations, operational admins, and global inventory. Approves/rejects partner onboarding and status changes.
  2. **Admin:** Location-scoped operational manager. Manages vendors, direct service engineers, vendor-associated service engineers, and location-scoped inventory. Submits lifecycle status change requests to Super Admin.
- **Main Workflows:**
  1. **Authentication & Role Gateway:** JWT authentication with location scoping for Admins and global access for Super Admins.
  2. **Vendor Onboarding & Approval:** Admin creates Vendor (`PENDING_APPROVAL`) -> Submits Onboarding Request -> Super Admin approves/rejects (`ACTIVE` / `REJECTED`).
  3. **Operational Activation/Deactivation:** Admin submits activation/deactivation request -> Super Admin reviews and resolves within a transactional lock.
  4. **Service Engineer Management:** Onboarding direct engineers (bound to Admin's location) vs vendor engineers (bound to Admin's active vendor).
  5. **Inventory Management:** Admins create and track inventory items tagged to their specific location; Super Admin views and manages inventory globally.
  6. **Configuration & Master Data:** Super Admin controls system keys and lookup taxonomies.

---

## 4. Technology Stack
- **Frontend:**
  - Next.js 15 / React 19 / TypeScript 5.7.3
  - Tailwind CSS v4, `@tailwindcss/postcss`, Radix UI / shadcn/ui primitives, Lucide React
  - Single-page application console under `f1-frontend/app/page.tsx` with dedicated service layer in `f1-frontend/lib/`
  - Test runner: Node test runner executed via `tsx`
- **Backend:**
  - NestJS 12 / TypeScript 5.7.3 / Node.js
  - TypeORM 0.3.20 with `pg` driver
  - PostgreSQL hosted on Neon (Identity `SERIAL` integer primary keys)
  - Security & Auth: `@nestjs/jwt`, `@nestjs/passport`, `passport-jwt`, `bcrypt`
  - API Specification: `@nestjs/swagger` with OpenAPI document generation under `/api/docs`
  - Validation: `class-validator`, `class-transformer` (`whitelist: true, forbidNonWhitelisted: true, transform: true`)
  - Test runner: Vitest 4.1.12 (`vitest run`)
- **Infrastructure & Environment:**
  - Monorepo structure with standalone `backend/` and `f1-frontend/` sub-packages
  - Neon PostgreSQL serverless database driver (`@neon/config`, `@neon/env`)

---

## 5. Architecture Overview
- **Component Layout:**
  - `backend/src/admins`: Operational Admin entities, service, controller, and location scoping guards.
  - `backend/src/super-admins`: Super Admin seed and entity definitions.
  - `backend/src/locations`: Physical operational service centers.
  - `backend/src/partners`: Polymorphic partner entity accommodating both Vendors and Service Engineers via `partner_type_id` and `reference_type_id`.
  - `backend/src/status-requests`: State transition workflow engine managing approvals, rejections, and audit history.
  - `backend/src/inventory`: Location-tagged spare parts, consumables, and accessories.
  - `backend/src/configurations`: Key-value system parameters.
  - `backend/src/master-data`: Taxonomical lookup lists.
- **Data Flow & Boundaries:**
  - All product endpoints are URI-versioned under `/v1/*` (e.g. `/v1/super-admin/*`, `/v1/admin/*`, `/v1/auth/*`).
  - Strict server-side role and location gating via `JwtAuthGuard` and `RolesGuard`.
  - Front-end communicates via strongly-typed `api-client.ts` with no silent fallback to mock data in production mode.

---

## 6. Implementation Progress Table

| Module | Expected Functionality | Actual Status | Evidence | Remaining Work |
| :--- | :--- | :--- | :--- | :--- |
| **Authentication & RBAC** | JWT login, role decoding, location assignment, profile retrieval | **IMPLEMENTED AND VERIFIED** | `auth.service.spec.ts`, `api-client.ts` tests pass | Session refresh, rate-limiting |
| **Locations Management** | Super Admin CRUD for service center locations | **IMPLEMENTED AND VERIFIED** | `locations-service.ts` test pass | Soft-delete cascade handling |
| **Admin Management** | Super Admin creates/manages operational Admins bound to locations | **IMPLEMENTED AND VERIFIED** | `authorization-m1.spec.ts` passes | Inactive admin session revocation |
| **Configurations** | Super Admin key-value settings management | **IMPLEMENTED AND VERIFIED** | `configurations.service.spec.ts` passes | Typed value validators |
| **Master Data** | Taxonomical lookups for types, skills, and categories | **PARTIALLY IMPLEMENTED (VULNERABLE)** | `master-data.service.ts`, `seed-master-data.ts` | P0.1 stable code implementation, transactional seeding |
| **Vendor Onboarding** | Admin creates vendor (`PENDING_APPROVAL`), Super Admin approves | **IMPLEMENTED AND VERIFIED** | `partners.service.spec.ts`, `status-requests.service.spec.ts` | Disconnect from mutable text tokens |
| **Vendor Lifecycle** | Operational activation/deactivation status requests | **IMPLEMENTED AND VERIFIED** | Tested in `partners.service.spec.ts` | Connect to stable codes |
| **Direct Service Engineer** | Admin creates direct engineer; requests status change; Super Admin resolves | **PARTIALLY IMPLEMENTED (BROKEN LIFECYCLE)** | `partners.service.ts:392`, `status-requests.service.ts:181` | P0.2 fix: Direct Engineer lifecycle approval support |
| **Vendor Service Engineer** | Engineer tied to Admin's active Vendor | **IMPLEMENTED AND VERIFIED** | Unit tests pass in Vitest | Connect to stable codes |
| **Status Requests Engine** | Transactional approval/rejection with row locks | **IMPLEMENTED BUT UNVERIFIED IN NEON** | Vitest mocks pass; Neon lock unverified | Multi-user concurrency testing on PostgreSQL |
| **Inventory** | Location-scoped items for Admin, global view for Super Admin | **IMPLEMENTED AND VERIFIED** | `inventory.service.spec.ts` passes | Low-stock threshold alerts |
| **Single-Page UI Console** | Admin & Super Admin dashboard tabs, tables, modals | **IMPLEMENTED BUT NOT VERIFIED E2E** | `f1-frontend/app/page.tsx` exists | End-to-end browser runtime tests |

---

## 7. Completed Work (Independently Verified)
1. **Core Authentication & Role Enforcement:** `backend/src/auth` enforces JWT expiration, password hashing (`bcrypt`), and role checks (`SuperAdmin` vs `Admin`).
2. **Location Scoping:** Admins cannot view or modify data outside their assigned `location_id` (enforced on inventory, partners, and admin listing).
3. **No-Silent-Fallback UI Contract:** Frontend API client (`f1-frontend/lib/api-client.ts`) cleanly throws on 4xx/5xx errors without reverting to fake/mock state.
4. **Global Loading & Notification UI Primitives:** Centralized loading coordinator (`loading-manager.ts`) and reactive status components.
5. **OpenAPI Specification Compliance:** Swagger UI properly mounted at `/api/docs` with valid OpenAPI schema generation.

---

## 8. Partially Completed & Defective Work
1. **P0.1 System Discriminator Tokens:** Core discriminator types (`partner_type`, `reference_type`) are stored with opaque strings (`q7Kf2mZ9xRw4tB6y`, `h3Np8Ld1Qs5Vc2Jw`, `z9Wm4Yt7Bn2kF8xR`, `d6Rq1Ae3Uv9sH5pM`) in `master_data.text`. Update operations on `master_data` can alter these strings, causing application-wide breakage.
2. **P0.2 Direct Engineer Lifecycle Breakage:**
   - In `PartnersService.requestStatusChange()`, line 392 calls `assertEligibleEngineerVendor()`, which immediately rejects direct engineers because they lack a vendor reference.
   - In `StatusRequestsService.applyApproval()`, line 181 explicitly checks `partner.referenceType?.text !== 'd6Rq1Ae3Uv9sH5pM'` and rejects direct engineers.
3. **P1 Profile Persistence:** Form inputs on engineer/vendor creation screens drop certain profile fields or fail to persist optional extended metadata.
4. **Seed Script Concurrency & Atomicity:** `seed-master-data.ts` currently runs unmanaged queries outside an explicit transaction block.

---

## 9. Outstanding Issues Summary
- **P0.1 (Critical):** Master data mutable text tokens break discriminator logic. (Solution designed in R0; awaiting implementation).
- **P0.2 (Critical):** Direct service engineers cannot transition lifecycle states via status requests. (Solution designed in R0; awaiting implementation).
- **P1.1 (High):** Dropped payload fields between UI forms and backend DTOs.
- **P1.2 (High):** Inconsistent profile management and persistence.
- **P2.1 (Medium):** Concurrency race conditions under high-volume status request approvals in serverless Neon PostgreSQL.
- **P2.2 (Medium):** Monolithic frontend file (`f1-frontend/app/page.tsx`, 173KB) creates maintenance friction and high cognitive overhead.

---

## 10. Approved Architectural Decisions
- **D-01 (Identifier Architecture):** Add an immutable internal system identifier (`code varchar(64)`) to `master_data`, distinct from the editable display label (`text`). Backend logic compares `code` exclusively.
- **D-03 (Engineer Lifecycle Architecture):** Direct and Vendor-associated Engineers use the existing status-change request and Super Admin approval mechanism with relationship-specific validation.
- **D-04 (Vendor Deactivation Cascade):** Deactivating a Vendor does not automatically deactivate associated service engineers. Associated engineers retain their operational status, but cannot be assigned to new tasks requiring active vendor backing.

---

## 11. Remediation Status (R0–R4)
- **Phase R0 (Remediation Design & Specifications):** **IN PROGRESS (Specification Complete, Implementation Pending Approval).** P0.1 and P0.2 specifications have been reconciled and verified against source evidence.
- **Phase R1 (P0 Implementation):** **PLANNED.** Pending explicit user approval to begin implementation.
- **Phase R2 (P1 Profile & Persistence Fixes):** **PLANNED.**
- **Phase R3 (P2 Concurrency & Hardening):** **PLANNED.**
- **Phase R4 (Verification & Clean Baseline):** **PLANNED.**

---

## 12. Testing Status
- **Backend Tests:** 10 passed out of 10 test suites (101 unit/integration tests).
- **Frontend Tests:** 10 passed out of 10 test suites (75 service and contract tests).
- **End-to-End Browser Tests:** 0 automated tests (Manual verification only via `demo-script.md`).
- **Database Integration Tests:** Ran against mock repositories; live Neon database transactional verification is pending.

---

## 13. Security and Authorization Status
- Role-based access control is properly enforced via NestJS guards (`JwtAuthGuard`, `RolesGuard`).
- Password hashing is enforced via `bcrypt` with salt rounds.
- Validation pipes enforce `forbidNonWhitelisted: true`, preventing parameter injection on existing endpoints.
- **Gap:** Super Admin update endpoint for `master_data` allows updating `text` which currently mutates business-critical discriminators (to be fixed in P0.1).

---

## 14. Technical Debt
1. **Frontend Architecture:** The main console is concentrated in a single 173KB file (`f1-frontend/app/page.tsx`). It requires decomposition into modular feature components.
2. **Legacy Seed Tokens:** Hardcoded opaque strings in `seed-master-data.ts` require replacement with human-readable display text and stable system codes.
3. **Database Migration Pipeline:** Migrations in `backend/src/migrations/` need strict integration test automation against a clean PostgreSQL container.

---

## 15. Documentation Status
- **Audit Reports (M1.0–M1.5):** Completed and closed.
- **Remediation Plans (R0–R4):** Created and reconciled.
- **Documentation Index:** Re-structured into `docs/00-project-control/` to serve as the unified source of truth.

---

## 16. Production Readiness Assessment
- **Score:** **45 / 100 (Alpha / Development Baseline)**
- **Verdict:** **NOT READY FOR PRODUCTION DEPLOYMENT.**
- **Justification:** P0 issues block core business workflows (service engineer activation), and data integrity is vulnerable to inadvertent master-data edits.

---

## 17. Immediate Priorities
1. Obtain approval and execute **P0.1** (stable codes migration, entity update, service query decoupling, atomic transactional seed).
2. Execute **P0.2** (Direct Engineer lifecycle support in `PartnersService` and `StatusRequestsService`).
3. Verify P0 fixes with focused Vitest suites.
4. Triage and schedule P1 payload persistence issues.

---

## 18. Recommended Next Development Cycle
- **Cycle Goal:** Execute Phase R1 (P0.1 and P0.2 Remediation).
- **Cycle Constraints:** Strict backward compatibility for existing records; zero schema drops; bounded surgical edits.

---

## 19. Known Risks and Dependencies
- **Risk 1:** Managed Neon connection timeouts or connection limits during high-frequency status request locks.
- **Risk 2:** Frontend single-page app regression during component decomposition.
- **Dependency:** Existing database rows must be successfully backfilled with stable codes without duplicate key violations.

---

## 20. Authoritative References
- [F1_BACKEND_CODEX_PLAN.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/F1_BACKEND_CODEX_PLAN.md)
- [M2_PARTNER_LIFECYCLE.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/M2_PARTNER_LIFECYCLE.md)
- [F1-Help-Desk-Remediation-Plan.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/F1-Help-Desk-Remediation-Plan.md)
- [F1-Help-Desk-R0-Technical-Specifications.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/F1-Help-Desk-R0-Technical-Specifications.md)
