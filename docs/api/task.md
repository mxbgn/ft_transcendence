# Task Management API

API contract for creating, discovering, managing and completing
tasks in the Task Marketplace.

All endpoints follow the rules defined in [API Conventions](./conventions.md).

Authentication follows the contract defined in [Authentication](./auth.md).

## Task Object

```json
{
  "id": 1,
  "creator": {
    "id": 7,
    "displayName": "Ana"
  },
  "worker": null,
  "title": "Fix my website",
  "description": "Fix the navigation menu on mobile devices.",
  "category": "Programming",
  "bounty": 100,
  "isRemote": true,
  "locationText": null,
  "status": "OPEN",
  "proof": null,
  "createdAt": "2026-12-11T10:00:00.000Z",
  "updatedAt": "2026-12-11T10:00:00.000Z"
}
```

### Fields

| Field          | Type              | Description                                                     |
| -------------- | ----------------- | --------------------------------------------------------------- |
| `id`           | integer           | Unique task identifier                                          |
| `creator`      | object            | User Summary Object of the task creator                         |
| `worker`       | object or null    | User Summary Object of the assigned worker, null until accepted |
| `title`        | string            | Short task title                                                |
| `description`  | string            | Detailed description of the work                                |
| `category`     | string            | Task category                                                   |
| `bounty`       | integer           | Reward in virtual credits                                       |
| `isRemote`     | boolean           | Whether the task can be performed remotely                      |
| `locationText` | string or null    | Location of the task, if applicable                             |
| `status`       | string (enum)     | Current task status                                             |
| `proof`        | object or null    | Submitted proof, if visible to the current user                 |
| `createdAt`    | string (ISO 8601) | Task creation timestamp                                         |
| `updatedAt`    | string (ISO 8601) | Last modification timestamp                                     |

All response fields are always present.
Nullable fields return `null` when no value exists.

### User Summary Object

| Field         | Type    | Description            |
| ------------- | ------- | ---------------------- |
| `id`          | integer | Unique user identifier |
| `displayName` | string  | User's display name    |

Example:

```json
{
  "id": 12,
  "displayName": "John"
}
```

The `creator` and `worker` fields use this object structure.
The `creator` is always present.
The `worker` is `null` until a user accepts the task.

### Proof Object

| Field         | Type              | Description                     |
| ------------- | ----------------- | ------------------------------- |
| `note`        | string            | Description of completed work   |
| `linkUrl`     | string or null    | Optional link to completed work |
| `submittedAt` | string (ISO 8601) | Proof submission timestamp      |

Example after submission:

```json
{
  "note": "The mobile navigation menu has been fixed.",
  "linkUrl": "https://example.com/completed-work",
  "submittedAt": "2026-12-11T14:00:00.000Z"
}
```

Proof is only visible to the task creator and assigned worker.
For other users, or before submission, `proof` is returned as `null`.
This rule applies to every Task Object response.

## Task Categories

Categories will be selected from a predefined list shared
by the frontend and backend.

The same list will be used for task creation, task updates
and category filtering.

Category values must not exceed 50 characters.

The final list of allowed categories is pending team discussion
and must be agreed upon before implementing category validation.

## Task Statuses

| Status      | Description                              |
| ----------- | ---------------------------------------- |
| `OPEN`      | Published and available for acceptance   |
| `ASSIGNED`  | Accepted by a worker                     |
| `SUBMITTED` | Worker has submitted proof of completion |
| `COMPLETED` | Creator has approved the submitted work  |
| `DISPUTED`  | Creator has disputed the submitted work  |
| `CANCELLED` | Creator has cancelled the task           |

### Allowed Transitions

