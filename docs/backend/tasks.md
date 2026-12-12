# Task Management — Database

## Initial implementation (#58)

The Task entity represents a marketplace task stored in the PostgreSQL `tasks` table.

### Implementation files

- `backend/src/tasks/task.entity.ts` — entity definition.
- `backend/src/tasks/task-status.enum.ts` — task lifecycle statuses.
- `backend/src/tasks/tasks.module.ts` — TypeORM repository registration.
- `backend/src/database/migrations/1797001139518-CreateTasks.ts` — initial database migration.
- `backend/test/task-entity.e2e-spec.ts` — database integration tests.

### Database structure

| Column | PostgreSQL type | Constraints / defaults |
|---|---|---|
| id | integer | Primary key, auto-generated |
| title | varchar(100) | NOT NULL |
| description | text | NOT NULL |
| category | varchar(50) | NOT NULL |
| bounty | integer | NOT NULL, greater than zero |
| is_remote | boolean | NOT NULL |
| location_text | varchar(30) | Nullable |
| status | enum | NOT NULL, defaults to OPEN |
| created_at | timestamptz | NOT NULL, defaults to now() |
| creator_id | integer | NOT NULL |
| updated_at | timestamptz | NOT NULL, defaults to now() |

Indexes are defined on `category`, `status`, `created_at` and `creator_id`.

### Timestamp behavior

PostgreSQL initializes both timestamps during insertion.

Raw SQL updates do not automatically modify `updated_at`. TypeORM repository updates automatically modify it through `@UpdateDateColumn()` while preserving `created_at`.

Both behaviors were verified manually.

### Verification

The following operations were verified:

- Migration execution, rollback and reapplication.
- Database schema, indexes and constraints.
- Automatic ID generation and default values.
- Rejection of negative bounty values.
- Automatic timestamp updates through TypeORM.
- NestJS entity registration.

Automated integration tests use transactions that are rolled back after each test to avoid leaving test records in the database.

Verification results:

- Build: passed.
- Lint and formatting: passed.
- Unit tests: 5/5 passed.
- Integration tests: 9/9 passed, including three Task entity tests.

### Pending work

The creator foreign key depends on the User entity implementation. Currently, `creator_id` is an integer column without a foreign key constraint.

Task endpoints, assignments, proof submissions and lifecycle operations will be implemented in subsequent milestones.