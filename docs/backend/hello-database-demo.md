# Hello Database Demonstration

## Objective

Demonstrate how NestJS, TypeORM, PostgreSQL, and migrations work together through a simple CRUD implementation.

- Issue: #45
- Branch: `demo/hello-database`

This branch is for educational purposes and must not be merged into `develop`.

## Quick Start for Teammates

This branch contains the completed CRUD implementation,
database migrations, validation and Swagger documentation.

The numbered sections below describe the implementation
chronologically. Earlier code examples represent intermediate
stages rather than the final implementation.

### 1. Switch to the demonstration branch

From the repository root:

```bash
git fetch origin
git switch demo/hello-database
git pull --ff-only origin demo/hello-database
```

### 2. Prepare the environment

Requirements:

- Docker running
- Node.js 24
- npm

If `.env` does not already exist, create it:

```bash
cp .env.example .env
```

Do not overwrite an existing `.env` file.

### 3. Start PostgreSQL

From the repository root:

```bash
docker compose up -d --wait db
```

### 4. Create the isolated database

```bash
docker compose exec db psql -U transcendence -d postgres -c "CREATE DATABASE transcendence_demo;"
```

Skip this command if the demonstration database already exists.
Adjust the PostgreSQL username if your environment uses a
different DB_USER.

### 5. Install backend dependencies

```bash
cd backend
npm ci
```

### 6. Apply existing migrations

```bash
DB_NAME=transcendence_demo npm run migration:run
DB_NAME=transcendence_demo npm run migration:show
```

Both migrations should be marked as executed.

Do not generate new migrations during initial setup.
The required migration files are already committed.

### 7. Start the backend

```bash
DB_NAME=transcendence_demo npm run start:dev
```

### 8. Explore the API

Open Swagger UI:

http://localhost:3000/api/docs

Available CRUD endpoints:

| Method | Endpoint            |
| ------ | ------------------- |
| POST   | /hello/messages     |
| GET    | /hello/messages     |
| GET    | /hello/messages/:id |
| PATCH  | /hello/messages/:id |
| DELETE | /hello/messages/:id |

Example request body for POST:

```json
{
  "message": "Hello",
  "language": "English",
  "isFormal": false
}
```

Use the ID returned by POST when testing GET, PATCH and DELETE.

