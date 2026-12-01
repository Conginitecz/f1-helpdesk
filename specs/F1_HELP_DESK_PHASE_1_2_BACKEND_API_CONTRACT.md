# F1 Help Desk — Phase 1 & Phase 2 Backend API Contract

**Document ID:** F1-BE-API-PH1-PH2  
**Version:** 1.0.0-draft  
**Date:** 2026-12-01  
**Status:** Draft API contract for engineering review  
**Parent document:** `F1_HELP_DESK_PHASE_WISE_BACKEND_IMPLEMENTATION_SPEC.md`

---

## 1. Purpose and scope

This document defines the initial API contract for the first two backend expansion phases. It is intended to be directly usable by a backend developer implementing modules and by the project owner reviewing them through Swagger and Postman.

It covers:

- Customer profile and address APIs.
- Customer product registration.
- Customer Service Request creation and retrieval.
- Engineer operational profile/availability APIs.
- Vendor read-only Engineer directory access.
- Admin manual assignment.
- Engineer assignment retrieval and accept/reject actions.
- Service Request and Assignment history.

It does **not** define the entire marketplace API. Automated dispatch, appointment negotiation, OTP, evidence workflows, quotations, procurement, payment gateway, commissions, payouts and advanced disputes are later-phase work or remain subject to Product Owner decisions.

All route names below are **proposed contract routes**, not claims that they already exist in the current repository. Before implementation, compare them with the actual route inventory and avoid duplicates.

## 2. Contract conventions

### 2.1 Existing backend conventions to preserve

- Base path: `/v1`
- REST API implemented with NestJS.
- Controllers are thin; services own business logic and repository access.
- DTO validation uses the existing global strict `ValidationPipe`.
- Swagger/OpenAPI documentation is required.
- Authentication and role guards must be server-side.
- TypeORM migrations manage schema; `synchronize` remains disabled.
- Existing V0 uses integer identity primary keys.
- Do not expose password hashes, internal secrets or unrestricted entity objects.

### 2.2 Proposed roles

Use the existing role values where they already exist. The names below describe authorization intent and are not a mandate to rename current enums.

| Actor | Access |
|---|---|
| `CUSTOMER` | Own profile, addresses, products and requests |
| `ENGINEER` | Own Engineer profile, availability and assignments |
| `ADMIN` | Operational requests and manual assignment within authorized operational scope |
| `SUPER_ADMIN` | Global operational oversight where authorized |
| `VENDOR` | Read-only access to its own associated Engineer directory only |

Vendor permissions are deliberately narrow: Vendor cannot create, edit, approve, suspend or delete Engineer records.

### 2.3 Common response envelope

The existing API's exact response envelope must be inspected before implementation. The following is a proposed illustrative convention only:

```json
{
  "data": {},
  "meta": {}
}
```

Do not wrap responses in a new envelope if doing so breaks the existing API convention. Follow the established project response pattern consistently.

### 2.4 Common error semantics

Use NestJS HTTP exceptions and the existing project error shape. Expected status codes:

| Status | Meaning |
|---|---|
| `400` | DTO validation failure or invalid state transition |
| `401` | Missing/invalid authentication |
| `403` | Authenticated actor lacks permission |
| `404` | Resource not found within actor's permitted scope |
| `409` | Conflict, duplicate state transition or assignment race |
| `413` | Upload exceeds configured size limit |
| `415` | Unsupported media type |
| `429` | Rate limit, if rate limiting is implemented |
| `500` | Unexpected server failure; no sensitive internals exposed |

For ownership-protected resources, decide whether the API returns `404` rather than `403` to avoid revealing that another user's resource exists. Apply one consistent policy.

### 2.5 Identifiers and timestamps

- Use existing integer identity IDs in API paths unless current repository conventions dictate otherwise.
- Use ISO-8601 timestamps with timezone offsets or UTC `Z`.
- Persist timestamps consistently in UTC.
- Do not accept ownership IDs such as `customerId`, `vendorId`, `adminId` or `engineerId` from a client when they can be derived from the authenticated principal.
- Use explicit pagination parameters and stable ordering for list endpoints.

