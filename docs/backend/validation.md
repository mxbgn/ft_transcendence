# Global Request Validation

Global request validation follows the rules defined in
[API Conventions](../api/conventions.md).

## Configuration

`backend/src/validation.config.ts` provides `setupValidation()`,
which is called during application startup in `main.ts`.

The global ValidationPipe enables:

- `whitelist`: allows only decorated DTO properties.
- `forbidNonWhitelisted`: rejects unknown fields with HTTP 400.
- `transform`: transforms incoming requests into DTO instances.
- `exceptionFactory`: formats validation errors according to
  the API conventions.

The current error formatter handles flat DTO fields.
Nested DTO validation errors are not yet supported by the formatter.

## Testing

`backend/test/validation.e2e-spec.ts` uses the same validation
configuration to verify request transformation, standardized
validation errors and unknown-field rejection.

These tests do not require a database connection.