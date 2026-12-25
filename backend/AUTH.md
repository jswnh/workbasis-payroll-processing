# Authentication

The API supports email/password sign-up and sign-in, sign-out, current-user lookup, and Google sign-in. Sessions use a 14-day `HttpOnly`, `Secure`, `SameSite=Lax` host cookie. Only a SHA-256 digest of the random session token is stored in PostgreSQL. Passwords use Node's scrypt with a fresh random salt. No session token or password hash is returned by the API.

## Local setup

Set these in `backend/.env.local`:

```dotenv
FRONTEND_URL=http://localhost:3000
BACKEND_URL=http://localhost:3001
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```

Email/password auth works without Google credentials. To enable Google, create a Google OAuth client of type **Web application**. Add this local authorized redirect URI:

```text
http://localhost:3001/v1/auth/google/callback
```

Put the resulting client ID and secret in the backend environment file, then set `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true` in `frontend/.env.local`. For production, use the HTTPS backend and frontend origins and configure that exact production callback URL in Google Cloud Console.

`NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` are compiled into the frontend production image. Pass them as Compose build arguments (for example, through values loaded with `docker compose --env-file`). `GOOGLE_CLIENT_SECRET` stays in the backend runtime environment only.

## Routes

- `POST /v1/auth/sign-up` with `{ "email", "password" }`
- `POST /v1/auth/sign-in` with `{ "email", "password" }`
- `POST /v1/auth/sign-out`
- `GET /v1/auth/me`
- `GET /v1/auth/google/start` and Google callback `/v1/auth/google/callback`

Passwords need at least 12 characters at sign-up. Google sign-in checks the authorization state, PKCE verifier, ID-token audience, issuer, expiry, nonce, and verified email. A Google identity is not silently attached to an existing password account; sign in with that account first.

## Manual migration

The schema adds `google_subject` and `email_verified_at` to `users`, plus `auth_sessions`, `google_auth_states`, and `auth_rate_limits`. Sign-in and sign-up attempts are limited by hashed address/email keys over a 15-minute window. No migration is generated or applied automatically. After reviewing the schema, run `npm run db:generate` and apply the migration with `npm run db:migrate` yourself.
