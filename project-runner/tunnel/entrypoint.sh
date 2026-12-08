#!/bin/sh
set -eu
: "${PROJECT_RUNNER_SSH_HOST:?Set PROJECT_RUNNER_SSH_HOST}"
: "${PROJECT_RUNNER_SSH_USER:?Set PROJECT_RUNNER_SSH_USER}"
exec ssh -N \
  -i /run/cosmium-tunnel/key \
  -o BatchMode=yes \
  -o StrictHostKeyChecking=yes \
  -o UserKnownHostsFile=/run/cosmium-tunnel/known_hosts \
  -o ExitOnForwardFailure=yes \
  -o ServerAliveInterval=15 \
  -o ServerAliveCountMax=3 \
  -L 0.0.0.0:18091:127.0.0.1:8091 \
  "${PROJECT_RUNNER_SSH_USER}@${PROJECT_RUNNER_SSH_HOST}"
