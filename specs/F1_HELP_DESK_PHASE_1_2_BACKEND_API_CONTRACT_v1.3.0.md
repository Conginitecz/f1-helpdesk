# F1 Help Desk --- Phase 1 & Phase 2 Backend API Contract

**Document ID:** F1-BE-API-PH1-PH2\
**Version:** 1.3.0-draft\
**Date:** 2026-12-01\
**Status:** Draft API contract for engineering review\
**Parent document:**
`F1_HELP_DESK_PHASE_WISE_BACKEND_IMPLEMENTATION_SPEC.md`

------------------------------------------------------------------------

## 1. Purpose and scope

This document defines the initial API contract for the first two backend
expansion phases. It is intended to be directly usable by a backend
developer implementing modules and by the project owner reviewing them
through Swagger and Postman.

It covers:

-   Customer self-registration and authentication through email OTP or OAuth (proposed API design).
-   A centralized, purpose-bound OTP challenge model reusable for Customer authentication and later service workflows.
-   A separate Notification model and delivery-attempt history, including email delivery for Customer email OTP.
-   Centralized file/media management, including upload, metadata, ownership, access and lifecycle controls.
-   Customer profile and address APIs.
-   Customer product registration.
-   Customer Service Request creation and retrieval.
-   Engineer operational profile/availability APIs.
-   Vendor read-only Engineer directory access.
-   Admin manual assignment.
-   Engineer assignment retrieval and accept/reject actions.
-   Service Request and Assignment history.
-   The proposed background-processing architecture using Redis and
    BullMQ, including worker boundaries, reliability patterns,
    operational safeguards and deployment stages.

It does **not** define the entire marketplace API. Automated dispatch
execution, appointment negotiation, service-execution OTP endpoints,
geofence verification, detailed evidence workflows, quotations,
procurement, payment gateway, commissions, payouts and advanced disputes
are later-phase work or remain subject to Product Owner decisions. The
reusable OTP, Notification and file-management foundations are described
here so Phase 1/2 implementations do not create incompatible one-off
models. Customer email OTP authentication and its minimum email delivery
record are Phase 1 requirements. This document defines the reusable queue
architecture, but Phase 1/2 must not start automated dispatch.

All route names below are **proposed contract routes**, not claims that
they already exist in the current repository. Before implementation,
compare them with the actual route inventory and avoid duplicates.

## 2. Contract conventions

### 2.1 Existing backend conventions to preserve

-   Base path: `/v1`
-   REST API implemented with NestJS.
-   Controllers are thin; services own business logic and repository
    access.
-   DTO validation uses the existing global strict `ValidationPipe`.
-   Swagger/OpenAPI documentation is required.
-   Authentication and role guards must be server-side.
-   TypeORM migrations manage schema; `synchronize` remains disabled.
-   Existing V0 uses integer identity primary keys.
-   Do not expose password hashes, internal secrets or unrestricted
    entity objects.

### 2.2 Proposed roles

Use the existing role values where they already exist. The names below
describe authorization intent and are not a mandate to rename current
enums.

  -----------------------------------------------------------------------
  Actor                               Access
  ----------------------------------- -----------------------------------
  `CUSTOMER`                          Own profile, addresses, products
                                      and requests

  `ENGINEER`                          Own Engineer profile, availability
                                      and assignments

  `ADMIN`                             Operational requests and manual
                                      assignment within authorized
                                      operational scope

  `SUPER_ADMIN`                       Global operational oversight where
                                      authorized

  `VENDOR`                            Read-only access to its own
                                      associated Engineer directory only
  -----------------------------------------------------------------------

Vendor permissions are deliberately narrow: Vendor cannot create, edit,
approve, suspend or delete Engineer records.

### 2.3 Common response envelope

The existing API's exact response envelope must be inspected before
implementation. The following is a proposed illustrative convention
only:

``` json
{
  "data": {},
  "meta": {}
}
```

Do not wrap responses in a new envelope if doing so breaks the existing
API convention. Follow the established project response pattern
consistently.

### 2.4 Common error semantics

Use NestJS HTTP exceptions and the existing project error shape.
Expected status codes:

  Status   Meaning
  -------- -----------------------------------------------------------
  `400`    DTO validation failure or invalid state transition
  `401`    Missing/invalid authentication
  `403`    Authenticated actor lacks permission
  `404`    Resource not found within actor's permitted scope
  `409`    Conflict, duplicate state transition or assignment race
  `413`    Upload exceeds configured size limit
  `415`    Unsupported media type
  `429`    Rate limit, if rate limiting is implemented
  `500`    Unexpected server failure; no sensitive internals exposed

For ownership-protected resources, decide whether the API returns `404`
rather than `403` to avoid revealing that another user's resource
exists. Apply one consistent policy.

### 2.5 Identifiers and timestamps

-   Use existing integer identity IDs in API paths unless current
    repository conventions dictate otherwise.
-   Use ISO-8601 timestamps with timezone offsets or UTC `Z`.
-   Persist timestamps consistently in UTC.
-   Do not accept ownership IDs such as `customerId`, `vendorId`,
    `adminId` or `engineerId` from a client when they can be derived
    from the authenticated principal.
-   Use explicit pagination parameters and stable ordering for list
    endpoints.

## 3. Domain model and relationship principles

The following are logical domain concepts. They are not a final database
schema. Inspect existing entities and migrations before selecting table
names or relations.

### 3.1 Identity and Customer

A Customer identity must be centrally managed and must not be
represented by trusting a `customerId` in request bodies.

Logical fields: - identity/user ID; - Customer profile ID if separate; -
verified email; - authentication-provider/account-link references where
applicable; - account status; - created/updated timestamps. A display name
or other profile attributes may be collected after account creation through
profile management; they are not required inputs to Customer registration.

**Customer authentication direction (CONFIRMED BY PRODUCT OWNER):**
- Customer registration/authentication supports either email OTP or OAuth. These are alternative authentication methods; a Customer is not required to complete both.
- Email OTP is sent to and verified against the Customer's email address. Do not use mobile-number SMS OTP as the Customer registration method.
- OAuth registration/authentication is a separate provider-based path. The OAuth provider(s), callback mechanics and provider-specific account-linking rules must be finalized during technical design; do not assume a provider beyond one explicitly approved.
- Customer registration must not require a separate display name, phone number, address or other profile fields in the registration request. The email OTP path requires the email address and OTP verification; the OAuth path uses the provider authentication result and minimum verified identity claims required to establish the account.
- Customer authentication endpoints remain separate from existing Admin/Super Admin/Vendor login experiences. Reuse centralized identity, token signing, guards and authorization infrastructure only after repository inspection confirms compatibility.
- A biometric fast pass, if later offered, is a device/platform convenience and not a credential independently verified by the backend.

The exact email OTP TTL, resend cooldown, attempt limits, rate limits, OAuth provider configuration, account-linking/duplicate-account policy, recovery, refresh-token/session policy and post-registration profile-completion policy remain OPEN. Do not add registration fields without Product Owner approval.

### 3.2 Customer Address

Logical fields: - address ID; - owning Customer ID; - address label
(optional); - recipient/contact details (policy dependent); - address
line fields; - locality/city/state/postal code/country; -
latitude/longitude if location capture is approved; - delivery/service
instructions (optional); - active/deleted marker; - created/updated
timestamps.

Ownership must be derived from the authenticated Customer. Exact-address
disclosure to Engineers is controlled by request lifecycle and is not
granted by ordinary address CRUD.

### 3.3 Registered Product

Logical fields: - product ID; - owning Customer ID; - category/product
type reference; - brand/model (if collected); - serial number (if
collected); - user-provided description; - registration status; -
created/updated timestamps.

At least one product photo is required before a product is considered
registered and eligible for Service Request creation. Exact mandatory
fields, category taxonomy, serial-number validation, duplicate handling,
ownership proof and photo-count limits remain OPEN.

### 3.4 Centralized file/media management

Use one reusable file-management capability rather than implementing
separate upload/storage logic for product photos, issue attachments and
later service evidence. The logical metadata model may be named
`media_assets` or aligned to an existing repository entity after schema
inspection.

Logical fields should cover: - file/media ID; - uploader identity and
owner/tenant scope; - related entity type and ID (for example Customer
Product, Service Request or Service Evidence); - purpose/category
(`PRODUCT_PHOTO`, `ISSUE_PHOTO`, `SERVICE_BEFORE_PHOTO`,
`SERVICE_AFTER_PHOTO`, or another approved purpose); - storage provider
and opaque storage key/object reference; - sanitized original filename;
- detected MIME/content type; - byte size; - checksum if adopted; -
upload/verification timestamps; - lifecycle status (for example
`PENDING_UPLOAD`, `UPLOADED`, `AVAILABLE`, `REJECTED`, `DELETED`); -
retention/deletion metadata.

