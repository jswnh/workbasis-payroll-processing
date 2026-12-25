FROM node:24-alpine AS base
WORKDIR /app
COPY package*.json ./

FROM base AS development
RUN npm install
RUN sha256sum package.json package-lock.json | sha256sum | cut -d' ' -f1 > node_modules/.package-files-hash
COPY . .
EXPOSE 3001
CMD ["sh", "./scripts/ensure-deps.sh"]

FROM base AS build
RUN npm install
COPY . .
RUN npm run build

FROM node:24-alpine AS production
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY --from=build /app/dist ./dist
EXPOSE 3001
CMD ["node", "--env-file-if-exists=.env", "dist/main.js"]
