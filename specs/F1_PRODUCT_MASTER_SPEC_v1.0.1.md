# F1 Help Desk — Master Product Specification

---

## 1. Document Information

| Attribute | Value |
|---|---|
| **Document Title** | F1 Help Desk — Master Product Specification |
| **Version** | `1.0.1` |
| **Last Updated** | 2026-12-01 |
| **Purpose** | Authoritative, implementation-independent reference defining the existing V0 product baseline, the agreed next backend expansion, confirmed business rules, provisional ecosystem designs, and unresolved product decisions. |
| **Scope** | Covers both the confirmed **V0 Administrative & Operational Dashboard slice** (Super Admin and Admin portals) and the broader **F1 Help Desk Service Marketplace ecosystem** (Customer, Service Engineer, Vendor, Dispatch, Execution, Spares, Financial Settlement) as evidenced in repository specifications, Stitch design artifacts, and stakeholder directives. |
| **Document Authority** | Authoritative product baseline for developers, Codex, AGY, and future AI agents. Where source documents are not repository-tracked or their details remain unverified, those details are explicitly marked `UNKNOWN` or `UNVERIFIED`. |
| **Related Documents** | - [Existing Backend Architecture & Implementation Audit](./F1_EXISTING_BACKEND_AUDIT.md)<br>- [Root AI Agent Operating Contract](../AGENTS.md)<br>- [Developer Reference Documentation (V0)](../docs/development-docs.md)<br>- [Partner Lifecycle Specification (M2)](../docs/M2_PARTNER_LIFECYCLE.md)<br>- [Remediation Plan & Save Point](../docs/F1-Help-Desk-Remediation-Plan.md)<br>- [R0 Technical Specifications](../docs/F1-Help-Desk-R0-Technical-Specifications.md)<br>- [Project Status](../docs/00-project-control/PROJECT_STATUS.md)<br>- [Stitch Ecosystem Architecture Design](../docs/design/po_decisions_ecosystem_architecture/code.html) |

> **Strict Separation Notice:** This document specifies **what the product should do** (product intent, business rules, and unresolved decisions). It does **not** claim that any requirement is currently implemented in code. The existing V0 implementation, defects, and API contracts must be verified against [F1_EXISTING_BACKEND_AUDIT.md](./F1_EXISTING_BACKEND_AUDIT.md). Explicit stakeholder decisions recorded in this revision supersede conflicting provisional assumptions in prototype artifacts. Where source documents conflict or a decision remains open, this specification records that uncertainty instead of silently choosing a value.

---

## 2. Executive Summary

### 2.1 Product Overview
**F1 Help Desk** is a multi-role hardware and electronics servicing operations platform designed to coordinate doorstep technical repair and maintenance operations. At its operational core, it enables centralized **Super Admins** and branch-scoped **Admins** to govern service hubs, staff, external hardware **Vendors**, **Service Engineers**, and location-tagged **Inventory**. At the broader ecosystem level (referenced in Stitch design prototypes and planning exclusions), the platform is designed to orchestrate end-to-end **Customer** repair tickets from creation through automated geolocation dispatch, appointment scheduling, doorstep security verification, diagnostics, spare-part routing, additional quotations, invoicing, payment settlement, and post-repair warranty/ratings.

### 2.2 Problem Being Solved
Hardware and appliance servicing networks require strict operational control before field execution can scale safely:
1. **Fragmented Partner Accountability:** Distinguishing between directly employed field technicians and vendor-supplied technicians while maintaining strict branch/Admin ownership.
2. **Unauthorized Activation Risk:** Preventing branch-level Admins from unilaterally activating/deactivating vendors or engineers without centralized Super Admin governance and audit trails.
3. **Cross-Branch Leakage:** Ensuring operational Admins only manage inventory, vendors, and engineers within their assigned geographical service hub.
4. **Ecosystem Trust & Financial Control:** Preventing unverified field entry, unapproved repair add-ons, or premature job completion prior to full payment collection.

### 2.3 Product Objectives
- Establish strict role-based operational governance across Super Admin and location-scoped Admin consoles (V0 core).
- Enforce auditable partner onboarding and operational status-change approval workflows (`D-01`, `D-03`, `D-04`).
- Maintain accurate, location-scoped inventory catalogs of spare parts, consumables, and hardware items.
- Provide a path toward full field service orchestration (Customer booking, automated dispatch, OTP doorstep verification, quotation approvals, full-payment completion gates, and settlement).

### 2.4 Target Users
- **Confirmed Active Target Users (V0):** Super Admins (global platform governors) and Admins (location-scoped branch operations managers).
- **Ecosystem Target Users (Out of V0 Repo Scope / Future Phases):** Customers (B2C/B2B hardware owners), Service Engineers (field technicians), and Vendors (third-party partner organizations / spare hubs).

---

## 3. Product Scope

### 3.1 V0 Scope (Confirmed Active Slice)
Per [docs/development-docs.md](../docs/development-docs.md) and [docs/F1-Help-Desk-Remediation-Plan.md](../docs/F1-Help-Desk-Remediation-Plan.md), the confirmed V0 scope is restricted to the **Admin & Super Admin Web Operations Dashboard**, covering:
1. Authentication for Super Admin and Admin roles (email + password login, profile resolution, stateless logout).
2. Physical service hub (`locations`) management by Super Admin.
3. Branch Admin account creation, location assignment, and activation/deactivation by Super Admin.
4. Configurable system settings (`configurations`) and taxonomical lookups (`master_data`) managed by Super Admin.
5. Vendor onboarding submission (Admin) and approval/rejection (Super Admin).
6. Direct and Vendor-associated Service Engineer registration (Admin) and ownership-scoped directory visibility.
7. Operational activation/deactivation request submission (Admin) and transactional approval/rejection (Super Admin), with read-only request history visibility for Admins (Milestone 17).
8. Location-scoped inventory item addition/viewing (Admin) and global inventory management (Super Admin).

### 3.2 Included Applications
- **Included in V0:**
  - Web Operations Console (Super Admin and Admin role workspaces).
  - Backend REST API (`/v1/*`) supporting V0 operational workflows.

### 3.3 Excluded Applications (from Original V0 Slice)
- Customer Mobile / Web Self-Service Application.
- Service Engineer Field Mobile Application.
- Vendor Self-Service Portal.

### 3.4 Broader Ecosystem Capabilities Beyond Original V0 (Status Varies)
- Full Customer-to-Engineer 11-state Service Request Lifecycle (`F1-FSM-REQ-V4`).
- Automated geospatial batch dispatch engine (`SYS-01`..`SYS-05`).
- Customer-Engineer appointment negotiation and rescheduling limits (`PO-08`).
- Doorstep geofence & 4-digit OTP arrival verification (`F1-FSM-SEC-V1`).
- Engineer certification validity & expiry tracking (`F1-FSM-ENG-V2`, `PO-04`/`PO-05`).
- Disciplinary suspension & rating-based freezes (`PO-06`/`PO-07`).
- Additional diagnostic quotations, spare-part reservation/runner dispatch (`VND-03`..`VND-06`), payment gateway / cash collection, commissions, invoicing, and 90-day warranty revisits (`PO-09`..`PO-17`).

### 3.5 Explicit Exclusions from the Original V0 Remediation Slice
Per [docs/development-docs.md §5](../docs/development-docs.md) and [docs/F1-Help-Desk-Remediation-Plan.md §2](../docs/F1-Help-Desk-Remediation-Plan.md), the following remain excluded from **remediation of the original V0 Admin/Super Admin slice**:
- Customer and Service Engineer mobile applications.
- Vendor self-service portal.
- Customer service-request lifecycle, dispatch/matching engine, payments, commissions, payouts, disputes, revisits, procurement/purchase orders, stock reservation/consumption ledgers, self-service password reset, certification expiry automation, and disciplinary suspension workflows.

These exclusions must not be interpreted as a decision to exclude the features from the broader product or from the next backend expansion.

### 3.6 Next Backend Expansion — Agreed Planning Scope
The current planning task is to **extend the existing backend**, not replace it and not limit all future work to the original V0 administrative slice. The existing Admin/Super Admin implementation remains the operational foundation. The expansion is planned as additional domain capabilities within the existing application, subject to codebase/database inspection and technical feasibility validation.

Agreed expansion requirements include:
1. Centralized identity infrastructure with distinct authentication flows and role/policy boundaries for Admin, Super Admin, Vendor, Customer, and Service Engineer.
2. Vendor access through the existing web application/login infrastructure, with a separate Vendor workspace/permissions and read-only visibility into its own associated engineers.
3. Customer product registration before service-request creation, including a mandatory product photo.
4. Customer service-request creation and lifecycle management.
5. Manual Engineer availability (`Available` / `Unavailable`) as the initial availability mechanism; no work-hour scheduling in this baseline.
6. Competitive, batch-based Engineer dispatch with atomic first-valid-acceptance assignment, configurable batch/radius/timeout parameters, and Admin escalation notification.
7. ASAP and scheduled appointment paths; for scheduled requests, the Customer chooses a preferred time window and the Engineer confirms it.
8. Service execution and cancellation rules, including the confirmed travel-start charge trigger.

Payments/gateway integration and full spare procurement remain excluded from the initial expansion scope unless separately approved. The confirmed payment-completion business rule remains a future lifecycle constraint; it does not authorize implementing a payment gateway in this phase. Detailed diagnosis/quotation, OTP, no-show, multi-engineer, dispute, warranty, and financial settlement mechanics remain subject to their respective open decisions.

---

## 4. User Roles

### 4.1 Super Admin
- **Confirmation Status:** `CONFIRMED (V0)` ([docs/development-docs.md §2](../docs/development-docs.md), [docs/agent-context/domain-business-rules.md §1](../docs/agent-context/domain-business-rules.md)).
- **Responsibilities:** Global system governance, branch expansion, master taxonomy administration, operational Admin provisioning, cross-location inventory oversight, and final arbitration on partner onboarding and activation/deactivation requests.
- **Permissions:**
  - Create and activate/deactivate Admin accounts and assign each Admin to a `location_id`.
  - Create and update physical Locations.
  - Create and update Master Data labels and System Configurations.
  - View all Vendors and Service Engineers globally across all Admins and locations.
  - Approve or reject Admin-submitted partner onboarding and status-change requests.
  - View, create, and update Inventory items across all locations.
- **Restrictions & Ownership Boundaries:**
  - Product rules specify a single Super Admin conceptually ([docs/development-docs.md §1.1](../docs/development-docs.md)), though not hard-coded as a database single-row constraint.
  - Under approved lifecycle policy (`D-03`, `M2`), partner status transitions flow through the status-request approval workflow rather than bypassing requests (see discrepancy noted in [F1_EXISTING_BACKEND_AUDIT.md §10](./F1_EXISTING_BACKEND_AUDIT.md)).
  - Cannot delete inventory items or core master-data rows in V0.

