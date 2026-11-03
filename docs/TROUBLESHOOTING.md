# Troubleshooting

## Live / Render issues

### Opened the wrong site (`paperdoc.onrender.com`)

That URL is **not** PaperDoc. Use **https://paperdoc-mh.onrender.com**.

### Browser shows `Cannot GET /`

You opened the **API** host root. Use the frontend URL, or call `/api/v1/health`. The API root should return JSON status after recent deploys.

### Fuzzy Engine: “Could not load default rulebook. Start the backend.”

1. Confirm https://paperdoc-mh-api.onrender.com/api/v1/health  
2. Confirm https://paperdoc-mh-ml.onrender.com/health  
3. Wait 30–60s on Render free tier cold start, then hard-refresh  
4. Locally: ensure both `npm run dev -w backend` and uvicorn on :8000 are running  
5. Frontend must be built with the correct `VITE_API_BASE_URL`

### Dashboard shows API Offline while Fuzzy works

`/health/ready` used to require Mongo. It now treats **ML ok** as ready. Redeploy API/frontend if you still see Offline.

---

## Common issues

### "Dataset not found"

The ML service cannot find the CSV.

**Fix:** Place the Maternal Health Risk CSV at `data/Maternal Health Risk Data Set.csv`. If you only want to test the software pipeline, the synthetic fixture at `data/fixtures/synthetic_maternal.csv` will be used automatically. Do not report synthetic results as real experimental results.

---

### "Train teacher first" when running NSGA-II

Evolution requires a saved teacher artifact.

**Fix:** Call `POST /api/v1/teacher/train` before `POST /api/v1/evolution/runs`. The Evolution page in the UI shows this requirement.

---

### MongoDB connection error

```
MongoServerError: connect ECONNREFUSED 127.0.0.1:27017
```

**Fix:** Start MongoDB. On Windows with Docker:
```bash
docker run -d -p 27017:27017 mongo:7
```
Or install MongoDB Community Edition locally.

---

### Port 8000 already in use

**Fix:** Change the ML service port:
```bash
uvicorn app.main:app --reload --port 8001
```
Update `ML_SERVICE_URL=http://localhost:8001` in `.env`.

---

### Hindi PDF shows boxes instead of text

Helvetica does not support Devanagari. 

**Fix:** Download Noto Sans Devanagari and place at `artifacts/fonts/NotoSansDevanagari-Regular.ttf`. The PDF export will automatically use it.

---

### Frontend shows "Connect backend to load history"

The Express backend is not reachable.

**Fix:** Ensure `npm run dev -w backend` is running and `VITE_API_BASE_URL` in `.env` matches the backend port.

---

### `npm run test -w backend` fails

**Fix:** Make sure `npm install` has been run at the repository root. If MongoDB is not available, the health test may fail — the test is designed to run without a live MongoDB connection for the basic route check.

---

### `pytest` fails with import errors

**Fix:** Activate the Python virtual environment first:
```bash
cd ml-service
.venv\Scripts\activate   # Windows
pytest -q
```

---

### TypeScript compilation errors in backend

**Fix:** Run `npm run lint -w backend` to see type errors. Most are caused by missing type annotations on `req.body` — add Zod parsing before using body values.

---

### PDF does not fit on one page

If a selected Pareto candidate has more than 8 active rules, the PDF truncates them. The card renderer limits itself to 8 rules to fit A4. Select a simpler Pareto candidate with fewer active rules.
