# Этап 1: Node.js устанавливает зависимости и собирает React в папку dist.
FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Запросы идут на тот же адрес, с которого открыли табличку.
ARG VITE_ROOM_ID=313
ARG VITE_SCHEDULE_URL_TEMPLATE=""
ENV VITE_API_URL=/ \
    VITE_DATA_SOURCE=api \
    VITE_ROOM_ID=${VITE_ROOM_ID} \
    VITE_SCHEDULE_URL_TEMPLATE=${VITE_SCHEDULE_URL_TEMPLATE}

RUN npm run build

# Этап 2: nginx отдаёт готовые файлы. Node.js здесь уже не нужен.
FROM nginx:1.28-alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
