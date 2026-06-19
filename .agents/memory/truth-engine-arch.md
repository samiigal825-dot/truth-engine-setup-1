---
name: TruthEngine architecture
description: Key decisions and gotchas for the TruthEngine search app setup in this workspace
---

## Core principle
TruthEngine is NOT AI-based. It uses DuckDuckGo Instant Answer API + Wikipedia + DDG HTML scraping. Never add AI calls to search pipeline without user permission.

## Package locations
- Frontend: `artifacts/truth-engine/` (react-vite, port 24793, previewPath="/")
- Search backend: `artifacts/api-server/src/routes/search.ts`
- Routes registered in: `artifacts/api-server/src/routes/index.ts`

## JSX convention
All truth-engine components are `.jsx` (not `.tsx`) — intentional, don't convert.

## Extra dependencies
- `firebase` and `echarts-for-react` are `dependencies` (not devDependencies) in the truth-engine package.json
- Firebase is optional — app falls back to local session auth when no Firebase env vars are set.

## CSS
- `truthengine.css` has its own full design system (--bg-app, --accent, etc.)
- Imported BEFORE `index.css` in main.tsx
- App uses dark theme by default; light mode via `html.light` class

## Search routes
- `GET /api/search/quick` — fast, DDG + Wikipedia parallel
- `GET /api/search/deep` — multi-query, scrapes top URLs
- `GET /api/scrape` — scrape any URL

**Why:** User pulled from GitHub repo samiigal825-dot/truth-engine and wanted it set up as-is.
