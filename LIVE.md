# PaperDoc — Live deployment info

Last updated: 2026-11-04

---

## Production URLs (Render)

| Role | URL | Notes |
|------|-----|--------|
| **Frontend (use this)** | https://paperdoc-mh.onrender.com | Maternal Health AI dashboard |
| Fuzzy Engine page | https://paperdoc-mh.onrender.com/fuzzy | Loads default rulebook via API |
| Backend API | https://paperdoc-mh-api.onrender.com | JSON API — not a website |
| API health | https://paperdoc-mh-api.onrender.com/api/v1/health | `{ status: ok }` |
| API ready | https://paperdoc-mh-api.onrender.com/api/v1/health/ready | Ready when ML is up |
| Swagger UI | https://paperdoc-mh-api.onrender.com/api/v1/docs/ui | Interactive docs |
| ML service | https://paperdoc-mh-ml.onrender.com | FastAPI (fuzzy, teacher, NSGA-II) |
| ML health | https://paperdoc-mh-ml.onrender.com/health | `{ status: ok }` |

**Alternate static mirror (GitHub Pages):** https://thedgarg31.github.io/paperdoc-live/

---

## Important: wrong URL trap

`https://paperdoc.onrender.com` is **not** this project. It is an unrelated PDF marketing demo where every button is `href="#"`. Do not use it.

Always open **https://paperdoc-mh.onrender.com**.

---

## Render services (workspace)

| Service name | Type | Repo / branch | Root |
|--------------|------|---------------|------|
| `paperdoc-mh` | Static site | `thedgarg31/paperdoc-live` → `render` | `.` (prebuilt `dist`) |
| `paperdoc-mh-api` | Web (Node) | `thedgarg31/paperdoc` → `main` | `backend` |
| `paperdoc-mh-ml` | Web (Python) | `thedgarg31/paperdoc` → `main` | `ml-service` |

Blueprint file in this repo: `render.yaml`  
Step-by-step guide: `RENDER_DEPLOY.md`

---

## Environment (production)

Frontend is built with:

```text
VITE_API_BASE_URL=https://paperdoc-mh-api.onrender.com/api/v1
```

API env:

```text
ML_SERVICE_URL=https://paperdoc-mh-ml.onrender.com
CORS_ORIGIN=https://paperdoc-mh.onrender.com,https://thedgarg31.github.io,http://localhost:5173
MONGODB_URI=<optional — API starts without Mongo; persistence endpoints need it>
```

ML env:

```text
PAPERDOC_DATA_DIR=/opt/render/project/src/data
PAPERDOC_ARTIFACTS_DIR=/opt/render/project/src/artifacts
PYTHON_VERSION=3.11.0
```

---

## Free-tier cold starts

Render free services sleep after ~15 minutes idle. The first request after sleep can take 30–60 seconds. Refresh once if Fuzzy Engine says the backend is unavailable.

---

## Redeploy frontend after API URL changes

```bash
cd frontend
# Windows PowerShell
$env:BASE_PATH="/"
$env:VITE_API_BASE_URL="https://paperdoc-mh-api.onrender.com/api/v1"
npm run build
# Publish dist/ to paperdoc-live branch `render` (or update the static site source)
```

See `AGENT_SETUP_PROMPT.md` for a full AI-agent prompt that does local or cloud setup.
