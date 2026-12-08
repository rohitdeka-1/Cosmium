FROM alpine:3.22
RUN apk add --no-cache openssh-client
ARG TUNNEL_UID=1000
ARG TUNNEL_GID=1000
RUN addgroup -g "$TUNNEL_GID" -S tunnel && adduser -u "$TUNNEL_UID" -S -D -H -G tunnel tunnel
COPY entrypoint.sh /entrypoint.sh
RUN chmod 0555 /entrypoint.sh
USER tunnel
ENTRYPOINT ["/entrypoint.sh"]