The file bytes belong in a controlled object/file storage layer; PostgreSQL
stores authoritative metadata and associations, not large binary payloads
by default. Storage provider and upload protocol are not selected by this
contract. Use short-lived signed or otherwise authorized upload/download
access where supported. Never accept a client-supplied storage key or URL
as proof of ownership. Every association and read must be authorized
against the authenticated actor and related entity.

### 3.5 Service Request

Logical fields: - request ID; - owning Customer ID; - registered Product
ID; - selected service category; - issue description; - issue media
references; - service address reference; - requested mode (`ASAP` or
`SCHEDULED`) when this field is approved; - preferred time window when
scheduled; - lifecycle status; - created/updated timestamps; - optional
linked previous request ID for future dispute/revisit requests.

A request must reference a product owned by the authenticated Customer.
Initial request creation is distinct from assignment acceptance and
appointment confirmation.

### 3.6 Engineer

Existing V0 uses a unified `partners` entity for Vendors and Service
Engineers. Extend that model carefully. Do not introduce a duplicate
Engineer master record.

Engineer-specific concepts may include: - link to existing
partner/engineer record; - identity/user linkage for Engineer login; -
certification/assessment eligibility; - manual availability (`AVAILABLE`
/ `UNAVAILABLE`); - service skills/categories; - location/operational
area when approved.

A Vendor's Engineers remain individually assessed and approved. Vendor
association does not confer eligibility.

### 3.7 Assignment

Logical fields: - assignment ID; - Service Request ID; -
Engineer/partner ID; - assigned-by actor ID/type; - assignment status; -
assigned/accepted/rejected/cancelled timestamps; -
rejection/reassignment reason where applicable; - active/current marker
or equivalent state derivation; - history/audit timestamps.

A single-engineer Service Request has one authoritative active
assignment at a time. Concurrent acceptance/assignment must be protected
transactionally.

### 3.8 OTP challenge

Use one centralized `otp_challenges` model/table for all OTP use cases.
Do not create separate OTP tables for Customer registration, Customer
login, Service Request confirmation or service-start verification.
Each OTP record must be purpose-bound and optionally linked to the
business entity it authorizes.

Logical fields: - challenge ID; - purpose code (examples include
`CUSTOMER_EMAIL_REGISTRATION`, `CUSTOMER_EMAIL_LOGIN`,
`SERVICE_REQUEST_CONFIRMATION`, `CUSTOMER_ENGINEER_AVAILABILITY_CONFIRMATION`
and `SERVICE_START_CONFIRMATION`); - recipient type/identity and
normalized destination (email or other approved channel); - delivery
channel; - related entity type and ID where applicable; - secure OTP
hash/verifier; - expiry timestamp; - failed-attempt count and configured
maximum; - consumed/verified timestamp; - revoked timestamp/reason; -
created timestamp; - optional correlation/reference to the Notification
record used to deliver the challenge.

The purpose list is extensible. The exact business trigger, recipient,
channel and state transition for each service-related OTP must be
specified in the relevant service workflow before its endpoint is
implemented. The service workflow must persist the challenge and verify
it against the correct Service Request/assignment context so a code
cannot be reused for another request or purpose.

Security requirements: store only a keyed verifier (for example, an
HMAC using a server-side secret) or another design resistant to offline
brute-force of low-entropy numeric codes; never store the raw OTP. Use
cryptographically secure generation; enforce expiry,
attempt caps, resend cooldowns, rate limits, one-time consumption and
purpose/entity binding; make verification/consumption atomic; revoke
superseded challenges; never expose OTP values in API responses, logs,
analytics, database audit text or Redis/BullMQ payloads. Exact TTLs,
length, attempt limits and cleanup schedule remain configuration/design
decisions.

### 3.9 Notification and delivery-attempt records

Notifications are a separate concern from OTP challenge state. Use a
centralized `notifications` model/table for outbound communication across
email, SMS, push, WhatsApp or other channels when approved. OTP delivery
may reference an OTP challenge, but a Notification record is not itself
an OTP and must not become the source of truth for OTP validity.

Logical Notification fields: - notification ID; - recipient identity/type
and destination; - channel; - template/event key; - related entity type
and ID; - optional OTP challenge ID; - delivery status (for example
`PENDING`, `QUEUED`, `SENT`, `DELIVERED`, `FAILED`, `CANCELLED`, subject
to provider capabilities); - provider/message reference; - created,
sent, delivered and last-updated timestamps; - correlation/event ID.

A separate `notification_delivery_attempts` record/model is recommended
to retain each provider attempt, attempt number, outcome category,
provider response reference, retry timing and timestamp. Do not persist
OTP plaintext in Notification content, template variables, provider
response logs or delivery-attempt records. The OTP may be passed
transiently to the authorized delivery adapter at send time; the
challenge hash remains the only persisted OTP verifier.

Create the OTP challenge and corresponding Notification/outbox intent
in a coordinated durable operation so the system can diagnose delivery
failure and safely retry without losing the challenge. Delivery status
must remain distinct from OTP verification status and Service Request
business state.

## 4. API inventory

### 4.1 Customer authentication APIs

The current V0 backend authentication flow is for Admin/Super Admin (and
the agreed Vendor web role where enabled); it is not evidence that
Customer self-registration or Customer login already exists. Do not
expose Customer registration by weakening or overloading the existing
Admin login route.

**Customer authentication methods (CONFIRMED DIRECTION):** Customer can
authenticate through either email OTP or OAuth. These are alternative
paths. Customer registration does not require additional profile fields
such as display name, phone number or address. Email OTP authentication
uses the email address as the verified destination. OAuth provider(s)
and account-linking behavior remain technical decisions to finalize.

**Proposed API shape (route names must be checked against the repository):**

| Method | Proposed route | Purpose | Access |
|---|---|---|---|
| `POST` | `/v1/customer/auth/email-otp/register` | Create a registration OTP challenge and initiate email delivery | Public |
| `POST` | `/v1/customer/auth/email-otp/register/verify` | Verify registration OTP, create the minimum Customer identity and issue a session | Public |
| `POST` | `/v1/customer/auth/email-otp/login` | Initiate an email OTP challenge for an existing Customer | Public |
| `POST` | `/v1/customer/auth/email-otp/login/verify` | Verify login OTP and issue a Customer session | Public |
| `POST` | `/v1/customer/auth/email-otp/resend` | Resend an eligible challenge under cooldown/rate limits | Public |
| `GET` | `/v1/customer/auth/oauth/:provider/start` | Begin provider OAuth flow | Public |
| `GET/POST` | `/v1/customer/auth/oauth/:provider/callback` | Handle provider callback according to provider protocol | Public/provider callback |
| `POST` | `/v1/customer/auth/refresh` | Renew a Customer session if refresh-token sessions are approved | Customer session |
| `POST` | `/v1/customer/auth/logout` | Revoke the current Customer session if server-side revocation is implemented | Customer session |

The HTTP method and exact callback route must match the selected OAuth
provider and repository conventions; the table is a proposed contract,
not a claim that these routes already exist.

**Email OTP registration flow**
1. Customer submits only the email address to start registration.
2. Backend normalizes the email, creates a purpose-bound
   `CUSTOMER_EMAIL_REGISTRATION` challenge in `otp_challenges`, and
   creates the related Notification/delivery intent.
3. The email delivery adapter sends the OTP. The raw OTP is never
   returned by the API or persisted in plaintext.
4. Customer submits the challenge reference and OTP.
5. Backend validates purpose, email binding, expiry, attempt limit and
   one-time status; consumes the challenge atomically; creates the
   minimum Customer identity/profile transactionally; marks the email
   verified; and issues the Customer session.
6. Customer can complete profile details later through the profile API.

**Email OTP login flow**
1. Customer submits the registered email address.
2. Backend creates a purpose-bound `CUSTOMER_EMAIL_LOGIN` challenge for
   an eligible existing Customer and records its Notification intent.
3. Customer submits the challenge reference and OTP.
4. Backend verifies the challenge and account status, consumes it
   atomically and issues a Customer session. Login must not create a new
   Customer identity.

**OAuth registration/login flow**
1. Customer starts the OAuth flow for an enabled provider.
2. Backend validates provider state/nonce and the provider's signed
   response/token using the provider's supported validation mechanism.
3. Backend uses the provider's verified identity claims to find or create
   the minimum Customer identity according to the approved account-linking
   policy, then issues a Customer-scoped session.
4. Do not trust client-supplied provider claims or allow automatic linking
   to an existing account solely because an unverified email string
   matches.

**Security and behavior requirements**
- Registration and login OTP challenges must be purpose-bound; a
  registration OTP cannot be used to log in, and vice versa.
- The central OTP model must also support future service-related purposes;
  those purposes must be bound to their Service Request/assignment context.
- Store only a secure OTP verifier/hash, never the raw OTP. Never log
  OTPs, access tokens, refresh tokens or provider secrets.
- Apply rate limits to OTP creation, resend and verification attempts;
  enforce expiry, attempt caps and cooldowns. Exact values are OPEN.