## 3. Domain model and relationship principles

The following are logical domain concepts. They are not a final database schema. Inspect existing entities and migrations before selecting table names or relations.

### 3.1 Identity and Customer

A Customer identity must be centrally managed and must not be represented by trusting a `customerId` in request bodies.

Logical fields:
- identity/user ID;
- customer profile ID if separate;
- display name;
- verified phone/email fields only when verification policy is approved;
- account status;
- created/updated timestamps.

Credential method, OTP provider, email/password, Google sign-in, recovery, session renewal and account verification rules remain OPEN.

### 3.2 Customer Address

Logical fields:
- address ID;
- owning Customer ID;
- address label (optional);
- recipient/contact details (policy dependent);
- address line fields;
- locality/city/state/postal code/country;
- latitude/longitude if location capture is approved;
- delivery/service instructions (optional);
- active/deleted marker;
- created/updated timestamps.

Ownership must be derived from the authenticated Customer. Exact-address disclosure to Engineers is controlled by request lifecycle and is not granted by ordinary address CRUD.

### 3.3 Registered Product

Logical fields:
- product ID;
- owning Customer ID;
- category/product type reference;
- brand/model (if collected);
- serial number (if collected);
- user-provided description;
- registration status;
- created/updated timestamps.

At least one product photo is required before a product is considered registered and eligible for Service Request creation. Exact mandatory fields, category taxonomy, serial-number validation, duplicate handling, ownership proof and photo-count limits remain OPEN.

### 3.4 Media metadata

Do not store arbitrary public file URLs as trusted evidence. Store metadata such as:
- media ID;
- owner/customer ID or uploader identity;
- related entity type and ID;
- storage key/object reference;
- original filename (sanitized);
- MIME type;
- byte size;
- checksum if adopted;
- upload timestamp;
- media purpose (`PRODUCT_PHOTO`, `ISSUE_PHOTO`, etc.);
- access/retention status.

The actual storage provider and upload protocol must be selected in the technical design. Use signed or otherwise authorized upload/download access. Never accept a client-supplied storage key as proof of ownership.

### 3.5 Service Request

Logical fields:
- request ID;
- owning Customer ID;
- registered Product ID;
- selected service category;
- issue description;
- issue media references;
- service address reference;
- requested mode (`ASAP` or `SCHEDULED`) when this field is approved;
- preferred time window when scheduled;
- lifecycle status;
- created/updated timestamps;
- optional linked previous request ID for future dispute/revisit requests.

A request must reference a product owned by the authenticated Customer. Initial request creation is distinct from assignment acceptance and appointment confirmation.

### 3.6 Engineer

Existing V0 uses a unified `partners` entity for Vendors and Service Engineers. Extend that model carefully. Do not introduce a duplicate Engineer master record.

Engineer-specific concepts may include:
- link to existing partner/engineer record;
- identity/user linkage for Engineer login;
- certification/assessment eligibility;
- manual availability (`AVAILABLE` / `UNAVAILABLE`);
- service skills/categories;
- location/operational area when approved.

A Vendor's Engineers remain individually assessed and approved. Vendor association does not confer eligibility.

### 3.7 Assignment

Logical fields:
- assignment ID;
- Service Request ID;
- Engineer/partner ID;
- assigned-by actor ID/type;
- assignment status;
- assigned/accepted/rejected/cancelled timestamps;
- rejection/reassignment reason where applicable;
- active/current marker or equivalent state derivation;
- history/audit timestamps.

A single-engineer Service Request has one authoritative active assignment at a time. Concurrent acceptance/assignment must be protected transactionally.

## 4. API inventory

### 4.1 Customer APIs

