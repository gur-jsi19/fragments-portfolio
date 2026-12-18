
# Stage 1: Build the frontend
FROM node:24-bookworm-slim AS build

WORKDIR /app

# Install dependencies
COPY package.json package-lock.json ./
RUN npm ci

# Copy application files
COPY . .

# Environment variables needed by Parcel
ARG API_URL
ARG AWS_COGNITO_POOL_ID
ARG AWS_COGNITO_CLIENT_ID
ARG OAUTH_SIGN_IN_REDIRECT_URL

ENV API_URL=${API_URL} \
    AWS_COGNITO_POOL_ID=${AWS_COGNITO_POOL_ID} \
    AWS_COGNITO_CLIENT_ID=${AWS_COGNITO_CLIENT_ID} \
    OAUTH_SIGN_IN_REDIRECT_URL=${OAUTH_SIGN_IN_REDIRECT_URL}

# Build the production frontend
RUN npx parcel build index.html --dist-dir dist --public-url /

# Stage 2: Serve using Nginx
FROM nginx:stable-alpine

# Copy production files only
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
