# Project Timeline — 25 Days

## Overview

| Phase | Days | Focus |
|-------|------|-------|
| Foundation | 1–4 | Repo, environment, dataset, architecture |
| Teacher model | 5–8 | NumPy neural network, experiments |
| Fuzzy inference | 9–12 | Membership functions, inference, tests |
| Genetic algorithm | 13–17 | Chromosome, NSGA-II, constraints |
| Integration | 18–21 | Backend, MongoDB, frontend, analysis |
| Card & robustness | 22–23 | PDF export, Hindi, noise experiments |
| Finalisation | 24–25 | Testing, docs, demo, viva prep |

---

## Detailed task matrix

### Days 1–4: Foundation

| Day | Task | Owner | Dependency | Deliverable | Acceptance |
|-----|------|-------|-----------|-------------|------------|
| 1 | Initialise repo and workspaces | Daksh | — | `package.json`, folder structure | `npm install` succeeds |
| 1 | Confirm Python environment | Shriya | — | `requirements.txt`, `.env` | `pytest -q` runs |
| 2 | Download and verify dataset | Shriya | — | CSV in `data/` | `validate_dataframe` returns valid=True |
| 2 | Document dataset provenance | Shriya | Dataset | `DATASET_DOCUMENTATION.md` | Provenance, license, column description |
| 3 | Architecture decision record | Daksh | — | `ARCHITECTURE.md`, `DECISIONS.md` | Mermaid diagram present |
| 3 | Design MongoDB schemas | Daksh | — | `models/schemas.ts` | All four models defined |
| 4 | Preprocessing pipeline | Shriya | Dataset | `data/preprocessing.py` | Splits pass `validate_dataframe` |
| 4 | Frontend shell + routing | Daksh | Node env | All page placeholders | `vite dev` renders app |

### Days 5–8: Teacher model

| Day | Task | Owner | Dependency | Deliverable | Acceptance |
|-----|------|-------|-----------|-------------|------------|
| 5 | Forward pass + softmax | Shriya | Preprocess | `network.py` | `test_forward_shape` passes |
| 6 | Backpropagation + SGD | Shriya | Forward | `network.py` | `test_loss_decreases` passes |
| 6 | Save/load model | Shriya | Network | `save_model`, `load_model` | Round-trip test passes |
| 7 | Hyperparameter experiment | Shriya | Training | Results table | At least 3 configs compared |
| 7 | Evaluation metrics | Shriya | Predictions | `metrics.py` | High-risk recall reported |
| 8 | Teacher API endpoint | Daksh | Network | `POST /api/v1/teacher/train` | Returns metrics and runId |
| 8 | Teacher frontend page | Daksh | API | `TeacherPage.tsx` | Loss chart renders |

### Days 9–12: Fuzzy inference

| Day | Task | Owner | Dependency | Deliverable | Acceptance |
|-----|------|-------|-----------|-------------|------------|
| 9 | Triangular and trapezoidal MF | Daksh | — | `membership.py` | Boundary tests pass |
| 9 | Fuzzification | Daksh | MFs | `inference.py: fuzzify` | Returns dict for all features |
| 10 | Rule evaluation and aggregation | Daksh | Fuzzify | `evaluate_rule`, `aggregate_rules` | Correct activation for sample input |
| 10 | Centroid defuzzification | Daksh | Aggregation | `centroid_defuzzify` | Worked example verified |
| 11 | Default rulebook template | Daksh | All above | `rulebook.py` | `validate_rulebook` returns True |
| 11 | Fuzzy API endpoints | Daksh | Inference | `/api/v1/fuzzy/*` | Evaluate and validate return 200 |
| 12 | Fuzzy tests | Daksh | All above | `tests/test_fuzzy.py` | All pass |
| 12 | Fuzzy frontend page | Daksh | API | `FuzzyPage.tsx` | Sample inference runs |

### Days 13–17: Genetic algorithm