| From        | To          | Actor           | Action       |
| ----------- | ----------- | --------------- | ------------ |
| `OPEN`      | `ASSIGNED`  | Worker          | Accept       |
| `OPEN`      | `CANCELLED` | Creator         | Cancel       |
| `ASSIGNED`  | `SUBMITTED` | Assigned worker | Submit proof |
| `SUBMITTED` | `COMPLETED` | Creator         | Approve      |
| `SUBMITTED` | `DISPUTED`  | Creator         | Dispute      |

- Newly created tasks start with `OPEN` status.
- A creator cannot accept their own task.
- Only one worker can be assigned to a task.
- Tasks can only be edited or cancelled while `OPEN`.
- Invalid status transitions return `409 Conflict`.
- Status changes must use the corresponding action endpoint.
- `COMPLETED`, `CANCELLED` and `DISPUTED` have no further transitions in the MVP.

## Endpoints

| Method | Endpoint                 | Access                        | Description                                        |
| ------ | ------------------------ | ----------------------------- | -------------------------------------------------- |
| GET    | `/api/tasks`             | Public                        | Browse available tasks                             |
| GET    | `/api/tasks/:id`         | Public                        | Get task details                                   |
| POST   | `/api/tasks`             | Authenticated                 | Create a task                                      |
| PATCH  | `/api/tasks/:id`         | Creator                       | Edit an open task                                  |
| POST   | `/api/tasks/:id/cancel`  | Creator                       | Cancel an open task                                |
| POST   | `/api/tasks/:id/accept`  | Authenticated, except creator | Accept an open task                                |
| POST   | `/api/tasks/:id/submit`  | Assigned worker               | Submit proof of completion                         |
| POST   | `/api/tasks/:id/approve` | Creator                       | Approve submitted work                             |
| POST   | `/api/tasks/:id/dispute` | Creator                       | Dispute submitted work                             |
| GET    | `/api/me/tasks`          | Authenticated                 | List tasks created or accepted by the current user |

## Create Task

`POST /api/tasks`

Authentication required.

Creates a new task owned by the authenticated user.
The task starts with `OPEN` status and its bounty is reserved
from the creator's available balance.

### Request Body

```json
{
  "title": "Fix my website",
  "description": "Fix the navigation menu on mobile devices.",
  "category": "Programming",
  "bounty": 100,
  "isRemote": true,
  "locationText": null
}
```

### Validation

| Field          | Required    | Rules                                                        |
| -------------- | ----------- | ------------------------------------------------------------ |
| `title`        | Yes         | String, 3–100 characters                                     |
| `description`  | Yes         | Non-empty string, maximum 2,000 characters                   |
| `category`     | Yes         | Non-empty string, maximum 50 characters                      |
| `bounty`       | Yes         | Positive integer                                             |
| `isRemote`     | Yes         | Boolean                                                      |
| `locationText` | Conditional | Required for on-site tasks, null or omitted for remote tasks |

The backend generates `id`, `status`, `createdAt` and `updatedAt`.
The `creator` is determined from the authenticated user.
The initial `worker` and `proof` are `null`.

Task creation and bounty reservation must succeed atomically.
If either operation fails, neither change is persisted.

### Success Response

`201 Created`

Returns the complete Task Object.

### Errors

| Status | Reason                                 |
| ------ | -------------------------------------- |
| 400    | Invalid request body or unknown fields |
| 401    | Not authenticated                      |
| 409    | Insufficient available credits         |

## List Tasks

`GET /api/tasks`

Returns a paginated list of available (`OPEN`) tasks.

### Query Parameters

| Parameter  | Type    | Required | Default |
| ---------- | ------- | -------- | ------- |
| `page`     | integer | No       | 1       |
| `limit`    | integer | No       | 20      |
| `category` | string  | No       | None    |
| `isRemote` | boolean | No       | None    |

- `page` must be a positive integer.
- `limit` must be between 1 and 100.
- Filters can be combined.
- Tasks are sorted by creation date, newest first.
- If no tasks match the filters, return an empty list.

### Example Request

`GET /api/tasks?page=1&limit=20&category=Programming&isRemote=true`

