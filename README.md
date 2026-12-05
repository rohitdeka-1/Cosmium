# Cosmium

## Local development

### PostgreSQL and Prisma

The project uses PostgreSQL 17 in Docker and Prisma ORM. Local credentials live
in the ignored root `.env`; the server connection string lives in the ignored
`server/.env`. Safe templates are committed as `.env.example` files.

```bash
# Start PostgreSQL and wait for its health check
docker compose up -d --wait

# Install dependencies and generate the Prisma client
cd server
npm install
npm run db:generate

# Start the API
npm run dev
```

Check the database connection at `http://localhost:8080/health/database`.

### PostgreSQL browser UI

Adminer runs with the Docker stack at `http://localhost:8081`. Sign in with:

- System: `PostgreSQL`
- Server: `postgres`
- Username: `cosmium_app`
- Password: the `POSTGRES_PASSWORD` value from the root `.env`
- Database: `cosmium`

The server name must be `postgres` inside Adminer because both containers share
the same Docker network.

After adding models to `server/prisma/schema.prisma`, create a migration with:

```bash
cd server
npm run db:migrate -- --name describe_your_change
```

Useful commands:

```bash
docker compose down                 # stop PostgreSQL
docker compose down --volumes       # stop it and delete local database data
cd server && npm run db:studio      # open Prisma Studio
cd server && npm run db:deploy      # apply committed migrations
```

### Frontend

The React + TypeScript client uses Vite and Tailwind CSS. With the API running on
port 8080, start the client in a second terminal:

```bash
cd client
npm install
npm run dev
```

Open the local URL printed by Vite. Development requests to `/api` are proxied
to the backend. For a separately hosted API, set `VITE_API_BASE_URL` to its
`/api/v1` URL and configure the backend to allow that origin. The workspace's
Output panel runs the selected entry file using the server's `PISTON_API_URL`
(default: `http://127.0.0.1:2000/api/v2/execute`). Running sends the project
files and optional standard input to that service. This is a one-shot execution,
not an interactive terminal; available languages, dependencies and network
access depend on the configured Piston instance.

### Local Piston execution service

The public Piston API requires authorization. For local development, start the
separate Piston service from the project root:

```bash
docker compose -f compose.piston.yaml up -d
```

Piston's upstream container uses privileged mode and runs user-supplied code.
Use it only in a trusted local development environment, keep its API bound to
localhost, and don't expose it to the internet. A fresh instance has no language
runtimes. Install the ones you need using the package API, for example:

```bash
curl -X POST http://127.0.0.1:2000/api/v2/packages -H 'Content-Type: application/json' -d '{"language":"node","version":"*"}'
curl -X POST http://127.0.0.1:2000/api/v2/packages -H 'Content-Type: application/json' -d '{"language":"typescript","version":"*"}'
curl -X POST http://127.0.0.1:2000/api/v2/packages -H 'Content-Type: application/json' -d '{"language":"python","version":"*"}'
curl http://127.0.0.1:2000/api/v2/runtimes
```

Check `GET /api/v2/packages` for the actual package names and versions if an
installation fails. Restart the Cosmium API after changing `PISTON_API_URL`.
The URL above assumes the Cosmium API runs on the host; an API container needs
an address reachable from its own network namespace. Piston executes a selected
entry file and does not automatically install project dependencies or provide
services such as Redis. Its API documents file names without directory paths, so
projects requiring a directory tree may not run correctly through this integration.