| Day | Task | Owner | Dependency | Deliverable | Acceptance |
|-----|------|-------|-----------|-------------|------------|
| 13 | Chromosome encoding | Anant | Rulebook | `chromosome.py` | Encode-decode round-trip passes |
| 14 | Fitness evaluation | Anant | Chromosome | `evaluate_fitness` | Returns 3-objective array |
| 14 | Dominance and sorting | Anant | Fitness | `dominates`, `fast_non_dominated_sort` | `test_dominance` passes |
| 15 | Crowding distance | Anant | Sorting | `calculate_crowding_distance` | Infinite for endpoints |
| 15 | Selection, crossover, mutation | Anant | Sorting | All operator functions | No chromosome length errors |
| 16 | Medical constraints | Anant | Chromosome | `constraints.py` | Invalid MFs repaired after mutation |
| 16 | NSGA-II main loop | Anant | All GA | `run_nsga2` | Returns NSGA2Result |
| 17 | Pareto extraction | Anant | NSGA-II | `extract_pareto_front` | Front 1 only contains non-dominated |
| 17 | GA tests | Anant | All above | `tests/test_nsga2.py` | All pass |

### Days 18–21: Integration

| Day | Task | Owner | Dependency | Deliverable | Acceptance |
|-----|------|-------|-----------|-------------|------------|
| 18 | Evolution API endpoint | Daksh | NSGA-II | `POST /api/v1/evolution/runs` | Returns pareto candidates |
| 18 | MongoDB persistence | Daksh | Schemas | `TeacherRun`, `EvolutionRun` saved | Runs appear in `GET /api/v1/experiments` |
| 19 | Evolution frontend page | Daksh | API | `EvolutionPage.tsx` | Pareto scatter chart renders |
| 19 | Disagreement API | Anant/Daksh | Eval | `POST /api/v1/analysis/disagreements` | Returns list with high-risk flags |
| 20 | Disagreements frontend | Daksh | API | `DisagreementsPage.tsx` | Table with filters |
| 20 | Robustness API | Anant | Robustness | `POST /api/v1/analysis/robustness` | Returns before/after metrics |
| 21 | Robustness frontend | Daksh | API | `RobustnessPage.tsx` | Results rendered |

### Days 22–23: Card and robustness

| Day | Task | Owner | Dependency | Deliverable | Acceptance |
|-----|------|-------|-----------|-------------|------------|
| 22 | PDF card English | Daksh | ReportLab | `pdf_export.py` | One-page PDF, no clipped text |
| 22 | PDF card Hindi | Daksh | Font file | Hindi version | Devanagari renders correctly |
| 22 | Card API + frontend | Daksh | PDF | `PrintableCardPage.tsx` | Download works |
| 23 | Noise experiment | Anant | Robustness | Documented results | High-risk recall compared |
| 23 | Safety metrics finalised | All | All | Reported in EXPERIMENTS.md | Table complete |

### Days 24–25: Finalisation

| Day | Task | Owner | Dependency | Deliverable | Acceptance |
|-----|------|-------|-----------|-------------|------------|
| 24 | Full test pass | All | All | All tests green | CI passes |
| 24 | Documentation audit | All | All | All docs complete | No placeholder tables |
| 24 | End-to-end workflow run | All | All | One full run from CSV to PDF | Works without errors |
| 25 | Demo preparation | All | All | Recorded walkthrough or slide deck | Ready for presentation |
| 25 | Viva question review | All | VIVA_QUESTIONS.md | Answers reviewed | All members can answer |

---

## Notes

- This schedule is a target, not a guarantee. Real development may reveal dependencies that shift tasks between days.
- Integration (days 18–21) has the most inter-team dependency: teacher must be complete for NSGA-II to use its predictions, and NSGA-II must run before disagreement analysis.
- The synthetic fixture allows algorithm development to start before the real dataset is confirmed.