| Method | Proposed route | Purpose | Actor |
|---|---|---|---|
| `GET` | `/v1/customer/me` | Get own Customer profile | Customer |
| `PATCH` | `/v1/customer/me` | Update permitted profile fields | Customer |
| `GET` | `/v1/customer/addresses` | List own addresses | Customer |
| `POST` | `/v1/customer/addresses` | Create address | Customer |
| `GET` | `/v1/customer/addresses/:addressId` | Get own address | Customer |
| `PATCH` | `/v1/customer/addresses/:addressId` | Update own address | Customer |
| `DELETE` | `/v1/customer/addresses/:addressId` | Deactivate/delete address per retention policy | Customer |
| `GET` | `/v1/customer/products` | List own registered products | Customer |
| `POST` | `/v1/customer/products` | Register product after required photo upload | Customer |
| `GET` | `/v1/customer/products/:productId` | Get own product | Customer |
| `PATCH` | `/v1/customer/products/:productId` | Update permitted product details | Customer |
| `GET` | `/v1/customer/service-requests` | List own requests | Customer |
| `POST` | `/v1/customer/service-requests` | Create request for own registered product | Customer |
| `GET` | `/v1/customer/service-requests/:requestId` | Get own request and permitted history | Customer |
| `POST` | `/v1/customer/service-requests/:requestId/cancel` | Request cancellation subject to lifecycle rules | Customer |

`DELETE` is soft-delete/deactivation by default in this proposal. Confirm retention and audit requirements before implementation.

### 4.2 Engineer APIs

| Method | Proposed route | Purpose | Actor |
|---|---|---|---|
| `GET` | `/v1/engineer/me` | Get own Engineer profile | Engineer |
| `GET` | `/v1/engineer/availability` | Get own availability | Engineer |
| `PATCH` | `/v1/engineer/availability` | Set `AVAILABLE` / `UNAVAILABLE` | Engineer |
| `GET` | `/v1/engineer/assignments` | List own assignments | Engineer |
| `GET` | `/v1/engineer/assignments/:assignmentId` | Get own assignment details | Engineer |
| `POST` | `/v1/engineer/assignments/:assignmentId/accept` | Accept an assignment | Engineer |
| `POST` | `/v1/engineer/assignments/:assignmentId/reject` | Reject an assignment with reason if required | Engineer |

Engineer authentication and identity mapping are prerequisites. Do not implement these routes by accepting an arbitrary `engineerId` in the request body or query string.

### 4.3 Admin APIs

| Method | Proposed route | Purpose | Actor |
|---|---|---|---|
| `GET` | `/v1/admin/service-requests` | List operational requests using permitted filters | Admin |
| `GET` | `/v1/admin/service-requests/:requestId` | Get request details within authorized scope | Admin |
| `GET` | `/v1/admin/service-requests/:requestId/eligible-engineers` | Retrieve eligible Engineers for manual assignment | Admin |
| `POST` | `/v1/admin/service-requests/:requestId/assignments` | Create manual assignment | Admin |
| `GET` | `/v1/admin/service-requests/:requestId/assignments` | View assignment history | Admin |
| `POST` | `/v1/admin/assignments/:assignmentId/reassign` | Initiate reassignment with reason | Admin |

Admin scope must be derived from authenticated Admin permissions and existing location/ownership rules. Do not accept a client-supplied location ID as authority.

### 4.4 Vendor APIs

| Method | Proposed route | Purpose | Actor |
|---|---|---|---|
| `GET` | `/v1/vendor/engineers` | List own associated Engineers (read-only) | Vendor |
| `GET` | `/v1/vendor/engineers/:engineerId` | Get own associated Engineer details (read-only) | Vendor |

No Vendor write endpoints are included. Vendor must not create, edit, approve, suspend or delete Engineer records. Every query must constrain results by the authenticated Vendor identity.

### 4.5 Lookup APIs

Existing Master Data endpoints should be reused where they are appropriate and safe. New customer product/service taxonomies must not be assumed to be identical to inventory taxonomies or existing Engineer skill/category lookups.

Proposed future read-only lookup routes, only if existing routes do not already cover the need:
- `GET /v1/lookups/product-categories`
- `GET /v1/lookups/service-categories`

Taxonomy ownership, hierarchy and labels must be approved before implementation.

## 5. DTO contracts

The following DTOs describe the intended shape, not a finalized validation schema. Exact names and field requirements must be aligned with the existing codebase and approved taxonomy.

### 5.1 Create Customer Address

