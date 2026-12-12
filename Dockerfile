# Etapa 1 (Build): compila la aplicación Angular
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Etapa 2 (Servidor web): solo los archivos estáticos sobre Nginx
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/farmastock/browser /usr/share/nginx/html
EXPOSE 80
