FROM oven/bun:1-alpine

WORKDIR /app

COPY package.json ./
RUN bun install --production

COPY tsconfig.json ./
COPY backend ./backend
RUN rm -f /app/backend/.env /app/backend/.env.* && mkdir -p /app/backend/data

ENV NODE_ENV=production
EXPOSE 3000

CMD ["bun", "run", "backend/server.ts"]