- Prevent duplicate Customer identities for the same normalized,
  verified email. Concurrent registration attempts must be handled
  transactionally.
- Use generic public responses where needed to prevent email-account
  enumeration.
- A login OTP must not create a new Customer account. Only the
  registration verification flow may create one.
- OAuth account creation/linking must follow an explicit verified-claim
  and duplicate-account policy; do not silently merge identities.
- Derive the Customer role and identity server-side. Never accept a
  role, customer ID, verification flag or account status from the client.
- Reuse existing token signing and guard infrastructure only after
  confirming that it supports role separation, Customer identity
  resolution, token claims and session policy safely. Do not assume the
  existing `/v1/auth/login` is a Customer endpoint.
- Do not require display name, phone number, address or other profile
  attributes as part of registration. Profile completion is a separate
  post-registration capability.
- OTP TTL, length, attempt limits, email provider, OAuth provider(s),
  callback configuration, account-linking/recovery, refresh-token
  rotation/revocation and device/session limits remain OPEN.

### 4.2 Customer profile, address, product and request APIs

  -----------------------------------------------------------------------------------------------------------
  Method            Proposed route                                      Purpose             Actor
  ----------------- --------------------------------------------------- ------------------- -----------------
  `GET`             `/v1/customer/me`                                   Get own Customer    Customer
                                                                        profile             

  `PATCH`           `/v1/customer/me`                                   Update permitted    Customer
                                                                        profile fields      

  `GET`             `/v1/customer/addresses`                            List own addresses  Customer

  `POST`            `/v1/customer/addresses`                            Create address      Customer

  `GET`             `/v1/customer/addresses/:addressId`                 Get own address     Customer

  `PATCH`           `/v1/customer/addresses/:addressId`                 Update own address  Customer

  `DELETE`          `/v1/customer/addresses/:addressId`                 Deactivate/delete   Customer
                                                                        address per         
                                                                        retention policy    

  `GET`             `/v1/customer/products`                             List own registered Customer
                                                                        products            

  `POST`            `/v1/customer/products`                             Register product    Customer
                                                                        after required      
                                                                        photo upload        

  `GET`             `/v1/customer/products/:productId`                  Get own product     Customer

  `PATCH`           `/v1/customer/products/:productId`                  Update permitted    Customer
                                                                        product details     

  `GET`             `/v1/customer/service-requests`                     List own requests   Customer

  `POST`            `/v1/customer/service-requests`                     Create request for  Customer
                                                                        own registered      
                                                                        product             

  `GET`             `/v1/customer/service-requests/:requestId`          Get own request and Customer
                                                                        permitted history   

  `POST`            `/v1/customer/service-requests/:requestId/cancel`   Request             Customer
                                                                        cancellation        
                                                                        subject to          
                                                                        lifecycle rules     
  -----------------------------------------------------------------------------------------------------------

`DELETE` is soft-delete/deactivation by default in this proposal.
Confirm retention and audit requirements before implementation.

### 4.3 Engineer APIs

  -------------------------------------------------------------------------------------------------------
  Method            Proposed route                                    Purpose           Actor
  ----------------- ------------------------------------------------- ----------------- -----------------
  `GET`             `/v1/engineer/me`                                 Get own Engineer  Engineer
                                                                      profile           

  `GET`             `/v1/engineer/availability`                       Get own           Engineer
                                                                      availability      

  `PATCH`           `/v1/engineer/availability`                       Set `AVAILABLE` / Engineer
                                                                      `UNAVAILABLE`     

  `GET`             `/v1/engineer/assignments`                        List own          Engineer
                                                                      assignments       

  `GET`             `/v1/engineer/assignments/:assignmentId`          Get own           Engineer
                                                                      assignment        
                                                                      details           

  `POST`            `/v1/engineer/assignments/:assignmentId/accept`   Accept an         Engineer
                                                                      assignment        

  `POST`            `/v1/engineer/assignments/:assignmentId/reject`   Reject an         Engineer
                                                                      assignment with   
                                                                      reason if         
                                                                      required          
  -------------------------------------------------------------------------------------------------------

Engineer authentication and identity mapping are prerequisites. Do not
implement these routes by accepting an arbitrary `engineerId` in the
request body or query string.

### 4.4 Admin APIs

  ------------------------------------------------------------------------------------------------------------------
  Method            Proposed route                                               Purpose           Actor
  ----------------- ------------------------------------------------------------ ----------------- -----------------
  `GET`             `/v1/admin/service-requests`                                 List operational  Admin
                                                                                 requests using    
                                                                                 permitted filters 

  `GET`             `/v1/admin/service-requests/:requestId`                      Get request       Admin
                                                                                 details within    
                                                                                 authorized scope  

  `GET`             `/v1/admin/service-requests/:requestId/eligible-engineers`   Retrieve eligible Admin
                                                                                 Engineers for     
                                                                                 manual assignment 

  `POST`            `/v1/admin/service-requests/:requestId/assignments`          Create manual     Admin
                                                                                 assignment        

  `GET`             `/v1/admin/service-requests/:requestId/assignments`          View assignment   Admin
                                                                                 history           

  `POST`            `/v1/admin/assignments/:assignmentId/reassign`               Initiate          Admin
                                                                                 reassignment with 
                                                                                 reason            
  ------------------------------------------------------------------------------------------------------------------

Admin scope must be derived from authenticated Admin permissions and
existing location/ownership rules. Do not accept a client-supplied
location ID as authority.

### 4.5 Vendor APIs

  ------------------------------------------------------------------------------------------
  Method            Proposed route                       Purpose           Actor
  ----------------- ------------------------------------ ----------------- -----------------
  `GET`             `/v1/vendor/engineers`               List own          Vendor
                                                         associated        
                                                         Engineers         
                                                         (read-only)       

  `GET`             `/v1/vendor/engineers/:engineerId`   Get own           Vendor
                                                         associated        
                                                         Engineer details  
                                                         (read-only)       
  ------------------------------------------------------------------------------------------

No Vendor write endpoints are included. Vendor must not create, edit,
approve, suspend or delete Engineer records. Every query must constrain
results by the authenticated Vendor identity.

### 4.6 Lookup APIs

Existing Master Data endpoints should be reused where they are
appropriate and safe. New customer product/service taxonomies must not
be assumed to be identical to inventory taxonomies or existing Engineer
skill/category lookups.

Proposed future read-only lookup routes, only if existing routes do not
already cover the need: - `GET /v1/lookups/product-categories` -
`GET /v1/lookups/service-categories`

Taxonomy ownership, hierarchy and labels must be approved before
implementation.

## 5. DTO contracts

The following DTOs describe the intended shape, not a finalized
validation schema. Exact names and field requirements must be aligned
with the existing codebase and approved taxonomy.

### 5.1 Start Customer email-OTP registration

```json
{
  "email": "customer@example.com"
}
```

This is the only required registration input for the email OTP path.
The response returns a non-secret challenge/reference ID and a
server-defined resend-after duration where appropriate. It never returns
the OTP.

### 5.2 Verify Customer email-OTP registration

```json
{
  "challengeId": "opaque-challenge-reference",
  "otp": "123456"
}
```

The backend verifies that the challenge is valid, unexpired, not
consumed, and bound to `CUSTOMER_EMAIL_REGISTRATION` and the normalized
email. Successful verification creates the minimum Customer identity,
marks the email verified and issues the approved Customer session. No
`displayName`, phone number, address or other profile field is required
in this registration DTO.

### 5.3 Start Customer email-OTP login

```json
{
  "email": "customer@example.com"
}
```

The public response must not disclose account existence. A login
challenge is created only for an eligible existing Customer.

### 5.4 Verify Customer email-OTP login

```json
{
  "challengeId": "opaque-challenge-reference",
  "otp": "123456"
}
```

The backend verifies the challenge purpose is
`CUSTOMER_EMAIL_LOGIN`, verifies the Customer is active, consumes the
challenge atomically and issues a Customer session. This endpoint must
never create a Customer identity.

### 5.4A OAuth registration/login

OAuth start/callback DTOs are provider-specific and must be defined after
the OAuth provider(s) are selected. The client must not submit trusted
identity claims such as verified email, provider subject ID or role as
ordinary request fields. The backend validates the provider response and
uses only verified claims allowed by the provider integration.

### 5.5 Create Customer Address

``` json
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

Validation: - Required address components must be finalized in the field
policy. - Validate phone format according to the supported country
policy. - Validate coordinate ranges when coordinates are accepted. - Do
not accept `customerId`, `userId`, `createdBy` or tenant ownership
fields. - Treat `instructions` as untrusted text; sanitize output
contexts.

### 5.6 Register Product

Illustrative request after media upload has completed:

``` json
{
  "categoryId": 12,
  "brand": "Dell",
  "model": "Inspiron",
  "serialNumber": "OPTIONAL-UNTIL-POLICY-DECIDED",
  "description": "15-inch laptop",
  "photoMediaIds": [501]
}
```

Validation: - At least one valid product photo media ID is required. -
Every media ID must belong to the authenticated Customer and be eligible
for product registration. - Category must be an active allowed product
category. - Do not trust arbitrary public image URLs. -
Brand/model/serial mandatory status is OPEN. - Duplicate serial-number
behavior is OPEN.

### 5.7 Create Service Request

Illustrative request:

``` json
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

