# ClipQuick backend — Node (API+Remotion) + Python (motor de áudio) + FFmpeg.
FROM node:20-bookworm

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 python3-pip ffmpeg \
    libnss3 libnspr4 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 \
    libxkbcommon0 libxcomposite1 libxdamage1 libxrandr2 libgbm1 \
    libasound2 libpango-1.0 libcairo2 libxfixes3 libx11-6 libxcb1 \
    libxext6 libxi6 libxtst6 libglib2.0-0 fonts-liberation \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY audio/requirements.txt audio/requirements.txt
RUN pip3 install --break-system-packages -r audio/requirements.txt

COPY . .

# Chrome Headless Shell do Remotion: baixa no build quando a rede permite;
# em runtime o renderer tenta novamente se a imagem não trouxer o binário.
RUN npx remotion browser ensure || true

ENV NODE_ENV=production \
    PORT=4100 \
    CLIPQUICK_AUDIO_PYTHON=python3

EXPOSE 4100
RUN chmod +x docker-entrypoint.sh
CMD ["./docker-entrypoint.sh"]
