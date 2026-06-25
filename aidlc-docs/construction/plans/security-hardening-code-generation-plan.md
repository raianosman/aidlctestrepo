# Code Generation Plan: security-hardening

**Unit**: security-hardening
**Workspace Root**: /home/participant/environment/curriculum/labs/brownfield-starter
**Approach**: Brownfield — modify existing `src/handler.js` and add supporting modules

---

## Unit Context

**Stories implemented**:
- SEC-01: Add JWT authentication to all endpoints
- SEC-03: Remove PII from CloudWatch logs
- SEC-04: Add input validation (Zod schemas)
- SEC-05: Add global error handling (safe error responses)
- SEC-08: Add CORS headers to all responses

**Dependencies**: None (single unit)
**Backward Compatibility**: Same API paths/methods, same DynamoDB schema (notes remain global). Clients must add `Authorization: Bearer <token>` header.

---

## Plan Steps

### Step 1: Update package.json with required dependencies
- [x] Add `jsonwebtoken` for JWT verification
- [x] Add `zod` for input validation schemas
- [x] Add `uuid` (upgrade to v9) for secure ID generation
- [x] Remove deprecated `aws-sdk` v2, add `@aws-sdk/client-dynamodb` and `@aws-sdk/lib-dynamodb` (v3 modular)
- **File**: `src/package.json` (modify)

### Step 2: Create auth middleware module
- [x] Create `src/middleware/auth.js`
- [x] Implement JWT token extraction from `Authorization: Bearer <token>` header
- [x] Verify token signature using `JWT_SECRET` environment variable
- [x] Verify token expiry (exp claim)
- [x] Extract `userId` from `sub` claim
- [x] Return 401 `{ "error": "Unauthorized" }` for invalid/missing tokens

### Step 3: Create structured logger module (no PII)
- [x] Create `src/utils/logger.js`
- [x] Implement structured JSON logging (requestId, method, path, timestamp)
- [x] Explicitly exclude: IP addresses, request bodies, user data
- [x] Log only safe metadata: HTTP method, path, status code, duration

### Step 4: Create input validation schemas
- [x] Create `src/schemas/notes.js`
- [x] Define `createNoteSchema`: title (string, 1-200 chars), content (string, 1-10000 chars)
- [x] Define `noteIdSchema`: id (string, UUID format)
- [x] Return 400 with validation error messages on failure

### Step 5: Create error handling utilities
- [x] Create `src/utils/errors.js`
- [x] Implement `AppError` class with statusCode and safe message
- [x] Implement `handleError` function that returns safe JSON responses (no stack traces)
- [x] Map unknown errors to generic 500 `{ "error": "Internal server error" }`

### Step 6: Create CORS and response helpers
- [x] Create `src/utils/response.js`
- [x] Add CORS headers (`Access-Control-Allow-Origin`, `Access-Control-Allow-Methods`, `Access-Control-Allow-Headers`) to all responses
- [x] Create `success(statusCode, body)` and `error(statusCode, message)` response builders

### Step 7: Rewrite handler.js with all security fixes
- [x] Modify `src/handler.js` (in-place)
- [x] Replace aws-sdk v2 with v3 client imports
- [x] Use `process.env.TABLE_NAME` instead of hardcoded table name
- [x] Add auth middleware call at top of handler (verify identity)
- [x] Replace `console.log` PII logging with structured logger
- [x] Add Zod validation on POST body and path ID parameters
- [x] Wrap all operations in try-catch with AppError handling
- [x] Use CORS response helpers for all return statements
- [x] Use `crypto.randomUUID()` for note IDs (replaces predictable generation)
- [x] Keep existing DynamoDB schema — notes remain global, no userId scoping
- [x] Remove `requestedId` from 404 responses (information disclosure fix)

### Step 8: Update template.yaml with environment variables
- [x] Modify `template.yaml`
- [x] Add `TABLE_NAME: !Ref NotesTable` to Lambda environment variables
- [x] Add `JWT_SECRET` environment variable (placeholder)
- [x] Add `JWT_ISSUER` environment variable (placeholder)

### Step 9: Create code generation summary documentation
- [x] Create `aidlc-docs/construction/security-hardening/code/code-summary.md`
- [x] Document all modified and created files
- [x] Document the security controls implemented
- [x] Map fixes to design review findings

---

## Files Modified
| File | Action |
|------|--------|
| `src/package.json` | Modified — dependencies updated |
| `src/handler.js` | Modified — full security rewrite |
| `template.yaml` | Modified — env vars added |

## Files Created
| File | Purpose |
|------|---------|
| `src/middleware/auth.js` | JWT authentication middleware |
| `src/utils/logger.js` | Structured logger (PII-free) |
| `src/utils/errors.js` | AppError class + safe error handling |
| `src/utils/response.js` | CORS headers + response builders |
| `src/schemas/notes.js` | Zod validation schemas |

---

## Security Extension Compliance
| Rule | Status | Notes |
|------|--------|-------|
| Authentication required | ✅ Addressed | JWT auth on all endpoints (Step 2, 7) |
| No PII in logs | ✅ Addressed | Structured logger, no body/IP logging (Step 3, 7) |
| Input validation | ✅ Addressed | Zod schemas on all inputs (Step 4, 7) |
| Safe error responses | ✅ Addressed | AppError class, no stack traces (Step 5, 7) |
| CORS headers | ✅ Addressed | All responses include CORS (Step 6, 7) |
| Secure IDs | ✅ Addressed | crypto.randomUUID() (Step 7) |
