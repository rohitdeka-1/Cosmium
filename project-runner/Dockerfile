FROM node:24-alpine
RUN apk add --no-cache docker-cli
WORKDIR /app
COPY broker.cjs ./
USER root
CMD ["node", "broker.cjs"]
