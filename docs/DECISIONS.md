# Architecture and Design Decisions

This file records significant implementation decisions, their rationale, and alternatives considered.

---

## D01 — Single hidden layer for teacher network

**Decision:** One hidden layer with 16–32 neurons.

**Rationale:** The maternal health dataset has ~1,000 rows and 6 features. A single hidden layer is sufficient capacity. Deeper networks risk overfitting on this dataset size and complicate the documented backpropagation implementation.

**Alternative considered:** Two hidden layers. Rejected: overkill for this dataset, adds complexity to the documented backprop without benefit.

---

## D02 — Mamdani fuzzy inference over Sugeno

**Decision:** Use Mamdani inference with centroid defuzzification.

**Rationale:** The syllabus specifies centroid defuzzification. Mamdani is more interpretable (output is a fuzzy set, not a functional) and the printed card can include rule firing strengths without explaining a Sugeno-style linear function.

**Alternative considered:** Takagi-Sugeno. Rejected: harder to explain to a health worker and inconsistent with syllabus requirement.

---

## D03 — Three terms per feature

**Decision:** Three linguistic terms: low, normal, high for all features.

**Rationale:** Sufficient resolution for triage (3-class problem with 3-class output). More terms would increase chromosome length and evolution complexity for marginal gain.

**Alternative considered:** Four terms (very low, low, high, very high). Could be revisited for specific features like blood sugar.

---

## D04 — Flat float64 chromosome

**Decision:** Single flat NumPy float64 array encoding MF parameters and rule activation bits.

**Rationale:** Enables uniform single-point crossover and per-gene Gaussian mutation without special handling for different gene types. Repair function restores validity after every genetic operation.

**Alternative considered:** Separate chromosome sections with different operators. More complex; benefit is marginal for this problem scale.

---

## D05 — Three NSGA-II objectives

**Decision:** Minimise [disagreement, active_rules, active_conditions].

**Rationale:** These three objectives capture the core trade-off. Conditions matter independently of rule count because a 3-rule rulebook with 6 conditions per rule is harder to use than a 6-rule rulebook with 2 conditions per rule.

**Alternative considered:** Two objectives (disagreement, rules). Rejected: conditions are a meaningful separate dimension.

---

## D06 — Express proxies to Python, no ML in TypeScript

**Decision:** All ML computation runs in Python. Express only validates, persists, and proxies.

**Rationale:** Avoids reimplementing ML logic in two languages. TypeScript ecosystem lacks native NumPy equivalents. Python ML code is testable with pytest without a running server.

**Alternative considered:** Port teacher inference to TypeScript for lower latency. Rejected: inference latency is not critical for this research prototype and porting risks introducing bugs in the core algorithms.

---

## D07 — MongoDB for experiment metadata, filesystem for artifact data

**Decision:** Store run IDs, configs, and summary metrics in MongoDB. Store weight matrices, full Pareto populations, and splits as JSON/CSV files in `artifacts/`.

**Rationale:** MongoDB handles structured metadata well. Storing 126-gene populations across many generations in MongoDB would be wasteful. Large arrays are better stored as flat files and referenced by path.

**Alternative considered:** Store everything in MongoDB using Mixed schema. Rejected: large arrays in MongoDB are inefficient and hard to inspect.

---

## D08 — Synthetic fixture for software testing

**Decision:** Include a 300-row synthetic CSV in `data/fixtures/` with clearly non-overlapping class ranges.

**Rationale:** The real dataset cannot be committed (licensing and privacy reasons). Tests need data to run without downloading anything. Synthetic data is fine for testing the pipeline code; it is explicitly labeled and must never be reported as real results.

**Alternative considered:** Skip data tests entirely and use mocks. Rejected: preprocessing, training, and evaluation tests are more valuable with realistic shapes and types.

---

## D09 — localStorage for cross-page state in frontend

**Decision:** Use `localStorage` to pass artifact paths and selected rulebooks between pages.

**Rationale:** No global state manager (Redux, Zustand) needed for a research prototype. localStorage is persistent across refreshes, which is helpful during multi-step experiments.

**Alternative considered:** React Context. Could be used in future if the app grows; for now localStorage is simpler.

---

## D10 — ReportLab for PDF generation

**Decision:** Use ReportLab in the Python ML service.

**Rationale:** Runs server-side in Python; no browser print dialog; handles Devanagari if the TTF font is present; straightforward A4 layout control.

**Alternative considered:** Browser print-to-PDF via CSS. Rejected: harder to guarantee one-page output and requires the app to be running when printing.
