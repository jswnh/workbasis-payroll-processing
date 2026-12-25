# Development API documentation

When `NODE_ENV` is not `production`, the backend serves Swagger UI at `/api/docs` and Scalar at `/api/reference`. Both interfaces and the Swagger JSON/YAML documents require HTTP Basic authentication. Documentation routes are not registered in production.

Set both `API_DOCS_USERNAME` and `API_DOCS_PASSWORD` in `backend/.env.local`. If either is missing, the documentation routes stay disabled. Docker development binds the backend port to `127.0.0.1`.

Keep these credentials in the ignored local env file. Use HTTPS if the development server is exposed through a network proxy.
