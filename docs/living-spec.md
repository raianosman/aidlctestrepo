# LegacyNotes Living Specification

> Auto-generated analysis of the brownfield-starter codebase.
> Last updated: 2026-06-25

---

## 1. Current Architecture

```
┌──────────────┐      ┌──────────────────┐      ┌─────────────┐
│ API Gateway  │─────▶│  Lambda (Node18) │─────▶│  DynamoDB   │
│  REST API    │      │  handler.js      │      │ legacy-notes│
│  4 routes    │      │  single function │      │  table      │
└──────────────┘      └──────────────────┘      └─────────────┘
```

| Component | Details |
|-----------|---------|
| Runtime | Node.js 18 (Lambda) |
| SDK | aws-sdk v2 (monolithic, deprecated) |
| Database | DynamoDB, PAY_PER_REQUEST, single partition key (`id`) |
| IaC | SAM (template.yaml) |
| API | REST — GET/POST /notes, GET/DELETE /notes/{id} |
| Auth | None |
| Tests | None |

### Data Model

| Field | Type | Notes |
|-------|------|-------|
| id | String | `note-{timestamp}-{random6}` — predictable |
| title | String | No length/format validation |
| content | String | No length/format validation |
| searchKey | String | Derived: `title-content[0:20]` — unvalidated |
| createdAt | String | ISO 8601 |

---

## 2. Security Issues & Tech Debt

### Critical

| # | Issue | Location | Risk |
|---|-------|----------|------|
| 1 | No authentication | All endpoints | Anyone can CRUD all notes |
| 2 | No authorization | deleteNote() | No ownership check |
| 3 | PII in logs | handler.js:21-23 | IP addresses, request bodies logged |

### High

| # | Issue | Location | Risk |
|---|-------|----------|------|
| 4 | No input validation | createNote() | Arbitrary data stored |
| 5 | No error handling | All functions | Stack traces leak to clients |
| 6 | Predictable IDs | generateId() | Enumerable resources |
| 7 | Information disclosure | getNote() 404 | Confirms ID existence |
| 8 | No CORS headers | All responses | XSS vector |
| 9 | Deprecated SDK | package.json | aws-sdk v2 EOL, bloated bundle |

### Medium

| # | Issue | Location | Risk |
|---|-------|----------|------|
| 10 | Hardcoded table name | handler.js:5 | Env drift, multi-stage impossible |
| 11 | No pagination | listNotes() | Unbounded scan, timeout at scale |
| 12 | Hard delete only | deleteNote() | No recovery, no audit trail |
| 13 | No updatedAt | createNote() | No change tracking |
| 14 | Unused uuid dep | package.json | Supply chain surface |
| 15 | No HTTPS enforcement | template.yaml | Transport security gap |
| 16 | Overly broad timeout | Globals | 10s timeout with no circuit breaking |

---

## 3. Modernization Plan

### Phase 1 — Foundation (Security & Reliability)

| Task | Priority | Effort |
|------|----------|--------|
| Add JWT authentication middleware | Critical | M |
| Add input validation (Zod schemas) | High | S |
| Add global error handler (AppError class) | High | S |
| Remove PII from logs, add structured logger | High | S |
| Add CORS headers to all responses | High | S |
| Migrate to AWS SDK v3 (modular) | High | M |
| Use `process.env.TABLE_NAME` from CloudFormation | Medium | XS |

### Phase 2 — Code Quality

| Task | Priority | Effort |
|------|----------|--------|
| Migrate to TypeScript strict mode | Medium | M |
| Replace predictable IDs with UUIDv4 | Medium | XS |
| Add pagination to listNotes (limit/lastKey) | Medium | S |
| Add updatedAt tracking | Low | XS |
| Add unit tests (Jest, ≥80% coverage) | High | M |
| Remove unused uuid@3 dependency | Low | XS |

### Phase 3 — Hardening

| Task | Priority | Effort |
|------|----------|--------|
| Soft delete (TTL-based expiry) | Medium | S |
| Rate limiting on write endpoints | Medium | S |
| API Gateway request validators | Medium | S |
| Lambda reserved concurrency | Low | XS |
| ARM64 (Graviton) runtime | Low | XS |
| Add CloudWatch alarms | Low | S |

### Target Architecture

```
┌──────────────┐      ┌───────────┐      ┌──────────────────┐      ┌───────────┐
│ API Gateway  │─────▶│ JWT Auth  │─────▶│  Lambda (Node20) │─────▶│ DynamoDB  │
│  + CORS      │      │ Authorizer│      │  TypeScript       │      │ + TTL     │
│  + Throttle  │      └───────────┘      │  Zod validation  │      │ + GSI     │
│  + Validate  │                          │  Structured logs │      └───────────┘
└──────────────┘                          └──────────────────┘
```

### Breaking Changes

| Change | Migration |
|--------|-----------|
| Auth required on all endpoints | Clients must send `Authorization: Bearer <token>` |
| List returns `{ items, nextToken }` | Clients update pagination handling |
| Delete returns 204 (no body) | Clients stop parsing delete response body |

---

## 4. Constraints & Decisions

- **Keep serverless** — no containers, no provisioned capacity
- **Single Lambda** — monolithic handler acceptable at this scale
- **Backward-compatible API paths** — same routes, auth added
- **DynamoDB schema unchanged** — additive fields only (updatedAt, deletedAt)
- **JWT issuer** — environment variable, supports any OIDC provider

---

## 5. Success Criteria

- [ ] All endpoints require valid JWT
- [ ] Input validated with clear error messages (400 responses)
- [ ] No PII in CloudWatch logs
- [ ] CORS headers present on all responses
- [ ] Unit test coverage ≥ 80%
- [ ] `sam build` succeeds with zero warnings
- [ ] No aws-sdk v2 usage
