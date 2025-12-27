FROM node:22-slim

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

# Expose port
EXPOSE 5173

# Start command (host=0.0.0.0 is needed for Docker)
CMD ["npm", "run", "dev", "--", "--host"]