```json
{
  "label": "Home",
  "recipientName": "Customer Name",
  "contactPhone": "9XXXXXXXXX",
  "addressLine1": "Flat / House / Building",
  "addressLine2": "Street / Area",
  "locality": "Velachery",
  "city": "Chennai",
  "state": "Tamil Nadu",
  "postalCode": "600042",
  "country": "India",
  "latitude": 12.975,
  "longitude": 80.22,
  "instructions": "Call on arrival"
}
```

Validation:
- Required address components must be finalized in the field policy.
- Validate phone format according to the supported country policy.
- Validate coordinate ranges when coordinates are accepted.
- Do not accept `customerId`, `userId`, `createdBy` or tenant ownership fields.
- Treat `instructions` as untrusted text; sanitize output contexts.

### 5.2 Register Product

Illustrative request after media upload has completed:

```json
{
  "categoryId": 12,
  "brand": "Dell",
  "model": "Inspiron",
  "serialNumber": "OPTIONAL-UNTIL-POLICY-DECIDED",
  "description": "15-inch laptop",
  "photoMediaIds": [501]
}
```

Validation:
- At least one valid product photo media ID is required.
- Every media ID must belong to the authenticated Customer and be eligible for product registration.
- Category must be an active allowed product category.
- Do not trust arbitrary public image URLs.
- Brand/model/serial mandatory status is OPEN.
- Duplicate serial-number behavior is OPEN.

### 5.3 Create Service Request

Illustrative request:

```json
{
  "productId": 901,
  "addressId": 301,
  "serviceCategoryId": 22,
  "issueDescription": "Laptop powers on but does not boot into the operating system.",
  "issueMediaIds": [601, 602],
  "serviceMode": "ASAP",
  "preferredTimeWindow": null
}
```

Scheduled example:

```json
{
  "productId": 901,
  "addressId": 301,
  "serviceCategoryId": 22,
  "issueDescription": "Laptop screen flickers intermittently.",
  "issueMediaIds": [],
  "serviceMode": "SCHEDULED",
  "preferredTimeWindow": {
    "startAt": "2026-12-05T10:00:00+05:30",
    "endAt": "2026-12-05T12:00:00+05:30"
  }
}
```

Validation:
- Product must belong to the authenticated Customer.
- Address must belong to the authenticated Customer.
- Service category must be active and valid.
- At least one registered product is a prerequisite; product photo requirement is enforced at registration.
- Issue description length and media limits must be finalized.
- If `serviceMode` is `SCHEDULED`, a valid time window is required.
- If `serviceMode` is `ASAP`, a scheduled window should be omitted/null.
- This API creates a request only; it does not accept an Engineer or confirm an appointment.
- Do not accept a request status from the client.

### 5.4 Update Engineer Availability

```json
{
  "availability": "UNAVAILABLE"
}
```

Allowed values:
- `AVAILABLE`
- `UNAVAILABLE`

Validation:
- Engineer identity is derived from the authenticated Engineer principal.
- A change to `UNAVAILABLE` does not cancel active assignments.
- Certification expiry/suspension/license cancellation must be evaluated independently from this manual availability state.

### 5.5 Reject Assignment

```json
{
  "reasonCode": "UNABLE_TO_ATTEND",
  "reasonText": "Unable to attend within the requested time window."
}
```

The reason code list and whether free-text reason is mandatory are OPEN. The API must not allow an Engineer to reject another Engineer's assignment.

### 5.6 Manual assignment

```json
{
  "engineerId": 712,
  "notes": "Assigned by branch operations."
}
```

The `engineerId` is a target resource selected by an authorized Admin; the Admin identity and location/ownership scope must come from the authenticated principal. Validate Engineer eligibility and availability at assignment time. `notes` must not override eligibility rules.

## 6. Endpoint behavior and acceptance rules

### 6.1 Customer profile

`GET /v1/customer/me`
- Returns only the authenticated Customer's permitted profile fields.
- Never returns credential hashes, OTP secrets or internal auth tokens.

`PATCH /v1/customer/me`
- Allows only explicitly permitted profile fields.
- Ignores no unknown properties silently; strict validation should reject unsupported fields.
- Does not allow role, account status, verification state or identity ownership changes.

### 6.2 Customer addresses

