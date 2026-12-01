# F1 Help Desk — Project Memory Index

Administrative help desk platform for hardware support (Super Admin and Admin dashboards).
Tech: Next.js 16 (React 19, Tailwind CSS v4, shadcn) + NestJS 12 (TypeORM, Neon PostgreSQL).

## Authoritative Documentation Pointers
Read relevant domain context before designing or implementing any feature:
- Primary Operating Contract: `AGENTS.md`
- Project Overview & Scope: `docs/agent-context/project-overview.md`
- System Architecture: `docs/agent-context/architecture.md`
- Domain Business Rules: `docs/agent-context/domain-business-rules.md`
- Frontend Conventions: `docs/agent-context/frontend-conventions.md`
- Backend Conventions: `docs/agent-context/backend-conventions.md`
- Testing & Quality Standards: `docs/agent-context/testing-and-quality.md`

## Project Skills (.agents/skills/)
- Bug Investigation: `.agents/skills/bug-investigation/SKILL.md`
- Backend Feature Development: `.agents/skills/backend-feature-development/SKILL.md`
- Frontend Feature Development: `.agents/skills/frontend-feature-development/SKILL.md`
- Read-Only Auditing: `.agents/skills/read-only-auditing/SKILL.md`
- Schema Migration: `.agents/skills/schema-migration/SKILL.md`

## Absolute Governance Boundaries
1. No unapproved migrations against shared Neon or production databases.
2. No destructive database commands (`schema:drop`, table/column drops).
3. M2 vendor lifecycle decision remains unresolved; do not assume schema changes.
4. Server-side authorization is mandatory; derive Admin location and ownership in services.
5. Integer `SERIAL` primary keys only; UUIDs are forbidden.
6. Existing uncommitted Git work must never be staged, committed, or discarded automatically.
