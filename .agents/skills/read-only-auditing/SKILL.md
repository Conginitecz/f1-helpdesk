---
name: read-only-auditing
description: Strictly read-only audit procedure for evaluating code, documentation, architecture, and tests in F1 Help Desk without making modifications, running migrations, or altering git state.
---

# Read-Only Auditing — F1 Help Desk

## 1. When to Use
Use this skill whenever tasked with auditing, inspecting, verifying, reviewing, or assessing the F1 Help Desk repository, its environment, documentation, or code quality without making any changes.

## 2. Absolute Read-Only Mandate
This skill is **strictly read-only**:
- **NEVER** edit, create, or delete repository files.
- **NEVER** execute automatic fixes, linters with `--fix`, or formatters with `--write`.
- **NEVER** install, uninstall, or update dependencies.
- **NEVER** run database schema migrations or seed scripts.
- **NEVER** run destructive Git commands (`git reset`, `git clean`, `git checkout --`, `git stash`).
- **NEVER** alter Git commits, branches, or working-tree state.

## 3. Systematic Audit Workflow

### Step 1: Define Audit Scope & Targets
Identify the precise components, files, or requirements under review. Check `git status --short` to note pre-existing uncommitted changes and ensure they are untouched throughout the audit.

### Step 2: Establish Sources of Truth
- Primary operating contract: [AGENTS.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/AGENTS.md).
- Modular context: `docs/agent-context/*.md`.
- Historical specs: `docs/development-docs.md`, `docs/F1_BACKEND_CODEX_PLAN.md`, `docs/M2_PARTNER_LIFECYCLE.md`.
- Active code: `backend/src/` and `f1-frontend/`.

### Step 3: Evidence Collection
For every audited claim or requirement, locate direct evidence:
- Cite exact file paths and line ranges (`file:///path/to/file#L10-L25`).
- Distinguish between:
  1. **Documented Requirements**: Desired behavior in specifications.
  2. **Active Implementation**: What the code actually executes.
  3. **Automated Tests**: What existing specs assert.
  4. **Unverified Assumptions / Unresolved Decisions**: Items not yet implemented or formally resolved (e.g. M2 vendor lifecycle representation).

### Step 4: Severity Classification
Rank all findings using standard criteria:
- **Critical**: Security breach, data loss risk, or destructive operation.
- **High**: Major business rule violation, broken contract, or regression.
- **Medium**: Inconsistent error handling, missing validation, or documentation drift.
- **Low**: Minor code style anomaly or minor documentation ambiguity.
- **Informational**: Observation, version note, or optimization suggestion.

### Step 5: Deliverable & Clear Verdict
Conclude the audit report with an explicit verdict:
- **PASS**: Meets all requirements without discrepancies.
- **PASS WITH FINDINGS**: Functionally sound but has documented findings.
- **FAIL**: Severe discrepancies, broken contracts, or violated constraints.

## 4. Stop Conditions
If required evidence cannot be verified due to missing files, unconfigured environment variables, or sandboxed execution constraints, **stop and report the limitation**. Do not guess or assume results.

## 5. Short Source References
- [AGENTS.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/AGENTS.md)
- [project-overview.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/agent-context/project-overview.md)
- [domain-business-rules.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/agent-context/domain-business-rules.md)
- [testing-and-quality.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/agent-context/testing-and-quality.md)