``` json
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

Validation: - Product must belong to the authenticated Customer. -
Address must belong to the authenticated Customer. - Service category
must be active and valid. - At least one registered product is a
prerequisite; product photo requirement is enforced at registration. -
Issue description length and media limits must be finalized. - If
`serviceMode` is `SCHEDULED`, a valid time window is required. - If
`serviceMode` is `ASAP`, a scheduled window should be omitted/null. -
This API creates a request only; it does not accept an Engineer or
confirm an appointment. - Do not accept a request status from the
client.

### 5.8 Update Engineer Availability

``` json
{
  "availability": "UNAVAILABLE"
}
```

Allowed values: - `AVAILABLE` - `UNAVAILABLE`

Validation: - Engineer identity is derived from the authenticated
Engineer principal. - A change to `UNAVAILABLE` does not cancel active
assignments. - Certification expiry/suspension/license cancellation must
be evaluated independently from this manual availability state.

### 5.9 Reject Assignment

``` json
{
  "reasonCode": "UNABLE_TO_ATTEND",
  "reasonText": "Unable to attend within the requested time window."
}
```

The reason code list and whether free-text reason is mandatory are OPEN.
The API must not allow an Engineer to reject another Engineer's
assignment.

### 5.10 Manual assignment

``` json
{
  "engineerId": 712,
  "notes": "Assigned by branch operations."
}
```

The `engineerId` is a target resource selected by an authorized Admin;
the Admin identity and location/ownership scope must come from the
authenticated principal. Validate Engineer eligibility and availability
at assignment time. `notes` must not override eligibility rules.

## 6. Endpoint behavior and acceptance rules

### 6.1 Customer registration and authentication

- Customer can register/authenticate through either email OTP or OAuth;
  these are alternative authentication methods.
- Email OTP registration requires only the email address to initiate and
  the challenge/OTP to verify. Do not require display name, phone number,
  address or other profile fields in the registration flow.
- Registration OTP verification creates the minimum Customer identity
  only after successful verification. Account creation and verified-email
  association must be atomic.
- Login OTP endpoints authenticate existing Customers only; they never
  auto-register.
- OAuth registration/login must validate provider responses, state/nonce
  and verified identity claims, and must follow the approved
  duplicate-account/account-linking policy.
- The centralized `otp_challenges` model supports multiple purposes,
  including Customer email registration/login and later service-related
  verification. Purpose, recipient and related Service Request/assignment
  binding are mandatory.
- OTP challenge consumption must be atomic so the same OTP cannot be
  replayed concurrently.
- Enforce expiry, resend cooldown, verification attempt limits and abuse
  controls. Exact configuration values and providers are OPEN.
- Persist a separate Notification record for OTP delivery and delivery
  attempts. Notification delivery state is not OTP verification state.
- Return a Customer-scoped token/session with a server-derived Customer
  identity and role. Customer tokens must not inherit Admin,
  Super Admin, Vendor or Engineer permissions.
- Verify account status on login and on protected requests according to
  the approved token/session revocation policy.
- Never return raw OTPs or store/log OTPs in plaintext.
- Avoid account enumeration by returning generic responses where
  appropriate for login-OTP requests.
- The existing Admin/Super Admin login endpoint remains unchanged.
  Reuse shared auth services only after compatibility is proven.

### 6.2 Customer profile

`GET /v1/customer/me` - Returns only the authenticated Customer's
permitted profile fields. - Never returns credential hashes, OTP secrets
or internal auth tokens.

`PATCH /v1/customer/me` - Allows only explicitly permitted profile
fields. - Ignores no unknown properties silently; strict validation
should reject unsupported fields. - Does not allow role, account status,
verification state or identity ownership changes.

### 6.3 Customer addresses

Create/list/get/update/deactivate routes: - Always derive Customer
ownership from the authenticated principal. - Never use a request-body
Customer ID to establish ownership. - Return only the Customer's own
addresses. - Prevent address ID enumeration from exposing another
Customer's address. - Do not reveal an address to an Engineer merely
because the Engineer can access an assignment preview. - Keep address
history or soft-deletion behavior consistent with retention policy.

### 6.4 Product registration

`POST /v1/customer/products` - Validate product category. - Validate at
least one uploaded photo reference. - Confirm each media record belongs
to the Customer. - Persist product and media association
transactionally. - Product must not be request-eligible until
registration succeeds. - Do not infer product taxonomy from inventory
categories.

### 6.5 Service Request creation

`POST /v1/customer/service-requests` - Derive Customer ID from auth. -
Validate product and address ownership. - Validate service category. -
Persist initial request state and initial event in one transaction. - Do
not dispatch automatically in Phase 1 unless a separately approved
dispatch trigger is implemented later. - Return request ID, initial
status and created timestamp. - Prevent client from setting assignment,
Engineer, payment, completion or internal escalation fields.

### 6.6 Admin request listing

`GET /v1/admin/service-requests` Proposed query parameters: - `status` -
`serviceCategoryId` - `createdFrom` - `createdTo` - `page` - `limit` -
`sort`

Rules: - Enforce Admin operational scope server-side. - Validate date
ranges and pagination bounds. - Use stable ordering. - Do not expose
another branch's operational data.

### 6.7 Eligible Engineer lookup

`GET /v1/admin/service-requests/:requestId/eligible-engineers` - Return
only Engineers who satisfy mandatory eligibility rules. - Initial
eligibility includes approved/verified status and `AVAILABLE`. - Also
enforce skill/category compatibility where the mapping is confirmed. -
Do not include certification-expired, suspended, cancelled or
unavailable Engineers. - Do not apply rating ranking until rating
policy/data sufficiency is approved. - Distance ranking may be shown
only when valid location data and a selected distance method exist. -
Return a reason/status for exclusion only if safe and useful; do not
leak sensitive internal records.

### 6.8 Manual assignment

`POST /v1/admin/service-requests/:requestId/assignments` - Validate
request exists and is assignable. - Validate Admin authorization and
operational scope. - Validate Engineer exists and is eligible at the
time of assignment. - Prevent more than one authoritative active
assignment for a single-engineer request. - Persist assignment and
request event atomically. - Record assigning Admin and timestamp. -
Return `409 Conflict` if another assignment has already won or the
request is no longer assignable. - Do not overwrite historical
assignment rows.

### 6.9 Engineer assignment retrieval

Engineer routes must use the authenticated Engineer identity: - List
only own assignments. - Return only the minimum Customer and request
data needed at the pre-appointment stage. - Mask exact street address
and private contact details until the approved disclosure stage. -
Ensure media URLs are access-controlled and scoped to the assignment.

### 6.10 Engineer accept/reject

Accept: - Confirm assignment belongs to the authenticated Engineer. -
Confirm assignment is still pending and request is still assignable. -
Confirm Engineer remains eligible and available. - Apply state
transition transactionally. - If a competing acceptance has already won,
return `409 Conflict`. - Never allow an expired/replaced assignment to
win.

Reject: - Confirm assignment belongs to the authenticated Engineer. -
Confirm it is still pending. - Record rejection and reason. - Mark
assignment as rejected; preserve history. - Trigger the approved manual
reallocation path in Phase 2. - Automated next-batch dispatch belongs to
Phase 3.

### 6.11 Vendor Engineer directory

Vendor routes: - Resolve Vendor identity from auth. - Filter every query
by that Vendor's own association. - Read-only. - Do not expose Engineers
owned by another Vendor even if IDs are guessed. - Do not allow
Vendor-supplied filters to remove tenant scoping.

## 7. Request and assignment state model

### 7.1 Product checkpoint working request lifecycle

The source checkpoint records this working lifecycle:

`Requested → Engineers notified → Accepted → Time confirmed → Address revealed → En route → Reached → In progress → Repair completed → Payment pending → Payment completed → Order completed / Cancelled`

This is the broader working state sequence, not a requirement to
implement every state in Phase 1 or 2.

### 7.2 Phase 1 states

Minimum Phase 1 state: - `REQUESTED`

Additional internal states such as `CANCELLED` should be added only with
an approved cancellation transition and actor policy. Do not create
unused states solely because they appear in a future workflow.

### 7.3 Phase 2 assignment states

Proposed assignment states: - `PENDING_RESPONSE` - `ACCEPTED` -
`REJECTED` - `CANCELLED` - `SUPERSEDED`

These names are proposed and must be aligned with existing conventions
before migration.

### 7.4 State transition controls

-   State transitions must be implemented through domain services, not
    arbitrary PATCH of a status field.
-   Every transition records actor, timestamp, prior state, new state
    and reason/context where applicable.
-   Invalid transitions return `400` or `409` consistently.
-   A completed request is not reopened for a later issue; create a new
    linked request when that later workflow is implemented.
-   Payment-before-completion remains a confirmed future lifecycle rule;
    Phase 1/2 must not expose a path that falsely marks an unpaid
    request completed.

## 8. Concurrency and transaction requirements

Manual assignment and Engineer acceptance are race-sensitive.

Minimum guarantee: - For a single-engineer request, exactly one
authoritative active assignment exists at a time. - Two Admins cannot
independently create active assignments for the same request. - Two
Engineers cannot both accept the same request/assignment. - A stale or
expired assignment cannot win after reassignment.

Implementation must use an appropriate PostgreSQL transaction and
locking/constraint strategy selected after inspecting the existing
schema and TypeORM version. Possible approaches include row-level
locking, conditional updates and unique partial indexes where supported
by the actual schema strategy. The implementation must prove the
guarantee through PostgreSQL-backed concurrency tests.

Do not rely only on an in-process mutex; it does not protect multiple
application instances.

## 9. Security and authorization matrix

  -------------------------------------------------------------------------------------------------
  Resource/action   Customer             Engineer           Admin         Vendor      Super Admin
  ----------------- -------------------- ------------------ ------------- ----------- -------------
  Own Customer      Read/update allowed  No                 No by default No          As separately
  profile           fields                                                            authorized

  Own Customer      CRUD/deactivate per  No direct access   Operational   No          As separately
  addresses         policy                                  access only               authorized
                                                            if justified              

  Own registered    CRUD permitted       Assigned-request   Operational   No          As separately
  products          fields               preview only       view if                   authorized
                                                            required                  

  Own Service       Create/read/cancel   Assigned requests  Operational   No by       Global scope
  Requests          per lifecycle        only               scope         default     if approved

  Engineer profile  No                   Own profile        Manage under  Read own    Global
                                                            V0/Admin      Vendor      operational
                                                            rules         Engineers   governance
                                                                          only        

  Engineer          No                   Own toggle         Operational   No          Governance if
  availability                                              override only             approved
                                                            if approved               

  Manual assignment No                   No                 Authorized    No          Global if
                                                            operational               approved
                                                            scope                     

  Accept/reject     No                   Own assignment     No acting as  No          No acting as
  assignment                             only               Engineer                  Engineer
  -------------------------------------------------------------------------------------------------

The table is a proposed authorization matrix. Existing Super Admin/Admin
behavior and the confirmed Vendor read-only rule take precedence. Any
additional Admin access to Customer data must be justified and
documented.

## 10. Centralized file-management contract

File management is a shared backend capability, not a product-photo-only
implementation. Phase 1 uses it for required Customer product photos and
optional Service Request issue attachments. Later phases reuse the same
capability for service-before/after evidence and other approved files.

### 10.1 Logical file record

Use a centralized `media_assets` (or repository-aligned equivalent)
record containing at least:

- `id` — file/media identifier;
- `uploadedByType` and `uploadedById` — authenticated uploader;
- `ownerType` and `ownerId` — owning Customer/Engineer or other domain
  owner where applicable;
- `relatedEntityType` and `relatedEntityId` — Product, Service Request,
  Service Evidence, etc.;
- `purpose` — `PRODUCT_PHOTO`, `ISSUE_PHOTO` or another approved purpose;
- `storageProvider` and opaque `storageKey` — never a public URL used as
  the authorization source;
- sanitized `originalFilename`, detected `mimeType`, `sizeBytes` and
  optional checksum;
- lifecycle `status` and created/uploaded/verified/deleted timestamps;
- retention/deletion metadata where required.

PostgreSQL stores file metadata and relationships. File bytes are stored
in a controlled storage layer selected during technical design. Do not
store large binary objects in PostgreSQL by default, and do not select a
provider in this contract.

### 10.2 Proposed API shape

| Method | Proposed route | Purpose | Access |
|---|---|---|---|
| `POST` | `/v1/customer/files/upload-intents` | Create a pending file record and return a short-lived upload authorization | Customer |
| `POST` | `/v1/customer/files/:fileId/complete` | Confirm upload and trigger server-side metadata/content validation | Customer |
| `GET` | `/v1/customer/files/:fileId/access` | Obtain an authorized, time-limited download/view authorization where permitted | Customer |

These routes are proposed. A shared `/v1/files` route family may be more
appropriate after examining existing modules and role-specific access
patterns. Do not duplicate an existing upload API.

### 10.3 Upload and association lifecycle

1. Authenticated actor requests an upload intent with purpose and, where
   applicable, related entity context.
2. Backend derives uploader/tenant identity from authentication, validates
   purpose and authorization, creates a `PENDING_UPLOAD` metadata record,
   and returns a short-lived upload authorization or controlled upload
   target.
3. Client uploads the bytes to the approved storage mechanism.
4. Client calls completion; backend verifies object existence and checks
   detected file type, size, ownership and any configured scanning result.
5. Backend marks the record `AVAILABLE` only after required validation.
6. Domain operation (for example Product registration) associates only
   eligible `AVAILABLE` file IDs with the owning entity transactionally.
7. Retrieval checks current actor authorization and related entity
   permissions before issuing a short-lived access URL/stream.

Do not trust client-supplied storage keys, URLs, owner IDs or related
entity ownership. Product registration must require at least one
`AVAILABLE` `PRODUCT_PHOTO` belonging to the authenticated Customer.
Issue attachments must be purpose-bound and associated only with that
Customer's Service Request. Engineers may access files only at the
approved lifecycle stage and for their assigned request.

### 10.4 Security, lifecycle and open decisions

- Allowlist formats and MIME types; verify file signatures where
  possible; enforce configurable byte/count limits.
- Generate opaque storage keys and prevent path traversal and overwrite
  of existing evidence.
- Apply malware/content scanning where selected by security review.
- Use least-privilege storage credentials and short-lived access
  authorizations; do not expose storage buckets publicly by default.
- Preserve uploader, owner, purpose, entity association and timestamps.
- Define soft-delete/deletion, retention, legal hold and orphaned-upload
  cleanup behavior. Do not silently erase service evidence or audit
  history.
- Keep file access logs/audit events for sensitive service evidence.

Storage provider, local-vs-object-storage choice, upload protocol,
maximum size, allowed formats, photo count, checksum policy, scanning,
retention and deletion rules remain OPEN pending technical design and
Product Owner decisions where they affect product behavior.

## 11. Pagination, filtering and sorting

For list APIs: - Use consistent `page` and `limit` or the repository's
existing pagination convention. - Apply a maximum page size. - Validate
filters and date ranges. - Use stable sorting with a unique tie-breaker
such as ID. - Do not expose unbounded collection endpoints. - Do not
allow client filters to bypass tenant or ownership predicates.

Example response metadata (illustrative only):

``` json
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

