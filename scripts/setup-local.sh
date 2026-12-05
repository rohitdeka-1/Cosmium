#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

for command in docker curl node; do
  if ! command -v "$command" >/dev/null 2>&1; then
    echo "Missing required command: $command" >&2
    exit 1
  fi
done

if [[ ! -f .env ]]; then
  cp .env.example .env
  echo "Created .env from .env.example; update the local database password if needed."
fi

docker compose up -d --wait

echo "Waiting for Piston to start..."
ready=false
for ((attempt = 0; attempt < 60; attempt++)); do
  if curl -fsS --max-time 3 http://127.0.0.1:2000/api/v2/runtimes >/dev/null 2>&1; then
    ready=true
    break
  fi
  sleep 2
done
if [[ "$ready" != true ]]; then
  echo "Piston did not become ready. Check: docker compose logs piston" >&2
  exit 1
fi

package_list=$(mktemp)
missing_list=$(mktemp)
trap 'rm -f "$package_list" "$missing_list"' EXIT
curl -fsS --max-time 60 http://127.0.0.1:2000/api/v2/packages > "$package_list"

# The package catalog records whether each version is installed. Avoid reinstalling
# runtimes on subsequent runs, including when an older version is already present.
node - "$package_list" > "$missing_list" <<'NODE'
const fs = require('node:fs');
const packages = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
for (const language of ['node', 'typescript', 'python', 'gcc', 'java', 'go', 'rust', 'ruby', 'php', 'swift', 'kotlin', 'bash']) {
  const versions = packages.filter(pkg => pkg.language === language);
  if (!versions.length) {
    console.error(`Piston does not offer the ${language} package. Check its package catalog.`);
    process.exitCode = 1;
  } else if (!versions.some(pkg => pkg.installed)) {
    console.log(language);
  }
}
NODE

while IFS= read -r language; do
  [[ -n "$language" ]] || continue
  echo "Installing Piston runtime: $language (this may take a while)..."
  curl -fsS --max-time 900 -X POST http://127.0.0.1:2000/api/v2/packages \
    -H 'Content-Type: application/json' \
    -d "{\"language\":\"$language\",\"version\":\"*\"}"
  printf '\n'
done < "$missing_list"

echo "Local containers are ready. Installed Piston runtimes:"
curl -fsS http://127.0.0.1:2000/api/v2/runtimes
printf '\n'
