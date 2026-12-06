# PaperDoc — Explainable AI for Offline Maternal Health Referral Decision Support

> **Medical disclaimer:** This is an educational research prototype for referral decision support only. It is not a diagnostic tool, has not been clinically validated, and does not replace the judgment of qualified health workers. Never use generated cards as sole clinical guidance.

---

## Live demo

> **Note:** the demo runs on Render's free tier. The API and ML services sleep when idle and can take about a minute to wake, and may be unavailable. If "Train Teacher" or other actions show "Failed to fetch", wait and retry, or run it locally (see Installation).

| | URL |
|-|-----|
| **App (open this)** | https://paperdoc-mh.onrender.com |
| Fuzzy Engine | https://paperdoc-mh.onrender.com/fuzzy |
| API | https://paperdoc-mh-api.onrender.com |
| ML service | https://paperdoc-mh-ml.onrender.com |

> **Do not use** `https://paperdoc.onrender.com` — that subdomain is an unrelated PDF marketing page with dead links. This project uses **`paperdoc-mh`** service names on Render.

Quick facts: [`INFO.md`](INFO.md) · Production map: [`LIVE.md`](LIVE.md) · AI agent prompts: [`AGENT_SETUP_PROMPT.md`](AGENT_SETUP_PROMPT.md)

### Hand off to an AI agent (clone → live local server)

```text
Clone https://github.com/thedgarg31/paperdoc, open AGENT_SETUP_PROMPT.md,
and follow Prompt A (Docker) until http://localhost:5173 and /fuzzy work.
```

Or paste **Prompt A / B / C** from `AGENT_SETUP_PROMPT.md` into Cursor and let the agent run the commands.

---

## Overview

PaperDoc distils a trained neural network ("teacher") into an interpretable fuzzy rulebook ("student") small enough to print on a single A4 card. A health worker with no phone or internet can use the card to triage maternal health risk and decide when to refer a patient.

The project demonstrates the **teacher–student distillation trade-off**: a Pareto frontier shows how much teacher agreement each extra rule buys. The highest-risk miss rate is tracked explicitly because a card that wrongly labels a high-risk patient as low risk is a safety failure, not merely an accuracy loss.

---

## Problem statement

Millions of community health workers have no reliable connectivity. Existing AI tools require an app, a phone, and a data plan. PaperDoc turns the AI into a printable checklist.

---

## Features

| Feature | Status |
|---------|--------|
| NumPy neural network from scratch (teacher) | ✅ Implemented |
| Mamdani fuzzy inference engine from scratch | ✅ Implemented |
| Custom NSGA-II genetic algorithm from scratch | ✅ Implemented |
| Pareto frontier (rule count vs. teacher agreement) | ✅ Implemented |
| Disagreement analysis (teacher vs. student) | ✅ Implemented |
| Robustness noise stress test | ✅ Implemented |
| Printable PDF card — English | ✅ Implemented |
| Printable PDF card — Hindi | ✅ Implemented (requires font file) |
| React research dashboard | ✅ Implemented |
| Express REST API with Zod validation | ✅ Implemented |
| MongoDB experiment persistence | ✅ Implemented |
| GitHub Actions CI | ✅ Configured |
| Real dataset results | ⏳ Place CSV in `data/` and run |

---

## Architecture

```mermaid
flowchart LR
    Browser["React Frontend\n:5173"] -->|REST /api/v1| API["Express Backend\n:3001"]
    API -->|HTTP| ML["FastAPI ML Service\n:8000"]
    API -->|Mongoose| DB[(MongoDB)]
    ML -->|reads/writes| Artifacts["artifacts/\nteacher/*.json\nevolution/*.json"]
    ML -->|reads| Data["data/\nMaternal Health CSV"]

    subgraph Algorithms [Python — NumPy only]
      NN["Teacher\nNeural Network"]
      FZ["Fuzzy\nInference Engine"]
      GA["NSGA-II\nGenetic Algorithm"]
      PDF["PDF Card\nGenerator"]
    end

    ML --- NN
    ML --- FZ
    ML --- GA
    ML --- PDF
```

---

## System workflow

```
1. Dataset Explorer  →  validate CSV, create stratified splits
2. Teacher Model     →  train NumPy neural network, record metrics
3. Fuzzy Builder     →  inspect / edit default rulebook
4. Evolution Lab     →  run NSGA-II, inspect Pareto frontier
5. Disagreements     →  compare teacher vs student case-by-case
6. Robustness Lab    →  stress-test with synthetic measurement noise
7. Printable Card    →  download one-page A4 PDF (EN / HI)
8. Experiments       →  browse all past runs with seeds and configs
```

