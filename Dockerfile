# TestZen for real cloud hosting (Render, Railway, Fly.io, any VPS). Includes Python, C, C++ and Java so every coding language works.
FROM node:20-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 gcc g++ default-jdk-headless ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
# data.json, photos and certificates are kept on a persistent disk mounted at /data
ENV NODE_ENV=production DATA_DIR=/data ACCESS=public ADMIN_REMOTE=1
VOLUME /data
EXPOSE 3000
CMD ["node","server.js"]
