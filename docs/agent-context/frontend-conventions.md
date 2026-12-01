# Frontend Conventions — F1 Help Desk

This document establishes the frontend engineering standards, patterns, and conventions used across `f1-frontend/`.

---

## 1. Next.js & React Conventions
- **Framework & Version Discrepancy**:
  - Existing architecture and historical documentation describe Next.js 15 conventions.
  - The active `f1-frontend/package.json` specifies Next.js `16.4.0` (with React 19).
  - Agents must inspect the active dependency and verify compatibility before relying on version-specific assumptions.
  - Do not assume Next.js 15 behavior where Next.js 16 changes may apply, and do not change package versions or claim the dependency is Next.js 15.
- **Client Components**: Interactive dashboard views, dialogs, and forms must include `'use client';` at the very top of the file.
- **TypeScript**: Strict TypeScript mode enabled (`tsconfig.json`). Never use `any` when a known interface or union exists.
- **Path Aliases**: Root imports use `@/` pointing to the `f1-frontend/` root (e.g. `@/lib/api-client`, `@/components/ui/button`).

---

## 2. Styling & shadcn/ui Patterns
- **Tailwind CSS**: Tailwind CSS v4 using modern utility classes defined in `app/globals.css`.
- **Component Library**: shadcn/ui primitives located in `components/ui/`.
- **Class Merging**: Always use `cn(...)` from `lib/utils.ts` (combining `clsx` and `tailwind-merge`) when composing conditional class names.
- **Icons**: Use `lucide-react` icons (e.g. `Plus`, `Search`, `Check`, `X`, `AlertTriangle`).

---

## 3. API Client & HTTP Communication
- **Client Module**: `lib/api-client.ts`.
- **Environment Configuration**: API base URL is resolved via `NEXT_PUBLIC_API_URL`.
- **Versioned Routing**: Handled automatically by `apiClient`; calls to `/auth/login` or `/admin/partners` are automatically rewritten to `/v1/auth/login` and `/v1/admin/partners`.
- **Authentication**: Authenticated endpoints use `apiClient.getAuth<T>()`, `apiClient.postAuth<T>()`, `apiClient.patchAuth<T>()`, and `apiClient.deleteAuth<T>()`.
- **Session Token**: Managed via `saveToken(jwt)`, `loadToken()`, and `clearToken()`. Tokens are stored in `sessionStorage` under key `f1_access_token`.

### Error Handling Model
- `ApiNetworkError`: Thrown when fetch fails (offline, connection refused).
- `ApiError`: Thrown for non-2xx HTTP responses. Contains `statusCode: number` and normalized `message: string`.
- **No-Silent-Fallback Rule**: Domain services must **never** silently fall back to mock data when `NEXT_PUBLIC_API_URL` is configured. If an API request fails with a 4xx or 5xx, rethrow the `ApiError` so the UI displays an authentic error state.

---

## 4. Service / Adaptor Architecture
Domain-specific services in `lib/*-service.ts` act as adaptors between backend JSON contracts and UI components:
- `admin-service.ts`: Admin account listing, creation, and status toggles.
- `engineers-service.ts`: Direct and vendor-based service engineer onboarding and listing.
- `vendors-service.ts`: Vendor creation and listing.
- `locations-service.ts`: Location list and creation.
- `inventory-service.ts`: Inventory item CRUD and stock tracking.
- `requests-service.ts`: Status change request submission and resolution.
- `config-service.ts`: System key/value configuration management.
- `master-data-service.ts`: Configurable categories and skill list lookups.

---

## 5. Global Loading State (`loadingManager`)
- **Location**: `lib/loading-manager.ts` and `components/global-loader.tsx`.
- **Pub/Sub Mechanism**: Implements `startRequest()` and `stopRequest()`.
- **Automatic Instrumentation**: `apiClient` automatically triggers `loadingManager.startRequest()` before fetch and `loadingManager.stopRequest()` in `finally`.
- **UI Integration**: `GlobalLoader` is mounted in `app/layout.tsx` and renders a top progress bar/spinner when `loadingManager.isLoading()` is true.

---

## 6. Form Validation & UI Feedback
- **Form Submission**: Disable submit buttons during pending requests (`isSubmitting || loadingManager.isLoading()`).
- **Validation**: Perform client-side format checks (e.g. positive numbers for prices/units, valid email regex) before dispatching API requests.
- **Error Banners**: Display explicit error messages returned in `ApiError.message` at the top of forms or inside dialogs.
- **Empty States**: Render informative empty-state placeholders when data arrays are empty rather than blank tables.

---

## 7. Short Source References
- [api-client.ts](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/f1-frontend/lib/api-client.ts)
- [loading-manager.ts](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/f1-frontend/lib/loading-manager.ts)
- [auth.ts](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/f1-frontend/lib/auth.ts)
- [global-loader.tsx](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/f1-frontend/components/global-loader.tsx)
