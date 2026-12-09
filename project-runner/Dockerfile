FROM node:24-alpine
RUN apk add --no-cache docker-cli
WORKDIR /app
COPY broker.cjs dependencies.cjs ./
COPY session/package.json session/requirements.txt ./session/
USER root
CMD ["node", "broker.cjs"]
