---
name: frontend-feature-development
description: Next.js frontend feature development for F1 Help Desk. Guides component creation, API integration, error handling, loading states, and test verification matching active frontend conventions.
---

# Frontend Feature Development — F1 Help Desk

## 1. When to Use
Use this skill when developing or modifying user interface screens, components, API client adapters, or service modules in `f1-frontend/`.

## 2. Active Framework & Version Awareness
- **Active Dependency**: `f1-frontend/package.json` installs **Next.js `16.4.0`** with React 19.
- **Historical Documentation Context**: Some older documentation references Next.js 15. Always inspect the active dependencies before relying on framework-specific assumptions, and heed deprecation notices.
- **Client Components**: All interactive pages, modals, and forms must begin with `'use client';`.

## 3. Architecture & Conventions Checklist

### A. Styling & shadcn/ui Patterns
- Use Tailwind CSS v4 utility classes defined in `app/globals.css`.
- Use shadcn/ui primitives under `components/ui/` (e.g. `Button`, `Dialog`, `Input`, `Table`).
- Always merge dynamic or conditional classes using `cn(...)` from `lib/utils.ts`.

### B. API Client & Service Adaptors
- Dispatch HTTP calls using `apiClient` in `f1-frontend/lib/api-client.ts`.
- The client automatically maps relative paths to the versioned backend (`/v1/*`).
- Authenticated requests use `apiClient.getAuth<T>()`, `apiClient.postAuth<T>()`, `apiClient.patchAuth<T>()`, and `apiClient.deleteAuth<T>()`.
- Tokens are stored in `sessionStorage` under `f1_access_token` via `saveToken()` / `loadToken()`.

### C. Error Handling & The No-Silent-Fallback Rule
- The API client throws:
  - `ApiNetworkError`: on connection or network failure.
  - `ApiError`: on HTTP 4xx/5xx responses (contains `statusCode` and `message`).
- **No-Silent-Fallback**: When `NEXT_PUBLIC_API_URL` is set, domain services (`lib/*-service.ts`) must **never** catch an API error and silently return mock data. Rethrow the error so that the user sees the real operational failure.

### D. Reactive Loading Management
- In-flight requests are automatically tracked by `loadingManager` in `lib/loading-manager.ts`.
- `GlobalLoader` (`components/global-loader.tsx`) is mounted at `app/layout.tsx` and reacts to active request count.
- Disable submit buttons during form mutations (`isSubmitting || loadingManager.isLoading()`).

### E. Role-Aware UI Gating
- Render views conditionally based on `user.role` (`SUPER_ADMIN` vs `ADMIN`).
- **Do not treat UI gating as security**: Backend controllers enforce permissions independently.

## 4. Testing & Verification
- **Test Runner**: Node test runner via `tsx` (`cd f1-frontend && npm test`).
- **HTTP Contract Tests**: When adding service endpoints, add contract tests in `f1-frontend/test/services-http-contract.test.ts` verifying path, headers, and error propagation.
- **Linter & Build**: Run `npx oxlint` and `npm run build` to confirm type safety and zero compilation errors.

## 5. Short Source References
- [AGENTS.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/AGENTS.md)
- [frontend-conventions.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/agent-context/frontend-conventions.md)
- [architecture.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/agent-context/architecture.md)
- [testing-and-quality.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/agent-context/testing-and-quality.md)
