# Project runner and SSH tunnel

This guide explains the two-VM project runner, how its SSH local forwarding works,
and how to set it up again. The [main README](../README.md#experimental-project-sessions-separate-runner-vm)
contains the session's current resource limits and package list.

## Architecture

```text
Browser
  | HTTPS: start, status, request, stop
  v
API VM: Cosmium API (Docker Compose)
  | HTTP + bearer secret, inside the Compose network
  v
API VM: project-runner-tunnel container, port 18091
  | SSH local forwarding, encrypted in transit
  v
Runner VM: broker on 127.0.0.1:8091
  | Docker socket (used by the trusted broker)
  v
Runner VM: short-lived project container
  | server, optional worker and temporary Redis
```

1. The browser calls the Cosmium API. The API authenticates the user, checks
   project ownership and, when starting a session, sends a snapshot of its files.
2. The API sends the operation to `http://project-runner-tunnel:18091`. This
   hostname is resolved on the API VM's Compose network. It is not a public URL.
3. The tunnel forwards the request over SSH to the runner VM's loopback port
   `8091`. The broker also requires a bearer secret.
4. The broker starts and manages a session container. For an API request, it
   runs an HTTP client inside that container against `127.0.0.1:3000` and sends
   the response back along the same path. Status requests collect logs.
5. A stop request or expiry removes the session. Only one session can run at a
   time; its maximum lifetime is 15 minutes.

The tunnel forwards the project broker only. **Piston is separate** and remains
wherever `PISTON_API_URL` points; creating this tunnel does not move Piston.

## Why use a tunnel?

Both VMs in our deployment reported `172.16.0.4` as a private address. The same
address on different networks does not mean the VMs can route to one another.
The tunnel instead uses a reachable SSH address for the runner VM. A correctly
routed private address can be used instead; do not assume `hostname -I` alone
proves two VMs can communicate.

SSH's local forward has this shape:

```text
-L [LOCAL_BIND_ADDRESS:]LOCAL_PORT:DESTINATION_HOST:DESTINATION_PORT
```

For the sidecar, `-L 0.0.0.0:18091:127.0.0.1:8091` means: listen on port
`18091` **inside the tunnel container**; send connections over SSH; then have
sshd on the runner VM connect to **its own** `127.0.0.1:8091`. The tunnel
container publishes no host port in Compose. Other containers on the same
Compose network can reach the listener; the broker's bearer secret is still
required. The `0.0.0.0` here is the container listener, not the broker's bind
address and not a Docker host-port publication.

## Setup

The instructions below are for operators. Keep the API's existing `.env` and
its other production settings; do not replace the whole file. Do not commit
`.env`, share its contents, or paste private keys or bearer secrets in chat.
Each command says which machine it runs on.

### 1. Prepare the runner VM

Install Docker and Docker Compose. Copy the repository's `project-runner`
directory to `~/project-runner` on the runner VM. The API and runner hosts need
network access for SSH on port 22; restrict SSH at your firewall or Azure network
security group to trusted source addresses where possible. **Do not open port
8091 publicly.**

On the **runner VM**, build the project image:

```bash
cd ~/project-runner
sudo docker build -t cosmium-project-session:local ./session
```

Create `~/project-runner/.env` with mode `600`, if it doesn't already exist.
Set the following values in that file using a private editor:

```dotenv
RUNNER_BIND_IP=127.0.0.1
PROJECT_RUNNER_SECRET=<a long random secret>
```

For a new deployment, `openssl rand -hex 32` can generate a secret. Store the
same value privately for the API VM; don't regenerate it if you are reconnecting
an existing broker. Use only the secret itself as the value, without angle
brackets. Then, on the **runner VM**:

```bash
chmod 600 ~/project-runner/.env
cd ~/project-runner
sudo docker compose --env-file .env up -d --build
sudo docker compose --env-file .env ps
sudo docker compose --env-file .env logs --tail 30 broker
```

Check the `PORTS` column: it should show `127.0.0.1:8091->8091/tcp`.
The broker holds the host Docker socket and therefore has host-level control.
Keep it private, keep its host patched, and treat the runner VM as a separate
security boundary from the API VM. A standard Docker container shares its host
kernel and does not guarantee isolation from a container escape.

### 2. Create a tunnel key on the API VM

On the **API VM**, create a dedicated key only if it does not already exist:

```bash
mkdir -p ~/.ssh
chmod 700 ~/.ssh
if [ ! -e ~/.ssh/cosmium_runner_tunnel ]; then
  ssh-keygen -t ed25519 -f ~/.ssh/cosmium_runner_tunnel -N '' \
    -C 'cosmium-runner-tunnel'
fi
cat ~/.ssh/cosmium_runner_tunnel.pub
```

The output is a **public key**. Copy it to the runner VM; never copy or share
the private key `~/.ssh/cosmium_runner_tunnel`. The tunnel image must be able to
read the private key as its configured UID/GID (defaults `1000:1000`). Check
with `id -u` and `id -g` on the API VM. Its usual key mode is `600`.

On the **runner VM**, append the public key to the tunnel account's
`~/.ssh/authorized_keys` as a single line, replacing `<PUBLIC_KEY>` with the
complete public key. Preserve existing entries:

```text
restrict,port-forwarding,permitopen="127.0.0.1:8091",command="/bin/false" <PUBLIC_KEY>
```

Then run `chmod 700 ~/.ssh` and `chmod 600 ~/.ssh/authorized_keys` on the runner
VM. `restrict` disables shell-related capabilities by default; `port-forwarding`
turns forwarding back on and `permitopen` restricts its destination. The forced
command prevents a shell session when this key is used; `ssh -N` opens no shell.
For an existing key entry without `command="/bin/false"`, the destination is
restricted but the key can still request a shell. Replace that entry carefully
if you want the extra restriction, and test before removing other access.

This example is a dedicated local-forward key. Review SSH server policy as well:
a key restriction alone is not a complete host firewall or host hardening plan.

### 3. Verify the runner host key

On the **runner VM**, using an already trusted login, obtain its fingerprint:

```bash
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```

On the **API VM**, connect to the runner's reachable SSH address using the
new key. Compare the fingerprint SSH displays with the one obtained through the
trusted runner login. Only type `yes` if they match; this saves the host key in
`~/.ssh/known_hosts`. Use the runner account containing the authorized key:

```bash
ssh -i ~/.ssh/cosmium_runner_tunnel -N azureuser@<RUNNER_SSH_HOST>
```

Replace `<RUNNER_SSH_HOST>` with the runner's reachable IP or DNS name. The
command stays open when successful; press Ctrl+C after the check. The forced
command doesn't run because `-N` doesn't request a shell. Never bypass host-key
verification to make the connection work.

### 4. Test a temporary forward

On the **API VM**, replace `<RUNNER_SSH_HOST>` and run:

```bash
ssh -i ~/.ssh/cosmium_runner_tunnel \
  -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 \
  -M -S ~/.ssh/cosmium-runner-test.sock -fN \
  -L 127.0.0.1:18091:127.0.0.1:8091 \
  azureuser@<RUNNER_SSH_HOST>

curl -i --max-time 5 http://127.0.0.1:18091/status
```

An HTTP `401` is expected because this request has no bearer secret: it shows
that the request reached an authentication check, but does **not** verify the
secret, the API container, or the project execution path. Close the temporary
forward after testing:

```bash
ssh -S ~/.ssh/cosmium-runner-test.sock -O exit azureuser@<RUNNER_SSH_HOST>
```

### 5. Configure the persistent tunnel and API

On the **API VM**, add or update these entries in the existing `~/cosmium/.env`:

```dotenv
PROJECT_RUNNER_URL=http://project-runner-tunnel:18091
PROJECT_RUNNER_SECRET=<same secret used by the runner broker>
PROJECT_RUNNER_SSH_HOST=<runner SSH IP or DNS name>
PROJECT_RUNNER_SSH_USER=azureuser
PROJECT_RUNNER_SSH_UID=1000
PROJECT_RUNNER_SSH_GID=1000
```

Replace the placeholders; use the actual local UID/GID if different. The
Compose defaults mount `/home/azureuser/.ssh/cosmium_runner_tunnel` and
`/home/azureuser/.ssh/known_hosts` read-only; configure
`PROJECT_RUNNER_SSH_KEY` and `PROJECT_RUNNER_SSH_KNOWN_HOSTS` if those paths
differ. Ensure the tunnel UID can read them. Protect the `.env` file with
`chmod 600 ~/cosmium/.env` and keep a secure backup of production configuration.

On the **API VM**, start the optional Compose profile and recreate the API so it
receives the settings:

```bash
cd ~/cosmium
sudo docker compose -f compose.prod.yaml --profile project-runner up -d --build api project-runner-tunnel
sudo docker compose -f compose.prod.yaml --profile project-runner ps
sudo docker compose -f compose.prod.yaml --profile project-runner logs --tail 30 project-runner-tunnel
sudo docker logs --tail 30 cosmium-api
```

The sidecar uses strict host-key checking, keepalives and a restart policy. An
empty tunnel log alone doesn't prove forwarding works. The API starts Prisma's
schema synchronization on startup: check its logs and resolve any migration or
schema warnings before considering the API ready. Don't blindly accept data loss.

### 6. Verify an authenticated request from the API container

On the **API VM**, first place the same broker secret in a private file named
`~/.cosmium-runner-secret` (mode `600`). Do this through a secure channel or
private editor; never print the value. If this file already exists from setup,
verify that it contains the current broker secret without sharing it.

The following reads the secret from that file via standard input rather than
placing it in a shell command or printing it:

```bash
sudo docker exec -i cosmium-api node -e '
let secret = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", chunk => secret += chunk);
process.stdin.on("end", async () => {
  try {
    const response = await fetch("http://project-runner-tunnel:18091/status", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${secret.trim()}` },
      body: JSON.stringify({
        userId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
        projectId: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"
      }),
      signal: AbortSignal.timeout(5000)
    });
    console.log("HTTP status:", response.status);
    console.log("Response:", await response.text());
  } catch (error) {
    console.error("Connection failed:", error.message);
    process.exitCode = 1;
  }
});
' < "$HOME/.cosmium-runner-secret"
```

Expected: `HTTP status: 200` and `{"active":false}` for these test IDs. This
checks the API container's network path and a supplied secret, but it does not
prove the running API process has the same secret or can execute a project.
Finally, sign in through Cosmium and start a real session, check server and
worker logs, send a valid request, and stop the session. On the runner VM,
`sudo docker ps -a --filter name=cosmium-project-session` should show no
session container after it has stopped.

## Troubleshooting

- **401:** The broker is reachable but the supplied secret wasn't accepted.
  Compare the configured secrets privately; don't print them in logs or chat.
- **Connection refused or timeout:** Check the broker is up and bound to
  loopback on the runner VM, the tunnel container is up, and SSH port 22 is
  reachable. Review tunnel and broker logs; confirm the SSH fingerprint and
  key permissions. A listener can exist even if the remote broker is down.
- **Host-key verification failed:** Independently verify the new fingerprint
  before updating `known_hosts`. A changed host key needs investigation.
- **Permission denied (publickey):** Check the runner account, the correct
  authorized public key, `.ssh` permissions and tunnel container UID/GID.
- **Project runner unavailable:** Check API logs and that the API was recreated
  with both runner settings, then repeat the authenticated path and UI tests.
- **Runner busy:** Stop the existing session or wait for its expiry. There is
  one session slot shared by the broker.
- **A package or external service is unavailable:** The image has a fixed set
  of preinstalled packages; it doesn't install arbitrary project dependencies.
  The session has no internet or external database access. Updating the session
  image requires rebuilding it on the runner VM; new sessions use the new image.

### Python projects

The session image preinstalls the fixed Python packages in `session/requirements.txt`.
Select a `.py` entry file; the runner executes it with Python, and its output
appears in Server logs. Flask apps must start themselves on port 3000, for example:

```python
from flask import Flask

