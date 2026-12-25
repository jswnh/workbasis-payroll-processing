---
name: nestjs-drizzle-backend
description: Backend architecture and coding rules for NestJS + Drizzle ORM: feature modules, repository pattern, transaction-safe db/tx typing, DTO/Zod validation, normalized error responses, auth/cookies, and testing.
---

# NestJS + Drizzle Backend

## Core Architecture

1. **Feature-first modules:** Group files by domain under `src/modules/<feature>/`. NestJS modules are the dependency boundary.
2. **Strict layer responsibilities:**
   - **Controller:** HTTP transport only (guards, pipes, status codes, calling service).
   - **Service:** Business rules, authorization checks, orchestration, and transaction boundaries.
   - **Repository:** Drizzle queries, filtering, pagination, `returning()`, and DB-to-domain mapping.
3. **Repository pattern with Drizzle:**
   - Every repository method accepts `db: DbOrTx = this.db` so it can run standalone or inside `db.transaction()`.
   - Never import `drizzle-orm` query operators (`eq`, `and`, `ilike`, `sql`) in controllers or unrelated services.
   - Export only public services (or an abstract port class if swapping adapters/fakes) from `<feature>.module.ts`.

## Existing Database Layer Usage

- Reuse the existing database module/tokens/repository/service and schemas (`database.module.ts`, `database.repository.ts`, `database.service.ts`, `database.tokens.ts`, `schemas/`). Do not create duplicate DB modules, pools, or schema barrels outside it.
- Type DB instances with the schema-bound Drizzle client type; infer insert/select models via `typeof table.$inferSelect` and `typeof table.$inferInsert`.
- Never edit applied migrations by hand; generate and review Drizzle migrations in PRs.
- Use parameterized queries only; never concatenate raw SQL strings with user input.

## Typing & Validation Rules

- **No `any`:** Keep all DTOs, query params, repository methods, and error envelopes strictly typed.
- **Boundary validation:** Validate params, queries, and bodies with strict DTOs / Zod schemas (`whitelist: true`, `forbidNonWhitelisted: true` if using class-validator, or a Zod validation pipe).
- **Explicit projections:** Prefer explicit column selects or narrow query helpers over returning internal/sensitive columns.

## Error & Contract Alignment (for Next.js)

- Return a consistent error envelope: `{ statusCode, kind, message, fieldErrors?, requestId? }`.
- Normalize Postgres/Drizzle errors in a global filter or repository mapper (e.g., `23505` -> `409` conflict, `23503` -> `400`/`404`).
- Prefer opaque public IDs/UUIDs/slugs in route params; enforce ownership/RBAC server-side on every query.
- Match auth cookie settings (`httpOnly`, `SameSite`, `Secure`, CSRF header if used) and single-flight refresh semantics.

## Testing

- Unit-test services with mocked repositories/ports.
- Test repositories against a real test DB or transaction rollback harness (don't mock Drizzle internals blindly).
- Cover authz checks, 404/409/422 error shapes, and pagination boundaries.