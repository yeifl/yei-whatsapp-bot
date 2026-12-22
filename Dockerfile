FROM node:22-bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg fonts-dejavu-core ca-certificates git \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json ./
COPY scripts/patch-baileys.mjs ./scripts/patch-baileys.mjs
RUN npm install --omit=dev

COPY . .
RUN mkdir -p storage/creds storage/store storage/temp

ENV NODE_ENV=production

CMD ["npm", "start"]
