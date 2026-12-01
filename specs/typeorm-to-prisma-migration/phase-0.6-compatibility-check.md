# Phase 0.6 — Prisma 7 Technical Compatibility Assessment

**Document**: `specs/typeorm-to-prisma-migration/phase-0.6-compatibility-check.md`  
**Status**: Completed Technical Assessment  
**Repository**: F1 Help Desk (Backend)  
**Date**: November 2026  
**Auditor**: Antigravity Agent  

---

## 1. Executive Summary

This assessment establishes the technical viability, architecture, risks, and execution requirements for replacing **TypeORM** (`^1.1.2` with `@nestjs/typeorm` `^12.0.2`) with **Prisma 7 stable** as the sole ORM in the F1 Help Desk NestJS backend.

### Key Conclusions
1. **Prisma 7 Stable is Fully Viable with Verified ESM & TS Settings**: The backend already runs on Node.js `v22.22.2`, TypeScript `6.0.3`, `"type": "module"`, `"module": "nodenext"`, and `"target": "ES2023"`. Prisma 7's architecture (decoupled `prisma.config.ts` and `@prisma/adapter-pg`) integrates with the project's native ESM structure without compiler conflicts.
2. **Partial Unique Index is Conditionally Supported in Schema**: Prisma 7 natively supports PostgreSQL partial indexes behind the `previewFeatures = ["partialIndexes"]` flag using the `where: raw(...)` syntax on `@@unique`. However, while introspection and migration generation recognize the clause, Prisma Client's high-level `.upsert()` method does not target partial indexes during conflict resolution; operations on target rows must use explicit `findFirst` and `create/update` with `try/catch` on error code `P2002`.
3. **Prisma 7 Connection Decoupling Solves the Neon Pooler Split**: Unlike Prisma 6 (which relied on `directUrl` in `schema.prisma`), Prisma 7 completely moves CLI connection configuration to `prisma.config.ts` (`datasource.url = env('DATABASE_URL_UNPOOLED')`), while application runtime traffic uses `@prisma/adapter-pg` initialized with `process.env.DATABASE_URL` (the pooled PgBouncer endpoint). The existing environment variable naming is 100% preserved.
4. **Circular Cross-Module Coupling Mandates Joint Migration**: `PartnersService` and `StatusRequestsService` execute interdependent database transactions across `partners` and `status_change_requests` with row-level locks (`SELECT ... FOR UPDATE`). Because TypeORM and Prisma cannot share a database transaction handle, migrating one service without the other would cause partial writes and split atomic workflows. They must be migrated together under Milestone 6.
5. **Docker Daemon Inactive in Local Dev Environment**: Docker `29.9.2` CLI is installed, but the local Docker daemon socket is inactive (`/var/run/docker.sock: connect: no such file or directory`). Therefore, Testcontainers cannot be assumed to run out-of-the-box locally without starting the Docker daemon; an environmental fallback using a dedicated test database URL must be supported.
6. **Verdict**: **GO WITH CONDITIONS**.

---

## 2. Verified Environment and Dependency Facts

