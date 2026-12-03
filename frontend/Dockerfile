# Stage 1: Build React production bundle
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json .npmrc ./
RUN npm ci --legacy-peer-deps

COPY public ./public
COPY src ./src
COPY tailwind.config.js postcss.config.js ./

ARG REACT_APP_API_URL=/api
ENV REACT_APP_API_URL=${REACT_APP_API_URL}
ENV CI=true

RUN npm run build

# Stage 2: Serve via lightweight Nginx
FROM nginx:1.27-alpine

COPY --from=builder /app/build /usr/share/nginx/html
ENV BACKEND_HOST=backend
ENV NGINX_ENVSUBST_FILTER=BACKEND_HOST

COPY nginx.conf.template /etc/nginx/templates/default.conf.template

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/nginx-health || exit 1

CMD ["nginx", "-g", "daemon off;"]
