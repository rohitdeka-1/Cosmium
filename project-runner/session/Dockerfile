FROM node:24-alpine
RUN apk add --no-cache redis
WORKDIR /opt/runner
COPY package.json ./
RUN npm install --ignore-scripts --no-audit --no-fund
COPY write-files.cjs request.cjs ./
USER node
CMD ["node", "-e", "setInterval(() => {}, 1000000)"]
