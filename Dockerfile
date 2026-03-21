FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install
RUN apk add --no-cache netcat-openbsd

COPY . .
RUN chmod +x scripts/entrypoint.prod.sh scripts/entrypoint.dev.sh

RUN npm run build

EXPOSE 3000

ENTRYPOINT ["./scripts/entrypoint.prod.sh"]
CMD ["npm", "run", "start"]
