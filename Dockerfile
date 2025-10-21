# Simple Dockerfile for SQLi demo
FROM node:20-slim

WORKDIR /app

# Install dependencies first
COPY package.json package-lock.json* ./
RUN npm install --only=production && npm cache clean --force

# Copy the rest
COPY . .

ENV NODE_ENV=production
ENV PORT=3000
# In container, listen on all interfaces; docker-compose will bind to 127.0.0.1 on the host
ENV HOST=0.0.0.0

EXPOSE 3000

CMD ["sh", "-c", "npm run seed && npm start"]
