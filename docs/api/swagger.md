# Swagger and OpenAPI

## Overview

Swagger provides interactive API documentation for the backend.
The generated OpenAPI specification is the shared API contract
between the backend and frontend.

## Accessing Swagger

With the backend running locally:

- Swagger UI: http://localhost:3000/api/docs
- OpenAPI JSON: http://localhost:3000/api/docs-json

## Documenting endpoints

Backend developers are responsible for documenting their own
endpoints and DTOs.

Use the decorators provided by @nestjs/swagger:

- @ApiOperation(): describes the endpoint.
- @ApiProperty(): describes DTO properties.
- @ApiOkResponse(): documents a successful 200 response.
- @ApiCreatedResponse(): documents a successful 201 response.
- @ApiBadRequestResponse(): documents a 400 response.
- @ApiUnauthorizedResponse(): documents a 401 response.
- @ApiNotFoundResponse(): documents a 404 response.

Document the applicable response types and status codes.

See HelloController and HelloResponseDto for examples.

Swagger decorators describe the API contract.
They do not replace runtime validation or authorization.

PostgreSQL must be running before generating the OpenAPI contract,
because the generation script initializes AppModule and its database
dependencies. See [Database Setup](../backend/database.md) for
instructions on starting PostgreSQL.

## Generating the OpenAPI specification

From the repository root:

```bash
cd backend
npm run openapi:generate
```

This command builds the backend and generates backend/openapi.json.

A running HTTP server is not required.

Regenerate the specification whenever endpoints, DTOs or
documented responses change.

Commit the updated openapi.json together with the corresponding
backend changes. Do not edit the generated file manually.

## Frontend integration

The generated backend/openapi.json provides a shared API
contract for frontend developers.

It describes the available endpoints, request parameters,
response structures and documented HTTP status codes.

## Implementation

- src/swagger.config.ts: shared Swagger configuration.
- src/main.ts: Swagger UI setup.
- src/generate-openapi.ts: OpenAPI file generation.
- openapi.json: generated API contract.

The generation script initializes AppModule. Database and other
external dependencies may require additional configuration
as the backend evolves.

## References

- [NestJS — Official Swagger and OpenAPI Documentation](https://docs.nestjs.com/openapi/introduction)