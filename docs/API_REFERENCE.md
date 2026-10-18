# API Reference

Base URL: `http://localhost:3001/api/v1`

All responses follow the envelope: `{ "success": true|false, "data": ..., "requestId": "..." }`

Interactive Swagger UI: `http://localhost:3001/api/v1/docs/ui`

---

## Health

### GET /health
Returns API status.

**Response:**
```json
{ "success": true, "data": { "status": "ok", "service": "api" } }
```

### GET /health/ready
Returns readiness of MongoDB and ML service.

**Response:**
```json
{ "success": true, "data": { "mongo": "connected", "ml": "ok", "ready": true } }
```
HTTP 503 if not ready.

---

## Datasets

### GET /datasets
List saved dataset metadata records.

### POST /datasets/validate
Validate a dataset file.

**Body:** `{ "path"?: string }`
**Response:** `{ rowCount, labelCounts, missingByFeature, duplicateRows, issues, valid }`

### POST /datasets/prepare
Prepare stratified splits.

**Body:** `{ "path"?: string, "seed"?: number }`
**Response:** `{ "splitDir": string, "id": string, "validation": {...}, "seed": number }`

### GET /datasets/:id/summary
Get saved dataset metadata by MongoDB ID.

---

## Teacher

### POST /teacher/train
Train the NumPy neural network. Long-running (seconds).

**Body:**
```json
{
  "hiddenSize"?: number,   // default 16, range 4–128
  "learningRate"?: number, // default 0.05
  "epochs"?: number,       // default 150, range 10–2000
  "seed"?: number          // default 42
}
```

**Response:**
```json
{
  "runId": "uuid",
  "artifactPath": "artifacts/teacher/uuid.json",
  "testMetrics": {
    "accuracy": 0.84,
    "macroF1": 0.83,
    "macroPrecision": 0.84,
    "macroRecall": 0.83,
    "highRiskRecall": 0.91,
    "highRiskFalseNegatives": 3,
    "confusionMatrix": [[...],[...],[...]]
  },
  "history": { "train_loss": [...], "val_loss": [...] }
}
```

### GET /teacher/runs
List all teacher runs (newest first).

### GET /teacher/runs/:id
Get a specific run by runId.

### GET /teacher/runs/:id/metrics
Get only the test metrics for a run.

---

## Fuzzy

### POST /fuzzy/evaluate
Run fuzzy inference on one input.

**Body:** `{ "features": { "Age": ..., ... }, "rulebook": {...} }`
**Response:** `{ "prediction": "high risk", "crispOutput": 1.87, "firedRules": [...], "fuzzified": {...} }`

### POST /fuzzy/validate
Validate a rulebook structure.

**Body:** `{ ...rulebook... }`
**Response:** `{ "valid": true, "issues": [] }`

### GET /fuzzy/default-rulebook
Returns the hand-crafted starter rulebook.

### GET /fuzzy/rulebooks
List saved rulebooks.

### POST /fuzzy/rulebooks
Save a rulebook.

### GET /fuzzy/rulebooks/:id
Get a rulebook by MongoDB ID.

### PATCH /fuzzy/rulebooks/:id
Update a rulebook.

### DELETE /fuzzy/rulebooks/:id
Delete a rulebook.

---

## Evolution

### POST /evolution/runs
Run NSGA-II. Long-running (tens of seconds).

**Body:**
```json
{
  "datasetPath"?: string,
  "teacherArtifact"?: string,
  "popSize"?: number,           // default 24
  "generations"?: number,       // default 12
  "crossoverProb"?: number,     // default 0.9
  "mutationProb"?: number,      // default 0.12
  "seed"?: number               // default 42
}
```

**Response:**
```json
{
  "runId": "uuid",
  "pareto": [
    {
      "candidateId": "uuid-0",
      "objectives": { "teacherAgreement": 0.87, "activeRules": 6, "activeConditions": 12 },
      "rulebook": { ... }
    }
  ],
  "history": [{ "generation": 1, "paretoSize": 3, "bestAgreement": 0.72 }, ...]
}
```

### GET /evolution/runs
List all evolution runs.

### GET /evolution/runs/:id
Get a specific run.

### GET /evolution/runs/:id/pareto
Get the Pareto candidates for a run.

### GET /evolution/runs/:id/candidates/:candidateId
Get a specific Pareto candidate.

---

## Analysis

### POST /analysis/disagreements
Find disagreements between teacher and fuzzy student.

**Body:**
```json
{
  "teacherArtifact": "artifacts/teacher/uuid.json",
  "splitDir": "artifacts/splits/xxxx",
  "rulebook": { ... }
}
```

**Response:** `{ "disagreements": [...] }`

### POST /analysis/robustness
Run noise stress test.

**Body:**
```json
{
  "teacherArtifact": "...",
  "splitDir": "...",
  "rulebook": { ... },
  "sigmaFraction": 0.05,
  "seed": 42
}
```

**Response:** `{ "sigmaFraction": 0.05, "teacherStudentAgreementClean": 0.87, ... }`

---

## Cards

### POST /cards/export
Generate and download PDF card.

**Body:**
```json
{
  "rulebook": { ... },
  "rulebookId": "draft",
  "language": "en"  // or "hi"
}
```

**Response:** `Content-Type: application/pdf` binary

### POST /cards/preview
Same as export but without download header.

---

## Experiments

### GET /experiments
List recent teacher and evolution runs.

### GET /experiments/:id
Find a run (teacher or evolution) by runId.
