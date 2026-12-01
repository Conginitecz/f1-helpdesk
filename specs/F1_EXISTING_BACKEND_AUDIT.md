# F1 Help Desk — Existing Backend Architecture & Implementation Audit

---

## 1. Document Information

| Attribute | Value |
|---|---|
| **Document Title** | F1 Help Desk — Existing Backend Architecture & Implementation Audit |
| **Version** | `1.0.0-baseline` |
| **Last Updated** | 2026-12-01 |
| **Purpose** | Comprehensive, evidence-backed technical audit describing **what currently exists** in the F1 Help Desk backend, reconciling historical audits (`M1.0–M1.5`, `R0`, `Phase 0–0.6`) with fresh source inspection, build/lint verification, and test execution. |
| **Git Baseline Inspected** | Branch `main`, Commit `dbcae16e8fc927699c1fb593be3031f0baee9b98` |
| **Related Documents** | - [Master Product Specification](./F1_PRODUCT_MASTER_SPEC.md)<br>- [Root AI Agent Operating Contract](../AGENTS.md)<br>- [Project Status](../docs/00-project-control/PROJECT_STATUS.md)<br>- [Remediation Plan](../docs/F1-Help-Desk-Remediation-Plan.md)<br>- [R0 Technical Specifications](../docs/F1-Help-Desk-R0-Technical-Specifications.md)<br>- [Prisma 7 Compatibility Check](./typeorm-to-prisma-migration/phase-0.6-compatibility-check.md) |

> **Strict Factuality Notice:** Every symbol, file path, line reference, version, endpoint, defect, and test count below reflects direct source inspection and command outputs observed on 2026-12-01. Proposed fixes or future architectures are strictly separated from existing implementation.

---

## 2. Executive Summary

The F1 Help Desk backend is a **NestJS 12 / TypeScript 6 / TypeORM 1.1.2 / PostgreSQL (Neon)** REST API implementing the **V0 Administrative & Operational Dashboard** slice (Super Admin and location-scoped Admin operations) across **9 domain feature modules**, **8 relational tables**, and **35 HTTP operations** (`GET /` health + 34 `/v1/*` endpoints documented via Swagger/OpenAPI).