Every endpoint must document: - summary and description; - allowed
role(s); - Bearer authentication requirement; - path/query/body DTOs; -
validation constraints; - success response schema and status; - expected
error responses; - pagination metadata; - privacy/field-masking behavior
where relevant.

Swagger must not publish secrets, real customer data or example
credentials. Keep example IDs clearly illustrative.

## 13. Postman verification plan

Create a Postman collection grouped by domain.

### 13.1 Customer test flow

1.  Authenticate as Customer.
2.  Get own profile.
3.  Create address.
4.  Upload/register product photo.
5.  Register product.
6.  Create Service Request using own product and address.
7.  List own requests.
8.  Retrieve request.
9.  Attempt to retrieve another Customer's address/product/request;
    expect no data leakage.
10. Attempt request creation using another Customer's product/address;
    expect rejection.

### 13.2 Admin test flow

1.  Authenticate as Admin.
2.  List operational requests within permitted scope.
3.  Retrieve eligible Engineers.
4.  Assign an eligible Engineer.
5.  Attempt to assign a second Engineer to the same single-engineer
    request; expect conflict.
6.  Inspect assignment history.
7.  Attempt cross-location or unauthorized access; expect rejection.

### 13.3 Engineer test flow

1.  Authenticate as Engineer.
2.  Retrieve own profile.
3.  Set availability to `AVAILABLE`.
4.  Retrieve own pending assignments.
5.  Accept one assignment.
6.  Attempt to accept another Engineer's assignment; expect rejection.
7.  Attempt to accept an expired/rejected/superseded assignment; expect
    conflict.
8.  Set availability to `UNAVAILABLE`; confirm existing assignment is
    not silently cancelled.

### 13.4 Vendor test flow

1.  Authenticate as Vendor.
2.  List own associated Engineers.
3.  Retrieve an Engineer belonging to another Vendor; expect not
    found/denied according to privacy policy.
4.  Attempt any Vendor write operation; no route should exist or
    authorization must deny it.

