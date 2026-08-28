FROM node:24.20.0-alpine AS build
WORKDIR /homepage
RUN npm cache clean --force
COPY . .
RUN npm install
RUN npm run build


FROM nginx:alpine AS nginx
COPY --from=build /homepage/dist/homepage/browser /usr/share/nginx/html
COPY /nginx.conf  /etc/nginx/conf.d/default.conf
EXPOSE 2025
CMD ["nginx", "-g", "daemon off;"]
    