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

### Experimental project sessions (separate runner VM)

The Output panel also has a **Project session** mode for Node.js/TypeScript and Python programs.
It is opt-in and disabled until an operator sets `PROJECT_RUNNER_URL` and
`PROJECT_RUNNER_SECRET` for the API. The broker and project containers belong on
the separate execution VM, not the API/database VM. Do not expose the broker to
the public internet. This is an experimental implementation and must be tested
on a disposable VM before production use; it has not been verified against a
real Docker daemon in the development environment.

The broker mounts the host Docker socket and therefore has host-level control.
The project container does not receive the socket or production credentials;
it runs without external networking, as a non-root user, with a read-only root,
no Linux capabilities, a 256 MiB memory/swap cap, half a CPU, a process limit,
and a 15-minute maximum lifetime. These settings reduce risk but standard Docker
containers share the host kernel and do not guarantee isolation from an escape.
Only one project session is allowed across the broker. A broker restart removes
its own orphaned session. Project code can use the built-in Redis at
`127.0.0.1:6379`, but it cannot reach external services or the internet.

The session image preinstalls Express, Fastify, BullMQ, ioredis, Socket.IO, ws,
Axios, bcryptjs, cookie-parser, cors, dotenv, express-rate-limit, helmet, Joi,
jsonwebtoken, Lodash, nanoid, Zod, TypeScript and `tsx` at the fixed versions in
`project-runner/session/package.json`. Redis is the only included service.
HTTP clients, database drivers and similar packages cannot reach external
services because the session has no network access. It does not run
`npm install` for user projects and does not honor arbitrary npm dependencies.
Native modules and packages requiring install scripts are not supported. The
API test UI targets port 3000 inside the session; it does not expose a public
project URL. The entered server and optional worker files run simultaneously.
Changes made in the editor require stopping and restarting the session. Python sessions also include Flask, requests,
redis and python-dotenv at the versions in `project-runner/session/requirements.txt`.
Python entry files are run with `python -u`, not a framework CLI. For example,
a Flask entry must call `app.run(host="127.0.0.1", port=3000)` when executed.
Python scripts can print to server logs; the HTTP tester requires a server on
port 3000. Project `requirements.txt` files do not install packages. This does
not add Python packages to the separate Piston run-file environment.

For an operator on a **separate test VM** with Docker installed:

1. Put both VMs on a private network (or a trusted encrypted tunnel) and permit
   TCP 8091 on the runner VM only from the API VM. Do not use a public bind IP.
   The broker protocol uses a shared bearer secret over HTTP, so use an encrypted
   tunnel where the network is not trusted.
2. Build the session image from the project checkout:
   `docker build -t cosmium-project-session:local ./project-runner/session`
3. In a private, untracked environment file for `project-runner/compose.yaml`,
   set `RUNNER_BIND_IP` to the runner VM's private interface and set
   `PROJECT_RUNNER_SECRET` to a random secret of at least 32 characters. Keep
   that secret out of Git and do not share it in chat.
4. Start the broker with `docker compose -f project-runner/compose.yaml up -d --build`.
5. On the API VM, configure `PROJECT_RUNNER_URL` as
   `http://<runner-private-ip>:8091` and `PROJECT_RUNNER_SECRET` to the same
   secret, then recreate the API container. The existing one-shot Piston runner
   remains separate.

To validate the broker without Docker, run `node --test project-runner/tests/*.test.cjs`.
That test uses a fake Docker CLI; it does not verify container isolation, Redis,
npm package loading, network policy, VM sizing or the live Express/BullMQ flow.

#### SSH tunnel when VM private networks overlap

For a step-by-step walkthrough, architecture, verification and troubleshooting,
see [Project runner and SSH tunnel](project-runner/README.md).

If the API VM and runner VM cannot route to each other privately, the optional
`project-runner-tunnel` Compose profile can forward the broker over SSH while
leaving the runner broker bound to `127.0.0.1`. The tunnel container publishes no
host port. It is reachable from services on the API VM's Compose network at
`project-runner-tunnel:18091`; the broker's bearer secret is still required.

1. Create a dedicated SSH key on the API VM. Add its public key to the runner
   VM with only local port-forwarding permission to `127.0.0.1:8091` (for
   OpenSSH, `restrict,port-forwarding,permitopen="127.0.0.1:8091"`). Verify
   the runner's SSH host fingerprint over an independent trusted connection,
   then add the host to the API user's `known_hosts`. Do not bypass host-key
   verification. Keep the private key on the API VM.
2. Keep the runner broker's `RUNNER_BIND_IP=127.0.0.1`. On the API VM set
   `PROJECT_RUNNER_URL=http://project-runner-tunnel:18091`, set
   `PROJECT_RUNNER_SECRET` to the same secret used by the broker, and set
   `PROJECT_RUNNER_SSH_HOST` to the runner VM's reachable SSH address. Set
   `PROJECT_RUNNER_SSH_USER`, `PROJECT_RUNNER_SSH_KEY`, and
   `PROJECT_RUNNER_SSH_KNOWN_HOSTS` as appropriate. `PROJECT_RUNNER_SSH_UID`
   and `PROJECT_RUNNER_SSH_GID` must match the local owner of the private key
   (check `id -u` and `id -g`); the tunnel image builds an unprivileged user
   with those IDs so it can read the key without extra Linux capabilities.
3. Start the API and tunnel on the API VM with
   `docker compose -f compose.prod.yaml --profile project-runner up -d --build api project-runner-tunnel`.
   Check tunnel logs, API logs, and a real project session before directing
   users to the feature. The tunnel uses strict host-key checking, SSH keepalives,
   and Compose restart policy; it is disabled unless its profile is started.

This tunnel currently forwards the project broker only. It does not move or
forward the separate Piston service.
