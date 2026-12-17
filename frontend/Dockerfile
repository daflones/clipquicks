# ClipQuick frontend — build Vite + servidor estático com proxy interno para a API.
FROM node:20-bookworm AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-bookworm
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY server.mjs ./server.mjs
ENV NODE_ENV=production \
    PORT=3000 \
    BACKEND_INTERNAL_URL=http://localhost:4100
EXPOSE 3000
CMD ["node", "server.mjs"]
