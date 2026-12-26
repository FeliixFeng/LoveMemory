# Pure runtime image — all compilation (npm ci / prisma generate / next build)
# runs in GitHub Actions inside node:20-alpine and is synced into ./runtime.
# Zero CPU/memory build pressure on the 2-core 1.8Gi production host.
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

COPY runtime/standalone ./
COPY runtime/static ./.next/static
COPY runtime/public ./public
COPY runtime/prisma ./prisma
COPY runtime/prisma-client ./node_modules/.prisma

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "server.js"]
