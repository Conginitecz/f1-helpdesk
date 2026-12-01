# Testing & Quality Standards — F1 Help Desk

This document outlines the testing framework, verification procedures, quality gates, and verified test execution commands for F1 Help Desk.

---

## 1. Verified Execution Commands

### Backend (`cd backend`)
- **Unit & Service Tests**: `npm test` *(runs `vitest run`)*
- **Watch Mode**: `npm run test:watch` *(runs `vitest` in interactive watch mode)*
- **Targeted Test Execution**: `npm test -- <path/pattern>` *(e.g. `npm test -- authorization`)*
- **E2E Tests**: `npm run test:e2e` *(runs `vitest run --config ./vitest.config.e2e.ts`)*
- **Test Coverage**: `npm run test:cov`
- **Typecheck & Production Build**: `npm run build` *(runs `nest build`)*
- **Linter**: `npm run lint` *(runs `oxlint src/ test/`)*

### Frontend (`cd f1-frontend`)
- **Service & Contract Tests**: `npm test` *(runs `../backend/node_modules/.bin/tsx --import ./test/setup.ts --test 'test/**/*.test.ts'`)*
- **Targeted Test Execution**: `npm test -- <test-file-path>` *(e.g. `npm test -- test/auth-real.test.ts`)*
- **Typecheck & Production Build**: `npm run build` *(runs `next build`)*
- **Linter**: `npx oxlint` *(runs oxlint across frontend files)*

---

## 2. Test Suite Organization & Scope

### Backend Test Suites (`backend/src/**/*.spec.ts`)
- **Unit & Domain Tests**: Test business rules and input validations using mock repositories (`Repository<T>`) and mock data sources.
  - `src/partners/partners.service.spec.ts`: Validates partner creation, vendor ownership, and engineer type rules.
  - `src/status-requests/status-requests.service.spec.ts`: Validates request state transitions and resolutions.
  - `src/inventory/inventory.service.spec.ts`: Validates location scoping and item calculations.
  - `src/configurations/configurations.service.spec.ts`: Validates key/value constraints.
  - `src/auth/auth.service.spec.ts`: Validates credential verification and token signing.
- **Route Authorization Boundaries**:
  - `src/authorization-m1.spec.ts`: Reflection-based metadata tests verifying that every sensitive controller declares `JwtAuthGuard`, `RolesGuard`, and expected role scopes.
- **OpenAPI Document Generation**:
  - `src/openapi/openapi.spec.ts`: Verifies that OpenAPI 3.0 specification generates without errors and includes versioned paths.

### Frontend Test Suites (`f1-frontend/test/**/*.test.ts`)
- **HTTP Contract Tests**:
  - `test/services-http-contract.test.ts`: Verifies that each frontend domain service invokes the exact HTTP method, versioned path (`/v1/*`), headers, and body expected by the backend without falling back to mock data on error.
- **Authentication Tests**:
  - `test/auth-real.test.ts`: Verifies session token storage, token attachment, profile retrieval, and logout behavior.
  - `test/auth.test.ts`: Verifies credentials validation and role parsing.
- **Reactive UI & Loader Tests**:
  - `test/loading-manager.test.ts`: Verifies in-flight request counter increments, decrements, and subscriber notifications.
- **Integration Tests**:
  - `test/vendors-engineers-requests.test.ts`: Verifies complete multi-step workflow logic from vendor creation to status change requests.

---

## 3. Current Limitations & Test Boundaries
- **Unit Test Isolation**: Backend Vitest specs mock TypeORM repositories and `DataSource`. They do not connect to the live Neon database during unit runs.
- **E2E Test Prerequisites**: `npm run test:e2e` requires live database credentials (`DATABASE_URL_UNPOOLED`) and network access. Do not execute E2E tests against production or shared Neon databases without explicit approval.
- **No Mock Fallback**: Contract tests strictly prohibit silent fallback to mock data when an API URL is configured.

---

## 4. Expectations for Regression Coverage
- Any change to backend controller guards or role annotations must update `src/authorization-m1.spec.ts`.
- Any modification to service methods must be accompanied by targeted unit test assertions covering both happy paths and negative branches (e.g. 403 Forbidden on cross-admin access).
- Any API endpoint contract change must update `f1-frontend/test/services-http-contract.test.ts`.

---

## 5. Honest Reporting Requirement
In accordance with [AGENTS.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/AGENTS.md):
- Never report tests as passing without actually executing them and inspecting the CLI output.
- Explicitly report test count, pass count, fail count, and duration.
- If a test cannot be executed due to missing environment variables or sandboxed network restrictions, report the limitation clearly rather than guessing.

---

## Short Source References
- [AGENTS.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/AGENTS.md)
- [backend/package.json](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/package.json)
- [f1-frontend/package.json](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/f1-frontend/package.json)
- [authorization-m1.spec.ts](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/src/authorization-m1.spec.ts)
