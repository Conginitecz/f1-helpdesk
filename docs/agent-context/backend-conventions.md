# Backend Conventions — F1 Help Desk

This document outlines backend architecture, coding conventions, and security standards for `backend/`.

---

## 1. NestJS Architecture & Module Organization
- **Feature Modules**: Grouped by domain under `backend/src/` (`admins/`, `locations/`, `partners/`, `inventory/`, `status-requests/`, `configurations/`, `master-data/`, `auth/`).
- **Standard Module Layout**: Each module contains:
  - `<domain>.entity.ts`: TypeORM entity definitions.
  - `<domain>.controller.ts`: HTTP request handlers and route decorations.
  - `<domain>.service.ts`: Business logic, repository interactions, and ownership checks.
  - `<domain>.module.ts`: NestJS module declaration importing TypeORM repositories and exporting services.
  - `create-<domain>.dto.ts` / `update-<domain>.dto.ts`: Typed transfer objects.

---

## 2. Controllers & Routing Conventions
- **URI Path Versioning**: Configured in `configure-app.ts` (`VersioningType.URI`, `defaultVersion: '1'`).
  - Product routes mount under `/v1/*` (e.g. `@Controller('super-admin/inventory')`).
  - Health check probe: Root `AppController` serves unversioned `GET /`.
- **Role Scoping**: Every sensitive controller or route must declare:
  ```typescript
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN) // or Role.ADMIN
  ```
- **Thin Controllers**: Controllers extract parameters, call domain services, and return responses. Business logic, transactions, and entity mapping reside in services.

---

## 3. Data Transfer Objects (DTOs) & Validation
- **Global Validation Pipe**: Initialized in `configureApp()`:
  ```typescript
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true
  }));
  ```
  When `forbidNonWhitelisted: true` is enabled, the ValidationPipe rejects requests containing unknown or unexpected properties with a 400 Bad Request error instead of silently stripping them.
- **Validation Decorators**: All DTO fields must use `class-validator` decorators (`@IsString()`, `@IsNotEmpty()`, `@IsNumber()`, `@IsOptional()`, `@IsEmail()`, `@Min()`).
- **OpenAPI / Swagger Annotations**: Every DTO field must be annotated with `@ApiProperty()` or `@ApiPropertyOptional()` including clear `description` and `example` attributes.

---

## 4. Database Entities & TypeORM Conventions
- **Primary Keys**: Always integer auto-increment identity columns:
  ```typescript
  @PrimaryGeneratedColumn('increment')
  id: number;
  ```
  **UUIDs must not be used.**
- **Relational Integrity**:
  - Use TypeORM relationship decorators (`@ManyToOne`, `@OneToMany`, `@JoinColumn`).
  - Eager loading is forbidden; use explicit `relations: { ... }` in repository queries.
  - Master data references store foreign keys (`partner_type_id`, `skill_id`, `category_id`) pointing to `master_data.id`.

---

## 5. Authorization & Scoping Enforcement
- **Authentication Context**: Extract the authenticated user via `@CurrentUser()` decorator or `request.user` typed as `AuthenticatedUser` (`{ id, role, locationId, username }`).
- **Location Scoping**:
  - Admins can never specify `location_id` in creation payloads; services enforce `locationId = user.locationId`.
  - Super Admins must explicitly provide `location_id` where applicable.
- **Ownership Verification**: Before mutating a partner, vendor, or engineer, services must verify that `partner.createdByAdmin.id === user.id` (or vendor's creating admin). Cross-admin mutations must throw `ForbiddenException`.
- **Distinguish Metadata from Runtime Authorization**: Merely declaring `@ApiBearerAuth()` or `@Roles()` in Swagger decorators is insufficient; runtime authorization requires `JwtAuthGuard` and `RolesGuard` on the handler/controller.

---

## 6. Error Handling
- Use standard NestJS HTTP exceptions:
  - `BadRequestException` (400) for missing/invalid parameters.
  - `UnauthorizedException` (401) for invalid credentials or missing tokens.
  - `ForbiddenException` (403) for insufficient roles or cross-location/cross-owner access.
  - `NotFoundException` (404) for non-existent entities.
  - `ConflictException` (409) for unique key violations (e.g. duplicate email/username).

---

## 7. Migration Safety Rules
- TypeORM migrations live in `backend/src/migrations/`.
- Schema changes require explicit authorization, non-destructive migration scripts, and rollback strategies.
- Never run destructive commands (`typeorm schema:drop`, `migration:revert` without backup).
- Never execute migrations against Neon without user approval.

---

## Short Source References
- [configure-app.ts](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/src/configure-app.ts)
- [roles.guard.ts](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/src/auth/roles.guard.ts)
- [partners.service.ts](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/src/partners/partners.service.ts)
- [inventory.service.ts](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/src/inventory/inventory.service.ts)