All demonstration database operations must use
`transcendence_demo`. The main project database remains separate.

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
if (process.env.DB_NAME !== "transcendence_demo") {
  throw new Error("Demo branch must use transcendence_demo database");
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
import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity("hello_message")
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

| Column   | PostgreSQL type   | Nullable |
| -------- | ----------------- | -------- |
| id       | integer           | No       |
| message  | character varying | No       |
| language | character varying | No       |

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

## 4. Creating Records and Request Validation

### Install validation dependencies

From the `backend` directory:

```bash
npm install class-validator class-transformer
```

These are runtime application dependencies used for validating incoming requests.

- `class-validator` provides validation decorators.
- `class-transformer` converts plain JavaScript objects into class instances.

### Define the request DTO

File: `backend/src/hello/dto/create-hello.dto.ts`

```typescript
import { IsString, IsNotEmpty } from "class-validator";

export class CreateHelloDto {
  @IsString()
  @IsNotEmpty()
  message: string;

  @IsString()
  @IsNotEmpty()
  language: string;
}
```

The DTO defines the expected incoming data and its validation rules.

Unlike the entity, the DTO does not contain an `id` property because PostgreSQL generates the primary key automatically.

TypeScript property types provide compile-time type checking, while validation decorators define runtime validation rules.

### Implement the service method

File: `backend/src/hello/hello.service.ts`

```typescript
async create(dto: CreateHelloDto): Promise<HelloEntity> {
  const greeting = this.helloRepository.create(dto);
  return this.helloRepository.save(greeting);
}
```

The two repository operations have different responsibilities:

- `create()` constructs an entity instance in memory without executing a database query.
- `save()` persists the new entity in PostgreSQL and returns the saved entity, including its generated primary key.

### Implement the POST endpoint

File: `backend/src/hello/hello.controller.ts`

```typescript
@Post('messages')
async create(
  @Body(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  )
  dto: CreateHelloDto,
): Promise<HelloEntity> {
  return this.helloService.create(dto);
}
```

- `@Post()` registers the POST endpoint.
- `@Body()` extracts the incoming request body.
- `ValidationPipe` validates the request against the DTO.
- `whitelist` restricts accepted properties to those with validation decorators.
- `forbidNonWhitelisted` rejects unexpected properties instead of silently removing them.
- `transform` converts the incoming object into a DTO instance.

Validation is currently configured at the endpoint level.

Invalid requests are rejected before the controller method executes.

### Create a record

Start the backend using the demonstration database:

```bash
DB_NAME=transcendence_demo npm run start:dev
```

From a second terminal:

```bash
curl -i -X POST http://localhost:3000/hello/messages \
  -H 'Content-Type: application/json' \
  -d '{"message":"Hello from PostgreSQL!","language":"English"}'
```

Observed response: `201 Created`.

```json
{
  "id": 1,
  "message": "Hello from PostgreSQL!",
  "language": "English"
}
```

The generated ID may differ if the database already contains records or its sequence has advanced.

### Retrieve the stored record

```bash
curl -i http://localhost:3000/hello/messages
```

Observed response: `200 OK`.

```json
[
  {
    "id": 1,
    "message": "Hello from PostgreSQL!",
    "language": "English"
  }
]
```

The GET endpoint has now been verified with both an empty and a populated database table.

### Verify directly in PostgreSQL

```bash
docker compose exec db psql -U transcendence -d transcendence_demo -c 'SELECT * FROM hello_message;'
```

Observed result:

```text
 id |        message         | language
----+------------------------+----------
  1 | Hello from PostgreSQL! | English
(1 row)
```

This independently confirms that the record was stored in PostgreSQL.

### Test invalid property types

```bash
curl -i -X POST http://localhost:3000/hello/messages \
  -H 'Content-Type: application/json' \
  -d '{"message":123,"language":"English"}'
```

Observed response: `400 Bad Request`.

```json
{
  "message": ["message must be a string"],
  "error": "Bad Request",
  "statusCode": 400
}
```

The error message is generated automatically by class-validator.

### Test unexpected properties

```bash
curl -i -X POST http://localhost:3000/hello/messages \
  -H 'Content-Type: application/json' \
  -d '{"id":99,"message":"Hello!","language":"English"}'
```

Observed response: `400 Bad Request`.

```json
{
  "message": ["property id should not exist"],
  "error": "Bad Request",
  "statusCode": 400
}
```

This prevents clients from assigning properties that are not permitted by the DTO.

The demonstration currently uses NestJS's default validation error response format.

### Verification

From the `backend` directory:

```bash
npm run fix
npm run lint
npm test
DB_NAME=transcendence_demo npm run test:e2e
npm audit --omit=dev
```

Results at this milestone:

- POST request: 201 Created.
- GET request: 200 OK with stored data.
- Direct PostgreSQL inspection: record confirmed.
- Invalid property type: 400 Bad Request.
- Unexpected property: 400 Bad Request.
- Unit tests: 5 passed.
- Existing E2E tests: 6 passed.
- Oxlint: 0 warnings and 0 errors.
- ESLint: passed.
- Prettier: passed.
- Production dependency audit: 0 vulnerabilities.

### Key lessons

- DTOs describe incoming data, while entities describe stored data.
- TypeScript types alone do not validate HTTP requests.
- Validation must happen before invalid data reaches application logic.
- Creating an entity instance is different from saving it to the database.
- PostgreSQL generates primary keys automatically.
- CRUD operations do not require new migrations.
- API responses and direct SQL queries can be used together to verify database operations.

## 5. Retrieving a Record by ID

### Implement the service method

File: `backend/src/hello/hello.service.ts`

```typescript
async findById(id: number): Promise<HelloEntity> {
  const greeting = await this.helloRepository.findOneBy({ id: id });

  if (!greeting) {
    throw new NotFoundException(`Greeting with ID ${id} not found`);
  }

  return greeting;
}
```

The `NotFoundException` class is imported from `@nestjs/common`.

### Repository methods

| Method              | Return value              |
| ------------------- | ------------------------- |
| `find()`            | Array of all records      |
| `findBy({ id })`    | Array of matching records |
| `findOneBy({ id })` | A single entity or `null` |

The `findOneBy()` method performs the equivalent of:

```sql
SELECT * FROM hello_message WHERE id = 1 LIMIT 1;
```

The ID in the query depends on the requested record.

### Asynchronous database operations

The repository returns a `Promise<HelloEntity | null>`.

Using `await` allows us to access the actual database result before checking whether the record exists.

Without `await`, the condition would check the Promise itself instead of its resolved value.

If no matching record exists, the service throws `NotFoundException`, which NestJS converts into an HTTP 404 response.

### Implement the controller endpoint

File: `backend/src/hello/hello.controller.ts`

```typescript
@Get('messages/:id')
@ApiOperation({ summary: 'Retrieve greeting by ID' })
async findById(@Param('id', ParseIntPipe) id: number): Promise<HelloEntity> {
  return this.helloService.findById(id);
}
```

Import `Param` and `ParseIntPipe` from `@nestjs/common`.

- `:id` defines a dynamic URL parameter.
- `@Param('id')` extracts the parameter from the URL.
- `ParseIntPipe` validates and converts the incoming string into an integer.

The controller prefix `@Controller('hello')` combines with `@Get('messages/:id')` to produce the complete endpoint:

`GET /hello/messages/:id`

### Verify an existing record

```bash
curl -i http://localhost:3000/hello/messages/1
```

Observed response: `200 OK`.

```json
{
  "id": 1,
  "message": "Hello from PostgreSQL!",
  "language": "English"
}
```

### Verify a nonexistent record

```bash
curl -i http://localhost:3000/hello/messages/999
```

Observed response: `404 Not Found`.

```json
{
  "message": "Greeting with ID 999 not found",
  "error": "Not Found",
  "statusCode": 404
}
```

### Verify an invalid ID

```bash
curl -i http://localhost:3000/hello/messages/abc
```

Observed response: `400 Bad Request`.

```json
{
  "message": "Validation failed (numeric string is expected)",
  "error": "Bad Request",
  "statusCode": 400
}
```

The invalid parameter is rejected before the service executes a database query.

### Understanding different errors

| Error                                | Meaning                                             |
| ------------------------------------ | --------------------------------------------------- |
| 404 — Cannot GET /messages/1         | The requested HTTP route does not exist.            |
| 404 — Greeting with ID 999 not found | The route exists, but the database record does not. |
| 400 — Validation failed              | The supplied parameter is invalid.                  |

### Verification

From the `backend` directory:

```bash
npm run fix
npm run lint
npm test
DB_NAME=transcendence_demo npm run test:e2e
```

Results:

- Existing records retrieved successfully.
- Nonexistent record correctly rejected with 404.
- Invalid ID correctly rejected with 400.
- Unit tests: 5 passed.
- Existing E2E tests: 6 passed.
- Oxlint: 0 warnings and 0 errors.
- ESLint: passed.
- Prettier: passed.

### Key lessons

- Dynamic route parameters identify specific resources.
- HTTP URL parameters arrive as strings.
- Pipes validate and transform incoming parameters.
- Asynchronous database results must be awaited before inspecting them.
- Services handle missing database records through appropriate exceptions.
- Retrieving records by primary key does not require a new migration.
- Invalid parameters and nonexistent resources are different types of errors.

## 6. Updating Records with PATCH

### Define the update DTO

File: `backend/src/hello/dto/update-hello.dto.ts`

```typescript
import { IsString, IsNotEmpty, ValidateIf } from "class-validator";

export class UpdateHelloDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  message?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  language?: string;
}
```

Unlike `CreateHelloDto`, the update DTO allows partial updates.

- The `?` makes a property optional in TypeScript.
- `@ValidateIf()` skips validation when the property is undefined.
- Provided properties must still be nonempty strings.
- Null values are rejected because the database columns are not nullable.

We use `ValidateIf` instead of `IsOptional` because `IsOptional` skips validation for both undefined and null values.

### Implement the service method

File: `backend/src/hello/hello.service.ts`

```typescript
async updateById(id: number, dto: UpdateHelloDto): Promise<HelloEntity> {
  if (dto.message === undefined && dto.language === undefined) {
    throw new BadRequestException('At least one property must be provided');
  }

  const greeting = await this.findById(id);

  if (dto.message !== undefined) {
    greeting.message = dto.message;
  }

  if (dto.language !== undefined) {
    greeting.language = dto.language;
  }

  return this.helloRepository.save(greeting);
}
```

Import `BadRequestException` from `@nestjs/common` and `UpdateHelloDto` from the DTO file.

The service:

1. Rejects empty update requests.
2. Reuses `findById()` to retrieve the existing record.
3. Modifies only the provided properties.
4. Persists the changes using `save()`.
5. Returns the saved entity.

Reusing `findById()` avoids duplicating the logic for handling nonexistent records.

### Understanding save() and update()

| Method                      | Return value |
| --------------------------- | ------------ |
| `save(entity)`              | Saved entity |
| `update(criteria, changes)` | UpdateResult |

For this demonstration, we use `save()` because we already retrieved the entity and want to return its updated representation.

TypeORM normally updates an existing record when its primary key identifies a record that still exists.

This simple read-modify-save approach is educational. Concurrent updates to sensitive data, such as wallet balances, require additional concurrency protection.

### Implement the controller endpoint

File: `backend/src/hello/hello.controller.ts`

```typescript
@Patch('messages/:id')
@ApiOperation({ summary: 'Update greeting by ID' })
async updateById(
  @Param('id', ParseIntPipe) id: number,
  @Body(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  )
  dto: UpdateHelloDto,
): Promise<HelloEntity> {
  return this.helloService.updateById(id, dto);
}
```

The endpoint receives two types of input:

- URL parameter: identifies which record to update.
- Request body: identifies which properties to update.

The controller delegates the operation to the service.

### Update only the language

```bash
curl -i -X PATCH http://localhost:3000/hello/messages/2 \
  -H 'Content-Type: application/json' \
  -d '{"language":"German"}'
```

Observed response: `200 OK`.

```json
{
  "id": 2,
  "message": "Hello!",
  "language": "German"
}
```

The message remains unchanged.

### Update only the message

```bash
curl -i -X PATCH http://localhost:3000/hello/messages/2 \
  -H 'Content-Type: application/json' \
  -d '{"message":"Hallo"}'
```

Observed response: `200 OK`.

```json
{
  "id": 2,
  "message": "Hallo",
  "language": "German"
}
```

The language and primary key remain unchanged.

Use an existing record's ID when reproducing these examples.

### Verify error handling

The following requests were tested:

| Request body          | ID  | Observed status |
| --------------------- | --- | --------------- |
| `{}`                  | 2   | 400 Bad Request |
| `{"message":123}`     | 2   | 400 Bad Request |
| `{"language":null}`   | 2   | 400 Bad Request |
| `{"id":99}`           | 2   | 400 Bad Request |
| `{"message":"Hallo"}` | 999 | 404 Not Found   |

Example of an empty update:

```bash
curl -i -X PATCH http://localhost:3000/hello/messages/2 \
  -H 'Content-Type: application/json' \
  -d '{}'
```

Observed response:

```json
{
  "message": "At least one property must be provided",
  "error": "Bad Request",
  "statusCode": 400
}
```

DTO validation rejects invalid property values and unexpected properties.

The service rejects empty updates and handles nonexistent records.

### Verify directly in PostgreSQL

```bash
docker compose exec db psql -U transcendence -d transcendence_demo -c 'SELECT * FROM hello_message;'
```

Observed result:

```text
 id |        message         | language
----+------------------------+----------
  1 | Hello from PostgreSQL! | English
  2 | Hallo                  | German
(2 rows)
```

The successful updates were persisted, and the rejected requests did not modify the records.

No additional records were created.

### Debugging lesson: Infinite recursion

During implementation, the controller incorrectly called its own method:

```typescript
return this.updateById(id, dto);
```

This caused infinite recursion and produced the following runtime error:

```text
RangeError: Maximum call stack size exceeded
```

The client received HTTP 500 Internal Server Error.

The correction was to delegate the operation to the service:

```typescript
return this.helloService.updateById(id, dto);
```

TypeScript compilation succeeded because recursive function calls are syntactically valid.

This demonstrates the difference between compilation errors and runtime logic errors, and why backend logs are important when investigating HTTP 500 responses.

### Verification commands

From the `backend` directory:

```bash
npm run fix
npm run lint
npm test
DB_NAME=transcendence_demo npm run test:e2e
```

### Key lessons

- PATCH supports partial resource updates.
- Omitted properties must remain unchanged.
- Optional properties are not necessarily nullable properties.
- Existing service methods should be reused where appropriate.
- Validation and business rules have different responsibilities.
- Controllers delegate application logic to services.
- Successful compilation does not guarantee correct runtime behavior.
- Updating database records does not require a new migration.

## 7. Deleting Records with DELETE

### Implement the service method

File: `backend/src/hello/hello.service.ts`

```typescript
async deleteById(id: number): Promise<void> {
  const result = await this.helloRepository.delete(id);

  if (!result.affected) {
    throw new NotFoundException(`Greeting with ID ${id} not found`);
  }
}
```

The repository's `delete()` method executes a database deletion and returns a `DeleteResult`.

The `affected` property indicates how many records were affected by the operation.

| Situation             | Affected records |
| --------------------- | ---------------- |
| Record exists         | 1                |
| Record does not exist | 0                |

If no record was deleted, the service throws `NotFoundException`.

### Why not retrieve the record first?

An alternative implementation would retrieve the record using `findById()` before deleting it.

However, this would require two database operations:

```sql
SELECT * FROM hello_message WHERE id = 1;
DELETE FROM hello_message WHERE id = 1;
```

Using `delete()` and checking its result requires only one database operation.

It also avoids the gap between checking whether a record exists and deleting it.

### Implement the controller endpoint

File: `backend/src/hello/hello.controller.ts`

```typescript
@Delete('messages/:id')
@HttpCode(HttpStatus.NO_CONTENT)
@ApiOperation({ summary: 'Delete greeting by ID' })
async deleteById(
  @Param('id', ParseIntPipe) id: number,
): Promise<void> {
  return this.helloService.deleteById(id);
}
```

Import `Delete`, `HttpCode` and `HttpStatus` from `@nestjs/common`.

- `@Delete()` maps the HTTP DELETE request.
- `ParseIntPipe` validates and converts the URL parameter.
- `HttpStatus.NO_CONTENT` represents HTTP 204.
- `Promise<void>` indicates that the operation does not return data.

By default, NestJS returns HTTP 200 for DELETE requests. We explicitly return HTTP 204 because no response body is needed.

### Delete an existing record

```bash
curl -i -X DELETE http://localhost:3000/hello/messages/1
```

Observed response:

```text
HTTP/1.1 204 No Content
```

The record was successfully deleted without returning a response body.

Use an existing record's ID when reproducing this example.

### Verify the deleted record

```bash
curl -i http://localhost:3000/hello/messages/1
```

Observed response: `404 Not Found`.

```json
{
  "message": "Greeting with ID 1 not found",
  "error": "Not Found",
  "statusCode": 404
}
```

### Verify error handling

The following requests were tested:

| Request                                      | Observed status |
| -------------------------------------------- | --------------- |
| DELETE /hello/messages/33                    | 404 Not Found   |
| DELETE /hello/messages/1 (existing record)   | 204 No Content  |
| GET /hello/messages/1 (after deletion)       | 404 Not Found   |
| DELETE /hello/messages/1 (repeated deletion) | 404 Not Found   |
| DELETE /hello/messages/abc                   | 400 Bad Request |

Repeated deletion leaves the database in the same state, even though the response status changes from 204 to 404.

### Verify directly in PostgreSQL

```bash
docker compose exec db psql -U transcendence -d transcendence_demo -c 'SELECT * FROM hello_message;'
```

Observed result:

```text
 id | message | language
----+---------+----------
  2 | Hallo   | German
(1 row)
```

Record 1 was permanently deleted from the table. Record 2 remains unchanged and will be used in the schema evolution demonstration.

### Verification commands

From the `backend` directory:

```bash
npm run fix
npm run lint
npm test
DB_NAME=transcendence_demo npm run test:e2e
```

Results:

- Oxlint: zero warnings and errors.
- ESLint: passed.
- Prettier: passed.
- Unit tests: 5/5 passed.
- Existing E2E tests: 6/6 passed.
- Manual DELETE verification: passed.
- PostgreSQL inspection: passed.

### Key lessons

- Repository deletion does not require retrieving the entity first.
- `DeleteResult.affected` helps identify nonexistent records.
- HTTP 204 indicates successful completion without a response body.
- Invalid input and nonexistent resources require different HTTP status codes.
- Deleting records does not require a migration.

### CRUD implementation summary

All CRUD operations have now been implemented and manually verified.

| Operation | HTTP method | Endpoint            | Success status |
| --------- | ----------- | ------------------- | -------------- |
| Create    | POST        | /hello/messages     | 201            |
| Read all  | GET         | /hello/messages     | 200            |
| Read one  | GET         | /hello/messages/:id | 200            |
| Update    | PATCH       | /hello/messages/:id | 200            |
| Delete    | DELETE      | /hello/messages/:id | 204            |

The original GET /hello endpoint remains unchanged to preserve compatibility with the existing frontend.

All database operations use the isolated `transcendence_demo` database.

## 8. Centralizing Request Validation

### Why global validation?

Initially, POST and PATCH configured their own `ValidationPipe` inside the controller.

As the application grows, repeating this configuration across endpoints becomes unnecessary and makes validation harder to maintain consistently.

NestJS allows us to register a global validation pipe instead.

### Configure the application

File: `backend/src/main.ts`

Import `ValidationPipe` from `@nestjs/common`.

Inside `bootstrap()`, after creating the NestJS application:

```typescript
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
);
```

Configuration options:

| Option               | Purpose                                                                               |
| -------------------- | ------------------------------------------------------------------------------------- |
| whitelist            | Removes properties without validation decorators when they are not otherwise rejected |
| forbidNonWhitelisted | Rejects unexpected properties instead of silently removing them                       |
| transform            | Transforms incoming plain objects into DTO instances where applicable                 |

### Simplify the controller

File: `backend/src/hello/hello.controller.ts`

Remove the endpoint-level `ValidationPipe` configuration and its import.

POST becomes:

```typescript
@Post('messages')
async create(@Body() dto: CreateHelloDto): Promise<HelloEntity> {
  return this.helloService.create(dto);
}
```

PATCH becomes:

```typescript
@Patch('messages/:id')
@ApiOperation({ summary: 'Updating greeting by ID' })
async updateById(
  @Param('id', ParseIntPipe) id: number,
  @Body() dto: UpdateHelloDto,
): Promise<HelloEntity> {
  return this.helloService.updateById(id, dto);
}
```

The DTO validation decorators, URL parameter validation and service-level error handling remain unchanged.

### Configure the E2E application

File: `backend/test/app.e2e-spec.ts`

E2E tests create their own NestJS application without executing `main.ts`.

Therefore, register the same global validation configuration immediately after `createNestApplication()` and before `app.init()`.

```typescript
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
);
```

This ensures that the test application uses the same validation settings as the normal application.

A shared application configuration function could eliminate this remaining duplication in the future.

### Validation responsibilities

| Layer          | Responsibility                                             |
| -------------- | ---------------------------------------------------------- |
| DTO            | Defines acceptable input properties and values             |
| ValidationPipe | Executes request validation                                |
| ParseIntPipe   | Validates and converts numeric URL parameters              |
| Service        | Enforces application rules and handles nonexistent records |
| Database       | Enforces database constraints                              |

These layers complement each other rather than replace each other.

### Verify behavior after refactoring

The following requests were tested:

| Method | Request body                           | Observed status |
| ------ | -------------------------------------- | --------------- |
| POST   | `{"message":123,"language":"English"}` | 400             |
| PATCH  | `{"language":null}`                    | 400             |
| PATCH  | `{"id":99}`                            | 400             |
| PATCH  | `{"message":"Hallo!"}`                 | 200             |

The successful PATCH returned:

```json
{
  "id": 2,
  "message": "Hallo!",
  "language": "German"
}
```

Validation behavior remained consistent after moving the configuration out of the controller.

### Error response format

This demonstration uses NestJS's default exception response format.

The real Task Marketplace application defines its own error response conventions. Implementing that custom format is outside the scope of this demonstration.

### Verification results

- TypeScript compilation: zero errors.
- Oxlint: zero warnings and errors.
- ESLint: passed.
- Prettier: passed.
- Unit tests: 5/5 passed.
- Existing E2E tests: 6/6 passed.
- Manual validation tests: 4/4 passed.

### Key lessons

- Global validation reduces duplicated controller configuration.
- DTOs define validation rules, while pipes execute them.
- Service-level business rules remain necessary.
- Test applications must reproduce the relevant runtime configuration.
- Refactoring should preserve existing functionality.
- Validation configuration changes do not require database migrations.

## 9. Swagger Documentation for CRUD Endpoints

### Objective

Document the database-backed CRUD endpoints using Swagger and generate an updated OpenAPI contract that frontend developers can use.

### 9.1 Request DTO documentation

Added Swagger decorators to the existing request DTOs:

- `CreateHelloDto`: uses `@ApiProperty()` because both properties are required.
- `UpdateHelloDto`: uses `@ApiPropertyOptional()` because individual properties are optional during partial updates.

Swagger decorators describe the API contract, while `class-validator` decorators enforce validation at runtime.

### 9.2 Response DTO and inheritance

Created `src/hello/dto/hello-message-response.dto.ts`:

```typescript
import { ApiProperty } from "@nestjs/swagger";
import { HelloResponseDto } from "./hello-response.dto";

export class HelloMessageResponseDto extends HelloResponseDto {
  @ApiProperty({ example: 2 })
  id!: number;
}
```

The new DTO inherits the `message` and `language` properties and their Swagger metadata from `HelloResponseDto`, while adding the database-generated ID.

This preserves the original `/hello` endpoint contract and avoids duplicating properties.

The response DTO documents the returned structure. It does not automatically transform or filter the returned entity.

### 9.3 Endpoint documentation

Added Swagger operation and response decorators to `hello.controller.ts`.

| Method | Endpoint              | Success | Client errors |
| ------ | --------------------- | ------- | ------------- |
| GET    | `/hello/messages`     | 200     | —             |
| POST   | `/hello/messages`     | 201     | 400           |
| GET    | `/hello/messages/:id` | 200     | 400, 404      |
| PATCH  | `/hello/messages/:id` | 200     | 400, 404      |
| DELETE | `/hello/messages/:id` | 204     | 400, 404      |

Swagger decorators used:

| Decorator                  | Purpose                 |
| -------------------------- | ----------------------- |
| `@ApiOperation()`          | Describes the operation |
| `@ApiOkResponse()`         | Documents HTTP 200      |
| `@ApiCreatedResponse()`    | Documents HTTP 201      |
| `@ApiNoContentResponse()`  | Documents HTTP 204      |
| `@ApiBadRequestResponse()` | Documents HTTP 400      |
| `@ApiNotFoundResponse()`   | Documents HTTP 404      |

The GET all endpoint uses `isArray: true` to document an array of greetings.

The DELETE endpoint has no response body schema because it returns HTTP 204.

### 9.4 Generate the OpenAPI contract

From the `backend` directory:

```bash
DB_NAME=transcendence_demo npm run openapi:generate
```

Inspect the generated changes:

```bash
git --no-pager diff -- openapi.json
```

The generated contract contains the CRUD operations, request schemas, response schemas and documented status codes.

Do not manually edit `openapi.json`. Regenerate it whenever the API contract changes.

### 9.5 Verification

Start the backend:

```bash
DB_NAME=transcendence_demo npm run start:dev
```

Open Swagger UI:

http://localhost:3000/api/docs

Expand the endpoints and inspect their request and response documentation.

Verification results:

- Swagger UI documentation verified.
- Generated OpenAPI contract reviewed.
- Build successful.
- Oxlint: zero warnings and errors.
- ESLint and Prettier checks passed.
- Unit tests: 5/5 passed.
- Existing E2E tests: 6/6 passed.

Dedicated CRUD automated tests will be implemented in a later milestone.

### 9.6 Lessons learned

- Swagger documentation and runtime behavior are separate responsibilities.
- DTO inheritance can reduce duplication while preserving different API contracts.
- Required and optional properties must be documented correctly.
- Documented HTTP status codes must match actual endpoint behavior.
- Swagger UI can be used to execute real API requests.
- Swagger UI updates when the application reloads, but the committed OpenAPI contract must be regenerated explicitly.

For this demonstration, error responses are documented by status code and description. The schemas do not express every runtime validation constraint, and IDs are documented as numbers rather than explicitly as integers.

No database schema changes or migrations were required for this milestone.

## 10. Schema Evolution and Migration Rollback

As applications evolve, existing database tables may require new columns or other structural changes. TypeORM migrations allow us to apply these changes in a controlled and reproducible way.

### 10.1 Modify the entity

We added a new property to `HelloEntity`:

```typescript
@Column({ default: false })
isFormal: boolean;
```

The property represents whether a greeting is formal. Existing records receive `false` when the migration is applied.

### 10.2 Generate the second migration

From `backend/`:

```bash
DB_NAME=transcendence_demo npm run migration:generate -- src/database/migrations/AddIsFormalToHelloMessages
```

TypeORM compares the entity definition with the current database schema and generates the necessary SQL.

The generated migration contains:

**up():**

```sql
ALTER TABLE "hello_message"
ADD "isFormal" boolean NOT NULL DEFAULT false;
```

**down():**

```sql
ALTER TABLE "hello_message"
DROP COLUMN "isFormal";
```

Always inspect generated migrations before executing them.

This migration is already included in the demonstration branch. Teammates using the completed branch do not need to generate it again.

### 10.3 Apply the migration

From `backend/`:

```bash
DB_NAME=transcendence_demo npm run migration:run
```

Inspect the records from the repository root:

```bash
docker compose exec db psql -U transcendence -d transcendence_demo -c "SELECT * FROM hello_message;"
```

The existing records were preserved:

| id  | message | language | isFormal |
| --- | ------- | -------- | -------- |
| 3   | Hello   | English  | false    |
| 4   | Hallo   | German   | false    |

### 10.4 Revert the migration

From `backend/`:

```bash
DB_NAME=transcendence_demo npm run migration:revert
```

TypeORM executes the latest applied migration's `down()` method and removes its entry from the migration history.

The original records remain, but the `isFormal` column is removed.

**Important:** Reverting a migration does not revert the entity definition or delete the migration source file. The application and database schema may temporarily become incompatible.

Dropping a column also permanently removes the values stored in that column.

### 10.5 Reapply the migration

```bash
DB_NAME=transcendence_demo npm run migration:run
```

The column is restored, and the original records receive the default value again.

### 10.6 Update the API contract

The new property also requires changes to:

- `CreateHelloDto`: optional boolean with a documented default of `false`.
- `UpdateHelloDto`: optional boolean without a default.
- `HelloMessageResponseDto`: required boolean.
- `HelloService.updateById()`: explicitly handles updates to the new property.

The other repository operations require no changes.

When updating boolean properties, check against `undefined` rather than truthiness:

```typescript
if (dto.isFormal !== undefined) {
  greeting.isFormal = dto.isFormal;
}
```

This allows both `true` and `false` to be assigned while preserving the existing value when the property is omitted.

The original static `/hello` endpoint remains unchanged.

### 10.7 Regenerate the OpenAPI contract

```bash
DB_NAME=transcendence_demo npm run openapi:generate
```

The generated contract now includes the new boolean property in all three affected DTO schemas.

### 10.8 Verification

The following functionality was verified manually:

| Operation                | Expected result            |
| ------------------------ | -------------------------- |
| GET existing records     | Original records preserved |
| POST without isFormal    | Default false              |
| POST with isFormal: true | Stored as true             |
| PATCH with true          | Updated successfully       |
| PATCH with false         | Updated successfully       |
| PATCH without isFormal   | Existing value preserved   |
| PATCH with a string      | 400 Bad Request            |
| PATCH with null          | 400 Bad Request            |
| Migration rollback       | Original schema restored   |
| Migration reapplication  | New column restored        |

Temporary API test records were deleted after verification.

The existing build, formatting, linting, unit tests and E2E tests were also checked.

### Key lessons

- Entity definitions describe the desired database schema.
- Migrations apply structural database changes.
- Migration history tracks which migrations have been executed.
- DTOs define and validate the API contract.
- Schema changes do not necessarily require rewriting every CRUD operation.
- Migration rollback does not guarantee recovery of deleted data.
- Database schema and API contract changes must remain consistent.

## 11. Final Verification and Scope

The demonstration has been verified through:

- Manual testing of all CRUD endpoints.
- Request validation and error handling.
- Direct PostgreSQL inspection.
- Migration execution, rollback and reapplication.
- Swagger UI and OpenAPI contract inspection.
- Existing unit and E2E tests.
- TypeScript compilation, linting and formatting checks.

Dedicated automated CRUD tests are outside the final scope
of this educational demonstration.

The existing automated tests provide regression coverage
but do not cover the new CRUD operations.

Production features in the actual Task Marketplace must
include dedicated automated tests according to the project's
contribution guidelines.

This demonstration is an educational reference and must
not be merged into develop.
