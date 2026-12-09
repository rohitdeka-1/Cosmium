FROM node:24-alpine
RUN apk add --no-cache redis
WORKDIR /opt/runner
COPY package.json ./
RUN npm install --ignore-scripts --no-audit --no-fund \
    && node -e "for (const name of Object.keys(require('./package.json').dependencies)) { if (name !== 'tsx') require(name); } console.log('Project packages loaded successfully')" \
    && ./node_modules/.bin/tsx --version
COPY write-files.cjs request.cjs ./
USER node
CMD ["node", "-e", "setInterval(() => {}, 1000000)"]
