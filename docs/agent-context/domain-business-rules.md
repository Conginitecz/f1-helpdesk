# Domain Business Rules — F1 Help Desk

This document outlines the core business rules of the F1 Help Desk platform. For each rule, it distinguishes between the **Business Requirement**, **Current Backend Implementation**, **Relevant Frontend Behavior**, **Related Tests**, and any **Unresolved Decisions or Known Limitations**.

---

## 1. Super Admin & Admin Role Boundaries
- **Business Requirement**: Super Admins manage global configurations, branch locations, master data, admin accounts, and make final decisions on status requests. Admins manage day-to-day operations (service engineers, vendors, local inventory) restricted to their assigned branch.
- **Backend Implementation**: Enforced via `@Roles(Role.SUPER_ADMIN)` on `/v1/super-admin/*` controllers and `@Roles(Role.ADMIN)` on `/v1/admin/*` controllers, backed by `JwtAuthGuard` and `RolesGuard`.
- **Frontend Behavior**: The UI dynamically renders navigation tabs and action buttons based on `user.role` from `auth.ts`. Super Admin views system configuration and all locations; Admin views only local operational tabs.
- **Related Tests**: `backend/src/authorization-m1.spec.ts` verifies route guard metadata across all controllers. `f1-frontend/test/auth-real.test.ts` and `f1-frontend/test/auth.test.ts`.
- **Limitations**: Role definitions are currently static (`SUPER_ADMIN`, `ADMIN`).

---

## 2. Admin Location Isolation
- **Business Requirement**: Operational Admins belong to exactly one `location_id`. They must not access, create, or modify data outside their assigned location.
- **Backend Implementation**: `InventoryService` and `PartnersService` derive location and admin scoping directly from `user.locationId` and `user.id` (`AuthenticatedUser`). Any client-supplied `location_id` in Admin payloads is ignored or validated against the user's token.
- **Frontend Behavior**: Admin forms omit location selectors; inventory and partner queries default to the authenticated user's branch.
- **Related Tests**: `backend/src/inventory/inventory.service.spec.ts`, `backend/src/authorization-m1.spec.ts`.
- **Limitations**: Super Admins can select any location; Admins cannot change their home location.

---

## 3. Vendor Creation & Ownership
- **Business Requirement**: Vendors are created by Admins (`createdByAdminId`). Each vendor belongs to the creating Admin for operational filtering. Newly created vendors must await Super Admin approval before becoming eligible for service engineer assignments.
- **Backend Implementation**: `PartnersService.createVendorForAdmin()` saves the vendor record with `createdByAdmin: { id: adminId }`, `isActive: false`, `lifecycleStatus: PENDING_APPROVAL`, and automatically creates an associated `StatusChangeRequest` of type `VENDOR_ONBOARDING`.
- **Frontend Behavior**: Admin vendor creation form submits to `POST /v1/admin/partners` and displays the onboarding status badge ("Pending Approval").
- **Related Tests**: `backend/src/partners/partners.service.spec.ts`, `f1-frontend/test/vendors-engineers-requests.test.ts`.
- **Limitations**: See Section 4 below regarding the M2 lifecycle decision.

---

## 4. Vendor Onboarding Status vs. Operational Status (Unresolved Decision)
- **Business Requirement**: A vendor's onboarding state (pending, approved, rejected) must be distinct from its operational availability (`isActive` true/false).
- **Backend Implementation**: In current source, `partners.entity.ts` includes `lifecycleStatus` (`PENDING_APPROVAL`, `ACTIVE`, `REJECTED`, `SUSPENDED`) alongside `isActive`.
- **Unresolved Decision (M2)**: As documented in [M2_PARTNER_LIFECYCLE.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/M2_PARTNER_LIFECYCLE.md), earlier database schemas used only a single boolean `is_active`. Changing vendor creation to inactive without a dedicated lifecycle state conflates pending, rejected, and deactivated states. Review is still pending on whether to officially migrate database schema to additive enum columns or retain single boolean status handling.
- **Related Tests**: `backend/src/partners/partners.service.spec.ts`.

---

## 5. Direct Service Engineers
- **Business Requirement**: Admins can directly hire and onboard service engineers without an intermediary vendor.
- **Backend Implementation**: `PartnersService.createDirectEngineerForAdmin()` sets `partner_type_id = engineer`, `reference_type_id = admin`, and `reference_id = adminId`. Sets `isActive: true` immediately.
- **Frontend Behavior**: Admin selects "Direct" hire type in the Service Engineer onboarding dialog.
- **Related Tests**: `f1-frontend/test/vendors-engineers-requests.test.ts`, `backend/src/partners/partners.service.spec.ts`.

---

