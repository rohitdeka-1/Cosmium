FROM node:24-alpine
RUN apk add --no-cache redis python3 py3-pip
WORKDIR /opt/runner
COPY package.json ./
RUN npm install --ignore-scripts --no-audit --no-fund \
    && node -e "for (const name of Object.keys(require('./package.json').dependencies)) { if (name !== 'tsx') require(name); } console.log('Project packages loaded successfully')" \
    && ./node_modules/.bin/tsx --version
# Install a curated set at build time, never from user-supplied requirements.
COPY requirements.txt ./
RUN python3 -m venv /opt/python \
    && /opt/python/bin/pip install --no-cache-dir -r requirements.txt \
    && /opt/python/bin/python -c "import flask, requests, redis, dotenv; print('Python packages loaded successfully')"
COPY write-files.cjs request.cjs ./
USER node
CMD ["node", "-e", "setInterval(() => {}, 1000000)"]