---

## Technology stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Recharts, React Router, React Hook Form |
| Backend | Node.js 20, TypeScript, Express, Mongoose, Zod, Swagger UI |
| ML service | Python 3.11, NumPy, Pandas, FastAPI, Uvicorn, ReportLab |
| Database | MongoDB 7 |
| CI | GitHub Actions |

---

## Team

| Member | Initial ownership |
|--------|------------------|
| **Daksh Garg** | Fuzzy engine, React frontend, Express API, MongoDB, PDF cards |
| **Shriya Dwivedi** | Dataset, preprocessing, teacher neural network, metrics |
| **Anant Arora** | NSGA-II, chromosome encoding, evaluation, robustness |

See `docs/TEAM_RESPONSIBILITIES.md` and `CONTRIBUTING.md` for full detail.

---

## Repository structure

```
paperdoc/
├── README.md                 # Overview + install
├── INFO.md                   # Quick links / live URLs
├── LIVE.md                   # Production deployment map
├── AGENT_SETUP_PROMPT.md     # Copy-paste prompts for AI agents
├── AGENTS.md                 # Rules for coding agents in this repo
├── RENDER_DEPLOY.md          # Render dashboard steps
├── render.yaml               # Render Blueprint
├── CONTRIBUTING.md
├── LICENSE
├── .env.example
├── docker-compose.yml
├── package.json              # npm workspaces root
│
├── frontend/                 # React + Vite
├── backend/                  # Express API
├── ml-service/               # FastAPI Python algorithms
├── data/fixtures/            # Synthetic CSV (safe to commit)
├── artifacts/                # Generated outputs (gitignored)
├── docs/                     # Technical documentation
└── scripts/                  # setup.ps1, run_experiment.py
```


---

## Prerequisites

- **Node.js** 20 or later
- **Python** 3.11 or later
- **MongoDB** 7 running locally (default: `mongodb://localhost:27017/paperdoc`)
- **Git**

Optional: Docker Compose (see `docker-compose.yml`).

---

## Installation

### 1. Clone and configure environment

```bash
git clone https://github.com/thedgarg31/paperdoc.git
cd paperdoc
cp .env.example .env
```

### Fastest path — Docker (one command)

```bash
docker compose up -d --build
# App: http://localhost:5173
```

See `AGENT_SETUP_PROMPT.md` if you want an AI agent to do this for you.

Edit `.env` if MongoDB or ports differ from defaults.

### 2. Install all dependencies

**Windows (PowerShell):**
```powershell
.\scripts\setup.ps1
```

**Manual:**
```bash
# Node workspaces (frontend + backend)
npm install

# Python ML service
cd ml-service
python -m venv .venv
.venv\Scripts\activate       # Windows
# source .venv/bin/activate  # Linux/macOS
pip install -r requirements.txt
cd ..
```

### 3. Dataset