### 4.2 Admin (Operational / Branch Admin)
- **Confirmation Status:** `CONFIRMED (V0)` ([docs/development-docs.md §2](../docs/development-docs.md), [docs/agent-context/domain-business-rules.md §1–§2](../docs/agent-context/domain-business-rules.md)).
- **Responsibilities:** Day-to-day branch operations within a single assigned geographical hub, onboarding local Vendors and Service Engineers, submitting status-change requests, and stocking local inventory.
- **Permissions:**
  - View own profile and assigned location.
  - Create Vendor onboarding submissions (initially `PENDING_APPROVAL`).
  - Create Direct Service Engineers (bound to the Admin) and Vendor-associated Service Engineers (bound to an active, approved Vendor owned by the Admin).
  - Edit permitted profile details on owned Vendors and Service Engineers (post-creation relationship/vendor immutability enforced).
  - Submit onboarding/activation/deactivation requests to Super Admin (`status_change_requests`).
  - View own submitted status-change request history and Super Admin decisions (read-only, Milestone 17).
  - View and add Inventory items tagged strictly to their own assigned location.
  - Read active Master Data rows (read-only) for form dropdowns.
- **Restrictions & Ownership Boundaries:**
  - Strictly bound to a single `location_id`; cannot view or modify data in other locations.
  - **Cannot** view or assign to Vendors created by another Admin (`D-02` records an open question on creator-only vs same-location Admin visibility; V0 enforces creator ownership).
  - **Cannot** directly activate or deactivate Vendors or Service Engineers.
  - **Cannot** approve or reject their own or any status-change request.
  - **Cannot** change an Engineer's relationship type (`DIRECT` vs `VENDOR_BASED`) or associated Vendor after creation.
  - **Cannot** edit or delete existing Inventory items or modify System Configurations / Locations / Master Data.
  - **Cannot** self-reassign their `location_id` or role (`D-14`).

### 4.3 Vendor
- **Confirmation Status:** Vendor is a managed entity in `CONFIRMED (V0)`. Vendor login/workspace was excluded from the original V0 slice but is included in the agreed next backend expansion.
- **Responsibilities (Ecosystem Intent):** Third-party partner organization or hardware spares hub (`VND-01`..`VND-06`) that supplies Service Engineers (`VENDOR_BASED`) and/or fulfills spare-part reservations via local runner dispatch with OEM warranty logging.
- **Permissions (V0 vs Ecosystem):**
  - **Original V0 implementation:** Passive operational entity; no Vendor login or self-service portal was included in that slice.
  - **Agreed next backend expansion:** Vendor users use the existing web application/login infrastructure with a distinct Vendor role, workspace, and permission set. Vendor access is read-only for its own associated Engineers.
  - **Later ecosystem possibilities (`UNVERIFIED`):** Spare query, reservation, dispatch handoff, delivery acknowledgement, and warranty log (`VND-03`..`VND-06`) remain outside the agreed initial expansion.
- **Restrictions & Ownership Boundaries:**
  - Owned by the creating Admin (`created_by_admin_id`).
  - Must be approved (`ACTIVE`) by Super Admin before Service Engineers can be newly created under it.
  - Admin creates, manages, and maintains Vendor-associated Engineer records. Vendor users cannot create, edit, approve, suspend, or delete Engineer accounts.
  - Vendor users can view only Engineers associated with their own Vendor; server-side tenant isolation must prevent cross-Vendor access, including ID manipulation.
  - Deactivating a Vendor prevents new Engineer associations but does **not** automatically deactivate its existing Engineers (`D-04`).

### 4.4 Service Engineer
- **Confirmation Status:** Engineer is a managed entity in `CONFIRMED (V0)`. Engineer application authentication and field workflows were excluded from the original V0 slice but are part of the broader expansion planning scope.
- **Responsibilities (Ecosystem Intent):** Field technician executing on-site hardware diagnosis, spare-part installation, pre/post-service evidence capture, payment collection, and customer demo signoff (`ENG-01`..`ENG-06`).
- **Ownership Types (`CONFIRMED`):**
  1. **Direct Service Engineer:** Onboarded directly by an Admin (`reference_type = admin`, `reference_id = admin.id`).
  2. **Vendor-Associated Service Engineer:** Onboarded under an active Admin-owned Vendor (`reference_type = vendor`, `reference_id = partner.id`).
- **Permissions & Restrictions:**
  - **Original V0 implementation:** Passive operational entity; no Engineer login was included in that slice.
  - **Agreed architecture:** Engineer authentication has a separate application/login flow from Admin, Super Admin, and Vendor, while sharing centralized identity infrastructure. Exact credentials, OTP/PIN, biometric, and session policies remain `UNKNOWN / UNVERIFIED`.
  - **Ecosystem (Stitch Provisional):** Certification/verification eligibility and pre-acceptance address masking are not confirmed merely by their appearance in Stitch designs.

### 4.5 Customer
- **Confirmation Status:** `OUT OF V0 SCOPE / FUTURE` ([docs/design/c_03_customer_login/code.html](../docs/design/c_03_customer_login/code.html), [docs/design/po_decisions_ecosystem_architecture/code.html](../docs/design/po_decisions_ecosystem_architecture/code.html)).
- **Responsibilities (Ecosystem Intent):** Consumer or B2B hardware owner who registers accounts/products, submits service requests, negotiates/confirms visit windows, shares arrival OTP at doorstep, approves/rejects additional repair quotations, settles payment, and submits ratings/reviews (`CUST-01`..`CUST-06`).
- **Restrictions & Boundaries:** Cannot transition a service request to `COMPLETED` without full payment settlement (confirmed rule, Section 17). Detailed customer permissions beyond Stitch flow are `UNKNOWN / UNVERIFIED`.

---

## 5. Authentication and Account Management

### 5.1 Registration
- **Super Admin (`CONFIRMED V0`):** No public self-registration. Provisioned via controlled bootstrap seed.
- **Admin (`CONFIRMED V0`):** Created exclusively by an authenticated Super Admin with email, username, password, name, phone, address, and assigned `location_id`.
- **Customer / Engineer Registration:** Customer and Engineer flows are separate from Admin/Super Admin/Vendor web login flows but use centralized identity infrastructure. Customer self-registration is indicated by Stitch; exact registration fields, verification, and KYC requirements remain `UNKNOWN / UNVERIFIED`. Vendor accounts are provisioned through the platform/admin process; Vendor self-registration is not confirmed. Engineer onboarding remains Admin-managed in the agreed model; Vendor users do not create Engineer accounts.

### 5.2 Login
- **V0 Admin & Super Admin (`CONFIRMED`):** Shared login via **email and password** returning a signed Bearer JWT token, token lifetime, and `{ id, role }`. Login attempts for unknown emails, wrong passwords, inactive accounts, or soft-deleted accounts must all return an identical generic unauthorized error so account existence is never leaked.
- **Customer:** Separate Customer authentication flow using the centralized identity infrastructure. Stitch depicts Mobile Number + SMS OTP, Email & Password, Google Sign-In, and biometric fast pass; these are visual concepts only. The actual allowed methods, verification requirements, and session policy remain `UNKNOWN / UNVERIFIED`.
- **Service Engineer:** Separate Engineer authentication flow using the same centralized identity infrastructure. Stitch depicts PIN/SMS OTP, face/biometric verification, and geolocation/certification checks; exact backend authentication rules remain `UNKNOWN / UNVERIFIED`.
- **Vendor:** Uses the existing web application/login infrastructure with a distinct Vendor role and strict permissions. Vendor authentication must not inherit Admin or Super Admin privileges.

### 5.3 Email Verification
- **V0:** Not applicable / out of scope for Admin & Super Admin.
- **Ecosystem (Customer / Engineer):** `UNKNOWN / UNVERIFIED` — no verification token lifetime, link flow, or enforcement rules exist in repository documentation.

### 5.4 Google OAuth
- **V0:** Explicitly excluded; Admin/Super Admin use password authentication only.
- **Ecosystem:** Visual "Google" sign-in button appears in [c_03_customer_login/code.html:123-131](../docs/design/c_03_customer_login/code.html), indicating planned Customer social sign-in; OAuth scopes, account linking, and token exchange rules are `UNKNOWN / UNVERIFIED`.

### 5.5 Password Recovery
- **V0 (`CONFIRMED EXCLUSION`):** Explicitly excluded per [docs/development-docs.md §2, §5](../docs/development-docs.md) ("No login/password-reset self-service in V0 — out of scope").
- **Ecosystem:** "Forgot Password?" and "Reset PIN" links appear in Stitch screens (`c_03_customer_login:87`, `se_02_service_engineer_login:148`). Reset token mechanics, OTP recovery, and expiry rules are `UNKNOWN / UNVERIFIED`.

### 5.6 Session Management
- **V0 (`CONFIRMED`):**
  - Stateless JWT authentication; logout is a client-side token discard with server acknowledgement (`POST /v1/auth/logout`).
  - Frontend operations console stores token in `sessionStorage` (`f1_access_token`) for tab-isolated session restoration via `GET /v1/auth/me`.
  - Configurable `session_idle_timeout_minutes` exists in configuration keys (`D-11` notes runtime enforcement is an open decision).
- **Ecosystem:** Multi-device session policies, refresh tokens, and token revocation on disciplinary suspension are `UNKNOWN / UNVERIFIED`.

### 5.7 Account Activation
- **Admins (`CONFIRMED V0`):** Activated/deactivated directly by Super Admin (`is_active`). Inactive or soft-deleted accounts (`is_deleted = true`) are rejected at login.
- **Partners (Vendors & Engineers) (`CONFIRMED V0 / R0`):** Controlled via `status_change_requests` and Super Admin approval. Note: Vendors start in `PENDING_APPROVAL` (`is_active = false`); Engineers start `ACTIVE` (`is_active = true`).
- **Customers / Self-Registered Accounts:** `UNKNOWN / UNVERIFIED`.

---

## 6. Location Management

### 6.1 Service Hubs (`CONFIRMED V0`)
- Locations represent physical operational service hubs/centers (e.g., `"Chennai - Velachery"`, `"Downtown HQ"`).
- Managed exclusively by Super Admin (create, list, rename, toggle `is_active`).
- Duplicate location names are permitted per V0 schema rules (`name VARCHAR NOT NULL`, no uniqueness constraint).

### 6.2 Admin Location Ownership (`CONFIRMED V0`)
- Every operational Admin is assigned to exactly one `location_id` at creation by a Super Admin.
- An Admin cannot view, create, or mutate operational records outside their assigned location.
- Whether inactive locations block existing Admins from operating is recorded as an unresolved policy question ([docs/F1_BACKEND_CODEX_PLAN.md:129](../docs/F1_BACKEND_CODEX_PLAN.md)).

