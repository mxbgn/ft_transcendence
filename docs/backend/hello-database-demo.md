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

## 2. Entity and Initial Migration

### Define the entity

File: `backend/src/hello/hello.entity.ts`

```typescript
import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('hello_message')
export class HelloEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  message: string;

  @Column()
  language: string;
}
```

An entity is a TypeScript class that describes how an object maps to a database table.

- `@Entity('hello_message')` defines the table name.
- `@PrimaryGeneratedColumn()` defines an automatically generated integer primary key.
- `@Column()` defines a database column.
- TypeORM uses the property types to determine the corresponding database column types.

Defining an entity does not automatically create a database table because `synchronize` is disabled in our database configuration.

### Configure the migration data source

File: `backend/src/database/data-source.ts`

For this demonstration, replace the general entity discovery pattern with:

```typescript
entities: [join(__dirname, '../hello/hello.entity.js')],
```

This limits migration generation to the Hello entity and excludes unrelated project entities.

The `.js` extension is used because the migration CLI works with compiled JavaScript files inside `dist/`.

### Generate the migration

**Important:** If you are using the completed demo branch, the migration files already exist. Skip migration generation and proceed to the execution step.

The following command demonstrates how to generate a migration when introducing a new entity or modifying an existing entity.

From the `backend` directory:

```bash
DB_NAME=transcendence_demo npm run migration:generate -- src/database/migrations/CreateHelloMessages
```

TypeORM compares the entity definition with the current database schema and generates a migration containing the necessary SQL statements.

The generated migration contains two methods:

- `up()` — creates the `hello_message` table.
- `down()` — removes the `hello_message` table.

Always inspect generated migrations before executing them.

### Execute the migration

```bash
DB_NAME=transcendence_demo npm run migration:run
```

TypeORM executes the pending migration and records it in the `migrations` table.

### Verify the database schema

List the tables:

```bash
docker compose exec db psql -U transcendence -d transcendence_demo -c '\dt'
```

Expected tables:

- `hello_message`
- `migrations`

Inspect the table structure:

```bash
docker compose exec db psql -U transcendence -d transcendence_demo -c '\d hello_message'
```

Expected columns:

| Column | PostgreSQL type | Nullable |
| --- | --- | --- |
| id | integer | No |
| message | character varying | No |
| language | character varying | No |

The `id` column is the primary key and uses a sequence to generate values automatically.

Inspect the records:

```bash
docker compose exec db psql -U transcendence -d transcendence_demo -c 'SELECT * FROM hello_message;'
```

Expected result: `0 rows`.

The table exists, but no records have been inserted yet.

### Key lessons

- An entity describes the database structure.
- A migration applies changes to the database structure.
- The migration history tracks which migrations have already been executed.
- Creating a table and inserting records are separate operations.
- Normal CRUD operations do not require new migrations.

## 3. Repository Integration and GET Endpoint

### Register the repository

File: `backend/src/hello/hello.module.ts`

Add the entity to the module imports:

```typescript
imports: [TypeOrmModule.forFeature([HelloEntity])],
```

`TypeOrmModule.forFeature()` registers the repository associated with `HelloEntity` and makes it available for dependency injection within the module.

It uses the existing database connection. It does not create another connection or database table.

### Inject the repository

File: `backend/src/hello/hello.service.ts`

```typescript
constructor(
  @InjectRepository(HelloEntity)
  private readonly helloRepository: Repository<HelloEntity>,
) {}
```

- `@InjectRepository()` tells NestJS which repository to inject.
- `Repository<HelloEntity>` provides database operations for the Hello entity.
- NestJS manages the dependency instead of requiring us to instantiate it manually.

### Retrieve records

Add the following method to `HelloService`:

```typescript
async findAll(): Promise<HelloEntity[]> {
  return this.helloRepository.find();
}
```

The repository's `find()` method retrieves all records from the associated table.

It performs the equivalent of:

```sql
SELECT * FROM hello_message;
```

### Expose the HTTP endpoint

File: `backend/src/hello/hello.controller.ts`

```typescript
@Get('messages')
@ApiOperation({ summary: 'Retrieve all stored greetings' })
async findAll(): Promise<HelloEntity[]> {
  return this.helloService.findAll();
}
```

The existing `GET /hello` endpoint remains unchanged to preserve compatibility with the frontend.

The new endpoint is `GET /hello/messages`.

### Request flow

```text
HTTP request
    |
    v
HelloController
    |
    v
HelloService
    |
    v
TypeORM Repository
    |
    v
PostgreSQL
```

The controller handles HTTP requests, the service handles application logic, and the repository handles database operations.

### Start and verify the application

From the `backend` directory:

```bash
DB_NAME=transcendence_demo npm run start:dev
```

From a second terminal:

```bash
curl -i http://localhost:3000/hello/messages
```

Expected response for an empty table:

```http
HTTP/1.1 200 OK

[]
```

### Update existing unit tests

Introducing repository injection adds a new dependency to `HelloService`.

The service unit test replaces the real repository with a mock:

```typescript
{
  provide: getRepositoryToken(HelloEntity),
  useValue: {},
},
```

The controller unit test replaces the real service with a mock:

```typescript
{
  provide: HelloService,
  useValue: {},
},
```

These mocks allow the existing initialization tests to run without connecting to PostgreSQL.

Dedicated tests for CRUD behavior will be added later.

### Verification

From the `backend` directory:

```bash
npm run fix
npm run lint
npm test
DB_NAME=transcendence_demo npm run test:e2e
```

Results:

- Manual GET request: 200 OK.
- Unit tests: 5 passed.
- Existing E2E tests: 6 passed.
- Oxlint: 0 warnings and 0 errors.
- ESLint: passed.
- Prettier: passed.

### Key lessons

- Repository registration and injection are separate operations.
- Dependency injection allows components to be tested independently.
- TypeORM translates repository operations into database queries.
- Controllers should delegate database operations to services.
- Adding a dependency may require updating existing unit tests.