---
name: schema-migration
description: High-risk database schema change and migration workflow for F1 Help Desk. Enforces strict impact analysis, rollback planning, integer primary key standards, and mandatory approval gates before touching Neon.
---

# Schema Migration & Database Safety — F1 Help Desk

## 1. When to Use
Use this skill whenever database entities, columns, relationships, constraints, or migration scripts in `backend/` need to be designed, inspected, generated, or evaluated.

## 2. High-Risk Operational Mandate
Database schema migrations are **high-risk operations**. Strict safety protocols apply:
- **Zero Unapproved Migrations**: NEVER run `npm run migration:run` against shared Neon or production databases without explicit written user approval.
- **Zero Destructive Actions**: NEVER execute `typeorm schema:drop`, `prisma migrate reset`, or commands that drop tables, columns, or data.
- **Primary Key Standard**: All tables must use integer auto-increment identity columns (`@PrimaryGeneratedColumn('increment')`). **UUIDs are strictly forbidden**.
- **Preserve Unresolved Decisions**: Do not create migrations for unresolved business decisions (such as the M2 vendor lifecycle representation) without an approved specification.

## 3. Migration Lifecycle Workflow

### Phase 1: Requirement & Impact Analysis
1. Inspect `docs/development-docs.md` and `docs/agent-context/domain-business-rules.md` to ensure the schema change is authorized.
2. Inspect existing entities in `backend/src/<domain>/<domain>.entity.ts` and existing migrations in `backend/src/migrations/`.
3. Check column types, nullability, foreign key constraints (pointing to `master_data.id`), and indexing.

### Phase 2: Entity Definition
1. Update TypeORM entity decorators in `backend/src/<domain>/<domain>.entity.ts`.
2. Ensure new nullable fields explicitly set `nullable: true`.
3. Ensure relationships declare appropriate `@JoinColumn()` configurations.

### Phase 3: Migration Generation & SQL Inspection
1. Generate the migration script:
   ```bash
   cd backend && npm run migration:generate -- src/migrations/<MigrationName>
   ```
2. **Review Generated SQL**: Inspect the generated migration in `backend/src/migrations/`:
   - Inspect the `up()` method: Verify that queries are non-destructive and do not drop tables or columns unintentionally.
   - Inspect the `down()` method: Ensure a complete, valid rollback path exists.

### Phase 4: Rollback & Recovery Plan
Document:
- Rollback command: `npm run migration:revert`.
- Potential data loss implications on revert.
- Data backup requirements before migration.

### Phase 5: Environment Verification & Approval Gate
- Confirm target database: Check `DATABASE_URL_UNPOOLED` in `.env`.
- **Mandatory Approval Brief**: Before executing any migration, submit a formal proposal to the user containing:
  1. Exact SQL statements in `up()` and `down()`.
  2. Tables and columns affected.
  3. Impact on existing rows.
  4. Explicit rollback strategy.
- **WAIT FOR EXPLICIT WRITTEN APPROVAL**.

### Phase 6: Post-Migration Verification
1. Verify database connectivity and schema state.
2. Run automated backend test suites: `cd backend && npm test`.
3. Run OpenAPI generation tests: `npm test -- openapi`.

## 4. Short Source References
- [AGENTS.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/AGENTS.md)
- [backend-conventions.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/agent-context/backend-conventions.md)
- [architecture.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/agent-context/architecture.md)
- [M2_PARTNER_LIFECYCLE.md](file:///home/qwerty/Qwerty_WorkSpace/ProjWorks/SundarAnna_Site/f1-helpdesk/docs/M2_PARTNER_LIFECYCLE.md)