### 6.3 Service Radius (`PROVISIONAL / UNRESOLVED — PO-01, PO-02`)
- Stitch ecosystem documentation (`po_decisions_ecosystem_architecture/code.html:135, 493, 500`) references geo-hash grid radius validation and an **8 km batch broadcast radius (`PO-02`)**, plus **PO-01 (Geo Radius)**.
- Exact city-level vs hub-level radius numbers and dynamic surge thresholds (`sa_02:145`) remain **PROVISIONAL / PENDING PO CONFIRMATION**.

### 6.4 Overlapping Service Areas
- `UNKNOWN / UNVERIFIED` — no confirmed business rule in the repository defines how overlapping hub radii or multi-hub zones are prioritized or resolved.

### 6.5 Nearest-Location Selection
- `UNKNOWN / UNVERIFIED` — while `SYS-01` ("Ingestion & Geo-hash") indicates geospatial hub assignment, the exact nearest-location selection algorithm (straight-line Haversine vs driving distance vs postal PIN mapping) is absent from repository documents.

### 6.6 Cross-Location Restrictions (`CONFIRMED V0`)
- Operational Admins are strictly barred from accessing another location's Inventory or cross-Admin Partners.
- Cross-location Inventory transfers require a policy decision (`D-09` in [Remediation Plan](../docs/F1-Help-Desk-Remediation-Plan.md)).

### 6.7 Engineer Geographical Eligibility
- **V0 (`CONFIRMED`):** Engineers inherit geographical hub context through their owning Admin's assigned `location_id` (or via their Vendor's owning Admin).
- **Ecosystem (`PROVISIONAL`):** Engineers must fall within dispatch radius (`PO-01`, `PO-02`) and pass geofence arrival check (`< 80m` per `PO-13` assumption). Exact cross-zone dispatch rules are `UNKNOWN / UNVERIFIED`.

---

## 7. Customer Management

> **Status Note:** Customer Management is **OUT OF THE ORIGINAL V0 IMPLEMENTATION SCOPE** and is part of the planned backend expansion. Product registration has confirmed baseline requirements; other profile/address/account policies remain partly open.

- **7.1 Profile:** `UNKNOWN / UNVERIFIED` (Stitch `PO-10` references customer phone number and B2B GSTIN for account suspension checks on overdue debt).
- **7.2 Addresses:** `PROVISIONAL (Stitch F1-FSM-SEC-V1)` — Addresses support masked zone display (postal sector + radius, e.g., `"Adyar 600020 - Radius 2.5km"`) prior to `EN_ROUTE`, with exact street/flat revealed only during the active `ADDRESS_REVEALED` / `EN_ROUTE` window (`PO-12`). Multiple saved addresses and address CRUD rules are `UNKNOWN / UNVERIFIED`.
- **7.3 Product Registration (`CONFIRMED`):** A Customer must register the product/device before creating a service request. Product registration requires the Customer to capture and submit a product photo and enter product details. The registered product belongs to that Customer and is the product selected when creating a service request. Exact mandatory product fields, category taxonomy, additional photos, serial-number validation, and ownership-proof requirements remain `OPEN / UNRESOLVED`.
- **7.4 Request History:** `UNKNOWN / UNVERIFIED` — implied by `CUST-01`..`CUST-06` and `c_03_customer_login` ("track doorstep tech repairs"), but detailed filtering/retention rules are absent.

---

## 8. Product Management

> **Status Note:** Customer Product/Device Catalog is **OUT OF THE ORIGINAL V0 IMPLEMENTATION SCOPE** and is included in the planned backend expansion to the extent defined below.

- **8.1 Product Categories:** `PROVISIONAL / PARTIAL` — Stitch `PO-14` explicitly references **laptops** and **laser printers**, while `CUST-01` references "device category". V0 `master_data` holds `inventory_category` and `inventory_type`, not customer product categories. Complete customer product taxonomy is `UNKNOWN / UNVERIFIED`.
- **8.2 Brand and Model:** `UNKNOWN / UNVERIFIED` (Stitch `PO-04` mentions Apple, Cisco, Dell, Microsoft as skill/certification brands).
- **8.3 Serial Number:** `PROVISIONAL (Stitch ENG-03)` — Field Engineer pre-service evidence explicitly captures hardware **serial number** and pre-existing physical defects on arrival (`ENG-03`). Customer-entered serial validation rules are `UNKNOWN / UNVERIFIED`.
- **8.4 Product Images (`CONFIRMED BASELINE`):** At least one product photo captured by the Customer is mandatory during product registration before a service request can be created. Additional photo count, file formats, size limits, and retention remain `OPEN / UNRESOLVED`. Symptom media at ticket creation (`CUST-02`) and Engineer pre-/post-service evidence (`ENG-03`, `ENG-06`) are separate media purposes and remain subject to their own rules.
- **8.5 Product Registration Restrictions (`PARTIALLY CONFIRMED`):** A service request can reference only a product registered to the requesting Customer. Duplicate-product handling, ownership transfer, warranty/serial verification, and proof-of-ownership requirements remain `OPEN / UNRESOLVED`.

---

## 9. Service Request Management

> **Important Distinction:** V0 implements `status_change_requests` (Admin-to-Super-Admin partner activation/deactivation requests). Customer **Service Requests** (repair tickets) are outside the original V0 slice but are part of the planned backend expansion. They are a separate domain from `status_change_requests` and are represented in Stitch's `F1-FSM-REQ-V4` state machine ([po_decisions_ecosystem_architecture/code.html:471-565](../docs/design/po_decisions_ecosystem_architecture/code.html)).

- **9.1 Request Creation (`PARTIALLY CONFIRMED — F1-FSM-REQ-V4`):** Customer must select a product already registered to their own account (Section 7.3) before submitting the service request (`01. REQ_CREATED`). The prototype also depicts a geo pin, device category (`CUST-01`), symptom tags, and initial media (`CUST-02`). Whether the geo pin, category, symptom tags, and initial media are all mandatory, and the exact throttling limits, remain `UNKNOWN / UNVERIFIED`.
- **9.2 Multiple Products:** `UNKNOWN / UNVERIFIED` (Note: `PO-11` describes B2B AMC multi-workstation jobs using a Lead Engineer + child tickets for 2–3 associate technicians, which remains pending PO confirmation).
- **9.3 Category Restrictions:** `UNKNOWN / UNVERIFIED` (Inferred from `SYS-02`: requests match against engineer skill tier/certifications).
- **9.4 Issue Descriptions & 9.5 Condition Photographs:** `PROVISIONAL (Stitch CUST-02)` — Symptom tags and initial media are submitted during ticket creation (`CUST-02`); exact format/max file counts are `UNKNOWN / UNVERIFIED`.
- **9.6 Request Modification:** `UNKNOWN / UNVERIFIED` (Rescheduling is capped at max 2x provisionally under `PO-08`).
- **9.7 Request History:** `PROVISIONAL (Stitch F1-FSM-REQ-V4:474)` — Requires an immutable state-transition audit log (`ISO-27001 Log Trace`).

---

## 10. Engineer Management

### 10.1 Engineer Creation (`CONFIRMED V0`)
- Admins create Service Engineers via the Service Engineer Management flow.
- Mandatory identity fields: Name and Phone Number; optional fields: Email, Address, Skill (`master_data` type `service_engineer_skill`), and Category (`master_data` type `service_engineer_category`).
- Newly created Service Engineers enter operational service as `ACTIVE` (`is_active = true`) under V0 rules.

### 10.2 Direct Engineers (`CONFIRMED V0 + R0 D-03`)
- Created directly under the Admin without a Vendor (`reference_type = admin`, `reference_id = admin.id`).
- Subject to Admin location/creator ownership.
- Under approved decision `D-03`, Direct Engineers must support operational activation/deactivation through `status_change_requests` resolved by Super Admin (currently defective in implementation — see Audit P0.2).

### 10.3 Vendor-Associated Engineers (`CONFIRMED V0 + R0 D-03/D-04`)
- Created under an existing, `ACTIVE` (approved) Vendor owned by the authenticated Admin (`reference_type = vendor`, `reference_id = partner.id`).
- Relationship type (`DIRECT` vs `VENDOR_BASED`) and Vendor association are **strictly immutable after creation** (`docs/development-docs.md §4`, `Remediation Plan §7`).
- Under approved decision `D-04`, deactivating the parent Vendor does **not** automatically deactivate associated Engineers, though an inactive Vendor cannot accept *new* Engineer associations.

### 10.4 Availability (`CONFIRMED INITIAL RULE`) & 10.5 Location Updates (`PROVISIONAL`)
- **Availability:** Initial availability is a manual two-state toggle: `AVAILABLE` / `UNAVAILABLE`. There is no work-hour schedule in this baseline. Only `AVAILABLE` Engineers are eligible for new assignments. Changing to `UNAVAILABLE` must not silently cancel, reassign, or otherwise alter an already active assignment. Availability is distinct from account activation, verification/certification, disciplinary suspension, and assignment occupancy. The precise actor/surface that exposes the toggle must align with the separate Engineer application flow; it must not be inferred from the original passive V0 Admin portal.
- **Location Updates:** Stitch `ENG-02` indicates live GPS telemetry broadcast while `EN_ROUTE` and geofence verification at arrival (`PO-13`, `< 80m`). This remains provisional. Background GPS polling intervals when idle/online are `UNKNOWN / UNVERIFIED`.

### 10.6 Skills and Categories (`CONFIRMED V0`)
- Skills (`service_engineer_skill`) and Categories (`service_engineer_category`) are maintained as separate, independent lookup dimensions in `master_data` ([development-docs.md §1.5](../docs/development-docs.md)) so an engineer's specialty skill and tier/category do not collide.

### 10.7 Engineer Ownership (`CONFIRMED V0`)
- An Admin owns all Direct Engineers they created and all Vendor-based Engineers belonging to Vendors they created (`partners.service.ts` ownership model). Cross-Admin mutation or request submission is forbidden.

---

## 11. Dispatch and Allocation

> **Status Note:** Automated Dispatch is part of the agreed next backend expansion. The strategy below is confirmed at the behavioral level; numeric thresholds and several edge-case policies remain open. Stitch's exact values are not approved defaults.