### Key Audit Conclusions
1. **Authorization & Tenancy Foundation (`VERIFIED`):** Authentication (`POST /v1/auth/login`), Bearer JWT verification (`JwtAuthGuard`), role enforcement (`RolesGuard`), and strict `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`) are properly enforced server-side. Admin ownership (`createdByAdmin`) and location isolation (`location_id`) are enforced in services.
2. **Build & Unit Test Baseline (`VERIFIED`):** `nest build` passes (exit 0); `oxlint src/ test/` reports 0 errors and 1 pre-existing warning (`auth.service.ts:108`); `vitest run` passes **10/10 files, 101/101 tests**. However, **100% of service tests mock TypeORM repositories and `DataSource`** — **zero automated PostgreSQL-backed integration tests exist**.
3. **Confirmed Critical Defects (`VERIFIED`):**
   - **P0.1 Master Data Vulnerability:** `PartnersService` (`partners.service.ts:17-25`) and `StatusRequestsService` (`status-requests.service.ts:154, 181`) hardcode 4 opaque strings matched against mutable `master_data.text` (`q7Kf2mZ9xRw4tB6y`, `h3Np8Ld1Qs5Vc2Jw`, `z9Wm4Yt7Bn2kF8xR`, `d6Rq1Ae3Uv9sH5pM`). Editing those rows via `PATCH /v1/super-admin/master-data/:id` breaks partner and workflow classification.
   - **P0.2 Direct Engineer Lifecycle Defect:** `PartnersService.requestStatusChange()` (`partners.service.ts:392`) and `StatusRequestsService.applyApproval()` (`status-requests.service.ts:181-194`) unconditionally require a Vendor reference (`d6Rq1Ae3Uv9sH5pM`), blocking Direct Engineers (`reference_type = admin`) from using status requests (violates [BR-07](./F1_PRODUCT_MASTER_SPEC.md#22-business-rules-register) / `D-03`).
4. **Confirmed Contract & Configuration Defects (`VERIFIED`):**
   - `PartnersController.activate` / `deactivate` (`partners.controller.ts:44-60`) remain registered in HTTP/OpenAPI as `200 OK` routes, yet `PartnersService.setActive()` (`partners.service.ts:470-474`) unconditionally throws `400 BadRequestException`.
   - `ConfigurationsService` (`configurations.service.ts:9-13`) restricts creates and updates to 3 hardcoded keys (`session_idle_timeout_minutes`, `max_vendor_attachment_mb`, `default_timezone`), rejecting the seeded `min_service_charge` key.
   - Multiple frontend services drop fields (`skill_id`, `category_id`, `type_id`, rejection `feedback`, custom vendor status reason) or perform in-memory-only edits (`vendors-service.ts`, `engineers-service.ts`, `admin-service.ts`) lacking backend PATCH routes.
5. **Documentation Drift Discovered (`VERIFIED`):** `PROJECT_STATUS.md` lists backend TypeORM as `0.3.20` and backend TypeScript as `5.7.3`; verified `backend/package-lock.json` proves **TypeORM `1.1.2`** and **TypeScript `6.0.3`**.

---

## 3. Repository Overview

| Area | Path | Purpose |
|---|---|---|
| **Repository Root** | `/` | Monorepo root containing governance (`AGENTS.md`, `.spec-driven.yml`), docs, specs, backend, and frontend |
| **Backend Root** | `backend/` | NestJS 12 REST API, TypeORM entities, migrations, seeds, OpenAPI specs, Vitest unit/e2e configs |
| **Frontend Root** | `f1-frontend/` | Next.js 16.4.0 / React 19 Admin & Super Admin SPA (`app/page.tsx` + `lib/` + `test/`) |
| **Authoritative Governance & Context** | `docs/00-project-control/`, `docs/agent-context/`, `docs/` | Project status, roadmap, agent context, R0 remediation specs, Stitch designs (`docs/design/`) |
| **Specifications & Audits** | `specs/` | `CONTEXT.md`, `admin-dashboard-navigation-audit/`, `typeorm-to-prisma-migration/`, and these two master documents |

### Git Baseline at Audit Time
- **Commit:** `dbcae16e8fc927699c1fb593be3031f0baee9b98` (`main`)
- **Pre-existing Untracked Directories (preserved untouched):** `docs/00-project-control/`, `docs/F1-Help-Desk-R0-Technical-Specifications.md`, `docs/F1-Help-Desk-Remediation-Plan.md`, `docs/README.md`, `specs/typeorm-to-prisma-migration/`
- **Modified Tracked Files before Audit:** None (clean tracked tree prior to writing these two documents).

---

## 4. Existing Technology Stack

All backend versions below are **VERIFIED** directly from `backend/package.json` and `backend/package-lock.json`; frontend versions from `f1-frontend/package.json`.

| Component | Package / Tool | Declared / Locked Version | Notes |
|---|---|---|---|
| **Runtime** | Node.js / npm | `v22.22.2` / `10.9.7` | Verified via `node -v; npm -v` |
| **Framework** | `@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express` | `^12.0.1` (locked `12.1.2`) | Modular DI + Express adapter |
| **Language** | `typescript` (backend) | `^6.0.2` (locked `6.0.3`) | ESM `"type": "module"`, `"module": "nodenext"`, `"target": "ES2023"` |
| **ORM** | `typeorm` + `@nestjs/typeorm` | `typeorm ^1.1.2` (`1.1.2`), `@nestjs/typeorm ^12.0.2` (`12.0.2`) | **Note:** `PROJECT_STATUS.md` & `testing-and-quality.md` erroneously state `0.3.20` |
| **DB Driver** | `pg` | `^8.23.1` (locked `8.23.1`) | Connects to Neon PostgreSQL via `DATABASE_URL_UNPOOLED` |
| **Authentication** | `@nestjs/jwt`, `bcryptjs` | `@nestjs/jwt ^12.0.2` (`12.0.2`), `bcryptjs ^3.0.3` (`3.0.3`) | Custom `JwtAuthGuard` (does **not** install `@nestjs/passport` despite `PROJECT_STATUS.md` mention) |
| **Validation** | `class-validator`, `class-transformer` | `^0.15.1` (`0.15.1`), `^0.5.1` (`0.5.1`) | Global `ValidationPipe` |
| **OpenAPI / Swagger** | `@nestjs/swagger` + CLI plugin | `^12.0.3` (`12.0.3`) | Mounted at `/api/docs` & `/api/docs-json` |
| **Testing / Lint** | `vitest`, `supertest`, `oxlint`, `tsx` | `vitest ^4.1.2` (`4.1.11`), `oxlint ^1.58.0` (`1.87.0`), `tsx ^4.23.15` | Unit + OpenAPI + metadata + e2e config |
| **Neon Tooling** | `@neon/config`, `@neon/env` | `^1.8.4`, `^1.5.1` | Listed in `backend/package.json` dependencies |
| **Frontend Stack** | `next`, `react`, `typescript`, `tailwindcss` | `next 16.4.0`, `react ^19`, `ts 5.7.3`, `tailwind ^4.3.3` | `next.config.mjs` sets `typescript.ignoreBuildErrors: true` |

---

## 5. Existing Architecture

### 5.1 Application Bootstrap (`backend/src/main.ts` & `configure-app.ts`)
- **Env Fail-Fast (`main.ts:9-17`):** Throws immediately on boot if `DATABASE_URL_UNPOOLED`, `JWT_SECRET`, or `CORS_ALLOWED_ORIGINS` is unset.
- **CORS (`configure-app.ts:26-33`):** Parses semicolon-separated `CORS_ALLOWED_ORIGINS`, enables `GET, HEAD, PUT, PATCH, POST, DELETE, OPTIONS` with `Authorization`, `Content-Type`, and `credentials: true`.
- **Validation (`configure-app.ts:35-37`):** Global `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`.
- **Versioning (`configure-app.ts:38-42`):** `VersioningType.URI` with prefix `'v'` and `defaultVersion: '1'` -> all product routes reside under `/v1/*`; `AppController` uses `VERSION_NEUTRAL` for root `GET /`.
- **Swagger (`configure-app.ts:45-87`):** Enabled when `SWAGGER_ENABLED=true|1` or `NODE_ENV !== 'production'`. Serves UI at `/api/docs` and JSON at `/api/docs-json` with Bearer scheme `'bearer'`.
- **DB Health Log (`main.ts:34-35`):** Retrieves TypeORM `DataSource` and logs `isInitialized`.

### 5.2 Module, Controller, Service, DTO, Guard & Exception Patterns
- **Module Architecture (`app.module.ts:15-40`):** Registers `TypeOrmModule.forRoot({ type: 'postgres', url: process.env.DATABASE_URL_UNPOOLED, ssl: { rejectUnauthorized: true }, autoLoadEntities: true, synchronize: false })` and 9 feature modules (`AuthModule`, `AdminsModule`, `SuperAdminsModule`, `PartnersModule`, `LocationsModule`, `MasterDataModule`, `InventoryModule`, `ConfigurationsModule`, `StatusRequestsModule`).
- **Controllers:** Thin HTTP handlers strictly using `@UseGuards(JwtAuthGuard, RolesGuard)` and `@Roles(...)` (except public `AppController` and `AuthController` `login`/`logout`, plus `@UseGuards(JwtAuthGuard)` on `GET /v1/auth/me`). **Zero TypeORM imports exist in any controller or DTO.**
- **Services:** All repository queries, `@InjectRepository(...)`, `DataSource` transactions, ownership predicates, and response whitelisting (`toResponse()`) reside exclusively inside `@Injectable()` services.
- **Guards & Decorators:** `JwtAuthGuard` (`auth/jwt-auth.guard.ts`), `RolesGuard` (`auth/roles.guard.ts`), `@Roles()` (`auth/roles.decorator.ts`), `@CurrentUser()` (`auth/current-user.decorator.ts`), plus Swagger decorators (`openapi/swagger.decorators.ts`).
- **Interceptors:** **None** (`VERIFIED` — no custom NestJS interceptors exist; global transforms happen via `ValidationPipe` and service `toResponse()` mappers).
- **Exception Handling:** Uses standard NestJS exceptions (`BadRequestException`, `UnauthorizedException`, `ForbiddenException`, `NotFoundException`, `ConflictException`) yielding `HttpErrorDto` shapes; no custom global `@Catch()` exception filter is registered.

---

## 6. Database Architecture

### 6.1 Database Engine & Configuration
- **Engine:** PostgreSQL on Neon (`backend/src/data-source.ts:10-18`, `backend/src/app.module.ts:17-27`).
- **Schema Policy:** `synchronize: false`; managed solely via TypeORM migrations stored in `migrations` table.
- **Primary Keys:** Integer `SERIAL` PKs on all 8 tables (no UUIDs).

### 6.2 Entity & Table Schema Inventory (`VERIFIED`)

1. **`super_admins`** ([super-admins.entity.ts](../backend/src/super-admins/super-admins.entity.ts)): `id` SERIAL PK, `email` VARCHAR UNIQUE NOT NULL, `username` VARCHAR UNIQUE NOT NULL, `password_hash` VARCHAR NOT NULL, `first_name` VARCHAR NOT NULL, `last_name` VARCHAR NOT NULL, `is_active` BOOLEAN DEFAULT true, `is_deleted` BOOLEAN DEFAULT false, `created_at` TIMESTAMP, `updated_at` TIMESTAMP.
2. **`locations`** ([locations.entity.ts](../backend/src/locations/locations.entity.ts)): `id` SERIAL PK, `name` VARCHAR NOT NULL (duplicate names allowed), `is_active` BOOLEAN DEFAULT true, `created_at` TIMESTAMP, `updated_at` TIMESTAMP.
3. **`admins`** ([admins.entity.ts](../backend/src/admins/admins.entity.ts)): `id` SERIAL PK, `email` VARCHAR UNIQUE NOT NULL, `username` VARCHAR UNIQUE NOT NULL, `password_hash` VARCHAR NOT NULL, `first_name` VARCHAR NOT NULL, `last_name` VARCHAR NOT NULL, `phone_number` VARCHAR NOT NULL, `location_id` INTEGER NOT NULL FK -> `locations.id` (`ON DELETE NO ACTION`), `address` TEXT NOT NULL, `is_active` BOOLEAN DEFAULT true, `is_deleted` BOOLEAN DEFAULT false, `created_by_super_admin_id` INTEGER NULLABLE FK -> `super_admins.id`, `created_at` TIMESTAMP, `updated_at` TIMESTAMP.
4. **`master_data`** ([master-data.entity.ts](../backend/src/master-data/master-data.entity.ts)): `id` SERIAL PK, `type` VARCHAR NOT NULL, `text` VARCHAR NOT NULL, `is_active` BOOLEAN DEFAULT true, `created_at` TIMESTAMP, `updated_at` TIMESTAMP. *(Note: No DB unique constraint on `(type, text)` and no `code` column yet.)*
5. **`configurations`** ([configurations.entity.ts](../backend/src/configurations/configurations.entity.ts)): `id` SERIAL PK, `config_key` VARCHAR UNIQUE NOT NULL, `config_value` VARCHAR NOT NULL, `description` VARCHAR NULLABLE, `updated_by_super_admin_id` INTEGER NULLABLE FK -> `super_admins.id`, `updated_at` TIMESTAMP.
6. **`inventory_items`** ([inventory.entity.ts](../backend/src/inventory/inventory.entity.ts)): `id` SERIAL PK, `name` VARCHAR NOT NULL, `type_id` INTEGER NULLABLE FK -> `master_data.id`, `category_id` INTEGER NULLABLE FK -> `master_data.id`, `units` INTEGER DEFAULT 0, `price_per_unit` NUMERIC(10,2) NOT NULL, `tax_applicable` BOOLEAN DEFAULT false, `tax_percentage` NUMERIC(5,2) NULLABLE, `location_id` INTEGER NOT NULL FK -> `locations.id`, `created_by_admin_id` INTEGER NULLABLE FK -> `admins.id`, `created_by_super_admin_id` INTEGER NULLABLE FK -> `super_admins.id`, `is_active` BOOLEAN DEFAULT true, `created_at` TIMESTAMP, `updated_at` TIMESTAMP.
7. **`partners`** ([partners.entity.ts](../backend/src/partners/partners.entity.ts)): `id` SERIAL PK, `partner_type_id` INTEGER NOT NULL FK -> `master_data.id`, `name` VARCHAR NOT NULL, `phone_number` VARCHAR NOT NULL, `email` VARCHAR NULLABLE, `address` TEXT NULLABLE, `skill_id` INTEGER NULLABLE FK -> `master_data.id`, `category_id` INTEGER NULLABLE FK -> `master_data.id`, `reference_type_id` INTEGER NULLABLE FK -> `master_data.id`, `reference_id` INTEGER NULLABLE (**polymorphic**, no DB FK — points to `admins.id` or `partners.id`), `is_active` BOOLEAN DEFAULT true, `lifecycle_status` VARCHAR NULLABLE (`PENDING_APPROVAL` / `ACTIVE` / `INACTIVE` / `REJECTED`), `is_deleted` BOOLEAN DEFAULT false, `created_by_admin_id` INTEGER NOT NULL FK -> `admins.id`, `created_at` TIMESTAMP, `updated_at` TIMESTAMP.
8. **`status_change_requests`** ([status-requests.entity.ts](../backend/src/status-requests/status-requests.entity.ts)): `id` SERIAL PK, `entity_type` VARCHAR NOT NULL, `entity_id` INTEGER NOT NULL (**polymorphic**, no DB FK — currently points to `partners.id`), `requested_action` VARCHAR NOT NULL, `request_type` VARCHAR NULLABLE (`StatusRequestType` enum), `requested_by_admin_id` INTEGER NOT NULL FK -> `admins.id`, `status` VARCHAR DEFAULT `'pending'`, `reason` VARCHAR NULLABLE, `resolved_by_super_admin_id` INTEGER NULLABLE FK -> `super_admins.id`, `created_at` TIMESTAMP, `resolved_at` TIMESTAMP NULLABLE.
   - **Partial Unique Index:** `UQ_status_requests_pending_target_type` on `(entity_type, entity_id, request_type) WHERE status = 'pending' AND request_type IS NOT NULL`.

### 6.3 Entity Relationship Diagram (`VERIFIED`)

```mermaid
erDiagram
    super_admins ||--o{ admins : "creates (created_by_super_admin_id)"
    locations ||--o{ admins : "assigned (location_id)"
    super_admins ||--o{ configurations : "updates (updated_by_super_admin_id)"
    locations ||--o{ inventory_items : "stocks (location_id)"
    master_data ||--o{ inventory_items : "type_id / category_id"
    admins ||--o{ inventory_items : "created_by_admin_id"
    super_admins ||--o{ inventory_items : "created_by_super_admin_id"
    master_data ||--o{ partners : "partner_type_id / skill_id / category_id / reference_type_id"
    admins ||--o{ partners : "owns (created_by_admin_id)"
    admins ||--o{ status_change_requests : "submits (requested_by_admin_id)"
    super_admins ||--o{ status_change_requests : "resolves (resolved_by_super_admin_id)"
    partners }o..o{ partners : "polymorphic reference_id (no DB FK)"
    admins }o..o{ partners : "polymorphic reference_id (no DB FK)"
    partners ||..o{ status_change_requests : "polymorphic entity_id (no DB FK)"
```

### 6.4 Migrations & Seeds (`VERIFIED`)
- **Migrations (`backend/src/migrations/`):**
  1. `1791477876792-InitCoreSchema.ts`: Creates `locations`, `super_admins`, `admins`, `master_data` + admin FKs.
  2. `1791479985733-M4PartnerInventory.ts`: Creates `configurations`, `inventory_items`, `status_change_requests`, `partners` + 13 FKs.
  3. `1791481000000-AddPartnerLifecycleStatus.ts`: Adds `partners.lifecycle_status` (`varchar` nullable).
  4. `1791482000000-AddStatusRequestModelFoundation.ts`: Adds `status_change_requests.request_type`, `reason`, and partial unique index `UQ_status_requests_pending_target_type`.
- **Seed Scripts (`backend/src/scripts/`):**
  1. `seed-super-admin.ts`: Idempotently inserts 1 `super_admins` row (`bcryptjs` cost 10) from `SEED_SUPER_ADMIN_EMAIL`/`SEED_SUPER_ADMIN_PASSWORD`.
  2. `seed-master-data.ts`: Idempotently inserts 7 rows (non-transactional loop) — 2 `partner_type` (`q7Kf2mZ9xRw4tB6y`, `h3Np8Ld1Qs5Vc2Jw`), 2 `reference_type` (`z9Wm4Yt7Bn2kF8xR`, `d6Rq1Ae3Uv9sH5pM`), 3 `inventory_type` (`Spare part`, `Consumable`, `Accessory`).
  3. `seed-configurations.ts`: Idempotently inserts `('min_service_charge', '500')` (`ON CONFLICT DO NOTHING`).

---

## 7. Authentication and Authorization

- **JWT Strategy (`auth/auth.module.ts`, `auth/jwt-auth.guard.ts`):** Uses `@nestjs/jwt` globally configured from `JWT_SECRET` and `JWT_EXPIRES_IN`. `JwtAuthGuard` extracts `Authorization: Bearer <token>`, verifies signature/expiry via `jwtService.verifyAsync`, and binds `{ userId: payload.sub, role: payload.role }` (`AuthenticatedUser`) onto `request.user`.
- **Password Hashing (`admins/admins.service.ts:98`, `auth/auth.service.ts:107`):** `bcryptjs` with cost factor 10.
- **Role Boundaries (`auth/roles.enum.ts`, `auth/roles.guard.ts`):** `Role.SUPER_ADMIN = 'super_admin'`, `Role.ADMIN = 'admin'`. `RolesGuard` inspects `@Roles(...)` metadata via Nest `Reflector`; throws `403 ForbiddenException('Insufficient role')` on mismatch.
- **Ownership & Location Isolation:** Services never trust client-provided owner or admin location IDs:
  - `AdminsService.create()` derives `created_by_super_admin_id` from JWT.
  - `InventoryService.findForAdmin()` and `createForAdmin()` query the calling Admin's `location.id` from DB and override/ignore client `location_id`.
  - `PartnersService` scopes all Admin reads, vendor-engineer creation, and status requests to `createdByAdmin: { id: adminId }` (and owned vendors' `referenceId`).
  - `StatusRequestsService.findForAdmin()` filters strictly by `requestedByAdmin: { id: adminId }`.

---

## 8. Existing Backend Modules

| Module | Files | Entities | Controllers / Services | DB Interaction Patterns | Unit Tests | Key Limitations / Defects |
|---|---|---|---|---|---|---|
| **Root (`App`)** | `app.module.ts`, `app.controller.ts`, `app.service.ts` | None | `AppController`, `AppService` | Root TypeORM config | `app.controller.spec.ts` (1 test) | Unversioned health probe returns static string (no DB ping). |
| **Auth** | `auth/*` (8 source files + spec) | Uses `SuperAdmin`, `Admin` | `AuthController`, `AuthService`, `JwtAuthGuard`, `RolesGuard` | `findOne` by `email` (login), `findOne` with `location` relation (`getMe`) | `auth.service.spec.ts` (4 tests), `authorization-m1.spec.ts` | No password reset, no token revocation denylist, unused `error` var warning (`L108`). |
| **SuperAdmins** | `super-admins/super-admins.module.ts`, `.entity.ts` | `SuperAdmin` | None (entity/seed only) | Queried by `AuthService` & seed script | Indirect (`auth.service.spec.ts`) | No CRUD endpoints (by design). |
| **Locations** | `locations/*` (5 source files) | `Location` | `LocationsController`, `LocationsService` | Simple `find`, `findOne`, `create`, `save` | None dedicated (covered in OpenAPI & M1 auth spec) | No delete route; duplicate location names permitted; no service unit spec. |
| **Admins** | `admins/*` (5 source files) | `Admin` (uses `Location`) | `AdminsController`, `AdminsService` | Uniqueness pre-checks + `23505` catch, relation selects excluding `passwordHash` | Metadata check in `authorization-m1.spec.ts` | **No `AdminsService` unit test**, no `PATCH /admins/:id` profile update endpoint (P1.3), no session invalidation on deactivate. |
| **MasterData** | `master-data/*` (5 source files + spec) | `MasterData` | `MasterDataController`, `AdminMasterDataController`, `MasterDataService` | `find`, QueryBuilder `LOWER()` duplicate check (`L72-81`) | `master-data.service.spec.ts` (1 test) | **P0.1:** No `code` column; Super Admin can rename critical discriminator `text`; no DB unique constraint on `(type,text)`. |
| **Configurations** | `configurations/*` (6 source files + spec) | `Configuration` | `ConfigurationsController`, `ConfigurationsService` | `find`, `findOne({ where: { configKey } })`, `save` with `@RelationId` | `configurations.service.spec.ts` (10 tests) | Hardcoded 3-key allowlist blocks seeded `min_service_charge`; no runtime enforcement or history. |
| **Inventory** | `inventory/*` (6 source files + spec) | `InventoryItem` (uses `Location`, `MasterData`, `Admin`) | `InventoryController`, `AdminInventoryController`, `InventoryService` | Multi-relation `find`/`findOne`, decimal fields as `string`, re-fetch after create | `inventory.service.spec.ts` (4 tests) | No single-item `GET /:id`; no stock ledger; Admins share location stock; `update` lacks SuperAdmin re-load of relations if unmodified. |
| **Partners** | `partners/*` (9 source files + spec) | `Partner` (uses `MasterData`, `StatusChangeRequest`) | `PartnersController`, `AdminPartnersController`, `PartnersService` | Atomic `dataSource.transaction` on Vendor create (`L200-242`), multi-query `findForAdmin`, hardcoded opaque codes (`L17-25`) | `partners.service.spec.ts` (46 tests) | **P0.1** mutable text tokens; **P0.2** Direct Engineer requests rejected (`L392`); deprecated dead DTOs (`CreatePartnerDto`, `RequestStatusChangeDto`); no profile PATCH routes; `setActive` throws 400. |
| **StatusRequests** | `status-requests/*` (7 source files + spec) | `StatusChangeRequest` (uses `Partner`, `SuperAdmin`) | `StatusRequestsController`, `AdminStatusRequestsController`, `StatusRequestsService` | `dataSource.transaction` + `pessimistic_write` locks (`L91, 109, 190`), separated relation fetch to avoid outer-join `FOR UPDATE` error (`L117-125`) | `status-requests.service.spec.ts` (19 tests), `request-types.spec.ts` (3 tests) | **P0.1** hardcoded text tokens (`L154, 181`); **P0.2** rejects Direct Engineers (`L181`); **P1.6** no `decision_feedback` column or reject body. |

---

## 9. Complete API Inventory

Verification of `openapi.spec.ts:113` confirms **35 HTTP operations** across 14 controllers (`1` unversioned health route + `34` versioned `/v1/*` routes). Note: Ownership checks marked "Service" are enforced inside NestJS service methods.

| # | Method | Route | Controller | Auth & Roles | Ownership / Scope | Request DTO & Validation | Response & DB Effects | Tests / Status |
|---|---|---|---|---|---|---|---|---|
| 1 | `GET` | `/` | `AppController` | Public (`VERSION_NEUTRAL`) | None | None | `string` (`"Hello World!"`); no DB query | `app.controller.spec.ts` / **VERIFIED** |
| 2 | `POST` | `/v1/auth/login` | `AuthController` | Public | Checks `super_admins` then `admins`; blocks `!isActive \|\| isDeleted` | `LoginDto` (`email`, non-empty `password`) | `LoginResultDto` (`201`/`200` Nest default POST returns `201`, Swagger marks `@ApiOkResponse`) | `openapi.spec.ts` / **VERIFIED** *(Note HTTP 201 vs 200 Swagger annotation)* |
| 3 | `POST` | `/v1/auth/logout` | `AuthController` | Public | Stateless ack | None | `LogoutResultDto` (`{ message: 'Logged out' }`); no DB effect | `openapi.spec.ts` / **VERIFIED** |
| 4 | `GET` | `/v1/auth/me` | `AuthController` | `JwtAuthGuard` (Any authenticated role) | Self (`user.userId`, `user.role`) | None | `MeResponseDto` (`location_id`/`location_name` for Admin, `null` for SuperAdmin); 404 if missing | `auth.service.spec.ts` (4 tests) / **VERIFIED** |
| 5 | `GET` | `/v1/super-admin/admins` | `AdminsController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | Global | None | `AdminResponseDto[]` (whitelisted, excludes `password_hash`); `admins` read | `authorization-m1.spec.ts` / **PARTIAL** (no service unit test) |
| 6 | `POST` | `/v1/super-admin/admins` | `AdminsController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | `created_by_super_admin_id` from JWT | `CreateAdminDto` (email, username, password, names, phone, address, `location_id`) | `AdminResponseDto` (201); 400 inactive/missing location; 409 duplicate email/username | `authorization-m1.spec.ts` / **PARTIAL** (no service unit test) |
| 7 | `PATCH` | `/v1/super-admin/admins/:id/activate` | `AdminsController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | Global | Param `id` (`ParseIntPipe`) | `AdminResponseDto`; sets `is_active = true` (no-op if already true); 404 | `authorization-m1.spec.ts` / **PARTIAL** |
| 8 | `PATCH` | `/v1/super-admin/admins/:id/deactivate` | `AdminsController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | Global | Param `id` (`ParseIntPipe`) | `AdminResponseDto`; sets `is_active = false`; 404 | `authorization-m1.spec.ts` / **PARTIAL** |
| 9 | `GET` | `/v1/super-admin/locations` | `LocationsController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | Global | None | `LocationResponseDto[]`; reads `locations` ordered by `id ASC` | `authorization-m1.spec.ts` / **PARTIAL** |
| 10 | `POST` | `/v1/super-admin/locations` | `LocationsController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | Global | `CreateLocationDto` (`name` required; duplicates allowed) | `LocationResponseDto` (201); inserts `locations` (`is_active=true`) | `authorization-m1.spec.ts` / **PARTIAL** |
| 11 | `PATCH` | `/v1/super-admin/locations/:id` | `LocationsController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | Global | Param `id`, `UpdateLocationDto` (`name?`, `is_active?`) | `LocationResponseDto`; 404 if missing | `authorization-m1.spec.ts` / **PARTIAL** |
| 12 | `GET` | `/v1/super-admin/master-data` | `MasterDataController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | Global | Query `type?` | `MasterDataResponseDto[]`; reads `master_data` | `authorization-m1.spec.ts` / **PARTIAL** |
| 13 | `POST` | `/v1/super-admin/master-data` | `MasterDataController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | Global | `CreateMasterDataDto` (`type` in 6-item enum, trimmed `text` <=255) | `MasterDataResponseDto` (201); 409 case-insensitive duplicate `(type, text)` | `authorization-m1.spec.ts` / **PARTIAL** (vulnerable per P0.1/P2.3) |
| 14 | `PATCH` | `/v1/super-admin/master-data/:id` | `MasterDataController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | Global | Param `id`, `UpdateMasterDataDto` (`text` <=255) | `MasterDataResponseDto`; 404/409; **DEFECTIVE P0.1** allows mutating discriminator `text` | `authorization-m1.spec.ts` / **DEFECTIVE** (P0.1) |
| 15 | `GET` | `/v1/admin/master-data` | `AdminMasterDataController` | `JwtAuthGuard` + `Roles(ADMIN)` | Active rows only (`is_active=true`) | Query `type?` | `MasterDataResponseDto[]` | `master-data.service.spec.ts` (1 test) / **VERIFIED** |
| 16 | `GET` | `/v1/super-admin/config` | `ConfigurationsController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | Global | None | `ConfigurationResponseDto[]` ordered by `config_key ASC` | `authorization-m1.spec.ts` / **VERIFIED** |
| 17 | `POST` | `/v1/super-admin/config` | `ConfigurationsController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | `updated_by_super_admin_id` from JWT | `CreateConfigurationDto` (`key` regex `[a-z0-9_]+`, `value`, `description?`) | `ConfigurationResponseDto` (201); 400 if key not in 3-key allowlist; 409 duplicate | `configurations.service.spec.ts` / **PARTIAL** (rejects `min_service_charge`) |
| 18 | `PATCH` | `/v1/super-admin/config/:key` | `ConfigurationsController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | `updated_by_super_admin_id` from JWT | Param `key`, `UpdateConfigurationDto` (`config_value`) | `ConfigurationResponseDto`; 400 if not in 3-key allowlist; 404 if missing | `configurations.service.spec.ts` / **PARTIAL** (rejects `min_service_charge`) |
| 19 | `GET` | `/v1/super-admin/inventory` | `InventoryController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | Global (optional filter) | Query `location_id?` (`ParseIntPipe optional`) | `InventoryResponseDto[]` (`price_per_unit` & `tax_percentage` strings + `location_name`) | `authorization-m1.spec.ts` / **PARTIAL** |
| 20 | `POST` | `/v1/super-admin/inventory` | `InventoryController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | Global (`location_id` required in service) | `CreateInventoryDto` (decimal regex strings, optional `type_id`, `category_id`) | `InventoryResponseDto` (201); validates active location & master_data types | `inventory.service.spec.ts` / **VERIFIED** |
| 21 | `PATCH` | `/v1/super-admin/inventory/:id` | `InventoryController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | Global | Param `id`, `UpdateInventoryDto` | `InventoryResponseDto`; clears `tax_percentage` if `tax_applicable=false` | `authorization-m1.spec.ts` / **PARTIAL** (no unit spec for `update`) |
| 22 | `GET` | `/v1/admin/inventory` | `AdminInventoryController` | `JwtAuthGuard` + `Roles(ADMIN)` | Server-derived `admin.location.id` | None | `InventoryResponseDto[]` scoped to Admin's assigned location | `inventory.service.spec.ts` / **VERIFIED** |
| 23 | `POST` | `/v1/admin/inventory` | `AdminInventoryController` | `JwtAuthGuard` + `Roles(ADMIN)` | Server-derived `admin.location.id`, `created_by_admin_id` from JWT | `CreateInventoryDto` (client `location_id` ignored) | `InventoryResponseDto` (201) | `inventory.service.spec.ts` / **VERIFIED** |
| 24 | `GET` | `/v1/super-admin/partners` | `PartnersController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | Global | Query `type?` (`'vendor' \| 'engineer'`) | `PartnerResponseDto[]`; 400 if invalid type; uses `master_data.text` code | `authorization-m1.spec.ts` / **PARTIAL** (P0.1 fragile token) |
| 25 | `PATCH` | `/v1/super-admin/partners/:id/activate` | `PartnersController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | Global | Param `id` (`ParseIntPipe`) | **Always throws `400 BadRequestException`** (`partners.service.ts:470-474`) | `partners.service.spec.ts` / **DEFECTIVE** (dead endpoint in Swagger) |
| 26 | `PATCH` | `/v1/super-admin/partners/:id/deactivate` | `PartnersController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | Global | Param `id` (`ParseIntPipe`) | **Always throws `400 BadRequestException`** (`partners.service.ts:470-474`) | `partners.service.spec.ts` / **DEFECTIVE** (dead endpoint in Swagger) |
| 27 | `GET` | `/v1/admin/partners` | `AdminPartnersController` | `JwtAuthGuard` + `Roles(ADMIN)` | `createdByAdmin = userId` (or engineers under owned vendors) | Query `type?` (`'vendor' \| 'engineer'`) | `PartnerResponseDto[]` deduplicated & sorted by `id` | `partners.service.spec.ts` / **VERIFIED** (modulo P0.1) |
| 28 | `POST` | `/v1/admin/partners` | `AdminPartnersController` | `JwtAuthGuard` + `Roles(ADMIN)` | `createdByAdmin = userId` | `CreateVendorDto` (`name`, `phone_number`, nullable `email`/`address`/`skill_id`/`category_id`/`reason`) | `PartnerResponseDto` (201) (`PENDING_APPROVAL`, `is_active=false`) + atomic `StatusChangeRequest`; 409 | `partners.service.spec.ts` / **VERIFIED** (modulo P0.1) |
| 29 | `POST` | `/v1/admin/partners/service-engineers` | `AdminPartnersController` | `JwtAuthGuard` + `Roles(ADMIN)` | `createdByAdmin = userId`; if `vendor_id` set, validates active owned vendor | `CreateEngineerDto` (optional `vendor_id`, `skill_id`, `category_id`) | `PartnerResponseDto` (201) (`ACTIVE`, `is_active=true`); sets `reference_type` & `reference_id` | `partners.service.spec.ts` / **VERIFIED** (modulo P0.1) |
| 30 | `POST` | `/v1/admin/partners/:vendorPartnerId/service-engineers` | `AdminPartnersController` | `JwtAuthGuard` + `Roles(ADMIN)` | Vendor must exist, belong to Admin, and be `ACTIVE` | Param `vendorPartnerId`, `CreateEngineerDto` | `PartnerResponseDto` (201); 404/400 | `partners.service.spec.ts` / **VERIFIED** (modulo P0.1) |
| 31 | `POST` | `/v1/admin/partners/:id/request-status-change` | `AdminPartnersController` | `JwtAuthGuard` + `Roles(ADMIN)` | Target partner must have `createdByAdmin = userId` | Param `id`, `CreateStatusRequestDto` (`request_type` enum, `reason?` <=2000) | `StatusRequestResponseDto` (201); 404/400/409; **DEFECTIVE P0.2** rejects Direct Engineers | `partners.service.spec.ts` / **DEFECTIVE** (P0.1, P0.2) |
| 32 | `GET` | `/v1/super-admin/status-requests` | `StatusRequestsController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | Global | None | `StatusRequestResponseDto[]` ordered by `id ASC` | `status-requests.service.spec.ts` / **VERIFIED** |
| 33 | `PATCH` | `/v1/super-admin/status-requests/:id/approve` | `StatusRequestsController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | `resolved_by_super_admin_id` from JWT | Param `id` | `StatusRequestResponseDto`; transaction + `pessimistic_write` lock; **DEFECTIVE P0.2** rejects Direct Engineers | `status-requests.service.spec.ts` / **DEFECTIVE** (P0.1, P0.2) |
| 34 | `PATCH` | `/v1/super-admin/status-requests/:id/reject` | `StatusRequestsController` | `JwtAuthGuard` + `Roles(SUPER_ADMIN)` | `resolved_by_super_admin_id` from JWT | Param `id` (**no body accepted**) | `StatusRequestResponseDto`; sets Vendor `REJECTED` on onboarding; **DEFECTIVE P1.6** drops feedback | `status-requests.service.spec.ts` / **PARTIAL** (P1.6) |
| 35 | `GET` | `/v1/admin/status-requests` | `AdminStatusRequestsController` | `JwtAuthGuard` + `Roles(ADMIN)` | `requestedByAdmin = userId` | None | `StatusRequestResponseDto[]` ordered `created_at DESC, id DESC` | `status-requests.service.spec.ts` / **VERIFIED** |

---

## 10. Existing Business Logic

- **Locations (`locations.service.ts`):** Pure CRUD without deletion or duplicate-name restriction. Updating `is_active` does not cascade to Admins or Inventory.
- **Admin Accounts (`admins.service.ts`):** Requires existing and `isActive` Location on creation; enforces unique email and username via pre-check + Postgres `23505` handling; hashes passwords with `bcryptjs`; supports idempotent `activate`/`deactivate`; exposes **no** update/edit endpoint.
- **Vendors (`partners.service.ts`):** Created by Admins in a TypeORM transaction inserting both a `Partner` (`isActive: false`, `lifecycleStatus: 'PENDING_APPROVAL'`) and a `StatusChangeRequest` (`VENDOR_ONBOARDING`, `'pending'`). Vendors do not have `location_id` columns; location association is inferred from `created_by_admin.location`.
- **Service Engineers (`partners.service.ts`):** Created directly by Admins (`reference_type = admin`, `reference_id = adminId`) or under an Admin-owned `ACTIVE` Vendor (`reference_type = vendor`, `reference_id = vendor.id`), both defaulting to `ACTIVE` (`is_active = true`). No `PATCH` route exists to update Engineer or Vendor profiles. Note that `createVendorForAdmin` and `createDirectEngineerForAdmin`/`createEngineerForVendor` do **not** validate `skill_id` or `category_id` against `master_data` before saving (they rely on DB FK constraints, which would throw 500 if non-existent IDs are passed).
- **Status Requests (`status-requests.service.ts`, `partners.service.ts`):**
  - Partial unique index `UQ_status_requests_pending_target_type` prevents duplicate pending requests of the same `request_type` for the same entity.
  - Resolving executes inside `dataSource.transaction` with `pessimistic_write` row locks on the `StatusChangeRequest`, the target `Partner`, and (for engineers) the parent `Vendor`.
  - Vendor deactivation leaves associated Engineers' `lifecycleStatus` and `isActive` untouched (`D-04` compliant), though `assertEligibleEngineerVendor` blocks new status requests/approvals on Engineers whose parent Vendor is inactive.
  - **Defect (`P0.2`):** Both `requestStatusChange` (`L392`) and `applyApproval` (`L181`) reject Direct Engineers because they lack a Vendor reference.
  - **Doc Divergence (`M2`):** `PartnersService.setActive()` throws `400 BadRequestException` directing callers to the status-request workflow, rendering `PATCH /v1/super-admin/partners/:id/activate|deactivate` non-functional stubs.
- **Inventory (`inventory.service.ts`):** Validates `location_id` (active) and optional `type_id`/`category_id` (matching `inventory_type`/`inventory_category` & `isActive: true`). Serializes `price_per_unit` and `tax_percentage` decimals as strings. Admin endpoints force `admin.location.id`.
- **Configurations (`configurations.service.ts`):** Hardcodes `EDITABLE_CONFIGURATION_KEYS = Set(['session_idle_timeout_minutes', 'max_vendor_attachment_mb', 'default_timezone'])` (`L9-13`). Attempting to `POST` or `PATCH` any other key (including seeded `min_service_charge`) returns `400 BadRequestException`.
- **Master Data (`master-data.service.ts`):** Allows listing (global for Super Admin, `isActive: true` for Admin), creation within 6 `MASTER_DATA_TYPES` with case-insensitive `(type, text)` duplicate check, and label updates via `PATCH /:id`.

---

## 11. Existing Frontend Integration

Inspection of `f1-frontend/` reveals a **major architectural shift since Milestones 13–17** plus several active contract mismatches:
1. **SPA Monolith vs Multi-Route Docs:** Historical `docs/CHANGELOG.md` and `docs/completed-checklist.md` describe Next.js App Router pages (`/admin/vendors`, `/super-admin/inventory`, etc.) using `localStorage`. In the current repository, `f1-frontend/app/page.tsx` is a single ~173 KB client console using `sessionStorage` (`f1_access_token` in `lib/api-client.ts:44`) and modular domain wrappers under `f1-frontend/lib/`.
2. **Confirmed Frontend-to-Backend Contract Gaps (`VERIFIED`):**
   - `engineers-service.ts:175-186`: Drops `skill_id` and `category_id` on `POST` creation even though `CreateEngineerDto` accepts them (`P1.4`).
   - `engineers-service.ts:247-268`: `engineerService.update()` mutates only the in-memory `records` array; no backend PATCH endpoint exists (`P1.1`).
   - `vendors-service.ts:236-252`: `vendorService.update()` mutates only in-memory `records`; no backend PATCH endpoint exists (`P1.2`).
   - `vendors-service.ts:452`: `createVendorStatusRequest()` hardcodes synthetic reason `"Request to activate/deactivate vendor."` instead of user input (`P1.7`).
   - `admin-service.ts:220-230`: `adminService.update()` only dispatches `activate`/`deactivate` status changes; profile edits do not persist (`P1.3`).
   - `inventory-service.ts:194-215, 250-284`: Drops `type_id` and `category_id` in API payloads and temporarily writes `input.category` locally in memory (`P1.5`).
   - `requests-service.ts:217-218`: Calls `PATCH super-admin/status-requests/:id/reject` with no body, discarding `feedback` (`P1.6`).
   - `locations-service.ts`, `vendors-service.ts`, `engineers-service.ts`, `inventory-service.ts` retain fallback mock arrays when `NEXT_PUBLIC_API_URL` is unset, while throwing errors cleanly (no silent fallback) when API URL is configured.
3. **Frontend Build Flag:** `f1-frontend/next.config.mjs:4` sets `typescript: { ignoreBuildErrors: true }`.

---

## 12. Existing External Integrations

- **Neon PostgreSQL (`VERIFIED`):** Connected via TypeORM `pg` driver to `DATABASE_URL_UNPOOLED` with `ssl: { rejectUnauthorized: true }`.
- **Swagger / OpenAPI 3 (`VERIFIED`):** Built-in NestJS Swagger UI at `/api/docs`.
- **Vercel Analytics (`VERIFIED` frontend-only):** Rendered in `f1-frontend/app/layout.tsx:47` when `NODE_ENV === 'production'`.
- **Missing External Integrations:** No payment gateway (Razorpay), Google OAuth, SMS/OTP gateway, push notifications (FCM), email/SMTP, or geolocation/maps SDK is integrated in the backend (`MISSING`).

---

## 13. Configuration and Environment Requirements

Verified from `backend/.env.example`, `backend/src/main.ts`, `backend/src/auth/auth.module.ts`, `backend/src/configure-app.ts`, and `backend/src/scripts/seed-super-admin.ts` (**values omitted per security contract**):

| Variable | Required At | Purpose |
|---|---|---|
| `DATABASE_URL_UNPOOLED` | Boot (`main.ts:9`), CLI (`data-source.ts:12`) | Direct Neon PostgreSQL connection string for TypeORM runtime, migrations, and seeds |
| `DATABASE_URL` | `.env.example` | Pooled Neon connection string (unused by TypeORM runtime; required by Neon CLI / future Prisma runtime) |
| `JWT_SECRET` | Boot (`main.ts:12`, `auth.module.ts:23`) | Signing and verification key for Bearer JWTs |
| `JWT_EXPIRES_IN` | `auth.module.ts:27`, `auth.service.ts:119` | Token expiration duration (throws at login/boot if unset) |
| `CORS_ALLOWED_ORIGINS` | Boot (`main.ts:15`) | Semicolon-separated list of allowed browser origins |
| `PORT` | Runtime (`main.ts:26`, `configure-app.ts:50`) | HTTP listen port (defaults to `3000` in code; `.env.example` sets `7676`) |
| `NODE_ENV` | `configure-app.ts:14` | Controls default Swagger availability when `SWAGGER_ENABLED` unset |
| `SWAGGER_ENABLED` | `configure-app.ts:7` | Explicit override (`true`/`1` or `false`/`0`) for Swagger UI |
| `SWAGGER_PATH` | `configure-app.ts:18` | Mount path for Swagger UI (default `/api/docs`) |
| `SWAGGER_SERVER_URL` | `configure-app.ts:51` | Server URL advertised in OpenAPI JSON |
| `API_VERSION` | `configure-app.ts:67` | Version string shown in Swagger Info (default `1.0`) |
| `SEED_SUPER_ADMIN_EMAIL` / `SEED_SUPER_ADMIN_PASSWORD` | `seed-super-admin.ts:13-14` | Bootstrap credentials for super admin seed script |
| `TEST_ADMIN_EMAIL` / `TEST_ADMIN_PASSWORD` | `.env.example` | Placeholder documentation for local manual/M6–M11 testing |
| `NEXT_PUBLIC_API_URL` | `f1-frontend/lib/api-client.ts:32` | Backend base URL for frontend HTTP requests (switches API vs mock mode) |

---

## 14. Existing Test Architecture

### Freshly Executed Verification Baseline (2026-12-01)
| Suite / Command | Scope & Mechanism | Executed Result | Critical Assessment |
|---|---|---|---|
| `npm --prefix backend test` (`vitest run`) | 10 spec files (`app.controller`, `authorization-m1`, `auth.service`, `configurations.service`, `inventory.service`, `master-data.service`, `partners.service`, `status-requests.service`, `request-types`, `openapi`) | **10/10 files passed, 101/101 tests passed** (20.66s) | All DB-touching service tests mock TypeORM `Repository<T>` and `DataSource`. Proves business logic under mocked assumptions, **not PostgreSQL behavior**. |
| `npm --prefix backend run lint` (`oxlint src/ test/`) | Static lint across 83 backend files | **Exit 0** (0 errors, 1 warning: unused `error` at `auth.service.ts:108`) | Clean lint baseline. |
| `npm --prefix backend run build` (`nest build`) | Full backend TypeScript compilation to `dist/` | **Exit 0** | Typechecks clean under TS 6.0.3. |
| `npm --prefix backend run test:e2e` (`vitest run --config ./vitest.config.e2e.ts`) | `backend/test/app.e2e-spec.ts` boots full `AppModule` and calls `GET /` | **NOT EXECUTED** (requires live Neon DB connection) | Only tests `GET /` `'Hello World!'`; zero feature HTTP E2E tests. |
| `npm --prefix f1-frontend test` (`tsx --test 'test/**/*.test.ts'`) | 10 frontend service, loading-manager, auth, and HTTP contract suites | **10/10 suites passed, 75/75 tests passed** (6.05s) | Uses mocked `fetch` / `sessionStorage`; validates HTTP verbs, paths, and no-silent-fallback behavior. |
| `npm --prefix f1-frontend run build` (`next build`) | Next.js 16.4.0 production build | **Exit 0** (6.7s compile) | **Caveat:** `next.config.mjs` sets `typescript.ignoreBuildErrors: true` (`Skipping validation of types` printed in build output). |

### Test Coverage Gaps (`VERIFIED`)
1. **Zero PostgreSQL-Backed Integration Tests:** No test executes real SQL, verifies migrations cleanly on an empty Postgres instance, verifies `UQ_status_requests_pending_target_type`, or proves `FOR UPDATE` row locking under concurrency.
2. **Zero Service Unit Tests for `LocationsService` and `AdminsService`:** Only controller guard metadata is tested in `authorization-m1.spec.ts`.
3. **Zero Real HTTP End-to-End Pipeline Tests:** `ValidationPipe` (`forbidNonWhitelisted`), `ParseIntPipe`, `JwtAuthGuard`, and `RolesGuard` are never exercised together over real HTTP in automated tests (except `app.e2e-spec.ts` for `GET /`).
4. **Missing Unit Tests for `InventoryService.update()`:** Only `create` and `findForAdmin` are covered in `inventory.service.spec.ts`.

---

## 15. Previously Identified Audit Findings (Reverified)

| Historical Finding | Source Audit / Plan | Current Source Verification Result | Status |
|---|---|---|---|
| **P0.1 Mutable `master_data.text` used as system discriminator** | M1.5 / Remediation Plan / R0 | Verified at `partners.service.ts:17-25, 476-496` & `status-requests.service.ts:154, 181`; `master_data.entity.ts` has no `code` column; `PATCH /super-admin/master-data/:id` mutates `text`. | **CONFIRMED ACTIVE** |
| **P0.2 Direct Service Engineer status-change workflow broken** | M1.3 / Remediation Plan / R0 | Verified at `partners.service.ts:392` (`assertEligibleEngineerVendor`) and `status-requests.service.ts:181` (`partner.referenceType?.text !== 'd6Rq1Ae3Uv9sH5pM'`). | **CONFIRMED ACTIVE** |
| **P1.1 Engineer profile edits in-memory only** | M1.3 / Remediation Plan | Verified at `engineers-service.ts:247-268`; no PATCH endpoint in `PartnersController`/`AdminPartnersController`. | **CONFIRMED ACTIVE** |
| **P1.2 Vendor profile edits in-memory only** | M1.2 / Remediation Plan | Verified at `vendors-service.ts:236-252`; no PATCH endpoint in `PartnersController`/`AdminPartnersController`. | **CONFIRMED ACTIVE** |
| **P1.3 Admin profile edit persistence gap** | M1.1 / Remediation Plan | Verified at `admin-service.ts:220-230` (status toggle only); no profile PATCH endpoint in `AdminsController`. | **CONFIRMED ACTIVE** |
| **P1.4 Engineer create drops `skill_id`/`category_id`** | M1.3 / Remediation Plan | Verified at `engineers-service.ts:175-186` vs `create-engineer.dto.ts:27-37` (`CreateEngineerDto` accepts them, frontend omits them). | **CONFIRMED ACTIVE** |
| **P1.5 Inventory create/update drops `type_id`/`category_id`** | M1.4 / Remediation Plan | Verified at `inventory-service.ts:194-215, 250-284` vs `create-inventory.dto.ts:22-32`. | **CONFIRMED ACTIVE** |
| **P1.6 Rejection feedback dropped / unpersisted** | M1.1 / M1.2 / Remediation Plan | Verified at `requests-service.ts:217-218`, `status-requests.controller.ts:62-67` (no body), `status-requests.entity.ts` (no feedback column). | **CONFIRMED ACTIVE** |
| **P1.7 Vendor status-change uses synthetic reason** | M1.2 / Remediation Plan | Verified at `vendors-service.ts:452` (hardcoded string instead of user reason). | **CONFIRMED ACTIVE** |
| **M2 / `setActive` Partner Direct Toggle Conflict** | `M2_PARTNER_LIFECYCLE.md` | Verified `partners.controller.ts:44-60` exposes endpoints while `partners.service.ts:470-474` unconditionally throws 400. | **CONFIRMED ACTIVE** |
| **Configuration Allowlist Conflict** | Audit / `configurations.service.ts` | Verified `EDITABLE_CONFIGURATION_KEYS` (`L9-13`) rejects `min_service_charge` seeded by `seed-configurations.ts`. | **CONFIRMED ACTIVE** |
| **ORM Migration Spike (TypeORM -> Prisma 7)** | `specs/typeorm-to-prisma-migration/` | Verified Prisma 7 feasibility audit complete (read-only); `Partners` & `StatusRequests` share circular transactions; Docker daemon inactive locally. | **SPIKE ONLY (NOT STARTED)** |

---

## 16. Security and Data Integrity Risks

1. **Critical Business-Logic Corruption via Label Edit (`P0.1`):** Any Super Admin editing the text of a core `master_data` row immediately breaks all partner listing, vendor creation, engineer onboarding, and status request resolution across the entire backend.
2. **Unvalidated FK IDs on Partner Creation (`VERIFIED`):** `PartnersService` (`partners.service.ts:209-210, 263-264, 313-314`) passes client `skill_id` and `category_id` directly to TypeORM save without checking `master_data` type or `isActive` (unlike `InventoryService.validateMasterData()`). Invalid IDs trigger unhandled PostgreSQL `23503` foreign-key 500 errors, or wrong-type `master_data` IDs can be attached!
3. **Master Data Duplicate Race Condition (`P2.3`):** `MasterDataService.findDuplicate()` checks uniqueness in application code before `save()`, with no DB unique index on `(LOWER(type), LOWER(text))`, risking concurrent duplicates.
4. **Inactive Admin Session Persistence:** Deactivating an Admin (`PATCH /v1/super-admin/admins/:id/deactivate`) blocks future `login()` calls, but existing JWTs (default `7d`) remain accepted by `JwtAuthGuard` because `JwtAuthGuard` does not re-verify `isActive`/`isDeleted` in the DB and logout is stateless (`auth.service.ts:86`).
5. **Runtime Type Safety in `InventoryService`:** Line `inventory.service.ts:84` uses `as any` for `createdBySuperAdmin`, and `partners.service.ts:97-108` falls back to a mocked `dataSource` stub inside constructor if `dataSource` is omitted (designed for unit test convenience, risky if DI fails).
6. **Polymorphic Referential Integrity:** `partners.reference_id` and `status_change_requests.entity_id` lack DB foreign keys (per design), making orphaned pointers possible if records were ever deleted manually.

---

## 17. Technical Debt Register

| Finding ID | Description | Severity | Affected Files | Root Cause | Impact | Evidence | Verification Status |
|---|---|---|---|---|---|---|---|
| **TD-01** | Mutable `master_data.text` used as system discriminator (`P0.1`) | **Critical** | `partners.service.ts`, `status-requests.service.ts`, `master-data.entity.ts`, `seed-master-data.ts` | Missing immutable `code` column on `master_data` | Editing label breaks partner & request workflows | `partners.service.ts:17-25`, `status-requests.service.ts:154,181` | **VERIFIED** |
| **TD-02** | Direct Engineer status-change requests blocked (`P0.2`) | **Critical** | `partners.service.ts`, `status-requests.service.ts` | Unconditional check requiring Vendor reference | Direct Engineers cannot be activated/deactivated | `partners.service.ts:392`, `status-requests.service.ts:181-194` | **VERIFIED** |
| **TD-03** | Dead `PATCH /v1/super-admin/partners/:id/activate\|deactivate` routes | **High** | `partners.controller.ts`, `partners.service.ts` | M2 policy disabled `setActive` without removing/updating controller/Swagger routes | Swagger advertises 200 OK routes that always throw 400 | `partners.controller.ts:44-60`, `partners.service.ts:470-474` | **VERIFIED** |
| **TD-04** | Unvalidated `skill_id`/`category_id` on Partner creation | **Medium** | `partners.service.ts` | Missing `master_data` type/active pre-check | Accepts wrong-type `master_data` IDs or throws 500 on invalid FK | `partners.service.ts:209-210, 263-264` | **VERIFIED** |
| **TD-05** | Missing Partner & Admin profile PATCH routes & frontend persistence (`P1.1–P1.3`) | **High** | `admins.controller.ts`, `partners.controller.ts`, `f1-frontend/lib/*` | V0 omitted edit endpoints | UI profile edits disappear on reload | `vendors-service.ts:236`, `engineers-service.ts:247`, `admin-service.ts:220` | **VERIFIED** |
| **TD-06** | Frontend drops `skill_id`, `category_id`, `type_id`, rejection feedback, real reason (`P1.4–P1.7`) | **High** | `f1-frontend/lib/*`, `status-requests.controller.ts`, `status-requests.entity.ts` | Incomplete DTO wiring & missing DB feedback column | Silent data loss / synthetic reasons | `engineers-service.ts:175`, `inventory-service.ts:194`, `requests-service.ts:218`, `vendors-service.ts:452` | **VERIFIED** |
| **TD-07** | Hardcoded 3-key config allowlist conflicts with seeded `min_service_charge` | **Medium** | `configurations.service.ts`, `seed-configurations.ts` | Disconnected config key list vs seed | Seeded pricing key cannot be edited via API | `configurations.service.ts:9-13`, `seed-configurations.ts:11` | **VERIFIED** |
| **TD-08** | Zero PostgreSQL integration tests; 100% mocked repos | **High** | `backend/src/**/*.spec.ts`, `backend/test/app.e2e-spec.ts` | No local/containerized Postgres test harness | Concurrency locks, partial index, constraints unverified | `vitest run` output; `partners.service.spec.ts` | **VERIFIED** |
| **TD-09** | Non-transactional master-data seeding | **Medium** | `backend/src/scripts/seed-master-data.ts` | Row-by-row loop outside transaction | Partial seed state possible on mid-script failure | `seed-master-data.ts:29-46` | **VERIFIED** |
| **TD-10** | Missing `LocationsService`, `AdminsService`, and `InventoryService.update` unit specs | **Medium** | `backend/src/locations/`, `admins/`, `inventory/` | Uneven spec coverage across modules | Gaps in regression coverage | `find backend/src -name "*.spec.ts"` | **VERIFIED** |
| **TD-11** | Deprecated unused DTOs + unused `error` catch warning + mocked `dataSource` constructor fallback | **Low** | `create-partner.dto.ts`, `request-status-change.dto.ts`, `auth.service.ts:108`, `partners.service.ts:95-109` | M10/unit-test leftovers | Dead code / lint warning / hidden DI risk | `oxlint` output; `partners.service.ts:95-109` | **VERIFIED** |
| **TD-12** | Doc metadata drift (`PROJECT_STATUS.md` TypeORM `0.3.20`/TS `5.7.3`) & `ignoreBuildErrors: true` on frontend | **Low** | `docs/00-project-control/PROJECT_STATUS.md`, `f1-frontend/next.config.mjs` | Template/historical versions not updated | Misleading stack reporting; frontend build skips TS errors | `backend/package-lock.json`, `next.config.mjs:4` | **VERIFIED** |

---

## 18. Existing Backend Capability Matrix

| Product Capability (cross-ref Master Spec) | Classification | Evidence / Notes |
|---|---|---|
| **Super Admin & Admin Login / JWT / `/me`** ([Spec §5](./F1_PRODUCT_MASTER_SPEC.md#5-authentication-and-account-management)) | `VERIFIED` | `auth.controller.ts`, `auth.service.ts`, `jwt-auth.guard.ts`; stateless logout; no password reset or OAuth. |
| **Role & Location Guarding** (`BR-01`, `BR-02`, `BR-12`) | `VERIFIED` | `authorization-m1.spec.ts` + service ownership predicates; HTTP-level E2E unverified automatically. |
| **Location Management** (`BR-02`) | `VERIFIED` | `locations.controller.ts` (GET/POST/PATCH); lacks dedicated unit test file. |
| **Admin Account Management** (`BR-01`) | `VERIFIED` | `admins.controller.ts` (GET/POST/activate/deactivate); lacks unit test file & profile edit (`P1.3`). |
| **Vendor Onboarding & Approval** (`BR-03`, `BR-04`) | `PARTIAL` | Atomic creation + Super Admin approval works, but relies on `P0.1` mutable text tokens and lacks `P1.2`/`P1.6`/`P1.7`. |
| **Vendor Operational Status Requests** (`BR-07`, `BR-08`) | `PARTIAL` | Submission & approval exist; `P0.1` token dependency; dead direct-toggle routes throw 400. |
| **Direct Service Engineer Lifecycle** (`BR-05`, `BR-07`, `D-03`) | `DEFECTIVE` | Creation works (`ACTIVE`), but status change submission & approval throw `400` (`P0.2`). |
| **Vendor-Based Service Engineer Lifecycle** (`BR-05`, `BR-06`) | `PARTIAL` | Creation & status requests work (when Vendor is `ACTIVE`), but relies on `P0.1` mutable tokens and lacks `P1.1`/`P1.4`. |
| **Admin Request History (Milestone 17)** (`BR-09`) | `VERIFIED` | `GET /v1/admin/status-requests` read-only owner-filtered; lacks rejection feedback (`P1.6`). |
| **Inventory Management** (`BR-10`) | `VERIFIED` | Location-scoped Admin add/view & Super Admin global create/edit; lacks `update` spec & frontend `P1.5` payload wiring. |
| **Master Data Management** (`BR-11`) | `DEFECTIVE` | CRUD & active-filter work, but lacks immutable `code` column (`P0.1`) and DB duplicate constraint (`P2.3`). |
| **System Configurations** | `PARTIAL` | 3 keys work; seeded `min_service_charge` blocked by `EDITABLE_CONFIGURATION_KEYS`; not enforced at runtime (`D-11`). |
| **Customer, Product, Service Request (`F1-FSM-REQ-V4`), Dispatch, Appointments, Execution, Quotations, Cancellation, Payments (`BR-13`), Chat, Ratings, Notifications** | `MISSING` | Intentionally excluded from V0 repository slice; zero entities/routes exist. |

---

## 19. Existing Operational Readiness

- **Verdict:** **NOT PRODUCTION READY** (consistent with [PROJECT_STATUS.md §16](../docs/00-project-control/PROJECT_STATUS.md)).
- **Blocking Reasons:**
  1. `P0.1` allows an authorized Super Admin action (`PATCH /v1/super-admin/master-data/:id`) to corrupt system classification across Partners and Status Requests.
  2. `P0.2` renders Direct Service Engineers permanently unable to undergo Admin-requested activation/deactivation.
  3. Zero PostgreSQL integration test proof exists for transactional locking (`FOR UPDATE`), partial unique index behavior, or migration execution from clean state.
  4. `P1.1–P1.7` UI/API persistence mismatches cause silent data loss or in-memory illusions on refresh.

---

## 20. Limitations and Unverified Areas

1. **Live Neon Schema State:** Not inspected or connected (strictly prohibited by read-only boundary). Database state is inferred solely from entities, migrations, seeds, and historical Neon verification logs in `docs/CHANGELOG.md` / `docs/completed-checklist.md`.
2. **Backend E2E Suite:** `npm --prefix backend run test:e2e` was not executed because `AppModule` requires live `DATABASE_URL_UNPOOLED` connectivity.
3. **Production Concurrency & Neon Connection Behavior:** Transaction contention, `SELECT ... FOR UPDATE` timeouts, and connection pooling behavior under load remain `UNVERIFIED` against live PostgreSQL.
4. **Frontend UI Monolith Behavior:** Only service wrappers (`f1-frontend/lib/*`) and existing `tsx` test suites were verified; the 173 KB `f1-frontend/app/page.tsx` UI components were not browser-tested in this audit.

---

## 21. Repository and Database Safety Notes

- **Uncommitted / Untracked Files:** Preserve all pre-existing untracked work (`docs/00-project-control/`, `docs/F1-*`, `docs/README.md`, `specs/typeorm-to-prisma-migration/`).
- **Database Safety:** `AppModule` and `AppDataSource` point to `DATABASE_URL_UNPOOLED` with `synchronize: false`. Never execute `typeorm schema:drop`, unapproved `migration:run`, or `seed:*` scripts against shared Neon.
- **Git Safety:** Never run `git add -A`, `spec-checkpoint`, `git reset --hard`, `git clean`, or `git checkout --`.
- **No Secret Leakage:** `.env` files were not read or logged; only variable names from `.env.example` and source code are documented.

---

## 22. Document Change History

| Version | Date | Author | Summary of Changes |
|---|---|---|---|
| `1.0.0-baseline` | 2026-12-01 | Antigravity Agent | Initial consolidated Existing Backend Architecture & Implementation Audit verifying all 9 modules, 8 entities, 35 OpenAPI operations, exact locked dependencies, build/lint/test baselines, and all P0/P1/P2 findings against source code. |
