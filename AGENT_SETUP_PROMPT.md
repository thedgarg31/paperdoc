# PaperDoc — AI agent setup prompts

Copy **one** of the prompts below into Cursor / Claude / Copilot / etc. after cloning this repo. The agent should run commands, not only describe them.

Clone URL:

```bash
git clone https://github.com/thedgarg31/paperdoc.git
cd paperdoc
```

Live production app (already deployed): **https://paperdoc-mh.onrender.com**  
Details: `LIVE.md`

---

## Prompt A — Local live stack with Docker (recommended)

```
You are setting up PaperDoc from this cloned repository.

Goal: run a fully working local live stack and open the research dashboard.

Do this yourself with shell commands:

1. Confirm Docker Desktop / Docker daemon is running. If not, tell me to start it, then wait until `docker info` works.
2. From the repo root, copy env if missing: `cp .env.example .env` (or PowerShell Copy-Item).
3. Run: `docker compose up -d --build`
4. Wait until these succeed (retry for up to 2 minutes):
   - http://localhost:8000/health
   - http://localhost:3001/api/v1/health
   - http://localhost:3001/api/v1/fuzzy/default-rulebook
   - http://localhost:5173
5. Report the live URL: http://localhost:5173
6. If a port conflicts, adjust docker-compose.yml ports and retry.
7. Do not invent missing CSV files — synthetic fixture in data/fixtures/ is enough.

Stop with: docker compose down
```

---

## Prompt B — Local without Docker (Node + Python + Mongo)

```
You are setting up PaperDoc without Docker from this cloned repository.

1. Copy `.env.example` to `.env`.
2. Ensure MongoDB is reachable at mongodb://localhost:27017/paperdoc (start a local Mongo or `docker run -d -p 27017:27017 --name paperdoc-mongo mongo:7`). Mongo is optional for Fuzzy Engine; required for experiment persistence.
3. `npm install` at repo root.
4. Create Python venv in ml-service, install requirements.txt.
5. Start three processes:
   - ml-service: `uvicorn app.main:app --reload --host 0.0.0.0 --port 8000`
   - backend: `npm run dev -w backend`
   - frontend: `npm run dev -w frontend`
6. Verify:
   - http://localhost:8000/health
   - http://localhost:3001/api/v1/health
   - http://localhost:3001/api/v1/fuzzy/default-rulebook
   - http://localhost:5173
7. Open Fuzzy Engine at http://localhost:5173/fuzzy and confirm the default rulebook loads.

If Fuzzy says "Start the backend", the API or ML service is down — fix that first.
```

---

## Prompt C — Deploy / repair Render live deployment

```
You are repairing or redeploying PaperDoc on Render for repo https://github.com/thedgarg31/paperdoc.

Read LIVE.md and RENDER_DEPLOY.md first.

Rules:
- Never use https://paperdoc.onrender.com — that subdomain is an unrelated PDF demo with dead # links.
- Use unique names: paperdoc-mh (frontend), paperdoc-mh-api (API), paperdoc-mh-ml (ML).
- Frontend must be built with VITE_API_BASE_URL=https://paperdoc-mh-api.onrender.com/api/v1
- Static site needs SPA rewrite: /* → /index.html
- API build must install TypeScript types: `npm install --include=dev && npm run build`
- API can start without Mongo; /api/v1/health/ready is ready when ML is ok.
- API root `/` must return JSON status (not Express "Cannot GET /").
- CORS_ORIGIN must include https://paperdoc-mh.onrender.com

Tasks:
1. Ensure ML + API + static frontend services exist and are live.
2. Verify fuzzy: GET https://paperdoc-mh-api.onrender.com/api/v1/fuzzy/default-rulebook
3. Verify app: https://paperdoc-mh.onrender.com/fuzzy loads a rulebook.
4. Push any code/docs fixes to GitHub main.
5. Report the three live URLs.
```

---

## Prompt D — Verify production after clone (no redeploy)

```
Do not redeploy. Only verify the existing PaperDoc production deployment documented in LIVE.md.

Check:
1. https://paperdoc-mh.onrender.com returns the React app
2. https://paperdoc-mh-api.onrender.com/ returns JSON status (not Cannot GET /)
3. https://paperdoc-mh-api.onrender.com/api/v1/health/ready has ready=true and ml=ok
4. https://paperdoc-mh-api.onrender.com/api/v1/fuzzy/default-rulebook returns membershipFunctions
5. Warn if https://paperdoc.onrender.com is opened — wrong site

Print a short pass/fail table.
```

---

## What “working” means

| Check | Expected |
|-------|----------|
| Frontend home | Dashboard with sidebar navigation |
| `/fuzzy` | Default rulebook charts load (not “Start the backend”) |
| API `/` | JSON with `status: ok` and frontend link |
| API ready | `ready: true`, `ml: ok` |
| Cold start | First hit after sleep may take ~30–60s on Render free tier |

---

## Related files

| File | Purpose |
|------|---------|
| `LIVE.md` | Current production URLs and env |
| `RENDER_DEPLOY.md` | Manual Render dashboard steps |
| `render.yaml` | Blueprint (IaC) |
| `docs/DEPLOYMENT.md` | Local + Docker + cloud overview |
| `docs/TROUBLESHOOTING.md` | Common failures |
| `.env.example` | Local env template |