Create/list/get/update/deactivate routes:
- Always derive Customer ownership from the authenticated principal.
- Never use a request-body Customer ID to establish ownership.
- Return only the Customer's own addresses.
- Prevent address ID enumeration from exposing another Customer's address.
- Do not reveal an address to an Engineer merely because the Engineer can access an assignment preview.
- Keep address history or soft-deletion behavior consistent with retention policy.

### 6.3 Product registration

`POST /v1/customer/products`
- Validate product category.
- Validate at least one uploaded photo reference.
- Confirm each media record belongs to the Customer.
- Persist product and media association transactionally.
- Product must not be request-eligible until registration succeeds.
- Do not infer product taxonomy from inventory categories.

### 6.4 Service Request creation

`POST /v1/customer/service-requests`
- Derive Customer ID from auth.
- Validate product and address ownership.
- Validate service category.
- Persist initial request state and initial event in one transaction.
- Do not dispatch automatically in Phase 1 unless a separately approved dispatch trigger is implemented later.
- Return request ID, initial status and created timestamp.
- Prevent client from setting assignment, Engineer, payment, completion or internal escalation fields.

### 6.5 Admin request listing

`GET /v1/admin/service-requests`
Proposed query parameters:
- `status`
- `serviceCategoryId`
- `createdFrom`
- `createdTo`
- `page`
- `limit`
- `sort`

Rules:
- Enforce Admin operational scope server-side.
- Validate date ranges and pagination bounds.
- Use stable ordering.
- Do not expose another branch's operational data.

### 6.6 Eligible Engineer lookup

`GET /v1/admin/service-requests/:requestId/eligible-engineers`
- Return only Engineers who satisfy mandatory eligibility rules.
- Initial eligibility includes approved/verified status and `AVAILABLE`.
- Also enforce skill/category compatibility where the mapping is confirmed.
- Do not include certification-expired, suspended, cancelled or unavailable Engineers.
- Do not apply rating ranking until rating policy/data sufficiency is approved.
- Distance ranking may be shown only when valid location data and a selected distance method exist.
- Return a reason/status for exclusion only if safe and useful; do not leak sensitive internal records.

### 6.7 Manual assignment

`POST /v1/admin/service-requests/:requestId/assignments`
- Validate request exists and is assignable.
- Validate Admin authorization and operational scope.
- Validate Engineer exists and is eligible at the time of assignment.
- Prevent more than one authoritative active assignment for a single-engineer request.
- Persist assignment and request event atomically.
- Record assigning Admin and timestamp.
- Return `409 Conflict` if another assignment has already won or the request is no longer assignable.
- Do not overwrite historical assignment rows.

### 6.8 Engineer assignment retrieval

Engineer routes must use the authenticated Engineer identity:
- List only own assignments.
- Return only the minimum Customer and request data needed at the pre-appointment stage.
- Mask exact street address and private contact details until the approved disclosure stage.
- Ensure media URLs are access-controlled and scoped to the assignment.

### 6.9 Engineer accept/reject

Accept:
- Confirm assignment belongs to the authenticated Engineer.
- Confirm assignment is still pending and request is still assignable.
- Confirm Engineer remains eligible and available.
- Apply state transition transactionally.
- If a competing acceptance has already won, return `409 Conflict`.
- Never allow an expired/replaced assignment to win.

Reject:
- Confirm assignment belongs to the authenticated Engineer.
- Confirm it is still pending.
- Record rejection and reason.
- Mark assignment as rejected; preserve history.
- Trigger the approved manual reallocation path in Phase 2.
- Automated next-batch dispatch belongs to Phase 3.

### 6.10 Vendor Engineer directory

Vendor routes:
- Resolve Vendor identity from auth.
- Filter every query by that Vendor's own association.
- Read-only.
- Do not expose Engineers owned by another Vendor even if IDs are guessed.
- Do not allow Vendor-supplied filters to remove tenant scoping.

## 7. Request and assignment state model

### 7.1 Product checkpoint working request lifecycle

The source checkpoint records this working lifecycle:

`Requested → Engineers notified → Accepted → Time confirmed → Address revealed → En route → Reached → In progress → Repair completed → Payment pending → Payment completed → Order completed / Cancelled`

This is the broader working state sequence, not a requirement to implement every state in Phase 1 or 2.

### 7.2 Phase 1 states

Minimum Phase 1 state:
- `REQUESTED`

Additional internal states such as `CANCELLED` should be added only with an approved cancellation transition and actor policy. Do not create unused states solely because they appear in a future workflow.

### 7.3 Phase 2 assignment states

Proposed assignment states:
- `PENDING_RESPONSE`
- `ACCEPTED`
- `REJECTED`
- `CANCELLED`
- `SUPERSEDED`

These names are proposed and must be aligned with existing conventions before migration.

### 7.4 State transition controls

- State transitions must be implemented through domain services, not arbitrary PATCH of a status field.
- Every transition records actor, timestamp, prior state, new state and reason/context where applicable.
- Invalid transitions return `400` or `409` consistently.
- A completed request is not reopened for a later issue; create a new linked request when that later workflow is implemented.
- Payment-before-completion remains a confirmed future lifecycle rule; Phase 1/2 must not expose a path that falsely marks an unpaid request completed.

## 8. Concurrency and transaction requirements

Manual assignment and Engineer acceptance are race-sensitive.

Minimum guarantee:
- For a single-engineer request, exactly one authoritative active assignment exists at a time.
- Two Admins cannot independently create active assignments for the same request.
- Two Engineers cannot both accept the same request/assignment.
- A stale or expired assignment cannot win after reassignment.

Implementation must use an appropriate PostgreSQL transaction and locking/constraint strategy selected after inspecting the existing schema and TypeORM version. Possible approaches include row-level locking, conditional updates and unique partial indexes where supported by the actual schema strategy. The implementation must prove the guarantee through PostgreSQL-backed concurrency tests.

Do not rely only on an in-process mutex; it does not protect multiple application instances.

## 9. Security and authorization matrix

| Resource/action | Customer | Engineer | Admin | Vendor | Super Admin |
|---|---|---|---|---|---|
| Own Customer profile | Read/update allowed fields | No | No by default | No | As separately authorized |
| Own Customer addresses | CRUD/deactivate per policy | No direct access | Operational access only if justified | No | As separately authorized |
| Own registered products | CRUD permitted fields | Assigned-request preview only | Operational view if required | No | As separately authorized |
| Own Service Requests | Create/read/cancel per lifecycle | Assigned requests only | Operational scope | No by default | Global scope if approved |
| Engineer profile | No | Own profile | Manage under V0/Admin rules | Read own Vendor Engineers only | Global operational governance |
| Engineer availability | No | Own toggle | Operational override only if approved | No | Governance if approved |
| Manual assignment | No | No | Authorized operational scope | No | Global if approved |
| Accept/reject assignment | No | Own assignment only | No acting as Engineer | No | No acting as Engineer |

The table is a proposed authorization matrix. Existing Super Admin/Admin behavior and the confirmed Vendor read-only rule take precedence. Any additional Admin access to Customer data must be justified and documented.

## 10. Media upload contract

Product registration requires at least one captured product photo. The upload mechanism is not finalized in the source requirements.

Recommended two-step pattern (PROPOSED):
1. Customer requests an upload authorization or uploads to a controlled media endpoint.
2. Backend validates file metadata and ownership, stores media metadata, and returns a media ID.
3. Customer references that media ID when registering a product.
4. Product registration verifies the media belongs to the Customer and has the correct purpose/state.

Do not accept arbitrary external URLs as proof of a product photo.

Security checks:
- allowlist MIME types;
- verify actual file signature where possible;
- enforce configured byte limits;
- generate opaque storage keys;
- prevent path traversal;
- restrict read access;
- record uploader and association;
- malware scanning may be added based on infrastructure/security review;
- define retention/deletion policy.

Exact media storage provider, upload size, allowed formats, count and retention remain OPEN.

## 11. Pagination, filtering and sorting

