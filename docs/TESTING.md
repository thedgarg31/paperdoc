# Testing

## Test strategy

PaperDoc has three test suites:

| Suite | Location | Runner | What it tests |
|-------|----------|--------|---------------|
| Python algorithms | `ml-service/tests/` | pytest | Teacher network, fuzzy engine, NSGA-II |
| Backend TypeScript | `backend/tests/` | vitest | API health routes |
| Frontend TypeScript | `frontend/src/` | vitest (type-check) | Types and component compilation |

---

## Python tests

Run from `ml-service/` with the virtual environment active:

```bash
cd ml-service
.venv\Scripts\activate
pytest -q
```

### `test_teacher.py`

- `test_forward_shape`: probs shape is (N, 3) and rows sum to 1
- `test_loss_decreases_small_data`: training loss decreases on a small deterministic dataset
- `test_save_load_roundtrip`: saved model reloads with identical weights

### `test_fuzzy.py`

- `test_triangular_boundaries`: returns 0 at feet, 1 at peak
- `test_trapezoidal_plateau`: returns 1 in the plateau
- `test_fuzzify_and_predict`: full inference returns a valid class label
- `test_missing_feature_raises`: raises when a feature is absent

### `test_nsga2.py`

- `test_dominance`: a dominates b but not vice versa
- `test_non_dominated_front`: front 1 contains a non-dominated individual
- `test_crowding_distance_inf_endpoints`: endpoints have infinite distance
- `test_decode_valid_rulebook`: decoded chromosome has valid rules field

---

## Backend tests

Run from the repository root:

```bash
npm run test -w backend
```

### `health.test.ts`

- `GET /api/v1/health` returns `{ success: true, data: { status: "ok" } }`

---

## Running all tests (CI equivalent)

```bash
# Python
cd ml-service && pytest -q && cd ..

# Backend
npm run test -w backend

# TypeScript type checks
npm run lint -w backend
npm run lint -w frontend
```

---

## Adding tests

### Python

Add test files in `ml-service/tests/`. Use fixtures from `data/fixtures/synthetic_maternal.csv` for data-dependent tests. Never use real patient data in tests.

### Backend

Add test files in `backend/tests/`. Use `supertest` to make HTTP requests against `createApp()`. Mock the ML service client for unit tests.

---

## CI

GitHub Actions runs Python tests and backend lint on every push to `main` and every pull request. See `.github/workflows/ci.yml`.
