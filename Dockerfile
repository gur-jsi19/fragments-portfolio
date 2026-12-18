
# Stage 1: Install production dependencies
FROM node:24.7.0-bookworm-slim AS dependencies

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci --omit=dev && npm cache clean --force


# Stage 2: Create a smaller production image
FROM node:24.7.0-bookworm-slim

LABEL description="Fragments Node.js Microservice"

ENV NODE_ENV=production \
    PORT=8080 \
    NPM_CONFIG_LOGLEVEL=warn \
    NPM_CONFIG_COLOR=false

WORKDIR /app

# Copy only production dependencies
COPY --from=dependencies /app/node_modules ./node_modules

# Copy application files
COPY package.json package-lock.json ./
COPY ./src ./src

EXPOSE 8080

# JSON syntax for better signal handling
CMD ["npm", "start"]