### 13.5 Concurrency test

-   Submit two concurrent acceptance requests for the same pending
    assignment from two valid competing contexts (or simulate two
    Engineer acceptances against the same request).
-   Assert exactly one accepted/active assignment.
-   Assert the losing request returns a conflict.
-   Verify database rows and event history, not only HTTP responses.

## 14. Testing requirements

### Unit tests

-   DTO validation.
-   Customer ownership predicates.
-   Product ownership validation.
-   Media ownership validation.
-   Request creation rules.
-   Engineer eligibility.
-   Vendor tenant scoping.
-   Assignment state transitions.
-   Rejection and reassignment rules.

### Integration tests (PostgreSQL)

-   Migration up.
-   Foreign key behavior.
-   Unique/active assignment constraints.
-   Transaction rollback on partial failure.
-   Concurrent assignment and acceptance.
-   Ownership isolation.
-   Soft delete/retention behavior.

### API/e2e tests

-   Authentication and role guards.
-   Swagger route coverage.
-   Success and error response contracts.
-   Pagination and filters.
-   Unauthorized field injection (for example, passing `customerId`,
    `vendorId`, `adminId`, `status` or `engineerId` where prohibited).

The existing audit noted that the earlier service tests mocked
repositories and DataSource and did not provide PostgreSQL-backed
integration coverage. Phase 0 must close that gap for the new
race-sensitive workflows.

## 15. Suggested implementation ownership

### Contributor-owned bounded modules

A backend contributor can independently implement: - Customer profile
endpoints; - Customer Address CRUD; - Product Registration endpoints and
media metadata integration; - Customer Service Request create/list/get
endpoints; - DTOs, Swagger and tests for those modules.

Dependencies that must be agreed first: - Customer authentication
principal contract; - identity-to-Customer mapping; - product
taxonomy; - media storage interface; - address fields and ownership
policy; - request creation fields and initial state; - existing TypeORM
entity and migration conventions.

### Project-owner / technical-lead-owned work

-   Existing schema and entity review.
-   Identity architecture and Engineer identity mapping.
-   Service Request state-machine design.
-   Manual assignment transaction and concurrency model.
-   Engineer acceptance/rejection authorization.
-   Dispatch/BullMQ architecture and later automation.
-   Cross-module integration and final acceptance.

This split is a proposal. It does not authorize the contributor to
redefine shared domain contracts.

## 16. Background-processing architecture (Redis + BullMQ)

### 16.1 Purpose and architectural position

The existing NestJS REST API remains the synchronous application entry
point. PostgreSQL (Neon) remains the system of record for Customers,
Products, Service Requests, Engineers, Assignments, state transitions
and audit history.

Redis is introduced as queue infrastructure. BullMQ uses Redis to
coordinate background jobs. A worker is a NestJS/Node.js process that
consumes jobs independently from the HTTP API process.

This is an additive architecture, not a backend replacement:

``` text
Clients
  |
  v
NestJS REST API
  |                         PostgreSQL / Neon
  +------------------------> System of record
  |
  +---- enqueue job -------> Redis
                                |
                             BullMQ
                                |
                 +--------------+--------------+
                 |              |              |
                 v              v              v
           Notification      Dispatch       Scheduled /
             Worker           Worker        SLA Worker
             (later)          (Phase 3)      (later)
                 |              |              |
                 v              v              v
           Email / Push     Engineer       Reminders /
           / SMS provider   selection      timeout checks
```

The diagram describes logical responsibilities, not a requirement to
deploy every worker as a separate server from day one.

### 16.2 System-of-record rules

-   PostgreSQL is authoritative for business state.
-   Redis/BullMQ is an execution and coordination mechanism, not the
    permanent source of truth for Service Requests or Assignments.
-   Do not store the only copy of a business event, assignment decision,
    payment state or audit record in Redis.
-   A job payload should normally contain stable record identifiers and
    minimal execution metadata, for example `serviceRequestId`,
    `notificationId` or `outboxEventId`.
-   Workers must reload authoritative state from PostgreSQL before
    performing consequential actions.
-   A job being marked completed does not, by itself, prove that a
    customer notification was delivered or a business workflow
    succeeded. Persist the relevant business outcome separately.

### 16.3 Queue boundaries

Use queues grouped by responsibility. The following names are proposed
logical names; confirm naming against the codebase before
implementation.

  ----------------------------------------------------------------------------
  Queue                   Responsibility               Earliest intended use
  ----------------------- ---------------------------- -----------------------
  `notification-queue`    Deliver email, push and SMS  Notification phase
                          notifications; retry         (planned Phase 4 or an
                          transient provider failures  explicitly approved
                                                       earlier slice)

  `dispatch-queue`        Find eligible Engineers,     Phase 3
                          create limited dispatch      
                          batches and process dispatch 
                          attempts                     

  `scheduled-queue`       Delayed reminders, timeout   When the relevant
                          checks, expiry alerts and    lifecycle rules are
                          scheduled follow-up work     approved

  `operations-queue`      Non-user-facing              Only if a real workload
  (optional)              maintenance/reconciliation   justifies it
                          tasks                        
  ----------------------------------------------------------------------------

Do not create queues merely for naming symmetry. A queue should exist
when there is a defined asynchronous workload, retry policy, owner
module and operational need.

The API contract in Phases 1/2 remains synchronous for request creation
and manual assignment. Queue infrastructure can be prepared
independently, but creating a Service Request must not silently trigger
automated dispatch in Phase 1.

### 16.4 API-to-worker responsibility split

**NestJS API responsibilities** - Authenticate and authorize the
caller. - Validate DTOs and ownership/tenant boundaries. - Execute the
business transaction in PostgreSQL. - Persist the business state and
required audit/outbox records. - Enqueue or publish asynchronous work
only after the durable business transaction is committed, using the
reliability pattern selected below. - Return the HTTP response without
waiting for slow external provider operations.

**Worker responsibilities** - Consume a job and validate its payload. -
Load the relevant business/outbox record from PostgreSQL. - Re-check
current state and authorization-relevant invariants before consequential
actions. - Execute one bounded background responsibility. - Persist
attempt/result/status metadata. - Retry only failures classified as
transient. - Emit structured logs and metrics without exposing secrets
or unnecessary PII.

Workers must not bypass domain services or write arbitrary state
transitions merely because a job was dequeued.

### 16.5 PostgreSQL transaction and Redis enqueue reliability

A naive sequence creates a failure window:

1.  PostgreSQL commits a Service Request.
2.  The API attempts to enqueue a BullMQ job.
3.  Redis is unavailable.
4.  The request exists, but the asynchronous work was not queued.

For business-critical events, use a **transactional outbox**:

``` text
One PostgreSQL transaction
  |
  +--> Insert / update business record
  |
  +--> Insert outbox event
  |
  +--> Insert audit/state-transition record
  |
  +--> COMMIT
          |
          v
    Outbox publisher
          |
          v
    Publish BullMQ job to Redis
          |
          v
    Worker processes event
          |
          v
    Persist processing outcome
```

Requirements: - The business mutation and outbox event must commit in
the same PostgreSQL transaction. - A publisher process periodically
claims unprocessed outbox rows, publishes them and marks them
published. - Claiming must be safe across multiple publisher instances
(for example, row locking/claim tokens and bounded batches). - A crash
after publishing but before marking the outbox row published can cause
the event to be published again. Consumers must therefore be
idempotent. - Define retention/cleanup for successfully published outbox
rows. - Do not add an outbox table for every non-critical operation
automatically; identify which events require durable delivery. - The
exact polling interval, batch size and publisher deployment model are
implementation decisions to validate.

A direct enqueue after commit may be acceptable for best-effort work,
but it must not be represented as loss-proof. For dispatch, assignment
and other business-critical events, prefer the outbox pattern.

### 16.6 Idempotency and duplicate delivery

BullMQ provides job processing mechanics; it does not make business side
effects exactly-once.

Implement at-least-once-safe processing: - Give each durable event a
stable unique event ID. - Use a deterministic BullMQ `jobId` where
appropriate, while recognizing that queue-level deduplication is not a
substitute for database-level idempotency. - Persist a
consumer/processing record or an equivalent unique constraint for side
effects that must not occur twice. - Make notification sends trackable
by notification/event ID and recipient/channel. - Before dispatch or
assignment mutations, re-read the request and assignment state from
PostgreSQL. - Use conditional updates, transactions and database
constraints for race-sensitive business decisions. - A duplicate job
must return safely without repeating a completed side effect. - Define
how intentional replays differ from accidental retries.

Do not claim exactly-once execution. Design for at-least-once delivery
with idempotent business effects.

### 16.7 Retry, backoff and failed-job handling

