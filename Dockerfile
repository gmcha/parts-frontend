# ──── Build stage (Vite) ────
FROM node:22-alpine AS build
WORKDIR /app
ENV HUSKY=0
COPY package*.json ./
RUN npm ci
COPY . .
# Vite 는 빌드 타임에 env 를 정적으로 박는다 → build-arg 로 주입
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ARG VITE_ITEM_API_BASE_URL
ENV VITE_ITEM_API_BASE_URL=$VITE_ITEM_API_BASE_URL
RUN npm run build

# ──── Runtime stage (nginx) ────
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