For list APIs:
- Use consistent `page` and `limit` or the repository's existing pagination convention.
- Apply a maximum page size.
- Validate filters and date ranges.
- Use stable sorting with a unique tie-breaker such as ID.
- Do not expose unbounded collection endpoints.
- Do not allow client filters to bypass tenant or ownership predicates.

Example response metadata (illustrative only):

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 0
  }
}
```

Align with the existing response contract before implementation.

## 12. Swagger/OpenAPI requirements

Every endpoint must document:
- summary and description;
- allowed role(s);
- Bearer authentication requirement;
- path/query/body DTOs;
- validation constraints;
- success response schema and status;
- expected error responses;
- pagination metadata;
- privacy/field-masking behavior where relevant.

Swagger must not publish secrets, real customer data or example credentials. Keep example IDs clearly illustrative.

## 13. Postman verification plan

Create a Postman collection grouped by domain.

### 13.1 Customer test flow
1. Authenticate as Customer.
2. Get own profile.
3. Create address.
4. Upload/register product photo.
5. Register product.
6. Create Service Request using own product and address.
7. List own requests.
8. Retrieve request.
9. Attempt to retrieve another Customer's address/product/request; expect no data leakage.
10. Attempt request creation using another Customer's product/address; expect rejection.

### 13.2 Admin test flow
1. Authenticate as Admin.
2. List operational requests within permitted scope.
3. Retrieve eligible Engineers.
4. Assign an eligible Engineer.
5. Attempt to assign a second Engineer to the same single-engineer request; expect conflict.
6. Inspect assignment history.
7. Attempt cross-location or unauthorized access; expect rejection.

### 13.3 Engineer test flow
1. Authenticate as Engineer.
2. Retrieve own profile.
3. Set availability to `AVAILABLE`.
4. Retrieve own pending assignments.
5. Accept one assignment.
6. Attempt to accept another Engineer's assignment; expect rejection.
7. Attempt to accept an expired/rejected/superseded assignment; expect conflict.
8. Set availability to `UNAVAILABLE`; confirm existing assignment is not silently cancelled.

### 13.4 Vendor test flow
1. Authenticate as Vendor.
2. List own associated Engineers.
3. Retrieve an Engineer belonging to another Vendor; expect not found/denied according to privacy policy.
4. Attempt any Vendor write operation; no route should exist or authorization must deny it.

### 13.5 Concurrency test
- Submit two concurrent acceptance requests for the same pending assignment from two valid competing contexts (or simulate two Engineer acceptances against the same request).
- Assert exactly one accepted/active assignment.
- Assert the losing request returns a conflict.
- Verify database rows and event history, not only HTTP responses.

## 14. Testing requirements

### Unit tests
- DTO validation.
- Customer ownership predicates.
- Product ownership validation.
- Media ownership validation.
- Request creation rules.
- Engineer eligibility.
- Vendor tenant scoping.
- Assignment state transitions.
- Rejection and reassignment rules.

### Integration tests (PostgreSQL)
- Migration up.
- Foreign key behavior.
- Unique/active assignment constraints.
- Transaction rollback on partial failure.
- Concurrent assignment and acceptance.
- Ownership isolation.
- Soft delete/retention behavior.

### API/e2e tests
- Authentication and role guards.
- Swagger route coverage.
- Success and error response contracts.
- Pagination and filters.
- Unauthorized field injection (for example, passing `customerId`, `vendorId`, `adminId`, `status` or `engineerId` where prohibited).

The existing audit noted that the earlier service tests mocked repositories and DataSource and did not provide PostgreSQL-backed integration coverage. Phase 0 must close that gap for the new race-sensitive workflows.

## 15. Suggested implementation ownership

### Contributor-owned bounded modules
A backend contributor can independently implement:
- Customer profile endpoints;
- Customer Address CRUD;
- Product Registration endpoints and media metadata integration;
- Customer Service Request create/list/get endpoints;
- DTOs, Swagger and tests for those modules.

Dependencies that must be agreed first:
- Customer authentication principal contract;
- identity-to-Customer mapping;
- product taxonomy;
- media storage interface;
- address fields and ownership policy;
- request creation fields and initial state;
- existing TypeORM entity and migration conventions.

### Project-owner / technical-lead-owned work
- Existing schema and entity review.
- Identity architecture and Engineer identity mapping.
- Service Request state-machine design.
- Manual assignment transaction and concurrency model.
- Engineer acceptance/rejection authorization.
- Dispatch/BullMQ architecture and later automation.
- Cross-module integration and final acceptance.

This split is a proposal. It does not authorize the contributor to redefine shared domain contracts.

## 16. Explicitly out of scope for this API contract

- Automated batch dispatch and BullMQ workers.
- Appointment counter-proposals and rescheduling rules.
- Customer/Engineer chat.
- Arrival OTP and geofence verification.
- Detailed diagnosis and quotation approval.
- Full spare procurement, stock reservation and runner dispatch.
- Payment gateway integration.
- Commission, escrow, wallet and payout.
- Final dispute/liability rules.
- Multi-engineer assignment.
- Final ratings and rating-based dispatch weights.
- Final certification exam design and disciplinary thresholds.

## 17. Open decisions required before production implementation

| ID | Decision | Why it matters |
|---|---|---|
| API-OD-01 | Customer authentication method and verification policy | Determines identity and account security |
| API-OD-02 | Engineer authentication method and identity linkage | Required before Engineer self-service APIs |
| API-OD-03 | Exact Customer profile fields | Controls PII and validation |
| API-OD-04 | Address mandatory fields and coordinate policy | Affects location eligibility and privacy |
| API-OD-05 | Product taxonomy and mandatory fields | Product registration validation |
| API-OD-06 | Serial number and duplicate product policy | Prevents invalid/duplicate registrations |
| API-OD-07 | Media storage provider, limits and retention | Required for secure photo upload |
| API-OD-08 | Service category and issue taxonomy | Request creation and Engineer skill matching |
| API-OD-09 | ASAP and scheduled request field semantics | Appointment dependency |
| API-OD-10 | Admin manual assignment scope and reassignment reason rules | Operational authorization |
| API-OD-11 | Engineer identity and credential lifecycle | Assignment accept/reject security |
| API-OD-12 | Exact meaning of verified/eligible Engineer | Dispatch and assignment safety |
| API-OD-13 | Customer cancellation transitions | Request lifecycle integrity |
| API-OD-14 | Vendor read access beyond Engineer directory | Avoid accidental tenant data exposure |
| API-OD-15 | List pagination and response envelope alignment | API consistency |

## 18. Implementation checklist

### Before coding
- [ ] Read `AGENTS.md`.
- [ ] Read `F1_PRODUCT_MASTER_SPEC_v1.0.1.md`.
- [ ] Read `F1_EXISTING_BACKEND_AUDIT.md`.
- [ ] Read this API contract and the phase roadmap.
- [ ] Inspect current branch, commit and working tree.
- [ ] Inspect existing modules, entities, migrations and Swagger route inventory.
- [ ] Confirm the identity principal shape and auth guards.
- [ ] Confirm approved open decisions relevant to the assigned task.

### During coding
- [ ] Add/extend modules without duplicating existing domains.
- [ ] Add migration(s); keep schema synchronization disabled.
- [ ] Add DTOs with strict validation.
- [ ] Derive actor and ownership IDs from authenticated principal.
- [ ] Add service-level authorization/ownership predicates.
- [ ] Add audit events for state transitions.
- [ ] Add Swagger decorators and response DTOs.
- [ ] Add unit and PostgreSQL integration tests.
- [ ] Add Postman examples.

### Before handoff
- [ ] Build passes.
- [ ] Lint passes.
- [ ] Unit tests pass.
- [ ] Integration/e2e tests pass.
- [ ] Swagger reflects actual behavior.
- [ ] Postman flow is reproducible.
- [ ] No unauthorized cross-Customer/Vendor access.
- [ ] No duplicate active assignment possible.
- [ ] Migrations and rollback considerations documented.
- [ ] Files changed and known limitations reported.

## 19. Document change history

| Version | Date | Summary |
|---|---|---|
| 1.0.0-draft | 2026-12-01 | Initial Phase 1/2 backend API contract. Proposed endpoints and DTOs are explicitly separated from existing API behavior and unresolved product decisions. |