Classify failures:

  -----------------------------------------------------------------------
  Failure class                       Handling
  ----------------------------------- -----------------------------------
  Temporary network/provider outage   Retry with bounded exponential
                                      backoff and jitter

  Rate limit / provider throttling    Respect provider retry guidance;
                                      use delayed retry

  Invalid payload / unsupported       Do not retry indefinitely; mark
  operation                           failed and alert

  Business state no longer valid      Complete as safely skipped or mark
                                      a domain-specific terminal outcome;
                                      do not blindly retry

  Database temporarily unavailable    Retry within a bounded policy, then
                                      alert

  Authentication/credential           Avoid rapid retry loops; alert and
  configuration failure               pause/disable the affected
                                      integration if appropriate
  -----------------------------------------------------------------------

Requirements: - Configure maximum attempts per job type. - Configure
backoff per job type; do not apply one global policy blindly. - Preserve
failure reason and correlation/event ID. - Keep failed jobs inspectable
and provide a controlled replay procedure. - Define retention for
completed and failed BullMQ jobs so Redis memory does not grow without
bound. - A BullMQ failed state is not a replacement for a durable
business failure record where the product needs one.

A dedicated dead-letter queue is optional. BullMQ failed-job retention
plus an operational replay process may be sufficient initially. Add a
separate dead-letter flow only when its ownership and recovery process
are defined.

### 16.8 Dispatch-specific safety (Phase 3, not Phase 1/2)

When automated dispatch is implemented: - A dispatch job is a request to
evaluate/advance dispatch, not proof that an Engineer has been
assigned. - The worker must load the current request state and confirm
it is still eligible for dispatch. - Candidate eligibility must be
re-evaluated at dispatch time; do not trust a stale candidate list
stored in a job payload. - Batch size, radius, acceptance timeout, retry
count and escalation behavior remain configurable/open until the Product
Owner confirms them. - Do not hardcode the provisional 8 km radius,
top-10 candidate count or 45-second acceptance window as final business
rules. - Use delayed jobs for timeout wake-ups rather than holding an
HTTP request or a worker slot idle for the entire acceptance window. - A
timeout job must include a dispatch-attempt/batch identifier and must
no-op if that attempt has already been accepted, cancelled or
superseded. - First-valid-acceptance-wins must be enforced in PostgreSQL
with a transaction/conditional update/constraint strategy. Redis locks
alone are insufficient as the sole correctness mechanism. - If the
winner is already committed, all competing acceptances must fail with a
conflict and must not create a second active assignment. - Retries and
delayed timeout jobs must be safe when delivered late or more than
once. - The exact no-eligible-engineer and exhausted-batch outcomes
remain open product decisions.

### 16.9 Notification-specific safeguards

When notification delivery is implemented: - Persist a Notification
record before or alongside dispatching its delivery job. - Track
recipient, channel, template/key, related entity, optional OTP challenge
reference, status, attempt count and provider reference where appropriate.
- Keep message content/templates outside core request/assignment services.
- Store provider credentials in secret configuration, never in job
payloads or logs. - Avoid placing full addresses, OTP values, access
tokens or unnecessary customer data in Redis payloads. - Fetch the
minimum required recipient data at send time and apply current privacy
rules. - Separate delivery status (`QUEUED`, `SENT`, `FAILED`,
`DELIVERED` where provider callbacks support it) from OTP challenge
status and business state. - Provider acceptance is not equivalent to
confirmed end-user delivery. - OTP challenge validity, expiry, purpose,
attempt limits, replay prevention and consumption are owned by
`otp_challenges`; Notification records only track delivery. - Phase 1
must support the minimum email delivery needed for Customer email OTP.
This does not require introducing BullMQ solely for OTP; delivery may use
the selected provider integration and reliability pattern. The broader
notification worker/queue remains subject to the planned notification
phase and technical approval.

### 16.10 Worker deployment and scaling

No immediate large-scale infrastructure is required.

**Initial development** - Run NestJS API, Redis and one or more worker
processes locally or in a development environment. - Use isolated
development queue names/prefixes and non-production credentials. - Do
not share production Redis with local development.

**Initial production** - Deploy the API and at least one required worker
process in the hosting environment's supported service model. - Redis
may be a managed Redis service or a properly operated private Redis
instance. - API and workers may initially share a small host only if
CPU, memory, process supervision, networking and restart behavior are
acceptable. - Prefer independently restartable API and worker processes
even if they share a host. - Ensure the worker process is supervised and
restarts after failure. - Do not expose Redis publicly; require
authentication/TLS where supported and restrict network access.

**Growth** - Scale API replicas based on HTTP latency, throughput and
resource saturation. - Scale notification workers based on queue
age/backlog and provider throughput limits. - Scale dispatch workers
based on dispatch backlog and processing latency, while preserving
database concurrency limits. - Scale Redis based on memory, operations,
persistence, network and queue retention metrics. - Do not increase
worker concurrency without checking PostgreSQL connection-pool limits
and external provider rate limits. - Do not scale merely because BullMQ
has been introduced; measure first.

The hosting provider, Redis service, process manager, topology,
availability target, backup and recovery objectives remain open until
the deployment environment is selected.

### 16.11 Observability and operations

At minimum, expose/record: - queue name and job name; - event/job ID and
correlation ID; - waiting, active, delayed, completed and failed
counts; - oldest waiting-job age; - processing duration; - retry count
and terminal failure count; - worker heartbeat/availability; - outbox
pending count and oldest pending event age; - provider response category
and latency, without logging secrets; - dispatch attempt ID and request
ID for dispatch jobs.

Operational requirements: - Structured logs with correlation IDs across
API, outbox publisher and worker. - Health/readiness checks must
distinguish API health from worker/Redis dependency health. - Alert on
growing backlog, old pending outbox rows, repeated provider failures and
workers that stop consuming. - Provide safe operational
commands/runbooks for pausing a queue, inspecting failures and replaying
a job. - Never log OTPs, passwords, JWTs, provider secrets or full
sensitive address details.

### 16.12 Graceful shutdown and deployment safety

-   Stop accepting new jobs during shutdown.
-   Allow active jobs to finish within a configured grace period or
    close them safely so they can be retried.
-   Configure lock duration/stall detection based on real job execution
    time.
-   Ensure a deployment does not mark unfinished business work as
    completed.
-   Use backward-compatible job payload changes during rolling
    deployments; version payload schemas when needed.
-   Keep workers compatible with the currently deployed API/database
    schema during migration rollouts.
-   Test restart, Redis interruption and worker crash scenarios.

### 16.13 Architecture decisions still requiring validation

The following are proposed, not approved infrastructure facts: - Redis
provider and hosting location. - BullMQ package/version compatibility
with the repository's NestJS/Node.js versions. - Queue names/prefix
strategy and environment isolation. - Whether the outbox publisher runs
as a worker, a scheduled process or an API-adjacent process. - Which
events require transactional outbox delivery. - Job attempts, backoff,
timeout and retention values. - Notification providers and delivery
channels. - Monitoring/alerting provider. - Redis persistence, backup
and recovery policy. - Deployment topology and scaling thresholds.

Before implementation, inspect the actual package manifest, runtime,
hosting platform and existing deployment model. Do not add Redis/BullMQ
dependencies or deployment configuration solely on the basis of this
design document.

------------------------------------------------------------------------

## 17. Phase 1/2 queue usage boundary

  -----------------------------------------------------------------------
  Workflow                Phase 1/2 behavior      Queue behavior
  ----------------------- ----------------------- -----------------------
  Customer creates        Persist synchronously   No automated dispatch
  Service Request         and return request      job
                          result                  

  Product photo upload    Upload/validate using   Optional asynchronous
                          selected media design   scanning only if
                                                  approved

  Admin manually assigns  Validate and commit     No dispatch queue
  Engineer                assignment              required
                          transactionally         

  Engineer                Commit state transition No automated batch
  accepts/rejects manual  transactionally         dispatch
  assignment                                      

  Audit/state history     Persist in the same     Do not rely on a
                          business transaction    background job for
                          where required          required audit writes

  Customer email OTP      Persist OTP challenge   Email delivery and
  delivery (Phase 1)      and Notification        delivery-attempt record
                          records; deliver email  are required for auth;
                                                  BullMQ is not mandated

  Broader Customer/       Product events and      Notification worker/
  Engineer notifications  provider integration   queue can be introduced
                          as approved             in Phase 4

  Automated Engineer      Not part of Phase 1/2   `dispatch-queue`
  discovery/broadcast                             belongs to Phase 3

  Appointment reminders / Not part of Phase 1/2   `scheduled-queue` when
  SLA timeouts                                    rules are approved
  -----------------------------------------------------------------------

A queue may be introduced as shared infrastructure before its first
business use, but do not add unused queues or asynchronous indirection
to simple CRUD operations.

------------------------------------------------------------------------

## 18. Explicitly out of scope for this API contract

-   Automated batch dispatch execution and dispatch workers (Phase 3).
    The reusable Redis/BullMQ architecture is specified in Section 16;
    its implementation timing and hosting remain subject to technical
    validation.
