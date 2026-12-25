# GENTS Storefront + AI Concierge Frontend

Next.js 16 workspace application. This project uses the direct GENTS API contract:

- `GET {NEXT_PUBLIC_API_BASE_URL}/health`
- `POST {NEXT_PUBLIC_API_BASE_URL}/chat`
- Request: `{ "query": "hi", "thread_id": null }`
- Response: `{ "Answer": "...", "Thread_Id": "...", "Products": [] }`

The frontend does not expect `Task_ID`, does not poll `/result/{id}`, and does not require Celery or Redis.

## Vercel

1. Import the repository with the workspace root (the folder containing the root `package.json` and `vercel.json`).
2. Keep the Vercel Root Directory at the monorepo root, not the `frontend` subfolder.
3. Add `NEXT_PUBLIC_API_BASE_URL=https://<your-railway-service>.up.railway.app` for Production, Preview and Development as appropriate.
4. Redeploy after changing the environment variable; `NEXT_PUBLIC_` values are embedded at build time.

## Local development

```bash
npm install
npm run dev
```

The frontend demo catalogue is generated from the supplied backend `products.json` and stored at `src/data/products.json`. The backend has its own copy because the two deployments are separate.

The product catalogue is a curated demo snapshot, not live inventory. Demo bag totals and rewards are previews only; the official Shopify checkout confirms final prices, stock and reward application.
