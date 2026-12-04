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
`/api/v1` URL and configure the backend to allow that origin. Code execution
is not available yet; the workspace can edit and save files and request AI help.
