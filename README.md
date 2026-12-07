# Cosmium

## Local development

### One-command container setup

Install Docker with the Compose plugin, Node.js and `curl`, then run this from
the project root:

```bash
bash scripts/setup-local.sh
```

This creates a root `.env` from `.env.example` if needed, starts PostgreSQL,
Adminer, Redis and Piston, then installs the available Node.js, TypeScript, Python,
C/C++ (GCC), Java, Go, Rust, Ruby, PHP, Swift, Kotlin and Bash runtimes. Already
installed runtimes are skipped on subsequent runs. The first run downloads the
images and runtimes and may take considerable time and disk space. Runtimes and
database data are retained in Docker volumes. If a runtime installation fails,
fix the reported error and run the same command again.

The containers provide the database, Redis queue backend and execution service; the API and frontend
run separately on your machine. Copy `server/.env.example` to `server/.env` if
it does not exist. Set `JWT_SECRET` (and optionally `REFRESH_TOKEN_SECRET`) in
`server/.env`, and configure your Gemini API key or Vertex AI credentials for
AI features before starting the application. If you change the database credentials in the
root `.env`, update `DATABASE_URL` in `server/.env` to match. Then follow the
server and frontend steps below.

### PostgreSQL and Prisma

The project uses PostgreSQL 17 in Docker and Prisma ORM. Local credentials live
in the ignored root `.env`; the server connection string lives in the ignored
`server/.env`. Safe templates are committed as `.env.example` files.

```bash
# Start the services and install sandbox runtimes (see above)
bash scripts/setup-local.sh

# Install dependencies and generate the Prisma client
cd server
npm install
npm run db:generate
npm run db:deploy

# Start the API
npm run dev
```

Check the database connection at `http://localhost:8080/health/database`.

### Account verification and proxy settings

Signup requires email verification. Set `GOOGLE_APP_GMAIL` and
`GOOGLE_APP_PASSWORD` in `server/.env`; registration returns an error rather
than creating an unverified account when they are missing. New passwords must
have at least eight characters and fit within bcrypt's 72-byte UTF-8 limit.
Existing accounts can continue using their current passwords.

The API does not trust forwarded client addresses by default. The production
Compose stack sets `TRUST_PROXY_HOPS=1` for its single Caddy proxy. Only change
this setting to match the trusted proxies directly in front of the API, and do
not expose the API directly when trusting a proxy.

### Redis and BullMQ

Docker Compose starts Redis with a persistent volume and a health check. The
setup script starts it alongside the other services. Set this in `server/.env`
when running the API on your machine:

```env
REDIS_URL=redis://127.0.0.1:6379
```

Restart the API after changing the setting. To change the host port, set
`REDIS_PORT` in the root `.env` and use the same port in `REDIS_URL`. If the API
is run inside the Compose network, use `redis://redis:6379` instead. Redis is
bound to localhost on the host and stores queue data in the `redis_data` volume.
If `REDIS_URL` is omitted, AI jobs run directly without the queue.

Check the service with `docker compose exec redis redis-cli ping` and inspect its
logs with `docker compose logs redis`.

### Cashfree checkout

Paid plan buttons open Cashfree Checkout. For local development, set
`CASHFREE_APP_ID`, `CASHFREE_SECRET_KEY`, and `CASHFREE_ENV` in `server/.env`.

For the Azure VM deployment, put the Cashfree settings in **`~/cosmium/.env`**
on the VM. Production Compose reads its variables from that project-root file;
`server/.env` is not copied into the Docker image. Keep the existing database
and JWT settings in the root file. Add a matching pair of Cashfree credentials
and the environment they belong to:

```env
CASHFREE_APP_ID=your_cashfree_app_id
CASHFREE_SECRET_KEY=your_cashfree_secret_key
CASHFREE_ENV=sandbox
```

Use sandbox credentials for testing. Real purchases require an activated
Cashfree merchant account, live credentials, and `CASHFREE_ENV=production`.
Never commit or share the secret key. After changing the VM file, recreate the
API container from `~/cosmium`:

```bash
sudo docker compose -f compose.prod.yaml up -d --build api
```

You can check whether the container received the settings without printing the
keys:

```bash
sudo docker compose -f compose.prod.yaml exec -T api node -e 'console.log("Cashfree keys:", process.env.CASHFREE_APP_ID && process.env.CASHFREE_SECRET_KEY ? "configured" : "missing", "mode:", process.env.CASHFREE_ENV || "sandbox")'
```


Apply the payment database migration before enabling checkout. Configure the
public webhook URL `/api/v1/payments/webhook` in the Cashfree dashboard and use
an HTTPS frontend origin in `CORS_ORIGIN`. Verify the full checkout and signed
webhook flow in the sandbox before switching to production. Plans are one-time
purchases and do not renew automatically.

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
docker compose down                 # stop the Cosmium services
docker compose down --volumes       # stop it and delete local database and Redis data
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
files (or, for TypeScript, a bundled entry point) and optional standard input to that service. This is a one-shot execution,
not an interactive terminal; available languages, dependencies and network
access depend on the configured Piston instance.

### Local Piston execution service

The public Piston API requires authorization. The main Compose stack includes
the local Piston service, named `cosmium-piston`. Start all services from the
project root:

```bash
docker compose up -d
```

Both Compose configurations limit Piston to one CPU, 1 GiB of memory and 256
processes across the container. Piston runs at most four jobs at once, with a
limit of 64 processes per job. Compilation has a 10-second wall-clock and CPU
limit; execution has a 3-second wall-clock and CPU limit. Networking is disabled
for executed programs. The memory limit is shared across jobs, so a
memory-intensive job can affect other jobs or cause the container to restart.

After updating a production checkout, recreate Piston to apply these settings:

```bash
sudo docker compose -f compose.prod.yaml up -d piston
```

These resource limits do not make a privileged container a security boundary.
For untrusted production code, run Piston on a separate isolated host or VM.

Piston's upstream container uses privileged mode and runs user-supplied code.
Use it only in a trusted local development environment, keep its API bound to
localhost, and don't expose it to the internet. A fresh instance has no language
runtimes. Install the ones you need using the package API, for example:

```bash
curl -X POST http://127.0.0.1:2000/api/v2/packages -H 'Content-Type: application/json' -d '{"language":"node","version":"*"}'
curl -X POST http://127.0.0.1:2000/api/v2/packages -H 'Content-Type: application/json' -d '{"language":"typescript","version":"*"}'
curl -X POST http://127.0.0.1:2000/api/v2/packages -H 'Content-Type: application/json' -d '{"language":"python","version":"*"}'
curl -X POST http://127.0.0.1:2000/api/v2/packages -H 'Content-Type: application/json' -d '{"language":"gcc","version":"*"}'
curl -X POST http://127.0.0.1:2000/api/v2/packages -H 'Content-Type: application/json' -d '{"language":"java","version":"*"}'
curl -X POST http://127.0.0.1:2000/api/v2/packages -H 'Content-Type: application/json' -d '{"language":"go","version":"*"}'
curl -X POST http://127.0.0.1:2000/api/v2/packages -H 'Content-Type: application/json' -d '{"language":"rust","version":"*"}'
curl http://127.0.0.1:2000/api/v2/runtimes
```

Check `GET /api/v2/packages` for the actual package names and versions if an
installation fails. Restart the Cosmium API after changing `PISTON_API_URL`.
The URL above assumes the Cosmium API runs on the host; an API container needs
an address reachable from its own network namespace. Piston executes a selected
entry file and does not automatically install project dependencies or provide
services such as Redis. JavaScript and TypeScript files and their local imports
are bundled for Piston; this transpiles without TypeScript type checking and
does not support external npm packages. Python keeps workspace file paths for
local imports. C, C++, Java, Go, Rust, and other languages execute the selected
entry file only; multi-file projects may need a full local development environment.

### API rate limits and tests

The API limits requests per IP over 15 minutes: 20 for authentication, 30 for
AI endpoints, and 60 for code execution. Exceeding a limit returns HTTP 429
with a JSON message and a `Retry-After` header. Counters are held in memory and
reset on restart; use a shared rate-limit store when running multiple server
instances. If deploying behind a reverse proxy, configure Express `trust proxy`
for the actual proxy topology so client IPs are identified correctly; do not
blindly trust forwarded headers.

Run server checks with `cd server && npm test` and `npm run typecheck`. The HTTP
integration test opens a loopback port and does not require a running database.
