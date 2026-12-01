# System Architecture — F1 Help Desk

## 1. High-Level Architecture
**F1 Help Desk** follows a decoupled client-server architecture:
- **Frontend**: A Next.js 15 application providing responsive web interfaces for Super Admin and Admin dashboards.
- **Backend**: A NestJS 12 application providing a modular, RESTful HTTP API with URI path versioning (`/v1/*`).
- **Database**: Relational PostgreSQL hosted on Neon, managed via TypeORM with integer `SERIAL` primary keys.
- **API Documentation**: Interactive Swagger UI (`/api/docs`) and OpenAPI 3.0 specification (`/api/docs-json`).

```
┌──────────────────────────────────────┐
│  Next.js 15 Frontend (f1-frontend)   │
│  - React 19 Client/Server Components │
│  - Tailwind CSS v4 & shadcn/ui       │
│  - Typed API Client & Service Layer  │
└──────────────────┬───────────────────┘
                   │ HTTP / JSON (Bearer JWT)
                   ▼
┌──────────────────────────────────────┐
│     NestJS 12 Backend (backend)      │
│  - URI Versioning (/v1/*)            │
│  - ValidationPipe (whitelist)        │
│  - JwtAuthGuard & RolesGuard         │
│  - Modular Controllers & Services    │
└──────────────────┬───────────────────┘
                   │ TypeORM
                   ▼
┌──────────────────────────────────────┐
│     PostgreSQL Database (Neon)       │
│  - Integer Identity Primary Keys     │
│  - Seeded Master Data Catalog        │
└──────────────────────────────────────┘
```

---

## 2. Frontend Application Structure (`f1-frontend/`)
The frontend is built using Next.js App Router with TypeScript:
- **`app/`**: Route definitions and main layout.
  - `layout.tsx`: Root HTML layout importing global CSS and rendering `GlobalLoader`.
  - `page.tsx`: Core dashboard container with role-aware tab routing and modal workflows.
  - `globals.css`: Tailwind CSS v4 design tokens and utility configurations.
- **`components/`**: Reusable UI components.
  - `ui/`: shadcn/ui primitives (buttons, dialogs, inputs, tables, badges).
  - `global-loader.tsx`: Global spinner component bound to the reactive `loadingManager`.
- **`lib/`**: Business logic, API communication, and service adapters:
  - `api-client.ts`: Typed fetch wrapper managing Bearer tokens and error normalization.
  - `loading-manager.ts`: Pub/sub counter tracking in-flight API requests.
  - `auth.ts`: Authentication state, session restoration, and login/logout workflows.
  - Domain Services: `admin-service.ts`, `engineers-service.ts`, `vendors-service.ts`, `locations-service.ts`, `inventory-service.ts`, `config-service.ts`, `master-data-service.ts`, `requests-service.ts`.
- **`test/`**: Frontend contract and service tests running via `tsx --test`.

---

## 3. Backend Application Structure (`backend/`)
The backend is organized into domain-specific NestJS feature modules under `backend/src/`:
- **`auth/`**: JWT strategy, authentication controller, `JwtAuthGuard`, `RolesGuard`, and `@Roles()` decorator.
- **`admins/`**: Admin user management, creation by Super Admin, and location assignment.
- **`super-admins/`**: Super Admin entity and system initialization.
- **`locations/`**: Geographic branch location entities and controllers.
- **`master-data/`**: Generic lookup table (`master_data`) driving categories, skills, partner types, and reference types.
- **`partners/`**: Unified entity for Vendors and Service Engineers, supporting direct and vendor-linked engineers.
- **`status-requests/`**: Asynchronous workflow handling partner onboarding and activate/deactivate approval states.
- **`inventory/`**: Spare parts and hardware inventory with location-based scoping.
- **`configurations/`**: Key/value system settings (e.g. pricing, minimum service charges).
- **`configure-app.ts`**: Shared configuration function configuring CORS, global `ValidationPipe`, URI versioning, and Swagger setup.
- **`main.ts`**: Application entry point that validates environment variables, bootstraps NestJS, and starts the HTTP server.

---

## 4. Database Integration & TypeORM
- **Database Engine**: PostgreSQL on Neon.
- **Primary Keys**: Integer identity columns (`SERIAL` / `GENERATED ALWAYS AS IDENTITY`). **UUIDs are not used**.
- **Connection Configuration**:
  - `DATABASE_URL_UNPOOLED`: Direct connection string used for schema migrations and CLI operations.
  - Environment configuration handled via `dotenv` and `@nestjs/typeorm`.
- **Migrations**: TypeORM migration files live in `backend/src/migrations/`. Migrations must be non-destructive and require explicit user authorization before execution.

---

## 5. API Communication & URI Versioning
- **Versioning Strategy**: URI path versioning.
  - Product endpoints are prefixed with `/v1/` (e.g. `POST /v1/auth/login`, `GET /v1/super-admin/inventory`).
  - Unversioned Root: `GET /` serves as a health and liveness probe returning plain text `Hello World!`.
- **Frontend Client Routing**:
  - `f1-frontend/lib/api-client.ts` automatically prepends `v1/` to relative paths via `versionedPath()`.
  - Base URL is derived from `process.env.NEXT_PUBLIC_API_URL`.
- **Swagger Documentation**:
  - Swagger UI is hosted at `/api/docs` (configurable via `SWAGGER_PATH`).
  - OpenAPI JSON is served at `/api/docs-json`.
  - Document builder attaches Bearer JWT authorization schema `access-token`.

---

## 6. Authentication Architecture
1. **Credentials Verification**: `POST /v1/auth/login` verifies user email/username and hashed password via `bcryptjs`.
2. **Token Issuance**: Generates a signed JWT containing payload: `{ sub: number, username: string, role: 'SUPER_ADMIN' | 'ADMIN', locationId?: number }`.
3. **Frontend Storage**: Persisted in browser `sessionStorage` (`f1_access_token`). Survives same-tab reloads while isolating across browser tabs and auto-clearing upon tab close.
4. **Backend Guard Pipeline**:
   - `JwtAuthGuard`: Validates the `Authorization: Bearer <token>` header, extracts the payload, and attaches `request.user`.
   - `RolesGuard`: Verifies that `request.user.role` matches the `@Roles(...)` metadata defined on the controller or handler.

---

## 7. Short Source References
- [development-docs.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/development-docs.md) (API endpoints & schemas)
- [configure-app.ts](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/src/configure-app.ts) (Versioning, CORS, Swagger, ValidationPipe)
- [api-client.ts](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/f1-frontend/lib/api-client.ts) (Frontend client & token management)
- [backend/README.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/README.md) (Environment variables & routes)
