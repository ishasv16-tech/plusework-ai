FROM node:22-alpine AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --fetch-retries=5 --fetch-retry-mintimeout=20000 --fetch-retry-maxtimeout=120000

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=dependencies /app/node_modules ./node_modules
COPY package.json ./
COPY config ./config
COPY routes ./routes
COPY sockets ./sockets
COPY src ./src
RUN mkdir -p /app/uploads/task-attachments && chown -R node:node /app
USER node
EXPOSE 3000
CMD ["node", "src/server.js"]