- **11.1 Mandatory Eligibility (`CONFIRMED PRINCIPLE`):** An Engineer must be eligible before ranking. Eligibility includes valid/verified required skills or certifications and `AVAILABLE` status. Exact certification types, evidence, validity periods, reassessment, suspension, and eligibility behavior for Engineers associated with an inactive Vendor remain `OPEN / UNRESOLVED`.
- **11.2 Balanced Prioritization (`CONFIRMED PRINCIPLE`):** Among eligible Engineers, prioritization balances distance and previous service performance. Customer rating may contribute only when sufficient rating data exists; a newly qualified Engineer must not be disadvantaged solely because they have no ratings. Ranking weights and distance calculation are configurable/design decisions, not fixed values in this specification.
- **11.3 Batch-Based Competitive Dispatch (`CONFIRMED`):** Notify a limited batch of eligible Engineers simultaneously. The first valid acceptance wins. The backend must atomically establish one authoritative active assignment; concurrent acceptances must not create multiple winners. If no Engineer accepts in the current batch, proceed to the next batch. Geographic radius may expand when required.
- **11.4 Configurable Dispatch Parameters (`CONFIRMED`):** Batch size, response timeout, initial radius, and radius expansion/escalation thresholds must be configurable. Stitch assumptions such as top 10 candidates, 8 km radius, and 45-second acceptance window are not confirmed numeric requirements.
- **11.5 Admin Escalation (`CONFIRMED`):** When an assignment exceeds the configured escalation period, notify the respective Admin. This notification does not automatically transfer dispatch ownership. Whether matching continues, pauses, or changes mode after escalation remains open.
- **11.6 No Eligible Engineer / Exhausted Batches (`OPEN`):** The exact sequence for radius expansion, Admin notification, pausing, and eventual customer communication remains to be decided. Continue using configurable controls; do not hard-code an unapproved sequence.
- **11.7 Reassignment (`OPEN / PARTIAL`):** Reassignment after Engineer cancellation, breakdown during travel, or contested diagnosis requires further rules. The default of one authoritative active Engineer assignment remains; multi-Engineer exceptions are unresolved.

---

## 12. Appointment Management

> **Status Note:** Appointment scheduling is outside the original V0 slice and is part of the planned backend expansion. Core ASAP/scheduled behavior is confirmed below; detailed negotiation and rescheduling rules remain open.

- **12.1 Booking Modes (`CONFIRMED`):** The Customer can choose an ASAP service option or a scheduled service option. Exact ASAP dispatch timing and availability guarantees remain to be defined.
- **12.2 Customer-Selected Time Window (`CONFIRMED`):** For scheduled service, the Customer selects a preferred time window. Exact slot granularity, duration, and allowed booking horizon remain `OPEN / UNRESOLVED`.
- **12.3 Engineer Confirmation (`CONFIRMED`):** The Engineer must confirm the Customer's preferred time window. Engineer acceptance of the service request and appointment confirmation are separate events; assignment acceptance alone does not mean the appointment is confirmed.
- **12.4 Alternative Proposals & Negotiation:** Whether the Engineer can counter-propose a different window and the exact negotiation flow remain `OPEN / UNRESOLVED`.
- **12.5 Timeouts:** `UNKNOWN / UNVERIFIED` (except the provisional `-30 min to +15 min` arrival slot tolerance in Stitch).
- **12.6 Rescheduling (`PROVISIONAL — PO-08`):** Stitch proposes a maximum of 2 reschedules. The cap, cutoff rules, and penalties remain `OPEN / UNRESOLVED`.

---

## 13. Service Execution

> **Status Note:** Service execution is outside the original V0 slice. Detailed arrival verification, diagnosis, quotation, evidence, and completion mechanics remain provisional or open unless explicitly marked confirmed below.

- **13.1 Arrival (`PROVISIONAL`):**
  - `05. ADDRESS_REVEALED` / Gate 2: Exact street and apartment details unmask only when Engineer transitions to `06. EN_ROUTE` within the scheduled time slot (`-30 min to +15 min` window).
  - `07. REACHED` / Gate 3: Requires geofence validation (`< 80m` per `PO-13`) **and** verbal Customer **4-digit Arrival OTP** handshake before work timer and pre-service photos unlock (`code.html:671-673`).
- **13.2 Diagnosis (`PROVISIONAL`):** Engineer captures mandatory **Pre-Service Evidence** (hardware serial number + existing physical defects photo, `ENG-03`) and performs diagnostics (`ENG-04`), flagging whether spare parts are needed (`YES`/`NO`).
- **13.3 Work Commencement:** Transitions to `08. IN_PROGRESS` only after OTP handshake and pre-service photo upload (`code.html:539, 672`).
- **13.4 Additional Work & 13.5 Spare Requirements:** If `ENG-04` flags spares = `YES`, ticket transitions to `SPARE_PENDING` while vendor spare routing (`VND-03`..`VND-05`) and/or customer quote signoff (`CUST-05`) execute.
- **13.6 Completion Evidence (`PROVISIONAL`):** `09. REPAIR_COMPLETED` requires post-service test-pass media (`ENG-06`), customer live functional demonstration signoff, and retention under `PO-16` (`Post Evid Retention`).
- **13.7 Completion Conditions (`CONFIRMED`):**
  - Functional post-service verification must be recorded.
  - **Mandatory Financial Rule:** The service request **MUST NOT transition to `COMPLETED` / `ORDER_COMPLETED` until full payment has been successfully recorded**. Customer demo confirmation or automatic timer completion can **never** bypass payment settlement.

---

## 14. Additional Quotations

> **Status Note:** **OUT OF V0 SCOPE** — provisional Stitch flow (`CUST-05`, `PO-09`, `PO-14`/`PO-15`).

- **14.1 Quotation Creation (`PROVISIONAL`):** During `08. IN_PROGRESS`, if extra labor or parts beyond base inspection are required, an estimate/quotation is raised (`CUST-05`).
- **14.2 Customer Approval (`PROVISIONAL`):** Customer reviews and signs off real-time quotation (`CUST-05`). Under `PO-14`/`PO-15` assumptions, if repair estimate `> ₹1,200` is accepted, flat diagnosis fee (`₹249` laptops / `₹349` laser printers) is 100% credited against total labor.
- **14.3 Rejection (`PROVISIONAL`):** If customer declines quote after diagnosis, customer pays the standalone flat inspection/diagnosis fee (`PO-14`/`PO-15` commission split remains an open PO question).
- **14.4 Withdrawal & 14.5 Additional Work Commencement & 14.6 Separate Billing:** Exact quotation withdrawal rules, partial work gating, and whether additional quotations generate separate invoices vs a consolidated final invoice (`10. PAYMENT_PENDING` mentions "Final bill invoice generated with parts breakdown") are `UNKNOWN / UNVERIFIED`.

---

## 15. Inventory Management

### 15.1 Location-Based Inventory (`CONFIRMED V0`)
- Inventory items belong strictly to a physical `location_id` (hub), with `name`, optional `type_id` (`inventory_type` in `master_data`), optional `category_id` (`inventory_category` in `master_data`), integer `units` balance, `price_per_unit` (`DECIMAL(10,2)`), `tax_applicable` boolean, optional `tax_percentage` (`DECIMAL(5,2)`), and `is_active`.
- **Admin Scope:** Can only view and create items in their own assigned `location_id` (server-derived; client `location_id` ignored). Cannot edit or delete. Note: inventory visibility is **location-wide** (shared among multiple Admins assigned to the same location), not creator-isolated.
- **Super Admin Scope:** Global visibility across all locations, optional `location_id` filter, mandatory `location_id` on create, and full edit capability (no delete in V0).
- Whether `units` remains a manual balance vs an atomic movement ledger is an open decision (`D-08`).

### 15.2 Engineer Spare Requests through 15.6 Unused Reservation Release (`PROVISIONAL / OUT OF V0 SCOPE`)
- Stitch ecosystem swimlane (`VND-03`..`VND-06`) depicts:
  - **15.2 Engineer Spare Requests & 15.4 Reservation (`VND-03`):** `In-Stock Query` with SKU barcode reservation.
  - **15.3 Approval:** `UNKNOWN / UNVERIFIED` (whether Admin or Vendor approves, or auto-approved on `CUST-05` signoff).
  - **15.5 Physical Issuance (`VND-04`..`VND-05`):** Hyperlocal runner handoff (`VND-04`) followed by Engineer QR receipt scan delivery acknowledgement (`VND-05`) and 90-day OEM warranty ledger entry (`VND-06`).
  - **15.6 Unused Reservation Release:** `UNKNOWN / UNVERIFIED` — no return/release timeout or restocking rule exists in repository artifacts.

---

## 16. Cancellation and No-Show

> **Status Note:** Cancellation workflows are outside the original V0 slice. The Customer cancellation/travel-charge trigger is confirmed below; Engineer cancellation penalties and Customer no-show mechanics remain provisional/open.

- **16.1 Customer Cancellation (`CONFIRMED RULE`):** Customer cancellation is free (`₹0`) until the Engineer actually starts travelling. Once the Engineer starts travelling (`EN_ROUTE`) **or has reached the Customer location**, a configurable minimum fuel/travel charge applies. The charge trigger is based on the actual `EN_ROUTE` state transition (or recorded arrival if that occurs first), not merely on assignment acceptance or appointment confirmation. The exact amount is not yet confirmed and must be configurable, not hard-coded. Whether the backend only records an amount payable or also initiates collection is `OPEN` because payment gateway integration is excluded from the initial expansion.
- **16.2 Engineer Cancellation (`PROVISIONAL — PO-03`):** Permitted transition `03. ACCEPTED -> REJECTED_BY_ENG`, subject to provisional rejection penalty rules (`PO-03`) and `BREAKDOWN_ALERT` during `06. EN_ROUTE`.
- **16.3 Travel Charges (`CONFIRMED RULE`):** The minimum fuel/travel charge described in 16.1 applies once travel has started or the Engineer has reached the location. The fee amount remains configurable and unconfirmed.
- **16.4 Customer No-Show / Non-Response (`PROVISIONAL — PO-13`):** Upon `07. REACHED`, if the Customer is unresponsive after a proposed 10–15 minute waiting period, the Engineer may be able to mark `NO_SHOW_TIMEOUT`. The exact timeout, warning sequence, evidence requirements, automatic cancellation behavior, and fee handling remain `OPEN / UNRESOLVED`. The Stitch example of ₹199 is not an approved fee.
- **16.5 Warnings & 16.6 Automatic Cancellation:** Automated warning counts and auto-cancel trigger thresholds are `UNKNOWN / UNVERIFIED`.

---

## 17. Payments and Financial Management

### 17.1 Confirmed Core Payment Rule
> **MANDATORY BUSINESS RULE (`CONFIRMED`):**
> **A service request cannot transition to `COMPLETED` (`ORDER_COMPLETED`) until full payment has been successfully recorded.**
> Customer confirmation of repair completion or automatic timeout completion **must never bypass this requirement**.

### 17.2 Payment Collection & Recording (`PROVISIONAL / OUT OF V0 SCOPE`)
- **Cash Collection:** `UNKNOWN / UNVERIFIED` (whether cash-on-delivery/doorstep cash reconciliation with engineer wallet is supported alongside digital gateways is not established in repo).
- **Digital Payment Recording (`PROVISIONAL — CUST-06, PO-10`):** Stitch depicts UPI / NetBanking / Card payment via Razorpay webhooks at `10. PAYMENT_PENDING`. Under provisional `PO-10`, if payment fails at doorstep and remains unresolved after 15 minutes, the ticket escalates (`ESCALATED_DISPUTE` / "Debt Outstanding") — whether overdue > 48 hours suspends customer accounts across phone and GSTIN remains pending PO confirmation.

