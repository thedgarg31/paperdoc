# PaperDoc — One-Prompt Live Server Setup

Copy the prompt below into any AI agent (Cursor, Kiro, GitHub Copilot, Claude, etc.) after cloning the repo. It will start the entire project on a live server with zero manual steps.

---

## The prompt

```
I have cloned the PaperDoc repository. Please do the following to run it on a live server:

1. Check if Docker Desktop is running. If not, start it and wait for it to be ready.
2. From the repo root, run: docker-compose up -d --build
3. Wait for all 4 containers to be healthy (mongodb, ml-service, backend, frontend).
4. Verify the services by hitting these URLs:
   - http://localhost:8000/health  (ML service)
   - http://localhost:3001/api/v1/health  (Backend API)
   - http://localhost:5173  (Frontend)
5. Report the live URLs once everything is up.

The app will be live at http://localhost:5173
```

---

## What gets started

| Container | Port | Purpose |
|-----------|------|---------|
| MongoDB | 27017 | Experiment persistence |
| ML service (FastAPI) | 8000 | NumPy teacher, fuzzy engine, NSGA-II, PDF |
| Backend (Express) | 3001 | REST API, Zod validation, Swagger |
| Frontend (React/nginx) | 5173 | Research dashboard |

---

## Manual quick-start (if Docker is already running)

```bash
# From repo root — one command
docker-compose up -d --build

# Then open
http://localhost:5173
```

---

## Stop everything

```bash
docker-compose down
```

---

## Prerequisites

- Docker Desktop installed and running
- Git (to clone the repo)
- That's it — no Node.js, Python, or MongoDB install needed

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Port 5173 in use | Change `5173:80` to `3000:80` in docker-compose.yml |
| Port 3001 in use | Change `3001:3001` to `3002:3001` and update CORS_ORIGIN |
| Docker daemon not running | Start Docker Desktop and wait ~30 seconds |
| Container exits immediately | Run `docker-compose logs backend` or `docker-compose logs ml-service` |

---

## Dataset note

The synthetic fixture (`data/fixtures/synthetic_maternal.csv`) is included — the app works immediately without any additional data. For real experimental results, download the [Maternal Health Risk Dataset](https://archive.ics.uci.edu/dataset/863/maternal+health+risk) and place it at `data/Maternal Health Risk Data Set.csv`, then restart with `docker-compose restart ml-service`.
