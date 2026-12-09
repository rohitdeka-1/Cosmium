ARG BASE_IMAGE=cosmium-project-session:local
FROM ${BASE_IMAGE}
USER root
RUN apk add --no-cache rust cargo build-base
# Preload a small, fixed crate set; project sessions run Cargo offline.
ENV CARGO_HOME=/opt/cargo
RUN mkdir -p /tmp/preload/src && printf '[package]\nname="preload"\nversion="0.1.0"\nedition="2021"\n[dependencies]\nserde={version="=1.0.219",features=["derive"]}\nserde_json="=1.0.140"\n' > /tmp/preload/Cargo.toml \
    && printf 'fn main() {}\n' > /tmp/preload/src/main.rs \
    && cd /tmp/preload && cargo fetch && rm -rf /tmp/preload
USER node
