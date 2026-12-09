#!/bin/sh
# Build candidate images without replacing the running broker or its image.
# Run on the runner VM from a copy of the project-runner directory.
set -eu
cd "$(dirname "$0")"

if [ ! -f session/requirements.txt ] || [ ! -f dependencies.cjs ]; then
  echo 'Missing runner files. Copy the complete updated project-runner source first.' >&2
  exit 1
fi

printf '%s\n' 'Building candidate session image...'
docker build -t cosmium-project-session:candidate ./session
printf '%s\n' 'Checking Python imports with networking disabled...'
docker run --rm --network none --entrypoint /opt/python/bin/python \
  cosmium-project-session:candidate \
  -c "import flask, requests, redis, dotenv; print('Python packages available')"
printf '%s\n' 'Building candidate broker image...'
docker build -t cosmium-project-runner-broker:candidate .
printf '%s\n' 'Candidate images built. The running broker has not been changed.'

# Build optional languages sequentially to reduce peak load on small VMs.
for language in go rust ruby; do
  printf 'Building candidate %s image...\n' "$language"
  docker build --build-arg BASE_IMAGE=cosmium-project-session:candidate \
    -t "cosmium-project-session-${language}:candidate" "./languages/${language}"
done
printf '%s\n' 'All candidate images built. Starting package smoke tests.'

# Smoke-test the cached packages without allowing network access.
printf '%s\n' 'Testing Go Gin in an isolated candidate container...'
docker run --rm --network none --memory 384m --memory-swap 384m --cpus 0.5 --pids-limit 80 \
  --tmpfs /tmp:rw,nosuid,nodev,size=192m,uid=1000,gid=1000 \
  -e GOPROXY=off -e GOSUMDB=off -e GOTOOLCHAIN=local -e GOFLAGS=-mod=mod \
  -e GOCACHE=/tmp/go-cache --entrypoint sh cosmium-project-session-go:candidate -c \
  'mkdir -p /tmp/project && cd /tmp/project && printf "module example.org/test\n\ngo 1.21\n\nrequire github.com/gin-gonic/gin v1.10.1\n" > go.mod && printf "package main\nimport (\"fmt\"; \"github.com/gin-gonic/gin\")\nfunc main(){fmt.Println(gin.Version)}\n" > main.go && go run .'
printf '%s\n' 'Testing Rust serde_json in an isolated candidate container...'
docker run --rm --network none --memory 384m --memory-swap 384m --cpus 0.5 --pids-limit 80 \
  --tmpfs /tmp:rw,nosuid,nodev,size=192m,uid=1000,gid=1000 \
  -e CARGO_NET_OFFLINE=true -e CARGO_TARGET_DIR=/tmp/cargo-target \
  --entrypoint sh cosmium-project-session-rust:candidate -c \
  'mkdir -p /tmp/project/src && cd /tmp/project && printf "[package]\nname=\"test\"\nversion=\"0.1.0\"\nedition=\"2021\"\n[dependencies]\nserde_json=\"=1.0.140\"\n" > Cargo.toml && printf "fn main() { println!(\"{}\", serde_json::json!({\"ok\": true})); }\n" > src/main.rs && cargo run --offline'
printf '%s\n' 'Testing Rails loading in an isolated candidate container...'
docker run --rm --network none --memory 384m --memory-swap 384m --cpus 0.5 --pids-limit 80 \
  --entrypoint ruby cosmium-project-session-ruby:candidate -e 'require "rails"; puts Rails.version'
printf '%s\n' 'Candidate package smoke tests passed. No running services were changed.'
