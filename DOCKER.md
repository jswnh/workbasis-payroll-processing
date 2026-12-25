# Docker

## Development

Create `backend/.env.local` and `frontend/.env.local` for local settings. Both files are optional; Compose passes whichever files exist into the matching container.

```sh
docker compose -f compose.dev.yaml up --build
```

The frontend is available at `http://localhost:3000` and the backend at `http://localhost:3001`. Source directories are mounted for hot reload.

If a dependency added to `frontend/package.json` cannot be found in the frontend container, refresh the persistent frontend dependencies volume:

```sh
docker compose -f compose.dev.yaml down
docker compose -f compose.dev.yaml run --rm frontend npm ci
docker compose -f compose.dev.yaml up --build
```

## Production

Create `backend/.env` and `frontend/.env` with production settings. They are optional and are not copied into the images.

```sh
docker compose -f compose.prod.yaml up --build -d
```

The production images build each app and run its production server. Compose supplies values from each app's `.env` file at runtime.
