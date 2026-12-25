# Docker

## Development

Create `backend/.env.local` and `frontend/.env.local` for local settings. Both files are optional; Compose passes whichever files exist into the matching container.

Set the backend's `DATABASE_URL` in `backend/.env.local` to a TLS-enabled PostgreSQL connection string.

```sh
docker compose -f compose.dev.yaml up --build
```

The frontend is available at `http://localhost:3000` and the backend at `http://localhost:3001`. Source directories are mounted for hot reload.

The backend checks `package.json` and `package-lock.json` at startup and installs dependencies into its existing `node_modules` volume when either changes. Recreate both containers after changing backend dependencies:

```sh
docker compose -f compose.dev.yaml up -d --build --force-recreate
```

If a dependency added to `frontend/package.json` cannot be found in the frontend container, refresh the persistent frontend dependencies volume:

```sh
docker compose -f compose.dev.yaml down
docker compose -f compose.dev.yaml run --rm frontend npm ci
docker compose -f compose.dev.yaml up --build
```

## Production

Create `backend/.env` and `frontend/.env` with production settings. They are optional and are not copied into the images.

Set the backend's `DATABASE_URL` in `backend/.env`. Apply database migrations explicitly before deploying a schema change; app startup does not migrate. For a separate migration credential, pass `DATABASE_MIGRATION_URL` only to the one-off migration command.

```sh
docker compose -f compose.prod.yaml up --build -d
```

The production images build each app and run its production server. Compose supplies values from each app's `.env` file at runtime.
