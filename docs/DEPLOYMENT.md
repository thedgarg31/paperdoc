# Deployment

Local development, Docker, and Render cloud deployment for PaperDoc.

**Production app:** https://paperdoc-mh.onrender.com  
**Service map:** [`../LIVE.md`](../LIVE.md) · **Render steps:** [`../RENDER_DEPLOY.md`](../RENDER_DEPLOY.md) · **AI prompts:** [`../AGENT_SETUP_PROMPT.md`](../AGENT_SETUP_PROMPT.md)

---

## Local development (recommended for this prototype)

### Requirements

- Node.js 20+
- Python 3.11+
- MongoDB 7 (local instance or Docker) — optional for Fuzzy Engine only
- Git

### Steps

```bash
# 1. Clone
git clone https://github.com/thedgarg31/paperdoc.git
cd paperdoc

# 2. Configure environment
cp .env.example .env
# Edit .env if your MongoDB port or URL differs

# 3. Install dependencies
npm install              # installs frontend + backend workspaces

cd ml-service
python -m venv .venv
.venv\Scripts\activate   # Windows
# source .venv/bin/activate  # Linux/macOS
pip install -r requirements.txt
cd ..

# 4. Place dataset
# Download from https://archive.ics.uci.edu/dataset/863/maternal+health+risk
# Place CSV at: data/Maternal Health Risk Data Set.csv

# 5. Start MongoDB
# If using Docker: docker run -d -p 27017:27017 mongo:7

# 6. Start services (three terminals)
# ML service:
cd ml-service && uvicorn app.main:app --reload --port 8000

# Backend:
npm run dev -w backend

# Frontend:
npm run dev -w frontend
```

---

## Docker Compose

```bash
docker compose up -d --build
```

Starts MongoDB, ML service, Express API, and the frontend (nginx on port 5173).

Open http://localhost:5173 — Fuzzy Engine should load without extra setup.

See `docker-compose.yml` for service configuration.

---

## Render (production)

| Service | URL |
|---------|-----|
| Frontend | https://paperdoc-mh.onrender.com |
| API | https://paperdoc-mh-api.onrender.com |
| ML | https://paperdoc-mh-ml.onrender.com |

Do **not** deploy as bare name `paperdoc` — that Render subdomain is taken by an unrelated demo.

1. Follow `RENDER_DEPLOY.md` or apply `render.yaml` as a Blueprint.
2. Set frontend `VITE_API_BASE_URL` to the API `/api/v1` URL at **build** time.
3. Set API `ML_SERVICE_URL` and `CORS_ORIGIN` to the live frontend origin(s).
4. API build command: `npm install --include=dev && npm run build`
5. Static site rewrite: `/*` → `/index.html`

MongoDB Atlas is optional. Without it, fuzzy/teacher/evolution still work via the ML service; experiment history endpoints will not persist.

---

## Environment variables

See `.env.example` for all variables. Key values:

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | 3001 | Express port |
| `MONGODB_URI` | `mongodb://localhost:27017/paperdoc` | MongoDB connection |
| `ML_SERVICE_URL` | `http://localhost:8000` | Python service URL |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed CORS origin |
| `VITE_API_BASE_URL` | `http://localhost:3001/api/v1` | Frontend API base |
| `PAPERDOC_DATA_DIR` | `../data` | Path to CSV directory |
| `PAPERDOC_ARTIFACTS_DIR` | `../artifacts` | Path to generated artifacts |

---

## Production considerations

This project is an academic prototype. For any real deployment:

1. Use HTTPS with a valid certificate.
2. Store MongoDB credentials in a secret manager, not in `.env`.
3. Run the ML service behind a proper process manager (gunicorn, supervisor).
4. Add authentication to protect experiment endpoints.
5. Conduct a full clinical validation before any patient-facing use.
6. Have the medical sanity constraints reviewed by qualified health professionals.

---

## Hindi PDF font

For correct Devanagari rendering in Hindi PDF cards:

1. Download [Noto Sans Devanagari](https://fonts.google.com/noto/specimen/Noto+Sans+Devanagari) (Regular weight, TTF).
2. Place at: `artifacts/fonts/NotoSansDevanagari-Regular.ttf`

Without the font, Hindi text is attempted with Helvetica which will not display Devanagari correctly. The PDF is still generated but characters will appear as boxes.
