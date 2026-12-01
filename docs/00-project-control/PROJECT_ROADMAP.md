# F1 HELP DESK — PROJECT ROADMAP

## Overview
This roadmap establishes the logical execution phases for remediating existing defects, stabilizing the architecture, and reaching production readiness.

---

## Phase 1: Critical Reliability & Data Integrity (R1 — P0 Remediation)
**Goal:** Eliminate architectural vulnerabilities that cause workflow breakage and data corruption.

| ID | Task | Priority | Dependencies | Scope | Acceptance Criteria | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **R1-01** | Add `code` column to `master_data` | **P0** | None | Schema migration & `MasterData` entity | Column added as `varchar(64) nullable`, partial unique index `idx_master_data_code_unique` created. | **READY FOR IMPLEMENTATION** |
| **R1-02** | Atomic backfill of 4 core system codes | **P0** | R1-01 | Migration script verification | Backfill succeeds if and only if each target row matches `COUNT(*) = 1`. Aborts on 0 or >1 matches. | **READY FOR IMPLEMENTATION** |
| **R1-03** | Service & query refactoring for stable codes | **P0** | R1-02 | `PartnersService`, `StatusRequestsService`, `MasterDataService` | Services query by `code` instead of mutable `text`. `code` is immutable in DTO and service layer. | **READY FOR IMPLEMENTATION** |
| **R1-04** | Atomic transactional seed update | **P0** | R1-03 | `seed-master-data.ts` | All 4 codes validated, type checked, and inserted within a single managed transaction; rolls back on conflict. | **READY FOR IMPLEMENTATION** |
| **R1-05** | Direct Engineer status request support | **P0** | R1-03 | `PartnersService.requestStatusChange` | Direct engineers can request activation/deactivation; validates active Admin ownership. | **READY FOR IMPLEMENTATION** |
| **R1-06** | Direct Engineer approval & lock verification | **P0** | R1-05 | `StatusRequestsService.applyApproval` | Super Admin can approve/reject direct engineer requests with relation loading under pessimistic lock. | **READY FOR IMPLEMENTATION** |
| **R1-07** | Unit & integration test verification | **P0** | R1-04, R1-06 | `partners.service.spec.ts`, `status-requests.service.spec.ts` | 100% test pass on updated mock and relation scenarios, including inactive/deleted admin cases. | **PLANNED** |

---

## Phase 2: Form Persistence & Payload Integrity (R2 — P1 Remediation)
**Goal:** Ensure all user input in operational consoles is faithfully persisted without field dropping.

| ID | Task | Priority | Dependencies | Scope | Acceptance Criteria | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **R2-01** | Audit frontend partner form payloads | **P1** | Phase 1 | `f1-frontend/lib/vendors-service.ts`, `engineers-service.ts` | Identify and eliminate all dropped form fields before POST/PATCH. | **PLANNED** |
| **R2-02** | Align backend DTOs and validation rules | **P1** | R2-01 | `CreatePartnerDto`, `UpdatePartnerDto` | Backend accepts all documented profile attributes without validation strip. | **PLANNED** |
| **R2-03** | Engineer profile extended attributes | **P1** | R2-02 | Backend Partner entity & frontend view | Address, email, and skill/category associations render and persist accurately. | **PLANNED** |

---

## Phase 3: PostgreSQL Concurrency & Hardening (R3 — P2 Remediation)
**Goal:** Verify database guarantees, concurrency safety, and transaction boundaries against managed Neon PostgreSQL.

| ID | Task | Priority | Dependencies | Scope | Acceptance Criteria | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **R3-01** | Multi-client approval concurrency tests | **P2** | Phase 1 | E2E test harness | Pessimistic locks prevent race conditions on concurrent approvals. | **PLANNED** |
| **R3-02** | Location scoping audit & leak prevention | **P2** | Phase 1 | Admin controllers & query builders | Comprehensive verification that Admins cannot access other location IDs. | **PLANNED** |
| **R3-03** | Connection pooling & retry resilience | **P2** | None | `data-source.ts` | Graceful retry and timeout handling for serverless Neon cold starts. | **PLANNED** |

---

## Phase 4: Frontend Modularization & Polish (R4)
**Goal:** Transition the frontend from a monolithic prototype to a robust modular architecture.

| ID | Task | Priority | Dependencies | Scope | Acceptance Criteria | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **R4-01** | Decompose `app/page.tsx` into modular feature views | **P2** | Phase 2 | `f1-frontend/app/` | Break 173KB file into discrete modules (`/locations`, `/admins`, `/vendors`, `/engineers`, `/inventory`). | **PLANNED** |
| **R4-02** | Comprehensive E2E browser test automation | **P2** | R4-01 | Playwright / Cypress suite | Automated execution of all scenarios in `docs/demo-script.md`. | **PLANNED** |