### 17.3 Invoice Generation & 17.4 Additional Bills (`PROVISIONAL`)
- `10. PAYMENT_PENDING` triggers final bill invoice generation with itemized parts breakdown (`code.html:554`). Additional bills and GST invoicing rules are `UNKNOWN / UNVERIFIED`.

### 17.5 Engineer Earnings, 17.6 Commission & 17.7 Manual Payouts (`PROVISIONAL`)
- `SYS-06` ("Commission Split: Escrow to wallet deposit") and `PO-06`/`PO-07` (wallet payout freeze on `SUSPENDED_DISCIPLINARY` vs withdrawal permitted on `SUSPENDED_ADMIN_EXPIRED`), `PO-09` (50% diagnostic reversal deduction assumption), `PO-11` (15% Lead Engineer AMC override assumption), and `PO-14` (commission split on standalone diagnosis fees) represent provisional engineering hypotheses awaiting PO sign-off.
- Manual payout schedules, bank/UPI settlement cycles, and TDS/tax rules are `UNKNOWN / UNVERIFIED`.
- In V0, `configurations` stores `min_service_charge` (`500` seeded) and pricing keys, though runtime enforcement in pricing calculations is out of V0 scope (`D-10`, `D-11`).

---

## 18. Communication

> **Status Note:** **OUT OF V0 SCOPE**.

- **18.1 Customer-Engineer Chat & 18.2 Chat History & 18.3 Access Following Reassignment:** `UNKNOWN / UNVERIFIED` — no chat schema, moderation rules, masked calling/VoIP specs, or post-reassignment thread visibility rules are present in repository files.
- **18.4 Push Notifications & 18.5 Retry Mechanism (`PROVISIONAL`):** Stitch references real-time dispatch broadcast push pings to top 10 engineers (`SYS-03`), audio alert countdowns (`ENG-01`), arrival IVR & push pings (`PO-13`), and 30-day certification expiry alerts (`PO-04`). Retry intervals and fallback SMS/WhatsApp rules are `UNKNOWN / UNVERIFIED`.
- **18.6 Admin Notification (`CONFIRMED BEHAVIOR / CHANNEL OPEN`):** The respective Admin must be notified when an assignment exceeds the configured escalation period. Exact delivery channels, retries, delivery receipts, and fallback behavior remain `OPEN / UNRESOLVED`.

---

## 19. Ratings and Feedback

> **Status Note:** **OUT OF V0 SCOPE** (except Super Admin request decision feedback in V0 Remediation P1.6).

- **Customer Service Ratings (`PROVISIONAL`):** Captured at settlement (`CUST-06`). Stitch `PO-06` notes a provisional disciplinary suspension trigger if an engineer's average rating falls **below 3.8**. Stitch `PO-11` raises an open question on prorating rating deductions across multi-engineer AMC jobs. Detailed star scales, review text moderation, and customer ratings of engineers vs engineers rating customers are `UNKNOWN / UNVERIFIED`.
- **Administrative Request Decision Feedback (`V0 REMEDIATION P1.6 / D-15`):** Super Admin rejection (and optional approval) feedback on `status_change_requests` should be persisted and surfaced read-only to the requesting Admin. Mandatory vs optional policy remains open under `D-15`.

---

## 20. Notifications and Escalations

- **Dispatch Escalation (`CONFIRMED BEHAVIOR`):** Notify the respective Admin when an assignment exceeds its configured escalation period. This notification does not itself imply automatic Admin takeover. Matching behavior after escalation must follow separately configured/approved rules.
- **Dispute Escalations (`PROVISIONAL`):** Unresolved payment failure (`PAYMENT_PENDING -> ESCALATED_DISPUTE`) or contested misdiagnosis (`PO-09`) escalates for supervisory investigation.
- **Certification Expiry Alerts (`PROVISIONAL — PO-04`):** Automated notification 30 days prior to 12-month skill certification expiry.
- **Exact Escalation Tiers & SLA Timers:** `UNKNOWN / UNVERIFIED` beyond the provisional Stitch examples above.

---

## 21. Complete Business Workflows

### Workflow 21.1 — V0 Partner & Operations Workflows (`CONFIRMED`)
1. **Admin Provisioning:** Super Admin creates Location -> Super Admin creates Admin assigned to Location -> Admin logs in with email/password -> Backend derives `location_id` from Admin record on all subsequent operations.
2. **Vendor Onboarding:** Admin submits Vendor creation -> Vendor persisted as `PENDING_APPROVAL` (`is_active = false`) + `StatusChangeRequest` (`VENDOR_ONBOARDING`, `pending`) created atomically -> Super Admin reviews in queue ->
   - **Approve:** Vendor transitions to `ACTIVE` (`is_active = true`); request marked `approved`.
   - **Reject:** Vendor transitions to `REJECTED` (`is_active = false`); request marked `rejected` (feedback capture pending P1.6). Resubmission policy remains open (`D-05`).
3. **Engineer Registration:**
   - **Direct:** Admin creates Engineer with `DIRECT` relationship (`reference_type = admin`, `reference_id = admin.id`, `ACTIVE`).
   - **Vendor-Based:** Admin selects an `ACTIVE` Vendor owned by themselves -> creates Engineer (`reference_type = vendor`, `reference_id = vendor.id`, `ACTIVE`). Relationship & Vendor are immutable thereafter.
4. **Partner Operational Activation / Deactivation (`D-03`, `D-04`):** Admin submits activation/deactivation request with reason -> Super Admin approves or rejects in transaction -> On approval, partner transitions `ACTIVE <-> INACTIVE`. Vendor deactivation leaves existing associated Engineers' operational statuses unchanged (`D-04`).
5. **Inventory Management:** Super Admin adds/updates items for any chosen `location_id`; Admin adds items auto-tagged to their own `location_id` and views location stock read-only.

### Workflow 21.2 — Customer Registration (`PROVISIONAL / UNVERIFIED`)
Customer opens gateway -> selects Customer role -> authenticates via Mobile SMS OTP / Email+Password / Google / Biometrics (`c_03_customer_login`) -> completes profile & address setup (`UNVERIFIED` steps marked `UNKNOWN`).

### Workflow 21.3 — Product Registration (`CONFIRMED BASELINE`)
Customer captures and submits at least one product photo -> enters product details -> registers the product under their own Customer account -> selects that registered product when creating a service request. Exact mandatory detail fields, category taxonomy, duplicate handling, and ownership-proof rules remain open.

### Workflow 21.4 — Service Request Creation (`PARTIALLY CONFIRMED`)
Customer selects a product already registered to their own account -> supplies the request details required by the approved form (prototype depicts device category, pinned address, symptom descriptions, and initial media) -> ticket enters `01. REQ_CREATED` (`F1-FSM-REQ-V4`). Exact mandatory fields beyond the registered-product prerequisite remain open.

### Workflow 21.5 — Dispatch (`CONFIRMED STRATEGY; PARAMETERS PARTLY OPEN`)
System filters for mandatory eligibility (required verified skills/certifications and `AVAILABLE` status) -> applies balanced prioritization using distance and prior service performance, with customer rating only when sufficient data exists -> notifies a limited batch simultaneously -> first valid acceptance atomically becomes the single active assignment -> if no valid acceptance occurs, proceeds to the next batch and may expand geographic radius -> notifies the respective Admin after the configured escalation period. Batch size, timeout, radius, ranking weights, exhausted-search behavior, and post-escalation handling remain configurable/open.

### Workflow 21.6 — Appointment Scheduling (`CONFIRMED BASELINE`)
Customer chooses ASAP or scheduled service. For scheduled service, Customer selects a preferred time window and the assigned Engineer confirms it. Assignment acceptance and appointment confirmation are separate events. Alternative proposals, timeouts, slot duration, and reschedule limits remain open.

### Workflow 21.7 — Service Execution (`PROVISIONAL`)
Within slot tolerance (`-30m` to `+15m`), engineer moves to `06. EN_ROUTE` and exact street address unmasks (`05. ADDRESS_REVEALED`, Gate 2) -> engineer arrives within `< 80m` geofence -> customer provides 4-digit Arrival OTP (`07. REACHED`, Gate 3) -> engineer uploads pre-service photos + serial number (`ENG-03`) and starts diagnostics (`08. IN_PROGRESS`) -> completes repair (`ENG-05`), captures post-service media (`ENG-06`), and demonstrates working device (`09. REPAIR_COMPLETED`).

### Workflow 21.8 — Additional Quotation (`PROVISIONAL`)
During `08. IN_PROGRESS`, if extra repair/parts are needed -> quotation submitted to customer (`CUST-05`) -> Customer approves (diagnosis fee credited if threshold met per `PO-14`) or declines (flat inspection fee applies). Withdrawal mechanics `UNKNOWN`.

### Workflow 21.9 — Spare Request (`PROVISIONAL`)
Engineer flags spare required (`ENG-04`) -> ticket enters `SPARE_PENDING` -> Vendor/Hub inventory queried & SKU reserved (`VND-03`, `SYS-05`) -> hyperlocal runner dispatches spare (`VND-04`) -> engineer scans QR receipt (`VND-05`) -> 90-day OEM warranty logged (`VND-06`). Unused release mechanics `UNKNOWN`.

### Workflow 21.10 — Payment (`CONFIRMED RULE + PROVISIONAL MECHANICS`)
`09. REPAIR_COMPLETED` moves to `10. PAYMENT_PENDING` -> itemized final invoice generated -> customer pays full amount (UPI/Card/NetBanking; cash rules `UNVERIFIED`) -> payment failure past 15m escalates (`PO-10`) -> **only once full payment is recorded** can ticket advance to `COMPLETED`.

### Workflow 21.11 — Completion (`CONFIRMED RULE + PROVISIONAL MECHANICS`)
Full payment verified -> `11. ORDER_COMPLETED` -> escrow commission split deposited to engineer wallet (`SYS-06`) -> customer rating recorded (`CUST-06`) -> post-repair warranty activated (`PO-17`, provisional 90 days).

### Workflow 21.12 — Cancellation (`PROVISIONAL`)
Customer cancels prior to acceptance (`REQ_CREATED -> CANCELLED`) or post-address reveal (`ADDRESS_REVEALED -> CANCELLED_PENALTY`); or Engineer rejects after accept (`ACCEPTED -> REJECTED_BY_ENG`, `PO-03`) or triggers transit breakdown (`EN_ROUTE -> BREAKDOWN_ALERT`).

