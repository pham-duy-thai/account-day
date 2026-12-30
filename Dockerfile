FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates postgresql-client && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json ./
RUN npm install --include=optional
COPY . .
RUN npm run build && mkdir -p /app/.local/backups && chown -R node:node /app/.local /app/.next
ENV NODE_ENV=production
USER node
EXPOSE 3000
CMD ["node","server.cjs","-H","0.0.0.0"]
