# Build stage
FROM node:24-alpine AS build
WORKDIR /build

# Install dependencies first to leverage layer caching
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

# Backend base URL, baked in at build time by Vite
ARG VITE_API_URL=http://localhost:8080/api
ENV VITE_API_URL=$VITE_API_URL

# Copy the rest of the source and build
COPY . .
RUN npm run build

# Runtime stage
FROM nginx:1.29-alpine
COPY --from=build /build/dist /usr/share/nginx/html
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
EXPOSE 80