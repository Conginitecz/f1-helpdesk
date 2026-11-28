# Project Overview — F1 Help Desk

## 1. Product Purpose
**F1 Help Desk** is an administrative help desk management web application designed for hardware service operations. It provides centralized operational oversight, user administration, partner coordination (vendors and service engineers), location management, master data configuration, and inventory tracking.

The V0 slice of the repository implements the web-based management dashboards for **Super Admin** and **Admin** personnel.

---

## 2. Target Users & Supported Roles
The application strictly supports two user roles:

1. **Super Admin (`SUPER_ADMIN`)**
   - Global administrator with cross-location visibility.
   - Manages administrative user accounts (`admins`), locations, system configurations, master data catalogs, and global inventory.
   - Has direct activation/deactivation authority over administrators and partners.
   - Evaluates and resolves (approves/rejects) status change requests submitted by operational Admins.

2. **Admin (`ADMIN`)**
   - Branch/location-level operational administrator.
   - Strictly scoped to an assigned `location_id`.
   - Onboards and manages local service engineers (directly or under an Admin-owned vendor).
   - Onboards local vendors (awaiting Super Admin approval).
   - Submits activation/deactivation requests for engineers and vendors to the Super Admin.
   - Manages inventory items tagged strictly to the Admin's assigned location.

---

## 3. Main Application Modules
- **Authentication**: Shared login interface returning role, JWT token, and user identity profile (`/v1/auth/*`).
- **Super Admin Dashboard**: Operational metrics, Admin account creation and management, direct partner status control, and status request resolution.
- **Admin Operational Dashboard**: Location-specific overview, vendor management, service engineer lifecycle management, and status request submission.
- **Partner Management**: Unified management of Vendors and Service Engineers via polymorphic relationship models.
- **Status Change Request Lifecycle**: Asynchronous request-approval mechanism for partner onboarding and activation/deactivation.
- **Inventory Management**: Part and component tracking with location scoping and pricing configuration.
- **System Configuration & Master Data**: Key/value system settings (service charges) and configurable lookup categories (skills, categories, partner types).

---

## 4. Current Project Scope (V0)
- Super Admin and Admin web dashboards only.
- RESTful HTTP API with URI path versioning (`/v1/*`).
- Interactive OpenAPI / Swagger documentation (`/api/docs`).
- Full server-side authorization and ownership enforcement.
- Integer identity primary keys across all relational entities.

---

## 5. Explicitly Out-of-Scope Functionality
The following capabilities are strictly excluded from the current repository scope:
- **Mobile Applications**: Customer-facing mobile apps and Service Engineer field apps are not in this repository.
- **Financial Modules**: Customer payments, engineer commission calculations, payout gateways, and ledger accounting.
- **Matching Engine**: Automated dispatch or matchmaking between customer service tickets and service engineers.
- **Self-Service Password Reset**: No "forgot password" or public password reset workflows.
- **Advanced Lifecycle**: Certification expiry automation, disciplinary suspensions, and dispute handling workflows.

---

## 6. Authoritative Documentation References
For detailed historical specifications and task contracts, consult:
- [AGENTS.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/AGENTS.md) — Root operating contract and safety rules.
- [development-docs.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/development-docs.md) — Core entity schemas, V0 contracts, and API routes.
- [F1_BACKEND_CODEX_PLAN.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/F1_BACKEND_CODEX_PLAN.md) — Authorization boundaries and milestone changelog.
- [M2_PARTNER_LIFECYCLE.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/M2_PARTNER_LIFECYCLE.md) — Partner lifecycle states and boundary audit.
- [backend/README.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/backend/README.md) — Backend configuration and Swagger guidelines.
