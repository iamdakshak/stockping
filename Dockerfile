FROM node:22-slim

WORKDIR /app

COPY package*.json ./
COPY client/package*.json ./client/

RUN npm install --omit=dev
RUN cd client && npm install

COPY . .

RUN cd client && npm run build

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["node", "server.js"]
