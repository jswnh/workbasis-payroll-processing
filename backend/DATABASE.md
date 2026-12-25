# Backend database

The backend connects directly to PostgreSQL with Drizzle ORM. Supabase works as the provider; use its connection string from **Project → Connect**. `DATABASE_URL` is required and TLS is required by the client. The driver disables prepared statements for compatibility with Supabase's transaction pooler. If your host cannot reach Supabase's direct IPv6 endpoint, use a pooler connection string.

## Environment files

Set `DATABASE_URL` in `backend/.env.local` for development and `backend/.env` for production. Use the same variable name in both files. Keep these files private; they are ignored by Git and excluded from Docker build contexts. If you use a restricted runtime role, provide a separate migration-capable URL only to the manual migration command.

## Schema and migrations

Add table definitions under `src/database/schemas/` and export them from `src/database/schemas/index.ts`. Generate and apply migration files explicitly:

```sh
npm run db:generate
npm run db:migrate
```

The commands load `.env.local` unless `NODE_ENV=production`, when they load `.env`. To use separate migration credentials, pass `DATABASE_MIGRATION_URL` only to the one-off command, for example `DATABASE_MIGRATION_URL='...' npm run db:migrate`. The running app only uses `DATABASE_URL`. The app does not apply migrations during startup.

Authentication adds columns to `users` and the `auth_sessions`, `google_auth_states`, and `auth_rate_limits` tables. Generate the migration after reviewing those schema definitions, then apply it manually.

## Database access and security

`DatabaseModule` is global and exports the typed Drizzle database, `DatabaseRepository`, and `DatabaseService`. Feature modules can inject the service or repository. Keep all database access on the backend, validate authorization before queries, and use parameterized Drizzle query APIs. Do not expose `DATABASE_URL` to the frontend or use a Supabase `service_role` key in browser code.

For production, use a dedicated database login for the running app rather than the Supabase `postgres` owner if your schema and migration workflow allow it. Keep migration credentials separate from runtime credentials when you later add a privileged migration workflow. Add and test Row Level Security policies for tables accessed through Supabase's client APIs; direct SQL connections use the privileges of the database role in `DATABASE_URL`.

## Backups

This backend does not write database dumps to its container or local filesystem. Supabase manages daily backups on Pro, Team, and Enterprise plans; Free projects need a separate scheduled export to protected off-site storage. Configure backups in Supabase or a separate CI/backup job so backup credentials and retention are not tied to the web server process. Backup files contain the database contents and must not be committed to Git or stored in a public bucket.
