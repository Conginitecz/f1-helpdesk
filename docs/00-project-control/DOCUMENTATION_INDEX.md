# F1 Help Desk — Authoritative Documentation Index

This document provides a categorized, cross-referenced inventory of all project documentation, their authoritative status, and consolidation recommendations.

---

## 1. Project Control & Governance (Authoritative)
- [docs/00-project-control/PROJECT_STATUS.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/00-project-control/PROJECT_STATUS.md): **Primary Source of Truth**. High-level health, readiness, and verified facts.
- [docs/00-project-control/PROJECT_ROADMAP.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/00-project-control/PROJECT_ROADMAP.md): Ordered remediation phases and acceptance criteria.
- [docs/00-project-control/DOCUMENTATION_INDEX.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/00-project-control/DOCUMENTATION_INDEX.md): This file. Documentation mapping and index.

---

## 2. Technical Specifications & Architecture (Authoritative)
- [docs/F1_BACKEND_CODEX_PLAN.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/F1_BACKEND_CODEX_PLAN.md): Core backend architecture, authorization contracts, location isolation rules, and append-only decision log.
- [docs/M2_PARTNER_LIFECYCLE.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/M2_PARTNER_LIFECYCLE.md): Formal lifecycle states, transition diagrams, and boundary analysis for vendors and service engineers.
- [docs/development-docs.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/development-docs.md): Core V0 entity schemas, API contracts under `/v1/*`, and role definitions.
- [docs/agent-context/](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/agent-context/): Modular context files for AI agents:
  - `project-overview.md`
  - `architecture.md`
  - `domain-business-rules.md`
  - `frontend-conventions.md`
  - `backend-conventions.md`
  - `testing-and-quality.md`

---

## 3. Remediation & Design (Active Design Baselines)
- [docs/F1-Help-Desk-Remediation-Plan.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/F1-Help-Desk-Remediation-Plan.md): Consolidated gap register across M1.0–M1.5 audits and high-level R0–R4 remediation roadmap.
- [docs/F1-Help-Desk-R0-Technical-Specifications.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/F1-Help-Desk-R0-Technical-Specifications.md): Technical specifications for P0.1 (stable system identifiers) and P0.2 (Direct Engineer status lifecycle).

---

## 4. Historical Records & Audit Baselines (Preserve as Reference)
- `docs/development-check-list.md`: Initial sprint implementation checklist.
- `docs/completed-checklist.md`: Milestone completion notes.
- `docs/CHANGELOG.md`: Record of early system changes.
- `docs/demo-script.md`: Manual end-to-end verification walkthrough.
- `docs/purge-plan.md`: Reference plan for legacy data management.
- `specs/typeorm-to-prisma-migration/phase-0.6-compatibility-check.md`: Research spike for prospective ORM migration.

---

## 5. Documentation Cleanup & Migration Mapping

| Existing Document | Proposed Destination | Action | Rationale |
| :--- | :--- | :--- | :--- |
| `docs/development-docs.md` | `docs/03-technical-specifications/BACKEND_SPECIFICATION.md` | **CONSOLIDATE** | Contains authoritative V0 schema and endpoints; needs updating to reflect stable codes. |
| `docs/F1_BACKEND_CODEX_PLAN.md` | `docs/02-architecture/SYSTEM_ARCHITECTURE.md` | **CONSOLIDATE** | Authoritative architecture and decision log; merge into formal architecture folder. |
| `docs/M2_PARTNER_LIFECYCLE.md` | `docs/01-product/PRODUCT_REQUIREMENTS.md` | **REFERENCE** | Complete and accurate lifecycle specification; retain as dedicated reference. |
| `docs/completed-checklist.md` | `docs/archive/completed-checklist.md` | **ARCHIVE** | Historical task list superseded by `PROJECT_STATUS.md`. |
| `docs/development-check-list.md`| `docs/archive/development-check-list.md` | **ARCHIVE** | Historical checklist superseded by `PROJECT_ROADMAP.md`. |
| `docs/CHANGELOG.md` | `docs/archive/CHANGELOG.md` | **ARCHIVE** | Outdated initial changelog; replace with git history and versioned releases. |
| `docs/purge-plan.md` | `docs/archive/purge-plan.md` | **ARCHIVE** | One-time operational procedure; not part of active system documentation. |
| `docs/demo-script.md` | `docs/06-testing/DEMO_SCRIPT.md` | **KEEP** | Valuable manual QA walkthrough script. |
| `docs/agent-context/*` | `docs/agent-context/*` | **KEEP** | Actively consumed by agent tooling and skills. |
| `specs/typeorm-to-prisma-migration/*` | `specs/typeorm-to-prisma-migration/*` | **KEEP** | Untracked exploratory spike; preserve untouched. |
