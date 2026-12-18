# Database Setup and Migrations

## Overview

The backend uses PostgreSQL 17 as its relational database and TypeORM for database access, entity mapping, and schema migrations.

PostgreSQL runs inside Docker, while the backend can run either locally or inside Docker.

## 1. Local Development Setup

From the project root, create a local environment file if one does not already exist:

```bash
cp .env.example .env
```

Configure the database credentials in `.env`.

Start PostgreSQL:

```bash
docker compose up -d --wait db
```

Install backend dependencies and start the development server:

```bash
cd backend
npm ci
npm run start:dev
```

The backend connects to the PostgreSQL container through the locally exposed database port.

## 2. Environment Variables

| Variable            | Description                                                                                                |
| ------------------- | ---------------------------------------------------------------------------------------------------------- |
| `DB_HOST`           | Database hostname                                                                                          |
| `DB_PORT`           | PostgreSQL port                                                                                            |
| `DB_USER`           | Database username                                                                                          |
| `DB_PASSWORD`       | Database password                                                                                          |
| `DB_NAME`           | Database name                                                                                              |
| `DB_MIGRATIONS_RUN` | Optional. Set to `false` to disable automatic migrations during NestJS initialization. Enabled by default. |

The database configuration validates all required variables before establishing a connection.

Local development scripts use `127.0.0.1` as the database hostname. Inside Docker, the backend uses `db`, the PostgreSQL service name.

Never commit the `.env` file or real credentials.

## 3. TypeORM Configuration

The database configuration is located in:

- `backend/src/database/database.config.ts`
- `backend/src/database/data-source.ts`

The NestJS application initializes TypeORM through `AppModule`.

The standalone data source is used by the TypeORM migration CLI.

Configuration settings:

- `autoLoadEntities: true` — automatically loads entities registered through NestJS feature modules.
- `synchronize: false` — disables automatic schema synchronization based on entity definitions.
- `migrations` — locates compiled migration files in `dist/database/migrations/`.
- `migrationsTableName: 'migrations'` — specifies the database table that tracks executed migrations.
- `migrationsRun` — enables automatic execution of pending migrations during NestJS initialization unless `DB_MIGRATIONS_RUN=false` is set.

All database schema changes must be managed through migrations.

## 4. Entity Registration

Entities should be placed inside their corresponding feature modules and use the `.entity.ts` filename suffix.

Register entities in the corresponding NestJS module using:

```ts
TypeOrmModule.forFeature([YourEntity]);
```

The migration data source discovers compiled entity files using the `.entity.js` filename suffix.

## 5. Database Migrations

Migration files are stored in:

```text
backend/src/database/migrations/
```

### Automatic migration execution

Pending migrations are automatically applied when the NestJS application starts, both locally and inside Docker.

TypeORM uses the `migrations` database table to track previously executed migrations and does not execute them again.

Manual migration commands remain available for development and database management.

If a migration is reverted manually, it will be applied again on the next application startup unless automatic migrations are disabled.

Run the following commands from the `backend/` directory with PostgreSQL running.

### Generate a migration

After creating or modifying an entity:

```bash
npm run migration:generate -- src/database/migrations/MigrationName
```

Review the generated SQL before applying the migration.

### Apply pending migrations

```bash
npm run migration:run
```

### View migration status

```bash
npm run migration:show
```

### Revert the latest migration

```bash
npm run migration:revert
```

Each migration contains two methods:

- `up()` — applies schema changes.
- `down()` — reverses schema changes.

TypeORM tracks executed migrations in the `migrations` database table.

Always review rollback operations before execution, as they may remove existing data.

Commit migration files together with their corresponding entity changes. Do not modify migrations that have already been applied in shared environments.

## 6. Database Health Check

When running the backend locally:

```bash
curl http://localhost:3000/health
```

When running the complete Docker stack:

```bash
curl http://localhost/api/health
```

The endpoint executes a lightweight `SELECT 1` query against PostgreSQL.

When the database is available, it returns HTTP `200`:

```json
{
  "status": "ok"
}
```

When the database is unavailable, it returns HTTP `503`.

Docker Compose uses this endpoint to monitor backend health.

## 7. Testing

Run backend unit tests:

```bash
npm test
```

Unit tests mock the database dependency and do not require PostgreSQL.

Run end-to-end tests:

```bash
npm run test:e2e
```

End-to-end tests require a running PostgreSQL instance and valid database environment variables.

End-to-end tests initialize `AppModule` and require the database schema to be up to date.

Task entity tests use transactions and roll back their data changes after each test.

A dedicated test database is recommended to isolate testing from development data.

## 8. OpenAPI Generation

Generate the OpenAPI contract:

```bash
npm run openapi:generate
```

PostgreSQL must be running because the generation script initializes the NestJS application and its database dependencies.

The OpenAPI generation script sets `DB_MIGRATIONS_RUN=false` to prevent pending migrations from being applied during documentation generation.

This allows the script to initialize the NestJS application without automatically modifying the database schema.

Commit the updated `backend/openapi.json` whenever the documented API contract changes.

## 9. Database Persistence

PostgreSQL data is stored in the Docker named volume `pgdata`.

Stopping or recreating containers does not remove the stored database data.

**Warning:** Running `docker compose down -v` removes the database volume and its stored data.

## References

- [NestJS — Database](https://docs.nestjs.com/techniques/database)
- [TypeORM Documentation](https://typeorm.io/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
