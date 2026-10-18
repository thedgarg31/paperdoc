"""FastAPI ML service entrypoint."""

from __future__ import annotations

import json
import uuid
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field

from app.cards.pdf_export import generate_card_pdf
from app.data.preprocessing import (
    fit_preprocess,
    load_csv,
    stratified_split,
    transform_features,
    labels_to_indices,
    validate_dataframe,
    save_splits,
    PreprocessState,
)
from app.evaluation.disagreements import find_disagreements
from app.evaluation.robustness import run_robustness
from app.evolution.chromosome import decode_chromosome
from app.evolution.nsga2 import run_nsga2, extract_pareto_front
from app.fuzzy.inference import predict_fuzzy
from app.fuzzy.rulebook import default_rulebook_template, validate_rulebook
from app.teacher.metrics import evaluate_model
from app.teacher.network import train_model, save_model, load_model, predict, predict_proba
from app.utils.config import ARTIFACTS_DIR, DATA_DIR, FEATURE_NAMES, LABEL_ORDER, DEFAULT_SEED

app = FastAPI(title="PaperDoc ML Service", version="1.0.0")

_jobs: dict[str, dict[str, Any]] = {}


class TrainRequest(BaseModel):
    datasetPath: str | None = None
    hiddenSize: int = 16
    learningRate: float = 0.05
    epochs: int = 150
    seed: int = DEFAULT_SEED


class FuzzyEvalRequest(BaseModel):
    features: dict[str, float]
    rulebook: dict[str, Any]


class EvolutionRequest(BaseModel):
    datasetPath: str | None = None
    teacherArtifact: str | None = None
    popSize: int = 24
    generations: int = 12
    crossoverProb: float = 0.9
    mutationProb: float = 0.12
    seed: int = DEFAULT_SEED


def _resolve_dataset(path: str | None) -> Path:
    if path:
        p = Path(path)
        if not p.is_absolute():
            p = DATA_DIR / p
    else:
        p = DATA_DIR / "Maternal Health Risk Data Set.csv"
    if not p.exists():
        p = DATA_DIR / "fixtures" / "synthetic_maternal.csv"
    if not p.exists():
        raise HTTPException(404, "Dataset not found. Place CSV in data/ or use synthetic fixture.")
    return p


def _rows_from_df(df: pd.DataFrame) -> list[dict[str, float]]:
    rows = []
    for _, row in df.iterrows():
        rows.append({f: float(row[f]) for f in FEATURE_NAMES})
    return rows


@app.get("/health")
def health():
    return {"status": "ok", "service": "ml"}


@app.post("/datasets/validate")
def datasets_validate(body: dict[str, Any]):
    path = _resolve_dataset(body.get("path"))
    df = load_csv(path)
    return validate_dataframe(df)


@app.post("/datasets/prepare")
def datasets_prepare(body: dict[str, Any]):
    path = _resolve_dataset(body.get("path"))
    seed = int(body.get("seed", DEFAULT_SEED))
    df = load_csv(path)
    train, val, test = stratified_split(df, seed=seed)
    state = fit_preprocess(train)
    state.split_seed = seed
    out = ARTIFACTS_DIR / "splits" / str(uuid.uuid4())[:8]
    save_splits(train, val, test, state, out)
    return {"splitDir": str(out), "validation": validate_dataframe(df), "seed": seed}


@app.post("/teacher/train")
def teacher_train(req: TrainRequest):
    path = _resolve_dataset(req.datasetPath)
    df = load_csv(path)
    train, val, test = stratified_split(df, seed=req.seed)
    state = fit_preprocess(train)
    X_train = transform_features(train, state)
    y_train = labels_to_indices(train, state)
    X_val = transform_features(val, state)
    y_val = labels_to_indices(val, state)
    X_test = transform_features(test, state)
    y_test = labels_to_indices(test, state)
    params, history = train_model(
        X_train,
        y_train,
        X_val,
        y_val,
        n_hidden=req.hiddenSize,
        lr=req.learningRate,
        epochs=req.epochs,
        seed=req.seed,
    )
    run_id = str(uuid.uuid4())
    artifact = ARTIFACTS_DIR / "teacher" / f"{run_id}.json"
    meta = {
        "runId": run_id,
        "hiddenSize": req.hiddenSize,
        "learningRate": req.learningRate,
        "epochs": req.epochs,
        "seed": req.seed,
        "preprocess": state.to_dict(),
    }
    save_model(artifact, params, meta)
    y_pred = predict(X_test, params)
    metrics = evaluate_model(y_test, y_pred)
    return {
        "runId": run_id,
        "artifactPath": str(artifact),
        "history": history,
        "testMetrics": metrics,
    }


