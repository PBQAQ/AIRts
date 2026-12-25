FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund \
    && npm cache clean --force \
    && mkdir -m 700 /data && chown node:node /data
COPY server.js atlas.js codec.js common.js land.js replication.js release.js index.server.html ./
COPY sim/*.js ./sim/
COPY sdk/strategy.json ./sdk/
USER node
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 WORLD_DIR=/data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD ["node","-e","fetch('http://127.0.0.1:3000/health').then(response=>process.exit(response.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node","server.js"]
