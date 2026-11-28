---
name: backend-feature-development
description: Safe, consistent NestJS backend feature development for F1 Help Desk. Guides controller, service, entity, DTO, authorization, and test creation according to established project conventions.
---

# Backend Feature Development — F1 Help Desk

## 1. When to Use
Use this skill when implementing new backend features, endpoints, controllers, services, or DTOs within `backend/src/`.

## 2. Pre-Implementation Brief & Approval
Before modifying or creating backend source code, provide:
1. **Objective**: Specific feature or endpoint being implemented.
2. **Technical Approach**: NestJS module, DTO schema, service methods, and guard configurations.
3. **Files to Modify**: Exact list of files to be touched.
4. **Files to Avoid**: Existing migrations, seed scripts, or unrelated domain modules.
Wait for explicit approval if the feature impacts authentication, database schema, or authorization contracts.

## 3. Architecture & Conventions Checklist

### A. Routing & URI Versioning
- All product endpoints must be URI-versioned under `/v1/*` (configured globally via `VersioningType.URI` with prefix `v` and default version `1`).
- Root `AppController` hosts the unversioned `GET /` liveness health check probe.

### B. Module & Controller Structure
- Place domain logic in `src/<domain>/` (`admins/`, `locations/`, `partners/`, `inventory/`, `configurations/`, `master-data/`, `status-requests/`).
- Controllers must be thin: extract payload/params, invoke service methods, and return serialized responses.

### C. DTOs & Validation
- Create dedicated `create-<domain>.dto.ts` and `update-<domain>.dto.ts`.
- Every property must be decorated with `class-validator` rules (`@IsString()`, `@IsNotEmpty()`, `@IsOptional()`, etc.).
- **Strict Whitelisting**: Remember that `forbidNonWhitelisted: true` is configured in `configureApp()`. Any unknown or un-annotated properties in the payload cause an immediate `400 Bad Request`.
- Annotate every DTO property with `@ApiProperty()` or `@ApiPropertyOptional()` for Swagger generation.

### D. Server-Side Authorization & Location Scoping
- Sensitive controllers must declare:
  ```typescript
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN) // or Role.ADMIN
  ```
- **Never rely on frontend UI gating**.
- **Admin Location Scoping**: Operational Admins are bound to `user.locationId`. Never trust client-supplied `location_id` in Admin creation endpoints.
- **Ownership Verification**: Before updating or creating resources under a partner or vendor, verify that `partner.createdByAdmin.id === user.id`.

### E. Database Entities & Neon PostgreSQL
- Primary keys must always be integer auto-increment identity columns (`@PrimaryGeneratedColumn('increment')`). **UUIDs are forbidden**.
- Relationships must use explicit `@ManyToOne` or `@OneToMany` with foreign keys referencing `master_data.id` or integer entity IDs.
- Do not modify database entities without an approved migration plan.

## 4. Testing & Verification
- **Unit Tests**: Write unit tests in `src/<domain>/<domain>.service.spec.ts` using Vitest with mocked TypeORM repositories.
- **Route Authorization Tests**: If adding or altering a controller, update `src/authorization-m1.spec.ts` to assert that `JwtAuthGuard`, `RolesGuard`, and expected `@Roles(...)` metadata exist.
- **OpenAPI Verification**: Ensure `src/openapi/openapi.spec.ts` continues to pass.
- **Execution Command**: `cd backend && npm test` and `cd backend && npm run build`.

## 5. Short Source References
- [AGENTS.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/AGENTS.md)
- [backend-conventions.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/agent-context/backend-conventions.md)
- [domain-business-rules.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/agent-context/domain-business-rules.md)
- [testing-and-quality.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/agent-context/testing-and-quality.md)