Download the [Maternal Health Risk Dataset](https://archive.ics.uci.edu/dataset/863/maternal+health+risk) (UCI ML Repository, CC BY 4.0) and place it at:

```
data/Maternal Health Risk Data Set.csv
```

If the file is absent the ML service falls back to `data/fixtures/synthetic_maternal.csv` for software testing. **Synthetic results are clearly labeled and must not be reported as real experimental results.**

---

## Start services

Start three terminals:

```bash
# Terminal 1 — ML service
cd ml-service
.venv\Scripts\activate
uvicorn app.main:app --reload --port 8000

# Terminal 2 — Express backend
npm run dev -w backend

# Terminal 3 — Frontend
npm run dev -w frontend
```

Open [http://localhost:5173](http://localhost:5173).

---

## Run tests

```bash
# Python tests
cd ml-service
pytest -q

# Backend TypeScript tests
npm run test -w backend

# Frontend TypeScript type check
npm run lint -w frontend
```

---

## Key commands

```bash
# Train the teacher (uses default dataset path)
curl -X POST http://localhost:3001/api/v1/teacher/train \
  -H "Content-Type: application/json" \
  -d '{"hiddenSize": 16, "learningRate": 0.05, "epochs": 150, "seed": 42}'

# Run NSGA-II (after training teacher)
curl -X POST http://localhost:3001/api/v1/evolution/runs \
  -H "Content-Type: application/json" \
  -d '{"popSize": 24, "generations": 12, "seed": 42}'

# Export PDF card (English)
curl -X POST http://localhost:3001/api/v1/cards/export \
  -H "Content-Type: application/json" \
  -d '{"rulebookId": "draft", "language": "en", "rulebook": {...}}' \
  --output card.pdf

# Validate dataset
curl -X POST http://localhost:3001/api/v1/datasets/validate \
  -H "Content-Type: application/json" \
  -d '{}'
```

---

## API documentation

Interactive Swagger UI: [http://localhost:3001/api/v1/docs/ui](http://localhost:3001/api/v1/docs/ui)

JSON spec: [http://localhost:3001/api/v1/docs](http://localhost:3001/api/v1/docs)

---

## Example API requests and responses

**Train teacher:**
```json
POST /api/v1/teacher/train
{ "hiddenSize": 16, "learningRate": 0.05, "epochs": 150, "seed": 42 }

Response:
{
  "success": true,
  "data": {
    "runId": "uuid",
    "artifactPath": "artifacts/teacher/uuid.json",
    "testMetrics": {
      "accuracy": 0.84,
      "macroF1": 0.83,
      "highRiskRecall": 0.91,
      "highRiskFalseNegatives": 3
    },
    "history": { "train_loss": [...], "val_loss": [...] }
  }
}
```

**Run NSGA-II:**
```json
POST /api/v1/evolution/runs
{ "popSize": 24, "generations": 12, "seed": 42 }

Response: { "success": true, "data": { "runId": "...", "pareto": [...] } }
```

---

## Experiment reproducibility

Every run stores its random seed, configuration, and artifact path. To reproduce a run exactly:

1. Use the same seed (default: 42).
2. Use the same dataset split (same seed → same stratified split).
3. Load the stored artifact from `artifacts/teacher/<runId>.json`.

---

## Limitations

- Teacher-student agreement measures distillation fidelity, not ground-truth clinical performance.
- The fuzzy rulebook's medical sanity constraints are provisional engineering bounds, not clinically validated thresholds.
- Hindi PDF requires placing `NotoSansDevanagari-Regular.ttf` in `artifacts/fonts/`.
- NSGA-II with small populations and few generations produces a coarse Pareto front; increase `popSize` and `generations` for a finer curve (at the cost of runtime).
- The robustness test adds synthetic Gaussian noise; it is a stress test, not proof of real device robustness.

---

## Cloud deploy (Render)

Use unique service names (`paperdoc-mh`, `paperdoc-mh-api`, `paperdoc-mh-ml`). Full steps: [`RENDER_DEPLOY.md`](RENDER_DEPLOY.md). Blueprint: [`render.yaml`](render.yaml).

Frontend production build must set:

```bash
VITE_API_BASE_URL=https://paperdoc-mh-api.onrender.com/api/v1
```

API may start without MongoDB; Fuzzy Engine only needs API + ML. Persistence (experiments history) needs a real `MONGODB_URI`.

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `Cannot GET /` on API host | Normal before fix; open the **app** URL, or API `/` should return JSON status |
| Fuzzy: “Start the backend” | Start API + ML, or wait for Render cold start (~30–60s) |
| Dashboard API Offline | Check `/api/v1/health/ready` — ready when ML is ok |
| Opened paperdoc.onrender.com | Wrong site — use paperdoc-mh.onrender.com |
| `Dataset not found` | Place CSV in `data/` or the synthetic fixture will be used |
| `Train teacher first` | POST `/api/v1/teacher/train` before running evolution |
| MongoDB connection error | Optional for fuzzy; required for experiment persistence |
| Hindi PDF shows boxes | Add `NotoSansDevanagari-Regular.ttf` to `artifacts/fonts/` |
| Port 8000 in use | Change `ML_SERVICE_URL` in `.env` and `--port` in uvicorn command |

See `docs/TROUBLESHOOTING.md` and `LIVE.md` for more.

---

## License

MIT — see `LICENSE`.

---

## Academic and research-use notes

This project is submitted as a Soft Computing and Applications coursework deliverable. The core algorithms (neural network, fuzzy inference, NSGA-II) are implemented from scratch using NumPy. External libraries are used only for data loading, visualization, API serving, and PDF generation.

When citing, refer to the project as a **research prototype for referral decision support** and note that it has not been clinically evaluated.
