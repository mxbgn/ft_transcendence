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

| Column        | PostgreSQL type | Constraints / defaults      |
| ------------- | --------------- | --------------------------- |
| id            | integer         | Primary key, auto-generated |
| title         | varchar(100)    | NOT NULL                    |
| description   | text            | NOT NULL                    |
| category      | varchar(50)     | NOT NULL                    |
| bounty        | integer         | NOT NULL, greater than zero |
| is_remote     | boolean         | NOT NULL                    |
| location_text | varchar(30)     | Nullable                    |
| status        | enum            | NOT NULL, defaults to OPEN  |
| created_at    | timestamptz     | NOT NULL, defaults to now() |
| creator_id    | integer         | NOT NULL                    |
| updated_at    | timestamptz     | NOT NULL, defaults to now() |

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

## Creator foreign key (#64)

The Task entity now has a `ManyToOne` relationship with the User entity. Multiple tasks can belong to the same user, but every task must reference an existing creator.

### Database relationship

- `tasks.creator_id` references `users.id`.
- The existing `creator_id` column and index are preserved.
- The relationship is mandatory (`NOT NULL`).
- `ON DELETE RESTRICT` prevents deleting a user referenced by a task.
- `ON UPDATE NO ACTION` prevents referenced ID changes that would violate the constraint.

The deletion policy applies regardless of task status. Account deletion business rules will be addressed separately.

### Migration

`backend/src/database/migrations/1797431203301-AddTaskCreatorForeignKey.ts`

The migration depends on the existing Task and User migrations.

- `up()` adds the creator foreign key constraint.
- `down()` removes only the foreign key constraint.

Migration execution, rollback and reapplication were verified successfully. Both tables and their existing schema were preserved.

### Automated tests

The existing Task entity tests now create a valid User record within each test transaction.

Two additional integration tests verify that:

- Creating a task with a nonexistent creator is rejected.
- Deleting a user referenced by a task is rejected.

Both User and Task test records are cleaned up through transaction rollback.

### Verification results

- Build: passed.
- Lint and formatting: passed.
- Unit tests: 36/36 passed.
- Integration tests: 11/11 passed, including five Task entity tests.
- Total automated tests: 47/47 passed.

## Pending work

Task endpoints, assignments, proof submissions and lifecycle operations will be implemented in subsequent milestones.

Account deletion rules require further coordination with the User module owner.
