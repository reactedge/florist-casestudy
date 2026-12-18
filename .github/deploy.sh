#!/usr/bin/env bash
# Run from the deployment directory. Each service owns its private .env.
set -euo pipefail

cd nextjs-frontend
frontend_port=$(node --env-file=.env -p 'process.env.PORT || 3000')
node --env-file=.env -e 'if (!process.env.NEXT_PUBLIC_CLOUDFLARE_KEY) throw Error("Set NEXT_PUBLIC_CLOUDFLARE_KEY")'
pnpm install --frozen-lockfile
pnpm run build

cd ../contact-api
api_port=$(node --env-file=.env -p 'process.env.PORT || 8001')
prefix=$(node --env-file=.env -p 'process.env.SERVICE_PREFIX ?? "/service"')
npm ci --include=dev
pm2 startOrRestart ecosystem.config.cjs --update-env
curl --fail --silent --show-error --retry 8 --retry-connrefused --retry-delay 2 \
  "http://127.0.0.1:$api_port$prefix/status"

cd ../nextjs-frontend
PORT="$frontend_port" pm2 startOrRestart ecosystem.config.cjs --update-env
curl --fail --silent --show-error --retry 8 --retry-connrefused --retry-delay 2 \
  "http://127.0.0.1:$frontend_port/contact" --output /dev/null
pm2 save
