# Hello Database Demonstration

## Objective

Demonstrate how NestJS, TypeORM, PostgreSQL, and migrations work together through a simple CRUD implementation.

- Issue: #45
- Branch: `demo/hello-database`

This branch is for educational purposes and must not be merged into `develop`.

## 1. Database Isolation

### Why?

A separate database allows us to experiment with entities, migrations, and CRUD operations without modifying the main project database.

We reuse the existing PostgreSQL container rather than creating another container.

### Start PostgreSQL

From the project root:

```bash
docker compose up -d --wait db
```

### Create the demonstration database

```bash
docker compose exec db psql -U transcendence -d postgres -c "CREATE DATABASE transcendence_demo;"
```

### Verify the database

```bash
docker compose exec db psql -U transcendence -d postgres -c '\l'
```

Both `transcendence` and `transcendence_demo` should appear.

### Protect the main database

In `backend/src/database/database.config.ts`, add the following check after loading the environment variables:

```typescript
if (process.env.DB_NAME !== 'transcendence_demo') {
  throw new Error('Demo branch must use transcendence_demo database');
}
```

Both the NestJS application and the TypeORM migration CLI use this configuration.

This prevents the demonstration from accidentally connecting to the main database.

### Verify the protection

From the `backend` directory:

```bash
DB_NAME=transcendence npm run migration:show
```

Expected error:

```text
Demo branch must use transcendence_demo database
```

### Important notes

- The demonstration database is local and is not tracked by Git.
- Each developer must create their own demonstration database.
- The existing `.env` file remains unchanged.
- The demonstration commands explicitly use `DB_NAME=transcendence_demo`.
- The database protection is specific to this educational branch.