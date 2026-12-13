# MangaBox Worker

Cloudflare Worker proxy for the MangaBox V1 frontend.

## Routes
- `/` or `/health` — health check
- `/manga` — MangaDex manga search/list endpoint
- `/manga/:id` — manga details
- `/manga/:id/feed` — chapter feed
- `/at-home/server/:chapterId` — chapter image-server metadata
- `/statistics/manga` — MangaDex manga statistics
- `/author` — MangaDex author endpoint

CORS is enabled for browser requests. Only the routes above are proxied.

## Deploy
This repository is configured for Cloudflare Workers Builds:
- Worker name: `mangabox-api-v1`
- Entry point: `src/index.js`
- Config: `wrangler.toml`

Connect this GitHub repository from Cloudflare Dashboard → Workers & Pages → Create application → GitHub, then select this repository and deploy.

After deployment, use the Worker URL in MangaBox settings, for example:
`https://mangabox-api-v1.<your-subdomain>.workers.dev`

Test `/health` first, then `/manga?limit=1`.