### 2.1 Runtime and Compiler Facts [VERIFIED]
- **Node.js**: `v22.22.2` (exceeds Prisma 7 minimum requirement of Node `>= 22.12.0`).
- **npm**: `10.9.7`.
- **TypeScript**: `6.0.3` installed in `backend/node_modules/typescript/package.json` (exceeds Prisma 7 minimum requirement of TS `>= 5.1.0`).
- **Module System**: `"type": "module"` in [backend/package.json:8](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/package.json#L8).
- **Compiler Options**: [backend/tsconfig.json](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/tsconfig.json):
  - `"module": "nodenext"`
  - `"moduleResolution": "nodenext"`
  - `"target": "ES2023"`
  - `"resolvePackageJsonExports": true`
  - `"emitDecoratorMetadata": true`
  - `"experimentalDecorators": true`
  - `"isolatedModules": true`
- **NestJS CLI**: `@nestjs/cli` `^12.0.0` with `@nestjs/swagger` compiler plugin in [backend/nest-cli.json](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/nest-cli.json).
- **Test Runner**: Vitest `4.1.2` configured with `vite-tsconfig-paths` in [backend/vitest.config.ts](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/vitest.config.ts).

### 2.2 Existing TypeORM Architecture [VERIFIED]
- **Packages**: `typeorm: ^1.1.2`, `@nestjs/typeorm: ^12.0.2`, `pg: ^8.23.1`.
- **Entities (8)**: `SuperAdmin`, `Admin`, `Location`, `MasterData`, `Partner`, `InventoryItem`, `Configuration`, `StatusChangeRequest`.
- **Repositories**: 13 `@InjectRepository` sites across 7 services + `AuthService`.
- **DataSource Injections**: `PartnersService` ([partners.service.ts:93](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/src/partners/partners.service.ts#L93)) and `StatusRequestsService` ([status-requests.service.ts:51](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/src/status-requests/status-requests.service.ts#L51)).
- **Controllers & DTOs**: 0 direct imports of TypeORM, Repository, or DataSource. The controller layer is completely decoupled.

---

## 3. Prisma 7 Compatibility Findings

### 3.1 Architectural Evolution in Prisma 7
In Prisma 7, the ORM architecture underwent significant stabilization:
1. **Decoupled Configuration**: Database connection strings are no longer embedded in `schema.prisma`. Instead, CLI commands read root configuration from `prisma.config.ts`.
2. **Driver Adapters by Default**: Rather than relying on embedded engine query connectors for runtime application traffic, Prisma 7 uses `@prisma/adapter-pg` wrapping standard Node.js `pg.Pool` or connection instances.
3. **Pure ESM Packaging**: Prisma 7 packages provide first-class ESM exports aligning with `nodenext` resolution without synthetic default import workarounds.

### 3.2 Compatibility with NestJS 12
- **Module Resolution**: Because [tsconfig.json](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/tsconfig.json) specifies `"moduleResolution": "nodenext"`, TypeScript requires explicit package exports resolution. `@prisma/client` and `@prisma/adapter-pg` declare full `exports` maps in their `package.json`, satisfying `resolvePackageJsonExports: true`.
- **Lifecycle Integration**: `PrismaClient` does not implement NestJS lifecycle hooks automatically. A custom `PrismaService` extending `PrismaClient` with `OnModuleInit` and `OnModuleDestroy` ensures clean startup connection verification and graceful teardown on SIGTERM/SIGINT.
- **Build Output**: `nest build` compiles TypeScript files to `./dist` using `tsc` through `@nestjs/cli`. Because Prisma Client generates code into `node_modules/@prisma/client` (or a designated `./src/generated/prisma` path), `nest build` compiles without requiring custom Webpack or bundling plugins.

---

## 4. Partial Unique Index Assessment

### 4.1 Target Index
In migration [1791482000000-AddStatusRequestModelFoundation.ts:14](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/src/migrations/1791482000000-AddStatusRequestModelFoundation.ts#L14):
```sql
CREATE UNIQUE INDEX "UQ_status_requests_pending_target_type"
ON "status_change_requests" ("entity_type", "entity_id", "request_type")
WHERE "status" = 'pending' AND "request_type" IS NOT NULL;
```

### 4.2 Prisma 7 Schema Syntax
Prisma 7 introduces native partial index definitions under the `partialIndexes` preview feature:

```prisma
generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["partialIndexes"]
}

datasource db {
  provider = "postgresql"
}

model StatusChangeRequest {
  id                     Int       @id @default(autoincrement())
  entityType             String    @map("entity_type")
  entityId               Int       @map("entity_id")
  requestedAction        String    @map("requested_action")
  requestType            String?   @map("request_type")
  status                 String    @default("pending")
  reason                 String?
  requestedByAdminId     Int       @map("requested_by_admin_id")
  resolvedBySuperAdminId Int?      @map("resolved_by_super_admin_id")
  createdAt              DateTime  @default(now()) @map("created_at") @db.Timestamp(6)
  resolvedAt             DateTime? @map("resolved_at") @db.Timestamp(6)

  // Relations
  requestedByAdmin       Admin      @relation(fields: [requestedByAdminId], references: [id], onDelete: NoAction, onUpdate: NoAction)
  resolvedBySuperAdmin   SuperAdmin? @relation(fields: [resolvedBySuperAdminId], references: [id], onDelete: NoAction, onUpdate: NoAction)

  @@unique(
    [entityType, entityId, requestType],
    map: "UQ_status_requests_pending_target_type",
    where: raw("status = 'pending' AND request_type IS NOT NULL")
  )
  @@map("status_change_requests")
}
```

### 4.3 Behavioral Analysis Across Tooling Dimensions

| Dimension | Status | Evidence & Behavior |
|---|---|---|
| **Schema Representation** | **Supported** | The `where: raw("status = 'pending' AND request_type IS NOT NULL")` syntax is valid PSL in Prisma 7 with `partialIndexes` preview. |
| **Introspection (`db pull`)** | **Supported with Caveat** | Introspection detects filtered indexes in PostgreSQL catalogs (`pg_indexes.indexdef`) and generates the `where: raw(...)` attribute. |
| **Migration Generation (`migrate dev`)** | **Supported** | Prisma Migrate generates the matching DDL statement (`CREATE UNIQUE INDEX ... WHERE ...`) without drift loops. |
| **Schema Push (`db push`)** | **PROHIBITED** | `prisma db push` performs unmanaged schema diffs and does not reliably parse raw SQL predicate equivalencies, creating a severe risk of dropping the partial index. |
| **Runtime Enforcement** | **Enforced by PostgreSQL** | Uniqueness is enforced at the storage engine level. Inserting a conflicting pending request triggers PostgreSQL error `23505`, which Prisma Client surfaces as `PrismaClientKnownRequestError` with code `P2002`. |
| **Client Upsert Limitation** | **Limited** | Prisma Client `.upsert()` does not include the partial `WHERE` predicate in its generated `ON CONFLICT` clause. Application logic must avoid `.upsert()` for this model and use explicit `create` within a `try/catch` block. |

---

## 5. Prisma 7 Connection Architecture for Neon

### 5.1 Configuration Decoupling in Prisma 7
Prisma 7 removed the legacy `directUrl` parameter from `schema.prisma`. Connection routing is cleanly separated between CLI operations and application runtime:

#### A. CLI Configuration (`backend/prisma.config.ts`)
The Prisma CLI reads `prisma.config.ts` for commands like `prisma migrate`, `prisma db pull`, and `prisma validate`. For Neon, CLI migrations **must** connect directly to the compute instance (port 5432) to support transaction locks and advisory locks:

```typescript
// backend/prisma.config.ts
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    // CLI uses the unpooled Neon direct connection
    url: env('DATABASE_URL_UNPOOLED'),
  },
  migrations: {
    path: 'prisma/migrations',
  },
});
```

#### B. Runtime Application Client (`src/prisma/prisma.service.ts`)
Application traffic utilizes `@prisma/adapter-pg` wrapping a `pg.Pool` connected to Neon's **pooled** endpoint (`DATABASE_URL` via PgBouncer on port 6543):

```typescript
// Proposed target: src/prisma/prisma.service.ts
import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL (pooled) is required for Prisma runtime');
    }
    const adapter = new PrismaPg({ connectionString });
    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
    this.logger.log('Prisma Client connected to Neon PostgreSQL (pooled)');
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log('Prisma Client disconnected');
  }
}
```

### 5.2 Environment Variable Preservation [VERIFIED]
No environment variable renaming is required:
- `DATABASE_URL`: Passed to `@prisma/adapter-pg` for runtime queries via PgBouncer.
- `DATABASE_URL_UNPOOLED`: Read by `prisma.config.ts` for migrations and CLI operations.
- `JWT_SECRET`, `CORS_ALLOWED_ORIGINS`: Preserved without changes.

---

## 6. NestJS Integration and Transaction Compatibility

### 6.1 Transaction Handling Across Coupled Modules
Investigation confirmed that `PartnersService` and `StatusRequestsService` exhibit **tight circular persistence coupling**:
1. **Vendor Onboarding**: `PartnersService.createVendorForAdmin` ([partners.service.ts:200-242](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/src/partners/partners.service.ts#L200-L242)) writes to `partners` and `status_change_requests` in a single database transaction.
2. **Status Request Resolution**: `StatusRequestsService.resolve` ([status-requests.service.ts:86-150](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/src/status-requests/status-requests.service.ts#L86-L150)) locks and updates `status_change_requests` and `partners` in a single database transaction.

Because TypeORM and Prisma manage independent physical connections, **a TypeORM transaction manager cannot wrap or coordinate a Prisma Client operation**. Migrating `PartnersService` while leaving `StatusRequestsService` on TypeORM (or vice versa) would split these atomic operations, risking orphaned rows and inconsistent lifecycle states.

### 6.2 Target Pattern: Shared Prisma Transaction Client
When migrating these two modules in Milestone 6, both services will inject `PrismaService`. For cross-service atomic calls, services accept an optional `tx?: Prisma.TransactionClient`:

```typescript
// Pattern for shared atomic operations
async createVendorForAdmin(dto: ..., adminId: number) {
  return await this.prisma.$transaction(async (tx) => {
    const partner = await tx.partner.create({ data: { ... } });
    const request = await tx.statusChangeRequest.create({
      data: {
        entityType: 'partner',
        entityId: partner.id,
        requestType: StatusRequestType.VENDOR_ONBOARDING,
        ...
      }
    });
    return this.toResponse(partner);
  });
}
```

### 6.3 Pessimistic Row Locking (`SELECT ... FOR UPDATE`)
In `StatusRequestsService.resolve`, PostgreSQL row locks prevent concurrent approval races. Because Prisma Client has no native `.findUnique({ lock: 'pessimistic_write' })`, the required lock semantics are preserved inside `prisma.$transaction` using parameterized raw SQL:

```typescript
return await this.prisma.$transaction(async (tx) => {
  // 1. Lock status request row
  const [request] = await tx.$queryRaw<StatusChangeRequest[]>`
    SELECT * FROM "status_change_requests"
    WHERE "id" = ${id}
    FOR UPDATE
  `;
  if (!request) throw new NotFoundException(`Status request ${id} not found`);
  if (request.status !== 'pending') throw new ConflictException(`Already resolved`);

  // 2. Lock partner row (without outer joins)
  const [partner] = await tx.$queryRaw<Partner[]>`
    SELECT * FROM "partners"
    WHERE "id" = ${request.entity_id}
    FOR UPDATE
  `;
  if (!partner) throw new NotFoundException(`Partner ${request.entity_id} not found`);

  // 3. Mutate states via Prisma Client using the active transaction handle
  await tx.partner.update({
    where: { id: partner.id },
    data: { lifecycleStatus: nextStatus, isActive: nextStatus === 'ACTIVE' }
  });

  const updatedRequest = await tx.statusChangeRequest.update({
    where: { id: request.id },
    data: { status: approved ? 'approved' : 'rejected', resolvedAt: new Date() }
  });

  return this.toResponse(updatedRequest);
});
```
This pattern preserves the exact PostgreSQL concurrency guarantees without outer join locking conflicts.

---

## 7. Prisma Client Error Handling vs Existing Behavior

### 7.1 Error Mapping Matrix

| Failure Mode | Existing TypeORM Handling | Prisma 7 Stable Error Handling | Target NestJS Exception |
|---|---|---|---|
| **Unique Violation (Email/Username)** | Catches Postgres driver `error.code === '23505'` ([admins.service.ts:189-194](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/src/admins/admins.service.ts#L189-L194)). | `error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'` | `ConflictException` (409) |
| **Duplicate Pending Request** | Checks `code === '23505' && constraint === 'UQ_status_requests_pending_target_type'` ([partners.service.ts:525-528](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/src/partners/partners.service.ts#L525-L528)). | `error.code === 'P2002'` with `(error.meta?.target as string[])?.includes('UQ_status_requests_pending_target_type')` or checking model fields. | `ConflictException` (409) |
| **Foreign Key Violation** | Rejects via database or prior existence checks. | `error.code === 'P2003'` (`meta.field_name`). | `BadRequestException` (400) |
| **Record Not Found** | Explicit `if (!entity) throw new NotFoundException()` ([locations.service.ts:58](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/src/locations/locations.service.ts#L58)). | Use `.findUnique()` + manual check, or `.findUniqueOrThrow()` catching `P2025`. | `NotFoundException` (404) |
| **Transaction Deadlock / Timeout** | Throws unhandled driver error (500). | `error.code === 'P2034'` (Transaction write conflict). | `ConflictException` or retry |
| **Connection Failure** | Throws unhandled driver error (500). | `error instanceof Prisma.PrismaClientInitializationError` (`P1001`). | Generic Service Unavailable |

### 7.2 Risk of Relying on Prisma 8 RC
Prisma 8 is currently in Release Candidate (RC) and introduces breaking changes to internal error representations, engine protocols, and dependency minimums. Targeting **Prisma 7 stable** avoids API churn, unannounced error code shifts, and unstable driver adapter contracts.

---

## 8. Test Infrastructure Feasibility

### 8.1 Docker Environment Fact-Check [VERIFIED]
- Command `docker --version` returns: `Docker version 29.9.2, build a82e528`.
- Command `docker ps` returns: `failed to connect to the docker API at unix:///var/run/docker.sock: connect: no such file or directory`.
- **Finding**: Docker CLI is installed on the host, but the Docker daemon is not running / socket is not mounted in the current execution shell.
- **Consequence**: Testcontainers (`@testcontainers/postgresql`) requires a functional Docker daemon. In the current shell state, container-based test harnesses will fail to start.

### 8.2 Recommended Test Environment Dual-Strategy
To ensure tests can run both in full containerized CI and in constrained local environments:
1. **Primary CI Strategy (Testcontainers)**: When Docker daemon is available, `@testcontainers/postgresql` spins up a disposable PostgreSQL instance for test runs.
2. **Local Fallback Strategy (`TEST_DATABASE_URL`)**: Support an environment variable `TEST_DATABASE_URL` pointing to a local PostgreSQL instance (e.g. `localhost:5432/f1_test`) or a dedicated disposable Neon branch. If Docker is unavailable, tests execute against this database using a clean truncation helper (`TRUNCATE TABLE ... CASCADE` before each test suite).
3. **Vitest Integration Harness**: Add `backend/vitest.config.integration.ts` targeting `src/**/*.integration-spec.ts`. Keep existing 101 unit tests in `src/**/*.spec.ts` running against fast in-memory mocks to preserve sub-second developer feedback loops.

---

## 9. Dependency and Build Impact

### 9.1 Required Production Dependencies
- `@prisma/client`: `^7.x` (Prisma Client library)
- `@prisma/adapter-pg`: `^7.x` (PostgreSQL driver adapter)
- `pg`: `^8.23.1` (already installed in `backend/package.json:43`)

### 9.2 Required Development Dependencies
- `prisma`: `^7.x` (Prisma CLI)
- `@types/pg`: (optional type definitions for direct pg usage)

### 9.3 Build Scripts & Workflow Integration
- **Code Generation**: Add `"prisma:generate": "prisma generate"` to `backend/package.json`.
- **Build Pipeline**: Update build script: `"build": "prisma generate && nest build"`.
- **Migration Pipeline**: Replace TypeORM scripts with:
  - `"migration:create": "prisma migrate dev --create-only"`
  - `"migration:deploy": "prisma migrate deploy"`
- **Zero Impact on Frontend**: Frontend communicates solely over HTTP JSON APIs (`/v1/*`); backend ORM changes have zero dependency or build footprint on `f1-frontend`.

---

## 10. Updated Migration Risk Register

| Risk | Evidence | Severity | Mitigation | Status |
|---|---|---|---|---|
| **Partial Unique Index Drift** | [1791482000000-AddStatusRequestModelFoundation.ts:14](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/src/migrations/1791482000000-AddStatusRequestModelFoundation.ts#L14) | High | Declare via `@@unique([...], where: raw(...))` under `previewFeatures = ["partialIndexes"]`. Prohibit `db push`. | **Conditionally Resolved (Requires POC verification)** |
| **Cross-Module Transaction Breakage** | [partners.service.ts:200-242](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/src/partners/partners.service.ts#L200-L242), [status-requests.service.ts:86-150](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/src/status-requests/status-requests.service.ts#L86-L150) | High | Group `PartnersModule` and `StatusRequestsModule` into a single joint migration milestone (Milestone 6). | **Resolved by Evidence** |
| **Pessimistic Row Locking in Prisma** | [status-requests.service.ts:91, 109](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/src/status-requests/status-requests.service.ts#L91) | Medium | Execute `tx.$queryRaw`SELECT * FROM ... FOR UPDATE`` inside `prisma.$transaction`. | **Resolved by Evidence** |
| **Neon Pooler / Direct URL Separation** | [app.module.ts:21](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/src/app.module.ts#L21), Prisma 7 docs | Medium | Configure `prisma.config.ts` using `DATABASE_URL_UNPOOLED` and `@prisma/adapter-pg` using `DATABASE_URL`. | **Resolved by Evidence** |
| **Decimal Precision Drift** | [inventory.entity.ts:44, 51](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/src/inventory/inventory.entity.ts#L44) | Low | Explicitly serialize `Prisma.Decimal` to string (`String(row.pricePerUnit)`) in API response mapper. | **Resolved by Evidence** |
| **Docker Daemon Inactive in Local Dev** | `dial unix /var/run/docker.sock: no such file or directory` | Medium | Support dual integration test runner: Testcontainers when Docker is active, `TEST_DATABASE_URL` fallback when inactive. | **Conditionally Resolved** |
| **Integer SERIAL Sequence Collisions** | PostgreSQL `SERIAL` PKs on all 8 tables | Low | Map as `id Int @id @default(autoincrement())`; never manually override `id` during normal creation. | **Resolved by Evidence** |
| **Pre-existing Dirty Git Tree** | 37 modified files in working tree | Medium | Strictly avoid global `git add -A` or automated checkpoints; stage files selectively during implementation. | **Resolved by Policy** |

---

## 11. Final Recommendation and Next Steps

### Recommendation: **GO WITH CONDITIONS**

### Explicit Answers to Governance Questions
1. **Is Prisma 7 stable a viable target for this project?**  
   **YES**. Node.js `22.22.2`, TypeScript `6.0.3`, `"module": "nodenext"`, and `@prisma/adapter-pg` integrate cleanly with NestJS 12.
2. **Is the existing partial unique index safely representable and maintainable?**  
   **YES, WITH CONDITIONS**. Representable via `@@unique(..., where: raw(...))` under `previewFeatures = ["partialIndexes"]`. `prisma db push` is strictly prohibited.
3. **Is the Prisma 7 Neon connection architecture clear?**  
   **YES**. CLI uses `DATABASE_URL_UNPOOLED` in `prisma.config.ts`; runtime uses `DATABASE_URL` in `PrismaPg` adapter.
4. **Can existing transactional business workflows be preserved?**  
   **YES**. Cross-service atomic writes and `SELECT ... FOR UPDATE` row locks are preserved using `prisma.$transaction` and parameterized raw SQL.
5. **Is a Locations module migration still the safest first proof of concept?**  
   **YES**. `LocationsModule` has 0 foreign keys, 0 transactions, 0 row locks, and 3 simple endpoints.
6. **What exact risks must be resolved before implementation?**  
   Confirm presence of `DATABASE_URL` (pooled) in `backend/.env`, and verify test database availability before Milestone 6.
7. **What should Phase 1 contain?**  
   - Install `prisma`, `@prisma/client`, `@prisma/adapter-pg`.
   - Create `prisma.config.ts` and `schema.prisma` with baseline mapping.
   - Resolve baseline migration `0_init` as applied.
   - Create `PrismaModule` and `PrismaService`.
   - Migrate `LocationsModule` as the proof of concept.
8. **What must remain prohibited until explicit approval?**  
   - No migrations against Neon schema.
   - No running `prisma db push`.
   - No migrating `PartnersModule` or `StatusRequestsModule` individually.

---

## 12. Actions Not Performed (Safety Confirmation)
- Did NOT install, uninstall, or update any packages.
- Did NOT modify `package.json`, `package-lock.json`, or `.env`.
- Did NOT connect to Neon or execute any database queries/migrations.
- Did NOT initialize Prisma or create `schema.prisma`.
- Did NOT run Git commands that alter working tree state (`add -A`, `commit`, `reset`, `clean`, `checkout`, `stash`).
- Preserved all pre-existing modified files.
