# Scam Shield Frontend

Scam Shield is a premium dark-first fintech security interface for explainable transaction risk intelligence. It provides a responsive Overview dashboard, a real FastAPI-powered payment scoring flow, a transaction monitor with clearly labelled local simulation fallback, model performance views, and a visual explanation of the fraud-detection pipeline.

## Stack

The frontend uses React, Vite, TypeScript, Recharts, Framer Motion, and Lucide React. It integrates with an existing FastAPI backend and does not include or modify the backend or trained ML model.

## Local setup

Install dependencies and start the Vite development server:

```bash
pnpm install
pnpm dev
```

The app runs on port `3000` by default. A production build can be created with:

```bash
pnpm build
```

The repository also includes `package-lock.json` for npm-based environments. `pnpm-lock.yaml` remains the canonical lockfile for the project’s configured pnpm workflow.

## API configuration

Copy `.env.example` to `.env` when running the FastAPI service locally:

```bash
VITE_API_BASE_URL=http://127.0.0.1:8000
```

The frontend calls these existing endpoints when available:

- `GET /api/health`
- `POST /api/score`
- `GET /api/metrics` (optional)
- `GET /api/threshold-curve` (optional)
- `GET /api/stream` (optional)

Missing optional endpoints are represented with unavailable states. The UI does not fabricate backend metrics, explanations, or successful score responses. When the stream endpoint is unavailable, the Transaction Monitor explicitly labels its local rows as simulation data.

## Project structure

- `src/components/layout/` — application shell and navigation
- `src/components/ui.tsx` — reusable visual primitives
- `src/pages/` — the five product pages
- `src/services/api.ts` — centralized typed FastAPI client
- `src/types.ts` — shared API and UI types
- `public/manus-routes.json` — route manifest for the managed preview

## Security and repository hygiene

`.env`, API keys, secrets, `node_modules`, `dist`, TypeScript build caches, and generated Vite config artifacts are excluded by `.gitignore`. Only `.env.example` is committed, containing the local API base URL placeholder.
