# API con JSON Server. Se construye desde la raíz para incluir "compartido".
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY tsconfig.json ./
COPY compartido ./compartido
COPY api ./api
EXPOSE 3000
CMD ["npm", "run", "api"]
