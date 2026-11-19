FROM node:26.13.1-alpine AS build
WORKDIR /homepage
COPY package.json package-lock.json .npmrc ./
RUN npm ci --ignore-scripts
COPY . .
ARG BUILD_REV=local
ARG SITE_URL=
ENV SITE_URL=${SITE_URL}
ENV BUILD_REV=${BUILD_REV}
RUN npm run build

FROM nginx:alpine
COPY --from=build /homepage/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 2025
CMD ["nginx", "-g", "daemon off;"]