### Workflow 21.13 — No-Show (`PROVISIONAL — PO-13`)
Engineer arrives at location (`< 80m` geofence) -> automated IVR & push pings trigger -> customer unresponsive for waiting window (10–15 min) -> engineer captures facade photo and marks `NO_SHOW_TIMEOUT` -> provisional ₹199 travel charge handling (pending PO confirmation).

### Workflow 21.14 — Follow-Up Service Request (`PROVISIONAL — PO-09, PO-17`)
Customer contests repair or claims within provisional 90-day warranty (`PO-17`) / misdiagnosis dispute (`PO-09`) -> secondary engineer assigned for zero-fee inspection (`request_management_lifecycle_a_12_a_13:321, 462`) -> liability arbitration (`PO-09`).

---

## 22. Business Rules Register

| Rule ID | Domain | Description | Confirmation Status | Source | Related Rules | Dependencies | Open Questions |
|---|---|---|---|---|---|---|---|
| **BR-01** | RBAC / Auth | Super Admin and Admin have strict role separation; Admin operations are bounded by server-verified `location_id` and JWT identity. | `CONFIRMED` | `development-docs.md §2`, `domain-business-rules.md §1–2` | BR-02, BR-12 | Auth, Admins, Locations | Inactive location effect on assigned Admins |
| **BR-02** | Locations | Admins belong to one assigned `location_id` and cannot view or mutate data outside it. Duplicate location names are allowed. | `CONFIRMED` | `development-docs.md §1.3, §2` | BR-01, BR-10 | Locations | — |
| **BR-03** | Vendors | Vendors are created by Admins in `PENDING_APPROVAL` (`is_active = false`) with an atomic `VENDOR_ONBOARDING` status request and require Super Admin approval. | `CONFIRMED` | `domain-business-rules.md §3–4`, `M2_PARTNER_LIFECYCLE.md` | BR-04, BR-07 | Partners, StatusRequests | `D-02` (creator vs location visibility), `D-05` (resubmission policy) |
| **BR-04** | Vendors | Vendor onboarding state (`PENDING_APPROVAL` / `REJECTED` / approved) is distinct from operational active status (`ACTIVE` / `INACTIVE`). | `CONFIRMED` | `domain-business-rules.md §4`, `Remediation Plan §7` | BR-03 | Partners | M2 schema backfill policy for legacy rows |
| **BR-05** | Engineers | Engineers are strictly either `DIRECT` (referenced to owning Admin) or `VENDOR_BASED` (referenced to an active Vendor owned by the Admin). | `CONFIRMED` | `development-docs.md §1.5`, `domain-business-rules.md §5–6` | BR-06, BR-07 | Partners, MasterData | — |
| **BR-06** | Engineers | Engineer relationship type and associated Vendor are immutable after creation. | `CONFIRMED` | `development-docs.md §4`, `Remediation Plan §4 P1.1` | BR-05 | Partners | — |
| **BR-07** | Partner Lifecycle | Admins cannot directly activate or deactivate Vendors or Engineers; all changes go through `status_change_requests` resolved by Super Admin (`D-03`). | `CONFIRMED` | `M2_PARTNER_LIFECYCLE.md`, `R0 Specs §1 D-03` | BR-03, BR-08 | Partners, StatusRequests | Direct Engineer path currently broken (P0.2) |
| **BR-08** | Vendor Deactivation | Deactivating a Vendor does not automatically deactivate its associated Engineers, but prevents new Engineer creation under it (`D-04`). | `CONFIRMED` | `R0 Specs §1 D-04, §4` | BR-05, BR-07 | Partners, StatusRequests | Dispatch eligibility for inactive vendor's engineers out of R0 scope |
| **BR-09** | Status History | Admins have read-only visibility into their own submitted status requests (Milestone 17) and no approval/rejection authority. | `CONFIRMED` | `development-docs.md §4.4`, `domain-business-rules.md §10` | BR-07 | StatusRequests | `D-15` (rejection feedback policy) |
| **BR-10** | Inventory | Admins can only view and add Inventory auto-tagged to their own assigned location (shared at location scope); Super Admins manage globally; no delete in V0. | `CONFIRMED` | `development-docs.md §1.7, §2`, `domain-business-rules.md §11` | BR-02 | Inventory, Locations | `D-06`..`D-09` (taxonomy, duplicates, stock ledger, transfers) |
| **BR-11** | Master Data | System-critical discriminators (`partner_type`, `reference_type`) must use immutable internal identifiers independent of editable display text (`D-01`). | `CONFIRMED` | `R0 Specs §1 D-01, §3` | BR-05, BR-07 | MasterData, Partners | `D-12` (master-data `is_active` toggle policy), P2.3 duplicates |
| **BR-12** | Security | Authorization, ownership, and location checks must be enforced server-side; frontend never bypasses or trusts client-supplied owner/location IDs. | `CONFIRMED` | `AGENTS.md §2.10`, `domain-business-rules.md §12` | All | Auth guards & Services | — |
| **BR-13** | Payments / Lifecycle | **A service request cannot transition to `COMPLETED` until full payment has been successfully recorded.** Customer confirmation or automatic completion must never bypass this rule. | `CONFIRMED` | Task Directive §17; aligns with `10. PAYMENT_PENDING -> 11. ORDER_COMPLETED` | — | Future ServiceRequest & Payments modules | Payment failure grace handling (`PO-10`) |
| **BR-14** | Security / Privacy | Customer street address and phone remain masked until Engineer enters `EN_ROUTE` within slot window (`F1-FSM-SEC-V1`), and work cannot begin without Customer Arrival OTP. | `PROVISIONAL` | `po_decisions_ecosystem_architecture/code.html:645-675` | — | Future Customer, Request, Execution | `PO-12` privacy masking details |
| **BR-15** | Dispatch | Tickets broadcast to top 10 verified candidates within batch radius (8 km provisional) with 45-second accept window. | `PROVISIONAL` | `po_decisions_ecosystem_architecture/code.html:144, 177, 498-505` | BR-14 | Future Dispatch | `PO-01`, `PO-02`, `PO-03` |
| **BR-16** | Product Registration | Customer must register a product with at least one captured product photo before creating a service request; the product belongs to that Customer. | `CONFIRMED` | Stakeholder decision recorded in this revision | BR-17 | Customer, Products, ServiceRequests | Mandatory product fields, taxonomy, duplicate/ownership-proof rules |
| **BR-17** | Appointment | Customer may choose ASAP or scheduled service; for scheduled service, Customer selects a preferred time window and Engineer confirms it. Assignment acceptance is separate from appointment confirmation. | `CONFIRMED` | Stakeholder decision recorded in this revision | BR-15 | Dispatch, Appointments | Slot duration, counter-proposals, timeouts, reschedule policy |
| **BR-18** | Cancellation / Travel Charge | Cancellation is free until Engineer starts travelling; after `EN_ROUTE` or arrival, configurable minimum fuel/travel charge applies. | `CONFIRMED` | Stakeholder decision recorded in this revision | BR-17 | ServiceRequests, Dispatch, Pricing | Amount and collection/recording mechanism |
| **BR-19** | Engineer Availability | Initial availability is manual `AVAILABLE` / `UNAVAILABLE`; only available Engineers are eligible for new jobs; changing availability does not silently alter active assignments. | `CONFIRMED` | Stakeholder decision recorded in this revision | BR-20 | Engineers, Dispatch | Exact UI/actor surface and interaction with later certification/suspension policy |
| **BR-20** | Dispatch Strategy | Competitive batch dispatch; first valid acceptance wins atomically; one authoritative active assignment; next batch follows if no acceptance; radius may expand; batch/radius/timeout are configurable. | `CONFIRMED` | Stakeholder decision recorded in this revision | BR-19 | Dispatch, Engineers | Numeric thresholds, exhausted-search behavior, post-escalation handling |
| **BR-21** | Engineer Prioritization | Mandatory eligibility precedes balanced ranking by distance and prior performance; rating applies only with sufficient data and must not disadvantage new qualified Engineers. | `CONFIRMED PRINCIPLE` | Stakeholder decision recorded in this revision | BR-20 | Dispatch, Ratings | Ranking weights and data sufficiency threshold |
| **BR-22** | Vendor Engineer Access | Admin creates/manages Vendor-associated Engineers; Vendor has read-only access to its own Engineers only; cross-Vendor access is prohibited server-side. | `CONFIRMED` | Stakeholder decision recorded in this revision | BR-23 | Identity, Vendors, Engineers | Vendor visibility beyond Engineer directory (e.g. jobs/reports) remains excluded/open |
| **BR-23** | Identity Architecture | Admin/Super Admin/Vendor use the existing web login infrastructure with distinct role permissions; Customer and Engineer have separate authentication flows over centralized identity infrastructure. | `CONFIRMED ARCHITECTURE` | Stakeholder decision recorded in this revision | BR-22 | Identity, RBAC, All Applications | Actual credential methods, session and recovery policies |
| **BR-24** | Dispatch Concurrency | Concurrent Engineer acceptances must result in exactly one valid active assignment; acceptance must be handled atomically. | `REQUIRED IMPLEMENTATION GUARANTEE` | Consequence of confirmed BR-20 | BR-20 | Dispatch, Database Transactions | Concrete concurrency strategy to be selected during technical design |

---

## 23. Decision Register

### 23.1 Architectural & Remediation Decisions (`D-01` through `D-15`)
Sources: [docs/F1-Help-Desk-Remediation-Plan.md §5](../docs/F1-Help-Desk-Remediation-Plan.md), [docs/F1-Help-Desk-R0-Technical-Specifications.md §1](../docs/F1-Help-Desk-R0-Technical-Specifications.md), [docs/00-project-control/PROJECT_STATUS.md §10](../docs/00-project-control/PROJECT_STATUS.md).

