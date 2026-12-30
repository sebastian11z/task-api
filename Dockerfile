FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY app.js auth.js auth-client.js repository.js openapi.json ./
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "app.js"]