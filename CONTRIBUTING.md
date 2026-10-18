# Contributing to PaperDoc

## Team

| Member | Primary area |
|--------|----------------|
| Daksh Garg | Fuzzy engine, React, Express, MongoDB, PDF cards |
| Shriya Dwivedi | Dataset, preprocessing, teacher neural network |
| Anant Arora | NSGA-II, evaluation, robustness |

## Workflow

1. Branch from `main`: `feat/<area>-<short-description>`
2. Open a pull request using `.github/pull_request_template.md`
3. Ensure Python and TypeScript tests pass locally
4. Do not commit datasets with patient identifiers, `.env`, or large artifacts

## Code style

- Python: docstrings on public ML functions; pytest for algorithms
- TypeScript: strict mode; Zod for API validation
