# LegacyNotes API Reference

## Authentication

All endpoints require a valid JWT Bearer token in the `Authorization` header:

```
Authorization: Bearer <token>
```

Returns `401 Unauthorized` if token is missing, expired, or invalid.

---

## Endpoints

### GET /notes

List all notes.

**Query Parameters**:
| Param | Type | Required | Default | Constraints |
|-------|------|----------|---------|-------------|
| limit | number | No | 20 | 1–100 |
| nextToken | string | No | — | Pagination cursor |

**Success Response** (`200`):
```json
[
  {
    "id": "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
    "title": "My Note",
    "content": "Note content here",
    "createdAt": "2026-06-25T10:00:00.000Z"
  }
]
```

**Error Responses**:
- `400`: `{"error": "Expected number, received nan"}`
- `401`: `{"error": "Unauthorized"}`

---

### POST /notes

Create a new note.

**Request Body** (JSON):
| Field | Type | Required | Constraints |
|-------|------|----------|-------------|
| title | string | Yes | 1–200 chars, trimmed |
| content | string | Yes | 1–10000 chars, trimmed |

**Success Response** (`201`):
```json
{
  "id": "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
  "title": "My Note",
  "content": "Note content here",
  "createdAt": "2026-06-25T10:00:00.000Z"
}
```

**Error Responses**:
- `400`: `{"error": "String must contain at least 1 character(s)"}`
- `400`: `{"error": "Malformed JSON in request body"}`
- `401`: `{"error": "Unauthorized"}`

---

### GET /notes/{id}

Retrieve a single note by ID.

**Path Parameters**:
| Param | Type | Constraints |
|-------|------|-------------|
| id | string | UUID v4 format |

**Success Response** (`200`):
```json
{
  "id": "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
  "title": "My Note",
  "content": "Note content here",
  "createdAt": "2026-06-25T10:00:00.000Z"
}
```

**Error Responses**:
- `400`: `{"error": "Invalid note ID format"}`
- `401`: `{"error": "Unauthorized"}`
- `404`: `{"error": "Note not found"}`

---

### DELETE /notes/{id}

Delete a note by ID.

**Path Parameters**:
| Param | Type | Constraints |
|-------|------|-------------|
| id | string | UUID v4 format |

**Success Response** (`200`):
```json
{"message": "Note deleted", "id": "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d"}
```

**Error Responses**:
- `400`: `{"error": "Invalid note ID format"}`
- `401`: `{"error": "Unauthorized"}`

---

## CORS

All responses include:
```
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET,POST,DELETE,OPTIONS
Access-Control-Allow-Headers: Content-Type,Authorization
```

`OPTIONS` requests return `200` without authentication for preflight support.

---

## Common Error Format

All errors return:
```json
{"error": "<message>"}
```

| Status | Meaning |
|--------|---------|
| 400 | Validation error (bad input) |
| 401 | Missing or invalid JWT token |
| 404 | Resource not found |
| 500 | Internal server error |