@app.post("/fuzzy/evaluate")
def fuzzy_evaluate(req: FuzzyEvalRequest):
    return predict_fuzzy(req.features, req.rulebook)


@app.post("/fuzzy/validate")
def fuzzy_validate(rulebook: dict[str, Any]):
    ok, issues = validate_rulebook(rulebook)
    return {"valid": ok, "issues": issues}


@app.get("/fuzzy/default-rulebook")
def fuzzy_default():
    return default_rulebook_template()


@app.post("/evolution/run")
def evolution_run(req: EvolutionRequest):
    path = _resolve_dataset(req.datasetPath)
    df = load_csv(path)
    train, val, _ = stratified_split(df, seed=req.seed)
    state = fit_preprocess(train)
    opt_df = pd.concat([train, val], ignore_index=True)
    X = transform_features(opt_df, state)
    rows = _rows_from_df(opt_df)

    teacher_path = Path(req.teacherArtifact) if req.teacherArtifact else None
    if teacher_path is None:
        candidates = sorted((ARTIFACTS_DIR / "teacher").glob("*.json"))
        if not candidates:
            raise HTTPException(400, "Train teacher first")
        teacher_path = candidates[-1]
    params, meta = load_model(teacher_path)
    teacher_idx = predict(X, params)
    teacher_labels = np.array([LABEL_ORDER[int(i)] for i in teacher_idx])

    result = run_nsga2(
        rows=rows,
        teacher_labels_str=teacher_labels,
        teacher_params=params,
        X_scaled=X,
        pop_size=req.popSize,
        generations=req.generations,
        pc=req.crossoverProb,
        pm=req.mutationProb,
        seed=req.seed,
    )
    run_id = str(uuid.uuid4())
    pareto = []
    for idx in result.pareto_indices:
        rb = decode_chromosome(result.population[idx])
        obj = result.objectives[idx]
        pareto.append(
            {
                "candidateId": f"{run_id}-{idx}",
                "objectives": {
                    "disagreement": float(obj[0]),
                    "teacherAgreement": float(1.0 - obj[0]),
                    "activeRules": float(obj[1]),
                    "activeConditions": float(obj[2]),
                },
                "rulebook": rb,
            }
        )
    out_path = ARTIFACTS_DIR / "evolution" / f"{run_id}.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(
        json.dumps({"runId": run_id, "history": result.history, "pareto": pareto}, default=str),
        encoding="utf-8",
    )
    return {"runId": run_id, "history": result.history, "pareto": pareto, "artifactPath": str(out_path)}


@app.post("/analysis/disagreements")
def analysis_disagreements(body: dict[str, Any]):
    teacher_path = Path(body["teacherArtifact"])
    params, _ = load_model(teacher_path)
    split_dir = Path(body["splitDir"])
    preprocess = PreprocessState.from_dict(json.loads((split_dir / "preprocess.json").read_text()))
    rulebook = body["rulebook"]
    rows_all: list[dict] = []
    tags: list[str] = []
    X_parts = []
    for name, tag in [("train.csv", "train"), ("val.csv", "val"), ("test.csv", "test")]:
        df = load_csv(split_dir / name)
        rows_all.extend(_rows_from_df(df))
        tags.extend([tag] * len(df))
        X_parts.append(transform_features(df, preprocess))
    X = np.vstack(X_parts)
    return {"disagreements": find_disagreements(rows_all, tags, X, params, rulebook)}


@app.post("/analysis/robustness")
def analysis_robustness(body: dict[str, Any]):
    teacher_path = Path(body["teacherArtifact"])
    params, _ = load_model(teacher_path)
    split_dir = Path(body["splitDir"])
    preprocess = PreprocessState.from_dict(json.loads((split_dir / "preprocess.json").read_text()))
    df = load_csv(split_dir / "test.csv")
    rows = _rows_from_df(df)
    X = transform_features(df, preprocess)
    y = labels_to_indices(df, preprocess)
    return run_robustness(
        rows,
        y,
        X,
        params,
        body["rulebook"],
        sigma_fraction=float(body.get("sigmaFraction", 0.05)),
        seed=int(body.get("seed", DEFAULT_SEED)),
    )


@app.post("/cards/export")
def cards_export(body: dict[str, Any]):
    pdf = generate_card_pdf(
        body["rulebook"],
        body.get("rulebookId", "draft"),
        language=body.get("language", "en"),
    )
    return Response(content=pdf, media_type="application/pdf")
