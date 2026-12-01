FROM node:22.23.5-alpine3.24 AS lock
WORKDIR /app
COPY package.json ./
RUN npm install --package-lock-only --ignore-scripts --no-audit --no-fund

FROM scratch AS lockfile
COPY --from=lock /app/package-lock.json /

FROM node:22.23.5-alpine3.24 AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM dependencies AS sources
COPY tsconfig.json vite.config.ts index.html ./
COPY src ./src
COPY --from=brand marca-digital/svg/udistrital-color.svg brand/marca-digital/svg/
COPY --from=brand fuentes/Montserrat-SemiBold.ttf fuentes/Montserrat-Bold.ttf fuentes/Lato-Regular.ttf fuentes/Lato-Bold.ttf fuentes/OFL-Montserrat.txt fuentes/OFL-Lato.txt public/fonts/

FROM sources AS test
COPY tests ./tests
RUN npm run typecheck && npm test

FROM sources AS build
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.31.7-alpine AS runtime
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
USER root
RUN rm /usr/share/nginx/html/50x.html /usr/share/nginx/html/index.html
COPY --from=build /app/dist /usr/share/nginx/html
ENV PORT=4101 \
    S3_PUBLIC_ENDPOINT="" \
    NGINX_ENVSUBST_FILTER="^(PORT|S3_PUBLIC_ENDPOINT)$"
USER 101
EXPOSE 4101
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/health" || exit 1