### Success Response

`200 OK`

```json
{
  "items": [],
  "total": 0,
  "page": 1,
  "limit": 20
}
```

Each item follows the Task Object structure defined above.
`total` represents the number of tasks matching the filters,
before pagination.

### Errors

| Status | Reason                   |
| ------ | ------------------------ |
| 400    | Invalid query parameters |

## Get Task

`GET /api/tasks/:id`

Returns the details of a single task. Authentication is optional;
proof visibility follows the Proof Object rules.

### Path Parameters

| Parameter | Type    | Description            |
| --------- | ------- | ---------------------- |
| `id`      | integer | Unique task identifier |

The ID must be a positive integer.

### Example Request

`GET /api/tasks/1`

### Success Response

`200 OK`

Returns the complete Task Object.

### Errors

| Status | Reason          |
| ------ | --------------- |
| 400    | Invalid task ID |
| 404    | Task not found  |

## Update Task

`PATCH /api/tasks/:id`

Authentication required.

Only the creator can update a task, and only while its status
is `OPEN`.

### Request Body

```json
{
  "title": "Fix my website navigation",
  "description": "Fix the mobile navigation and dropdown menu."
}
```

### Editable Fields

| Field          | Rules                                      |
| -------------- | ------------------------------------------ |
| `title`        | String, 3–100 characters                   |
| `description`  | Non-empty string, maximum 2,000 characters |
| `category`     | Non-empty string, maximum 50 characters    |
| `isRemote`     | Boolean                                    |
| `locationText` | String or null                             |

- All request fields are optional.
- At least one editable field must be provided.
- Omitted fields remain unchanged.
- Only nullable fields accept `null`.
- On-site tasks must have a valid location after the update.
- The bounty cannot be modified after task creation.
- The backend automatically updates `updatedAt`.

### Success Response

`200 OK`

Returns the complete updated Task Object.

### Errors

| Status | Reason                                          |
| ------ | ----------------------------------------------- |
| 400    | Invalid ID, request body or non-editable fields |
| 401    | Not authenticated                               |
| 403    | Current user is not the task creator            |
| 404    | Task not found                                  |
| 409    | Task is no longer OPEN                          |

## Cancel Task

`POST /api/tasks/:id/cancel`

Authentication required.

Only the creator can cancel a task, and only while its status
is `OPEN`.

### Request Body

No request body required.

### Behaviour

- Changes the task status from `OPEN` to `CANCELLED`.
- Returns the reserved bounty to the creator's available balance.
- Updates `updatedAt`.
- Preserves the task record in the database.
- Cancellation and bounty refund must succeed atomically.

### Success Response

`200 OK`

Returns the complete updated Task Object with status `CANCELLED`.

### Errors

| Status | Reason                               |
| ------ | ------------------------------------ |
| 400    | Invalid task ID                      |
| 401    | Not authenticated                    |
| 403    | Current user is not the task creator |
| 404    | Task not found                       |
| 409    | Task is no longer OPEN               |

## Accept Task

`POST /api/tasks/:id/accept`

Authentication required.

Allows an authenticated user to accept an available task.
The creator cannot accept their own task.

### Request Body

No request body required.

The worker is identified from the authenticated user.

### Behaviour

- The task must have status `OPEN`.
- Assigns the authenticated user as the worker.
- Changes the task status to `ASSIGNED`.
- Updates `updatedAt`.
- Only one worker can be assigned to a task.
- The bounty remains reserved.
- Assignment and status update must succeed atomically.
- If multiple users attempt to accept the same task
  simultaneously, only one can succeed.

### Success Response

`200 OK`

Returns the complete updated Task Object with status `ASSIGNED`
and the assigned user's User Summary Object in `worker`.

### Errors

| Status | Reason                               |
| ------ | ------------------------------------ |
| 400    | Invalid task ID                      |
| 401    | Not authenticated                    |
| 403    | Creator cannot accept their own task |
| 404    | Task not found                       |
| 409    | Task is no longer OPEN               |