app = Flask(__name__)

@app.get("/")
def hello():
    return {"message": "Hello from Python"}

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=3000)
```

The HTTP tester targets `127.0.0.1:3000`. External network access and external
databases remain unavailable. Project requirements files are not installed, and
Piston's separate Python environment is unchanged. After updating this feature,
both the broker image and the session image must be rebuilt on the runner VM;
the frontend must also be deployed before the new controls are available.

### Dependency checks

The broker checks root `package.json` runtime dependencies and root
`requirements.txt` against the fixed packages installed in the session image.
An unsupported package or incompatible version gives a clear error before a
container is started. Node versions support exact versions and simple `^` and
`~` ranges; Python supports names or exact `==` versions. Development-only npm
dependencies are not installed or checked. Project manifests and scripts never
trigger npm or pip installs. Dependencies must be added by an operator and
shipped in a rebuilt image; automatic downloading and a dynamic package cache
are not implemented. Rebuild the broker and session images together so the
broker's catalogue matches the image.

The check is for compatibility, not a code-safety guarantee or an import
firewall: user programs are untrusted and dependencies can have transitive
imports. The AI prompt is advisory and can be wrong; the container and host
controls remain necessary. The broker's 15-minute timer is an expiry, not
infinite-loop detection. CPU throttling limits usage but doesn't stop a loop.

### Experimental Go, Rust and Ruby images

Optional candidate images live in `languages/`. They extend the Node/Python
session image and are selected from the entry file: `.go`, `.rs`, `.rb`, or
`bin/rails`. They are not built or deployed automatically. Build and test the
candidates with `stage-update.sh` on a disposable runner before changing a live
broker. This script creates candidate tags only. It builds images sequentially
and tests Gin, serde_json and Rails loading with networking disabled and
384 MiB memory limits. It does not test a complete Rails application.

The Go image preloads Gin 1.10.1; project modules use the preloaded module cache
with Go module downloads disabled. The Rust image preloads serde 1.0.219 and
serde_json 1.0.140; Cargo uses the preloaded registry offline. The Ruby image
installs Rails 7.2.2.1 at image build time; select `bin/rails` to start the Rails
server on port 3000. Project manifests don't install additional dependencies.
Go, Rust and Ruby manifests are not currently validated against a package
allowlist, and cached transitive dependencies may also be present. Only the
Node and Python manifest checks described above are implemented. Ruby/Rails
projects that require services, database adapters or gems not in the image may
fail. User code and Rust build scripts still run inside the container; package
selection and AI guidance do not guarantee their safety.

These images and their full project flows have not yet been verified on a real
runner VM. Go, Rust and Ruby sessions are capped at 384 MiB and Go/Rust receive
192 MiB of temporary storage; a compiler, framework or its dependencies can
exceed those limits on a small VM. The single-session limit still applies.
