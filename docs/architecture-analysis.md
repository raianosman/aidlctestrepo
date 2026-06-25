# LegacyNotes Architecture Analysis

> Generated: 2026-06-25 | Source: `curriculum/labs/brownfield-starter/`

---

## System Components & Responsibilities

| Component | Service | Responsibility |
|-----------|---------|---------------|
| API Gateway | AWS API Gateway (REST) | HTTP routing, 4 endpoints, no auth/validation configured |
| Compute | AWS Lambda (Node.js 18) | Single handler function — routes requests, executes CRUD logic, returns responses |
| Database | AWS DynamoDB | Stores notes (id, title, content, searchKey, createdAt). PAY_PER_REQUEST billing, single-table design with partition key `id` |
| IaC | AWS SAM (template.yaml) | Defines all resources, policies, and event mappings |

### API Surface

| Method | Path | Handler Function | Purpose |
|--------|------|-----------------|---------|
| GET | /notes | listNotes() | Scan all notes (no pagination) |
| POST | /notes | createNote() | Create a note (no validation) |
| GET | /notes/{id} | getNote() | Fetch single note by ID |
| DELETE | /notes/{id} | deleteNote() | Hard delete by ID (no authz) |

---

## Identified Security Issues & Risks

### Critical (Immediate Action Required)

| ID | Issue | Impact | Location |
|----|-------|--------|----------|
| SEC-01 | No authentication | Any internet user can access all endpoints | All routes |
| SEC-02 | No authorization | Any caller can delete any note | deleteNote() |
| SEC-03 | PII logged to CloudWatch | User IP, request bodies stored in plaintext logs | handler.js:21-23 |

### High

| ID | Issue | Impact | Location |
|----|-------|--------|----------|
| SEC-04 | No input validation | Arbitrary/malicious payloads stored | createNote() |
| SEC-05 | No error handling | Stack traces and internal state leak to clients | All functions |
| SEC-06 | Predictable resource IDs | Notes enumerable via timestamp brute-force | generateId() |
| SEC-07 | Information disclosure in 404 | Confirms whether an ID exists | getNote() response |
| SEC-08 | Missing CORS headers | Browser-based XSS exploitation vector | All responses |
| SEC-09 | Deprecated aws-sdk v2 | Known vulnerabilities, no longer patched | package.json |

### Medium

| ID | Issue | Impact | Location |
|----|-------|--------|----------|
| SEC-10 | Hardcoded table name | Cannot deploy multi-stage, config drift | handler.js:5 |
| SEC-11 | No HTTPS enforcement | Man-in-the-middle possible | template.yaml |
| SEC-12 | Unused dependency (uuid@3) | Increased attack surface | package.json |
| SEC-13 | No rate limiting | DoS via unbounded requests | API Gateway config |

---

## Data Flow

### Current (Insecure)

```
Client (anonymous)
  │
  ▼
API Gateway ──── no auth, no validation, no CORS ────▶ Lambda
  │                                                       │
  │                                                       ├─ console.log(IP, body) ◀── PII LEAK
  │                                                       │
  │                                                       ▼
  │                                                   DynamoDB
  │                                                   (unvalidated data stored)
  ▼
Response (no CORS headers, raw errors on failure)
```

### Proposed (Secured)

```
Client
  │
  ├─ Authorization: Bearer <JWT>
  ▼
API Gateway
  ├─ CORS preflight handled
  ├─ Request throttling (rate limit)
  ▼
JWT Authorizer ──── verify signature + expiry ────┐
  │                                                │ 401 if invalid
  ▼                                                │
Lambda                                             │
  ├─ Zod schema validation (400 if invalid)        │
  ├─ Structured logger (no PII)                    │
  ├─ AppError class (safe error responses)         │
  ▼                                                │
DynamoDB                                           │
  ├─ UUID v4 keys (non-predictable)                │
  ├─ userId partition (ownership)                  │
  ▼                                                │
Response                                           │
  ├─ CORS headers                                  │
  ├─ Consistent JSON envelope                      │
  └─ No internal details on error                  │
```

---

## Authentication Gaps & Proposed Solution

### Current State

- **Zero authentication** — all endpoints publicly accessible
- **Zero authorization** — no concept of note ownership
- **No user identity** — notes are global, anyone can read/delete any note

### Proposed Solution: JWT Bearer Token Authentication

| Aspect | Design |
|--------|--------|
| Mechanism | JWT Bearer token in `Authorization` header |
| Validation | Verify signature, issuer, audience, and expiry |
| Identity | Extract `sub` claim as `userId` for ownership |
| Issuer | Configurable via `JWT_SECRET` / `JWT_ISSUER` env vars — supports any OIDC provider |
| Middleware | Auth middleware runs before handler logic; rejects with 401 |
| Authorization | Notes scoped to `userId`; users can only access their own notes |

### Auth Flow

```
1. Client authenticates with identity provider → receives JWT
2. Client sends request with header: Authorization: Bearer <token>
3. Lambda middleware:
   a. Extracts token from header
   b. Verifies signature against secret/JWKS
   c. Checks expiry (exp claim)
   d. Extracts userId from sub claim
   e. Attaches userId to request context
4. Handler uses userId to scope DynamoDB queries
5. Unauthorized requests receive: { "error": "Unauthorized" } with 401 status
```

---

## Prioritized Remediation Plan

### Priority 1 — Block Exploits (Week 1)

| Task | Fixes | Effort |
|------|-------|--------|
| Implement JWT auth middleware | SEC-01, SEC-02 | M |
| Remove PII from all log statements | SEC-03 | XS |
| Add global try-catch with safe error responses | SEC-05 | S |
| Add CORS headers to all responses | SEC-08 | XS |
| Replace predictable IDs with UUIDv4 | SEC-06 | XS |
| Remove `requestedId` from 404 responses | SEC-07 | XS |

### Priority 2 — Harden Inputs (Week 2)

| Task | Fixes | Effort |
|------|-------|--------|
| Add Zod validation schemas for POST body | SEC-04 | S |
| Validate ID format on GET/DELETE | SEC-04 | XS |
| Migrate to AWS SDK v3 (modular imports) | SEC-09 | M |
| Use env var for table name via CloudFormation !Ref | SEC-10 | XS |
| Remove unused uuid@3 dependency | SEC-12 | XS |

### Priority 3 — Infrastructure Hardening (Week 3)

| Task | Fixes | Effort |
|------|-------|--------|
| Add API Gateway throttling/rate limiting | SEC-13 | S |
| Enable API Gateway request validation | SEC-11 | S |
| Add unit tests (≥80% coverage) | — | M |
| Add pagination to listNotes | — | S |
| Migrate to TypeScript strict mode | — | M |
| Add structured logging (JSON format) | — | S |

### Effort Key

| Size | Estimate |
|------|----------|
| XS | < 30 min |
| S | 1–2 hours |
| M | 3–5 hours |

---

## Success Metrics

| Metric | Target |
|--------|--------|
| Unauthenticated access | 0 endpoints |
| PII in logs | 0 occurrences |
| Input validation coverage | 100% of write endpoints |
| Test coverage | ≥ 80% |
| Known vulnerabilities (npm audit) | 0 critical/high |
| CORS headers present | All responses |