| ID | Decision Topic | Status | Recorded Decision / Unresolved Scope | Source |
|---|---|---|---|---|
| **D-01** | Identifier architecture (`master_data`) | `CONFIRMED` | Use immutable internal system identifiers (`code`) separate from editable display labels (`text`). Backend logic compares `code` exclusively. | `R0 Specs §1`, `PROJECT_STATUS.md §10` |
| **D-02** | Vendor visibility scope | `UNRESOLVED` | Choosing between creating-Admin-only visibility vs all-Admins-at-same-location visibility (current V0 code enforces creating-Admin-only). | `Remediation Plan §5` |
| **D-03** | Direct vs Vendor-associated Engineer status policy | `CONFIRMED` | Both Direct and Vendor-associated Engineers use the existing status-change request and Super Admin approval mechanism, with relationship-specific validation. | `R0 Specs §1`, `PROJECT_STATUS.md §10` |
| **D-04** | Effect of Vendor deactivation on associated Engineers | `CONFIRMED` | Deactivating a Vendor does not automatically change the operational status of associated Engineers. Inactive Vendors cannot accept new Engineer associations. | `R0 Specs §1`, `PROJECT_STATUS.md §10` |
| **D-05** | Vendor resubmission policy after rejection | `UNRESOLVED` | Policy needed on whether/when rejected Vendors may resubmit onboarding requests (backend logic exists; UI & policy confirmation open). | `Remediation Plan §5` |
| **D-06** | Inventory category/type source | `UNRESOLVED` | Confirm whether inventory category/type uses `master_data` lookup rows vs free text (current backend uses `master_data` FKs; frontend drops them). | `Remediation Plan §5` |
| **D-07** | Duplicate Inventory name policy | `UNRESOLVED` | Confirm uniqueness scope if any: global, per location, per category/type, or allowed (currently allowed). | `Remediation Plan §5` |
| **D-08** | Inventory `units` stock semantics | `UNRESOLVED` | Decide whether `units` remains an editable absolute balance or requires atomic movement/ledger semantics. | `Remediation Plan §5` |
| **D-09** | Cross-location Inventory transfer approval/history | `UNRESOLVED` | Define policy before expanding inventory movement across locations. | `Remediation Plan §5` |
| **D-10** | `min_service_charge` ownership | `UNRESOLVED` | Confirm whether `min_service_charge` stays in general `configurations` or moves to a future pricing module. | `Remediation Plan §5` |
| **D-11** | Configuration runtime enforcement | `UNRESOLVED` | Determine which configuration keys must enforce runtime behavior vs remain stored settings. | `Remediation Plan §5` |
| **D-12** | Master-data activation/deactivation policy | `UNRESOLVED` | Determine whether `master_data.is_active` requires an API/UI toggle endpoint. | `Remediation Plan §5` |
| **D-13** | Configuration audit history | `UNRESOLVED` | Determine which configuration edits require actor/timestamp/old-new value/reason history. | `Remediation Plan §5` |
| **D-14** | Editable Admin profile fields & authorized editor | `UNRESOLVED` | Confirm which Admin profile fields are editable and who may edit them (preventing location/privilege self-escalation). | `Remediation Plan §5` |
| **D-15** | Rejection feedback policy | `UNRESOLVED` | Confirm whether Super Admin decision feedback is mandatory or optional and which request types require it. | `Remediation Plan §5` |

### 23.2 Historical V0 Build & Lifecycle Decisions
Sources: [docs/M2_PARTNER_LIFECYCLE.md](../docs/M2_PARTNER_LIFECYCLE.md), [docs/F1_BACKEND_CODEX_PLAN.md](../docs/F1_BACKEND_CODEX_PLAN.md), [docs/CHANGELOG.md](../docs/CHANGELOG.md).

| ID / Context | Decision Summary | Status | Source |
|---|---|---|---|
| **M2-Dec-1** | Use one lifecycle representation coordinating Vendor onboarding and operational activation. | `CONFIRMED` | `M2_PARTNER_LIFECYCLE.md §2` |
| **M2-Dec-2** | Admins request Vendor/Engineer activation/deactivation; Super Admins decide. Direct Super Admin partner activation disabled in service layer. | `CONFIRMED` (Superseded legacy direct toggle) | `M2_PARTNER_LIFECYCLE.md §2`, `partners.service.ts:470-474` |
| **M2-Dec-3** | Engineers may be created only under an approved, eligible (`ACTIVE`) Vendor owned by the authenticated Admin. | `CONFIRMED` | `M2_PARTNER_LIFECYCLE.md §2` |
| **M7-Dec-1** | `POST /v1/super-admin/config` added as approved extension to original GET/PATCH docs. | `CONFIRMED` | `CHANGELOG.md:298, 347` |
| **M17-Dec-1** | Added read-only `GET /v1/admin/status-requests` and `location_name` in inventory responses, superseding the original V0 fire-and-forget request exclusion. | `CONFIRMED` | `CHANGELOG.md:43`, `development-docs.md §4.4` |
| **ADR-PK** | Integer identity `SERIAL` primary keys across all tables (no UUIDs). | `CONFIRMED` | `development-docs.md`, `AGENTS.md §1` |

### 23.3 Stakeholder-Confirmed Expansion Decisions (Recorded 2026-12-01)

These decisions were made explicitly during product planning and supersede conflicting provisional assumptions in Stitch artifacts. They do not imply that the corresponding features are already implemented.

| ID | Topic | Confirmed Decision | Still Open |
|---|---|---|---|
| **EXP-01** | Backend direction | Extend the existing backend; do not create a disconnected replacement. Inspect current code and database before finalizing architecture/schema. | Module boundaries and migration plan |
| **EXP-02** | Identity | Shared centralized identity infrastructure; Admin/Super Admin/Vendor use the existing web login infrastructure with distinct roles/permissions; Customer and Engineer use separate authentication flows. | Credentials, verification, recovery, refresh/session rules |
| **EXP-03** | Vendor engineers | Admin creates and manages Vendor engineers. Vendor is read-only for its own engineers. No Vendor create/edit/approve/suspend/delete authority. Strict tenant isolation. | Vendor access to jobs, reports, or other operational data |
| **EXP-04** | Product registration | Customer must capture a product photo, enter product details, and register the product before creating a service request. Product belongs to Customer. | Exact fields, categories, duplicate handling, proof of ownership |
| **EXP-05** | Availability | Manual `AVAILABLE` / `UNAVAILABLE` toggle initially; no work-hour scheduling. Only available engineers receive new assignments. Active assignments are not silently changed by going unavailable. | Exact interaction surface and edge-case controls |
| **EXP-06** | Dispatch | Competitive batch dispatch; first valid acceptance wins; one authoritative assignment; next batch if no response; expand radius if required; notify Admin after configured escalation. | Numeric values and no-eligible/exhausted-batch behavior |
| **EXP-07** | Prioritization | Mandatory eligibility, then balanced distance and prior performance; use rating only with sufficient data; protect new qualified engineers from cold-start disadvantage. | Weights and sufficiency threshold |
| **EXP-08** | Appointment | ASAP and scheduled options. Customer selects preferred scheduled time window; Engineer confirms. Acceptance and appointment confirmation are distinct. | Slot length, counter-proposals, timeouts, rescheduling |
| **EXP-09** | Cancellation | Free until Engineer starts travel. After `EN_ROUTE` or arrival, configurable minimum fuel/travel charge applies. | Exact amount and payable-recording vs collection mechanism |
| **EXP-10** | Payments | Payment gateway integration is excluded from the initial expansion. Full-payment-before-completion remains a confirmed future lifecycle rule. | Manual collection/recording and payment failure policies |
| **EXP-11** | Spare procurement | Full spare procurement subsystem is excluded from the initial expansion. | Whether a minimal spare requirement/status record is included |

### 23.4 Stitch Prototype PO Assumptions (`PO-01` through `PO-18`)

**Source distinction:** The Product Checkpoint document has its own PO-01..PO-18 list (e.g. assessment, vendor assessment, vendor contract, certification, liability, payment failure, disputes, and notification evidence). Do not merge rows by matching ID alone; match by checkpoint title and source document.
The IDs in this table refer specifically to the PO assumption cards in [the Stitch ecosystem architecture prototype](../docs/design/po_decisions_ecosystem_architecture/code.html). They are **not the same numbering system** as the PO checkpoints in the separate Product Checkpoint document. These prototype assumptions are explicitly tagged `PENDING PO CONFIRMATION` and must not be treated as approved requirements.

| Checkpoint ID | Topic / Description | Status | Repository Evidence |
|---|---|---|---|
| **PO-01** | Geo Radius limits for ticket creation & location assignment | `PROVISIONAL / UNRESOLVED` | `po_decisions_ecosystem_architecture/code.html:493` (detail card not expanded) |
| **PO-02** | Batch broadcast radius (8 km / top 10 candidates assumption) | `PROVISIONAL / UNRESOLVED` | `code.html:500` |
| **PO-03** | Engineer rejection penalty within 45s accept / post-accept cancellation | `PROVISIONAL / UNRESOLVED` | `code.html:507` |
| **PO-04 & PO-05** | Engineer certification validity (6–12 mo, 30-day alert, 14-day grace on single exam failure) | `PROVISIONAL / UNRESOLVED` | `code.html:368-383, 781-785` |
| **PO-06 & PO-07** | Disciplinary suspension (`SUSPENDED_DISCIPLINARY`, rating < 3.8, freezes wallet) vs admin cert expiry (`SUSPENDED_ADMIN_EXPIRED`, allows withdrawal) | `PROVISIONAL / UNRESOLVED` | `code.html:392-407, 786-790` |
| **PO-08** | Appointment rescheduling cap (Max 2x assumption) | `PROVISIONAL / UNRESOLVED` | `code.html:514` |
| **PO-09** | Incorrect diagnosis & contradiction liability model (50% penalty, zero-fee revisit, Triage SLA breach protocol) | `PROVISIONAL / UNRESOLVED` | `code.html:272-287, 761-765`, `a_12_a_13:321` |
| **PO-10** | Payment failure & negative balance policy (15 min doorstep failure -> Debt Outstanding, 48 hr phone/GSTIN suspension question) | `PROVISIONAL / UNRESOLVED` | `code.html:296-311, 766-770` |
| **PO-11** | Multi-engineer & B2B AMC job assignment & billing (15% Lead Engineer override, prorated rating deduction question) | `PROVISIONAL / UNRESOLVED` | `code.html:320-335, 771-775` |
| **PO-12** | Customer privacy masking & 2-hr unmasked window (`ADDRESS_REVEALED`) | `PROVISIONAL / UNRESOLVED` | `code.html:518-521` |
| **PO-13** | Customer no-show timeout, geofence, evidence, and En Route speed/traffic SLA | `PROVISIONAL / UNRESOLVED`; cancellation travel-charge trigger is separately `CONFIRMED` in BR-18 | `code.html:344-359, 528, 535, 776-780` |
| **PO-14 & PO-15** | Configurable rate cards & diagnosis fee (₹249 laptop / ₹349 printer, credited if repair > ₹1,200; commission split on unaccepted diagnosis fee) | `PROVISIONAL / UNRESOLVED` | `code.html:416-438, 791-795` |
| **PO-16** | Post-service evidence media retention policy | `PROVISIONAL / UNRESOLVED` | `code.html:549` (full specification `UNKNOWN`) |
| **PO-17** | Post-repair warranty policy (90-day warranty assumption) | `PROVISIONAL / UNRESOLVED` | `code.html:563` (full terms `UNKNOWN`) |
| **PO-18** | Referenced in registry header (`PO-01 through PO-18`), not individually detailed in repository HTML | `UNKNOWN` | `code.html:263` |

---

## 24. Non-Functional Requirements

The requirements below preserve the existing V0 constraints and add baseline correctness/security expectations for the next backend expansion. They are not claims about current implementation status.