-   Appointment counter-proposals and rescheduling rules.
-   Customer/Engineer chat.
-   Service-execution OTP endpoints (the shared OTP model is defined here; service-stage triggers and API behavior are later-phase work) and geofence verification.
-   Detailed diagnosis and quotation approval.
-   Full spare procurement, stock reservation and runner dispatch.
-   Payment gateway integration.
-   Commission, escrow, wallet and payout.
-   Final dispute/liability rules.
-   Multi-engineer assignment.
-   Final ratings and rating-based dispatch weights.
-   Final certification exam design and disciplinary thresholds.

## 19. Open decisions required before production implementation

  -------------------------------------------------------------------------
  ID                      Decision                  Why it matters
  ----------------------- ------------------------- -----------------------
  API-OD-01               Customer authentication   Email OTP or OAuth are
                          method and verification   the supported alternatives;
                          policy                     finalize OAuth provider(s),
                                                     account linking, OTP TTL,
                                                     limits, sessions and recovery                    

  API-OD-02               Engineer authentication   Required before
                          method and identity       Engineer self-service
                          linkage                   APIs

  API-OD-03               Exact Customer profile    Controls PII and
                          fields                    validation

  API-OD-04               Address mandatory fields  Affects location
                          and coordinate policy     eligibility and privacy

  API-OD-05               Product taxonomy and      Product registration
                          mandatory fields          validation

  API-OD-06               Serial number and         Prevents
                          duplicate product policy  invalid/duplicate
                                                    registrations

  API-OD-07               Media storage provider,   Required for secure
                          limits and retention      photo upload

  API-OD-08               Service category and      Request creation and
                          issue taxonomy            Engineer skill matching

  API-OD-09               ASAP and scheduled        Appointment dependency
                          request field semantics   

  API-OD-10               Admin manual assignment   Operational
                          scope and reassignment    authorization
                          reason rules              

  API-OD-11               Engineer identity and     Assignment
                          credential lifecycle      accept/reject security

  API-OD-12               Exact meaning of          Dispatch and assignment
                          verified/eligible         safety
                          Engineer                  

  API-OD-13               Customer cancellation     Request lifecycle
                          transitions               integrity

  API-OD-14               Vendor read access beyond Avoid accidental tenant
                          Engineer directory        data exposure

  API-OD-15               List pagination and       API consistency
                          response envelope         
                          alignment                 

  API-OD-16               Redis hosting/provider    Determines deployment
                          and network security      and operational
                                                    ownership

  API-OD-17               BullMQ compatibility with Prevents unsupported
                          the actual Node.js/NestJS package/runtime
                          dependency set            assumptions

  API-OD-18               Transactional outbox      Protects critical
                          scope and publisher       events from
                          deployment                PostgreSQL/Redis
                                                    dual-write failure

  API-OD-19               Queue                     Prevents duplicate side
                          retry/backoff/retention   effects and unbounded
                          and failed-job recovery   Redis growth
                          policy                    

  API-OD-20               Notification              Determines notification
                          provider/channels and     implementation and
                          delivery-status semantics audit model

  API-OD-21               Worker deployment         Determines production
                          topology, monitoring and  operations; no
                          scaling thresholds        immediate scale target
                                                    is assumed

  API-OD-22               OTP purpose catalogue,    Defines which service
                          service-stage triggers,   events issue OTPs, who
                          recipient and channel     receives them and when

  API-OD-23               File storage provider,    Determines upload
                          protocol, limits, scan    infrastructure, security
                          and retention policy      and lifecycle operations

  API-OD-24               Notification provider,    Determines email OTP
                          delivery retries and      delivery and later
                          status callback policy    channel integrations
  -------------------------------------------------------------------------

## 20. Implementation checklist

### Before coding

-   [ ] Read `AGENTS.md`.
-   [ ] Read `F1_PRODUCT_MASTER_SPEC_v1.0.1.md`.
-   [ ] Read `F1_EXISTING_BACKEND_AUDIT.md`.
-   [ ] Read this API contract and the phase roadmap.
-   [ ] Inspect current branch, commit and working tree.
-   [ ] Inspect existing modules, entities, migrations and Swagger route
    inventory.
-   [ ] Confirm the identity principal shape and auth guards.
-   [ ] Review the centralized `otp_challenges`, `notifications`,
    `notification_delivery_attempts` and `media_assets` logical models
    against existing entities/migrations before creating tables.
-   [ ] Confirm email OTP and OAuth registration/authentication contracts;
    do not add extra Customer registration fields.
-   [ ] Inspect the hosting environment and confirm Redis/BullMQ
    package/runtime compatibility before adding dependencies.
-   [ ] Decide which business events require a transactional outbox; do
    not assume every API operation needs a queue.
-   [ ] Confirm approved open decisions relevant to the assigned task.

### During coding

-   [ ] Add/extend modules without duplicating existing domains.
-   [ ] Add migration(s); keep schema synchronization disabled.
-   [ ] Add DTOs with strict validation.
-   [ ] Derive actor and ownership IDs from authenticated principal.
-   [ ] Add service-level authorization/ownership predicates.
-   [ ] Add audit events for state transitions.
-   [ ] If background jobs are introduced, use stable event IDs,
    idempotent consumers, bounded retries and failed-job recovery.
-   [ ] Add Swagger decorators and response DTOs.
-   [ ] Add unit and PostgreSQL integration tests.
-   [ ] Add Postman examples.

### Before handoff

-   [ ] Build passes.
-   [ ] Lint passes.
-   [ ] Unit tests pass.
-   [ ] Integration/e2e tests pass.
-   [ ] Swagger reflects actual behavior.
-   [ ] Postman flow is reproducible.
-   [ ] No unauthorized cross-Customer/Vendor access.
-   [ ] No duplicate active assignment possible.
-   [ ] If workers are deployed, verify graceful shutdown, worker
    restart, Redis interruption and duplicate-job behavior.
-   [ ] Customer email OTP and OAuth registration/login flows are explicitly covered in Swagger and Postman.
-   [ ] Customer email OTP registration accepts only the email address to start and the challenge/OTP to verify; no extra profile fields are required.
-   [ ] Email OTP registration creates exactly one Customer identity; login OTP never auto-registers.
-   [ ] OTP purpose binding, related-entity binding, expiry, resend cooldown, attempt limits, replay prevention and rate limits are tested.
-   [ ] Service-related OTP purposes can be represented in the shared OTP model without creating separate purpose-specific tables.
-   [ ] OTP delivery creates separate Notification/delivery-attempt records; no OTP plaintext is persisted or logged.
-   [ ] Product and issue files use the centralized file-management lifecycle, ownership checks and authorized retrieval.
-   [ ] Customer authentication cannot obtain or inherit Admin, Super Admin, Vendor or Engineer permissions.
-   [ ] Existing Admin/Super Admin login behavior remains unchanged.
-   [ ] Migrations and rollback considerations documented.
-   [ ] Files changed and known limitations reported.

## 21. Document change history

  ----------------------------------------------------------------------------
  Version                 Date                    Summary
  ----------------------- ----------------------- ----------------------------
  1.0.0-draft             2026-12-01              Initial Phase 1/2 backend
                                                  API contract. Proposed
                                                  endpoints and DTOs are
                                                  explicitly separated from
                                                  existing API behavior and
                                                  unresolved product
                                                  decisions.

  1.1.0-draft             2026-12-01              Added Redis/BullMQ
                                                  background-processing
                                                  architecture, API/worker
                                                  responsibility boundaries,
                                                  transactional outbox,
                                                  idempotency, retry/failure
                                                  handling, dispatch safety,
                                                  notification safeguards,
                                                  deployment/scaling guidance,
                                                  observability and Phase 1/2
                                                  queue-use boundaries.
                                                  Infrastructure choices
                                                  remain proposed pending
                                                  repository/runtime/hosting
                                                  validation.

  1.2.0-draft             2026-12-01              Added explicit Customer
                                                  self-registration and login
                                                  API design, recommending
                                                  mobile SMS OTP as the first
                                                  method (pending approval),
                                                  with separate Customer auth
                                                  routes, flow rules, DTOs,
                                                  security requirements and
                                                  acceptance checks. Clarified
                                                  that existing Admin/Super
                                                  Admin login is not Customer
                                                  self-registration and that
                                                  shared auth infrastructure
                                                  may be reused only after
                                                  compatibility validation.

  1.3.0-draft             2026-12-01              Replaced the unapproved
                                                  mobile-SMS-only Customer
                                                  authentication proposal with
                                                  the confirmed email OTP or
                                                  OAuth alternatives; removed
                                                  extra registration fields;
                                                  added centralized reusable
                                                  OTP challenge, separate
                                                  Notification/delivery
                                                  attempt models, service-OTP
                                                  extension points and shared
                                                  file-management model/API
                                                  lifecycle and security
                                                  requirements.
  ----------------------------------------------------------------------------