## 6. Vendor-Associated Service Engineers
- **Business Requirement**: Admins can register service engineers under an existing approved vendor owned by the Admin.
- **Backend Implementation**: `POST /v1/admin/partners/:vendorPartnerId/service-engineers` validates that `:vendorPartnerId` is a vendor created by the calling Admin. Sets `reference_type_id = vendor` and `reference_id = vendorPartnerId`.
- **Frontend Behavior**: Admin navigates into a specific vendor row and clicks "Add Engineer Under Vendor".
- **Related Tests**: `backend/src/partners/partners.service.spec.ts` verifies rejection of cross-admin vendor-based engineer creation.

---

## 7. Engineer Ownership & Vendor Restrictions
- **Business Requirement**: An Admin can only manage engineers they created directly or who are attached to vendors owned by that Admin. Cross-admin assignment is strictly forbidden.
- **Backend Implementation**: `PartnersService.findForAdmin()` queries engineers where `createdByAdmin.id = adminId` OR `referenceId IN (vendorIds created by admin)`.
- **Frontend Behavior**: Service engineer tables list only engineers tracing back to the authenticated admin.
- **Related Tests**: `backend/src/partners/partners.service.spec.ts` (cross-admin access prevention).

---

## 8. Partner Activation & Deactivation Requests
- **Business Requirement**: Operational Admins cannot directly activate or deactivate service engineers or vendors; they must submit a formal status change request.
- **Backend Implementation**: `POST /v1/admin/partners/:id/request-status-change` creates a record in `status_change_requests` with `requested_action` (`activate` or `deactivate`), `requested_by_admin_id`, and `status = 'pending'`.
- **Frontend Behavior**: Admin clicks "Request Activation" or "Request Deactivation", fills in an optional reason modal, and submits.
- **Related Tests**: `backend/src/status-requests/status-requests.service.spec.ts`.

---

## 9. Super Admin Status Request Decisions
- **Business Requirement**: Super Admins review pending status change requests and either approve or reject them. Upon approval, the target entity's `isActive` state is toggled accordingly.
- **Backend Implementation**: `PATCH /v1/super-admin/status-requests/:id/approve` and `PATCH /v1/super-admin/status-requests/:id/reject`. Handled inside a database transaction updating both the request status and the target partner's `isActive` flag.
- **Frontend Behavior**: Super Admin "Pending Requests" table provides explicit "Approve" and "Reject" action buttons with instant status update.
- **Related Tests**: `backend/src/status-requests/status-requests.service.spec.ts`, `f1-frontend/test/services-http-contract.test.ts`.

---

## 10. Admin Visibility of Own Requests (Milestone 17)
- **Business Requirement**: Admins must have visibility into the status and resolution of their own submitted requests (read-only, ordered newest first).
- **Backend Implementation**: `GET /v1/admin/status-requests` filters strictly by `requested_by_admin_id = user.id`. Never returns requests submitted by other admins.
- **Frontend Behavior**: Read-only requests table displayed on the Admin dashboard.
- **Related Tests**: `backend/src/status-requests/status-requests.service.spec.ts`, `f1-frontend/test/vendors-engineers-requests.test.ts`.

---

## 11. Inventory Creation & Location Boundaries
- **Business Requirement**: Super Admins manage global inventory across all locations and must specify `location_id` when adding an item. Admins can only view and add inventory auto-tagged to their assigned location.
- **Backend Implementation**: `InventoryService.create()` requires `location_id` for Super Admin. `InventoryService.createForAdmin()` forces `location_id = user.locationId`, ignoring any location parameter in the payload.
- **Frontend Behavior**: Super Admin inventory form has a location dropdown; Admin inventory form hides the location selector and indicates the current branch.
- **Related Tests**: `backend/src/inventory/inventory.service.spec.ts`, `f1-frontend/test/inventory-service.test.ts`.

---

## 12. Server-Side Authorization Enforcement
- **Business Requirement**: Frontend UI state must never be trusted for security or access control. All ownership, role, and location boundaries must be enforced on the backend.
- **Backend Implementation**: Every sensitive controller handler uses `JwtAuthGuard`, `RolesGuard`, and explicit ownership validation predicates in services.
- **Frontend Behavior**: Frontend adapts display for user experience, but re-throws and handles 401/403/404 errors gracefully without falling back to mock data.
- **Related Tests**: `backend/src/authorization-m1.spec.ts`, `f1-frontend/test/services-http-contract.test.ts`.

---

## Short Source References
- [development-docs.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/development-docs.md)
- [F1_BACKEND_CODEX_PLAN.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/F1_BACKEND_CODEX_PLAN.md)
- [M2_PARTNER_LIFECYCLE.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/M2_PARTNER_LIFECYCLE.md)