| Category | Established Requirement | Status | Source / Notes |
|---|---|---|---|
| **Database Keys** | Integer `SERIAL` / identity primary keys across all tables (UUIDs prohibited). | `CONFIRMED` | `AGENTS.md §1`, `development-docs.md` |
| **Transport / DB Security** | PostgreSQL connections require TLS (`ssl: { rejectUnauthorized: true }`). Secrets/credentials must never be logged or committed. | `CONFIRMED` | `AGENTS.md §4`, `app.module.ts:23` |
| **Password Security** | Passwords hashed with `bcrypt` (`bcryptjs`, 10 salt rounds in Admin create & Super Admin seed); hashes never returned in any API response. | `CONFIRMED` | `admins.service.ts:98`, `admins.controller.ts:44` |
| **Input Validation** | Strict server-side DTO validation rejecting unknown properties (`whitelist: true`, `forbidNonWhitelisted: true`). | `CONFIRMED` | `configure-app.ts:36`, `AGENTS.md` |
| **Error Privacy** | Authentication endpoints return identical generic 401 errors across unknown email, wrong password, inactive, and soft-deleted accounts. | `CONFIRMED` | `auth.service.ts:34-40` |
| **API Versioning & Docs** | URI versioning `/v1/*` with OpenAPI 3 / Swagger UI at `/api/docs`. | `CONFIRMED` | `configure-app.ts:38-42` |
| **UI Error Integrity** | No silent fallback to mock state on API error when backend URL is configured. | `CONFIRMED` | `testing-and-quality.md §3` |
| **Auditability (Ecosystem)** | Immutable request transition audit trail (`ISO-27001 Log Trace` noted in Stitch). | `PROVISIONAL` | `po_decisions_ecosystem_architecture/code.html:474` |
| **Performance / Latency / Uptime SLAs** | API latency targets, concurrent user limits, and availability SLAs. | `UNKNOWN` | Not defined in repository docs (Stitch shows illustrative placeholders only). |
| **Data Retention / Storage Limits** | Media retention duration (`PO-16`), upload byte limits beyond `max_vendor_attachment_mb` config key. | `UNKNOWN` | Not specified in repository docs. |
| **Tenant Isolation** | Vendor and other organization-scoped reads/writes must enforce tenant ownership on the server; client-supplied IDs must never grant access to another tenant's records. | `REQUIRED FOR EXPANSION` | Confirmed Vendor access boundary; implementation strategy to be validated. |
| **Transactional State Changes** | State transitions that update the request and its authoritative assignment/history must be committed consistently; partial state changes must not be exposed. | `REQUIRED FOR EXPANSION` | Architecture quality constraint. |
| **Concurrent Assignment** | Competing Engineer acceptance requests must be resolved atomically so exactly one active assignment wins. | `REQUIRED FOR EXPANSION` | BR-20 / BR-24. |
| **Idempotency** | Retried client requests, webhook/event deliveries, and background-job execution must not create duplicate business effects where idempotency is required. | `RECOMMENDED DESIGN REQUIREMENT` | Exact endpoint/event scope to be defined in technical design. |
| **Audit History** | Important service-request state transitions and administrative decisions should retain actor, timestamp, previous state, new state, and relevant reason/evidence references. | `REQUIRED FOR EXPANSION` | Exact retention and audit schema to be defined. |
| **Background Processing** | Timeouts, dispatch batch progression, escalation notifications, and retryable integrations must be designed so they can run reliably outside a single HTTP request lifecycle. | `REQUIRED FOR EXPANSION` | Queue/worker technology is intentionally deferred to feasibility discussion. |
| **Observability** | Backend expansion must define structured logs, correlation/request identifiers, error monitoring, and operational visibility for dispatch/notification failures. | `RECOMMENDED DESIGN REQUIREMENT` | Metrics, retention, and SLA targets remain to be set. |

---

## 25. Out-of-Scope Features

### 25.1 Exclusions from the Original V0 Admin/Super Admin Slice

Consolidated list of features excluded from the original V0 Admin/Super Admin product slice ([development-docs.md §5](../docs/development-docs.md), [Remediation Plan §2](../docs/F1-Help-Desk-Remediation-Plan.md), [project-overview.md §5](../docs/agent-context/project-overview.md)):
1. Customer mobile/web application and registration/booking flows.
2. Service Engineer mobile application and live GPS/OTP field workflows.
3. Vendor self-service portal.
4. Automated geospatial dispatch/matching engine.
5. Appointment scheduling/negotiation engine.
6. Payment gateways, invoicing, commissions, escrow, wallet payouts, and billing ledgers.
7. Additional quotation approval flows.
8. Stock reservation/consumption/procurement/purchase-order ledgers.
9. Real-time customer-engineer chat and push/IVR notification pipelines.
10. Certification expiry automation, disciplinary suspension workflows, dispute resolution, and 90-day warranty revisits.
11. Self-service password reset / forgot-password / Google OAuth.
12. Delete endpoints for Inventory items and core Master Data rows.

### 25.2 Exclusions from the Initial Backend Expansion
Unless separately approved, the initial expansion does not include:
1. Payment gateway integration, automated payouts, escrow/wallet accounting, or full financial settlement subsystem.
2. Full spare procurement, vendor stock reservation, runner dispatch, purchase orders, and stock consumption ledgers.
3. Finalized dispute arbitration, misdiagnosis liability automation, warranty/revisit automation, and multi-Engineer coordination/billing.
4. Unapproved Stitch-only numeric assumptions (including 8 km, top 10, 45 seconds, 80 m, ₹199, ₹249/₹349, 3.8 rating threshold, or 90-day warranty) as fixed business rules.

This list does not remove the confirmed payment-completion rule or the confirmed cancellation travel-charge rule; it distinguishes business rules from the implementation subsystems needed to collect/settle money.

---

## 26. Open Product Decisions

Before expanding V0 or resolving P1/P2/ecosystem work, stakeholders must resolve:
1. **V0 Remediation Gates:** `D-02` (vendor visibility scope), `D-05` (rejected vendor resubmission), `D-06` (inventory taxonomy source), `D-07` (inventory duplicate names), `D-08` (stock units vs ledger), `D-09` (cross-location transfers), `D-10`/`D-11` (configuration runtime enforcement & pricing ownership), `D-12` (master-data `is_active` toggle), `D-13` (config audit history), `D-14` (editable Admin fields & authority), `D-15` (rejection feedback policy).
2. **Stitch Prototype Assumptions:** Review the Stitch-specific PO assumption cards (`PO-01`..`PO-18`) without confusing them with the separately numbered Product Checkpoint document. Prioritize misdiagnosis liability, payment failure, multi-Engineer AMC, no-show handling, rate cards, and diagnosis-fee mechanics.
3. **Source Reconciliation:** The Product Checkpoint Markdown and DOCX versions contain differences in some checkpoint statuses and use a separate PO numbering system from the Stitch prototype. Preserve those differences in a source reconciliation register and resolve them with the Product Owner; do not silently select one version. Explicit decisions in this revision supersede conflicting provisional assumptions, while unaddressed details remain open.
4. **Customer/Engineer Identity:** Confirm actual login methods, verification, recovery, and session policies without treating prototype screens as approved backend requirements.
5. **Product Registration:** Confirm mandatory product fields, supported device taxonomy, duplicate registration policy, serial-number handling, and ownership verification.
6. **Dispatch:** Confirm numeric batch size, response timeout, initial/expanded radius, ranking weights, behavior when no eligible Engineer exists, exhausted-batch behavior, and Admin handling after escalation.
7. **Service Execution:** Confirm arrival verification mechanism (OTP, app confirmation, or another method), evidence requirements, diagnosis/quotation scope, and completion confirmation.
8. **Cancellation & No-Show:** Confirm configurable fuel-charge amount, charge recording/collection mechanism, waiting period, warning sequence, and customer no-show handling.
9. **Vendor Workspace:** Confirm whether Vendor read-only visibility is limited to its own Engineers or later includes assigned jobs/status/reports.
10. **Expansion Architecture:** Validate modular boundaries, database changes, background processing, notifications, media storage, and deployment against the existing codebase and database before implementation.

---

## 27. Glossary

| Term | Definition |
|---|---|
| **Admin** | Location-scoped operational manager assigned to one `location_id`. |
| **Super Admin** | Global platform administrator with configuration, hub, admin, global inventory, and approval authority. |
| **Location / Service Hub** | Physical branch or operational service area (`locations` table). |
| **Partner** | Unified V0 entity (`partners` table) representing either a Vendor or a Service Engineer, differentiated by `partner_type_id`. |
| **Vendor** | Third-party partner organization onboarded by an Admin (`PENDING_APPROVAL`) requiring Super Admin approval (`ACTIVE`), capable of owning Vendor-based Service Engineers. |
| **Direct Service Engineer** | Service Engineer added directly by an Admin (`reference_type = admin`, `reference_id = admin.id`). |
| **Vendor-Based Service Engineer** | Service Engineer registered under an Admin-owned active Vendor (`reference_type = vendor`, `reference_id = partner.id`). |
| **Master Data** | Generic `master_data` lookup table storing grouped values (`partner_type`, `reference_type`, `inventory_type`, `inventory_category`, `service_engineer_skill`, `service_engineer_category`). |
| **Status Change Request** | V0 `status_change_requests` workflow entry submitted by an Admin to onboard a Vendor or activate/deactivate a Partner, resolved by a Super Admin. |
| **Service Request** | Future ecosystem repair ticket raised by a Customer (`F1-FSM-REQ-V4`, distinct from V0 `status_change_requests`). |
| **PO Checkpoint (`PO-01`..`PO-18`)** | Provisional ecosystem engineering assumption requiring Product Owner ratification. |
| **Backend Expansion** | Planned extension of the existing backend beyond the original V0 Admin/Super Admin slice. |
| **Centralized Identity** | Shared identity infrastructure with separate application authentication flows and role/policy boundaries. |
| **Authoritative Active Assignment** | The single Engineer assignment recognized as active for a service request at a given time. |

---

## 28. Document Change History

| Version | Date | Author | Summary of Changes |
|---|---|---|---|
| `1.0.0-baseline` | 2026-12-01 | Antigravity Agent | Initial consolidated Master Product Specification synthesizing V0 developer docs, R0/Remediation decisions (`D-01`..`D-15`), Stitch ecosystem designs (`F1-FSM-*`, `PO-01`..`PO-18`), and confirmed payment-completion constraints. |
| `1.0.1` | 2026-12-01 | Product planning revision | Clarifies original V0 vs next backend expansion; incorporates confirmed decisions for identity, Vendor Engineer access, product registration, Engineer availability, dispatch strategy/prioritization, appointment scheduling, and cancellation travel-charge trigger; adds business rules, expansion decision register, backend correctness/security requirements, and updated open-decision list. Retains unresolved Stitch assumptions and checkpoint source conflicts as open. |
