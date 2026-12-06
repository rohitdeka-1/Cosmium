FROM node:24-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Provide a dummy DATABASE_URL only for prisma generate during image build
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" npx prisma generate

EXPOSE 8080

CMD ["sh", "-c", "npx prisma db push && node src/server.ts"]
