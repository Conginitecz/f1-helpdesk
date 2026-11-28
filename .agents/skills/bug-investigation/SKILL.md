---
name: bug-investigation
description: Reproduce, isolate, investigate, and diagnose bugs across the F1 Help Desk backend and frontend before proposing fixes. Follows the minimal-fix principle and enforces strict separation of verified facts from hypotheses.
---

# Bug Investigation — F1 Help Desk

## 1. When to Use
Use this skill whenever an unexpected error, test failure, authorization anomaly, UI malfunction, or data inconsistency is reported in F1 Help Desk.

## 2. Required Bug Report Information
Before beginning an investigation, ensure the report identifies:
1. **Target User Role**: Super Admin or location Admin.
2. **Execution Context**: Frontend UI action, API endpoint, or background script.
3. **Reproduction Steps**: Exact sequence of actions, parameters, and form inputs.
4. **Expected vs. Actual Outcome**: HTTP status codes, error messages, or visual states.
5. **Environment Context**: Local development server, unit test suite, or mock vs. real API mode.

If critical information is missing, pause and ask the user a focused clarifying question before guessing.

## 3. Reproduction & Baseline Establishment
1. **Reproduce First**: Never attempt a fix without reproducing the failure in a test or localized command.
2. **Check Existing Tests**: Run relevant targeted tests to establish a baseline:
   - Backend: `cd backend && npm test -- <spec-name>`
   - Frontend: `cd f1-frontend && npm test -- <test-file>`
3. **Capture Verifiable Symptoms**: Record exact error traces, HTTP status codes, or assertion failures.

## 4. Systematic Investigation Workflows

### A. Frontend Anomalies
- **API Client Errors**: Inspect `f1-frontend/lib/api-client.ts`. Check whether `ApiError` (HTTP 4xx/5xx) or `ApiNetworkError` (fetch failure) was thrown.
- **Silent Fallbacks**: Verify if the domain service violated the **No-Silent-Fallback** rule by hiding an error behind mock data.
- **Reactive Loader State**: If the screen gets stuck loading, inspect `f1-frontend/lib/loading-manager.ts` and verify that `stopRequest()` is invoked in `finally` blocks.
- **Session Tokens**: Check `sessionStorage` token retrieval in `f1-frontend/lib/auth.ts`.

### B. Backend & API Anomalies
- **Validation Rejections**: Check `ValidationPipe` logs. Remember that `forbidNonWhitelisted: true` causes NestJS to reject unknown body properties with `400 Bad Request`.
- **Role & Route Guards**: Inspect `backend/src/auth/roles.guard.ts` and `jwt-auth.guard.ts`. Verify if `@Roles(...)` metadata matches the user's role.
- **Ownership & Location Scoping**: Verify service predicates in `partners.service.ts` or `inventory.service.ts`. Check if the resource belongs to another admin or location.
- **TypeORM Queries**: Check entity relations in repository `find()` calls. Ensure foreign key mappings match integer `SERIAL` IDs.

## 5. Root-Cause Analysis & Fact Separation
- **Verified Facts**: Facts confirmed with direct file:line evidence, logs, or failing test assertions.
- **Hypotheses**: Theoretical explanations that remain to be verified.
- **Principle**: State the root cause in plain English, citing exact file paths and lines before drafting any code.

## 6. Minimal-Fix Principle & Approval Gates
1. **Smallest Sound Change**: The fix must be the smallest change that fully resolves the issue without architectural drift or incidental refactoring.
2. **Pre-Implementation Brief**: Summarize:
   - Concrete root cause.
   - Proposed minimal fix.
   - Files to modify and files to avoid.
3. **Obtain Approval**: If the fix touches database schemas, shared guards, or cross-cutting API contracts, wait for user confirmation before editing.

## 7. Regression Test Requirements
Every bug fix must include an automated regression test:
- Backend: Add a test case in `src/<domain>/<domain>.service.spec.ts` asserting the defective condition is rejected or handled correctly.
- Frontend: Add a test case in `f1-frontend/test/` asserting the contract or UI state is preserved.
- Verify that all existing tests continue to pass (`npm test` in both workspaces).

## 8. Short Source References
- [AGENTS.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/AGENTS.md)
- [domain-business-rules.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/agent-context/domain-business-rules.md)
- [backend-conventions.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/agent-context/backend-conventions.md)
- [frontend-conventions.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/agent-context/frontend-conventions.md)
