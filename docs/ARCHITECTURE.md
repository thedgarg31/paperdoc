# Architecture

## System overview

PaperDoc is a three-tier application:

```
Browser (React)  ←→  Express API  ←→  FastAPI ML service
                          ↓
                      MongoDB
```

The Express backend acts as an orchestration and persistence layer. All heavy computation — neural-network training, fuzzy inference, NSGA-II evolution, PDF generation — runs in the Python ML service. The React frontend calls only the Express API.

---

## Component responsibilities

### Frontend (React + Vite, port 5173)

- Research dashboard with ten pages.
- Calls `GET/POST /api/v1/…` on the Express backend.
- Stores session state (artifact paths, selected rulebook) in `localStorage` for cross-page continuity.
- Renders Pareto scatter chart, loss history line chart, disagreement table, and PDF preview/download.

### Backend (Express + TypeScript, port 3001)

- Validates incoming requests with Zod.
- Persists experiment metadata (run IDs, configs, metrics) in MongoDB via Mongoose.
- Proxies ML requests to the Python service via `mlClient.ts`.
- Returns consistent JSON envelopes `{ success, data, requestId }`.
- Serves Swagger UI at `/api/v1/docs/ui`.

### ML service (FastAPI + Python, port 8000)

- Owns all ML logic: teacher training, fuzzy inference, NSGA-II, disagreement analysis, robustness testing, PDF export.
- Reads/writes JSON artifact files to `artifacts/`.
- Reads dataset CSV from `data/`.
- Stateless between requests (no in-memory model cache in production).

### MongoDB

- Stores: `teacherRuns`, `rulebookss`, `evolutionRuns`, `datasetMeta`.
- Does not store raw dataset rows or full chromosome populations (too large; these go to artifact files).

---

## Data flow for the main workflow

```
User clicks "Train teacher"
  → POST /api/v1/teacher/train (Express)
    → POST /teacher/train (ML service)
      → Load CSV, stratified split, fit z-score, train NumPy network
      → Save JSON artifact: artifacts/teacher/<runId>.json
      → Return runId, metrics, loss history
    ← Save TeacherRun doc in MongoDB
  ← Return runId + metrics to browser

User clicks "Run NSGA-II"
  → POST /api/v1/evolution/runs (Express)
    → POST /evolution/run (ML service)
      → Load teacher artifact from disk
      → Initialize population of chromosomes
      → Evaluate fitness (fuzzy inference × teacher predictions)
      → Run N generations of selection, crossover, mutation
      → Extract Pareto front
      → Save JSON artifact: artifacts/evolution/<runId>.json
      → Return pareto candidates
    ← Save EvolutionRun doc in MongoDB
  ← Return Pareto points to browser

User selects a Pareto point and clicks "Download PDF"
  → POST /api/v1/cards/export (Express)
    → POST /cards/export (ML service)
      → Render one-page ReportLab PDF
      → Return PDF bytes
    ← Stream PDF to browser as attachment
```

---

## Directory layout rationale

| Directory | Reason |
|-----------|--------|
| `ml-service/app/teacher/` | Isolated teacher network; testable without fuzzy or GA dependencies |
| `ml-service/app/fuzzy/` | Membership, inference, rulebook split into three files for clarity |
| `ml-service/app/evolution/` | Chromosome encoding separated from NSGA-II logic |
| `ml-service/app/evaluation/` | Disagreement and robustness are pure analysis; no training code |
| `backend/src/modules/` | One module per API domain; each has its own router file |
| `frontend/src/features/` | One feature folder per dashboard page |
| `artifacts/` | Runtime files; in `.gitignore`; not versioned |
| `data/` | Real CSV not committed; synthetic fixture is committed |

---

## Dependency constraints

- The teacher network, fuzzy inference engine, NSGA-II, dominance logic, crowding distance, and genetic operators are implemented with NumPy only.
- TensorFlow, PyTorch, scikit-fuzzy, DEAP, and pymoo are not used.
- SciPy is not used in this implementation.
- ReportLab is used for PDF rendering only.
- Mongoose is used for MongoDB access only; no ML logic runs in TypeScript.
