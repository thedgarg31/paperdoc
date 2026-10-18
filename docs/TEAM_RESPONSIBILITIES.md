# Team Responsibilities

## Members and initial ownership

### Daksh Garg — Fuzzy Engine and Full-Stack Application

**Codebase ownership:**
- `ml-service/app/fuzzy/` — membership functions, inference pipeline, rulebook schema
- `frontend/` — all React pages, components, routing, Tailwind design
- `backend/` — Express app, all route modules, MongoDB models, API documentation
- `ml-service/app/cards/pdf_export.py` — PDF card generation
- Integration, release coordination, API documentation

**Deliverables:**
- Triangular and trapezoidal membership functions with validation
- Mamdani inference: fuzzify, evaluate_rule, aggregate, centroid defuzzify
- Rulebook representation (rules, antecedents, enabled flags)
- React dashboard (all ten pages)
- Express REST API under `/api/v1`
- MongoDB schemas for experiments and rulebooks
- Printable one-page PDF card in English and Hindi

---

### Shriya Dwivedi — Dataset and Teacher Neural Network

**Codebase ownership:**
- `ml-service/app/data/` — constants, preprocessing pipeline
- `ml-service/app/teacher/` — network.py (full NumPy NN), metrics.py
- `data/` — dataset provenance, fixture documentation
- `docs/DATASET_DOCUMENTATION.md`, `docs/DATA_PREPROCESSING.md`, `docs/TEACHER_NEURAL_NETWORK.md`

**Deliverables:**
- Column normalisation and validation
- Stratified train/val/test splits without leakage
- NumPy neural network: forward pass, backprop, SGD, save/load
- Learning-rate and hidden-size experiment
- All classification metrics including high-risk recall
- Dataset Explorer documentation

---

### Anant Arora — Genetic Algorithm and Research Evaluation

**Codebase ownership:**
- `ml-service/app/evolution/` — chromosome.py, nsga2.py, constraints.py
- `ml-service/app/evaluation/` — disagreements.py, robustness.py
- `docs/GENETIC_ALGORITHM.md`, `docs/NSGA_II.md`, `docs/EVALUATION_METHODOLOGY.md`
- `docs/EXPERIMENTS.md`, `docs/ROBUSTNESS_TESTING.md`, `docs/DISAGREEMENT_ANALYSIS.md`

**Deliverables:**
- Chromosome encoding/decoding for MF parameters and rule activation bits
- Population initialisation and repair
- NSGA-II: fast non-dominated sort, crowding distance, tournament selection, crossover, mutation
- Medical sanity constraints enforcement
- Pareto frontier extraction
- Disagreement finder (teacher vs fuzzy student)
- Robustness noise experiment
- Research results and experiment documentation

---

## Shared responsibilities

All three members are responsible for:
- Reviewing algorithm correctness before merge
- Ensuring no patient data, credentials, or `.env` files are committed
- Reviewing each other's pull requests
- Documenting final experiment results in `docs/EXPERIMENTS.md`
- Preparing viva answers (see `docs/VIVA_QUESTIONS.md`)

---

## Notes

These are initial ownership assignments, not a record of completed work. Actual contributions are tracked through Git commits and pull requests on the repository. Do not fabricate commits or claim contributions that have not been made.