## Submit Task

`POST /api/tasks/:id/submit`

Authentication required.

Only the assigned worker can submit proof of completion,
and only while the task status is `ASSIGNED`.

### Request Body

```json
{
  "note": "The mobile navigation menu has been fixed.",
  "linkUrl": "https://example.com/completed-work"
}
```

### Validation

| Field     | Required | Rules                            |
| --------- | -------- | -------------------------------- |
| `note`    | Yes      | Non-empty string                 |
| `linkUrl` | No       | Valid HTTP or HTTPS URL, or null |

### Behaviour

- Stores the submitted proof.
- Changes the task status to `SUBMITTED`.
- Updates `updatedAt`.
- The bounty remains reserved.
- Proof submission and status update must succeed atomically.

### Success Response

`200 OK`

Returns the complete updated Task Object with status `SUBMITTED`
and the submitted Proof Object.

### Errors

| Status | Reason                                  |
| ------ | --------------------------------------- |
| 400    | Invalid task ID or request body         |
| 401    | Not authenticated                       |
| 403    | Current user is not the assigned worker |
| 404    | Task not found                          |
| 409    | Task is not ASSIGNED                    |

## Approve Task

`POST /api/tasks/:id/approve`

Authentication required.

Only the creator can approve submitted work, and only while
the task status is `SUBMITTED`.

### Request Body

No request body required.

### Behaviour

- Changes the task status to `COMPLETED`.
- Releases the reserved bounty to the worker's available balance.
- Updates `updatedAt`.
- Approval and bounty transfer must succeed atomically.
- The bounty can only be transferred once.

### Success Response

`200 OK`

Returns the complete updated Task Object with status `COMPLETED`.

### Errors

| Status | Reason                               |
| ------ | ------------------------------------ |
| 400    | Invalid task ID                      |
| 401    | Not authenticated                    |
| 403    | Current user is not the task creator |
| 404    | Task not found                       |
| 409    | Task is not SUBMITTED                |

## Dispute Task

`POST /api/tasks/:id/dispute`

Authentication required.

Only the creator can dispute submitted work, and only while
the task status is `SUBMITTED`.

### Request Body

No request body required.

### Behaviour

- Changes the task status to `DISPUTED`.
- The bounty remains reserved.
- No credits are transferred or refunded.
- Updates `updatedAt`.
- Dispute resolution is outside the scope of the MVP.

### Success Response

`200 OK`

Returns the complete updated Task Object with status `DISPUTED`.

### Errors

| Status | Reason                               |
| ------ | ------------------------------------ |
| 400    | Invalid task ID                      |
| 401    | Not authenticated                    |
| 403    | Current user is not the task creator |
| 404    | Task not found                       |
| 409    | Task is not SUBMITTED                |

## My Tasks

`GET /api/me/tasks`

Authentication required.

Returns a paginated list of tasks created or accepted
by the authenticated user.

### Query Parameters

| Parameter | Type                  | Required | Default |
| --------- | --------------------- | -------- | ------- |
| `role`    | `creator` or `worker` | Yes      | None    |
| `page`    | integer               | No       | 1       |
| `limit`   | integer               | No       | 20      |

- `creator` returns tasks created by the current user.
- `worker` returns tasks assigned to the current user.
- Tasks of all statuses are included where applicable.
- Tasks are sorted by creation date, newest first.
- Pagination follows the standard API conventions.

### Example Requests

`GET /api/me/tasks?role=creator&page=1&limit=20`

`GET /api/me/tasks?role=worker&page=1&limit=20`

### Success Response

`200 OK`

Returns the standard paginated response.
Each item follows the Task Object structure.

### Errors

| Status | Reason                                   |
| ------ | ---------------------------------------- |
| 400    | Missing role or invalid query parameters |
| 401    | Not authenticated                        |
