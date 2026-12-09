# Build this optional image after cosmium-project-session:local.
ARG BASE_IMAGE=cosmium-project-session:local
FROM ${BASE_IMAGE}
USER root
RUN apk add --no-cache go
# A controlled cache, prepared during image build, not by user projects.
ENV GOMODCACHE=/opt/go-modules
RUN mkdir -p /tmp/preload && cd /tmp/preload && go mod init cosmium/preload \
    && go get github.com/gin-gonic/gin@v1.10.1 && rm -rf /tmp/preload
USER node
